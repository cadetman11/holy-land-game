'use strict';
/* The people and camels of the city. Each body part is one merged mesh, so a busy street stays quick. */
const folk = [], camels = [];
const folkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.25, side: THREE.DoubleSide });

function part(list) {   // [geometry, colour, x, y, z] pieces joined into one mesh
  const geos = [];
  let n = 0;
  for (const [geo, color, x = 0, y = 0, z = 0] of list) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.translate(x, y, z);
    geos.push([g, linear(color)]);
    n += g.attributes.position.count;
  }
  // one typed pass: plain arrays of boxed numbers took far too much memory for the townsfolk
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let at = 0;
  for (const [g, c] of geos) {
    const count = g.attributes.position.count;
    pos.set(g.attributes.position.array, at * 3);
    nor.set(g.attributes.normal.array, at * 3);
    for (let i = 0; i < count; i++) {
      const k = (at + i) * 3;
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
    at += count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, folkMat);
  m.castShadow = true;
  return m;
}
const pick = list => list[Math.floor(rand(0, list.length))];
const limb = (a, b, h) => cyl(a, b, h, 6);
const tube = (a, b, h) => cylinderG(a, b, h, 8, 1, true);
const cap = r => sphereG(r, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
const bent = (points, a, b) => taper(points, a, b, 4, 6);

const FAITHS = ['christian', 'muslim', 'jewish'];
let turn = 0;   // faiths take turns, so the streets hold a fair share of each

function civilianHead(head, faith) {   // nobody goes shopping in a helmet
  if (head === 'turbanhelm') return 'turban';
  if (head === 'helm' || head === 'kettle') return pick(faith === 'jewish' ? ['cap', 'hood'] : ['hood', 'felt', 'none', 'none']);
  return head;
}
function headPieces(head, cloth, hair) {
  const wrap = (y, h, from = 0.4, sweep = 1.2) => cylinderG(0.147, 0.23, h, 8, 1, true, Math.PI * from, Math.PI * sweep).translate(0, y, -0.01);
  const ring = (r, tube) => torusG(r, tube, 4, 10).rotateX(Math.PI / 2);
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

const WAIST = 0.98;
function painted(geo, colorAt) {   // a smooth piece of cloth, coloured point by point
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = linear(colorAt(p.getY(i))); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, folkMat);
  m.castShadow = true;
  return m;
}
function robeSkirt(length, wide, color, trim) {   // from the hem (0) up to the belt, with a woven band at the foot
  const flare = y => (y < length * 0.33 ? 0.19 + length * (0.17 - 0.08 * y / (length * 0.33))
    : y < length * 0.7 ? 0.19 + length * 0.09 + (0.01 - length * 0.09) * (y - length * 0.33) / (length * 0.37) : 0.2 - 0.01 * (y - length * 0.7) / (length * 0.3));
  const rows = [0, 0.045, 0.047, length * 0.16, length * 0.33, length * 0.5, length * 0.7, length * 0.86, length];
  const geo = lathe(rows.map(y => [flare(y), y]), 14, 5, 0.085).scale(wide, 1, 0.86);
  return painted(geo, y => (y < 0.046 ? trim : color));
}
function cultureWear(culture) {
  if (!culture || typeof CULTURES === 'undefined') return null;
  return CULTURES[culture]?.wear || null;
}
function makePersonHD(role, faith, culture) {
  faith = faith || FAITHS[turn++ % 3];
  const lands = HOMELANDS[faith].lands, land = Math.floor(rand(0, lands.length));
  const [landName, skinAt, hairAt, headKind, clothAt, outfit, tunicAt, , , , , beard] = lands[land];
  const guard = role === 'templar';
  const skin = SKINS[skinAt], hair = Math.random() < 0.15 ? 0x9a9690 : HAIRS[hairAt];
  let robe = PAINTS[Math.random() < 0.6 ? tunicAt : Math.floor(rand(0, PAINTS.length))];
  let cloth = PAINTS[Math.random() < 0.6 ? clothAt : Math.floor(rand(0, PAINTS.length))];
  let head = civilianHead(headKind, faith), length = outfit === 'robe' ? 0.76 : 0.55;
  const wear = cultureWear(culture);
  if (wear) { robe = pick(wear.robes); cloth = pick(wear.cloth); head = pick(wear.heads); length = 0.7; }
  const rich = role === 'merchant' && Math.random() < 0.55;
  const poor = (role === 'townsman' || role === 'pilgrim' || role === 'woman') && Math.random() < 0.32;
  if (rich) { robe = pick([0x9b2c22, 0x1f4a5a, 0x6a2f62, 0xd8a43a]); cloth = pick([0xf0e8d8, 0xd8a43a]); }
  if (poor) { robe = pick([0x6a5a44, 0x7a6a52, 0x5a5040]); cloth = pick([0x8a7a60, 0x6a604e]); }
  const trim = robe === PAINTS[6] ? PAINTS[0] : PAINTS[6];
  if (role === 'woman') { length = 0.86; head = 'veil'; }
  if (role === 'merchant') length = 0.78;
  if (role === 'child') head = faith === 'jewish' ? 'cap' : faith === 'muslim' ? pick(['cap', 'none']) : 'none';
  if (role === 'elder') { length = 0.8; head = faith === 'jewish' ? 'cap' : faith === 'muslim' ? 'turban' : 'headcloth'; }
  if (role === 'pilgrim') { robe = pick([0x8a7458, 0x6f5c46, 0x9a8a6a]); length = 0.72; }
  if (role === 'scholar') {        // a monk, a religious scholar or a sage
    length = 0.86;
    if (faith === 'christian') { robe = 0x3a2c22; head = 'monk'; }
    else if (faith === 'muslim') { robe = pick([PAINTS[3], PAINTS[5], PAINTS[2]]); head = 'turban'; cloth = PAINTS[0]; }
    else { robe = pick([PAINTS[2], PAINTS[5]]); head = 'headcloth'; cloth = PAINTS[0]; }
  }
  if (guard) { robe = 0xe8e2d2; length = 0.66; }

  const hem = 0.98 - length, wide = role === 'woman' ? 0.9 : 1;
  const body = [   // chest, sloping shoulders, belt and neck
    [lathe([[0.19, 0], [0.183, 0.1], [0.212, 0.26], [0.238, 0.36], [0.25, 0.43], [0.234, 0.48], [0.15, 0.52], [0.07, 0.535], [0.001, 0.53]], 14).scale(wide, 1, 0.78), robe, 0, 0.96, 0],
    [limb(0.2, 0.2, 0.08).scale(wide, 1, 0.84), 0x4a3018, 0, 0.99, 0],
    [box(0.07, 0.06, 0.02), 0xc9a45c, 0, 0.99, 0.172],
  ];
  const face = [
    [taper([[0, 1.5, -0.008], [0, 1.57, 0.004], [0, 1.63, 0.01]], 0.064, 0.056, 4, 8), skin],
    [ball(0.126, 12).scale(0.93, 1.1, 0.98), skin, 0, 1.695, 0],
    [ball(0.09, 9).scale(0.94, 0.74, 0.98), skin, 0, 1.628, 0.028],
    [bent([[0, 1.718, 0.115], [0, 1.682, 0.14], [0, 1.664, 0.143]], 0.009, 0.018), skin],
    [ball(0.018, 6).scale(1.4, 0.85, 1), skin, 0, 1.662, 0.132],
    [bent([[-0.024, 1.63, 0.113], [0, 1.633, 0.125], [0.024, 1.63, 0.113]], 0.0055, 0.0055), 0x7a4236],
    [ball(0.016, 8).scale(1.4, 0.5, 0.7), 0x8a4a3e, 0, 1.619, 0.113],
  ];
  for (const s of [-1, 1]) face.push(
    [taper([[s * 0.075, 1.733, 0.09], [s * 0.045, 1.738, 0.11], [s * 0.012, 1.73, 0.11]], 0.011, 0.011, 4, 6), skin],   // brow ridge
    [bent([[s * 0.064, 1.716, 0.106], [s * 0.043, 1.722, 0.119], [s * 0.022, 1.715, 0.112]], 0.0055, 0.0045), skin]);   // eyelids
  for (const s of [-1, 1]) face.push(
    [ball(0.019, 6).scale(1.2, 0.66, 0.6), 0xf2ebe0, s * 0.043, 1.709, 0.108],
    [ball(0.0095, 5), 0x2a180a, s * 0.043, 1.709, 0.119],
    [bent([[s * 0.078, 1.737, 0.104], [s * 0.046, 1.751, 0.124], [s * 0.015, 1.74, 0.119]], 0.006, 0.006), hair],
    [ball(0.027, 6).scale(0.45, 1.15, 0.75), skin, s * 0.119, 1.69, -0.004]);
  if (role !== 'woman' && role !== 'child' && (beard !== 'none' || role === 'scholar')) {
    const size = role === 'scholar' || beard === 'long' ? 1.35 : beard === 'full' ? 1.1 : 0.8;
    face.push([ball(0.082, 8).scale(1.12, 0.85 * size, 0.78), hair, 0, 1.6 - 0.025 * size, 0.056]);
    for (const s of [-1, 1]) face.push(
      [bent([[s * 0.115, 1.71, 0.02], [s * 0.1, 1.64, 0.062], [s * 0.045, 1.6, 0.1]], 0.012, 0.028), hair],
      [bent([[0, 1.65, 0.137], [s * 0.03, 1.643, 0.132], [s * 0.052, 1.622, 0.116]], 0.01, 0.003), hair]);
  }
  if (guard) {
    face.push([cap(0.152), 0x9aa0a8, 0, 1.73, 0], [cylinderG(0.145, 0.22, 0.24, 8, 1, true, Math.PI * 0.4, Math.PI * 1.2), 0x8a9098, 0, 1.6, 0]);
    body.push([box(0.06, 0.26, 0.02), 0xb02a20, 0, 1.24, 0.205], [box(0.18, 0.06, 0.022), 0xb02a20, 0, 1.29, 0.205]);
    body.push([box(0.04, 0.55, 0.07), 0x3a2414, 0.24, 0.72, -0.02]);
  } else if (head === 'monk') {
    face.push([cap(0.15), hair, 0, 1.72, -0.012]);
    body.push([cylinderG(0.15, 0.24, 0.26, 8, 1, true, Math.PI * 0.45, Math.PI * 1.1), robe, 0, 1.55, -0.02]);
    body.push([box(0.035, 0.15, 0.02), 0x8a6a40, 0, 1.3, 0.205], [box(0.1, 0.035, 0.02), 0x8a6a40, 0, 1.33, 0.205]);
  } else {
    face.push(...headPieces(head, cloth, hair));
  }
  if (role === 'scholar' && faith === 'jewish') {      // a fringed shawl with dark stripes
    for (const x of [-0.13, 0.13]) body.push([box(0.09, 0.7, 0.02), PAINTS[0], x, 1.08, 0.215], [box(0.09, 0.035, 0.022), PAINTS[2], x, 0.86, 0.217], [box(0.09, 0.035, 0.022), PAINTS[2], x, 0.8, 0.217]);
  }
  const coat = role === 'merchant' ? PAINTS[Math.floor(rand(0, PAINTS.length))] : null;
  if (coat !== null) body.push([box(0.14, 0.17, 0.09), 0x4a3018, 0.2, 0.9, 0.12]);
  else if (outfit === 'robe' && role !== 'pilgrim' && !guard && head !== 'monk') body.push([box(0.03, 0.46, 0.02), trim, 0, 1.22, 0.208]);
  if (role === 'pilgrim') body.push([box(0.2, 0.22, 0.12), 0x5a3a20, 0.22, 0.95, 0.05]);
  if (HD) {
    for (const s of [-1, 1]) face.push(
      [ball(0.003, 6), 0xffffff, s * 0.043 + 0.0035, 1.7125, 0.128],
      [ball(0.0045, 6), 0x3a2016, s * 0.009, 1.657, 0.144],
      [torusG(0.015, 0.004, 4, 8).rotateY(Math.PI / 2), skin, s * 0.124, 1.69, -0.002],
      [bent([[s * 0.022, 1.716, 0.117], [s * 0.044, 1.724, 0.126], [s * 0.066, 1.715, 0.111]], 0.0025, 0.0025), 0x1a0f08]);
    body.push([torusG(0.07, 0.007, 4, 10).rotateX(Math.PI / 2), trim, 0, 1.503, 0]);                                      // collar
    body.push([box(0.1, 0.11, 0.06), 0x5a3a20, -0.15 * wide, 0.9, 0.15], [box(0.11, 0.04, 0.066), 0x3a2414, -0.15 * wide, 0.945, 0.15], [ball(0.011, 6), 0xc9a45c, -0.15 * wide, 0.93, 0.186]);
  }
  const root = new THREE.Group(), frame = new THREE.Group();
  root.add(frame);
  const jointed = (parent, x, y, pieces) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    g.add(part(pieces));
    parent.add(g);
    return g;
  };
  // everything above the belt leans and turns together; its pieces are measured from the ground
  const upper = new THREE.Group();
  upper.position.y = WAIST;
  frame.add(upper);
  const trunk = part(body);
  trunk.position.y = -WAIST;
  upper.add(trunk);
  const neck = new THREE.Group();
  neck.position.y = 1.52 - WAIST;
  const headMesh = part(face);
  headMesh.position.y = -1.52;
  headMesh.castShadow = false;
  neck.add(headMesh);
  upper.add(neck);

  const robes = [];
  const legRig = { legX: 0.1, thighLen: 0.44, shinLen: 0.44, thighR: 0.09, shinR: 0.064, margin: 0.02 };
  const skirt = robeSkirt(length, wide, robe, trim);
  skirt.position.y = hem;
  frame.add(skirt);
  robes.push(garment(skirt, 0.94 - hem, 0.94 - hem, legRig));
  if (coat !== null) {   // a merchant's long open coat
    const geo = new THREE.CylinderGeometry(0.222, 0.34, 0.8, 12, 4, true, Math.PI * 0.3, Math.PI * 1.4);
    const cloak = painted(geo, () => coat);
    cloak.position.set(0, 0.94, -0.012);
    frame.add(cloak);
    robes.push(garment(cloak, 0.02, 0.42, legRig));
  }

  // separate knee, elbow and neck joints keep the close-up walk and look-about natural;
  // limbs do not cast shadows (saves draw calls and reads fine at this scale)
  const shadowless = g => { g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g; };
  const hose = pick([0x4b3a2a, 0x3c3630, 0x6a5238]), shins = [];
  const legs = [-1, 1].map(s => {
    const leg = jointed(frame, 0.1 * s, 0.92, [
      [bent([[0, 0.02, 0], [0, -0.22, 0.012], [0, -0.44, 0.008]], 0.09, 0.062), hose],
      [ball(0.062, 6), hose, 0, -0.44, 0.008]]);
    shins.push(shadowless(jointed(leg, 0, -0.44, [
      [taper([[0, 0, 0.006], [0, -0.12, -0.014], [0, -0.3, 0]], 0.064, 0.043, 4, 6), hose],                     // calf
      [bent([[0, -0.22, 0], [0, -0.42, 0]], 0.058, 0.055), 0x3a2414],                                            // boot
      [torusG(0.06, 0.008, 3, 8).rotateX(Math.PI / 2), 0x6a4a2a, 0, -0.23, 0],
      [ball(0.058, 6), 0x3a2414, 0, -0.43, -0.01],
      [bent([[0, -0.43, -0.02], [0, -0.442, 0.07], [0, -0.45, 0.15]], 0.058, 0.04), 0x3a2414],
      [ball(0.04, 6), 0x3a2414, 0, -0.45, 0.15],
      [box(0.092, 0.018, 0.23), 0x1c1008, 0, -0.482, 0.062]])));
    return shadowless(leg);
  });
  const sleeve = guard ? 0x8a9098 : robe, fores = [];
  const arms = [-1, 1].map(s => {
    const arm = jointed(upper, 0.248 * s * wide, 1.42 - WAIST, [
      [ball(0.076, 8).scale(1, 0.9, 1), sleeve, -0.008 * s, -0.012, -0.003],
      [taper([[0, 0, 0], [0.016 * s, -0.14, -0.012], [0.015 * s, -0.28, -0.012]], 0.072, 0.054, 4, 6), sleeve],
      [ball(0.054, 6), sleeve, 0.015 * s, -0.28, -0.012]]);
    fores.push(shadowless(jointed(arm, 0.015 * s, -0.28, [
      [taper([[0, 0, -0.012], [-0.001 * s, -0.11, 0.008], [-0.003 * s, -0.22, 0.04]], 0.055, 0.04, 4, 6), sleeve],
      [torusG(0.04, 0.004, 3, 8).rotateX(Math.PI / 2 - 0.25), trim, -0.003 * s, -0.215, 0.038],                  // cuff
      [taper([[-0.003 * s, -0.215, 0.038], [-0.003 * s, -0.255, 0.043]], 0.026, 0.022, 3, 10), skin],              // wrist
      [ball(0.033, 6).scale(0.7, 1.15, 1), skin, -0.003 * s, -0.278, 0.044],                                     // palm
      [bent([[-0.022 * s, -0.262, 0.058], [-0.03 * s, -0.29, 0.072], [-0.026 * s, -0.308, 0.07]], 0.012, 0.008), skin],   // thumb
      ...(HD ? [-1.5, -0.5, 0.5, 1.5].map(i => [bent([[-0.003 * s, -0.29, 0.044 + i * 0.015], [-0.009 * s, -0.33, 0.046 + i * 0.016], [-0.02 * s, -0.343, 0.044 + i * 0.015]], 0.0082, 0.0058), skin])
        : [[ball(0.028, 8).scale(0.6, 1.2, 1), skin, -0.006 * s, -0.312, 0.044]])])));
    return shadowless(arm);
  });

  let carry = null, staff = null;
  if (role === 'pilgrim') {   // the staff is held in the hand and plants with each step
    carry = 'staff';
    staff = part([[limb(0.022, 0.028, 1.46), 0x6a4a2a, 0, -0.26, 0], [ball(0.042, 8), 0x4a3018, 0, 0.47, 0], [limb(0.033, 0.033, 0.14), 0x3a2414, 0, 0, 0]]);
    staff.position.set(-0.262, 0.98, 0.35);
    frame.add(staff);
    arms[0].rotation.x = -0.6;
  } else if (role === 'woman' && Math.random() < 0.45) {
    carry = 'jar';
    const jar = part([[ball(0.16, 8).scale(1, 1.15, 1), 0xb0643a, 0, 2.03, 0], [limb(0.07, 0.09, 0.1), 0xb0643a, 0, 2.24, 0]]);
    jar.position.y = -1.52;
    neck.add(jar);
  } else if (role === 'townsman' && Math.random() < 0.4) {
    carry = 'sack';   // cradled at the right hip, under the bent arm
    const sack = part([
      [ball(0.205, 8).scale(1, 0.84, 1.0), 0xbfa678, 0.275, 1.19, 0.15],
      [ball(0.075, 6), 0xae9466, 0.275, 1.345, 0.145],
      [torusG(0.07, 0.014, 3, 8), 0x8a7248, 0.275, 1.305, 0.145],
      [ball(0.09, 6).scale(0.9, 0.7, 0.9), 0xb09668, 0.31, 1.09, 0.19],
    ]);
    sack.position.y = -WAIST;
    upper.add(sack);
  }
  if (role === 'child') root.scale.setScalar(0.64);
  else if (role === 'elder') root.scale.setScalar(0.92);
  scene.add(root);
  return { root, frame, upper, neck, legs, shins, arms, fores, robes, carry, staff, step: rand(0, 6), t: rand(0, 90), pace: 0, role, faith, land: landName };
}

