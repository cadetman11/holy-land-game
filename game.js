'use strict';
if (!window.THREE) {
  document.getElementById('text').textContent = 'The 3D library did not load. Check your internet connection and reload.';
  throw new Error('three.js missing');
}


/* ---------- swordsmen ---------- */
// Pose numbers: sword shoulder, elbow, wrist, outward; shield shoulder, elbow; torso lean, twist; crouch.
const POSE = {
  guard:   { rs: -0.45, re: -0.8,  rw: 0.1,  ro: -0.15, ls: -0.35, le: -1.0,  lean: 0.06,  twist: 0,    crouch: 0.04 },
  windR:   { rs: -2.5,  re: -0.8,  rw: 0,    ro: -0.6,  ls: -0.6,  le: -0.9,  lean: -0.1,  twist: -0.6, crouch: 0.05 },
  cutR:    { rs: -0.85, re: -0.15, rw: 0.85, ro: 0.5,   ls: -0.1,  le: -0.8,  lean: 0.28,  twist: 0.55, crouch: 0.12 },
  windL:   { rs: -1.6,  re: -1.3,  rw: -0.2, ro: 0.9,   ls: -0.2,  le: -0.6,  lean: 0,     twist: 0.65, crouch: 0.07 },
  cutL:    { rs: -1.2,  re: -0.1,  rw: 0.9,  ro: -0.7,  ls: -0.5,  le: -1.0,  lean: 0.2,   twist: -0.5, crouch: 0.12 },
  windTop: { rs: -3.0,  re: -0.5,  rw: -0.1, ro: -0.1,  ls: -1.2,  le: -0.8,  lean: -0.22, twist: -0.15,crouch: 0 },
  cutTop:  { rs: -0.55, re: -0.05, rw: 0.95, ro: 0,     ls: 0.1,   le: -0.7,  lean: 0.45,  twist: 0.15, crouch: 0.18 },
  block:   { rs: -0.9,  re: -1.2,  rw: 0,    ro: 0.35,  ls: -1.15, le: -0.75, lean: 0.02,  twist: -0.15,crouch: 0.14 },
  stagger: { rs: -0.1,  re: -0.3,  rw: 0.4,  ro: -0.8,  ls: 0.3,   le: -0.4,  lean: -0.4,  twist: -0.35,crouch: 0.1 },
  dodge:   { rs: -0.3,  re: -0.9,  rw: 0.2,  ro: -0.3,  ls: -0.6,  le: -1.2,  lean: 0.35,  twist: 0,    crouch: 0.3 },
};
const SWINGS = [['windR', 'cutR'], ['windL', 'cutL'], ['windTop', 'cutTop']];

function applyPose(f, dt) {
  const target = f.target, rate = f.snap ? 1 : 1 - Math.exp(-f.ease * dt);
  for (const k in target) f.pose[k] += (target[k] - f.pose[k]) * rate;
  const p = f.pose, m = f.model;
  m.right.shoulder.rotation.set(p.rs, 0, p.ro);
  m.right.elbow.rotation.x = p.re;
  m.right.elbow.children[m.right.elbow.children.length - 1].rotation.x = p.rw;
  m.left.shoulder.rotation.set(p.ls, 0, 0.12);
  m.left.elbow.rotation.x = p.le;
  m.shield.rotation.x = -(p.ls + p.le);   // keep the shield facing forward
  m.torso.rotation.set(p.lean, p.twist, 0);
  m.hips.position.y = 0.9 - p.crouch;
  const stride = Math.sin(f.walk) * 0.55 * f.moving;
  m.legs[0].rotation.x = stride - p.crouch * 0.9;
  m.legs[1].rotation.x = -stride + p.crouch * 0.5;
  for (const leg of m.legs) leg.position.y = 0.9 - p.crouch * 0.35;
}

/* ---------- sound and sparks ---------- */
function tone(freq, dur, type, vol, slide = 1) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + dur);
}
const sfx = {
  swish: () => tone(420, 0.14, 'triangle', 0.08, 0.25),
  clang: () => { tone(1650, 0.3, 'square', 0.06, 0.92); tone(2480, 0.22, 'triangle', 0.08, 0.9); },
  parry: () => { tone(2100, 0.5, 'square', 0.08, 0.97); tone(3150, 0.45, 'triangle', 0.09, 0.95); },
  hit:   () => tone(150, 0.2, 'sawtooth', 0.22, 0.35),
};

