'use strict';
/* The great places in closer detail. Everything here is laid over what already stands, after the land is
   built, with a dice of its own: stonework on the houses of prayer, a weathered face on the Sphinx,
   broken masonry about the pyramids, and something to find at every ruin. */
(() => {
  let seed = 9173;
  const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const choose = list => list[Math.floor(rnd(0, list.length))];
  const cube = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const rod = (r1, r2, h, n = 8) => new THREE.CylinderGeometry(r1, r2, h, n);
  const oval = (rx, ry, rz) => new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz);
  const rock = (r, n = 0) => new THREE.DodecahedronGeometry(r, n);
  lift = 0;

  const clear = (x, z, pad = 1) => fromRoad(x, z) > 3.5 + pad && !Terrain.wet(x, z) && !inHouse(x, z, pad)
    && !insideSolid(new THREE.Vector3(x, height(x, z) + 0.6, z), pad);
  // a heavy thing on the ground, only where there is room for it
  const rest = (x, z, w, d, h, a = 0) => solid(x, z, w, d, height(x, z) + h, a);

  function banner(x, z, color, tall = 6) {
    if (!clear(x, z, 0.4)) return;
    const y = height(x, z);
    add('wood', rod(0.07, 0.09, tall), x, y + tall / 2, z, 0x5a3a1c);
    add('cloth', cube(1.3, 2, 0.05), x + 0.71, y + tall - 1.1, z, color);
    add('cloth', cube(0.22, 1.3, 0.07), x + 0.71, y + tall - 1.05, z, 0xe8dcc0);
    add('cloth', cube(0.9, 0.22, 0.07), x + 0.71, y + tall - 0.8, z, 0xe8dcc0);
    add('gold', new THREE.SphereGeometry(0.12, 8, 6), x, y + tall + 0.1, z, 0xd8b050);
    rest(x, z, 0.3, 0.3, tall);
  }
  function column(x, z, tall, fallen) {
    if (!clear(x, z, 0.5)) return;
    const y = height(x, z);
    if (fallen) {
      const a = rnd(0, 3.1);
      for (let i = 0; i < 3; i++) add('marble', rod(0.38, 0.38, 0.95, 10).rotateZ(Math.PI / 2), x + Math.cos(a) * (i - 1) * 1.08, y + 0.34, z - Math.sin(a) * (i - 1) * 1.08, 0xd8ccb0, a + rnd(-0.12, 0.12));
      rest(x, z, 3.2, 0.8, 0.7, a);
      return;
    }
    add('marble', cube(1.05, 0.3, 1.05), x, y + 0.15, z, 0xd8ccb0);
    add('marble', rod(0.34, 0.42, tall, 12), x, y + 0.3 + tall / 2, z, 0xe4dac0);
    add('marble', cube(0.98, 0.28, 0.98), x, y + 0.44 + tall, z, 0xd8ccb0);
    rest(x, z, 1, 1, tall);
  }
  function rubble(x, z, spread, n, color = 0xb8a078, big = 0.5) {
    for (let i = 0; i < n; i++) {
      const px = x + rnd(-spread, spread), pz = z + rnd(-spread, spread), r = rnd(big * 0.3, big);
      if (fromRoad(px, pz) < 4 || Terrain.wet(px, pz)) continue;
      add('stone', rock(r).scale(1, 0.6, 1), px, height(px, pz) + r * 0.25, pz, color, rnd(0, 3));
    }
  }
  function crag(x, z, r, tall, color = 0xa88a62, cave = null) {
    if (!clear(x, z, r * 0.6)) return;
    const y = height(x, z);
    const lump = (sx, sy, sz, px, py, pz) => add('plain', rock(1).scale(sx, sy, sz).rotateZ(rnd(-0.25, 0.25)).rotateX(rnd(-0.25, 0.25)), px, py, pz,
      new THREE.Color(color).multiplyScalar(rnd(0.82, 1.08)).getHex(), rnd(0, 3));
    for (let i = 0; i < 9; i++) {
      const s = r * rnd(0.35, 0.7), a = i * 0.75 + rnd(-0.2, 0.2), o = r * rnd(0.3, 0.65);
      lump(s, tall * rnd(0.22, 0.55), s * rnd(0.7, 1.2), x + Math.sin(a) * o, y + tall * rnd(0, 0.3), z + Math.cos(a) * o);
    }
    lump(r * 0.6, tall * 0.62, r * 0.55, x, y + tall * 0.34, z);
    rest(x, z, r * 1.3, r * 1.3, tall);
    if (cave !== null) add('plain', new THREE.CircleGeometry(1, 12, 0, Math.PI).scale(1, 1.4, 1), x + Math.sin(cave) * r * 1.02, y + 0.05, z + Math.cos(cave) * r * 1.02, 0x140d08, cave);
  }
  function cypress(x, z) {
    if (!clear(x, z, 0.8)) return;
    const y = height(x, z), tall = rnd(4, 6);
    add('wood', rod(0.13, 0.18, 1), x, y + 0.5, z, 0x5a4028);
    add('plain', new THREE.ConeGeometry(0.72, tall, 9), x, y + 0.8 + tall / 2, z, 0x2e4a26);
    rest(x, z, 0.7, 0.7, 3);
  }

  /* ---------- every house of prayer in the country ---------- */
  function dress(x, z, w, d, h, way, kind, domed = true) {
    const [nx, nz] = way, y = height(x, z), face = Math.atan2(nx, nz);
    const at = (across, back) => [x + nz * across - nx * back, z - nx * across - nz * back];
    const out = (nx ? w : d) / 2, side = (nx ? d : w) / 2;
    // a moulding round the head of the walls, and a footing round their feet but for the doorway
    for (const s of [-1, 1]) {
      add('stone', cube(w + 0.75, 0.16, 0.2), x, y + h - 0.32, z + s * (d / 2 + 0.1), 0xd8c49a);
      add('stone', cube(0.2, 0.16, d + 0.75), x + s * (w / 2 + 0.1), y + h - 0.32, z, 0xd8c49a);
      for (const t of [-1, 1]) add('stone', cube(0.55, h, 0.55), x + s * (w / 2 - 0.1), y + h / 2, z + t * (d / 2 - 0.1), 0xd4b886);
    }
    const [sx, sz] = at(0, -out - 0.75);
    add('stone', cube(3, 0.14, 1.3), sx, y + 0.05, sz, 0xc9ab74, face);
    // a round window over the door, and merlon-like finials along the roof
    const [fx, fz] = at(0, -out - 0.06), ry = y + Math.max(3.5, h - 1.6);
    if (h > 4.8) {
      add('stone', new THREE.TorusGeometry(0.55, 0.13, 6, 16), fx, ry, fz, 0xd8c49a, face);
      add('plain', new THREE.CircleGeometry(0.5, 16), fx, ry, fz, 0x2a1d12, face);
      for (let i = 0; i < 4; i++) add('stone', cube(1.02, 0.07, 0.07).rotateZ(i * Math.PI / 4), fx, ry, fz, 0xd8c49a, face);
    }
    for (let a = -side + 0.6; a <= side - 0.4; a += 1.6) { const [px, pz] = at(a, -out + 0.15); add('stone', new THREE.ConeGeometry(0.22, 0.55, 4), px, y + h + 0.45, pz, 0xd8c49a, face + Math.PI / 4); }
    // a drum pierced with little windows under the dome
    const r = Math.min(w, d) * (kind === 'church' ? 0.25 : kind === 'mosque' ? 0.32 : 0.22);
    if (domed) {
    add('stone', rod(r * 1.06, r * 1.06, 0.95, 16), x, y + h + 0.5, z, 0xe0cda0);
    add('stone', rod(r * 1.14, r * 1.14, 0.16, 16), x, y + h + 1.02, z, 0xd4b886);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add('plain', cube(0.28, 0.55, 0.05), x + Math.sin(a) * r * 1.065, y + h + 0.5, z + Math.cos(a) * r * 1.065, 0x2a1d12, a); }
    }
    // buttresses down the flanks
    for (const s of [-1, 1]) for (const b of [-out * 0.45, out * 0.45]) {
      const [px, pz] = at(s * (side + 0.25), b);
      if (fromRoad(px, pz) < 4 || inHouse(px, pz, 0.1)) continue;
      add('stone', cube(0.6, h * 0.66, 0.5), px, y + h * 0.33, pz, 0xd4b886, face + Math.PI / 2);
      add('stone', cube(0.62, 0.5, 0.52), px, y + h * 0.66 + 0.1, pz, 0xc9ab74, face + Math.PI / 2);
    }
    // a church has a rounded apse behind the altar
    const [bx, bz] = at(0, out);
    if (kind === 'church' && fromRoad(bx, bz) > 6) {
      const ar = Math.min(2.6, side * 0.45), turn = face + Math.PI - Math.PI / 2, ah = h * 0.72;
      add('stone', new THREE.CylinderGeometry(ar, ar, ah, 16, 1, true, turn, Math.PI), bx, y + ah / 2, bz, 0xe0cda0);
      add('lead', new THREE.ConeGeometry(ar * 1.08, ar * 0.7, 16, 1, false, turn, Math.PI), bx, y + ah + ar * 0.35, bz, 0x8d97a0);
      const [cx, cz] = at(0, out + ar * 0.5);
      rest(cx, cz, ar * 1.6, ar, ah, face);
    }
  }
  for (const p of mapShapes.pray || []) if (p.way) dress(p.x, p.z, p.w, p.d, p.h, p.way, p.kind);
  dress(-92, 470, 7, 7, 4.6, [1, 0], 'synagogue');
  dress(SITES.jacob[0] - 17, SITES.jacob[1], 9, 10, 5, [1, 0], 'church', false);

  /* ---------- the walls and castles fly their colours ---------- */
  for (const [site, color] of [['latrun', 0xe8e4d8], ['kerak', 0x8c2f24]]) {
    const [x, z0] = SITES[site], z = z0 + (site === 'latrun' ? -30 : 0);
    banner(x - 7, z + 23, color, 8); banner(x + 7, z + 23, color, 8);
    // the yard outside the gate: butts to shoot at, spears in a rack, straw
    for (let i = 0; i < 3; i++) {
      const px = x + 14 + i * 3.4, pz = z + 28;
      if (!clear(px, pz, 1)) continue;
      const y = height(px, pz);
      add('wood', rod(0.07, 0.07, 1.5), px, y + 0.75, pz, 0x6a4a28);
      add('cloth', rod(0.6, 0.6, 0.18, 18).rotateX(Math.PI / 2), px, y + 1.55, pz, 0xe8dcc0);
      add('cloth', rod(0.34, 0.34, 0.2, 16).rotateX(Math.PI / 2), px, y + 1.55, pz, 0x9b3224);
      add('cloth', rod(0.12, 0.12, 0.22, 10).rotateX(Math.PI / 2), px, y + 1.55, pz, 0xc8a050);
      rest(px, pz, 1.2, 0.4, 2);
    }
    if (clear(x - 16, z + 27, 2)) {
      const y = height(x - 16, z + 27);
      for (const h of [0.5, 1.5]) add('wood', cube(3.2, 0.09, 0.09), x - 16, y + h, z + 27, 0x6a4a28);
      for (const s of [-1.6, 1.6]) add('wood', cube(0.12, 1.7, 0.12), x - 16 + s, y + 0.85, z + 27, 0x6a4a28);
      for (let i = 0; i < 7; i++) { const px = x - 17.3 + i * 0.43; add('wood', rod(0.025, 0.025, 2.4, 5), px, y + 1.2, z + 27.12, 0x8a6a42); add('lead', new THREE.ConeGeometry(0.06, 0.24, 5), px, y + 2.52, z + 27.12, 0xc0c4cc); }
      rest(x - 16, z + 27, 3.2, 0.5, 2);
    }
    for (let i = 0; i < 5; i++) { const px = x - 25.5 - rnd(0, 2), pz = z - 8 + i * 1.7; if (clear(px, pz, 1)) { add('grass', rod(0.6, 0.6, 1.1, 12).rotateZ(Math.PI / 2), px, height(px, pz) + 0.55, pz, 0xc8ac48, rnd(-0.3, 0.3)); rest(px, pz, 1.1, 1.2, 1); } }
  }

  /* ---------- wells, springs and graves ---------- */
  { // Beersheba: the old stone-ringed wells and their troughs
    const [x, z] = SITES.beersheba;
    for (const [px, pz] of [[x + 14, z + 14], [x - 2, z + 16]]) {
      if (!clear(px, pz, 2.5)) continue;
      const y = height(px, pz);
      for (const [r, c] of [[1.5, 0xc9ab74], [2.2, 0xb8a078]]) add('stone', new THREE.TorusGeometry(r, 0.24, 6, 20).rotateX(Math.PI / 2), px, y + (r < 2 ? 0.7 : 0.14), pz, c);
      add('stone', new THREE.CylinderGeometry(1.5, 1.6, 0.7, 20, 1, true), px, y + 0.35, pz, 0xc9ab74);
      add('plain', new THREE.CircleGeometry(1.35, 20).rotateX(-Math.PI / 2), px, y + 0.3, pz, 0x1e3a44);
      rest(px, pz, 3, 3, 0.8);
      add('stone', cube(3.4, 0.45, 0.8), px + 4, y + 0.22, pz, 0xc9ab74);
      add('water', cube(3.1, 0.06, 0.55), px + 4, y + 0.46, pz, 0x3f7f86);
      rest(px + 4, pz, 3.4, 0.8, 0.5);
    }
  }
  { // En Gedi: the spring leaps from a ledge of rock into the pool
    const [x, z] = SITES.engedi;
    for (let i = -3; i <= 3; i++) crag(x + i * 2.6, z - 12.5 - Math.abs(i) * 0.4, 2.4, 7 - Math.abs(i) * 0.9, 0xa8865a);
    const y = height(x, z - 9);
    for (let i = 0; i < 3; i++) add('water', cube(0.5 - i * 0.08, 5.4, 0.12).rotateX(-0.16), x + (i - 1) * 0.55, y + 2.6, z - 8.9 + i * 0.06, 0xbfe8ee);
    for (let i = 0; i < 70; i++) { const a = rnd(0, 6.3), r = rnd(9, 13), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r * 0.8; if (clear(px, pz, 0.2)) add('grass', new THREE.ConeGeometry(0.14, rnd(0.8, 1.5), 4), px, height(px, pz) + 0.5, pz, choose([0x6a8a34, 0x86a040])); }
  }
  { // Rachel's Tomb: the grave itself under four arches, with lamps
    const x = -92 + 9, z = 470;
    if (clear(x, z, 2.6)) {
      const y = height(x, z);
      for (const sx of [-1.7, 1.7]) for (const sz of [-1.7, 1.7]) { add('stone', cube(0.45, 2.6, 0.45), x + sx, y + 1.3, z + sz, 0xe8dcc0); rest(x + sx, z + sz, 0.5, 0.5, 2.6); }
      for (const s of [-1.7, 1.7]) { add('stone', new THREE.TorusGeometry(1.5, 0.22, 6, 16, Math.PI), x, y + 2.35, z + s, 0xe0cda0); add('stone', new THREE.TorusGeometry(1.5, 0.22, 6, 16, Math.PI), x + s, y + 2.35, z, 0xe0cda0, Math.PI / 2); }
      add('plaster', new THREE.SphereGeometry(1.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1), x, y + 3.9, z, 0xf0e2c2);
      add('stone', cube(4, 0.2, 4), x, y + 3.82, z, 0xd8c49a);
      add('stone', cube(2, 0.55, 0.9), x, y + 0.28, z, 0xd8ccb0);
      add('cloth', cube(2.06, 0.08, 0.96), x, y + 0.59, z, 0x3a2a6a);
      rest(x, z, 2, 0.9, 0.6);
      for (const s of [-1.4, 1.4]) { add('gold', rod(0.12, 0.06, 0.18), x + s, y + 0.1, z + 0.9, 0xc9a45c); add('lamp', new THREE.SphereGeometry(0.09, 8, 6), x + s, y + 0.28, z + 0.9, 0xffb040); }
    }
  }
  { // Jacob's Well: a stone canopy, a bucket and a rope
    const x = SITES.jacob[0] - 8, z = SITES.jacob[1] + 9, y = height(x, z);
    for (const sx of [-2, 2]) for (const sz of [-2, 2]) if (clear(x + sx, z + sz, 0.2)) { add('marble', rod(0.22, 0.26, 3, 10), x + sx, y + 1.5, z + sz, 0xe4dac0); rest(x + sx, z + sz, 0.45, 0.45, 3); }
    add('wood', cube(4.8, 0.16, 4.8), x, y + 3.08, z, 0x8a5c34);
    add('plaster', new THREE.ConeGeometry(3.5, 1.5, 4).rotateY(Math.PI / 4), x, y + 3.9, z, 0xb4664a);
    add('wood', rod(0.2, 0.14, 0.34), x + 1.5, y + 1.07, z, 0x7a5a34);
    add('cloth', cube(0.03, 1.1, 0.03), x + 1.0, y + 1.7, z, 0x9a8050);
  }

  /* ---------- the old broken places ---------- */
  function foundations(x, z, w, d, color = 0xb89a70) {   // the lines of rooms, a few courses high
    for (let i = 0; i <= 3; i++) for (let k = 0; k < 4; k++) {
      const px = x - w / 2 + (k + 0.5) * w / 4, pz = z - d / 2 + i * d / 3;
      if (rnd() < 0.3 || !clear(px, pz, 0.6)) continue;
      const h = rnd(0.3, 0.9);
      add('stone', cube(w / 4 - 0.9, h, 0.5), px, height(px, pz) + h / 2, pz, color);
      rest(px, pz, w / 4 - 0.9, 0.5, h);
    }
  }
  function amphora(x, z, lying) {
    if (!clear(x, z, 0.3)) return;
    const g = new THREE.LatheGeometry([[0, 0], [0.16, 0.05], [0.3, 0.4], [0.2, 0.85], [0.09, 0.98], [0.14, 1.08]].map(p => new THREE.Vector2(...p)), 10);
    if (lying) g.rotateZ(1.45);
    add('plain', g, x, height(x, z) + (lying ? 0.25 : 0), z, choose([0xb0643a, 0x9a5430, 0xc08050]), rnd(0, 6));
  }
  { // Qumran: cisterns, long rooms, jars, and the dark mouths of caves in the cliffs behind
    const [x, z] = SITES.qumran;
    foundations(x, z, 18, 14);
    for (let i = 0; i < 9; i++) amphora(x + rnd(-9, 9), z + rnd(-9, 9), rnd() < 0.5);
    for (let i = -2; i <= 2; i++) crag(x - 24 - Math.abs(i), z + i * 8, 4, rnd(5, 9), 0xb09068, Math.PI / 2);
  }
  { // Herodium: the round keep's inner court
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; column(150 + Math.sin(a) * 7, 720 + Math.cos(a) * 7, rnd(1, 3.4), rnd() < 0.25); }
    foundations(150, 720, 12, 10);
    rubble(150, 720, 22, 60);
  }
  { // Masada: storehouses in long rows, the northern palace stepping down, a cistern
    const x = 700, z = 1370;
    for (let i = 0; i < 6; i++) { const px = x + 12 + i * 3.2; if (clear(px, z + 6, 1)) { add('stone', cube(0.7, 1.4, 14), px, height(px, z + 6) + 0.7, z + 6, 0xc09a68); rest(px, z + 6, 0.7, 14, 1.4); } }
    for (let t = 0; t < 3; t++) for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, r = 9 - t * 2.6, px = x - 8 + Math.sin(a) * r, pz = z - 28 - t * 3 + Math.cos(a) * r;
      if (Math.cos(a) > 0.6) continue;
      column(px, pz, rnd(1.4, 3), rnd() < 0.15);
    }
    for (const s of [-1, 1]) { add('stone', cube(9, 0.7, 0.8), x - 22, height(x - 22, z + 18 + s * 3) + 0.35, z + 18 + s * 3, 0xc09a68); add('stone', cube(0.8, 0.7, 6), x - 22 + s * 4.5, height(x - 22 + s * 4.5, z + 18) + 0.35, z + 18, 0xc09a68); }
    add('plain', cube(8.2, 0.06, 5.2), x - 22, height(x - 22, z + 18) + 0.1, z + 18, 0x2a2018);
    rubble(x, z, 48, 150, 0xb89060, 0.7);
  }
  { // Gerizim: the twelve stones, and the altar
    const x = -235, z = -1600;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, px = x + Math.sin(a) * 9, pz = z + Math.cos(a) * 9; if (clear(px, pz, 0.6)) { const h = rnd(1.2, 2); add('stone', rock(0.6).scale(0.8, h, 0.6), px, height(px, pz) + h * 0.45, pz, 0x9a8a70, a); rest(px, pz, 0.8, 0.7, h); } }
    add('stone', cube(5.2, 0.3, 5.2), x, height(x, z) + 0.15, z, 0xc9ab74);
    add('lamp', new THREE.ConeGeometry(0.4, 0.9, 7), x, height(x, z) + 1.7, z, 0xff9030);
  }
  { // Mount Nebo: a mosaic floor left open to the sky, and pillars of the old church
    const x = SITES.nebo[0], z = SITES.nebo[1] - 3;
    for (let i = -5; i <= 5; i++) for (let k = -3; k <= 3; k++) {
      const px = x + i * 0.62, pz = z + k * 0.62, ring = Math.hypot(i / 1.6, k);
      if (clear(px, pz, 0)) add('paving', cube(0.6, 0.08, 0.6), px, height(px, pz) + 0.02, pz, Math.abs(i) === 5 || Math.abs(k) === 3 ? 0x8a2f22 : ring < 1 ? 0x2f5573 : ring < 2 ? 0xd8b050 : (i + k) & 1 ? 0xe8dcc0 : 0xc9b48a);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) column(x + s * 6, z - 3 + i * 3.4, rnd(1.5, 3.6), rnd() < 0.2);
    for (let i = 0; i < 7; i++) cypress(x + rnd(-18, 18), z - rnd(16, 24));
  }

  /* ---------- the holy mountains ---------- */
  for (const [x, z] of [[470, -1794], [-1500, -1226]]) {
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + rnd(-0.1, 0.1); cypress(x + Math.sin(a) * rnd(17, 21), z + Math.cos(a) * rnd(17, 21)); }
    banner(x + 4, z + 12, 0xe8e4d8);
    rubble(x, z, 26, 45, 0xa8987c, 0.55);
  }
  // the caves of Carmel, where the hermits pray
  for (const [dx, dz] of [[-24, -6], [-28, 6], [-22, 17]]) {
    crag(-1500 + dx, -1220 + dz, 4.2, rnd(4.5, 7), 0x9a8a6c, Math.PI / 2);
    const px = -1500 + dx + 5.6, pz = -1220 + dz + 1.4;
    if (clear(px, pz, 0.2)) { add('gold', rod(0.1, 0.05, 0.2), px, height(px, pz) + 0.1, pz, 0xc9a45c); add('lamp', new THREE.SphereGeometry(0.08, 8, 6), px, height(px, pz) + 0.3, pz, 0xffb040); }
  }

  /* ---------- Sinai: the monastery of Saint Catherine ---------- */
  {
    const [x, z] = SITES.sinai, y = height(x, z);
    // the bush that burned and was not consumed
    const bx = x - 8, bz = z + 8;
    if (clear(bx, bz, 1.6)) {
      add('stone', new THREE.TorusGeometry(1.4, 0.25, 6, 18).rotateX(Math.PI / 2), bx, height(bx, bz) + 0.3, bz, 0xd8c49a);
      for (let i = 0; i < 26; i++) add('plain', rock(rnd(0.25, 0.45)), bx + rnd(-0.8, 0.8), height(bx, bz) + rnd(0.5, 1.7), bz + rnd(-0.8, 0.8), choose([0x3f6a2c, 0x4f7a34, 0x5a8638]));
      for (let i = 0; i < 9; i++) add('lamp', new THREE.ConeGeometry(0.07, 0.24, 5), bx + rnd(-1, 1), height(bx, bz) + rnd(1, 2), bz + rnd(-1, 1), 0xff7a20);
      rest(bx, bz, 2.6, 2.6, 1.6);
    }
    // monks' cells against the wall
    for (let i = 0; i < 11; i++) {
      const a = 1.9 + i * 0.34, r = 24.5, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      if (!clear(px, pz, 1.7) || fromRoad(px, pz) < 6) continue;
      const py = height(px, pz), h = i % 3 === 0 ? 4.4 : 3;
      add('plaster', cube(3.4, h, 3), px, py + h / 2, pz, choose([0xe8d6ac, 0xdcc696]), a);
      add('wood', cube(3.6, 0.14, 3.2), px, py + h, pz, 0x6a4a28, a);
      add('plain', cube(0.8, 1.6, 0.08), px - Math.sin(a) * 1.52, py + 0.8, pz - Math.cos(a) * 1.52, 0x2a1a0e, a);
      rest(px, pz, 3.4, 3, h, a);
    }
    for (let i = 0; i < 8; i++) cypress(x + rnd(-20, 22), z + rnd(-20, 22));
    // the steps the monks cut up the mountain, and a chapel at the top of them
    let top = null;
    for (let i = 0; i < 60; i++) {
      const px = x + 34 + i * 1.5, pz = z + 14 + Math.sin(i * 0.23) * 6 + i * 0.5;
      if (Terrain.wet(px, pz) || fromRoad(px, pz) < 5) continue;
      add('stone', cube(1.7, 0.24, 2), px, height(px, pz) + 0.02, pz, 0xc4a878, Math.atan2(1.5, 0.9));
      if (i % 9 === 4 && clear(px, pz + 3, 0.6)) { add('stone', rock(0.7).scale(1, 1.6, 1), px, height(px, pz + 3) + 0.6, pz + 3, 0x9a7a58); }
      top = [px, pz];
    }
    if (top && clear(top[0] + 4, top[1] + 2, 3)) {
      const [px, pz] = [top[0] + 4, top[1] + 2], py = height(px, pz);
      add('stone', cube(4, 3, 4.6), px, py + 1.5, pz, 0xd8c098);
      add('plaster', new THREE.ConeGeometry(3.3, 1.6, 4).rotateY(Math.PI / 4), px, py + 3.8, pz, 0xa85a3c);
      add('plain', cube(0.08, 1.8, 0.9), px - 2.02, py + 0.9, pz, 0x2a1a0e);
      add('gold', cube(0.14, 1.3, 0.14), px, py + 5.2, pz, 0xd8b050); add('gold', cube(0.6, 0.14, 0.14), px, py + 5.4, pz, 0xd8b050);
      rest(px, pz, 4, 4.6, 3);
    }
  }

  /* ---------- the Sphinx ---------- */
  {
    const x = -4200, z = 2812, y = height(x, z), stone = 0xcfae70, dark = 0xb89458;
    const put = (geo, dx, dy, dz, c = stone, kind = 'stone') => add(kind, geo, x + dx, y + dy, z + dz, c);
    put(oval(11, 3.6, 4.6), -3, 5, 0);                       // the long back
    put(oval(4.6, 4.6, 5.2), -12, 4.2, 0);                   // the haunches
    put(oval(3.4, 4, 4.4), 6, 5, 0);                         // the chest
    for (const s of [-1, 1]) {
      put(oval(4.4, 2.2, 1.6), -11, 2.2, s * 4.6, dark);     // hind legs folded
      for (let t = -1; t <= 1; t++) put(oval(0.9, 0.7, 0.42), 18, 0.7, s * 3.2 + t * 0.75, stone);   // toes
      put(rod(0.8, 1.15, 5.2, 10).scale(0.55, 1, 1).rotateX(-s * 0.2), 10.2, 10.6, s * 3, dark);   // the lappets of the headcloth
      for (let k = 0; k < 6; k++) put(new THREE.TorusGeometry(1.08 - k * 0.05, 0.08, 5, 14).rotateX(Math.PI / 2).scale(0.55, 1, 1), 10.2, 8.4 + k * 0.8, s * (3.44 - k * 0.16), 0x9a7a44);
      put(cube(0.3, 0.24, 1.5), 12.05, 14.55, s * 1.05, dark);      // brows
      put(oval(0.12, 0.2, 0.52), 11.95, 13.85, s * 1.0, 0xd8bc88, 'plain');
      put(oval(0.1, 0.14, 0.16), 12.05, 13.85, s * 1.0, 0x6a4a28, 'plain');
      put(oval(0.5, 0.9, 0.3), 9.6, 13.2, s * 2.75, stone);        // ears
    }
    put(new THREE.ConeGeometry(0.55, 1.7, 4), 12.15, 12.9, 0);    // the nose
    put(oval(0.25, 0.22, 1.15), 11.95, 11.75, 0, 0xae8656, 'plain');
    put(oval(0.25, 0.2, 0.9), 11.85, 11.35, 0, 0x9c7648, 'plain');
    put(rod(0.55, 0.3, 2.2), 11.3, 9.5, 0, dark);                 // the stub of a beard
    put(oval(0.3, 0.8, 0.35), 11.5, 16.1, 0, 0xa8803c);           // the serpent on the brow
    // drifted sand against its flanks, and fallen facing stones
    for (let i = 0; i < 16; i++) {
      const s = i % 2 ? 1 : -1, px = x - 14 + (i >> 1) * 3.4, pz = z + s * rnd(5.4, 7);
      add('plaster', oval(rnd(2.5, 4), rnd(0.8, 1.8), rnd(1.6, 2.6)), px, height(px, pz) - 0.1, pz, 0xd8bc84);
    }
    rubble(x + 4, z, 20, 40, 0xc4a468, 0.8);
  }

  /* ---------- the pyramids: weathered courses, fallen casing, and the temple at their feet ---------- */
  for (const [x, z, side, h] of [[-4280, 2700, 68, 44], [-4370, 2780, 64, 41], [-4440, 2860, 34, 22]]) {
    const base = height(x, z), courses = 16;
    for (let i = 0; i < courses; i++) {
      const half = side * (1 - i / courses * 0.82) / 2, step = h * 0.82 / courses, top = base + step * (i + 1);
      for (let k = 0; k < half * 1.1; k++) {
        const s = rnd(0.5, 1.3), along = rnd(-half + 1, half - 1), face = Math.floor(rnd(0, 4));
        const dx = face === 0 ? along : face === 1 ? half : face === 2 ? along : -half;
        const dz = face === 0 ? -half : face === 1 ? along : face === 2 ? half : along;
        if (x + dx > -4284 && x + dx < -4258 && z + dz < 2672 && i < 3) continue;   // the face with the loose stone is left as it was
        add('stone', cube(face % 2 ? 0.7 : s * 1.8, rnd(0.4, step), face % 2 ? s * 1.8 : 0.7), x + dx, top - step * 0.5 + rnd(-0.3, 0.3), z + dz, choose([0xc2a068, 0xdcc290, 0xb89660, 0xd2b57e]));
      }
    }
    for (let k = 0; k < 90; k++) {   // blocks tumbled round the foot
      const a = rnd(0, 6.3), r = side / 2 * rnd(1.08, 1.35) / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, s = rnd(0.4, 1.3);
      if (fromRoad(px, pz) < 5 || (px > -4290 && px < -4250 && pz < 2668 && pz > 2640)) continue;
      add('stone', cube(s * 1.5, s, s), px, height(px, pz) + s * 0.3, pz, choose([0xc9ab74, 0xb89660, 0xe0ca98]), rnd(0, 3));
    }
  }
  // the old temple before the second pyramid, and the paved way down to the Sphinx
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) column(-4322 + i * 4.2, 2780 + s * 6, rnd(2, 4.2), rnd() < 0.2);
  for (let i = 0; i < 40; i++) {
    const px = -4296 + i * 2.3, pz = 2780 + i * 0.85;
    if (fromRoad(px, pz) > 4 && !inHouse(px, pz, 1.5)) add('paving', cube(2.6, 0.14, 3.2), px, height(px, pz) + 0.03, pz, 0xc9b48a, -0.35);
  }

  /* ---------- the Pharos ---------- */
  {
    const x = -4930, z = SEA.north(-4930) + 16, y = height(x, z);
    const put = (kind, geo, dx, dy, dz, c, turn) => add(kind, geo, x + dx, y + dy, z + dz, c, turn);
    for (let f = 0; f < 4; f++) {   // windows up each face, a doorway arch, buttressed corners
      const a = f * Math.PI / 2, sx = Math.sin(a), sz = Math.cos(a);
      for (const k of [-4, 0, 4]) for (const h of [7, 12, 16.5]) {
        if (f === 0 && h < 8 && k === 0) continue;
        put('plain', cube(0.9, 1.7, 0.1), sx * 7.55 + sz * k, h, sz * 7.55 - sx * k, 0x2a1d12, a);
        put('stone', new THREE.TorusGeometry(0.5, 0.14, 6, 10, Math.PI), sx * 7.6 + sz * k, h + 0.85, sz * 7.6 - sx * k, 0xd8c49a, a);
      }
      put('stone', cube(2, 21, 2), sx * 7.2 + sz * 7.2, 10.5, sz * 7.2 - sx * 7.2, 0xe0cfa8);
      for (let k = -7; k <= 7; k += 2) put('stone', cube(1, 0.9, 0.5), sx * 8 + sz * k, 21.45, sz * 8 - sx * k, 0xe8d6ac, a);
      put('plain', cube(0.6, 2.2, 0.1), sx * 5.62, 28, sz * 5.62, 0x2a1d12, a);
      put('plain', cube(0.45, 1.6, 0.1), sx * 3.14, 38.6, sz * 3.14, 0x2a1d12, a);
    }
    for (let i = 0; i < 9; i++) put('plain', cube(0.14, 1.5, 0.08), -5.2 + Math.sin(i * 2.1) * 0.5, 19 - i * 1.35, 7.56, 0x4a3a28);   // the earthquake's crack
    for (let i = 0; i < 4; i++) put('stone', cube(5.4 - i * 0.3, 0.3, 1.2), 0, 0.15 + i * 0.001, 8.2 + i * 1.2, 0xd0bc92);
    for (const s of [-3.4, 3.4]) { put('wood', rod(0.12, 0.16, 2.6), s, 1.3, 8.6, 0x4a3018); put('lamp', new THREE.ConeGeometry(0.3, 0.7, 7), s, 2.9, 8.6, 0xff9030); rest(x + s, z + 8.6, 0.4, 0.4, 2.6); }
    put('lamp', new THREE.ConeGeometry(1.2, 2.8, 9), 0, 48.4, 0, 0xff8a20);
  }

  /* ---------- round the old city ---------- */
  for (const [x, z, color] of [[-176, 4, 0xe8e4d8], [-176, 21, 0xe8e4d8], [-22, -195, 0x8c2f24], [-6, -195, 0x8c2f24], [85, -50, 0xe8e4d8], [-38, 89, 0x2f5573]]) banner(x, z, color);
  // the graves that cover the Mount of Olives, looking towards the city
  for (let i = 0; i < 260; i++) {
    const px = rnd(150, 215), pz = rnd(-45, 45);
    if (!clear(px, pz, 0.7) || Math.hypot(px - 185, pz + 15) < 13) continue;
    const y = height(px, pz);
    add('stone', cube(0.9, 0.34, 2), px, y + 0.14, pz, choose([0xd8ccb0, 0xc4b494, 0xe4d8bc]), Math.PI / 2 + rnd(-0.08, 0.08));
    if (i % 3 === 0) add('stone', cube(0.14, 0.9, 0.7), px + 1.15, y + 0.4, pz, 0xc9b890);
  }
  // reeds and the pilgrims' steps down to the Jordan
  for (let i = 0; i < 160; i++) {
    const px = 478 + rnd(-13, 13), pz = 40 + rnd(-45, 45);
    if (Terrain.wet(px, pz) || !(Terrain.wet(px + 3, pz) || Terrain.wet(px - 3, pz)) || fromRoad(px, pz) < 4.5) continue;
    add('grass', new THREE.ConeGeometry(0.12, rnd(0.9, 1.8), 4), px, height(px, pz) + 0.6, pz, choose([0x6a8a34, 0x86a040, 0xa8a050]));
  }
  // the two horns of Hattin, black rock on the summits
  for (const [x, z] of [[360, -398], [412, -392]]) { for (let i = 0; i < 5; i++) crag(x + rnd(-9, 9), z + rnd(-9, 9), rnd(1.8, 3.6), rnd(2, 4.5), 0x5a4c40); rubble(x, z, 16, 40, 0x5a4c40, 0.8); }
  // the robbers' pass
  for (const [dx, dz] of [[-16, -18], [-6, 22], [14, -20], [22, 18], [30, -12], [-26, 14]]) crag(420 + dx, -45 + dz, rnd(3, 5), rnd(5, 10), 0xa87a50);
  // the sultan's standards
  for (const [dx, dz] of [[-8, 8], [8, 8], [0, -16], [-20, -4], [20, -4]]) banner(255 + dx, -295 + dz, choose([0xd8a830, 0x1e5a3a, 0xd8a830]), 7);
  finishGeometry();
})();
