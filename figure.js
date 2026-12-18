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
  if (o.glow) m.emissive = linear(o.glow);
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

/* ---------- shapes ---------- */
// a turned shape from [radius, height] pairs; folds ripple the cloth, more toward the hem
function lathe(points, around = 24, folds = 0, depth = 0, from = 0, sweep = Math.PI * 2) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg(around), from, sweep);
  if (folds) {
    const p = g.attributes.position;
    const ys = points.map(q => q[1]), lo = Math.min(...ys), hi = Math.max(...ys);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), k = 1 + depth * (1 - (p.getY(i) - lo) / (hi - lo || 1)) * Math.sin(Math.atan2(x, z) * folds);
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    g.computeVertexNormals();
  }
  return g;
}
// a tube through some points that thins from one end to the other
function taper(points, from, to, along = 14, around = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, along = seg(along), 1, around = seg(around), false), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    const c = curve.getPointAt(i / along), r = from + (to - from) * i / along;
    for (let j = 0; j <= around; j++) {
      const k = i * (around + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  return g;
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
  if (kind === 'round') mesh(torusG(r * 1.05, 0.018, 8, 32), 0x8c8f94, group, 0, 0, 0.09, STEEL);
  if (!look.emblem || look.emblem === 'plain') mesh(ball(0.065, 14), 0xc9a45c, group, 0, 0, 0.1, STEEL).scale.z = 0.7;
}

/* ---------- heads ---------- */
const halfBall = r => sphereG(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
function buildHead(torso, look) {
  const skin = look.skin ?? 0xb98460, hair = look.beard, cloth = look.cloth, head = look.head;
  mesh(cyl(0.068, 0.084, 0.14, 16), skin, torso, 0, 0.69, 0);
  mesh(ball(0.152, 28), skin, torso, 0, 0.835, 0).scale.set(look.woman ? 0.9 : 0.95, 1.08, 0.98);
  mesh(ball(0.1, 20), skin, torso, 0, 0.768, 0.04).scale.set(look.woman ? 0.82 : 1, 0.72, 0.98);   // jaw and chin
  for (const s of [-1, 1]) {
    mesh(ball(0.032, 10), skin, torso, s * 0.146, 0.832, -0.005).scale.set(0.45, 1.15, 0.75);      // ears
    if (look.mask) continue;                                                                       // the mask covers the face
    mesh(ball(0.026, 12), 0xf2ebe0, torso, s * 0.053, 0.853, 0.128).scale.set(1.2, 0.68, 0.6);
    mesh(ball(0.0135, 10), 0x4a2c14, torso, s * 0.053, 0.853, 0.143);
    mesh(ball(0.007, 8), 0x0c0703, torso, s * 0.053, 0.853, 0.156);
    mesh(taper([[-0.033, 0, 0], [0, 0.008, 0.008], [0.033, 0, 0]], 0.008, 0.007, 8, 6), skin, torso, s * 0.053, 0.869, 0.14);   // lid
    mesh(taper([[-0.036, -0.004, 0], [0, 0.009, 0.01], [0.036, -0.002, -0.004]], look.woman ? 0.006 : 0.01, 0.005, 8, 6), hair, torso, s * 0.055, 0.893, 0.138);
  }
  if (!look.mask) {
    mesh(taper([[0, 0.86, 0.14], [0, 0.82, 0.162], [0, 0.803, 0.172]], 0.012, 0.022, 8, 8), skin, torso);
    mesh(ball(0.022, 10), skin, torso, 0, 0.804, 0.162).scale.set(1.35, 0.85, 1);
    const lip = look.woman ? 0x9a4a42 : 0x7a4236;
    mesh(taper([[-0.032, 0.768, 0.138], [0, 0.772, 0.152], [0.032, 0.768, 0.138]], 0.0065, 0.0065, 8, 6), lip, torso);
    mesh(ball(0.02, 10), lip, torso, 0, 0.757, 0.138).scale.set(1.4, 0.45, 0.6);
  }

  const style = look.woman || look.mask ? 'none' : look.beardStyle || 'short';
  if (style !== 'none') {
    mesh(ball(0.1, 18), hair, torso, 0, 0.732, 0.062).scale.set(1.14, style === 'short' ? 0.66 : 0.95, 0.8);
    for (const s of [-1, 1]) {
      mesh(taper([[s * 0.133, 0.86, 0.02], [s * 0.118, 0.775, 0.07], [s * 0.05, 0.73, 0.118]], 0.014, 0.032, 10, 8), hair, torso);   // cheeks
      mesh(taper([[0, 0.787, 0.156], [s * 0.035, 0.779, 0.15], [s * 0.062, 0.756, 0.132]], 0.012, 0.004, 8, 6), hair, torso);        // moustache
    }
    if (style === 'long') mesh(coneG(0.085, 0.24, 14), hair, torso, 0, 0.62, 0.108).rotation.x = Math.PI - 0.18;
  }
  if (HD && !look.mask) {
    for (const s of [-1, 1]) {
      mesh(ball(0.0035, 6), 0xffffff, torso, s * 0.053 + 0.004, 0.857, 0.1615, { glow: 0x555555 });       // light in the eye
      mesh(taper([[-0.028, 0, 0], [0, 0.009, 0.006], [0.028, 0, 0]], 0.0022, 0.0022, 8, 4), 0x1a0f08, torso, s * 0.053, 0.865, 0.152);   // lashes
      mesh(ball(0.0055, 6), 0x3a2016, torso, s * 0.011, 0.797, 0.172);                                     // nostrils
      mesh(torusG(0.016, 0.0045, 6, 12), skin, torso, s * 0.151, 0.835, -0.002).rotation.y = Math.PI / 2;   // the fold of the ear
    }
    if (style !== 'none') for (let i = 0; i < 34; i++) {   // strands in the beard
      const a = (i / 33 - 0.5) * 2.2, low = i % 2 * 0.022, hang = style === 'long' ? 0.11 : style === 'short' ? 0.035 : 0.065;
      const x = Math.sin(a) * 0.105, z = 0.05 + Math.cos(a) * 0.088;
      mesh(taper([[x, 0.752 - low, z], [x * 0.95, 0.728 - low - hang / 2, z + 0.008], [x * 0.85, 0.722 - low - hang, z - 0.008]], 0.0075, 0.0015, 6, 4), hair, torso);
    }
  }
  const covered = ['hood', 'veil', 'headcloth'].includes(head);
  if (!covered) {   // hair showing beneath or without a hat
    mesh(sphereG(0.163, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, torso, 0, 0.845, -0.012);
    mesh(cylinderG(0.158, look.woman ? 0.2 : 0.155, look.woman ? 0.34 : 0.14, 16, 1, true, Math.PI * 0.45, Math.PI * 1.1), hair, torso, 0, look.woman ? 0.72 : 0.82, -0.012, { side: THREE.DoubleSide });
    if (look.woman) mesh(ball(0.075, 12), hair, torso, 0, 0.76, -0.17);
  }
  const curtain = (color, o, y = 0.8, h = 0.24) => mesh(cylinderG(0.168, 0.22, h, 18, 1, true, Math.PI * 0.4, Math.PI * 1.2), color, torso, 0, y, -0.005, { ...o, side: THREE.DoubleSide });
  const flat = (geo, color, y, o) => { const m = mesh(geo, color, torso, 0, y, 0, o); m.rotation.x = Math.PI / 2; return m; };
  const turban = y => {
    mesh(halfBall(0.168), cloth, torso, 0, y, 0, CLOTH);
    for (let i = 0; i < 3; i++) flat(torusG(0.152 - i * 0.018, 0.04, 10, 24), cloth, y + 0.022 + i * 0.038, CLOTH).rotation.x += (i - 1) * 0.16;
  };
  const steelCap = (tall = 1.2) => {
    mesh(halfBall(0.172), 0xaab0b6, torso, 0, 0.912, 0, STEEL).scale.y = tall;
    flat(torusG(0.168, 0.018, 8, 24), 0xc9a45c, 0.917, STEEL);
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
    flat(torusG(0.168, 0.045, 10, 24), cloth, 0.935, CLOTH);
    mesh(cyl(0.004, 0.022, 0.16, 8), 0xc9a45c, torso, 0, 1.2, 0, STEEL);
    curtain(0x9aa0a8, MAIL);
  } else if (head === 'kettle') {
    steelCap(1);
    mesh(cylinderG(0.19, 0.29, 0.045, 24, 1, true), 0x9aa0a6, torso, 0, 0.91, 0, { ...STEEL, side: THREE.DoubleSide });
    curtain(0x9aa0a8, MAIL);
  } else if (head === 'cap') {
    mesh(sphereG(0.169, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.27), cloth, torso, 0, 0.852, -0.02, CLOTH).rotation.x = -0.25;
  } else if (head === 'felt') {
    mesh(cyl(0.1, 0.166, 0.2, 20), cloth, torso, 0, 1.01, -0.005, CLOTH);
    flat(torusG(0.164, 0.026, 8, 24), 0xd8c9a0, 0.925, CLOTH);
  } else if (head === 'fur') {
    mesh(cyl(0.165, 0.17, 0.11, 20), cloth, torso, 0, 0.975, 0, CLOTH);
    for (let i = 0; i < 22; i++) mesh(ball(0.042, 6), 0x4a3322, torso, Math.sin(i / 22 * 6.283) * 0.163, 0.92 + (i % 2) * 0.012, Math.cos(i / 22 * 6.283) * 0.163);
  } else if (head === 'headcloth') {
    mesh(halfBall(0.176), cloth, torso, 0, 0.885, -0.008, CLOTH);
    curtain(cloth, CLOTH, 0.76, 0.34);
    if (!look.mask) flat(torusG(0.172, 0.017, 8, 24), 0x2a1a10, 0.918);   // the silver mask sits over the forehead in its place
  } else if (head === 'veil') {
    mesh(halfBall(0.178), cloth, torso, 0, 0.868, -0.014, CLOTH);
    curtain(cloth, CLOTH, 0.72, 0.4);
  }
}

/* A silver face, inspired by the veiled leper king of Jerusalem: a shaped plate with a modelled brow, nose ridge,
   cheek plates and chin plate, cut eye openings over dark shadow, engraved scrolls and a gold rim and brow band. */
function buildMask(torso) {
  const silver = 0xc4d0e4, gold = 0xd9b45a, goldHi = 0xefd58a, groove = 0x262b35, dark = 0x08090b;
  const SILVER = { metal: 0.82, rough: 0.24, side: THREE.DoubleSide };
  const GOLD = { metal: 0.88, rough: 0.28, side: THREE.DoubleSide };
  const GOLDHI = { metal: 0.92, rough: 0.2 };
  const GROOVE = { rough: 0.55, metal: 0.35 };
  const DARK = { rough: 1, metal: 0 };
  const face = new THREE.Group();
  face.position.set(0, 0.832, 0.008);
  torso.add(face);
  const sm = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  const g = (v, w) => Math.exp(-((v / w) ** 2));
  // the outline of the plate: a brow arch, wide cheekbones, a drawn-in jaw and a rounded chin
  const OY = [-0.178, -0.174, -0.162, -0.144, -0.122, -0.092, -0.058, -0.018, 0.022, 0.062, 0.098, 0.125, 0.143, 0.152, 0.160];
  const OX = [0, 0.034, 0.068, 0.096, 0.122, 0.144, 0.160, 0.168, 0.166, 0.160, 0.148, 0.122, 0.085, 0.045, 0];
  const halfW = y => {
    if (y <= OY[0] || y >= OY[OY.length - 1]) return 0;
    let i = 0; while (i < OY.length - 2 && y > OY[i + 1]) i++;
    return OX[i] + (OX[i + 1] - OX[i]) * (y - OY[i]) / (OY[i + 1] - OY[i]);
  };
  const inside = (x, y) => y > OY[0] + 0.001 && y < OY[OY.length - 1] - 0.001 && Math.abs(x) <= halfW(y) - 0.0015;
  // curved base of the plate and the modelled face on it
  const base = (x, y) => 0.012 + 0.156 * Math.sqrt(Math.max(0.03, 1 - (x / 0.205) ** 2 - ((y + 0.005) / 0.235) ** 2));
  const EX = 0.056, EY = 0.022, EA = 0.036, EB = 0.0135, ET = 0.13;
  const eyeUV = (x, y) => {
    const dx = Math.abs(x) - EX, dy = y - EY;   // mirrored, so the outer corner of each eye sits a little higher
    return [dx * Math.cos(ET) + dy * Math.sin(ET), -dx * Math.sin(ET) + dy * Math.cos(ET)];
  };
  const inEye = (x, y) => {
    if (Math.abs(x) < 0.008) return false;
    const [u, v] = eyeUV(x, y);
    return (u / EA) ** 2 + (v / EB) ** 2 <= 1;
  };
  const zSurf = (x, y) => {
    let z = base(x, y); const ax = Math.abs(x);
    // brow ridge with a raised glabella
    const browY = 0.068 + 0.019 * g(ax - 0.06, 0.042) - 0.02 * Math.pow(Math.max(0, (ax - 0.108) / 0.055), 2);
    z += 0.015 * g(y - browY, 0.018) * Math.exp(-Math.pow(ax / 0.138, 6));
    z += 0.007 * g(x, 0.017) * g(y - 0.052, 0.03);
    // recessed eye sockets
    { const [u, v] = eyeUV(x, y); z -= 0.012 * g(u, 0.052) * g(v, 0.03); }
    // nose ridge, tip and nostril wings
    const noseOn = 1 - sm(0.046, 0.068, y), noseOff = sm(-0.046, -0.02, y), wN = 0.013 + 0.011 * (1 - sm(-0.034, 0.03, y));
    z += 0.034 * noseOn * noseOff * Math.pow(Math.max(0, 1 - (ax / wN) ** 2), 2);
    z += 0.005 * g(x, 0.019) * g(y + 0.026, 0.011);
    z += 0.008 * g(ax - 0.023, 0.012) * g(y + 0.03, 0.01);
    z -= 0.004 * g(x, 0.01) * g(y + 0.046, 0.016);
    // cheek plates and a softer lower cheek swell
    z += 0.011 * g(ax - 0.098, 0.05) * g(y + 0.002, 0.045);
    z += 0.005 * g(ax - 0.104, 0.042) * g(y + 0.072, 0.03);
    // closed lips with a mouth slit between them
    z += 0.006 * g(x, 0.042) * (g(y + 0.061, 0.006) + g(y + 0.08, 0.0075));
    z -= 0.005 * g(y + 0.07 + 0.003 * (x / 0.045) ** 2, 0.0028) * Math.exp(-Math.pow(x / 0.05, 4));
    // chin plate and the crease above it
    z += 0.011 * g(x, 0.048) * g(y + 0.126, 0.03);
    z -= 0.003 * g(x, 0.05) * g(y + 0.101, 0.006);
    return z;
  };
  // 1. the face plate, a close grid with the eye openings cut out, and a dark inner shell behind it
  const X0 = -0.18, X1 = 0.18, Y0 = -0.186, Y1 = 0.174, NX = 80, NY = 80, P = [], I = [], BZ = [], BI = [];
  const gx = i => X0 + (X1 - X0) * i / NX, gy = j => Y0 + (Y1 - Y0) * j / NY;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const x = gx(i), y = gy(j);
    P.push(x, y, zSurf(x, y));
    BZ.push(x, y, base(x, y) - 0.019);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x0 = gx(i), x1 = gx(i + 1), y0 = gy(j), y1 = gy(j + 1), xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    if (!(inside(x0, y0) && inside(x1, y0) && inside(x1, y1) && inside(x0, y1))) continue;
    if (!inEye(xm, ym)) I.push(a, b, d, a, d, c);
    if (Math.abs(xm) < 0.118 && ym > -0.02 && ym < 0.065) BI.push(a, b, d, a, d, c);   // dark backing only behind the eye openings
  }
  const plateGeo = new THREE.BufferGeometry();
  plateGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); plateGeo.setIndex(I); plateGeo.computeVertexNormals();
  mesh(plateGeo, silver, face, 0, 0, 0, SILVER);
  const backGeo = new THREE.BufferGeometry();
  backGeo.setAttribute('position', new THREE.Float32BufferAttribute(BZ, 3)); backGeo.setIndex(BI); backGeo.computeVertexNormals();
  mesh(backGeo, dark, face, 0, 0, 0, DARK);
  // tubes and ornaments that sit on the plate
  const tube = (pts, r, color, o, lift = 0.002, closed = false, zFn = zSurf) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, zFn(x, y) + lift)), closed, 'centripetal');
    return mesh(new THREE.TubeGeometry(curve, closed ? 140 : Math.max(24, pts.length * 8), r, 7, closed), color, face, 0, 0, 0, o);
  };
  const inlay = (pts, r = 0.0024) => {   // an engraved scroll: a dark cut with a thin gold line set in it
    tube(pts, r, groove, GROOVE, 0.0007);
    tube(pts, r * 0.46, goldHi, GOLDHI, 0.0027);
  };
  const stud = (x, y, r = 0.0052, color = gold, o = GOLDHI, lift = 0.003) => {
    const m = mesh(sphereG(r, 10, 6), color, face, x, y, zSurf(x, y) + lift, o);
    m.scale.z = 0.62;
    return m;
  };
  // 2. gold rim around the whole plate and a fine engraved border inside it
  const rimPts = [];
  for (let k = 0; k < OY.length; k++) rimPts.push([OX[k], OY[k]]);
  for (let k = OY.length - 2; k >= 1; k--) rimPts.push([-OX[k], OY[k]]);
  tube(rimPts, 0.0062, gold, GOLD, 0.0015, true);
  tube(rimPts.map(([x, y]) => [x * 0.91, -0.008 + (y + 0.008) * 0.93]), 0.0016, groove, GROOVE, 0.0011, true);
  // 3. the gold brow band: a raised ribbon with beaded edges, rivets and a small gold cross above it
  const bandY = x => 0.114 - 0.018 * (x / 0.12) ** 2, bandH = 0.0105, bandX = 0.118;
  {
    const pos = [], idx = [], n = 28;
    for (let i = 0; i <= n; i++) {
      const x = -bandX + 2 * bandX * i / n, yc = bandY(x);
      for (const dy of [-bandH, bandH]) { const y = yc + dy; pos.push(x, y, zSurf(x, y) + 0.005); }
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    mesh(g, gold, face, 0, 0, 0, GOLD);
  }
  for (const dy of [bandH + 0.0022, -bandH - 0.0022]) {
    const pts = []; for (let i = 0; i <= 12; i++) { const x = -bandX + 2 * bandX * i / 12; pts.push([x, bandY(x) + dy]); }
    tube(pts, 0.0019, goldHi, GOLDHI, 0.0078);
  }
  for (const x of [-0.102, -0.068, -0.034, 0, 0.034, 0.068, 0.102]) stud(x, bandY(x), 0.0052, goldHi, GOLDHI, 0.0082);
  tube([[0, 0.130], [0, 0.1405], [0, 0.150]], 0.0030, goldHi, GOLDHI, 0.0042);
  tube([[-0.0105, 0.1415], [0, 0.1415], [0.0105, 0.1415]], 0.0027, goldHi, GOLDHI, 0.0042);
  for (const [x, y] of [[0, 0.130], [0, 0.150], [-0.0105, 0.1415], [0.0105, 0.1415]]) stud(x, y, 0.0036, goldHi, GOLDHI, 0.0046);
  // 4. the eye openings: gold rims with a small outer flick, and dark nostrils below
  for (const s of [-1, 1]) {
    const rim = [], wide = [];
    for (let k = 0; k < 28; k++) {
      const tt = k / 28 * Math.PI * 2, u = EA * Math.cos(tt), v = EB * Math.sin(tt);
      rim.push([s * (EX + u * Math.cos(ET) - v * Math.sin(ET)), EY + u * Math.sin(ET) + v * Math.cos(ET)]);
    }
    tube(rim, 0.0051, gold, GOLD, 0.0036, true);
    for (let k = 0; k < 26; k++) {
      const tt = k / 26 * Math.PI * 2, u = EA * 1.22 * Math.cos(tt), v = EB * 1.34 * Math.sin(tt);
      wide.push([s * (EX + u * Math.cos(ET) - v * Math.sin(ET)), EY + u * Math.sin(ET) + v * Math.cos(ET)]);
    }
    tube(wide, 0.0017, groove, GROOVE, 0.0012, true);
    const ox = s * (EX + EA * Math.cos(ET)), oy = EY + EA * Math.sin(ET);
    tube([[ox, oy], [ox + s * 0.011, oy + 0.005], [ox + s * 0.018, oy + 0.0035]], 0.0024, gold, GOLD, 0.0036);
    const ns = mesh(sphereG(0.0065, 10, 6), dark, face, s * 0.019, -0.0365, zSurf(s * 0.019, -0.0365) + 0.001, DARK);
    ns.scale.set(1.45, 0.62, 0.35);
  }
  // 5. engraved scrolls with gold inlay on the brow and cheeks, plus gold ornament lines
  for (const s of [-1, 1]) {
    inlay([[s * 0.018, 0.044], [s * 0.036, 0.052], [s * 0.062, 0.053], [s * 0.09, 0.047], [s * 0.113, 0.049], [s * 0.127, 0.061], [s * 0.123, 0.074], [s * 0.109, 0.077], [s * 0.102, 0.067], [s * 0.112, 0.061]], 0.0023);
    inlay([[s * 0.104, -0.006], [s * 0.124, -0.02], [s * 0.134, -0.04], [s * 0.128, -0.058], [s * 0.112, -0.064], [s * 0.101, -0.053], [s * 0.106, -0.04], [s * 0.117, -0.041]], 0.0025);
    inlay([[s * 0.11, -0.081], [s * 0.094, -0.09], [s * 0.078, -0.1], [s * 0.08, -0.114], [s * 0.094, -0.114], [s * 0.098, -0.104]], 0.0023);
    // small gold temple curl above the cheek scroll
    tube([[s * 0.149, 0.038], [s * 0.157, 0.028], [s * 0.155, 0.013], [s * 0.145, 0.009], [s * 0.139, 0.019], [s * 0.145, 0.025]], 0.0018, goldHi, GOLDHI, 0.0025);
  }
  // 6. the mouth slit, the gold line above the chin plate, and its framing arc
  {
    const mouth = []; for (let i = -6; i <= 6; i++) { const x = i * 0.0075; mouth.push([x, -0.07 - 0.003 * (x / 0.045) ** 2]); }
    tube(mouth, 0.0023, groove, GROOVE, 0.0012);
  }
  tube([[-0.046, -0.0905], [-0.024, -0.094], [0, -0.092], [0.024, -0.094], [0.046, -0.0905]], 0.0023, goldHi, GOLDHI, 0.0026);
  tube([[-0.086, -0.104], [-0.066, -0.128], [-0.038, -0.146], [0, -0.152], [0.038, -0.146], [0.066, -0.128], [0.086, -0.104]], 0.0023, gold, GOLD, 0.0026);
  // 7. rivets round the rim and on the chin plate
  for (const s of [-1, 1]) {
    for (const [x, y] of [[0.134, 0.076], [0.152, 0.018], [0.146, -0.04], [0.111, -0.113]]) stud(s * x, y, 0.0052, gold, GOLDHI, 0.0032);
    stud(s * 0.032, -0.132, 0.0048, gold, GOLDHI, 0.0034);
  }
  stud(0, -0.13, 0.0066, goldHi, GOLDHI, 0.0038);
}

