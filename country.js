'use strict';
/* The land outside the walls: roads, villages and the places around Jerusalem. */
let roadLayer = 0;
function road(points, w, color = 0xdcbf8c) {   // one smooth ribbon that follows the lie of the land
  if (points.length < 2) return;
  // a gentle curve through the points, and straight where the legs are long
  const P = points, pts = [], roadSegs = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    if (len > 70) {
      // a long straight leg: sample the ribbon for the lie of the land, but keep one segment for the road index
      const n = Math.max(1, Math.ceil(len / 10));
      for (let k = 0; k < n; k++) { const t = k / n; pts.push([p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]); }
      roadSegs.push([[p1[0], p1[1]], [p2[0], p2[1]], w]);
      continue;
    }
    const n = Math.max(1, Math.ceil(len / 6)), cpts = [];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const q = [
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ];
      cpts.push(q); pts.push(q);
    }
    cpts.push([p2[0], p2[1]]);
    for (let k = 0; k < cpts.length - 1; k++) roadSegs.push([cpts[k], cpts[k + 1], w]);
  }
  pts.push(P[P.length - 1]);
  // mitred edges, so the bends are smooth and the width holds through every corner
  const pos = [], nor = [], idx = [], L = [], R = [], last = pts.length - 1, paint = 0.05 + (roadLayer++ % 8) * 0.0035;
  for (let i = 0; i <= last; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(last, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const edge = w / 2;
    L.push([pts[i][0] - tz * edge, pts[i][1] + tx * edge]);
    R.push([pts[i][0] + tz * edge, pts[i][1] - tx * edge]);
  }
  const sites = Object.values(SITES);
  const inTown = (qx, qz) => { for (const s of sites) if (Math.hypot(qx - s[0], qz - s[1]) < s[2] - 1) return true; return false; };
  for (let i = 0; i <= last; i++) {
    for (const q of [L[i], R[i]]) {
      // roads sink under the dressed ground inside a town, so the town paving and plazas show cleanly
      pos.push(q[0], height(q[0], q[1]) + (inTown(q[0], q[1]) ? -2.5 : paint), q[1]);
      nor.push(0, 1, 0);
    }
    if (i < last) { const v = i * 2; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  add('earth', g, 0, 0, 0, color);
  // remember each road leg for the map, the wayfinder, and keeping trees off the road
  for (const seg of roadSegs) ROADS.push(seg);
}

function chapel(x, z, w, d, h, roof = 0x8d97a0) {
  if (Terrain.wet(x, z) || !clearOfRoads(x, z, w + 0.36, d + 0.36, 0, 1.4)) {
    const sp = roadFreeSpot(x, z, w + 0.36, d + 0.36, 1.5, 45);
    if (sp) { x = sp[0]; z = sp[1]; }
  }
  const was = lift;
  lift = footBase(x, z, w + 0.36, d + 0.36, 0, 0.24);
  const y0 = 0, r = Math.min(w, d) * 0.34;
  noteStruct('chapel', x, z, w + 0.36, d + 0.36, 0, lift);
  block('stone', x, z, w, h, d, STONE);
  add('stone', box(w + 0.3, 0.8, d + 0.3), x, y0 + 0.4, z, STONE2);                // plinth
  add('stone', box(w + 0.36, 0.22, d + 0.36), x, y0 + h - 0.1, z, STONE2);         // eaves course
  // corner pilasters and a small arched bell gable over the door
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add('stone', box(0.5, h, 0.5), x + sx * (w / 2 - 0.14), y0 + h / 2, z + sz * (d / 2 - 0.14), STONE2);
  add('stone', box(1.7, 1.5, 0.5), x, y0 + h + 0.5, z + d / 2 - 0.2, STONE2);
  add('stone', new THREE.ConeGeometry(1.15, 0.9, 4).rotateY(Math.PI / 4), x, y0 + h + 1.7, z + d / 2 - 0.2, roof);
  add('plain', box(0.5, 0.72, 0.1), x, y0 + h + 0.5, z + d / 2 + 0.07, 0x2a1d12);
  add('gold', ball(0.14, 8), x, y0 + h + 0.85, z + d / 2 + 0.07, 0xb08a3c);          // the bell
  add('gold', box(0.07, 0.6, 0.07), x, y0 + h + 2.35, z + d / 2 - 0.2, 0xd8b050);
  add('gold', box(0.34, 0.07, 0.07), x, y0 + h + 2.45, z + d / 2 - 0.2, 0xd8b050);
  // dome on a low drum with a ring of little windows
  add('stone', cyl(r * 1.08, r * 1.14, 0.65, 16), x, y0 + h + 0.32, z, 0xe0d2b2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add('plain', box(0.24, 0.36, 0.08), x + Math.sin(a) * r * 1.1, y0 + h + 0.35, z + Math.cos(a) * r * 1.1, 0x2a1d12, a); }
  add('stone', cyl(r * 1.04, r * 1.04, 0.14, 16), x, y0 + h + 0.7, z, STONE2);
  dome('lead', x, y0 + h + 0.72, z, r, roof);
  cross(x, y0 + h + r + 0.8, z);
  door(x, z + d / 2 + 0.05, 0, 2.2, 2.4);
  for (const s of [-1, 1]) {
    add('plain', box(0.8, 1.4, 0.2), x + s * w * 0.3, y0 + h * 0.6, z + d / 2 + 0.05, 0x2a1d12);
    add('stone', new THREE.TorusGeometry(0.42, 0.1, 5, 10, Math.PI), x + s * w * 0.3, y0 + h * 0.6 + 0.72, z + d / 2 + 0.1, STONE2);
    add('stone', box(1.0, 0.12, 0.22), x + s * w * 0.3, y0 + h * 0.6 - 0.74, z + d / 2 + 0.1, STONE2);
  }
  if (HD) for (const s of [-1, 1]) for (const k of [-0.25, 0.25]) {
    add('plain', box(0.16, 1.2, 0.7), x + s * (w / 2 + 0.05), y0 + h * 0.55, z + k * d, 0x2a1d12);
    add('stone', box(0.5, h * 0.8, 0.5), x + s * (w / 2 + 0.15), y0 + h * 0.4, z + s * k * d * 1.4, STONE2);
  }
  mapShapes.big.push({ x, z, w, d, c: '#9a8a78' });
  lift = was;
}

function pool(x, z, w, d) {
  if (Terrain.wet(x, z) || !clearOfRoads(x, z, w + 1, d + 1, 0, 1.4)) {
    const sp = roadFreeSpot(x, z, w + 1, d + 1, 1.5, 50);
    if (sp) { x = sp[0]; z = sp[1]; }
  }
  const was = lift;
  lift = footBase(x, z, w + 1, d + 1, 0, 0.22);
  noteStruct('pool', x, z, w + 1, d + 1, 0, lift);
  const water = new THREE.PlaneGeometry(w - 1, d - 1);
  water.rotateX(-Math.PI / 2);
  add('water', water, x, 0.3, z, 0x3f7f86);
  for (const [px, pz, pw, pd] of [[x, z - d / 2, w + 1, 1], [x, z + d / 2, w + 1, 1], [x - w / 2, z, 1, d - 1], [x + w / 2, z, 1, d - 1]]) block('stone', px, pz, pw, 1, pd, STONE);
  mapShapes.big.push({ x, z, w, d, c: '#3f7f86' });
  lift = was;
}

function khan(x, z) {   // a walled yard for caravans, open to the north
  const w = 36, d = 30;
  if (Terrain.wet(x, z) || !clearOfRoads(x, z, w + 1.4, d + 1.4, 0, 1.6)) {
    const sp = roadFreeSpot(x, z, w + 1.4, d + 1.4, 1.8, 60);
    if (sp) { x = sp[0]; z = sp[1]; }
  }
  const was = lift;
  lift = footBase(x, z, w + 1.4, d + 1.4, 0, 0.24);
  noteStruct('khan', x, z, w + 1.4, d + 1.4, 0, lift);
  for (const [px, pz, pw, pd] of [[x, z + d / 2, w, 1.4], [x - w / 2, z, 1.4, d], [x + w / 2, z, 1.4, d], [x - 11.5, z - d / 2, 13, 1.4], [x + 11.5, z - d / 2, 13, 1.4]]) {
    block('stone', px, pz, pw, 4.5, pd, STONE2);
    const flat = pw > pd;
    add('stone', flat ? box(pw + 0.12, 0.72, pd + 0.3) : box(pw + 0.3, 0.72, pd + 0.12), px, 0.36, pz, STONE);
    add('stone', flat ? box(pw + 0.12, 0.22, pd + 0.24) : box(pw + 0.24, 0.22, pd + 0.12), px, 3.95, pz, STONE);
    if (flat) merlons(px, pz, pw, 0, 4.5, pd, STONE); else merlons(px, pz, pd, Math.PI / 2, 4.5, pw, STONE);
  }
  for (const s of [-1, 1]) {
    tower(x + s * 8.2, z - d / 2, 3.4, 7);
    add('wood', cyl(0.05, 0.06, 1.8, 6), x + s * 8.2, 8.6, z - d / 2, 0x5a3a1c);
    add('cloth', box(0.06, 0.85, 1.05), x + s * 8.2 + 0.55, 9.0, z - d / 2, s > 0 ? 0x2f4a7a : 0x9b3224);
  }
  add('stone', box(6.4, 1.2, 2.6), x, 6.3, z - d / 2 + 0.2, STONE2);
  add('stone', new THREE.TorusGeometry(3.2, 0.42, 6, 18, Math.PI), x, 3.0, z - d / 2 - 0.05, STONE2);
  for (let k = 0; k < 9; k++) { const th = Math.PI * (k + 0.5) / 9, vg = box(0.4, 0.5, 0.5); vg.rotateZ(th - Math.PI / 2); add('stone', vg, x + Math.cos(th) * 3.6, 3.0 + Math.sin(th) * 3.6, z - d / 2 - 0.08, STONE); }
  for (const s of [-1, 1]) {
    add('wood', box(0.22, 4.2, 1.9), x + s * 2.3, 2.15, z - d / 2 + 0.2, 0x5a3a1c, Math.PI / 2);
    add('plain', box(0.26, 0.14, 1.92), x + s * 2.3, 2.2, z - d / 2 + 0.2, 0x2e2c2a, Math.PI / 2);
  }
  for (const s of [-1, 1]) {   // lanterns on brackets at the gate
    add('wood', box(0.06, 0.06, 0.5), x + s * 3.4, 3.7, z - d / 2 - 0.25, 0x3a2414);
    add('lamp', ball(0.15, 8), x + s * 3.4, 3.55, z - d / 2 - 0.48, 0xffb050);
  }
  arcade(x, z + d / 2 - 4, w - 4, 0, 3);
  add('cloth', box(w - 4, 0.12, 3.6), x, 4.1, z + d / 2 - 2.3, 0x9b4a34);
  // the well: stone ring, posts, windlass and bucket
  block('stone', x - 7, z + 1, 2.6, 0.9, 2.6, STONE);
  add('stone', box(2.9, 0.2, 2.9), x - 7, 0.1, z + 1, STONE2);
  add('stone', box(2.74, 0.14, 2.74), x - 7, 0.93, z + 1, STONE2);
  add('water', cyl(1, 1, 0.1, 16), x - 7, 0.95, z + 1, 0x3f7f86);
  for (const s of [-1.1, 1.1]) add('wood', cyl(0.08, 0.1, 2.5, 6), x - 7 + s, 1.25, z + 1, WOOD);
  add('wood', box(2.7, 0.15, 0.15), x - 7, 2.45, z + 1, WOOD);
  add('wood', box(2.75, 0.07, 0.9).rotateX(0.45), x - 7, 2.85, z + 1.42, 0x8a6a44);
  add('wood', box(2.75, 0.07, 0.9).rotateX(-0.45), x - 7, 2.85, z + 0.58, 0x8a6a44);
  add('wood', cyl(0.09, 0.09, 2.2, 8).rotateZ(Math.PI / 2), x - 7, 2.05, z + 1, 0x6a4a2a);
  add('cloth', cyl(0.02, 0.02, 1.3, 5), x - 6.95, 1.32, z + 1, 0xb8a070);
  add('wood', cyl(0.14, 0.11, 0.28, 8), x - 6.95, 0.62, z + 1, 0x7a5a32);
  add('stone', box(0.66, 0.4, 1.5), x - 8.6, 0.2, z + 1.4, STONE);
  add('water', box(0.46, 0.06, 1.3), x - 8.6, 0.41, z + 1.4, 0x3f7f86);
  for (const [bx, bz] of [[13, 3], [14, 5], [12.6, 5.4], [-13, -8]]) {
    const gy = footBase(x + bx, z + bz, 1.25, 1.25, 0, 0.08) - lift;
    add('wood', box(1.1, 0.8, 1.1), x + bx, gy + 0.4, z + bz, 0x9a7446, srand(0, 1));
    add('wood', box(1.16, 0.12, 0.16), x + bx, gy + 0.68, z + bz + 0.5, 0x6a4a2a);
    add('cloth', box(0.8, 0.1, 0.3), x + bx, gy + 0.82, z + bz, 0xb59a6a);
    solid(x + bx, z + bz, 1.25, 1.25, lift + gy + 0.85);
  }
  mapShapes.big.push({ x, z, w, d, c: '#b08d62' });
  lift = was;
}

function village(x, z, cols, rows) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if (srand() < 0.2) continue;
    const hx = x + (i - (cols - 1) / 2) * 10 + srand(-1.4, 1.4), hz = z + (j - (rows - 1) / 2) * 10 + srand(-1.4, 1.4);
    const hw = srand(4.4, 6.4), hd = srand(4.4, 6.4);
    if (Terrain.wet(hx, hz) || !clearOfRoads(hx, hz, hw + 1, hd + 1, 0, 1.6)) continue;
    if (insideSolid(new THREE.Vector3(hx, height(hx, hz) + 0.6, hz), 1.5)) continue;
    house(hx, hz, hw, hd);
  }
}