const sparks = [];
function burst(pos, color, n) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(box(0.035, 0.035, 0.035), new THREE.MeshBasicMaterial({ color }));
    m.position.copy(pos);
    scene.add(m);
    sparks.push({ m, v: new THREE.Vector3(rand(-2.5, 2.5), rand(0.5, 3.5), rand(-2.5, 2.5)), t: rand(0.25, 0.55) });
  }
}

/* ---------- fighters and rules ---------- */
const FOES = [
  { name: 'Road Bandit', at: [-44, 12], yaw: -Math.PI / 2, where: 'on David Street', hp: 70, dmg: 14, wind: 0.75, pause: [1.0, 2.0], guard: 0.15, combo: 1, speed: 2.2,
    look: { tunic: 0x6f6a45, armor: 0x5a4a32, trousers: 0x4b4032, head: 'hood', cloth: 0x4f4a30, beard: 0x2a1c10, shield: 0x7a5230, shieldSize: 0.24 } },
  { name: 'Desert Raider', at: [-14, -56], yaw: 0, where: 'on the Cardo, north of the market', hp: 100, dmg: 17, wind: 0.58, pause: [0.7, 1.6], guard: 0.35, combo: 2, speed: 2.8,
    look: { tunic: 0x27384f, armor: 0x1c2738, trousers: 0x2a2a30, head: 'turban', cloth: 0xd9d0bc, beard: 0x17100a, shield: 0x8a6a3a, shieldSize: 0.26 } },
  { name: 'The Knight of the Black Tower', at: [11, 12], yaw: -Math.PI / 2, where: 'at the far end of David Street', hp: 130, dmg: 22, wind: 0.5, pause: [0.5, 1.2], guard: 0.55, combo: 3, speed: 2.6,
    look: { tunic: 0x232124, armor: 0x777d84, trousers: 0x55595f, head: 'helm', cloth: 0x232124, beard: 0x4a3420, shield: 0x2a2628, shieldSize: 0.3, cape: 0x232124, shieldShape: 'kite', sword: 'broad' } },
];

function newFighter(look, hp, x, z) {
  const model = makeFighter(look);
  model.root.position.set(x, 0, z);
  return { model, hp, maxHp: hp, stam: 100, state: 'idle', t: 0, swing: 0, combo: 0, queued: false,
    blockAge: 9, walk: 0, moving: 0, pose: { ...POSE.guard }, target: POSE.guard, ease: 14, snap: false };
}

const START = [-99, 12.5], EAST = Math.PI / 2;
function newPlayer() {
  const p = newFighter(heroLook(), 100, START[0], START[1]);
  $('youName').textContent = heroTitle();
  p.model.root.rotation.y = EAST;
  return p;
}
let player = newPlayer(), foe, foeIndex = 0;
let running = false, over = false, shake = 0, aiWait = 1.5, strafe = 1;
let duel = false, yaw = EAST, mapOpen = 0;   // 0 closed, 1 the city, 2 the country around it
let storyDone = false;

function spawnFoe(i) {
  if (foe) scene.remove(foe.model.root);
  foeIndex = i;
  const d = FOES[i];
  foe = newFighter(d.look, d.hp, d.at[0], d.at[1]);
  foe.data = d;
  foe.model.root.rotation.y = d.yaw;
  foe.model.root.scale.setScalar(1 + i * 0.05);
  $('foeName').textContent = d.name;
  duel = false;
  aiWait = 1.5;
}
spawnFoe(0);

let msgTimer = 0;
function say(text, secs = 1.2) {
  $('msg').textContent = text;
  $('msg').style.opacity = 1;
  msgTimer = secs;
}
function set(f, state) { f.state = state; f.t = 0; }

const dirTo = (a, b) => new THREE.Vector3().subVectors(b.model.root.position, a.model.root.position).setY(0).normalize();
const gap = (a, b) => a.model.root.position.distanceTo(b.model.root.position);
function facing(a, b) {
  const y = a.model.root.rotation.y;
  return dirTo(a, b).dot(new THREE.Vector3(Math.sin(y), 0, Math.cos(y)));
}

function attack(f, swing) {
  if (f === player) {
    if (f.stam < 16) return;
    f.stam -= 16;
  }
  f.swing = swing;
  set(f, 'wind');
}
function windTime(f) {
  if (f === player) return f.swing === 2 ? 0.26 : 0.15;
  return f.data.wind * (f.swing === 2 ? 1.2 : 1) * (f.combo ? 0.65 : 1);
}