/* The downloaded game has the finer people, with joints and moving clothes; the website keeps the lighter ones. */
function makePersonPlain(role, faith, culture) {
  faith = faith || FAITHS[turn++ % 3];
  const lands = HOMELANDS[faith].lands, land = Math.floor(rand(0, lands.length));
  const [landName, skinAt, hairAt, headKind, clothAt, outfit, tunicAt, , , , , beard] = lands[land];
  const guard = role === 'templar';
  const skin = SKINS[skinAt], hair = Math.random() < 0.15 ? 0x9a9690 : HAIRS[hairAt];
  let robe = PAINTS[Math.random() < 0.6 ? tunicAt : Math.floor(rand(0, PAINTS.length))];
  let cloth = PAINTS[Math.random() < 0.6 ? clothAt : Math.floor(rand(0, PAINTS.length))];
  let head = civilianHead(headKind, faith), length = outfit === 'robe' ? 0.76 : 0.55;
  const wear = cultureWear(culture);
  if (wear) { robe = pick(wear.robes); cloth = pick(wear.cloth); head = pick(wear.heads); length = 0.7; }
  const rich = role === 'merchant' && Math.random() < 0.55;
  const poor = (role === 'townsman' || role === 'pilgrim' || role === 'woman') && Math.random() < 0.32;
  if (rich) { robe = pick([0x9b2c22, 0x1f4a5a, 0x6a2f62, 0xd8a43a]); cloth = pick([0xf0e8d8, 0xd8a43a]); }
  if (poor) { robe = pick([0x6a5a44, 0x7a6a52, 0x5a5040]); cloth = pick([0x8a7a60, 0x6a604e]); }
  const trim = robe === PAINTS[6] ? PAINTS[0] : PAINTS[6];
  if (role === 'woman') { length = 0.86; head = 'veil'; }
  if (role === 'merchant') length = 0.78;
  if (role === 'child') head = faith === 'jewish' ? 'cap' : faith === 'muslim' ? pick(['cap', 'none']) : 'none';
  if (role === 'elder') { length = 0.8; head = faith === 'jewish' ? 'cap' : faith === 'muslim' ? 'turban' : 'headcloth'; }
  if (role === 'pilgrim') { robe = pick([0x8a7458, 0x6f5c46, 0x9a8a6a]); length = 0.72; }
  if (role === 'scholar') {        // a monk, a religious scholar or a sage
    length = 0.86;
    if (faith === 'christian') { robe = 0x3a2c22; head = 'monk'; }
    else if (faith === 'muslim') { robe = pick([PAINTS[3], PAINTS[5], PAINTS[2]]); head = 'turban'; cloth = PAINTS[0]; }
    else { robe = pick([PAINTS[2], PAINTS[5]]); head = 'headcloth'; cloth = PAINTS[0]; }
  }
  if (guard) { robe = 0xe8e2d2; length = 0.66; }

  const hem = 0.98 - length, wide = role === 'woman' ? 0.9 : 1;
  const body = [
    [lathe([[0.19, 0], [0.185, 0.1], [0.22, 0.28], [0.235, 0.38], [0.2, 0.46], [0.09, 0.52], [0.001, 0.53]], 8).scale(wide, 1, 0.8), robe, 0, 0.96, 0],
    [limb(0.2, 0.2, 0.08).scale(wide, 1, 0.84), 0x4a3018, 0, 0.99, 0],
    [box(0.07, 0.06, 0.02), 0xc9a45c, 0, 0.99, 0.172],
    [limb(0.058, 0.072, 0.11), skin, 0, 1.55, 0],
    [ball(0.132, 8).scale(0.95, 1.08, 0.98), skin, 0, 1.69, 0],
    [ball(0.085, 6).scale(1, 0.72, 0.98), skin, 0, 1.63, 0.035],
    [bent([[0, 1.715, 0.122], [0, 1.68, 0.148], [0, 1.662, 0.15]], 0.011, 0.02), skin],
    [bent([[-0.026, 1.63, 0.121], [0, 1.633, 0.133], [0.026, 1.63, 0.121]], 0.006, 0.006), 0x7a4236],
  ];
  for (const s of [-1, 1]) body.push(
    [ball(0.022, 5).scale(1.2, 0.68, 0.6), 0xf2ebe0, s * 0.045, 1.71, 0.113],
    [ball(0.012, 4), 0x2a180a, s * 0.045, 1.71, 0.127],
    [bent([[s * 0.078, 1.737, 0.108], [s * 0.046, 1.75, 0.125], [s * 0.015, 1.74, 0.122]], 0.006, 0.006), hair],
    [ball(0.027, 8).scale(0.45, 1.15, 0.75), skin, s * 0.127, 1.69, 0]);
  if (role !== 'woman' && role !== 'child' && (beard !== 'none' || role === 'scholar')) {
    const size = role === 'scholar' || beard === 'long' ? 1.35 : beard === 'full' ? 1.1 : 0.8;
    body.push([ball(0.085, 7).scale(1.15, 0.85 * size, 0.78), hair, 0, 1.612 - 0.025 * size, 0.06]);
    for (const s of [-1, 1]) body.push(
      [bent([[s * 0.115, 1.71, 0.02], [s * 0.1, 1.64, 0.062], [s * 0.045, 1.6, 0.1]], 0.012, 0.028), hair],
      [bent([[0, 1.65, 0.137], [s * 0.03, 1.643, 0.132], [s * 0.052, 1.622, 0.116]], 0.01, 0.003), hair]);
  }
  if (guard) {
    body.push([cap(0.152), 0x9aa0a8, 0, 1.73, 0], [cylinderG(0.145, 0.22, 0.24, 7, 1, true, Math.PI * 0.4, Math.PI * 1.2), 0x8a9098, 0, 1.6, 0]);
    body.push([box(0.06, 0.26, 0.02), 0xb02a20, 0, 1.24, 0.205], [box(0.18, 0.06, 0.022), 0xb02a20, 0, 1.29, 0.205]);
    body.push([box(0.04, 0.55, 0.07), 0x3a2414, 0.24, 0.72, -0.02]);
  } else if (head === 'monk') {
    body.push([cap(0.15), hair, 0, 1.72, -0.012], [cylinderG(0.15, 0.24, 0.26, 7, 1, true, Math.PI * 0.45, Math.PI * 1.1), robe, 0, 1.55, -0.02]);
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
  if (HD && segFine) {
    for (const s of [-1, 1]) body.push(
      [ball(0.0035, 6), 0xffffff, s * 0.045 + 0.004, 1.714, 0.1385],
      [ball(0.005, 6), 0x3a2016, s * 0.01, 1.657, 0.152],
      [bent([[s * 0.024, 1.718, 0.124], [s * 0.046, 1.727, 0.132], [s * 0.068, 1.717, 0.12]], 0.003, 0.003), 0x1a0f08]);
    body.push([torusG(0.098, 0.014, 3, 8).rotateX(Math.PI / 2), trim, 0, 1.485, 0]);                                     // collar
    body.push([torusG(0.19 + length * 0.17, 0.012, 3, 10).rotateX(Math.PI / 2).scale(wide, 1, 0.86), trim, 0, hem + 0.015, 0]);   // hem band
    body.push([box(0.1, 0.11, 0.06), 0x5a3a20, -0.15 * wide, 0.9, 0.15], [box(0.11, 0.04, 0.066), 0x3a2414, -0.15 * wide, 0.945, 0.15], [ball(0.011, 6), 0xc9a45c, -0.15 * wide, 0.93, 0.186]);
  }
  const root = new THREE.Group(), frame = new THREE.Group();
  root.add(frame);
  frame.add(part(body));
  const legRig = { legX: 0.1, thighLen: 0.44, shinLen: 0.44, thighR: 0.09, shinR: 0.064, margin: 0.02 };
  const skirt = part([[lathe([[0.19 + length * 0.17, 0], [0.19 + length * 0.09, length * 0.33], [0.2, length * 0.7], [0.19, length]], 8, 4, 0.08).scale(wide, 1, 0.86), robe, 0, hem, 0]]);
  frame.add(skirt);
  const robes = [garment(skirt, 0.94 - hem, 0.94 - hem, legRig)];
  const jointed = (x, y, pieces) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    g.add(part(pieces));
    frame.add(g);
    return g;
  };
  const hose = pick([0x4b3a2a, 0x3c3630, 0x6a5238]);
  const legs = [-1, 1].map(s => jointed(0.1 * s, 0.92, [
    [bent([[0, 0, 0], [0, -0.4, 0.015], [0, -0.82, 0]], 0.085, 0.048), hose],
    [bent([[0, -0.66, 0], [0, -0.86, 0]], 0.062, 0.062), 0x3a2414],
    [bent([[0, -0.868, -0.02], [0, -0.878, 0.07], [0, -0.884, 0.15]], 0.06, 0.042), 0x3a2414],
    [ball(0.06, 5), 0x3a2414, 0, -0.868, -0.02], [ball(0.042, 5), 0x3a2414, 0, -0.884, 0.15],
    ...(HD && segFine ? [-0.7, -0.76].map(y => [torusG(0.064, 0.007, 6, 16).rotateX(Math.PI / 2), 0x6a4a2a, 0, y, 0]) : [])]));
  const sleeve = guard ? 0x8a9098 : robe;
  const arms = [-1, 1].map(s => jointed(0.245 * s * wide, 1.42, [
    [ball(0.082, 6), sleeve, -0.01 * s, -0.01, 0],
    [bent([[0, 0, 0], [0.018 * s, -0.28, -0.02], [0.012 * s, -0.5, 0.03]], 0.078, 0.052), sleeve],
    [ball(0.04, 5).scale(0.8, 1.2, 1), skin, 0.012 * s, -0.56, 0.042],
    [bent([[-0.008 * s, -0.535, 0.055], [-0.022 * s, -0.575, 0.075]], 0.016, 0.01), skin],
    ...(HD && segFine ? [-1, 0, 1].map(i => [bent([[0.012 * s + i * 0.018, -0.575, 0.045], [0.012 * s + i * 0.018, -0.615, 0.062], [0.012 * s + i * 0.018, -0.628, 0.042]], 0.0095, 0.006), skin]) : []),
    ...(HD && segFine ? [[torusG(0.055, 0.008, 6, 16).rotateX(Math.PI / 2), 0x3a2414, 0.014 * s, -0.49, 0.028]] : [])]));

  let carry = null, staff = null;
  if (role === 'pilgrim') {   // the staff is held in the hand and plants with each step
    carry = 'staff';
    staff = part([[limb(0.022, 0.028, 1.46), 0x6a4a2a, 0, -0.26, 0], [ball(0.042, 8), 0x4a3018, 0, 0.47, 0], [limb(0.033, 0.033, 0.14), 0x3a2414, 0, 0, 0]]);
    staff.position.set(-0.262, 0.98, 0.35);
    frame.add(staff);
    arms[0].rotation.x = -0.6;
  } else if (role === 'woman' && Math.random() < 0.45) {
    carry = 'jar';
    frame.add(part([[ball(0.16, 7).scale(1, 1.15, 1), 0xb0643a, 0, 2.03, 0], [limb(0.07, 0.09, 0.1), 0xb0643a, 0, 2.24, 0]]));
  } else if (role === 'townsman' && Math.random() < 0.4) {
    carry = 'sack';   // cradled at the right hip, under the arm
    frame.add(part([[ball(0.2, 7).scale(1, 0.84, 1.0), 0xbfa678, 0.272, 1.18, 0.15], [ball(0.07, 5), 0xae9466, 0.272, 1.325, 0.145], [torusG(0.065, 0.013, 3, 8), 0x8a7248, 0.272, 1.285, 0.145]]));
  }
  if (role === 'child') root.scale.setScalar(0.64);
  else if (role === 'elder') root.scale.setScalar(0.92);
  scene.add(root);
  return { root, frame, legs, arms, robes, carry, staff, step: rand(0, 6), pace: 0, role, faith, land: landName };
}
function makePerson(role, faith, culture, lite) {
  if (!HD) return makePersonPlain(role, faith, culture);
  if (!lite) return makePersonHD(role, faith, culture);
  // the far towns of the wider world use the lighter people, with plain segment counts
  segFine = false;
  try { const p = makePersonPlain(role, faith, culture); p.plain = true; return p; } finally { segFine = true; }
}