function field(x, z, w, d, color) {   // rows of vines or barley
  const nx = Math.max(2, Math.round(w / 3)), nz = Math.max(2, Math.round(d / 3));
  const soil = new THREE.PlaneGeometry(w, d, nx, nz);
  soil.rotateX(-Math.PI / 2);
  const sp = soil.attributes.position;
  for (let i = 0; i < sp.count; i++) { const px = x + sp.getX(i), pz = z + sp.getZ(i); sp.setY(i, height(px, pz) + 0.07 - lift); }
  soil.computeVertexNormals();
  add('earth', soil, x, 0, z, 0x9a7446);
  for (let r = -d / 2 + 1; r < d / 2; r += 2.2) for (let c = -w / 2 + 1; c < w / 2; c += 1.4) {
    const px = x + c, pz = z + r + srand(-0.2, 0.2);
    add('plain', new THREE.IcosahedronGeometry(srand(0.3, 0.45), 0).scale(1, 0.8, 1), px, height(px, pz) + 0.26 - lift, pz, color);
  }
  mapShapes.fields.push({ x, z, w, d });
}

function tent(x, z, color, s = 1) {   // a low tent of goat hair, open at the front, held on poles
  const w = 5.4 * s, d = 4.4 * s, h = 2.4 * s;
  const y = footBase(x, z, w + 0.7, d + 0.7, 0, 0.1) - lift;
  add('cloth', box(w + 0.7, 0.1, d + 0.7).rotateX(0.08), x, y + h, z, color);
  add('cloth', box((w + 0.7) * 0.86, 0.06, (d + 0.7) * 0.8), x, y + h + 0.5 * s, z - 0.1 * s, 0xe0d2b2);   // the raised crown of the roof
  add('cloth', box(w, h * 0.86, 0.1), x, y + h * 0.44, z + d / 2 - 0.06, 0xe8dcc0);   // back wall
  for (const sx of [-1, 1]) {
    add('cloth', box(0.1, h * 0.82, d * 0.82), x + sx * (w / 2 - 0.06), y + h * 0.42, z, 0xe8dcc0);   // side walls
    add('cloth', box(w * 0.22, h * 0.8, 0.08).rotateY(sx * 0.4), x + sx * w * 0.33, y + h * 0.42, z - d / 2 + 0.14, 0xe0d2b2);   // the front flaps, drawn back
    add('wood', cyl(0.05, 0.07, h + 0.75 * s, 6), x + sx * w * 0.42, y + (h + 0.75 * s) / 2, z - d * 0.4, 0x5a3a1c);
    add('wood', cyl(0.05, 0.06, h + 0.35 * s, 6), x + sx * w * 0.42, y + (h + 0.35 * s) / 2, z + d * 0.34, 0x5a3a1c);
  }
  add('plain', box(w * 0.3, h * 0.74, 0.08), x, y + h * 0.38, z - d / 2 + 0.04, 0x2a1d12);   // the dark doorway
  add('wood', cyl(0.06, 0.07, h + 0.9 * s, 6), x, y + (h + 0.9 * s) / 2, z - d / 2 + 0.3, 0x5a3a1c);
  solid(x, z, w * 0.82, d * 0.82, lift + y + h);
  noteStruct('tent', x, z, w + 0.7, d + 0.7, 0, lift + y);
}
function camp(x, z, color, n) {
  if (!clearOfRoads(x, z, 48, 48, 0, 1.6)) {
    const sp = roadFreeSpot(x, z, 48, 48, 1.6, 90, 0, 2);
    if (sp) { x = sp[0]; z = sp[1]; }
  }
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + 0.3, r = 12 + (i % 2) * 7;
    tent(x + Math.sin(a) * r, z + Math.cos(a) * r, i % 3 ? 0xe6d8b4 : color, i % 4 ? 1 : 1.35);
  }
  const gy = footBase(x, z, 1.8, 1.8, 0, 0.05) - lift;
  for (let i = 0; i < 9; i++) add('wood', box(0.2, 0.2, 1.2), x + Math.sin(i * 0.7) * 0.4, gy + 0.15, z + Math.cos(i * 0.7) * 0.4, 0x4a3420, i * 0.7);
  solid(x, z, 1.7, 1.7, lift + gy + 0.45);
  mapShapes.big.push({ x, z, w: 10, d: 10, c: '#b05a3a', round: true });
}
function castle(x, z) {
  const W = 36, D = 30, was = lift;
  lift = footBase(x, z, W + 1.0, D + 1.0, 0, 0.24);
  noteStruct('castle', x, z, W + 1.0, D + 1.0, 0, lift);
  const y = 0;
  // curtain walls: battered plinth, string course, corbels and battlements (block heights unchanged)
  const wall = (px, pz, w, d) => {
    add('stone', box(w, 9, d), px, y + 3.5, pz, STONE2); solid(px, pz, w, d, y + 8);
    const flat = w > d;
    add('stone', flat ? box(w + 0.1, 1.1, d + 0.4) : box(w + 0.4, 1.1, d + 0.1), px, y + 0.5, pz, STONE);
    add('stone', flat ? box(w + 0.1, 0.26, d + 0.3) : box(w + 0.3, 0.26, d + 0.1), px, y + 7.05, pz, STONE);
    if (flat) merlons(px, pz, w, 0, y + 8, d, STONE); else merlons(px, pz, d, Math.PI / 2, y + 8, w, STONE);
    if (HD) for (let k = -Math.floor((flat ? w : d) / 2) + 2.2; k < (flat ? w : d) / 2 - 1.4; k += 4.6) {
      add('plain', box(flat ? 0.26 : 0.1, 0.95, flat ? 0.1 : 0.26), px + (flat ? k : -d / 2 - 0.02), y + 4.2, pz + (flat ? -d / 2 - 0.02 : k), 0x231810);
      add('plain', box(flat ? 0.26 : 0.1, 0.95, flat ? 0.1 : 0.26), px + (flat ? k : d / 2 + 0.02), y + 4.2, pz + (flat ? d / 2 + 0.02 : k), 0x231810);
      add('stone', box(flat ? 0.52 : 0.18, 0.12, flat ? 0.18 : 0.52), px + (flat ? k : -d / 2 - 0.05), y + 3.65, pz + (flat ? -d / 2 - 0.05 : k), STONE);
      add('stone', box(flat ? 0.52 : 0.18, 0.12, flat ? 0.18 : 0.52), px + (flat ? k : d / 2 + 0.05), y + 3.65, pz + (flat ? d / 2 + 0.05 : k), STONE);
    }
  };
  wall(x, z - D / 2, W, 2); wall(x - W / 2, z, 2, D); wall(x + W / 2, z, 2, D);
  wall(x - 11, z + D / 2, 14, 2); wall(x + 11, z + D / 2, 14, 2);
  // the gatehouse arch, doors and portcullis between the twin gate towers
  add('stone', box(9.4, 2.4, 2.8), x, y + 8.4, z + D / 2, STONE2);
  add('stone', box(10.2, 0.3, 3.2), x, y + 7.2, z + D / 2, STONE);
  merlons(x, z + D / 2, 9.4, 0, y + 9.6, 2.8, STONE);
  add('stone', new THREE.TorusGeometry(2.0, 0.38, 6, 16, Math.PI), x, y + 3.0, z + D / 2 + 0.05, STONE);
  add('plain', box(3.6, 2.8, 0.16), x, y + 1.5, z + D / 2 + 0.02, 0x1e1612);
  for (const s of [-1, 1]) {
    add('wood', box(0.22, 3.8, 1.9), x + s * 2.2, y + 2.0, z + D / 2 - 0.3, 0x5a3a1c, Math.PI / 2);
    add('plain', box(0.26, 0.14, 1.94), x + s * 2.2, y + 2.7, z + D / 2 - 0.3, 0x2e2c2a, Math.PI / 2);
    add('plain', box(0.26, 0.14, 1.94), x + s * 2.2, y + 1.2, z + D / 2 - 0.3, 0x2e2c2a, Math.PI / 2);
  }
  for (let k = 0; k < 6; k++) add('plain', box(0.12, 0.75, 0.12), x - 1.0 + k * 0.4, y + 6.3, z + D / 2 + 0.08, 0x3a3632);
  // colours over the gate and the corner towers
  for (const [px, pz, hh, col] of [[x - 4, z + D / 2, 15.2, 0x2f4a7a], [x + 4, z + D / 2, 15.2, 0x9a2f24], [x - W / 2, z - D / 2, 16.0, 0x9a2f24], [x + W / 2, z - D / 2, 16.0, 0x2f4a7a]]) {
    add('wood', cyl(0.06, 0.07, 2.8, 6), px, y + hh, pz, 0x5a3a1c);
    add('cloth', box(0.08, 1.15, 1.4), px + 0.72, y + hh + 0.75, pz, col);
    add('gold', box(0.09, 0.24, 1.0), px + 0.72, y + hh + 0.5, pz, 0xe0c060);
  }
  for (const [cx, cz] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [-4, D / 2], [4, D / 2]]) tower(x + cx, z + cz, 5, 12);
  // the keep: plinth, corbels, slit windows, studded door, hoarding on top
  block('stone', x, z - 6, 13, 12, 10, STONE);
  add('stone', box(14.2, 1.4, 11.2), x, y + 0.7, z - 6, STONE2);
  add('stone', box(13.4, 0.28, 10.4), x, y + 6.0, z - 6, STONE2);
  for (let k = -5.6; k <= 5.7; k += 1.4) for (const s of [-1, 1]) add('stone', box(0.32, 0.4, 0.5), x + k, y + 10.2, z - 6 + s * 5.2, STONE2);
  for (const s of [-1, 1]) {
    add('plain', box(0.26, 1.1, 0.12), x + s * 3.3, y + 7.8, z - 0.94, 0x231810);
    add('plain', box(0.12, 1.1, 0.26), x + s * 6.56, y + 7.0, z - 6, 0x231810);
  }
  add('wood', box(2.7, 3.0, 0.2), x, y + 2.8, z - 0.86, 0x5a3a1c);
  for (const s of [-1, 1]) add('wood', box(1.28, 2.9, 0.14), x + s * 0.68, y + 2.72, z - 0.84, s > 0 ? 0x6a4624 : 0x5a3a1c);
  for (const yy of [y + 2.0, y + 3.6]) {
    add('plain', box(2.74, 0.16, 0.2), x, yy, z - 0.88, 0x2e2c2a);
    for (const k of [-0.9, 0, 0.9]) add('plain', new THREE.SphereGeometry(0.055, 5, 4), x + k, yy, z - 0.98, 0x8a8680);
  }
  merlons(x, z - 1, 13, 0, y + 12, 0.7, STONE);
  add('stone', box(13.2, 0.14, 0.9), x, y + 12.62, z - 1, STONE2);
  door(x, z - 0.9, 0, 2.6, y + 2.6);
  // a well in the bailey, and the standards of the garrison
  const wy = footBase(x + 11, z + 8, 2.2, 2.2, 0, 0.08) - lift;
  add('stone', cyl(1.1, 1.2, 0.85, 10), x + 11, wy + 0.42, z + 8, STONE);
  add('water', cyl(0.86, 0.86, 0.08, 14), x + 11, wy + 0.86, z + 8, 0x3f7f86);
  for (const s of [-1, 1]) add('wood', cyl(0.07, 0.08, 2.2, 6), x + 11 + s, wy + 1.1, z + 8, WOOD);
  add('wood', box(2.5, 0.14, 0.14), x + 11, wy + 2.2, z + 8, WOOD);
  add('wood', cyl(0.08, 0.08, 1.9, 7).rotateZ(Math.PI / 2), x + 11, wy + 1.85, z + 8, 0x6a4a2a);
  solid(x + 11, z + 8, 2.2, 2.2, lift + wy + 1.0);
  mapShapes.big.push({ x, z, w: W, d: D, c: '#8a7a68' });
  lift = was;
}
function buildFarCountry() {
  // Bethlehem
  village(-72, 340, 4, 5);
  village(-6, 345, 3, 4);
  chapel(-40, 362, 18, 22, 9);
  tower(-52, 362, 4.6, 16, 0, STONE);
  field(30, 385, 34, 30, 0x6f8a3a);
  field(-110, 370, 26, 30, 0xc8a84a);
  // Bethany, the desert and Jericho
  village(332, 62, 4, 3);
  chapel(312, 14, 10, 9, 5);
  camp(438, -68, 0x6a3a2a, 4);
  village(405, 135, 3, 3);
  village(452, 125, 3, 3);
  for (let i = 0; i < 60; i++) {
    const px = srand(395, 462), pz = srand(70, 180);
    if (Terrain.wet(px, pz) || !clearOfRoads(px, pz, 1.2, 1.2, 0, 1.2) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.8, pz), 1)) continue;
    palm(px, pz, true);
  }
  // palms along the banks of the Jordan, clear of the fords and the roads
  for (let i = 0; i < 96; i++) {
    const t = 0.06 + 0.88 * (i / 95), [rx, rz, tx, tz] = Terrain.jordanPoint(t);
    if (FORDS.some(([fx, fz]) => Math.hypot(rx - fx, rz - fz) < 26)) continue;
    for (const side of [-1, 1]) {
      const off = srand(17, 26), px = rx - tz * off * side, pz = rz + tx * off * side;
      if (Terrain.wet(px, pz) || fromRoad(px, pz) < 7 || insideSolid(new THREE.Vector3(px, height(px, pz) + 1, pz), 2)) continue;
      palm(px, pz, true);
    }
  }
  // west
  village(-430, 130, 4, 3);
  pool(-378, 138, 16, 12);
  field(-420, 75, 40, 24, 0x6f8a3a);
  field(-350, 150, 30, 26, 0x6f8a3a);
  castle(-400, -240);
  // north
  village(-60, -392, 2, 3);
  khan(-50, -425);
  // the sultan's camp and the battlefield
  camp(255, -295, 0xc8a040, 14);
  camp(300, -445, 0xc8a040, 8);
  camp(455, -445, 0xa03028, 6);
  // the monastery in the cliffs
  for (const [dx, dz, w, h] of [[0, -12, 26, 9], [-13, 0, 6, 13], [13, 0, 6, 7]]) block('stone', 270 + dx, 330 + dz, w, h, 6, STONE2);
  chapel(270, 334, 10, 9, 6);
  dome('lead', 257, footBase(257, 330, 6, 6, 0, 0.24) + 13, 330, 3, 0x8d97a0);
  for (let i = 0; i < 26; i++) {
    const x = 270 + srand(-45, 45), z = 362 + srand(-8, 22);
    block('stone', x, z, srand(5, 11), srand(3, 10), srand(5, 9), 0xb89a68, srand(0, 3));
  }
}