function resolveHit(a, d) {
  if (a === player && d.data?.pvp) return Net.swing(a.swing);
  if (d.state === 'dead' || gap(a, d) > 2.15 || facing(a, d) < 0.45) return;
  if (d.state === 'dodge' && d.t < 0.3) return;
  const at = d.model.root.position.clone().lerp(a.model.root.position, 0.3);
  at.y = d.model.root.position.y + 1.35;
  if (d.state === 'block' && facing(d, a) > 0.3) {
    if (d === player && d.blockAge < 0.22) {
      set(a, 'stagger'); a.stun = 1.2; a.combo = 0;
      burst(at, 0xfff3b0, 26); sfx.parry(); shake = 0.12; say('Parry!', 0.8);
      return;
    }
    burst(at, 0xffd070, 10); sfx.clang(); shake = 0.05;
    if (d === player) {
      d.stam -= (a.swing === 2 ? 40 : 26) * (Shop.has('shield') && !a.data.pvp ? 0.55 : 1);
      if (d.stam <= 0) { d.stam = 0; set(d, 'stagger'); d.stun = 0.9; say('Guard broken', 0.9); }
    } else if (a.swing === 2) {          // an overhead cut breaks an enemy's guard
      set(d, 'stagger'); d.stun = 0.7;
    }
    return;
  }
  const dmg = a === player ? [13, 15, 24][a.swing] * (Shop.has('sword') ? 1.35 : 1)
    : a.data.dmg * (a.swing === 2 ? 1.35 : 1) * (Shop.has('mail') && !a.data.pvp ? 0.67 : 1);
  d.hp = Math.max(0, d.hp - dmg);
  burst(at, 0xb3261c, 12); sfx.hit(); shake = d === player ? 0.2 : 0.09;
  d.model.root.position.addScaledVector(dirTo(a, d), 0.25);
  d.combo = 0; d.queued = false;
  if (d.hp <= 0) return die(d);
  if (d === player || d.state !== 'strike') { set(d, 'stagger'); d.stun = a.swing === 2 ? 0.55 : 0.3; }
}

function die(f) {
  if (f === player && foe.data.pvp) return Net.lost();
  set(f, 'dead');
  if (f === player) return end('You have fallen', 'The road claims another guard.', 'Fight again');
  if (f.data.quest) { say(f.data.name + ' is defeated', 1.5); duel = false; f.next = 1.6; return; }
  const loot = [20, 35, 60][foeIndex];
  Quests.earn(loot);
  if (foeIndex === FOES.length - 1) {
    storyDone = true;
    f.next = Infinity;
    return end('The city is safe', 'Your caravan can trade in Jerusalem in peace. There are still people who could use your help.', 'Keep exploring');
  }
  say(`${FOES[foeIndex].name} is defeated  +${loot} silver`, 2.4);
  duel = false;
  f.next = 2.4;
}
function end(title, text, label) {
  over = true;
  setTimeout(() => {
    $('title').textContent = title;
    $('text').textContent = text;
    $('go').textContent = label;
    $('change').style.display = '';
    $('panel').style.display = 'flex';
    running = false;
  }, 1600);
}

/* ---------- input ---------- */
const keys = {};
let wantAttack = false, mouseBlock = false, wantDodge = false;
addEventListener('keydown', e => {
  if (creating || e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'KeyJ') wantAttack = true;
  if (e.code === 'KeyV' && running && player.state !== 'dead' && Quests.owns('mask')) wearMask(!choice.mask);
  if (e.code === 'KeyM') mapOpen = (mapOpen + 1) % 3;
  if (e.code === 'Space') { wantDodge = true; e.preventDefault(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseBlock = false; });
let dragging = false;
addEventListener('mousemove', e => { if (dragging && !duel) yaw -= e.movementX * 0.006; });
addEventListener('mouseup', () => { dragging = false; });
renderer.domElement.addEventListener('mousedown', e => {
  if (!duel) dragging = true;
  if (e.button === 0) wantAttack = true;
  if (e.button === 2) mouseBlock = true;
});
addEventListener('mouseup', e => { if (e.button === 2) mouseBlock = false; });
addEventListener('contextmenu', e => e.preventDefault());

function wearMask(on) {   // swap the face without losing your place
  choice.mask = on;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(choice)); } catch (e) { /* private window */ }
  const old = player.model;
  player.model = makeFighter(heroLook());
  player.model.root.position.copy(old.root.position);
  player.model.root.rotation.copy(old.root.rotation);
  removeFighter(old);
  Shop.reseat();
}
function startGame() {
  Net.endDuel();
  Sound.start();
  removeFighter(player.model);
  Quests.close();
  if (over) {
    Quests.restart();
    storyDone = false;
    spawnFoe(0);
    over = false;
  }
  player = newPlayer();
  Shop.reset();
  yaw = EAST;
  duel = false;
  $('panel').style.display = 'none';
  wantAttack = wantDodge = false;
  running = true;
  say('Jerusalem', 2);
}
let created = false;
function keepExploring() {
  over = false;
  running = true;
  foe.model.root.visible = false;
  $('panel').style.display = 'none';
}
$('go').addEventListener('click', () => {
  $('go').blur();
  if (!created) openCreator();
  else if (storyDone && player.state !== 'dead') keepExploring();
  else startGame();
});
$('change').addEventListener('click', () => { $('change').blur(); openCreator(); });
$('enter').addEventListener('click', () => { $('enter').blur(); closeCreator(); created = true; startGame(); });

