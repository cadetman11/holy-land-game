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
  // ease in and out of walking, lengthen into a run, and breathe when standing
  const seated = f === player ? Shop.mounted : !!f.mounted;
  const going = seated ? 0 : f.moving || 0;
  f.gait = (f.gait || 0) + (going - (f.gait || 0)) * Math.min(1, 9 * dt);
  f.running = (f.running || 0) + ((going && f.pacing > 6 ? 1 : 0) - (f.running || 0)) * Math.min(1, 6 * dt);
  f.clock = (f.clock || 0) + dt;
  const gait = f.gait, run = f.running * gait, still = 1 - gait, sway = Math.sin(f.walk), swing = Math.cos(f.walk);
  // walking, the hips are highest as one leg passes the other; running, they are highest in the leap between
  const rise = (Math.abs(swing) * 0.04 * (1 - f.running) + Math.abs(sway) * 0.085 * f.running) * gait;
  const breath = Math.sin(f.clock * 1.9) * still;
  m.torso.rotation.set(p.lean + 0.06 * gait + 0.24 * run + breath * 0.012, p.twist + sway * (0.1 * gait + 0.09 * run), -swing * 0.025 * gait);
  m.hips.position.y = 0.9 - p.crouch + rise;
  m.hips.rotation.y = -sway * (0.06 * gait + 0.05 * run);
  m.left.shoulder.rotation.x = p.ls + sway * (0.24 * gait + 0.5 * run) - breath * 0.02;
  m.right.shoulder.rotation.x = p.rs - sway * (0.2 * gait + 0.55 * run) + breath * 0.02;
  m.left.elbow.rotation.x = p.le - run * 0.45;
  m.right.elbow.rotation.x = p.re - Math.max(0, sway) * 0.2 * gait - run * 0.55;
  const stride = sway * (0.55 * gait + 0.37 * run), forward = Math.max(0, -swing), planted = Math.max(0, swing);
  const bend0 = forward * (1.05 * gait + 0.95 * run) + planted * 0.3 * run;   // a knee folds as its foot swings forward
  const bend1 = planted * (1.05 * gait + 0.95 * run) + forward * 0.3 * run;
  m.legs[0].rotation.x = stride - 0.12 * run - p.crouch * 0.9;
  m.legs[1].rotation.x = -stride - 0.12 * run + p.crouch * 0.5;
  m.knees[0].rotation.x = bend0 + p.crouch * 1.7;
  m.knees[1].rotation.x = bend1 + p.crouch * 0.9;
  for (const leg of m.legs) leg.position.y = 0.9 - p.crouch * 0.3 + rise;
  const legs = [0, 1].map(i => [m.legs[i].rotation.x, m.knees[i].rotation.x]);
  const none = [[0, 0], [0, 0]];
  if (HD) for (const r of m.robes) flutter(r.mesh, r.free ? none : legs, gait, f.walk, gait * r.trail * (1 + 0.9 * f.running), 0.01);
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
function newFighter(look, hp, x, z) {
  const model = makeFighter(look);
  model.root.position.set(x, 0, z);
  return { model, hp, maxHp: hp, stam: 100, state: 'idle', t: 0, swing: 0, combo: 0, queued: false,
    blockAge: 9, walk: 0, moving: 0, pose: { ...POSE.guard }, target: POSE.guard, ease: 14, snap: false };
}