function sheep(x, z) {   // a woolly sheep: a thick fleece, a dark face and ears, and four slender legs
  const a = srand(0, 6.3), y = ground(x, z), fx = Math.sin(a), fz = Math.cos(a), cs = Math.cos(a), sn = Math.sin(a);
  const at = (side, fwd) => [x + side * cs + fwd * fx, z - side * sn + fwd * fz];
  const wool = [0xece2cc, 0xf2ead8, 0xe2d6bc][Math.floor(srand(0, 3))];
  add('plain', ball(0.34, 12).scale(0.92, 0.86, 1.2), x, y + 0.66, z, wool, a);
  add('plain', ball(0.25, 10).scale(0.95, 0.9, 1), x - fx * 0.16, y + 0.62, z - fz * 0.16, wool, a);
  add('plain', ball(0.23, 10).scale(0.9, 0.85, 1), x + fx * 0.2, y + 0.72, z + fz * 0.2, wool, a);
  // tufts of fleece breaking up the back line
  add('plain', pebble(0.2).scale(1, 0.8, 1.1), x - fx * 0.02, y + 0.86, z - fz * 0.02, wool, a);
  add('plain', pebble(0.17).scale(1, 0.8, 1.1), x - fx * 0.28 + cs * 0.14, y + 0.78, z - fz * 0.28 - sn * 0.14, wool, a);
  add('plain', pebble(0.16).scale(1, 0.8, 1.1), x + fx * 0.28 - cs * 0.12, y + 0.84, z + fz * 0.28 + sn * 0.12, wool, a);
  // neck, dark face with muzzle, ears and eyes
  add('plain', ball(0.16, 10).scale(0.9, 1.0, 0.9), x + fx * 0.34, y + 0.8, z + fz * 0.34, wool, a);
  add('plain', ball(0.135, 10).scale(0.82, 1.05, 1.1), x + fx * 0.53, y + 0.86, z + fz * 0.53, 0x4a3a2c, a);
  add('plain', ball(0.075, 8).scale(0.95, 0.8, 0.9), x + fx * 0.65, y + 0.79, z + fz * 0.65, 0x5c4a3a, a);   // muzzle
  for (const s of [-1, 1]) {
    const [ex, ez] = at(s * 0.1, 0.46);
    add('plain', pebble(0.065).scale(1.6, 0.45, 0.75), ex, y + 0.97, ez, 0x3e3024, a);                     // ear
    add('plain', pebble(0.02), x + fx * 0.6 + cs * s * 0.08, y + 0.9, z + fz * 0.6 - sn * s * 0.08, 0x151210);   // eye
  }
  add('plain', ball(0.07, 8).scale(0.9, 1.1, 0.9), x - fx * 0.44, y + 0.72, z - fz * 0.44, wool, a);   // tail
  for (const [lx, lz] of [[-0.16, 0.26], [0.16, 0.26], [-0.16, -0.24], [0.16, -0.24]]) {
    const [px, pz] = at(lx, lz);
    add('plain', cyl(0.04, 0.035, 0.4, 6), px, y + 0.2, pz, 0x3e3024);
    add('plain', pebble(0.04), px + fx * 0.02, y + 0.02, pz + fz * 0.02, 0x2a221c);   // hoof
  }
}