/* ---------- where people go ---------- */
/* People far from the player wait as empty shells: their shapes are built when you come near and
   freed again when you leave, so a whole world of townsfolk costs almost nothing in memory. */
function shellPerson(role, faith, culture, lite) {
  faith = faith || FAITHS[turn++ % 3];
  const root = new THREE.Group(), frame = new THREE.Group();
  root.add(frame);
  const grp = () => new THREE.Group();
  return { root, frame, legs: [grp(), grp()], shins: [grp(), grp()], arms: [grp(), grp()], robes: [], carry: null, staff: null, step: rand(0, 6), pace: 0, role, faith, culture, lite, plain: HD ? !!lite : true, lazy: true, built: false };
}
function disposeTree(root, keep) {
  const dead = new Set();
  root.traverse(o => { if (o.isMesh && o.geometry && !(keep && keep.includes(o))) dead.add(o.geometry); });
  for (const g of dead) g.dispose();
}
function materializePerson(p, forcePlain) {
  if (p.built) return;
  const x = p.root.position.x, y = p.root.position.y, z = p.root.position.z, ry = p.root.rotation.y, vis = p.root.visible, oldFrame = p.frame;
  const extras = p.root.children.filter(c => c !== oldFrame);
  const real = makePerson(p.role, p.faith, p.culture, p.lite || forcePlain);
  for (const c of extras) real.root.add(c);
  p.extra = extras;
  real.root.position.set(x, y, z); real.root.rotation.y = ry; real.root.visible = vis;
  for (const k of ['root', 'frame', 'upper', 'neck', 'legs', 'shins', 'arms', 'fores', 'robes', 'carry', 'staff', 'land']) if (k in real) p[k] = real[k];
  p.plain = HD ? !!(p.lite || forcePlain || real.plain) : true;
  p.built = true;
}
function releasePerson(p) {
  if (!p.built) return;
  const x = p.root.position.x, y = p.root.position.y, z = p.root.position.z, ry = p.root.rotation.y, extras = p.extra || [];
  for (const c of extras) if (c.parent) c.parent.remove(c);
  disposeTree(p.root, extras);
  if (p.root.parent) p.root.parent.remove(p.root);
  const root = new THREE.Group(), frame = new THREE.Group(); root.add(frame);
  for (const c of extras) root.add(c);
  const grp = () => new THREE.Group();
  Object.assign(p, { root, frame, legs: [grp(), grp()], shins: [grp(), grp()], arms: [grp(), grp()], robes: [], staff: null, built: false });
  p.root.position.set(x, y, z); p.root.rotation.y = ry; p.root.visible = false;
}
function addWalker(route, width, type, speed, faith, culture, lite) {
  const p = shellPerson(type, type === 'templar' ? 'christian' : faith, culture, lite);
  Object.assign(p, { route, width, speed: speed || rand(1.1, 1.8), lane: rand(-width, width), dir: Math.random() < 0.5 ? 1 : -1, pause: 0, stuck: 0, kind: 'walk', culture });
  const i = Math.floor(rand(0, route.length - 1)), t = Math.random();
  p.next = p.dir > 0 ? i + 1 : i;
  p.root.position.set(route[i][0] + (route[i + 1][0] - route[i][0]) * t, 0, route[i][1] + (route[i + 1][1] - route[i][1]) * t);
  pushOut(p.root.position, 0.34);
  folk.push(p);
  return p;
}
function addStander(x, z, face, type, faith, culture, lite) {
  const p = shellPerson(type, faith, culture, lite);
  p.root.position.set(x, 0, z);
  pushOut(p.root.position, 0.34);
  Object.assign(p, { kind: 'stand', home: [p.root.position.x, p.root.position.z], face, speed: 1.6, culture });
  p.root.rotation.y = face;
  folk.push(p);
}

