'use strict';
/* The towns, castles and holy places of the wider Kingdom. Each is raised on the level ground the terrain
   made for it. Every house and hall here has its door standing open: you simply walk in. */
const TOWNS = [];   // where people are to be found, for frontier.js
let buildingFar = false;   // the towns of the wider world use the lighter crowd in the desktop app
// outlaws' camps in the wild places
const BANDIT_CAMPS = [[-800, -420], [-1350, 250], [-500, 1000], [350, 1000], [-600, -1150], [300, -1200], [1050, -300], [1350, 380], [-1200, 1450]];
const QUAY_SPOTS = {"Jaffa":{"x":-2133,"z":-1420,"ux":-1,"uz":0,"river":false,"size":2},"Acre":{"x":-833,"z":-5795,"ux":-1,"uz":0,"river":false,"size":3},"Alexandria":{"x":-22995,"z":2547,"ux":0,"uz":-1,"river":false,"size":3},"Yanbu":{"x":12155,"z":38475,"ux":-0.5593,"uz":0.829,"river":false,"size":3},"Jeddah":{"x":16919,"z":51409,"ux":-0.9949,"uz":0.1005,"river":false,"size":3},"Qatif":{"x":64070,"z":26216,"ux":0.9707,"uz":-0.2402,"river":false,"size":2},"Hormuz":{"x":92124,"z":22950,"ux":0.4191,"uz":0.908,"river":false,"size":2},"Tarsus":{"x":-1714,"z":-25087,"ux":-0.3903,"uz":0.9207,"river":false,"size":2},"Antalya":{"x":-19408,"z":-25354,"ux":0.4831,"uz":0.8756,"river":false,"size":2},"Alanya":{"x":-14056,"z":-23909,"ux":-0.5,"uz":0.866,"river":false,"size":2},"Famagusta":{"x":-5478,"z":-16766,"ux":0.9949,"uz":-0.1005,"river":false,"size":2},"Limassol":{"x":-9444,"z":-14504,"ux":0.6283,"uz":0.7779,"river":false,"size":2},"Paphos":{"x":-12278,"z":-14963,"ux":-0.9326,"uz":0.361,"river":false,"size":2},"Ayla":{"x":-1142,"z":11195,"ux":-1,"uz":0,"river":false,"size":1},"Damietta":{"x":-14797,"z":1767,"ux":-0.9897,"uz":-0.1429,"river":true,"size":2},"Cairo":{"x":-17309,"z":8745,"ux":-0.9929,"uz":-0.1186,"river":true,"size":1},"Aswan":{"x":-10119,"z":38279,"ux":-0.9762,"uz":-0.2168,"river":true,"size":2},"Luxor":{"x":-11254,"z":30469,"ux":-0.8799,"uz":-0.4752,"river":true,"size":2},"Qus":{"x":-10764,"z":29310,"ux":-0.8343,"uz":-0.5514,"river":true,"size":1},"Asyut":{"x":-17431,"z":23026,"ux":0.2279,"uz":-0.9737,"river":true,"size":1},"Minya":{"x":-19357,"z":18373,"ux":0.7212,"uz":-0.6927,"river":true,"size":1},"Beni Suef":{"x":-17782,"z":13369,"ux":0.8162,"uz":0.5777,"river":true,"size":1},"Basra":{"x":54804,"z":6413,"ux":0.8462,"uz":-0.5329,"river":true,"size":3},"Ubulla":{"x":54443,"z":5748,"ux":-0.797,"uz":0.604,"river":true,"size":2},"Al-Wajh":{"x":5190,"z":27678,"ux":-0.8486,"uz":0.529,"river":false,"size":1},"Al-Luhayya":{"x":32487,"z":79984,"ux":-0.9914,"uz":-0.1307,"river":false,"size":1},"Mocha":{"x":34670,"z":92181,"ux":-0.9999,"uz":-0.0144,"river":false,"size":2},"Aden":{"x":42503,"z":94913,"ux":0.9961,"uz":0.0884,"river":false,"size":3},"Zafar":{"x":81665,"z":73748,"ux":0,"uz":1,"river":false,"size":2},"Sohar":{"x":93198,"z":37085,"ux":0.7501,"uz":-0.6613,"river":false,"size":2},"Muscat":{"x":101120,"z":40640,"ux":0.7016,"uz":-0.7125,"river":false,"size":3},"Tyre":{"x":-164,"z":-7460,"ux":-0.8251,"uz":0.565,"river":false,"size":2},"Beirut":{"x":1163,"z":-10742,"ux":-0.153,"uz":-0.9882,"river":false,"size":2},"Tripoli":{"x":2512,"z":-13455,"ux":-0.84,"uz":-0.5426,"river":false,"size":2},"Latakia":{"x":2338,"z":-18708,"ux":-0.6349,"uz":0.7726,"river":false,"size":2},"Siraf":{"x":73342,"z":20244,"ux":-0.7129,"uz":0.7012,"river":false,"size":2},"Samsun":{"x":4893,"z":-47613,"ux":0.9279,"uz":-0.3728,"river":false,"size":1},"Trabzon":{"x":19470,"z":-46268,"ux":0.1552,"uz":-0.9879,"river":false,"size":2},"Qulzum":{"x":-11655,"z":9095,"ux":-0.2936,"uz":0.9559,"river":false,"size":1},"El-Tur":{"x":-7036,"z":17676,"ux":-0.797,"uz":0.604,"river":false,"size":1},"Qusayr":{"x":-4063,"z":28373,"ux":0.9582,"uz":-0.2862,"river":false,"size":2},"Aydhab":{"x":5593,"z":47250,"ux":0.445,"uz":-0.8955,"river":false,"size":2},"Zeila":{"x":35712,"z":102154,"ux":0.9979,"uz":-0.0646,"river":false,"size":1}};

// how near a point is to one of the high roads
function fromRoad(x, z) {
  let best = 1e9;
  for (const way of HIGHWAYS) for (let i = 1; i < way.length; i++) {
    const [ax, az] = way[i - 1], dx = way[i][0] - ax, dz = way[i][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

const PALE = 0xe6d2a8, WARM = 0xd9b788, SAND = 0xcfae82, DUSK = 0xb89a68;

/* A great room you walk into: a church, a mosque, a synagogue or a lord's hall. `way` is the side the door is on. */
function hall(x, z, w, d, h, way, kind, color = PALE) {
  const was = lift;
  lift = footBase(x, z, w + 1.4, d + 1.4, 0, 0.24);
  const [nx, nz] = way, out = (nx ? w : d) / 2, T = 0.6;
  const run = (from, to, y0, y1, side, blocks = true) => {   // a stretch of one wall
    const [sx, sz] = side, flat = sx === 0, depth = (flat ? d : w) / 2 - T / 2, mid = (from + to) / 2, len = to - from;
    const px = x + sx * depth + sz * mid, pz = z + sz * depth - sx * mid;
    add('stone', box(flat ? len : T, y1 - y0, flat ? T : len), px, (y0 + y1) / 2, pz, color);
    if (blocks) solid(px, pz, flat ? len : T, flat ? T : len, y1).wall = true;
  };
  for (const side of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const half = (side[0] === 0 ? w : d - T * 2) / 2;
    if (side[0] !== nx || side[1] !== nz) { run(-half, half, 0, h, side); continue; }
    run(-half, -DOORWAY, 0, h, side);
    run(DOORWAY, half, 0, h, side);
    run(-DOORWAY, DOORWAY, 2.14, h, side, false);
  }
  add('stone', box(w + 0.5, 0.35, d + 0.5), x, h, z, SAND);
  add('paving', box(w - T * 2, 0.05, d - T * 2), x, 0.03, z, 0xc9b48a);
  const face = Math.atan2(nx, nz), at = (across, back) => [x + nz * across - nx * back, z - nx * across - nz * back];
  const put = (k, geo, across, back, y, c, turn = face) => { const [px, pz] = at(across, back); add(k, geo, px, y, pz, c, turn); };
  put('stone', new THREE.TorusGeometry(0.75, 0.18, 6, 12, Math.PI), 0, -out - 0.04, 2.14, STONE2);
  for (const s of [-1, 1]) put('stone', box(0.24, 2.14, 0.24), s * 0.8, -out - 0.04, 1.07, STONE2);
  // windows high in the walls, with stone arches and buttresses on the finer setting
  for (const s of [-1, 1]) for (const k of [-0.28, 0.28]) {
    const wx = x + k * w, wz = z + s * (d / 2 + 0.02);
    add('plain', box(0.7, 1.2, 0.1), wx, h - 1.5, wz, 0x2a1d12);
    if (HD) {
      add('stone', box(0.16, 1.2, 0.2), wx - 0.42, h - 1.5, wz + s * 0.04, STONE2);
      add('stone', box(0.16, 1.2, 0.2), wx + 0.42, h - 1.5, wz + s * 0.04, STONE2);
      add('stone', box(0.96, 0.14, 0.24), wx, h - 2.16, wz + s * 0.04, STONE2);
    }
  }
  if (HD) {
    add('stone', box(w + 0.7, 0.26, d + 0.7), x, h - 0.18, z, STONE2);
    for (const s of [-1, 1]) for (const k of [-0.3, 0.3]) add('stone', box(0.55, h * 0.78, 0.4), x + s * (w / 2 + 0.12), h * 0.39, z + k * d, STONE2);
    for (let k = -w / 2 + 0.8; k < w / 2 - 0.5; k += 2.4) {
      add('stone', box(0.72, 0.34, 0.34), x + k, h + 0.42, z + d / 2 - 0.15, STONE2);
      add('stone', box(0.72, 0.34, 0.34), x + k, h + 0.42, z - d / 2 + 0.15, STONE2);
    }
  }
  const wide = (nx ? d : w) / 2 - T, deep = out - T;
  furnishing = true;
  for (const s of [-1, 1]) for (const k of [-0.35, 0.35]) {   // columns
    const [px, pz] = at(s * wide * 0.55, k * deep);
    add('marble', cyl(0.24, 0.3, h - 0.3, 10), px, (h - 0.3) / 2, pz, 0xe8dcc0);
    solid(px, pz, 0.6, 0.6, h - 0.3);
  }
  put('cloth', box(2, 0.02, deep * 1.3), 0, 0, 0.07, 0x8a2f22);
  for (const s of [-1, 1]) { put('gold', cyl(0.17, 0.07, 0.16, 10), s * 1.6, 0, h - 1.4, 0xc9a45c); put('lamp', ball(0.08, 8), s * 1.6, 0, h - 1.28, 0xffffff); }
  if (kind === 'church') {
    put('stone', box(1.8, 1, 0.8), 0, deep - 0.8, 0.5, 0xe8dcc0);
    put('gold', box(0.1, 1.1, 0.1), 0, deep - 0.8, 1.55, 0xd8b050);
    put('gold', box(0.6, 0.1, 0.1), 0, deep - 0.8, 1.8, 0xd8b050);
    for (const s of [-1, 1]) put('lamp', coneG(0.05, 0.16, 8), s * 0.6, deep - 0.8, 1.15, 0xffffff);
  } else if (kind === 'mosque') {
    put('stone', box(1.6, 2.6, 0.2), 0, deep - 0.1, 1.3, 0x2f6f6a);   // the prayer niche, facing south
    put('stone', new THREE.TorusGeometry(0.8, 0.14, 6, 12, Math.PI), 0, deep - 0.2, 2.6, 0xd8b050);
    for (let k = -2; k <= 2; k++) put('cloth', box(1, 0.02, deep * 1.3), k * 1.15, 0, 0.075 + (k & 1) * 0.004, k & 1 ? 0x2f5573 : 0x8a2f22);
    put('wood', box(0.9, 1.4, 1.4), wide - 1, deep - 1, 0.7, 0x6a4424);   // the pulpit
  } else if (kind === 'synagogue') {
    put('wood', box(1.6, 2.4, 0.5), 0, deep - 0.3, 1.2, 0x6a4424);   // the ark
    put('cloth', box(1.2, 1.7, 0.06), 0, deep - 0.6, 1.25, 0x2f4a7a);
    for (let k = -3; k <= 3; k++) { put('gold', cyl(0.025, 0.025, 0.4 + Math.abs(k) * 0.02, 6), 1.9 + k * 0.12, deep - 0.5, 1.2, 0xd8b050); put('lamp', ball(0.035, 6), 1.9 + k * 0.12, deep - 0.5, 1.45, 0xffffff); }
    put('gold', box(0.8, 0.05, 0.05), 1.9, deep - 0.5, 0.98, 0xd8b050);
    put('gold', cyl(0.04, 0.12, 0.9, 8), 1.9, deep - 0.5, 0.45, 0xd8b050);
    for (const s of [-1, 1]) put('wood', box(0.5, 0.45, deep), s * (wide - 0.35), 0, 0.23, 0x7a5030);
  } else {   // a lord's hall
    put('wood', box(3.2, 0.12, 1.2), 0, deep - 1.8, 0.85, 0x7a5030);
    for (const s of [-1, 1]) { put('wood', box(0.2, 0.8, 0.9), s * 1.4, deep - 1.8, 0.4, 0x5a3a1c); put('wood', box(3.2, 0.45, 0.4), 0, deep - 1.8 + s * 0.95, 0.23, 0x6a4424); }
    put('cloth', box(1.4, 2.4, 0.06), 0, deep - 0.05, h - 2.2, 0x7a2a2a);
  }
  furnishing = false;
  shells.push({ x, z, w, d, h, kind: 'stone', color, sides: [], way: { nx, nz, at: 0, out }, base: lift });
  mapShapes.big.push({ x, z, w, d, c: kind === 'hall' ? '#8a7a68' : '#9a8a78' });
  noteStruct('hall', x, z, w + 1.4, d + 1.4, 0, lift);
  lift = was;
}
function bellTower(x, z, h) { tower(x, z, 3.6, h, 0, STONE); cross(x, h + 1.4, z); }
function minaret(x, z, h) {
  add('stone', cyl(1.55, 1.7, 1.0, 12), x, 0.5, z, SAND);
  add('stone', cyl(1.2, 1.5, h, 12), x, h / 2, z, PALE);
  add('stone', cyl(1.34, 1.36, 0.2, 12), x, h * 0.45, z, SAND);
  add('stone', cyl(1.27, 1.29, 0.16, 12), x, h * 0.72, z, SAND);
  add('stone', cyl(1.9, 1.3, 0.6, 12), x, h, z, SAND);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add('stone', box(0.13, 0.55, 0.13), x + Math.sin(a) * 1.75, h + 0.55, z + Math.cos(a) * 1.75, PALE, a); }
  add('stone', torusG(1.75, 0.06, 5, 14).rotateX(Math.PI / 2), x, h + 0.85, z, SAND);
  add('stone', cyl(0.9, 0.9, 2, 12), x, h + 1.3, z, PALE);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; add('plain', box(0.26, 0.7, 0.07), x + Math.sin(a) * 0.92, h + 1.5, z + Math.cos(a) * 0.92, 0x2a1d12, a); }
  add('stone', cyl(1.04, 0.92, 0.2, 12), x, h + 2.25, z, SAND);
  dome('lead', x, h + 2.3, z, 1.1, 0x6f9a90);
  add('gold', cyl(0.04, 0.06, 0.5, 6), x, h + 3.6, z, 0xd8b050);
  add('gold', ball(0.16, 8), x, h + 3.85, z, 0xd8b050);
  solid(x, z, 2.6, 2.6, h);
}
// a church, mosque or synagogue with what stands outside it
function holyHouse(x, z, way, kind, w = 13, d = 15, h = 7) {
  const was = lift;
  lift = footBase(x, z, w + 8, d + 4, 0, 0.24);
  noteStruct('pray', x, z, w + 8, d + 4, 0, lift);
  (mapShapes.pray ||= []).push({ x, z, kind, way, w, d, h, base: lift });
  hall(x, z, w, d, h, way, kind);
  if (kind === 'church') { bellTower(x - w / 2 - 2.2, z, h + 5); dome('lead', x, h, z, Math.min(w, d) * 0.25, 0x8d97a0); }
  else if (kind === 'mosque') { minaret(x - w / 2 - 2, z, h + 7); dome('lead', x, h, z, Math.min(w, d) * 0.32, 0x6f9a90); }
  else dome('plaster', x, h, z, Math.min(w, d) * 0.22, 0xf0e2c2, 0.6);
  lift = was;
}

function well(x, z) {
  const was = lift;
  lift = footBase(x, z, 4.6, 4.2, 0, 0.2);
  noteStruct('well', x, z, 4.6, 4.2, 0, lift);
  // a paved apron, a ring of dressed stone with a timber frame, windlass, little roof, bucket and trough
  add('paving', cyl(3.1, 3.1, 0.08, 12), x, 0.04, z, 0xc9b48a);
  block('stone', x, z, 2.4, 0.9, 2.4, STONE);
  add('stone', box(2.7, 0.22, 2.7), x, 0.11, z, STONE2);                                   // low step
  add('stone', box(2.56, 0.16, 2.56), x, 0.92, z, STONE2);                                 // coping
  add('water', cyl(0.9, 0.9, 0.1, 14), x, 0.95, z, 0x3f7f86);
  for (const s of [-1.1, 1.1]) {
    add('wood', cyl(0.085, 0.1, 2.5, 6), x + s, 1.25, z, WOOD);
    add('wood', cyl(0.07, 0.07, 0.8, 5).rotateZ(s * 0.7), x + s * 0.78, 2.1, z, WOOD);    // knee braces
  }
  add('wood', box(2.7, 0.16, 0.16), x, 2.48, z, WOOD);                                    // top beam
  add('wood', box(2.4, 0.12, 0.12), x, 2.28, z + 0.42, WOOD);
  add('wood', box(2.4, 0.12, 0.12), x, 2.28, z - 0.42, WOOD);
  add('wood', cyl(0.1, 0.1, 2.05, 8).rotateZ(Math.PI / 2), x, 2.08, z, 0x6a4a2a);           // windlass drum
  add('cloth', cyl(0.115, 0.115, 0.8, 8).rotateZ(Math.PI / 2), x + 0.15, 2.08, z, 0xb8a070); // rope wound on the drum
  add('wood', cyl(0.035, 0.035, 0.42, 5).rotateX(Math.PI / 2), x + 1.16, 1.9, z + 0.2, 0x5a3a1c);   // crank
  add('wood', box(0.06, 0.06, 0.5), x + 1.16, 1.9, z + 0.42, 0x5a3a1c);
  add('cloth', cyl(0.022, 0.022, 1.55, 5), x + 0.05, 1.32, z, 0xb8a070);                     // rope down the shaft
  add('wood', cyl(0.14, 0.11, 0.3, 8), x + 0.05, 0.58, z, 0x7a5a32);                         // bucket
  add('wood', torusG(0.14, 0.025, 5, 10).rotateX(Math.PI / 2), x + 0.05, 0.73, z, 0x5a3a1c);
  add('stone', new THREE.TorusGeometry(0.75, 0.1, 5, 10, Math.PI), x, 0.95, z, 0x5a3a1c);    // bucket handle arc (iron rim)
  // a stone trough for the animals, standing beside the well
  add('stone', box(0.7, 0.42, 1.7), x - 1.75, 0.21, z + 0.3, STONE);
  add('stone', box(0.52, 0.12, 1.5), x - 1.75, 0.4, z + 0.3, 0x4a6a6a);
  add('water', box(0.44, 0.06, 1.4), x - 1.75, 0.44, z + 0.3, 0x3f7f86);
  // pitched little roof on the frame
  for (const s of [-1, 1]) add('wood', box(2.7, 0.08, 1.05).rotateX(s * 0.5), x, 2.98, z + s * 0.5, 0x8a6a44);
  add('wood', box(2.9, 0.1, 0.14), x, 3.22, z, 0x5a3a1c);
  add('cloth', box(0.12, 0.06, 2.4), x + 1.32, 2.52, z, 0x8a6a44);
  add('wood', box(0.1, 0.65, 0.1), x, 2.58, z, 0x5a3a1c);
  lift = was;
}
function ruins(x, z, r, n, columns = 0) {   // what is left of older work
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + srand(-0.1, 0.1), len = srand(3, 7), h = srand(0.6, 3.6);
    if (srand() < 0.2) continue;
    const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
    if (fromRoad(px, pz) < 8 || Terrain.wet(px, pz) || !dryFoot(px, pz, len, 1.2, a) || !clearOfRoads(px, pz, len, 1.2, a, 1.0)) continue;
    block('stone', px, pz, len, h, 1.2, DUSK, a);
  }
  for (let i = 0; i < columns; i++) {
    const px = x + srand(-r, r) * 0.6, pz = z + srand(-r, r) * 0.6, tall = srand(1.2, 4.5), was = lift;
    if (Terrain.wet(px, pz) || !dryFoot(px, pz, 1.2, 1.2, 0) || fromRoad(px, pz) < 6 || !clearOfRoads(px, pz, 1.4, 1.4, 0, 1.0)) continue;
    if (insideSolid(new THREE.Vector3(px, height(px, pz) + 0.6, pz), 1)) continue;
    lift = footBase(px, pz, 0.9, 0.9, 0, 0.16);
    add('marble', cyl(0.4, 0.45, tall, 10), px, tall / 2, pz, 0xe0d4b8);
    solid(px, pz, 0.9, 0.9, tall);
    lift = was;
  }
}
// a gatehouse where a road comes through the wall: two piers, a lintel, an arch and banners
function gateAt(px, pz, turn, color, crenel, tileAt = null) {
  const was = lift; lift = footBase(px, pz, 9.2, 2.6, turn, 0.24);
  const cs = Math.cos(turn), sn = Math.sin(turn);
  const put = (kind, geo, u, v, y, c) => add(kind, geo, px + cs * u + sn * v, y, pz - sn * u + cs * v, c, turn, tileAt);
  for (const s of [-1, 1]) {
    put('stone', box(1.3, 5.8, 2.3), s * 3.6, 0, 2.9, color);
    put('stone', box(1.6, 0.8, 2.6), s * 3.6, 0, 0.4, crenel);
    put('stone', box(1.5, 0.3, 2.5), s * 3.6, 0, 5.55, crenel);
    put('wood', cyl(0.05, 0.06, 1.6, 6), s * 3.6 + 0.55, 1.2, 6.6, 0x5a3a1c);
    put('cloth', box(0.9, 1.1, 0.08), s * 3.6, 1.2, 6.85, s > 0 ? 0x9a2f24 : 0x2f4a7a);
  }
  put('stone', box(8.6, 1.5, 2.3), 0, 0, 6.55, color);
  put('stone', box(8.9, 0.26, 2.5), 0, 0, 7.4, crenel);
  for (const u of [-2.8, 0, 2.8]) put('stone', box(1.0, 0.62, 2.3), u, 0, 7.85, crenel);
  put('stone', new THREE.TorusGeometry(2.55, 0.3, 5, 12, Math.PI), 0, 0, 3.25, crenel);
  lift = was;
}
const dryFoot = (cx, cz, w, d, ry = 0) => {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const ox = a * w / 2, oz = b * d / 2;
    if (Terrain.wet(cx + ox * c + oz * s, cz - ox * s + oz * c)) return false;
  }
  return true;
};
function townWall(x, z, r, color = STONE2, crenel = STONE) {
  const n = 18, gaps = [];
  // a water gate wherever a harbour's pier comes in from the west, or at Alexandria from the north
  const wet = (px, pz, pad) => Object.values(QUAY_SPOTS).some(q => Math.hypot(px - q.x, pz - q.z) < 16 + pad);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
    const ax = x + Math.sin(a) * r, az = z + Math.cos(a) * r, bx = x + Math.sin(b) * r, bz = z + Math.cos(b) * r;
    const len = Math.hypot(bx - ax, bz - az), turn = Math.atan2(az - bz, bx - ax), parts = 5;
    for (let k = 0; k < parts; k++) {   // left open wherever a road comes through
      const t = (k + 0.5) / parts, px = ax + (bx - ax) * t, pz = az + (bz - az) * t, was = lift;
      if (fromRoad(px, pz) < 7 || Terrain.wet(px, pz) || !dryFoot(px, pz, len / parts + 0.3, 1.8, turn) || wet(px, pz, 7) || !clearOfRoads(px, pz, len / parts + 0.34, 2.12, turn, 1.0)) {
        if (fromRoad(px, pz) < 7 && !Terrain.wet(px, pz) && !wet(px, pz, 7)) gaps.push([px, pz, turn]);
        continue;
      }
      lift = footBase(px, pz, len / parts + 0.34, 2.12, turn, 0.24);
      block('stone', px, pz, len / parts + 0.3, 5.5, 1.8, color, turn);
      add('stone', box(len / parts + 0.34, 0.85, 2.12), px, 0.43, pz, crenel, turn);
      add('stone', box(len / parts + 0.34, 0.24, 1.96), px, 4.9, pz, crenel, turn);
      if (HD) add('plain', box(len / parts > 4 ? 0.26 : 0.18, 0.85, 0.1), px - Math.sin(turn) * 0.92, 2.9, pz - Math.cos(turn) * 0.92, 0x231810, turn);
      merlons(px, pz, len / parts, turn, 5.5, 1.8, crenel);
      lift = was;
    }
    if (i % 2 === 0 && fromRoad(ax, az) > 9 && !Terrain.wet(ax, az) && dryFoot(ax, az, 4.9, 4.9) && !wet(ax, az, 9) && clearOfRoads(ax, az, 4.9, 4.9, 0, 1.0)) tower(ax, az, 4, 8, a, color);
  }
  const used = [];
  for (const [gx, gz, gt] of gaps) {
    if (used.some(([ux, uz]) => Math.hypot(ux - gx, uz - gz) < 9)) continue;
    used.push([gx, gz]);
    gateAt(gx, gz, gt, color, crenel, DECOR_TILE);
  }
}

