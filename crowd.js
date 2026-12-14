'use strict';
/* The people and camels of the city. Each body part is one merged mesh, so a busy street stays quick. */
const folk = [], camels = [];
const folkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.25, side: THREE.DoubleSide });

function part(list) {   // [geometry, colour, x, y, z] pieces joined into one mesh
  const pos = [], nor = [], col = [];
  for (const [geo, color, x = 0, y = 0, z = 0] of list) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.translate(x, y, z);
    const c = linear(color);
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, folkMat);
  m.castShadow = true;
  return m;
}
const pick = list => list[Math.floor(rand(0, list.length))];
const limb = (a, b, h) => cyl(a, b, h, 8);
const tube = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 12, 1, true);
const cap = r => new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);

const FAITHS = ['christian', 'muslim', 'jewish'];
let turn = 0;   // faiths take turns, so the streets hold a fair share of each

function civilianHead(head, faith) {   // nobody goes shopping in a helmet
  if (head === 'turbanhelm') return 'turban';
  if (head === 'helm' || head === 'kettle') return pick(faith === 'jewish' ? ['cap', 'hood'] : ['hood', 'felt', 'none', 'none']);
  return head;
}
function headPieces(head, cloth, hair) {
  const wrap = (y, h, from = 0.4, sweep = 1.2) => new THREE.CylinderGeometry(0.147, 0.23, h, 12, 1, true, Math.PI * from, Math.PI * sweep).translate(0, y, -0.01);
  const ring = (r, tube) => new THREE.TorusGeometry(r, tube, 8, 18).rotateX(Math.PI / 2);
  const locks = [cap(0.145), hair, 0, 1.73, -0.01];
  switch (head) {
    case 'turban': return [[cap(0.15), cloth, 0, 1.75, 0], [ring(0.135, 0.048), cloth, 0, 1.775, 0], [ring(0.1, 0.04), cloth, 0, 1.82, 0]];
    case 'headcloth': return [[cap(0.156), cloth, 0, 1.73, -0.01], [wrap(1.58, 0.32), cloth], [ring(0.152, 0.016), 0x2a1a10, 0, 1.765, 0]];
    case 'hood': return [[cap(0.162), cloth, 0, 1.715, -0.015], [wrap(1.6, 0.26), cloth]];
    case 'veil': return [[cap(0.158), cloth, 0, 1.715, -0.01], [wrap(1.52, 0.42, 0.35, 1.3), cloth]];
    case 'felt': return [locks, [limb(0.09, 0.145, 0.17), cloth, 0, 1.86, 0], [ring(0.142, 0.022), 0xd8c9a0, 0, 1.785, 0]];
    case 'fur': return [[limb(0.145, 0.15, 0.1), cloth, 0, 1.81, 0], [ring(0.145, 0.04), 0x4a3322, 0, 1.775, 0]];
    case 'cap': return [locks, [cap(0.1).scale(1, 0.65, 1), cloth, 0, 1.83, -0.035]];
    default: return [[cap(0.152).scale(1, 1.05, 1), hair, 0, 1.72, -0.012]];
  }
}

