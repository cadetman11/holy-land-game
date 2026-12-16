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
  const pos = [], nor = [], idx = [], L = [], R = [], last = pts.length - 1, paint = 0.05 + (++roadLayer) * 0.0035;
  for (let i = 0; i <= last; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(last, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const edge = w / 2;
    L.push([pts[i][0] - tz * edge, pts[i][1] + tx * edge]);
    R.push([pts[i][0] + tz * edge, pts[i][1] - tx * edge]);
  }
  for (let i = 0; i <= last; i++) {
    for (const q of [L[i], R[i]]) {
      pos.push(q[0], height(q[0], q[1]) + paint, q[1]);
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
  block('stone', x, z, w, h, d, STONE);
  dome('lead', x, ground(x, z) + h, z, Math.min(w, d) * 0.34, roof);
  cross(x, ground(x, z) + h + Math.min(w, d) * 0.34 + 0.2, z);
  door(x, z + d / 2 + 0.05, 0, 2.2, 2.4);
  for (const s of [-1, 1]) add('plain', box(0.8, 1.4, 0.2), x + s * w * 0.3, ground(x, z) + h * 0.6, z + d / 2 + 0.05, 0x2a1d12);
  mapShapes.big.push({ x, z, w, d, c: '#9a8a78' });
}

function pool(x, z, w, d) {
  const water = new THREE.PlaneGeometry(w - 1, d - 1);
  water.rotateX(-Math.PI / 2);
  add('water', water, x, 0.3, z, 0x3f7f86);
  for (const [px, pz, pw, pd] of [[x, z - d / 2, w + 1, 1], [x, z + d / 2, w + 1, 1], [x - w / 2, z, 1, d - 1], [x + w / 2, z, 1, d - 1]]) block('stone', px, pz, pw, 1, pd, STONE);
  mapShapes.big.push({ x, z, w, d, c: '#3f7f86' });
}

function khan(x, z) {   // a walled yard for caravans, open to the north
  const w = 36, d = 30;
  for (const [px, pz, pw, pd] of [[x, z + d / 2, w, 1.4], [x - w / 2, z, 1.4, d], [x + w / 2, z, 1.4, d], [x - 11.5, z - d / 2, 13, 1.4], [x + 11.5, z - d / 2, 13, 1.4]]) {
    block('stone', px, pz, pw, 4.5, pd, STONE2);
    if (pw > pd) merlons(px, pz, pw, 0, 4.5, pd, STONE); else merlons(px, pz, pd, Math.PI / 2, 4.5, pw, STONE);
  }
  for (const s of [-1, 1]) tower(x + s * 5.6, z - d / 2, 3.4, 7);
  add('stone', new THREE.TorusGeometry(3.6, 0.45, 6, 18, Math.PI), x, 3.4, z - d / 2, STONE);
  arcade(x, z + d / 2 - 4, w - 4, 0, 3);
  add('cloth', box(w - 4, 0.12, 3.6), x, 4.1, z + d / 2 - 2.3, 0x9b4a34);
  block('stone', x - 7, z + 1, 2.6, 0.9, 2.6, STONE);   // the well
  add('water', cyl(1, 1, 0.1, 16), x - 7, 0.95, z + 1, 0x3f7f86);
  for (const [bx, bz] of [[13, 3], [14, 5], [12.6, 5.4], [-13, -8]]) { add('wood', box(1.1, 0.8, 1.1), x + bx, 0.4, z + bz, 0x9a7446, srand(0, 1)); solid(x + bx, z + bz, 1.25, 1.25, ground(x + bx, z + bz) + 0.85); }
  mapShapes.big.push({ x, z, w, d, c: '#b08d62' });
}

function village(x, z, cols, rows) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if (srand() < 0.2) continue;
    house(x + (i - (cols - 1) / 2) * 10 + srand(-1.4, 1.4), z + (j - (rows - 1) / 2) * 10 + srand(-1.4, 1.4), srand(4.4, 6.4), srand(4.4, 6.4));
  }
}

function field(x, z, w, d, color) {   // rows of vines or barley
  const soil = new THREE.PlaneGeometry(w, d);
  soil.rotateX(-Math.PI / 2);
  add('earth', soil, x, 0.008, z, 0x9a7446);
  for (let r = -d / 2 + 1; r < d / 2; r += 2.2) for (let c = -w / 2 + 1; c < w / 2; c += 1.4) {
    add('plain', new THREE.IcosahedronGeometry(srand(0.3, 0.45), 0).scale(1, 0.8, 1), x + c, 0.28, z + r + srand(-0.2, 0.2), color);
  }
  mapShapes.fields.push({ x, z, w, d });
}