// the ground of a town: packed earth, paving, a patterned plaza, the paved high street and a garden or two
function townTones(cName) {
  if (['frankish', 'coastal', 'cypriot', 'anatolian'].includes(cName)) return { earth: 0xbda988, pave: 0xd2bf96, plaza: 0xdcc9a2, road: 0xe2d0aa, dirt: 0xb09a78 };
  if (['egyptian', 'fatimid', 'alexandrian', 'nilevalley'].includes(cName)) return { earth: 0xc2ab7e, pave: 0xd4be92, plaza: 0xdec9a0, road: 0xe4d0a8, dirt: 0xb8a074 };
  if (['desert', 'hejazi', 'gulfi', 'nabataean', 'palmyrene', 'iraqi', 'abbasid', 'mesopotamian'].includes(cName)) return { earth: 0xcdb582, pave: 0xd8c296, plaza: 0xe2cda2, road: 0xe8d4aa, dirt: 0xc0a878 };
  return { earth: 0xc4ad82, pave: 0xd2bc92, plaza: 0xdcc8a0, road: 0xe4d0a8, dirt: 0xb8a078 };
}
function nearestRoad(x, z) {
  let best = null, bd = 1e9;
  for (let wi = 0; wi < HIGHWAYS.length; wi++) {
    const way = HIGHWAYS[wi];
    for (let i = 1; i < way.length; i++) {
      const [ax, az] = way[i - 1], dx = way[i][0] - ax, dz = way[i][1] - az, l2 = dx * dx + dz * dz;
      if (!l2) continue;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
      const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; const l = Math.sqrt(l2); best = { px, pz, dx: dx / l, dz: dz / l, d }; }
    }
  }
  return best;
}
function dressTownGround(x, z, r, cName) {
  const was = lift, h0 = height(x, z); lift = h0;
  const t = townTones(cName);
  // ground discs follow the lie of the land, so no slope pokes through the paving
  const disc = (kind, rad, yOff, color, segs = 24, rings = 2) => {
    const pos = [0, height(x, z) - h0 + yOff, 0], nor = [0, 1, 0], idx = [];
    for (let rg = 1; rg <= rings; rg++) {
      const rr = rad * rg / rings;
      for (let s = 0; s < segs; s++) {
        const a = s / segs * Math.PI * 2, lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
        pos.push(lx, height(x + lx, z + lz) - h0 + yOff, lz); nor.push(0, 1, 0);
      }
    }
    for (let s = 0; s < segs; s++) idx.push(0, 1 + (s + 1) % segs, 1 + s);
    for (let rg = 1; rg < rings; rg++) {
      const a0 = 1 + (rg - 1) * segs, b0 = 1 + rg * segs;
      for (let s = 0; s < segs; s++) {
        const s1 = (s + 1) % segs;
        idx.push(a0 + s, a0 + s1, b0 + s1, a0 + s, b0 + s1, b0 + s);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    add(kind, g, x, 0, z, color, 0, DECOR_TILE);
  };
  disc('earth', r * 1.02, 0.02, t.earth, 24, 9);
  disc('paving', r * 0.64, 0.035, t.pave, 20, 9);
  const pr = Math.min(17, r * 0.34);
  disc('paving', pr + 1.5, 0.05, t.dirt, 20, 4);
  disc('paving', pr, 0.065, t.plaza, 20, 5);
  disc('paving', pr * 0.56, 0.08, t.pave, 16, 3);
  disc('paving', pr * 0.24, 0.095, t.plaza, 12, 1);
  const road = nearestRoad(x, z);
  if (road && road.d < r * 0.45) {
    const len = Math.min(r * 1.9, 170), ry = Math.atan2(-road.dz, road.dx), steps = Math.max(4, Math.ceil(len / 6));
    const pos = [], nor = [], idx = [];
    for (let i = 0; i <= steps; i++) {
      const s = -len / 2 + len * i / steps, cx = road.px + road.dx * s, cz = road.pz + road.dz * s;
      for (const side of [-1, 1]) {
        const wx = cx - road.dz * side * 3.1, wz = cz + road.dx * side * 3.1;
        pos.push(wx, height(wx, wz) - h0 + 0.08, wz); nor.push(0, 1, 0);
      }
      if (i < steps) { const v = i * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    add('paving', g, 0, 0, 0, t.road, 0, DECOR_TILE);
    for (const side of [-1, 1]) {
      for (let s = -len / 2 + 2; s <= len / 2 - 2; s += 5.5) {
        const cx = road.px + road.dx * s - road.dz * side * 3.25, cz = road.pz + road.dz * s + road.dx * side * 3.25;
        const old = lift; lift = height(cx, cz);
        add('stone', box(4.8, 0.14, 0.32), cx, 0.06, cz, STONE2, ry, DECOR_TILE);
        lift = old;
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = hr(0, 6.283), rad = r * hr(0.42, 0.82), px = x + Math.sin(a) * rad, pz = z + Math.cos(a) * rad;
    if (Terrain.wet(px, pz)) continue;
    const old = lift; lift = height(px, pz);
    add('earth', new THREE.CircleGeometry(hr(2.4, 5.2), 8).rotateX(-Math.PI / 2), px, 0.028 + i * 0.001, pz, i % 2 ? t.dirt : t.earth, 0, DECOR_TILE);
    lift = old;
  }
  const beds = r >= 70 ? 2 : 1;
  for (let i = 0; i < beds; i++) {
    const a = hr(0, 6.283), rad = r * hr(0.5, 0.76), px = x + Math.sin(a) * rad, pz = z + Math.cos(a) * rad;
    const nearBig = mapShapes.big.some(b => Math.hypot(px - b.x, pz - b.z) < Math.hypot(b.w, b.d) / 2 + 3);
    if (fromRoad(px, pz) < 8 || Terrain.wet(px, pz) || inHouse(px, pz, 1.5) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.5, pz), 2.4) || nearBig) continue;
    const turn = hr(0, 1.57), cs = Math.cos(turn), sn = Math.sin(turn), old = lift; lift = height(px, pz);
    add('earth', box(4.4, 0.12, 2.9), px, 0.08, pz, 0x8a6a44, turn, DECOR_TILE);
    for (const [u, v, w, d] of [[0, 1.5, 4.8, 0.26], [0, -1.5, 4.8, 0.26], [2.27, 0, 0.26, 3.26], [-2.27, 0, 0.26, 3.26]]) {
      add('stone', box(w, 0.3, d), px + u * cs + v * sn, 0.16, pz - u * sn + v * cs, STONE2, turn, DECOR_TILE);
    }
    for (let k = 0; k < 4; k++) {
      const u = hr(-1.6, 1.6), v = hr(-0.9, 0.9), s = hr(0.28, 0.5);
      add('plain', pebble(s), px + u * cs + v * sn, 0.28 + s * 0.5, pz - u * sn + v * cs, [0x557a36, 0x6a8a3a, 0x48682c][k % 3], 0, DECOR_TILE);
    }
    lift = old;
  }
  lift = was;
}
// a ship lying at anchor, or with `small` below one, a fishing boat
function ship(x, z, turn, small = 1, y0 = SEA.level) {
  const tints = [[0xe8dcc0, 0x9a3b2c], [0xd9cdae, null], [0xcfc0a0, 0x2f4a7a]][Math.abs(Math.round(x + z)) % 3];
  for (const p of Shipyard.parts({ sail: tints[0], stripe: tints[1], cargo: small === 1, lod: true })) {
    if (small < 1 && p.role === 'sail') continue;
    if (small < 1) p.geo.scale(small, small, small);
    add(p.kind, p.geo, x, y0, z, p.color, turn);
  }
  solid(x, z, 4.2 * small, 15 * small, y0 + 6 * small, turn);
}
/* Every harbour has a pier you can walk out along, ships lying off, and a berth where your own boat waits.
   (x, z) is the shore, `way` the direction out over the water. `opts.size` 1, 2 or 3: a creek landing, a port or
   a great port, with a stone mole and a lantern tower at its head (size 3 gets two great breakwaters). */
const QUAYS = [];
function quay(name, x, z, way, river = false, opts = {}) {
  const [ux, uz] = way, was = lift, turn = Math.atan2(ux, uz), size = opts.size || 1;
  const n = size >= 3 ? 22 : size === 2 ? 17 : 13, width = size >= 3 ? 4.4 : size === 2 ? 3.4 : 3, half = width / 2 + 0.15;
  // the Nile runs at sea level; the Euphrates and Tigris lie in their carved beds at RIVER_Y
  const nile = river && Terrain.nileDist(x, z) < 90, riverWater = river && !nile;
  const waterY = riverWater ? RIVER_Y + 0.55 : SEA.level, y = waterY + 1.35;
  // meet the real shore at deck height: a submerged landing gets a longer walkway back to dry land,
  // and a landing on a high shore slides out along its axis until it sits at the water's edge
  const hAt = du => Terrain.sample(x + ux * (-10 + du), z + uz * (-10 + du));
  let shift = 0, extra = 0;
  if (riverWater) {
    for (let du = 0; du >= -300; du--) { const px = x + ux * (-10 + du), pz = z + uz * (-10 + du); if (hAt(du) >= y - 0.8 && Terrain.sample(px - ux * 2, pz - uz * 2) >= y - 0.9) { extra = -du; break; } }
  } else if (hAt(0) < y - 0.9) {
    for (let du = -1; du >= -260; du--) { const px = x + ux * (-10 + du), pz = z + uz * (-10 + du); if (hAt(du) >= y - 0.85 && hAt(du - 1.5) >= y - 1.15 && !Terrain.wet(px, pz)) { extra = -du; break; } }
  } else if (hAt(0) > y + 0.5) {
    for (let du = 1; du <= 70; du++) { if (hAt(du) <= y - 0.05 && hAt(du + 2.5) <= y - 0.2) { shift = du; break; } }
  }
  if (shift) { x += ux * shift; z += uz * shift; }
  const at = (u, v) => [x + ux * u - uz * v, z + uz * u + ux * v];
  const nExt = Math.ceil(extra / 2.2), uFirst = -10 - nExt * 2.2;
  lift = 0;
  // the planked walkway and its piles
  for (let k = 0; k < n + nExt; k++) {
    const [px, pz] = at(uFirst + k * 2.2, 0), yy = y - 0.15 + Math.sin(k * 1.3) * 0.035;
    add('wood', box(width, 0.3, 2.2), px, yy, pz, k % 3 === 0 ? 0x7a5c38 : 0x8a6a42, turn);
  }
  for (let k = 0; k < Math.ceil(n / 3); k++) for (const s of [-half, half]) {
    const [px, pz] = at(-8.6 + k * 6.6, s);
    if (px !== undefined) { add('wood', cyl(0.18, 0.18, 3.4, 6), px, waterY + 0.25, pz, 0x5a3a1c); solid(px, pz, 0.38, 0.38, y - 0.5); }
  }
  for (let k = 0; k < Math.ceil(nExt * 2.2 / 6.6); k++) for (const s of [-half, half]) {
    const [px, pz] = at(uFirst + 3.3 + k * 6.6, s);
    add('wood', cyl(0.18, 0.18, 3.4, 6), px, waterY + 0.25, pz, 0x5a3a1c); solid(px, pz, 0.38, 0.38, y - 0.5);
  }
  // mooring posts and rope coils along the edges
  const endU = -10 + n * 2.2 - 2.9, midU = (-10 + endU) / 2;
  for (let u = 0; u <= endU - 2; u += 6) for (const s of [-half, half]) {
    const [px, pz] = at(u, s);
    add('wood', cyl(0.13, 0.17, 0.9, 8), px, y + 0.25, pz, 0x4a3018);
    solid(px, pz, 0.32, 0.32, y + 0.75);
  }
  for (const [u, v] of [[2, half - 0.3], [endU - 4, -half + 0.3], [endU * 0.5, half - 0.3]]) {
    const [px, pz] = at(u, v);
    add('cloth', new THREE.TorusGeometry(0.28, 0.08, 6, 14).rotateX(Math.PI / 2), px, y + 0.12, pz, 0x9a8050);
    add('cloth', new THREE.TorusGeometry(0.2, 0.05, 5, 12).rotateX(Math.PI / 2), px + 0.04, y + 0.22, pz - 0.03, 0x8a7248);
  }
  // dressed kerb stones along both edges of the walkway, and rope loops on the bollards
  for (let k = 0; k < n; k += 2) for (const s of [-1, 1]) {
    const [px, pz] = at(-10 + k * 2.2 + 1.1, s * (width / 2 - 0.1));
    add('stone', box(1.4, 0.26, 0.3), px, y + 0.07, pz, k % 4 ? 0xb8a88a : 0xc4b494, turn);
  }
  for (let u = 0; u <= endU - 2; u += 6) for (const s of [-half, half]) {
    const [px, pz] = at(u, s);
    const side = s < 0 ? -1 : 1;
    add('cloth', torusG(0.2, 0.045, 5, 12).rotateX(Math.PI / 2), px, y + 0.36 + (Math.round(u / 6) % 2) * 0.1, pz, 0x9a8050);
    add('stone', box(0.28, 0.1, 0.5), px, y + 0.04, pz + side * 0.06, 0xaaa08c, turn);
  }
  // ladders down the side of the pier to the water
  for (const [lu, s] of [[endU * 0.32, -half - 0.12], [endU * 0.72, half + 0.12]]) {
    for (const w of [-0.24, 0.24]) {
      const [px, pz] = at(lu + w, s);
      add('wood', cyl(0.045, 0.05, 2.6, 6), px, y - 0.5, pz, 0x6a4a2c);
    }
    for (let r = 0; r < 6; r++) {
      const [px, pz] = at(lu, s);
      add('wood', box(0.5, 0.06, 0.07), px, y + 0.5 - r * 0.34, pz, 0x7a5a32, turn + Math.PI / 2);
    }
  }
  // cargo waiting on the quay by the shore end: crates, casks and jars
  for (const [cu, cv, kind] of [[-11.8, half + 1.0, 'crate'], [-12.4, half + 1.9, 'barrel'], [-11.3, -half - 1.1, 'crate'], [-12.0, -half - 1.9, 'jar'], [-13.4, half + 1.5, 'jar']]) {
    const [px, pz] = at(cu, cv);
    if (Terrain.wet(px, pz)) continue;
    const gy = Math.max(footBase(px, pz, 1, 1, 0, 0.06), height(px, pz) - 0.22);
    if (kind === 'crate') {
      add('wood', box(0.9, 0.8, 0.9), px, gy + 0.42, pz, 0x9a7a4a, turn + 0.2);
      add('wood', box(0.94, 0.14, 0.94), px, gy + 0.72, pz, 0x7a5a32, turn + 0.2);
    } else if (kind === 'barrel') {
      add('wood', cyl(0.34, 0.34, 0.9, 10), px, gy + 0.47, pz, 0x7a5a34);
      add('cloth', torusG(0.35, 0.025, 5, 12).rotateX(Math.PI / 2), px, gy + 0.32, pz, 0x3a3632);
      add('cloth', torusG(0.35, 0.025, 5, 12).rotateX(Math.PI / 2), px, gy + 0.62, pz, 0x3a3632);
    } else {
      add('plain', sphereG(0.26, 9, 7).scale(1, 1.3, 1), px, gy + 0.36, pz, 0xb0643a);
      add('plain', cyl(0.11, 0.09, 0.12, 8), px, gy + 0.72, pz, 0x9a5430);
    }
  }
  // a timber hoist on the pier for unloading cargo, with its rope and load swinging clear
  if (size >= 2) {
    const s = half + 0.35, [cpx, cpz] = at(midU, s), [jpx, jpz] = at(midU, s + 1.15), [hpx, hpz] = at(midU, half + 2.55);
    add('wood', cyl(0.14, 0.17, 3.6, 8), cpx, y + 1.65, cpz, 0x6a4a2c);
    const jib = box(2.8, 0.14, 0.14); jib.rotateZ(0.32);
    add('wood', jib, jpx, y + 3.4, jpz, 0x7a5a32, turn);
    add('wood', box(0.12, 1.2, 0.12).rotateZ(0.7), cpx, y + 2.8, cpz, 0x5a3a1c, turn);
    add('wood', cyl(0.2, 0.2, 0.18, 10), hpx, y + 3.86, hpz, 0x4a3018, turn);
    add('cloth', cyl(0.022, 0.022, 2.9, 5), hpx, y + 2.35, hpz, 0xb8a070);
    add('wood', box(0.62, 0.5, 0.62), hpx, y + 0.78, hpz, 0x8a6a42, turn + 0.3);
    add('cloth', box(0.66, 0.08, 0.1), hpx, y + 1.06, hpz, 0x5a3a1c, turn + 0.3);
  }
  // lamps up the pier
  for (let k = 0; k < Math.floor(n / 5); k++) {
    const [px, pz] = at(-6 + k * 11, -half + 0.25);
    add('wood', cyl(0.07, 0.09, 2.4, 6), px, y + 1.2, pz, 0x4a3018);
    add('lamp', ball(0.13, 8), px, y + 2.5, pz, 0xffc060);
    solid(px, pz, 0.22, 0.22, y + 2.4);
  }
  const [mx, mz] = at((uFirst - 1.1 + endU + 1.1) / 2, 0);
  PLATFORMS.push({ x: mx, z: mz, a: turn, hx: width / 2, hz: (endU - uFirst + 2.2) / 2, y });
  // a river dock may stand above a low bank: wooden steps take you down to the wharf
  if (riverWater) {
    const [rx0, rz0] = at(uFirst, 0), gh = Terrain.sample(rx0, rz0);
    if (y - gh > 1.2) {
      const steps = 8, run = 10, uBase = uFirst - 1.1, depth = run / steps + 0.08;
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps, u = uBase - t * run, yy = y + (gh - y) * t, [px, pz] = at(u, 0);
        PLATFORMS.push({ x: px, z: pz, a: turn, hx: width / 2 + 0.35, hz: depth / 2, y: yy });
        add('wood', box(width + 0.7, 0.2, depth), px, yy - 0.1, pz, k % 2 ? 0x8a6a42 : 0x7a5c38, turn);
        for (const s of [-1, 1]) { const [qx, qz] = at(u, s * (width / 2 + 0.3)); add('wood', cyl(0.1, 0.1, 1.5, 6), qx, yy + 0.55, qz, 0x5a3a1c); }
      }
      for (const s of [-1, 1]) { const [px, pz] = at(uBase - run - 0.2, s * (width / 2 + 0.3)); add('wood', cyl(0.11, 0.13, 2.2, 6), px, gh + 0.9, pz, 0x4a3018); }
    }
  }
  // ships lying off, and fishing boats by the pier
  const fleet = river ? [[14, -34, 0.1], [28, 24, -0.4], [40, -20, 0.3]]
    : size >= 3 ? [[36, 28, 0.4], [46, -24, -0.9], [18, -48, 0.15], [64, 6, 0.7], [72, -70, -0.3], [88, -34, 0.2], [56, 74, -0.5]]
    : size === 2 ? [[36, 28, 0.4], [46, -24, -0.9], [18, -48, 0.15], [62, -8, 0.5]]
    : [[36, 28, 0.4], [46, -24, -0.9], [18, -48, 0.15]];
  const shipIfWet = (u, v, ang, sz) => { const [px, pz] = at(u, v); if (Terrain.wet(px, pz)) ship(px, pz, ang, sz, waterY); };
  for (const [u, v, spin] of fleet) shipIfWet(u, v, turn + Math.PI / 2 + spin);
  if (!river) {
    shipIfWet(8, half + 4.4, turn + 0.2, 0.36);
    shipIfWet(22, -half - 4.8, turn - 0.3, 0.34);
  }
  if (river) {
    shipIfWet(6, half + 4.2, turn + 0.2, 0.36);
    shipIfWet(20, -half - 4.6, turn - 0.3, 0.34);
  }
  // a stone mole for a port, or two great breakwaters for a great port, with lantern towers at their heads
  if (!river && size >= 2) {
    for (const side of size >= 3 ? [-1, 1] : [1]) {
      const vOff = (size >= 3 ? (side > 0 ? 25 : 31) : 22) * side;
      const [m0x, m0z] = at(-6, vOff), [m1x, m1z] = at(endU - 2, vOff + (size >= 3 ? side * 6 : 0));
      const len = Math.hypot(m1x - m0x, m1z - m0z), ang = Math.atan2(-(m1z - m0z), m1x - m0x), blocks = Math.ceil(len / 3.2);
      for (let k = 0; k < blocks; k++) {
        const t = (k + 0.5) / blocks, px = m0x + (m1x - m0x) * t, pz = m0z + (m1z - m0z) * t;
        if (!Terrain.wet(px, pz)) continue;
        add('stone', box(3.6, 2.4 + (k % 3 === 0 ? 0.4 : 0), 3.2), px, waterY + 0.7, pz, k & 1 ? 0xb8a88a : 0xc4b494, ang);
        solid(px, pz, 3.6, 3.2, waterY + 2.6, ang);
        if (k % 2 === 0) add('stone', box(1.4, 0.7, 2.2), px, waterY + 2.1, pz, 0xa89878, ang);
      }
      if (Terrain.wet(m1x, m1z)) {
        add('stone', cyl(2.2, 2.7, 6.5, 12), m1x, waterY + 3.0, m1z, 0xd8c49a);
        add('stone', cyl(2.8, 2.8, 0.5, 12), m1x, waterY + 6.5, m1z, STONE2);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add('stone', box(0.28, 1.7, 0.28), m1x + Math.sin(a) * 1.8, waterY + 7.6, m1z + Math.cos(a) * 1.8, STONE); }
        dome('lead', m1x, waterY + 8.5, m1z, 1.9, 0x6f9a90, 1.1);
        solid(m1x, m1z, 4.8, 4.8, waterY + 8.2);
        add('lamp', ball(0.6, 10), m1x, waterY + 7.5, m1z, 0xffc060);
        add('wood', cyl(0.06, 0.06, 2.4, 6), m1x, waterY + 10.4, m1z, 0x5a3a1c);
        add('cloth', box(1.6, 1.0, 0.05), m1x + 0.85, waterY + 10.9, m1z, size >= 3 ? 0xb02a20 : 0x2f4a7a);
      }
    }
  }
  const q = { name, end: at(endU, 0), berth: at(endU + 4.5, river ? 3 : 4.5), turn: turn + Math.PI / 2, root: at(uFirst, 0), size, great: size >= 3, river, town: opts.town || name, water: waterY, deck: y };
  QUAYS.push(q);
  if (opts.note) LANDMARKS.push({ name: `${name} harbour`, at: at(midU, 0), r: 28, note: opts.note, town: true });
  lift = was;
  return q;
}
const harbour = (name, z, opts = {}) => quay(name, SEA.edge(z), z, [-1, 0], false, opts);
const quaySpot = (name, opts = {}) => { const q = QUAY_SPOTS[name]; return quay(name, q.x, q.z, [q.ux, q.uz], q.river, { ...opts, size: opts.size || q.size }); };
function fort(x, z) {   // a castle: curtain walls, towers, a gate to the south and the lord's hall within
  const W = 44, D = 38, was = lift;
  const sp = roadFreeSpot(x, z, W + 8, D + 8, 2.0, 90);
  if (sp) { x = sp[0]; z = sp[1]; }
  lift = footBase(x, z, W + 1.0, D + 1.0, 0, 0.24);
  noteStruct('fort', x, z, W + 1.0, D + 1.0, 0, lift);
  const wall = (px, pz, w, d, along = w > d) => {
    block('stone', px, pz, w, 8, d, STONE2);
    add('stone', along ? box(w + 0.1, 1.0, d + 0.35) : box(w + 0.35, 1.0, d + 0.1), px, 0.5, pz, STONE);            // plinth
    add('stone', along ? box(w + 0.1, 0.26, d + 0.3) : box(w + 0.3, 0.26, d + 0.1), px, 7.15, pz, STONE);              // string course
    if (HD) for (let k = -Math.floor((along ? w : d) / 2) + 2.5; k < (along ? w : d) / 2 - 1.5; k += 5) {
      for (const s of [-1, 1]) {
        add('plain', box(along ? 0.26 : 0.1, 0.95, along ? 0.1 : 0.26), px + (along ? k : s * (d / 2 + 0.02)), 4.4, pz + (along ? s * (d / 2 + 0.02) : k), 0x231810);
        add('stone', box(along ? 0.5 : 0.18, 0.12, along ? 0.18 : 0.5), px + (along ? k : s * (d / 2 + 0.04)), 3.9, pz + (along ? s * (d / 2 + 0.04) : k), STONE);
      }
    }
    merlons(px, pz, Math.max(w, d), along ? 0 : Math.PI / 2, 8, Math.min(w, d), STONE);
  };
  wall(x, z - D / 2, W, 2); wall(x - W / 2, z, 2, D, false); wall(x + W / 2, z, 2, D, false);
  wall(x - 13, z + D / 2, 18, 2); wall(x + 13, z + D / 2, 18, 2);
  // the gatehouse: a great arch between the twin towers, with doors folded open and a portcullis
  add('stone', box(10.6, 2.4, 2.9), x, 6.8, z + D / 2, STONE2);
  add('stone', box(11.4, 0.32, 3.4), x, 5.55, z + D / 2, STONE2);
  for (let k = -4.4; k <= 4.5; k += 1.1) for (const s of [-1, 1]) add('stone', box(0.32, 0.46, 0.42), x + k, 5.4, z + D / 2 + s * 1.46, STONE2);
  merlons(x, z + D / 2, 10.6, 0, 8.0, 2.9, STONE);
  add('stone', new THREE.TorusGeometry(2.2, 0.4, 6, 16, Math.PI), x, 2.9, z + D / 2 + 0.05, STONE2);
  for (let k = 0; k < 7; k++) { const th = Math.PI * (k + 0.5) / 7, vg = box(0.32, 0.42, 0.48); vg.rotateZ(th - Math.PI / 2); add('stone', vg, x + Math.cos(th) * 2.62, 2.9 + Math.sin(th) * 2.62, z + D / 2 + 0.08, STONE); }
  for (const s of [-1, 1]) {
    add('wood', box(0.24, 4.0, 2.0), x + s * 2.4, 2.05, z + D / 2 - 0.3, 0x5a3a1c, Math.PI / 2);
    for (const y of [1.1, 2.9]) { add('plain', box(0.28, 0.16, 2.04), x + s * 2.4, y, z + D / 2 - 0.3, 0x2e2c2a, Math.PI / 2); for (const off of [-0.65, 0.65]) add('plain', new THREE.SphereGeometry(0.055, 5, 4), x + s * 2.4, y, z + D / 2 - 0.3 + off, 0x8a8680); }
  }
  for (let k = 0; k < 6; k++) add('plain', box(0.12, 0.8, 0.12), x - 1.0 + k * 0.4, 5.0, z + D / 2 + 0.1, 0x3a3632);
  for (const s of [-1, 1]) {   // burning braziers flanking the gate
    add('stone', cyl(0.26, 0.2, 0.9, 8), x + s * 3.3, 0.45, z + D / 2 + 1.9, STONE);
    add('gold', cyl(0.36, 0.2, 0.26, 8), x + s * 3.3, 1.0, z + D / 2 + 1.9, 0x8a6a3a);
    add('lamp', ball(0.2, 8), x + s * 3.3, 1.1, z + D / 2 + 1.9, 0xffa030);
  }
  for (const [cx, cz] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [-5, D / 2], [5, D / 2]]) tower(x + cx, z + cz, 5.5, 12);
  // banners on the towers
  for (const [cx, cz, col] of [[-W / 2, -D / 2, 0x9a2f24], [W / 2, -D / 2, 0x2f4a7a], [-5, D / 2, 0x9a2f24], [5, D / 2, 0x2f4a7a]]) {
    add('wood', cyl(0.06, 0.07, 3.0, 6), x + cx, 13.3, z + cz, 0x5a3a1c);
    add('cloth', box(0.08, 1.2, 1.5), x + cx + 0.77, 14.1, z + cz, col);
    add('gold', box(0.09, 0.26, 1.1), x + cx + 0.77, 13.85, z + cz, 0xe0c060);
  }
  hall(x, z - 7, 18, 13, 8, [0, 1], 'hall', 0xcdb08a);
  for (const s of [-1, 1]) merlons(x, z - 7 + s * 6.4, 18, 0, 8.2, 0.6, STONE);
  well(x + 12, z + 7);
  lift = was;
}

/* A town: a square where the road runs through, its house of prayer, stalls, houses round about and perhaps a wall. */
const MORE_MARK_TOWNS = new Set(['Hajr', 'Hofuf', 'Sanaa', 'Saada', 'Najran', 'Zabid', 'Marib', 'Shibam', 'Nizwa', 'Antioch', 'Edessa', 'Harran', 'Qaryatayn', 'Mosul', 'Tikrit', 'Wasit', 'Ana', 'Nisibis', 'Amida', 'Tabriz', 'Ganja', 'Tbilisi', 'Dvin', 'Hamadan', 'Isfahan', 'Rayy', 'Shiraz', 'Yazd', 'Kerman', 'Ahvaz', 'Nishapur', 'Ankara', 'Erzurum', 'Malatya', 'Adana', 'Fayyum', 'Dongola', 'Soba', 'Barqa', 'Aksum']);
function town(spec) {
  const [x, z, r] = SITES[spec.site];
  const cName = spec.culture || 'levantine', culture = cultureOf(cName);
  lift = height(x, z);
  const taken = [];   // ground spoken for: [x, z, half width, half depth]
  const clearOf = (px, pz, pad) => !taken.some(([tx, tz, hw, hd]) => Math.abs(px - tx) < hw + pad && Math.abs(pz - tz) < hd + pad);
  // room for the great buildings first, on whichever side of the square lies furthest from the road
  const off = Math.min(23, r * 0.46);
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [x + sx * off, z + sz * off, -sz])
    .sort((a, b) => fromRoad(b[0], b[1]) - fromRoad(a[0], a[1]));
  (spec.pray || []).forEach((kind, i) => {
    const [cx0, cz0] = corners[i], pw = spec.great && !i ? 18 : 13, pd = spec.great && !i ? 17 : 14;
    const tries = [[cx0, cz0]];
    for (let out = 18; out <= r - 14; out += 7) for (let j = 0; j < 16; j++) {
      const a = (j + i * 4) * Math.PI / 8;
      tries.push([Math.round(x + Math.sin(a) * out), Math.round(z + Math.cos(a) * out)]);
    }
    let spot = null;
    for (const [px, pz] of tries) {
      if (Math.hypot(px - x, pz - z) + Math.hypot(pw / 2 + 3, pd / 2 + 2) > r - (spec.walled ? 6 : 9)) continue;
      if (Terrain.wet(px, pz) || !clearOfRoads(px, pz, pw + 10, pd + 9, 0, 1.4)) continue;
      if (taken.some(([tx, tz, tw, td]) => Math.abs(px - tx) < tw + pw / 2 + 4 && Math.abs(pz - tz) < td + pd / 2 + 2)) continue;
      let wet = false;
      for (let a = -1; a <= 1 && !wet; a++) for (let b = -1; b <= 1 && !wet; b++) {
        if (Math.hypot(a * (pw / 2 + 4), b * (pd / 2 + 2)) < 2.2) continue;   // the corners of the bounding box are rounded
        if (Terrain.wet(px + a * (pw / 2 + 4), pz + b * (pd / 2 + 2))) wet = true;
      }
      if (!wet) { spot = [px, pz]; break; }
    }
    if (!spot) return;
    const [px, pz] = spot, toward = pz < z ? 1 : -1;
    holyHouse(px, pz, Math.abs(px - x) > Math.abs(pz - z) ? [px < x ? 1 : -1, 0] : [0, toward], kind, pw, pd, spec.great && !i ? 9 : 7);
    taken.push([px, pz, pw / 2 + 4, pd / 2 + 2]);
  });
  const square = corners[(spec.pray || []).length] || corners[3];
  const wellTries = [[x + Math.sign(square[0] - x) * 9, z + Math.sign(square[1] - z) * 9], [x + 9, z + 9], [x - 9, z + 9], [x + 9, z - 9], [x - 9, z - 9]];
  const wellOk = (wx, wz) => !Terrain.wet(wx, wz) && clearOfRoads(wx, wz, 8, 8, 0, 1.3) && clearOf(wx, wz, 4.2)
    && !insideSolid(new THREE.Vector3(wx, height(wx, wz) + 0.5, wz), 1);
  let water = null;
  for (const [wx, wz] of wellTries) if (wellOk(wx, wz)) { water = [wx, wz]; break; }
  if (!water) {
    outer: for (let out = 12; out <= Math.min(r - 8, 46); out += 4) for (let j = 0; j < 16; j++) {
      const a = j * Math.PI / 8 + out * 0.13, wx = Math.round(x + Math.sin(a) * out), wz = Math.round(z + Math.cos(a) * out);
      if (wellOk(wx, wz)) { water = [wx, wz]; break outer; }
    }
  }
  if (!water) water = roadFreeSpot(x, z, 8, 8, 1.4, Math.max(20, r - 8), 0, 1);
  if (water) {
    well(...water);
    taken.push([...water, 2.8, 2.8]);
  }
  // the town's own landmarks: try the place asked for, then turn them about the town until each one fits
  for (const m of spec.marks || []) {
    const hw = m.hw || 10, hd = m.hd || 10, fw = hw * 2, fd = hd * 2;
    const r6 = MORE_MARK_TOWNS.has(spec.name);
    const tries = [[m.dx, m.dz], [-m.dz, m.dx], [-m.dx, -m.dz], [m.dz, -m.dx], [-m.dx, m.dz], [m.dx, -m.dz],
      [0, r * 0.58], [0, -r * 0.58], [r * 0.56, 0], [-r * 0.56, 0], [r * 0.4, r * 0.4], [-r * 0.4, r * 0.4], [r * 0.4, -r * 0.4], [-r * 0.4, -r * 0.4]];
    if (r6) {
      const outer = Math.max(18, r + 4 - Math.hypot(hw, hd));
      for (let out = Math.max(16, r * 0.3); out <= outer; out += 4) for (let j = 0; j < 24; j++) {
        const a = j * Math.PI / 12 + out * 0.11;
        tries.push([Math.round(Math.sin(a) * out), Math.round(Math.cos(a) * out)]);
      }
    }
    const box = Math.max(fw, fd);
    const fits = (dx, dz, tight = false) => {
      const px = Math.round(x + dx), pz = Math.round(z + dz);
      if (Math.hypot(dx, dz) + Math.hypot(hw, hd) > r + (tight ? 12 : 4)) return null;
      let bad = fromRoad(px, pz) < 4;
      for (let i = -1; i <= 1 && !bad; i++) for (let k = -1; k <= 1 && !bad; k++) {
        const qx = px + i * hw * 0.8, qz = pz + k * hd * 0.8;
        if (Terrain.wet(qx, qz) || fromRoad(qx, qz) < 3) bad = true;
      }
      if (!bad && !dryFoot(px, pz, box, box, 0)) bad = true;
      if (!bad && !clearOfRoads(px, pz, r6 ? fw : box, r6 ? fd : box, 0, 1.3)) bad = true;
      const tk = tight ? 2 : 0;
      if (!bad && taken.some(([tx, tz, tw, td]) => Math.abs(px - tx) < hw - tk + tw + 1 && Math.abs(pz - tz) < hd - tk + td + 1)) bad = true;
      return bad ? null : [px, pz];
    };
    let ok = null;
    for (const [dx, dz] of tries) { const p = fits(dx, dz); if (p) { ok = p; break; } }
    if (!ok && r6) {
      const outer = Math.max(18, r + 4 - Math.hypot(hw, hd));
      outer: for (let out = Math.max(16, r * 0.3); out <= outer; out += 3) for (let j = 0; j < 72; j++) {
        const a = j * Math.PI / 36 + out * 0.07;
        const p = fits(Math.round(Math.sin(a) * out), Math.round(Math.cos(a) * out));
        if (p) { ok = p; break outer; }
      }
      if (!ok) {
        const outer2 = Math.max(18, r + 12 - Math.hypot(hw, hd));
        outer2: for (let out = Math.max(14, r * 0.25); out <= outer2; out += 1) for (let j = 0; j < 144; j++) {
          const a = j * Math.PI / 72 + out * 0.05;
          const p = fits(Math.round(Math.sin(a) * out), Math.round(Math.cos(a) * out), true);
          if (p) { ok = p; break outer2; }
        }
      }
    }
    if (!ok) continue;
    const [px, pz] = ok, was = lift;
    lift = footBase(px, pz, box, box, 0, 0.24);
    noteStruct('mark: ' + m.name, px, pz, box, box, 0, lift);
    m.build(px, pz, { x, z, r, culture });
    lift = was;
    LANDMARKS.push({ name: m.name, at: [px, pz], r: m.r || 14, note: m.note, town: true });
    taken.push([px, pz, hw + 1, hd + 1]);
  }
  for (let i = 0; i < (spec.stalls || 0); i++) {
    const spots = [[x + (i % 2 ? 9 : -9), z - 12 + Math.floor(i / 2) * 6]];
    for (let out = 13; out <= Math.min(r - 8, 34); out += 7) for (let j = 0; j < 12; j++) {
      const a = (j + i * 2) * Math.PI / 6;
      spots.push([Math.round(x + Math.sin(a) * out), Math.round(z + Math.cos(a) * out)]);
    }
    for (const [px, pz] of spots) {
      if (Math.hypot(px - x, pz - z) > r - (spec.walled ? 7 : 6)) continue;
      if (fromRoad(px, pz) <= 3 || !clearOfRoads(px, pz, 2.2, 3.6, 0, 1.4) || Terrain.wet(px, pz) || !clearOf(px, pz, 2.2)) continue;
      if (insideSolid(new THREE.Vector3(px, height(px, pz) + 0.5, pz), 1.6) || inHouse(px, pz, 1.2)) continue;
      stall(px, pz, i % 2 ? -1 : 1, culture.stall[i % culture.stall.length]);
      taken.push([px, pz, 2.6, 2.6]);
      break;
    }
  }
  // shops and rooms to let come next, facing into the town
  const free = (px, pz, hw, hd, fx, fz) => {
    if (Math.hypot(px - x, pz - z) + Math.hypot(hw, hd) > r - (spec.walled ? 6 : 1)) return false;
    if (!clearOfRoads(px, pz, hw * 2 + 0.6, hd * 2 + 0.6, 0, 1.5)) return false;
    // nothing already standing on the doorstep, or in the way up to it
    if (insideSolid(new THREE.Vector3(fx, height(fx, fz) + 0.5, fz), 1) || inHouse(fx, fz, 1)) return false;
    if (!clearOf(px, pz, Math.max(hw, hd) + 1) || !clearOf(fx, fz, 1)) return false;
    for (const i of [-1, 0, 1]) for (const k of [-1, 0, 1]) {
      const qx = px + i * hw, qz = pz + k * hd;
      if (fromRoad(qx, qz) < 4.5 || Terrain.wet(qx, qz)) return false;
    }
    return true;
  };
  const lay = (across, deep, build) => {
    const at = plot(x, z, 14, r, across, deep, free);
    if (!at) return;
    build(at);
    taken.push([at.x, at.z, at.hw + 0.5, at.hd + 0.5], [at.front[0], at.front[1], 1.6, 1.6]);
  };
  for (let i = 0; i < (spec.blocks || 1); i++) lay(15, 7, at => apartmentBlock(at.x, at.z, at.way, spec.name));
  for (const kind of spec.shops || ['provisions']) lay(7, 6, at => shopRoom(at.x, at.z, at.way, kind, spec.name));
  // houses, in rows with lanes between them
  let built = 0;
  const spots = [];
  for (let gx = -r; gx <= r; gx += 11) for (let gz = -r; gz <= r; gz += 11) spots.push([x + gx + srand(-1, 1), z + gz + srand(-1, 1)]);
  spots.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z));
  for (const [px, pz] of spots) {
    if (built >= spec.houses) break;
    const out = Math.hypot(px - x, pz - z), w = srand(5.2, 7.2), dp = srand(5.2, 7.2);
    if (out < 17 || out > r - 8 || fromRoad(px, pz) < 9 || !clearOfRoads(px, pz, w, dp, 0, 1.5) || !clearOf(px, pz, 4.5) || Terrain.wet(px, pz) || !dryFoot(px, pz, w, dp) || srand() < 0.12) continue;
    house(px, pz, w, dp, culture.house);
    built++;
  }
  if (spec.walled) townWall(x, z, r - 2, culture.wall[0], culture.wall[1]);
  for (let i = 0; i < (spec.trees || 14); i++) {
    const a = srand(0, 6.3), out = srand(r * 0.62, r + 26), px = x + Math.sin(a) * out, pz = z + Math.cos(a) * out;
    if (fromRoad(px, pz) < 6 || !clearOfRoads(px, pz, 3.2, 3.2, 0, 0.8) || !clearOf(px, pz, 3) || inHouse(px, pz, 1.5) || Terrain.wet(px, pz)) continue;
    spec.palms ? palm(px, pz) : olive(px, pz);
  }
  dressTownGround(x, z, r, cName);
  if (spec.after) { lift = footBase(x, z, 0, 0, 0, 0.22); spec.after(x, z, r, culture); }
  lift = 0;
  LANDMARKS.push({ name: spec.name, at: [x, z], r: r * 0.8, note: spec.note, town: true, culture: culture.label });
  TOWNS.push({ name: spec.name, x, z, r, people: spec.people ?? 7, faiths: spec.faiths, camels: spec.camels || 0, culture: cName, label: culture.label, great: !!spec.great, remote: buildingFar });
  lift = 0;
}