function makePerson(role, faith) {
  faith = faith || FAITHS[turn++ % 3];
  const lands = HOMELANDS[faith].lands, land = Math.floor(rand(0, lands.length));
  const [landName, skinAt, hairAt, headKind, clothAt, outfit, tunicAt, , , , , beard] = lands[land];
  const guard = role === 'templar';
  const skin = SKINS[skinAt], hair = Math.random() < 0.15 ? 0x9a9690 : HAIRS[hairAt];
  let robe = PAINTS[Math.random() < 0.6 ? tunicAt : Math.floor(rand(0, PAINTS.length))];
  let cloth = PAINTS[Math.random() < 0.6 ? clothAt : Math.floor(rand(0, PAINTS.length))];
  let head = civilianHead(headKind, faith), length = outfit === 'robe' ? 0.76 : 0.55;
  const trim = robe === PAINTS[6] ? PAINTS[0] : PAINTS[6];
  if (role === 'woman') { length = 0.86; head = 'veil'; }
  if (role === 'merchant') length = 0.78;
  if (role === 'child') head = faith === 'jewish' ? 'cap' : faith === 'muslim' ? pick(['cap', 'none']) : 'none';
  if (role === 'pilgrim') { robe = pick([0x8a7458, 0x6f5c46, 0x9a8a6a]); length = 0.72; }
  if (role === 'scholar') {        // a monk, a religious scholar or a sage
    length = 0.86;
    if (faith === 'christian') { robe = 0x3a2c22; head = 'monk'; }
    else if (faith === 'muslim') { robe = pick([PAINTS[3], PAINTS[5], PAINTS[2]]); head = 'turban'; cloth = PAINTS[0]; }
    else { robe = pick([PAINTS[2], PAINTS[5]]); head = 'headcloth'; cloth = PAINTS[0]; }
  }
  if (guard) { robe = 0xe8e2d2; length = 0.66; }

  const body = [
    [tube(0.19, 0.2 + length * 0.17, length), robe, 0, 0.98 - length / 2, 0],
    [limb(0.21, 0.19, 0.5), robe, 0, 1.2, 0],
    [ball(0.21, 12).scale(1.05, 0.55, 0.85), robe, 0, 1.44, 0],
    [limb(0.2, 0.2, 0.08), 0x4a3018, 0, 0.99, 0],
    [limb(0.06, 0.07, 0.1), skin, 0, 1.55, 0],
    [ball(0.135, 14), skin, 0, 1.69, 0],
    [ball(0.015, 6), 0x1c120a, -0.048, 1.71, 0.127],
    [ball(0.015, 6), 0x1c120a, 0.048, 1.71, 0.127],
    [new THREE.ConeGeometry(0.023, 0.065, 6).rotateX(0.35), skin, 0, 1.675, 0.145],
  ];
  if (role !== 'woman' && role !== 'child' && (beard !== 'none' || role === 'scholar')) {
    const size = role === 'scholar' || beard === 'long' ? 1.35 : beard === 'full' ? 1.1 : 0.8;
    body.push([ball(0.09, 10).scale(1.1, 0.9 * size, 0.75), hair, 0, 1.625 - 0.025 * size, 0.065]);
  }
  if (guard) {
    body.push([cap(0.152), 0x9aa0a8, 0, 1.73, 0], [new THREE.CylinderGeometry(0.145, 0.22, 0.24, 12, 1, true, Math.PI * 0.4, Math.PI * 1.2), 0x8a9098, 0, 1.6, 0]);
    body.push([box(0.06, 0.26, 0.02), 0xb02a20, 0, 1.24, 0.205], [box(0.18, 0.06, 0.022), 0xb02a20, 0, 1.29, 0.205]);
    body.push([box(0.04, 0.55, 0.07), 0x3a2414, 0.24, 0.72, -0.02]);
  } else if (head === 'monk') {
    body.push([cap(0.15), hair, 0, 1.72, -0.012], [new THREE.CylinderGeometry(0.15, 0.24, 0.26, 12, 1, true, Math.PI * 0.45, Math.PI * 1.1), robe, 0, 1.55, -0.02]);
    body.push([box(0.035, 0.15, 0.02), 0x8a6a40, 0, 1.3, 0.205], [box(0.1, 0.035, 0.02), 0x8a6a40, 0, 1.33, 0.205]);
  } else {
    body.push(...headPieces(head, cloth, hair));
  }
  if (role === 'scholar' && faith === 'jewish') {      // a fringed shawl with dark stripes
    for (const x of [-0.13, 0.13]) body.push([box(0.09, 0.7, 0.02), PAINTS[0], x, 1.08, 0.215], [box(0.09, 0.035, 0.022), PAINTS[2], x, 0.86, 0.217], [box(0.09, 0.035, 0.022), PAINTS[2], x, 0.8, 0.217]);
  }
  if (role === 'merchant') body.push([tube(0.222, 0.34, 0.8), PAINTS[Math.floor(rand(0, PAINTS.length))], 0, 0.94, -0.012], [box(0.14, 0.17, 0.09), 0x4a3018, 0.2, 0.9, 0.12]);
  else if (outfit === 'robe' && role !== 'pilgrim' && !guard && head !== 'monk') body.push([box(0.03, 0.46, 0.02), trim, 0, 1.22, 0.208]);
  if (role === 'pilgrim') body.push([box(0.2, 0.22, 0.12), 0x5a3a20, 0.22, 0.95, 0.05]);
  const root = new THREE.Group(), frame = new THREE.Group();
  root.add(frame);
  frame.add(part(body));
  const jointed = (x, y, pieces) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    g.add(part(pieces));
    frame.add(g);
    return g;
  };
  const legs = [-1, 1].map(s => jointed(0.1 * s, 0.92, [
    [limb(0.075, 0.055, 0.82), pick([0x4b3a2a, 0x3c3630, 0x6a5238]), 0, -0.41, 0],
    [box(0.11, 0.08, 0.23), 0x3a2414, 0, -0.875, 0.045]]));
  const sleeve = guard ? 0x8a9098 : robe;
  const arms = [-1, 1].map(s => jointed(0.25 * s, 1.43, [
    [limb(0.06, 0.05, 0.56), sleeve, 0, -0.27, 0], [ball(0.048, 8), skin, 0, -0.58, 0]]));

  let carry = null;
  if (role === 'pilgrim') frame.add(part([[limb(0.022, 0.028, 1.75), 0x6a4a2a, -0.33, 0.9, 0.12]]));
  else if (role === 'woman' && Math.random() < 0.45) {
    carry = 'jar';
    frame.add(part([[ball(0.16, 12).scale(1, 1.15, 1), 0xb0643a, 0, 2.03, 0], [limb(0.07, 0.09, 0.1), 0xb0643a, 0, 2.24, 0]]));
  } else if (role === 'townsman' && Math.random() < 0.4) {
    carry = 'sack';
    frame.add(part([[ball(0.24, 10).scale(1, 0.85, 1.1), 0xbfa678, 0.1, 1.6, -0.24]]));
  }
  if (role === 'child') root.scale.setScalar(0.64);
  scene.add(root);
  return { root, frame, legs, arms, carry, step: rand(0, 6), pace: 0, role, faith, land: landName };
}