/* ---------- per-fighter update ---------- */
function move(f, dir, speed, dt) {
  if (dir.lengthSq() === 0) return;
  f.model.root.position.addScaledVector(dir.normalize(), speed * dt);
  f.walk += dt * speed * 3.6;
  f.moving = 1;
}

function animate(f, dt) {
  f.t += dt;
  f.snap = false;
  f.ease = 14;
  const [wind, cut] = SWINGS[f.swing];
  if (f.state === 'wind') {
    f.target = POSE[wind];
    f.ease = f === player ? 22 : 9;
    if (f.t >= windTime(f)) { set(f, 'strike'); f.from = { ...f.pose }; f.landed = false; sfx.swish(); }
  } else if (f.state === 'strike') {
    const k = clamp(f.t / 0.13, 0, 1), s = k * k * (3 - 2 * k);
    const to = POSE[cut];
    f.target = {};
    for (const key in to) f.target[key] = f.from[key] + (to[key] - f.from[key]) * s;
    f.snap = true;
    const other = f === player ? foe : player;
    if (k < 1) move(f, gap(f, other) > 1.35 ? dirTo(f, other) : new THREE.Vector3(), 2.6, dt);
    if (!f.landed && k >= 0.6) { f.landed = true; resolveHit(f, other); }
    if (f.state === 'strike' && f.t >= 0.17) set(f, 'recover');
  } else if (f.state === 'recover') {
    f.target = POSE[cut];
    const limit = f === player ? (f.swing === 2 ? 0.42 : 0.2) : (f.combo > 0 ? 0.1 : 0.45);
    if (f.t >= limit) {
      if (f === player && f.queued && f.swing < 2 && f.stam >= 16) { f.queued = false; attack(f, f.swing + 1); }
      else if (f !== player && f.combo > 0) { f.combo--; attack(f, (f.swing + 1) % 3); }
      else { f.queued = false; set(f, 'idle'); }
    }
  } else if (f.state === 'stagger') {
    f.target = POSE.stagger;
    if (f.t >= f.stun) set(f, 'idle');
  } else if (f.state === 'block') {
    f.target = POSE.block;
    f.ease = 30;
  } else if (f.state === 'dodge') {
    f.target = POSE.dodge;
    f.ease = 20;
    if (f.t < 0.28) f.model.root.position.addScaledVector(f.dodgeDir, 8.5 * dt);
    if (f.t >= 0.4) set(f, 'idle');
  } else {
    f.target = POSE.guard;
  }
}

function updatePlayer(dt) {
  const p = player;
  let fwd;
  if (duel) fwd = dirTo(p, foe);
  else {
    yaw += ((keys.KeyQ || keys.ArrowLeft ? 1 : 0) - (keys.KeyE || keys.ArrowRight ? 1 : 0)) * 2.2 * dt;
    fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  }
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const dir = new THREE.Vector3();
  if (keys.KeyW || keys.ArrowUp) dir.add(fwd);
  if (keys.KeyS || keys.ArrowDown) dir.sub(fwd);
  if (keys.KeyD || (duel && keys.ArrowRight)) dir.add(right);
  if (keys.KeyA || (duel && keys.ArrowLeft)) dir.sub(right);
  p.heading = dir.lengthSq() ? dir.clone().normalize() : null;
  const blocking = keys.KeyK || mouseBlock;
  p.blockAge += dt;

  if (p.state === 'dead') return;
  if (Shop.mounted) {   // no sword work from the saddle
    const gallop = keys.ShiftLeft || keys.ShiftRight;
    set(p, 'idle');
    move(p, dir, gallop ? 15 : 7.5, dt);
    p.stam = Math.min(100, p.stam + 30 * dt);
    return;
  }
  const free = p.state === 'idle' || p.state === 'block';
  if (wantDodge && (free || p.state === 'recover') && p.stam >= 22) {
    p.stam -= 22;
    p.dodgeDir = dir.lengthSq() ? dir.clone().normalize() : fwd.clone().negate();
    p.queued = false;
    set(p, 'dodge');
  } else if (wantAttack) {
    if (free) attack(p, 0);
    else if (p.state === 'wind' || p.state === 'strike' || p.state === 'recover') p.queued = true;
  }
  if (p.state === 'idle' && blocking) { set(p, 'block'); p.blockAge = 0; }
  if (p.state === 'block' && !blocking) set(p, 'idle');

  const run = !duel && (keys.ShiftLeft || keys.ShiftRight);
  if (p.state === 'idle') move(p, dir, duel ? 3.4 : run ? 9 : 4.8, dt);
  else if (p.state === 'block') move(p, dir, 1.4, dt);
  if (p.state === 'idle' || p.state === 'dodge') p.stam = Math.min(100, p.stam + 30 * dt);
  if (p.state === 'block') p.stam = Math.min(100, p.stam + 8 * dt);
}

