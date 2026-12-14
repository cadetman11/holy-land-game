'use strict';
/* The land outside the walls: roads, villages and the places around Jerusalem. */
function road(points, w, color = 0xe2c48e) {   // a ribbon that follows the lie of the land
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 3);
    const ux = (bx - ax) / len, uz = (bz - az) / len;
    const g = new THREE.PlaneGeometry(len + w * 0.6, w, n + 1, 2);
    g.rotateX(-Math.PI / 2);
    g.rotateY(Math.atan2(-uz, ux));
    g.translate((ax + bx) / 2, 0, (az + bz) / 2);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) p.setY(k, height(p.getX(k), p.getZ(k)) + 0.035 + i * 0.002);
    g.computeVertexNormals();
    add('earth', g, 0, 0, 0, color);
  }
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
  for (const [bx, bz] of [[13, 3], [14, 5], [12.6, 5.4], [-13, -8]]) add('wood', box(1.1, 0.8, 1.1), x + bx, 0.4, z + bz, 0x9a7446, srand(0, 1));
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

function tent(x, z, color, s = 1) {
  const y = ground(x, z);
  add('cloth', new THREE.ConeGeometry(2.6 * s, 2 * s, 8), x, y + 2.6 * s, z, color);
  add('cloth', cyl(2.6 * s, 2.7 * s, 1.6 * s, 8), x, y + 0.8 * s, z, 0xe6d8b4);
  add('plain', box(1 * s, 1.3 * s, 0.1), x, y + 0.65 * s, z + 2.66 * s, 0x2a1d12);
  add('wood', cyl(0.05, 0.05, 1.2, 6), x, y + 4 * s, z, 0x6a5238);
  add('cloth', box(0.7, 0.4, 0.04), x + 0.35, y + 4.4 * s, z, color);
  solid(x, z, 4.4 * s, 4.4 * s, y + 3 * s);
}
function camp(x, z, color, n) {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + 0.3, r = 12 + (i % 2) * 7;
    tent(x + Math.sin(a) * r, z + Math.cos(a) * r, i % 3 ? 0xe6d8b4 : color, i % 4 ? 1 : 1.35);
  }
  for (let i = 0; i < 9; i++) add('wood', box(0.2, 0.2, 1.2), x + Math.sin(i * 0.7) * 0.4, ground(x, z) + 0.15, z + Math.cos(i * 0.7) * 0.4, 0x4a3420, i * 0.7);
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
  const river = new THREE.PlaneGeometry(16, 920);
  river.rotateX(-Math.PI / 2);
  add('water', river, 485, 0.02, -40, 0x3f7f86);
  solid(485, -237, 16, 526, 1);   // fordable where the Jericho road crosses
  solid(485, 237, 16, 366, 1);
  for (let z = -480; z <= 410; z += 11) { const x = 474 + srand(-2, 1), at = z + srand(-3, 3); if (Math.abs(at - 40) > 9) palm(x, at); }
  mapShapes.big.push({ x: 485, z: -40, w: 16, d: 920, c: '#3f7f86' });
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

function sheep(x, z) {
  const a = srand(0, 6.3), y = ground(x, z), fx = Math.sin(a), fz = Math.cos(a);
  add('plain', ball(0.36, 10).scale(0.85, 0.8, 1.25), x, y + 0.6, z, 0xece2cc, a);
  add('plain', ball(0.16, 8).scale(0.85, 1, 1.1), x + fx * 0.52, y + 0.72, z + fz * 0.52, 0x4a3a2c, a);
  for (const [lx, lz] of [[-0.18, 0.24], [0.18, 0.24], [-0.18, -0.24], [0.18, -0.24]]) add('plain', cyl(0.045, 0.04, 0.38, 6), x + lx * Math.cos(a) + lz * fx, y + 0.19, z - lx * Math.sin(a) + lz * fz, 0x4a3a2c);
}

function buildPlaces() {
  // roads out of every open gate
  road([[-174, 12.2], [-230, 12], [-300, 8], [-390, -30], [-490, -40]], 6);       // to Jaffa
  road([[-235, 12], [-235, 33]], 5);
  road([[-13.8, -193], [-14, -250], [-22, -320], [-18, -390], [-12, -490]], 6);    // to Nablus and Damascus
  road([[81, -42], [100, -42], [124, -36], [150, -24], [176, -16]], 4.5);          // up the Mount of Olives
  road([[100, -42], [101, -10], [99, 30], [80, 80], [45, 98]], 3.5);               // down the Kidron valley
  road([[43.5, 64], [44, 82], [45, 98]], 4);
  road([[-29.6, 87], [-33, 120], [-38, 160], [-30, 214], [-40, 300], [-40, 330]], 6);   // to Bethlehem
  road([[-33, 108], [-52, 112]], 4);
  road([[176, -16], [240, 0], [310, 34], [330, 35], [420, -40], [440, 40], [430, 100]], 4.5);   // Bethany and Jericho
  road([[440, 40], [468, 40]], 3.5);
  road([[-230, 12], [-300, 60], [-370, 110], [-400, 115]], 4);                     // Ein Karem
  road([[-300, 8], [-355, -110], [-398, -190], [-400, -212]], 4);                  // Belmont
  road([[-18, -390], [-35, -385]], 4);
  road([[-20, -300], [110, -300], [230, -295], [320, -350], [385, -390]], 4);      // to Galilee
  road([[-30, 214], [90, 270], [200, 300], [262, 318]], 3.5);                      // the monastery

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
  // remember each stretch of road for the map and for keeping trees off it
  const plain = road;
  road = (points, w, color) => {
    for (let i = 0; i < points.length - 1; i++) ROADS.push([points[i], points[i + 1], w]);
    plain(points, w, color);
  };
  buildPlaces();
  buildCountry();
  buildTowns();
  buildShells();   // the village houses get their walls and doors too
  finishGeometry();
})();

