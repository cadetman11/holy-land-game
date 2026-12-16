'use strict';
/* Rendering set-up, textures and the city of Jerusalem (about 1170, simplified and compressed).
   x runs east, z runs south, so north is up on the map. */
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// the city is the same every time you play
let seed = 1187;
const srand = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);

const renderer = new THREE.WebGLRenderer({ antialias: true });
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
      top: { value: new THREE.Color(0.09, 0.18, 0.40) }, cloud: { value: new THREE.Color(0.93, 0.80, 0.66) }, stars: { value: 0 }, starTurn: { value: 0 } },
    vertexShader: `varying vec3 d; void main(){ d = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 sun, horizon, middle, top, cloud; uniform float stars, starTurn; varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        float y = max(d.y, 0.0);
        vec3 c = mix(horizon, middle, pow(y, 0.45));
        c = mix(c, top, smoothstep(0.3, 1.0, y));
        vec2 p = d.xz / (y + 0.18) * 1.6;
        float cl = n(p) * 0.6 + n(p * 2.7) * 0.28 + n(p * 6.3) * 0.12;
        c = mix(c, cloud, smoothstep(0.55, 0.82, cl) * smoothstep(0.02, 0.2, y) * 0.7);
        float s = max(dot(d, sun), 0.0);
        c += mix(vec3(1.0,0.72,0.4) * (pow(s, 8.0) * 0.25 + pow(s, 900.0) * 4.0),
          vec3(0.75,0.82,1.0) * (pow(s, 60.0) * 0.12 + smoothstep(0.99955, 0.9997, s) * 0.9), stars);   // sun, or moon
        float ca = cos(starTurn), sa = sin(starTurn);
        vec3 sd = vec3(d.x * ca - d.z * sa, d.y, d.x * sa + d.z * ca);
        vec3 q = floor(sd * 220.0);
        c += vec3(step(0.9975, fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.5))) * stars * smoothstep(0.02, 0.25, sd.y) * 0.8;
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
scene.fog = new THREE.Fog(new THREE.Color(0.82, 0.6, 0.4), HD ? 75 : 55, HD ? 720 : 540);
/* ranges of hills beyond the edge of the land, that travel with you and are never reached */
const ridges = [[1150, 75, 150, 0.55, 3], [960, 30, 85, 0.75, 11]].map(([r, low, high, shade, turn]) => {
  const g = new THREE.CylinderGeometry(r, r, 1, 144, 1, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)) + turn;
    const k = 0.5 + 0.25 * Math.sin(a * 5) + 0.17 * Math.sin(a * 11 + turn) + 0.08 * Math.sin(a * 23);
    p.setY(i, p.getY(i) > 0 ? low + (high - low) * k : -120);
  }
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.82 - 0.27 * shade, 0.6 - 0.22 * shade, 0.4 - 0.1 * shade),
    side: THREE.BackSide, fog: false, transparent: true, opacity: 0.6, depthWrite: false }));
  m.frustumCulled = false;
  // where each point of the range stands, and how high it rises when there is land under it
  m.userData.peaks = [];
  for (let i = 0; i < p.count; i++) if (p.getY(i) > -120) m.userData.peaks.push([i, p.getX(i), p.getZ(i), p.getY(i)]);
  scene.add(m);
  return m;
});
/* No hills stand in the sea: each point of a range sinks out of sight where it, or the way to it, is water.
   Over the flat land of Egypt they are only low dunes. */
let ridgesAt = null;
function shapeRidges(eye) {
  if (ridgesAt && Math.hypot(eye.x - ridgesAt.x, eye.z - ridgesAt.z) < 16) return;
  ridgesAt = { x: eye.x, z: eye.z };
  const { smooth } = Terrain;
  for (const m of ridges) {
    const p = m.geometry.attributes.position;
    for (const [i, dx, dz, top] of m.userData.peaks) {
      let dry = 1;
      for (const k of [0.45, 0.75, 1, 1.5]) dry = Math.min(dry, smooth(-60, 260, SEA.inland(eye.x + dx * k, eye.z + dz * k)));
      const x = eye.x + dx, z = eye.z + dz, flat = smooth(-2900, -3400, x) * smooth(1300, 1800, z);
      p.setY(i, Terrain.mix(-120, top * (1 - 0.75 * flat), dry));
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
function courses(g, s, rows, cols, gap, lo, hi, mortar) {
  g.fillStyle = grey(mortar);
  g.fillRect(0, 0, s, s);
  const h = s / rows, w = s / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * w / 2 + srand(0, 8);
    for (let c = -1; c <= cols; c++) {
      const v = Math.round(srand(lo, hi)), x = c * w + shift;
      for (const off of [0, s, -s]) {
        g.fillStyle = grey(v);
        g.fillRect(x + off + gap / 2, r * h + gap / 2, w - gap, h - gap);
        g.fillStyle = 'rgba(255,255,255,.25)';
        g.fillRect(x + off + gap / 2, r * h + gap / 2, w - gap, 2);
        g.fillStyle = 'rgba(0,0,0,.18)';
        g.fillRect(x + off + gap / 2, (r + 1) * h - gap / 2 - 3, w - gap, 3);
      }
    }
  }
}
const TEX = {
  ashlar: paint((g, s) => { courses(g, s, 6, 3, 3, 195, 245, 140); speckle(g, s, 2600, 0.14); }),
  plaster: paint((g, s) => {
    g.fillStyle = grey(232); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(120,95,60,${srand(0.02, 0.09)})`; g.beginPath(); g.arc(srand(0, s), srand(0, s), srand(6, 34), 0, 7); g.fill(); }
    speckle(g, s, 3000, 0.13);
  }),
  cobble: paint((g, s) => {
    g.fillStyle = grey(160); g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      g.fillStyle = grey(Math.round(srand(185, 228)));
      g.beginPath();
      g.ellipse(x * 32 + 16 + (y % 2) * 12 + srand(-3, 3), y * 32 + 16 + srand(-3, 3), srand(12, 16), srand(11, 14), srand(0, 3), 0, 7);
      g.fill();
    }
    speckle(g, s, 2000, 0.15);
  }),
  flag: paint((g, s) => { courses(g, s, 4, 3, 3, 205, 245, 160); speckle(g, s, 1800, 0.1); }),
  earth: paint((g, s) => {
    g.fillStyle = grey(215); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(90,65,30,${srand(0.02, 0.1)})`; g.beginPath(); g.arc(srand(0, s), srand(0, s), srand(4, 26), 0, 7); g.fill(); }
    speckle(g, s, 5000, 0.2);
  }),
  wood: paint((g, s) => {
    for (let x = 0; x < s; x += 32) { g.fillStyle = grey(Math.round(srand(160, 225))); g.fillRect(x, 0, 30, s); g.fillStyle = grey(70); g.fillRect(x + 30, 0, 2, s); }
    speckle(g, s, 1500, 0.2);
  }),
  tile: paint((g, s) => {
    g.fillStyle = '#2b5f8f'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? '#2f8a8a' : '#1f477a'; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
      g.fillStyle = '#e4d9b4'; g.save(); g.translate(x * 32 + 16, y * 32 + 16); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore();
    }
  }),
  mail: paint((g, s) => {
    g.fillStyle = grey(120); g.fillRect(0, 0, s, s);
    g.strokeStyle = grey(225); g.lineWidth = 3;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.beginPath(); g.arc(x * 16 + (y % 2) * 8, y * 16 + 8, 6, 0, 7); g.stroke(); }
  }),
  cloth: paint((g, s) => {
    g.fillStyle = grey(230); g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 4) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(i, 0, 1, s); g.fillRect(0, i, s, 1); }
    speckle(g, s, 1500, 0.12);
  }),
};

/* ---------- static geometry, merged by material so the city draws quickly ---------- */
const KINDS = {
  stone:  { map: 'ashlar', scale: 3, rough: 0.95 },
  plaster:{ map: 'plaster', scale: 5, rough: 1 },
  paving: { map: 'cobble', scale: 2.4, rough: 0.95 },
  marble: { map: 'flag', scale: 4, rough: 0.75 },
  earth:  { map: 'earth', scale: 9, rough: 1 },
  wood:   { map: 'wood', scale: 2, rough: 0.9 },
  cloth:  { map: 'cloth', scale: 1.5, rough: 1 },
  tile:   { map: 'tile', scale: 2.4, rough: 0.35 },
  plain:  { rough: 0.9 },
  lead:   { rough: 0.5, metal: 0.55 },
  gold:   { rough: 0.25, metal: 1 },
  water:  { rough: 0.08, metal: 0.7 },
  river:  { rough: 0.18 },
  grass:  { rough: 1 },
  lamp:   { material: new THREE.MeshStandardMaterial({ color: 0x3a2410, emissive: 0xffa838 }) },
};
const bins = {}, TILE = HD ? 60 : 170;   // smaller patches in the download, so less is drawn each frame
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
function add(kind, geo, x, y, z, color = 0xffffff, ry = 0) {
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
  const size = furnishing ? 24 : TILE, tile = Math.floor((loX + hiX) / 2 / size) + ',' + Math.floor((loZ + hiZ) / 2 / size);
  const key = kind + '|' + tile + (furnishing ? '|in' : '');
  const b = bins[key] || (bins[key] = { kind, indoor: furnishing, pos: new GrowF(), nor: new GrowF(), uv: new GrowF(), col: new GrowF(), idx: new GrowI(), count: 0 });
  const base = b.count; b.count += count;
  const s = KINDS[kind].scale || 1, c = linear(color), liftY = y + lift;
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
    if (k.map) { opts.map = TEX[k.map]; opts.bumpMap = TEX[k.map]; opts.bumpScale = 0.04; }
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
const domeGeo = (r, n = 24) => sphereG(r, n, 12, 0, Math.PI * 2, 0, Math.PI / 2);

/* ---------- the lie of the land ---------- */
const OLIVET = { x: 185, z: -15, r: 70, top: 14, h: 16 };
const HILLS = [
  OLIVET,
  { x: 345, z: -405, r: 55, top: 10, h: 13 },    // the two Horns of Hattin
  { x: 425, z: -385, r: 60, top: 12, h: 15 },
  { x: -400, z: -235, r: 75, top: 26, h: 11 },   // the mound under Belmont castle
  { x: -235, z: -1600, r: 190, top: 35, h: 46 },  // Gerizim and Ebal, either side of Nablus
  { x: 150, z: -1500, r: 170, top: 30, h: 48 },
  { x: 470, z: -1790, r: 150, top: 18, h: 44 },   // Tabor
  { x: -1500, z: -1060, r: 150, top: 30, h: 16 },  // the landward end of Carmel
  { x: 150, z: 720, r: 95, top: 16, h: 26 },      // the mound of Herodium
  { x: 700, z: 1370, r: 125, top: 55, h: 34 },    // Masada
  { x: 1180, z: -520, r: 320, top: 60, h: 30 },   // the heights of Gilead
  { x: 2380, z: -1610, r: 150, top: 44, h: 24 },  // Jabal al-Druze, above the Hauran
  { x: -520, z: 760, r: 250, top: 50, h: 26 },
  { x: 260, z: 1560, r: 280, top: 40, h: 28 },
  { x: -2480, z: 3045, r: 140, top: 24, h: 56 },   // Mount Sinai
  { x: -2330, z: 2870, r: 150, top: 22, h: 34 },
  { x: -2580, z: 2950, r: 140, top: 20, h: 38 },
];
function height(x, z, bare) {   // bare: the ground itself, under any bridge
  if (x > 11000) return 0;   // the rooms indoors are built flat, far off the edge of the land
  if (!bare) { const deck = platformAt(x, z); if (deck) return deck.y; }
  let y = 0;
  for (const o of HILLS) {
    const d = Math.hypot(x - o.x, (z - o.z) * 0.75);
    if (d >= o.r) continue;
    const t = clamp((o.r - d) / (o.r - o.top), 0, 1);
    y = Math.max(y, o.h * t * t * (3 - 2 * t));
  }
  return Terrain.sample(x, z) + y;
}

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
function block(kind, x, z, w, h, d, color, ry = 0) {
  const y = ground(x, z);
  add(kind, box(w, h, d), x, y + h / 2, z, color, ry);
  solid(x, z, w, d, y + h, ry);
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
  { from: [-168, -112], to: [80, -112], w: 6, name: 'Bezetha Street' },
  { from: [-168, -38], to: [-58, -38], w: 5, name: '' },
  { from: [-168, 52], to: [-30, 52], w: 5, name: 'Smiths Street' },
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
    add('paving', g, (s.from[0] + s.to[0]) / 2, 0.045 + i * 0.001, (s.from[1] + s.to[1]) / 2, 0xe6d0a6, Math.atan2(-dz, dx));
  });
}

function merlons(x, z, len, a, y, depth, color) {
  for (let d = -len / 2 + 0.9; d < len / 2 - 0.4; d += 2.1) {
    add('stone', box(1.1, 0.9, depth), x + d * Math.cos(a), y + 0.45, z - d * Math.sin(a), color, a);
  }
}
function tower(x, z, w, h, a = 0, color = STONE2) {
  block('stone', x, z, w, h, w, color, a);
  add('stone', box(w + 0.6, 0.5, w + 0.6), x, h + 0.25, z, STONE, a);
  const half = w / 2;
  for (const [lx, lz, rot] of [[0, half, 0], [0, -half, 0], [half, 0, Math.PI / 2], [-half, 0, Math.PI / 2]]) {
    merlons(x + lx * Math.cos(a) + lz * Math.sin(a), z - lx * Math.sin(a) + lz * Math.cos(a), w, a + rot, h + 0.5, 0.5, STONE);
  }
  for (const s of [-1, 1]) add('plain', box(0.3, 1.2, w + 0.1), x + s * Math.cos(a) * w * 0.2, h * 0.65, z - s * Math.sin(a) * w * 0.2, 0x2a1d12, a);
  if (HD) {
    add('stone', box(w + 0.3, 0.22, w + 0.3), x, h * 0.45, z, STONE, a);   // string courses
    add('stone', box(w + 0.24, 0.3, w + 0.24), x, 0.15, z, STONE2, a);
    for (const s of [-1, 1]) add('plain', box(w + 0.08, 0.9, 0.16), x + s * Math.sin(a) * w * 0.2, h * 0.32, z + s * Math.cos(a) * w * 0.2, 0x241810, a + Math.PI / 2);   // arrow slits
    for (let k = -half + 0.5; k < half - 0.3; k += 0.8) for (const s of [-1, 1]) {   // corbels under the parapet
      add('stone', box(0.22, 0.3, 0.3), x + k * Math.cos(a) + s * half * Math.sin(a), h - 0.12, z - k * Math.sin(a) + s * half * Math.cos(a), STONE2, a);
    }
  }
}
function door(x, z, a, w, h) {   // standing open: darkness within, a leaf flung back to either side
  add('plain', box(w, h, 0.3), x, h / 2, z, 0x140d08, a);
  add('plain', new THREE.CylinderGeometry(w / 2, w / 2, 0.3, 16, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), x, h, z, 0x140d08, a);
  for (const s of [-1, 1]) {
    const off = s * w * 0.76;
    add('wood', box(w / 2, h, 0.38), x + Math.cos(a) * off, h / 2, z - Math.sin(a) * off, WOOD, a);
  }
}

function buildWalls() {
  const H = 8;
  WALL.forEach((p, i) => {
    const q = WALL[(i + 1) % WALL.length];
    const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), a = Math.atan2(-dz, dx);
    const piece = (from, to) => {
      if (to - from < 0.5) return;
      const m = (from + to) / 2 / len, x = p[0] + dx * m, z = p[1] + dz * m;
      block('stone', x, z, to - from, H, 2.4, STONE, a);
      add('stone', box(to - from, 0.35, 2.9), x, H - 0.4, z, STONE2, a);
      merlons(x, z, to - from, a, H, 2.4, STONE);
    };
    let start = 0;
    for (const g of GATES.filter(g => g.seg === i).sort((a, b) => a.t - b.t)) {
      const c = g.t * len;
      piece(start, c - 3);
      start = c + 3;
      const [gx, gz] = along(i, g.t), ux = dx / len, uz = dz / len;
      for (const s of [-1, 1]) tower(gx + ux * s * 4.6, gz + uz * s * 4.6, 4, 11.5, a);
      add('stone', box(5.4, 3, 3), gx, 7, gz, STONE, a);
      merlons(gx, gz, 5.4, a, 8.5, 3, STONE);
      add('stone', new THREE.TorusGeometry(2.6, 0.45, 6, 18, Math.PI), gx, 3.1, gz, STONE2, a);
      mapShapes.big.push({ x: gx, z: gz, w: 7, d: 4, a, c: '#8a5a2a' });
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
  add(kind, ball(r * 0.08), x, y + r * squash + r * 0.05, z, color);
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
  add('stone', cyl(7.2, 7.2, 11, 24), -44, 5.5, -18, STONE);
  solid(-44, -18, 12.5, 12.5, 11);
  add('stone', cyl(7.6, 7.6, 0.5, 24), -44, 11.2, -18, STONE2);
  add('stone', cyl(5.4, 5.6, 2.4, 24), -44, 12.6, -18, STONE);
  ring(12, 5.55, -44, -18, (x, z, a) => add('plain', box(0.7, 1.3, 0.2), x, 12.6, z, 0x2a1d12, a));
  dome('lead', -44, 13.8, -18, 5.5, 0x8d97a0);
  cross(-44, 19.6, -18);
  block('stone', -32, -18, 14, 9, 11, STONE);
  dome('lead', -32, 9, -18, 4, 0x8d97a0);
  cross(-32, 13.2, -18);
  add('stone', cyl(3, 3, 8, 16), -25, 4, -18, STONE2);
  dome('lead', -25, 8, -18, 3, 0x8d97a0);
  tower(-46, -8, 4.6, 16, 0, STONE);
  dome('lead', -46, 17.4, -8, 1.8, 0x8d97a0);
  for (const x of [-37, -32.6]) {
    door(x, -12.3, 0, 2.6, 3);
    add('stone', new THREE.TorusGeometry(1.6, 0.3, 6, 16, Math.PI), x, 3, -12.2, STONE2);
    add('plain', box(1.4, 1.8, 0.2), x, 6.2, -12.4, 0x2a1d12);
  }
  const court = new THREE.PlaneGeometry(18, 11);
  court.rotateX(-Math.PI / 2);
  add('marble', court, -34, 0.02, -6.5, 0xe8d6b0);
  for (const x of [-43, -25]) for (let z = -10; z <= -2; z += 4) {
    add('marble', cyl(0.35, 0.4, 3.4, 10), x, 1.7, z, 0xf0e2c4);
    add('marble', box(1, 0.3, 1), x, 3.55, z, 0xf0e2c4);
    solid(x, z, 0.8, 0.8, 3.6);
  }
  mapShapes.big.push({ x: -44, z: -18, w: 13, d: 13, c: '#9a8a78', round: true }, { x: -30, z: -18, w: 16, d: 11, c: '#9a8a78' });
}

function buildCitadel() {
  block('stone', -71, 27, 13, 9, 14, STONE2);
  merlons(-71, 20, 13, 0, 9, 0.7, STONE);
  merlons(-71, 34, 13, 0, 9, 0.7, STONE);
  merlons(-77.5, 27, 14, Math.PI / 2, 9, 0.7, STONE);
  merlons(-64.5, 27, 14, Math.PI / 2, 9, 0.7, STONE);
  tower(-73, 30, 7, 19, 0, STONE);
  tower(-65, 21, 4.5, 13);
  door(-71, 19.9, 0, 2.6, 2.8);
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
  const n = Math.floor(len / 3);
  for (let i = 0; i <= n; i++) {
    const d = -len / 2 + i * len / n, px = x + d * Math.cos(a), pz = z - d * Math.sin(a);
    add('marble', cyl(0.24, 0.28, h, 8), px, h / 2, pz, 0xf0e2c4);
    solid(px, pz, 0.55, 0.55, h);
    if (i < n) {
      const m = d + len / n / 2;
      add('marble', new THREE.TorusGeometry(len / n / 2, 0.2, 5, 10, Math.PI), x + m * Math.cos(a), h, z - m * Math.sin(a), 0xead7b2, a);
    }
  }
  add('marble', box(len, 0.5, 0.6), x, h + len / n / 2 + 0.2, z, 0xead7b2, a);
}

function buildTempleMount() {
  const floor = new THREE.PlaneGeometry(60, 84);
  floor.rotateX(-Math.PI / 2);
  add('marble', floor, 50, 0.012, 8, 0xdcc9a2);
  // the enclosure wall, open where the streets arrive
  const low = (x1, z1, x2, z2) => block('stone', (x1 + x2) / 2, (z1 + z2) / 2, Math.hypot(x2 - x1, z2 - z1), 3, 1.2, STONE2, Math.atan2(z1 - z2, x2 - x1));
  low(20, -34, 20, -23); low(20, -17, 20, 8); low(20, 16, 20, 48);
  low(20, -34, 47, -34); low(53, -34, 80, -34); low(20, 50, 39, 50); low(47, 50, 80, 50);
  for (const z of [-20, 12]) add('stone', new THREE.TorusGeometry(3.4, 0.5, 6, 18, Math.PI), 20, 3, z, STONE, Math.PI / 2);

  // Dome of the Rock: octagon, tiled drum, golden dome
  const cx = 50, cz = -4;
  add('marble', cyl(17, 17.5, 0.14, 8), cx, 0.07, cz, 0xf2e6c8);
  add('marble', new THREE.CylinderGeometry(11, 11, 4, 8, 1).rotateY(Math.PI / 8), cx, 2, cz, 0xf4ead2);
  add('tile', new THREE.CylinderGeometry(11.05, 11.05, 3.2, 8, 1).rotateY(Math.PI / 8), cx, 5.6, cz, 0xffffff);
  add('marble', new THREE.CylinderGeometry(11.4, 11.4, 0.5, 8).rotateY(Math.PI / 8), cx, 7.4, cz, 0xeee0c0);
  add('lead', new THREE.CylinderGeometry(6.4, 11, 1.4, 8).rotateY(Math.PI / 8), cx, 8.3, cz, 0x9aa2a8);
  add('tile', cyl(6.3, 6.3, 3.4, 32), cx, 10.6, cz, 0xffffff);
  ring(16, 6.4, cx, cz, (x, z, a) => add('plain', box(0.8, 1.7, 0.15), x, 10.6, z, 0x1d2a3a, a));
  add('gold', cyl(6.6, 6.6, 0.45, 32), cx, 12.5, cz, 0xe8b83c);
  dome('gold', cx, 12.7, cz, 6.4, 0xf0c248, 1.18);
  ring(8, 10.3, cx, cz, (x, z, a) => {
    add('plain', box(1.8, 2.8, 0.25), x, 1.6, z, 0x35261a, a);
    add('marble', new THREE.TorusGeometry(1.05, 0.2, 5, 12, Math.PI), x, 3, z, 0xcbb58c, a);
  });
  solid(cx, cz, 20.5, 20.5, 8);
  solid(cx, cz, 20.5, 20.5, 8, Math.PI / 4);
  for (const [x, z, a] of [[cx, cz - 18, 0], [cx - 18, cz, Math.PI / 2], [cx, cz + 17, 0]]) arcade(x, z, 12, a);

  // Al-Aqsa mosque
  block('stone', 50, 39, 24, 7, 17, STONE);
  block('stone', 50, 39, 8, 9.5, 18, STONE);
  dome('lead', 50, 9.5, 34, 4.2, 0x7d868e);
  arcade(50, 28.5, 24, 0, 3.2);
  for (let x = 41; x <= 59; x += 4.5) add('plain', box(2, 3, 0.2), x, 1.5, 30.4, 0x35261a);
  merlons(50, 30.5, 24, 0, 7, 0.5, STONE);
  mapShapes.big.push({ x: cx, z: cz, w: 22, d: 22, c: '#d8a830', round: true }, { x: 50, z: 39, w: 24, d: 17, c: '#8a8f96' });
}

function stall(x, z, face, tint) {   // face is the direction toward the street
  const cloth = tint || [0xb8432f, 0x2f6f8f, 0xd8a43a, 0x6f8a3a, 0x7a3f6a, 0xe4d6b4][Math.floor(srand(0, 6))];
  const a = face > 0 ? Math.PI / 2 : -Math.PI / 2;
  block('wood', x, z, 2.6, 0.9, 1, WOOD, a);
  // four posts, each cut to where the sloping cloth passes over it
  for (const s of [-1.3, 1.3]) for (const [o, h] of [[0.8, 2.36], [-0.8, 2.82]]) { add('wood', cyl(0.06, 0.06, h, 6), x + face * o, h / 2, z + s, WOOD); solid(x + face * o, z + s, 0.24, 0.24, 2.3); }
  const awning = box(2.9, 0.08, 1.9);
  awning.rotateX(0.28);
  add('cloth', awning, x, 2.6, z, cloth, a);
  const goods = [0xc8562a, 0xe0a82c, 0x8a3a20, 0x7a9a3a, 0xd8c090];
  for (let i = -1; i <= 1; i++) {
    add('wood', cyl(0.3, 0.24, 0.3, 10), x, 1.05, z + i * 0.8, 0xb08a58);
    add('plain', domeGeo(0.28, 10), x, 1.16, z + i * 0.8, goods[Math.floor(srand(0, 5))]);
  }
  for (let i = 0; i < 2; i++) {
    add('plain', ball(0.3, 10).scale(0.8, 1.2, 0.8), x - face * 0.6, 0.36, z + srand(-1.6, 1.6), 0xa85a34);
  }
  if (HD) {
    for (let i = -1; i <= 1; i++) {   // fruit and spice heaped in the baskets
      const fruit = goods[Math.floor(hr(0, 5))];
      for (let n = 0; n < 14; n++) {
        const t = hr(0, 6.283), r = Math.sqrt(hr()) * 0.24;
        add('plain', pebble(0.07), x + Math.cos(t) * r, 1.24 + (0.24 - r) * 0.7, z + i * 0.8 + Math.sin(t) * r, fruit);
      }
      add('wood', torusG(0.3, 0.025, 5, 16).rotateX(Math.PI / 2), x, 1.2, z + i * 0.8, 0x7a5a32);
    }
    for (let k = -0.9; k <= 0.9; k += 0.2) add('cloth', coneG(0.09, 0.22, 4).rotateX(Math.PI), x + face * 0.88, 2.24, z + k * 1.0, k % 0.4 ? cloth : 0xe4d6b4);   // fringe
    for (let k = 0; k < 4; k++) add('plain', pebble(0.075).scale(1, 2.2, 1), x + face * 0.3, 2.3, z - 1 + k * 0.66, goods[Math.floor(hr(0, 5))]);   // hanging bunches
  }
}

// jars, rugs, vines and lanterns: nothing here is solid
function houseDetail(x, z, w, d, h, kind, color, doors) {
  const rugs = [0x9b3224, 0x2f5573, 0xb08030, 0x5a7a4a, 0xe4d6b4];
  for (let i = 0, n = Math.floor(hr(0, 4)); i < n; i++) {   // jars on the flat roof
    const jx = x + hr(-0.32, 0.32) * w, jz = z + hr(0.18, 0.34) * d, s = hr(0.7, 1.15);
    add('plain', sphereG(0.24 * s, 10, 8).scale(1, 1.25, 1), jx, h + 0.3 * s, jz, 0xb0643a);
    add('plain', torusG(0.1 * s, 0.025 * s, 6, 12).rotateX(Math.PI / 2), jx, h + 0.6 * s, jz, 0x9a5430);
  }
  if (hr() < 0.35) {   // a rug hung over the parapet to air
    const rx = x + hr(-0.2, 0.2) * w, c = rugs[Math.floor(hr(0, 5))];
    add('cloth', box(1.2, 1.1, 0.04), rx, h - 0.02, z + d / 2 + 0.05, c);
    add('cloth', box(1.2, 0.1, 0.05), rx, h - 0.35, z + d / 2 + 0.07, rugs[Math.floor(hr(0, 5))]);
    for (let k = -0.55; k <= 0.56; k += 0.11) add('cloth', box(0.03, 0.14, 0.02), rx + k, h - 0.64, z + d / 2 + 0.05, 0xe4d6b4);
  }
  for (let i = 0; i < 5; i++) {   // odd stones standing a little proud of the wall
    const front = hr() < 0.5, side = hr() < 0.5 ? -1 : 1, span = front ? w : d;
    const at = side * hr(0.36, 0.45) * span, y = hr(0.3, h - 0.5), face = hr() < 0.5 ? -1 : 1;
    add('stone', box(front ? hr(0.35, 0.7) : 0.06, hr(0.18, 0.3), front ? 0.06 : hr(0.35, 0.7)),
      x + (front ? at : face * w / 2), y, z + (front ? face * d / 2 : at), color);
  }
  if (hr() < 0.22) {   // a vine climbing one corner
    const sx = hr() < 0.5 ? -1 : 1, top = hr(1.8, h);
    for (let i = 0; i < 28; i++) {
      const y = hr(0, top);
      add('plain', new THREE.IcosahedronGeometry(hr(0.06, 0.13), 0), x + sx * (w / 2 - hr(0, 0.25 + (1 - y / h) * 0.7)), y, z + d / 2 + 0.06, hr() < 0.5 ? 0x4f7a2c : 0x6a8a36);
    }
    add('wood', cyl(0.035, 0.06, top, 6), x + sx * (w / 2 - 0.25), top / 2, z + d / 2 + 0.04, 0x5a4228);
  }
  for (const [dx, dz, nx, nz] of doors) {
    if (hr() > 0.3) continue;   // a lantern beside some doors
    const lx = dx + nx * 0.22 - nz * 0.95, lz = dz + nz * 0.22 + nx * 0.95;
    add('wood', box(0.05, 0.05, 0.3), lx - nx * 0.1, 2.35, lz - nz * 0.1, 0x3a2414, Math.atan2(nx, nz));
    add('gold', cyl(0.09, 0.07, 0.2, 8), lx, 2.17, lz, 0x9a7a38);
    add('plain', coneG(0.12, 0.1, 8), lx, 2.34, lz, 0x3a2414);
  }
}

const HOUSE_DEFAULT = { kinds: ['plaster', 'plaster', 'stone'], colors: [0xeed9ae, 0xe2c490, 0xf2e4c2, 0xd9b788, 0xe8cfa6, 0xcfae82],
  cloth: [0xb8432f, 0xd8c9a0, 0x55707f], roofs: ['dome', 'box', 'shade', 'flat', 'flat'], trim: STONE2, lattice: 0x6a4424, tile: 0xb4552f,
  dome: 0xf0e2c2, shutters: [0x3f6a6a, 0x8a4a2a, 0x5a7a3a], tall: 6.6, short: 3.1 };
/* A flat-roofed house of the Levant, or whatever the town's own builders raise: st sets the stone, the roofs
   and the small things by the doors. The walls and doorway are taken up later by buildShells(). */
function house(x, z, w, d, style) {
  const st = style ? Object.assign({}, HOUSE_DEFAULT, style) : HOUSE_DEFAULT;
  const h = srand(st.short, st.tall);
  const kind = st.kinds[Math.floor(srand(0, st.kinds.length))];
  const color = st.colors[Math.floor(srand(0, st.colors.length))];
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
    for (let i = 0, n = Math.floor(srand(0, 3)); i < n; i++) add('plain', ball(0.2, 8).scale(1, 1.25, 1), x + srand(-0.3, 0.3) * w, h + 0.82, z + srand(-0.3, 0.3) * d, 0xb0643a);
  }
  // doors, windows and shutters on every side
  const doors = [];
  let bay = false;
  for (const [nx, nz, a, span, out] of [[0, 1, 0, w, d / 2], [0, -1, Math.PI, w, d / 2], [1, 0, Math.PI / 2, d, w / 2], [-1, 0, -Math.PI / 2, d, w / 2]]) {
    const put = (kindName, geo, off, y, depth, c) => add(kindName, geo, x + nx * (out + depth) + nz * off, y, z + nz * (out + depth) - nx * off, c, a);
    const at = srand(-span * 0.25, span * 0.25);
    doors.push([x + nx * out + nz * at, z + nz * out - nx * at, nx, nz]);
    sides.push({ nx, nz, at, span, out, frame() {   // the stonework round the way in, on whichever side that is
      put('stone', new THREE.TorusGeometry(0.66, 0.14, 5, 10, Math.PI), at, 2, 0.04, st.trim);
      for (const k of [-1, 1]) put('stone', box(0.18, 2, 0.2), at + k * 0.66, 1, 0.05, st.trim);   // door posts
      put('stone', box(1.5, 0.14, 0.45), at, 0.07, 0.2, st.trim);                                  // step
    } });
    const spotAt = (off, depth) => [x + nx * (out + depth) + nz * off, z + nz * (out + depth) - nx * off];
    if (st.awning && srand() < st.awning) {   // a cloth over the door, held on two poles
      put('cloth', box(1.9, 0.07, 1.15).rotateX(0.25), at, 2.45, 0.55, st.cloth[Math.floor(srand(0, st.cloth.length))]);
      for (const k of [-1, 1]) { put('wood', cyl(0.04, 0.05, 2.3, 6), at + k * 0.88, 1.15, 1.05, 0x6a4424); const q = spotAt(at + k * 0.88, 1.05); solid(q[0], q[1], 0.18, 0.18, 2.3); }
    }
    if (srand() < 0.25) {   // a water jar or a bench by the door
      if (srand() < 0.5) { put('plain', new THREE.SphereGeometry(0.24, 9, 7).scale(1, 1.3, 1), at + 1.15, 0.31, 0.3, 0xb0643a); put('plain', cyl(0.11, 0.09, 0.14, 9), at + 1.15, 0.66, 0.3, 0x9a5430); const q = spotAt(at + 1.15, 0.3); solid(q[0], q[1], 0.48, 0.48, 0.85); }
      else { put('stone', box(1.3, 0.42, 0.42), at - 1.05, 0.21, 0.32, STONE); const q = spotAt(at - 1.05, 0.32); solid(q[0], q[1], nx ? 0.5 : 1.4, nx ? 1.4 : 0.5, 0.45); }
    }
    // a projecting wooden window on one side of some Egyptian and Levantine houses
    if (st.bay && !bay && srand() < 0.45) {
      bay = true;
      put('wood', box(1.35, 1.55, 0.5), 0, h - 1.5, 0.3, st.lattice);
      put('wood', box(1.5, 0.12, 0.66), 0, h - 0.68, 0.3, st.lattice);
      put('plain', box(0.5, 0.95, 0.06), -0.32, h - 1.5, 0.57, 0x2b1d14);
      put('plain', box(0.5, 0.95, 0.06), 0.32, h - 1.5, 0.57, 0x2b1d14);
      for (const s of [-0.34, 0, 0.34]) put('wood', box(0.05, 1, 0.06), s, h - 1.5, 0.58, 0x8a6a42);
      continue;
    }
    for (let k = -1; k <= 1; k += 2) {
      if (srand() < 0.25) continue;
      const wx = k * span * 0.3, y = h - 1.3;
      put('plain', box(0.6, 0.85, 0.08), wx, y, 0.01, 0x2b1d14);
      put('stone', box(0.9, 0.14, 0.24), wx, y - 0.5, 0.08, st.trim);
      put('stone', box(0.82, 0.16, 0.14), wx, y + 0.5, 0.05, st.trim);                            // lintel
      put('wood', box(0.05, 0.85, 0.05), wx, y, 0.06, st.lattice);                                 // lattice
      put('wood', box(0.6, 0.05, 0.05), wx, y, 0.06, st.lattice);
      if (srand() < 0.35) put('wood', box(0.3, 0.85, 0.07), wx + 0.47, y, 0.05, st.shutters[Math.floor(srand(0, st.shutters.length))]);
    }
  }
  // corner stones, and the ends of the roof beams
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add('stone', box(0.34, h, 0.34), x + sx * (w / 2 - 0.13), h / 2, z + sz * (d / 2 - 0.13), st.trim);
  for (let k = -w / 2 + 0.8; k < w / 2 - 0.5; k += 1.3) add('wood', box(0.16, 0.16, 0.34), x + k, h - 0.35, z + d / 2 + 0.12, 0x6a4424);
  if (HD) houseDetail(x, z, w, d, h, kind, color, doors);
  mapShapes.houses.push({ x, z, w, d, doors });
  shells.push({ x, z, w, d, h, kind, color, sides, base: lift });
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
  for (let t = -s.d / 2 + 1; t < s.d / 2 - 0.6; t += 1.2) add('wood', box(s.w - 0.6, 0.16, 0.18), s.x, s.h - 0.28, s.z + t, 0x5a3a1c);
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
  thing('cloth', 1.8, 0.022, 1.2, 0, 0.1, 0.067, rugs[(pick + 1) % 4]);
  // a bed in one far corner
  const bx = side * (wide - 0.55), bz = deep - 1;
  thing('wood', 1, 0.35, 1.9, bx, bz, 0.22, 0x6a4424);
  thing('cloth', 0.92, 0.14, 1.8, bx, bz, 0.46, 0xe4d6b4);
  thing('cloth', 0.96, 0.08, 1.1, bx, bz - 0.36, 0.56, rugs[(pick + 2) % 4]);
  thing('cloth', 0.7, 0.14, 0.35, bx, bz + 0.62, 0.58, 0xf2ead8);
  block_(1, 1.9, bx, bz, 0.7);
  // a table and stools in the other
  const tx = -side * (wide - 0.8), tz = deep - 0.75;
  thing('wood', 1.2, 0.08, 0.8, tx, tz, 0.78, 0x7a5030);
  for (const a of [-0.5, 0.5]) for (const b of [-0.3, 0.3]) thing('wood', 0.08, 0.74, 0.08, tx + a, tz + b, 0.38, 0x5a3a1c);
  for (const a of [-0.85, 0.85]) round('wood', cyl(0.2, 0.16, 0.44, 10), tx + a * 0.9, tz - 0.3, 0.24, 0x7a5030);
  round('plain', sphereG(0.13, 10, 8), tx - 0.3, tz, 0.92, 0xb0643a);
  round('plain', cyl(0.16, 0.09, 0.07, 12), tx + 0.2, tz + 0.1, 0.86, 0x9a5430);
  round('lamp', coneG(0.035, 0.12, 8), tx + 0.45, tz - 0.15, 0.93, 0xffffff);
  block_(1.2, 0.8, tx, tz, 0.85);
  // a shelf of pots on the far wall, and jars by the door
  thing('wood', 1.3, 0.06, 0.26, 0, deep - 0.1, 1.55, 0x6a4424);
  for (let i = 0; i < 4; i++) round('plain', cyl(0.09, 0.11, 0.2 + (i % 2) * 0.08, 10), -0.45 + i * 0.3, deep - 0.1, 1.7, i % 2 ? 0xb0643a : 0x6f8a8a);
  for (let i = 0; i < 2; i++) { round('plain', sphereG(0.24 - i * 0.05, 10, 8).scale(1, 1.3, 1), side * (wide - 0.3), -deep + 0.35 + i * 0.5, 0.33 - i * 0.05, 0xb0643a); block_(0.5, 0.5, side * (wide - 0.3), -deep + 0.35 + i * 0.5, 0.7); }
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
    house(x, z, w, d);
  }
  // gardens and a market square in the new quarters
  for (const [x, z] of [[-142, -92], [-130, -82], [-144, -78], [-126, -94], [36, -158], [54, -142], [40, -140], [58, -160]]) olive(x, z, 1.3);
  for (let x = -100; x <= -30; x += 8) { stall(x, -108.2, 1); }
  // market stalls on both sides of the two main streets
  for (let z = -46; z <= 4; z += 5) { if (Math.abs(z + 38) < 5 || Math.abs(z + 42) < 4) continue; stall(-18.4, z, 1); stall(-9.6, z, -1); }
  for (let z = 19; z <= 46; z += 7) { stall(-18.4, z, 1); stall(-9.6, z, -1); }
  for (let x = -54; x <= -22; x += 7) {   // David Street, turned a quarter
    for (const [z, face] of [[16.6, -1], [7.4, 1]]) {
      const cloth = [0xb8432f, 0x2f6f8f, 0xd8a43a, 0x6f8a3a][Math.floor(srand(0, 4))];
      block('wood', x, z, 2.6, 0.9, 1, WOOD);
      for (const s of [-1.3, 1.3]) for (const [o, h] of [[0.8, 2.36], [-0.8, 2.82]]) { add('wood', cyl(0.06, 0.06, h, 6), x + s, h / 2, z + face * o, WOOD); solid(x + s, z + face * o, 0.24, 0.24, 2.3); }
      const awning = box(2.9, 0.08, 1.9);
      awning.rotateX(face * 0.28);
      add('cloth', awning, x, 2.6, z, cloth);
      for (let i = -1; i <= 1; i++) add('plain', domeGeo(0.3, 10), x + i * 0.8, 0.95, z, [0xc8562a, 0xe0a82c, 0x7a9a3a][i + 1]);
    }
  }
  buildShells();   // last, so that no door opens onto a stall
}

function palm(x, z) {
  const h = srand(4.5, 6.5), lean = srand(-0.02, 0.02);
  for (let i = 0; i < 9; i++) add('wood', cyl(0.17, 0.24, h / 9 + 0.04, 8), x + i * i * lean, h / 9 * (i + 0.5), z, i % 2 ? 0x9a7246 : 0x86603a);
  const tx = x + 81 * lean;
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    for (let j = 0; j < 4; j++) {
      const leaf = new THREE.ConeGeometry(0.36 - j * 0.07, 0.85, 4);
      leaf.scale(1, 1, 0.18);
      leaf.rotateX(Math.PI / 2 + j * 0.3);
      leaf.translate(0, 0.3 - j * j * 0.14, 0.35 + j * 0.62);
      add('plain', leaf, tx, h, z, j % 2 ? 0x55803a : 0x46702e, a);
    }
  }
  solid(x, z, 0.5, 0.5, h);
  if (HD) {
    for (let i = 1; i < 16; i++) add('wood', torusG(0.21 - i * 0.003, 0.035, 5, 12).rotateX(Math.PI / 2), x + (i * 9 / 16) ** 2 * lean, h * i / 16, z, 0x6f5030);   // old leaf scars
    for (let i = 0; i < 3; i++) {   // bunches of dates
      const t = i * 1.26;
      for (let n = 0; n < 10; n++) add('plain', pebble(0.07).scale(1, 1.35, 1), tx + Math.cos(t) * 0.32 + hr(-0.11, 0.11), h - 0.32 - hr(0, 0.42), z + Math.sin(t) * 0.32 + hr(-0.11, 0.11), n % 3 ? 0xb8641c : 0xd89a2c);
    }
    for (let i = 0; i < 9; i++) for (let j = 1; j < 7; j++) for (const side of [-1, 1]) {   // leaflets along each frond
      const leaf = coneG(0.075, 0.75 - j * 0.04, 4);
      leaf.scale(1, 1, 0.15); leaf.rotateX(Math.PI / 2); leaf.translate(0, 0, 0.36 - j * 0.015); leaf.rotateY(side * 1.05);
      leaf.translate(side * 0.04, 0.34 - (j / 3.2) ** 2 * 0.16, 0.3 + j * 0.27);
      add('plain', leaf, tx, h, z, (j + i) % 2 ? 0x55803a : 0x487a30, i / 9 * Math.PI * 2);
    }
  }
}
function olive(x, z, size) {
  const s = size || srand(0.8, 1.4), y = ground(x, z);
  add('wood', cyl(0.16 * s, 0.32 * s, 1.5 * s, 7), x, y + 0.75 * s, z, 0x6a5238);
  for (let i = 0; i < 4; i++) {
    // (the seeded numbers are drawn in this order in both versions)
    const r = srand(0.7, 1.1) * s, cx = x + srand(-0.7, 0.7) * s, cy = y + srand(1.6, 2.3) * s, cz = z + srand(-0.7, 0.7) * s;
    add('plain', new THREE.IcosahedronGeometry(HD ? r * 0.86 : r, 1).scale(1, 0.7, 1), cx, cy, cz, i % 2 ? 0x74835a : 0x5f7048);
    if (HD) for (let n = 0; n < 12; n++) {   // leaves all over the clump
      const up = hr(-0.55, 1), round = Math.sqrt(1 - up * up), t = hr(0, 6.283), out = r * hr(0.9, 1.08);
      const leaf = new THREE.TetrahedronGeometry(0.15 * s);
      leaf.scale(1.5, 0.35, 0.8); leaf.rotateZ(hr(-0.9, 0.9)); leaf.rotateY(hr(0, 6.283));
      add('plain', leaf, cx + Math.cos(t) * round * out, cy + up * out * 0.7, cz + Math.sin(t) * round * out, [0x7e8d62, 0x66784c, 0x93a074, 0x566a40][n % 4]);
    }
  }
  if (HD) {
    for (let i = 0; i < 3; i++) {   // branches
      const limb = cylinderG(0.05 * s, 0.11 * s, 1.1 * s, 6);
      limb.translate(0, 0.55 * s, 0); limb.rotateZ(0.75); limb.rotateY(i * 2.1 + hr(0, 1));
      add('wood', limb, x, y + 1.2 * s, z, 0x6a5238);
    }
    for (let i = 0; i < 8; i++) {   // sprigs that break up the outline
      const t = hr(0, 6.283), r = hr(0.6, 1.35) * s;
      add('plain', new THREE.IcosahedronGeometry(hr(0.16, 0.34) * s, 0).scale(1, 0.6, 1), x + Math.cos(t) * r, y + hr(1.45, 2.65) * s, z + Math.sin(t) * r, [0x74835a, 0x5f7048, 0x879468, 0x55663c][i % 4]);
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
    else { const r = srand(0.2, 0.9); add('stone', new THREE.DodecahedronGeometry(r), x, height(x, z) + 0.15, z, 0xbfa478); solid(x, z, r * 1.5, r * 1.5, height(x, z) + r * 1.4); }
  }
  for (let i = 0; i < 110; i++) { const x = srand(115, 210), z = srand(-85, 55); if (clearOf(x, z) && Math.hypot(x - OLIVET.x, z - OLIVET.z) > 17) olive(x, z); }
  for (const [x, z] of [[-95, 19], [-97, 4], [-106, 20], [-78, 8], [-54, -8], [-70, -15], [24, -28], [26, 22], [28, 44], [74, 24], [72, -28], [30, -30], [76, 44], [-28, -4], [-22, -10],
    [-221, -6], [-251, -8], [-219, 34], [-255, 62], [50, 108], [70, 94], [-46, 130]]) palm(x, z);
  if (HD) for (let i = 0; i < 4000; i++) {   // grass, wild flowers and loose stones over the open country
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

buildGround();
buildWalls();
buildSepulchre();
buildCitadel();
buildPool();
buildTempleMount();
buildHouses();
const ROADS = [];
/* country.js adds the places outside the walls, then finishes the world */