/* ---------- where people go ---------- */
function addWalker(route, width, type, speed) {
  const p = makePerson(type, type === 'templar' ? 'christian' : undefined);
  Object.assign(p, { route, width, speed: speed || rand(1.1, 1.8), lane: rand(-width, width), dir: Math.random() < 0.5 ? 1 : -1, pause: 0, stuck: 0, kind: 'walk' });
  const i = Math.floor(rand(0, route.length - 1)), t = Math.random();
  p.next = p.dir > 0 ? i + 1 : i;
  p.root.position.set(route[i][0] + (route[i + 1][0] - route[i][0]) * t, 0, route[i][1] + (route[i + 1][1] - route[i][1]) * t);
  folk.push(p);
  return p;
}
function addStander(x, z, face, type, faith) {
  const p = makePerson(type, faith);
  Object.assign(p, { kind: 'stand', home: [x, z], face, speed: 1.6 });
  p.root.position.set(x, 0, z);
  p.root.rotation.y = face;
  folk.push(p);
}

(function populate() {
  const crowd = ['townsman', 'townsman', 'woman', 'woman', 'merchant', 'pilgrim', 'scholar', 'child'];
  const streets = [   // route, half-width to stray, how many
    [[[-97, 12], [-60, 12], [-20, 12], [17, 12]], 2, 14],
    [[[-14, -84], [-14, -40], [-14, 12], [-14, 48]], 2.3, 16],
    [[[-12, -42], [30, -42], [74, -42]], 1.8, 7],
    [[[-30, 80], [-30, 52], [-30, 16]], 1.7, 5],
    [[[-28, 52], [10, 52], [41, 52]], 1.3, 4],
    [[[-56, -38], [-18, -38]], 1.3, 4],
    [[[-34, -4], [-42, -5], [-30, -8], [-21, -6]], 1, 4],
    [[[26, -28], [26, 0], [26, 21], [50, 21], [73, 21]], 1.5, 6],
    [[[26, -26], [50, -26], [72, -26]], 1.5, 3],
  ];
  for (const [route, width, n] of streets) for (let i = 0; i < n; i++) addWalker(route, width, pick(crowd));
  for (let i = 0; i < 3; i++) addWalker([[-78, 12], [-20, 12], [16, 12]], 1.5, 'templar', 1.5);
  addWalker([[28, 24], [46, 25], [62, 24]], 1, 'templar', 1.2);

  // sellers behind their stalls, with a few shoppers in front
  for (let z = -31; z <= 4; z += 10) { addStander(-19.7, z, Math.PI / 2, 'merchant'); addStander(-8.3, z - 5, -Math.PI / 2, pick(['merchant', 'woman', 'townsman'])); }
  for (let z = 19; z <= 46; z += 14) addStander(-19.7, z, Math.PI / 2, 'merchant');
  for (let x = -54; x <= -26; x += 7) { addStander(x, 17.8, Math.PI, pick(['merchant', 'woman'])); addStander(x + 0.6, 6.2, 0, 'merchant'); }
  for (const [x, z, f] of [[-17.2, -21, -Math.PI / 2], [-10.8, -16, Math.PI / 2], [-40, 15.4, 0], [-33, 8.6, Math.PI]]) addStander(x, z, f, pick(['woman', 'townsman', 'pilgrim']));
  // pilgrims before the church and guards at the gate
  for (const [x, z] of [[-37, -5], [-34.5, -6.5], [-32, -4.5]]) addStander(x, z, Math.PI, 'pilgrim', 'christian');
  addStander(-82.5, 7, -Math.PI / 2, 'templar', 'christian');
  addStander(-82.5, 18, -Math.PI / 2, 'templar', 'christian');
  // worshippers before Al-Aqsa and at the western wall of the Temple Mount
  for (const [x, z, role] of [[45, 25.5, 'scholar'], [49, 25, 'townsman'], [53.5, 25.8, 'pilgrim']]) addStander(x, z, 0, role, 'muslim');
  for (const [z, role] of [[27, 'scholar'], [30.5, 'pilgrim'], [34, 'woman']]) addStander(18.6, z, Math.PI / 2, role, 'jewish');
})();