// a lone holy place or ruin, away from any town
function shrine(name, x, z, r, note, build, people = 2, faiths) {
  lift = footBase(x, z, 0, 0, 0, 0.22);
  build();
  LANDMARKS.push({ name, at: [x, z], r, note });
  TOWNS.push({ name, x, z, r, people, faiths, camels: 0, small: true, remote: buildingFar });
  lift = 0;
}

// Jerusalem is crowded: look about for open ground among what already stands
function cityPlots() {
  const clearGround = (px, pz) => !inHouse(px, pz, 1) && !insideSolid(new THREE.Vector3(px, height(px, pz) + 0.5, pz), 1)
    && !(px > 18 && px < 82 && pz > -36 && pz < 50)   // keep the Haram court and the Dome clear
    && !STREETS.some(s => segDist(px, pz, s.from, s.to) < s.w / 2 + 0.5) && !ROADS.some(([a, b, w]) => segDist(px, pz, a, b) < w / 2 + 0.5)
    && !LANDMARKS.some(l => Math.hypot(px - l.at[0], pz - l.at[1]) < 6);
  const free = (px, pz, hw, hd, fx, fz) => {
    for (let i = -hw - 1; i <= hw + 1; i += 1.5) for (let k = -hd - 1; k <= hd + 1; k += 1.5) if (!clearGround(px + i, pz + k)) return false;
    return clearGround(fx, fz) && !shells.some(s => Math.abs(px - s.x) < s.w / 2 + hw + 1 && Math.abs(pz - s.z) < s.d / 2 + hd + 1);
  };
  const lay = (cx, cz, across, deep, build) => { const at = plot(cx, cz, 4, 130, across, deep, free); if (at) build(at); };
  lay(-95, -30, 15, 7, at => apartmentBlock(at.x, at.z, at.way, 'Jerusalem'));
  lay(-60, 45, 15, 7, at => apartmentBlock(at.x, at.z, at.way, 'Jerusalem'));
  lay(-30, -20, 7, 6, at => shopRoom(at.x, at.z, at.way, 'clothier', 'Jerusalem'));
  lay(-70, -5, 7, 6, at => shopRoom(at.x, at.z, at.way, 'provisions', 'Jerusalem'));
}

function buildTowns() {
  cityPlots();
  for (const [x, z] of BANDIT_CAMPS) camp(x, z, 0x3a2a22, 5);
  town({ site: 'jaffa', culture: 'coastal', shops: ['provisions', 'clothier', 'smith'], name: 'Jaffa', walled: true, pray: [], houses: 24, stalls: 6, people: 12, palms: true, camels: 2,
    marks: [
      M.church('Church of St Peter', 'Built over the house of Simon the Tanner, where Peter stayed. Pilgrims give thanks here for a safe landing.', -28, 24, [0, 1], { w: 12, d: 16, h: 8, tile: 0xa04c34, tower: 8 }),
      M.keep('Jaffa Citadel', 'The garrison tower watching the harbour and the coast road.', 24, -26, 9, 19, 0xcdb488, 0xb02a20),
      M.serai('Khan of the pilgrims', 'A walled court where pilgrims and their beasts rest after the sea crossing.', 6, 36, [0, -1], 0xdfcda6, 0x2f6f8f),
      M.fish('Fish market', 'The catch of the night, sold at dawn beside the harbour steps.', 34, 10, 0x2f5573),
    ],
    note: 'The port of Jerusalem, where pilgrims come ashore. Its wall climbs from the sea, and the church of St Peter looks down on the anchorage.' });
  quaySpot('Jaffa', { size: 2, note: 'The harbour of Jaffa: a stone mole, a lantern tower and ships for Egypt and Acre.' });
  shipyardYard('Jaffa', QUAYS[QUAYS.length - 1], 1);
  town({ site: 'acre', culture: 'frankish', shops: ['provisions', 'smith', 'armourer', 'clothier'], name: 'Acre', walled: true, great: true, pray: ['mosque', 'synagogue'], houses: 28, stalls: 8, people: 16, palms: true, camels: 2,
    marks: [
      M.church('Cathedral of the Holy Cross', 'The cathedral of the Crusader kingdom, where the kings of Jerusalem were crowned.', -28, -22, [0, 1], { w: 15, d: 22, h: 10, tower: 9 }),
      M.church('Church of St Andrew', 'A small Crusader church of the merchants’ quarter, its stones marked by masons.', 34, 14, [-1, 0], { w: 10, d: 14, h: 7, tile: 0x9a4a34, tower: 6, side: -1 }),
      M.keep('Templar fortress', 'The stronghold of the Knights Templar, beside the harbour.', -30, 22, 11, 22, 0xd4c09a, 0xb02a20),
      M.fondaco('Fondaco of Genoa', 'Warehouses and lodgings of the Genoese, under the cross of St George.', 12, -34, [0, 1], 0xd9c49a, 0xf0ece0),
      M.fondaco('Fondaco of Venice', 'The Venetian quarter, with its own ovens, baths and church.', 38, -18, [-1, 0], 0xe6d6b4, 0x9b2c22),
      M.serai('Khan al-Franj', 'A great khan where the caravans from Damascus unload beside the harbour.', -8, 40, [0, -1], 0xdfcda6, 0x2f7a3a),
    ],
    note: 'The great port of the Kingdom, loud with merchants of every tongue: Franks, Syrian Christians, Muslims, Jews, Genoese and Venetians.' });
  quaySpot('Acre', { size: 3, note: 'The great harbour of Acre: two long breakwaters with lantern towers, a fleet at anchor and shipwrights on the shore.' });
  shipyardYard('Acre', QUAYS[QUAYS.length - 1], 1);
  town({ site: 'lydda', culture: 'levantine', shops: ['provisions', 'clothier'], name: 'Lydda', pray: [], houses: 16, stalls: 4,
    marks: [
      M.church('Church of St George', 'Raised over the tomb of St George, the soldier-martyr whom Christians and Muslims honour.', -22, 20, [0, -1], { w: 13, d: 18, h: 9, tower: 9 }),
      M.oil('Oil press', 'Olives from the plain crushed under a stone wheel and pressed for their oil.', 22, 18),
      M.serai('Khan', 'Travellers on the Jaffa road stable their beasts in the court.', -24, -18, [1, 0], 0xe2d0a8, 0x9b3224),
      M.tank('Old pool', 'A stone pool that catches the winter rain.', 24, -22, 12, 7),
    ],
    note: 'Saint George is honoured here, among olive groves, by Christians and Muslims alike.' });
  town({ site: 'ramla', culture: 'levantine', shops: ['provisions', 'clothier'], name: 'Ramla', walled: true, pray: [], houses: 16, stalls: 4, palms: true,
    marks: [
      M.mosque('The White Mosque', 'A great mosque of plastered stone, with a tall minaret that guides the caravans across the plain.', 20, 20, [0, -1], { w: 13, d: 17, h: 8, court: 6.5, minaret: 17 }),
      M.keep('Tower of the Forty', 'A tall tower where lookouts watched the road from Jaffa to Jerusalem.', -20, -18, 7, 17, 0xe0d0ac, 0x2f7a3a),
      M.tank('The great pool', 'A wide stone reservoir that holds the rain of the plain.', 22, -14, 14, 8),
      M.oil('Oil press', 'Oil pressed from the groves around the town.', -22, 16),
    ],
    note: 'A market town on the road from Jaffa to Jerusalem, rebuilt by the caliphs and now under Frankish rule.' });
  town({ site: 'baytjibrin', culture: 'levantine', shops: ['provisions'], name: 'Bayt Jibrin', pray: ['mosque', 'church'], houses: 10, stalls: 2, camels: 2,
    marks: [
      M.ruins('Old church and fort', 'Broken walls of an older town, and the ditches of a Frankish outpost.', 20, 16, 11),
      M.oil('Oil press', 'Oil from the olives of the low hills.', -20, 14),
      M.wellhouse('Spring house', 'A domed spring house where the shepherds water their flocks.', 20, -16, { color: 0xd8c49a }),
    ],
    note: 'A small market town of shepherds and olive growers between Hebron and the coast.' });
  town({ site: 'ascalon', culture: 'coastal', shops: ['provisions', 'armourer'], name: 'Ascalon', walled: true, pray: ['mosque', 'church'], houses: 20, stalls: 5, palms: true,
    marks: [
      M.tomb('Mashhad al-Husayn', 'A white-domed shrine, built where the head of Husayn, grandson of the Prophet, is said to have been kept.', 20, 22, 3.4),
      M.keep('Ascalon Citadel', 'The citadel within the walls, with the sea on one side and Egypt on the other.', -22, -22, 10, 20, 0xcdb488, 0x2f4a7a),
      M.pillars('Roman colonnade', 'Columns of the old Roman city, set along the street to the forum.', -18, 10, -9, 0, 9, 0, 5),
      M.tank('The pool', 'A cool stone pool in the shade of the walls.', 22, -18, 12, 7),
    ],
    note: 'A walled city by the sea, taken by the Franks only in 1153. Its shrine draws Muslim pilgrims even under Frankish rule.' });
  town({ site: 'gaza', culture: 'desert', shops: ['provisions', 'smith'], name: 'Gaza', walled: true, pray: [], houses: 20, stalls: 6, palms: true, camels: 3,
    marks: [
      M.mosque('Great Mosque of Gaza', 'An old church turned mosque, its court full of students and traders.', -22, 22, [0, -1], { w: 14, d: 18, h: 8.5, court: 6.5 }),
      M.tomb('Mosque of Hashim', 'A domed shrine over the grave of Hashim, great-grandfather of the Prophet.', 24, 20, 3.2, 0xf0e2c2, 0xb8862c),
      M.pillars('Roman street', 'Columns of the old city, still standing where the caravans pass.', -8, 30, -6, 0, 6, 0, 5),
      M.serai('Khan', 'The great khan of the Egyptian road, with its camels and bales in the court.', 30, -14, [0, 1], 0xdcc8a0, 0x8a2f22),
      M.pottery('Pottery kilns', 'Jars and water coolers fired in clay domes and sold to the caravans.', -30, -16),
    ],
    note: 'Where the road from Egypt comes in, under Templar watch. Caravans of incense and spice rest in its khans.' });
  town({ site: 'hebron', culture: 'levantine', shops: ['provisions', 'clothier', 'armourer'], name: 'Hebron', walled: true, great: true, pray: [], houses: 26, stalls: 6, people: 12,
    marks: [
      M.haram('Haram al-Khalil', 'The massive enclosure over the cave of Machpelah, where Abraham and Sarah are said to lie. Jews, Christians and Muslims pray here.', -22, 24, [0, -1]),
      M.synagogue('The old synagogue', 'A small stone synagogue beside the Haram, where the Jews of Hebron keep the memory of Abraham.', 30, 22, [-1, 0], { w: 11, d: 15, h: 7.5 }),
      M.glass('Glass workshops', 'Hebron glass: blown from sand and ash, green and blue, and sold all along the coast.', 36, -12),
      M.tank('Pool of Solomon', 'A deep stone reservoir of the town’s springs.', -34, -8, 24, 12),
      M.serai('Khan', 'Merchants from the desert and the coast unload here.', 4, -38, [0, 1], 0xe2d0a8, 0x9b3224),
    ],
    note: 'Abraham, honoured by Jews, Christians and Muslims, is said to lie here. Glassmakers blow their famous green and blue glass in its lanes.' });
  town({ site: 'nablus', culture: 'samaritan', shops: ['provisions', 'smith', 'clothier'], name: 'Nablus', great: true, pray: ['mosque', 'church'], houses: 26, stalls: 6, people: 12,
    marks: [
      M.pillars('Roman cardo', 'The colonnaded street of the old city of Neapolis, running between the markets.', -26, 4, -14, 0, 14, 0, 6),
      M.soap('Soap works', 'Nabulsi soap, boiled from olive oil and lye, cut in bars and stamped by hand.', 28, 26),
      M.oil('Oil press', 'Olive oil for soap, lamps and cooking, pressed beneath the two mountains.', -28, -20),
      M.ruins('Tell Balata', 'Broken walls of old Shechem, where the people swore a covenant long ago.', 22, -30, 12),
      M.synagogue('Samaritan synagogue', 'The Samaritans keep their own worship here, and on the holy mountain of Gerizim.', 36, 2, [-1, 0], { w: 10, d: 13, h: 7 }),
    ],
    note: 'Between Mount Gerizim and Mount Ebal, famous for oil and soap. Samaritans, Muslims, Christians and Jews live here side by side.' });
  town({ site: 'nazareth', culture: 'galilean', shops: ['provisions', 'smith'], name: 'Nazareth', great: true, pray: [], houses: 18, stalls: 4,
    marks: [
      M.church('Church of the Annunciation', 'Over the house where Mary is said to have heard the angel’s greeting. Pilgrims read the walls, and masons scratch prayers in stone.', -20, 24, [1, 0], { w: 14, d: 20, h: 10, tower: 10 }),
      M.church('Church of St Joseph', 'A small Crusader church beside the spring, over the workshop of Joseph the carpenter.', 24, -10, [-1, 0], { w: 9, d: 13, h: 6.5, tile: 0x9a5038, tower: 6 }),
      M.wellhouse('Mary’s Well', 'The spring where the women of Nazareth draw water, as they have always done.', -26, -16),
      M.oil('Oil press', 'Olives from the hills above the town.', 18, 28),
    ],
    note: 'Pilgrims come to the church of the Annunciation; the town keeps its spring and its olive groves.' });
  town({ site: 'tiberias', culture: 'basalt', shops: ['provisions', 'clothier'], name: 'Tiberias', walled: true, pray: ['synagogue', 'mosque'], houses: 18, stalls: 5, palms: true,
    marks: [
      M.bath('Hot springs', 'Warm springs rise by the lake. The sick come to bathe, and the baths are famous from Egypt to Damascus.', 22, -24),
      M.tomb('Tombs of the sages', 'Rounded stone tombs of the rabbis whose teaching is read in every synagogue.', -24, -22, 3),
      M.fish('Fish market', 'The catch of the Sea of Galilee, fresh and salted.', 30, 10, 0x2a4a7a),
    ],
    note: 'On the Sea of Galilee, where sages of Israel are buried and warm springs rise by the shore. Its houses are built of dark basalt stone.' });
  town({ site: 'capernaum', culture: 'galilean', shops: ['provisions'], name: 'Capernaum', pray: [], houses: 9, stalls: 2, palms: true,
    marks: [
      M.synagogue('White synagogue', 'Built of white limestone brought down the shore, with columns and a stone ark.', -18, 16, [0, -1], { w: 11, d: 15, h: 7.5, color: 0xf2ead6 }),
      M.church('House of St Peter', 'An octagonal church over the house of Simon Peter, where Jesus is said to have stayed.', 18, 14, [-1, 0], { w: 9, d: 11, h: 6, tower: 5, tile: 0x9a4a34 }),
      M.fish('Fish market', 'The catch of the lake, sold on the shore.', -18, -14, 0x2f5573),
      M.oil('Oil press', 'Olives pressed for the lamps of the synagogue and the church.', 18, -14),
    ],
    note: 'A fishing town on the north shore of the Sea of Galilee, where a white synagogue stands above the water.' });
  town({ site: 'nain', culture: 'galilean', shops: ['provisions'], name: 'Nain', pray: [], houses: 8, stalls: 2,
    marks: [
      M.church('Village church', 'A small hill-country church, remembered for the widow’s son who was raised at the gate.', -16, 14, [0, -1], { w: 8, d: 12, h: 6, tile: 0x9a5038, tower: 5 }),
      M.wellhouse('Village spring', 'A spring at the edge of the fields.', 16, 12, { color: 0xe6d6b0, r: 2 }),
      M.oil('Oil press', 'The village press, shared by every family.', 16, -14),
    ],
    note: 'A small Galilean village among the fields, looking toward Mount Tabor.' });
  for (const [dz, turn] of [[-40, 0.5], [30, -1.1], [90, 2]]) { const was = lift; add('wood', box(1.6, 0.7, 5), SITES.tiberias[0] - 58, SEA.level + 0.5, SITES.tiberias[1] + dz, 0x6a4424, turn); lift = was; }

  // two castles of the Franks
  const strong = (site, name, note) => {
    const [x, z] = SITES[site], raw = [x, z + (site === 'latrun' ? -30 : 0)];
    const spot = roadFreeSpot(raw[0], raw[1], 52, 46, 2.0, 90) || raw;
    PLACED[site] = spot;
    shrine(name, x, z, 40, note, () => { fort(spot[0], spot[1]); }, 5, ['christian']);
  };
  strong('latrun', 'Toron des Chevaliers', 'A Templar castle watching the road from Jaffa.');
  strong('kerak', 'Kerak', 'The lord of Oultrejordain rules the desert road from these walls.');

  // tents and water in the south and by the Dead Sea
  shrine('Beersheba', ...SITES.beersheba.slice(0, 2), 40, 'The wells of Abraham, where herders still water their flocks.', () => {
    const [x, z] = SITES.beersheba;
    well(x + 7, z + 7); well(x - 9, z + 11);
    camp(x, z - 20, 0x4a3a2c, 9);
    for (let i = 0; i < 18; i++) sheep(x + srand(8, 30), z + srand(-20, 20));
  }, 6, ['muslim']);
  shrine('En Gedi', ...SITES.engedi.slice(0, 2), 30, 'A spring of fresh water and palms beside the Salt Sea.', () => {
    const [x, z] = SITES.engedi;
    pool(x, z, 14, 10);
    const poolS = STRUCTS[STRUCTS.length - 1];
    for (let i = 0; i < 26; i++) {
      const a = srand(0, 6.3), d = srand(10, 32), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      if ((poolS.kind === 'pool' && Math.abs(px - poolS.x) < poolS.w / 2 + 1.5 && Math.abs(pz - poolS.z) < poolS.d / 2 + 1.5) || Terrain.wet(px, pz) || !clearOfRoads(px, pz, 1.2, 1.2, 0, 1.2) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.8, pz), 1)) continue;
      palm(px, pz);
    }
  }, 3);
  shrine('Qumran', ...SITES.qumran.slice(0, 2), 24, 'Old broken walls above the Salt Sea. Nobody remembers who built them.', () => ruins(SITES.qumran[0], SITES.qumran[1], 14, 14), 0);

  // holy places
  { const [rx, rz] = SITES.rachel.slice(0, 2);
  shrine("Rachel's Tomb", rx, rz, 16, 'Jews, Christians and Muslims all stop to pray at the grave of Rachel.', () => {
    const spot = roadFreeSpot(rx, rz, 8.4, 8.4, 1.8, 28) || [rx, rz];
    PLACED.rachel = spot;
    hall(spot[0], spot[1], 7, 7, 4.6, [1, 0], 'synagogue');
    dome('plaster', spot[0], 4.6, spot[1], 3, 0xf0e2c2, 1);
  }, 3, ['jewish', 'muslim']); }
  shrine("Jacob's Well", SITES.jacob[0] - 14, SITES.jacob[1], 16, 'A deep well by the Nablus road, honoured since the days of Jacob.', () => {
    const x = SITES.jacob[0] - 14, z = SITES.jacob[1];
    const wx = x + 6, wz = z + 9;
    if (!clearOfRoads(wx, wz, 4, 4, 0, 1.4) || Terrain.wet(wx, wz) || insideSolid(new THREE.Vector3(wx, height(wx, wz) + 0.5, wz), 1)) {
      const wp = roadFreeSpot(wx, wz, 4, 4, 1.4, 24, 0, 1);
      if (wp) well(wp[0], wp[1]);
    } else well(wx, wz);
    const spot = roadFreeSpot(x - 3, z, 10.4, 11.4, 1.8, 30) || [x - 3, z];
    PLACED.jacob = spot;
    hall(spot[0], spot[1], 9, 10, 5, [1, 0], 'church');
    cross(spot[0], 6, spot[1]);
  }, 3, ['christian']);
  shrine('Mount Tabor', 793, -4589, 20, 'The mount of the Transfiguration, where Benedictine monks keep watch.', () => { holyHouse(793, -4593, [0, 1], 'church', 12, 13, 7); }, 3, ['christian']);
  shrine('Mount Gerizim', 215, -2155, 30, 'The Samaritans hold this mountain holy above all places.', () => { ruins(215, -2155, 22, 18, 9); block('stone', 215, -2155, 4, 1.2, 4, STONE); }, 3, ['jewish']);
  shrine('Mount Carmel', -1100, -4820, 40, 'Hermits live in the caves where Elijah prayed.', () => {
    const spot = roadFreeSpot(-1100, -4826, 21, 18, 1.8, 48) || [-1100, -4826];
    PLACED.carmel = spot;
    holyHouse(spot[0], spot[1], [0, 1], 'church', 11, 12, 6);
    for (let i = 0; i < 20; i++) {
      const a = srand(0, 6.3), d = srand(16, 60), px = -1100 + Math.sin(a) * d, pz = -4820 + Math.cos(a) * d;
      if (Terrain.wet(px, pz) || !clearOfRoads(px, pz, 1.4, 1.4, 0, 1.2) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.8, pz), 1.2)) continue;
      olive(px, pz);
    }
  }, 3, ['christian']);
  shrine('Mount Nebo', ...SITES.nebo.slice(0, 2), 30, 'From this height Moses saw the land he would not enter.', () => {
    const [x, z] = SITES.nebo;
    const spot = roadFreeSpot(x, z - 16, 21, 18, 1.8, 40) || [x, z - 16];
    PLACED.nebo = spot;
    holyHouse(spot[0], spot[1], [0, 1], 'church', 11, 12, 6);
  }, 3, ['christian']);
  shrine('Herodium', 46, 515, 24, "King Herod's palace, built inside a hill he raised.", () => {
    ruins(46, 515, 15, 20, 8);
    for (const a of [0.8, 2.4, 4, 5.5]) tower(46 + Math.sin(a) * 15, 515 + Math.cos(a) * 15, 4.5, a > 3 ? 4 : 7, a, DUSK);
  }, 0);
  shrine('Masada', 535, 2270, 55, 'A fortress on a crag, silent since the Romans took it.', () => { ruins(535, 2270, 44, 40, 14); ruins(525, 2260, 16, 12, 4); }, 0);
  buildEgypt();
  buildEast();
  buildingFar = true;
  buildNewLands();
  buildMoreLands();
  buildingFar = false;
}

