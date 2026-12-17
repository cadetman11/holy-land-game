'use strict';
/* Your own boat, and the pirates of the Great Sea. The boat waits at whichever harbour you walk to, or where
   you last left it. W and S work the sail, A and D the steering oar; F takes you aboard and ashore.
   Sail from Jaffa to Cairo by going west and south to the mouth of the Nile and up the river. */
const Boats = (() => {
  const DECK0 = 1.55, PIRATE_REWARD = 70;
  let DECK = SEA.level + DECK0, TOP = 24;   // raised with the size of your ship
  let aboard = false, boarding = null, pirate = null, wait = 35, speed = 0, noted = 0, x = 0, z = 0, a = 0, voyage = null;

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
    const bow = rolling ? at(5.5, 0) : 0, aft = rolling ? at(-5.5, 0) : 0, port = rolling ? at(0, 2) : 0, star = rolling ? at(0, -2) : 0;
    ship.rotation.order = 'YXZ';
    ship.position.set(px, base + (bow + aft + port + star) / 4, pz);
    ship.rotation.set((aft - bow) / 11 * 0.8, pa, (port - star) / 4 * 0.35);
  }
  // your own ship: the kind you bought at a shipyard, with her own hold and speed
  const SHIPS = Shipyard.SHIPS;
  const mineId = () => SHIPS[Quests.store.ship] ? Quests.store.ship : 'skiff';
  let shipId = mineId(), shipScale = 1;
  function buildMine() {
    const d = SHIPS[shipId];
    const g = Shipyard.make({ sail: d.sail, stripe: d.stripe, trim: d.trim, oars: !!d.oars, shields: !!d.shields, cargo: true, open: !!d.open });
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
  const keep = () => { Quests.store.boat = { x: Math.round(x), z: Math.round(z), a: +a.toFixed(2) }; Quests.save(); };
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
  const savedVoy = Quests.store.boatVoyage;
  if (savedVoy && savedVoy.to && QUAYS.some(q => q.name === savedVoy.to)) {
    voyage = savedVoy;
    if (Date.now() >= savedVoy.until) arriveVoyage(true);
    else mine.visible = false;
  } else if (savedVoy) delete Quests.store.boatVoyage;

  // the water under a hull lying at (px, pz) along pa
  function afloat(px, pz, pa) {
    const fx = Math.sin(pa), fz = Math.cos(pa);
    for (const [along, across] of [[6, 0], [-6, 0], [3.5, 2], [3.5, -2], [0, 2], [0, -2], [-3.5, 2], [-3.5, -2]]) {
      const qx = px + fx * along + fz * across, qz = pz + fz * along - fx * across;
      if (qx < BOUNDS.x0 - 150 || qx > BOUNDS.x1 + 150 || qz < BOUNDS.z0 - 150 || qz > BOUNDS.z1 + 150 || !Terrain.wet(qx, qz)) return false;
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
    set = heel = 0;
    a = a || 0;
    player.model.root.rotation.y = a;
    yaw = a;
    seat();
    say('W and S: raise and lower sail   A and D: steer   Q and E: trim   Shift: oars   F: go ashore', 5);
    Sound.accept();
  }
  function seat() {
    const [px, pz] = stern();
    player.model.root.position.set(px, DECK + mine.position.y - SEA.level, pz);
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
    const up = keys.KeyW || keys.ArrowUp, down = keys.KeyS || keys.ArrowDown, row = keys.ShiftLeft || keys.ShiftRight;
    let turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    if (up || down || turn) GPS.stop();
    set = clamp(set + ((up ? 1 : 0) - (down ? 1 : 0)) * 0.8 * dt, 0, 1);
    sheet = clamp(sheet + ((keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0)) * 0.6 * dt, 0, 1);
    const r = reading();
    let want = TOP * polar(r.off) * r.trim * set * Math.min(1.2, r.force);
    if (GPS.auto) {
      // the crew sail her for you: safely, never as well as a good hand, and at the oars when the wind is foul
      const to = GPS.steer();
      if (to && to.lengthSq() > 0.01) {
        const bend = wrap(Math.atan2(to.x, to.z) - a);
        turn = clamp(bend * 2, -1, 1);
        set += clamp((r.force > 1.1 ? 0.7 : 1) - set, -dt, dt);
        sheet += clamp(r.ideal - sheet, -dt, dt);
        want = Math.max(9, TOP * polar(r.off) * set * Math.min(1.2, r.force) * 0.75) * clamp(1 - Math.abs(bend) * 0.55, 0.3, 1);
      }
    } else {
      if (row) want = Math.max(want, 8);                        // out oars
      else if (set < 0.05) want = down ? -4 : 1.6 * r.force * Math.cos(r.rel);   // back water, or drift
      else if (down && speed < 1) want = Math.min(want, -3);
    }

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
    const na = a + turn * dt * (0.22 + 0.75 * Math.min(1, Math.abs(speed) / 8) + (row ? 0.3 : 0));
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
    const rig = mine.userData.sail, r = reading(), t = performance.now() / 1000;
    if (!boarding && rig) rig.visible = true;
    if (typeof Shipyard.dress === 'function') {
      Shipyard.dress(mine, { set: aboard ? set : 1, sheet: aboard ? sheet : 0.4, lee: r.lee, force: r.force, time: t, aboard });
    }
    const oars = mine.userData.oars;
    if (oars) {
      const rowing = !!(SHIPS[mineId()].oars && (keys.ShiftLeft || keys.ShiftRight || (aboard && set < 0.05)));
      oars.visible = !boarding && (rowing || !aboard);
      if (rowing) oars.position.z = Math.sin(t * 2.6) * 0.28;   // the pull of the oars
    }
    if (aboard) mine.rotation.z -= r.lee * Math.min(1.4, heel) * Math.abs(Math.sin(r.rel)) * 0.13;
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
    const show = aboard && !mapOpen && !Quests.talking;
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
    ride(s.ship, s.x, s.z, s.a, !boarding);
    if (!boarding) s.ship.userData.oars.position.z = Math.sin(performance.now() / 260) * 0.3;   // the pull of the oars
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
    aboard = true;
    seat();
    beaten();
  }

  /* ---------- the ship's hold, her name, and the shipyard ---------- */
  const capacity = () => SHIPS[mineId()].cap;
  const shipName = () => SHIPS[mineId()].name;
  const atPort = town => {
    if (voyage) return false;
    const q = QUAYS.find(q => q.name === town);
    return !!q && (Math.hypot(x - q.berth[0], z - q.berth[1]) < 130 || Math.hypot(x - q.end[0], z - q.end[1]) < 130);
  };
  // shipwrights carry a boat by cart and camel between seas that do not meet by water
  const PORT_ORDER = ['Jaffa', 'Acre', 'Alexandria', 'Damietta', 'Antalya', 'Tarsus', 'Famagusta', 'Limassol', 'Paphos', 'Aswan', 'Luxor', 'Ayla', 'Yanbu', 'Jeddah', 'Basra', 'Ubulla', 'Qatif', 'Hormuz'];
  const transferPorts = () => [...new Set([...PORT_ORDER.filter(n => QUAYS.some(q => q.name === n)), ...QUAYS.map(q => q.name)])];
  const transferCost = () => 25 + Math.round((SHIPS[mineId()].cap || 10) * 1.2);
  const transferTime = () => 35 + Math.round((SHIPS[mineId()].cap || 10) * 1.5);
  function transfer(dest) {
    if (aboard || boarding || voyage) return false;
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
    if (!SHIPS[id] || id === shipId || aboard || boarding || voyage) return false;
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
      const tb = el('button', { type: 'button', textContent: `Send to ${pick} — ${cost} silver`, disabled: aboard || boarding || silver < cost, style: 'margin-top:4px' }, trBox);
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
        if (id !== 'skiff') el('button', { type: 'button', textContent: `Sell for ${credit}`, disabled: aboard || !!voyage, onclick: () => {
          if (aboard || boarding || voyage) return;
          changeShip('skiff'); Quests.earn(credit); Quests.save(); Sound.coin();
          say('You sold your ship and kept the little skiff', 2.2);
          drawYard(town);
        } }, acts);
      } else {
        const cost = Math.max(0, d.price - credit);
        const b = el('button', { type: 'button', textContent: `Buy for ${cost}`, disabled: aboard || !!voyage || silver < cost, onclick: () => {
          if (aboard || boarding || voyage || !Quests.spend(cost)) return;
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
    aboard = false;
    speed = set = 0;
    wait = rand(40, 80);
    helm(1);
  }

  function update(dt) {
    noted -= dt;
    if (voyage) {
      if (Date.now() >= voyage.until) arriveVoyage(false);
      place(); helm(dt); return;
    }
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
    dress();
    helm(dt);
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
    const near = !voyage && (Math.hypot(x - p.x, z - p.z) < 11 || Math.hypot(bx - p.x, bz - p.z) < 9 ||
      QUAYS.some(q => Math.hypot(q.end[0] - p.x, q.end[1] - p.z) < 6 && Math.hypot(q.berth[0] - x, q.berth[1] - z) < 40));
    return near ? here('F: board your boat', board) : [];
  });

  // the shipyards: walk to the yard of a port and press F
  spotSources.push(() => {
    if (boarding || Homes.inside || typeof SHIPYARDS === 'undefined') return [];
    return SHIPYARDS.map(y => ({ x: y.x, z: y.z, r: 13, label: `F: visit the shipyard of ${y.town}`, act: () => yard(y.town) }));
  });

  addEventListener('beforeunload', () => { if (running) keep(); });

  return {
    update, reset, board, ashore, crew, wound, block, build, capacity, shipName, atPort, changeShip, yard, transfer, get voyage() { return voyage; },
    get ships() { return SHIPS; }, get shipId() { return mineId(); },
    get aboard() { return aboard; }, get fighting() { return !!boarding || (!!pirate && !pirate.sinking); }, get boarding() { return !!boarding; },
    get pirate() { return pirate; }, hail, lash,
    get x() { return x; }, get z() { return z; }, get heading() { return a; }, get speed() { return speed; },
    get set() { return set; }, set set(v) { set = v; }, get sheet() { return sheet; }, set sheet(v) { sheet = v; }, get heel() { return heel; }, reading,
    put(px, pz, pa = a) { x = px; z = pz; a = pa; place(); if (aboard) seat(); },
  };
})();
