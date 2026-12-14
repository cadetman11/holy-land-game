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

function buildOlivet() {
  const g = new THREE.PlaneGeometry(150, 200, 75, 100);
  g.rotateX(-Math.PI / 2);
  g.translate(OLIVET.x, 0, OLIVET.z);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)) - 0.012);
  g.computeVertexNormals();
  add('earth', g, 0, 0, 0, 0xbfa066);
}

function chapel(x, z, w, d, h, roof = 0x8d97a0) {
  block('stone', x, z, w, h, d, STONE);
  dome('lead', x, height(x, z) + h, z, Math.min(w, d) * 0.34, roof);
  cross(x, height(x, z) + h + Math.min(w, d) * 0.34 + 0.2, z);
  door(x, z + d / 2 + 0.05, 0, 2.2, 2.4);
  for (const s of [-1, 1]) add('plain', box(0.8, 1.4, 0.2), x + s * w * 0.3, height(x, z) + h * 0.6, z + d / 2 + 0.05, 0x2a1d12);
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

function sheep(x, z) {
  const a = srand(0, 6.3), y = height(x, z), fx = Math.sin(a), fz = Math.cos(a);
  add('plain', ball(0.36, 10).scale(0.85, 0.8, 1.25), x, y + 0.6, z, 0xece2cc, a);
  add('plain', ball(0.16, 8).scale(0.85, 1, 1.1), x + fx * 0.52, y + 0.72, z + fz * 0.52, 0x4a3a2c, a);
  for (const [lx, lz] of [[-0.18, 0.24], [0.18, 0.24], [-0.18, -0.24], [0.18, -0.24]]) add('plain', cyl(0.045, 0.04, 0.38, 6), x + lx * Math.cos(a) + lz * fx, y + 0.19, z - lx * Math.sin(a) + lz * fz, 0x4a3a2c);
}

function buildPlaces() {
  buildOlivet();
  // roads out of every open gate
  road([[-88, 12.2], [-130, 12], [-175, 8], [-214, -2]], 6);                       // to Jaffa
  road([[-150, 12], [-150, 33]], 5);
  road([[-13.8, -89], [-14, -130], [-22, -170], [-18, -214]], 6);                  // to Nablus and Damascus
  road([[81, -42], [100, -42], [124, -36], [150, -24], [176, -16]], 4.5);          // up the Mount of Olives
  road([[100, -42], [101, -10], [99, 30], [80, 80], [45, 98]], 3.5);               // down the Kidron valley
  road([[43.5, 64], [44, 82], [45, 98]], 4);
  road([[-29.6, 87], [-33, 120], [-38, 160], [-30, 214]], 6);                      // to Bethlehem
  road([[-33, 108], [-52, 112]], 4);

  // west
  pool(-150, -22, 30, 22);
  khan(-150, 48);
  village(-175, -75, 3, 3);
  field(-120, -48, 22, 18, 0x6f8a3a);
  field(-180, 40, 18, 26, 0xc8a84a);
  // north
  chapel(8, -135, 15, 11, 7);
  village(-55, -168, 5, 3);
  village(38, -162, 3, 3);
  field(52, -122, 30, 20, 0x6f8a3a);
  field(-70, -122, 24, 18, 0xc8a84a);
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
  for (const [fx, fz] of [[160, 40], [-105, 85], [95, -135], [-130, -130]]) {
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
  finishGeometry();
})();

/* ---------- the map ---------- */
const mapImage = document.createElement('canvas');
const MAP = { min: -220, span: 440, scale: 5 };
// convert a place in the world to a pixel on mapImage
const toMap = (x, z) => [(x - MAP.min) * MAP.scale, (z - MAP.min) * MAP.scale];
(function drawMap() {
  mapImage.width = mapImage.height = MAP.span * MAP.scale;
  const g = mapImage.getContext('2d');
  g.fillStyle = '#d8c094';
  g.fillRect(0, 0, mapImage.width, mapImage.height);
  g.scale(MAP.scale, MAP.scale);
  g.translate(-MAP.min, -MAP.min);
  for (let i = 0; i < 6; i++) {   // contour rings for the Mount of Olives
    g.fillStyle = 'rgba(120,90,40,.09)';
    g.beginPath(); g.ellipse(OLIVET.x, OLIVET.z, OLIVET.r - i * 9, (OLIVET.r - i * 9) / 0.75, 0, 0, 7); g.fill();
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