function tent(x, z, color, s = 1) {   // a low tent of goat hair, open at the front, held on poles
  const y = ground(x, z), w = 5.4 * s, d = 4.4 * s, h = 2.4 * s;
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
  solid(x, z, w * 0.82, d * 0.82, y + h);
}
function camp(x, z, color, n) {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + 0.3, r = 12 + (i % 2) * 7;
    tent(x + Math.sin(a) * r, z + Math.cos(a) * r, i % 3 ? 0xe6d8b4 : color, i % 4 ? 1 : 1.35);
  }
  for (let i = 0; i < 9; i++) add('wood', box(0.2, 0.2, 1.2), x + Math.sin(i * 0.7) * 0.4, ground(x, z) + 0.15, z + Math.cos(i * 0.7) * 0.4, 0x4a3420, i * 0.7);
  solid(x, z, 1.7, 1.7, ground(x, z) + 0.45);
  mapShapes.big.push({ x, z, w: 10, d: 10, c: '#b05a3a', round: true });
}
function castle(x, z) {
  const y = ground(x, z), W = 36, D = 30;
  const wall = (px, pz, w, d) => { add('stone', box(w, 9, d), px, y + 3.5, pz, STONE2); solid(px, pz, w, d, y + 8); };
  wall(x, z - D / 2, W, 2); wall(x - W / 2, z, 2, D); wall(x + W / 2, z, 2, D);
  wall(x - 11, z + D / 2, 14, 2); wall(x + 11, z + D / 2, 14, 2);
  for (const [cx, cz] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [-4, D / 2], [4, D / 2]]) tower(x + cx, z + cz, 5, y + 12);
  block('stone', x, z - 6, 13, 12, 10, STONE);
  merlons(x, z - 1, 13, 0, y + 12, 0.7, STONE);
  door(x, z - 0.9, 0, 2.6, y + 2.6);
  mapShapes.big.push({ x, z, w: W, d: D, c: '#8a7a68' });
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
  for (let i = 0; i < 60; i++) palm(srand(395, 462), srand(70, 180));
  // palms along the banks of the Jordan, clear of the fords and the roads
  for (let i = 0; i < 96; i++) {
    const t = 0.06 + 0.88 * (i / 95), [rx, rz, tx, tz] = Terrain.jordanPoint(t);
    if (FORDS.some(([fx, fz]) => Math.hypot(rx - fx, rz - fz) < 26)) continue;
    for (const side of [-1, 1]) {
      const off = srand(17, 26), px = rx - tz * off * side, pz = rz + tx * off * side;
      if (Terrain.wet(px, pz) || fromRoad(px, pz) < 7 || insideSolid(new THREE.Vector3(px, height(px, pz) + 1, pz), 2)) continue;
      palm(px, pz);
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
  dome('lead', 257, 13, 330, 3, 0x8d97a0);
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
  add('plain', ball(0.13, 10).scale(0.82, 1.05, 1.15), x + fx * 0.5, y + 0.82, z + fz * 0.5, 0x4a3a2c, a);
  add('plain', ball(0.07, 8).scale(1.5, 0.45, 0.7), x + fx * 0.42, y + 0.92, z + fz * 0.42, 0x3e3024, a);   // ears
  add('plain', ball(0.06, 8), x - fx * 0.42, y + 0.74, z - fz * 0.42, wool, a);   // tail
  for (const [lx, lz] of [[-0.16, 0.26], [0.16, 0.26], [-0.16, -0.24], [0.16, -0.24]]) {
    const [px, pz] = at(lx, lz);
    add('plain', cyl(0.04, 0.035, 0.4, 6), px, y + 0.2, pz, 0x3e3024);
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
  for (let x = 51; x <= 65; x += 3.5) { add('marble', cyl(0.25, 0.3, 2.8, 8), x, 1.4, 92.6, 0xf0e2c4); solid(x, 92.6, 0.6, 0.6, 2.8); }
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
    block('stone', x, z, 5 * s, 5 * s, 5 * s, STONE);
    add('stone', cyl(2 * s, 2 * s, 2.4 * s, 16), x, 6.2 * s, z, STONE2);
    add('stone', new THREE.ConeGeometry(2.3 * s, 4 * s, 16), x, 9.4 * s, z, STONE2);
    mapShapes.big.push({ x, z, w: 5, d: 5, c: '#c4ad80' });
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
  buildPlaces();
  buildCountry();
  buildTowns();
  buildBazaars();
  buildShells();   // the village houses get their walls and doors too
  finishGeometry();
})();