const START = [-184, 12.5], EAST = Math.PI / 2;
function newPlayer() {
  const home = Homes.spawn(), [x, z] = home ? home.step : START, facing = home ? home.yaw : EAST;
  const p = newFighter(heroLook(), 100, x, z);
  $('youName').textContent = heroTitle();
  p.model.root.rotation.y = facing;
  return p;
}
let player = newPlayer(), foe;
let running = false, over = false, shake = 0;
let duel = false, yaw = EAST, mapOpen = 0;   // 0 closed, 1 the city, 2 the country around it, 3 the Kingdom, 4 with Egypt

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
  if (f === player) return (f.swing === 2 ? 0.26 : 0.15) * Gear.speed();
  return f.data.wind * (f.swing === 2 ? 1.2 : 1) * (f.combo ? 0.65 : 1);
}
function fall(f) {   // topple backwards
  const k = Math.min(1, f.t / 0.7);
  f.model.body.rotation.x = -1.5 * k * k;
  f.model.body.position.y = 0.2 * k * k;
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
let guardUntil = 0, swipedAt = 0, zoom = 1, tilt = 0;
let camSpeed = 1;
try { camSpeed = clamp(+localStorage.getItem('holy-land-camera') || 1, 0.4, 2); } catch (e) { /* private window */ }
addEventListener('keydown', e => {
  if (creating || e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'KeyJ' && !Arms.press()) wantAttack = true;
  if (e.code === 'Tab' && running) { e.preventDefault(); Battle.nextTarget(); }
  if (e.code === 'KeyV' && running && player.state !== 'dead' && Quests.owns('mask')) wearMask(!choice.mask);
  if (e.code === 'KeyM' && !Homes.inside) mapOpen = (mapOpen + 1) % 5;
  if (e.code === 'Space') { wantDodge = true; e.preventDefault(); }
  if (e.code === 'KeyL' && running) toggleLock();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseBlock = false; });
/* Mouse and touchpad. Dragging looks around and a click that stays put slashes, so turning the camera never
   swings your sword. Two fingers look around, a pinch zooms, and a two-finger tap raises your guard for a moment. */
let dragging = false, press = null, guardAt = 0;
const look = (turn, lift) => { yaw += turn * camSpeed; tilt = clamp(tilt + lift * camSpeed, -1.8, 3.5); };
/* Mouse lock: the pointer is hidden and caught, and moving the mouse looks around without holding a button.
   It lets go whenever a window or the map opens, and a click on the game catches it again. */
let lockOn = false;
const locked = () => document.pointerLockElement === renderer.domElement;
const lockFree = () => running && !creating && !mapOpen && !Quests.talking && player.state !== 'dead' &&
  $('online').style.display !== 'block' && $('invite').style.display !== 'block';
function catchMouse() {
  if (!lockFree() || locked()) return;
  try { renderer.domElement.requestPointerLock()?.catch(() => {}); } catch (e) { /* the browser said no; the next click tries again */ }
}
function toggleLock() {
  lockOn = !lockOn;
  if (lockOn) catchMouse();
  else if (locked()) document.exitPointerLock();
  say(lockOn ? 'Mouse lock on  (L turns it off, Esc frees the mouse)' : 'Mouse lock off', 2.2);
}
setInterval(() => { if (locked() && !lockFree()) document.exitPointerLock(); }, 100);
addEventListener('mousemove', e => {
  if (locked()) {
    if (!duel) look(-clamp(e.movementX, -120, 120) * 0.003, clamp(e.movementY, -120, 120) * 0.006);
    return;
  }
  if (!dragging || duel) return;
  if (press && (press.moved += Math.abs(e.movementX) + Math.abs(e.movementY)) <= 6) return;
  look(-e.movementX * 0.006, e.movementY * 0.012);
});
addEventListener('mouseup', e => {
  if (e.button === 0) {
    if (press && press.moved <= 6) wantAttack = true;
    press = null;
    dragging = false;
  }
  if (mouseBlock && (e.button === 2 || e.button === 0)) {
    mouseBlock = false;
    if (performance.now() - guardAt < 250) guardUntil = performance.now() + 900;
  }
});
renderer.domElement.addEventListener('mousedown', e => {
  if (e.button === 2 || (e.button === 0 && e.ctrlKey)) { mouseBlock = true; guardAt = performance.now(); return; }
  if (e.button !== 0) return;
  if (lockOn && !locked()) { catchMouse(); return; }   // this click only takes hold of the mouse
  if (Arms.press()) return;   // the bow is drawn while you hold the button
  if (duel || locked()) { wantAttack = true; return; }   // in a fight, strike the moment you press
  dragging = true;
  press = { moved: 0 };
});
renderer.domElement.addEventListener('wheel', e => {
  e.preventDefault();
  if (e.ctrlKey) { zoom = clamp(zoom * Math.exp(e.deltaY * 0.012), 0.55, 1.9); return; }   // a pinch
  if (duel) return;
  const unit = e.deltaMode === 1 ? 18 : 1;
  look(clamp(e.deltaX * unit, -80, 80) * 0.0045, clamp(e.deltaY * unit, -80, 80) * 0.01);
  swipedAt = performance.now();
}, { passive: false });
{   // Safari reports a pinch its own way
  let from = 1;
  renderer.domElement.addEventListener('gesturestart', e => { e.preventDefault(); from = zoom; });
  renderer.domElement.addEventListener('gesturechange', e => { e.preventDefault(); zoom = clamp(from / e.scale, 0.55, 1.9); });
}
$('camSpeed').value = camSpeed;
$('camSpeed').addEventListener('input', () => {
  camSpeed = +$('camSpeed').value;
  try { localStorage.setItem('holy-land-camera', camSpeed); } catch (e) { /* private window */ }
});
addEventListener('contextmenu', e => e.preventDefault());

function wearMask(on) {
  choice.mask = on;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(choice)); } catch (e) { /* private window */ }
  redress();
}
function redress() {   // change your gear or face without losing your place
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
  Boats.reset();
  Arms.reset();
  Homes.leave();
  removeFighter(player.model);
  Quests.close();
  if (over) {
    if (!Net.guest) {   // a companion's world belongs to the leader
      Quests.restart();
      Story.restart();
      Battle.hunt.reset();
    }
    over = false;
  }
  player = newPlayer();
  Net.regroup();
  Shop.reset();
  yaw = player.model.root.rotation.y;
  camPos.copy(player.model.root.position).add(new THREE.Vector3(-Math.sin(yaw) * 5.6, 3.4, -Math.cos(yaw) * 5.6));
  camLook.copy(player.model.root.position).setY(player.model.root.position.y + 1.5);
  duel = false;
  $('panel').style.display = 'none';
  wantAttack = wantDodge = false;
  running = true;
  say('Jerusalem', 2);
}
let created = !!localStorage.getItem(SAVE_KEY);   // a knight made before is waiting
if (created) {
  $('go').textContent = 'Enter Jerusalem';
  $('change').style.display = '';
}
function keepExploring() {
  over = false;
  running = true;
  $('panel').style.display = 'none';
}
$('go').addEventListener('click', () => {
  $('go').blur();
  if (!created) openCreator();
  else if (over && Battle.hunt.done && player.state !== 'dead') keepExploring();
  else startGame();
});
$('change').addEventListener('click', () => { $('change').blur(); openCreator(); });
$('enter').addEventListener('click', () => { $('enter').blur(); closeCreator(); created = true; startGame(); });

