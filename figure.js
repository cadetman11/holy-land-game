'use strict';
/* The swordsman model. Everything about its looks comes from the `look` object. */
const $ = id => document.getElementById(id);
const mats = {};
function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (mats[key]) return mats[key];
  const m = new THREE.MeshStandardMaterial({ color: linear(color), roughness: o.rough ?? 0.85, metalness: o.metal || 0,
    side: o.side ?? THREE.FrontSide, envMapIntensity: o.metal ? 1.1 : 0.3 });
  if (o.map) { m.map = TEX[o.map]; m.bumpMap = TEX[o.map]; m.bumpScale = 0.012; }
  return (mats[key] = m);
}
const CLOTH = { map: 'cloth', rough: 1 }, MAIL = { map: 'mail', metal: 0.75, rough: 0.45 }, STEEL = { metal: 0.9, rough: 0.28 };
const BOTH = { ...CLOTH, side: THREE.DoubleSide };
function mesh(geo, color, parent, x = 0, y = 0, z = 0, o) {
  const m = new THREE.Mesh(geo, mat(color, o));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

/* ---------- emblems ---------- */
const css = c => '#' + c.toString(16).padStart(6, '0');
function drawEmblem(g, emblem, ink) {   // drawn on a 256 x 256 canvas
  g.fillStyle = g.strokeStyle = ink;
  g.lineCap = 'round';
  if (emblem === 'cross') { g.fillRect(108, 46, 40, 164); g.fillRect(52, 92, 152, 40); }
  else if (emblem === 'jerusalem') {
    g.fillRect(114, 56, 28, 144); g.fillRect(56, 114, 144, 28);
    for (const [x, y] of [[82, 82], [174, 82], [82, 174], [174, 174]]) { g.fillRect(x - 6, y - 18, 12, 36); g.fillRect(x - 18, y - 6, 36, 12); }
  } else if (emblem === 'star') {
    for (const turn of [0, Math.PI / 4]) { g.save(); g.translate(128, 128); g.rotate(turn); g.fillRect(-52, -52, 104, 104); g.restore(); }
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(128, 128, 26, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
  } else if (emblem === 'menorah') {
    g.lineWidth = 13;
    for (const r of [30, 56, 82]) { g.beginPath(); g.arc(128, 74, r, 0, Math.PI); g.stroke(); }
    g.beginPath(); g.moveTo(128, 70); g.lineTo(128, 196); g.moveTo(84, 200); g.lineTo(172, 200); g.stroke();
    for (const x of [46, 72, 98, 128, 158, 184, 210]) { g.beginPath(); g.arc(x, 58, 8, 0, 7); g.fill(); }
  } else if (emblem === 'stripes') { for (const x of [50, 110, 170]) g.fillRect(x, 0, 34, 256); }
  else if (emblem === 'rings') { g.lineWidth = 14; for (const r of [34, 72]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } }
}
const shieldFaces = {};
function shieldFace(color, emblem) {
  const key = color + emblem;
  if (shieldFaces[key]) return shieldFaces[key];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = css(color); g.fillRect(0, 0, 256, 256);
  const light = ((color >> 16) * 3 + ((color >> 8) & 255) * 6 + (color & 255)) / 10 > 140;
  if (emblem !== 'plain') {
    const e = document.createElement('canvas');
    e.width = e.height = 256;
    drawEmblem(e.getContext('2d'), emblem, light ? '#8d231c' : '#ecdfbd');
    g.drawImage(e, 0, 0);
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? '255,240,210' : '30,15,5'},${Math.random() * 0.14})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return (shieldFaces[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, envMapIntensity: 0.3 }));
}
function shieldShape(kind, r) {
  const s = new THREE.Shape();
  if (kind === 'kite') {
    s.moveTo(-r, r * 0.35); s.quadraticCurveTo(-r, r * 1.25, 0, r * 1.25); s.quadraticCurveTo(r, r * 1.25, r, r * 0.35);
    s.quadraticCurveTo(r * 0.75, -r, 0, -r * 2.1); s.quadraticCurveTo(-r * 0.75, -r, -r, r * 0.35);
  } else if (kind === 'heater') {
    s.moveTo(-r, r); s.lineTo(r, r); s.quadraticCurveTo(r, -r * 0.5, 0, -r * 1.45); s.quadraticCurveTo(-r, -r * 0.5, -r, r);
  } else s.absarc(0, 0, r * 1.05, 0, Math.PI * 2);
  return s;
}
function buildShield(group, look) {
  const kind = look.shieldShape || 'round', r = look.shieldSize * (kind === 'round' ? 1 : 0.86);
  const shape = shieldShape(kind, r);
  const body = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false, curveSegments: 20 });
  mesh(body, kind === 'leather' ? 0x8a5c34 : 0x5a3c22, group, 0, 0, 0.055, { map: 'wood' });
  const front = new THREE.ShapeGeometry(shape, 20), uv = front.attributes.uv, pos = front.attributes.position;
  front.computeBoundingBox();
  const bb = front.boundingBox, mid = (bb.min.y + bb.max.y) / 2, size = 2.2 * r;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / size, 0.5 + (pos.getY(i) - (kind === 'kite' ? r * 0.1 : mid)) / size);
  const face = new THREE.Mesh(front, shieldFace(look.shield, look.emblem || 'plain'));
  face.position.z = 0.097;
  group.add(face);
  const rim = new THREE.BufferGeometry().setFromPoints(shape.getPoints(24));
  const edge = new THREE.LineLoop(rim, new THREE.LineBasicMaterial({ color: linear(0xb9bcc0) }));
  edge.position.z = 0.099;
  group.add(edge);
  if (kind === 'round') mesh(new THREE.TorusGeometry(r * 1.05, 0.018, 8, 32), 0x8c8f94, group, 0, 0, 0.09, STEEL);
  if (!look.emblem || look.emblem === 'plain') mesh(ball(0.065, 14), 0xc9a45c, group, 0, 0, 0.1, STEEL).scale.z = 0.7;
}

