'use strict';
/* Your own boat, and the pirates of the Great Sea. The boat waits at whichever harbour you walk to, or where
   you last left it. W and S work the sail, A and D the steering oar; F takes you aboard and ashore.
   Sail from Jaffa to Cairo by going west and south to the mouth of the Nile and up the river. */
const Boats = (() => {
  const DECK0 = 1.55, PIRATE_REWARD = 70;
  let DECK = SEA.level + DECK0, TOP = 24;   // raised with the size of your ship
  let aboard = false, boarding = null, pirate = null, wait = 35, speed = 0, noted = 0, x = 0, z = 0, a = 0, voyage = null, summon = null;
  let atHelm = false, cabin = false, passenger = null;   // at the helm, below deck, or riding on a friend's ship
  let climbRig = null, rowWant = 0, rowAmt = 0, rowT = 0;   // up the shrouds; oars out and pulling together

  const dark = new THREE.MeshStandardMaterial({ color: linear(0x4a2e18), roughness: 0.9 });
  const part = (geo, material, parent, px = 0, py = 0, pz = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(px, py, pz);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  // a ship lying along z, its deck at DECK - SEA.level above the water
  function build(sail, more) {
    const g = Shipyard.make({ sail, ...more });
    scene.add(g);
    return g;
  }
  // set a hull on the water, pitching and rolling with the waves under its ends and sides
  function ride(ship, px, pz, pa, rolling) {
    const quay = QUAYS.find(q => q.water != null && Math.hypot(q.berth[0] - px, q.berth[1] - pz) < 45);
    const base = quay ? quay.water : SEA.level;
    const fx = Math.sin(pa), fz = Math.cos(pa), at = (f, s) => (Sea.height(px + fx * f + fz * s, pz + fz * f - fx * s) ?? base) - base;
    const bow = rolling ? at(5.5, 0) : 0, aft = rolling ? at(-5.5, 0) : 0, port = rolling ? at(0, 2.4) : 0, star = rolling ? at(0, -2.4) : 0;
    const t = performance.now() / 1000, swell = rolling ? Math.sin(t * 1.12 + px * 0.021 + pz * 0.017) : 0;
    ship.rotation.order = 'YXZ';
    ship.position.set(px, base + (bow + aft + port + star) / 4 + swell * 0.045, pz);
    ship.rotation.set((rolling ? (aft - bow) / 11 * 0.8 + Math.sin(t * 0.93 + px * 0.013) * 0.014 : 0), pa,
      (rolling ? (port - star) / 4.6 * 0.42 + Math.sin(t * 1.24 + pz * 0.019) * 0.026 : 0));
  }
  // your own ship: the kind you bought at a shipyard, with her own hold and speed
  const SHIPS = Shipyard.SHIPS;
  const mineId = () => SHIPS[Quests.store.ship] ? Quests.store.ship : 'skiff';
  let shipId = mineId(), shipScale = 1;
  function buildMine() {
    const d = SHIPS[shipId];
    const g = Shipyard.make({ type: shipId, sail: d.sail, stripe: d.stripe, trim: d.trim, oars: !!d.oars, shields: !!d.shields, cargo: true, open: !!d.open });
    shipScale = d.scale || 1;
    g.scale.setScalar(shipScale);
    scene.add(g);
    DECK = SEA.level + DECK0 * shipScale;
    TOP = 36 * (d.top || 0.82);
    return g;
  }
  let mine = buildMine();

  const saved = Quests.store.boat;
  if (saved && Number.isFinite(saved.x) && Terrain.wet(saved.x, saved.z)) ({ x, z, a } = saved);
  else { const q = QUAYS.find(q => q.name === 'Jaffa'); [x, z] = q.berth; a = q.turn; }
  // save the ship where she lies, to the metre's thousandth so a voyage can pick up at the exact spot
  const keep = () => { Quests.store.boat = { x: +x.toFixed(3), z: +z.toFixed(3), a: +a.toFixed(4) }; Quests.save(); };
  let seaT = 0;
  function place() {
    ride(mine, x, z, a, !boarding);
  }
  place();
  function arriveVoyage(silent) {
    if (!voyage) return;
    const q = QUAYS.find(q => q.name === voyage.to) || QUAYS.find(q => q.name === 'Jaffa');
    if (q) { x = q.berth[0]; z = q.berth[1]; a = q.turn; }
    const to = voyage.to;
    voyage = null; delete Quests.store.boatVoyage;
    mine.visible = true; speed = 0;
    place(); keep();
    if (!silent) { say(`Your ship has arrived at ${to}`, 2.6); Sound.accept?.(); }
  }
  // put the ship at a quay's berth in open water, or the nearest open-water spot to it
  function moor(q) {
    const [bx, bz] = q.berth;
    if (afloat(bx, bz, q.turn)) { x = bx; z = bz; a = q.turn; return true; }
    for (let r = 2; r <= 90; r += 2) for (let k = 0; k < 16; k++) {
      const t = k * Math.PI / 8, px = bx + Math.sin(t) * r, pz = bz + Math.cos(t) * r;
      for (const pa of [q.turn, q.turn + Math.PI / 2, q.turn - Math.PI / 2, q.turn + Math.PI]) {
        if (afloat(px, pz, pa)) { x = px; z = pz; a = pa; return true; }
      }
    }
    x = bx; z = bz; a = q.turn; return false;
  }
  // the harbour master's men bring your ship to this quay after a short wait
  function arriveSummon(silent) {
    if (!summon) return;
    const q = QUAYS.find(q => q.name === summon.to) || QUAYS.find(q => q.name === 'Jaffa');
    if (q) moor(q);
    const to = summon.to;
    summon = null; delete Quests.store.boatCall;
    mine.visible = true; speed = 0;
    place(); keep();
    if (!silent) { say(`Your ${shipName()} has arrived at ${to}`, 2.6); Sound.accept?.(); }
  }
  const savedVoy = Quests.store.boatVoyage;
  if (savedVoy && savedVoy.to && QUAYS.some(q => q.name === savedVoy.to)) {
    voyage = savedVoy;
    if (Date.now() >= savedVoy.until) arriveVoyage(true);
    else mine.visible = false;
  } else if (savedVoy) delete Quests.store.boatVoyage;
  const savedCall = Quests.store.boatCall;
  if (!voyage && savedCall && savedCall.to && QUAYS.some(q => q.name === savedCall.to)) {
    summon = savedCall;
    if (Date.now() >= summon.until) arriveSummon(true);
    else mine.visible = false;
  } else if (savedCall && !voyage) delete Quests.store.boatCall;

  // the water under a hull lying at (px, pz) along pa
  function afloat(px, pz, pa) {
    const fx = Math.sin(pa), fz = Math.cos(pa);
    for (const [along, across] of [[6, 0], [-6, 0], [3.5, 2], [3.5, -2], [0, 2], [0, -2], [-3.5, 2], [-3.5, -2]]) {
      const qx = px + fx * along + fz * across, qz = pz + fz * along - fx * across;
      if (qx < BOUNDS.x0 - 150 || qx > BOUNDS.x1 + 150 || qz < BOUNDS.z0 - 150 || qz > BOUNDS.z1 + 150 || !Terrain.wet(qx, qz)) return false;
    }
    return true;
  }
  // somewhere dry near a hull lying at (bx, bz) along ba, to step on to
  function shoreAt(bx, bz, ba) {
    for (const q of QUAYS) if (Math.hypot(q.end[0] - bx, q.end[1] - bz) < 22) return { x: q.end[0], z: q.end[1], name: q.name };
    for (let r = 4; r <= 13; r += 1.5) for (let i = 0; i < 24; i++) {
      const t = ba + Math.PI / 2 + i * Math.PI / 12, px = bx + Math.sin(t) * r, pz = bz + Math.cos(t) * r;
      if (platformAt(px, pz) || Terrain.wet(px, pz) || height(px, pz) < SEA.level - 0.2) continue;
      if (!insideSolid(new THREE.Vector3(px, height(px, pz) + 0.5, pz), 0.5)) return { x: px, z: pz };
    }
    return null;
  }
  const shore = () => shoreAt(x, z, a);

  const stern = () => [x - Math.sin(a) * 2.6, z - Math.cos(a) * 2.6];

  /* ---------- walking your own deck, and going below to the cabin ---------- */
  const HELM_Z = -3.45, HATCH_Z = 2.2, DECK_MAX = 5.5;   // places on deck, in hull lengths
  const CABIN = [131000, 131000], CABIN_HW = 4.5, CABIN_HD = 3.4, CABIN_H = 2.9;   // the room below deck, far from the world
  const CHESS_AT = [-2.0, -0.55], CHECKERS_AT = [2.0, -0.55], MORRIS_AT = [-1.95, 2.0], LADDER_AT = [-3.35, 2.5];
  const BED_AT = [1.75, -2.82], BED_TOP = 0.66;   // a bunk against the after wall, clear of the tables, ladder and stores
  const REST_RATE = 9;   // health gained each second in the bed
  const REST_POSE = { rs: 0.05, re: -0.22, rw: 0.04, ro: 0.2, ls: 0.06, le: -0.24, lean: 0.02, twist: 0, crouch: 0 };
  let cabinRoom = null, cabinWalls = [], resting = null;
  const deckHalf = lz => Math.max(0.26, 1.5 * Math.sqrt(Math.max(0.05, 1 - (lz / 7.3) ** 2)) - 0.34);
  // the deck you stand on now: your own, or a friend's
  function shipNow() {
    if (passenger) return { x: passenger.x, z: passenger.z, a: passenger.a, scale: passenger.scale, y: passenger.y };
    return { x, z, a, scale: shipScale, y: mine.position.y };
  }
  function playerView(back = 5.5, up = 3.4, ahead = 3) {   // put the camera behind you at once, with no swing
    const p = player.model.root.position, fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    camPos.copy(p).addScaledVector(fwd, -back).setY(p.y + up);
    camLook.copy(p).addScaledVector(fwd, ahead).setY(p.y + 1.5);
  }
  // put your feet on a spot of the deck (in hull lengths: across, fore and aft)
  function stand(lx, lz) {
    const s = shipNow(), sc = s.scale, sin = Math.sin(s.a), cos = Math.cos(s.a), w = lz * sc, u = lx * sc;
    player.model.root.position.set(s.x + sin * w + cos * u, s.y + DECK0 * sc, s.z + cos * w - sin * u);
  }
  // keep you on the deck: the bulwarks hold you in, and the deck rises and rolls under you
  function hold() {
    const p = player.model.root.position, s = shipNow(), sc = s.scale, sin = Math.sin(s.a), cos = Math.cos(s.a);
    const dx = p.x - s.x, dz = p.z - s.z;
    let lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
    if (atHelm && !passenger) { lx = 0; lz = HELM_Z * sc; }
    else {
      // open boats let you walk to the ends; decked ships stop clear of the quarterdeck and forecastle
      const open = !!((SHIPS[passenger ? passenger.sid : mineId()] || {}).open);
      const aft = open ? DECK_MAX : 3.72, fwd = open ? DECK_MAX : 4.22;
      lz = clamp(lz, -aft * sc, fwd * sc);
      const hw = deckHalf(lz / sc) * sc;
      lx = clamp(lx, -hw, hw);
    }
    p.set(s.x + sin * lz + cos * lx, s.y + DECK0 * sc, s.z + cos * lz - sin * lx);
  }
  // where you stand on the deck, in hull lengths (across, fore and aft)
  function local() {
    const s = shipNow(), p = player.model.root.position, dx = p.x - s.x, dz = p.z - s.z, sin = Math.sin(s.a), cos = Math.cos(s.a);
    return [(dx * cos - dz * sin) / s.scale, (dx * sin + dz * cos) / s.scale];
  }

  function board() {
    if (Shop.mounted) return say('Leave your horse ashore first', 1.4);
    if (duel) return say('Not while you are fighting', 1.2);
    away();
    aboard = true; atHelm = false; cabin = false; climbRig = null;
    speed = 0; rowWant = rowAmt = rowT = 0;
    set = heel = 0;
    a = a || 0;
    yaw = a;
    player.model.root.rotation.y = a;
    stand(0.45, -3.2);
    GPS.auto = GPS.points.some(w => !w.fresh);   // the crew get under way if you have a waypoint
    playerView();
    say('W A S D: walk the deck   F at the helm: take the helm   F at the hatch: go below   X: crew sail to your waypoint   F near shore: go ashore', 6);
    Sound.accept();
  }
  // take the helm to sail yourself, or leave it for the crew
  function takeHelm(on) {
    if (!aboard || passenger || cabin || climbRig) return false;
    on = !!on;
    if (on === atHelm) return false;
    if (on) {
      atHelm = true; GPS.stop();
      player.model.root.rotation.y = yaw = a;
      hold();
      say('You take the helm.  W S: sail up and down   A D: steer   Q E: trim   Shift: oars   F: let the crew take her', 4.5);
    } else {
      atHelm = false;
      if (GPS.points.some(w => !w.fresh)) GPS.auto = true;
      say(GPS.auto ? 'You leave the helm. The crew sail her.' : 'You leave the helm.', 1.8);
    }
    return true;
  }
  function ashore() {
    if (passenger) return leaveRide(false);
    if (cabin) return;
    const to = shore();
    if (!to) return say('No landing here. Bring her nearer the shore.', 1.6);
    aboard = false; atHelm = false; cabin = false; climbRig = null;
    speed = 0; rowWant = rowAmt = rowT = 0;
    GPS.stop();
    player.model.root.position.set(to.x, height(to.x, to.z), to.z);
    keep();
    say(to.name ? `You step ashore at ${to.name}` : 'You step ashore', 1.8);
  }

  /* ---------- saving and restoring a voyage in open water ---------- */
  // the exact spot at sea for the save: ship position and heading, where you stand on deck, the helm, the cabin
  function seaState() {
    if (!aboard || boarding) return null;
    const [lx, lz] = cabin ? [0, 0] : local();
    if (passenger) {
      // riding on a friend's ship: keep the spot at sea too, so a reload never drops you back at the port
      return { x: +passenger.x.toFixed(3), z: +passenger.z.toFixed(3), a: +passenger.a.toFixed(4), sid: passenger.sid,
        guest: passenger.name || 'friend', atHelm: false, cabin, lx: +lx.toFixed(3), lz: +lz.toFixed(3), speed: 0, set: 0, sheet: 0.4,
        yaw: +(((typeof yaw === 'number') ? yaw : passenger.a) || 0).toFixed(4) };
    }
    return {
      x: +x.toFixed(3), z: +z.toFixed(3), a: +a.toFixed(4), sid: mineId(), atHelm, cabin,
      lx: +lx.toFixed(3), lz: +lz.toFixed(3), speed: +speed.toFixed(2), set: +set.toFixed(2), sheet: +sheet.toFixed(2),
      yaw: +(((typeof yaw === 'number') ? yaw : a) || 0).toFixed(4),
    };
  }
  // put the ship back at her saved spot with you aboard, on deck, at the helm or below
  function restoreSea(s) {
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z) || !Number.isFinite(s.a)) return false;
    if (boarding) unlash();
    away();
    if (resting) { resting = null; player.model.root.rotation.set(0, player.model.root.rotation.y, 0); }
    climbRig = null; rowWant = rowAmt = 0; rowT = 0;
    if (voyage) { voyage = null; delete Quests.store.boatVoyage; mine.visible = true; }
    if (!s.guest && s.sid && SHIPS[s.sid] && mineId() !== s.sid) {
      scene.remove(mine); mine.traverse(o => o.geometry && o.geometry.dispose());
      shipId = s.sid; Quests.store.ship = s.sid; mine = buildMine();
    }
    x = s.x; z = s.z; a = s.a;
    aboard = true; passenger = null; atHelm = false; cabin = false;
    speed = Number.isFinite(s.speed) ? s.speed : 0;
    set = clamp(Number.isFinite(s.set) ? s.set : 0, 0, 1);
    sheet = clamp(Number.isFinite(s.sheet) ? s.sheet : 0.5, 0, 1);
    yaw = Number.isFinite(s.yaw) ? s.yaw : a;
    player.model.root.rotation.y = yaw;
    player.state = 'idle'; player.t = 0; player.heading = null;
    place();
    if (s.cabin) goBelow();
    else {
      stand(Number.isFinite(s.lx) ? s.lx : 0.45, Number.isFinite(s.lz) ? s.lz : -3.2);
      if (s.atHelm && !s.guest) { atHelm = true; player.model.root.rotation.y = yaw = a; }
      hold();
      playerView();
    }
    GPS.auto = !atHelm && !s.cabin && !s.guest && GPS.points.some(w => !w.fresh);
    keep();
    return true;
  }

  /* ---------- aboard a friend's ship ---------- */
  function away() {   // off a friend's ship, with no words and no landing
    if (!passenger) return;
    scene.remove(passenger.ship);
    passenger.ship.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    passenger = null;
  }
  function leaveRide(silent) {
    if (!passenger) return;
    climbRig = null;
    if (silent) {
      const was = cabin;
      away(); aboard = atHelm = false; cabin = false; resting = null;
      player.model.root.rotation.set(0, player.model.root.rotation.y, 0);
      if (was) player.model.root.position.set(x - Math.sin(a) * 3, SEA.level + 1.2, z - Math.cos(a) * 3);
      return;
    }
    if (cabin) cabin = false;
    const to = shoreAt(passenger.x, passenger.z, passenger.a);
    if (!to) return say('No landing here. Ask your friend to bring her nearer the shore.', 2.4);
    const was = cabin;
    away(); aboard = atHelm = false; cabin = false; resting = null;
    player.model.root.rotation.set(0, player.model.root.rotation.y, 0);
    if (was) { /* stepping off from the deck below: same landing */ }
    player.model.root.position.set(to.x, height(to.x, to.z), to.z);
    GPS.stop();
    say(to.name ? `You step ashore at ${to.name}` : 'You step ashore', 1.8);
  }
  // what a friend needs to come aboard: the kind of ship
  function boardShare() { return aboard && !passenger && !boarding ? { sid: mineId() } : null; }
  function rideShip(id, info) {
    if (!running || creating || player.state === 'dead') return say('Not now', 1.2);
    if (aboard || boarding) return say('Step off your own ship first', 2);
    if (duel) return say('Not while you are fighting', 1.2);
    if (Shop.mounted) return say('Leave your horse ashore first', 1.4);
    const nm = (info && info.name) || 'your friend', s = Net.shipOf ? Net.shipOf(id) : null;
    if (!s) return say(`${nm} is not aboard a ship right now`, 2.2);
    const sid = info && SHIPS[info.sid] ? info.sid : 'skiff', d = SHIPS[sid], scale = d.scale || 1;
    const ship = Shipyard.make({ type: sid, sail: d.sail, stripe: d.stripe, trim: d.trim, oars: !!d.oars, shields: !!d.shields, cargo: true, open: !!d.open });
    ship.scale.setScalar(scale);
    scene.add(ship);
    passenger = { id, name: nm, ship, sid, scale, x: s.x, z: s.z, a: s.a, y: SEA.level };
    aboard = true; atHelm = false; cabin = false;
    GPS.stop(); GPS.auto = false;
    yaw = passenger.a; player.model.root.rotation.y = yaw;
    ride(passenger.ship, passenger.x, passenger.z, passenger.a, true);
    passenger.y = passenger.ship.position.y;
    stand(0.4, -3.0);
    playerView();
    say(`You step aboard ${nm}'s ship. Walk her deck, or go below to the cabin at the hatch.`, 3);
    Sound.accept();
  }
  // a passenger is carried along with the friend's ship, and can walk her deck
  function updatePassenger(dt) {
    const s = Net.shipOf ? Net.shipOf(passenger.id) : null, p = player.model.root.position, nm = passenger.name;
    if (!s) {   // the friend's ship is gone: into the water, or back on deck if the ship is only out of sight
      const was = cabin || resting, px = passenger.x, pz = passenger.z, pa = passenger.a;
      away(); aboard = atHelm = false; cabin = false; resting = null;
      player.model.root.rotation.set(0, player.model.root.rotation.y, 0);
      player.model.root.position.set(px - Math.sin(pa) * 2, was ? SEA.level + 1.2 : 0.7, pz - Math.cos(pa) * 2);
      say(`${nm}'s ship is gone`, 2.2);
      return;
    }
    const k = 1 - Math.exp(-9 * dt), ox = passenger.x, oz = passenger.z, oa = passenger.a;
    const nx = ox + (s.x - ox) * k, nz = oz + (s.z - oz) * k, na = oa + Math.atan2(Math.sin(s.a - oa), Math.cos(s.a - oa)) * k;
    if (!cabin && !climbRig) {   // carry you along with the deck under your feet, turning with her
      const p = player.model.root.position, sin0 = Math.sin(oa), cos0 = Math.cos(oa);
      const dx = p.x - ox, dz = p.z - oz, lx = dx * cos0 - dz * sin0, lz = dx * sin0 + dz * cos0;
      const sin1 = Math.sin(na), cos1 = Math.cos(na);
      p.x = nx + sin1 * lz + cos1 * lx; p.z = nz + cos1 * lz - sin1 * lx;
    }
    passenger.x = nx; passenger.z = nz; passenger.a = na;
    ride(passenger.ship, passenger.x, passenger.z, passenger.a, true);
    passenger.y = passenger.ship.position.y;
    if (!cabin && !climbRig) hold();
  }

  /* ---------- the cabin below deck ---------- */
  function buildCabin() {
    if (cabinRoom) return;
    const room = new THREE.Group();
    room.position.set(CABIN[0], 0, CABIN[1]);
    scene.add(room);
    const wood = { map: 'wood' }, cloth = { map: 'cloth' };
    const put = (w, h, d, px, py, pz, color, opts, isSolid) => {
      const m = mesh(box(w, h, d), color, room, px, py, pz, opts);
      m.castShadow = false;
      if (isSolid) { solid(CABIN[0] + px, CABIN[1] + pz, w, d, h); cabinWalls.push(solids[solids.length - 1]); }
      return m;
    };
    const hw = CABIN_HW, hd = CABIN_HD, H = CABIN_H;
    // the deck planks of the cabin floor
    for (let i = 0; i < 10; i++) put(hw * 2, 0.06, hd * 2 / 10, 0, -0.03, -hd + (i + 0.5) * hd * 2 / 10, [0x8a5c34, 0x7c5332, 0x93663c][i % 3], wood);
    // the hull sides, deckhead and ribs, all of timber
    put(hw * 2, H, 0.3, 0, H / 2, -hd - 0.15, 0x6a4426, wood, true);
    put(hw * 2, H, 0.3, 0, H / 2, hd + 0.15, 0x6a4426, wood, true);
    put(0.3, H, hd * 2, -hw - 0.15, H / 2, 0, 0x74502e, wood, true);
    put(0.3, H, hd * 2, hw + 0.15, H / 2, 0, 0x74502e, wood, true);
    for (const z of [-2.4, -0.8, 0.8, 2.4]) for (const side of [-1, 1]) put(0.16, H, 0.22, side * (hw - 0.08), H / 2, z, 0x4a2e18, wood);
    put(hw * 2 + 0.6, 0.12, hd * 2 + 0.6, 0, H + 0.06, 0, 0x8a5c34, wood);
    for (const z of [-2.2, -1.1, 0, 1.1, 2.2]) put(hw * 2, 0.16, 0.18, 0, H - 0.08, z, 0x4a2e18, wood);
    // the companion ladder up to the hatch, with daylight from the deck above
    const [lx, lz] = LADDER_AT;
    for (const side of [-1, 1]) put(0.07, 2.6, 0.07, lx + side * 0.28, 1.3, lz, 0x8a5c34, wood);
    for (let i = 0; i < 6; i++) put(0.6, 0.05, 0.07, lx, 0.3 + i * 0.4, lz, 0x6a4424, wood);
    put(1.1, 0.04, 1.0, lx, H - 0.03, lz, 0xbfe0f0, { glow: 0x6a8aa0 });
    solid(CABIN[0] + lx, CABIN[1] + lz, 0.74, 0.2, 2.6); cabinWalls.push(solids[solids.length - 1]);
    // a rug down the middle (three layers that stack without fighting), and lamps on the ribs
    put(1.5, 0.012, 3.4, 0, 0.008, 0.4, 0x7a2a22, cloth);
    put(1.2, 0.012, 3.0, 0, 0.02, 0.4, 0xd0a857, cloth);
    put(0.9, 0.012, 2.6, 0, 0.032, 0.4, 0x243a63, cloth);
    for (const side of [-1, 1]) for (const z of [-1.9, 1.0]) {
      put(0.1, 0.24, 0.16, side * (hw - 0.22), 1.95, z, 0xc9a45c, STEEL);
      mesh(new THREE.ConeGeometry(0.05, 0.16, 8), 0xffb347, room, side * (hw - 0.42), 2.05, z, { glow: 0xff9a30 });
    }
    // stores in the corners: barrels and crates
    for (const [bx, bz] of [[-3.85, -2.65], [3.85, -2.65], [-3.9, 2.55], [3.9, 2.55]]) {
      const jar = mesh(cyl(0.36, 0.32, 0.86, 14), 0x7a5230, room, bx, 0.43, bz, wood);
      jar.castShadow = false;
      solid(CABIN[0] + bx, CABIN[1] + bz, 0.64, 0.64, 0.86); cabinWalls.push(solids[solids.length - 1]);
    }
    put(0.8, 0.62, 0.62, -3.3, 0.31, -1.75, 0x8a5c34, wood, true);
    put(0.64, 0.5, 0.56, 3.35, 0.25, -1.85, 0x93663c, wood, true);
    // the two square-board tables, chess to port and checkers to starboard, each with a board and pieces set out
    for (const [kind, at] of [['chess', CHESS_AT], ['checkers', CHECKERS_AT]]) {
      const tx = at[0], tz = at[1], sq = 0.74 / 8;
      put(1.06, 0.08, 0.86, tx, 0.76, tz, 0x8a5c34, wood, true);
      for (const dx of [-0.44, 0.44]) for (const dz of [-0.32, 0.32]) put(0.08, 0.72, 0.08, tx + dx, 0.36, tz + dz, 0x6a4424, wood);
      put(0.76, 0.05, 0.76, tx, 0.825, tz, kind === 'chess' ? 0xe6d8b8 : 0xd9b98a, wood);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) put(sq, 0.012, sq, tx - 0.37 + (i + 0.5) * sq, 0.852, tz - 0.37 + (j + 0.5) * sq, kind === 'chess' ? 0x6a4424 : 0x9a3b2c, wood);
      const px0 = i => tx - 0.37 + (i + 0.5) * sq, pz0 = j => tz - 0.37 + (j + 0.5) * sq;
      if (kind === 'chess') {
        const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
        const piece = (px, pz, color, key) => {
          const tall = key === 'K' ? 0.2 : key === 'Q' ? 0.18 : key === 'P' ? 0.09 : 0.15, wide = key === 'P' ? 0.019 : 0.024;
          mesh(cyl(wide, wide + 0.006, tall, 8), color, room, px, 0.86 + tall / 2, pz, STEEL);
          mesh(ball(wide + 0.004, 8), color, room, px, 0.865 + tall, pz, STEEL);
        };
        for (let i = 0; i < 8; i++) for (const side of [0, 1]) {
          const color = side ? 0xf0e6cc : 0x2a2420;
          piece(px0(i), pz0(side ? 7 : 0), color, back[i]);
          piece(px0(i), pz0(side ? 6 : 1), color, 'P');
        }
      } else {
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 && (j < 3 || j > 4)) {
          const col = j < 3 ? 0x8a1f18 : 0xe8dcc0;
          mesh(cyl(sq * 0.32, sq * 0.36, 0.07, 12), col, room, px0(i), 0.895, pz0(j), STEEL);
        }
      }
      // stools on the near side for you and a friend
      for (const dx of [-0.28, 0.28]) {
        put(0.36, 0.06, 0.36, tx + dx, 0.48, tz + 0.84, 0x8a5c34, wood);
        put(0.09, 0.46, 0.09, tx + dx, 0.23, tz + 0.84, 0x6a4424, wood);
        solid(CABIN[0] + tx + dx, CABIN[1] + tz + 0.84, 0.34, 0.34, 0.5); cabinWalls.push(solids[solids.length - 1]);
      }
    }
    // the third gaming table, forward of the chess table: nine men's morris, with three rings and spokes on the board
    {
      const tx = MORRIS_AT[0], tz = MORRIS_AT[1], step = 0.12;
      const px = (r, c) => tx + (c - 3) * step, pz = (r, c) => tz + (r - 3) * step;
      const MP = [[0, 0], [0, 3], [0, 6], [1, 1], [1, 3], [1, 5], [2, 2], [2, 3], [2, 4], [3, 0], [3, 1], [3, 2], [3, 4], [3, 5], [3, 6], [4, 2], [4, 3], [4, 4], [5, 1], [5, 3], [5, 5], [6, 0], [6, 3], [6, 6]];
      const ADJ = [[1, 9], [0, 2, 4], [1, 14], [4, 10], [1, 3, 5, 7], [4, 13], [7, 11], [4, 6, 8], [7, 12], [0, 10, 21], [3, 9, 11, 18], [6, 10, 15], [8, 13, 17], [5, 12, 14, 20], [2, 13, 23], [11, 16], [15, 17, 19], [12, 16], [10, 19], [16, 18, 20, 22], [13, 19], [9, 22], [19, 21, 23], [14, 22]];
      put(1.06, 0.08, 0.86, tx, 0.76, tz, 0x8a5c34, wood, true);
      for (const dx of [-0.44, 0.44]) for (const dz of [-0.32, 0.32]) put(0.08, 0.72, 0.08, tx + dx, 0.36, tz + dz, 0x6a4424, wood);
      put(0.78, 0.05, 0.78, tx, 0.825, tz, 0xe6d8b8, wood);
      for (let i = 0; i < 24; i++) for (const j of ADJ[i]) if (j > i) {
        const [r1, c1] = MP[i], [r2, c2] = MP[j];
        if (r1 === r2) put(Math.abs(c2 - c1) * step + 0.014, 0.008, 0.018, (px(r1, c1) + px(r2, c2)) / 2, 0.855, pz(r1, c1), 0x4a2e18, wood);
        else put(0.018, 0.008, Math.abs(r2 - r1) * step + 0.014, px(r1, c1), 0.855, (pz(r1, c1) + pz(r2, c2)) / 2, 0x4a2e18, wood);
      }
      const white = [0, 1, 3, 4, 6, 9, 10, 15, 16], black = [2, 5, 8, 12, 13, 14, 17, 19, 22];
      for (const i of white) mesh(cyl(0.034, 0.038, 0.045, 12), 0xe8dcc0, room, px(MP[i][0], MP[i][1]), 0.88, pz(MP[i][0], MP[i][1]), STEEL);
      for (const i of black) mesh(cyl(0.034, 0.038, 0.045, 12), 0x3a2420, room, px(MP[i][0], MP[i][1]), 0.88, pz(MP[i][0], MP[i][1]), STEEL);
      for (const dx of [-0.28, 0.28]) {
        put(0.36, 0.06, 0.36, tx + dx, 0.48, tz + 0.84, 0x8a5c34, wood);
        put(0.09, 0.46, 0.09, tx + dx, 0.23, tz + 0.84, 0x6a4424, wood);
        solid(CABIN[0] + tx + dx, CABIN[1] + tz + 0.84, 0.34, 0.34, 0.5); cabinWalls.push(solids[solids.length - 1]);
      }
    }
    // a real bed in the free corner behind the checkers table: timber frame, mattress, pillow and blanket
    const bx = BED_AT[0], bz = BED_AT[1];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(0.11, 0.62, 0.11, bx + sx * 1.0, 0.31, bz + sz * 0.42, 0x4a2e18, wood);
    put(0.08, 0.76, 0.94, bx - 1.02, 0.58, bz, 0x6a4426, wood);
    put(0.06, 0.52, 0.94, bx + 1.02, 0.46, bz, 0x6a4426, wood);
    put(0.12, 0.1, 1.0, bx - 1.02, 0.98, bz, 0x4a2e18, wood);
    put(0.12, 0.1, 1.0, bx + 1.02, 0.74, bz, 0x4a2e18, wood);
    for (const sz of [-1, 1]) put(1.98, 0.18, 0.07, bx, 0.36, bz + sz * 0.43, 0x6a4426, wood);
    put(1.94, 0.2, 0.8, bx, 0.47, bz, 0xe6dac2, cloth);   // mattress
    const pillow = mesh(sphereG(0.3, 14, 8), 0xf2ead6, room, bx - 0.66, 0.64, bz, cloth);   // soft pillow at the head
    pillow.scale.set(0.95, 0.3, 1.2);
    put(1.24, 0.07, 0.86, bx + 0.34, 0.6, bz, 0x7a2a2c, cloth);   // red blanket
    put(1.24, 0.05, 0.88, bx + 0.34, 0.64, bz, 0x8f3436, cloth);
    put(0.07, 0.1, 0.88, bx - 0.27, 0.63, bz, 0xd9b45a, cloth);   // gold stripe and folded white cuff
    put(0.16, 0.085, 0.88, bx - 0.2, 0.655, bz, 0xefe4cc, cloth);
    for (const sz of [-1, 1]) {
      put(1.24, 0.3, 0.035, bx + 0.34, 0.5, bz + sz * 0.445, 0x7a2a2c, cloth);
      put(1.24, 0.05, 0.045, bx + 0.34, 0.655, bz + sz * 0.445, 0xd9b45a, cloth);
    }
    put(0.035, 0.34, 0.88, bx + 0.945, 0.52, bz, 0x7a2a2c, cloth);
    solid(CABIN[0] + bx, CABIN[1] + bz, 2.12, 0.96, 0.9); cabinWalls.push(solids[solids.length - 1]);
    cabinRoom = room;
  }
  // keep you between the hull walls below deck, clear of the furniture and ladder
  function cabinKeep() {
    if (!cabin) return;
    const p = player.model.root.position;
    p.x = clamp(p.x, CABIN[0] - CABIN_HW + 0.38, CABIN[0] + CABIN_HW - 0.38);
    p.z = clamp(p.z, CABIN[1] - CABIN_HD + 0.38, CABIN[1] + CABIN_HD - 0.38);
    pushOut(p, 0.36);
    p.y = 0;
  }
  // lying in the bed: a fade opens on the player on their back, breathing and slowly healing
  function lieOnBed(snap) {
    const r = player.model.root;
    r.position.set(CABIN[0] + BED_AT[0] + 0.93, BED_TOP + 0.14, CABIN[1] + BED_AT[1] + 0.03);
    r.rotation.order = 'YXZ';
    r.rotation.set(-Math.PI / 2, Math.PI / 2, 0);   // on the back along the bunk, head on the pillow
    player.target = REST_POSE; player.ease = 5;
    if (snap) { for (const k in REST_POSE) player.pose[k] = REST_POSE[k]; player.snap = true; }
  }
  function cabinFade(dark, secs) {
    const el = document.getElementById('fade'); if (!el) return;
    el.style.transition = 'none'; el.style.opacity = dark;
    void el.offsetWidth;
    el.style.transition = `opacity ${secs}s`; el.style.opacity = 0;
  }
  function restInBed() {
    if (!cabin || !aboard || resting) return;
    if (player.hp >= player.maxHp - 0.5) return say('You are not hurt', 1.4);
    resting = { t: 0, tick: 0, gain: 0, shown: Math.round(player.hp) };
    player.state = 'idle'; player.t = 0; player.heading = null; player.moving = 0;
    lieOnBed(true);
    cabinFade(1, 1.15);
    say('You lie down in the bed', 1.4);
    if (typeof Sound !== 'undefined' && Sound.accept) Sound.accept();
  }
  function wake(full) {
    if (!resting) return;
    const wasFull = full || player.hp >= player.maxHp - 0.01;
    resting = null;
    if (wasFull) player.hp = player.maxHp;
    yaw = 0;
    const r = player.model.root;
    r.rotation.order = 'YXZ';
    r.rotation.set(0, yaw, 0);   // stand up beside the bed
    r.position.set(CABIN[0] + BED_AT[0], 0, CABIN[1] + BED_AT[1] + 0.95);
    player.state = 'idle'; player.t = 0; player.heading = null; player.target = POSE.guard; player.ease = 12;
    cabinFade(0.8, 0.8);
    if (wasFull) { say(`You wake rested. Health ${Math.round(player.hp)} / ${player.maxHp}`, 2.6); if (typeof Sound !== 'undefined' && Sound.accept) Sound.accept(); }
    else say('You get up from the bed', 1.3);
  }
  function restStep(dt) {
    resting.t += dt;
    const p = player, before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + REST_RATE * dt);
    resting.gain += p.hp - before;
    lieOnBed(false);
    player.model.root.position.y = BED_TOP + 0.14 + Math.sin(resting.t * 1.7) * 0.006;   // slow breathing
    if (resting.t < 0.45) return;   // let the fade open first
    if (p.hp >= p.maxHp - 0.001) { p.hp = p.maxHp; wake(true); return; }
    const shownHp = Math.round(p.hp);
    if (shownHp !== resting.shown) {   // the rest message stays up and counts health as it climbs
      resting.shown = shownHp;
      say(`Resting in bed — health ${shownHp} / ${p.maxHp}`, 1.3);
    }
    resting.tick += dt;
    if (resting.tick >= 0.85) {
      resting.tick = 0;
      const n = Math.max(1, Math.round(resting.gain));
      resting.gain = 0;
      if (typeof floatText === 'function') floatText(`+${n} health`, '#9be08f');
    }
  }
  function goBelow() {
    if (!aboard || cabin || boarding || climbRig) return;
    if (atHelm) { atHelm = false; if (!passenger && GPS.points.some(w => !w.fresh)) GPS.auto = true; }
    buildCabin();
    cabin = true;
    player.model.root.position.set(CABIN[0], 0, CABIN[1] + 1.4);
    yaw = Math.PI; player.model.root.rotation.y = Math.PI;
    player.state = 'idle'; player.t = 0; player.heading = null;
    playerView(3.0, 2.3, 1.5);
    camPos.x = clamp(camPos.x, CABIN[0] - CABIN_HW + 0.35, CABIN[0] + CABIN_HW - 0.35);   // keep the camera inside the hull
    camPos.z = clamp(camPos.z, CABIN[1] - CABIN_HD + 0.3, CABIN[1] + CABIN_HD - 0.3);
    camLook.set(0, 1.4, -1).add(player.model.root.position);
    camLook.x = CABIN[0]; camLook.z = Math.min(camLook.z, CABIN[1] + 1.2);
    say(passenger ? `Below deck in ${passenger.name}'s cabin.  F at a table: chess, checkers or nine men's morris.  F at the bed: rest.` : 'Below deck.  F at a table: chess, checkers or nine men\'s morris.  F at the bed: rest.  F at the ladder: go up.', 2.8);
  }
  function goUp() {
    if (!aboard || !cabin || resting) return;
    climbRig = null;
    cabin = false;
    yaw = passenger ? passenger.a : a;
    player.model.root.rotation.y = yaw;
    stand(0, HATCH_Z - 1.1);
    playerView();
    say('On deck', 1.2);
  }
  const openGame = kind => { if (typeof BoardGames !== 'undefined' && BoardGames.open) BoardGames.open(kind); };

  /* ---------- the rigging: climb the shrouds up to the crow's nest ---------- */
  const climbSid = () => (passenger ? passenger.sid : shipId);
  const shipOf = () => (passenger ? passenger.ship : mine);
  function placeClimber(dt) {
    if (!climbRig) return;
    const ship = shipOf(), side = climbRig.side, sid = climbSid();
    ship.updateMatrixWorld();
    const lp = Shipyard.climbPoint(sid, side, climbRig.t);
    player.model.root.position.copy(lp).applyMatrix4(ship.matrixWorld);
    // stand upright on the rolling hull, face the ropes, and turn outward at the nest
    const r = player.model.root.rotation;
    r.order = 'YXZ';
    r.set(ship.rotation.x, ship.rotation.y + Shipyard.climbAngle(sid, side, climbRig.t), ship.rotation.z);
    if (climbRig.moving) climbRig.phase = (climbRig.phase || 0) + dt * 8.5;
    const sw = Math.sin(climbRig.phase || 0), ph = climbRig.phase || 0, t = climbRig.t;
    const onRopes = Math.min(1, Math.max(0, (t - 0.06) / 0.08)) * (1 - Math.min(1, Math.max(0, (t - 0.9) / 0.06)));
    const pose = player._climbPose || (player._climbPose = {});
    Object.assign(pose, { rs: (-2.15 - sw * 0.42) * onRopes, re: (-0.65 - Math.max(0, sw) * 0.3) * onRopes, rw: 0.12 * (1 - onRopes), ro: -0.18 * onRopes,
      ls: (-2.15 + sw * 0.42) * onRopes, le: (-0.65 - Math.max(0, -sw) * 0.3) * onRopes, lean: 0.04 * onRopes, twist: sw * 0.14 * onRopes,
      crouch: 0.3 * onRopes + Math.max(0, Math.cos(ph)) * 0.18 * onRopes });
    player.target = pose;
    player.moving = 0; player.snap = false;
  }
  function startClimb(side) {
    if (!aboard || boarding || cabin || climbRig) return false;
    if (atHelm) { say('Let the crew take the helm first', 1.4); return false; }
    climbRig = { side: side < 0 ? -1 : 1, t: 0, auto: 0, phase: 0, moving: false };
    player.state = 'idle'; player.heading = null;
    player.model.shield.visible = false;
    const sword = player.model.right.elbow.children[player.model.right.elbow.children.length - 1];
    if (sword) sword.visible = false;
    placeClimber(0);
    say('W S: climb up and down the ropes   F: step onto the deck', 2.6);
    return true;
  }
  function endClimb(silent) {
    if (!climbRig) return;
    const side = climbRig.side;
    climbRig = null;
    player.target = POSE.guard; player.state = 'idle'; player.heading = null;
    player.model.shield.visible = true;
    const sword = player.model.right.elbow.children[player.model.right.elbow.children.length - 1];
    if (sword) sword.visible = true;
    yaw = passenger ? passenger.a : a;
    player.model.root.rotation.set(0, yaw, 0);
    stand(side * 0.75, -1.25);
    hold();
    playerView();
    if (!silent) say('On deck', 1.2);
  }
  function climbStep(dt) {
    if (!climbRig) return;
    const up = keys.KeyW || keys.ArrowUp, down = keys.KeyS || keys.ArrowDown;
    if (up || down) climbRig.auto = 0;
    const dir = climbRig.auto ? climbRig.auto : (up ? 1 : 0) - (down ? 1 : 0);
    const before = climbRig.t;
    climbRig.t = clamp(climbRig.t + dir * 0.3 * dt, 0, 1);
    climbRig.moving = Math.abs(climbRig.t - before) > 1e-5;
    if (climbRig.auto < 0 && climbRig.t <= 0.001) endClimb(false);
    else if (!climbRig.auto && down && !up && climbRig.t <= 0.001 && before > 0) endClimb(false);
  }
  // the climbing camera, worked out in the ship's own frame so it rides the roll and stays clear of the rig
  function climbCam(want, look, zoom, tilt) {
    if (!climbRig) return;
    const ship = shipOf();
    ship.updateMatrixWorld();
    const side = climbRig.side, lp = Shipyard.climbPoint(climbSid(), side, climbRig.t);
    const camL = new THREE.Vector3(side * 6.4 * zoom, Math.max(3.0, lp.y + 1.25 + tilt * 0.45), -4.4 * zoom);
    const lookL = new THREE.Vector3(lp.x - side * 0.5, lp.y + 1.2, lp.z + 0.1);
    want.copy(camL).applyMatrix4(ship.matrixWorld);
    look.copy(lookL).applyMatrix4(ship.matrixWorld);
  }

  /* ---------- sailing ---------- */
  // how well she goes at each angle off the wind: 0 is running before it, 180 is straight into it
  const POLAR = [[0, 0.82], [45, 0.93], [90, 1], [115, 0.82], [135, 0.55], [150, 0.12], [165, -0.04], [180, -0.06]];
  const polar = deg => {
    let k = 1;
    while (k < POLAR.length - 1 && deg > POLAR[k][0]) k++;
    const [a0, v0] = POLAR[k - 1], [a1, v1] = POLAR[k];
    return v0 + (v1 - v0) * clamp((deg - a0) / (a1 - a0), 0, 1);
  };
  const ideal = deg => clamp((145 - deg) / 145, 0, 1);   // how far the sheet should be let out
  const wrap = v => Math.atan2(Math.sin(v), Math.cos(v));
  let set = 0, sheet = 0.5, heel = 0, over = 0, warned = 0, tack = 0;

  // everything the rig and the helm need to know this moment
  function reading() {
    const w = Wind.now(), rel = wrap(w.to - a), off = Math.abs(rel) * 180 / Math.PI;
    const trim = clamp(1 - Math.abs(sheet - ideal(off)) * 1.5, 0.2, 1);
    // +1 when the wind pushes to port (+across), so that is the lee side
    return { ...w, rel, off, trim, lee: Math.sin(rel) >= 0 ? 1 : -1, ideal: ideal(off) };
  }

  function sail(dt) {
    // at the helm your keys work the ship; on foot the crew sail her to the waypoint (X starts or stops them)
    const hand = atHelm;
    const up = hand && (keys.KeyW || keys.ArrowUp), down = hand && (keys.KeyS || keys.ArrowDown), row = hand && (keys.ShiftLeft || keys.ShiftRight);
    let turn = hand ? (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0) : 0;
    if (hand && (up || down || turn)) GPS.stop();
    if (hand) {
      set = clamp(set + ((up ? 1 : 0) - (down ? 1 : 0)) * 0.8 * dt, 0, 1);
      sheet = clamp(sheet + ((keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0)) * 0.6 * dt, 0, 1);
    }
    const r = reading();
    let want;
    if (!hand) {
      // the crew sail her for you: safely, never as well as a good hand, and at the oars when the wind is foul
      const to = GPS.auto ? GPS.steer() : null;
      if (to && to.lengthSq() > 0.01) {
        const bend = wrap(Math.atan2(to.x, to.z) - a);
        turn = clamp(bend * 2, -1, 1);
        set += clamp((r.force > 1.1 ? 0.7 : 1) - set, -dt, dt);
        sheet += clamp(r.ideal - sheet, -dt, dt);
        want = Math.max(9, TOP * polar(r.off) * set * Math.min(1.2, r.force) * 0.75) * clamp(1 - Math.abs(bend) * 0.55, 0.3, 1);
        rowWant = (r.off >= 138 || r.force < 0.5) ? 1 : 0;   // foul wind or a flat calm: out oars
        if (rowWant) want = Math.max(want, 9.2);
      } else {   // no waypoint to steer for: the crew furl the sail and keep her hove-to
        rowWant = 0;
        set = Math.max(0, set - 0.9 * dt);
        sheet += clamp(r.ideal - sheet, -dt, dt);
        want = set < 0.05 ? 1.6 * r.force * Math.cos(r.rel) : TOP * polar(r.off) * r.trim * set * 0.3;
      }
    } else {
      want = TOP * polar(r.off) * r.trim * set * Math.min(1.2, r.force);
      rowWant = row ? 1 : 0;
      if (row) want = Math.max(want, 9.5);                       // out oars: the crew row her along
      else if (set < 0.05) want = down ? -4 : 1.6 * r.force * Math.cos(r.rel);   // back water, or drift
      else if (down && speed < 1) want = Math.min(want, -3);
    }
    // oars ease out and in, and pull together in a steady stroke
    rowAmt += clamp(rowWant - rowAmt, -dt * 1.8, dt * 1.8);
    if (rowAmt > 0.02) rowT += dt * 2.6;

    // too much cloth for the wind lays her over
    const press = set * r.force * (0.45 + 0.55 * Math.abs(Math.sin(r.rel))) * (1 + Math.max(0, r.ideal - sheet) * 0.7);
    heel += (press - heel) * Math.min(1, 2 * dt);
    warned -= dt;
    if (heel > 1.05 && !GPS.auto) {
      want *= 0.6;
      over += dt;
      if (warned <= 0) { say('She is heeling hard. Reef with S, or let out the sheet with E', 2); warned = 4; shake = 0.12; }
      if (over > 5) { set = 0.3; over = 0; shake = 0.25; say('Water over the side! The crew let the sail fly', 2.4); }
    } else over = Math.max(0, over - dt);

    // she gathers way slowly and carries it, which is what takes her through a turn
    speed += clamp(want - speed, -(down || Math.abs(want) < 0.5 ? 4 : 2.4) * dt, 3.6 * dt);

    // the steering oar needs water running past it
    const na = a + turn * dt * (0.22 + 0.75 * Math.min(1, Math.abs(speed) / 8) + (rowAmt > 0.3 ? 0.3 : 0));
    if (na !== a && afloat(x, z, na)) {
      const before = wrap(w0(r) - a), after = wrap(w0(r) - na);
      a = na;
      if (set > 0.3 && before * after < 0 && !GPS.auto) {
        const headOn = Math.abs(after) > Math.PI / 2;
        say(headOn ? 'Coming about' : 'The yard swings across', 1.1);
        if (!headOn) shake = 0.08;
      }
    }

    // and she slips to leeward when the wind is on her side
    const slip = set * r.force * Math.abs(Math.sin(r.rel)) * 1.5 * (GPS.auto ? 0.2 : 1);
    const sx = Math.sin(w0(r)) * slip * dt, sz = Math.cos(w0(r)) * slip * dt;
    if (afloat(x + sx, z + sz, a)) { x += sx; z += sz; }

    const step = speed * dt;
    const nx = x + Math.sin(a) * step, nz = z + Math.cos(a) * step;
    if (afloat(nx, nz, a)) { x = nx; z = nz; return; }
    // glance off a bank and keep going if you can
    for (const bend of [0.12, -0.12, 0.3, -0.3, 0.55, -0.55]) {
      const ba = a + bend, bx = x + Math.sin(ba) * step, bz = z + Math.cos(ba) * step;
      if (!afloat(bx, bz, ba)) continue;
      a = ba; x = bx; z = bz; speed *= 1 - Math.abs(bend) * 0.5;
      return;
    }
    if (Math.abs(speed) > 4 && noted <= 0) { say('Shallow water', 1); noted = 2; shake = 0.1; }
    speed = 0;
  }
  const w0 = r => r.to;

  // the sail shows what you are doing with it, and she heels to the breeze
  function dress() {
    const rig = mine.userData.sail, r = reading(), t = performance.now() / 1000, sailing = aboard && !passenger;
    if (!boarding && rig) rig.visible = true;
    if (mine.userData.flag) mine.userData.flag.visible = !boarding;
    if (typeof Shipyard.dress === 'function') {
      Shipyard.dress(mine, { set: sailing ? set : 1, sheet: sailing ? sheet : 0.4, lee: r.lee, force: r.force, time: t, aboard: sailing,
        row: sailing ? rowAmt : 0, rowT });
    }
    const oars = mine.userData.oars;
    if (oars) oars.visible = !boarding && (rowAmt > 0.02 || !sailing);
    if (sailing) mine.rotation.z -= r.lee * Math.min(1.4, heel) * Math.abs(Math.sin(r.rel)) * 0.13;
  }

  /* ---------- the rig, on screen ---------- */
  const panel = document.createElement('div');
  panel.id = 'helm';
  panel.innerHTML = '<canvas width="220" height="220"></canvas><p></p><p></p><div></div>';
  document.body.append(panel);
  const dial = panel.querySelector('canvas').getContext('2d'), [line1, line2] = panel.querySelectorAll('p');
  for (const [name, code] of [['Sail up', 'KeyW'], ['Sail down', 'KeyS'], ['Haul in', 'KeyQ'], ['Let out', 'KeyE'], ['Port', 'KeyA'], ['Starboard', 'KeyD']]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    const let_go = () => { keys[code] = false; };
    b.addEventListener('pointerdown', e => { e.preventDefault(); keys[code] = true; });
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(type, let_go);
    panel.querySelector('div').append(b);
  }
  let shown = false, drawn = 0;
  function helm(dt) {
    const show = aboard && atHelm && !passenger && !cabin && !mapOpen && !Quests.talking;
    if (show !== shown) { shown = show; panel.style.display = show ? 'block' : 'none'; }
    if (!show || (drawn -= dt) > 0) return;
    drawn = 0.1;
    const r = reading(), g = dial, c = 110;
    g.clearRect(0, 0, 220, 220);
    g.save();
    g.translate(c, c);
    g.fillStyle = 'rgba(30,20,12,.85)';
    g.beginPath(); g.arc(0, 0, 104, 0, 7); g.fill();
    // the water she cannot sail into, as seen from her own deck (bow at the top, port on the left)
    const at = ang => [-Math.sin(ang), -Math.cos(ang)];
    const eye = r.rel + Math.PI;   // where the wind comes from
    g.fillStyle = 'rgba(160,50,36,.45)';
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 100, -Math.PI / 2 - eye - 0.6, -Math.PI / 2 - eye + 0.6); g.fill();
    // the hull
    g.fillStyle = '#a27c50';
    g.beginPath(); g.moveTo(0, -52); g.quadraticCurveTo(24, -6, 14, 42); g.lineTo(-14, 42); g.quadraticCurveTo(-24, -6, 0, -52); g.fill();
    // the yard: its after end goes to leeward
    const boom = r.lee * (0.12 + 1.15 * sheet), good = r.lee * (0.12 + 1.15 * r.ideal);
    const spar = (ang, len, style, width) => {
      g.strokeStyle = style; g.lineWidth = width; g.lineCap = 'round';
      g.beginPath(); g.moveTo(Math.sin(ang) * 26, -Math.cos(ang) * 26); g.lineTo(-Math.sin(ang) * len, Math.cos(ang) * len); g.stroke();
    };
    spar(good, 62, 'rgba(150,220,130,.55)', 4);
    spar(boom, 56, set < 0.05 ? '#6a5a40' : '#f2ead2', 3 + 7 * set);
    // the wind, coming in
    const [wx, wy] = at(eye);
    g.strokeStyle = g.fillStyle = '#8fd0ff'; g.lineWidth = 3 + 3 * r.force;
    g.beginPath(); g.moveTo(wx * 100, wy * 100); g.lineTo(wx * 68, wy * 68); g.stroke();
    g.beginPath(); g.moveTo(wx * 54, wy * 54); g.lineTo(wx * 72 - wy * 11, wy * 72 + wx * 11); g.lineTo(wx * 72 + wy * 11, wy * 72 - wx * 11); g.fill();
    // north
    const [nx, ny] = at(Math.PI - a);
    g.fillStyle = '#f6ead2'; g.font = 'bold 15px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', nx * 90, ny * 90);
    g.restore();
    line1.textContent = `Wind ${Wind.from(r.to)}, ${Wind.word(r.force)}${r.gust ? ', gusting' : ''}   ${Math.round(Math.abs(speed) * 0.55)} knots`;
    const state = set < 0.05 ? (keys.ShiftLeft || keys.ShiftRight ? 'Rowing' : 'Sail furled: W to raise it')
      : r.off > 143 ? 'Head to wind: turn away, or Shift to row'
      : heel > 1.05 ? 'Heeling hard: reef'
      : r.trim > 0.85 ? 'Drawing well' : sheet < r.ideal ? 'Let the sheet out (E)' : 'Haul the sheet in (Q)';
    line2.textContent = state;
  }

  /* ---------- pirates ---------- */
  const PIRATE = { name: 'Pirate', hp: 55, dmg: 13, wind: 0.65, pause: [0.8, 1.7], guard: 0.25, combo: 2, speed: 2.4,
    look: { tunic: 0x2a2622, armor: 0x4a3a2a, trousers: 0x302a24, head: 'turban', cloth: 0x6a1c14, beard: 0x1c120a, shield: 0x3a2a22, shieldSize: 0.24, sword: 'sabre' } };
  function hail() {   // a black sail on the horizon
    for (let i = 0; i < 12; i++) {
      const t = a + rand(-1.6, 1.6), px = x + Math.sin(t) * 130, pz = z + Math.cos(t) * 130;
      if (!afloat(px, pz, t) || SEA.inland(px, pz) > -110) continue;
      const men = [0, 1, 2].map(i => {
        const man = newFighter({ ...PIRATE.look, head: i === 1 ? 'hood' : 'turban' }, 34, px, pz);
        man.snap = true;
        applyPose(man, 0.1);
        return { model: man.model, hp: 34, wait: rand(2, 4) };
      });
      pirate = { ship: build(0x35302e, { stripe: 0x6a1c14, planks: [0x40302a, 0x332722], trim: 0x6a1c14, oars: true, shields: true, cargo: false }), men, x: px, z: pz, a: t + Math.PI, sinking: 0 };
      say('Pirates! Take up your bow with Z, or come alongside and board them', 4);
      Sound.horn();
      return;
    }
  }
  function scrap() {
    if (!pirate) return;
    scene.remove(pirate.ship);
    pirate.ship.traverse(o => o.geometry && o.geometry.dispose());
    for (const m of pirate.men) removeFighter(m.model);
    pirate = null;
  }
  const crewSpot = i => {
    const along = [2.4, -0.2, -2.6][i], across = [-0.7, 0.8, -0.3][i], fx = Math.sin(pirate.a), fz = Math.cos(pirate.a);
    return [pirate.x + fx * along + fz * across, pirate.z + fz * along - fx * across];
  };
  function beaten() {
    Quests.earn(PIRATE_REWARD);
    Net.reward(PIRATE_REWARD);
    Sound.fanfare();
    say(`The pirates are beaten  +${PIRATE_REWARD} silver`, 3);
    wait = rand(70, 130);
  }

  function prowl(dt) {
    const s = pirate;
    if (!s) {
      if (aboard && !passenger && !boarding && SEA.inland(x, z) < -130 && (wait -= dt) <= 0) { wait = rand(70, 130); hail(); }
      return;
    }
    const dx = x - s.x, dz = z - s.z, far = Math.hypot(dx, dz);
    if (s.sinking) {
      s.sinking += dt;
      s.ship.position.y -= dt * 0.55;
      s.ship.rotation.z += dt * 0.09;
      for (const m of s.men) m.model.root.position.y -= dt * 0.55;
      if (s.sinking > 7) scrap();
      return;
    }
    if (far > 330 || ((!aboard || passenger) && !boarding) || player.state === 'dead') { scrap(); return; }
    if (!boarding) {
      // close to bowshot, then run alongside
      const to = Math.atan2(dx, dz), want = far > 22 ? to : to + Math.PI / 2;
      s.a += clamp(Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a)), -0.55 * dt, 0.55 * dt);
      const v = far > 60 ? 17 : far > 16 ? 10 : 3;
      const nx = s.x + Math.sin(s.a) * v * dt, nz = s.z + Math.cos(s.a) * v * dt;
      if (afloat(nx, nz, s.a) && Math.hypot(x - nx, z - nz) > 9) { s.x = nx; s.z = nz; }
    }
    ride(s.ship, s.x, s.z, s.a, !boarding);
    if (!boarding) {
      s.rowT = (s.rowT || 0) + dt * 2.6;
      Shipyard.dress(s.ship, { set: 1, sheet: 0.55, lee: 1, force: 0.85, time: performance.now() / 1000, aboard: false, row: 1, rowT: s.rowT });
    }
    s.men.forEach((m, i) => {
      if (m.hp <= 0 || m.gone) return;
      const [px, pz] = crewSpot(i);
      m.model.root.position.set(px, DECK0 + s.ship.position.y, pz);
      m.model.root.rotation.y = Math.atan2(player.model.root.position.x - px, player.model.root.position.z - pz);
      if (boarding || far > 48 || (m.wait -= dt) > 0) return;
      m.wait = rand(2.6, 4.6);
      const from = m.model.root.position.clone().setY(DECK0 + s.ship.position.y + 1.5), t = player.model.root.position;
      const way = new THREE.Vector3(t.x - from.x + rand(-2.4, 2.4), 0, t.z - from.z + rand(-2.4, 2.4));
      const d = way.length();
      Arms.fly(from.addScaledVector(way.normalize(), 0.7), way, d, t.y + 1.2 - from.y, 34, 8, false);
      Sound.loose();
    });
  }

  // the crew your arrows can find, before anyone has boarded
  const crew = () => !pirate || pirate.sinking || boarding ? [] : pirate.men.filter(m => m.hp > 0).map(m => ({ pos: m.model.root.position, hit: power => {
    m.hp -= power;
    burst(m.model.root.position.clone().setY(DECK0 + (pirate ? pirate.ship.position.y : SEA.level) + 1.3), 0xb3261c, 10);
    sfx.hit();
    if (m.hp > 0) return;
    m.model.body.rotation.x = -1.5;
    m.model.body.position.y = 0.2;
    if (pirate.men.every(o => o.hp <= 0)) { pirate.sinking = 0.01; beaten(); }
  } }));

  function wound(power) {   // one of their arrows finds you
    if (player.state === 'dead') return;
    player.hp = Math.max(0, player.hp - power * Gear.harm());
    burst(player.model.root.position.clone().setY(player.model.root.position.y + 1.3), 0xb3261c, 10);
    sfx.hit();
    shake = 0.16;
    if (player.hp <= 0) Battle.die(player);
  }

  // both ships lashed side by side, their decks one fighting floor
  function lash() {
    const s = pirate, rx = Math.cos(a), rz = -Math.sin(a);
    const side = (s.x - x) * rx + (s.z - z) * rz > 0 ? 1 : -1;
    const gap = 4.4 * Math.max(1, shipScale) + 1.4;
    s.x = x + rx * side * gap;
    s.z = z + rz * side * gap;
    s.a = a;
    s.ship.position.set(s.x, SEA.level, s.z);
    s.ship.rotation.y = a;
    speed = 0;
    const deck = { x: (x + s.x) / 2, z: (z + s.z) / 2, a, hx: Math.min(5.4, 3.9 + Math.max(0, shipScale - 1) * 6), hz: 4.2 * Math.max(1, shipScale * 0.85), y: DECK };
    PLATFORMS.push(deck);
    const plank = part(new THREE.BoxGeometry(1.6, 0.14, 2.4), dark, scene, deck.x, DECK - 0.1, deck.z);
    plank.rotation.y = a;
    boarding = { deck, plank };
    mine.userData.sail.visible = s.ship.userData.sail.visible = s.ship.userData.oars.visible = false;   // furled and shipped, so you can see the fight
    aboard = false;
    player.model.root.position.set(x, DECK, z);
    s.men.forEach((m, i) => {
      if (m.hp <= 0) return;
      const [px, pz] = crewSpot(i);
      m.gone = true;
      m.model.root.visible = false;
      const f = Battle.spawn(PIRATE, { x: px, z: pz, tag: 'pirates', aggro: 40 });
      f.hp = m.hp + 20;
      f.maxHp = f.hp;
      f.engaged = true;
      f.aiWait = rand(0.8, 2);
    });
    if (Arms.held === 'bow') Arms.held = 'sword';
    say('You leap aboard!', 1.6);
  }
  function unlash() {
    PLATFORMS.splice(PLATFORMS.indexOf(boarding.deck), 1);
    mine.userData.sail.visible = true;
    scene.remove(boarding.plank);
    boarding.plank.geometry.dispose();
    boarding = null;
  }
  function fightDeck(dt) {
    const { deck } = boarding, left = Battle.list.filter(f => f.tag === 'pirates');
    // nobody goes over the side
    const c = Math.cos(deck.a), n = Math.sin(deck.a);
    for (const f of [player, ...left]) {
      const p = f.model.root.position, dx = p.x - deck.x, dz = p.z - deck.z;
      const u = clamp(dx * c - dz * n, -deck.hx + 0.4, deck.hx - 0.4), w = clamp(dx * n + dz * c, -deck.hz + 0.4, deck.hz - 0.4);
      p.x = deck.x + u * c + w * n;
      p.z = deck.z - u * n + w * c;
      p.y = DECK;
    }
    if (player.state === 'dead' || left.some(f => f.state !== 'dead')) return;
    if ((boarding.done = (boarding.done || 0) + dt) < 2) return;   // let the last man fall
    Battle.clear('pirates');
    unlash();
    pirate.sinking = 0.01;
    pirate.x += Math.cos(a) * 3; pirate.z -= Math.sin(a) * 3;
    pirate.ship.position.set(pirate.x, SEA.level, pirate.z);
    aboard = true; atHelm = false; cabin = false;
    stand(0.45, -3.2);
    beaten();
  }

  /* ---------- the ship's hold, her name, and the shipyard ---------- */
  const capacity = () => SHIPS[mineId()].cap;
  const shipName = () => SHIPS[mineId()].name;
  const atPort = town => {
    if (voyage || summon) return false;
    const q = QUAYS.find(q => q.name === town);
    return !!q && (Math.hypot(x - q.berth[0], z - q.berth[1]) < 130 || Math.hypot(x - q.end[0], z - q.end[1]) < 130);
  };
  // paying the harbour master to bring the ship to a quay: price and wait grow with the distance she lies away
  const quayOf = q => typeof q === 'string' ? QUAYS.find(o => o.name === q) : q;
  const callDist = q => Math.hypot(x - q.berth[0], z - q.berth[1]);
  const callFee = q => { const f = quayOf(q); return f ? clamp(Math.round(20 + callDist(f) / 600), 20, 240) : 0; };
  const callWait = q => { const f = quayOf(q); return f ? clamp(Math.round(5 + callDist(f) / 1500), 5, 20) : 0; };
  function where() {
    if (voyage) return `on the road to ${voyage.to}`;
    if (summon) return `on her way to ${summon.to}`;
    let best = '', bd = 1e9;
    for (const q of QUAYS) { const d = Math.min(Math.hypot(x - q.berth[0], z - q.berth[1]), Math.hypot(x - q.end[0], z - q.end[1])); if (d < bd) { bd = d; best = q.name; } }
    return bd < 130 ? `in the harbour at ${best}` : `at sea, nearest port ${best}`;
  }
  function callBoat(name) {
    const q = QUAYS.find(q => q.name === name);
    if (!q) return { ok: false, why: 'There is no harbour here.' };
    if (voyage) return { ok: false, why: `Your ${shipName()} is already on the road to ${voyage.to}.` };
    if (summon) {
      const left = Math.max(0, Math.ceil((summon.until - Date.now()) / 1000));
      return { ok: false, summon: true, why: summon.to === name ? `Your ${shipName()} is already on her way here — about ${left}s.` : `Your ${shipName()} is already on her way to ${summon.to} (about ${left}s).` };
    }
    if (atPort(name)) return { ok: true, already: true, why: `Your ${shipName()} is already in this harbour.` };
    if (aboard || boarding) return { ok: false, why: `You are aboard your ${shipName()}. Step ashore first.` };
    const fee = callFee(q), secs = callWait(q);
    if (Quests.state.silver < fee) return { ok: false, why: `You need ${fee} silver to bring your ${shipName()} here.` };
    if (!Quests.spend(fee)) return { ok: false, why: `You need ${fee} silver to bring your ${shipName()} here.` };
    summon = { to: name, until: Date.now() + secs * 1000, fee };
    Quests.store.boatCall = summon;
    mine.visible = false; speed = set = 0;
    keep(); Sound.accept?.();
    return { ok: true, fee, secs, why: `The harbour master sends for your ${shipName()}. She will be at the ${name} quay in about ${secs}s.` };
  }
  // shipwrights carry a boat by cart and camel between seas that do not meet by water
  const PORT_ORDER = ['Jaffa', 'Acre', 'Alexandria', 'Damietta', 'Antalya', 'Tarsus', 'Famagusta', 'Limassol', 'Paphos', 'Aswan', 'Luxor', 'Ayla', 'Yanbu', 'Jeddah', 'Basra', 'Ubulla', 'Qatif', 'Hormuz'];
  const transferPorts = () => [...new Set([...PORT_ORDER.filter(n => QUAYS.some(q => q.name === n)), ...QUAYS.map(q => q.name)])];
  const transferCost = () => 25 + Math.round((SHIPS[mineId()].cap || 10) * 1.2);
  const transferTime = () => 35 + Math.round((SHIPS[mineId()].cap || 10) * 1.5);
  function transfer(dest) {
    if (aboard || boarding || voyage || summon) return false;
    if (!QUAYS.some(q => q.name === dest)) return false;
    const fee = transferCost();
    if (!Quests.spend(fee)) { say(`The caravanners ask ${fee} silver to carry her`, 1.8); return false; }
    const secs = transferTime();
    voyage = { to: dest, until: Date.now() + secs * 1000 };
    Quests.store.boatVoyage = voyage;
    mine.visible = false; speed = 0;
    keep(); Quests.save(); Sound.accept?.();
    say(`Your ${shipName()} is carried overland to ${dest}. She will wait at the quay in about ${secs}s`, 3);
    return true;
  }
  const tradeIn = id => Math.floor((SHIPS[id].price || 0) * 0.5);
  function changeShip(id) {
    if (!SHIPS[id] || id === shipId || aboard || boarding || voyage || summon) return false;
    scene.remove(mine);
    mine.traverse(o => o.geometry && o.geometry.dispose());
    shipId = id;
    Quests.store.ship = id;
    mine = buildMine();
    if (!afloat(x, z, a)) {
      for (const q of QUAYS) { if (afloat(q.berth[0], q.berth[1], q.turn)) { x = q.berth[0]; z = q.berth[1]; a = q.turn; break; } }
    }
    keep(); Quests.save(); place();
    return true;
  }
  function el(tag, props, parent) {
    const node = Object.assign(document.createElement(tag), props);
    parent?.append(node);
    return node;
  }
  function yard(town) {
    Quests.show(`Shipyard of ${town}`, '', [['Close']]);
    $('talk').classList.add('pack');
    drawYard(town);
  }
  function drawYard(town) {
    const cur = mineId(), curD = SHIPS[cur], credit = tradeIn(cur), silver = Quests.state.silver;
    const body = document.createDocumentFragment();
    const head = el('div', { className: 'townHead' }, body);
    head.append(Images.el('shipyard', 'pic'));
    const info = el('div', {}, head);
    el('b', { textContent: 'Shipwrights’ yard' }, info);
    el('span', { textContent: 'New ships are built on the slipways here. Your old ship is taken in part exchange.' }, info);
    el('div', { className: 'coinline', textContent: `You carry ${silver} silver. Your ship: ${curD.name} (${curD.cap} loads, trade-in value ${credit} silver).` }, body);
    const trBox = el('div', { className: 'tradeNote' }, body);
    if (voyage) {
      const left = Math.max(0, Math.round((voyage.until - Date.now()) / 1000));
      el('b', { textContent: `Your ${curD.name.toLowerCase()} is on the road to ${voyage.to} — she will be at that quay in about ${left}s.` }, trBox);
    } else if (summon) {
      const left = Math.max(0, Math.ceil((summon.until - Date.now()) / 1000));
      el('b', { textContent: `Your ${curD.name.toLowerCase()} is on her way to ${summon.to} — she will be at that quay in about ${left}s.` }, trBox);
    } else {
      const ports = transferPorts();
      let pick = ports.find(n => n !== town && QUAYS.find(q => q.name === n && Terrain.wet(q.berth[0], q.berth[1]))) || ports.find(n => n !== town) || ports[0];
      const cost = transferCost(), secs = transferTime();
      el('b', { textContent: 'Send your ship overland to another water' }, trBox);
      const row = el('div', { style: 'margin-top:4px' }, trBox);
      row.append('Destination: ');
      const sel = el('select', { 'aria-label': 'Port to carry your ship to' }, row);
      for (const n of ports) { const o = el('option', { value: n, textContent: n }, sel); if (n === pick) o.selected = true; }
      const note = el('div', { textContent: `A shipwright crew carries her by cart and camel between seas that do not meet by water. Fee ${cost} silver, about ${secs}s on the road. Her hold and cargo travel with her.` }, trBox);
      const tb = el('button', { type: 'button', textContent: `Send to ${pick} — ${cost} silver`, disabled: aboard || boarding || !!summon || silver < cost, style: 'margin-top:4px' }, trBox);
      sel.onchange = () => { pick = sel.value; tb.textContent = `Send to ${pick} — ${cost} silver`; };
      tb.onclick = () => { if (transfer(pick)) drawYard(town); };
      if (silver < cost) tb.title = 'Not enough silver';
      void note;
    }
    const list = el('ul', {}, body);
    for (const [id, d] of Object.entries(SHIPS)) {
      const li = el('li', { className: id === cur ? 'worn' : '' }, list);
      li.append(Images.el(id === 'skiff' ? 'boat' : 'ship', 'pic'));
      const words = el('div', {}, li);
      el('b', { textContent: id === cur ? `${d.name} — your ship` : d.name }, words);
      el('span', { textContent: d.about }, words);
      el('em', { textContent: `Hold ${d.cap} loads · Speed ${Math.round((d.top || 0.82) * 100)}%${d.oars ? ' · oars for calm or headwind' : ''}${d.shields ? ' · fighting shields' : ''}` }, words);
      const acts = el('div', { className: 'do' }, li);
      if (id === cur) {
        if (id !== 'skiff') el('button', { type: 'button', textContent: `Sell for ${credit}`, disabled: aboard || !!voyage || !!summon, onclick: () => {
          if (aboard || boarding || voyage || summon) return;
          changeShip('skiff'); Quests.earn(credit); Quests.save(); Sound.coin();
          say('You sold your ship and kept the little skiff', 2.2);
          drawYard(town);
        } }, acts);
      } else {
        const cost = Math.max(0, d.price - credit);
        const b = el('button', { type: 'button', textContent: `Buy for ${cost}`, disabled: aboard || !!voyage || !!summon || silver < cost, onclick: () => {
          if (aboard || boarding || voyage || summon || !Quests.spend(cost)) return;
          if (!changeShip(id)) { Quests.earn(cost); return; }
          Sound.fanfare(); say(`You are master of the ${d.name.toLowerCase()}`, 2.6);
          drawYard(town);
        } }, acts);
        if (silver < cost) b.title = 'Not enough silver';
      }
    }
    el('span', { textContent: 'The price is the new ship less the trade-in for the one you have. Your hold is ready at the markets of this port at once.' }, body);
    $('talkText').textContent = '';
    $('talkBody').replaceChildren(body);
  }

  // the harbour master at every quay: send for your ship and she is moored here after a short wait
  function harbourMaster(name) {
    const q = QUAYS.find(q => q.name === name);
    if (!q) return;
    Quests.show(`Harbour master of ${q.town || q.name}`, '', [['Close']]);
    $('talk').classList.add('pack');
    drawHarbour(q);
  }
  function drawHarbour(q) {
    const nm = shipName(), here = atPort(q.name), silver = Quests.state.silver;
    const body = document.createDocumentFragment();
    const head = el('div', { className: 'townHead' }, body);
    head.append(Images.el('ship', 'pic'));
    const info = el('div', {}, head);
    el('b', { textContent: `Harbour master of ${q.town || q.name}` }, info);
    el('span', { textContent: 'His men bring any ship in these waters to a berth at this quay in open water. She keeps her hold and her cargo.' }, info);
    el('div', { className: 'coinline', textContent: `You carry ${silver} silver. Your ship: ${nm}.` }, body);
    const box = el('div', { className: 'tradeNote' }, body);
    if (here) {
      el('b', { textContent: `Your ${nm} is already in this harbour.` }, box);
      el('div', { textContent: 'She lies at her berth in open water below the quay. Sea trade at this market is open.' }, box);
    } else if (voyage) {
      const left = Math.max(0, Math.round((voyage.until - Date.now()) / 1000));
      el('b', { textContent: `Your ${nm} is on the road to ${voyage.to} — she will be at that quay in about ${left}s.` }, box);
    } else if (summon) {
      const left = Math.max(0, Math.ceil((summon.until - Date.now()) / 1000));
      el('b', { textContent: summon.to === q.name ? `Your ${nm} is on her way here. She will be at this quay in about ${left}s.` : `Your ${nm} is on her way to ${summon.to} (about ${left}s).` }, box);
    } else {
      const fee = callFee(q), secs = callWait(q);
      el('b', { textContent: `Your ${nm} is ${where()}.` }, box);
      el('div', { textContent: `Send for her: fee ${fee} silver, about ${secs}s. She will moor at the ${q.name} berth in open water below the quay.` }, box);
      const b = el('button', { type: 'button', textContent: `Have my ${nm} brought here — ${fee} silver`, disabled: aboard || boarding || silver < fee, style: 'margin-top:5px' }, box);
      if (silver < fee) b.title = 'Not enough silver';
      b.onclick = () => { const r = callBoat(q.name); if (r.why && !r.ok) say(r.why, 2.6); drawHarbour(q); };
    }
    $('talkText').textContent = '';
    $('talkBody').replaceChildren(body);
  }

  function block(p) {   // a swimmer cannot pass through your ship
    if (aboard || boarding || !mine.visible) return;
    const dx = p.x - x, dz = p.z - z, fx = Math.sin(a), fz = Math.cos(a);
    let along = dx * fx + dz * fz, across = dx * fz - dz * fx;
    const hz = 8.2 * shipScale + 0.4, hx = 2.4 * shipScale + 0.4;
    if (Math.abs(along) >= hz || Math.abs(across) >= hx) return;
    if (hz - Math.abs(along) < hx - Math.abs(across)) along = (along < 0 ? -1 : 1) * hz;
    else across = (across < 0 ? -1 : 1) * hx;
    p.x = x + along * fx + across * fz;
    p.z = z + along * fz - across * fx;
  }

  function reset() {   // a new start: off any deck, and the pirates gone
    if (boarding) unlash();
    Battle.clear('pirates');
    scrap();
    away();
    if (resting) { resting = null; player.model.root.rotation.set(0, player.model.root.rotation.y, 0); }
    aboard = false; atHelm = false; cabin = false; climbRig = null;
    speed = set = 0; rowWant = rowAmt = rowT = 0;
    wait = rand(40, 80);
    helm(1);
  }

  /* ---------- the crew: sailors who walk the deck, work the rig and steer for you ---------- */
  const CREW_LOOKS = [
    { tunic: 0x2f4a6a, armor: 0x24364a, trousers: 0x3a2e22, head: 'turban', cloth: 0xd9d0bc, beard: 0x2a1c10, skin: 0xb98460, sash: 0x8a2f24, trim: 0xd8b050, shield: 0x7a5230, shieldSize: 0.24, sword: 'straight' },
    { tunic: 0x7a2f24, armor: 0x5a2620, trousers: 0x2f2a24, head: 'hood', cloth: 0xc9a45c, beard: 0x1c120a, skin: 0xa86a48, sash: 0x2f4a6a, trim: 0xd8b050, shield: 0x8a6a3a, shieldSize: 0.24, sword: 'straight' },
    { tunic: 0x4f6a3a, armor: 0x3a4a2c, trousers: 0x2a2a30, head: 'none', cloth: 0x8a2f24, beard: 0x2a1c10, skin: 0xc08a5a, sash: 0x6a3a2a, trim: 0xd8b050, shield: 0x7a5230, shieldSize: 0.24, sword: 'straight' },
  ];
  const CREW_POSE = { rs: -0.06, re: -0.3, rw: 0.05, ro: 0.06, ls: -0.06, le: -0.3, lean: 0.05, twist: 0, crouch: 0.02 };
  let deckHands = null;
  function buildDeckCrew() {
    deckHands = CREW_LOOKS.map((c, i) => {
      const f = newFighter(c, 50, 0, 0);
      f.model.shield.visible = false;   // no arms in hand aboard: they are sailors, not boarding men
      const hand = f.model.right.elbow.children[f.model.right.elbow.children.length - 1];
      if (hand) hand.visible = false;
      f.pose = { ...CREW_POSE }; f.target = CREW_POSE; f.ease = 7;
      f.crew = { role: i === 0 ? 'helm' : i === 1 ? 'bow' : 'rig', lx: [0.55, -0.5, 0.55][i], lz: [-2.6, 2.8, 0.6][i], cyc: i * 2.1, speed: 1.05 };
      f.model.root.visible = false;
      return f;
    });
  }
  // crew pose helper: write the target pose so applyPose eases into the working stance
  function crewPose(f, rs, re, rw, ro, ls, le, lean, twist, crouch) {
    const t = f.tgt || (f.tgt = { ...CREW_POSE });
    t.rs = rs; t.re = re; t.rw = rw; t.ro = ro; t.ls = ls; t.le = le; t.lean = lean; t.twist = twist; t.crouch = crouch;
    f.target = t;
  }
  const ROW_SEATS = [[5, 1], [2, -1], [3, 1]];   // oar k and side for the three sailors
  function updateCrew(dt) {
    if (!deckHands) buildDeckCrew();
    const show = mine.visible && !boarding && !voyage && !summon;
    const working = !atHelm && !passenger && GPS.auto && (set > 0.15 || rowAmt > 0.25);   // crew sail and row her while you are not at the helm
    const crewSteering = !atHelm && !passenger && GPS.auto && GPS.points.some(w => !w.fresh);
    const rowing = rowAmt > 0.25 && !!SHIPS[mineId()].oars && !passenger;
    const sc = shipScale, sin = Math.sin(a), cos = Math.cos(a), base = mine.position.y + DECK0 * sc, t = performance.now() / 1000;
    for (let i = 0; i < deckHands.length; i++) {
      const f = deckHands[i], c = f.crew, root = f.model.root;
      root.visible = show;
      if (!show) continue;
      let tx, tz, face = 0, rowingHere = false;
      if (rowing && !(c.role === 'helm' && crewSteering)) {   // take a bench and pull an oar in time with the stroke
        const [k, side] = ROW_SEATS[i];
        tx = -side * 0.34; tz = -3.9 + k * 1.15 + 0.14; face = Math.PI; rowingHere = true;
      } else if (c.role === 'bow') {   // lookout forward: stands watch when sailing, strolls the bow when not
        if (working) { tx = -0.18; tz = 4.05; face = 0.25; }
        else { tx = -0.5; tz = 2.4 + Math.sin(t * 0.45 + c.cyc) * 1.4; }
      } else if (c.role === 'helm') {   // helmsman at the steering oar
        if (working) { tx = 0; tz = HELM_Z + 0.78; face = Math.PI; }
        else if (atHelm) { tx = 0.66; tz = -2.55; face = Math.PI * 0.45; }
        else { tx = 0.56; tz = -2.4 + Math.sin(t * 0.33 + c.cyc) * 0.9; }
      } else {   // rigger by the mast
        if (working || atHelm) { tx = 0.56; tz = 0.35; face = -1.2; }
        else { tx = 0.55; tz = 0.6 + Math.sin(t * 0.4 + c.cyc) * 2.1; }
      }
      tx = clamp(tx, -deckHalf(tz) + 0.16, deckHalf(tz) - 0.16);
      tz = clamp(tz, -3.5, 4.1);
      f.rowBlend = (f.rowBlend || 0) + ((rowingHere ? 1 : 0) - (f.rowBlend || 0)) * Math.min(1, 7 * dt);
      const dx = tx - c.lx, dz = tz - c.lz, d = Math.hypot(dx, dz);
      if (d > 0.07 && f.rowBlend < 0.6) {
        const stepLen = Math.min(d, c.speed * dt);
        c.lx += dx / d * stepLen; c.lz += dz / d * stepLen;
        f.walk += dt * (3.2 + c.speed * 1.4); f.moving = 1;
        root.rotation.y = a + Math.atan2(dx, dz);
      } else {
        if (d <= 0.07) { f.moving = 0; root.rotation.y = a + face; }
        else { c.lx = tx; c.lz = tz; f.moving = 0; root.rotation.y = a + face; }
      }
      if (!f.moving || f.rowBlend >= 0.6) {
        if (rowingHere) {
          const pull = Math.cos(rowT);
          crewPose(f, -0.9 + pull * 0.38, -0.55 + pull * 0.28, 0.1, 0.06,
            -0.9 + pull * 0.38, -0.55 + pull * 0.28, -0.2 - pull * 0.24, 0.04 * Math.sin(rowT), 0.36);
        } else if (working && c.role === 'bow') {
          const s = Math.sin(t * 0.9 + c.cyc);
          crewPose(f, -1.55, -1.15 + s * 0.04, 0.2, 0.12, -0.1, -0.25, 0.02 + s * 0.02, -0.12, 0.03);
        } else if (working && c.role === 'helm') {
          const s = Math.sin(t * 1.2 + c.cyc);
          crewPose(f, -0.78, -0.5, 0.05, 0.16, -0.7, -0.48, 0.08 + s * 0.05, s * 0.1, 0.08);
        } else if ((working || atHelm) && c.role === 'rig') {
          const h = Math.sin(t * 1.7 + c.cyc);
          crewPose(f, -1.5 - h * 0.55, -0.75 - Math.max(0, h) * 0.5, 0.05, -0.02,
            -1.5 + h * 0.55, -0.75 - Math.max(0, -h) * 0.5, 0.07 + h * 0.07, h * 0.14, 0.06);
        } else {
          const b = Math.sin(t * 1.7 + c.cyc);
          crewPose(f, -0.06, -0.3 + b * 0.03, 0.05, 0.06, -0.06, -0.3 - b * 0.03, 0.05 + b * 0.015, 0, 0.02);
        }
      }
      const w = c.lz * sc, u = c.lx * sc;
      root.position.set(x + sin * w + cos * u, base, z + cos * w - sin * u);
      applyPose(f, dt);
    }
  }

  function update(dt) {
    noted -= dt;
    // oars ease in when rowing and ship back when not
    if (!aboard || passenger || boarding) { rowWant = 0; rowAmt = Math.max(0, rowAmt - dt * 2.5); }
    // auto-save: while you are aboard, the ship's exact spot, heading and hold are kept every second
    if (aboard && !passenger && (seaT -= dt) <= 0) { seaT = 1; keep(); }
    if (voyage) {
      if (Date.now() >= voyage.until) arriveVoyage(false);
      place(); helm(dt); updateCrew(dt); return;
    }
    if (summon) {
      if (Date.now() >= summon.until) arriveSummon(false);
      place(); helm(dt); updateCrew(dt); return;
    }
    if (aboard) {
      if (passenger) {
        if (climbRig) climbStep(dt);
        updatePassenger(dt);
      } else {
        if (climbRig) climbStep(dt);
        // record where you stand on the deck before she moves, so she carries you with her
        const ox = x, oz = z, oa = a, P = player.model.root.position, px0 = P.x, pz0 = P.z;
        sail(dt);   // at the helm your keys work the ship; otherwise the crew sail her while you walk the deck or sit below
        if (!cabin && !climbRig) {
          const dx = px0 - ox, dz = pz0 - oz, sin0 = Math.sin(oa), cos0 = Math.cos(oa);
          const lx = dx * cos0 - dz * sin0, lz = dx * sin0 + dz * cos0, sin1 = Math.sin(a), cos1 = Math.cos(a);
          P.x = x + sin1 * lz + cos1 * lx; P.z = z + cos1 * lz - sin1 * lx;
          hold();
          if (atHelm) player.model.root.rotation.y = a;
        }
      }
      if (cabin && !climbRig) { if (resting) restStep(dt); else cabinKeep(); }
    }
    if (boarding) fightDeck(dt);
    prowl(dt);
    place();
    if (climbRig) placeClimber(dt);
    dress();
    helm(dt);
    updateCrew(dt);
  }

  // below deck: the ladder up, the bed, and the three gaming tables
  spotSources.push(() => {
    if (!cabin || boarding || Homes.inside) return [];
    if (resting) return [{ x: CABIN[0] + BED_AT[0], z: CABIN[1] + BED_AT[1] + 0.6, r: 1.6, label: 'F: get up', act: () => wake(false) }];
    return [
      { x: CABIN[0] + LADDER_AT[0], z: CABIN[1] + LADDER_AT[1], r: 1.25, label: 'F: go up on deck', act: goUp },
      { x: CABIN[0] + CHESS_AT[0], z: CABIN[1] + CHESS_AT[1], r: 1.45, label: 'F: play chess', act: () => openGame('chess') },
      { x: CABIN[0] + CHECKERS_AT[0], z: CABIN[1] + CHECKERS_AT[1], r: 1.45, label: 'F: play checkers', act: () => openGame('checkers') },
      { x: CABIN[0] + MORRIS_AT[0], z: CABIN[1] + MORRIS_AT[1], r: 1.05, label: "F: play nine men's morris", act: () => openGame('morris') },
      { x: CABIN[0] + BED_AT[0], z: CABIN[1] + BED_AT[1] + 0.58, r: 1.15, label: 'F: rest in bed', act: restInBed },
    ];
  });

  // what F does here
  spotSources.push(() => {
    const p = player.model.root.position;
    if (boarding || Homes.inside || cabin) return [];
    const here = (label, act) => [{ x: p.x, z: p.z, r: 1.05, label, act }];
    if (aboard) {
      const rig = (() => {
        const s = shipNow(), sc = s.scale;
        return { x: s.x - Math.sin(s.a) * 1.25 * sc, z: s.z - Math.cos(s.a) * 1.25 * sc, r: Math.max(0.85, 1.35 * sc) };
      })();
      const atRig = () => Math.hypot(p.x - rig.x, p.z - rig.z) < rig.r;
      if (climbRig) {
        const down = climbRig.t > 0.05;
        return here(down ? 'F: climb down to the deck' : 'F: step onto the deck', () => {
          if (down) { climbRig.auto = -1; say('Climbing down', 1.2); } else endClimb(false);
        });
      }
      if (passenger) {   // a guest on a friend's ship: below, up the rigging, or ashore when she lies near a landing
        const [lx, lz] = local();
        if (atRig()) return here('F: climb the rigging', () => startClimb(lx < 0 ? -1 : 1));
        if (Math.hypot(lx, lz - HATCH_Z) * passenger.scale < Math.max(0.9, 1.3 * passenger.scale)) return here('F: go below deck', goBelow);
        return shoreAt(passenger.x, passenger.z, passenger.a) ? here('F: step ashore', () => leaveRide(false)) : [];
      }
      if (pirate && !pirate.sinking && Math.hypot(pirate.x - x, pirate.z - z) < 17) return here('F: board the pirate ship', lash);
      const sc = shipScale, at = (lx, lz) => {
        const wx = x + Math.sin(a) * lz * sc + Math.cos(a) * lx * sc, wz = z + Math.cos(a) * lz * sc - Math.sin(a) * lx * sc;
        return Math.hypot(p.x - wx, p.z - wz);
      };
      if (atHelm || at(0, HELM_Z) < Math.max(0.95, 1.2 * sc)) return here(atHelm ? 'F: let the crew take the helm' : 'F: take the helm', () => takeHelm(!atHelm));
      if (at(0, HATCH_Z) < Math.max(0.95, 1.35 * sc)) return here('F: go below deck', goBelow);
      if (atRig()) return here('F: climb the rigging', () => startClimb(local()[0] < 0 ? -1 : 1));
      return shore() ? here('F: go ashore', ashore) : [];
    }
    const [bx, bz] = stern();
    const near = !voyage && !summon && (Math.hypot(x - p.x, z - p.z) < 11 || Math.hypot(bx - p.x, bz - p.z) < 9 ||
      QUAYS.some(q => Math.hypot(q.end[0] - p.x, q.end[1] - p.z) < 6 && Math.hypot(q.berth[0] - x, q.berth[1] - z) < 40));
    return near ? here('F: board your boat', board) : [];
  });

  // the shipyards: walk to the yard of a port and press F
  spotSources.push(() => {
    if (boarding || Homes.inside || typeof SHIPYARDS === 'undefined') return [];
    return SHIPYARDS.map(y => ({ x: y.x, z: y.z, r: 13, label: `F: visit the shipyard of ${y.town}`, act: () => yard(y.town) }));
  });

  // harbour masters: at the shore end of every quay
  spotSources.push(() => {
    if (boarding || Homes.inside || cabin || typeof QUAYS === 'undefined') return [];
    return QUAYS.map(q => ({ x: q.root[0], z: q.root[1], r: 8.5, label: `F: harbour master of ${q.town || q.name}`, act: () => harbourMaster(q.name) }));
  });

  addEventListener('beforeunload', () => { if (running) keep(); });

  return {
    update, reset, board, ashore, crew, wound, block, build, capacity, shipName, atPort, changeShip, yard, transfer, harbourMaster, callBoat, callFee, callWait, where,
    get voyage() { return voyage; }, get summon() { return summon ? { to: summon.to, until: summon.until } : null; }, get transit() { return !!(voyage || summon); },
    get ships() { return SHIPS; }, get shipId() { return mineId(); },
    get aboard() { return aboard; }, get fighting() { return !!boarding || (!!pirate && !pirate.sinking); }, get boarding() { return !!boarding; },
    get pirate() { return pirate; }, hail, lash,
    get x() { return x; }, get z() { return z; }, get heading() { return a; }, get speed() { return speed; },
    get set() { return set; }, set set(v) { set = v; }, get sheet() { return sheet; }, set sheet(v) { sheet = v; }, get heel() { return heel; }, reading,
    // walking the deck, taking the helm, going below, and riding on a friend's ship
    get atHelm() { return atHelm; }, takeHelm, get cabin() { return cabin; }, get resting() { return !!resting; }, hold, stand,
    get climbing() { return climbRig ? { side: climbRig.side, t: climbRig.t, auto: climbRig.auto, moving: !!climbRig.moving, atTop: climbRig.t >= 0.999 } : null; },
    climbCam, startClimb, endClimb, get rowing() { return rowAmt > 0.25; }, get rowAmount() { return rowAmt; },
    seaState, restoreSea, keepShip: keep,
    boardShare, rideShip, leaveRide,
    get ride() { return passenger ? { id: passenger.id, name: passenger.name, x: passenger.x, z: passenger.z, a: passenger.a, sid: passenger.sid } : null; },
    get shipModel() { return passenger ? passenger.ship : mine; },
    get crewAboard() { return deckHands ? deckHands.filter(f => f.model.root.visible).length : 0; },
    get rideId() { return passenger ? passenger.id : ''; },
    openGame,
    put(px, pz, pa = a) { x = px; z = pz; a = pa; place(); if (aboard) hold(); },
  };
})();