// travellers on the roads and folk at the places outside the walls
(function countryFolk() {
  const roads = [
    [[[-96, 12], [-130, 12], [-175, 8], [-205, 0]], 1.8, 8],
    [[[-14, -96], [-14, -130], [-22, -170], [-18, -200]], 1.8, 7],
    [[[86, -42], [100, -42], [124, -36], [150, -24], [174, -16]], 1.2, 6],
    [[[-30, 93], [-33, 120], [-38, 160], [-32, 200]], 1.8, 7],
  ];
  const who = ['townsman', 'woman', 'pilgrim', 'pilgrim', 'merchant', 'scholar'];
  for (const [route, width, n] of roads) for (let i = 0; i < n; i++) addWalker(route, width, pick(who));
  for (const [x, z, f] of [[-155, 42, 1], [-153, 44, -2], [-140, 50, -1.5], [-160, 52, 1.6], [-146, 37, 0]]) addStander(x, z, f, 'merchant');
  for (const [x, z] of [[176, -13], [178, -20], [174.5, -17]]) addStander(x, z, Math.PI / 2, pick(['pilgrim', 'scholar']));
  for (const [x, z, f] of [[114, -26, 1], [120, -24, -2], [56, 108, Math.PI], [61, 108, Math.PI], [-57, 128, Math.PI], [6, -126, Math.PI]]) addStander(x, z, f, pick(['pilgrim', 'woman', 'townsman']));
})();