/* ---------- heads ---------- */
const halfBall = r => new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
function buildHead(torso, look) {
  const skin = look.skin ?? 0xb98460, hair = look.beard, cloth = look.cloth, head = look.head;
  mesh(cyl(0.072, 0.088, 0.12, 12), skin, torso, 0, 0.68, 0);
  mesh(ball(0.155, 20), skin, torso, 0, 0.83, 0).scale.set(look.woman ? 0.91 : 0.95, 1.08, 0.98);
  if (!look.mask) for (const x of [-0.055, 0.055]) {   // the mask covers the face
    mesh(ball(0.028, 10), 0xf0e8dc, torso, x, 0.853, 0.13).scale.set(1.15, 0.7, 0.6);
    mesh(ball(0.015, 8), 0x2a190c, torso, x, 0.853, 0.147);
    mesh(box(0.065, look.woman ? 0.012 : 0.018, 0.02), hair, torso, x, 0.89, 0.147);
  }
  if (!look.mask) mesh(new THREE.ConeGeometry(0.026, 0.075, 8), skin, torso, 0, 0.815, 0.16).rotation.x = 0.35;
  if (!look.mask) mesh(box(0.055, 0.016, 0.012), look.woman ? 0x9a4a42 : 0x7a4236, torso, 0, 0.765, 0.146);

  const style = look.woman || look.mask ? 'none' : look.beardStyle || 'short';
  if (style !== 'none') {
    mesh(ball(0.1, 14), hair, torso, 0, 0.735, 0.068).scale.set(1.12, style === 'short' ? 0.68 : 0.95, 0.76);
    mesh(box(0.11, 0.022, 0.02), hair, torso, 0, 0.782, 0.152);
    if (style === 'long') mesh(new THREE.ConeGeometry(0.085, 0.22, 12), hair, torso, 0, 0.63, 0.11).rotation.x = Math.PI - 0.18;
  }
  const covered = ['hood', 'veil', 'headcloth'].includes(head);
  if (!covered) {   // hair showing beneath or without a hat
    mesh(new THREE.SphereGeometry(0.163, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, torso, 0, 0.845, -0.012);
    mesh(new THREE.CylinderGeometry(0.158, look.woman ? 0.2 : 0.155, look.woman ? 0.34 : 0.14, 16, 1, true, Math.PI * 0.45, Math.PI * 1.1), hair, torso, 0, look.woman ? 0.72 : 0.82, -0.012, { side: THREE.DoubleSide });
    if (look.woman) mesh(ball(0.075, 12), hair, torso, 0, 0.76, -0.17);
  }
  const curtain = (color, o, y = 0.8, h = 0.24) => mesh(new THREE.CylinderGeometry(0.168, 0.22, h, 18, 1, true, Math.PI * 0.4, Math.PI * 1.2), color, torso, 0, y, -0.005, { ...o, side: THREE.DoubleSide });
  const flat = (geo, color, y, o) => { const m = mesh(geo, color, torso, 0, y, 0, o); m.rotation.x = Math.PI / 2; return m; };
  const turban = y => {
    mesh(halfBall(0.168), cloth, torso, 0, y, 0, CLOTH);
    for (let i = 0; i < 3; i++) flat(new THREE.TorusGeometry(0.152 - i * 0.018, 0.04, 10, 24), cloth, y + 0.022 + i * 0.038, CLOTH).rotation.x += (i - 1) * 0.16;
  };
  const steelCap = (tall = 1.2) => {
    mesh(halfBall(0.172), 0xaab0b6, torso, 0, 0.912, 0, STEEL).scale.y = tall;
    flat(new THREE.TorusGeometry(0.168, 0.018, 8, 24), 0xc9a45c, 0.917, STEEL);
  };
  if (head === 'turban') { turban(0.902); curtain(cloth, CLOTH, 0.79, 0.2); }
  else if (head === 'hood') { mesh(halfBall(0.19), cloth, torso, 0, 0.872, -0.012, CLOTH); curtain(cloth, CLOTH); }
  else if (head === 'helm') {
    steelCap();
    mesh(cyl(0.006, 0.035, 0.09, 8), 0xaab0b6, torso, 0, 1.14, 0, STEEL);
    mesh(box(0.026, 0.12, 0.018), 0xaab0b6, torso, 0, 0.87, 0.175, STEEL);
    curtain(0x9aa0a8, MAIL);
  } else if (head === 'turbanhelm') {
    steelCap(1.35);
    flat(new THREE.TorusGeometry(0.168, 0.045, 10, 24), cloth, 0.935, CLOTH);
    mesh(cyl(0.004, 0.022, 0.16, 8), 0xc9a45c, torso, 0, 1.2, 0, STEEL);
    curtain(0x9aa0a8, MAIL);
  } else if (head === 'kettle') {
    steelCap(1);
    mesh(new THREE.CylinderGeometry(0.19, 0.29, 0.045, 24, 1, true), 0x9aa0a6, torso, 0, 0.91, 0, { ...STEEL, side: THREE.DoubleSide });
    curtain(0x9aa0a8, MAIL);
  } else if (head === 'cap') {
    mesh(new THREE.SphereGeometry(0.169, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.27), cloth, torso, 0, 0.852, -0.02, CLOTH).rotation.x = -0.25;
  } else if (head === 'felt') {
    mesh(cyl(0.1, 0.166, 0.2, 20), cloth, torso, 0, 1.01, -0.005, CLOTH);
    flat(new THREE.TorusGeometry(0.164, 0.026, 8, 24), 0xd8c9a0, 0.925, CLOTH);
  } else if (head === 'fur') {
    mesh(cyl(0.165, 0.17, 0.11, 20), cloth, torso, 0, 0.975, 0, CLOTH);
    for (let i = 0; i < 22; i++) mesh(ball(0.042, 6), 0x4a3322, torso, Math.sin(i / 22 * 6.283) * 0.163, 0.92 + (i % 2) * 0.012, Math.cos(i / 22 * 6.283) * 0.163);
  } else if (head === 'headcloth') {
    mesh(halfBall(0.176), cloth, torso, 0, 0.885, -0.008, CLOTH);
    curtain(cloth, CLOTH, 0.76, 0.34);
    flat(new THREE.TorusGeometry(0.172, 0.017, 8, 24), 0x2a1a10, 0.918);
  } else if (head === 'veil') {
    mesh(halfBall(0.178), cloth, torso, 0, 0.868, -0.014, CLOTH);
    curtain(cloth, CLOTH, 0.72, 0.4);
  }
}

/* A silver face, inspired by the veiled leper king of Jerusalem. */
function buildMask(torso) {
  const silver = 0xbccbe6, shine = { metal: 0.7, rough: 0.3, side: THREE.DoubleSide }, ink = 0x14100c, gold = 0xd9b45a;
  const face = new THREE.Group();
  face.position.set(0, 0.832, 0.008);
  torso.add(face);
  const shell = (r, phi, from, to) => new THREE.SphereGeometry(r, 36, 24, Math.PI / 2 - phi / 2, phi, Math.PI * from, Math.PI * (to - from));
  mesh(shell(0.17, 2.3, 0.2, 0.86), silver, face, 0, 0, 0, shine).scale.set(0.99, 1.1, 1.03);
  const onFace = (x, y, lift = 0.003) => new THREE.Vector3(x, y, Math.sqrt(Math.max(0, 1 - (x / 0.168) ** 2 - (y / 0.187) ** 2)) * 0.175 + lift);
  const line = (pts, thick, color, o) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, l]) => onFace(x, y, l))), 24, thick, 6), color, face, 0, 0, 0, o);
  for (const s of [-1, 1]) {
    mesh(ball(0.02, 12), ink, face, s * 0.052, 0.022, onFace(0.052, 0.022, 0).z).scale.set(1.5, 0.6, 0.45);   // eye openings
    line([[s * 0.018, 0.044], [s * 0.05, 0.062], [s * 0.095, 0.046]], 0.006, silver, shine);                  // brows
    line([[s * 0.03, -0.012], [s * 0.074, -0.018], [s * 0.096, 0.012], [s * 0.074, 0.02]], 0.0022, gold, STEEL);   // cheek scrolls
    line([[s * 0.02, 0.092], [s * 0.052, 0.118], [s * 0.09, 0.096]], 0.0022, gold, STEEL);
  }
  line([[0, 0.05, 0.004], [0, 0.0, 0.024], [0, -0.034, 0.034]], 0.009, silver, shine);                       // nose
  line([[-0.034, -0.07], [0, -0.075], [0.034, -0.07]], 0.004, ink);                                          // mouth
  line([[0, 0.082], [0, 0.134]], 0.0028, gold, STEEL);                                                       // cross on the brow
  line([[-0.022, 0.114], [0, 0.116], [0.022, 0.114]], 0.0028, gold, STEEL);
  const rim = [];
  for (let i = 0; i <= 8; i++) { const x = -0.13 + i * 0.0325; rim.push([x, -0.092 - 0.05 * (1 - (x / 0.13) ** 2)]); }
  line(rim, 0.0045, gold, STEEL);
}