/* ---------- weapons ---------- */
// a flat metal shape drawn in the blade's own plane (u runs out along the blade, v across it), thin through x
function flatMetal(points, thick, bevel = 0.005) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) s.lineTo(points[i][0], points[i][1]);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel * 0.55, bevelSegments: 1, curveSegments: 12 });
  g.translate(0, 0, -thick / 2);
  g.rotateY(-Math.PI / 2);   // out along the blade → +z, thickness → x
  return g;
}
function buildWeapon(sword, look) {
  const kind = look.weapon || look.sword || 'straight';
  const gold = 0xc9a45c, blade = 0xdfe5ea, wood = 0x5a3a1c, leather = 0x4a2e18;
  const tip = new THREE.Object3D(), mid = new THREE.Object3D();
  let reach = 1.04, rise = 0;
  const pommel = (z = -0.115, y = 0) => {
    mesh(cyl(0.03, 0.037, 0.028, 12), gold, sword, 0, y, z + 0.03, STEEL).rotation.x = Math.PI / 2;
    mesh(ball(0.043, 14), gold, sword, 0, y, z, STEEL).scale.set(0.92, 1.06, 0.72);
    mesh(ball(0.016, 8), 0xe6c678, sword, 0, y, z - 0.043, STEEL);
  };
  const grip = (len = 0.2, dz = 0) => {
    mesh(cyl(0.026, 0.03, len, 14), leather, sword, 0, 0, dz, { map: 'cloth' }).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const z = dz - len / 2 + 0.02 + i * (len - 0.04) / 5;
      mesh(torusG(0.028 + i * 0.0007, 0.0052, 6, 14), 0x7a5430, sword, 0, 0, z, CLOTH);
    }
  };
  // a guard laid across the blade's width, with rounded ends and a boss at the centre
  const crossguard = (width, z = 0.125) => {
    const half = width / 2;
    mesh(box(0.036, width * 0.72, 0.044), gold, sword, 0, 0, z, STEEL);
    mesh(box(0.044, 0.052, 0.054), gold, sword, 0, 0, z, STEEL);
    for (const s of [-1, 1]) {
      mesh(ball(0.031, 10), gold, sword, 0, s * (half - 0.02), z, STEEL);
      mesh(ball(0.022, 8), 0xe6c678, sword, 0, s * half, z + 0.01, STEEL);
    }
    mesh(coneG(0.026, 0.05, 4), gold, sword, 0, 0, z + 0.046, STEEL).rotation.x = Math.PI / 2;
  };

  if (kind === 'axe' || kind === 'mace') {
    mesh(cyl(0.024, 0.032, 0.9, 12), wood, sword, 0, 0, 0.31, { map: 'wood' }).rotation.x = Math.PI / 2;
    mesh(cyl(0.028, 0.032, 0.2, 12), leather, sword, 0, 0, 0.02, { map: 'cloth' }).rotation.x = Math.PI / 2;
    for (const z of [-0.06, 0.02, 0.1]) mesh(torusG(0.031, 0.0055, 6, 12), 0x7a5430, sword, 0, 0, z, CLOTH);
    mesh(ball(0.042, 12), gold, sword, 0, 0, -0.145, STEEL).scale.set(0.9, 1, 0.8);
    for (const z of [0.5, 0.62]) mesh(cyl(0.035, 0.035, 0.045, 12), 0x7d828a, sword, 0, 0, z, STEEL).rotation.x = Math.PI / 2;
    if (kind === 'axe') {
      const s = new THREE.Shape();
      s.moveTo(0, -0.05); s.lineTo(0.09, -0.04); s.quadraticCurveTo(0.2, -0.16, 0.24, -0.15);
      s.quadraticCurveTo(0.29, 0.02, 0.23, 0.17); s.quadraticCurveTo(0.16, 0.08, 0.08, 0.05); s.lineTo(0, 0.05);
      const head = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), 0xc2c9d0, sword, 0.011, 0, 0.64, STEEL);
      head.rotation.set(0, 0, -Math.PI / 2);
      head.rotateX(Math.PI / 2);
      mesh(coneG(0.03, 0.1, 8), 0xaab0b6, sword, 0, 0.075, 0.66, STEEL);
      rise = -0.2; reach = 0.74;
    } else {
      mesh(cyl(0.055, 0.062, 0.16, 14), 0x7d828a, sword, 0, 0, 0.73, STEEL).rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        mesh(box(0.016, 0.1, 0.17), 0x9aa2ab, sword, Math.sin(a) * 0.068, Math.cos(a) * 0.068, 0.73, STEEL).rotation.z = -a;
      }
      for (const z of [0.63, 0.83]) mesh(cyl(0.068, 0.068, 0.022, 14), gold, sword, 0, 0, z, STEEL).rotation.x = Math.PI / 2;
      mesh(coneG(0.028, 0.1, 8), 0x8f959c, sword, 0, 0, 0.87, STEEL).rotation.x = Math.PI / 2;
      reach = 0.86;
    }
  } else if (kind === 'sabre' || kind === 'nomad') {
    // curved single-edged blade: a deep belly, a rising point, a gold guard with a knuckle bow
    grip(0.19, 0.01);
    pommel(-0.12, 0.012);
    mesh(box(0.036, 0.2, 0.044), gold, sword, 0, 0.012, 0.12, STEEL);
    mesh(ball(0.03, 10), gold, sword, 0, 0.115, 0.12, STEEL);
    mesh(ball(0.03, 10), gold, sword, 0, -0.09, 0.125, STEEL);
    mesh(ball(0.042, 12), gold, sword, 0, 0, 0.12, STEEL).scale.set(0.85, 1.1, 0.65);
    mesh(taper([[0, -0.085, 0.125], [-0.006, -0.15, 0.06], [-0.006, -0.16, -0.03], [-0.005, -0.1, -0.09]], 0.012, 0.009, 12, 6), gold, sword, 0, 0, 0, STEEL);
    const L = kind === 'nomad' ? 0.86 : 0.92, bend = 0.17, N = 14, wAt = t => (0.028 - 0.006 * t) * (1 - Math.pow(t, 6));
    const lower = [], upper = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, z = 0.14 + L * t, c = bend * t * t, wd = wAt(t);
      lower.push([z, c - wd * 0.6]); upper.push([z, c + wd * 0.45]);
    }
    const pts = [...lower, [0.14 + L + 0.03, bend * 1.06], ...upper.slice(0, -1).reverse()];
    mesh(flatMetal(pts, 0.016, 0.004), kind === 'nomad' ? 0xc4ccd4 : blade, sword, 0, 0, 0, STEEL);
    for (let i = 0; i < 13; i += 2) {   // bright ground edge along the belly
      const at = t => { const wd = wAt(t); return [0.14 + L * t, bend * t * t - wd * 0.55]; };
      const [z0, y0] = at(i / N), [z1, y1] = at(Math.min(1, (i + 2) / N));
      const seg = mesh(box(0.023, 0.01, Math.hypot(z1 - z0, y1 - y0) * 0.96), 0xf2f6fa, sword, 0, (y0 + y1) / 2, (z0 + z1) / 2, STEEL);
      seg.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
    }
    for (let i = 0; i < 6; i++) {   // dark groove near the spine
      const t = 0.09 + i * 0.115, z = 0.14 + L * t, c = bend * t * t, wd = wAt(t);
      mesh(box(0.0225, 0.007, L * 0.085), 0x7d8794, sword, 0, c + wd * 0.12, z, STEEL).rotation.x = -Math.atan2(2 * bend * t, L);
    }
    rise = bend * 1.04; reach = 0.14 + L + 0.03;
  } else {
    // straight swords: arming, broad, great, Damascus
    const broad = kind === 'broad' || kind === 'great' ? 1.36 : 1;
    const long = kind === 'great' ? 1.24 : kind === 'arming' ? 1.08 : 1;
    const L = 0.8 * long, w0 = 0.026 * broad;
    grip(kind === 'great' ? 0.27 : 0.2, 0);
    pommel(kind === 'great' ? -0.15 : -0.115);
    crossguard(kind === 'great' ? 0.36 : broad > 1 ? 0.3 : 0.25, 0.125);
    const pts = [
      [0.14, -w0], [0.14 + L * 0.22, -w0 * 1.03], [0.14 + L * 0.62, -w0 * 0.9], [0.14 + L * 0.86, -w0 * 0.56], [0.14 + L, 0],
      [0.14 + L * 0.86, w0 * 0.56], [0.14 + L * 0.62, w0 * 0.9], [0.14 + L * 0.22, w0 * 1.03], [0.14, w0],
    ];
    const metal = kind === 'damascus' ? 0xaab6c4 : blade;
    mesh(flatMetal(pts, 0.018, 0.005), metal, sword, 0, 0, 0, STEEL);
    mesh(box(0.026, 0.007, L * 0.5), 0x808b98, sword, 0, 0, 0.2 + L * 0.29, STEEL);   // dark fuller
    for (const s of [-1, 1]) mesh(box(0.0262, 0.0065, L * 0.55), 0xc8d0da, sword, 0, s * w0 * 0.62, 0.2 + L * 0.29, STEEL);   // bright ridge
    if (kind === 'damascus') for (let i = 0; i < 7; i++) {
      const z = 0.24 + i * L * 0.075;
      for (const s of [-1, 1]) mesh(box(0.0268, 0.005, L * 0.09), 0x65707e, sword, 0, s * w0 * 0.28, z, STEEL).rotation.x = i % 2 ? 0.65 : -0.65;
    }
    mesh(box(0.042, 0.052 * broad, 0.05), gold, sword, 0, 0, 0.155, STEEL);   // gold collar at the guard
    reach = 0.14 + L + 0.01;
  }
  tip.position.set(0, rise, reach);
  mid.position.z = 0.42;
  sword.add(tip, mid);
  return { tip, mid };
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

  const leather = 0x4a3018, skin = look.skin ?? 0xb98460, gear = look.gear;
  const outfit = look.outfit || 'surcoat', wide = look.woman ? 0.9 : 1;
  const long = outfit === 'robe' || look.woman;
  const trim = look.trim ?? 0xd8b050, sash = look.sash ?? 0x6a3a2a;
  const legRig = { legX: 0.118 * wide, thighLen: 0.45, shinLen: 0.44, thighR: 0.108 * wide, shinR: 0.08 * wide, margin: 0.024 * wide };

  // chest and waist
  const chest = [[0.001, -0.02], [0.192, 0], [0.187, 0.08], [0.205, 0.18], [0.248, 0.34], [0.268, 0.45], [0.25, 0.54], [0.17, 0.62], [0.085, 0.65], [0.001, 0.66]];
  mesh(lathe(chest.map(([r, y]) => [r * wide, y]), 28), look.tunic, torso, 0, 0, 0, CLOTH).scale.z = 0.76;
  // the skirt of the tunic, rippled toward the hem
  const drop = long ? 0.76 : 0.52;
  const skirt = [
    [long ? 0.4 : 0.33, 0.07 - drop], [long ? 0.365 : 0.31, 0.07 - drop * 0.83], [long ? 0.33 : 0.29, 0.07 - drop * 0.66],
    [long ? 0.28 : 0.26, 0.07 - drop * 0.47], [0.235, 0.07 - drop * 0.3], [0.215, 0.07 - drop * 0.14], [0.2, 0.07],
  ];
  const robes = [];
  const tunic = mesh(lathe(skirt.map(([r, y]) => [r * wide, y]), 36, 9, 0.07), look.tunic, hips, 0, 0, 0, BOTH);
  tunic.scale.z = 0.84;
  robes.push({ mesh: garment(tunic, 0, drop, legRig), trail: 0.55 });
  const band = mesh(torusG((long ? 0.4 : 0.33) * wide, 0.014, 6, 40).rotateX(Math.PI / 2).scale(1, 1, 0.84), trim, hips, 0, 0.07 - drop, 0);
  robes.push({ mesh: garment(band, drop - 0.07, drop, legRig, (long ? 0.4 : 0.33) * wide), trail: 0.55 });

  if (outfit === 'lamellar' || gear === 'lamellar') {   // rows of small plates
    for (let i = 0; i < 7; i++) {
      const r = (0.272 - Math.max(0, i - 2) * 0.012) * wide;
      mesh(cylinderG(r, r + 0.006, 0.07, 28, 1, true), i % 2 ? 0x9a8a68 : 0x857555, torso, 0, 0.47 - i * 0.064, 0, { metal: 0.7, rough: 0.4, side: THREE.DoubleSide }).scale.z = 0.79;
    }
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2;
      mesh(ball(0.009, 6), 0xd8c088, torso, Math.sin(a) * 0.27 * wide, 0.47 - (i % 3) * 0.128, Math.cos(a) * 0.213 * wide, STEEL);
    }
  }
  if (gear === 'mail' || gear === 'hauberk') {   // a shirt of rings over the tunic
    mesh(lathe(chest.slice(1, 8).map(([r, y]) => [(r + 0.012) * wide, y]), 28), 0x9aa0a8, torso, 0, 0, 0, MAIL).scale.z = 0.77;
    const low = gear === 'hauberk' ? 0.38 : 0.17;
    const mailSkirt = mesh(lathe([[0.3 * wide, 0.06 - low], [0.212 * wide, 0.08]], 36, 9, 0.05), 0x9aa0a8, hips, 0, 0, 0, { ...MAIL, side: THREE.DoubleSide });
    mailSkirt.scale.z = 0.86;
    robes.push({ mesh: garment(mailSkirt, 0, low, legRig), trail: 0.35 });
    if (gear === 'hauberk') mesh(cylinderG(0.11, 0.2, 0.12, 20, 1, true), 0x9aa0a8, torso, 0, 0.66, 0, { ...MAIL, side: THREE.DoubleSide });
  }
  if (gear === 'padded') {   // quilted linen
    mesh(lathe(chest.slice(1, 8).map(([r, y]) => [(r + 0.016) * wide, y]), 28), 0xcbb98e, torso, 0, 0, 0, CLOTH).scale.z = 0.78;
    for (let i = -4; i <= 4; i++) for (const front of [1, -1]) {
      mesh(box(0.008, 0.46, 0.008), 0x8a7654, torso, i * 0.047 * wide, 0.29, front * 0.2 * wide * Math.cos(i * 0.19), CLOTH);
    }
  }
  if (outfit === 'surcoat' || outfit === 'tunic') mesh(torusG(0.098, 0.016, 8, 24), trim, torso, 0, 0.645, 0).rotation.x = Math.PI / 2;
  if (outfit === 'robe') {       // open coat with a trimmed front
    mesh(box(0.035, 0.52, 0.02), trim, torso, 0, 0.31, 0.198 * wide, CLOTH);
    mesh(box(0.035, 0.6, 0.02), trim, hips, 0, -0.3, 0.285, CLOTH).rotation.x = -0.24;
    for (const x of [-0.13, 0.13]) mesh(box(0.05, 0.54, 0.02), sash, torso, x, 0.31, 0.18 * wide, CLOTH);
  }
  mesh(cyl(0.212 * wide, 0.212 * wide, 0.085, 24), outfit === 'robe' ? sash : leather, torso, 0, 0.04, 0).scale.z = 0.83;
  mesh(torusG(0.034, 0.009, 8, 18), 0xc9a45c, torso, 0, 0.04, 0.182 * wide, STEEL);
  mesh(taper([[0.02, 0.02, 0.19], [0.05, -0.08, 0.215], [0.045, -0.19, 0.23]], 0.016, 0.012, 8, 6), outfit === 'robe' ? sash : leather, torso);   // belt end
  mesh(box(0.11, 0.13, 0.075), leather, torso, 0.17, -0.06, 0.128);
  mesh(box(0.118, 0.05, 0.082), 0x3a2414, torso, 0.17, -0.005, 0.128);
  if (look.cross) {
    mesh(box(0.07, 0.3, 0.02), look.cross, torso, 0, 0.36, 0.2, CLOTH);
    mesh(box(0.2, 0.07, 0.022), look.cross, torso, 0, 0.41, 0.2, CLOTH);
  }
  if (look.cape != null) {
    const cape = mesh(lathe([[0.46, -0.58], [0.36, -0.2], [0.29, 0.2], [0.255, 0.5], [0.19, 0.62]], 30, 14, 0.09, Math.PI * 0.62, Math.PI * 0.76), look.cape, torso, 0, 0, -0.045, BOTH);
    cape.rotation.x = 0.1;
    robes.push({ mesh: garment(cape, 0.55, 1.1), trail: 2.1, free: true });   // hangs clear of the legs
    for (const x of [-0.16, 0.16]) mesh(ball(0.028, 10), 0xc9a45c, torso, x, 0.575, 0.13, STEEL);
  }
  buildHead(torso, look);
  if (HD) {
    const thread = 0xd9c79c, brass = 0xc9a45c;
    for (let i = 0; i < 16; i++) {   // studs round the belt
      const a = i / 16 * Math.PI * 2 + 0.2;
      mesh(ball(0.0085, 6), brass, torso, Math.sin(a) * 0.214 * wide, 0.04, Math.cos(a) * 0.178 * wide, STEEL);
    }
    mesh(box(0.008, 0.055, 0.008), brass, torso, 0, 0.04, 0.19 * wide, STEEL);
    if (outfit === 'surcoat' || outfit === 'tunic') {
      for (let i = 0; i < 5; i++) {   // laced collar
        const y = 0.57 - i * 0.032, z = (0.212 + Math.min(i, 3) * 0.004) * wide;
        for (const t of [-1, 1]) mesh(box(0.038, 0.005, 0.005), thread, torso, 0, y, z, CLOTH).rotation.z = t * 0.6;
      }
    }
    for (let i = 0; i < 48; i++) {   // stitching along the hem
      const a = i / 48 * Math.PI * 2, r = (long ? 0.4 : 0.33) * wide * 0.985;
      mesh(box(0.016, 0.006, 0.006), thread, hips, Math.sin(a) * r, 0.1 - drop, Math.cos(a) * r * 0.84, CLOTH).rotation.y = a;
    }
    const kind = look.weapon || look.sword || 'straight';
    if (!['axe', 'mace'].includes(kind)) {   // a scabbard at the hip
      const sheath = new THREE.Group();
      sheath.position.set(0.3 * wide, 0.02, -0.02);
      sheath.rotation.set(-0.42, 0, 0.1);
      hips.add(sheath);
      mesh(box(0.03, 0.66, 0.085), 0x3a2212, sheath, 0, -0.34, 0);
      for (const y of [-0.04, -0.3]) mesh(box(0.04, 0.035, 0.095), brass, sheath, 0, y, 0, STEEL);
      mesh(coneG(0.043, 0.11, 8), brass, sheath, 0, -0.72, 0, STEEL).rotation.x = Math.PI;
    }
  }
  if (look.mask) buildMask(torso);

  const armoured = gear === 'mail' || gear === 'hauberk';
  const sleeve = armoured ? 0x9aa0a8 : outfit === 'robe' ? look.tunic : gear === 'padded' ? 0xcbb98e : look.armor;
  const sleeveLook = armoured ? MAIL : outfit === 'robe' || gear === 'padded' ? CLOTH : MAIL;
  const arm = side => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.29 * side * wide, 0.53, 0);
    torso.add(shoulder);
    mesh(ball(0.098 * wide, 18), sleeve, shoulder, -0.012 * side, 0, 0, sleeveLook).scale.set(1.05, 0.95, 1);
    mesh(lathe([[0.062, -0.32], [0.072, -0.22], [0.088, -0.1], [0.08, 0]].map(([r, y]) => [r * wide, y]), 18), sleeve, shoulder, 0, 0, 0, sleeveLook);
    if (gear === 'hauberk' || gear === 'lamellar') mesh(halfBall(0.115), 0x8a9098, shoulder, 0.008 * side, 0.015, 0, STEEL).scale.y = 0.8;
    const elbow = new THREE.Group();
    elbow.position.y = -0.32;
    shoulder.add(elbow);
    mesh(ball(0.064 * wide, 14), sleeve, elbow, 0, 0, 0, sleeveLook);
    mesh(lathe([[0.043, -0.27], [0.058, -0.16], [0.07, -0.06], [0.062, 0]].map(([r, y]) => [r * wide, y]), 16), look.tunic, elbow, 0, 0, 0, CLOTH);
    mesh(cyl(0.058 * wide, 0.049 * wide, 0.13, 16), leather, elbow, 0, -0.205, 0);
    for (const y of [-0.155, -0.255]) mesh(torusG(y > -0.2 ? 0.059 * wide : 0.05 * wide, 0.006, 6, 18), 0x2a1a0c, elbow, 0, y, 0).rotation.x = Math.PI / 2;
    mesh(ball(0.05, 12), skin, elbow, 0, -0.305, 0).scale.set(0.82, 1.12, 1);                  // palm
    mesh(ball(0.038, 10), skin, elbow, 0, -0.342, 0.02).scale.set(1, 0.75, 1.05);              // curled fingers
    mesh(taper([[-0.035 * side, -0.29, 0.01], [-0.042 * side, -0.315, 0.04], [-0.02 * side, -0.335, 0.048]], 0.017, 0.012, 6, 6), skin, elbow);
    if (HD) {
      for (let i = 0; i < 4; i++) {   // four fingers closed round the grip
        const x = (i - 1.5) * 0.019 * wide;
        mesh(taper([[x, -0.312, 0.028], [x, -0.35, 0.052], [x, -0.372, 0.03], [x, -0.352, 0.008]], 0.0095, 0.0068, 10, 6), skin, elbow);
      }
      for (let i = 0; i < 5; i++) mesh(ball(0.008, 6), 0xc9a45c, elbow, (i - 2) * 0.016, -0.205, 0.056 * wide, STEEL);   // studs on the bracer
    }
    return { shoulder, elbow };
  };
  const right = arm(-1), left = arm(1);

  const sword = new THREE.Group();
  sword.position.y = -0.31;
  right.elbow.add(sword);
  const { tip, mid } = buildWeapon(sword, look);

  const shield = new THREE.Group();
  shield.position.set(0.03, -0.27, 0);
  left.elbow.add(shield);
  buildShield(shield, look);

  const knees = [];
  const legs = [-1, 1].map(side => {
    const leg = new THREE.Group();
    leg.position.set(0.118 * side * wide, 0.9, 0);
    body.add(leg);
    mesh(lathe([[0.068, -0.46], [0.088, -0.3], [0.108, -0.12], [0.1, 0], [0.001, 0.04]].map(([r, y]) => [r * wide, y]), 18), look.trousers, leg, 0, 0, 0, CLOTH);
    const knee = new THREE.Group();
    knee.position.y = -0.45;
    leg.add(knee);
    knees.push(knee);
    mesh(ball(0.069 * wide, 14), look.trousers, knee, 0, 0, 0, CLOTH);
    const tall = look.boots ? 0.02 : -0.12, hide = look.boots ? 0x3a2212 : 0x503620;
    mesh(lathe([[0.05, -0.38], [0.06, -0.2], [0.073, -0.06], [0.066, 0.01]].map(([r, y]) => [r * wide, y]), 18), look.trousers, knee, 0, 0, 0, CLOTH);
    mesh(lathe([[0.058, -0.39], [0.066, -0.24], [0.08, tall]].map(([r, y]) => [r * wide, y]), 18), hide, knee, 0, 0, 0, { side: THREE.DoubleSide });
    mesh(torusG(0.08 * wide, 0.012, 8, 20), 0x3a2414, knee, 0, tall, 0).rotation.x = Math.PI / 2;
    mesh(ball(0.07, 14), hide, knee, 0, -0.392, 0.005);                                              // heel
    mesh(taper([[0, -0.395, 0], [0, -0.41, 0.09], [0, -0.418, 0.17]], 0.068, 0.047, 8, 12), hide, knee).scale.y = 1;
    mesh(ball(0.047, 12), hide, knee, 0, -0.418, 0.17);
    mesh(box(0.11, 0.025, 0.27), 0x241408, knee, 0, -0.45, 0.065);                                    // sole
    if (HD) {
      for (let i = 0; i < 4; i++) {   // boot laces
        const y = tall - 0.035 - i * 0.045, z = (0.077 - i * 0.004) * wide;
        for (const t of [-1, 1]) mesh(box(0.045, 0.005, 0.005), 0xbfa678, knee, 0, y, z).rotation.z = t * 0.55;
      }
      mesh(torusG(0.06 * wide, 0.007, 6, 16), 0x241408, knee, 0, -0.34, 0).rotation.x = Math.PI / 2;
    }
    return leg;
  });

  // caravan paint: a bright band on the sash and sword arm
  if (look.paint != null && look.paint !== 0x6a4424) {
    mesh(torusG(0.07, 0.014, 8, 18), look.paint, torso, 0.25 * wide, 0.6, 0, CLOTH).rotation.z = 0.2;
    mesh(box(0.34, 0.04, 0.02), look.paint, hips, 0, 0.07, 0.2 * wide + 0.012, CLOTH).rotation.z = 0.02;
  }
  // many small pieces share a parent joint and a material. Merge them so one fighter costs
  // a few dozen draw calls rather than three hundred, while joint groups and the
  // separately-moving shield, weapon tip/mid and robes keep their own meshes.
  {
    const protect = new Set();
    const protectTree = o => o && o.traverse(x => { if (x.isMesh) protect.add(x); });
    protectTree(shield);
    for (const r of robes) if (r && r.mesh) protect.add(r.mesh);
    protect.add(tip); protect.add(mid);
    const nodes = [];
    root.traverse(o => nodes.push(o));
    for (const parent of nodes) {
      const buckets = new Map();
      for (const ch of parent.children) {
        if (!ch.isMesh || ch.children.length || protect.has(ch) || Array.isArray(ch.material)) continue;
        if (!buckets.has(ch.material)) buckets.set(ch.material, []);
        buckets.get(ch.material).push(ch);
      }
      for (const [material, list] of buckets) {
        if (list.length < 2) continue;
        let vCount = 0, iCount = 0;
        const parts = [];
        for (const ch of list) {
          ch.updateMatrix();
          const g = ch.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
          const n = pos.count, idx = g.index;
          const m = idx ? idx.count : n;
          const nmat = new THREE.Matrix3().getNormalMatrix(ch.matrix);
          parts.push({ ch, g, pos, nor, uv, n, idx, m, nmat });
          vCount += n; iCount += m;
        }
        const P = new Float32Array(vCount * 3), N = new Float32Array(vCount * 3), U = new Float32Array(vCount * 2), I = new Uint32Array(iCount);
        const v = new THREE.Vector3(), nn = new THREE.Vector3();
        let vo = 0, io = 0;
        for (const pt of parts) {
          const mat4 = pt.ch.matrix;
          for (let k = 0; k < pt.n; k++) {
            v.fromBufferAttribute(pt.pos, k).applyMatrix4(mat4);
            P[(vo + k) * 3] = v.x; P[(vo + k) * 3 + 1] = v.y; P[(vo + k) * 3 + 2] = v.z;
            if (pt.nor) { nn.fromBufferAttribute(pt.nor, k).applyMatrix3(pt.nmat).normalize(); N[(vo + k) * 3] = nn.x; N[(vo + k) * 3 + 1] = nn.y; N[(vo + k) * 3 + 2] = nn.z; }
            if (pt.uv) { U[(vo + k) * 2] = pt.uv.getX(k); U[(vo + k) * 2 + 1] = pt.uv.getY(k); }
          }
          if (pt.idx) for (let k = 0; k < pt.m; k++) I[io + k] = pt.idx.getX(k) + vo;
          else for (let k = 0; k < pt.m; k++) I[io + k] = vo + k;
          vo += pt.n; io += pt.m;
        }
        const merged = new THREE.BufferGeometry();
        merged.setAttribute('position', new THREE.BufferAttribute(P, 3));
        merged.setAttribute('normal', new THREE.BufferAttribute(N, 3));
        merged.setAttribute('uv', new THREE.BufferAttribute(U, 2));
        merged.setIndex(new THREE.BufferAttribute(I, 1));
        merged.computeBoundingSphere();
        const mm = new THREE.Mesh(merged, material);
        mm.castShadow = mm.receiveShadow = true;
        parent.add(mm);
        for (const ch of list) { parent.remove(ch); ch.geometry.dispose(); }
      }
    }
  }
  // merging adds new meshes to the elbow after the sword; put the sword back last so the hand and weapon
  // code (which looks at the last child) always finds the sword, not a merged patch of sleeve
  right.elbow.remove(sword); right.elbow.add(sword);
  return { root, body, hips, torso, right, left, shield, tip, mid, legs, knees, robes };
}
function removeFighter(model) {
  scene.remove(model.root);
  model.root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
}
