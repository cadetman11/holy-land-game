'use strict';
/* Things to do in Egypt: fishing, the Great Pyramid, the Sphinx, a race at Giza, the snake charmer,
   the Nilometer and the houses of learning. Bazaar sellers stand at their stalls. */
const Egypt = (() => {
  const day = () => Math.floor(Date.now() / 86400000);
  const me = () => player.model.root.position;
  const near = (x, z, r) => Math.hypot(me().x - x, me().z - z) < r;
  const tell = (title, text, pic) => Quests.show(title, text, [['Close']], pic || 'scroll');

  for (const b of BAZAARS) b.sellers.forEach(([x, z, face], i) => folkAt(x, z, face, ['merchant', 'woman', 'merchant', 'townsman'][i], ['muslim', 'christian', 'jewish', 'muslim'][i]));

  /* ---------- fishing from the piers ---------- */
  const piers = QUAYS.map(q => {
    const u = q.turn - Math.PI / 2, ux = Math.sin(u), uz = Math.cos(u);
    return { x: q.end[0] - ux * 6, z: q.end[1] - uz * 6, ux, uz };
  });
  const float = new THREE.Group();
  mesh(ball(0.14, 10), 0xc8432f, float, 0, 0, 0);
  mesh(cyl(0.015, 0.015, 0.4, 6), 0xf2ead8, float, 0, 0.22, 0);
  float.visible = false;
  scene.add(float);
  let line = null;   // { pier, wait, bite, t }
  function cast(pier) {
    // out to whichever side of the pier has water
    let x = 0, z = 0;
    for (const s of [1, -1]) {
      x = pier.x - pier.uz * 5.5 * s; z = pier.z + pier.ux * 5.5 * s;
      if (Terrain.wet(x, z)) break;
    }
    float.position.set(x, SEA.level + 0.15, z);
    float.visible = true;
    line = { pier, wait: rand(3, 9), bite: 0, t: 0 };
    player.model.root.rotation.y = Math.atan2(x - me().x, z - me().z);
    Sound.splash(0.25);
  }
  function reel() {
    if (line.bite > 0) {
      const had = Gear.count('perch');
      if (had < GOODS.perch.stack) { Gear.put('perch', 1); say(`A fine fish!  (${had + 1} carried)`, 2); }
      else { Quests.earn(6); say('No room for it, so you sell it on the quay  +6 silver', 2.4); }
      Sound.splash(0.7);
    } else say('You draw in an empty line', 1.4);
    stow();
  }
  function stow() { line = null; float.visible = false; }

  /* ---------- the Great Pyramid ---------- */
  const PX = SITES.pyramids[0], PZ = SITES.pyramids[1];
  const PYR = { x: PX + 50, z: PZ - 60, side: 68, h: 44 };
  let up = null;
  const capstone = new THREE.Group();   // the little flat stone at the very top, where climbers stand
  mesh(box(3, 0.5, 3), 0xd8c49a, capstone, 0, -0.26, 0);
  capstone.visible = false;
  scene.add(capstone);
  function climb() {
    if (Shop.mounted) Shop.toggle();
    GPS.stop();
    const stone = solidsAt(PYR.x, PYR.z).find(s => s.hx === PYR.side / 2);
    const top = height(PX, PZ) + PYR.h + 0.2;
    if (stone) unsolid(stone);
    const ledge = { x: PYR.x, z: PYR.z, hx: 1.5, hz: 1.5, y: top };
    capstone.position.set(PYR.x, top, PYR.z);
    capstone.visible = true;
    PLATFORMS.push(ledge);
    up = { stone, ledge };
    me().set(ledge.x, top, ledge.z);
    player.model.root.rotation.y = yaw = Math.PI / 2;
    camPos.set(ledge.x - 4, top + 3, ledge.z);
    say('The top of the Great Pyramid', 2.6);
  }
  function descend(move = true) {
    PLATFORMS.splice(PLATFORMS.indexOf(up.ledge), 1);
    capstone.visible = false;
    if (up.stone) { const s = solid(PYR.x, PYR.z, PYR.side, PYR.side, up.stone.h); s.y0 = up.stone.y0; }   // lift is nought by now, so the height is its own
    up = null;
    if (!move) return;
    const x = PYR.x + PYR.side / 2 + 2;
    me().set(x, height(x, PYR.z), PYR.z);
    camPos.set(x + 3, me().y + 3, PYR.z);
  }

  /* ---------- the race round the pyramids ---------- */
  const START = [PX + 145, PZ + 2];
  const GATES_ = [[PX + 118, PZ + 82], [PX + 12, PZ + 96], [PX + 5, PZ - 55], [PX + 48, PZ - 118], [PX + 134, PZ - 84], START];
  const flags = GATES_.map(([x, z]) => {
    const g = new THREE.Group();
    for (const s of [-2.4, 2.4]) {
      mesh(cyl(0.09, 0.09, 4, 8), 0x6a4424, g, s, 2, 0);
      mesh(box(0.9, 0.55, 0.05), 0xb8332a, g, s + 0.5, 3.65, 0);
    }
    g.position.set(x, height(x, z), z);
    g.visible = false;
    scene.add(g);
    return g;
  });
  // each gate is turned to face the rider coming to it
  GATES_.forEach(([x, z], i) => { const [ax, az] = i ? GATES_[i - 1] : START; flags[i].rotation.y = Math.atan2(x - ax, z - az); });
  let race = null;
  function start() {
    race = { t: 0, next: 0 };
    flags.forEach((f, i) => { f.visible = i === 0; });
    say('Ride through each gate of red flags. Go!', 2.6);
    Sound.horn(0.7);
  }
  function quit(why) { race = null; flags.forEach(f => { f.visible = false; }); if (why) say(why, 2); }
  function finish() {
    const store = Quests.store, t = Math.round(race.t * 10) / 10;
    const best = store.raceBest, prize = t < 45 ? 60 : t < 60 ? 35 : 15, paid = store.raceDay === day();
    store.raceBest = Math.min(best || t, t);
    store.raceDay = day();
    quit();
    if (!paid) Quests.earn(prize); else Quests.save();
    Sound.fanfare();
    tell('The race at Giza', `Your time: ${t} seconds.\n${best ? `Your best before: ${best} seconds.` : 'Your first ride round the pyramids.'}\n\n${paid ? 'You have had your purse for today. Ride for glory.' : `The village pays you ${prize} silver. Under 60 seconds earns more, and under 45 the most.`}`, 'pyramid');
  }

  /* ---------- the snake charmer ---------- */
  const market = BAZAARS.find(b => b.town === 'Cairo');
  let snake = null, dance = 0;
  if (market) {
    const [nx, nz] = market.way;
    // the nearest open patch in front of the stalls, clear of walls on every side
    const open = (x, z) => !inHouse(x, z, 2.6) && !insideSolid(new THREE.Vector3(x, height(x, z) + 0.5, z), 2.6) && !Terrain.wet(x, z);
    let [x, z] = market.front;
    search: for (let r = 1; r < 30; r += 1.5) for (let a = 0; a < 6.28; a += 0.4) {
      const px = market.front[0] + Math.sin(a) * r, pz = market.front[1] + Math.cos(a) * r;
      if (open(px, pz) && open(px - nx * 1.4, pz - nz * 1.4)) { x = px; z = pz; break search; }
    }
    folkAt(x - nx * 1.4, z - nz * 1.4, Math.atan2(nx, nz), 'merchant', 'muslim');
    const g = new THREE.Group();
    g.position.set(x, height(x, z), z);
    g.rotation.y = Math.atan2(nx, nz);
    mesh(cyl(0.38, 0.3, 0.4, 16), 0xb08a58, g, 0, 0.2, 0, { map: 'wood' });
    mesh(cyl(1.1, 1.1, 0.03, 20), 0x8a2a24, g, 0, 0.02, 0, { map: 'cloth' });
    const cobra = new THREE.Group();
    mesh(taper([[0, 0, 0], [0.08, 0.25, 0.02], [-0.06, 0.5, 0.05], [0, 0.75, 0.1]], 0.07, 0.05, 20, 8), 0x6a5a2a, cobra);
    mesh(ball(0.13, 12).scale(1.5, 1.2, 0.4), 0x7a6a32, cobra, 0, 0.74, 0.1);   // the spread hood
    mesh(ball(0.07, 10).scale(1, 0.9, 1.4), 0x5a4a22, cobra, 0, 0.88, 0.16);
    cobra.position.y = -0.5;
    cobra.visible = false;
    g.add(cobra);
    scene.add(g);
    snake = { x, z, g, cobra };
  }
  function toss() {
    if (!Quests.spend(1)) return say('You have no coin to toss', 1.2);
    Sound.coin();
    dance = 9;
    say('The basket stirs', 1.6);
  }

  /* ---------- learning ---------- */
  const holy = (town, kind) => {
    const t = TOWNS.find(t => t.name === town), h = (mapShapes.pray || []).find(h => h.kind === kind && Math.hypot(h.x - t.x, h.z - t.z) < 45);
    return h && { x: h.x + h.way[0] * (h.w / 2 + 1.6), z: h.z + h.way[1] * (h.d / 2 + 1.6) };
  };
  const HOUSES = [
    { at: holy('Cairo', 'mosque'), label: 'F: hear a lesson at al-Azhar', title: 'A lesson at al-Azhar', texts: [
      'The teacher sits against a pillar and the students make a ring. The Fatimids founded this mosque two hundred years ago, soon after they founded Cairo.',
      'Today the talk is of Ibn al-Haytham, who worked in this city. He showed that we see because light enters the eye, and that a claim about nature must be put to the test.',
      'A student reads of the House of Knowledge that the caliph al-Hakim opened, with its books free to any who would sit and copy them.',
    ] },
    { at: holy('Fustat', 'synagogue'), label: 'F: ask about the storeroom', title: 'The synagogue of Ben Ezra', texts: [
      'Behind the wall is the geniza, where paper that may bear the name of God is laid up rather than thrown away: prayers, contracts, shopping lists and letters from traders as far as India.',
      'The physician Moses ben Maimon, lately come to Fustat, is writing a great ordering of the whole of Jewish law. People cross the city to ask his judgement.',
    ] },
    { at: holy('Fustat', 'church'), label: 'F: ask about the church', title: 'The Hanging Church', texts: [
      'It is called hanging because it rests across the towers of the old Roman fortress of Babylon, with the gateway running underneath. The Copts have prayed here for many centuries.',
    ] },
  ].filter(h => h.at);
  function lesson(h) {
    const i = (Quests.store.lessons ||= {})[h.title] || 0;
    Quests.store.lessons[h.title] = i + 1;
    Quests.save();
    tell(h.title, h.texts[i % h.texts.length], 'book');
  }
  function flood() {
    const m = new Date().getMonth();
    const text = m >= 7 && m <= 9 ? 'The river stands high on the marked column. A good flood: there will be bread this year, and the tax will be set to match.'
      : m >= 10 || m <= 1 ? 'The water is falling from the fields and leaving black earth behind. Sowing time.'
      : m <= 5 ? 'The river is low and slow. Farmers lift water to their plots and wait for the summer.'
      : 'The river has begun to climb. Criers in Cairo will call the new height every morning until it peaks.';
    tell('The Nilometer', `A tall column stands in the well, cut with marks an arm apart.\n\n${text}`, 'well');
  }
  function dig() {
    const store = Quests.store;
    if (store.dug === day()) return say('You have turned this sand over enough for one day', 1.8);
    store.dug = day();
    const found = Math.random() < 0.25 ? 0 : Math.floor(rand(4, 40));
    if (found) { Quests.earn(found); Sound.coin(); say(`Old coins in the sand  +${found} silver`, 2.4); }
    else { Quests.save(); say('Sand, and more sand', 1.6); }
  }

  spotSources.push(() => {
    if (Boats.aboard) return [];
    if (up) return [{ x: me().x, z: me().z, r: 2, label: 'F: climb down', act: descend }];
    const out = piers.map(p => line?.pier === p
      ? { x: p.x, z: p.z, r: 3, label: line.bite > 0 ? 'F: strike!' : 'F: pull in the line', act: reel }
      : { x: p.x, z: p.z, r: 2.2, label: 'F: cast a line', act: () => cast(p) });
    out.push({ x: PYR.x + PYR.side / 2 + 2, z: PYR.z, r: 3.5, label: 'F: climb the Great Pyramid', act: climb });
    out.push({ x: PX + 152, z: PZ + 30, r: 4, label: 'F: dig in the sand', act: dig });
    if (!race) out.push({ x: START[0], z: START[1], r: 4, label: Shop.mounted ? 'F: race round the pyramids' : 'F: the race (mount first)', act: () => Shop.mounted ? start() : say('Come back on a horse or a camel', 1.8) });
    if (snake) out.push({ x: snake.x, z: snake.z, r: 3, label: 'F: toss the charmer a coin', act: toss });
    if (NILOMETER.length) out.push({ x: NILOMETER[0], z: NILOMETER[1], r: 4.5, label: 'F: read the Nilometer', act: flood });
    for (const h of HOUSES) out.push({ x: h.at.x, z: h.at.z, r: 2.6, label: h.label, act: () => lesson(h) });
    return out;
  });

  let clock = 0;
  function update(dt) {
    clock += dt;
    if (line) {
      if (!near(line.pier.x, line.pier.z, 3) || player.state === 'dead') stow();
      else {
        float.position.y = SEA.level + 0.15 + Math.sin(clock * 2.4) * 0.05 - (line.bite > 0 ? 0.18 : 0);
        if (line.bite > 0) { line.bite -= dt; if (line.bite <= 0) { line.wait = rand(3, 8); say('It got away', 1.2); } }
        else if ((line.wait -= dt) <= 0) { line.bite = 1.6; Sound.splash(0.4); say('A bite! Press F', 1.5); }
      }
    }
    if (up) {
      const p = me(), l = up.ledge;
      if (!near(l.x, l.z, 30)) descend(false);
      else { p.x = clamp(p.x, l.x - 1.2, l.x + 1.2); p.z = clamp(p.z, l.z - 1.2, l.z + 1.2); p.y = l.y; }
    }
    if (race) {
      race.t += dt;
      const [x, z] = GATES_[race.next];
      if (player.state === 'dead' || race.t > 180 || !near(START[0], START[1], 420)) quit('The race is off');
      else if (!Shop.mounted) quit('You left the saddle: the race is off');
      else if (near(x, z, 7)) {
        flags[race.next].visible = false;
        if (++race.next === GATES_.length) finish();
        else { flags[race.next].visible = true; Sound.accept(); say(`Gate ${race.next} of ${GATES_.length}  ·  ${race.t.toFixed(1)} s`, 1.6); }
      }
    }
    if (snake) {
      dance = Math.max(0, dance - dt);
      const want = dance > 0 ? 0.3 : -0.5, c = snake.cobra;
      c.position.y += (want - c.position.y) * Math.min(1, 2.5 * dt);
      c.visible = c.position.y > -0.45;
      c.rotation.z = Math.sin(clock * 2.2) * 0.28;
      c.rotation.y = Math.sin(clock * 1.3) * 0.5;
    }
  }
  return { update, climb, start, cast, piers, get racing() { return race; }, get up() { return !!up; }, GATES: GATES_, snake, houses: HOUSES };
})();