/* ---------- the whole figure ---------- */
function makeFighter(look) {
  const root = new THREE.Group(), body = new THREE.Group();
  scene.add(root);
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = 0.9;
  body.add(hips);
  const torso = new THREE.Group();
  hips.add(torso);

  const leather = 0x4a3018, skin = look.skin ?? 0xb98460;
  const outfit = look.outfit || 'surcoat', wide = look.woman ? 0.9 : 1;
  const long = outfit === 'robe' || look.woman;
  mesh(cyl(0.25 * wide, 0.2 * wide, 0.56, 18), look.tunic, torso, 0, 0.3, 0, CLOTH).scale.z = 0.8;
  mesh(ball(0.25 * wide, 18), look.tunic, torso, 0, 0.55, 0, CLOTH).scale.set(1.05, 0.55, 0.8);
  const drop = long ? 0.74 : 0.52;
  mesh(new THREE.CylinderGeometry(0.2 * wide, long ? 0.4 : 0.34, drop, 18, 1, true), look.tunic, hips, 0, 0.06 - drop / 2, 0, BOTH).scale.z = 0.85;
  if (outfit === 'lamellar') {   // rows of small plates
    for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry((0.262 - i * 0.009) * wide, (0.268 - i * 0.009) * wide, 0.082, 22, 1, true), i % 2 ? 0x9a8a68 : 0x857555, torso, 0, 0.48 - i * 0.076, 0, { metal: 0.7, rough: 0.4, side: THREE.DoubleSide }).scale.z = 0.82;
  }
  if (outfit === 'robe') {       // open coat with a trimmed front
    mesh(box(0.035, 0.52, 0.02), look.trim ?? 0xd8b050, torso, 0, 0.31, 0.205 * wide, CLOTH);
    mesh(box(0.035, 0.6, 0.02), look.trim ?? 0xd8b050, hips, 0, -0.3, 0.285, CLOTH).rotation.x = -0.24;
    for (const x of [-0.13, 0.13]) mesh(box(0.05, 0.54, 0.02), look.sash ?? 0x6a3a2a, torso, x, 0.31, 0.19 * wide, CLOTH);
  }
  mesh(cyl(0.215 * wide, 0.215 * wide, 0.09, 18), outfit === 'robe' ? look.sash ?? 0x6a3a2a : leather, torso, 0, 0.04, 0).scale.z = 0.84;
  mesh(box(0.08, 0.075, 0.03), 0xc9a45c, torso, 0, 0.04, 0.18 * wide, STEEL);
  mesh(box(0.11, 0.14, 0.08), leather, torso, 0.17, -0.06, 0.13);
  if (look.cross) {
    mesh(box(0.07, 0.3, 0.02), look.cross, torso, 0, 0.36, 0.203, CLOTH);
    mesh(box(0.2, 0.07, 0.022), look.cross, torso, 0, 0.41, 0.203, CLOTH);
  }
  if (look.cape) {
    const cape = mesh(new THREE.CylinderGeometry(0.24, 0.42, 1.05, 16, 4, true, Math.PI * 0.6, Math.PI * 0.8), look.cape, torso, 0, 0.08, -0.04, BOTH);
    cape.rotation.x = 0.1;
  }
  buildHead(torso, look);
  if (look.mask) buildMask(torso);

  const sleeve = outfit === 'robe' ? look.tunic : look.armor, sleeveLook = outfit === 'robe' ? CLOTH : MAIL;
  const arm = side => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.3 * side * wide, 0.54, 0);
    torso.add(shoulder);
    mesh(ball(0.1 * wide), sleeve, shoulder, 0, 0, 0, sleeveLook);
    mesh(cyl(0.082 * wide, 0.066 * wide, 0.32, 12), sleeve, shoulder, 0, -0.16, 0, sleeveLook);
    const elbow = new THREE.Group();
    elbow.position.y = -0.32;
    shoulder.add(elbow);
    mesh(ball(0.066 * wide), sleeve, elbow, 0, 0, 0, sleeveLook);
    mesh(cyl(0.068 * wide, 0.05 * wide, 0.28, 12), look.tunic, elbow, 0, -0.13, 0, CLOTH);
    mesh(cyl(0.062 * wide, 0.056 * wide, 0.13, 12), leather, elbow, 0, -0.22, 0);
    mesh(ball(0.055), skin, elbow, 0, -0.31, 0);
    return { shoulder, elbow };
  };
  const right = arm(-1), left = arm(1);

  const sword = new THREE.Group();
  sword.position.y = -0.31;
  right.elbow.add(sword);
  mesh(cyl(0.024, 0.024, 0.2, 10), 0x3a2414, sword, 0, 0, 0.01).rotation.x = Math.PI / 2;
  mesh(cyl(0.042, 0.042, 0.03, 14), 0xc9a45c, sword, 0, 0, -0.11, STEEL).rotation.x = Math.PI / 2;
  mesh(box(0.25, 0.035, 0.04), 0xc9a45c, sword, 0, 0, 0.12, STEEL);
  if (look.sword === 'sabre') {   // a gently curved blade, in short pieces
    let y = 0, z = 0.12;
    for (let i = 0; i < 9; i++) {
      const bend = i * i * 0.0065, len = 0.103;
      const piece = mesh(box(0.018, 0.064 - i * 0.003, len), 0xdfe5ea, sword, 0, y + Math.sin(bend) * len / 2, z + Math.cos(bend) * len / 2, STEEL);
      piece.rotation.x = -bend;
      y += Math.sin(bend) * len * 0.94; z += Math.cos(bend) * len * 0.94;
    }
  } else {
    const broad = look.sword === 'broad' ? 1.45 : 1;
    mesh(box(0.02, 0.068 * broad, 0.76), 0xdfe5ea, sword, 0, 0, 0.52, STEEL);
    mesh(box(0.024, 0.014, 0.62), 0x8a9098, sword, 0, 0, 0.46, STEEL);
    const point = mesh(new THREE.ConeGeometry(0.035 * broad, 0.15, 4), 0xdfe5ea, sword, 0, 0, 0.975, STEEL);
    point.rotation.x = Math.PI / 2;
    point.scale.x = 0.3;
  }
  const tip = new THREE.Object3D(), mid = new THREE.Object3D();
  tip.position.set(0, look.sword === 'sabre' ? 0.14 : 0, look.sword === 'sabre' ? 0.98 : 1.04);
  mid.position.z = 0.4;
  sword.add(tip, mid);

  const shield = new THREE.Group();
  shield.position.set(0.03, -0.27, 0);
  left.elbow.add(shield);
  buildShield(shield, look);

  const legs = [-1, 1].map(side => {
    const leg = new THREE.Group();
    leg.position.set(0.13 * side * wide, 0.9, 0);
    body.add(leg);
    mesh(cyl(0.1 * wide, 0.072 * wide, 0.48, 12), look.trousers, leg, 0, -0.24, 0, CLOTH);
    mesh(ball(0.072 * wide), look.trousers, leg, 0, -0.47, 0, CLOTH);
    mesh(cyl(0.078 * wide, 0.062 * wide, 0.38, 12), 0x503620, leg, 0, -0.65, 0);
    mesh(cyl(0.088 * wide, 0.088 * wide, 0.05, 12), 0x3a2414, leg, 0, -0.48, 0);
    mesh(ball(0.085, 12), 0x3a2414, leg, 0, -0.85, 0.05).scale.set(0.9, 0.62, 1.7);
    return leg;
  });

  return { root, body, hips, torso, right, left, shield, tip, mid, legs };
}
function removeFighter(model) {
  scene.remove(model.root);
  model.root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
}