function buildPlaces() {
  // roads out of every open gate
  road([[-174, 12.2], [-230, 12], [-300, 8], [-390, -30], [-490, -40]], 6);       // to Jaffa
  road([[-235, 12], [-235, 33]], 5);
  road([[-13.8, -193], [-14, -250], [-22, -320], [-18, -390], [-12, -490]], 6);    // to Nablus and Damascus
  road([[81, -42], [100, -42], [124, -40.5], [150, -26], [176, -16]], 4.5);          // up the Mount of Olives
  road([[100, -42], [101, -10], [99, 30], [93, 63], [80, 80], [66, 87.5], [50, 88.5], [45, 98]], 3.5);               // down the Kidron valley
  road([[43.5, 64], [44, 82], [45, 98]], 4);
  road([[-29.6, 87], [-29.8, 97], [-33, 120], [-38, 160], [-30, 214], [-40, 300], [-40, 330]], 6);   // to Bethlehem
  road([[-33, 108], [-49, 112]], 4);
  road([[165, -20.2], [171, -3], [186, 0], [240, 0], [310, 34], [330, 35], [420, -40], [440, 40], [430, 100]], 4.5);   // Bethany and Jericho
  road([[440, 40], [468, 40]], 3.5);
  road([[-230, 12], [-300, 60], [-370, 110], [-400, 115]], 4);                     // Ein Karem
  road([[-300, 8], [-355, -110], [-398, -190], [-400, -212]], 4);                  // Belmont
  road([[-18, -390], [-35, -385]], 4);
  road([[-20, -300], [110, -300], [224, -319], [284, -323], [320, -350], [385, -390]], 4);      // to Galilee
  road([[-30, 214], [90, 270], [200, 300], [250, 316]], 3.5);                      // the monastery

  // west
  pool(-240, -30, 30, 22);
  khan(-235, 48);
  village(-285, -90, 3, 3);
  field(-215, -75, 22, 18, 0x6f8a3a);
  field(-290, 45, 18, 26, 0xc8a84a);
  // north
  chapel(8, -235, 15, 11, 7);
  village(-75, -268, 5, 3);
  village(50, -262, 3, 3);
  field(55, -222, 30, 20, 0x6f8a3a);
  field(-70, -222, 24, 18, 0xc8a84a);
  buildFarCountry();
  // south
  chapel(-58, 116, 13, 16, 8);
  tower(-69, 110, 4.4, 14, 0, STONE);
  pool(58, 100, 14, 10);
  for (let x = 51; x <= 65; x += 3.5) { const gy = footBase(x, 92.6, 0.6, 0.6, 0, 0.1) - lift; add('marble', cyl(0.25, 0.3, 2.8, 8), x, gy + 1.4, 92.6, 0xf0e2c4); solid(x, 92.6, 0.6, 0.6, lift + gy + 2.8); }
  village(-75, 165, 4, 3);
  field(8, 140, 34, 24, 0x6f8a3a);
  field(52, 165, 30, 30, 0x6f8a3a);
  field(8, 185, 36, 20, 0xc8a84a);

  // Gethsemane and the church in the valley
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2;
    if (Math.abs(Math.sin(a) - 1) < 0.2 || Math.abs(Math.cos(a) + 1) < 0.08) continue;
    block('stone', 118 + Math.cos(a) * 12, -27 + Math.sin(a) * 9, 2.8, 0.9, 0.6, STONE2, Math.atan2(-Math.cos(a) * 9, -Math.sin(a) * 12));
  }
  for (const [x, z] of [[111, -28], [116, -23], [122, -30], [125, -23], [117, -31]]) olive(x, z, 1.6);
  chapel(110, -58, 11, 9, 5);
  // the old tombs
  for (const [x, z, s] of [[110, 24, 1], [113, 40, 0.75], [111, 54, 0.6]]) {
    const was = lift; lift = footBase(x, z, 5 * s, 5 * s, 0, 0.24);
    noteStruct('tomb', x, z, 5 * s, 5 * s, 0, lift);
    block('stone', x, z, 5 * s, 5 * s, 5 * s, STONE);
    add('stone', cyl(2 * s, 2 * s, 2.4 * s, 16), x, 6.2 * s, z, STONE2);
    add('stone', new THREE.ConeGeometry(2.3 * s, 4 * s, 16), x, 9.4 * s, z, STONE2);
    mapShapes.big.push({ x, z, w: 5, d: 5, c: '#c4ad80' });
    lift = was;
  }

  // the Church of the Ascension on the summit
  const top = OLIVET.h, sx = OLIVET.x, sz = OLIVET.z;
  add('marble', cyl(12, 12, 0.14, 8), sx, top + 0.05, sz, 0xe8d6b0);
  ring(16, 10, sx, sz, (x, z, a) => {
    if (Math.abs(Math.sin(a) + 1) < 0.1) return;   // open toward the city
    add('marble', cyl(0.35, 0.42, 4, 10), x, top + 2, z, 0xf0e2c4);
    add('marble', box(0.9, 0.3, 0.9), x, top + 4.1, z, 0xf0e2c4);
    solid(x, z, 0.8, 0.8, top + 4);
  });
  add('stone', cyl(3.4, 3.4, 4.5, 8), sx, top + 2.25, sz, STONE);
  dome('lead', sx, top + 4.5, sz, 3.3, 0x8d97a0);
  cross(sx, top + 8, sz);
  solid(sx, sz, 6, 6, top + 8);
  mapShapes.big.push({ x: sx, z: sz, w: 12, d: 12, c: '#9a8a78', round: true });

  // flocks on the hillsides
  for (const [fx, fz] of [[160, 40], [-130, 150], [110, -190], [-230, -150], [-350, 60], [40, 320], [300, 100]]) {
    for (let i = 0; i < 11; i++) sheep(fx + srand(-9, 9), fz + srand(-9, 9));
  }
}

(function finishWorld() {
  // the high roads must exist first, so villages, walls, trees and ground cover keep off them
  for (const way of HIGHWAYS) road(way, 5.5);
  buildPlaces();
  buildCountry();
  buildTowns();
  buildBazaars();
  buildShells();   // the village houses get their walls and doors too
  finishGeometry();
})();