/* ---------- Egypt and Sinai, in the last years of the Fatimids ---------- */
function pyramid(x, z, side, h) {
  const was = lift; lift = footBase(x, z, side, side, 0, 0.24);
  noteStruct('pyramid', x, z, side, side, 0, lift);
  // courses of stone stepping in, under a smooth cap that still kept its casing at the top
  const courses = 16;
  for (let i = 0; i < courses; i++) {
    const w = side * (1 - i / courses * 0.82);
    add('stone', box(w, h * 0.82 / courses, w), x, h * 0.82 / courses * (i + 0.5), z, i % 2 ? 0xd2b57e : 0xc9ab74);
  }
  add('plaster', coneG(side * 0.18 * 0.7071, h * 0.18, 4).rotateY(Math.PI / 4), x, h * 0.91, z, 0xf0e2c4);
  solid(x, z, side, side, lift + h);
  mapShapes.big.push({ x, z, w: side, d: side, c: '#b89a62' });
  lift = was;
}
function sphinx(x, z) {   // lying with its face to the east
  const was = lift; lift = footBase(x, z, 27, 10, 0, 0.24);
  noteStruct('sphinx', x, z, 27, 10, 0, lift);
  const c = 0xc9a86c;
  block('stone', x - 3, z, 22, 6, 9, c);                                        // the body
  block('stone', x - 12, z, 6, 7.5, 9.6, c);                                    // the haunches
  for (const s of [-1, 1]) block('stone', x + 12, z + s * 3.2, 12, 1.8, 2.4, c); // the paws
  add('stone', box(6, 6, 6), x + 8, 8, z, c);                                   // the neck and breast
  add('stone', ball(2.9, 18).scale(0.92, 1.08, 0.95), x + 9.5, 13.2, z, 0xd4b478);   // the head
  add('stone', ball(3.1, 18).scale(0.85, 1.05, 1.3), x + 8.4, 13.6, z, 0xbd9a60);   // the headcloth
  add('stone', cyl(3.5, 4.6, 4.6, 14).scale(0.7, 1, 1), x + 7.6, 10.8, z, 0xbd9a60);
  lift = was;
}
function pharos(x, z) {   // the lighthouse of Alexandria, still standing in part
  block('stone', x, z, 15, 20, 15, PALE);
  add('stone', box(16.4, 1, 16.4), x, 20.5, z, SAND);
  add('stone', cyl(5.4, 5.8, 13, 8), x, 27.5, z, PALE);
  add('stone', cyl(6.4, 6.4, 0.8, 8), x, 34.4, z, SAND);
  add('stone', cyl(3, 3.2, 7, 14), x, 38.3, z, PALE);
  dome('gold', x, 41.8, z, 3.2, 0xd8b25a);
  add('lamp', ball(1.4, 10), x, 46.5, z, 0xffc060);
  door(x, z + 7.55, 0, 3, 4);
  mapShapes.big.push({ x, z, w: 15, d: 15, c: '#e8d8b0' });
}
// the bridge of boats over the Nile, from Fustat to the Giza bank: two arms with an open channel between them for ships
function boatBridge(x0, x1, z, gap = 24) {
  const was = lift, y = SEA.level + 1.8, mid = (x0 + x1) / 2;
  lift = 0;
  for (const [a, b] of [[x0, mid - gap], [mid + gap, x1]]) {
    const m = (a + b) / 2, len = b - a;
    add('wood', box(len, 0.3, 9), m, y - 0.15, z, 0x8a6a42);
    for (const s of [-1, 1]) {
      add('wood', box(len, 0.12, 0.14), m, y + 0.95, z + s * 4.4, 0x6a4424);
      for (let x = a; x <= b + 0.01; x += 4) add('wood', box(0.14, 1, 0.14), x, y + 0.45, z + s * 4.4, 0x6a4424);
    }
    for (let x = a + 8; x < b - 4; x += 9) add('wood', box(3.4, 1.4, 12.5), x, SEA.level + 0.5, z, 0x5a3a1c);
    PLATFORMS.push({ x: m, z, hx: len / 2, hz: 4.4, y });
  }
  lift = was;
}
function buildEgypt() {
  town({ site: 'arish', culture: 'desert', shops: ['provisions'], name: 'El Arish', pray: ['mosque'], houses: 12, stalls: 3, palms: true, camels: 3,
    marks: [
      M.tomb('Shrine of the sheikh', 'A white dome over the grave of a holy man, where travellers pray for a safe crossing of the sand.', 20, 16, 2.8),
      M.serai('Khan', 'The last khan on the road through Sinai before Egypt.', -20, 18, [1, 0], 0xdcc8a0, 0x8a2f22),
      M.tents('Bedouin camp', 'Tents of the tribes who know every well in the desert.', 22, -16, 5, 0x3a2e26),
      M.wellhouse('Fresh water', 'Brackish water from the wells, and rain caught in stone pools.', -20, -16, { color: 0xd8bc8c }),
    ],
    note: 'Palms and wells on the long sand road to Egypt, where the Bedouin tribes water their camels.' });
  // the north Sinai quay at El Arish: the Mediterranean end of the ship portage across Sinai
  quay('El Arish', -6200, 3060, [0, -1], false, { size: 1, town: 'El Arish',
    note: 'The north Sinai quay at El Arish, where ships are taken apart and rebuilt on the Red Sea at Ayla.' });
  town({ site: 'pelusium', culture: 'egyptian', shops: ['provisions'], name: 'Pelusium', pray: ['church'], houses: 12, stalls: 3, palms: true, camels: 2,
    marks: [
      M.ruins('Old Pelusium', 'Broken columns and walls of the city that once guarded the eastern mouth of the Nile.', 22, 16, 12),
      M.fish('Fish market', 'Mullet and shrimp from the salt marsh lagoons.', -22, 14, 0x2f6a5a),
      M.pigeons('Pigeon towers', 'Towers of mud brick for pigeons: their droppings feed the fields.', 24, -14),
      M.tank('Rain pool', 'A stone pool for the townsfolk and their beasts.', -22, -16, 12, 7),
    ],
    note: 'The old eastern gate of Egypt, half buried by the sands, its church still standing among broken columns.' });
  town({ site: 'damietta', culture: 'egyptian', shops: ['provisions', 'clothier'], name: 'Damietta', walled: true, pray: ['mosque', 'church'], houses: 18, stalls: 5, palms: true,
    marks: [
      M.fish('Fish market', 'Fish from the Nile mouth, sold beside the river quay.', 24, -14, 0x2f6a5a),
      M.serai('Khan', 'Khan of the linen merchants, who ship Damietta cloth down the river.', -22, -22, [1, 0], 0xdcc090, 0x2f7a6a),
      M.pigeons('Pigeon towers', 'Mud-brick towers that house the pigeons of the delta.', 22, 20),
      M.tank('Cistern', 'A brick cistern of Nile water.', -24, 18, 12, 8),
    ],
    note: 'A walled port on the eastern mouth of the Nile, where linen is woven and shipped.' });
  quaySpot('Damietta', { size: 2, note: 'The river quay of Damietta, where Nile boats load linen and grain.' });
  shipyardYard('Damietta', QUAYS[QUAYS.length - 1], 1);
  town({ site: 'bilbeis', culture: 'egyptian', shops: ['provisions', 'smith'], name: 'Bilbeis', walled: true, pray: ['mosque'], houses: 18, stalls: 5, palms: true, camels: 2,
    marks: [
      M.keep('Citadel', 'The fortress keep that guards the road into Cairo.', -16, -22, 8, 17, 0xd8bc8c, 0xb8862c),
      M.serai('Khan', 'Where the Damascus caravans rest on their way to Egypt.', 22, 20, [-1, 0], 0xdcc090, 0x2f7a6a),
      M.pigeons('Pigeon towers', 'Mud-brick towers with rows of nesting holes.', -22, 18),
      M.tank('Cistern', 'Rain and Nile water kept for the dry months.', 22, -16, 12, 7),
    ],
    note: 'The fortress town that guards the road into Cairo.' });
  town({ site: 'cairo', culture: 'fatimid', shops: ['provisions', 'smith', 'armourer', 'clothier'], name: 'Cairo', walled: true, great: true, blocks: 3, pray: [], houses: 64, stalls: 12, people: 20, palms: true, camels: 3, trees: 24,
    marks: [
      M.mosque('Mosque of al-Azhar', 'Founded by the Fatimids; scholars from every land teach and argue in its court.', -34, 30, [0, -1], { w: 18, d: 22, h: 9, court: 8, minaret: 19 }),
      M.mosque('Mosque of al-Hakim', 'A vast mosque at the northern wall, its two minarets rising over the bazaar.', 34, -34, [0, 1], { w: 17, d: 23, h: 9.5, court: 7, minaret: 18, dome: 0x5f8f86 }),
      M.keep('Bab al-Futuh', 'The gate of conquests in the Fatimid wall, with its twin round towers.', 20, -52, 9, 16, 0xd8bc8c, 0x2f7a6a),
      M.serai('Khan al-Wazir', 'The great khan of the caliph’s city, where caravans from Syria and the Yemen unload.', -40, -14, [1, 0], 0xdcc090, 0x2f7a6a),
      M.tank('Birkat al-Fil', 'The pool below the city wall, ringed with palms and houses.', 32, 34, 22, 12),
      M.pigeons('Pigeon towers', 'Pigeon towers on the roofs and in the lanes, a mark of the Egyptian town.', -52, 8),
    ],
    note: 'The palace city of the Fatimid caliphs. Saladin is now its vizier. Scholars gather at the mosque of al-Azhar.' });
  quaySpot('Cairo', { size: 1, note: 'The Nile quay of Cairo, where feluccas bring grain, linen and goods from the delta.' });
  shipyardYard('Cairo', QUAYS[QUAYS.length - 1], 1);
  town({ site: 'fustat', culture: 'egyptian', name: 'Fustat', shops: ['provisions', 'clothier'], great: true, pray: ['synagogue', 'church'], houses: 24, stalls: 8, people: 14, palms: true, camels: 2,
    marks: [
      M.mosque('Mosque of Amr ibn al-As', 'The first mosque of Egypt, founded by the conqueror Amr. Its court is a forest of columns.', -22, 24, [0, -1], { w: 17, d: 20, h: 8, court: 7, minaret: 15 }),
      M.pottery('Pottery kilns', 'Fustat pots and water jars, fired by the Nile bank.', 28, 14),
      M.pigeons('Pigeon towers', 'Pigeon towers looked after by the Coptic and Muslim families of the lane.', 24, -20),
      M.tank('Old pool', 'A stone pool of Nile water.', -28, -14, 12, 8),
    ],
    note: 'The old city on the Nile. Maimonides lives here, and the Ben Ezra synagogue and the Hanging Church stand close together.' });
  town({ site: 'giza', culture: 'fellahin', name: 'Giza', pray: ['mosque'], houses: 11, stalls: 3, palms: true, camels: 3,
    marks: [
      M.pigeons('Pigeon towers', 'Pigeon towers of mud brick beside the fields.', 20, 18),
      M.wellhouse('Village spring', 'Water lifted from the canal for the fields and the houses.', -22, 12, { color: 0xcfa878 }),
      M.tank('Water tank', 'A pool for the buffaloes and the irrigation channels.', 20, -16, 12, 7),
      M.tents('Field tents', 'Tents of the harvest workers and their families.', -20, -16, 4, 0x4a3a2c),
    ],
    note: 'A village of farmers within sight of the pyramids, among palms and pigeon towers.' });
  { const bz = Math.round((SITES.giza[1] + SITES.fustat[1]) / 2), bx = nileX(0, bz); boatBridge(bx - 62, bx + 62, bz); }
  town({ site: 'alexandria', culture: 'alexandrian', shops: ['provisions', 'smith', 'armourer', 'clothier'], name: 'Alexandria', walled: true, great: true, blocks: 2, pray: ['mosque', 'church', 'synagogue'], houses: 42, stalls: 10, people: 18, palms: true, camels: 2,
    marks: [
      M.theatre('Kom el-Dikka', 'A small Roman theatre of marble seats and columns, still standing in the heart of the city.', -28, 22, 7),
      M.pillars('Pompey’s Pillar', 'A single column of red granite, tall as a house, raised in honour of the emperor Diocletian.', 26, 26, 0, 0, 0, 0, 1),
      M.fondaco('Fondaco of Genoa', 'The Genoese quarter by the harbour: warehouses, lodgings and a church.', -34, -20, [1, 0], 0xd9c49a, 0xf0ece0),
      M.fondaco('Fondaco of Venice', 'The Venetian quarter, with its own ovens and its flag over the roofs.', 8, 40, [0, -1], 0xe6d6b4, 0x9b2c22),
      M.tank('The cisterns', 'Deep rock-cut cisterns that hold the rain of the winter for the dry summer.', 40, -16, 16, 9),
      M.serai('Khan', 'The khan of the spice merchants, where pepper, cinnamon and indigo are weighed.', -40, 12, [1, 0], 0xe2d0b0, 0x243a63),
    ],
    note: 'Alexander founded it. Ships from Genoa, Pisa and Venice trade in its harbour, beside the marble memories of the Greek and Roman city.' });
  quaySpot('Alexandria', { size: 3, note: 'The Great Harbour of Alexandria: twin breakwaters, lantern towers, a whole fleet at anchor, and the shipyards of the city.' });
  shipyardYard('Alexandria', QUAYS[QUAYS.length - 1], -1);
  { const x = QUAY_SPOTS.Alexandria.x + 120, z = QUAY_SPOTS.Alexandria.z + 60; lift = footBase(x, z, 16.4, 16.4, 0, 0.24); noteStruct('Pharos', x, z, 16.4, 16.4, 0, lift); pharos(x, z); LANDMARKS.push({ name: 'Lighthouse of Alexandria', at: [x, z], r: 24, note: 'The Pharos, a wonder of the old world, cracked by earthquakes but still standing.' }); lift = 0; }

  { const [px, pz] = SITES.pyramids;
  shrine('The Pyramids', px, pz, 130, 'Raised for the kings of Egypt nearly four thousand years ago.', () => {
    pyramid(px + 50, pz - 60, 68, 44);
    pyramid(px - 40, pz + 20, 64, 41);
    pyramid(px - 110, pz + 100, 34, 22);
    for (let i = 0; i < 3; i++) pyramid(px + 102, pz - 92 + i * 18, 11, 7);
  }, 4);
  shrine('The Sphinx', px + 130, pz + 30, 26, 'A lion with the face of a king, sunk to its shoulders in the sand.', () => sphinx(px + 130, pz + 52), 2); }
  shrine('Mount Sinai', ...SITES.sinai.slice(0, 2), 45, 'Where Moses received the Law. Monks keep the monastery of Saint Catherine at its foot.', () => {
    const [x, z] = SITES.sinai;
    const spot = roadFreeSpot(x - 8, z - 6, 23, 21, 1.8, 40) || [x - 8, z - 6];
    PLACED.sinai = spot;
    holyHouse(spot[0], spot[1], [0, -1], 'church', 14, 15, 8);
    townWall(x, z, 30);
    const wx = x + 10, wz = z + 6;
    if (!Terrain.wet(wx, wz) && clearOfRoads(wx, wz, 4, 4, 0, 1.4)) well(wx, wz);
    for (let i = 0; i < 8; i++) {
      const px = x + srand(4, 20), pz = z + srand(-18, 4);
      if (!clearOfRoads(px, pz, 1.4, 1.4, 0, 1.2) || Terrain.wet(px, pz) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.8, pz), 1)) continue;
      olive(px, pz);
    }
  }, 4, ['christian']);
}
// how far west or east the river runs at a given northing
function nileX(n, z) {
  const way = NILE[n];
  for (let k = 1; k < way.length; k++) {
    const [ax, az] = way[k - 1], [bx, bz] = way[k];
    if ((z - az) * (z - bz) <= 0) return ax + (bx - ax) * (z - az) / (bz - az || 1);
  }
  return way[0][0];
}

/* ---------- Jordan, Syria and Iraq, to Baghdad ---------- */
// a stone bridge over one of the eastern rivers: a paved deck on piers, with parapets, where the high road crosses
function eastBridge(x, z, turn, len = 56) {
  const was = lift, dx = Math.sin(turn), dz = Math.cos(turn), at = u => [x + dx * u, z + dz * u];
  lift = 0;
  const [x1, z1] = at(len / 2), [x2, z2] = at(-len / 2);
  const y = Math.max(height(x1, z1), height(x2, z2), height(x, z)) + 0.06, cs = Math.cos(turn), sn = Math.sin(turn);
  add('paving', box(7.8, 0.5, len + 2), x, y - 0.25, z, 0xd8c8a4, turn);
  add('stone', box(8.6, 0.35, len + 2), x, y - 0.55, z, 0xb8a88a, turn);
  for (const s of [-1, 1]) {
    const px = x + s * 4.05 * cs, pz = z - s * 4.05 * sn;
    add('stone', box(0.75, 1.05, len + 2), px, y + 0.5, pz, 0xcbb894, turn);
    solid(px, pz, 0.75, len + 2, y + 1.0, turn);
    for (let u = -len / 2; u <= len / 2; u += 8) {
      const [qx, qz] = at(u);
      add('stone', box(1.0, 1.55, 1.0), qx + s * 4.05 * cs, y + 0.72, qz - s * 4.05 * sn, 0xd8c49a, turn);
    }
  }
  for (const u of [-len * 0.24, len * 0.24]) {
    const [px, pz] = at(u);
    add('stone', box(6.6, 6, 2.4), px, y - 3.55, pz, 0xb8a88a, turn);
    add('stone', box(7.4, 0.5, 3.0), px, y - 0.85, pz, 0xcbb894, turn);
    solid(px, pz, 6.6, 2.4, y - 1.0, turn);
  }
  PLATFORMS.push({ x, z, a: turn, hx: 4.4, hz: len / 2 + 1.2, y: y + 0.05 });
  lift = was;
}

