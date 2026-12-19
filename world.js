'use strict';
/* Rendering set-up, textures and the city of Jerusalem (about 1170, simplified and compressed).
   x runs east, z runs south, so north is up on the map. */
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// the city is the same every time you play
let seed = 1187;
const srand = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(HD ? clamp(devicePixelRatio, 1.5, 2) : Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1500);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const linear = c => new THREE.Color(c).convertSRGBToLinear();

/* ---------- sky ---------- */
const SUN_DIR = new THREE.Vector3(-0.55, 0.55, 0.42).normalize();
function makeSky() {
  return new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: SUN_DIR }, horizon: { value: new THREE.Color(0.82, 0.6, 0.4) }, middle: { value: new THREE.Color(0.34, 0.48, 0.68) },
      top: { value: new THREE.Color(0.09, 0.18, 0.40) }, cloud: { value: new THREE.Color(0.93, 0.80, 0.66) }, stars: { value: 0 }, starTurn: { value: 0 },
      storm: { value: 0 }, stormTint: { value: new THREE.Color(0.3, 0.3, 0.34) } },
    vertexShader: `varying vec3 d; void main(){ d = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 sun, horizon, middle, top, cloud, stormTint; uniform float stars, starTurn, storm; varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        float y = max(d.y, 0.0);
        vec3 c = mix(horizon, middle, pow(y, 0.45));
        c = mix(c, top, smoothstep(0.3, 1.0, y));
        vec2 p = d.xz / (y + 0.18) * 1.6;
        float cl = n(p) * 0.6 + n(p * 2.7) * 0.28 + n(p * 6.3) * 0.12;
        c = mix(c, cloud, smoothstep(0.55 - storm * 0.4, 0.82 - storm * 0.28, cl) * smoothstep(0.02, 0.2, y) * (0.7 + storm * 0.3));
        float s = max(dot(d, sun), 0.0);
        c += mix(vec3(1.0,0.72,0.4) * (pow(s, 8.0) * 0.25 + pow(s, 900.0) * 4.0),
          vec3(0.75,0.82,1.0) * (pow(s, 60.0) * 0.12 + smoothstep(0.99955, 0.9997, s) * 0.9), stars);   // sun, or moon
        float ca = cos(starTurn), sa = sin(starTurn);
        vec3 sd = vec3(d.x * ca - d.z * sa, d.y, d.x * sa + d.z * ca);
        vec3 q = floor(sd * 220.0);
        c += vec3(step(0.9975, fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.5))) * stars * smoothstep(0.02, 0.25, sd.y) * 0.8;
        float sw = n(p * 1.7 + vec2(cl * 2.0, 1.3)) * 0.62 + n(p * 3.9 - vec2(0.7, cl)) * 0.38;
        c = mix(c, stormTint * (0.58 + 0.62 * sw), storm * smoothstep(-0.03, 0.14, d.y) * 0.97);
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
        #include <encodings_fragment>
      }`,
  }));
}
const sky = makeSky();
sky.frustumCulled = false;
sky.renderOrder = -1;   // drawn first, and kept around the camera
scene.add(sky);
// haze the colour of the horizon, so the far country fades into the sky and seems to go on
scene.fog = new THREE.Fog(new THREE.Color(0.82, 0.6, 0.4), HD ? 65 : 55, HD ? 560 : 540);
/* ranges of hills beyond the edge of the land, that travel with you and are never reached;
   each profile is the real height of the ground on that ring, from the same grid the land uses */
const ridges = [[1150, 0.55], [960, 0.75]].map(([r, shade]) => {
  const g = new THREE.CylinderGeometry(r, r, 1, 144, 1, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0 ? 0 : -120);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.82 - 0.27 * shade, 0.6 - 0.22 * shade, 0.4 - 0.1 * shade),
    side: THREE.BackSide, fog: false, transparent: true, opacity: 0.6, depthWrite: false }));
  m.frustumCulled = false;
  // where each point of the range stands on the height grid
  m.userData.peaks = [];
  for (let i = 0; i < p.count; i++) if (p.getY(i) > -120) {
    m.userData.peaks.push([i, p.getX(i), p.getZ(i)]);
  }
  scene.add(m);
  return m;
});
/* The profile is cut from the real height grid on the ring around the eye: sea and low ground sink
   below the horizon, and the Zagros wall, the Anatolian plateau, Sinai and the hills of Moab stand where
   the ground really rises. No hills are painted over water. */
let ridgesAt = null;
function shapeRidges(eye) {
  if (ridgesAt && Math.hypot(eye.x - ridgesAt.x, eye.z - ridgesAt.z) < 16) return;
  ridgesAt = { x: eye.x, z: eye.z };
  const { smooth } = Terrain;
  for (const m of ridges) {
    const p = m.geometry.attributes.position;
    for (const [i, dx, dz] of m.userData.peaks) {
      let dry = 1;
      for (const k of [0.45, 0.75, 1, 1.5]) dry = Math.min(dry, smooth(-60, 260, SEA.inland(eye.x + dx * k, eye.z + dz * k)));
      const h = Terrain.sample(eye.x + dx, eye.z + dz);
      p.setY(i, Terrain.mix(-120, Math.max(0, h), dry));
    }
    p.needsUpdate = true;
  }
}
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.add(makeSky());
scene.environment = pmrem.fromScene(envScene, 0, 1, 900).texture;   // reflections for steel and gold

const hemi = new THREE.HemisphereLight(linear(0xbfd4f2), linear(0x8a6a48), 0.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(linear(0xffd8a4), 2.1);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(HD ? Math.min(3072, renderer.capabilities.maxTextureSize) : 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 160 });
scene.add(sun, sun.target);
const sunSide = new THREE.Vector3(), sunUp = new THREE.Vector3();
function followSun(p) {
  // the shadow map moves a whole dot at a time, so the edges of shadows do not crawl as you walk
  const dot = 76 / sun.shadow.mapSize.x;
  sunSide.set(SUN_DIR.z, 0, -SUN_DIR.x).normalize();
  sunUp.crossVectors(SUN_DIR, sunSide);
  const a = p.dot(sunSide), b = p.dot(sunUp);
  sun.target.position.copy(p).addScaledVector(sunSide, Math.round(a / dot) * dot - a).addScaledVector(sunUp, Math.round(b / dot) * dot - b);
  sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 70);
}