function updateFoe(dt) {
  const f = foe, d = f.data;
  if (d.pvp) return Net.watchDuel();
  if (f.state === 'dead') {
    f.next -= dt;
    if (f.next <= 0 && !over) {
      if (d.quest) return Quests.foeDown();
      spawnFoe(foeIndex + 1);
      player.hp = Math.min(player.maxHp, player.hp + 45);
      say(foe.data.name, 2);
    }
    return;
  }
  if (player.state === 'dead') return;
  const dist = gap(f, player), to = dirTo(f, player);
  if (!duel) {
    f.hp = f.maxHp;
    const home = new THREE.Vector3(d.at[0], 0, d.at[1]).sub(f.model.root.position);
    if (dist < 9 && clearBetween(f, player)) { duel = true; aiWait = 1.2; say(d.name, 1.6); }
    else if (home.length() > 0.3 && f.state === 'idle') move(f, home, d.speed, dt);
    return;
  }
  if (dist > 20) { duel = false; say('You got away', 1.2); return; }

  if (f.state === 'block' && f.t > 0.55) set(f, 'idle');
  if (f.state !== 'idle') return;

  // react to the player's swing by raising the shield
  if (player.state === 'wind' && player.t < dt * 1.5 && dist < 2.4 && Math.random() < d.guard) return set(f, 'block');

  aiWait -= dt;
  if (dist > 1.75) move(f, to, d.speed, dt);
  else if (dist < 1.05) move(f, to.negate(), d.speed * 0.7, dt);
  else {
    if (Math.random() < dt * 0.6) strafe = -strafe;
    move(f, new THREE.Vector3(to.z * strafe, 0, -to.x * strafe), d.speed * 0.35, dt);
  }
  if (aiWait <= 0 && dist < 1.95) {
    f.combo = Math.floor(rand(0, d.combo));
    attack(f, Math.floor(rand(0, 3)));
    aiWait = rand(d.pause[0], d.pause[1]);
  }
}

function keepApart() {
  const a = player.model.root.position, b = foe.model.root.position;
  if (foe.state !== 'dead' && player.state !== 'dead') {
    const d = new THREE.Vector3().subVectors(a, b).setY(0), len = d.length();
    if (len < 0.85 && len > 0.001) { d.multiplyScalar((0.85 - len) / len / 2); a.add(d); b.sub(d); }
  }
  pushOut(a, 0.36);
  pushOut(b, 0.36);
  for (const p of [a, b]) { p.x = clamp(p.x, -215, 215); p.z = clamp(p.z, -215, 215); p.y = height(p.x, p.z); }
}
function clearBetween(f, g) {
  const a = f.model.root.position, b = g.model.root.position, p = new THREE.Vector3();
  for (let i = 1; i < 16; i++) if (insideSolid(p.copy(a).lerp(b, i / 16).setY(a.y + 1.4), 0)) return false;
  return true;
}

function face(f, other, dt) {
  if (f.state === 'dead' || f.state === 'strike') return;
  let d;
  if (duel) d = dirTo(f, other);
  else if (f === player) d = f.heading;
  else d = gap(f, other) < 14 ? dirTo(f, other) : new THREE.Vector3(Math.sin(f.data.yaw), 0, Math.cos(f.data.yaw));
  if (!d) return;
  const want = Math.atan2(d.x, d.z);
  let diff = want - f.model.root.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const turn = f === player ? 14 : f.state === 'wind' ? 3 : 8;
  f.model.root.rotation.y += diff * Math.min(1, turn * dt);
}