(function populate() {
  const crowd = ['townsman', 'townsman', 'woman', 'woman', 'merchant', 'pilgrim', 'scholar', 'child', 'elder', 'elder', 'townsman', 'woman'];
  const streets = [   // route, half-width to stray, how many
    [[[-172, 12], [-110, 12], [-60, 12], [-20, 12], [17, 12]], 2, 22],
    [[[-110, -180], [-110, -112], [-110, -38], [-110, 12], [-110, 80]], 1.7, 16],
    [[[-164, -112], [-110, -112], [-14, -112], [76, -112]], 1.7, 14],
    [[[-164, 52], [-110, 52], [-34, 52]], 1.3, 8],
    [[[-14, -186], [-14, -112], [-14, -90]], 2.3, 8],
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

  // sellers behind the stalls that really stand, with a few shoppers in front of them
  const stallList = typeof STALLS !== 'undefined' ? STALLS : [];
  const openSpot = (x, z, r = 0.34) => {
    if (Terrain.wet(x, z)) return false;
    const p = new THREE.Vector3(x, height(x, z) + 0.85, z);
    return !insideSolid(p, r);
  };
  if (stallList.length) {
    stallList.forEach((s, i) => {
      const ux = s.ux ?? s.face, uz = s.uz ?? 0, facing = Math.atan2(ux, uz);   // stalls along David Street face north or south
      let bx = 0, bz = 0, open = false;
      for (const back of [1.15, 0.8]) {
        bx = s.x - ux * back; bz = s.z - uz * back;
        if (openSpot(bx, bz)) { open = true; break; }
      }
      if (open) addStander(bx, bz, facing, 'merchant');
      if (i % 3 === 0) {
        const side = i % 2 ? 0.6 : -0.6;
        const fx = s.x + ux * 1.5 - uz * side, fz = s.z + uz * 1.5 + ux * side;
        if (openSpot(fx, fz)) addStander(fx, fz, Math.atan2(-ux, -uz) - Math.sign(side) * 0.3, pick(['woman', 'townsman', 'pilgrim']));
      }
    });
  } else {
    for (let z = -31; z <= 4; z += 10) { addStander(-19.7, z, Math.PI / 2, 'merchant'); }
  }
  // pilgrims before the church and guards at the gate
  for (const [x, z] of [[-37, -5], [-34.5, -6.5], [-32, -4.5]]) addStander(x, z, Math.PI, 'pilgrim', 'christian');
  addStander(-168, 7, -Math.PI / 2, 'templar', 'christian');
  addStander(-168, 18, -Math.PI / 2, 'templar', 'christian');
  for (let x = -100; x <= -30; x += 8) addStander(x, -106, Math.PI, pick(['merchant', 'woman']));
  // worshippers before Al-Aqsa and at the western wall of the Temple Mount
  for (const [x, z, role] of [[45, 25.5, 'scholar'], [49, 25, 'townsman'], [53.5, 25.8, 'pilgrim']]) addStander(x, z, 0, role, 'muslim');
  for (const [z, role] of [[27, 'scholar'], [30.5, 'pilgrim'], [34, 'woman']]) addStander(18.6, z, Math.PI / 2, role, 'jewish');
})();

// travellers on the roads and folk at the places outside the walls
(function countryFolk() {
  const roads = [
    [[[-180, 12], [-230, 12], [-300, 8], [-390, -30]], 1.8, 12],
    [[[-14, -196], [-14, -250], [-22, -320], [-18, -385]], 1.8, 10],
    [[[86, -42], [100, -42], [124, -36], [150, -24], [174, -16]], 1.2, 6],
    [[[-30, 93], [-33, 120], [-38, 160], [-30, 214], [-40, 300], [-40, 330]], 1.8, 12],
    [[[-64, 340], [-40, 342], [-10, 332]], 2, 8],
    [[[240, 0], [310, 34], [330, 35]], 1.5, 6],
    [[[410, 100], [430, 100], [450, 100]], 4, 8],
    [[[-370, 112], [-400, 115], [-420, 115]], 3, 7],
  ];
  const who = ['townsman', 'woman', 'pilgrim', 'pilgrim', 'merchant', 'scholar', 'elder', 'child'];
  for (const [route, width, n] of roads) for (let i = 0; i < n; i++) addWalker(route, width, pick(who));
  for (const [x, z, f] of [[-240, 42, 1], [-238, 44, -2], [-225, 50, -1.5], [-245, 52, 1.6], [-231, 37, 0]]) addStander(x, z, f, 'merchant');
  for (const [x, z] of [[176, -13], [178, -20], [174.5, -17]]) addStander(x, z, Math.PI / 2, pick(['pilgrim', 'scholar']));
  for (const [x, z, f] of [[114, -26, 1], [120, -24, -2], [56, 108, Math.PI], [61, 108, Math.PI], [-57, 128, Math.PI], [6, -226, Math.PI], [-44, 376, 0], [-36, 377, 0], [316, 22, 0], [-398, -214, 0], [-402, -214, 0]]) addStander(x, z, f, pick(['pilgrim', 'woman', 'townsman']));
  for (const [x, z] of [[250, -284], [262, -290], [246, -300], [258, -308], [268, -298]]) addStander(x, z, rand(0, 6), 'townsman', 'muslim');
  for (const [x, z] of [[-395, -218], [-406, -219], [-400, -228]]) addStander(x, z, 0, 'templar', 'christian');
})();

/* ---------- camels ---------- */
const CAMEL_HIDE = 0xc29660, CAMEL_HIDE2 = 0xa87c48;
function makeCamel(resting, mine, lite) {   // `mine`: a riding camel of this coat, saddled and carrying no bales
  if (lite) {
    segFine = false;
    try { return buildCamel(resting, mine); } finally { segFine = true; }
  }
  return buildCamel(resting, mine);
}
function buildCamel(resting, mine) {
  const root = new THREE.Group(), frame = new THREE.Group();
  root.add(frame);
  const rug = mine ? 0x8d2f24 : pick([0x9b3224, 0x2f5573, 0x7a5a22]);
  const HIDE = mine ? mine[0] : CAMEL_HIDE, HIDE2 = mine ? mine[1] : CAMEL_HIDE2;
  frame.add(part([
    [ball(0.62, 22).scale(0.88, 0.86, 1.55), HIDE, 0, 1.72, 0],
    [ball(0.4, 18).scale(0.8, 1.1, 1.1), HIDE, 0, 2.17, -0.08],
    [ball(0.4, 16).scale(1, 1.02, 1), HIDE, 0, 1.68, 0.6],
    [ball(0.37, 16).scale(1.08, 1.05, 0.95), HIDE, 0, 1.73, -0.66],
    [taper([[0, 1.85, -0.97], [0, 1.55, -1.14], [0, 1.18, -1.13]], 0.055, 0.022), HIDE2],
    [ball(0.075, 10).scale(0.8, 1.7, 0.8), 0x5a3c22, 0, 1.1, -1.13],
    [lathe([[0.001, 0], [0.56, 0.02], [0.6, 0.1]], 20).scale(1, 1, 0.82), rug, 0, 2.22, -0.08],
    [box(0.04, 0.45, 0.92), rug, -0.59, 2.08, -0.08],
    [box(0.04, 0.45, 0.92), rug, 0.59, 2.08, -0.08],
    [box(0.045, 0.05, 0.94), 0xd8b050, -0.6, 1.87, -0.08],
    [box(0.045, 0.05, 0.94), 0xd8b050, 0.6, 1.87, -0.08],
    ...[-0.45, -0.22, 0, 0.22, 0.45].flatMap(z => [-0.6, 0.6].map(x => [ball(0.032, 6).scale(0.8, 2, 0.8), 0xd8b050, x, 1.81, z - 0.08])),
    ...(mine ? [   // a riding saddle on the hump, with its two high horns
      [ball(0.3, 14).scale(1.05, 0.5, 1.25), 0x4a2c16, 0, 2.6, -0.08],
      [limb(0.04, 0.03, 0.34), 0x3a2010, 0, 2.78, 0.27],
      [limb(0.04, 0.03, 0.34), 0x3a2010, 0, 2.78, -0.43],
    ] : [
      [ball(0.28, 14).scale(0.75, 0.95, 1.35), 0xb59a6a, -0.72, 1.86, -0.1],
      [ball(0.28, 14).scale(0.75, 0.95, 1.35), 0x8a6a42, 0.72, 1.86, -0.1],
      ...[-0.3, 0.1].flatMap(z => [-0.72, 0.72].map(x => [torusG(0.235, 0.018, 6, 18).scale(0.8, 1.02, 1), 0x4a3322, x, 1.86, z])),
      [ball(0.3, 14).scale(1.05, 0.62, 1.05), pick([0xd8c49a, 0xa8432f, 0x6f7a3a]), 0, 2.64, -0.08],
      [limb(0.17, 0.17, 1.0).rotateZ(Math.PI / 2), 0xd8ccb0, 0, 2.5, -0.5],
      [torusG(0.175, 0.018, 6, 16).rotateY(Math.PI / 2), 0x4a3322, -0.3, 2.5, -0.5],
      [torusG(0.175, 0.018, 6, 16).rotateY(Math.PI / 2), 0x4a3322, 0.3, 2.5, -0.5],
    ]),
  ]));
  if (HD && segFine) frame.add(part([
    ...Array.from({ length: 70 }, (_, i) => {   // shaggy tufts over the hump and chest
      const front = i > 44, a = i * 2.4, r = 0.06 + (i % 9) * 0.028;
      return [coneG(0.03, 0.11, 5).rotateX(front ? 2.6 : -0.5), i % 3 ? HIDE2 : HIDE,
        Math.sin(a) * r, front ? 1.35 + (i % 5) * 0.07 : 2.46 - r * 0.6, front ? 0.9 - (i % 4) * 0.04 : -0.08 + Math.cos(a) * r * 1.5];
    }),
    ...[-0.55, -0.35, -0.15, 0.05, 0.25, 0.42].flatMap(z => [-0.62, 0.62].map(x => [coneG(0.028, 0.13, 8).rotateX(Math.PI), 0x9b3224, x, 1.72, z - 0.08])),
    [torusG(0.55, 0.02, 6, 36).rotateX(Math.PI / 2).scale(1.02, 1, 1.3), 0x4a3322, 0, 1.62, 0.02],
  ]));
  // the long neck and head move on their own
  const neck = new THREE.Group();
  neck.position.set(0, 1.68, 0.85);
  neck.add(part([
    [taper([[0, -0.02, -0.08], [0, -0.14, 0.32], [0, 0.06, 0.66], [0, 0.5, 0.74], [0, 0.84, 0.8]], 0.27, 0.11, 22, 14), HIDE],
    [ball(0.165, 16).scale(0.88, 0.92, 1.12), HIDE, 0, 0.89, 0.84],
    [taper([[0, 0.89, 0.88], [0, 0.85, 1.08], [0, 0.81, 1.24]], 0.135, 0.078, 10, 14), HIDE],
    [ball(0.082, 14).scale(1.05, 0.9, 0.9), HIDE2, 0, 0.81, 1.24],
    [taper([[-0.06, 0.765, 1.2], [0, 0.752, 1.27], [0.06, 0.765, 1.2]], 0.022, 0.022, 8, 8), 0x8a6238],
    ...[-1, 1].flatMap(s => [
      [coneG(0.045, 0.15, 10).rotateZ(-0.45 * s), HIDE2, 0.125 * s, 1.05, 0.76],
      [ball(0.04, 8).scale(0.7, 0.8, 1), HIDE, 0.125 * s, 0.945, 0.91],
      [ball(0.024, 8), 0x1c120a, 0.146 * s, 0.933, 0.925],
      [taper([[0.13 * s, 0.965, 0.89], [0.16 * s, 0.975, 0.93], [0.14 * s, 0.955, 0.97]], 0.012, 0.008, 6, 6), HIDE2],
      [ball(0.018, 6), 0x3a2414, 0.042 * s, 0.84, 1.3],
      [taper([[0.13 * s, 0.86, 1.08], [0.19 * s, 0.6, 0.85], [0.16 * s, 0.35, 0.6]], 0.012, 0.012, 8, 6), 0x8c2f24],
    ]),
    [torusG(0.108, 0.016, 8, 20), 0x8c2f24, 0, 0.83, 1.12],
    [torusG(0.155, 0.014, 8, 20).scale(0.9, 1, 1), 0x8c2f24, 0, 0.9, 0.9],
    [ball(0.035, 8).scale(1, 1.8, 1), 0xd8b050, 0, 0.66, 1.1],
    ...(HD && segFine ? [-1, 1].flatMap(s => Array.from({ length: 4 }, (_, i) => [bent([[0.15 * s, 0.958, 0.9 + i * 0.016], [0.185 * s, 0.956, 0.906 + i * 0.018]], 0.0035, 0.001), 0x1c120a])) : []),
    ...(HD && segFine ? Array.from({ length: 16 }, (_, i) => [coneG(0.028, 0.12, 5).rotateX(-2.4), HIDE2, (i % 2 ? 0.03 : -0.03), -0.17 + (i / 16) * 0.55, 0.24 + i * 0.03]) : []),
  ]));
  frame.add(neck);
  const legs = [];
  for (const [x, z] of [[-0.3, 0.68], [0.3, 0.68], [-0.3, -0.62], [0.3, -0.62]]) {
    const back = z < 0 ? -1 : 1;   // fore knees bend one way, hocks the other
    const g = new THREE.Group();
    g.position.set(x, 1.5, z);
    g.add(part([
      [taper([[0, 0.12, 0], [0, -0.32, 0.04 * back], [0, -0.7, 0.05 * back]], 0.175, 0.072), HIDE],
      [ball(0.092, 10), HIDE2, 0, -0.72, 0.05 * back],
      [taper([[0, -0.72, 0.05 * back], [0, -1.1, -0.01], [0, -1.38, 0]], 0.074, 0.056), HIDE],
      [ball(0.072, 8), HIDE, 0, -1.37, 0],
      [ball(0.115, 12).scale(1.1, 0.55, 1.3), HIDE2, 0, -1.44, 0.04],
      [ball(0.05, 8), 0x5a3c22, -0.055, -1.455, 0.16],
      [ball(0.05, 8), 0x5a3c22, 0.055, -1.455, 0.16]]));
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
  let load = null;
  if (mine) {   // the bales it carries when you are trading
    load = part([-1, 1].flatMap(s => [
      [ball(0.3, 14).scale(0.7, 0.95, 1.4), s < 0 ? 0xb59a6a : 0x8a6a42, 0.7 * s, 1.84, -0.1],
      ...[-0.3, 0.1].map(z => [torusG(0.245, 0.018, 6, 18).scale(0.75, 1.02, 1), 0x4a3322, 0.7 * s, 1.84, z]),
    ]));
    load.visible = false;
    frame.add(load);
  }
  return { root, frame, neck, legs, load, step: mine ? 0 : rand(0, 6), pace: 0, resting };
}
function addCaravan(route, speed, lite) {
  const c = makeCamel(false, null, lite);
  const lead = makePerson('merchant', undefined, undefined, lite);
  Object.assign(c, { route, speed, next: 1, dir: 1, lead });
  c.root.position.set(route[0][0], 0, route[0][1]);
  camels.push(c);
}
function lazyCamel(resting, lite) {
  const root = new THREE.Group(), frame = new THREE.Group(); root.add(frame);
  const legs = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); frame.add(g); return g; });
  const neck = new THREE.Group(); frame.add(neck);
  return { root, frame, neck, legs, load: null, step: rand(0, 6), pace: 0, resting, lite, lazy: true, built: false };
}
function materializeCamel(c) {
  const x = c.root.position.x, y = c.root.position.y, z = c.root.position.z, ry = c.root.rotation.y, vis = c.root.visible;
  const real = makeCamel(c.resting, null, c.lite);
  real.root.position.set(x, y, z); real.root.rotation.y = ry; real.root.visible = vis;
  real.step = c.step; real.walked = c.walked;
  for (const k of ['root', 'frame', 'neck', 'legs', 'load']) c[k] = real[k];
  c.built = true;
}
function releaseCamel(c) {
  if (!c.built) return;
  const x = c.root.position.x, y = c.root.position.y, z = c.root.position.z, ry = c.root.rotation.y;
  disposeTree(c.root, []);
  if (c.root.parent) c.root.parent.remove(c.root);
  const s = lazyCamel(c.resting, c.lite);
  s.root.position.set(x, y, z); s.root.rotation.y = ry; s.root.visible = false; s.step = c.step; s.pace = c.pace; s.walked = c.walked;
  for (const k of ['root', 'frame', 'neck', 'legs', 'load']) c[k] = s[k];
  c.built = false;
}
function addRestingCamel(x, z, face, lite) {
  const pos = { x, z };
  pushOut(pos, 1.0);   // keep kneeling camels out of stalls, houses and the like
  if (insideSolid(new THREE.Vector3(pos.x, height(pos.x, pos.z) + 0.9, pos.z), 0.55) || Terrain.wet(pos.x, pos.z)) return;
  const c = lazyCamel(true, lite);
  c.root.position.set(pos.x, 0, pos.z);
  c.root.rotation.y = face;
  camels.push(c);
}
addCaravan([[-188, 12], [-60, 12], [-18, 12], [15, 12]], 1.25);
addCaravan([[16, 13], [-18, 13], [-60, 13], [-188, 13]], 1.15);
addCaravan([[-14, -82], [-14, -30], [-14, 20], [-14, 46]], 1.2);
addCaravan([[72, -42], [30, -42], [-10, -42]], 1.1);
addCaravan([[-30, 78], [-30, 45], [-30, 18]], 1.0);
addRestingCamel(-186, 21, 2.4);
addRestingCamel(-190, 24, 1.9);
addRestingCamel(-184, 3, 0.7);
addRestingCamel(-53, -4, -0.4);
addRestingCamel(-229, 52, -2.2);
addRestingCamel(-243, 47, 0.9);
addRestingCamel(-241, 57, 2.6);
addRestingCamel(264, -282, 1);
addRestingCamel(244, -309, 2);
addCaravan([[-390, -30], [-300, 8], [-230, 12], [-190, 12]], 1.2);
addCaravan([[-18, -385], [-22, -320], [-14, -250], [-14, -200]], 1.2);
addCaravan([[-40, 325], [-30, 214], [-33, 120], [-30, 94]], 1.15);
addCaravan([[240, 0], [310, 34], [330, 35], [420, -40]], 1.1);

