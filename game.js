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
  poseRobes(m, gait, f.walk, gait * (1 + 0.9 * f.running), 0.01);
}

/* ---------- sound and sparks ---------- */
const sfx = { swish: () => Sound.swish(), clang: () => Sound.clang(), parry: () => Sound.parry(), hit: () => Sound.hit() };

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
let duel = false, yaw = EAST, mapOpen = 0;   // is the great map up?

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
  if (typeof Cosmetics !== 'undefined' && Cosmetics.openState) return;
  if (typeof BoardGames !== 'undefined' && BoardGames.openKind) {   // a table game has the keyboard: Esc closes it
    if (!e.repeat && e.code === 'Escape') { keys[e.code] = false; BoardGames.close(); }
    return;
  }
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'KeyJ') {
    if (duel) { if (!Arms.press()) wantAttack = true; }
    else if (running && !Quests.talking && !mapOpen) Jobs.open();
    return;
  }
  if (e.code === 'Escape') {
    if (typeof BoardGames !== 'undefined' && BoardGames.openKind) { BoardGames.close(); return; }
    if (running && !Quests.talking && !mapOpen && !(typeof Festival !== 'undefined' && Festival.game) && $('online').style.display !== 'block' && $('invite').style.display !== 'block' && !(typeof Social !== 'undefined' && Social.chatOpen)) Buttons.menuMenu?.();
    return;
  }
  if (e.code === 'Tab' && running) { e.preventDefault(); Battle.nextTarget(); }
  if (e.code === 'KeyV' && running && player.state !== 'dead' && Quests.owns('mask')) wearMask(!choice.mask);
  if (e.code === 'KeyM' && !Homes.inside && !Boats.cabin) mapOpen = mapOpen ? 0 : 1;
  if (e.code === 'Space') { if (duel) wantDodge = true; else Swim.jump(); e.preventDefault(); }
  if (e.code === 'KeyL' && running) toggleLock();
  if (e.code === 'KeyU' && running) startFlee();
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
  $('online').style.display !== 'block' && $('invite').style.display !== 'block' && !(typeof BoardGames !== 'undefined' && BoardGames.openKind);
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
  if (typeof Cosmetics !== 'undefined' && Cosmetics.openState) return;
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
  if (typeof Justice !== 'undefined') Justice.reset();
  if (typeof Civilians !== 'undefined') Civilians.reset();
  if (typeof Rep !== 'undefined') Rep.reset();
  if (typeof Prayer !== 'undefined') Prayer.reset();
  if (typeof Doors !== 'undefined' && Doors.reset) Doors.reset();
  Net.regroup();
  Shop.reset();
  if (typeof Jobs !== 'undefined' && Jobs.restore) Jobs.restore();
  yaw = player.model.root.rotation.y;
  camPos.copy(player.model.root.position).add(new THREE.Vector3(-Math.sin(yaw) * 5.6, 3.4, -Math.cos(yaw) * 5.6));
  camLook.copy(player.model.root.position).setY(player.model.root.position.y + 1.5);
  duel = false;
  $('panel').style.display = 'none';
  wantAttack = wantDodge = false;
  running = true;
  if (typeof Cosmetics !== 'undefined') Cosmetics.startKit(false);
  say('Jerusalem', 2);
  if (typeof Tutorial !== 'undefined') Tutorial.start();
}
let created = !!localStorage.getItem(SAVE_KEY);   // a knight made before is waiting
if (created) {
  $('go').textContent = 'Enter the World';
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
  dir.normalize();
  const step = speed * dt, p = f.model.root.position;
  // long strides (a sprint or a gallop) are cut into short ones, each pushed clear of walls, so no one steps across a thin wall
  if (f === player && step > 0.12 && typeof Boats !== 'undefined' && !Boats.aboard && !Boats.climbing && !Boats.boarding) {
    const n = Math.ceil(step / 0.12), dx = dir.x * step / n, dz = dir.z * step / n;
    for (let i = 0; i < n; i++) { p.x += dx; p.z += dz; pushOut(p, 0.36); }
  } else p.addScaledVector(dir, step);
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

/* ---------- running away from a fight: U turns you round and sprints, and your foes let you go ---------- */
let flee = 0;
function startFlee() {
  if (creating || !running || mapOpen || Quests.talking || player.state === 'dead') return;
  if (Boats.aboard || Homes.inside) return say('You are safe here', 1.3);
  if (Net.dueling) { if (Net.flee()) flee = 2.8; return; }
  if (!Battle.flee()) return say('No one is fighting you', 1.2);
  flee = 2.8;
  say(player.state === 'dodge' ? 'You run' : 'You turn and run', 1.5);
}

function updatePlayer(dt) {
  const p = player;
  if (Boats.climbing) {   // on the shrouds: W and S climb, and the ship carries you
    p.heading = null; wantAttack = false;
    if (p.state !== 'stagger' && p.state !== 'dead' && !Shop.mounted) set(p, 'idle');
    return;
  }
  if (typeof BoardGames !== 'undefined' && BoardGames.openKind) {   // a board game is open: you stand still while you play
    p.heading = null; wantAttack = false;
    if (p.state !== 'stagger' && p.state !== 'dead' && !Shop.mounted) set(p, 'idle');
    return;
  }
  if (Boats.resting) {   // lying in the cabin bed: no walking while you rest
    p.heading = null; wantAttack = false;
    if (p.state !== 'stagger' && p.state !== 'dead' && !Shop.mounted) set(p, 'idle');
    return;
  }
  let fwd;
  if (duel) fwd = dirTo(p, foe);
  else {
    if (!Boats.aboard) yaw += ((keys.KeyQ || keys.ArrowLeft ? 1 : 0) - (keys.KeyE || keys.ArrowRight ? 1 : 0)) * 2.2 * dt;   // aboard, those work the sheet and helm
    fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  }
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const dir = new THREE.Vector3();
  if (keys.KeyW || keys.ArrowUp) dir.add(fwd);
  if (keys.KeyS || keys.ArrowDown) dir.sub(fwd);
  if (keys.KeyD || (duel && keys.ArrowRight)) dir.add(right);
  if (keys.KeyA || (duel && keys.ArrowLeft)) dir.sub(right);
  if (flee > 0) {   // your feet take over: run straight away from the nearest foe
    flee = Math.max(0, flee - dt);
    const from = Battle.nearest(player);
    dir.set(0, 0, 0);
    if (from) dir.set(p.model.root.position.x - from.x, 0, p.model.root.position.z - from.z);
    if (dir.lengthSq() < 0.0001) dir.copy(fwd).negate();
    dir.normalize();
    wantAttack = false;
    if (p.state !== 'stagger' && p.state !== 'idle' && !Shop.mounted) set(p, 'idle');
  }
  if (GPS.auto && !dir.lengthSq() && !Boats.aboard && !Homes.inside) {   // walking by itself, until you do something else
    if (duel || keys.KeyK || mouseBlock || wantAttack) GPS.stop('You stop');
    else dir.add(GPS.steer() || fwd);
  }
  p.heading = dir.lengthSq() ? dir.clone().normalize() : null;
  if (wantAttack) guardUntil = 0;
  const blocking = keys.KeyK || mouseBlock || performance.now() < guardUntil;
  p.blockAge += dt;

  if (p.state === 'dead') { p.t += dt; return; }
  if (Swim.wet) {   // swimming: no sword work, just strokes
    if (p.state !== 'stagger') set(p, 'idle');
    move(p, dir, keys.ShiftLeft || keys.ShiftRight ? 5.4 : 3.2, dt);
    p.stam = Math.min(100, p.stam + 12 * dt);
    return;
  }
  if (Boats.aboard && Boats.atHelm) {   // at the helm the keys work the ship; on foot they walk the deck
    p.heading = null;
    if (p.state !== 'stagger') set(p, 'idle');
    p.stam = Math.min(100, p.stam + 30 * dt);
    return;
  }
  if (Shop.mounted) {   // ride on whatever your sword arm is doing
    const gallop = keys.ShiftLeft || keys.ShiftRight;
    if (wantAttack && (Arms.held === 'sword' || Arms.held === 'none')) {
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
  if (p.state === 'idle') move(p, dir, flee > 0 ? 9.5 : duel ? 3.4 : (run ? 9 : 4.8) * Gear.run(), dt);
  else if (p.state === 'block') move(p, dir, 1.4, dt);
  if (p.state === 'idle' || p.state === 'dodge') p.stam = Math.min(100, p.stam + 30 * Gear.recover() * dt);
  if (p.state === 'block') p.stam = Math.min(100, p.stam + 8 * Gear.recover() * dt);
}

const dry = new THREE.Vector3();
function keepApart() {
  const p = player.model.root.position;
  if (Boats.boarding) return;   // the deck holds you
  if (Boats.climbing) return;   // the ropes carry you
  if (Boats.aboard) {   // on deck the bulwarks hold you in; below deck the cabin walls do
    if (Boats.cabin) { pushOut(p, 0.36); p.y = 0; }
    else Boats.hold();
    return;
  }
  pushOut(p, 0.36);
  if (Swim.wet) Boats.block(p);
  if (!Homes.inside) {
    p.x = inX(p.x); p.z = inZ(p.z);
    if (!Terrain.wet(p.x, p.z)) dry.set(p.x, 0, p.z);
    // you can swim, but not on horseback or in the middle of a fight
    else if ((duel || Shop.mounted) && Math.hypot(dry.x - p.x, dry.z - p.z) < 6) { p.x = dry.x; p.z = dry.z; }
  }
  p.y = Swim.y(p.x, p.z);
}
function clearBetween(f, g) {
  const a = f.model.root.position, b = g.model.root.position, p = new THREE.Vector3();
  const n = Math.min(48, Math.max(12, Math.ceil(a.distanceTo(b) / 0.12)));
  for (let i = 1; i < n; i++) if (insideSolid(p.copy(a).lerp(b, i / n).setY(a.y + 1.4), 0)) return false;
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

/* ---------- place names ---------- */
let placeNow = null, placeTimer = 0;
function updatePlace(dt) {
  const p = player.model.root.position;
  if (Homes.inside || Boats.cabin || Boats.climbing) { $('place').style.opacity = 0; return; }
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
function step(dt, quiet) {   // quiet: catching up in the background, with no drawing
  if (!quiet) Daylight.update();
  if (typeof Storms !== 'undefined') Storms.update(dt, quiet);
  if (!creating && typeof Prayer !== 'undefined') Prayer.update(dt);
  if (creating) { if (!quiet) Sound.update(dt); Net.update(dt); return creatorFrame(dt); }
  if (typeof Cosmetics !== 'undefined' && Cosmetics.openState) { if (!quiet) Sound.update(dt); Net.update(dt); return Cosmetics.frame(dt); }
  if (!quiet && msgTimer > 0 && (msgTimer -= dt) <= 0) $('msg').style.opacity = 0;

  if (running && !mapOpen && !Quests.talking) {
    player.moving = 0;
    Battle.target();
    Gear.tick(dt);
    updatePlayer(dt);
    animate(player, dt);
    face(player, foe, dt);
    Battle.update(dt);
    Net.watchDuel();
    Swim.update(dt);
    keepApart();
    if (!quiet) updatePlace(dt);
    Quests.update(dt);
    Jobs.update(dt);
    if (typeof Justice !== 'undefined') Justice.update(dt);
    if (typeof Rep !== 'undefined') Rep.update(dt);
    Story.update(dt);
    Boats.update(dt);
    if (typeof Trade !== 'undefined' && Trade.update) Trade.update(dt);
    Arms.update(dt);
    wantAttack = wantDodge = false;
  }
  if (typeof Tutorial !== 'undefined') Tutorial.update(dt);
  if (running) GPS.update(dt);
  if (!mapOpen) {
    if (!quiet) {   // people, animals and effects move and show only while the screen is there to show them
      const fight = duel && player.state !== 'dead' && foe.state !== 'dead'
        ? player.model.root.position.clone().lerp(foe.model.root.position, 0.5) : null;
      updateCrowd(dt, player.model.root.position, fight);
      Life.update(dt, player.model.root.position);
      Routines.update(dt, player.model.root.position);
      Nature.update(dt);
      Doors.update(dt, player.model.root.position);
      if (typeof Polish !== 'undefined') Polish.update(dt, player.model.root.position);
    }
    if (typeof Civilians !== 'undefined') Civilians.update(dt);
    Festival.update(dt);
    Events.update(dt);
    Social.update(dt);
    Cosmetics.update(dt);
    if (typeof BoardGames !== 'undefined' && BoardGames.update) BoardGames.update(dt);
    Camps.update(dt);
    const p = player.model.root.position;
    if (!Boats.aboard) {
      pushOut(p, 0.36);
      p.y = Swim.y(p.x, p.z);
    }
  }
  if (quiet) {   // the world has moved on; leave the picture and the panels for when the tab is back
    if (!mapOpen && !Quests.talking) { Shop.update(dt); Egypt.update(dt); }
    Net.update(dt);
    return;
  }
  Arms.pose();
  if (player.state === 'dead') { if (!running || mapOpen) player.t += dt; fall(player); }
  applyPose(player, dt);
  Swim.pose();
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
  const room = !Homes.inside && !Boats.aboard && Doors.around(a);
  const boardView = typeof BoardGames !== 'undefined' && BoardGames.viewActive ? BoardGames.camView() : null;
  if (boardView && boardView.want && boardView.look) { want = boardView.want; look = boardView.look; }
  else if (Homes.inside) ({ want, look } = Homes.view(a));
  else if (Boats.cabin) {   // below deck the camera stays between the hull sides
    if (Boats.resting) {   // resting in the bed: look across the cabin at the bunk
      want = new THREE.Vector3(131000.3, 2.2, 131000.8);
      look = new THREE.Vector3(131001.8, 0.75, 130997.2);
    } else {
      const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      want = a.clone().addScaledVector(fwd, -3.1 * zoom).setY(a.y + clamp(2.3 + tilt * 0.4, 1.4, 2.7));
      want.x = clamp(want.x, 131000 - 4.25, 131000 + 4.25);
      want.z = clamp(want.z, 131000 - 3.15, 131000 + 3.15);
      look = a.clone().addScaledVector(fwd, 1.2).setY(a.y + 1.05);
    }
  } else if (Boats.climbing) {   // on the rigging: watch from aft and outboard, in the ship's frame so the camera rides the roll
    want = new THREE.Vector3(); look = new THREE.Vector3();
    Boats.climbCam(want, look, zoom, tilt);
  } else if (Egypt.up) {   // on the summit: stand back in the open air and look out over the land
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    want = a.clone().addScaledVector(fwd, -11 * zoom).setY(a.y + clamp(6 + tilt * 3, 2.5, 14));
    look = a.clone().addScaledVector(fwd, 14).setY(a.y - 2);
  } else if (room) {   // in a house off the street the camera stays within its walls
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
  } else if (Boats.aboard && Boats.atHelm && !Boats.ride) {
    if (!dragging && performance.now() - swipedAt > 2500 && !Arms.drawing) yaw += Math.atan2(Math.sin(Boats.heading - yaw), Math.cos(Boats.heading - yaw)) * Math.min(1, 1.2 * dt);
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    want = a.clone().addScaledVector(fwd, (tall ? -22 : -17) * zoom).setY(a.y + Math.max(5, 9 * zoom + tilt * 1.6));
    look = a.clone().addScaledVector(fwd, 7).setY(a.y + 1.5);
  } else if (Boats.aboard) {   // walking the deck, or a guest on a friend's ship
    if (player.heading && !dragging && performance.now() - swipedAt > 1500) {
      const h = Math.atan2(player.heading.x, player.heading.z), diff = Math.atan2(Math.sin(h - yaw), Math.cos(h - yaw));
      if (Math.abs(diff) < 2.2) yaw += diff * Math.min(1, 0.9 * dt);
    }
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    want = a.clone().addScaledVector(fwd, (tall ? -8 : -6) * zoom).setY(a.y + Math.max(2.2, 3.5 * zoom + tilt));
    look = a.clone().addScaledVector(fwd, 2.5).setY(a.y + 1.5);
  } else {
    if (player.heading && !dragging && performance.now() - swipedAt > 1500) {      // the camera swings round behind you as you walk
      const h = Math.atan2(player.heading.x, player.heading.z), diff = Math.atan2(Math.sin(h - yaw), Math.cos(h - yaw));
      if (GPS.auto) yaw += diff * Math.min(1, 2.2 * dt);
      else if (Math.abs(diff) < 2.2) yaw += diff * Math.min(1, 0.9 * dt);
    }
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    want = a.clone().addScaledVector(fwd, (tall ? -7.5 : -5.6) * zoom).setY(a.y + Math.max(1.4, 3.4 * zoom + tilt));
    want.y = Math.max(want.y, height(want.x, want.z) + 1.6, (Sea.level(want.x, want.z) ?? -1e9) + 1.6);
    look = a.clone().addScaledVector(fwd, 3);
    look.y = Math.max(height(look.x, look.z), Sea.level(look.x, look.z) ?? -1e9) * 0.5 + a.y * 0.5 + 1.7;
  }
  // never let a wall get between you and the camera
  const head = a.clone().setY(a.y + 1.7), probe = new THREE.Vector3();
  let reach = 1;
  const blocked = at => insideSolid(probe.copy(head).lerp(want, at), 0.35, 0.6);   // posts and tree trunks are let by
  for (let i = 1; i <= 20 && !Homes.inside && !room && !Boats.cabin && !Boats.climbing && !boardView; i++) {
    if (!blocked(i / 20)) continue;
    let near = (i - 1) / 20, far = i / 20;
    for (let n = 0; n < 6; n++) { const mid = (near + far) / 2; if (blocked(mid)) far = mid; else near = mid; }
    reach = Math.max(0.2, near);
    break;
  }
  if (boardView) camReach = 1;   // sit at the table with no wall in the way
  else camReach += (reach - camReach) * (1 - Math.exp(-(reach < camReach ? 12 : 2.5) * dt));
  if (camReach < 0.999) { want.lerpVectors(head, want, camReach); want.y += (1 - camReach) * 1.2; }
  const farCut = camPos.distanceToSquared(want) > 900;   // a far seat (a friend's game, or the way back): cut at once, no flight across the map
  const k = farCut ? 1 : 1 - Math.exp(-(camReach < 0.95 ? 12 : 6) * dt);
  camPos.lerp(want, k);
  camLook.lerp(look, k);
  camera.position.copy(camPos);
  if (shake > 0.005) {
    camera.position.x += rand(-shake, shake);
    camera.position.y += rand(-shake, shake);
    shake *= Math.exp(-12 * dt);
  }
  const wantFov = boardView && boardView.fov ? boardView.fov : 55;
  if (Math.abs(camera.fov - wantFov) > 0.01) { camera.fov = wantFov; camera.updateProjectionMatrix(); }
  if (Shop.mounted && Shop.camel && !boardView) {   // the seat is high: stand back and look at rider and beast together
    camera.position.addScaledVector(camera.position.clone().sub(camLook).setY(0), 0.3).y += 1.7;
    camera.lookAt(camLook.x, camLook.y + 0.9, camLook.z);
  } else {
    camera.lookAt(camLook);
    if (Shop.mounted && !boardView) camera.position.y += 0.7;
  }
  if (Shop.mounted && !boardView) {   // gentle bob in the saddle on a horse or camel
    const bob = Math.min(1, Math.abs(Shop.horse?.speed || 0) / 5);
    if (bob > 0.02) {
      const tt = performance.now() / 1000, rate = Shop.camel ? 3.2 : 4.1;
      camera.position.y += Math.sin(tt * rate * 2) * 0.055 * bob;
      camera.position.x += Math.cos(tt * rate) * 0.025 * bob;
    }
  }
  followSun(boardView && boardView.focus ? boardView.focus : a);

  $('youHp').style.width = 100 * player.hp / player.maxHp + '%';
  $('youSt').style.width = player.stam + '%';
  $('foeHp').style.width = 100 * foe.hp / foe.maxHp + '%';
  const others = duel && !Net.dueling ? Battle.engaged - 1 : 0;
  const label = foe.data.name + (others > 0 ? `  (+${others} more, Tab to switch)` : '');
  if ($('foeName').textContent !== label) $('foeName').textContent = label;
  $('foeHud').style.display = duel ? 'block' : 'none';
  if (!mapOpen && !Quests.talking) { Shop.update(dt); Egypt.update(dt); }
  Homes.update();
  if (!mapOpen) { Jobs.draw(); Festival.draw(dt); Social.draw(); Cosmetics.draw(); if (typeof Justice !== 'undefined') Justice.draw(); if (typeof Rep !== 'undefined') Rep.draw(); }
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
  step(dt, false);
  sky.position.copy(camera.position);
  shapeRidges(camera.position);
  for (const r of ridges) r.position.set(camera.position.x, camera.position.y - 6, camera.position.z);
  Land.update(player.model.root.position);
  Sea.update(dt);
  Rays.render();
  requestAnimationFrame(frame);
}

/* ---------- running while you are on another tab ---------- */
/* Browsers stop animation frames on a hidden tab. A small worker clock wakes this code a few times a second,
   and the game catches up in short steps with no drawing. Sailing and walking on their own, the clock, jobs,
   trade dispatches and your party all keep going while you are away. Turn it off in the Esc menu. */
const Background = (() => {
  const KEY = 'holy-land-background';
  let on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* default on */ }
  return {
    get on() { return on; },
    set(v) { on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* private window */ } },
  };
})();
let bgBusy = false;
function catchUp(seconds) {   // play the seconds that passed while hidden, without drawing
  let left = Math.min(65, Math.max(0, seconds));
  bgBusy = true;
  try {
    while (left > 0.0005) {
      const dt = Math.min(0.05, left);
      step(dt, true);
      left -= dt;
    }
  } finally { bgBusy = false; }
}
function backgroundTick() {
  if (!document.hidden) return;   // the normal frame loop is in charge
  const now = performance.now(), elapsed = (now - last) / 1000;
  if (!Background.on || !running || creating || bgBusy) { last = now; return; }
  if (elapsed < 0.02) return;
  last = now;
  if (mapOpen || Quests.talking) return;   // a window is open, so the game waits just as it does on screen
  catchUp(elapsed);
}
document.addEventListener('visibilitychange', () => { last = performance.now(); });
(() => {
  try {   // a worker timer keeps ticking when the browser slows hidden page timers to once a minute
    const src = 'setInterval(function () { postMessage(0); }, 250);';
    const worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    worker.onmessage = backgroundTick;
  } catch (e) { /* workers blocked: the timer below still runs */ }
  setInterval(backgroundTick, 500);
})();