/* ---------- the streak a blade leaves ---------- */
const TRAIL = 12;
function makeTrail() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3));
  const idx = [];
  for (let i = 0; i < TRAIL - 1; i++) { const v = i * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  m.frustumCulled = false;
  scene.add(m);
  return { mesh: m, points: [] };
}
const trails = [makeTrail(), makeTrail()];
function updateTrail(tr, f) {
  const live = f.state === 'strike' || (f.state === 'recover' && f.t < 0.05);
  if (live) {
    f.model.root.updateMatrixWorld(true);
    tr.points.unshift([f.model.tip.getWorldPosition(new THREE.Vector3()), f.model.mid.getWorldPosition(new THREE.Vector3())]);
    if (tr.points.length > TRAIL) tr.points.pop();
  } else tr.points.pop();
  const pos = tr.mesh.geometry.attributes.position, col = tr.mesh.geometry.attributes.color;
  for (let i = 0; i < TRAIL; i++) {
    const p = tr.points[Math.min(i, tr.points.length - 1)];
    const a = tr.points.length ? 0.32 * (1 - i / TRAIL) : 0;
    for (let j = 0; j < 2; j++) {
      if (p) pos.setXYZ(i * 2 + j, p[j].x, p[j].y, p[j].z);
      col.setXYZ(i * 2 + j, a, a * 0.9, a * 0.7);
    }
  }
  pos.needsUpdate = col.needsUpdate = true;
  tr.mesh.visible = tr.points.length > 1;
}