/* ---------- daily life ---------- */
const turnTo = (o, angle, k) => { o.rotation.y += Math.atan2(Math.sin(angle - o.rotation.y), Math.cos(angle - o.rotation.y)) * Math.min(1, k); };
function swingHD(p, dt, speed) {
  const moving = speed > 0.1;
  p.pace += ((moving ? 1 : 0) - p.pace) * Math.min(1, 5 * dt);
  p.step += dt * speed * 4.2;
  p.t += dt;
  const hurry = clamp((speed - 1.8) / 1.4, 0, 1), still = 1 - p.pace;
  const sin = Math.sin(p.step), cos = Math.cos(p.step);
  const a = sin * (0.46 + 0.22 * hurry) * p.pace;
  // the knee folds while its foot swings through, and gives a little as the weight lands
  const bend = side => (Math.max(0, -cos * side) * (0.95 + 0.5 * hurry) + Math.max(0, cos * side) * 0.08 + 0.02) * p.pace;
  p.legs[0].rotation.x = a;
  p.legs[1].rotation.x = -a;
  p.shins[0].rotation.x = bend(1);
  p.shins[1].rotation.x = bend(-1);

  // hips rise over the standing leg and shift onto it; shoulders turn against them
  p.frame.position.y = Math.abs(cos) * 0.04 * p.pace;
  p.frame.position.x = cos * 0.022 * p.pace + Math.sin(p.t * 0.45) * 0.022 * still;
  p.upper.rotation.set((0.045 + 0.13 * hurry) * p.pace + Math.sin(p.t * 1.7) * 0.012 * still,
    sin * 0.11 * p.pace + Math.sin(p.t * 0.31) * 0.05 * still, -cos * 0.022 * p.pace - Math.sin(p.t * 0.45) * 0.018 * still);
  // the head stays on the road ahead; standing, it looks about
  p.neck.rotation.y = -sin * 0.08 * p.pace + Math.sin(p.t * 0.6 + Math.sin(p.t * 0.23) * 2.5) * 0.5 * still;
  p.neck.rotation.x = -0.03 * p.pace + Math.sin(p.t * 0.9) * 0.035 * still;

  // now and then someone standing talks with their hands
  const talk = p.carry ? 0 : still * Math.max(0, Math.sin(p.t * 0.37)) ** 3;
  const armed = p.carry === 'jar' || p.carry === 'sack' || p.carry === 'staff';
  p.arms[0].rotation.x = p.carry === 'jar' ? -2.9 : p.carry === 'staff' ? -0.6 - a * 0.16 : -a * (0.75 + 0.5 * hurry);
  p.arms[1].rotation.x = p.carry === 'sack' ? -0.5 : a * (0.75 + 0.5 * hurry) - talk * 0.5;
  p.arms[0].rotation.z = p.carry === 'jar' ? 0.12 : -0.05 * still - 0.03;
  p.arms[1].rotation.z = 0.05 * still + 0.03;
  p.fores[0].rotation.x = armed ? 0 : -0.12 - (0.2 + 0.9 * hurry) * p.pace - Math.max(0, sin) * 0.3 * p.pace;
  p.fores[1].rotation.x = p.carry === 'sack' ? -1.5 : -0.12 - (0.2 + 0.9 * hurry) * p.pace - Math.max(0, -sin) * 0.3 * p.pace - talk * (1.2 + Math.sin(p.t * 6) * 0.22);
  if (p.staff) {   // the grip stays in the hand, wherever the arm has carried it
    const t = p.arms[0].rotation.x, c = Math.cos(t), s = Math.sin(t);
    p.staff.position.set(-0.262, 1.42 - 0.56 * c - 0.042 * s, -0.56 * s + 0.042 * c);
    p.staff.rotation.x = a * 0.36;
  }
  if (p.root.position.distanceToSquared(camera.position) < 900) {
    const legs = [0, 1].map(i => [p.legs[i].rotation.x, p.shins[i].rotation.x, 0]);
    for (const robe of p.robes) flutter(robe, legs, p.pace, p.step, p.pace * (0.55 + hurry), p.root.position.distanceToSquared(camera.position) < 150 ? 0.012 : 0, { hipY: 0.92, yaw: 0 });
  }
}
function swingPlain(p, dt, speed) {
  p.pace += ((speed > 0.1 ? 1 : 0) - p.pace) * Math.min(1, 6 * dt);
  p.step += dt * speed * 4.2;
  const a = Math.sin(p.step) * 0.5 * p.pace;
  p.legs[0].rotation.x = a;
  p.legs[1].rotation.x = -a;
  p.arms[0].rotation.x = p.carry === 'jar' ? -2.9 : p.carry === 'staff' ? -0.6 - a * 0.16 : -a * 0.7;
  if (p.staff) {   // the grip stays in the hand, wherever the arm has carried it
    const t = p.arms[0].rotation.x, c = Math.cos(t), s = Math.sin(t);
    p.staff.position.set(-0.262, 1.42 - 0.56 * c - 0.042 * s, -0.56 * s + 0.042 * c);
    p.staff.rotation.x = a * 0.36;
  }
  p.arms[0].rotation.z = p.carry === 'jar' ? 0.12 : 0;
  p.arms[1].rotation.x = p.carry === 'sack' ? -0.5 : a * 0.7;
  p.frame.position.y = Math.abs(Math.cos(p.step)) * 0.035 * p.pace;
  if (p.root.visible && p.robes) {
    const legs = [0, 1].map(i => [p.legs[i].rotation.x, 0, 0]);
    for (const robe of p.robes) flutter(robe, legs, p.pace, p.step, p.pace * 0.55, 0, { hipY: 0.92, yaw: 0 });
  }
}
function swing(p, dt, speed) { if (p.lazy && !p.built) return; (HD && !p.plain ? swingHD : swingPlain)(p, dt, speed); }