function buildEast() {
  // two bridges on the high roads into Baghdad
  eastBridge(40401, -6713, 0.71941, 90);     // Tigris, on the Ctesiphon road
  eastBridge(38934, -4058, 1.33825, 90);     // Euphrates, on the Karbala road

  /* ----- Jordan ----- */
  town({ site: 'gadara', culture: 'jordanian', shops: ['provisions', 'clothier'], name: 'Gadara', walled: true, pray: [], houses: 20, stalls: 5, people: 10, trees: 18, camels: 2,
    marks: [
      M.theatre('The basalt theatre', 'A Roman theatre of black basalt, looking out from the hill over the Jordan valley and the Sea of Galilee.', -18, 14, 6),
      M.pillars('Colonnaded street', 'The paved street of the Roman city, lined with columns of pale stone.', 16, -20, 0, 0, 18, 0, 6),
      M.church('Church of the north', 'A small basilica of the Christian town, its floor laid in coloured mosaics.', 20, 16, [0, -1], { w: 10, d: 14, h: 7, tile: 0x8a5a3a, tower: 6, towerAt: 0.3 }),
      M.tank('Roman pool', 'A stone pool that catches the winter rain.', -34, 0, 10, 6),
    ],
    note: 'A hillside town of black basalt and Roman marble above the Jordan valley, with a theatre, a colonnaded street and a small church.' });
  town({ site: 'jerash', culture: 'jordanian', shops: ['provisions', 'clothier', 'smith'], name: 'Jerash', pray: [], houses: 26, stalls: 7, people: 12, trees: 14, camels: 2,
    marks: [
      M.oval('The oval plaza', 'A wide oval paved with stone and ringed with columns, where the streets of the Roman city meet.', 10, 26, 12),
      M.temple('Temple of Artemis', 'The great temple of Artemis, its high podium and columns still standing above the colonnaded street.', 26, 34, [0, -1], { w: 14, d: 22, h: 2.4, cols: 6 }),
      M.theatre('South theatre', 'A Roman theatre cut into the hillside, with seats of marble for thousands.', -24, 18, 7),
      M.temple('Temple of Zeus', 'A smaller temple on the hill above the plaza, roofless now.', -22, 36, [0, 1], { w: 9, d: 13, h: 2, cols: 5, broken: true }),
      M.pillars('Cardo maximus', 'The long colonnaded street running through the city, its paving worn by two thousand years of feet.', 42, -12, 0, -10, 0, 10, 7),
    ],
    note: 'A great Roman city of the Decapolis: an oval plaza, a colonnaded street, temples and theatres of pale local stone.' });
  town({ site: 'amman', culture: 'jordanian', shops: ['provisions', 'clothier', 'smith'], name: 'Amman', great: true, pray: [], houses: 34, stalls: 8, people: 14, trees: 16, camels: 3,
    marks: [
      M.keep('The citadel', 'A great fortress on the hill above the town, its walls raised by the Ammonites, the Romans and the Muslims after them.', -26, -16, 11, 21, 0xd8c49a, 0x2f7a3a),
      M.theatre('Roman theatre', 'A theatre of the Roman city, cut into the hill beside the stream, its seats rising in tiers.', 26, 20, 8),
      M.mosque('Al-Husseini Mosque', 'A mosque of striped stone beside the souk, its minaret rising over the town.', 22, -26, [0, 1], { w: 13, d: 17, h: 8, court: 6.5, minaret: 16 }),
      M.wellhouse('Nymphaeum', 'A fountain house of the Roman city, where the water of the stream was led into a marble basin.', -26, 22),
      M.ruins('Temple of Hercules', 'The columns and podium of a great temple of Hercules on the citadel hill.', -6, -32, 10),
    ],
    note: 'The old Ammonite city, now a town of the Muslims, built among the ruins of Roman Philadelphia: a citadel hill, a theatre and a mosque beside the souk.' });
  town({ site: 'madaba', culture: 'jordanian', shops: ['provisions', 'clothier'], name: 'Madaba', pray: ['church'], houses: 20, stalls: 5, people: 10, trees: 14,
    marks: [
      M.church('Church of the Map', 'A small church whose floor is a mosaic map of the Holy Land, set in coloured stones by its makers.', 20, 22, [0, -1], { w: 10, d: 13, h: 7, tile: 0x9a5a3a, tower: 0, dome: 0xd8c8a8 }),
      M.tomb('Shrine of the martyrs', 'A white-domed shrine over the graves of Christians who died in the first days of the faith.', -20, 20, 2.8, 0xf0e2c2, 0xb8862c),
      M.wellhouse('The town wells', 'Stone cisterns and a well house that hold the rain of the highland winter.', -20, -16, { color: 0xe6d6b0 }),
      M.oil('Oil press', 'Olives from the hills above the town, pressed for oil.', 0, -38),
      M.ruins('Old mosaics', 'Fragments of mosaic floors from older churches, lying among the olive trees.', -4, 46, 8),
    ],
    note: 'A highland town of Christians, famous for its mosaic floors, above the Dead Sea road.' });
  town({ site: 'petra', culture: 'nabataean', shops: ['provisions', 'clothier'], name: 'Petra', pray: [], houses: 16, stalls: 5, people: 10, camels: 3, trees: 5,
    marks: [
      M.khazneh('Al-Khazneh', 'The Treasury: a façade of rose-red rock carved into the cliff, with two orders of columns and a round pavilion under an urn.', 0, -28, [0, 1]),
      M.theatre('Rock-cut theatre', 'A theatre carved out of the red rock of the city, its seats looking toward the tombs.', 26, 16, 6),
      M.tomb('Obelisk tomb', 'A tomb of the Nabataean merchants, with obelisks cut above its door.', -26, 20, 3.0, 0xc98a6a, 0x8a4a34),
      M.pillars('Colonnaded street', 'The paved way of the Nabataean city, lined with columns cut from the rock.', -26, -10, 0, -12, 0, 12, 6),
      M.wellhouse('Rock cistern', 'A rock-cut cistern that holds water from the winter floods.', 26, -16, { color: 0xc98a6a }),
    ],
    note: 'A city carved out of rose-red sandstone: the Treasury, rock-cut tombs and a theatre, where caravans of incense and spice once rested.' });
  town({ site: 'ayla', culture: 'jordanian', shops: ['provisions', 'clothier', 'smith'], name: 'Ayla', walled: true, pray: [], houses: 22, stalls: 6, people: 12, palms: true, camels: 3,
    marks: [
      M.keep('Ayla fort', 'A square fort with round corner towers, guarding the head of the gulf and the pilgrim road.', -20, 20, 8, 15, 0xd8c49a, 0x2f7a3a),
      M.mosque('Old mosque', 'One of the oldest mosques of the town, a low hall of prayer beside the palm grove.', 20, 20, [0, -1], { w: 12, d: 15, h: 7, court: 6, minaret: 14 }),
      M.serai('Sea khan', 'A khan where pilgrims and traders from Egypt and the Hijaz rest on their way to Mecca.', 22, -18, [-1, 0], 0xdcc090, 0x8a2f22),
      M.fish('Fish market', 'Fish from the gulf, sold beside the palms of the shore.', -22, -18, 0x2f5573),
      M.tank('Palm pool', 'A pool of fresh water for the palms and the groves.', 0, 32, 10, 6),
    ],
    note: 'A small port at the head of the gulf, with palms and a fort, where pilgrims and traders take the sea road to Egypt and the Hijaz.' });
  // two castles of Oultrejourdain, far out in the hills
  { const [x, z] = SITES.shobak.slice(0, 2); const spot = roadFreeSpot(x, z, 52, 46, 2.0, 90) || [x, z]; PLACED.shobak = spot; shrine('Shobak', x, z, 40, 'A castle of the Crusaders built on a hill above the desert road, ringed with deep wells.', () => { fort(spot[0], spot[1]); }, 4); }
  { const [x, z] = SITES.machaerus.slice(0, 2); const spot = roadFreeSpot(x, z, 52, 46, 2.0, 90) || [x, z]; PLACED.machaerus = spot; shrine('Machaerus', x, z, 34, 'A fortress of Herod the Great looking over the Salt Sea, where John the Baptist is said to have been held.', () => { fort(spot[0], spot[1]); }, 4); }

  /* ----- Syria ----- */
  town({ site: 'bosra', culture: 'hawrani', shops: ['provisions', 'clothier', 'smith'], name: 'Bosra', pray: [], houses: 24, stalls: 6, people: 12, trees: 10, camels: 3,
    marks: [
      M.theatre('The basalt theatre', 'A great Roman theatre built of black basalt, with seats for fifteen thousand, walled about by the castle.', -22, 16, 8),
      M.mosque('Al-Omari Mosque', 'An old mosque of the first days of Islam, its roof carried on columns of the older buildings.', 22, 18, [0, -1], { w: 14, d: 17, h: 8, court: 7, minaret: 15, color: 0x6e6b66, dome: 0x5f8f86 }),
      M.ruins('Nabataean ruins', 'Walls and columns of the old city, all of black basalt, sunk in the dust.', -22, -20, 11),
      M.serai('Khan', 'A khan of black stone where the Damascus caravans halt on their way to the Hijaz.', -32, 28, [1, 0], 0x767068, 0x9b2c22),
      M.church('Monastery of Bahira', 'A small monastery of the Christians of Bosra, where the young Muhammad is said to have met the monk Bahira.', 44, 14, [-1, 0], { w: 10, d: 13, h: 6.5, tile: 0x4a4a4a, tower: 5, color: 0x807a72 }),
    ],
    note: 'The black basalt city of the Hauran, with a great Roman theatre, an old mosque and the monastery where Bahira the monk once lived.' });
  town({ site: 'damascus', culture: 'syrian', shops: ['provisions', 'clothier', 'smith', 'armourer', 'spice', 'stable'], name: 'Damascus', walled: true, great: true, blocks: 3, pray: [], houses: 60, stalls: 12, people: 22, trees: 26, camels: 4,
    marks: [
      M.mosque('Umayyad Mosque', 'The great mosque of the Umayyads, built on the court of an older temple: mosaics of gold and green, a wide court and tall minarets.', -34, 32, [0, -1], { w: 20, d: 24, h: 10, court: 9, minaret: 21, dome: 0x6f9a90 }),
      M.pillars('Straight Street', 'The long colonnaded street of Damascus, said to run from the eastern gate to the western, still lined with columns.', 4, 34, 0, 0, 28, 0, 8),
      M.keep('Citadel of Damascus', 'A great castle of the Atabegs at the north-west corner of the walls, with a stone gate and a palace within.', -36, -28, 11, 22, 0xd8c49a, 0x8a2f22),
      M.serai('Khan Asad Pasha', 'The greatest khan of the bazaar, its court roofed with stone arches, where silk and spice are weighed.', 36, -26, [-1, 0], 0xe2d0a8, 0x2f6a4a),
      M.church('Chapel of Ananias', 'A small chapel where Ananias is said to have healed the eyes of Paul.', 34, 34, [-1, 0], { w: 9, d: 12, h: 6, tile: 0x9a5038, tower: 5 }),
      M.bath('Bath of Nur al-Din', 'A bath house of the old city, with domes of pierced stone that let the steam out and the light in.', -40, 4, false),
    ],
    note: 'The great city of Syria: the Umayyad Mosque, the colonnaded Straight Street, arcaded bazaars and khans, churches and baths, and the tombs of kings.' });
  town({ site: 'homs', culture: 'syrian', shops: ['provisions', 'clothier', 'smith'], name: 'Homs', walled: true, pray: [], houses: 24, stalls: 6, people: 12, trees: 12, camels: 2,
    marks: [
      M.mosque('Khalid ibn al-Walid Mosque', 'A mosque over the grave of Khalid ibn al-Walid, the great general, its dome and minarets sheathed in gold.', -22, 20, [0, -1], { w: 15, d: 18, h: 8.5, court: 7, minaret: 17, dome: 0xd8b25a }),
      M.keep('Citadel of Homs', 'The mound of the citadel, with a keep and walls of black stone.', 22, -20, 9, 18, 0xd8c49a, 0x8a2f22),
      M.serai('Khan', 'A khan of the bazaar, where the caravans of the desert road unload.', 22, 20, [-1, 0], 0xe2d0a8, 0x2f6a4a),
      M.bath('Old bath', 'A bath of the old city, its domes lit by pierced lanterns.', -22, -20, false),
      M.oil('Oil press', 'Olives from the gardens around the city, pressed for oil.', -36, 2),
    ],
    note: 'A walled city on the road from Damascus to Aleppo, where Khalid ibn al-Walid, the sword of God, is buried under a golden dome.' });
  town({ site: 'hama', culture: 'syrian', shops: ['provisions', 'clothier'], name: 'Hama', walled: true, pray: [], houses: 22, stalls: 6, people: 11, trees: 12,
    marks: [
      M.noria('The great noria', 'A wooden waterwheel of the Orontes, taller than a house, groaning as it lifts water to the gardens.', -18, 16, 0.4),
      M.mosque('Nur al-Din Mosque', 'A mosque of the ruled and striped stone of Syria, with a tall minaret and a court.', 20, 18, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 16 }),
      M.keep('Citadel of Hama', 'The citadel on its hill above the river, with a keep and a deep well.', 20, -20, 8.5, 17, 0xd8c49a, 0x2f7a3a),
      M.serai('Khan', 'A khan beside the river, where the merchants of the Orontes rest.', -32, 22, [1, 0], 0xe2d0a8, 0x2f6a4a),
      M.wellhouse('Spring house', 'A stone house over the spring that feeds the waterwheels.', -34, -2, { color: 0xe2d4b0 }),
    ],
    note: 'A city on the Orontes, famous for its great waterwheels, the norias, whose groaning fills the lanes of the old town.' });
  town({ site: 'aleppo', culture: 'syrian', shops: ['provisions', 'clothier', 'smith', 'armourer', 'spice'], name: 'Aleppo', walled: true, great: true, blocks: 2, pray: [], houses: 44, stalls: 10, people: 18, trees: 18, camels: 3,
    marks: [
      M.keep('Citadel of Aleppo', 'The great castle of Aleppo on its mound above the city, with a gate defended by stone and a palace within.', -34, -26, 12, 24, 0xc9b48a, 0x8a2f22),
      M.ruins('Madrasa Halawiyya', 'A school of the old city, built on the court of a great mosque.', -60, -6, 10),
      M.mosque('Great Mosque of Aleppo', 'The Umayyad mosque of the city, its court paved in stone and its minaret tall and carved.', 34, 26, [0, -1], { w: 18, d: 22, h: 9.5, court: 8, minaret: 20 }),
      M.serai('Khan al-Wazir', 'The khan of the merchants, where the caravans of Mosul, Baghdad and Damascus meet.', 36, -24, [-1, 0], 0xe2d0a8, 0x2f6a4a),
      M.bath('Bath of Yalbugha', 'A bath house of white and striped marble beside the creek.', -36, 24, false),
      M.church('Church of the Forty Martyrs', 'A church of the Christian quarter, kept by the Armenians of the city.', 4, 36, [0, -1], { w: 11, d: 15, h: 7, tile: 0x9a5038, tower: 7 }),
    ],
    note: 'The great city of northern Syria, under the Zengid lords: a mighty citadel, a vast mosque, covered souks and khans full of silk and soap.' });
  town({ site: 'palmyra', culture: 'palmyrene', shops: ['provisions', 'clothier', 'smith'], name: 'Palmyra', pray: [], houses: 20, stalls: 6, people: 11, camels: 5, palms: true, trees: 8,
    marks: [
      M.temple('Temple of Bel', 'The great sanctuary of Bel in the middle of the city, its high court ringed with columns.', -24, 20, [0, -1], { w: 18, d: 26, h: 2.6, cols: 6, broken: true, color: 0xdcc59a }),
      M.pillars('Grand Colonnade', 'The long street of columns that runs through the city, with a stone arch at its head.', 4, 26, 0, 0, 28, 0, 8),
      M.ruins('Roman theatre', 'A small theatre of the Roman city, cut into the hill beside the colonnade.', 24, -4, 10),
      M.tomb('Tower tombs', 'Tomb towers of the merchant families of Palmyra, rising from the hills above the city.', -22, -24, 3.2, 0xdcc59a, 0x9b6a4a),
      M.tents('Desert camp', 'Tents of the Bedouin who bring their camels to the market of the oasis.', 26, -22, 5, 0x4a3a2c),
    ],
    note: 'A city of the desert oasis, with the Temple of Bel, a long colonnade and tower tombs, where the caravan roads of Syria and Iraq meet.' });
  town({ site: 'raqqa', culture: 'mesopotamian', shops: ['provisions', 'clothier'], name: 'Raqqa', walled: true, pray: ['mosque'], houses: 22, stalls: 6, people: 11, palms: true, camels: 3,
    marks: [
      M.keep('Fortress of Raqqa', 'A great brick fortress beside the Euphrates, with round towers and a deep well.', -26, -10, 10, 19, 0xcaa878, 0x232124),
      M.mosque('Great Mosque', 'The old mosque of the city, with a wide court and a minaret of brick.', 44, 10, [0, -1], { w: 14, d: 17, h: 8, court: 7, minaret: 16 }),
      M.serai('Khan', 'A khan beside the river, where the boats and caravans of the Euphrates unload.', -30, 34, [1, 0], 0xd8b888, 0x8a2f22),
      M.oil('Oil press', 'Olives from the gardens of the river, pressed for oil.', 34, 42),
      M.pigeons('Pigeon tower', 'A brick tower for pigeons beside the palm groves.', 40, -34),
    ],
    note: 'A walled town on the Euphrates, of mud brick and burnt brick, with palms and gardens along the river and a great fortress by the water.' });
  { const [x, z] = SITES.qasrhayr.slice(0, 2); shrine('Qasr al-Hayr', x, z, 34, 'A desert castle of the Umayyads, half in ruin, with a court and bath beside the old pilgrim road.', () => {
    ruins(x, z, 18, 18, 6); tank(x + 14, z - 10, 10, 6);
    for (let i = 0; i < 6; i++) {
      const px = x + srand(-24, 24), pz = z + srand(-22, 22);
      if (Terrain.wet(px, pz) || !clearOfRoads(px, pz, 1.2, 1.2, 0, 1.2) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.8, pz), 1)) continue;
      if (Math.abs(px - (x + 14)) < 5 + 1.2 && Math.abs(pz - (z - 10)) < 3 + 1.2) continue;
      palm(px, pz);
    }
  }, 2); }

  /* ----- Iraq ----- */
  town({ site: 'hit', culture: 'mesopotamian', shops: ['provisions'], name: 'Hit', pray: [], houses: 16, stalls: 4, people: 9, palms: true, camels: 2,
    marks: [
      M.bitumen('Bitumen pits', 'Pools of black bitumen welling up from the earth, worked since the days of Babylon and sold for the caulking of boats.', -24, 18),
      M.mosque('Old mosque', 'A small mosque of brick beside the pits.', -38, -14, [1, 0], { w: 12, d: 15, h: 7, court: 6, minaret: 14, color: 0xcaa878 }),
      M.serai('Khan of the pit', 'A khan where the caravans of bitumen rest, their camels laden with skins of pitch.', 10, 40, [-1, 0], 0xd0ab7c, 0x232124),
      M.tank('Rain pool', 'A pool of rain water for the beasts of the caravans.', -26, 40, 10, 6),
    ],
    note: 'A town on the Euphrates famous for its bitumen pits, black pitch bubbling from the earth, used to caulk the ships and boats of Iraq.' });
  town({ site: 'anbar', culture: 'mesopotamian', shops: ['provisions', 'clothier'], name: 'Anbar', pray: [], houses: 20, stalls: 5, people: 10, palms: true, camels: 3,
    marks: [
      M.mosque('Great mosque of Anbar', 'The old mosque of the city, where the first caliphs prayed on their way to Syria.', -20, 20, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.keep('Granary keep', 'A tall brick keep guarding the granaries of the Euphrates, where the grain of the river is stored.', 22, -20, 9, 18, 0xc9a878, 0x232124),
      M.serai('Granary khan', 'A khan of brick where the corn barges of the Euphrates unload their grain.', 22, 18, [-1, 0], 0xd0ab7c, 0x8a2f22),
      M.tank('Canal pool', 'A pool fed by the old canal, where the oxen and camels drink.', -22, -18, 12, 7),
    ],
    note: 'A town of granaries and palm groves on the Euphrates, where the road from Syria comes down to the river and the barges of grain set out.' });
  town({ site: 'baghdad', culture: 'abbasid', shops: ['provisions', 'clothier', 'smith', 'armourer', 'spice', 'stable'], name: 'Baghdad', walled: true, great: true, blocks: 4, pray: [], houses: 68, stalls: 14, people: 26, palms: true, camels: 4, trees: 30,
    marks: [
      M.mosque('Mosque of al-Mansur', 'The first mosque of the round city of the caliphs, its minaret rising over the markets of the west bank.', -34, 30, [0, -1], { w: 18, d: 22, h: 9.5, court: 8, minaret: 20, dome: 0x2f8a9a }),
      M.serai('Abbasid palace', 'The palace of the caliphs, with its great gate, its court and its throne hall above the Tigris.', 36, 34, [-1, 0], 0xd9b788, 0x2f8a8a),
      M.keep('Bab al-Wastani', 'The middle gate of the city wall, with its twin towers and the palace of the caliphs beside it.', -38, -30, 11, 21, 0xc89a6a, 0x232124),
      M.mosque('Nizamiyya madrasa', 'A college founded by the vizier Nizam al-Mulk, where students of every land come to study the law and the sciences.', 38, -28, [-1, 0], { w: 15, d: 18, h: 8, court: 7, minaret: 17, color: 0xd0a878, dome: 0xb8862c }),
      M.tomb('Shrine of the two imams', 'A shrine with a golden dome and tall minarets, glowing above the roofs of the quarter.', 2, 46, 3.6, 0xd8b25a, 0x2f8a8a),
      M.serai('Suq al-Ghazl', 'The great covered market of the city, where silk and cotton cloth, glass and metalwork are sold.', -42, 0, [1, 0], 0xd4ac7c, 0x9b2c22),
    ],
    note: 'The round city of the caliphs on the Tigris: the palace of the Abbasids, the Nizamiyya college, gold-domed shrines, and markets full of the trade of the whole world.' });
  town({ site: 'samarra', culture: 'abbasid', shops: ['provisions'], name: 'Samarra', pray: ['mosque'], houses: 22, stalls: 5, people: 10, palms: true, camels: 2,
    marks: [
      M.spiral('The spiral minaret', 'The Malwiya: a tower of brick with a stair that winds up outside it like a shell, fifty paces high.', -28, 24, 34),
      M.mosque('Great Mosque of Samarra', 'Once the largest mosque in the world, its court of columns beside the old city.', 28, 24, [0, -1], { w: 18, d: 24, h: 9, court: 8, minaret: 14 }),
      M.ruins('Palace ruins', 'Walls and courts of the palaces of the caliphs, half buried in the dust of the Tigris plain.', 30, -30, 14),
      M.serai('Khan', 'A khan of the old pilgrim road beside the ruins.', -52, -10, [1, 0], 0xcf9e6c, 0x232124),
    ],
    note: 'The old capital of the caliphs on the Tigris, with the Great Mosque and the spiral minaret that rises above the plain.' });
  { const [x, z] = SITES.ctesiphon.slice(0, 2);
    shrine('Ctesiphon', x, z, 46, 'The great arch of Taq Kasra, the palace of the Persian kings, still standing over the plain of the Tigris.', () => {
      const spot = roadFreeSpot(x, z, 46, 46, 2.0, 60) || [x, z];
      const [nx, nz] = [0.68, 0.74], face = Math.atan2(nx, nz);
      const archDry = (cx, cz) => {
        for (const s of [-1, 1]) {
          const px = cx + nz * s * 16.2, pz = cz - nx * s * 16.2;
          if (Terrain.wet(px, pz) || !dryFoot(px, pz, 9.5, 12, face)) return false;
        }
        return dryFoot(cx, cz, 42, 12, face);
      };
      let ax = spot[0], az = spot[1];
      if (!archDry(ax, az)) outer: for (let rr = 6; rr <= 72; rr += 6) for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, cx = Math.round(spot[0] + Math.sin(a) * rr), cz = Math.round(spot[1] + Math.cos(a) * rr);
        if (Math.hypot(cx - x, cz - z) > 66) continue;
        if (archDry(cx, cz)) { ax = cx; az = cz; break outer; }
      }
      PLACED.ctesiphon = [ax, az];
      taqArch(ax, az, [0.68, 0.74], { span: 11 });
      ruins(ax + 34, az - 24, 12, 10, 4);
      ruins(ax - 30, az + 30, 10, 8, 3);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * 6.3, px = ax + Math.sin(a) * 40, pz = az + Math.cos(a) * 40;
        if (Terrain.wet(px, pz) || !clearOfRoads(px, pz, 1.2, 1.2, 0, 1.2) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.8, pz), 1)) continue;
        palm(px, pz);
      }
    }, 3, ['christian']); }
  town({ site: 'karbala', culture: 'iraqi', shops: ['provisions', 'clothier'], name: 'Karbala', pray: [], houses: 18, stalls: 5, people: 11, palms: true, camels: 2,
    marks: [
      M.tomb('Shrine of Husayn', 'A shrine with a golden dome and tall minarets over the grave of Husayn, grandson of the Prophet, ringed by a walled court.', -20, 18, 3.8, 0xd8b25a, 0x2f6a6a),
      M.mosque('Courtyard mosque', 'The mosque around the court of the shrine, where pilgrims from every land pray.', 22, 18, [0, -1], { w: 13, d: 16, h: 7.5, court: 6.5, minaret: 17, dome: 0xd8b25a }),
      M.serai('Khan of the pilgrims', 'A khan where the pilgrim caravans rest before they enter the holy city.', 4, -42, [0, 1], 0xd4ae80, 0x2f6a6a),
      M.tank('Pool', 'A pool of water for the pilgrims and their beasts.', -22, -18, 12, 7),
    ],
    note: 'A holy city of the Muslims, where Husayn, grandson of the Prophet, is buried under a golden dome that shines across the plain.' });
  town({ site: 'kufa', culture: 'iraqi', shops: ['provisions', 'clothier'], name: 'Kufa', pray: ['mosque'], houses: 22, stalls: 5, people: 11, palms: true, camels: 2,
    marks: [
      M.mosque('Great Mosque of Kufa', 'One of the first mosques of Islam, built beside the palace of the governor, its court wide and its minarets high.', -30, -30, [0, -1], { w: 16, d: 20, h: 8.5, court: 8, minaret: 17, dome: 0x2f6a6a }),
      M.keep('Kufa fort', 'A brick keep beside the mosque, from which the governors of Iraq watched the desert road.', 22, -20, 9, 18, 0xd4ae80, 0x2f6a6a),
      M.serai('Khan of the pilgrims', 'A khan where the pilgrims and merchants of the Euphrates rest.', 46, 6, [-1, 0], 0xd8b888, 0x2f6a6a),
      M.tomb('Shrine of Muslim ibn Aqil', 'A domed shrine over the grave of Muslim ibn Aqil, a martyr of the house of the Prophet.', -22, -20, 3.0, 0x7fa898, 0x2f6a6a),
    ],
    note: 'One of the first cities of Islam in Iraq, on the Euphrates: the Great Mosque where Ali prayed, and the old palace of the governors.' });
  town({ site: 'najaf', culture: 'iraqi', shops: ['provisions'], name: 'Najaf', pray: [], houses: 16, stalls: 4, people: 11, palms: true, camels: 2,
    marks: [
      M.tomb('Shrine of Ali', 'The golden dome of the shrine of Ali, cousin and son-in-law of the Prophet, a place of pilgrimage for the Muslims of the world.', -18, 16, 4.0, 0xd8b25a, 0x2f6a6a),
      M.mosque('The courtyard mosque', 'The mosque that rings the court of the shrine, its minarets covered in blue tiles.', 20, 16, [0, -1], { w: 12, d: 15, h: 7, court: 6, minaret: 18, dome: 0xd8b25a }),
      M.serai('Khan', 'A khan where the pilgrims and students of the shrine find rest.', 32, -22, [-1, 0], 0xd4ae80, 0x2f6a6a),
      M.tank('Pool', 'A pool of rain water for the pilgrims and their camels.', -20, -16, 10, 6),
    ],
    note: 'The holy city of the Muslims of Iraq, where Ali, cousin of the Prophet, lies under a golden dome.' });
  { const [x, z] = SITES.babylon.slice(0, 2);
    shrine('Babylon', x, z, 44, 'The ruins of Babylon on the Euphrates: walls of mud brick and the gate of Ishtar, where the processional way once passed.', () => {
      ruins(x, z, 26, 26, 8);
      pillarStreet(x - 14, z + 22, x + 14, z + 22, 7);
      block('stone', x, z - 20, 16, 11, 3.2, 0x3a6a8a);
      for (const s of [-1, 1]) block('stone', x + s * 9, z - 20, 2.6, 13, 3.6, 0x3a6a8a);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * 6.3, px = x + Math.sin(a) * 36, pz = z + Math.cos(a) * 36;
        if (Terrain.wet(px, pz) || !clearOfRoads(px, pz, 1.2, 1.2, 0, 1.2) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.8, pz), 1)) continue;
        palm(px, pz);
      }
    }, 3, ['jewish']); }

  // outlaws' camps in the wild places of the east
  lift = 0;
  for (const [x, z] of [[3050, -1600], [5000, -800], [5950, -2650], [7300, 200]]) { BANDIT_CAMPS.push([x, z]); camp(x, z, 0x3a2a2a, 5); }
}

/* ---------- apartments and shops ---------- */
// where the rooms to let and the shops have been put: homes.js sells the one, frontier.js mans the other
const APARTMENTS = [], SHOPS = [];

// one walk-in room with its door on the side `way`; `at` turns (across, back) from its middle into the world
function cell(x, z, across, depth, h, way, color, kind = 'plaster') {
  const [nx, nz] = way, T = 0.3, flat = nx === 0;
  const w = flat ? across : depth, d = flat ? depth : across, was = lift;
  lift = footBase(x, z, w, d, 0, 0.24);
  const at = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  const piece = (a, b, wide, deep, y0, y1, blocks = true) => {
    const [px, pz] = at(a, b), lx = flat ? wide : deep, lz = flat ? deep : wide;
    add(kind, box(lx, y1 - y0, lz), px, (y0 + y1) / 2, pz, color);
    if (blocks) solid(px, pz, lx, lz, y1).wall = true;
  };
  const half = across / 2, out = depth / 2, gap = (across - DOORWAY * 2) / 2;
  piece(0, out - T / 2, across, T, 0, h);                                   // the back
  for (const s of [-1, 1]) {
    piece(s * (half - T / 2), 0, T, depth - T * 2, 0, h);                   // the sides
    piece(s * (DOORWAY + gap / 2), -(out - T / 2), gap, T, 0, h);           // either side of the door
  }
  piece(0, -(out - T / 2), DOORWAY * 2, T, 2.14, h, false);                 // over it
  add('paving', box(w - T * 2, 0.05, d - T * 2), x, 0.03, z, 0xc9b48a);
  add('wood', box(w, 0.2, d), x, h, z, 0x8a6a42);
  const face = Math.atan2(nx, nz), put = (k, geo, a, b, y, c) => { const [px, pz] = at(a, b); add(k, geo, px, y, pz, c, face); };
  put('stone', new THREE.TorusGeometry(0.66, 0.13, 5, 10, Math.PI), 0, -out - 0.04, 2.14, STONE2);
  for (const s of [-1, 1]) put('stone', box(0.18, 2.14, 0.2), s * 0.72, -out - 0.04, 1.07, STONE2);
  shells.push({ x, z, w, d, h, kind, color, sides: [], way: { nx, nz, at: 0, out }, base: lift });
  mapShapes.big.push({ x, z, w, d, c: '#9a8a78' });
  noteStruct('room', x, z, w, d, 0, lift);
  lift = was;
  return { at, put, door: at(0, -out) };
}

// three doors on the street and a floor of rooms above
function apartmentBlock(x, z, way, town) {
  const [nx, nz] = way, flat = nx === 0, color = [0xeed9ae, 0xe2c490, 0xd9b788, 0xf2e4c2][Math.floor(srand(0, 4))];
  const was = lift, bw = flat ? 15.4 : 6.4, bd = flat ? 6.4 : 15.4;
  lift = footBase(x, z, bw, bd, 0, 0.24);
  for (const k of [-1, 0, 1]) {
    const c = cell(x + nz * k * 5, z - nx * k * 5, 5, 6, 3.2, way, color);
    furnishing = true;
    c.put('cloth', box(1.1, 0.3, 2), 1.5, 1.4, 0.2, 0x7a2a2a);      // a bed
    c.put('cloth', box(1.8, 0.02, 1.4), -0.4, 0.4, 0.07, 0x243a63);   // a rug
    c.put('plain', new THREE.SphereGeometry(0.28, 6, 4).scale(1, 1.3, 1), -1.8, 2.2, 0.38, 0xb0643a);
    furnishing = false;
    APARTMENTS.push({ town, x: c.door[0], z: c.door[1], nx, nz });
  }
  const put = (kind, geo, a, b, y, c, tileAt = null) => add(kind, geo, x + nz * a - nx * b, y, z - nx * a - nz * b, c, Math.atan2(nx, nz), tileAt);
  put('plaster', box(15, 3, 6), 0, 0, 4.8, color);
  put('stone', box(15.4, 0.4, 6.4), 0, 0, 6.5, STONE2);
  put('stone', box(15.1, 0.18, 6.1), 0, 0, 3.32, STONE2);                  // a stone course marking the upper floor
  for (const a of [-5, 0, 5]) {   // shuttered windows, flush with the wall
    put('plain', box(0.9, 1.2, 0.1), a, -3.02, 4.7, 0x2b1d14);
    if (hr() < 0.6) put('lamp', box(0.78, 1.06, 0.03), a, -3.09, 4.7, 0xffc060, DECOR_TILE);
    put('stone', box(1.3, 0.14, 0.2), a, -3.08, 4.03, STONE2);
    put('stone', box(1.2, 0.16, 0.12), a, -3.05, 5.38, STONE2);
    for (const s of [-1, 1]) put('wood', box(0.45, 1.2, 0.08), a + s * 0.72, -3.05, 4.7, [0x3f6a6a, 0x8a4a2a, 0x5a7a3a][(a + 5) / 5]);
  }
  // a shaded arcade over the shop doors, with hanging lamps
  for (let k = -1; k <= 1; k++) {
    const a = k * 4.8;
    put('cloth', box(4.8, 0.07, 2.1).rotateX(0.18), a, -4.1, 3.05, k % 2 ? 0xe8dcc0 : [0x9b3224, 0x2f5573, 0x2f6a46][Math.floor(hr(0, 3))]);
  }
  for (const a of [-7.1, -2.4, 2.4, 7.1]) {
    put('wood', cyl(0.07, 0.08, 3.0, 6), a, -5.1, 1.5, 0x5a3a1c);
    const qx = x + nz * a - nx * -5.1, qz = z - nx * a - nz * -5.1;
    solid(qx, qz, 0.22, 0.22, 3.0);
  }
  put('wood', box(0.05, 0.35, 0.05), 0, -4.0, 2.75, 0x3a2414); put('lamp', ball(0.09, 8), 0, -4.0, 2.55, 0xffc060);
  // a timber balcony on the upper floor
  put('wood', box(9.5, 0.12, 0.85), 0, -3.55, 4.0, 0x7a5030);
  for (const a of [-4.5, -1.5, 1.5, 4.5]) put('wood', box(0.1, 1.0, 0.1), a, -3.95, 4.35, 0x6a4424);
  put('wood', box(9.5, 0.09, 0.09), 0, -3.55, 4.35, 0x6a4424);
  for (let a = -4.4; a <= 4.4; a += 1.1) put('wood', box(0.06, 0.85, 0.06), a, -3.95, 4.35, 0x8a6a42);
  put('cloth', box(9.8, 0.06, 1.2).rotateX(0.18), 0, -2.65, 3.95, [0x9b3224, 0x2f5573, 0x2f6a46][Math.floor(hr(0, 3))]);
  // roof parapet and a cloth banner on the front
  for (let a = -6.8; a <= 6.8; a += 3.0) put('stone', box(0.8, 0.34, 0.34), a, -3.0, 6.75, STONE2);
  put('wood', box(1.0, 0.08, 0.08), -6.2, -3.12, 5.5, 0x4a3018, DECOR_TILE);
  put('cloth', box(0.78, 1.5, 0.06), -6.2, -3.14, 4.7, [0x9b3224, 0x2f5573, 0x2f6a46, 0xb8862c][Math.floor(hr(0, 4))], DECOR_TILE);
  noteStruct('apartment', x, z, bw, bd, 0, lift);
  lift = was;
}