/* ---------- map and place names ---------- */
const mini = $('mini'), full = $('map');
function marker(g, x, y, size, heading) {
  g.save(); g.translate(x, y); g.rotate(Math.PI - heading);
  g.fillStyle = '#1f5fbf'; g.strokeStyle = '#fff'; g.lineWidth = size / 5;
  g.beginPath(); g.moveTo(0, -size); g.lineTo(size * 0.7, size * 0.8); g.lineTo(0, size * 0.4); g.lineTo(-size * 0.7, size * 0.8); g.closePath();
  g.stroke(); g.fill(); g.restore();
}
function dot(g, x, y, r) {
  g.fillStyle = '#c22a1a'; g.strokeStyle = '#fff'; g.lineWidth = r / 3;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fill();
}
function friend(g, x, y, r) {
  g.fillStyle = '#2f8f4a'; g.strokeStyle = '#fff'; g.lineWidth = r / 3;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fill();
}
function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fillStyle = '#ffc83a'; g.strokeStyle = '#3a2410'; g.lineWidth = r / 5;
  g.fill(); g.stroke();
}
const VIEWS = {   // left, top, size in world units, and the names to show
  1: { x: -112, z: -106, size: 208, title: 'Jerusalem', names: ["David's Gate", 'Tower of David', 'Church of the Holy Sepulchre', "Patriarch's Pool", 'Triple Market', 'Dome of the Rock', 'Al-Aqsa Mosque', 'Golden Gate', "St Stephen's Gate", 'Jehoshaphat Gate', 'Zion Gate'] },
  2: { x: -220, z: -220, size: 440, title: 'Around Jerusalem', names: ['Mamilla Pool', 'Caravanserai', "St Stephen's Church", 'Gethsemane', 'Tomb of the Virgin', 'Mount of Olives', "Absalom's Pillar", 'Pool of Siloam', 'Mount Zion'] },
};
const NUDGE = {
  "David's Gate": [62, -22], 'Golden Gate': [-42, 40], 'Dome of the Rock': [-10, -62], 'Triple Market': [62, 26], 'Church of the Holy Sepulchre': [-6, -14], "Patriarch's Pool": [0, 30], "St Stephen's Gate": [0, 34], 'Jehoshaphat Gate': [-62, -26], 'Zion Gate': [0, -18],
  'Tomb of the Virgin': [26, -16], 'Gethsemane': [8, 30], 'Mount of Olives': [-6, -34], "Absalom's Pillar": [34, 24],
};
function label(m, text, x, y, size = 19) {
  m.font = `bold ${size}px Palatino, Georgia, serif`;
  const half = m.measureText(text).width / 2 + 6;
  x = clamp(x, half, full.width - half);
  m.textAlign = 'center';
  m.lineWidth = 5;
  m.strokeStyle = 'rgba(250,240,215,.92)';
  m.fillStyle = '#3a2410';
  m.strokeText(text, x, y);
  m.fillText(text, x, y);
}
function drawMaps() {
  const p = player.model.root.position, f = foe.model.root.position, heading = player.model.root.rotation.y;
  const [px, py] = toMap(p.x, p.z), [fx, fy] = toMap(f.x, f.z);
  const g = mini.getContext('2d'), view = 70 * MAP.scale, s = mini.width / view;
  g.fillStyle = '#c9ae80';
  g.fillRect(0, 0, mini.width, mini.height);
  g.drawImage(mapImage, -(px - view / 2) * s, -(py - view / 2) * s, mapImage.width * s, mapImage.height * s);
  if (foe.state !== 'dead') {
    const dx = (fx - px) * s, dy = (fy - py) * s, far = Math.hypot(dx, dy), max = mini.width / 2 - 12;
    const k = far > max ? max / far : 1;   // pin to the rim when out of view
    dot(g, mini.width / 2 + dx * k, mini.height / 2 + dy * k, 7);
  }
  for (const [tx, tz] of Quests.targets()) {
    const [qx, qy] = toMap(tx, tz), dx = (qx - px) * s, dy = (qy - py) * s, far = Math.hypot(dx, dy), max = mini.width / 2 - 12;
    const k = far > max ? max / far : 1;
    star(g, mini.width / 2 + dx * k, mini.height / 2 + dy * k, 10);
  }
  for (const at of Net.positions()) {
    const [ox, oy] = toMap(at.x, at.z), dx = (ox - px) * s, dy = (oy - py) * s, far = Math.hypot(dx, dy), max = mini.width / 2 - 12;
    const k = far > max ? max / far : 1;
    friend(g, mini.width / 2 + dx * k, mini.height / 2 + dy * k, 7);
  }
  marker(g, mini.width / 2, mini.height / 2, 11, heading);

  full.style.display = mapOpen ? 'block' : 'none';
  mini.style.visibility = $('msg').style.visibility = mapOpen ? 'hidden' : 'visible';
  if (!mapOpen) return;
  const v = VIEWS[mapOpen], m = full.getContext('2d'), k = full.width / v.size;
  const on = (x, z) => [(x - v.x) * k, (z - v.z) * k];
  const [sx, sy] = toMap(v.x, v.z);
  m.drawImage(mapImage, sx, sy, v.size * MAP.scale, v.size * MAP.scale, 0, 0, full.width, full.height);
  for (const l of LANDMARKS) {
    if (!v.names.includes(l.name)) continue;
    const [x, y] = on(...l.at), [ox, oy] = NUDGE[l.name] || [0, 0];
    label(m, l.name, x + ox, y + oy);
  }
  if (mapOpen === 2) label(m, 'JERUSALEM', ...on(-4, -4), 30);
  if (foe.state !== 'dead') dot(m, ...on(f.x, f.z), 11);
  for (const at of Quests.offers()) label(m, '!', ...on(...at).map((v, i) => v + (i ? -14 : 0)), 34);
  for (const at of Quests.targets()) star(m, ...on(...at), 17);
  if (mapOpen === 1) label(m, 'Horse dealer', ...on(PEOPLE.dealer.at[0] + 4, PEOPLE.dealer.at[1] + 7), 17);
  if (Shop.has('horse') && !Shop.mounted) label(m, 'Horse', ...on(Shop.horse.root.position.x, Shop.horse.root.position.z), 17);
  for (const at of Net.positions()) friend(m, ...on(at.x, at.z), 12);
  marker(m, ...on(p.x, p.z), 18, heading);
  label(m, v.title, full.width / 2, full.height - 20, 28);
  label(m, mapOpen === 1 ? 'M: surroundings' : 'M: close', 100, 34, 20);
  label(m, 'N', 990, 50, 30);
  m.fillStyle = '#3a2410';
  m.beginPath(); m.moveTo(990, 62); m.lineTo(1000, 92); m.lineTo(980, 92); m.fill();
}

let placeNow = null, placeTimer = 0;
function updatePlace(dt) {
  const p = player.model.root.position;
  let best = null, bd = 1;
  for (const l of LANDMARKS) {
    const d = Math.hypot(p.x - l.at[0], p.z - l.at[1]) / l.r;
    if (d < bd) { bd = d; best = l; }
  }
  if (best && best !== placeNow && !duel) {
    placeNow = best;
    $('place').innerHTML = '<b></b><span></span>';
    $('place').firstChild.textContent = best.name;
    $('place').lastChild.textContent = best.note;
    placeTimer = 5;
  }
  placeTimer -= dt;
  $('place').style.opacity = placeTimer > 0 && !duel ? 1 : 0;
}