/* ---------- per-fighter update ---------- */
function move(f, dir, speed, dt) {
  if (dir.lengthSq() === 0) return;
  f.model.root.position.addScaledVector(dir.normalize(), speed * dt);
  f.walk += dt * cadence(speed);
  f.pacing = speed;
  f.moving = 1;
}
// how fast the legs go round: about a stride and a half a second walking, two sprinting
const cadence = speed => speed < 5 ? Math.min(10, 3.2 + speed * 1.4) : 10 + clamp((speed - 5.5) / 3, 0, 1) * 3;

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
    const other = f === player ? foe : f.aim || player;
    if (k < 1 && other.state !== 'dead' && !(f === player && Shop.mounted)) move(f, gap(f, other) > 1.35 ? dirTo(f, other) : new THREE.Vector3(), 2.6, dt);
    if (!f.landed && k >= 0.6) { f.landed = true; f === player ? Battle.playerStrikes() : Battle.strikes(f); }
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
  if (GPS.auto && !dir.lengthSq()) {   // walking by itself, until you do something else
    if (duel || keys.KeyK || mouseBlock || wantAttack) GPS.stop('You stop');
    else dir.add(GPS.steer() || fwd);
  }
  p.heading = dir.lengthSq() ? dir.clone().normalize() : null;
  if (wantAttack) guardUntil = 0;
  const blocking = keys.KeyK || mouseBlock || performance.now() < guardUntil;
  p.blockAge += dt;

  if (p.state === 'dead') { p.t += dt; return; }
  if (Boats.aboard) {   // the keys work the ship
    p.heading = null;
    if (p.state !== 'stagger') set(p, 'idle');
    p.stam = Math.min(100, p.stam + 30 * dt);
    return;
  }
  if (Shop.mounted) {   // ride on whatever your sword arm is doing
    const gallop = keys.ShiftLeft || keys.ShiftRight;
    if (wantAttack && Arms.held === 'sword') {
      if (p.state === 'idle' || p.state === 'block') attack(p, 0);
      else if (p.state !== 'stagger') p.queued = true;
    }
    if (p.state === 'idle' && blocking) { set(p, 'block'); p.blockAge = 0; }
    if (p.state === 'block' && !blocking) set(p, 'idle');
    if (p.state === 'dodge') set(p, 'idle');
    move(p, dir, (gallop ? 15 : 7.5) * Shop.pace, dt);
    p.stam = Math.min(100, p.stam + 30 * Gear.recover() * dt);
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
  if (p.state === 'idle') move(p, dir, duel ? 3.4 : (run ? 9 : 4.8) * Gear.run(), dt);
  else if (p.state === 'block') move(p, dir, 1.4, dt);
  if (p.state === 'idle' || p.state === 'dodge') p.stam = Math.min(100, p.stam + 30 * Gear.recover() * dt);
  if (p.state === 'block') p.stam = Math.min(100, p.stam + 8 * Gear.recover() * dt);
}