const want = new THREE.Vector3();
// fight: the middle of a duel, or null. hero: where the player stands.
function updateCrowd(dt, hero, fight) {
  const rep = typeof Rep !== 'undefined' ? Rep.aura() : null;
  const praying = typeof Prayer !== 'undefined' && Prayer.active;
  for (const p of folk) {
    const at = p.root.position, off = Math.hypot(at.x - hero.x, at.z - hero.z);
    const nearR = 95;
    p.root.visible = off < nearR;
    // lazy people are built only while they can be seen, then freed; in HD only close people get the fine model
    if (p.lazy) {
      if (off > nearR + 6) { if (p.built) releasePerson(p); else if (p.root.parent) scene.remove(p.root); continue; }
      if (HD && !p.lite) {
        if (!p.built) materializePerson(p, off > 10);
        else if (p.plain && off < 8) { releasePerson(p); materializePerson(p); p.root.visible = true; }
        else if (!p.plain && off > 12) { releasePerson(p); materializePerson(p, true); p.root.visible = true; }
      } else if (!p.built) materializePerson(p);
    } else if (off > 220) { if (p.root.parent) scene.remove(p.root); continue; }
    if (!p.root.parent) scene.add(p.root);
    if (p.dead) {   // fallen: lie still while the town goes on around them
      p.deadT = (p.deadT || 0) + dt;
      const k = Math.min(1, p.deadT / 0.55);
      p.root.rotation.x = -1.45 * k * k;
      at.y = height(at.x, at.z) + 0.07 * k;
      continue;
    }
    want.set(0, 0, 0);
    let speed = p.speed, look = null;
    const scare = fight ? Math.hypot(at.x - fight.x, at.z - fight.z) : 99;
    const repMode = rep ? rep.attitude : '';
    const plain = !(typeof Civilians !== 'undefined' && Civilians.isProtected(p));
    const called = praying && p.praySpot && plain;
    if (called) {   // walking to the mosque for prayer, then standing quietly to pray
      const dx = p.praySpot[0] - at.x, dz = p.praySpot[1] - at.z, dd = Math.hypot(dx, dz);
      if (dd > 0.55) { want.set(dx, 0, dz); speed = 2.9; look = Math.atan2(dx, dz); }
      else { want.set(0, 0, 0); if (p.prayLook != null) look = p.prayLook; }
    } else if (repMode === 'avoid' && plain && off < 6.5) {   // townsfolk step out of the way of a feared player
      if (off > 0.01) { want.set(at.x - hero.x, 0, at.z - hero.z); speed = Math.max(speed, 3.4); }
      look = Math.atan2(hero.x - at.x, hero.z - at.z);
    } else if (scare < 8) {                       // back away from a sword fight, but keep watching
      if (scare < 6.5) { want.set(at.x - fight.x, 0, at.z - fight.z); speed = 3.2; }
      look = Math.atan2(fight.x - at.x, fight.z - at.z);
    } else if (p.kind === 'walk') {
      if (praying) { want.set(0, 0, 0); }   // town life pauses for prayer
      else {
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
        if (repMode === 'greet' && plain && off < 4.2) { speed *= 0.55; look = Math.atan2(hero.x - at.x, hero.z - at.z); }
      }
    } else {
      want.set(p.home[0] - at.x, 0, p.home[1] - at.z);
      if (want.length() < 0.15) { want.set(0, 0, 0); look = p.face; }
      if (repMode === 'greet' && plain && off < 5.5) look = Math.atan2(hero.x - at.x, hero.z - at.z);
    }
    const moving = want.lengthSq() > 0.0001;
    let walked = 0;
    if (moving) {
      want.normalize();
      const bx = at.x, bz = at.z;
      at.addScaledVector(want, speed * dt);
      pushOut(at, 0.28);
      walked = dt > 0 ? Math.hypot(at.x - bx, at.z - bz) / dt : 0;
      if (look === null) look = Math.atan2(want.x, want.z);
      // turn back if a wall or stall is in the way
      p.stuck = walked < speed * 0.35 ? (p.stuck || 0) + dt : 0;
      if (!called && p.stuck > 0.45 && p.kind === 'stand') { p.home = [at.x, at.z]; p.stuck = 0; }
      if (!called && p.stuck > 0.55 && p.kind === 'walk' && p.route[p.next - p.dir]) { p.dir = -p.dir; p.next += p.dir; p.stuck = 0; p.pause = rand(0.3, 1.1); }
    }
    // never stand inside the player
    const gx = at.x - hero.x, gz = at.z - hero.z, near = Math.hypot(gx, gz);
    if (near < 0.7 && near > 0.001) { at.x += gx / near * (0.7 - near); at.z += gz / near * (0.7 - near); }
    if (look !== null) turnTo(p.root, look, 7 * dt);
    at.y = height(at.x, at.z);
    swing(p, dt, Math.min(speed, walked));   // feet stop when a wall holds them up
  }

  // nearby folk keep a little space, so they do not stand in one another
  const nearFolk = [], cells = new Map();
  for (const p of folk) {
    if (p.dead) continue;
    const at = p.root.position;
    if (Math.hypot(at.x - hero.x, at.z - hero.z) > 34) continue;
    nearFolk.push(p);
    const k = Math.round(at.x / 1.1) * 8192 + Math.round(at.z / 1.1);
    const list = cells.get(k);
    if (list) list.push(p); else cells.set(k, [p]);
  }
  for (const p of nearFolk) {
    const a = p.root.position, kx = Math.round(a.x / 1.1), kz = Math.round(a.z / 1.1);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const list = cells.get((kx + dx) * 8192 + (kz + dz));
      if (!list) continue;
      for (const q of list) {
        if (q === p) continue;
        const b = q.root.position, vx = a.x - b.x, vz = a.z - b.z, d = Math.hypot(vx, vz);
        if (d < 0.62 && d > 0.001) { const f = (0.62 - d) * 0.5; a.x += vx / d * f; a.z += vz / d * f; }
      }
    }
  }
  for (const p of nearFolk) {
    const at = p.root.position;
    pushOut(at, 0.28);
    at.y = height(at.x, at.z);
  }

  for (const c of camels) {
    const at = c.root.position;
    const off = Math.hypot(at.x - hero.x, at.z - hero.z);
    c.root.visible = off < 120;
    if (off > 260) { if (c.built) releaseCamel(c); else if (c.root.parent) scene.remove(c.root); if (c.lead && c.lead.root.parent) scene.remove(c.lead.root); continue; }
    if (c.lazy && !c.built) materializeCamel(c);
    if (!c.root.parent) { scene.add(c.root); if (c.lead) scene.add(c.lead.root); }
    c.step += dt;
    // camels cannot be walked through
    const gx = hero.x - at.x, gz = hero.z - at.z;
    const fx = Math.sin(c.root.rotation.y), fz = Math.cos(c.root.rotation.y);
    for (const offset of [-0.55, 0.55]) {
      const hx = gx - fx * offset, hz = gz - fz * offset, d = Math.hypot(hx, hz);
      if (d < 1.05 && d > 0.001) { hero.x += hx / d * (1.05 - d); hero.z += hz / d * (1.05 - d); }
    }
    if (c.resting) {
      at.y = height(at.x, at.z);   // kneeling on the ground, however high it lies
      c.neck.rotation.x = Math.sin(c.step * 0.7) * 0.07 + Math.sin(c.step * 0.23) * 0.03;
      c.neck.rotation.y = Math.sin(c.step * 0.31) * 0.12;
      if (c.frame) c.frame.position.y = -1.17 + Math.sin(c.step * 1.25) * 0.006;   // kneeling body breathes on the ground
      continue;
    }
    {
      const [tx, tz] = c.route[c.next];
      want.set(tx - at.x, 0, tz - at.z);
      if (want.length() < 0.6) {
        if (!c.route[c.next + c.dir]) c.dir = -c.dir;
        c.next += c.dir;
      }
    }
    want.normalize();
    const inWay = gx * fx + gz * fz > 0 && Math.hypot(gx, gz) < 3.6;
    const fighting = fight && Math.hypot(at.x + fx * 2 - fight.x, at.z + fz * 2 - fight.z) < 8;
    const speed = inWay || fighting ? 0 : c.speed;
    const bx = at.x, bz = at.z;
    at.addScaledVector(want, speed * dt);
    pushOut(at, 0.55);
    const real = dt > 0 ? Math.hypot(at.x - bx, at.z - bz) / dt : 0;
    c.stuck = real < speed * 0.3 ? (c.stuck || 0) + dt : 0;
    if (c.stuck > 0.8 && c.route[c.next - c.dir]) { c.dir = -c.dir; c.next += c.dir; c.stuck = 0; }
    turnTo(c.root, Math.atan2(want.x, want.z), 2.5 * dt);
    c.pace += ((real > 0.1 ? 1 : 0) - c.pace) * Math.min(1, 4 * dt);
    c.walked = (c.walked || 0) + Math.min(speed, real) * dt * 2.6;
    const a = Math.sin(c.walked) * 0.32 * c.pace;   // camels swing both legs on one side together
    c.legs.forEach((g, i) => { g.rotation.x = i % 2 ? -a : a; });
    c.neck.rotation.x = Math.sin(c.walked * 2) * 0.05;
    c.frame.position.y = Math.abs(Math.cos(c.walked)) * 0.05 * c.pace;

    // the handler walks ahead with the rope
    const lead = c.lead;
    lead.root.position.set(at.x + Math.sin(c.root.rotation.y) * 2.7, 0, at.z + Math.cos(c.root.rotation.y) * 2.7);
    pushOut(lead.root.position, 0.3);
    lead.root.rotation.y = c.root.rotation.y;
    lead.root.visible = c.root.visible;
    at.y = height(at.x, at.z);
    lead.root.position.y = height(lead.root.position.x, lead.root.position.z);
    swing(lead, dt, Math.min(speed, real));
    lead.arms[0].rotation.x = 0.55;
  }
}