/* ---------- painted textures ---------- */
function paint(draw, size = 256) {
  const c = document.createElement('canvas');
  const up = HD ? 4 : 1;   // the same painting at four times the size, with a fine grain over it
  c.width = c.height = size * up;
  const g = c.getContext('2d');
  g.scale(up, up);
  draw(g, size);
  if (HD) for (let i = 0; i < size * size / 3; i++) {
    g.fillStyle = `rgba(${i % 2 ? '255,250,235' : '45,30,15'},${Math.random() * 0.09})`;
    g.fillRect(Math.random() * size, Math.random() * size, 0.3 + Math.random() * 0.5, 0.3 + Math.random() * 0.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const grey = v => `rgb(${v},${v},${v})`;
function speckle(g, s, n, alpha) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '40,25,10'},${srand(0, alpha)})`;
    g.fillRect(srand(0, s), srand(0, s), srand(1, 4), srand(1, 4));
  }
}
const __texSeed = seed;   // painting the textures must not move the city's own seeded numbers
function courses(g, s, rows, cols, gap, lo, hi, mortar, chip = 0.16) {
  g.fillStyle = grey(mortar);
  g.fillRect(0, 0, s, s);
  const h = s / rows, w = s / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * w / 2 + srand(-3, 8);
    for (let c = -1; c <= cols; c++) {
      const v = Math.round(srand(lo, hi)), x = c * w + shift;
      for (const off of [0, s, -s]) {
        const bx = x + off + gap / 2, by = r * h + gap / 2, bw = w - gap, bh = h - gap;
        g.fillStyle = grey(v);
        g.fillRect(bx, by, bw, bh);
        g.fillStyle = `rgba(255,250,235,${0.16 + srand(0, 0.12)})`;
        g.fillRect(bx, by, bw, 1.8);
        g.fillRect(bx, by, 1.6, bh);
        g.fillStyle = 'rgba(40,26,12,.28)';
        g.fillRect(bx, by + bh - 2.4, bw, 2.4);
        g.fillRect(bx + bw - 2, by, 2, bh);
        if (chip) {   // worn corners and little cracks
          g.fillStyle = `rgba(60,42,22,${srand(0.04, 0.12)})`;
          for (let k = 0; k < 2; k++) { const cx = bx + srand(0, bw), cy = by + srand(0, bh); g.beginPath(); g.ellipse(cx, cy, srand(2, bw * 0.22), srand(1.5, bh * 0.2), srand(0, 3), 0, 7); g.fill(); }
          if (srand() < 0.3) { g.strokeStyle = `rgba(45,32,18,${srand(0.12, 0.3)})`; g.lineWidth = 0.9; g.beginPath(); const cx = bx + srand(0.15, 0.85) * bw, cy = by + 1; g.moveTo(cx, cy); g.lineTo(cx + srand(-5, 5), cy + srand(5, bh * 0.45)); g.lineTo(cx + srand(-7, 7), cy + srand(bh * 0.5, bh * 0.85)); g.stroke(); }
        }
      }
    }
  }
}
const TEX = {
  ashlar: paint((g, s) => {
    courses(g, s, 7, 4, 2.6, 178, 240, 112, 0.24);
    // warm and cool weathering over the stone, and rain streaks from above
    for (let i = 0; i < 22; i++) {
      g.fillStyle = `rgba(${srand() < 0.5 ? '120,86,48' : '250,240,220'},${srand(0.025, 0.075)})`;
      g.beginPath(); g.arc(srand(0, s), srand(0, s), srand(10, 38), 0, 7); g.fill();
    }
    for (let i = 0; i < 14; i++) {
      const x = srand(0, s), y = srand(0, s * 0.5), len = srand(18, 70);
      g.fillStyle = `rgba(70,50,28,${srand(0.03, 0.09)})`; g.fillRect(x, y, srand(1, 3.5), len);
    }
    // chisel marks and small pits
    g.strokeStyle = 'rgba(255,248,230,.10)'; g.lineWidth = 0.7;
    for (let i = 0; i < 90; i++) { const x = srand(0, s), y = srand(0, s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + srand(-5, 5), y + srand(-4, 4)); g.stroke(); }
    speckle(g, s, 4200, 0.16);
  }),
  plaster: paint((g, s) => {
    g.fillStyle = grey(230); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(${srand() < 0.5 ? '128,100,62' : '248,238,216'},${srand(0.025, 0.09)})`; g.beginPath(); g.arc(srand(0, s), srand(0, s), srand(6, 38), 0, 7); g.fill(); }
    // trowel sweeps
    g.strokeStyle = 'rgba(255,250,238,.12)'; g.lineWidth = 4;
    for (let i = 0; i < 16; i++) { const x = srand(0, s), y = srand(0, s); g.beginPath(); g.arc(x, y, srand(18, 58), srand(0, 2), srand(2.4, 3.8)); g.stroke(); }
    // hairline cracks, small chips and rain streaks
    g.strokeStyle = 'rgba(70,52,30,.24)'; g.lineWidth = 0.8;
    for (let i = 0; i < 10; i++) { let x = srand(0, s), y = srand(0, s * 0.7); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += srand(-7, 7); y += srand(4, 11); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(92,70,42,${srand(0.02, 0.055)})`; g.fillRect(srand(0, s), srand(0, s * 0.4), srand(1, 3.4), srand(20, 80)); }
    for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(150,120,82,${srand(0.12, 0.24)})`; g.beginPath(); g.ellipse(srand(0, s), srand(0, s), srand(2, 7), srand(1.5, 4), srand(0, 3), 0, 7); g.fill(); }
    speckle(g, s, 5200, 0.12);
  }),
  cobble: paint((g, s) => {
    g.fillStyle = grey(126); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 180; i++) { g.fillStyle = `rgba(${srand() < 0.5 ? '70,52,30' : '190,170,130'},${srand(0.05, 0.16)})`; g.beginPath(); g.arc(srand(0, s), srand(0, s), srand(2, 12), 0, 7); g.fill(); }
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const cx = x * 28.5 + 14 + (y % 2) * 13 + srand(-3, 3), cy = y * 28.5 + 14 + srand(-3, 3);
      const w = srand(20, 26), h = srand(19, 25), rot = srand(-0.12, 0.12), v = Math.round(srand(168, 214));
      g.save(); g.translate(cx, cy); g.rotate(rot);
      g.fillStyle = 'rgba(38,26,14,.42)'; g.beginPath(); g.roundRect(-w / 2 + 1.2, -h / 2 + 1.8, w, h, 4); g.fill();
      g.fillStyle = grey(v); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 4); g.fill();
      g.fillStyle = 'rgba(255,248,232,.16)'; g.beginPath(); g.roundRect(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h * 0.35, 3); g.fill();
      g.fillStyle = 'rgba(50,34,18,.18)'; g.beginPath(); g.roundRect(-w / 2 + 2, h / 2 - 5, w - 4, 4, 2); g.fill();
      if (srand() < 0.35) { g.strokeStyle = `rgba(55,38,20,${srand(0.15, 0.3)})`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(srand(-w * 0.3, w * 0.3), -h * 0.3); g.lineTo(srand(-w * 0.2, w * 0.2), h * 0.25); g.stroke(); }
      g.restore();
    }
    // little pebbles and dirt in the joints
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${srand() < 0.5 ? '92,72,44' : '210,190,150'},${srand(0.25, 0.5)})`; g.beginPath(); g.ellipse(srand(0, s), srand(0, s), srand(0.8, 2.2), srand(0.6, 1.5), 0, 0, 7); g.fill(); }
    speckle(g, s, 3600, 0.14);
  }),
  flag: paint((g, s) => {
    courses(g, s, 4, 2, 2.4, 198, 242, 160, 0.06);
    g.strokeStyle = 'rgba(110,96,74,.16)'; g.lineWidth = 0.8;
    for (let i = 0; i < 22; i++) { let x = srand(0, s), y = srand(0, s); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += srand(8, 26); y += srand(-12, 12); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(120,100,72,${srand(0.02, 0.06)})`; g.beginPath(); g.arc(srand(0, s), srand(0, s), srand(10, 34), 0, 7); g.fill(); }
    speckle(g, s, 2600, 0.1);
  }),
  earth: paint((g, s) => {
    g.fillStyle = grey(212); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${srand() < 0.55 ? '92,66,32' : '242,228,198'},${srand(0.02, 0.09)})`; g.beginPath(); g.arc(srand(0, s), srand(0, s), srand(4, 26), 0, 7); g.fill(); }
    // cart ruts and foot-worn tracks
    g.strokeStyle = 'rgba(80,56,26,.16)'; g.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) { let x = srand(0, s), y = srand(0, s); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += srand(-10, 10); y += srand(8, 22); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(${srand() < 0.5 ? '248,238,214' : '90,70,40'},${srand(0.2, 0.45)})`; g.beginPath(); g.ellipse(srand(0, s), srand(0, s), srand(0.8, 2.4), srand(0.6, 1.6), 0, 0, 7); g.fill(); }
    // dry straw and tiny chips
    g.strokeStyle = 'rgba(170,140,80,.35)'; g.lineWidth = 0.8;
    for (let i = 0; i < 40; i++) { const x = srand(0, s), y = srand(0, s); g.beginPath(); g.moveTo(x, y); g.lineTo(x + srand(-5, 5), y + srand(-3, 3)); g.stroke(); }
    speckle(g, s, 6000, 0.2);
  }),
  wood: paint((g, s) => {
    for (let x = 0; x < s; x += 25.6) {
      const base = Math.round(srand(150, 218));
      g.fillStyle = grey(base); g.fillRect(x, 0, 23.6, s);
      g.fillStyle = grey(58); g.fillRect(x + 23.6, 0, 2, s);
      g.fillStyle = 'rgba(255,240,210,.12)'; g.fillRect(x + 1.5, 0, 1.6, s);
      for (let k = 0; k < 6; k++) {
        const gx = x + srand(3, 21); g.strokeStyle = `rgba(52,32,14,${srand(0.08, 0.22)})`; g.lineWidth = srand(0.4, 1.1); g.beginPath(); g.moveTo(gx, 0);
        for (let y = 8; y <= s; y += 8) g.lineTo(gx + Math.sin(y * 0.045 + k * 1.7 + x) * srand(0.5, 1.5), y); g.stroke();
      }
      if (srand() < 0.5) { const kx = x + srand(6, 18), ky = srand(10, s - 10); g.strokeStyle = 'rgba(48,28,12,.3)'; g.lineWidth = 0.9; for (let rr = 2.2; rr < 6; rr += 1.8) { g.beginPath(); g.ellipse(kx, ky, rr * 0.7, rr * 1.3, 0, 0, 7); g.stroke(); } g.fillStyle = 'rgba(40,24,10,.35)'; g.beginPath(); g.ellipse(kx, ky, 1.6, 2.4, 0, 0, 7); g.fill(); }
      // nail heads at the ends of the board
      g.fillStyle = 'rgba(40,36,32,.55)'; g.beginPath(); g.arc(x + 12, 6, 1.2, 0, 7); g.fill(); g.beginPath(); g.arc(x + 12, s - 6, 1.2, 0, 7); g.fill();
    }
    speckle(g, s, 2200, 0.16);
  }),
  tile: paint((g, s) => {
    g.fillStyle = '#16283a'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const px = x * 32 + 16, py = y * 32 + 16, kind = (x + y * 3 + x * y) % 4;
      const bg = kind === 0 ? '#1d4d8c' : kind === 1 ? '#27898a' : kind === 2 ? '#173d6a' : '#377b84';
      g.fillStyle = bg; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 2); g.fillRect(x * 32 + 2, y * 32 + 2, 2, 28);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x * 32 + 2, y * 32 + 27, 28, 3); g.fillRect(x * 32 + 27, y * 32 + 2, 3, 28);
      g.save(); g.translate(px, py);
      g.rotate(Math.PI / 4);
      g.fillStyle = kind === 1 ? '#eadfb8' : '#dcc994'; g.fillRect(-7.5, -7.5, 15, 15);
      g.fillStyle = kind === 1 ? '#1d4d8c' : '#27898a'; g.fillRect(-3.8, -3.8, 7.6, 7.6);
      g.rotate(-Math.PI / 4);
      if (kind === 0 || kind === 2) { g.fillStyle = '#c9a45c'; for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); g.beginPath(); g.ellipse(0, -11, 2.4, 4.2, 0, 0, 7); g.fill(); g.restore(); } }
      else { g.fillStyle = '#eadfb8'; g.beginPath(); g.arc(0, 0, 3.2, 0, 7); g.fill(); g.fillStyle = '#c9a45c'; g.beginPath(); g.arc(0, 0, 1.4, 0, 7); g.fill(); }
      g.restore();
    }
    g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 14; i++) g.fillRect(srand(0, s), srand(0, s), srand(4, 14), srand(3, 8));
  }),
  mail: paint((g, s) => {
    g.fillStyle = grey(96); g.fillRect(0, 0, s, s);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const cx = x * 16 + (y % 2) * 8, cy = y * 16 + 8;
      g.strokeStyle = 'rgba(30,30,34,.55)'; g.lineWidth = 3.4; g.beginPath(); g.arc(cx + 0.8, cy + 1, 6, 0, 7); g.stroke();
      g.strokeStyle = grey(Math.round(srand(170, 235))); g.lineWidth = 2.4; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.stroke();
    }
  }),
  cloth: paint((g, s) => {
    g.fillStyle = grey(230); g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 3) {
      g.fillStyle = 'rgba(0,0,0,.075)'; g.fillRect(i, 0, 1, s); g.fillRect(0, i, s, 1);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(i + 1.5, 0, 0.8, s); g.fillRect(0, i + 1.5, s, 0.8);
    }
    // soft folds and sun-faded bands
    for (let i = 0; i < 8; i++) { const x = srand(0, s); g.fillStyle = `rgba(${srand() < 0.5 ? '255,250,238' : '60,48,32'},${srand(0.025, 0.07)})`; g.fillRect(x, 0, srand(4, 16), s); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${srand() < 0.5 ? '255,250,238' : '60,48,32'},${srand(0.02, 0.06)})`; g.fillRect(srand(0, s), 0, srand(0.8, 2.2), s); }
    speckle(g, s, 1800, 0.1);
  }),
};
seed = __texSeed;

/* ---------- static geometry, merged by material so the city draws quickly ---------- */
const KINDS = {
  stone:  { map: 'ashlar', scale: 2.6, rough: 0.95, bump: 0.055 },
  plaster:{ map: 'plaster', scale: 3.2, rough: 1, bump: 0.03 },
  paving: { map: 'cobble', scale: 2.0, rough: 0.95, bump: 0.05 },
  marble: { map: 'flag', scale: 3.2, rough: 0.75, bump: 0.025 },
  earth:  { map: 'earth', scale: 6.5, rough: 1, bump: 0.04 },
  wood:   { map: 'wood', scale: 1.5, rough: 0.9, bump: 0.045 },
  cloth:  { map: 'cloth', scale: 1.2, rough: 1 },
  tile:   { map: 'tile', scale: 2.0, rough: 0.35 },
  plain:  { rough: 0.9 },
  lead:   { rough: 0.5, metal: 0.55 },
  gold:   { rough: 0.25, metal: 1 },
  water:  { rough: 0.08, metal: 0.7 },
  river:  { rough: 0.18 },
  grass:  { rough: 1 },
  lamp:   { material: new THREE.MeshStandardMaterial({ color: 0x3a2410, emissive: 0xffa838 }) },
};
const bins = {}, TILE = HD ? 180 : 170;   // patches of land, so only what is near the eye is drawn
const furniture = [];   // meshes of things inside houses
const scenery = [];     // meshes of everything else built, to be left out when far off
let furnishing = false;
let lift = 0;   // how high the ground stands under whatever is being built
/* Each patch keeps its vertices in compact typed chunks; finishGeometry() joins them into one indexed
   mesh per material. Plain arrays of numbers took more memory than the browser gives the page in HD. */
class GrowF {
  constructor() { this.parts = []; this.buf = null; this.at = 0; this.n = 0; this.next = 0; }
  ensure(k) {
    if (!this.buf || this.at + k > this.buf.length) {
      if (this.buf) this.parts.push(this.buf.subarray(0, this.at));
      let size = Math.max(1024, this.next || 0);
      while (size < k) size *= 2;
      this.buf = new Float32Array(size);
      this.at = 0;
      this.next = Math.min(65536, size * 2);
    }
    return this.buf;
  }
  finish() {
    const out = new Float32Array(this.n);
    let off = 0;
    for (const part of this.parts) { out.set(part, off); off += part.length; }
    if (this.at) out.set(this.buf.subarray(0, this.at), off);
    this.parts = []; this.buf = null;
    return out;
  }
}
class GrowI {
  constructor() { this.parts = []; this.buf = null; this.at = 0; this.n = 0; this.next = 0; }
  ensure(k) {
    if (!this.buf || this.at + k > this.buf.length) {
      if (this.buf) this.parts.push(this.buf.subarray(0, this.at));
      let size = Math.max(1024, this.next || 0);
      while (size < k) size *= 2;
      this.buf = new Uint32Array(size);
      this.at = 0;
      this.next = Math.min(65536, size * 2);
    }
    return this.buf;
  }
  finish() {
    const out = new Uint32Array(this.n);
    let off = 0;
    for (const part of this.parts) { out.set(part, off); off += part.length; }
    if (this.at) out.set(this.buf.subarray(0, this.at), off);
    this.parts = []; this.buf = null;
    return out;
  }
}
const DECOR_TILE = [1e6, 1e6];   // shared far bin for small town dressing, so it adds no draw calls per town
const LAMP_SPOTS = [];            // where the lamps and lit windows stand, for warm pools of light at night
function add(kind, geo, x, y, z, color = 0xffffff, ry = 0, tileAt = null) {
  const p = geo.attributes.position, n = geo.attributes.normal, pa = p.array, na = n.array, count = p.count;
  const cos = ry ? Math.cos(ry) : 1, sin = ry ? Math.sin(ry) : 0;
  let loX = Infinity, hiX = -Infinity, loZ = Infinity, hiZ = -Infinity;
  for (let i = 0; i < pa.length; i += 3) {
    const ox = pa[i], oz = pa[i + 2];
    const wx = (ry ? cos * ox + sin * oz : ox) + x, wz = (ry ? -sin * ox + cos * oz : oz) + z;
    if (wx < loX) loX = wx; if (wx > hiX) hiX = wx;
    if (wz < loZ) loZ = wz; if (wz > hiZ) hiZ = wz;
  }
  // one mesh per material per patch of land, so what is behind you is not drawn
  const size = furnishing ? 24 : TILE, cx = tileAt ? tileAt[0] : (loX + hiX) / 2, cz = tileAt ? tileAt[1] : (loZ + hiZ) / 2;
  const tile = Math.floor(cx / size) + ',' + Math.floor(cz / size);
  const key = kind + '|' + tile + (furnishing ? '|in' : '');
  const b = bins[key] || (bins[key] = { kind, indoor: furnishing, pos: new GrowF(), nor: new GrowF(), uv: new GrowF(), col: new GrowF(), idx: new GrowI(), count: 0 });
  const base = b.count; b.count += count;
  const s = KINDS[kind].scale || 1, c = linear(color), liftY = y + lift;
  if (kind === 'lamp') LAMP_SPOTS.push([x, liftY, z]);
  const v3 = count * 3, v2 = count * 2;
  const P = b.pos.ensure(v3), N = b.nor.ensure(v3), U = b.uv.ensure(v2), C = b.col.ensure(v3);
  let pi = b.pos.at, ni = b.nor.at, ui = b.uv.at, ci = b.col.at;
  for (let i = 0; i < pa.length; i += 3) {
    const ox = pa[i], oy = pa[i + 1], oz = pa[i + 2];
    const px = (ry ? cos * ox + sin * oz : ox) + x, py = oy + liftY, pz = (ry ? -sin * ox + cos * oz : oz) + z;
    let nx = na[i], ny = na[i + 1], nz = na[i + 2];
    if (ry) { const tx = cos * nx + sin * nz; nz = -sin * nx + cos * nz; nx = tx; }
    P[pi++] = px; P[pi++] = py; P[pi++] = pz;
    N[ni++] = nx; N[ni++] = ny; N[ni++] = nz;
    if (Math.abs(ny) > 0.7) { U[ui++] = px / s; U[ui++] = pz / s; }
    else { U[ui++] = (Math.abs(nx) > Math.abs(nz) ? pz : px) / s; U[ui++] = py / s; }
    // a little darkening where walls meet the street, and a slight grain so no surface is one flat colour
    const shade = (Math.abs(ny) > 0.7 ? 1 : 0.72 + 0.28 * clamp((py - lift) / 2.2, 0, 1))
      * (0.975 + 0.05 * Math.sin(px * 0.37 + pz * 0.29 + py * 0.61) * Math.cos(px * 0.21 - pz * 0.43 + py * 0.17));
    C[ci++] = c.r * shade; C[ci++] = c.g * shade; C[ci++] = c.b * shade;
  }
  b.pos.at = pi; b.pos.n += v3; b.nor.at = ni; b.nor.n += v3; b.uv.at = ui; b.uv.n += v2; b.col.at = ci; b.col.n += v3;
  const icount = geo.index ? geo.index.count : count, I = b.idx.ensure(icount);
  let ii = b.idx.at;
  if (geo.index) { const ia = geo.index.array; for (let k = 0; k < icount; k++) I[ii++] = base + ia[k]; }
  else for (let k = 0; k < count; k++) I[ii++] = base + k;
  b.idx.at = ii; b.idx.n += icount;
}
function finishGeometry() {
  for (const key in bins) {
    const b = bins[key], kind = b.kind, k = KINDS[kind], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(b.pos.finish(), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(b.nor.finish(), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(b.uv.finish(), 2));
    g.setAttribute('color', new THREE.BufferAttribute(b.col.finish(), 3));
    g.setIndex(new THREE.BufferAttribute(b.idx.finish(), 1));
    const opts = { vertexColors: true, roughness: k.rough, metalness: k.metal || 0, envMapIntensity: k.metal ? 1 : 0.25 };
    if (k.map) { opts.map = TEX[k.map]; opts.bumpMap = TEX[k.map]; opts.bumpScale = k.bump || 0.04; }
    const m = new THREE.Mesh(g, k.material || (k.material = new THREE.MeshStandardMaterial(opts)));
    m.receiveShadow = true;
    m.castShadow = !['earth', 'paving', 'water', 'river', 'grass'].includes(kind);
    g.computeBoundingSphere();
    if (b.indoor) { m.castShadow = false; furniture.push(m); } else scenery.push(m);
    scene.add(m);
    delete bins[key];
  }
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 12) => cylinderG(a, b, h, n);
const ball = (r, n = 14) => sphereG(r, n, n);
const domeGeo = (r, n = 12) => sphereG(r, n, Math.min(12, Math.max(4, Math.round(n / 2))), 0, Math.PI * 2, 0, Math.PI / 2);

/* ---------- the lie of the land ---------- */
// the summit of the Mount of Olives, east of the city: its ground comes from the real height grid
const OLIVET = { x: 185, z: -15, h: 0 };
// the raised marble court of the Dome of the Rock: the player walks on the platform and its steps
let DOME_DECK = null;
function domeDeckAt(x, z) {
  const cx = 50, cz = -4, A = 18 * Math.cos(Math.PI / 8);
  const dx = x - cx, dz = z - cz;
  if (Math.abs(dx) < A && Math.abs(dz) < A && Math.abs(dx + dz) < A * Math.SQRT2 && Math.abs(dx - dz) < A * Math.SQRT2) return 0.46;
  const step = (d, off) => {
    if (d < A || d >= A + 4) return null;
    const k = 4 - Math.floor((d - A) / 0.8);
    if (Math.abs(off) >= 4.5 - 0.2 * k) return null;
    return 0.102 + 0.09 * k;
  };
  if (dz > 0) { const y = step(dz, dx); if (y !== null) return y; }
  if (dz < 0) { const y = step(-dz, dx); if (y !== null) return y; }
  if (dx < 0) { const y = step(-dx, dz); if (y !== null) return y; }
  return null;
}
function height(x, z, bare) {   // bare: the ground itself, under any bridge
  if (x > 125000) return 0;   // the rooms indoors are built flat, far off the edge of the land
  if (!bare) {
    const deck = platformAt(x, z); if (deck) return deck.y;
    if (DOME_DECK) { const y = DOME_DECK(x, z); if (y !== null) return y; }
  }
  return Terrain.sample(x, z);
}
OLIVET.h = height(OLIVET.x, OLIVET.z);

/* ---------- solid things you cannot walk through ---------- */
const solids = [];
// filed by the patch of ground they stand on, so that only the near ones are ever looked at
const patches = new Map(), PATCH = 16, EDGE = 1.5;
function eachPatch(x0, z0, x1, z1, fn) {
  for (let j = Math.floor(z0 / PATCH); j <= Math.floor(z1 / PATCH); j++) for (let i = Math.floor(x0 / PATCH); i <= Math.floor(x1 / PATCH); i++) fn(j * 4096 + i);
}
const patchesOf = (s, fn) => { const ex = Math.abs(s.cos) * s.hx + Math.abs(s.sin) * s.hz + EDGE, ez = Math.abs(s.sin) * s.hx + Math.abs(s.cos) * s.hz + EDGE; eachPatch(s.x - ex, s.z - ez, s.x + ex, s.z + ez, fn); };
function solid(x, z, w, d, h, a = 0) {
  const s = { x, z, hx: w / 2, hz: d / 2, a, h: h + lift, y0: lift, cos: Math.cos(a), sin: Math.sin(a) };
  solids.push(s);
  patchesOf(s, k => { const list = patches.get(k); if (list) list.push(s); else patches.set(k, [s]); });
  return s;
}
function unsolid(s) {
  const i = solids.indexOf(s);
  if (i >= 0) solids.splice(i, 1);
  patchesOf(s, k => { const list = patches.get(k), n = list ? list.indexOf(s) : -1; if (n >= 0) list.splice(n, 1); });
}
const NONE = [];
const solidsAt = (x, z) => patches.get(Math.floor(z / PATCH) * 4096 + Math.floor(x / PATCH)) || NONE;
function pushOut(p, r) {
  // a few passes, so being pushed clear of one wall never leaves you inside the next
  for (let pass = 0; pass < 3; pass++) {
    let hit = false;
    for (const s of solidsAt(p.x, p.z)) {
      const dx = p.x - s.x, dz = p.z - s.z;
      if (Math.abs(dx) > s.hx + s.hz + r || Math.abs(dz) > s.hx + s.hz + r) continue;
      let lx = dx * s.cos - dz * s.sin, lz = dx * s.sin + dz * s.cos;
      const ox = s.hx + r - Math.abs(lx), oz = s.hz + r - Math.abs(lz);
      if (ox <= 0 || oz <= 0) continue;
      if (ox < oz) lx += lx < 0 ? -ox : ox; else lz += lz < 0 ? -oz : oz;
      p.x = s.x + lx * s.cos + lz * s.sin;
      p.z = s.z - lx * s.sin + lz * s.cos;
      hit = true;
    }
    if (!hit) break;
  }
}
function insideSolid(p, pad = 0.3, narrow = 0) {   // narrow: ignore things thinner than this
  const hit = s => {
    if (p.y > s.h || s.hx + s.hz < narrow) return false;
    const dx = p.x - s.x, dz = p.z - s.z;
    return Math.abs(dx * s.cos - dz * s.sin) < s.hx + pad && Math.abs(dx * s.sin + dz * s.cos) < s.hz + pad;
  };
  if (pad <= EDGE) return solidsAt(p.x, p.z).some(hit);
  let found = false;
  eachPatch(p.x - pad, p.z - pad, p.x + pad, p.z + pad, k => { found ||= (patches.get(k) || NONE).some(hit); });
  return found;
}
const ground = (x, z) => height(x, z) - lift;   // the lie of the land, as a builder sees it

/* ---------- grounding buildings and keeping them clear of roads ---------- */
// Every building stands on the lowest ground under its footprint, sunk a little so no gap shows on a slope.
const STRUCTS = [];   // footprints of the buildings, walls and landmarks, for checking
function footBase(x, z, w = 0, d = 0, ry = 0, sink = 0.22) {
  const hw = w / 2, hd = d / 2, c = Math.cos(ry), s = Math.sin(ry);
  let lo = Infinity;
  if (!w && !d) {
    if (!Terrain.wet(x, z)) lo = height(x, z);
  } else {
    const nx = Math.min(7, Math.max(2, Math.ceil(w / 2.5) + 1)), nz = Math.min(7, Math.max(2, Math.ceil(d / 2.5) + 1));
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
      const ox = -hw + w * i / nx, oz = -hd + d * k / nz;
      const wx = x + c * ox + s * oz, wz = z - s * ox + c * oz;
      if (Terrain.wet(wx, wz)) continue;
      const h = height(wx, wz);
      if (h < lo) lo = h;
    }
  }
  if (!isFinite(lo)) lo = height(x, z);
  // a very steep or broken footprint does not sink a whole building into the earth
  lo = Math.max(lo, height(x, z) - 6);
  return lo - sink;
}
function noteStruct(kind, x, z, w, d, ry = 0, base = lift) {
  const s = { kind, x, z, w, d, a: ry || 0, base };
  STRUCTS.push(s);
  return s;
}

// roads are indexed by squares so the building plots can search hundreds of them quickly
let roadCache = null;
function roadGrid() {
  if (roadCache && roadCache.count === ROADS.length) return roadCache;
  const CELL = 80, grid = new Map();
  const put = (ax, az, bx, bz, w) => {
    const reach = w / 2 + 30;
    for (let j = Math.floor((Math.min(az, bz) - reach) / CELL); j <= Math.floor((Math.max(az, bz) + reach) / CELL); j++)
      for (let i = Math.floor((Math.min(ax, bx) - reach) / CELL); i <= Math.floor((Math.max(ax, bx) + reach) / CELL); i++) {
        const k = j * 4096 + i, list = grid.get(k);
        if (list) list.push([ax, az, bx, bz, w]); else grid.set(k, [[ax, az, bx, bz, w]]);
      }
  };
  for (const [a, b, w] of ROADS) put(a[0], a[1], b[0], b[1], w);
  for (const s of STREETS) put(s.from[0], s.from[1], s.to[0], s.to[1], s.w);
  roadCache = { count: ROADS.length, CELL, grid };
  return roadCache;
}
const pointSeg = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};
const sideOf = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
function segSeg(ax, az, bx, bz, cx, cz, dx, dz) {
  const a = sideOf(ax, az, bx, bz, cx, cz), b = sideOf(ax, az, bx, bz, dx, dz);
  const c = sideOf(cx, cz, dx, dz, ax, az), d = sideOf(cx, cz, dx, dz, bx, bz);
  if (((a > 0) !== (b > 0)) && ((c > 0) !== (d > 0))) return 0;
  return Math.min(pointSeg(ax, az, cx, cz, dx, dz), pointSeg(bx, bz, cx, cz, dx, dz), pointSeg(cx, cz, ax, az, bx, bz), pointSeg(dx, dz, ax, az, bx, bz));
}
function segRectDist(x, z, hw, hd, ry, ax, az, bx, bz) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const dx0 = ax - x, dz0 = az - z, dx1 = bx - x, dz1 = bz - z;
  const lax = c * dx0 - s * dz0, laz = s * dx0 + c * dz0, lbx = c * dx1 - s * dz1, lbz = s * dx1 + c * dz1;
  const inBox = (px, pz) => Math.abs(px) <= hw && Math.abs(pz) <= hd;
  if (inBox(lax, laz) || inBox(lbx, lbz)) return 0;
  return Math.min(
    segSeg(lax, laz, lbx, lbz, -hw, -hd, hw, -hd), segSeg(lax, laz, lbx, lbz, hw, -hd, hw, hd),
    segSeg(lax, laz, lbx, lbz, hw, hd, -hw, hd), segSeg(lax, laz, lbx, lbz, -hw, hd, -hw, -hd));
}
/** True if a building footprint (or a circle of radius `r` if w is 0) clears every road and street by `margin`. */
function clearOfRoads(x, z, w, d, ry = 0, margin = 1.2) {
  const hw = w / 2, hd = d / 2, R = Math.hypot(hw, hd) + 40;
  const { CELL, grid } = roadGrid(), c = Math.cos(ry), s = Math.sin(ry);
  const ex = Math.abs(c) * hw + Math.abs(s) * hd, ez = Math.abs(s) * hw + Math.abs(c) * hd;
  for (let j = Math.floor((z - ez - 12) / CELL); j <= Math.floor((z + ez + 12) / CELL); j++)
    for (let i = Math.floor((x - ex - 12) / CELL); i <= Math.floor((x + ex + 12) / CELL); i++) {
      for (const [ax, az, bx, bz, rw] of grid.get(j * 4096 + i) || NONE) {
        if (segRectDist(x, z, hw, hd, ry, ax, az, bx, bz) < rw / 2 + margin) return false;
      }
    }
  return true;
}
/* Nearest open spot to (x, z) for a footprint w x d that clears roads, water and existing solids. */
function roadFreeSpot(x, z, w, d, margin = 1.5, maxR = 60, ry = 0, pad = 1.5) {
  const ok = (px, pz) => !Terrain.wet(px, pz) && clearOfRoads(px, pz, w, d, ry, margin)
    && !insideSolid(new THREE.Vector3(px, height(px, pz) + 0.6, pz), pad);
  if (ok(x, z)) return [x, z];
  const step = Math.max(2, Math.min(5, Math.min(w, d) * 0.35 || 4));
  for (let r = step; r <= maxR; r += step) {
    const n = Math.max(8, Math.round(2 * Math.PI * r / (step * 1.6)));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + (r % (step * 2) ? 0.37 : 0);
      const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      if (ok(px, pz)) return [px, pz];
    }
  }
  return null;
}
function block(kind, x, z, w, h, d, color, ry = 0) {
  const base = footBase(x, z, w, d, ry);
  const y = base - lift;
  add(kind, box(w, h, d), x, y + h / 2, z, color, ry);
  const s = solid(x, z, w, d, y + h, ry);
  if (h >= 1.2 && Math.max(w, d) >= 2) { s.build = true; noteStruct('block', x, z, w, d, ry, base); }
  return s;
}

/* ---------- the plan of the city ---------- */
const WALL = [[-170, -70], [-170, -180], [-60, -200], [80, -178], [84, 58], [30, 66], [-40, 90], [-150, 92], [-176, 2]];
function along(seg, t) {
  const a = WALL[seg], b = WALL[(seg + 1) % WALL.length];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
const GATES = [
  { seg: 7, t: 0.889, name: "David's Gate", open: true },
  { seg: 2, t: 0.33, name: "St Stephen's Gate", open: true },
  { seg: 3, t: 0.576, name: 'Jehoshaphat Gate', open: true },
  { seg: 3, t: 0.737, name: 'Golden Gate', open: true },
  { seg: 4, t: 0.75, name: "Tanners' Gate", open: true },
  { seg: 5, t: 0.85, name: 'Zion Gate', open: true },
];
const STREETS = [
  { from: [-174, 12.2], to: [20, 12], w: 7, name: 'David Street' },
  { from: [-14, -192], to: [-14, 52], w: 7, name: 'Cardo' },
  { from: [-110, -184], to: [-110, 84], w: 6, name: 'Street of the Armenians' },
  { from: [-163, -112], to: [75, -112], w: 6, name: 'Bezetha Street' },
  { from: [-168, -38], to: [-58, -38], w: 5, name: '' },
  { from: [-155, 52], to: [-30, 52], w: 5, name: 'Smiths Street' },
  { from: [-14, -42], to: [81, -42], w: 6, name: "Jehoshaphat Street" },
  { from: [-30, 86], to: [-30, 12], w: 6, name: 'Zion Street' },
  { from: [-30, 52], to: [43, 52], w: 5, name: 'Tanners Street' },
  { from: [43, 52], to: [43.5, 64], w: 5, name: '' },
  { from: [-60, -38], to: [-14, -38], w: 5, name: 'Patriarch Street' },
];
const LANDMARKS = [
  { name: "David's Gate", at: [-170, 12], r: 9, note: 'The pilgrim road from Jaffa enters the city here.' },
  { name: 'Tower of David', at: [-70, 27], r: 15, note: 'The citadel that guards the western wall.' },
  { name: 'Church of the Holy Sepulchre', at: [-38, -12], r: 20, note: 'Enlarged by the Crusaders and consecrated in 1149.' },
  { name: "Patriarch's Pool", at: [-62, -4], r: 10, note: 'A reservoir that waters the Christian quarter.' },
  { name: 'Triple Market', at: [-14, -8], r: 13, note: 'Spice sellers, cooks and herbalists crowd these streets.' },
  { name: 'Dome of the Rock', at: [50, -4], r: 24, note: 'Built about 691. The Crusaders call it the Temple of the Lord.' },
  { name: 'Al-Aqsa Mosque', at: [50, 37], r: 19, note: 'Headquarters of the Knights Templar in these years.' },
  { name: 'Golden Gate', at: [80, -4], r: 9, note: 'The sealed gate in the eastern wall.' },
  { name: "St Stephen's Gate", at: [-14, -189], r: 9, note: 'The north road to Nablus and Damascus. Today, Damascus Gate.' },
  { name: 'Jehoshaphat Gate', at: [79, -42], r: 9, note: 'The way down to the Mount of Olives. Today, the Lions Gate.' },
  { name: 'Zion Gate', at: [-30, 83], r: 9, note: 'The southern way to Mount Zion.' },
];
LANDMARKS.push(
  { name: 'Bezetha', at: [20, -140], r: 40, note: 'The new northern quarter, crowded with craftsmen.' },
  { name: 'Armenian Quarter', at: [-130, 40], r: 34, note: 'Gardens and workshops in the western city.' },
  { name: 'Mamilla Pool', at: [-240, -30], r: 24, note: 'A great reservoir on the road west of the city.' },
  { name: 'Caravanserai', at: [-235, 46], r: 22, note: 'Caravans water their camels here before they enter.' },
  { name: "St Stephen's Church", at: [8, -233], r: 17, note: 'Where Stephen, the first Christian martyr, is said to have died.' },
  { name: 'Gethsemane', at: [118, -27], r: 15, note: 'An olive garden at the foot of the Mount of Olives.' },
  { name: 'Tomb of the Virgin', at: [110, -55], r: 13, note: 'A church in the valley, kept by monks.' },
  { name: 'Mount of Olives', at: [185, -15], r: 28, note: 'Look back from the summit over the whole city.' },
  { name: "Absalom's Pillar", at: [110, 30], r: 18, note: 'Ancient tombs cut from the rock of the Kidron Valley.' },
  { name: 'Pool of Siloam', at: [58, 99], r: 15, note: 'Fed by a spring through an ancient tunnel.' },
  { name: 'Mount Zion', at: [-55, 116], r: 20, note: 'The Church of Saint Mary stands on the southern hill.' },
  { name: 'Bethlehem', at: [-40, 345], r: 55, note: 'The Church of the Nativity draws pilgrims from every land.' },
  { name: 'Bethany', at: [330, 35], r: 40, note: 'A village beyond the Mount of Olives, on the road to Jericho.' },
  { name: 'Red Ascent', at: [420, -45], r: 40, note: 'A desert pass where robbers wait for travellers.' },
  { name: 'Jericho', at: [430, 105], r: 45, note: 'The city of palms, below the hills.' },
  { name: 'River Jordan', at: [591, 40], r: 34, note: 'Pilgrims bathe here, and the road to Kerak crosses at the ford.' },
  { name: 'Ein Karem', at: [-400, 115], r: 45, note: 'A green village of springs and terraces.' },
  { name: 'Belmont Castle', at: [-400, -235], r: 45, note: 'A Frankish fortress watching the western road.' },
  { name: 'Northern Inn', at: [-35, -385], r: 35, note: 'The last water on the road to Nablus.' },
  { name: 'Horns of Hattin', at: [385, -395], r: 75, note: 'Two dry hills above Galilee. Here the kingdom was lost in 1187.' },
  { name: "Saladin's Camp", at: [255, -295], r: 45, note: 'The tents of the sultan of Egypt and Syria.' },
  { name: 'Desert Monastery', at: [270, 320], r: 40, note: 'Monks have held these cliffs for seven hundred years.' },
);
const mapShapes = { houses: [], big: [], fields: [] };

function segDist(px, pz, a, b) {
  const vx = b[0] - a[0], vz = b[1] - a[1];
  const t = clamp(((px - a[0]) * vx + (pz - a[1]) * vz) / (vx * vx + vz * vz), 0, 1);
  return Math.hypot(px - a[0] - vx * t, pz - a[1] - vz * t);
}
function insideWalls(x, z) {
  let inside = false;
  for (let i = 0, j = WALL.length - 1; i < WALL.length; j = i++) {
    const [ax, az] = WALL[i], [bx, bz] = WALL[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

const STONE = 0xe6cfa0, STONE2 = 0xd4b886, WOOD = 0x8a5c34;

function buildGround() {
  // the beaten earth inside the walls
  const shape = new THREE.Shape(WALL.map(([x, z]) => new THREE.Vector2(x, -z)));
  const floor = new THREE.ShapeGeometry(shape);
  floor.rotateX(-Math.PI / 2);
  add('paving', floor, 0, -0.012, 0, 0xc2a67c);
  STREETS.forEach((s, i) => {
    const dx = s.to[0] - s.from[0], dz = s.to[1] - s.from[1], len = Math.hypot(dx, dz);
    const g = new THREE.PlaneGeometry(len + s.w, s.w);
    g.rotateX(-Math.PI / 2);
    add('paving', g, (s.from[0] + s.to[0]) / 2, 0.01 + i * 0.0012, (s.from[1] + s.to[1]) / 2, 0xe6d0a6, Math.atan2(-dz, dx));
  });
}

function merlons(x, z, len, a, y, depth, color) {
  for (let d = -len / 2 + 0.9; d < len / 2 - 0.4; d += 2.9) {
    const px = x + d * Math.cos(a), pz = z - d * Math.sin(a);
    add('stone', box(1.1, 0.9, depth), px, y + 0.45, pz, color, a);
    add('stone', box(1.24, 0.14, depth + 0.07), px, y + 0.94, pz, STONE2, a);       // cap stone
    add('plain', box(0.18, 0.34, depth + 0.04), px, y + 0.42, pz, 0x2a1d12, a);      // loophole
  }
}
function tower(x, z, w, h, a = 0, color = STONE2) {
  const was = lift;
  lift = footBase(x, z, w + 0.9, w + 0.9, a);
  block('stone', x, z, w, h, w, color, a);
  // a battered plinth and a corbelled parapet give the tower a stronger silhouette
  add('stone', box(w + 0.55, 1.1, w + 0.55), x, 0.55, z, STONE2, a);
  add('stone', box(w + 0.9, 0.34, w + 0.9), x, h - 0.5, z, STONE2, a);
  add('stone', box(w + 0.62, 0.5, w + 0.62), x, h + 0.25, z, STONE, a);
  const half = w / 2;
  for (const [lx, lz, rot] of [[0, half, 0], [0, -half, 0], [half, 0, Math.PI / 2], [-half, 0, Math.PI / 2]]) {
    merlons(x + lx * Math.cos(a) + lz * Math.sin(a), z - lx * Math.sin(a) + lz * Math.cos(a), w, a + rot, h + 0.5, 0.5, STONE);
  }
  for (const s of [-1, 1]) {
    const px = x + s * Math.cos(a) * w * 0.2, pz = z - s * Math.sin(a) * w * 0.2;
    add('plain', box(0.26, 1.15, w + 0.1), px, h * 0.66, pz, 0x241810, a);
    add('stone', box(0.4, 0.14, w + 0.16), px, h * 0.66 - 0.62, pz, STONE, a);
    add('stone', box(0.4, 0.14, w + 0.16), px, h * 0.66 + 0.62, pz, STONE, a);
  }
  for (const s of [-1, 1]) add('plain', box(0.2, 0.95, w + 0.06), x + s * Math.sin(a) * w * 0.2, h * 0.34, z + s * Math.cos(a) * w * 0.2, 0x241810, a + Math.PI / 2);
  if (HD) {
    for (const y of [h * 0.5, h * 0.82]) add('stone', box(w + 0.18, 0.16, w + 0.18), x, y, z, STONE, a);   // string courses
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // dressed corner stones
      const cx = x + a * 0 + (sx * Math.cos(a) + sz * Math.sin(a)) * (w / 2 - 0.02), cz = z + (-sx * Math.sin(a) + sz * Math.cos(a)) * (w / 2 - 0.02);
      add('stone', box(0.5, h - 0.4, 0.5), cx, h / 2, cz, STONE, a);
    }
    for (const s of [-1, 1]) add('plain', box(w + 0.04, 0.8, 0.14), x + s * Math.sin(a) * w * 0.2, h * 0.34, z + s * Math.cos(a) * w * 0.2, 0x1c120c, a + Math.PI / 2);
    for (let k = -half + 0.5; k < half - 0.3; k += 1.8) for (const s of [-1, 1]) {   // corbels under the parapet
      add('stone', box(0.24, 0.36, 0.34), x + k * Math.cos(a) + s * half * Math.sin(a), h - 0.12, z - k * Math.sin(a) + s * half * Math.cos(a), STONE2, a);
    }
  }
  noteStruct('tower', x, z, w + 0.9, w + 0.9, a, lift);
  lift = was;
}
function door(x, z, a, w, h) {   // standing open: darkness within, a leaf flung back to either side
  add('plain', box(w, h, 0.3), x, h / 2, z, 0x140d08, a);
  add('plain', new THREE.CylinderGeometry(w / 2, w / 2, 0.3, 16, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), x, h, z, 0x140d08, a);
  // dressed stones round the arch
  for (let i = 0; i < 7; i++) {
    const th = Math.PI * (i + 0.5) / 7, sx = Math.cos(th), sy = Math.sin(th);
    const g = box(0.28, 0.36, 0.46); g.rotateZ(th - Math.PI / 2);
    add('stone', g, x + Math.cos(a) * sx * (w / 2 + 0.16), h + sy * (w / 2 + 0.16), z - Math.sin(a) * sx * (w / 2 + 0.16), STONE2, a);
  }
  for (const s of [-1, 1]) {
    add('stone', box(0.34, h + 0.05, 0.42), x + Math.cos(a) * s * (w / 2 + 0.16), (h + 0.05) / 2, z - Math.sin(a) * s * (w / 2 + 0.16), STONE2, a);
    const off = s * w * 0.78;
    const lx = x + Math.cos(a) * off, lz = z - Math.sin(a) * off;
    add('wood', box(w / 2, h, 0.34), lx, h / 2, lz, WOOD, a);
    // boards, iron straps and studs on the open leaf
    for (let k = -1; k <= 1; k++) add('wood', box(0.045, h - 0.16, 0.37), lx + Math.cos(a) * k * w * 0.14, h / 2, lz - Math.sin(a) * k * w * 0.14, 0x5a3a1c, a);
    for (const y of [h * 0.25, h * 0.76]) {
      add('plain', box(w / 2 + 0.03, 0.11, 0.38), lx, y, lz, 0x3a3632, a);
      for (let k = -1; k <= 1; k++) add('plain', new THREE.SphereGeometry(0.035, 6, 5), lx + Math.cos(a) * k * w * 0.2, y, lz - Math.sin(a) * k * w * 0.2, 0x8a8680);
    }
  }
  add('stone', box(w + 0.7, 0.13, 0.85), x, 0.065, z, STONE2, a);   // worn threshold
}

function buildWalls() {
  const H = 8;
  WALL.forEach((p, i) => {
    const q = WALL[(i + 1) % WALL.length];
    const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), a = Math.atan2(-dz, dx);
    const piece = (from, to) => {
      if (to - from < 0.5) return;
      const seglen = to - from, m = (from + to) / 2 / len, x = p[0] + dx * m, z = p[1] + dz * m;
      block('stone', x, z, seglen, H, 2.4, STONE, a);
      // battered plinth, string course and the cap under the battlements
      add('stone', box(seglen, 1.15, 3.05), x, 0.57, z, STONE2, a);
      add('stone', box(seglen, 0.26, 2.86), x, 4.7, z, STONE2, a);
      add('stone', box(seglen, 0.35, 2.95), x, H - 0.4, z, STONE2, a);
      add('stone', box(seglen, 0.16, 2.7), x, H + 0.05, z, STONE, a);
      merlons(x, z, seglen, a, H, 2.4, STONE);
      // loopholes along the wall, with stone sills on the finer setting
      const step = HD ? 5.4 : 10.5;
      for (let d = from + step * 0.6; d < to - 1.5; d += step) {
        const px = p[0] + dx * d / len, pz = p[1] + dz * d / len;
        for (const side of [-1, 1]) {
          add('plain', box(0.24, 1.0, 0.1), px + Math.sin(a) * side * 1.23, 5.75, pz + Math.cos(a) * side * 1.23, 0x231810, a);
          if (HD) {
            add('stone', box(0.48, 0.13, 0.2), px + Math.sin(a) * side * 1.24, 5.16, pz + Math.cos(a) * side * 1.24, STONE2, a);
            add('stone', box(0.48, 0.13, 0.2), px + Math.sin(a) * side * 1.24, 6.34, pz + Math.cos(a) * side * 1.24, STONE2, a);
          }
        }
      }
      if (HD) for (let d = from + 4.2; d < to - 3; d += 11) {   // shallow buttresses on both faces
        const px = p[0] + dx * d / len, pz = p[1] + dz * d / len;
        for (const side of [-1, 1]) add('stone', box(0.75, H - 1.2, 0.5), px + Math.sin(a) * side * 1.42, (H - 1.2) / 2, pz + Math.cos(a) * side * 1.42, STONE2, a);
      }
    };
    let start = 0;
    for (const g of GATES.filter(g => g.seg === i).sort((a, b) => a.t - b.t)) {
      const c = g.t * len, [gx, gz] = along(i, g.t), ux = dx / len, uz = dz / len;
      // open the wall wide enough for every street that comes through the gate
      let half = 3;
      for (const st of STREETS) {
        if (pointSeg(gx, gz, st.from[0], st.from[1], st.to[0], st.to[1]) > 7) continue;
        const sx = st.to[0] - st.from[0], sz = st.to[1] - st.from[1], sl = Math.hypot(sx, sz) || 1;
        const sin = Math.abs(ux * sz / sl - uz * sx / sl);
        half = Math.max(half, (st.w / 2 + 1.6) / Math.max(0.35, sin));
      }
      piece(start, c - half);
      start = c + half;
      const offT = half + 2.55, gw = 2 * half + 1.0;
      for (const s of [-1, 1]) {
        const tx = gx + ux * s * offT, tz = gz + uz * s * offT;
        tower(tx, tz, 4.1, 12.2, a);
        // a pennant on each gate tower
        add('wood', cyl(0.05, 0.06, 2.0, 6), tx, 14.1, tz, 0x5a3a1c);
        add('cloth', box(0.06, 1.0, 0.07), tx + Math.sin(a) * 0, 14.55, tz - Math.cos(a) * 0.62, 0x9a3328, a);
        add('cloth', box(0.05, 0.26, 0.42), tx + Math.cos(a) * 0.2, 14.68, tz - Math.sin(a) * 0.2, 0xd8b050, a);
      }
      add('stone', box(gw, 3.4, 3.2), gx, 7.15, gz, STONE, a);
      add('stone', box(gw + 0.9, 0.32, 3.8), gx, 8.7, gz, STONE2, a);
      for (let k = -half + 0.6; k <= half - 0.6; k += 0.8) for (const s of [-1, 1]) add('stone', box(0.24, 0.38, 0.34), gx + Math.cos(a) * k + Math.sin(a) * s * 1.62, 8.45, gz - Math.sin(a) * k + Math.cos(a) * s * 1.62, STONE2, a);
      merlons(gx, gz, gw, a, 9.0, 3.2, STONE);
      const archR = Math.max(2.6, half - 0.4), vr = archR + 0.42;
      add('stone', new THREE.TorusGeometry(archR, 0.45, 6, 18, Math.PI), gx, 3.1, gz, STONE2, a);
      // voussoirs round the gate arch, and the great doors folded back open
      for (let k = 0; k < 9; k++) {
        const th = Math.PI * (k + 0.5) / 9, vg = box(0.36, 0.52, 0.5); vg.rotateZ(th - Math.PI / 2);
        add('stone', vg, gx + Math.cos(a) * Math.cos(th) * vr, 3.1 + Math.sin(th) * vr, gz - Math.sin(a) * Math.cos(th) * vr, STONE2, a);
      }
      for (const s of [-1, 1]) {
        const lx = gx + ux * s * (half + 0.35), lz = gz + uz * s * (half + 0.35);
        add('wood', box(0.24, 4.2, 2.1), lx, 2.15, lz, 0x5a3a1c, a + Math.PI / 2);
        for (const y of [1.2, 3.1]) {
          add('plain', box(0.28, 0.16, 2.14), lx, y, lz, 0x302e2c, a + Math.PI / 2);
          for (const off of [-0.7, 0, 0.7]) add('plain', new THREE.SphereGeometry(0.055, 6, 5), lx + ux * off, y, lz + uz * off, 0x8a8680);
        }
        add('wood', cyl(0.06, 0.06, 2.0, 6), gx + Math.cos(a) * s * half * 0.48, 3.0, gz - Math.sin(a) * s * half * 0.48, 0x5a3a1c, a);
        add('lamp', ball(0.13, 8), gx + Math.cos(a) * s * half * 0.48, 2.1, gz - Math.sin(a) * s * half * 0.48, 0xffb050);
      }
      mapShapes.big.push({ x: gx, z: gz, w: gw + 1.6, d: 4, a, c: '#8a5a2a' });
    }
    piece(start, len);
    tower(p[0], p[1], 5.5, 11, a);
    for (let d = 26; d < len - 16; d += 34) {
      const t = d / len;
      if (GATES.every(g => g.seg !== i || Math.abs(g.t - t) * len > 11)) tower(p[0] + dx * t, p[1] + dz * t, 4.2, 10, a);
    }
  });
}

function dome(kind, x, y, z, r, color, squash = 1) {
  add(kind, domeGeo(r).scale(1, squash, 1), x, y, z, color);
  add(kind, ball(r * 0.08, 6), x, y + r * squash + r * 0.05, z, color);
}
function ring(n, r, x, z, fn) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; fn(x + Math.sin(a) * r, z + Math.cos(a) * r, a); }
}
function cross(x, y, z) {
  add('gold', box(0.18, 1.6, 0.18), x, y + 0.8, z, 0xd8b050);
  add('gold', box(0.9, 0.18, 0.18), x, y + 1.15, z, 0xd8b050);
}

function buildSepulchre() {
  // rotunda to the west, church to the east, courtyard and bell tower to the south
  const RX = -44, RZ = -18;
  add('stone', cyl(7.2, 7.2, 11, 28), RX, 5.5, RZ, STONE);
  solid(RX, RZ, 12.5, 12.5, 11);
  // plinth, cornice and a ring of engaged marble columns round the rotunda
  add('stone', cyl(7.55, 7.75, 1.0, 28), RX, 0.5, RZ, STONE2);
  add('stone', cyl(7.62, 7.62, 0.42, 28), RX, 7.3, RZ, STONE2);
  add('stone', cyl(7.6, 7.6, 0.5, 28), RX, 11.2, RZ, STONE2);
  ring(16, 7.35, RX, RZ, (x, z, a) => {
    add('marble', cyl(0.2, 0.24, 5.7, 10), x, 4.15, z, 0xe9dcc0);
    add('marble', box(0.48, 0.2, 0.48), x, 1.35, z, 0xeadfc4, a);
    add('marble', box(0.58, 0.24, 0.58), x, 6.9, z, 0xe9dcc0, a);
    add('stone', box(0.72, 1.15, 0.16), x, 8.7, z, 0x2a1d12, a);
    add('stone', new THREE.TorusGeometry(0.4, 0.12, 5, 10, Math.PI), x, 9.27, z, STONE2, a);
  });
  add('stone', cyl(5.4, 5.6, 2.4, 24), RX, 12.6, RZ, STONE);
  ring(12, 5.55, RX, RZ, (x, z, a) => {
    add('plain', box(0.7, 1.3, 0.2), x, 12.6, z, 0x2a1d12, a);
    add('stone', box(0.92, 0.13, 0.24), x, 11.92, z, STONE2, a);
  });
  dome('lead', RX, 13.8, RZ, 5.5, 0x8d97a0);
  // ribs on the lead dome and a little lantern at its crown
  if (HD) for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, pts = [];
    for (let k = 0; k <= 6; k++) { const f = k / 6 * Math.PI * 0.46, r = 5.52 * Math.cos(f); pts.push(new THREE.Vector3(RX + Math.sin(a) * r, 13.8 + 5.52 * Math.sin(f), RZ + Math.cos(a) * r)); }
    add('lead', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.075, 5, false), 0, 0, 0, 0x7d868e);
  }
  add('stone', cyl(1.25, 1.4, 1.3, 12), RX, 19.05, RZ, STONE);
  dome('lead', RX, 19.7, RZ, 1.25, 0x8d97a0, 0.9);
  cross(RX, 21.0, RZ);
  // the church to the east, with a gabled lead roof and lantern
  block('stone', -32, -18, 14, 9, 11, STONE);
  add('stone', box(14.5, 0.45, 11.5), -32, 8.9, -18, STONE2);
  // two slopes of lead over the nave
  for (const s of [-1, 1]) { const g = box(6.2, 0.18, 11.8); g.rotateZ(s * 0.62); add('lead', g, -32 + s * 2.05, 10.35, -18, 0x8d97a0); }
  add('stone', cyl(4.35, 4.45, 1.1, 20), -32, 11.4, -18, STONE);
  ring(10, 4.4, -32, -18, (x, z, a) => add('plain', box(0.5, 0.85, 0.16), x, 11.45, z, 0x2a1d12, a));
  add('lead', cyl(4.6, 4.6, 0.2, 20), -32, 11.98, -18, 0x8d97a0);
  dome('lead', -32, 12.05, -18, 4.15, 0x8d97a0, 0.95);
  add('gold', ball(0.26, 10), -32, 16.35, -18, 0xd8b050);
  cross(-32, 16.5, -18);
  // the small eastern apse chapel
  add('stone', cyl(3.05, 3.15, 8.2, 18), -25, 4.1, -18, STONE2);
  add('stone', new THREE.TorusGeometry(3.1, 0.18, 6, 18).rotateX(Math.PI / 2), -25, 8.15, -18, STONE);
  dome('lead', -25, 8, -18, 3, 0x8d97a0);
  cross(-25, 11.05, -18);
  // south front: pilasters, carved portal, rose window and a pair of arched doors
  for (const x of [-40.2, -37, -32.6, -29.4, -26]) add('stone', box(0.55, 9.0, 0.4), x, 4.5, -12.35, STONE2);
  add('stone', new THREE.TorusGeometry(1.65, 0.3, 6, 16, Math.PI), -37, 3.2, -12.22, STONE2);
  add('stone', new THREE.TorusGeometry(1.65, 0.3, 6, 16, Math.PI), -32.6, 3.2, -12.22, STONE2);
  for (let k = 0; k < 7; k++) { const th = Math.PI * (k + 0.5) / 7; const g = box(0.34, 0.26, 0.42); g.rotateZ(th - Math.PI / 2); add('stone', g, -34.8 + Math.cos(th) * 1.5, 5.7 + Math.sin(th) * 1.5, -12.25, 0xe8d6b0); }
  for (const x of [-37, -32.6]) {
    door(x, -12.3, 0, 2.6, 3);
    add('plain', box(1.4, 1.8, 0.2), x, 6.2, -12.4, 0x2a1d12);
  }
  for (let k = 0; k < 4; k++) add('stone', box(7.2 - k * 0.35, 0.16, 0.55), -34.8, 0.08 + k * 0.16, -12.75 - k * 0.5, STONE2);   // steps to the court
  for (const s of [-1, 1]) {
    add('marble', cyl(0.42, 0.48, 4.4, 10), -34.8 + s * 4.4, 2.2, -12.5, 0xe9dcc0);
    add('marble', box(1.05, 0.24, 1.05), -34.8 + s * 4.4, 0.12, -12.5, 0xe8dcc0);
    add('marble', box(1.15, 0.3, 1.15), -34.8 + s * 4.4, 4.5, -12.5, 0xf0e2c4);
  }
  add('wood', box(2.6, 0.32, 0.55), -34.8, 4.05, -12.45, 0x4a2e18);
  add('plain', box(3.4, 0.7, 0.16), -34.8, 3.2, -12.42, 0x2a1d12);
  // the bell tower, rebuilt in the Crusader manner with a belfry and stone spire
  tower(-46, -8, 4.6, 16, 0, STONE);
  add('stone', box(5.0, 0.34, 5.0), -46, 16.1, -8, STONE2);
  for (const s of [-1, 1]) {
    add('plain', box(0.9, 2.0, 4.7), -46 + s * 2.32, 17.4, -8, 0x2a1d12);
    add('plain', box(4.7, 2.0, 0.9), -46, 17.4, -8 + s * 2.32, 0x2a1d12);
    add('stone', box(0.3, 2.1, 4.76), -46, 17.4, -8 + s * 0.55, STONE);
    add('stone', box(4.76, 2.1, 0.3), -46 + s * 0.55, 17.4, -8, STONE);
  }
  add('stone', box(5.3, 0.42, 5.3), -46, 18.6, -8, STONE2);
  add('stone', box(4.9, 0.3, 4.9), -46, 19.9, -8, STONE);
  add('stone', new THREE.ConeGeometry(3.35, 5.2, 4).rotateY(Math.PI / 4), -46, 22.6, -8, STONE2);
  cross(-46, 25.2, -8);
  // courtyard paving, arcade and cloister walk
  const court = new THREE.PlaneGeometry(18, 11);
  court.rotateX(-Math.PI / 2);
  add('marble', court, -34, 0.02, -6.5, 0xe8d6b0);
  add('paving', box(19.5, 0.08, 1.4), -34, 0.03, -11.4, 0xdcc9a2);
  for (const x of [-43, -25]) for (let z = -10; z <= -2; z += 4) {
    add('marble', cyl(0.35, 0.4, 3.4, 12), x, 1.7, z, 0xf0e2c4);
    add('marble', box(0.82, 0.18, 0.82), x, 0.09, z, 0xe8d6b0);
    add('marble', box(1, 0.3, 1), x, 3.55, z, 0xf0e2c4);
    add('marble', cyl(0.48, 0.34, 0.18, 10), x, 3.8, z, 0xf0e2c4);
    solid(x, z, 0.8, 0.8, 3.6);
  }
  for (const z of [-10, -6, -2]) {
    add('stone', new THREE.TorusGeometry(2, 0.2, 5, 12, Math.PI), -43, 4.55, z + 2, STONE2, Math.PI / 2);
    add('stone', new THREE.TorusGeometry(2, 0.2, 5, 12, Math.PI), -25, 4.55, z + 2, STONE2, Math.PI / 2);
  }
  for (const x of [-43, -25]) add('stone', box(0.5, 0.44, 9.4), x, 4.85, -6, STONE2);
  mapShapes.big.push({ x: -44, z: -18, w: 13, d: 13, c: '#9a8a78', round: true }, { x: -30, z: -18, w: 16, d: 11, c: '#9a8a78' });
}

function buildCitadel() {
  // the Tower of David: a stout keep on a battered plinth with corner turrets and a machicolated parapet
  block('stone', -71, 27, 13, 9, 14, STONE2);
  add('stone', box(14.0, 1.2, 15.0), -71, 0.6, 27, STONE2);
  add('stone', box(13.6, 0.32, 14.6), -71, 4.9, 27, STONE);
  add('stone', box(13.9, 0.42, 14.9), -71, 9.05, 27, STONE);
  for (let k = -5.6; k <= 5.7; k += 1.4) {
    for (const s of [-1, 1]) {
      add('stone', box(0.3, 0.42, 0.55), -71 + k, 8.75, 27 + s * 7.25, STONE2);
      add('stone', box(0.55, 0.42, 0.3), -71 + s * 6.75, 8.75, 27 + k, STONE2);
    }
  }
  merlons(-71, 20, 13, 0, 9, 0.7, STONE);
  add('stone', box(13, 0.14, 0.92), -71, 9.9, 20, STONE2);
  merlons(-71, 34, 13, 0, 9, 0.7, STONE);
  add('stone', box(13, 0.14, 0.92), -71, 9.9, 34, STONE2);
  merlons(-77.5, 27, 14, Math.PI / 2, 9, 0.7, STONE);
  add('stone', box(0.92, 0.14, 14), -77.5, 9.9, 27, STONE2);
  merlons(-64.5, 27, 14, Math.PI / 2, 9, 0.7, STONE);
  add('stone', box(0.92, 0.14, 14), -64.5, 9.9, 27, STONE2);
  // arrow loops on the keep
  for (const s of [-1, 1]) for (const k of [-3.4, 0, 3.4]) {
    add('plain', box(0.24, 1.0, 0.16), -71 + k, 6.0, 27 + s * 7.04, 0x231810);
    add('plain', box(0.16, 1.0, 0.24), -71 + s * 6.54, 5.2, 27 + k, 0x231810);
  }
  tower(-73, 30, 7, 19, 0, STONE);
  tower(-65, 21, 4.5, 13);
  // corner bartizans on the keep
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tx = -71 + sx * 6.3, tz = 27 + sz * 6.8;
    add('stone', cyl(0.98, 0.4, 1.5, 10), tx, 9.9, tz, STONE2);
    add('stone', cyl(1.12, 1.12, 0.24, 10), tx, 10.7, tz, STONE);
    add('stone', box(0.42, 1.2, 0.42), tx, 11.4, tz, STONE);
    add('stone', new THREE.ConeGeometry(0.72, 1.2, 4).rotateY(Math.PI / 4), tx, 12.4, tz, STONE2);
  }
  // the gateway and a banner on the great tower
  door(-71, 19.9, 0, 2.6, 2.8);
  add('stone', box(4.2, 0.4, 1.4), -71, 3.6, 19.9, STONE2);
  for (let k = -2; k <= 2; k++) add('wood', box(0.09, 2.3, 0.09), -71 + k * 0.5, 2.55, 19.65, 0x3a2a1c);
  for (const y of [1.75, 2.65, 3.45]) add('wood', box(2.7, 0.1, 0.1), -71, y, 19.65, 0x3a2a1c);
  add('wood', cyl(0.06, 0.07, 2.8, 6), -73, 20.6, 30, 0x5a3a1c);
  add('cloth', box(0.08, 1.5, 1.7), -73 + 0.86, 21.55, 30, 0x9a3328);
  add('cloth', box(0.09, 0.35, 1.3), -73 + 0.86, 21.4, 30, 0xd8b050);
  add('wood', cyl(0.05, 0.06, 2.0, 6), -65, 14.6, 21, 0x5a3a1c);
  add('cloth', box(0.06, 1.0, 1.15), -64.5, 15.2, 21, 0x2f4a7a);
  mapShapes.big.push({ x: -71, z: 27, w: 13, d: 14, c: '#a87848' });
}

function buildPool() {
  const water = new THREE.PlaneGeometry(9, 12);
  water.rotateX(-Math.PI / 2);
  add('water', water, -62, 0.25, -4, 0x3f7f86);
  for (const [x, z, w, d] of [[-62, -10.4, 10.4, 0.8], [-62, 2.4, 10.4, 0.8], [-66.9, -4, 0.8, 12], [-57.1, -4, 0.8, 12]]) block('stone', x, z, w, 0.9, d, STONE);
  mapShapes.big.push({ x: -62, z: -4, w: 10, d: 13, c: '#3f7f86' });
}

function arcade(x, z, len, a, h = 3.4) {
  const n = Math.max(1, Math.floor(len / 3));
  const r = len / n / 2;
  for (let i = 0; i <= n; i++) {
    const d = -len / 2 + i * len / n, px = x + d * Math.cos(a), pz = z - d * Math.sin(a);
    if (typeof clearOfRoads === 'function' && !clearOfRoads(px, pz, 0.8, 0.8, 0, 0.5)) continue;
    add('marble', cyl(0.34, 0.4, 0.22, 7), px, 0.11, pz, 0xe8d6b0);                 // plinth
    add('marble', cyl(0.23, 0.28, h - 0.5, 7), px, h / 2 + 0.05, pz, 0xf0e2c4);        // shaft
    add('marble', cyl(0.3, 0.24, 0.26, 7), px, 0.34, pz, 0xe6d4ae);                    // base
    add('marble', box(0.66, 0.2, 0.66), px, h - 0.1, pz, 0xead7b2, a);                  // capital
    add('gold', box(0.72, 0.08, 0.72), px, h, pz, 0xd8b050, a);
    solid(px, pz, 0.55, 0.55, h);
    if (i < n) {
      const m = d + r;
      add('marble', new THREE.TorusGeometry(r, 0.2, 4, 8, Math.PI), x + m * Math.cos(a), h + 0.12, z - m * Math.sin(a), 0xead7b2, a);
      add('marble', box(0.36, 0.42, 0.7), x + m * Math.cos(a), h + 0.12 + r + 0.05, z - m * Math.sin(a), 0xe4d0a8, a);   // keystone
    }
  }
  add('marble', box(len + 0.6, 0.42, 0.86), x, h + r + 0.32, z, 0xead7b2, a);
  add('marble', box(len + 0.8, 0.16, 1.0), x, h + r + 0.6, z, 0xe2d0aa, a);
}

function buildTempleMount() {
  const was = lift;
  lift = 0;   // the Haram court is level with the city floor, not sunk with the walls
  const floor = new THREE.PlaneGeometry(60, 84);
  floor.rotateX(-Math.PI / 2);
  add('marble', floor, 50, 0.012, 8, 0xdcc9a2);
  // the enclosure wall, open where the streets arrive
  const low = (x1, z1, x2, z2) => block('stone', (x1 + x2) / 2, (z1 + z2) / 2, Math.hypot(x2 - x1, z2 - z1), 3, 1.2, STONE2, Math.atan2(z1 - z2, x2 - x1));
  low(20, -34, 20, -23); low(20, -17, 20, 8); low(20, 16, 20, 48);
  low(20, -34, 47, -34); low(53, -34, 80, -34); low(20, 48.1, 39, 48.1); low(47, 48.1, 80, 48.1);
  for (const z of [-20, 12]) add('stone', new THREE.TorusGeometry(3.4, 0.5, 6, 18, Math.PI), 20, 3, z, STONE, Math.PI / 2);

  // Dome of the Rock: octagon, tiled drum, golden dome
  const cx = 50, cz = -4;
  add('marble', cyl(18, 18, 0.46, 8).rotateY(Math.PI / 8), cx, 0.23, cz, 0xf2e6c8);
  // steps up to the platform on three sides, each step resting on the one below
  const A = 18 * Math.cos(Math.PI / 8);
  for (const [dx, dz, a] of [[0, -1, 0], [-1, 0, Math.PI / 2], [0, 1, 0]]) for (let k = 0; k < 5; k++) {
    const d = A + (4 - k) * 0.8 + 0.4, top = 0.102 + 0.09 * k, h = top + 0.06;
    add('marble', box(9 - k * 0.4, h, 0.8), cx + dx * d, (top - 0.06) / 2, cz + dz * d, 0xf0e2c0, a);
  }
  add('marble', new THREE.CylinderGeometry(10.25, 10.25, 4.0, 8, 1).rotateY(Math.PI / 8), cx, 2.0, cz, 0xf4ead2);
  add('marble', new THREE.CylinderGeometry(10.5, 10.5, 0.85, 8, 1).rotateY(Math.PI / 8), cx, 0.55, cz, 0xe8d8b4);
  add('marble', new THREE.CylinderGeometry(10.45, 10.45, 0.28, 8, 1).rotateY(Math.PI / 8), cx, 3.25, cz, 0xd8c49a);
  add('tile', new THREE.CylinderGeometry(10.32, 10.32, 2.75, 8, 1).rotateY(Math.PI / 8), cx, 5.55, cz, 0xffffff);
  add('gold', new THREE.CylinderGeometry(10.4, 10.4, 0.16, 8, 1).rotateY(Math.PI / 8), cx, 4.02, cz, 0xd8b050);
  add('gold', new THREE.CylinderGeometry(10.4, 10.4, 0.16, 8, 1).rotateY(Math.PI / 8), cx, 7.02, cz, 0xd8b050);
  add('marble', new THREE.CylinderGeometry(11.1, 11.1, 0.5, 8).rotateY(Math.PI / 8), cx, 7.4, cz, 0xeee0c0);
  add('lead', new THREE.CylinderGeometry(6.4, 10.7, 1.4, 8).rotateY(Math.PI / 8), cx, 8.3, cz, 0x9aa2a8);
  // eight faces of marble arcades, with tiled panels over the arches
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4, ox = Math.sin(a), oz = Math.cos(a), px = cx + ox * 10.42, pz = cz + oz * 10.42;
    const tx = Math.cos(a), tz = -Math.sin(a);
    for (const k of [-2.2, 0, 2.2]) {
      add('marble', cyl(0.2, 0.24, 2.6, 8), px + tx * k + ox * 0.12, 2.3, pz + tz * k + oz * 0.12, 0xe9dcc0);
      add('marble', box(0.44, 0.18, 0.44), px + tx * k + ox * 0.12, 3.66, pz + tz * k + oz * 0.12, 0xead7b2, a);
    }
    for (const k of [-1.1, 1.1]) {
      add('plain', box(1.65, 2.1, 0.18), px + tx * k + ox * 0.02, 2.35, pz + tz * k + oz * 0.02, 0x1d1a18, a);
      add('marble', new THREE.TorusGeometry(0.84, 0.16, 5, 12, Math.PI), px + tx * k + ox * 0.08, 3.42, pz + tz * k + oz * 0.08, 0xd8c8a4, a);
    }
    add('tile', box(4.4, 0.62, 0.14), px + ox * 0.05, 4.2, pz + oz * 0.05, 0xffffff, a);
  }
  add('tile', cyl(6.3, 6.3, 3.4, 32), cx, 10.6, cz, 0xffffff);
  add('lead', cyl(6.5, 6.5, 0.3, 32), cx, 8.95, cz, 0x8a949c);
  ring(16, 6.42, cx, cz, (x, z, a) => {
    add('plain', box(0.8, 1.7, 0.15), x, 10.6, z, 0x1d2a3a, a);
    add('gold', box(0.94, 0.12, 0.2), x, 9.72, z, 0xe8b83c, a);
    add('gold', box(0.94, 0.12, 0.2), x, 11.5, z, 0xe8b83c, a);
    add('gold', box(0.12, 1.7, 0.2), x, 10.6, z, 0xe8b83c, a);
  });
  add('gold', cyl(6.62, 6.62, 0.45, 32), cx, 12.5, cz, 0xe8b83c);
  dome('gold', cx, 12.7, cz, 6.4, 0xf0c248, 1.18);
  // ribs and a crescent finial on the golden dome
  const ribN = HD ? 16 : 8;
  for (let i = 0; i < ribN; i++) {
    const a = i / ribN * Math.PI * 2, pts = [];
    for (let k = 0; k <= 7; k++) { const f = k / 7 * Math.PI * 0.47, r = 6.44 * Math.cos(f); pts.push(new THREE.Vector3(cx + Math.sin(a) * r, 12.7 + 6.44 * 1.18 * Math.sin(f), cz + Math.cos(a) * r)); }
    add('gold', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.07, 5, false), 0, 0, 0, 0xd8ae3c);
  }
  add('gold', cyl(0.12, 0.16, 1.5, 8), cx, 20.9, cz, 0xe8b83c);
  add('gold', ball(0.36, 10), cx, 21.3, cz, 0xf0c848);
  add('gold', new THREE.TorusGeometry(0.42, 0.07, 6, 14, Math.PI * 1.25), cx, 22.0, cz, 0xe8b83c);
  ring(8, 10.3, cx, cz, (x, z, a) => {
    add('plain', box(1.8, 2.8, 0.25), x, 1.6, z, 0x35261a, a);
    add('marble', new THREE.TorusGeometry(1.05, 0.2, 5, 12, Math.PI), x, 3, z, 0xcbb58c, a);
  });
  // collision follows the eight faces of the octagon, not two overlapping squares
  const AB = 10.25 * Math.cos(Math.PI / 8), halfFace = 10.25 * Math.sin(Math.PI / 8) + 0.25;
  for (let i = 0; i < 8; i++) {
    const th = i * Math.PI / 4, nx = Math.cos(th), nz = Math.sin(th);
    solid(cx + nx * AB, cz + nz * AB, 2 * halfFace, 0.6, 8, Math.PI / 2 - th);
  }
  for (const [x, z, a] of [[cx, cz - 25, 0], [cx - 25, cz, Math.PI / 2], [cx, cz + 25, 0]]) arcade(x, z, 12, a);

  // Al-Aqsa mosque: a long gabled hall, a raised central nave, lead roofs and a dome on a drum
  block('stone', 50, 39, 24, 7, 17, STONE);
  add('marble', box(24.6, 0.5, 17.6), 50, 7.0, 39, 0xe8dcc0);
  add('stone', box(9.0, 0.35, 18.6), 50, 9.4, 39, STONE2);
  block('stone', 50, 39, 8, 9.5, 18, STONE);
  // lead gable over the central nave
  for (const s of [-1, 1]) { const g = box(4.6, 0.2, 18.8); g.rotateZ(s * 0.66); add('lead', g, 50 + s * 1.72, 10.85, 39, 0x7d868e); }
  // lower lead roofs over the side aisles
  for (const s of [-1, 1]) { const g = box(8.2, 0.16, 17.4); g.rotateZ(s * 0.24); add('lead', g, 50 + s * 8.0, 7.85, 39, 0x8a949c); }
  // the lead dome on its drum with windows, and a crescent
  add('stone', cyl(5.6, 5.8, 1.8, 24), 50, 10.1, 33.5, STONE);
  ring(12, 5.72, 50, 33.5, (x, z, a) => add('plain', box(0.62, 1.05, 0.16), x, 10.1, z, 0x2a1d12, a));
  add('lead', cyl(5.9, 5.9, 0.26, 24), 50, 11.07, 33.5, 0x9aa2a8);
  dome('lead', 50, 11.1, 33.5, 5.3, 0x7d868e, 1.05);
  add('gold', ball(0.25, 10), 50, 16.85, 33.5, 0xd8b050);
  add('gold', new THREE.TorusGeometry(0.34, 0.055, 6, 12, Math.PI * 1.2), 50, 17.45, 33.5, 0xd8b050);
  // the seven-arched portico facing the court, with marble columns and a mosaic band
  arcade(50, 28.7, 24, 0, 3.4);
  for (let x = 40.6; x <= 59.5; x += 3.1) {
    add('plain', box(2.05, 2.7, 0.22), x, 1.4, 30.3, 0x2a211a);
    add('marble', new THREE.TorusGeometry(1.05, 0.2, 5, 12, Math.PI), x, 2.75, 30.36, 0xd8c8a4);
    add('stone', box(0.36, 2.9, 0.42), x - 1.55, 1.45, 30.32, STONE2);
  }
  add('tile', box(24.2, 0.52, 0.16), 50, 4.75, 30.36, 0xffffff);
  add('plain', box(24.2, 0.3, 0.12), 50, 5.08, 30.36, 0xe8dcc0);
  // a gabled pediment above the portico
  for (const s of [-1, 1]) { const g = box(6.6, 0.34, 0.5); g.rotateZ(-s * 0.55); add('stone', g, 50 + s * 2.85, 8.35, 30.25, 0xe2d4b0); }
  // tall lancet windows and buttresses along the sides
  for (const s of [-1, 1]) for (const z of [33, 36.5, 40, 43.5, 47]) {
    add('plain', box(0.16, 1.8, 0.85), 50 + s * 12.05, 5.3, z, 0x241c14);
    add('stone', box(0.3, 2.0, 1.1), 50 + s * 12.02, 5.3, z - 0.75, STONE2);
    add('stone', box(0.6, 4.8, 0.4), 50 + s * 12.2, 3.4, z + 0.75, STONE2);
  }
  add('paving', box(27, 0.08, 11), 50, 0.02, 25.4, 0xd8c39a);
  for (let k = 0; k < 3; k++) add('marble', box(24.5, 0.16, 0.8), 50, 0.14 + k * 0.12, 20.2 + k * 0.55, 0xe8dcc0);
  merlons(50, 30.5, 24, 0, 7.3, 0.5, STONE);
  mapShapes.big.push({ x: cx, z: cz, w: 22, d: 22, c: '#d8a830', round: true }, { x: 50, z: 39, w: 24, d: 17, c: '#8a8f96' });
  DOME_DECK = domeDeckAt;
  lift = was;
}

const STALLS = [];   // where the market stalls really stand, for the stallholders and shoppers
function stall(x, z, face, tint) {   // face is the direction toward the street
  STALLS.push({ x, z, face, ux: face, uz: 0 });
  const was = lift;
  lift = footBase(x, z, 2.2, 3.6, 0, 0.2);
  noteStruct('stall', x, z, 2.2, 3.6, 0, lift);
  const cloth = tint || [0xb8432f, 0x2f6f8f, 0xd8a43a, 0x6f8a3a, 0x7a3f6a, 0xe4d6b4][Math.floor(srand(0, 6))];
  const a = face > 0 ? Math.PI / 2 : -Math.PI / 2;
  block('wood', x, z, 2.6, 0.9, 1, WOOD, a);
  // four posts, each cut to where the sloping cloth passes over it
  for (const s of [-1.3, 1.3]) for (const [o, h] of [[0.8, 2.36], [-0.8, 2.82]]) { add('wood', cyl(0.06, 0.06, h, 6), x + face * o, h / 2, z + s, WOOD); solid(x + face * o, z + s, 0.24, 0.24, 2.3); }
  const awning = box(2.9, 0.08, 1.9);
  awning.rotateX(0.28);
  add('cloth', awning, x, 2.6, z, cloth, a);
  // striped panels sit just above the awning cloth (along its sloping normal), so the two never fight
  const aOff = 0.075, ay = Math.cos(0.28) * aOff, ax = Math.sin(0.28) * aOff;
  for (let k = -1; k <= 1; k++) add('cloth', box(0.94, 0.06, 1.94).rotateX(0.28), x + face * ax, 2.6 + ay, z - Math.sin(a) * k * 0.94, k % 2 ? 0xe8dcc0 : cloth, a);
  // a small painted sign board hangs from the front beam, clear of the corner post
  add('wood', box(0.72, 0.42, 0.08), x + face * 0.62, 2.05, z - 1.62, 0x6a4424, a);
  add('cloth', box(0.48, 0.22, 0.05), x + face * 0.674, 2.05, z - 1.62, cloth, a);
  add('gold', box(0.12, 0.12, 0.06), x + face * 0.706, 2.05, z - 1.62, 0xd8b050, a);
  const goods = [0xc8562a, 0xe0a82c, 0x8a3a20, 0x7a9a3a, 0xd8c090];
  for (let i = -1; i <= 1; i++) {
    add('wood', cyl(0.3, 0.24, 0.3, 8), x, 1.05, z + i * 0.86, 0xb08a58);
    add('plain', domeGeo(0.28, 8), x, 1.16, z + i * 0.86, goods[Math.floor(srand(0, 5))]);
  }
  for (let i = 0; i < 2; i++) {
    add('plain', ball(0.3, 7).scale(0.8, 1.2, 0.8), x - face * 0.6, 0.36, z + srand(-1.6, 1.6), 0xa85a34);
  }
  // the front beam of the awning, a hanging lantern and stacked jars on the ground
  add('wood', cyl(0.045, 0.045, 2.75, 6).rotateX(Math.PI / 2), x + face * 0.8, 2.3, z, 0x6a4424, 0);
  add('wood', box(0.05, 0.5, 0.05), x + face * 0.7, 2.22, z + 0.9, 0x3a2414);
  add('gold', cyl(0.075, 0.06, 0.16, 8), x + face * 0.7, 1.99, z + 0.9, 0xb08a3c);
  add('lamp', ball(0.055, 8), x + face * 0.7, 1.97, z + 0.9, 0xffc060);
  for (const s of [-1, 1]) {
    add('plain', sphereG(0.19, 6, 4).scale(1, 1.25, 1), x - face * 0.55, 0.25, z + s * 1.55, 0xb0643a);
    add('plain', cyl(0.085, 0.08, 0.12, 6), x - face * 0.55, 0.56, z + s * 1.55, 0x9a5430);
  }
  if (HD) {
    for (let i = -1; i <= 1; i++) {   // fruit and spice heaped in the baskets
      const fruit = goods[Math.floor(hr(0, 5))];
      for (let n = 0; n < 2; n++) {
        const t = hr(0, 6.283), r = Math.sqrt(hr()) * 0.24;
        add('plain', pebble(0.07), x + Math.cos(t) * r, 1.24 + (0.24 - r) * 0.7, z + i * 0.86 + Math.sin(t) * r, fruit);
      }
      add('wood', torusG(0.3, 0.025, 3, 6).rotateX(Math.PI / 2), x, 1.16, z + i * 0.86, 0x7a5a32);
    }
    // folded striped cloth on the counter and cones of spice in the gaps between the baskets
    add('cloth', box(1.4, 0.04, 0.72), x, 1.03, z, cloth, a);
    for (let i = 0; i < 2; i++) add('plain', coneG(0.11, 0.2, 6), x + face * 0.05, 1.11, z - 0.43 + i * 0.86, [0xd8702a, 0xc8a030][i]);
    for (let k = -1; k <= 1; k++) add('cloth', coneG(0.09, 0.22, 4).rotateX(Math.PI), x + face * 0.88, 2.24, z + k * 0.9, k % 2 ? cloth : 0xe4d6b4);   // scalloped fringe
    for (let k = 0; k < 2; k++) add('plain', pebble(0.075).scale(1, 2.2, 1), x + face * 0.3, 2.3, z - 1 + k * 1.32, goods[Math.floor(hr(0, 5))]);   // hanging bunches
    // bolts of cloth and a rug spilling over the counter
    add('cloth', box(0.5, 0.12, 0.9), x + face * 0.18, 1.02, z + 0.62, [0x9b3224, 0x2f5573, 0xb8862c, 0x6f8a3a][Math.floor(hr(0, 4))], a);
    add('cloth', box(0.44, 0.1, 0.82), x + face * 0.18, 1.13, z + 0.62, [0xe8dcc0, 0x8a2f22, 0x2f6a46][Math.floor(hr(0, 3))], a);
  }
  lift = was;
}

// jars, rugs, vines and lanterns: nothing here is solid
function houseDetail(x, z, w, d, h, kind, color, doors) {
  const rugs = [0x9b3224, 0x2f5573, 0xb08030, 0x5a7a4a, 0xe4d6b4];
  if (hr() < 0.12) {   // a cloth banner on a pole above the door
    const [dx, dz, nx, nz] = doors[0], side = hr() < 0.5 ? 1 : -1;
    const bx = dx + nx * 0.16 - nz * side * 1.15, bz = dz + nz * 0.16 + nx * side * 1.15;
    const col = [0x9b3224, 0x2f5573, 0x2f6a46, 0xb8862c, 0x6a2f62][Math.floor(hr(0, 5))];
    add('wood', box(0.9, 0.06, 0.06), bx, h - 0.85, bz, 0x4a3018, Math.atan2(nx, nz));
    add('cloth', box(0.62, 1.15, 0.04), bx + nx * 0.1, h - 1.5, bz + nz * 0.1, col, Math.atan2(nx, nz));
    add('cloth', box(0.66, 0.16, 0.05), bx + nx * 0.11, h - 0.98, bz + nz * 0.11, 0xd8b050, Math.atan2(nx, nz));
  }
  if (hr() < 0.15) {   // a pot of herbs on the roof edge
    const px = x + hr(-0.35, 0.35) * w, pz = z + d / 2 - 0.45;
    add('plain', sphereG(0.16, 6, 4).scale(1, 1.15, 1), px, h + 0.72, pz, 0xb0643a);
    add('plain', pebble(0.14).scale(1.2, 1.3, 1.2), px, h + 0.95, pz, 0x557a36);
  }
      for (let i = 0, n = hr() < 0.28 ? 1 : 0; i < n; i++) {   // a jar on the flat roof
    const jx = x + hr(-0.32, 0.32) * w, jz = z + hr(0.18, 0.34) * d, s = hr(0.7, 1.15);
    add('plain', sphereG(0.24 * s, 8, 5).scale(1, 1.25, 1), jx, h + 0.3 * s, jz, 0xb0643a);
    add('plain', torusG(0.1 * s, 0.025 * s, 3, 8).rotateX(Math.PI / 2), jx, h + 0.6 * s, jz, 0x9a5430);
  }
  if (hr() < 0.25) {   // washing hung on a line across the roof
    const pz = z - d * 0.3, px = w * 0.25, py = h + 1.25;
    for (const s of [-1, 1]) add('wood', cyl(0.035, 0.045, 1.3, 6), x + s * px, h + 0.65, pz, 0x6a4424);
    add('plain', cyl(0.014, 0.014, px * 2, 5).rotateZ(Math.PI / 2), x, py, pz, 0xd8c8a8);
    for (let k = -2; k <= 2; k++) if (k !== 1) add('cloth', box(0.36, hr(0.38, 0.62), 0.03), x + k * px * 0.33 + hr(-0.05, 0.05), py - 0.34, pz + 0.02, [0xe4d6b4, 0x9b3224, 0x2f5573, 0xb08030][Math.floor(hr(0, 4))]);
  }
  if (hr() < 0.18) {   // a rug hung over the parapet to air
    const rx = x + hr(-0.2, 0.2) * w, c = rugs[Math.floor(hr(0, 5))];
    add('cloth', box(1.2, 1.1, 0.04), rx, h - 0.02, z + d / 2 + 0.05, c);
    add('cloth', box(1.2, 0.1, 0.05), rx, h - 0.35, z + d / 2 + 0.07, rugs[Math.floor(hr(0, 5))]);
    for (let k = -0.55; k <= 0.56; k += 0.22) add('cloth', box(0.03, 0.14, 0.02), rx + k, h - 0.64, z + d / 2 + 0.05, 0xe4d6b4);
  }
  for (let i = 0; i < 1; i++) {   // an odd stone standing a little proud of the wall
    const front = hr() < 0.5, side = hr() < 0.5 ? -1 : 1, span = front ? w : d;
    const at = side * hr(0.36, 0.45) * span, y = hr(0.3, h - 0.5), face = hr() < 0.5 ? -1 : 1;
    add('stone', box(front ? hr(0.35, 0.7) : 0.06, hr(0.18, 0.3), front ? 0.06 : hr(0.35, 0.7)),
      x + (front ? at : face * w / 2), y, z + (front ? face * d / 2 : at), color);
  }
  if (hr() < 0.15) {   // a vine climbing one corner
    const sx = hr() < 0.5 ? -1 : 1, top = hr(1.8, h);
    for (let i = 0; i < 4; i++) {
      const y = hr(0, top);
      add('plain', new THREE.IcosahedronGeometry(hr(0.06, 0.13), 0), x + sx * (w / 2 - hr(0, 0.25 + (1 - y / h) * 0.7)), y, z + d / 2 + 0.06, hr() < 0.5 ? 0x4f7a2c : 0x6a8a36);
    }
    add('wood', cyl(0.035, 0.06, top, 6), x + sx * (w / 2 - 0.25), top / 2, z + d / 2 + 0.04, 0x5a4228);
  }
  for (const [dx, dz, nx, nz] of doors) {
    if (hr() > 0.18) {   // otherwise a clay pot of herbs may stand by the door
      if (hr() < 0.26) {
        const px = dx - nx * 0.3 - nz * 1.15, pz = dz - nz * 0.3 + nx * 1.15;
        add('plain', sphereG(0.2, 7, 5).scale(1, 1.15, 1), px, 0.22, pz, 0xb0643a);
        add('plain', cyl(0.1, 0.09, 0.1, 6), px, 0.46, pz, 0x9a5430);
        for (let k = 0; k < 2; k++) add('plain', pebble(0.1).scale(1.2, 1.4, 1.2), px + hr(-0.13, 0.13), 0.58 + hr(0, 0.16), pz + hr(-0.13, 0.13), [0x557a36, 0x6a8a4a, 0x48682c][k % 3]);
      }
      continue;
    }
    const lx = dx + nx * 0.22 - nz * 0.95, lz = dz + nz * 0.22 + nx * 0.95;
    add('wood', box(0.05, 0.05, 0.3), lx - nx * 0.1, 2.35, lz - nz * 0.1, 0x3a2414, Math.atan2(nx, nz));
    add('gold', cyl(0.09, 0.07, 0.2, 6), lx, 2.17, lz, 0x9a7a38);
    add('plain', coneG(0.12, 0.1, 5), lx, 2.34, lz, 0x3a2414);
    add('lamp', ball(0.06, 5), lx, 2.17, lz, 0xffc060);
  }
}

const HOUSE_DEFAULT = { kinds: ['plaster', 'plaster', 'stone'], colors: [0xeed9ae, 0xe2c490, 0xf2e4c2, 0xd9b788, 0xe8cfa6, 0xcfae82],
  cloth: [0xb8432f, 0xd8c9a0, 0x55707f], roofs: ['dome', 'box', 'shade', 'flat', 'flat'], trim: STONE2, lattice: 0x6a4424, tile: 0xb4552f,
  dome: 0xf0e2c2, shutters: [0x3f6a6a, 0x8a4a2a, 0x5a7a3a], tall: 6.6, short: 3.1, merlons: 0.35, balcony: 0.16 };
/* A flat-roofed house of the Levant, or whatever the town's own builders raise: st sets the stone, the roofs
   and the small things by the doors. The walls and doorway are taken up later by buildShells(). */
function house(x, z, w, d, style) {
  const was = lift;
  lift = footBase(x, z, w, d, 0, 0.24);
  const st = style ? Object.assign({}, HOUSE_DEFAULT, style) : HOUSE_DEFAULT;
  const h = srand(st.short, st.tall);
  const kind = st.kinds[Math.floor(srand(0, st.kinds.length))];
  const color = st.colors[Math.floor(srand(0, st.colors.length))];
  const shutters = st.shutters || [0x3f6a6a, 0x8a4a2a, 0x5a7a3a];
  const sides = [];
  for (const [dx, dz, lw, ld] of [[0, d / 2 - 0.15, w, 0.3], [0, -d / 2 + 0.15, w, 0.3], [w / 2 - 0.15, 0, 0.3, d], [-w / 2 + 0.15, 0, 0.3, d]]) {
    add(kind, box(lw, 0.55, ld), x + dx, h + 0.27, z + dz, color);
  }
  const roll = srand(), roofs = st.roofs, roof = roofs[Math.min(roofs.length - 1, Math.floor(roll * roofs.length))];
  if (roof === 'dome') dome('plaster', x, h, z, Math.min(w, d) * 0.3, st.dome, 0.8);
  else if (roof === 'box') add(kind, box(w * 0.45, 2, d * 0.45), x - w * 0.2, h + 1, z - d * 0.2, color);
  else if (roof === 'shade') {   // an awning on the roof, on its four poles
    add('cloth', box(w * 0.6, 0.06, d * 0.35), x, h + 1.5, z, st.cloth[Math.floor(srand(0, st.cloth.length))]);
    for (const i of [-1, 1]) for (const k of [-1, 1]) add('wood', cyl(0.05, 0.05, 1.5, 6), x + i * w * 0.29, h + 0.75, z + k * d * 0.165, 0x6a4424);
  } else if (roof === 'pitched') {   // a hipped roof of country tiles, the Frankish and Italian way
    const alongX = w >= d, len = (alongX ? w : d) + 0.6, span = (alongX ? d : w) + 0.6, rise = span * 0.36 + 0.25;
    const tile = st.tile + Math.floor(srand(0, 3)) * 0x060402;
    const g = new THREE.ConeGeometry(span / Math.SQRT2, rise, 4).rotateY(Math.PI / 4);
    g.scale(alongX ? len / span : 1, 1, alongX ? 1 : len / span);
    add('plain', g, x, h + rise / 2, z, tile);
    add('plain', box(alongX ? len * 0.55 : 0.18, 0.18, alongX ? 0.18 : len * 0.55), x, h + rise - 0.08, z, 0x7a4a30);
    if (srand() < 0.5) add('stone', box(0.55, 1.2, 0.55), x + srand(-0.25, 0.25) * w, h + rise * 0.55, z - d * 0.18, STONE2);
  } else if (roof === 'pigeon') {   // a pigeon tower, its face pierced for the birds (Egypt and the coast)
    const px = x + srand(-0.25, 0.25) * w, pz = z + srand(-0.25, 0.25) * d, th = 3.2, tw = Math.min(2.4, Math.min(w, d) * 0.42);
    add('plaster', box(tw, th, tw), px, h + th / 2, pz, 0xdcc090);
    add('wood', box(tw + 0.5, 0.16, tw + 0.5), px, h + th + 0.08, pz, 0x6a4424);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) add('plain', box(tw * 0.16, tw * 0.16, 0.08), px + (i - 1) * tw * 0.27, h + th * 0.35, pz + s * (tw / 2 + 0.02), 0x2a1d12);
  } else if (roof === 'wind') {   // a windcatcher, to catch the breeze off the roof (misr)
    const px = x + w * 0.18, pz = z - d * 0.1, tw = 1.5, th = 2.4;
    add(kind, box(tw, th, tw * 0.8), px, h + th / 2, pz, color);
    for (const s of [-1, 1]) add('plain', box(tw * 0.62, th * 0.72, 0.06), px, h + th * 0.48, pz + s * (tw * 0.4 + 0.03), 0x2a1d12);
    add('wood', box(tw + 0.3, 0.14, tw * 0.9), px, h + th + 0.07, pz, 0x6a4424);
  } else if (roof === 'flat') {   // a stair hut and a few jars up on the roof
    if (srand() < 0.55) add(kind, box(1.7, 1.7, 1.9), x + w * 0.24, h + 0.85, z - d * 0.2, color);
    for (let i = 0, n = Math.floor(srand(0, 3)); i < n; i++) add('plain', ball(0.2, 6).scale(1, 1.25, 1), x + srand(-0.3, 0.3) * w, h + 0.82, z + srand(-0.3, 0.3) * d, 0xb0643a);
  }
  // doors, windows and shutters on every side
  const doors = [];
  let bay = false;
  for (const [nx, nz, a, span, out] of [[0, 1, 0, w, d / 2], [0, -1, Math.PI, w, d / 2], [1, 0, Math.PI / 2, d, w / 2], [-1, 0, -Math.PI / 2, d, w / 2]]) {
    const put = (kindName, geo, off, y, depth, c) => add(kindName, geo, x + nx * (out + depth) + nz * off, y, z + nz * (out + depth) - nx * off, c, a);
    const at = srand(-span * 0.25, span * 0.25);
    doors.push([x + nx * out + nz * at, z + nz * out - nx * at, nx, nz]);
    sides.push({ nx, nz, at, span, out, frame() {   // the stonework round the way in, on whichever side that is
      put('stone', new THREE.TorusGeometry(0.66, 0.14, 3, 4, Math.PI), at, 2, 0.04, st.trim);
      put('stone', box(1.5, 0.14, 0.45), at, 0.07, 0.2, st.trim);                                  // step
    } });
    const spotAt = (off, depth) => [x + nx * (out + depth) + nz * off, z + nz * (out + depth) - nx * off];
    if (st.awning && srand() < st.awning) {   // a striped cloth over the door, held on two poles
      const ac = st.cloth[Math.floor(srand(0, st.cloth.length))];
      put('cloth', box(1.9, 0.07, 1.15).rotateX(0.25), at, 2.45, 0.55, ac);
      for (const k of [-1, 1]) { put('wood', cyl(0.04, 0.05, 2.3, 6), at + k * 0.88, 1.15, 1.05, 0x6a4424); const q = spotAt(at + k * 0.88, 1.05); solid(q[0], q[1], 0.18, 0.18, 2.3); }
    }
    if (srand() < 0.25) {   // a water jar or a bench by the door
      if (srand() < 0.5) { put('plain', new THREE.SphereGeometry(0.24, 6, 4).scale(1, 1.3, 1), at + 1.15, 0.31, 0.3, 0xb0643a); put('plain', cyl(0.11, 0.09, 0.14, 6), at + 1.15, 0.66, 0.3, 0x9a5430); const q = spotAt(at + 1.15, 0.3); solid(q[0], q[1], 0.48, 0.48, 0.85); }
      else { put('stone', box(1.3, 0.42, 0.42), at - 1.05, 0.21, 0.32, STONE); const q = spotAt(at - 1.05, 0.32); solid(q[0], q[1], nx ? 0.5 : 1.4, nx ? 1.4 : 0.5, 0.45); }
    }
    // a projecting wooden window on one side of some Egyptian and Levantine houses
    if (st.bay && !bay && srand() < 0.25) {
      bay = true;
      const lat = typeof st.lattice === 'number' ? st.lattice : 0x6a4424;
      put('wood', box(1.5, 1.7, 0.56), 0, h - 1.55, 0.32, lat);
      put('wood', box(1.7, 0.14, 0.74), 0, h - 0.64, 0.32, lat);
      put('wood', box(1.7, 0.12, 0.7), 0, h - 2.46, 0.32, lat);
      for (const s of [-0.55, 0.55]) put('wood', box(0.14, 0.5, 0.5).rotateX(0.35), s, h - 2.72, 0.42, 0x5a3a1c);
      for (const s of [-0.28, 0.28]) {
        put('plain', box(0.46, 1.0, 0.06), s, h - 1.55, 0.61, 0x2b1d14);
        if (hr() < 0.55) add('lamp', box(0.4, 0.9, 0.03), x + nx * (out + 0.655) + nz * s, h - 1.55, z + nz * (out + 0.655) - nx * s, 0xffc060, a, DECOR_TILE);
        put('wood', box(0.05, 1.05, 0.07), s + 0.23, h - 1.55, 0.62, 0x8a6a42);
      }
      for (let k = -1; k <= 1; k += 2) put('wood', box(1.46, 0.045, 0.06), 0, h - 1.55 + k * 0.4, 0.64, 0x8a6a42);
      put('cloth', box(1.8, 0.06, 0.9).rotateX(0.18), 0, h - 0.48, 0.5, st.cloth[Math.floor(hr(0, st.cloth.length))]);
      continue;
    }
    // a timber balcony with a cloth shade on some houses
    if (!bay && hr() < (st.balcony ?? 0.06)) {
      const by = Math.max(2.9, h - 2.1), bw = Math.min(2.0, span * 0.42), bd = 0.72;
      put('wood', box(bw, 0.12, bd), 0, by, bd / 2 + 0.02, 0x7a5030);
      for (const s of [-1, 1]) {
        put('wood', box(0.12, 0.12, bd + 0.1), s * (bw / 2 - 0.06), by - 0.32, bd / 2 + 0.02, 0x5a3a1c);
        put('wood', box(0.1, 0.95, 0.1), s * (bw / 2 - 0.08), by + 0.48, bd - 0.08, 0x6a4424);
        put('wood', box(0.1, 0.95, 0.1), s * (bw / 2 - 0.08), by + 0.48, 0.12, 0x6a4424);
      }
      put('wood', box(bw, 0.09, 0.09), 0, by + 0.95, bd - 0.08, 0x6a4424);
      put('wood', box(bw, 0.09, 0.09), 0, by + 0.95, 0.12, 0x6a4424);
      for (let k = -1; k <= 1; k++) put('wood', box(0.06, 0.85, 0.06), k * bw * 0.3, by + 0.5, bd - 0.08, 0x8a6a42);
      put('cloth', box(bw + 0.3, 0.06, bd + 0.35).rotateX(0.2), 0, by + 1.65, bd / 2 + 0.1, st.cloth[Math.floor(hr(0, st.cloth.length))]);
      for (const s of [-1, 1]) put('wood', cyl(0.045, 0.05, 1.65, 6), s * (bw / 2 + 0.08), by + 0.82, bd + 0.08, 0x5a3a1c);
    }
    const winAt = (wx, wy, wide = 1) => {
      put('plain', box(0.62 * wide, 0.88, 0.08), wx, wy, 0.01, 0x2b1d14);
      if (hr() < 0.5) add('lamp', box(0.52 * wide, 0.78, 0.03), x + nx * (out + 0.06) + nz * wx, wy, z + nz * (out + 0.06) - nx * wx, 0xffc060, a, DECOR_TILE);
      put('stone', box(0.86 * wide, 0.16, 0.16), wx, wy + 0.5, 0.05, st.trim);                    // lintel
      put('stone', box(0.9 * wide, 0.12, 0.2), wx, wy - 0.5, 0.06, st.trim);                      // sill
      const sc = shutters[Math.floor(hr(0, shutters.length))];
      for (const s of [-1, 1]) put('wood', box(0.26, 0.9, 0.06), wx + s * 0.47 * wide, wy, 0.05, sc);
    };
    for (let k = -1; k <= 1; k += 2) {
      if (srand() < 0.62) continue;
      const shade = srand() < 0.35; if (shade) srand(0, st.shutters.length);   // keep the random sequence
      if (k < 0) continue;   // one window on each side is enough
      winAt(k * span * 0.3, h - 1.3);
    }
  }
  // an outside stair climbing to the roof on some flat-roofed houses
  if (HD && roof === 'flat' && hr() < 0.14) {
    const side = Math.floor(hr(0, 4)), [nx, nz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][side];
    const span = nx ? d : w, out = (nx ? w : d) / 2, dir = hr() < 0.5 ? 1 : -1, steps = 5;
    for (let i = 0; i < steps; i++) {
      const off = dir * (-span / 2 + 0.55 + i * 0.42), top = (i + 1) * h / steps;
      const px = x + nx * (out + 0.42) + nz * off, pz = z + nz * (out + 0.42) - nx * off;
      add('stone', box(nx ? 0.84 : 0.42, top, nx ? 0.42 : 0.84), px, top / 2, pz, st.trim, Math.atan2(nx, nz));
    }
  }
  // corner stones, and the ends of the roof beams
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add('stone', box(0.34, h, 0.34), x + sx * (w / 2 - 0.13), h / 2, z + sz * (d / 2 - 0.13), st.trim);
  for (let k = -w / 2 + 0.8; k < w / 2 - 0.5; k += 3.8) add('wood', box(0.16, 0.16, 0.34), x + k, h - 0.35, z + d / 2 + 0.12, 0x6a4424);
  // coping stones along the parapet
  add(kind, box(w + 0.16, 0.11, 0.46), x, h + 0.6, z + d / 2 - 0.15, st.trim);
  add(kind, box(w + 0.16, 0.11, 0.46), x, h + 0.6, z - d / 2 + 0.15, st.trim);
  add(kind, box(0.46, 0.11, d + 0.16), x + w / 2 - 0.15, h + 0.6, z, st.trim);
  add(kind, box(0.46, 0.11, d + 0.16), x - w / 2 + 0.15, h + 0.6, z, st.trim);
  // crenellated merlons, corner finials and drain spouts on some roofs
  if (HD && hr() < (st.merlons ?? 0.2)) {
    for (const [sx, sz, len, a] of [[0, 1, w, 0], [0, -1, w, 0], [1, 0, d, Math.PI / 2], [-1, 0, d, Math.PI / 2]]) {
      for (let k = -len / 2 + 0.9; k < len / 2 - 0.5; k += 3.0) {
        const px = x + (sx ? sx * (w / 2 - 0.15) : k), pz = z + (sz ? sz * (d / 2 - 0.15) : k);
        add('stone', box(sx ? 0.34 : 0.72, 0.34, sx ? 0.72 : 0.34), px, h + 0.82, pz, st.trim, a);
      }
    }
  }
  if (HD) for (const s of [-1, 1]) if (hr() < 0.35) add('wood', box(0.16, 0.16, 0.7), x + s * w * 0.32, h - 0.25, z + d / 2 + 0.25, 0x6a4424);
  if (HD && roof === 'flat' && hr() < 0.08) {   // a vine-shaded pergola on the roof
    const px = w * 0.25, pz = d * 0.18, py = h + 2.0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add('wood', cyl(0.045, 0.055, 2.0, 6), x + sx * px, h + 1.0, z + sz * pz, 0x6a4424);
    for (const sz of [-1, 1]) add('wood', box(px * 2 + 0.4, 0.09, 0.09), x, py, z + sz * pz, 0x5a3a1e);
    for (let k = -1; k <= 1; k += 2) add('wood', box(0.06, 0.05, pz * 2 + 0.3), x + k * px * 0.5, py + 0.07, z, 0x6a4424);
    add('cloth', box(px * 1.9, 0.035, pz * 1.8), x, py + 0.12, z, st.cloth[Math.floor(hr(0, st.cloth.length))]);
    for (let k = 0; k < 4; k++) add('plain', pebble(hr(0.11, 0.2)), x + hr(-px, px), py + 0.14, z + hr(-pz, pz), [0x4f7a2c, 0x6a8a36][k % 2]);
  }
  if (HD) houseDetail(x, z, w, d, h, kind, color, doors);
  mapShapes.houses.push({ x, z, w, d, doors });
  shells.push({ x, z, w, d, h, kind, color, sides, base: lift });
  noteStruct('house', x, z, w, d, 0, lift);
  lift = was;
}

/* ---------- walk-in houses ---------- */
const shells = [], WALL_T = 0.3, DOORWAY = 0.6;   // half the width of the way in
const inHouse = (x, z, pad = 0) => shells.find(s => Math.abs(x - s.x) < s.w / 2 + pad && Math.abs(z - s.z) < s.d / 2 + pad);
function buildShells() {
  const open = (x, z) => !inHouse(x, z, 0.2) && !insideSolid(new THREE.Vector3(x, height(x, z) + 0.5, z), 0.2);
  const todo = shells.filter(s => !s.way);
  const ways = todo.map(s => {   // choose the side with room to walk up to it
    const first = Math.abs(Math.round(s.x * 7 + s.z * 13)) % 4;
    const order = [0, 1, 2, 3].map(i => s.sides[(first + i) % 4]);
    return order.find(a => {
      const dx = s.x + a.nx * a.out + a.nz * a.at, dz = s.z + a.nz * a.out - a.nx * a.at;
      return open(dx + a.nx * 0.7, dz + a.nz * 0.7) && open(dx + a.nx * 1.5, dz + a.nz * 1.5);
    }) || order[0];
  });
  todo.forEach((s, i) => {
    const way = ways[i];
    s.way = way;
    lift = s.base || 0;
    way.frame();
    for (const side of s.sides) {
      const { nx, nz } = side, flat = nx === 0;   // a wall running east to west
      const half = (flat ? s.w : s.d - WALL_T * 2) / 2, depth = side.out - WALL_T / 2;
      // a stretch of this wall, measured along it from the middle
      const piece = (from, to, y0, y1, blocks = true) => {
        const mid = (from + to) / 2, len = to - from, px = s.x + nx * depth + nz * mid, pz = s.z + nz * depth - nx * mid;
        const lx = flat ? len : WALL_T, lz = flat ? WALL_T : len;
        add(s.kind, box(lx, y1 - y0, lz), px, (y0 + y1) / 2, pz, s.color);
        if (blocks) { solid(px, pz, lx, lz, y1); solids[solids.length - 1].wall = true; }
      };
      if (side !== way) { piece(-half, half, 0, s.h); continue; }
      piece(-half, side.at - DOORWAY, 0, s.h);
      piece(side.at + DOORWAY, half, 0, s.h);
      piece(side.at - DOORWAY, side.at + DOORWAY, 2.14, s.h, false);   // over the door
    }
    furnishShell(s, way);
    lift = 0;
  });
}
function furnishShell(s, way) {
  add(s.kind, box(s.w, 0.2, s.d), s.x, s.h - 0.1, s.z, s.color);   // the roof
  add('wood', box(s.w - 0.6, 0.05, s.d - 0.6), s.x, 0.025, s.z, 0x9a7650);
  for (let t = -s.d / 2 + 1; t < s.d / 2 - 0.6; t += 2.2) add('wood', box(s.w - 0.6, 0.16, 0.18), s.x, s.h - 0.28, s.z + t, 0x5a3a1c);
  furnishing = true;
  // everything inside is placed looking in from the door: across to the right, deep away from it
  const { nx, nz } = way, wide = (nx ? s.d : s.w) / 2 - 0.35, deep = (nx ? s.w : s.d) / 2 - 0.35;
  const pick = Math.abs(Math.round(s.x * 31 + s.z * 17)), rugs = [0x9b3224, 0x2f5573, 0xb08030, 0x5a7a4a];
  const at = (across, back) => [s.x + nz * across - nx * back, s.z - nx * across - nz * back];
  const thing = (kind, lx, h, lz, across, back, y, c) => { const [x, z] = at(across, back); add(kind, box(nx ? lz : lx, h, nx ? lx : lz), x, y, z, c); };
  const round = (kind, geo, across, back, y, c) => { const [x, z] = at(across, back); add(kind, geo, x, y, z, c); };
  const block_ = (lx, lz, across, back, h) => { const [x, z] = at(across, back); solid(x, z, nx ? lz : lx, nx ? lx : lz, h); };
  const side = pick % 2 ? 1 : -1;
  thing('cloth', 2.2, 0.02, 1.6, 0, 0.1, 0.065, rugs[pick % 4]);
  // a bed in one far corner
  const bx = side * (wide - 0.55), bz = deep - 1;
  thing('wood', 1, 0.35, 1.9, bx, bz, 0.22, 0x6a4424);
  thing('cloth', 0.92, 0.14, 1.8, bx, bz, 0.46, 0xe4d6b4);
  thing('cloth', 0.96, 0.08, 1.1, bx, bz - 0.36, 0.56, rugs[(pick + 2) % 4]);
  block_(1, 1.9, bx, bz, 0.7);
  // a table and stools in the other
  const tx = -side * (wide - 0.8), tz = deep - 0.75;
  thing('wood', 1.2, 0.08, 0.8, tx, tz, 0.78, 0x7a5030);
  for (const a of [-0.5, 0.5]) thing('wood', 0.08, 0.74, 0.68, tx + a, tz, 0.38, 0x5a3a1c);
  round('lamp', coneG(0.035, 0.12, 4), tx + 0.35, tz - 0.15, 0.93, 0xffffff);
  block_(1.2, 0.8, tx, tz, 0.85);
  // a shelf of pots on the far wall, and jars by the door
  thing('wood', 1.3, 0.06, 0.26, 0, deep - 0.1, 1.55, 0x6a4424);
  furnishing = false;
}

function buildHouses() {
  const reserved = [ // x1, z1, x2, z2
    [-54, -30, -20, 2], [-81, 16, -61, 38], [-70, -13, -54, 5], [16, -38, 84, 54],
    [-24, -48, -4, 8], [-96, -2, -66, 24], [-150, -100, -122, -74], [30, -165, 62, -135],
  ];
  for (let gx = -170; gx <= 80; gx += 8.6) for (let gz = -196; gz <= 88; gz += 8.6) {
    const x = gx + srand(-0.8, 0.8), z = gz + srand(-0.8, 0.8), w = srand(5.2, 7.6), d = srand(5.2, 7.6);
    const hw = w / 2, hd = d / 2;
    const corners = [[x - hw, z - hd], [x + hw, z - hd], [x - hw, z + hd], [x + hw, z + hd]];
    if (!corners.every(([cx, cz]) => insideWalls(cx, cz))) continue;
    if (WALL.some((p, i) => segDist(x, z, p, WALL[(i + 1) % WALL.length]) < Math.max(hw, hd) + 3.2)) continue;
    if (reserved.some(([x1, z1, x2, z2]) => x + hw > x1 && x - hw < x2 && z + hd > z1 && z - hd < z2)) continue;
    if (STREETS.some(s => segDist(x, z, s.from, s.to) < s.w / 2 + Math.max(hw, hd) * 1.08)) continue;
    if (!clearOfRoads(x, z, w, d, 0, 0.9)) continue;
    house(x, z, w, d);
  }
  // a stall only goes where its whole stand is clear of the roadway and the houses
  const placeStall = (x, z, face) => {
    const ok = (px, pz) => {
      for (const [sx, sz] of [[-1.1, -1.8], [1.1, -1.8], [-1.1, 1.8], [1.1, 1.8], [0, 0]]) {
        if (!insideWalls(px + sx, pz + sz) || inHouse(px + sx, pz + sz, 0.4)) return false;
      }
      return clearOfRoads(px, pz, 2.2, 3.6, 0, 0.7) && !insideSolid(new THREE.Vector3(px, height(px, pz) + 0.6, pz), 1.2);
    };
    for (let r = 0; r <= 6.5; r += 0.5) {
      const cands = [[0, 0], [0, r], [0, -r], [r, 0], [-r, 0], [r, r], [-r, r], [r, -r], [-r, -r]];
      if (r > 0) for (let d = 0.5; d < r; d += 0.5) cands.push([d, r], [d, -r], [-d, r], [-d, -r], [r, d], [r, -d], [-r, d], [-r, -d]);
      for (const [dx, dz] of cands) if (ok(x + dx, z + dz)) return stall(x + dx, z + dz, face);
    }
  };
  // gardens and a market square in the new quarters
  for (const [x, z] of [[-142, -92], [-130, -82], [-144, -78], [-126, -94], [36, -158], [54, -142], [40, -140], [58, -160]]) olive(x, z, 1.3);
  for (let x = -100; x <= -30; x += 8) placeStall(x, -108.2, 1);
  // market stalls on both sides of the two main streets
  for (let z = -46; z <= 4; z += 5) { if (Math.abs(z + 38) < 5 || Math.abs(z + 42) < 4) continue; placeStall(-18.4, z, 1); placeStall(-9.6, z, -1); }
  for (let z = 19; z <= 46; z += 7) { placeStall(-18.4, z, 1); placeStall(-9.6, z, -1); }
  for (let x = -54; x <= -22; x += 7) {   // David Street, turned a quarter
    for (const [z, face] of [[17.1, -1], [6.9, 1]]) {
      STALLS.push({ x, z, face, ux: 0, uz: face });   // David Street stalls face along z
      const cloth = [0xb8432f, 0x2f6f8f, 0xd8a43a, 0x6f8a3a][Math.floor(srand(0, 4))];
      block('wood', x, z, 2.6, 0.9, 1, WOOD);
      for (const s of [-1.3, 1.3]) for (const [o, h] of [[0.8, 2.36], [-0.8, 2.82]]) { add('wood', cyl(0.06, 0.06, h, 6), x + s, h / 2, z + face * o, WOOD); solid(x + s, z + face * o, 0.24, 0.24, 2.3); }
      const awning = box(2.9, 0.08, 1.9);
      awning.rotateX(face * 0.28);
      add('cloth', awning, x, 2.6, z, cloth);
      for (let i = -1; i <= 1; i++) add('plain', domeGeo(0.3, 10), x + i * 0.8, 1.01, z, [0xc8562a, 0xe0a82c, 0x7a9a3a][i + 1]);
    }
  }
  buildShells();   // last, so that no door opens onto a stall
}

function palm(x, z, lite) {
  const h = srand(4.5, 6.5), lean = srand(-0.02, 0.02);
  // flared foot and a gently leaning trunk in four lengths
  add('wood', cyl(0.31, 0.4, 0.55, 6), x, 0.27, z, 0x7a5a36);
  const tx = x + 81 * lean;
  for (let i = 0; i < 4; i++) {
    const t = i / 4;
    add('wood', cyl(0.18 + 0.05 * (1 - t), 0.25, h / 4 + 0.04, 6), x + 81 * lean * t * t, h / 4 * (i + 0.5), z, i % 2 ? 0x9a7246 : 0x86603a);
  }
  if (HD && !lite) for (let i = 0; i < 3; i++) {   // a few ring scars up the trunk
    const t = (i + 0.2) / 3;
    add('wood', torusG(0.19 + 0.04 * (1 - t), 0.028, 3, 6).rotateX(Math.PI / 2), x + 81 * lean * t * t, h * t, z, 0x6f5030);
  }
  add('plain', new THREE.IcosahedronGeometry(0.27, 0).scale(1.05, 0.85, 1.05), tx, h - 0.02, z, 0x5c6a32);   // crown boss
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    for (let j = 0; j < 3; j++) {
      const leaf = new THREE.ConeGeometry(0.36 - j * 0.08, 0.9, 4, 1, true);
      leaf.scale(1, 1, 0.18);
      leaf.rotateX(Math.PI / 2 + j * 0.3);
      leaf.translate(0, 0.3 - j * j * 0.14, 0.35 + j * 0.62);
      add('plain', leaf, tx, h, z, j % 2 ? 0x55803a : 0x46702e, a);
    }
  }
  solid(x, z, 0.5, 0.5, h);
  if (HD && !lite) {
    for (let i = 0; i < 2; i++) {   // bunches of dates under the crown
      const t = i * 3.14 + 0.4;
      for (let n = 0; n < 2; n++) add('plain', pebble(0.075).scale(1, 1.35, 1), tx + Math.cos(t) * 0.3 + hr(-0.1, 0.1), h - 0.3 - hr(0, 0.36), z + Math.sin(t) * 0.3 + hr(-0.1, 0.1), n % 3 ? 0xb8641c : 0xd89a2c);
    }
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      for (let j = 1; j < 3; j++) for (const side of [-1, 1]) {   // leaflets along each frond, following its droop
        const leaf = coneG(0.075, 0.8 - j * 0.05, 4, 1, true);
        leaf.scale(1, 1, 0.15); leaf.rotateX(Math.PI / 2); leaf.translate(0, 0, 0.4);
        leaf.rotateX(j * 0.3 + 0.28); leaf.rotateY(side * 1.05);
        leaf.translate(side * 0.05, 0.3 - j * j * 0.14 - 0.03, 0.35 + j * 0.62);
        add('plain', leaf, tx, h, z, (j + i) % 2 ? 0x5e8a3e : 0x487a30, a);
      }
    }
    for (let i = 0; i < 2; i++) {   // a pair of dry fronds hanging under the crown
      const a = hr(0, 6.283);
      for (let j = 0; j < 2; j++) {
        const leaf = coneG(0.16 - j * 0.03, 0.8, 4, 1, true); leaf.scale(1, 1, 0.16);
        leaf.rotateX(Math.PI / 2 + 0.85 + j * 0.28);
        leaf.translate(0, 0.12 - j * 0.36 - j * j * 0.07, 0.25 + j * 0.52);
        add('plain', leaf, tx, h, z, j % 2 ? 0x9a7a3c : 0x8a6a32, a);
      }
    }
  }
}
function olive(x, z, size) {
  const s = size || srand(0.8, 1.4), y = ground(x, z);
  // gnarled, fluted trunk on a flared root foot
  const trunk = new THREE.CylinderGeometry(0.13 * s, 0.3 * s, 1.55 * s, 8);
  trunk.rotateY(0.4); trunk.translate(0, 0.775 * s, 0);
  add('wood', trunk, x, y, z, 0x6a5238);
  add('wood', cyl(0.27 * s, 0.46 * s, 0.36 * s, 8), x, y + 0.16 * s, z, 0x5c4630);
  for (let i = 0; i < 4; i++) {   // roots gripping the ground
    const a = i * 1.57 + 0.5, root = cylinderG(0.05 * s, 0.13 * s, 0.72 * s, 6);
    root.translate(0, 0.36 * s, 0); root.rotateZ(1.05); root.rotateY(a);
    add('wood', root, x + Math.cos(a) * 0.18 * s, y + 0.05 * s, z - Math.sin(a) * 0.18 * s, 0x5c4630);
  }
  for (let i = 0; i < 4; i++) {
    // (the seeded numbers are drawn in this order in both versions)
    const r = srand(0.7, 1.1) * s, cx = x + srand(-0.7, 0.7) * s, cy = y + srand(1.6, 2.3) * s, cz = z + srand(-0.7, 0.7) * s;
    add('plain', new THREE.IcosahedronGeometry(HD ? r * 0.86 : r, 0).scale(1, 0.7, 1), cx, cy, cz, i % 2 ? 0x74835a : 0x5f7048);
    if (HD) for (let n = 0; n < 3; n++) {   // leaves all over the clump
      const up = hr(-0.55, 1), round = Math.sqrt(1 - up * up), t = hr(0, 6.283), out = r * hr(0.9, 1.08);
      const leaf = new THREE.TetrahedronGeometry(0.15 * s);
      leaf.scale(1.5, 0.35, 0.8); leaf.rotateZ(hr(-0.9, 0.9)); leaf.rotateY(hr(0, 6.283));
      add('plain', leaf, cx + Math.cos(t) * round * out, cy + up * out * 0.7, cz + Math.sin(t) * round * out, [0x7e8d62, 0x66784c, 0x93a074, 0x566a40][n % 4]);
    }
  }
  if (HD) {
    for (let i = 0; i < 1; i++) {   // branch
      const limb = cylinderG(0.05 * s, 0.11 * s, 1.1 * s, 6);
      limb.translate(0, 0.55 * s, 0); limb.rotateZ(0.75); limb.rotateY(i * 2.1 + hr(0, 1));
      add('wood', limb, x, y + 1.2 * s, z, 0x6a5238);
    }
    for (let i = 0; i < 3; i++) {   // sprigs that break up the outline
      const t = hr(0, 6.283), r = hr(0.6, 1.35) * s;
      add('plain', new THREE.IcosahedronGeometry(hr(0.16, 0.34) * s, 0).scale(1, 0.6, 1), x + Math.cos(t) * r, y + hr(1.45, 2.65) * s, z + Math.sin(t) * r, [0x74835a, 0x5f7048, 0x879468, 0x55663c][i % 4]);
    }
    for (let i = 0; i < 3; i++) {   // dark olives hanging in the shade of the leaves
      const t = hr(0, 6.283), r = hr(0.5, 1.2) * s;
      add('plain', pebble(0.055 * s).scale(1, 1.25, 1), x + Math.cos(t) * r, y + hr(1.55, 2.5) * s, z + Math.sin(t) * r, i % 3 ? 0x3a3a22 : 0x5a4a28);
    }
  }
  solid(x, z, 0.6, 0.6, y + 3);
}

function buildCountry() {
  // olives and stones, kept clear of roads, fields and buildings
  const clearOf = (x, z) => !insideWalls(x, z) && !insideSolid(new THREE.Vector3(x, 0, z), 2.5)
    && !WALL.some((p, k) => segDist(x, z, p, WALL[(k + 1) % WALL.length]) < 5)
    && !mapShapes.fields.some(f => Math.abs(x - f.x) < f.w / 2 + 2 && Math.abs(z - f.z) < f.d / 2 + 2)
    && !mapShapes.big.some(b => Math.hypot(x - b.x, z - b.z) < Math.max(b.w, b.d) / 2 + 4)
    && !ROADS.some(r => segDist(x, z, r[0], r[1]) < 6) && !(x > -202 && x < -176 && z > 28 && z < 45);
  for (let i = 0; i < 2600; i++) {
    const x = srand(-490, 490), z = srand(-490, 490);
    if (x > 330 && z > -120 && i % 7) continue;   // the desert toward Jericho is bare
    if (!clearOf(x, z)) continue;
    if (i % 2) olive(x, z);
    else {
      const r = srand(0.2, 0.9), gy = height(x, z), phase = x * 1.7 + z * 0.9;
      const rock = new THREE.DodecahedronGeometry(r, 0);
      rock.scale(1.08 + 0.22 * Math.sin(x * 0.61), 0.66 + 0.18 * Math.sin(z * 0.47), 0.9 + 0.26 * Math.cos(x * 0.33 + z * 0.29));
      rock.rotateY(phase); rock.rotateZ(0.18 * Math.sin(phase * 0.7));
      add('stone', rock, x, gy + r * 0.38, z, [0xbfa478, 0xb0986c, 0xc6ac82, 0xa99470][Math.floor((Math.abs(Math.sin(phase * 3.1)) * 3.99))]);
      // a smaller companion stone at the foot
      const cr = r * 0.42, ang = phase * 1.3;
      const peb = new THREE.DodecahedronGeometry(cr, 0); peb.scale(1.2, 0.7, 0.95); peb.rotateY(phase * 2.1);
      add('stone', peb, x + Math.cos(ang) * (r * 0.95 + cr), gy + cr * 0.36, z + Math.sin(ang) * (r * 0.95 + cr), 0xb29a72);
      if (HD) {
        const cr2 = cr * 0.62;
        add('stone', pebble(cr2), x + Math.cos(ang + 1.9) * (r * 0.8 + cr2), gy + cr2 * 0.45, z + Math.sin(ang + 1.9) * (r * 0.8 + cr2), 0xbca47c);
      }
      solid(x, z, r * 1.5, r * 1.5, gy + r * 1.4);
    }
  }
  for (let i = 0; i < 110; i++) { const x = srand(115, 210), z = srand(-85, 55); if (clearOf(x, z) && Math.hypot(x - OLIVET.x, z - OLIVET.z) > 17) olive(x, z); }
  for (const [x, z] of [[-95, 19], [-97, 4], [-106, 20], [-78, 8], [-54, -8], [-70, -15], [24, -28], [26, 22], [28, 44], [74, 24], [72, -28], [30, -30], [76, 44], [-28, -4], [-22, -10],
    [-221, -6], [-251, -8], [-219, 34], [-255, 62], [50, 108], [70, 94], [-46, 130]]) palm(x, z);
  if (HD) for (let i = 0; i < 1500; i++) {   // grass, wild flowers and loose stones over the open country
    const x = hr(-490, 490), z = hr(-490, 490);
    if (x > 330 && z > -120 && i % 9) continue;
    if (!clearOf(x, z)) continue;
    const y = height(x, z);
    if (i % 5 === 0) { for (let n = 0; n < 3; n++) add('grass', new THREE.DodecahedronGeometry(hr(0.05, 0.14)), x + hr(-0.7, 0.7), y + 0.04, z + hr(-0.7, 0.7), 0xb8a47c); continue; }
    const dry = [0x9a8f4a, 0xb0a05a, 0x7f8a42][i % 3];
    for (let n = 0; n < 2; n++) {
      const tall = hr(0.22, 0.46), blade = coneG(0.04, tall, 4);
      blade.translate(0, tall / 2, 0); blade.rotateZ(hr(-0.45, 0.45)); blade.rotateX(hr(-0.45, 0.45));
      add('grass', blade, x + hr(-0.16, 0.16), y, z + hr(-0.16, 0.16), dry);
    }
    if (i % 11 === 0) for (let n = 0; n < 3; n++) add('grass', pebble(0.06), x + hr(-0.6, 0.6), y + hr(0.16, 0.3), z + hr(-0.6, 0.6), [0xc0392b, 0xe8c547, 0xf0ead8, 0x8a6ac0][i % 4]);
  }
}

const PLACED = {};   // where a moved shrine building really stands, for later dressing
const ROADS = [];   // country.js fills this with the roads outside the walls
buildGround();
lift = footBase(0, 0);   // the old city sits in its ground, sunk a little like every other building
buildWalls();
buildSepulchre();
buildCitadel();
buildPool();
buildTempleMount();
buildHouses();
lift = 0;
/* country.js adds the places outside the walls, then finishes the world */