const dry = new THREE.Vector3();
function keepApart() {
  const p = player.model.root.position;
  if (Boats.aboard || Boats.boarding) return;   // the deck holds you
  pushOut(p, 0.36);
  if (!Homes.inside) {
    p.x = inX(p.x); p.z = inZ(p.z);
    if (!Terrain.wet(p.x, p.z)) dry.set(p.x, 0, p.z);
    else if (Math.hypot(dry.x - p.x, dry.z - p.z) < 6) { p.x = dry.x; p.z = dry.z; }   // the water is too deep
  }
  p.y = height(p.x, p.z);
}
function clearBetween(f, g) {
  const a = f.model.root.position, b = g.model.root.position, p = new THREE.Vector3();
  for (let i = 1; i < 16; i++) if (insideSolid(p.copy(a).lerp(b, i / 16).setY(a.y + 1.4), 0)) return false;
  return true;
}

function face(f, other, dt) {
  if (f.state === 'dead' || (f.state === 'strike' && !(f === player && Shop.mounted))) return;
  if (f === player && Arms.drawing) return;
  const d = duel ? dirTo(f, other) : f.heading;
  if (!d) return;
  const want = Math.atan2(d.x, d.z);
  let diff = want - f.model.root.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  f.model.root.rotation.y += diff * Math.min(1, 14 * dt);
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
const myTrail = makeTrail();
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
  1: { x: -205, z: -215, size: 325, title: 'Jerusalem', names: ["David's Gate", 'Tower of David', 'Church of the Holy Sepulchre', "Patriarch's Pool", 'Triple Market', 'Dome of the Rock', 'Al-Aqsa Mosque', 'Golden Gate', "St Stephen's Gate", 'Jehoshaphat Gate', 'Zion Gate', 'Bezetha', 'Armenian Quarter'] },
  2: { x: -500, z: -500, size: 1000, title: 'Round Jerusalem', names: ['Mount of Olives', 'Caravanserai', 'Bethlehem', 'Bethany', 'Red Ascent', 'Jericho', 'River Jordan', 'Ein Karem', 'Belmont Castle', 'Northern Inn', 'Horns of Hattin', "Saladin's Camp", 'Desert Monastery'] },
  3: { x: -2000, z: -2000, size: 4000, title: 'The Kingdom of Jerusalem', names: ['Jaffa', 'Acre', 'Lydda', 'Ascalon', 'Gaza', 'Hebron', 'Nablus', 'Nazareth', 'Tiberias', 'Kerak', 'Toron des Chevaliers', 'Beersheba', 'En Gedi', 'Qumran', 'Mount Tabor', 'Mount Carmel', 'Mount Nebo', 'Masada', 'Bethlehem', 'Jericho'] },
  4: { x: -5400, z: -3150, size: 7600, title: 'The Holy Land and Egypt', names: ['Jaffa', 'Acre', 'Gaza', 'El Arish', 'Pelusium', 'Damietta', 'Bilbeis', 'Cairo', 'Fustat', 'Alexandria', 'The Pyramids', 'Mount Sinai', 'Hebron', 'Tiberias', 'Kerak'] },
};
const NUDGE = {
  "David's Gate": [62, -22], 'Golden Gate': [-42, 40], 'Dome of the Rock': [-10, -62], 'Triple Market': [62, 26], 'Church of the Holy Sepulchre': [-6, -14], "Patriarch's Pool": [0, 30], "St Stephen's Gate": [0, 34], 'Jehoshaphat Gate': [-62, -26], 'Zion Gate': [0, -18],
  'Nazareth': [-42, 4], 'Mount Tabor': [40, 24], 'Tiberias': [-46, 0], 'Tomb of the Virgin': [26, -16], 'Gethsemane': [8, 30], 'Mount of Olives': [-6, -34], "Absalom's Pillar": [34, 24], 'Fustat': [34, 20], 'Cairo': [30, -8], 'The Pyramids': [-62, 26],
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
function storyMark(g, x, y, r) {
  g.fillStyle = '#2c5f9e'; g.strokeStyle = '#ffe2a0'; g.lineWidth = r * 0.18;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.font = `bold ${r * 1.35}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('S', x, y + r * 0.08);
}
function drawMaps() {
  const p = player.model.root.position, heading = player.model.root.rotation.y;
  const [px, py] = toMap(p.x, p.z);
  const enemies = Battle.list.filter(f => f.state !== 'dead').map(f => f.model.root.position);
  const g = mini.getContext('2d'), view = 70 * MAP.scale, s = mini.width / view;
  g.fillStyle = '#c9ae80';
  g.fillRect(0, 0, mini.width, mini.height);
  const part = mini.width / 70;   // minimap pixels to one pace
  g.drawImage(broadImage, mini.width / 2 - (p.x - BROAD.x) * part, mini.height / 2 - (p.z - BROAD.z) * part, BROAD.span * part, BROAD.span * part);
  if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 440) {   // out in the land: draw what is near in full
    g.save();
    g.translate(mini.width / 2 - p.x * part, mini.height / 2 - p.z * part);
    g.scale(part, part);
    paintWays(g, 0);
    g.restore();
  }
  g.drawImage(mapImage, -(px - view / 2) * s, -(py - view / 2) * s, mapImage.width * s, mapImage.height * s);
  for (const f of enemies) {
    const [fx, fy] = toMap(f.x, f.z);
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
  const story = Story.marker();
  if (story) {
    const [qx, qy] = toMap(...story), dx = (qx - px) * s, dy = (qy - py) * s, far = Math.hypot(dx, dy), max = mini.width / 2 - 14;
    const k = far > max ? max / far : 1;
    storyMark(g, mini.width / 2 + dx * k, mini.height / 2 + dy * k, 12);
  }
  GPS.drawMap(g, (x, z) => { const [u, w] = toMap(x, z); return [mini.width / 2 + (u - px) * s, mini.height / 2 + (w - py) * s]; }, 4, mini.width);
  marker(g, mini.width / 2, mini.height / 2, 11, heading);

  full.style.display = mapOpen ? 'block' : 'none';
  $('mapBar').style.display = mapOpen ? 'flex' : 'none';
  $('msg').style.visibility = mapOpen ? 'hidden' : 'visible';
  mini.style.visibility = mapOpen || Homes.inside ? 'hidden' : 'visible';
  if (!mapOpen) return;
  const v = VIEWS[mapOpen], m = full.getContext('2d'), k = full.width / v.size;
  const on = (x, z) => [(x - v.x) * k, (z - v.z) * k];
  const [sx, sy] = toMap(v.x, v.z);
  m.drawImage(broadImage, (v.x - BROAD.x) * BROAD.scale, (v.z - BROAD.z) * BROAD.scale, v.size * BROAD.scale, v.size * BROAD.scale, 0, 0, full.width, full.height);
  if (mapOpen < 3) m.drawImage(mapImage, sx, sy, v.size * MAP.scale, v.size * MAP.scale, 0, 0, full.width, full.height);
  else m.drawImage(mapImage, (MAP.min - v.x) * k, (MAP.min - v.z) * k, MAP.span * k, MAP.span * k);
  for (const l of LANDMARKS) {
    if (!v.names.includes(l.name)) continue;
    const [x, y] = on(...l.at), [ox, oy] = NUDGE[l.name] || [0, 0];
    label(m, l.name, x + ox, y + oy);
  }
  if (mapOpen > 1) label(m, 'JERUSALEM', ...on(-30, -40), mapOpen === 2 ? 30 : 24);
  if (mapOpen === 4) {
    label(m, 'The Great Sea', ...on(-3300, -600), 30);
    label(m, 'EGYPT', ...on(-4700, 2350), 30);
    label(m, 'Sinai', ...on(-2200, 2350), 24);
    label(m, 'The Nile', ...on(-4300, 3200));
  }
  if (mapOpen === 3) {
    label(m, 'The Great Sea', ...on(-1900, -600), 24);
    label(m, 'Dead Sea', ...on(800, 800));
    label(m, 'Sea of Galilee', ...on(760, -1370));
  }
  for (const h of Homes.houses) {
    const [x, y] = on(h.x, h.z), own = !!Homes.mine(h.id), s = own ? 12 : 9;
    if (mapOpen > 2 && !own) continue;   // too small a thing for the map of the whole land
    m.fillStyle = own ? '#2f7a3a' : '#c8901c';
    m.strokeStyle = '#2a1a08'; m.lineWidth = 2.5;
    m.beginPath();   // a little house
    m.moveTo(x - s, y - s * 0.1); m.lineTo(x, y - s); m.lineTo(x + s, y - s * 0.1); m.lineTo(x + s * 0.7, y - s * 0.1);
    m.lineTo(x + s * 0.7, y + s * 0.8); m.lineTo(x - s * 0.7, y + s * 0.8); m.lineTo(x - s * 0.7, y - s * 0.1);
    m.closePath(); m.fill(); m.stroke();
    if (own) label(m, 'Home', x, y + 24, 16);
  }
  for (const f of enemies) dot(m, ...on(f.x, f.z), 11);
  for (const at of Quests.offers()) if (mapOpen < 3 || Math.max(Math.abs(at[0]), Math.abs(at[1])) > 440) label(m, '!', ...on(...at).map((v, i) => v + (i ? -14 : 0)), 34);
  for (const at of Quests.targets()) star(m, ...on(...at), 17);
  if (mapOpen === 1) label(m, 'Horse dealer', ...on(PEOPLE.dealer.at[0] + 4, PEOPLE.dealer.at[1] + 7), 17);
  if (Shop.hasMount && !Shop.mounted) label(m, 'Horse', ...on(Shop.horse.root.position.x, Shop.horse.root.position.z), 17);
  if (story) storyMark(m, ...on(...story), 19);
  for (const at of Net.positions()) friend(m, ...on(at.x, at.z), 12);
  GPS.drawMap(m, on, 6);
  marker(m, ...on(p.x, p.z), 18, heading);
  label(m, v.title, full.width / 2, full.height - 20, 28);
  label(m, ['M: surroundings', 'M: the Kingdom', 'M: Egypt and beyond', 'M: close'][mapOpen - 1], 110, 34, 20);
  label(m, 'N', 990, 50, 30);
  m.fillStyle = '#3a2410';
  m.beginPath(); m.moveTo(990, 62); m.lineTo(1000, 92); m.lineTo(980, 92); m.fill();
}

let placeNow = null, placeTimer = 0;
function updatePlace(dt) {
  const p = player.model.root.position;
  if (Homes.inside) { $('place').style.opacity = 0; return; }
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
let camReach = 1;
const camPos = new THREE.Vector3(START[0] - 6, 4, START[1]), camLook = new THREE.Vector3(START[0], 1.5, START[1]);
function step(dt) {
  Daylight.update();
  if (creating) { Sound.update(dt); Net.update(dt); return creatorFrame(dt); }
  if (msgTimer > 0 && (msgTimer -= dt) <= 0) $('msg').style.opacity = 0;

  if (running && !mapOpen && !Quests.talking) {
    player.moving = 0;
    Battle.target();
    Gear.tick(dt);
    updatePlayer(dt);
    animate(player, dt);
    face(player, foe, dt);
    Battle.update(dt);
    Net.watchDuel();
    keepApart();
    updatePlace(dt);
    Quests.update(dt);
    Story.update(dt);
    Boats.update(dt);
    Arms.update(dt);
    wantAttack = wantDodge = false;
  }
  if (running) GPS.update(dt);
  if (!mapOpen) {
    const fight = duel && player.state !== 'dead' && foe.state !== 'dead'
      ? player.model.root.position.clone().lerp(foe.model.root.position, 0.5) : null;
    updateCrowd(dt, player.model.root.position, fight);
    Doors.update(dt, player.model.root.position);
    Camps.update(dt);
    const p = player.model.root.position;
    if (!Boats.aboard) {
      pushOut(p, 0.36);
      p.y = height(p.x, p.z);
    }
  }
  Arms.pose();
  if (player.state === 'dead') { if (!running || mapOpen) player.t += dt; fall(player); }
  applyPose(player, dt);
  updateTrail(myTrail, player);
  Battle.draw(dt);

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.t -= dt; s.v.y -= 9 * dt;
    s.m.position.addScaledVector(s.v, dt);
    if (s.t <= 0) { scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); sparks.splice(i, 1); }
  }

  const a = player.model.root.position, b = foe.model.root.position;
  let want, look;
  const tall = camera.aspect < 1;
  const room = !Homes.inside && Doors.around(a);
  if (Homes.inside) ({ want, look } = Homes.view(a));
  else if (room) {   // in a house off the street the camera stays within its walls
    if (duel) { const fwd = new THREE.Vector3().subVectors(b, a); yaw = Math.atan2(fwd.x, fwd.z); }
    else if (player.heading && !dragging) yaw += Math.atan2(Math.sin(Math.atan2(player.heading.x, player.heading.z) - yaw), Math.cos(Math.atan2(player.heading.x, player.heading.z) - yaw)) * Math.min(1, 0.7 * dt);
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    want = a.clone().addScaledVector(fwd, -3).setY(a.y + clamp(2.7 + tilt * 0.5, 1.7, room.h - 0.45));
    want.x = clamp(want.x, room.x - room.w / 2 + 0.5, room.x + room.w / 2 - 0.5);
    want.z = clamp(want.z, room.z - room.d / 2 + 0.5, room.z + room.d / 2 - 0.5);
    look = a.clone().addScaledVector(fwd, 1.3).setY(a.y + 1.1);
  } else if (duel) {
    const fwd = new THREE.Vector3().subVectors(b, a).setY(0).normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    want = a.clone().addScaledVector(fwd, tall ? -5.8 : -3.9).addScaledVector(right, 1.5).setY(a.y + 2.8);
    look = a.clone().lerp(b, 0.55).setY(a.y + 1.15);
    yaw = Math.atan2(fwd.x, fwd.z);
  } else if (Boats.aboard) {
    if (!dragging && performance.now() - swipedAt > 2500 && !Arms.drawing) yaw += Math.atan2(Math.sin(Boats.heading - yaw), Math.cos(Boats.heading - yaw)) * Math.min(1, 1.2 * dt);
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    want = a.clone().addScaledVector(fwd, (tall ? -22 : -17) * zoom).setY(a.y + Math.max(5, 9 * zoom + tilt * 1.6));
    look = a.clone().addScaledVector(fwd, 7).setY(a.y + 1.5);
  } else {
    if (player.heading && !dragging && performance.now() - swipedAt > 1500) {      // the camera swings round behind you as you walk
      const h = Math.atan2(player.heading.x, player.heading.z), diff = Math.atan2(Math.sin(h - yaw), Math.cos(h - yaw));
      if (GPS.auto) yaw += diff * Math.min(1, 2.2 * dt);
      else if (Math.abs(diff) < 2.2) yaw += diff * Math.min(1, 0.9 * dt);
    }
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    want = a.clone().addScaledVector(fwd, (tall ? -7.5 : -5.6) * zoom).setY(a.y + Math.max(1.4, 3.4 * zoom + tilt));
    want.y = Math.max(want.y, height(want.x, want.z) + 1.6);
    look = a.clone().addScaledVector(fwd, 3);
    look.y = height(look.x, look.z) * 0.5 + a.y * 0.5 + 1.7;
  }
  // never let a wall get between you and the camera
  const head = a.clone().setY(a.y + 1.7), probe = new THREE.Vector3();
  let reach = 1;
  const blocked = at => insideSolid(probe.copy(head).lerp(want, at), 0.35, 0.6);   // posts and tree trunks are let by
  for (let i = 1; i <= 20 && !Homes.inside && !room; i++) {
    if (!blocked(i / 20)) continue;
    let near = (i - 1) / 20, far = i / 20;
    for (let n = 0; n < 6; n++) { const mid = (near + far) / 2; if (blocked(mid)) far = mid; else near = mid; }
    reach = Math.max(0.2, near);
    break;
  }
  camReach += (reach - camReach) * (1 - Math.exp(-(reach < camReach ? 12 : 2.5) * dt));
  if (camReach < 0.999) { want.lerpVectors(head, want, camReach); want.y += (1 - camReach) * 1.2; }
  const k = 1 - Math.exp(-(camReach < 0.95 ? 12 : 6) * dt);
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
  const others = duel && !Net.dueling ? Battle.engaged - 1 : 0;
  const label = foe.data.name + (others > 0 ? `  (+${others} more, Tab to switch)` : '');
  if ($('foeName').textContent !== label) $('foeName').textContent = label;
  $('foeHud').style.display = duel ? 'block' : 'none';
  if (!mapOpen && !Quests.talking) Shop.update(dt);
  Homes.update();
  Quests.draw(dt);
  Story.draw();
  GPS.draw();
  Sound.update(dt);
  Net.update(dt);
  drawMaps();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  step(dt);
  sky.position.copy(camera.position);
  shapeRidges(camera.position);
  for (const r of ridges) r.position.set(camera.position.x, camera.position.y - 6, camera.position.z);
  Land.update(player.model.root.position);
  Rays.render();
  requestAnimationFrame(frame);
}