/* ---------- the map ---------- */
const mapImage = document.createElement('canvas');
const MAP = { min: -500, span: 1000, scale: 3 };
// convert a place in the world to a pixel on mapImage
const toMap = (x, z) => [(x - MAP.min) * MAP.scale, (z - MAP.min) * MAP.scale];
(function drawMap() {
  mapImage.width = mapImage.height = MAP.span * MAP.scale;
  const g = mapImage.getContext('2d');
  g.scale(MAP.scale, MAP.scale);
  g.translate(-MAP.min, -MAP.min);
  for (const o of HILLS) for (let i = 0; i < 6; i++) {   // contour rings for the hills
    const r = o.r - i * (o.r - o.top) / 6;
    g.fillStyle = 'rgba(120,90,40,.09)';
    g.beginPath(); g.ellipse(o.x, o.z, r, r / 0.75, 0, 0, 7); g.fill();
  }
  for (const f of mapShapes.fields) { g.fillStyle = '#b9b872'; g.fillRect(f.x - f.w / 2, f.z - f.d / 2, f.w, f.d); }
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#f4e6c4';
  for (const [a, b, w] of ROADS) { g.lineWidth = w * 0.8; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  const poly = () => { g.beginPath(); WALL.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.closePath(); };
  poly(); g.fillStyle = '#ead9b0'; g.fill();
  g.fillStyle = '#e0c99a'; g.fillRect(20, -34, 60, 84);
  g.strokeStyle = '#fbf0d2';
  for (const s of STREETS) { g.lineWidth = s.w * 0.8; g.beginPath(); g.moveTo(...s.from); g.lineTo(...s.to); g.stroke(); }
  g.fillStyle = '#b08d62';
  for (const h of mapShapes.houses) g.fillRect(h.x - h.w / 2, h.z - h.d / 2, h.w, h.d);
  poly(); g.strokeStyle = '#5a3c20'; g.lineWidth = 2.6; g.stroke();
  g.lineWidth = 1; g.strokeRect(20, -34, 60, 84);
  for (const s of mapShapes.big) {
    g.save(); g.translate(s.x, s.z); g.rotate(-(s.a || 0)); g.fillStyle = s.c;
    if (s.round) { g.beginPath(); g.arc(0, 0, s.w / 2, 0, 7); g.fill(); }
    else g.fillRect(-s.w / 2, -s.d / 2, s.w, s.d);
    g.restore();
  }
})();

/* the whole land on one broad sheet, drawn under the detailed one */
const BROAD = { x: -5600, z: -3200, span: 8000, scale: 0.3 };
const broadImage = document.createElement('canvas');
(function drawBroad() {
  const n = 1500, cell = BROAD.span / n;   // the lie of the land is worked out coarsely, then drawn up large
  const small = document.createElement('canvas');
  small.width = small.height = n;
  broadImage.width = broadImage.height = BROAD.span * BROAD.scale;
  const g = broadImage.getContext('2d'), pen = small.getContext('2d'), img = pen.createImageData(n, n);
  const water = (x, z) => x < -1700 ? Terrain.sample(x, z) < SEA.level
    : LAKES.some(l => Terrain.inLake(l, x, z) && Terrain.sample(x, z) < l.level);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = BROAD.x + i * cell, z = BROAD.z + j * cell, h = Terrain.sample(x, z);
    // the hills are lit from the north-west, so that their shape shows
    const mapped = x > -5590 && x < 2190 && z > -2190 && z < 3490;   // beyond the edge there is only flat colour
    const lit = mapped ? Math.max(-28, Math.min(28, (h - Terrain.sample(x - 9, z - 9)) * 7)) : 0;
    const c = water(x, z) ? [126, 160, 170] : [216 + lit, 192 + lit, 148 + lit];
    img.data.set([c[0], c[1], c[2], 255], (j * n + i) * 4);
  }
  pen.putImageData(img, 0, 0);
  g.drawImage(small, 0, 0, broadImage.width, broadImage.height);
  g.scale(BROAD.scale, BROAD.scale);
  g.translate(-BROAD.x, -BROAD.z);
  paintWays(g, 2);
})();
// rivers, roads and houses, drawn straight from the world (also used close up, far from the city)
function paintWays(g, least) {
  g.save();
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#6f98a8'; g.lineWidth = Math.max(10, least * 4);
  for (const way of REACHES) { g.beginPath(); way.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke(); }
  g.strokeStyle = '#f7ecca';
  for (const [a, b, w] of ROADS) { g.lineWidth = Math.max(w * 0.8, least * 2); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  g.fillStyle = '#8a6a44';
  for (const h of shells) if (h.x < 5000) g.fillRect(h.x - Math.max(h.w, least * 4) / 2, h.z - Math.max(h.d, least * 4) / 2, Math.max(h.w, least * 4), Math.max(h.d, least * 4));
  g.restore();
}
