'use strict';
const breeze = { value: 0 };   // the clock the plants sway by
/* The ground you see. It is laid in square patches, each made when you first come near it, coloured by the
   kind of country it is. Far patches and far buildings are left undrawn: the haze hides them anyway. */
const Land = (() => {
  const SIZE = 160, STEP = 4, QUADS = SIZE / STEP;
  const beyond = (x, z, by) => x < BOUNDS.x0 - by || x > BOUNDS.x1 + by || z < BOUNDS.z0 - by || z > BOUNDS.z1 + by;
  const { smooth, noise } = Terrain;
  const paintOf = c => linear(c);
  const sand = paintOf(0xc4a068), green = paintOf(0x7f8a46), upland = paintOf(0xa68a55), waste = paintOf(0xd0a96c),
    rock = paintOf(0x8a775e), snow = paintOf(0xeee7d8), salt = paintOf(0xe9e0ca), shore = paintOf(0xdcc391), city = paintOf(0xc9a46c), alluv = paintOf(0x86914f);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: TEX.earth, bumpMap: TEX.earth, bumpScale: 0.04, roughness: 1, metalness: 0, envMapIntensity: 0.25 });
  const patches = new Map(), tone = new THREE.Color();

  function colourAt(x, z, y, steep) {
    if (x < -5200) return colourSouth(x, z, y, steep);
    tone.copy(sand);
    const away = smooth(230, 520, Math.hypot(x + 40, z + 40));
    const lush = Math.max(smooth(-450, -900, x) * (1 - smooth(700, 1300, z)), smooth(-900, -1400, z));
    const dry = Math.max(smooth(340, 560, x) * smooth(-500, 0, z), smooth(1100, 1600, z));
    tone.lerp(upland, away * 0.7);
    tone.lerp(green, lush * away);
    tone.lerp(waste, dry);
    // Jordan, Syria and Iraq: green highlands, dry desert, and the green bands along the two rivers
    if (x > 1000) {
      const rv = Terrain.riverDist(x, z), bank = smooth(300, 55, rv);
      tone.lerp(waste, smooth(15000, 35000, x) * 0.45 * (1 - bank));
      tone.lerp(green, bank * 0.85);
      if (x > 28000) tone.lerp(alluv, smooth(30000, 42000, x) * (1 - bank) * 0.35);
    }
    // the Jordan rift: a green trough along the stream, dry stony uplands on the east side, red hills in Edom
    if (x > 480 && x < 2300) {
      const jv = smooth(150, 22, Terrain.jordanDist(x, z));
      tone.lerp(green, jv * 0.82);
      tone.lerp(upland, smooth(1500, 2100, x) * (1 - jv) * 0.6);
      if (z > 2000) tone.lerp(rock, smooth(1200, 1900, x) * 0.25);
    }
    const patchy = noise(x / 46 + 9, z / 46 + 4);
    if (patchy > 0.15) tone.lerp(dry > 0.5 ? rock : green, (patchy - 0.15) * 0.45 * away);
    tone.lerp(rock, smooth(0.32, 0.75, steep));
    tone.multiplyScalar(1 + Math.sin(y * 1.3 + noise(x / 90, z / 90) * 3) * 0.09 * smooth(0.18, 0.5, steep));   // bands of rock on the slopes
    const shoreD = SEA.inland(x, z);
    if (shoreD < 80 && shoreD > -40) tone.lerp(shore, smooth(80, 22, shoreD));
    // Cyprus, Crete, the Aegean isles, the Crimea and Anatolia: greener uplands and pale coasts
    if (SEA.cyprus(x, z) > 0) tone.lerp(green, 0.3);
    if (SEA.crete(x, z) > 0) tone.lerp(green, 0.16);
    if (SEA.crimea(x, z) > 0) tone.lerp(green, 0.2);
    if (SEA.islets(x, z) > 0) tone.lerp(green, 0.22);
    if (z < -4300) tone.lerp(upland, 0.35);
    if (x > 15000 && z > 12000) tone.lerp(waste, 0.4);
    for (const l of LAKES) {
      if (Math.abs(x - l.x) > l.rx * 1.4 || Math.abs(z - l.z) > l.rz * 1.4) continue;
      tone.lerp(l.name === 'Dead Sea' ? salt : shore, smooth(l.level + 5, l.level + 1.2, y));
    }
    // high mountains stand out as bare rock, with pale snow on the highest caps (towns sit lower on level ground)
    if (y > 30) tone.lerp(rock, smooth(30, 78, y) * 0.5);
    if (y > 88) tone.lerp(snow, smooth(90, 132, y) * 0.82);
    return tone.multiplyScalar(1 + noise(x / 17, z / 17) * 0.09 + noise(x / 130 + 3, z / 130) * 0.07);
  }

  // Sinai and Egypt: desert, but green wherever the river reaches
  function colourSouth(x, z, y, steep) {
    tone.copy(sand).lerp(waste, 0.75);
    const near = Terrain.nileDist(x, z);
    const fanT = smooth(8700, 1700, z), halfW = 100 + 4200 * fanT, fanC = -17174 - 1676 * fanT;
    const fanX = Math.abs(x - fanC + noise(z / 320 + 4, x / 380) * 130);
    const delta = fanT * (1 - smooth(halfW * 0.68, halfW * 1.08, fanX));
    const lush = Math.max(smooth(300, 46, near), delta * 0.9);
    tone.lerp(green, lush);
    if (noise(x / 46 + 9, z / 46 + 4) > 0.15) tone.lerp(lush > 0.4 ? upland : rock, 0.2);
    tone.lerp(rock, Math.max(smooth(0.3, 0.7, steep), smooth(-6, 18, y) * 0.8));
    const beach = SEA.inland(x, z);
    if (beach < 75) tone.lerp(shore, smooth(75, 30, beach));
    return tone.multiplyScalar(1 + noise(x / 17, z / 17) * 0.09 + noise(x / 130 + 3, z / 130) * 0.07);
  }

  function make(i, j) {
    const x0 = i * SIZE, z0 = j * SIZE, n = QUADS + 1;
    const pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), index = [];
    let low = 1e9, high = -1e9;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const x = x0 + a * STEP, z = z0 + b * STEP, v = b * n + a, y = height(x, z, true);
      const gx = (height(x + 2, z, true) - height(x - 2, z, true)) / 4, gz = (height(x, z + 2, true) - height(x, z - 2, true)) / 4, len = Math.hypot(gx, 1, gz);
      pos.set([x, y - 0.03, z], v * 3);
      nor.set([-gx / len, 1 / len, -gz / len], v * 3);
      uv.set([x / 9, z / 9], v * 2);
      const c = colourAt(x, z, y, Math.hypot(gx, gz));
      col.set([c.r, c.g, c.b], v * 3);
      low = Math.min(low, y); high = Math.max(high, y);
      if (a < QUADS && b < QUADS) index.push(v, v + n, v + 1, v + 1, v + n, v + n + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + SIZE / 2, (low + high) / 2, z0 + SIZE / 2), Math.hypot(SIZE / 2, SIZE / 2, (high - low) / 2 + 1));
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    m.castShadow = high - low > 6;   // only real hills throw shade
    scene.add(m);
    return m;
  }

  /* ---------- what grows on it: olives, cypresses, palms, scrub, stones and tufts of grass ---------- */
  // several simple shapes made into one, each keeping its own colour
  function shape(parts) {
    const pos = [], nor = [], col = [];
    for (const [geo, colour, x, y, z] of parts) {
      const g = geo.index ? geo.toNonIndexed() : geo, c = linear(colour);
      g.translate(x, y, z);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return out;
  }
  const clump = (r, flat) => { const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, flat, 1); return g; };
  const frond = turn => { const g = new THREE.ConeGeometry(0.34, 2.6, 4); g.scale(1, 1, 0.16); g.rotateZ(1.95); g.translate(1.1, 0, 0); g.rotateY(turn); return g; };
  const blades = () => {
    const p = [];
    for (let k = 0; k < 5; k++) {
      const a = k * 2.4, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12, w = 0.035;
      p.push(x - w, 0, z, x + w, 0, z, x * 2.2, 0.38 + (k % 3) * 0.09, z * 2.2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((v, i) => i % 3 === 1 ? 1 : 0), 3));
    return g;
  };
  const GROWS = {
    olive: { trunk: 0.7, geo: shape([[new THREE.CylinderGeometry(0.16, 0.34, 1.8, 7), 0x6b5236, 0, 0.9, 0], [clump(1.35, 0.75), 0x66703f, 0, 2.3, 0], [clump(0.95, 0.75), 0x737d48, 0.9, 2.05, 0.4], [clump(0.85, 0.75), 0x5c6638, -0.8, 2.15, -0.5]]) },
    cypress: { trunk: 0.6, geo: shape([[new THREE.CylinderGeometry(0.14, 0.2, 0.8, 6), 0x5a432c, 0, 0.4, 0], [new THREE.ConeGeometry(0.85, 5.6, 8), 0x3c4a2a, 0, 3.4, 0]]) },
    palm: { trunk: 0.5, geo: shape([[new THREE.CylinderGeometry(0.15, 0.27, 4.8, 7), 0x7a5c38, 0, 2.4, 0], ...[0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4].map(a => [frond(a), 0x5d7a34, 0, 4.9, 0])]) },
    rock: { geo: shape([[clump(0.7, 0.6), 0x9a8a70, 0, 0.18, 0], [clump(0.4, 0.7), 0x8c7c63, 0.6, 0.1, 0.25]]) },
    scrub: { geo: shape([[clump(0.55, 0.65), 0x77713f, 0, 0.25, 0], [clump(0.34, 0.7), 0x8a7d45, 0.4, 0.2, -0.3]]) },
    grass: { geo: blades(), thin: true },
  };
  const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.25, flatShading: true });
  const tuft = new THREE.MeshStandardMaterial({ color: linear(0xa59a52), roughness: 1, metalness: 0, envMapIntensity: 0.25, side: THREE.DoubleSide });
  // everything that grows leans with the wind, the tips more than the roots
  const sway = (material, give) => {
    material.onBeforeCompile = shader => {
      shader.uniforms.breeze = breeze;
      shader.vertexShader = 'uniform float breeze;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float phase = breeze + instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;
          float lean = position.y * position.y * ${give.toFixed(4)};
          transformed.x += (sin(phase * 1.7) + sin(phase * 3.1) * 0.35) * lean;
          transformed.z += cos(phase * 1.3) * lean * 0.6;
        #endif`);
    };
    material.customProgramCacheKey = () => 'sway' + give;
  };
  sway(leaf, 0.0045);
  sway(tuft, 0.32);
  const rooted = new Set();   // patches whose tree trunks already stand in the way
  const dummy = new THREE.Object3D();

  function plant(i, j, meshes) {
    const x0 = i * SIZE, z0 = j * SIZE, spots = {}, key = i + ',' + j;
    for (const name in GROWS) spots[name] = [];
    let n = 0;
    const roll = () => Terrain.hash(i * 977 + n, j * 733 + 11 * n++);
    const flat = (x, z) => Math.hypot(height(x + 2, z) - height(x - 2, z), height(x, z + 2) - height(x, z - 2)) / 4;
    const tries = (name, count, chance) => {
      for (let k = 0; k < count; k++) {
        const x = x0 + roll() * SIZE, z = z0 + roll() * SIZE, odds = roll(), size = roll(), turn = roll();
        if (Math.abs(x) < 505 && Math.abs(z) < 505) continue;   // round the city everything is planted by hand
        if (beyond(x, z, 120)) continue;
        const y = height(x, z);
        if (odds > chance(x, z, y) || Terrain.wet(x, z)) continue;
        if (Object.values(SITES).some(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r)) continue;
        if (typeof platformAt === 'function' && platformAt(x, z)) continue;
        if (typeof QUAYS !== 'undefined' && QUAYS.some(q => {
          const dx = q.end[0] - q.root[0], dz = q.end[1] - q.root[1], L2 = dx * dx + dz * dz || 1;
          const t = Math.max(0, Math.min(1, ((x - q.root[0]) * dx + (z - q.root[1]) * dz) / L2));
          return Math.hypot(x - (q.root[0] + dx * t), z - (q.root[1] + dz * t)) < 9 || Math.hypot(x - q.berth[0], z - q.berth[1]) < 12;
        })) continue;
        if (HIGHWAYS.some(way => way.some((b, m) => m && near(x, z, way[m - 1], b) < 8))) continue;
        const trunk = GROWS[name].trunk ? GROWS[name].trunk * (0.7 + size * 0.7) : 0;
        if (trunk && typeof clearOfRoads === 'function' && !clearOfRoads(x, z, trunk * 1.3, trunk * 1.3, 0, 1.0)) continue;
        if (trunk && typeof insideSolid === 'function' && insideSolid(new THREE.Vector3(x, y + 0.8, z), 0.5)) continue;
        spots[name].push([x, y, z, 0.7 + size * 0.7, turn * 6.3]);
      }
    };
    const south = (x, z) => x < -4800;
    const river = (x, z) => smooth(280, 55, Terrain.nileDist(x, z)), east = (x, z) => x > 20000 && z > -30000 && z < 12000 ? smooth(300, 60, Terrain.riverDist(x, z)) : 0;
    const green = (x, z) => south(x, z) ? river(x, z) * 0.65 : Math.max(smooth(-450, -900, x) * (1 - smooth(700, 1300, z)), smooth(-900, -1400, z), east(x, z) * 0.85, smooth(2000, 4200, x) * smooth(-14000, -7000, z) * 0.55, smooth(-1000, -6000, z) * 0.35);
    const dry = (x, z) => south(x, z) ? 1 - river(x, z) : Math.max(smooth(340, 560, x) * smooth(-500, 0, z), smooth(11000, 17000, x) * 0.8, smooth(4000, 8000, z) * 0.55);
    const grove = (x, z) => smooth(0.05, 0.45, noise(x / 75 + 40, z / 75 + 8));
    const waterside = (x, z, y) => SEA.inland(x, z) < 220 || Terrain.nileDist(x, z) < 110 || east(x, z) > 0.02 || LAKES.some(l => Math.abs(x - l.x) < l.rx * 1.6 && Math.abs(z - l.z) < l.rz * 1.6 && y < l.level + 7) ? 1 : 0;
    tries('olive', 130, (x, z) => (0.12 + green(x, z) * 0.45) * grove(x, z) * (1 - dry(x, z)) + 0.02);
    tries('cypress', 26, (x, z) => south(x, z) ? 0 : smooth(-4500, -8000, z) * grove(x, z) * 0.7 + smooth(-900, -1500, x) * (1 - smooth(900, 1500, x)) * 0.08);
    tries('palm', 36, (x, z, y) => waterside(x, z, y) * 0.55);
    tries('rock', 46, (x, z) => 0.18 + smooth(0.25, 0.7, flat(x, z)) * 0.6 + dry(x, z) * 0.2);
    tries('scrub', 90, (x, z) => 0.35 * (1 - dry(x, z) * 0.6));
    if (HD) tries('grass', 260, (x, z) => 0.3 + green(x, z) * 0.6 - dry(x, z) * 0.25);

    const first = !rooted.has(key);
    rooted.add(key);
    for (const name in spots) {
      const list = spots[name], grows = GROWS[name];
      if (!list.length) continue;
      const g = new THREE.BufferGeometry();
      for (const a in grows.geo.attributes) g.setAttribute(a, grows.geo.attributes[a]);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + SIZE / 2, list[0][1], z0 + SIZE / 2), SIZE);
      const m = new THREE.InstancedMesh(g, grows.thin ? tuft : leaf, list.length);
      list.forEach(([x, y, z, size, turn], k) => {
        dummy.position.set(x, y - 0.08, z);
        dummy.rotation.set(0, turn, 0);
        dummy.scale.setScalar(size);
        dummy.updateMatrix();
        m.setMatrixAt(k, dummy.matrix);
        if (first && grows.trunk) solid(x, z, grows.trunk * size, grows.trunk * size, y + 3);
      });
      m.receiveShadow = true;
      m.castShadow = !grows.thin;
      m.userData.thin = grows.thin;
      scene.add(m);
      meshes.push(m);
    }
  }
  function near(x, z, a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  }

  // the sea and the lakes move: sea.js lays them
  // the Jordan: one smooth ribbon from the Sea of Galilee to the Dead Sea, lying level in its carved bed
  {
    const P = JORDAN, pts = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 6));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        pts.push([
          0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    pts.push([P[P.length - 1][0], P[P.length - 1][1]]);
    // the stream falls evenly from the lake to the salt sea
    const dist = [0];
    for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = dist[dist.length - 1] || 1, pos = [], nor = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const w = 14.6 + Math.sin(i * 0.37) * 0.9 + Math.sin(i * 0.11 + 1) * 0.5;   // half width: the stream widens and narrows, and its edge meets the banks
      const y = JORDAN_LEVEL[0] + (JORDAN_LEVEL[1] - JORDAN_LEVEL[0]) * (dist[i] / total) + 0.04;
      pos.push(pts[i][0] - tz * w, y, pts[i][1] + tx * w, pts[i][0] + tz * w, y, pts[i][1] - tx * w);
      nor.push(0, 1, 0, 0, 1, 0);
      if (i < pts.length - 1) { const v = i * 2; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    add('river', g, 0, 0, 0, 0x2f8796);
    // the water stops you crossing but at the fords
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (FORDS.some(([fx, fz]) => Math.hypot(ax - fx, az - fz) < 15 || Math.hypot(bx - fx, bz - fz) < 15)) continue;
      const wall = solid(mx, mz, len + 1.5, 12, Terrain.jordanLevel(mx, mz) + 6, Math.atan2(-dz, dx));
      wall.river = true;   // not drawn as a building on the map
    }
  }

  // the Euphrates and the Tigris, lying still in their carved beds
  for (const way of RIVERS) for (let k = 0; k < way.length - 1; k++) {
    const a = way[k], b = way[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), n = Math.ceil(len / 8), turn = Math.atan2(-dz, dx);
    for (let m = 0; m < n; m++) {
      const x = a[0] + dx * (m + 0.5) / n, z = a[1] + dz * (m + 0.5) / n, piece = len / n + 1;
      const g = new THREE.PlaneGeometry(piece, 70);
      g.rotateX(-Math.PI / 2); g.rotateY(turn); g.translate(x, RIVER_Y + 0.55, z);
      add('water', g, 0, 0, 0, 0x3f7f86);
    }
  }

  finishGeometry();

  // show what is near the eye, and build the ground there if it is not built yet
  let at = null;
  function update(hero) {
    const reach = scene.fog.far + 40;
    if (at && Math.hypot(hero.x - at.x, hero.z - at.z) < 12) return;
    at = { x: hero.x, z: hero.z };
    const i0 = Math.floor((hero.x - reach) / SIZE), i1 = Math.floor((hero.x + reach) / SIZE), j0 = Math.floor((hero.z - reach) / SIZE), j1 = Math.floor((hero.z + reach) / SIZE);
    for (const [key, m] of patches) {
      const [i, j] = key.split(',').map(Number);
      const far = Math.hypot((i + 0.5) * SIZE - hero.x, (j + 0.5) * SIZE - hero.z);
      if (far > reach + 500) { scene.remove(m.ground, ...m.plants); m.ground.geometry.dispose(); patches.delete(key); continue; }
      m.ground.visible = far < reach + SIZE * 0.75;
      for (const q of m.plants) q.visible = far < (q.userData.thin ? SIZE * 1.1 : reach * 0.75);
    }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      if (beyond((i + 0.5) * SIZE, (j + 0.5) * SIZE, 500) || patches.has(i + ',' + j)) continue;
      if (Math.hypot((i + 0.5) * SIZE - hero.x, (j + 0.5) * SIZE - hero.z) < reach + SIZE * 0.75) {
        const made = { ground: make(i, j), plants: [] };
        plant(i, j, made.plants);
        patches.set(i + ',' + j, made);
      }
    }
    for (const m of scenery) {
      const s = m.geometry.boundingSphere;
      m.visible = Math.hypot(s.center.x - hero.x, s.center.z - hero.z) - s.radius < reach;
    }
  }
  return { update: (...a) => { breeze.value = performance.now() / 1000 * (typeof Wind !== 'undefined' ? 0.72 + 0.4 * Wind.now().force : 1); update(...a); }, refresh: () => { at = null; } };
})();
