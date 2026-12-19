'use strict';
/* The waters: a sea and lakes that roll with waves, clear in the shallows and foaming on the shore, with the
   jumping and swimming that go with them. The same wave sums run here and in the shader, so a boat or a
   swimmer rides exactly the water you see. */
const Sea = (() => {
  // waves: [heading x, heading z, length, height]
  const WAVES = [[1, 0.25, 41, 0.3], [0.8, -0.55, 23, 0.17], [0.3, 0.95, 13, 0.09], [0.9, 0.65, 7.3, 0.045]]
    .map(([x, z, len, amp]) => { const n = Math.hypot(x, z), k = Math.PI * 2 / len; return { x: x / n, z: z / n, k, amp, w: Math.sqrt(9.8 * k) }; });
  const WEST = [BOUNDS.x0, BOUNDS.z0, BOUNDS.x1, BOUNDS.z1];   // every sailable water: the Mediterranean, Black Sea, Caspian, Red Sea, Gulf and ocean
  const DEEP = 10;   // the depth at which the water has its full colour
  let time = 0, stormAmt = 0;

  // a map of how deep the water is, painted once for the shader
  function depths([x0, z0, x1, z1], level, texel) {
    const w = Math.ceil((x1 - x0) / texel), h = Math.ceil((z1 - z0) / texel), data = new Uint8Array(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = x0 + (i + 0.5) * (x1 - x0) / w, z = z0 + (j + 0.5) * (z1 - z0) / h;
      let d = level - Terrain.sample(x, z);
      // the great sea only covers the sea and the Nile; inland hollows below sea level (Galilee, the Dead Sea, low fields) stay dry
      if (level === SEA.level && !(SEA.inland(x, z) < 120 || Terrain.nileDist(x, z) < 48)) d = 0;
      data[(j * w + i) * 4] = Math.round(clamp(d / DEEP, 0, 1) * 255);
    }
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  const shared = {
    time: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color() },
    zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, light: { value: 1 },
    fogNear: { value: 50 }, fogFar: { value: 600 }, storm: { value: 0 },
  };
  const waveCode = WAVES.map(v => `wave(vec2(${v.x.toFixed(4)}, ${v.z.toFixed(4)}), ${v.k.toFixed(5)}, ${v.amp.toFixed(3)}, ${v.w.toFixed(4)}, p, h, slope);`).join('\n');
  const HEAD = `
    uniform sampler2D depthMap; uniform vec4 rect; uniform float time, size, storm;
    float depthAt(vec2 p) { return texture2D(depthMap, clamp((p - rect.xy) / (rect.zw - rect.xy), 0.0, 1.0)).r * ${DEEP.toFixed(1)}; }
    void wave(vec2 d, float k, float a, float w, vec2 p, inout float h, inout vec2 slope) {
      float t = dot(d, p) * k - time * w, s = sin(t) * 0.5 + 0.5;
      h += a * (s * s * 2.0 - 0.75);
      slope += d * (a * 2.0 * s * cos(t) * k);
    }
    void waves(vec2 p, out float h, out vec2 slope) {
      h = 0.0; slope = vec2(0.0);
      ${waveCode}
      float calm = smoothstep(0.3, 6.0, depthAt(p)) * size;   // waves die away as they run up the beach
      float grow = 1.0 + storm * 2.35;
      h *= calm * grow; slope *= calm * grow * 1.25;
    }`;
  const VERT = `${HEAD}
    uniform vec2 centre; uniform float follow, reach;
    varying vec3 vWorld;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      if (follow > 0.5) {   // a net that travels with you: fine at your feet, coarse far off
        vec2 u = position.xz;
        w.xz = centre + sign(u) * (abs(u) * 0.11 + abs(u * u * u) * 0.89) * reach;
      }
      float h; vec2 slope; waves(w.xz, h, slope);
      w.y += h * (1.0 - smoothstep(260.0, 700.0, distance(w.xz, cameraPosition.xz)));
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const FRAG = `${HEAD}
    uniform vec3 sunDir, sunColor, zenith, horizon, shallow, deep; uniform float light, fogNear, fogFar, oval;
    varying vec3 vWorld;
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      vec4 n = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
      return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y);
    }
    void main() {
      vec2 p = vWorld.xz;
      if (p.x < rect.x || p.x > rect.z || p.y < rect.y || p.y > rect.w) discard;
      if (oval > 0.5 && length((p - (rect.xy + rect.zw) * 0.5) / ((rect.zw - rect.xy) * 0.5)) > 1.0) discard;
      float h; vec2 slope; waves(p, h, slope);
      float dist = distance(vWorld, cameraPosition), near = 1.0 - smoothstep(30.0, 260.0, dist);
      vec2 a = p * 0.55 + vec2(time * 0.7, time * 0.35), b = p * 1.35 - vec2(time * 0.5, -time * 0.9);
      vec2 ripple = vec2(noise(a + vec2(0.6, 0.0)) - noise(a - vec2(0.6, 0.0)), noise(a + vec2(0.0, 0.6)) - noise(a - vec2(0.0, 0.6))) * 0.22
                  + vec2(noise(b + vec2(0.6, 0.0)) - noise(b - vec2(0.6, 0.0)), noise(b + vec2(0.0, 0.6)) - noise(b - vec2(0.0, 0.6))) * 0.13;
      vec3 n = normalize(vec3(-slope.x - ripple.x * (0.25 + near), 1.0, -slope.y - ripple.y * (0.25 + near)));
      vec3 v = normalize(cameraPosition - vWorld), r = reflect(-v, n);
      float depth = depthAt(p);
      if (depth < 0.04) discard;
      float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      vec3 sky = mix(horizon, zenith, pow(clamp(r.y, 0.0, 1.0), 0.6));
      vec3 body = mix(shallow, deep, smoothstep(0.2, 7.5, depth)) * light * (0.75 + 0.25 * max(dot(n, sunDir), 0.0));
      body = mix(body, body * vec3(0.55, 0.64, 0.72), storm * 0.7);
      body += shallow * light * clamp(h * 0.9, 0.0, 0.35);   // light through the crests
      vec3 col = mix(body, sky, clamp(fresnel, 0.0, 0.85));
      col += sunColor * (pow(max(dot(r, sunDir), 0.0), 320.0) * 2.4 + pow(max(dot(r, sunDir), 0.0), 40.0) * 0.12);
      // foam: surf along the shore, and flecks on the tops of the waves
      float churn = noise(p * 0.9 + vec2(time * 0.4, -time * 0.25)) * 0.6 + noise(p * 2.6 - vec2(time * 0.3, time * 0.5)) * 0.4;
      float surf = (1.0 - smoothstep(0.1, 1.9, depth)) * smoothstep(0.36, 0.72, churn + 0.3 * sin(depth * 5.5 - time * 1.8));
      float crest = smoothstep(0.34 - 0.22 * storm, 0.55 - 0.12 * storm, h) * smoothstep(0.55 - 0.35 * storm, 0.8 - 0.25 * storm, churn);
      float foam = clamp(surf + crest * 0.7, 0.0, 1.0) * (1.0 - smoothstep(200.0, 500.0, dist));
      col = mix(col, vec3(0.85, 0.9, 0.9) * light, foam * 0.85);
      float alpha = clamp(mix(0.45, 0.96, smoothstep(0.0, 3.0, depth)) + fresnel + foam, 0.0, 1.0);
      col = mix(col, horizon, smoothstep(fogNear, fogFar, length(vWorld - cameraPosition)));
      gl_FragColor = vec4(col, max(alpha, smoothstep(fogNear, fogFar, dist)));
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;

  function make(rect, level, { texel, size, shallow, deep, oval = false, follow = false, segments }) {
    const [x0, z0, x1, z1] = rect;
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true,
      uniforms: {
        ...shared,   // the sky and the clock are the same for all of them
        depthMap: { value: depths(rect, level, texel) }, rect: { value: new THREE.Vector4(x0, z0, x1, z1) },
        size: { value: size }, shallow: { value: linear(shallow) }, deep: { value: linear(deep) },
        oval: { value: oval ? 1 : 0 }, follow: { value: follow ? 1 : 0 }, centre: { value: new THREE.Vector2() }, reach: { value: 1600 },
      },
    });
    const g = follow ? new THREE.PlaneGeometry(2, 2, segments, segments) : new THREE.PlaneGeometry(x1 - x0, z1 - z0, segments, segments);
    g.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, material);
    mesh.position.set(follow ? 0 : (x0 + x1) / 2, level, follow ? 0 : (z0 + z1) / 2);
    mesh.frustumCulled = !follow;
    scene.add(mesh);
    return mesh;
  }

  const great = make(WEST, SEA.level, { texel: 96, size: 1, shallow: 0x3fa6a0, deep: 0x0d3a5c, follow: true, segments: HD ? 220 : 128 });
  const lakes = LAKES.map(l => make([l.x - l.rx * 1.12, l.z - l.rz * 1.12, l.x + l.rx * 1.12, l.z + l.rz * 1.12], l.level, {
    texel: 4, size: l.name === 'Dead Sea' ? 0.12 : 0.35, oval: true, segments: HD ? 140 : 90,
    shallow: l.name === 'Dead Sea' ? 0x7fc4b4 : 0x4a9d8c, deep: l.name === 'Dead Sea' ? 0x2f6b74 : 0x164a58,
  }));

  /* ---------- what the water is doing at a spot ---------- */
  // the still level of the water here, or null on land
  function level(x, z) {
    for (const l of LAKES) if (((x - l.x) / (l.rx * 1.12)) ** 2 + ((z - l.z) / (l.rz * 1.12)) ** 2 < 1 && Terrain.sample(x, z) < l.level) return l.level;
    return Terrain.wet(x, z) && Terrain.sample(x, z) < SEA.level ? SEA.level : null;
  }
  // the top of the water, waves and all
  function height(x, z) {
    const base = level(x, z);
    if (base === null) return null;
    let h = 0;
    const grow = 1 + 2.35 * stormAmt;
    for (const v of WAVES) {
      const s = Math.sin((v.x * x + v.z * z) * v.k - time * v.w) * 0.5 + 0.5;
      h += v.amp * (s * s * 2 - 0.75) * grow;
    }
    const lake = base === SEA.level ? null : LAKES.find(l => l.level === base);
    const d = clamp((base - Terrain.sample(x, z) - 0.3) / 5.7, 0, 1);
    return base + h * d * d * (3 - 2 * d) * (lake ? (lake.name === 'Dead Sea' ? 0.12 : 0.35) : 1);
  }
  // too deep to stand in?
  function deep(x, z) {
    if (platformAt(x, z)) return false;
    const base = level(x, z);
    return base !== null && base - Terrain.sample(x, z) > 1.15;
  }

  function update(dt) {
    time += dt;
    shared.time.value = time % 3600;
    shared.sunDir.value.subVectors(sun.position, sun.target.position).normalize();
    const bright = clamp((sun.intensity * 0.5 + hemi.intensity) / 1.6, 0.06, 1.15);
    shared.light.value = bright * Math.min(1, 0.35 + bright * 0.65);
    shared.sunColor.value.copy(sun.color).multiplyScalar(clamp(sun.intensity, 0, 2.2));
    if (scene.fog) {
      shared.horizon.value.copy(scene.fog.color);
      shared.fogNear.value = scene.fog.near;
      shared.fogFar.value = scene.fog.far;
    }
    shared.zenith.value.copy(hemi.color).multiplyScalar(bright * 0.8);
    const c = great.material.uniforms.centre.value;
    c.set(Math.round(camera.position.x / 2) * 2, Math.round(camera.position.z / 2) * 2);
    great.visible = true;
    for (const [i, m] of lakes.entries()) m.visible = Math.hypot(camera.position.x - LAKES[i].x, camera.position.z - LAKES[i].z) < 1400;
  }

  function setStorm(v) { stormAmt = clamp(v, 0, 1); shared.storm.value = stormAmt; }
  return { update, level, height, deep, setStorm, get time() { return time; }, get storm() { return stormAmt; } };
})();