// a shop you walk into: an awning, a sign, a counter and the keeper behind it
function shopRoom(x, z, way, kind, town) {
  const was = lift, bw = way[0] ? 6 : 7, bd = way[0] ? 7 : 6;
  lift = footBase(x, z, bw, bd, 0, 0.24);
  const c = cell(x, z, 7, 6, 3.6, way, [0xf2e4c2, 0xe8cfa6, 0xeed9ae][SHOPS.length % 3]);
  const tint = { provisions: 0x5a7a3a, smith: 0x55555c, armourer: 0x2f4a7a, clothier: 0x8a2a24, spice: 0xc8761e, linen: 0xe4d6b4, stable: 0x7a5a2c }[kind];
  const awning = [x + way[0] * 3.7, z + way[1] * 3.7];
  add('cloth', box(way[0] ? 1.4 : 5, 0.1, way[0] ? 5 : 1.4), awning[0], 2.75, awning[1], tint);
  for (let k = -1; k <= 1; k++) {
    const off = k * 1.6;
    add('cloth', box(way[0] ? 1.44 : 1.6, 0.07, way[0] ? 1.6 : 1.44), awning[0] + (way[0] ? 0 : off), 2.78, awning[1] + (way[0] ? off : 0), k % 2 ? 0xe8dcc0 : tint);
  }
  for (const s of [-2.35, 2.35]) { c.put('wood', cyl(0.07, 0.08, 2.75, 8), s, -4.28, 1.375, 0x6a4424); const [qx, qz] = c.at(s, -4.28); solid(qx, qz, 0.2, 0.2, 2.75); }   // posts to hold it up
  c.put('wood', box(1.3, 0.44, 0.1), 0, -3.12, 3.05, 0x8a5c34);
  c.put('cloth', box(0.95, 0.22, 0.12), 0, -3.14, 3.05, tint);
  c.put('gold', box(0.24, 0.24, 0.14), 0, -3.16, 3.05, 0xd8b050);
  // a hanging lantern and a jar set out by the door
  c.put('wood', box(0.05, 0.35, 0.05), 1.9, -4.0, 2.55, 0x3a2414);
  c.put('lamp', ball(0.09, 8), 1.9, -4.0, 2.35, 0xffc060);
  const [gx, gz] = c.at(-2.1, -4.1);
  add('plain', sphereG(0.18, 6, 4).scale(1, 1.25, 1), gx, 0.3, gz, 0xb0643a);
  add('plain', cyl(0.09, 0.08, 0.1, 6), gx, 0.56, gz, 0x9a5430);
  furnishing = true;
  const [bx, bz] = c.at(0, 0.6), flat = way[0] === 0;
  add('wood', box(flat ? 3.6 : 0.7, 1, flat ? 0.7 : 3.6), bx, 0.5, bz, 0x7a5030);
  solid(bx, bz, flat ? 3.6 : 0.7, flat ? 0.7 : 3.6, 1);
  for (let i = 0; i < 7; i++) {
    const a = -2.4 + i * 0.8;
    c.put('wood', box(0.8, 0.07, 0.4), a, 2.5, 1.6, 0x6a4424);
    if (kind === 'smith') c.put('plain', box(0.07, 1, 0.04), a, 2.6, 2.2, 0xb8bcc4);
    else if (kind === 'armourer') c.put('plain', cyl(0.3, 0.3, 0.07, 12).rotateX(Math.PI / 2), a, 2.6, 2.2, i % 2 ? 0x8a2a24 : 0x9aa0a8);
    else if (kind === 'clothier' || kind === 'linen') c.put('cloth', box(0.5, 1.1, 0.08), a, 2.6, 2.1, [0x8a2a24, 0x243a63, 0x4a5a2c, 0xd9d0bc][i % 4]);
    else c.put('plain', new THREE.SphereGeometry(0.2, 6, 4).scale(1, 1.3, 1), a, 2.5, 1.85, [0xb0643a, 0x9a5430, 0xc07a48][i % 3]);
  }
  furnishing = false;
  const [px, pz] = c.at(0, 1.7);
  SHOPS.push({ kind, town, x: px, z: pz, face: Math.atan2(way[0], way[1]) });
  noteStruct('shop', x, z, bw, bd, 0, lift);
  lift = was;
}

/* Egypt's markets: more rooms to let, shops of their own and open bazaars, set in whatever ground the
   towns have left. It runs after them and puts the dice back, so nothing already built moves. */
const BAZAARS = [], NILOMETER = [];
function buildBazaars() {
  const kept = seed;
  const add_ = { 'Cairo': [4, ['spice', 'linen', 'stable'], 2], 'Fustat': [2, ['spice', 'linen'], 1], 'Alexandria': [3, ['spice', 'linen'], 1],
    'Damietta': [1, ['linen'], 1], 'Bilbeis': [1, ['stable'], 1],
    'Jerash': [1, ['spice'], 1], 'Gadara': [1, [], 1], 'Amman': [2, ['stable'], 1], 'Madaba': [1, [], 1], 'Petra': [1, ['spice'], 1], 'Ayla': [1, ['stable'], 1],
    'Bosra': [1, ['stable'], 1], 'Damascus': [4, ['spice', 'stable', 'clothier'], 2], 'Homs': [1, ['spice'], 1], 'Hama': [1, [], 1],
    'Aleppo': [3, ['clothier', 'spice'], 2], 'Palmyra': [1, ['spice'], 1], 'Raqqa': [1, ['stable'], 1],
    'Hit': [1, [], 1], 'Anbar': [1, ['stable'], 1], 'Baghdad': [4, ['spice', 'stable', 'clothier'], 2], 'Samarra': [1, [], 1],
    'Karbala': [1, [], 1], 'Kufa': [1, ['stable'], 1], 'Najaf': [1, [], 1],
    'Medina': [2, ['spice', 'stable'], 1], 'Sanaa': [2, ['spice', 'clothier'], 1], 'Aden': [2, ['spice', 'stable'], 1], 'Muscat': [2, ['spice', 'stable'], 1],
    'Tyre': [1, ['clothier'], 1], 'Antioch': [2, ['spice', 'stable'], 1], 'Edessa': [1, ['clothier'], 1], 'Mosul': [2, ['spice', 'stable'], 1],
    'Tabriz': [2, ['spice', 'clothier'], 1], 'Isfahan': [2, ['spice', 'clothier'], 1], 'Shiraz': [1, ['spice'], 1], 'Nishapur': [1, ['spice'], 1],
    'Hofuf': [1, ['stable'], 1] };
  for (const [name, [blocks, shops, markets]] of Object.entries(add_)) {
    const t = TOWNS.find(t => t.name === name);
    lift = height(t.x, t.z);
    const free = (px, pz, hw, hd, fx, fz) => {
      if (Math.hypot(px - t.x, pz - t.z) + Math.hypot(hw, hd) > t.r - 7) return false;
      if (!clearOfRoads(px, pz, hw * 2 + 0.6, hd * 2 + 0.6, 0, 1.5)) return false;
      const clear = (x, z, pad) => !inHouse(x, z, pad) && !Terrain.wet(x, z) && !platformAt(x, z)
        && !insideSolid(new THREE.Vector3(x, height(x, z) + 0.5, z), pad) && Math.hypot(x - t.x, z - t.z) > 17 && Math.hypot(x - t.x + 10, z - t.z - 14) > 9;
      for (let i = -hw - 1; i <= hw + 1; i += 1.5) for (let k = -hd - 1; k <= hd + 1; k += 1.5) if (!clear(px + i, pz + k, 1) || fromRoad(px + i, pz + k) < 4) return false;
      return clear(fx, fz, 1.2);
    };
    const lay = (across, deep, build) => { const at = plot(t.x, t.z, 20, t.r, across, deep, free); if (at) build(at); };
    for (let i = 0; i < shops.length; i++) lay(7, 6, at => shopRoom(at.x, at.z, at.way, shops[i], name));
    for (let i = 0; i < markets; i++) lay(14, 5, at => bazaar(at.x, at.z, at.way, name));
    for (let i = 0; i < blocks; i++) lay(15, 7, at => apartmentBlock(at.x, at.z, at.way, name));
  }
  // the Nilometer, where the flood is measured, on the bank between Cairo and Fustat
  lift = 0;
  const nz = 8640, nx0 = nileX(0, nz) + 30;
  let nx = nx0;
  while (Terrain.wet(nx, nz) && nx < nx0 + 180) nx += 2;
  nx += 6;
  lift = footBase(nx, nz, 7.4, 7.4, 0, 0.22);
  noteStruct('nilometer', nx, nz, 7.4, 7.4, 0, lift);
  for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { add('marble', cyl(0.28, 0.32, 3.4, 10), nx + dx, 1.7, nz + dz, 0xe8dcc0); solid(nx + dx, nz + dz, 0.7, 0.7, 3.4); }
  add('stone', box(7.4, 0.5, 7.4), nx, 3.65, nz, SAND);
  dome('lead', nx, 3.9, nz, 2.6, 0x8d97a0);
  add('stone', box(3.2, 0.5, 3.2), nx, 0.25, nz, STONE2);
  add('marble', cyl(0.34, 0.34, 2.8, 8), nx, 1.9, nz, 0xf2ead8);
  for (let i = 0; i < 9; i++) add('plain', box(0.74, 0.05, 0.1), nx, 0.7 + i * 0.28, nz + 0.35, 0x4a3a2a);
  solid(nx, nz, 3.2, 3.2, 3.2);
  NILOMETER.push(nx, nz);
  lift = 0;
  seed = kept;
}
// a covered row of stalls, facing into the town
function bazaar(x, z, way, town) {
  const [nx, nz] = way, face = Math.atan2(nx, nz), flat = nx === 0, was = lift;
  const bw = flat ? 10.4 : 4.6, bd = flat ? 4.6 : 10.4;
  lift = footBase(x, z, bw, bd, 0, 0.24);
  noteStruct('bazaar', x, z, bw, bd, 0, lift);
  const at = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  const put = (kind, geo, a, b, y, c) => { const [px, pz] = at(a, b); add(kind, geo, px, y, pz, c, face); };
  put('paving', box(bw + 1.4, 0.06, bd + 1.4), 0, 0, 0.04, 0xc9b48a);
  const cloths = [0xb8432f, 0x2f6f8f, 0xd8a43a, 0x6f8a3a, 0x7a3f6a], heaps = [0xc8562a, 0xe0a82c, 0x8a3a20, 0x7a9a3a, 0xd8c090];
  const sellers = [];
  for (let i = 0; i < 4; i++) {
    const a = -4.95 + i * 3.3;
    put('wood', box(2.6, 0.9, 0.9), a, -0.6, 0.45, 0x7a5030);
    const [px, pz] = at(a, -0.6);
    solid(px, pz, flat ? 2.6 : 0.9, flat ? 0.9 : 2.6, 0.9);
    for (let k = -1; k <= 1; k++) {
      put('wood', cyl(0.3, 0.24, 0.22, 10), a + k * 0.8, -0.6, 1.0, 0xb08a58);
      put('plain', domeGeo(0.27, 10), a + k * 0.8, -0.6, 1.1, heaps[(i + k + 6) % 5]);
    }
    for (const s of [-1.45, 1.45]) for (const b of [-1.7, 1.7]) { put('wood', cyl(0.06, 0.07, 2.7, 6), a + s, b, 1.35, 0x6a4424); const [qx, qz] = at(a + s, b); solid(qx, qz, 0.22, 0.22, 2.6); }
    const cc = cloths[(i + SHOPS.length) % 5];
    put('cloth', box(3.1, 0.07, 3.7), a, 0, 2.73 + (i % 2) * 0.04, cc);
    for (let k = -1; k <= 1; k++) put('cloth', box(0.98, 0.055, 3.74), a + k * 0.98, 0, 2.76 + (i % 2) * 0.04, k % 2 ? 0xe8dcc0 : cc);
    put('lamp', ball(0.11, 8), a, -1.5, 2.45, 0xffd080);
    // a small painted sign at the end of the stall
    put('wood', box(0.72, 0.42, 0.08), a + 1.45, -1.55, 1.9, 0x6a4424);
    put('cloth', box(0.48, 0.22, 0.05), a + 1.45, -1.6, 1.9, cc);
    put('gold', box(0.12, 0.12, 0.06), a + 1.45, -1.64, 1.9, 0xd8b050);
    sellers.push([...at(a, 0.7), face]);
  }
  BAZAARS.push({ town, x, z, way, sellers, front: at(0, -3.4) });
  lift = was;
}

/* Find open ground for a building `across` wide and `deep` deep, near (cx, cz) and facing it. */
function plot(cx, cz, from, to, across, deep, free) {
  for (let out = from; out <= to; out += 3) for (let i = 0; i < 24; i++) {
    const a = i * 2.4, x = Math.round(cx + Math.sin(a) * out), z = Math.round(cz + Math.cos(a) * out);
    const way = Math.abs(x - cx) > Math.abs(z - cz) ? [x < cx ? 1 : -1, 0] : [0, z < cz ? 1 : -1];
    const hw = (way[0] ? deep : across) / 2, hd = (way[0] ? across : deep) / 2;
    const front = [x + way[0] * (hw + 1.8), z + way[1] * (hd + 1.8)];
    if (free(x, z, hw, hd, ...front)) return { x, z, way, hw, hd, front };
  }
  return null;
}

/* ---------- The wider world: Upper Egypt, the Hijaz and Mecca, the Persian Gulf, Anatolia and Cyprus ---------- */
function buildNewLands() {
  /* ----- Upper Egypt, along the Nile ----- */
  const nileQuay = (name, z, size, note) => quaySpot(name, { size, note });
  town({ site: 'benisuef', name: 'Beni Suef', culture: 'nilevalley', shops: ['provisions', 'clothier'], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, marks: [M.pigeons('Beni Suef pigeon towers', 'Tall mudbrick towers that house the pigeons of the fields.', 0, 54, 18), M.tank('The old reservoir', 'A stone tank that holds the flood water of the Nile.', 38, -26), M.serai('Khan of Beni Suef', 'A modest khan for the river traders and the caravans to the Red Sea.', 0, 76, [0, 1], 0xd9b688, 0x2a7078)] });
  nileQuay('Beni Suef', 3630, 1, 'River boats load cotton, grain and pottery on the Nile.');

  town({ site: 'minya', name: 'Minya', culture: 'nilevalley', shops: ['provisions', 'clothier'], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, marks: [M.pigeons('Minya pigeon towers', 'Pigeon towers stand over the flat roofs like small forts.', 0, 54, 18), M.tomb('Rock-cut tombs of Minya', 'Tombs cut into the eastern cliffs by the people of the middle Nile.', 42, -36, 8, 0xcf9f6a, 0x2f7a80), M.wellhouse('The travellers’ well', 'Cool water from the desert road, offered to every passer-by.', 0, 74, { color: 0xd6b182 })] });
  nileQuay('Minya', 3860, 1, 'A landing for the grain and sugar boats of the middle Nile.');

  town({ site: 'asyut', name: 'Asyut', culture: 'nilevalley', great: true, shops: ['provisions', 'clothier', 'spice'], pray: ['mosque'], houses: 20, stalls: 5, people: 12, palms: true, camels: 2, marks: [M.pigeons('Asyut pigeon towers', 'Asyut is known for its tall honey-coloured pigeon towers.', 0, 56, 20), M.serai('Khan of Asyut', 'Caravans from the oases and the Red Sea rest their camels here.', 0, 76, [0, 1], 0xd9b688, 0x1f4a7a), M.tank('The flood basin', 'A broad basin that keeps the water of the August flood.', 40, -28)] });
  nileQuay('Asyut', 4200, 1, 'Boats take on grain, dates and linen for Cairo and the delta.');

  town({ site: 'qus', name: 'Qus', culture: 'nilevalley', shops: ['provisions'], houses: 13, stalls: 3, people: 9, palms: true, marks: [M.pigeons('Qus pigeon towers', 'Small towers of mud and palm wood above the roofs.', 0, 48, 16), M.wellhouse('The caravanserai well', 'The old road from Qus to the Red Sea starts beside this well.', 0, 68, { color: 0xd2a878 }), M.tank('The potter’s pool', 'Qus clay is worked into water jars beside this pool.', 34, -24)] });
  nileQuay('Qus', 4860, 1, 'A small river landing for the caravans that cross to the Red Sea.');

  town({ site: 'luxor', name: 'Luxor', culture: 'nilevalley', great: true, shops: ['provisions', 'clothier', 'spice'], pray: ['mosque'], houses: 24, stalls: 6, people: 14, palms: true, camels: 2, marks: [M.temple('The great temple of Luxor', 'Colossal columns and painted walls stand on the east bank, open to the sky.', 0, 52, [0, 1], { color: 0xd9b688, accent: 0xc98a58, rows: 6 }), M.pigeons('Luxor pigeon towers', 'Pigeon towers keep watch over the flat roofs of the town.', 0, 74, 20), M.serai('Khan of Luxor', 'A resting place for pilgrims and traders on their way up the Nile.', 42, -34, [1, 0], 0xdcc09a, 0x9b5a2a)] });
  const qLuxor = nileQuay('Luxor', 5200, 2, 'River boats leave for Cairo and Aswan from the east bank.');
  shipyardYard('Luxor', qLuxor, -1);

  town({ site: 'aswan', name: 'Aswan', culture: 'nilevalley', great: true, walled: true, shops: ['provisions', 'clothier', 'spice'], pray: ['mosque'], houses: 20, stalls: 6, people: 12, palms: true, camels: 2, marks: [M.temple('Temple of the island', 'A graceful temple of sandstone columns beside the first cataract.', 0, 52, [0, 1], { color: 0xe2c090, accent: 0x2f8a8a, rows: 5 }), M.tank('The cataract pools', 'Granite rocks divide the river into rushing channels here.', 40, -28), M.serai('Khan of the southern road', 'The last khan before the Sudan road; traders buy dates, ivory and gold dust.', 0, 74, [0, 1], 0xdcc09a, 0x9b5a2a)] });
  const qAswan = nileQuay('Aswan', 6200, 2, 'Small boats and feluccas work the first cataract and the upper Nile.');
  shipyardYard('Aswan', qAswan, -1);

  /* ----- The Hijaz, the Red Sea coast and Mecca ----- */
  town({ site: 'tabuk', name: 'Tabuk', culture: 'hejazi', shops: ['provisions', 'stable'], houses: 16, stalls: 4, people: 9, palms: true, camels: 3, marks: [M.keep('Fort of Tabuk', 'A square fort of dark stone guards the road between Syria and the Hijaz.', 0, 52, 10, 18, 0xc9a882, 0x6a4a3a), M.wellhouse('The well of Tabuk', 'Deep water in a dry country; the caravans water their camels here.', 38, -26, { color: 0xd8b88a }), M.serai('Khan of the northern road', 'A stopping place for the Syrian pilgrim caravan.', 0, 74, [0, 1], 0xdab88a, 0x9b3224)] });

  town({ site: 'yanbu', name: 'Yanbu', culture: 'hejazi', walled: true, shops: ['provisions', 'clothier', 'smith'], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, marks: [M.fish('Yanbu fish market', 'Fishing boats bring red mullet, hamour and dried shark to the quay.', 36, -24, 0xd8b88a), M.serai('Khan of Yanbu', 'Merchants store coffee, dates and cotton in its shaded arcades.', 0, 74, [0, 1], 0xdab88a, 0x1f4a5a), M.mosque('The old mosque of Yanbu', 'A plain stone mosque with a low minaret beside the souk.', 0, 52, [0, 1], { color: 0xdcc09a, accent: 0x1f4a5a })] });
  const qYanbu = quaySpot('Yanbu', { size: 3, note: 'Dhows bring goods from Egypt and the Sudan and carry pilgrims to Jeddah.' });
  shipyardYard('Yanbu', qYanbu, 1);

  town({ site: 'jeddah', name: 'Jeddah', culture: 'hejazi', walled: true, great: true, shops: ['provisions', 'clothier', 'spice', 'stable'], pray: ['mosque'], houses: 28, stalls: 8, people: 16, palms: true, camels: 3, marks: [M.fish('The fish quay', 'The harbour is busy with dhows and the boats of the pearl fishers.', 40, -28, 0xd4aa78), M.serai('Khan of the sea', 'The great khan by the gate where the pilgrim caravans gather.', 0, 78, [0, 1], 0xdcc09a, 0x9b3224), M.mosque('The old mosque of Jeddah', 'A coral-stone mosque with a slender minaret above the souk.', 0, 54, [0, 1], { color: 0xe2c9a0, accent: 0x1f4a5a }) ] });
  const qJeddah = quaySpot('Jeddah', { size: 3, note: 'The main port of the Red Sea: pilgrims land here, and goods come from Ayla, Yanbu, Aswan and beyond.' });
  shipyardYard('Jeddah', qJeddah, 1);

  town({ site: 'mecca', name: 'Mecca', culture: 'hejazi', great: true, faiths: ['muslim'], shops: ['provisions', 'clothier', 'spice', 'stable'], houses: 44, stalls: 12, people: 24, palms: true, camels: 4, marks: [M.sanctuary('The Sacred Sanctuary', 'The great open court of the sanctuary: arcades, lamps and minarets around a veiled house. Pilgrims circle the house in prayer; visitors walk the outer courts and markets only.', 0, -12, [0, 1]), M.serai('Khan of the pilgrims', 'A vast khan of arcades and storerooms where pilgrim caravans rest and trade.', 74, 0, [1, 0], 0xe2c9a0, 0x1f4a5a), M.wellhouse('The ancient well', 'Cool water in the valley, shaded by old palms.', 0, 78, { color: 0xe2c9a0 })] });

  town({ site: 'taif', name: 'Taif', culture: 'hejazi', great: false, shops: ['provisions', 'clothier'], houses: 18, stalls: 5, people: 10, camels: 2, marks: [M.wellhouse('The springs of Taif', 'Cold spring water runs in stone channels through the orchards.', 0, 58, { color: 0xe0c8a0, spring: true }), M.serai('Khan of the roses', 'Rose-water, dried roses and honey are sold in the shade of this khan.', 0, 78, [0, 1], 0xdcc09a, 0xa04a5a), M.mosque('The hill mosque', 'A small stone mosque on the cool heights above the valley.', 36, -26, [1, 0], { color: 0xe2c9a0, accent: 0x6f9a90 })] });

  /* ----- The Persian Gulf ----- */
  town({ site: 'basra', name: 'Basra', culture: 'gulfi', walled: true, great: true, shops: ['provisions', 'clothier', 'smith', 'stable', 'spice'], houses: 32, stalls: 9, people: 16, palms: true, camels: 3, marks: [M.mosque('The great mosque of Basra', 'A wide court and a tall minaret of baked brick above the date markets.', 0, 54, [0, 1], { color: 0xe8d6b6, accent: 0x2f7a8a }), M.serai('Khan of the date traders', 'Date merchants from the Shatt al-Arab keep their stores here.', 0, 78, [0, 1], 0xe2cfa8, 0x9b2c22), M.bath('The warm baths of Basra', 'Steam rooms and cooling rooms near the souk.', 42, -28, true), M.keep('The old fort', 'A low fort of mudbrick and stone guards the river approach.', 44, 28, 10, 18, 0xd6be94, 0x2f7a8a)] });
  const qBasra = quaySpot('Basra', { size: 3, note: 'Big river dhows and sea dhows meet here, loading dates, pearls and Indian spices.' });
  shipyardYard('Basra', qBasra, 1);

  town({ site: 'ubulla', name: 'Ubulla', culture: 'gulfi', shops: ['provisions', 'clothier'], houses: 18, stalls: 5, people: 10, palms: true, camels: 2, marks: [M.fish('Ubulla fish quay', 'Fishermen sell fresh and dried fish beside the creek.', 36, -24, 0xe2cfa8), M.serai('Khan of Ubulla', 'The old khan of the lower river, once the harbour of the whole gulf.', 0, 74, [0, 1], 0xe2cfa8, 0x1f5f6a), M.mosque('The creek mosque', 'A whitewashed mosque with a windcatcher beside the water.', 0, 52, [0, 1], { color: 0xf0e4cc, accent: 0x1f5f6a }), M.tank('The boatbuilders’ yard', 'Frames of teak and palm rib lie beside the creek.', 40, -30)] });
  quaySpot('Ubulla', { size: 2, note: 'Small dhows and bellams unload fish, dates and rice at Ubulla creek.' });

  town({ site: 'qatif', name: 'Qatif', culture: 'gulfi', shops: ['provisions'], houses: 18, stalls: 5, people: 10, palms: true, camels: 2, marks: [M.fish('Qatif fish quay', 'Pearl divers and fishers gather on the shore at dawn.', 38, -24, 0xe2cfa8), M.mosque('The oasis mosque', 'A simple whitewashed mosque among the date gardens.', 0, 52, [0, 1], { color: 0xf0e4cc, accent: 0x2f7a8a }), M.serai('Khan of the pearl merchants', 'Pearls and dates are weighed in the shade of its arcade.', 0, 74, [0, 1], 0xe2cfa8, 0x1f5f6a), M.pigeons('Qatif pigeon towers', 'Tall pale towers rise above the gardens of the oasis.', 36, -26, 18)] });
  quaySpot('Qatif', { size: 2, note: 'Pearl fishers and date boats work the shallows off Qatif.' });

  town({ site: 'hormuz', name: 'Hormuz', culture: 'gulfi', walled: true, shops: ['provisions', 'clothier', 'smith'], houses: 20, stalls: 6, people: 12, palms: true, camels: 2, marks: [M.keep('The fort of Hormuz', 'A hot, salty fort of stone that guards the narrow strait.', 0, 52, 10, 18, 0xe2cfa8, 0x9b2c22), M.mosque('The harbour mosque', 'A whitewashed mosque with a windcatcher above the beach.', 0, 54, [0, 1], { color: 0xf6eedc, accent: 0x2f7a8a }), M.serai('Khan of the strait', 'Indian cloth, Chinese porcelain and Arabian horses pass through this khan.', 42, -28, [1, 0], 0xe8d6b6, 0x6a2f62), M.fish('Hormuz fish beach', 'Boats bring tuna and sardines to the beach below the fort.', 38, 28, 0xe2cfa8)] });
  const qHormuz = quaySpot('Hormuz', { size: 2, note: 'Dhows cross the strait to the Persian shore and east to India.' });
  shipyardYard('Hormuz', qHormuz, -1);

  /* ----- Anatolia ----- */
  town({ site: 'tarsus', name: 'Tarsus', culture: 'anatolian', walled: true, great: true, shops: ['provisions', 'clothier', 'smith', 'armourer'], pray: ['church', 'mosque'], houses: 24, stalls: 6, people: 13, trees: 18, camels: 2, marks: [M.church('The old church of Tarsus', 'A stone church with a low dome near the market.', 0, 56, [0, 1], { color: 0xe4d2ac, accent: 0x8a6a4a }), M.mosque('The mosque of the plain', 'A plain mosque with a slim minaret beside the caravan road.', 0, 78, [0, 1], { color: 0xe4d2ac, accent: 0x2f5a5a }), M.serai('Khan of Cilicia', 'A strong khan on the road from Syria into the Anatolian plateau.', 42, -30, [1, 0], 0xd6bf94, 0x9b2c22), M.bath('The Roman baths', 'Old stone baths warm from the springs.', 40, 28, true)] });
  quaySpot('Tarsus', { size: 2, note: 'Boats from Cyprus and the Levant anchor off the Cilician shore.' });

  town({ site: 'antalya', name: 'Antalya', culture: 'anatolian', walled: true, great: true, shops: ['provisions', 'clothier', 'smith', 'stable'], pray: ['church'], houses: 24, stalls: 6, people: 13, trees: 18, camels: 2, marks: [M.church('The church of the harbour', 'A stone church with a tiled roof near the landing.', 0, 56, [0, 1], { color: 0xe4d2ac, accent: 0x7a3a24 }), M.keep('The harbour fort', 'A round stone fort that watches over the bay.', 0, 78, 10, 20, 0xd6bf94, 0x7a3a24), M.bath('The warm baths', 'Steam rises from the stone baths beside the market.', 40, -28, true), M.fish('The fish market', 'Fishermen sell mullet and bream from the boats.', 40, 28, 0xe4d2ac)] });
  const qAntalya = quaySpot('Antalya', { size: 2, note: 'Ships shelter in the wide bay below the walls of Antalya.' });
  shipyardYard('Antalya', qAntalya, 1);

  town({ site: 'alanya', name: 'Alanya', culture: 'anatolian', walled: true, shops: ['provisions', 'clothier'], pray: ['mosque'], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, marks: [M.keep('The Red Tower', 'A great octagonal tower of red stone beside the harbour.', 0, 52, 10, 18, 0xb85a3a, 0xd6bf94), M.mosque('The hill mosque', 'A small mosque beside the citadel cisterns.', 0, 74, [0, 1], { color: 0xe4d2ac, accent: 0x2f5a5a }), M.serai('Khan of the shipyard', 'Shipwrights and merchants share the arcades of this khan.', 38, -26, [1, 0], 0xd6bf94, 0x9b2c22), M.fish('The shipyard beach', 'Caulking, masts and pitch line the beach below the walls.', 36, 28, 0xe4d2ac)] });
  quaySpot('Alanya', { size: 2, note: 'A sheltered landing below the Red Tower.' });

  town({ site: 'konya', name: 'Konya', culture: 'anatolian', walled: true, great: true, shops: ['provisions', 'clothier', 'smith', 'spice'], houses: 26, stalls: 6, people: 14, trees: 16, camels: 2, marks: [M.mosque('The great mosque of Konya', 'A broad mosque of stone and carved wood in the heart of the plateau city.', 0, 54, [0, 1], { color: 0xe4d2ac, accent: 0x2f5a5a }), M.serai('Khan of the plateau', 'Caravans from Syria, Persia and the coast rest inside its thick walls.', 42, -30, [1, 0], 0xd6bf94, 0x9b2c22), M.bath('The baths of Konya', 'Warm rooms and a cold plunge beside the great mosque.', 40, 28, true), M.tomb('The green dome', 'A turquoise-tiled tomb of a beloved teacher, visited with quiet respect.', 0, 72, 8, 0x2f8a8a, 0xd6bf94)] });

  town({ site: 'kayseri', name: 'Kayseri', culture: 'anatolian', walled: true, great: true, shops: ['provisions', 'clothier', 'smith'], pray: ['church'], houses: 22, stalls: 6, people: 12, trees: 14, camels: 2, marks: [M.keep('The citadel of Kayseri', 'Dark basalt walls look out over the snowy mountain.', 0, 52, 10, 18, 0x9a8a7a, 0x7a3a24), M.serai('Khan of the mountain road', 'A busy khan for the mule and camel trains of the plateau.', 42, -30, [1, 0], 0xd6bf94, 0x2f5a5a), M.church('The stone church', 'A small Christian church near the Armenian quarter.', 0, 76, [0, 1], { color: 0xe4d2ac, accent: 0x7a3a24 }), M.bath('The old baths', 'Hot springs beneath the citadel.', 40, 28, true)] });

  town({ site: 'sivas', name: 'Sivas', culture: 'anatolian', walled: true, shops: ['provisions', 'clothier', 'smith'], houses: 18, stalls: 5, people: 11, trees: 14, marks: [M.serai('Khan of the silk road', 'A high-walled khan where the eastern caravans unload their bales.', 0, 54, [0, 1], 0xd6bf94, 0x9b2c22), M.mosque('The mosque of Sivas', 'A stone mosque with a carved doorway.', 0, 76, [0, 1], { color: 0xe4d2ac, accent: 0x3a5a3a }), M.bath('The bath house', 'Steam and cold water in the old bath house.', 40, -28, true), M.keep('The hill fort', 'A small fort on the hill above the caravanserai.', 40, 28, 9, 16, 0xcbb286, 0x7a3a24)] });

  /* ----- Cyprus ----- */
  town({ site: 'nicosia', name: 'Nicosia', culture: 'cypriot', walled: true, great: true, shops: ['provisions', 'clothier', 'smith'], pray: ['church', 'mosque'], houses: 22, stalls: 6, people: 12, trees: 16, marks: [M.church('The cathedral of Nicosia', 'A pale limestone church with a rose window and a carved portal.', 0, 56, [0, 1], { color: 0xf0e6cc, accent: 0x9a8a6a }), M.serai('Khan of the island', 'Wine, carobs, salt and copper are traded in its arcades.', 42, -30, [1, 0], 0xe6d6b2, 0x2f6a6a), M.mosque('The mosque of the old town', 'A small mosque converted from an old chapel near the market.', 0, 78, [0, 1], { color: 0xf0e6cc, accent: 0x3a5a8a }), M.keep('The citadel', 'A round tower and thick walls guard the plain.', 40, 28, 10, 18, 0xdcc8a0, 0x9b3a5a), M.tank('The Venetian cistern', 'A deep stone cistern under the town square.', 40, -28)] });

  town({ site: 'famagusta', name: 'Famagusta', culture: 'cypriot', walled: true, shops: ['provisions', 'clothier', 'smith'], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, marks: [M.fish('The harbour market', 'Boats land fish and wine beside the sea walls.', 36, -24, 0xe6d6b2), M.serai('Khan of Famagusta', 'Merchants from the Levant and the West meet in this busy khan.', 0, 76, [0, 1], 0xe6d6b2, 0x2f6a6a), M.church('The harbour church', 'A pale church with a tiled roof near the landing.', 0, 54, [0, 1], { color: 0xf0e6cc, accent: 0x9b3a5a }), M.keep('The sea tower', 'A tall square tower watches the roadstead.', 38, 28, 9, 17, 0xdcc8a0, 0x2f6a6a)] });
  const qFamagusta = quaySpot('Famagusta', { size: 2, note: 'Ships from Cyprus, Anatolia and the Levant anchor in the bay.' });
  shipyardYard('Famagusta', qFamagusta, 1);

  town({ site: 'limassol', name: 'Limassol', culture: 'cypriot', shops: ['provisions', 'clothier'], houses: 18, stalls: 5, people: 11, trees: 14, marks: [M.keep('The castle of Limassol', 'A pale limestone castle beside the shore.', 0, 54, 10, 17, 0xe6d6b2, 0x2f6a6a), M.fish('The fishing beach', 'Fishers mend their nets beside the boats.', 36, -24, 0xe6d6b2), M.serai('Khan of the wine road', 'Sweet Commandaria wine and carobs are stored here.', 0, 76, [0, 1], 0xe6d6b2, 0x9b3a5a), M.church('The seaside chapel', 'A small chapel of pale stone above the beach.', 38, 26, [1, 0], { color: 0xf0e6cc, accent: 0x3a5a8a })] });
  const qLimassol = quaySpot('Limassol', { size: 2, note: 'Boats carry wine, carobs and pilgrims along the southern coast.' });
  shipyardYard('Limassol', qLimassol, -1);

  town({ site: 'paphos', name: 'Paphos', culture: 'cypriot', walled: true, shops: ['provisions', 'clothier'], pray: ['church'], houses: 16, stalls: 4, people: 10, trees: 12, marks: [M.church('The church of the harbour', 'A whitewashed church close to the western landing.', 0, 54, [0, 1], { color: 0xf0e6cc, accent: 0x9b3a5a }), M.tomb('The rock-cut tombs', 'Ancient tombs cut into the limestone beside the sea.', 40, -28, 7, 0xe6d6b2, 0x2f6a6a), M.fish('The western beach', 'Small boats pull up on the shingle below the town.', 36, 24, 0xe6d6b2), M.serai('Khan of Paphos', 'A quiet khan for traders waiting on a fair wind.', 0, 76, [0, 1], 0xe6d6b2, 0x3a5a8a)] });
  quaySpot('Paphos', { size: 2, note: 'A small landing on the western shore of Cyprus.' });

  /* ----- Ayla on the Gulf of Aqaba ----- */
  quaySpot('Ayla', { size: 1, note: 'Pilgrims and traders take ship from Ayla across the Red Sea.' });
}