/* ---------- camels ---------- */
const HIDE = 0xc29660, HIDE2 = 0xa87c48;
function makeCamel(resting) {
  const root = new THREE.Group(), frame = new THREE.Group();
  root.add(frame);
  const rug = pick([0x9b3224, 0x2f5573, 0x7a5a22]);
  frame.add(part([
    [ball(0.62, 18).scale(0.9, 0.85, 1.6), HIDE, 0, 1.72, 0],
    [ball(0.42, 14).scale(0.85, 1.05, 1.15), HIDE, 0, 2.17, -0.08],
    [ball(0.4, 12).scale(1, 1, 1), HIDE, 0, 1.66, 0.62],
    [limb(0.05, 0.025, 0.75).rotateX(0.35), HIDE2, 0, 1.42, -1.05],
    [ball(0.07, 8), 0x5a3c22, 0, 1.06, -1.18],
    [box(1.18, 0.07, 0.95), rug, 0, 2.33, -0.08],
    [box(0.04, 0.45, 0.95), rug, -0.6, 2.12, -0.08],
    [box(0.04, 0.45, 0.95), rug, 0.6, 2.12, -0.08],
    [box(0.38, 0.5, 0.75), 0xb59a6a, -0.72, 1.88, -0.1],
    [box(0.38, 0.5, 0.75), 0x8a6a42, 0.72, 1.88, -0.1],
    [box(0.6, 0.3, 0.6), pick([0xd8c49a, 0xa8432f, 0x6f7a3a]), 0, 2.62, -0.08],
    [limb(0.17, 0.17, 1.0).rotateZ(Math.PI / 2), 0xd8ccb0, 0, 2.5, -0.52],
  ]));
  // the long neck and head move on their own
  const neck = new THREE.Group();
  neck.position.set(0, 1.68, 0.85);
  neck.add(part([
    [limb(0.17, 0.27, 0.75).rotateX(1.25), HIDE, 0, 0.02, 0.28],
    [limb(0.13, 0.18, 0.85).rotateX(0.28), HIDE, 0, 0.42, 0.68],
    [ball(0.19, 12), HIDE, 0, 0.06, 0.58],
    [ball(0.17, 12).scale(0.9, 0.9, 1.15), HIDE, 0, 0.88, 0.83],
    [limb(0.085, 0.12, 0.34).rotateX(Math.PI / 2), HIDE, 0, 0.84, 1.08],
    [ball(0.09, 10).scale(1.05, 0.85, 1), HIDE2, 0, 0.82, 1.25],
    [new THREE.ConeGeometry(0.05, 0.16, 6).rotateZ(0.45), HIDE2, -0.13, 1.05, 0.75],
    [new THREE.ConeGeometry(0.05, 0.16, 6).rotateZ(-0.45), HIDE2, 0.13, 1.05, 0.75],
    [ball(0.028, 6), 0x1c120a, -0.145, 0.93, 0.92],
    [ball(0.028, 6), 0x1c120a, 0.145, 0.93, 0.92],
    [new THREE.TorusGeometry(0.11, 0.015, 6, 14), 0x8c2f24, 0, 0.83, 1.12],
  ]));
  frame.add(neck);
  const legs = [];
  for (const [x, z] of [[-0.3, 0.68], [0.3, 0.68], [-0.3, -0.62], [0.3, -0.62]]) {
    const g = new THREE.Group();
    g.position.set(x, 1.5, z);
    g.add(part([
      [limb(0.17, 0.085, 0.75), HIDE, 0, -0.33, 0],
      [ball(0.095, 8), HIDE2, 0, -0.72, 0],
      [limb(0.075, 0.062, 0.7), HIDE, 0, -1.07, 0],
      [ball(0.11, 8).scale(1.1, 0.55, 1.3), HIDE2, 0, -1.44, 0.04]]));
    frame.add(g);
    legs.push(g);
  }
  if (resting) {   // kneeling: body on the ground, legs folded beneath
    frame.position.y = -1.17;
    for (const [i, g] of legs.entries()) {
      g.visible = false;
      frame.add(part([[limb(0.12, 0.08, 0.8).rotateX(Math.PI / 2), HIDE2, g.position.x * 1.7, 1.32, g.position.z + (i < 2 ? 0.25 : 0.1)]]));
    }
  }
  scene.add(root);
  return { root, frame, neck, legs, step: rand(0, 6), pace: 0, resting };
}
function addCaravan(route, speed) {
  const c = makeCamel(false);
  const lead = makePerson('merchant');
  Object.assign(c, { route, speed, next: 1, dir: 1, lead });
  c.root.position.set(route[0][0], 0, route[0][1]);
  camels.push(c);
}
function addRestingCamel(x, z, face) {
  const c = makeCamel(true);
  c.root.position.set(x, 0, z);
  c.root.rotation.y = face;
  camels.push(c);
}
addCaravan([[-108, 12], [-60, 12], [-18, 12], [15, 12]], 1.25);
addCaravan([[16, 13], [-18, 13], [-60, 13], [-108, 13]], 1.15);
addCaravan([[-14, -82], [-14, -30], [-14, 20], [-14, 46]], 1.2);
addCaravan([[72, -42], [30, -42], [-10, -42]], 1.1);
addCaravan([[-30, 78], [-30, 45], [-30, 18]], 1.0);
addRestingCamel(-96, 21, 2.4);
addRestingCamel(-100, 23.5, 1.9);
addRestingCamel(-94, 4, 0.7);
addRestingCamel(-53, -4, -0.4);
addRestingCamel(-144, 52, -2.2);
addRestingCamel(-158, 47, 0.9);
addRestingCamel(-156, 57, 2.6);
addCaravan([[-205, 0], [-175, 8], [-130, 12], [-108, 12]], 1.2);
addCaravan([[-18, -205], [-22, -170], [-14, -130], [-14, -96]], 1.2);
addCaravan([[-32, 205], [-38, 160], [-33, 120], [-30, 94]], 1.15);

