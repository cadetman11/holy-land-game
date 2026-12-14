'use strict';
/* Your own boat, and the pirates of the Great Sea. The boat waits at whichever harbour you walk to, or where
   you last left it. W and S work the sail, A and D the steering oar; F takes you aboard and ashore.
   Sail from Jaffa to Cairo by going west and south to the mouth of the Nile and up the river. */
const Boats = (() => {
  const DECK = SEA.level + 1.55, TOP = 24, PIRATE_REWARD = 70;
  let aboard = false, boarding = null, pirate = null, wait = 35, speed = 0, noted = 0, x = 0, z = 0, a = 0;

  const wood = new THREE.MeshStandardMaterial({ color: linear(0x7a5030), roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: linear(0x4a2e18), roughness: 0.9 });
  const part = (geo, material, parent, px = 0, py = 0, pz = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(px, py, pz);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  // a ship lying along z, its deck at DECK - SEA.level above the water
  function build(sail) {
    const g = new THREE.Group();
    part(new THREE.BoxGeometry(3.8, 1.5, 8.6), wood, g, 0, 0.75, 0);
    for (const e of [-1, 1]) {
      const end = new THREE.ConeGeometry(1.9, 3, 4);
      end.rotateY(Math.PI / 4).scale(1.4, 1, 0.56).rotateX(e * Math.PI / 2);
      part(end, dark, g, 0, 0.75, e * 5.8);
    }
    for (const s of [-1, 1]) {
      part(new THREE.BoxGeometry(0.18, 0.55, 8.6), dark, g, s * 1.85, 1.75, 0);
    }
    part(new THREE.CylinderGeometry(0.12, 0.17, 8, 8), wood, g, 0, 5.3, 0.6);
    part(new THREE.CylinderGeometry(0.08, 0.08, 5.6, 6).rotateZ(Math.PI / 2), wood, g, 0, 8.4, 0.6);
    const cloth = new THREE.PlaneGeometry(5.2, 4.2, 8, 4), p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getX(i) / 5.2 * Math.PI) * 0.7);
    cloth.computeVertexNormals();
    g.userData.sail = part(cloth, new THREE.MeshStandardMaterial({ color: linear(sail), roughness: 1, side: THREE.DoubleSide }), g, 0, 6.2, 0.75);
    part(new THREE.BoxGeometry(0.12, 2.6, 0.7), dark, g, 1.6, 0.7, -4.6).rotation.x = 0.3;
    scene.add(g);
    return g;
  }
  const mine = build(0xe8dcc0);

  const saved = Quests.store.boat;
  if (saved && Number.isFinite(saved.x) && Terrain.wet(saved.x, saved.z)) ({ x, z, a } = saved);
  else { const q = QUAYS.find(q => q.name === 'Jaffa'); [x, z] = q.berth; a = q.turn; }
  const keep = () => { Quests.store.boat = { x: Math.round(x), z: Math.round(z), a: +a.toFixed(2) }; Quests.save(); };
  function place() {
    const t = performance.now() / 1000;
    mine.position.set(x, SEA.level + Math.sin(t * 1.3 + x) * 0.07, z);
    mine.rotation.set(Math.sin(t * 0.9) * 0.012, a, Math.sin(t * 1.1) * 0.018);
  }
  place();

  // the water under a hull lying at (px, pz) along pa
  function afloat(px, pz, pa) {
    const fx = Math.sin(pa), fz = Math.cos(pa);
    for (const [along, across] of [[6, 0], [-6, 0], [3.5, 2], [3.5, -2], [0, 2], [0, -2], [-3.5, 2], [-3.5, -2]]) {
      const qx = px + fx * along + fz * across, qz = pz + fz * along - fx * across;
      if (qx < BOUNDS.x0 - 150 || qz < -2600 || qz > BOUNDS.z1 || !Terrain.wet(qx, qz)) return false;
    }
    return true;
  }
  // somewhere dry near the boat to step on to
  function shore() {
    for (const q of QUAYS) if (Math.hypot(q.end[0] - x, q.end[1] - z) < 22) return { x: q.end[0], z: q.end[1], name: q.name };
    for (let r = 4; r <= 13; r += 1.5) for (let i = 0; i < 24; i++) {
      const t = a + Math.PI / 2 + i * Math.PI / 12, px = x + Math.sin(t) * r, pz = z + Math.cos(t) * r;
      if (platformAt(px, pz) || Terrain.wet(px, pz) || height(px, pz) < SEA.level - 0.2) continue;
      if (!insideSolid(new THREE.Vector3(px, height(px, pz) + 0.5, pz), 0.5)) return { x: px, z: pz };
    }
    return null;
  }

  const stern = () => [x - Math.sin(a) * 2.6, z - Math.cos(a) * 2.6];
  function board() {
    if (Shop.mounted) return say('Leave your horse ashore first', 1.4);
    if (duel) return say('Not while you are fighting', 1.2);
    GPS.stop();
    aboard = true;
    speed = 0;
    a = a || 0;
    player.model.root.rotation.y = a;
    yaw = a;
    seat();
    say('W and S: sail   A and D: steer   Z: take up your bow   F: go ashore', 3.6);
    Sound.accept();
  }
  function seat() {
    const [px, pz] = stern();
    player.model.root.position.set(px, DECK, pz);
  }
  function ashore() {
    const to = shore();
    if (!to) return say('No landing here. Bring her nearer the shore.', 1.6);
    aboard = false;
    speed = 0;
    GPS.stop();
    player.model.root.position.set(to.x, height(to.x, to.z), to.z);
    keep();
    say(to.name ? `You step ashore at ${to.name}` : 'You step ashore', 1.8);
  }

  /* ---------- sailing ---------- */
  function sail(dt) {
    const up = keys.KeyW || keys.ArrowUp, down = keys.KeyS || keys.ArrowDown;
    let turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    let want = up ? (keys.ShiftLeft || keys.ShiftRight ? TOP * 1.35 : TOP) : down ? -5 : 0;
    if (up || down || turn) GPS.stop();
    if (GPS.auto) {
      const to = GPS.steer();
      if (to && to.lengthSq() > 0.01) {
        const off = Math.atan2(Math.sin(Math.atan2(to.x, to.z) - a), Math.cos(Math.atan2(to.x, to.z) - a));
        turn = clamp(off * 2, -1, 1);
        want = TOP * clamp(1 - Math.abs(off) * 0.55, 0.25, 1);
      }
    }
    speed += clamp(want - speed, -9 * dt, 6 * dt);
    // a ship answers the oar better with way on her
    const na = a + turn * dt * (0.45 + 0.65 * Math.min(1, Math.abs(speed) / 7));
    if (na !== a && afloat(x, z, na)) a = na;
    let step = speed * dt;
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
      pirate = { ship: build(0x2b2624), men, x: px, z: pz, a: t + Math.PI, sinking: 0 };
      say('Pirates! Take up your bow with Z, or come alongside and board them', 4);
      Sound.whistle();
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
      if (aboard && !boarding && SEA.inland(x, z) < -130 && (wait -= dt) <= 0) { wait = rand(70, 130); hail(); }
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
    if (far > 330 || (!aboard && !boarding) || player.state === 'dead') { scrap(); return; }
    if (!boarding) {
      // close to bowshot, then run alongside
      const to = Math.atan2(dx, dz), want = far > 22 ? to : to + Math.PI / 2;
      s.a += clamp(Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a)), -0.55 * dt, 0.55 * dt);
      const v = far > 60 ? 17 : far > 16 ? 10 : 3;
      const nx = s.x + Math.sin(s.a) * v * dt, nz = s.z + Math.cos(s.a) * v * dt;
      if (afloat(nx, nz, s.a) && Math.hypot(x - nx, z - nz) > 9) { s.x = nx; s.z = nz; }
    }
    s.ship.position.set(s.x, SEA.level, s.z);
    s.ship.rotation.y = s.a;
    s.men.forEach((m, i) => {
      if (m.hp <= 0 || m.gone) return;
      const [px, pz] = crewSpot(i);
      m.model.root.position.set(px, DECK, pz);
      m.model.root.rotation.y = Math.atan2(player.model.root.position.x - px, player.model.root.position.z - pz);
      if (boarding || far > 48 || (m.wait -= dt) > 0) return;
      m.wait = rand(2.6, 4.6);
      const from = m.model.root.position.clone().setY(DECK + 1.5), t = player.model.root.position;
      const way = new THREE.Vector3(t.x - from.x + rand(-2.4, 2.4), 0, t.z - from.z + rand(-2.4, 2.4));
      const d = way.length();
      Arms.fly(from.addScaledVector(way.normalize(), 0.7), way, d, t.y + 1.2 - from.y, 34, 8, false);
      sfx.swish();
    });
  }

  // the crew your arrows can find, before anyone has boarded
  const crew = () => !pirate || pirate.sinking || boarding ? [] : pirate.men.filter(m => m.hp > 0).map(m => ({ pos: m.model.root.position, hit: power => {
    m.hp -= power;
    burst(m.model.root.position.clone().setY(DECK + 1.3), 0xb3261c, 10);
    sfx.hit();
    if (m.hp > 0) return;
    m.model.body.rotation.x = -1.5;
    m.model.body.position.y = 0.2;
    if (pirate.men.every(o => o.hp <= 0)) { pirate.sinking = 0.01; beaten(); }
  } }));

  function wound(power) {   // one of their arrows finds you
    if (player.state === 'dead') return;
    player.hp = Math.max(0, player.hp - power * Gear.harm());
    burst(player.model.root.position.clone().setY(DECK + 1.3), 0xb3261c, 10);
    sfx.hit();
    shake = 0.16;
    if (player.hp <= 0) Battle.die(player);
  }

  // both ships lashed side by side, their decks one fighting floor
  function lash() {
    const s = pirate, rx = Math.cos(a), rz = -Math.sin(a);
    const side = (s.x - x) * rx + (s.z - z) * rz > 0 ? 1 : -1;
    s.x = x + rx * side * 4.4;
    s.z = z + rz * side * 4.4;
    s.a = a;
    s.ship.position.set(s.x, SEA.level, s.z);
    s.ship.rotation.y = a;
    speed = 0;
    const deck = { x: (x + s.x) / 2, z: (z + s.z) / 2, a, hx: 3.9, hz: 4.2, y: DECK };
    PLATFORMS.push(deck);
    const plank = part(new THREE.BoxGeometry(1.6, 0.14, 2.4), dark, scene, deck.x, DECK - 0.1, deck.z);
    plank.rotation.y = a;
    boarding = { deck, plank };
    mine.userData.sail.visible = s.ship.userData.sail.visible = false;   // furled, so you can see the fight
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
    aboard = true;
    seat();
    beaten();
  }

  function reset() {   // a new start: off any deck, and the pirates gone
    if (boarding) unlash();
    Battle.clear('pirates');
    scrap();
    aboard = false;
    speed = 0;
    wait = rand(40, 80);
  }

  function update(dt) {
    noted -= dt;
    if (aboard) {
      sail(dt);
      seat();
      player.model.root.rotation.y = Arms.drawing ? player.model.root.rotation.y : a;
    } else if (!boarding) {
      // walk near a harbour and your crew bring the boat round to it
      const p = player.model.root.position;
      for (const q of QUAYS) {
        if (Math.hypot(q.end[0] - p.x, q.end[1] - p.z) > 70 || Math.hypot(q.berth[0] - x, q.berth[1] - z) < 40) continue;
        [x, z] = q.berth;
        a = q.turn;
        keep();
      }
    }
    if (boarding) fightDeck(dt);
    prowl(dt);
    place();
  }

  // what F does here
  spotSources.push(() => {
    const p = player.model.root.position;
    if (boarding || Homes.inside) return [];
    const here = (label, act) => [{ x: p.x, z: p.z, r: 1, label, act }];
    if (aboard) {
      if (pirate && !pirate.sinking && Math.hypot(pirate.x - x, pirate.z - z) < 17) return here('F: board the pirate ship', lash);
      return shore() ? here('F: go ashore', ashore) : [];
    }
    const [bx, bz] = stern();
    const near = Math.hypot(x - p.x, z - p.z) < 11 || Math.hypot(bx - p.x, bz - p.z) < 9 ||
      QUAYS.some(q => Math.hypot(q.end[0] - p.x, q.end[1] - p.z) < 6 && Math.hypot(q.berth[0] - x, q.berth[1] - z) < 40);
    return near ? here('F: board your boat', board) : [];
  });

  addEventListener('beforeunload', () => { if (running) keep(); });

  return {
    update, reset, board, ashore, crew, wound, build,
    get aboard() { return aboard; }, get fighting() { return !!boarding || (!!pirate && !pirate.sinking); }, get boarding() { return !!boarding; },
    get pirate() { return pirate; }, hail, lash,
    get x() { return x; }, get z() { return z; }, get heading() { return a; }, get speed() { return speed; },
    put(px, pz, pa = a) { x = px; z = pz; a = pa; place(); if (aboard) seat(); },
  };
})();