/* ---------- The rest of the modelled world ---------- */
function buildMoreLands() {
  /* ----- The rest of the modelled world: the towns and cities of Arabia, Syria, Iraq, Persia, Armenia, Anatolia, Nubia and the coasts ----- */
  town({ site: 'medina', name: 'Medina', culture: 'hejazi', great: true, blocks: 3, pray: ["mosque"], shops: ["provisions", "clothier", "spice", "stable"], houses: 36, stalls: 9, people: 15, palms: true, camels: 3, trees: 12,
    marks: [
      M.mosque('The Prophet’s Mosque', 'The mosque of the Prophet beside his tomb, its court crowded with pilgrims from every land.', -30, 28, [0, -1], { w: 20, d: 24, h: 10, court: 10, minaret: 22, dome: 0x6f9a90 }),
      M.serai('Khan of the pilgrims', 'A great khan where the caravans of Syria, Egypt and Iraq rest their camels before the visit to the Prophet’s tomb.', 30, 30, [0, -1], 0xdcc09a, 0x2f6a5a),
      M.wellhouse('The well of the oasis', 'Cool water from the wells of Yathrib, offered to every traveller.', 36, -24, { color: 0xd8b88a }),
      M.tank('The palm garden pool', 'A stone pool that waters the date gardens round the city.', -34, -24, 14, 8),
    ],
    note: "The city of the Prophet, Yathrib of old, set among palm gardens and black lava hills, where pilgrims come from every land." });
  town({ site: 'khaybar', name: 'Khaybar', culture: 'hejazi', pray: ["mosque"], shops: ["provisions", "clothier", "stable"], houses: 15, stalls: 4, people: 10, palms: true, camels: 3, trees: 12,
    marks: [
      M.mosque('The mosque of Khaybar', 'A mosque of coral stone with a cool court and a slim minaret above the souk.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe2c9a0, accent: 0x2f6a5a }),
      M.serai('Khan of Khaybar', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
      M.wellhouse('The wells of Khaybar', 'Deep wells of cool water that keep the town and its palm gardens alive.', 34, -26, { color: 0xd8b88a }),
    ],
    note: "An oasis of palms and wells in the lava country north of Medina, known for its dates and its old fortresses." });
  town({ site: 'tayma', name: 'Tayma', culture: 'hejazi', pray: ["mosque"], shops: ["provisions", "clothier", "stable"], houses: 15, stalls: 4, people: 10, palms: true, camels: 3, trees: 12,
    marks: [
      M.mosque('The mosque of Tayma', 'A mosque of coral stone with a cool court and a slim minaret above the souk.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe2c9a0, accent: 0x2f6a5a }),
      M.serai('Khan of Tayma', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
      M.wellhouse('The wells of Tayma', 'Deep wells of cool water that keep the town and its palm gardens alive.', 34, -26, { color: 0xd8b88a }),
    ],
    note: "An old oasis at the meeting of the desert roads, with a well, a market and a fort of dark stone." });
  town({ site: 'dumat', name: 'Dumat al-Jandal', culture: 'desert', pray: ["mosque"], shops: ["provisions", "clothier", "stable"], houses: 15, stalls: 4, people: 10, palms: true, camels: 3, trees: 8,
    marks: [
      M.mosque('The desert mosque', 'A low mosque of mud brick and stone, with a shaded court beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Dumat al-Jandal', 'A khan of mud brick where the caravans of the desert road rest and water their camels.', 0, 74, [0, 1], 0xdcc09a, 0x8a2f22),
      M.wellhouse('The wells of Dumat al-Jandal', 'Cool water in a dry land, where the caravans fill their skins before the next stage.', 34, -26, { color: 0xd8b88a }),
    ],
    note: "An oasis town in the Wadi Sirhan, where the pilgrim road from Iraq to Medina finds water and shade." });
  town({ site: 'buraydah', name: 'Buraydah', culture: 'desert', pray: ["mosque"], shops: ["provisions", "clothier", "stable"], houses: 15, stalls: 4, people: 10, palms: true, camels: 3, trees: 8,
    marks: [
      M.mosque('The desert mosque', 'A low mosque of mud brick and stone, with a shaded court beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Buraydah', 'A khan of mud brick where the caravans of the desert road rest and water their camels.', 0, 74, [0, 1], 0xdcc09a, 0x8a2f22),
      M.wellhouse('The wells of Buraydah', 'Cool water in a dry land, where the caravans fill their skins before the next stage.', 34, -26, { color: 0xd8b88a }),
    ],
    note: "A market town of the Qassim oasis country, among date palms and fields of wheat." });
  town({ site: 'hajr', name: 'Hajr', culture: 'desert', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 3, trees: 8,
    marks: [
      M.mosque('The desert mosque', 'A low mosque of mud brick and stone, with a shaded court beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Hajr', 'A khan of mud brick where the caravans of the desert road rest and water their camels.', 0, 74, [0, 1], 0xdcc09a, 0x8a2f22),
      M.wellhouse('The wells of Hajr', 'Cool water in a dry land, where the caravans fill their skins before the next stage.', 34, -26, { color: 0xd8b88a }),
      M.tents('The tents of the tribes', 'Tents of the Bedouin who camp outside the town and bring their sheep and camels to market.', 34, 28, 5, 0x3a2e26),
    ],
    note: "A town of the Yamama and the Najd plateau, set among palm groves and red sand." });
  town({ site: 'hofuf', name: 'Hofuf', culture: 'gulfi', pray: ["mosque"], shops: ["provisions", "clothier", "stable"], houses: 15, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The oasis mosque', 'A whitewashed mosque with a windcatcher, where the people of the oasis pray.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xf0e4cc, accent: 0x1f5f6a }),
      M.serai('Khan of Hofuf', 'Pearls, dates and cloth are weighed in the shade of its arcade.', 0, 74, [0, 1], 0xe2cfa8, 0x1f5f6a),
      M.pigeons('Pigeon towers of Hofuf', 'Tall pale towers rise above the date gardens of the oasis.', 34, -26, 18),
    ],
    note: "The great oasis of al-Hasa, with springs, date gardens and a market for the pearl coast and the interior." });
  town({ site: 'alwajh', name: 'Al-Wajh', culture: 'hejazi', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 3, trees: 12,
    marks: [
      M.fish('Fish market of Al-Wajh', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The mosque of Al-Wajh', 'A mosque of coral stone with a cool court and a slim minaret above the souk.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe2c9a0, accent: 0x2f6a5a }),
      M.serai('Khan of Al-Wajh', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
    ],
    note: "A small port on the northern Red Sea coast, where fishing boats and pilgrim dhows find shelter." });
  const q_alwajh = quaySpot('Al-Wajh', { size: 1, note: "Boats from Egypt and the northern Red Sea anchor off the small mole." });
  town({ site: 'alluhayya', name: 'Al-Luhayya', culture: 'hejazi', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 3, trees: 12,
    marks: [
      M.fish('Fish market of Al-Luhayya', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The mosque of Al-Luhayya', 'A mosque of coral stone with a cool court and a slim minaret above the souk.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe2c9a0, accent: 0x2f6a5a }),
      M.serai('Khan of Al-Luhayya', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
    ],
    note: "A port of the Tihama coast, where ships from Egypt and the Yemen land goods for the highlands." });
  const q_alluhayya = quaySpot('Al-Luhayya', { size: 1, note: "Fishing boats and pilgrim dhows load dates and grain on the Tihama coast." });
  town({ site: 'sanaa', name: 'Sanaa', culture: 'hejazi', great: true, blocks: 3, pray: ["mosque"], shops: ["provisions", "clothier", "spice", "stable"], houses: 32, stalls: 9, people: 15, palms: true, camels: 3, trees: 12,
    marks: [
      M.mosque('Great Mosque of Sanaa', 'One of the oldest mosques of Yemen, with a wide court and a minaret of baked brick above the city.', -26, 28, [0, -1], { w: 18, d: 22, h: 9, court: 9, minaret: 21, dome: 0x6f9a90, color: 0xe2c9a0 }),
      M.keep('The citadel of Sanaa', 'A strong fort of stone and mud brick that watches over the highland city.', 26, -24, 10, 20, 0xd8c09a, 0x2f6a4a),
      M.serai('Khan of the highland road', 'Coffee, silk and incense are weighed in the shade of its arcades.', 0, 74, [0, 1], 0xdcc09a, 0x8a2f22),
      M.tank('The city cisterns', 'Deep stone cisterns that hold the rain of the Yemen highlands.', 36, -30, 14, 8),
    ],
    note: "The highland capital of Yemen, with tall houses, stone mosques and a cool climate above the deserts." });
  town({ site: 'saada', name: 'Saada', culture: 'hejazi', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 3, trees: 12,
    marks: [
      M.mosque('The mosque of Saada', 'A mosque of coral stone with a cool court and a slim minaret above the souk.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe2c9a0, accent: 0x2f6a5a }),
      M.serai('Khan of Saada', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
      M.wellhouse('The wells of Saada', 'Deep wells of cool water that keep the town and its palm gardens alive.', 34, -26, { color: 0xd8b88a }),
    ],
    note: "A mountain town of northern Yemen, strong with walls and towers and the gateway to the highlands." });
  town({ site: 'najran', name: 'Najran', culture: 'hejazi', pray: ["mosque"], shops: ["provisions", "clothier", "stable"], houses: 15, stalls: 4, people: 10, palms: true, camels: 3, trees: 12,
    marks: [
      M.mosque('The mosque of Najran', 'A mosque of coral stone with a cool court and a slim minaret above the souk.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe2c9a0, accent: 0x2f6a5a }),
      M.serai('Khan of Najran', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
      M.wellhouse('The wells of Najran', 'Deep wells of cool water that keep the town and its palm gardens alive.', 34, -26, { color: 0xd8b88a }),
    ],
    note: "An oasis on the edge of the Yemen deserts, with wells, palm gardens and a long market." });
  town({ site: 'zabid', name: 'Zabid', culture: 'hejazi', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 3, trees: 12,
    marks: [
      M.mosque('The mosque of Zabid', 'A mosque of coral stone with a cool court and a slim minaret above the souk.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe2c9a0, accent: 0x2f6a5a }),
      M.serai('Khan of Zabid', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
      M.wellhouse('The wells of Zabid', 'Deep wells of cool water that keep the town and its palm gardens alive.', 34, -26, { color: 0xd8b88a }),
    ],
    note: "A city of the Tihama plain, famous for its learned men, its mosques and its trade in the Yemen." });
  town({ site: 'mocha', name: 'Mocha', culture: 'hejazi', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 3, trees: 12,
    marks: [
      M.fish('Fish market of Mocha', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The mosque of Mocha', 'A mosque of coral stone with a cool court and a slim minaret above the souk.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe2c9a0, accent: 0x2f6a5a }),
      M.serai('Khan of Mocha', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
    ],
    note: "The coffee port of the Yemen, where ships from the Red Sea anchor beside the stone houses." });
  const q_mocha = quaySpot('Mocha', { size: 2, note: "Red Sea dhows take on coffee, grain and spices beside the stone quay." });
  town({ site: 'aden', name: 'Aden', culture: 'hejazi', walled: true, great: true, blocks: 2, pray: ["mosque"], shops: ["provisions", "clothier", "spice", "stable"], houses: 30, stalls: 9, people: 15, palms: true, camels: 3, trees: 12,
    marks: [
      M.keep('Fort of Aden', 'A strong fort on the rock above the harbour, guarding the ships of the Indian Ocean.', -24, -26, 11, 21, 0xd8c49a, 0x9b2c22),
      M.mosque('The harbour mosque', 'A whitewashed mosque with a tall minaret beside the landing, where sailors give thanks for a safe voyage.', 24, 26, [0, -1], { w: 15, d: 18, h: 8, court: 7, minaret: 19 }),
      M.fish('The fish quay of Aden', 'Tuna, sardines and sharks are landed beside the dhows at dawn.', 38, -24, 0xd8c49a),
      M.tank('The great cisterns', 'The rock-cut cisterns that catch the sudden rains and hold water for the whole port.', 38, 28, 20, 12),
      M.serai('Khan of Aden', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
    ],
    note: "The great harbour of the southern sea, below its volcanic peninsula, where ships from India and Africa meet the caravans of Arabia." });
  const q_aden = quaySpot('Aden', { size: 3, note: "A great harbour under the fort, with dhows for India, Arabia and the African coast." });
  shipyardYard('Aden', q_aden, 1);
  town({ site: 'marib', name: 'Marib', culture: 'hejazi', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 3, trees: 12,
    marks: [
      M.mosque('The mosque of Marib', 'A mosque of coral stone with a cool court and a slim minaret above the souk.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe2c9a0, accent: 0x2f6a5a }),
      M.serai('Khan of Marib', 'A resting place for the camel caravans of the pilgrim road, with water and shade.', 0, 74, [0, 1], 0xdcc09a, 0x2f6a5a),
      M.wellhouse('The wells of Marib', 'Deep wells of cool water that keep the town and its palm gardens alive.', 34, -26, { color: 0xd8b88a }),
    ],
    note: "The old Sabaean city of the desert, beside the ruins of the great dam, with palms and wells." });
  town({ site: 'shibam', name: 'Shibam', culture: 'desert', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 3, trees: 8,
    marks: [
      M.mosque('The desert mosque', 'A low mosque of mud brick and stone, with a shaded court beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Shibam', 'A khan of mud brick where the caravans of the desert road rest and water their camels.', 0, 74, [0, 1], 0xdcc09a, 0x8a2f22),
      M.wellhouse('The wells of Shibam', 'Cool water in a dry land, where the caravans fill their skins before the next stage.', 34, -26, { color: 0xd8b88a }),
      M.tents('The tents of the tribes', 'Tents of the Bedouin who camp outside the town and bring their sheep and camels to market.', 34, 28, 5, 0x3a2e26),
    ],
    note: "A town of Hadhramaut, where tall mud-brick houses stand close together among the valley palms." });
  town({ site: 'zafar', name: 'Zafar', culture: 'gulfi', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 12,
    marks: [
      M.fish('Fish market of Zafar', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The oasis mosque', 'A whitewashed mosque with a windcatcher, where the people of the oasis pray.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xf0e4cc, accent: 0x1f5f6a }),
      M.serai('Khan of Zafar', 'Pearls, dates and cloth are weighed in the shade of its arcade.', 0, 74, [0, 1], 0xe2cfa8, 0x1f5f6a),
    ],
    note: "The port of Dhofar, where the incense of the hills is loaded onto dhows bound for every sea." });
  const q_zafar = quaySpot('Zafar', { size: 2, note: "Dhows load incense and gums for the ports of Arabia and India." });
  town({ site: 'sohar', name: 'Sohar', culture: 'gulfi', walled: true, pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 12,
    marks: [
      M.fish('Fish market of Sohar', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The oasis mosque', 'A whitewashed mosque with a windcatcher, where the people of the oasis pray.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xf0e4cc, accent: 0x1f5f6a }),
      M.serai('Khan of Sohar', 'Pearls, dates and cloth are weighed in the shade of its arcade.', 0, 74, [0, 1], 0xe2cfa8, 0x1f5f6a),
    ],
    note: "A peopling and trading port of Oman, with a fort, palms and dhows bound across the Gulf." });
  const q_sohar = quaySpot('Sohar', { size: 2, note: "Dhows cross the Gulf to Persia and sail east to India." });
  town({ site: 'muscat', name: 'Muscat', culture: 'gulfi', great: true, blocks: 2, pray: ["mosque"], shops: ["provisions", "clothier", "smith", "spice", "stable"], houses: 28, stalls: 9, people: 15, palms: true, camels: 2, trees: 12,
    marks: [
      M.keep('Fort of Muscat', 'A fort of stone beside the rocky bay, watching the dhows of Oman and India.', 0, 54, 10, 20, 0xe2cfa8, 0x9b2c22),
      M.mosque('The great mosque of Muscat', 'A whitewashed mosque with a windcatcher and a cool court above the harbour.', -28, 26, [0, -1], { w: 16, d: 19, h: 8.5, court: 7, minaret: 18, color: 0xf0e4cc, accent: 0x2f7a8a }),
      M.fish('The fish market of Muscat', 'Fishers haul their boats onto the beach below the fort and sell the night catch.', 36, -24, 0xe2cfa8),
      M.serai('Khan of the sea road', 'Omani horses, pearls and incense are traded here with merchants from India and Persia.', 0, 78, [0, 1], 0xe2cfa8, 0x1f5f6a),
    ],
    note: "The main harbour of Oman, among rocky bays, with forts, warehouses and ships from India and Persia." });
  const q_muscat = quaySpot('Muscat', { size: 3, note: "A busy harbour below the forts, with ships from India, Persia and the Arabian coast." });
  shipyardYard('Muscat', q_muscat, 1);
  town({ site: 'nizwa', name: 'Nizwa', culture: 'gulfi', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The oasis mosque', 'A whitewashed mosque with a windcatcher, where the people of the oasis pray.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xf0e4cc, accent: 0x1f5f6a }),
      M.serai('Khan of Nizwa', 'Pearls, dates and cloth are weighed in the shade of its arcade.', 0, 74, [0, 1], 0xe2cfa8, 0x1f5f6a),
    ],
    note: "A highland town of Oman, with a strong fort and a Friday mosque at the foot of the green mountains." });
  town({ site: 'tyre', name: 'Tyre', culture: 'frankish', walled: true, great: true, blocks: 2, pray: ["church", "mosque"], shops: ["provisions", "smith", "armourer", "clothier"], houses: 26, stalls: 9, people: 15, palms: true, camels: 2, trees: 12,
    marks: [
      M.church('The cathedral of Tyre', 'A pale stone church of the Crusader city, with a tall bell tower near the harbour.', 0, 54, [0, 1], { w: 14, d: 20, h: 9, tower: 8 }),
      M.keep('The castle of Tyre', 'A strong castle by the shore, ringed by walls that run down to the sea.', -26, -24, 10, 20, 0xdcc8a0, 0x9b2c22),
      M.fondaco('Fondaco of the merchants', 'Warehouses and lodgings of the Italian merchants who buy glass, sugar and cloth from the Levant.', 32, 20, [-1, 0], 0xe2d0a8, 0x9a3a2a),
      M.fish('The harbour market', 'Boats land fish and goods beside the mole of Tyre.', 36, -26, 0xe2d0a8),
    ],
    note: "A great port of the Levant coast, strong with walls and a castle, and busy with merchants of Italy and the East." });
  const q_tyre = quaySpot('Tyre', { size: 2, note: "A sheltered harbour behind the walls, with ships from Italy and the Levant." });
  shipyardYard('Tyre', q_tyre, 1);
  town({ site: 'beirut', name: 'Beirut', culture: 'coastal', pray: ["mosque", "church"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 12,
    marks: [
      M.fish('Fish market of Beirut', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The harbour mosque', 'A whitewashed mosque with a minaret above the roofs, where sailors and merchants pray.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Beirut', 'A shaded court where coastal traders store their goods and stable their beasts.', 0, 74, [0, 1], 0xe2d0a8, 0x2f6a6a),
    ],
    note: "A small coastal town with a good anchorage, gardens and warehouses for the merchants of the coast." });
  const q_beirut = quaySpot('Beirut', { size: 2, note: "A small anchorage where coastal boats load goods for the mountain towns." });
  town({ site: 'tripoli', name: 'Tripoli', culture: 'frankish', walled: true, pray: ["church", "mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 12,
    marks: [
      M.fish('Fish market of Tripoli', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.church('The church of Tripoli', 'A stone church of the Crusader town, with a tiled roof and a bell tower.', 0, 52, [0, -1], { w: 12, d: 17, h: 8, tile: 0x9a4a34, tower: 7 }),
      M.keep('The castle of Tripoli', 'A strong keep and curtain wall that guard the town and its harbour.', -22, 20, 9, 18, 0xd4c09a, 0x9b2c22),
    ],
    note: "A walled port of the Syrian coast, with a castle, a cathedral and a busy harbour below the green hills." });
  const q_tripoli = quaySpot('Tripoli', { size: 2, note: "A harbour below the castle, busy with the trade of the Syrian coast." });
  town({ site: 'latakia', name: 'Latakia', culture: 'coastal', pray: ["mosque", "church"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 12,
    marks: [
      M.fish('Fish market of Latakia', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The harbour mosque', 'A whitewashed mosque with a minaret above the roofs, where sailors and merchants pray.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Latakia', 'A shaded court where coastal traders store their goods and stable their beasts.', 0, 74, [0, 1], 0xe2d0a8, 0x2f6a6a),
    ],
    note: "A harbour town of the Syrian shore, where boats from Cyprus and the coast find shelter." });
  const q_latakia = quaySpot('Latakia', { size: 2, note: "A small port where Cypriot and Syrian boats land wine, oil and cloth." });
  town({ site: 'antioch', name: 'Antioch', culture: 'syrian', great: true, blocks: 2, pray: ["mosque", "church"], shops: ["provisions", "clothier", "smith", "spice", "stable"], houses: 32, stalls: 9, people: 15, camels: 2, trees: 12,
    marks: [
      M.mosque('Great Mosque of Antioch', 'The great mosque of the old Roman city, raised beside the colonnaded street.', -28, 28, [0, -1], { w: 18, d: 22, h: 9, court: 8, minaret: 20, color: 0xe6d8bc }),
      M.church('Church of St Peter', 'An old stone church of the Christian city, where the sees of the East keep their memory.', 28, 24, [0, -1], { w: 13, d: 18, h: 8, tile: 0x9a5a3a, tower: 7 }),
      M.serai('Khan of the Orontes', 'A great khan where the caravans of Syria and Cilicia unload beside the river.', 0, 76, [0, 1], 0xe2d0a8, 0x2f6a4a),
      M.bath('The baths of Antioch', 'Steam rooms and cooling rooms near the market, busy from morning to night.', 42, -28, true),
    ],
    note: "The old great city of the Orontes, with churches, mosques, Roman streets and gardens along the river." });
  town({ site: 'edessa', name: 'Edessa', culture: 'syrian', walled: true, great: true, blocks: 3, pray: ["mosque", "church"], shops: ["provisions", "clothier", "smith", "spice", "stable"], houses: 28, stalls: 9, people: 15, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('Great Mosque of Edessa', 'The great mosque of the city, built beside the church of the Christians and the old bazaar.', -28, 28, [0, -1], { w: 17, d: 21, h: 9, court: 8, minaret: 19, color: 0xe8d8bc }),
      M.church('Church of the Holy Wisdom', 'An old church of the Syriac Christians, with a dome of pale stone.', 28, 24, [0, -1], { w: 12, d: 16, h: 8, tile: 0x9a5a3a, dome: 0xd8c8a8 }),
      M.tank('The sacred pool', 'A broad stone pool of clear water beside the city, where travellers and townsfolk rest in the shade.', 44, 22, 22, 14),
      M.serai('Khan of the silk road', 'Silk, cotton and spices from the East are weighed in its shaded court.', 0, 76, [0, 1], 0xe2d0a8, 0x8a2f22),
    ],
    note: "A walled city of Upper Mesopotamia, the city of Abraham, with churches, mosques, a pool and a great market on the silk road." });
  town({ site: 'harran', name: 'Harran', culture: 'syrian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Harran', 'A mosque of pale stone with a wide court and a tall minaret above the market.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17 }),
      M.serai('Khan of Harran', 'A walled court where the caravans of Syria load and unload their goods.', 0, 74, [0, 1], 0xe2d0a8, 0x2f6a4a),
      M.tank('The town pool', 'A stone pool of rain water for the people and the beasts of the caravans.', 34, -26, 12, 7),
    ],
    note: "An old market town of the northern plain, known for its beehive houses and its trade with the desert tribes." });
  town({ site: 'qaryatayn', name: 'Qaryatayn', culture: 'desert', pray: ["mosque"], shops: ["provisions", "clothier", "stable"], houses: 15, stalls: 4, people: 10, palms: true, camels: 3, trees: 8,
    marks: [
      M.mosque('The desert mosque', 'A low mosque of mud brick and stone, with a shaded court beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Qaryatayn', 'A khan of mud brick where the caravans of the desert road rest and water their camels.', 0, 74, [0, 1], 0xdcc09a, 0x8a2f22),
      M.wellhouse('The wells of Qaryatayn', 'Cool water in a dry land, where the caravans fill their skins before the next stage.', 34, -26, { color: 0xd8b88a }),
    ],
    note: "A small oasis town on the edge of the Syrian desert, between Damascus, Homs and Palmyra." });
  town({ site: 'mosul', name: 'Mosul', culture: 'abbasid', walled: true, great: true, blocks: 3, pray: ["mosque"], shops: ["provisions", "clothier", "smith", "spice", "stable"], houses: 32, stalls: 9, people: 15, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('Great Mosque of al-Nuri', 'Raised by Nur al-Din, with a leaning minaret of brick that watches over the city and the Tigris plain.', -30, 28, [0, -1], { w: 18, d: 23, h: 9.5, court: 8, minaret: 22, color: 0xd8b488, accent: 0x2f7a8a }),
      M.keep('The citadel of Mosul', 'A fort above the river, with walls of stone and towers that guard the crossing.', 28, -24, 11, 21, 0xd0ab7c, 0x232124),
      M.serai('Khan of the bridge', 'A khan where the caravans from Syria and Persia rest before they cross the Tigris.', 0, 76, [0, 1], 0xd8b888, 0x2f6a6a),
      M.bath('The river baths', 'Warm baths near the Tigris, with water drawn from the river.', 42, 28, true),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
    ],
    note: "The great city of the upper Tigris, with the leaning minaret of al-Nuri and a bridge of boats across the river." });
  town({ site: 'tikrit', name: 'Tikrit', culture: 'mesopotamian', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Tikrit', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Tikrit', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x232124),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Tikrit', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A small town on the Tigris, with a fort above the river and fields along the bank." });
  town({ site: 'wasit', name: 'Wasit', culture: 'iraqi', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Wasit', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Wasit', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x2f6a6a),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Wasit', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A town on the Tigris south of Baghdad, founded beside the old pilgrim road, with markets and palm gardens." });
  town({ site: 'ana', name: 'Ana', culture: 'mesopotamian', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Ana', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Ana', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x232124),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Ana', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A small town on the Euphrates, with a fort, palms and a crossing for the caravans of the desert road." });
  town({ site: 'nisibis', name: 'Nisibis', culture: 'syrian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Nisibis', 'A mosque of pale stone with a wide court and a tall minaret above the market.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17 }),
      M.serai('Khan of Nisibis', 'A walled court where the caravans of Syria load and unload their goods.', 0, 74, [0, 1], 0xe2d0a8, 0x2f6a4a),
      M.tank('The town pool', 'A stone pool of rain water for the people and the beasts of the caravans.', 34, -26, 12, 7),
    ],
    note: "A town of Upper Mesopotamia, with walls, a market and a bridge over the river." });
  town({ site: 'amida', name: 'Amida', culture: 'mesopotamian', walled: true, pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Amida', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Amida', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x232124),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Amida', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A strong city of the upper Tigris, with black basalt walls and gardens above the river." });
  town({ site: 'tabriz', name: 'Tabriz', culture: 'abbasid', walled: true, great: true, blocks: 2, pray: ["mosque"], shops: ["provisions", "clothier", "smith", "spice", "stable"], houses: 30, stalls: 9, people: 15, camels: 2, trees: 12,
    marks: [
      M.mosque('Great Mosque of Tabriz', 'The great mosque of the city, with a wide court and a minaret of turquoise brick.', -28, 28, [0, -1], { w: 18, d: 22, h: 9, court: 8, minaret: 20, color: 0xd9b788, dome: 0x2f8a9a }),
      M.serai('Khan of the caravans', 'Silk from the East and cloth from the West are stored in its arcades.', 0, 76, [0, 1], 0xd9b788, 0x2f8a8a),
      M.keep('The citadel of Tabriz', 'A strong fort of mud brick and stone above the city.', 28, -24, 10, 20, 0xd0a878, 0x232124),
      M.bath('The warm baths of Tabriz', 'Steam rooms and cool halls beside the bazaar.', 42, -28, true),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
    ],
    note: "A great city of the north, at the meeting of the roads of Persia, Armenia and the Caucasus, with a rich bazaar." });
  town({ site: 'ganja', name: 'Ganja', culture: 'abbasid', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Ganja', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Ganja', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x2f8a8a),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Ganja', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A town of the Caucasus, set among orchards and gardens along the road between Tbilisi and Tabriz." });
  town({ site: 'tbilisi', name: 'Tbilisi', culture: 'abbasid', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Tbilisi', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Tbilisi', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x2f8a8a),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Tbilisi', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A city of the Caucasus, beside the river and the hot springs, with walls, churches and a mixed people." });
  town({ site: 'dvin', name: 'Dvin', culture: 'abbasid', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Dvin', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Dvin', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x2f8a8a),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Dvin', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "An old city of Armenia, with a cathedral, a market and fields watered by the mountain streams." });
  town({ site: 'hamadan', name: 'Hamadan', culture: 'abbasid', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Hamadan', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Hamadan', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x2f8a8a),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Hamadan', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "An old city on the high road of Persia, with a great mosque, gardens and a busy market." });
  town({ site: 'isfahan', name: 'Isfahan', culture: 'abbasid', walled: true, great: true, blocks: 3, pray: ["mosque"], shops: ["provisions", "clothier", "smith", "spice", "stable"], houses: 36, stalls: 9, people: 15, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('Jameh Mosque of Isfahan', 'The great mosque of the city, its court ringed by arcades and its domes covered in blue tiles.', -30, 28, [0, -1], { w: 20, d: 24, h: 10, court: 9, minaret: 21, color: 0xd9b788, dome: 0x2f8a9a }),
      M.serai('Khan of the great bazaar', 'Silk, cotton, copper and spices are traded under its brick vaults.', 0, 78, [0, 1], 0xd9c49a, 0x2f8a8a),
      M.pigeons('Pigeon towers of Isfahan', 'Tall round towers of mud brick rise over the gardens of the city.', 38, -26, 20),
      M.tank('The city pool', 'A long stone pool beside the road, ringed with shade trees.', 42, 26, 18, 10),
    ],
    note: "The great city of central Persia, with the Jameh Mosque, old bazaars and bridges and gardens along the river." });
  town({ site: 'rayy', name: 'Rayy', culture: 'abbasid', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Rayy', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Rayy', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x2f8a8a),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Rayy', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A city of silk and trade south of the mountains, with mosques, markets and gardens." });
  town({ site: 'shiraz', name: 'Shiraz', culture: 'abbasid', great: true, blocks: 2, pray: ["mosque"], shops: ["provisions", "clothier", "smith", "spice", "stable"], houses: 28, stalls: 9, people: 15, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('Great Mosque of Shiraz', 'The old mosque of the city, with a wide court and towers of glazed brick.', -28, 28, [0, -1], { w: 17, d: 21, h: 9, court: 8, minaret: 19, color: 0xd9b788, dome: 0x2f8a9a }),
      M.serai('Khan of the roses', 'Rose water, dried roses, wine and fruit are sold in the shade of its court.', 0, 76, [0, 1], 0xd9c49a, 0x9a3a5a),
      M.tomb('The tomb of the poet', 'A domed tomb among the gardens, where poets and pilgrims come to remember the old masters of Shiraz.', 38, -28, 3.4, 0x7fa898, 0x2f8a8a),
      M.tank('The garden pool', 'A long pool of water in the shade of the cypress gardens.', 40, 28, 18, 10),
    ],
    note: "A city of gardens and poetry in southern Persia, with orchards, a great mosque and a market for the caravans." });
  town({ site: 'yazd', name: 'Yazd', culture: 'abbasid', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Yazd', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Yazd', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x2f8a8a),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Yazd', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A city of the desert edge, with towers, windcatchers and workshops for silk and pottery." });
  town({ site: 'kerman', name: 'Kerman', culture: 'abbasid', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Kerman', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Kerman', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x2f8a8a),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Kerman', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A town on the edge of the central desert, with a market for wool, fruit and the trade of the south." });
  town({ site: 'siraf', name: 'Siraf', culture: 'gulfi', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 12,
    marks: [
      M.fish('Fish market of Siraf', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The oasis mosque', 'A whitewashed mosque with a windcatcher, where the people of the oasis pray.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xf0e4cc, accent: 0x1f5f6a }),
      M.serai('Khan of Siraf', 'Pearls, dates and cloth are weighed in the shade of its arcade.', 0, 74, [0, 1], 0xe2cfa8, 0x1f5f6a),
    ],
    note: "An old port of the Persian Gulf, with stone houses, a fort and dhows bound for India and Arabia." });
  const q_siraf = quaySpot('Siraf', { size: 2, note: "Old stone quays where dhows load pearls, spices and Persian goods for India and Arabia." });
  town({ site: 'ahvaz', name: 'Ahvaz', culture: 'abbasid', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The great mosque of Ahvaz', 'A mosque of baked brick with a wide court and a minaret above the bazaar.', 0, 54, [0, -1], { w: 15, d: 19, h: 8.5, court: 7, minaret: 17, color: 0xd9b788, accent: 0x2f8a8a }),
      M.serai('Khan of Ahvaz', 'A khan of brick where the caravans of the river road unload their goods.', 0, 76, [0, 1], 0xd8b888, 0x2f8a8a),
      M.tank('The town pool', 'A pool of river water for the people and the beasts of the market.', 36, -26, 12, 7),
      M.pigeons('Pigeon towers of Ahvaz', 'Mud-brick pigeon towers stand above the flat roofs of the town.', 34, -26, 16),
    ],
    note: "A city of Khuzestan, on the river and the plain, with a bridge, markets and fields of sugar and grain." });
  town({ site: 'nishapur', name: 'Nishapur', culture: 'abbasid', great: true, blocks: 2, pray: ["mosque"], shops: ["provisions", "clothier", "smith", "spice", "stable"], houses: 28, stalls: 9, people: 15, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('Great Mosque of Nishapur', 'A great mosque of the Khorasan road, its minaret rising above the bazaar.', -28, 28, [0, -1], { w: 17, d: 21, h: 9, court: 8, minaret: 20, color: 0xd9b788, dome: 0x2f8a9a }),
      M.serai('Khan of Khorasan', 'Caravans from Iraq, Persia and the East rest here on the long road to Merv and China.', 0, 76, [0, 1], 0xd9c49a, 0x2f8a8a),
      M.tomb('The tomb of the scholar', 'A domed tomb of a scholar of Nishapur, honoured by students and travellers.', 38, -28, 3.2, 0x7fa898, 0x2f8a8a),
      M.tank('The caravanserai pool', 'A stone pool of fresh water for the caravans of the desert road.', 40, 26, 14, 8),
    ],
    note: "A great city of Khorasan, with a mosque, a bazaar and the tomb of its scholars, on the long road to the East." });
  town({ site: 'ankara', name: 'Ankara', culture: 'anatolian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 16,
    marks: [
      M.mosque('The town mosque', 'A stone mosque with a tiled roof and a small minaret beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe4d2ac, accent: 0x4a6a6a }),
      M.serai('Khan of Ankara', 'A caravanserai of stone with a shaded court for the merchants of the plateau.', 0, 74, [0, 1], 0xdcc8a0, 0x7a3a24),
      M.bath('The town baths', 'Warm stone baths near the market, fed by the springs of the hills.', 36, -26, true),
    ],
    note: "A town of the Anatolian plateau, with a castle and a market for the wheat and wool of the plain." });
  town({ site: 'samsun', name: 'Samsun', culture: 'anatolian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, camels: 2, trees: 16,
    marks: [
      M.fish('Fish market of Samsun', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The town mosque', 'A stone mosque with a tiled roof and a small minaret beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe4d2ac, accent: 0x4a6a6a }),
      M.serai('Khan of Samsun', 'A caravanserai of stone with a shaded court for the merchants of the plateau.', 0, 74, [0, 1], 0xdcc8a0, 0x7a3a24),
    ],
    note: "A port on the Black Sea, with a small harbour and warehouses for the trade of the coast." });
  const q_samsun = quaySpot('Samsun', { size: 1, note: "A small Black Sea landing below the town, with boats for the coast and Crimea." });
  town({ site: 'trabzon', name: 'Trabzon', culture: 'anatolian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, camels: 2, trees: 16,
    marks: [
      M.fish('Fish market of Trabzon', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The town mosque', 'A stone mosque with a tiled roof and a small minaret beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe4d2ac, accent: 0x4a6a6a }),
      M.serai('Khan of Trabzon', 'A caravanserai of stone with a shaded court for the merchants of the plateau.', 0, 74, [0, 1], 0xdcc8a0, 0x7a3a24),
    ],
    note: "A harbour town of the Black Sea coast, sheltered below the mountains, with walls and a market." });
  const q_trabzon = quaySpot('Trabzon', { size: 2, note: "A harbour of the Black Sea coast, sheltered by the mountains, with ships for Constantinople." });
  town({ site: 'erzurum', name: 'Erzurum', culture: 'anatolian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 16,
    marks: [
      M.mosque('The town mosque', 'A stone mosque with a tiled roof and a small minaret beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe4d2ac, accent: 0x4a6a6a }),
      M.serai('Khan of Erzurum', 'A caravanserai of stone with a shaded court for the merchants of the plateau.', 0, 74, [0, 1], 0xdcc8a0, 0x7a3a24),
      M.bath('The town baths', 'Warm stone baths near the market, fed by the springs of the hills.', 36, -26, true),
    ],
    note: "A highland town of eastern Anatolia, with a castle and caravanserais on the road to Persia and Armenia." });
  town({ site: 'malatya', name: 'Malatya', culture: 'anatolian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 16,
    marks: [
      M.mosque('The town mosque', 'A stone mosque with a tiled roof and a small minaret beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe4d2ac, accent: 0x4a6a6a }),
      M.serai('Khan of Malatya', 'A caravanserai of stone with a shaded court for the merchants of the plateau.', 0, 74, [0, 1], 0xdcc8a0, 0x7a3a24),
      M.bath('The town baths', 'Warm stone baths near the market, fed by the springs of the hills.', 36, -26, true),
    ],
    note: "A town of the upper Euphrates country, with orchards, gardens and a market on the road to Syria." });
  town({ site: 'adana', name: 'Adana', culture: 'anatolian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 16, stalls: 4, people: 10, camels: 2, trees: 16,
    marks: [
      M.mosque('The town mosque', 'A stone mosque with a tiled roof and a small minaret beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15, color: 0xe4d2ac, accent: 0x4a6a6a }),
      M.serai('Khan of Adana', 'A caravanserai of stone with a shaded court for the merchants of the plateau.', 0, 74, [0, 1], 0xdcc8a0, 0x7a3a24),
      M.bath('The town baths', 'Warm stone baths near the market, fed by the springs of the hills.', 36, -26, true),
    ],
    note: "A town of the Cilician plain, with cotton fields, gardens and a market for the caravans." });
  town({ site: 'tanta', name: 'Tanta', culture: 'egyptian', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The town mosque', 'A mosque of mud brick and stone with a minaret above the roofs.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Tanta', 'A khan where river traders and desert caravans rest their beasts.', 0, 74, [0, 1], 0xdcc09a, 0x2f7a6a),
      M.pigeons('Pigeon towers of Tanta', 'Tall towers of mud brick for pigeons rise above the town.', 34, -26, 18),
      M.tank('The town cistern', 'A brick cistern that holds water for the dry months.', 36, 26, 12, 7),
    ],
    note: "A market town of the Nile delta, among fields and canals, known for its mosque and its fair." });
  town({ site: 'fayyum', name: 'Fayyum', culture: 'egyptian', pray: ["mosque"], shops: ["provisions", "clothier", "stable"], houses: 15, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The town mosque', 'A mosque of mud brick and stone with a minaret above the roofs.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Fayyum', 'A khan where river traders and desert caravans rest their beasts.', 0, 74, [0, 1], 0xdcc09a, 0x2f7a6a),
      M.pigeons('Pigeon towers of Fayyum', 'Tall towers of mud brick for pigeons rise above the town.', 34, -26, 18),
      M.tank('The town cistern', 'A brick cistern that holds water for the dry months.', 36, 26, 12, 7),
    ],
    note: "An oasis town south of Cairo, in the green basin of the Fayyum, with canals, palms and fields." });
  town({ site: 'qulzum', name: 'Qulzum', culture: 'egyptian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 12,
    marks: [
      M.fish('Fish market of Qulzum', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The town mosque', 'A mosque of mud brick and stone with a minaret above the roofs.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Qulzum', 'A khan where river traders and desert caravans rest their beasts.', 0, 74, [0, 1], 0xdcc09a, 0x2f7a6a),
      M.pigeons('Pigeon towers of Qulzum', 'Tall towers of mud brick for pigeons rise above the town.', 34, -26, 18),
      M.tank('The town cistern', 'A brick cistern that holds water for the dry months.', 36, 26, 12, 7),
    ],
    note: "The port at the head of the gulf, where boats from the Red Sea and the Nile meet in the old town of Suez." });
  const q_qulzum = quaySpot('Qulzum', { size: 1, note: "The landing at the head of the gulf, where Red Sea boats meet the Nile road." });
  town({ site: 'eltur', name: 'El-Tur', culture: 'desert', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 3, trees: 8,
    marks: [
      M.fish('Fish market of El-Tur', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The desert mosque', 'A low mosque of mud brick and stone, with a shaded court beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of El-Tur', 'A khan of mud brick where the caravans of the desert road rest and water their camels.', 0, 74, [0, 1], 0xdcc09a, 0x8a2f22),
    ],
    note: "A small port on the west coast of Sinai, with palms, wells and boats for the Red Sea." });
  const q_eltur = quaySpot('El-Tur', { size: 1, note: "A small beach landing for fishing boats and pilgrims crossing the gulf." });
  town({ site: 'qusayr', name: 'Qusayr', culture: 'egyptian', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 12,
    marks: [
      M.fish('Fish market of Qusayr', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The town mosque', 'A mosque of mud brick and stone with a minaret above the roofs.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Qusayr', 'A khan where river traders and desert caravans rest their beasts.', 0, 74, [0, 1], 0xdcc09a, 0x2f7a6a),
      M.pigeons('Pigeon towers of Qusayr', 'Tall towers of mud brick for pigeons rise above the town.', 34, -26, 18),
      M.tank('The town cistern', 'A brick cistern that holds water for the dry months.', 36, 26, 12, 7),
    ],
    note: "A Red Sea port of Upper Egypt, where boats load grain, cloth and pilgrims and unload spices from the Yemen." });
  const q_qusayr = quaySpot('Qusayr', { size: 2, note: "A Red Sea quay where boats load Egyptian grain and cloth and unload Arabian spices." });
  town({ site: 'aydhab', name: 'Aydhab', culture: 'nilevalley', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 12,
    marks: [
      M.fish('Fish market of Aydhab', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The town mosque', 'A mosque of mud brick and stone with a minaret above the roofs.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Aydhab', 'A khan where river traders and desert caravans rest their beasts.', 0, 74, [0, 1], 0xdcc09a, 0x1f4a7a),
      M.pigeons('Pigeon towers of Aydhab', 'Tall towers of mud brick for pigeons rise above the town.', 34, -26, 18),
      M.tank('The town cistern', 'A brick cistern that holds water for the dry months.', 36, 26, 12, 7),
    ],
    note: "A port of the southern Red Sea, where pilgrims from Africa and Egypt take ship for Jeddah." });
  const q_aydhab = quaySpot('Aydhab', { size: 2, note: "The pilgrim port of the African Red Sea, crowded with boats for Jeddah." });
  town({ site: 'dongola', name: 'Dongola', culture: 'nilevalley', pray: ["church", "mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The town mosque', 'A mosque of mud brick and stone with a minaret above the roofs.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Dongola', 'A khan where river traders and desert caravans rest their beasts.', 0, 74, [0, 1], 0xdcc09a, 0x1f4a7a),
      M.pigeons('Pigeon towers of Dongola', 'Tall towers of mud brick for pigeons rise above the town.', 34, -26, 18),
      M.tank('The town cistern', 'A brick cistern that holds water for the dry months.', 36, 26, 12, 7),
    ],
    note: "A town on the Nile in Nubia, among palms and fields, with a church and a market for the desert trade." });
  town({ site: 'soba', name: 'Soba', culture: 'nilevalley', pray: ["church", "mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The town mosque', 'A mosque of mud brick and stone with a minaret above the roofs.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Soba', 'A khan where river traders and desert caravans rest their beasts.', 0, 74, [0, 1], 0xdcc09a, 0x1f4a7a),
      M.pigeons('Pigeon towers of Soba', 'Tall towers of mud brick for pigeons rise above the town.', 34, -26, 18),
      M.tank('The town cistern', 'A brick cistern that holds water for the dry months.', 36, 26, 12, 7),
    ],
    note: "A town on the Nile above the cataracts, with fields, churches and a market for the Sudan trade." });
  town({ site: 'barqa', name: 'Barqa', culture: 'desert', pray: ["mosque"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 3, trees: 8,
    marks: [
      M.mosque('The desert mosque', 'A low mosque of mud brick and stone, with a shaded court beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Barqa', 'A khan of mud brick where the caravans of the desert road rest and water their camels.', 0, 74, [0, 1], 0xdcc09a, 0x8a2f22),
      M.wellhouse('The wells of Barqa', 'Cool water in a dry land, where the caravans fill their skins before the next stage.', 34, -26, { color: 0xd8b88a }),
      M.tents('The tents of the tribes', 'Tents of the Bedouin who camp outside the town and bring their sheep and camels to market.', 34, 28, 5, 0x3a2e26),
    ],
    note: "A town of the Libyan coast, with gardens, wells and the old road to Egypt and the Maghrib." });
  town({ site: 'aksum', name: 'Aksum', culture: 'nilevalley', pray: ["church"], shops: ["provisions", "clothier"], houses: 16, stalls: 4, people: 10, palms: true, camels: 2, trees: 12,
    marks: [
      M.mosque('The town mosque', 'A mosque of mud brick and stone with a minaret above the roofs.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Aksum', 'A khan where river traders and desert caravans rest their beasts.', 0, 74, [0, 1], 0xdcc09a, 0x1f4a7a),
      M.pigeons('Pigeon towers of Aksum', 'Tall towers of mud brick for pigeons rise above the town.', 34, -26, 18),
      M.tank('The town cistern', 'A brick cistern that holds water for the dry months.', 36, 26, 12, 7),
    ],
    note: "An old town of the Ethiopian highlands, with stone ruins, a church and a market for the Red Sea trade." });
  town({ site: 'zeila', name: 'Zeila', culture: 'desert', pray: ["mosque"], shops: ["provisions", "clothier", "smith"], houses: 18, stalls: 5, people: 11, palms: true, camels: 2, trees: 8,
    marks: [
      M.fish('Fish market of Zeila', 'Fishers sell the catch beside the quay, and boats bring goods from along the coast.', 34, -22, 0xd8c49a),
      M.mosque('The desert mosque', 'A low mosque of mud brick and stone, with a shaded court beside the market.', 0, 52, [0, -1], { w: 13, d: 16, h: 7.5, court: 6, minaret: 15 }),
      M.serai('Khan of Zeila', 'A khan of mud brick where the caravans of the desert road rest and water their camels.', 0, 74, [0, 1], 0xdcc09a, 0x8a2f22),
    ],
    note: "A port of the Gulf of Aden, hot and low, where boats from Arabia land cloth and dates for the highlands." });
  const q_zeila = quaySpot('Zeila', { size: 1, note: "A low quay on the Gulf of Aden, where Arabian dhows land cloth and dates." });
}