/* ---------- loop ---------- */
const camPos = new THREE.Vector3(START[0] - 6, 4, START[1]), camLook = new THREE.Vector3(START[0], 1.5, START[1]);
function step(dt) {
  if (creating) { Sound.update(dt); Net.update(dt); return creatorFrame(dt); }
  if (msgTimer > 0 && (msgTimer -= dt) <= 0) $('msg').style.opacity = 0;

  if (running && !mapOpen && !Quests.talking) {
    player.moving = 0; foe.moving = 0;
    updatePlayer(dt);
    updateFoe(dt);
    animate(player, dt);
    if (!foe.data.pvp) animate(foe, dt);
    face(player, foe, dt);
    if (!foe.data.pvp) face(foe, player, dt);
    keepApart();
    updatePlace(dt);
    Quests.update(dt);
    wantAttack = wantDodge = false;
  }
  if (!mapOpen) {
    const fight = duel && player.state !== 'dead' && foe.state !== 'dead'
      ? player.model.root.position.clone().lerp(foe.model.root.position, 0.5) : null;
    updateCrowd(dt, player.model.root.position, fight);
    const p = player.model.root.position;
    pushOut(p, 0.36);
    p.y = height(p.x, p.z);
  }
  for (const f of foe.data.pvp ? [player] : [player, foe]) {
    applyPose(f, dt);
    const b = f.model.body;
    if (f.state === 'dead') {
      const k = Math.min(1, f.t / 0.7);
      b.rotation.x = -1.5 * k * k;
      b.position.y = 0.2 * k * k;
    }
  }
  updateTrail(trails[0], player);
  updateTrail(trails[1], foe);

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.t -= dt; s.v.y -= 9 * dt;
    s.m.position.addScaledVector(s.v, dt);
    if (s.t <= 0) { scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); sparks.splice(i, 1); }
  }

  const a = player.model.root.position, b = foe.model.root.position;
  let want, look;
  const tall = camera.aspect < 1;
  if (duel) {
    const fwd = new THREE.Vector3().subVectors(b, a).setY(0).normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    want = a.clone().addScaledVector(fwd, tall ? -5.8 : -3.9).addScaledVector(right, 1.5).setY(a.y + 2.8);
    look = a.clone().lerp(b, 0.55).setY(a.y + 1.15);
    yaw = Math.atan2(fwd.x, fwd.z);
  } else {
    if (player.heading && !dragging) {      // the camera swings round behind you as you walk
      const h = Math.atan2(player.heading.x, player.heading.z), diff = Math.atan2(Math.sin(h - yaw), Math.cos(h - yaw));
      if (Math.abs(diff) < 2.2) yaw += diff * Math.min(1, 0.9 * dt);
    }
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    want = a.clone().addScaledVector(fwd, tall ? -7.5 : -5.6).setY(a.y + 3.4);
    want.y = Math.max(want.y, height(want.x, want.z) + 1.6);
    look = a.clone().addScaledVector(fwd, 3);
    look.y = height(look.x, look.z) * 0.5 + a.y * 0.5 + 1.7;
  }
  // never let a wall get between you and the camera
  const head = a.clone().setY(a.y + 1.7), probe = new THREE.Vector3();
  let reach = 1;
  for (let i = 1; i <= 20; i++) {
    if (insideSolid(probe.copy(head).lerp(want, i / 20), 0.35)) { reach = Math.max(0.2, (i - 1) / 20); break; }
  }
  if (reach < 1) { want.lerpVectors(head, want, reach); want.y += (1 - reach) * 1.2; }
  const k = 1 - Math.exp(-(reach < 1 ? 14 : 6) * dt);
  camPos.lerp(want, k);
  camLook.lerp(look, k);
  camera.position.copy(camPos);
  if (shake > 0.005) {
    camera.position.x += rand(-shake, shake);
    camera.position.y += rand(-shake, shake);
    shake *= Math.exp(-12 * dt);
  }
  camera.lookAt(camLook);
  if (Shop.mounted) camera.position.y += 0.7;
  followSun(a);

  $('youHp').style.width = 100 * player.hp / player.maxHp + '%';
  $('youSt').style.width = player.stam + '%';
  $('foeHp').style.width = 100 * foe.hp / foe.maxHp + '%';
  $('foeHud').style.display = duel ? 'block' : 'none';
  if (!mapOpen && !Quests.talking) Shop.update(dt);
  Quests.draw(dt);
  Sound.update(dt);
  Net.update(dt);
  drawMaps();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  step(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