/* ---------- daily life ---------- */
const turnTo = (o, angle, k) => { o.rotation.y += Math.atan2(Math.sin(angle - o.rotation.y), Math.cos(angle - o.rotation.y)) * Math.min(1, k); };
function swing(p, dt, speed) {
  p.pace += ((speed > 0.1 ? 1 : 0) - p.pace) * Math.min(1, 6 * dt);
  p.step += dt * speed * 4.2;
  const a = Math.sin(p.step) * 0.5 * p.pace;
  p.legs[0].rotation.x = a;
  p.legs[1].rotation.x = -a;
  p.arms[0].rotation.x = p.carry === 'jar' ? -2.9 : -a * 0.7;
  p.arms[0].rotation.z = p.carry === 'jar' ? 0.12 : 0;
  p.arms[1].rotation.x = p.carry === 'sack' ? -0.5 : a * 0.7;
  p.frame.position.y = Math.abs(Math.cos(p.step)) * 0.035 * p.pace;
}

const want = new THREE.Vector3();
// fight: the middle of a duel, or null. hero: where the player stands.
function updateCrowd(dt, hero, fight) {
  for (const p of folk) {
    const at = p.root.position;
    p.root.visible = Math.hypot(at.x - hero.x, at.z - hero.z) < 95;
    want.set(0, 0, 0);
    let speed = p.speed, look = null;
    const scare = fight ? Math.hypot(at.x - fight.x, at.z - fight.z) : 99;
    if (scare < 8) {                       // back away from a sword fight, but keep watching
      if (scare < 6.5) { want.set(at.x - fight.x, 0, at.z - fight.z); speed = 3.2; }
      look = Math.atan2(fight.x - at.x, fight.z - at.z);
    } else if (p.kind === 'walk') {
      const [tx, tz] = p.route[p.next];
      const prev = p.route[p.next - p.dir] || p.route[p.next + p.dir];
      const dx = tx - prev[0], dz = tz - prev[1], len = Math.hypot(dx, dz) || 1;
      want.set(tx - dz / len * p.lane - at.x, 0, tz + dx / len * p.lane - at.z);
      if (want.length() < 1) {
        if (!p.route[p.next + p.dir]) { p.dir = -p.dir; p.pause = rand(1, 4); }
        p.next += p.dir;
        want.set(0, 0, 0);
      }
      if ((p.pause -= dt) > 0) want.set(0, 0, 0);
      // step around the player rather than through
      const gx = at.x - hero.x, gz = at.z - hero.z, near = Math.hypot(gx, gz);
      if (near < 1.4 && want.lengthSq()) { want.normalize(); want.x += gx / near * 1.3; want.z += gz / near * 1.3; }
    } else {
      want.set(p.home[0] - at.x, 0, p.home[1] - at.z);
      if (want.length() < 0.15) { want.set(0, 0, 0); look = p.face; }
    }
    const moving = want.lengthSq() > 0.0001;
    if (moving) {
      want.normalize();
      const bx = at.x, bz = at.z;
      at.addScaledVector(want, speed * dt);
      pushOut(at, 0.28);
      if (look === null) look = Math.atan2(want.x, want.z);
      // turn back if a wall or stall is in the way
      p.stuck = Math.hypot(at.x - bx, at.z - bz) < speed * dt * 0.35 ? (p.stuck || 0) + dt : 0;
      if (p.stuck > 1.2 && p.kind === 'walk' && p.route[p.next - p.dir]) { p.dir = -p.dir; p.next += p.dir; p.stuck = 0; }
    }
    // never stand inside the player
    const gx = at.x - hero.x, gz = at.z - hero.z, near = Math.hypot(gx, gz);
    if (near < 0.7 && near > 0.001) { at.x += gx / near * (0.7 - near); at.z += gz / near * (0.7 - near); }
    if (look !== null) turnTo(p.root, look, 7 * dt);
    at.y = height(at.x, at.z);
    swing(p, dt, moving ? speed : 0);
  }

  for (const c of camels) {
    const at = c.root.position;
    c.root.visible = Math.hypot(at.x - hero.x, at.z - hero.z) < 120;
    c.step += dt;
    // camels cannot be walked through
    const gx = hero.x - at.x, gz = hero.z - at.z;
    const fx = Math.sin(c.root.rotation.y), fz = Math.cos(c.root.rotation.y);
    for (const offset of [-0.55, 0.55]) {
      const hx = gx - fx * offset, hz = gz - fz * offset, d = Math.hypot(hx, hz);
      if (d < 1.05 && d > 0.001) { hero.x += hx / d * (1.05 - d); hero.z += hz / d * (1.05 - d); }
    }
    if (c.resting) {
      c.neck.rotation.x = Math.sin(c.step * 0.7) * 0.07;
      continue;
    }
    const [tx, tz] = c.route[c.next];
    want.set(tx - at.x, 0, tz - at.z);
    if (want.length() < 0.6) {
      if (!c.route[c.next + c.dir]) c.dir = -c.dir;
      c.next += c.dir;
    }
    want.normalize();
    const inWay = gx * fx + gz * fz > 0 && Math.hypot(gx, gz) < 3.6;
    const fighting = fight && Math.hypot(at.x + fx * 2 - fight.x, at.z + fz * 2 - fight.z) < 8;
    const speed = inWay || fighting ? 0 : c.speed;
    at.addScaledVector(want, speed * dt);
    turnTo(c.root, Math.atan2(want.x, want.z), 2.5 * dt);
    c.pace += ((speed ? 1 : 0) - c.pace) * Math.min(1, 4 * dt);
    c.walked = (c.walked || 0) + speed * dt * 2.6;
    const a = Math.sin(c.walked) * 0.32 * c.pace;   // camels swing both legs on one side together
    c.legs.forEach((g, i) => { g.rotation.x = i % 2 ? -a : a; });
    c.neck.rotation.x = Math.sin(c.walked * 2) * 0.05;
    c.frame.position.y = Math.abs(Math.cos(c.walked)) * 0.05 * c.pace;

    // the handler walks ahead with the rope
    const lead = c.lead;
    lead.root.position.set(at.x + Math.sin(c.root.rotation.y) * 2.7, 0, at.z + Math.cos(c.root.rotation.y) * 2.7);
    lead.root.rotation.y = c.root.rotation.y;
    lead.root.visible = c.root.visible;
    at.y = height(at.x, at.z);
    lead.root.position.y = height(lead.root.position.x, lead.root.position.z);
    swing(lead, dt, speed);
    lead.arms[0].rotation.x = 0.55;
  }
}
