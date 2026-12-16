'use strict';
/* Runs the story in story-data.js. Progress is saved after every step, so it can be played over
   many days. In co-op the leader's story is the one being played; companions see its marker. */
const Story = (() => {
  // The road you walk is the one for the faith you chose. It is fixed when the story begins, so a
  // change of clothes can never move you onto a different road halfway through.
  const road = () => STORY_BY_FAITH[data().faith || (choice && choice.faith) || 'christian'];
  const titleOf = () => STORY_NAMES[data().faith || (choice && choice.faith) || 'christian'];
  const startAt = () => road()[0].steps[0].at;
  const KIND = {
    outlaw:   { name: 'Outlaw', hp: 60, dmg: 11, wind: 0.75, guard: 0.15, combo: 1, speed: 2.4, look: { tunic: 0x6a5a3a, armor: 0x4a3a28, trousers: 0x3c3228, head: 'hood', cloth: 0x55482f, shield: 0x6a4a28, shieldSize: 0.23 } },
    raider:   { name: 'Raider', hp: 85, dmg: 14, wind: 0.64, guard: 0.3, combo: 2, speed: 2.8, look: { tunic: 0x4a3038, armor: 0x302428, trousers: 0x2a2628, head: 'cap', cloth: 0x231c20, shield: 0x5a3a2a, shieldSize: 0.25, sword: 'sabre' } },
    sergeant: { name: 'Sergeant', hp: 110, dmg: 16, wind: 0.6, guard: 0.45, combo: 2, speed: 2.6, look: { tunic: 0x5a6068, armor: 0x8b9096, trousers: 0x3a3a3c, head: 'kettle', cloth: 0x5a6068, shield: 0x6a6a5a, shieldSize: 0.28 } },
    captain:  { name: 'Captain', hp: 170, dmg: 20, wind: 0.54, guard: 0.55, combo: 3, speed: 2.7, look: { tunic: 0x2c3a2c, armor: 0x9aa0a8, trousers: 0x2a2a2a, head: 'helm', cloth: 0x2c3a2c, shield: 0x3a4a3a, shieldSize: 0.3, cape: 0x4a2a22, shieldShape: 'kite', sword: 'broad' } },
    champion: { name: 'Champion', hp: 260, dmg: 23, wind: 0.5, guard: 0.6, combo: 3, speed: 2.8, look: { tunic: 0x2a2020, armor: 0x707680, trousers: 0x222022, head: 'helm', cloth: 0x2a2020, shield: 0x2a1c18, shieldSize: 0.31, cape: 0x6a1c14, shieldShape: 'kite', sword: 'broad', beard: 0x8a3a1a } },
  };
  // Raise VERSION whenever the chapters change, so an old save cannot land in the wrong chapter.
  const VERSION = 2;   // 1 was the ten-chapter "Road to 1187"; its saves carry no number at all
  const fresh = () => ({ c: 0, s: 0, peace: 0, flags: {}, on: false, ending: '', faith: '', ver: VERSION });
  const data = () => {
    const st = Quests.store;
    if (!st.story) return (st.story = fresh());
    if (st.story.ver !== VERSION) {   // a save from an older story starts the new road cleanly
      st.story = fresh();
      Quests.save();
    }
    return st.story;
  };
  const save = () => Quests.save();

  const chapter = () => road()[data().c];
  const stepsOf = ch => ch.branches ? ch.branches[data().flags.fight_on ? 'fight_on' : 'terms'] : ch.steps;
  const step = () => (data().on && chapter() ? stepsOf(chapter())[data().s] : null);

  function clearSpot(x, z) {   // the nearest place a person can stand
    const p = new THREE.Vector3();
    for (let r = 0; r <= 14; r += 1) for (let a = 0; a < Math.PI * 2; a += r ? 1 / r : 7) {
      const qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r;
      if (!insideSolid(p.set(qx, height(qx, qz) + 0.5, qz), 0.6) && !inHouse(qx, qz, 0.6)) return [qx, qz];
    }
    return [x, z];
  }
  function person(role, faith, x, z) {
    const p = makePerson(role, faith);
    p.who = { role, faith };
    p.root.position.set(x, height(x, z), z);
    return p;
  }
  const gone = p => { scene.remove(p.root); p.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); };

  /* ---------- the things a step puts in the world ---------- */
  let live = null;   // { key, npc, items, fight, escort }
  function tidy() {
    if (!live) return;
    if (live.npc) gone(live.npc);
    for (const f of live.folk || []) gone(f.p);
    for (const it of live.items || []) scene.remove(it.mesh);
    for (const p of live.escort?.people || []) gone(p);
    if (live.escort?.beast) gone(live.escort.beast);
    Battle.clear('story');
    live = null;
  }
  function setUp(s) {
    live = { key: `${data().c}.${data().s}` };
    if (s.talk) {
      const who = CAST[s.talk], [x, z] = clearSpot(...s.at);
      live.npc = person(who.role, who.faith, x, z);
    }
    if (s.take) live.items = s.spots.map(spot => {
      const at = clearSpot(...spot), mesh = makeItem(s.take);
      mesh.position.set(at[0], height(...at), at[1]);
      return { at, mesh };
    });
    if (s.fight) live.fight = { at: clearSpot(...s.fight), wave: -1, left: 0, wait: 0 };
    if (s.ask) live.folk = s.ask.map(([role, faith, x, z, name, line]) => {
      const [qx, qz] = clearSpot(x, z);
      return { p: person(role, faith, qx, qz), name, line, heard: false };
    });
    if (s.race) {
      const points = s.race.map(q => clearSpot(...q));
      let length = 0;
      for (let i = 1; i < points.length; i++) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      live.race = { points, i: 0, t: null, secs: Math.round(length / 6 + 15) };   // running is 9 a second
    }
    if (s.hold) live.hold = { at: clearSpot(...s.hold), t: s.secs, next: 0, near: false };
    if (s.escort) {
      const route = s.route, faiths = ['christian', 'muslim', 'jewish'];
      const roles = { caravan: ['merchant', 'townsman'], cart: ['merchant', 'townsman'], pilgrims: ['pilgrim', 'woman', 'pilgrim', 'child'], refugees: ['woman', 'townsman', 'child', 'scholar', 'woman'] }[s.escort];
      const people = roles.map((r, i) => person(r, faiths[i % 3], route[0][0] - i * 1.2, route[0][1]));
      const beast = s.escort === 'caravan' ? makeCamel(false) : s.escort === 'cart' ? makeCart() : null;
      beast?.root.position.set(route[0][0], 0, route[0][1]);
      live.escort = { route, people, beast, at: new THREE.Vector3(route[0][0], 0, route[0][1]), next: 1, held: false, trail: [], started: false };
    }
  }
  function makeCart() {
    const root = new THREE.Group(), wood = { map: 'wood' };
    // bed of planks on two long beams, with side rails and corner stakes
    mesh(box(1.5, 0.42, 2.1), 0x8a5c34, root, 0, 0.86, 0, wood);
    mesh(box(1.6, 0.1, 2.14), 0x6a4424, root, 0, 0.63, 0, wood);
    for (const x of [-0.47, 0, 0.47]) mesh(box(0.03, 0.02, 2.0), 0x5a3a1e, root, x, 1.08, 0, wood);
    for (const s of [-1, 1]) {
      mesh(box(0.07, 0.34, 2.05), 0x9a6a3e, root, s * 0.74, 1.22, 0, wood);
      mesh(box(0.1, 0.08, 2.16), 0x6a4424, root, s * 0.74, 1.4, 0, wood);
      for (const z of [-0.98, 0, 0.98]) mesh(box(0.09, 0.7, 0.09), 0x5a3a1e, root, s * 0.74, 1.12, z, wood);
    }
    for (const z of [-1.02, 1.02]) {   // headboard and tailboard
      mesh(box(1.46, 0.36, 0.07), 0x9a6a3e, root, 0, 1.24, z, wood);
      mesh(box(1.56, 0.08, 0.11), 0x6a4424, root, 0, 1.44, z, wood);
    }
    // jars and sacks of the merchant's load, roped down under a cloth
    for (let i = 0; i < 6; i++) {
      const jx = i % 2 ? 0.34 : -0.34, jz = -0.72 + Math.floor(i / 2) * 0.72;
      mesh(ball(0.25, 12), i % 3 === 0 ? 0xd0a878 : 0xb0643a, root, jx, 1.34, jz).scale.set(0.95, 1.34, 0.95);
      mesh(cyl(0.1, 0.085, 0.12, 9), 0x9a5430, root, jx, 1.68, jz);
      mesh(cyl(0.115, 0.1, 0.1, 9), 0xd8c8a0, root, jx, 1.67, jz);
    }
    mesh(ball(0.3, 12), 0xc9b088, root, 0, 1.25, 0.9, wood).scale.set(1.2, 0.6, 0.6);
    mesh(box(1.58, 0.03, 2.14), 0xd8c8a8, root, 0, 1.46, 0, { map: 'cloth', side: THREE.DoubleSide });
    for (const z of [-0.6, 0.15, 0.75]) mesh(new THREE.TorusGeometry(0.82, 0.02, 5, 16, Math.PI), 0x6a4a2a, root, 0, 1.0, z).rotation.x = Math.PI / 2 - 0.25;
    // two spoked wheels with hubs and iron rims
    for (const x of [-0.85, 0.85]) {
      const wheel = mesh(new THREE.TorusGeometry(0.5, 0.065, 8, 24), 0x4a3018, root, x, 0.58, 0, wood);
      wheel.rotation.y = Math.PI / 2;
      const rim = mesh(new THREE.TorusGeometry(0.565, 0.028, 6, 24), 0x2e2c2a, root, x, 0.58, 0, { metal: 0.6, rough: 0.5 });
      rim.rotation.y = Math.PI / 2;
      mesh(cyl(0.12, 0.12, 0.16, 12), 0x3a2414, root, x, 0.58, 0).rotation.z = Math.PI / 2;   // hub
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 8;
        mesh(box(0.045, 0.95, 0.045), 0x5a3a1e, root, x, 0.58, 0).rotation.x = a;
      }
    }
    // axle, shafts and a crossbar for the team
    mesh(cyl(0.055, 0.055, 1.9, 8), 0x3a2414, root, 0, 0.58, 0).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) mesh(box(0.09, 0.09, 2.0), 0x6a4424, root, s * 0.46, 0.7, 2.0, wood);
    mesh(box(1.2, 0.08, 0.1), 0x6a4424, root, 0, 0.78, 2.96);
    scene.add(root);
    return { root, legs: [] };
  }

  function extras() {   // what companions need to see of this step
    if (!live) return [];
    const out = [], at = o => ({ x: Math.round(o.position.x * 100) / 100, z: Math.round(o.position.z * 100) / 100, ry: Math.round(o.rotation.y * 100) / 100 });
    const add = (id, p) => out.push({ id: `${live.key}:${id}`, k: 'person', ...p.who, ...at(p.root) });
    if (live.npc) add('n', live.npc);
    (live.folk || []).forEach((f, i) => add('f' + i, f.p));
    for (const it of live.items || []) out.push({ id: `${live.key}:i${it.at}`, k: 'item', kind: step().take, x: it.at[0], z: it.at[1] });
    (live.escort?.people || []).forEach((p, i) => add('e' + i, p));
    if (live.escort?.beast) out.push({ id: `${live.key}:b`, k: step().escort === 'cart' ? 'cart' : 'camel', ...at(live.escort.beast.root) });
    return out;
  }

  /* ---------- enemies ---------- */
  function band(spec, x, z, boss) {
    const [kind, n] = spec, base = KIND[kind], out = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 5;
      const [ex, ez] = clearSpot(x + Math.cos(a) * r, z + Math.sin(a) * r);
      const name = boss && kind === 'champion' ? boss : base.name;
      out.push(Battle.spawn({ ...base, name, at: [ex, ez], yaw: Math.atan2(x - ex, z - ez), pause: [0.8, 1.8] }, { tag: 'story', aggro: 30, scale: kind === 'champion' ? 1.14 : kind === 'captain' ? 1.07 : 1 }));
    }
    return out;
  }

  /* ---------- moving on ---------- */
  function advance() {
    const d = data(), ch = chapter();
    tidy();
    d.s++;
    if (d.s < stepsOf(ch).length) { save(); Sound.accept(); return; }
    Quests.earn(ch.pay);
    Net.reward(ch.pay);
    if (typeof Rep !== 'undefined' && Rep.onHelp) Rep.onHelp('story');
    player.hp = player.maxHp;
    Sound.fanfare();
    d.c++; d.s = 0;
    if (d.c >= road().length) return finish(ch);
    save();
    card(road()[d.c], `Chapter ${d.c} done  +${ch.pay} silver`, ch.summary);
  }
  /** The card between chapters: what you just did, then where you are going. */
  function card(ch, note, recap) {
    const d = data(), part = `Chapter ${d.c + 1} of ${road().length}`;
    Net.tell(`${ch.title}  (${ch.year})`, ch.intro);
    const text = [note, recap ? `What just happened: ${recap}` : '', `${part}. ${ch.intro}`,
      'Your progress is saved. Press Y to set the story aside or look at it again.'].filter(Boolean).join('\n\n');
    if (ch.branches && d.s === 0 && !d.flags.gates_chosen && !d.flags.fight_on) {
      return Quests.show(`${ch.title}  —  ${ch.year}`, `${text}\n\nThe army is at the walls. Go out under a flag to ask for terms, or stand on the walls and fight.`, [
        ['Go out under a flag', () => { d.flags.fight_on = false; d.flags.gates_chosen = true; save(); card(ch, note, recap); }],
        ['Stand on the walls', () => { d.flags.fight_on = true; d.flags.gates_chosen = true; save(); card(ch, note, recap); }],
      ], 'book');
    }
    Quests.show(`${ch.title}  —  ${ch.year}`, text, [['Continue']], 'book');
  }
  function finish(last) {
    const d = data(), peace = !d.flags.fight_on;
    d.ending = peace ? 'The Open Gates' : 'The Burning Walls';
    d.on = false;
    save();
    const home = {
      christian: 'Anselm keeps the hospital open through the winter. On the first Sunday after the gates open, the psalms are sung badly and nobody minds.',
      muslim: 'Shaykh Idris reads the names of the dead on Friday, and the baker\'s name is not among them. That is one thing you can hold on to.',
      jewish: 'Miriam keeps her father\'s books and buys back his old house on Tanners Street. The mezuzah on the door is the one from the cellar.',
    }[d.faith || 'christian'];
    const lines = peace
      ? [d.peace >= 8 ? 'People of three faiths tell their grandchildren that someone at the gate treated them decently when it would have been easy not to.' : 'The city changed hands without a slaughter. History records that much.',
        home,
        d.flags.sheltered ? 'The families you hid still send bread to your door.' : 'You sometimes wonder about the families in the northern quarter.',
        d.flags.spared_boy ? 'A young man with a limp guards caravans on the Jaffa road. He never takes a second fee.' : '']
      : ['The songs will call it glorious. You will not.',
        d.peace >= 8 ? 'Still, when the worst came, people you had helped pulled you out of the rubble.' : 'Few came looking for you afterwards.',
        home,
        d.flags.sold_secret ? 'You never spend the last of the Sultan\'s coins.' : ''];
    const recap = last && last.summary ? `What just happened: ${last.summary}` : '';
    Quests.show(`The end: ${d.ending}  —  ${titleOf()}`, [recap, ...lines].filter(Boolean).join('\n\n') +
      `\n\nYou walked ${titleOf()}. Thank you for walking it. Press Y if you ever wish to walk it again.`, [['Continue']], 'gate');
  }
  function converse(s) {
    const who = CAST[s.talk];
    const page = i => {
      const last = i === s.lines.length - 1;
      Net.tell(who.name, s.lines[i]);
      Quests.show(who.name, s.lines[i], [[last && !s.choose ? 'Farewell' : 'Continue', () => {
        if (!last) return page(i + 1);
        if (!s.choose) return advance();
        Quests.show(who.name, s.choose.ask, s.choose.options.map(([label, peace, flag, reply]) => [label, () => {
          const d = data();
          d.peace += peace; d.flags[flag] = true;
          Quests.show(who.name, reply, [['Continue', advance]], who.name);
        }]), who.name);
      }]], who.name);
    };
    page(0);
  }
  function begin() {
    const d = data();
    if (!d.faith) d.faith = (choice && choice.faith) || 'christian';   // the road you chose in the creator
    d.on = true;
    save();
    card(chapter());
  }
  function restart() { tidy(); }   // after a fall: the step is set up afresh

  const LABEL = { christian: 'Christian', muslim: 'Muslim', jewish: 'Jewish' };
  /** A note for the journal when the character's faith no longer matches the road this story began on. */
  function changedFaith(d) {
    if (!d.faith || !choice || d.faith === choice.faith) return '';
    return `You began this road as ${LABEL[d.faith]}. Your character is now ${LABEL[choice.faith] || choice.faith}, so the story stays on its own road. Start over chooses the road for your new faith.`;
  }
  function journal() {
    const d = data(), ch = chapter(), title = titleOf(), total = road().length, note = changedFaith(d);
    if (!ch) return Quests.show(title, [`You finished the story: ${d.ending}.`, note].filter(Boolean).join('\n\n'),
      [['Start it again', () => { tidy(); Quests.store.story = fresh(); save(); }], ['Close']], 'book');
    if (!d.on) {
      return Quests.show(title, [d.c || d.s ? `You left off in chapter ${d.c + 1} of ${total}: ${ch.title}.` : 'Your road begins at the S on your map.', note].filter(Boolean).join('\n\n'),
        [...(d.c || d.s ? [['Take it up again', begin]] : []), ['Close']], 'book');
    }
    Quests.show(`${ch.title}  —  ${ch.year}`, [`${title}. Chapter ${d.c + 1} of ${total}.`, step().goal, note].filter(Boolean).join('\n\n'),
      [['Set it aside', () => { data().on = false; tidy(); save(); }], ['Start over', () => Quests.show('Start the story over?', 'All your story progress will be lost. The next road is chosen by the faith your character has then.', [['Yes, start over', () => { tidy(); Quests.store.story = fresh(); save(); }], ['No']])], ['Close']], 'book');
  }

  /* ---------- where the S stands ---------- */
  function target() {
    const d = data(), s = step();
    if (!d.on) return d.ending ? null : startAt();
    if (!s) return null;
    if (s.talk) return live?.npc ? [live.npc.root.position.x, live.npc.root.position.z] : s.at;
    if (s.go) return s.go;
    if (s.take) return live?.items?.[0]?.at || s.spots[0];
    if (s.fight) return s.fight;
    if (s.ask) { const f = live?.folk?.find(f => !f.heard); return f ? [f.p.root.position.x, f.p.root.position.z] : [s.ask[0][2], s.ask[0][3]]; }
    if (s.race) return live?.race ? live.race.points[live.race.i] : s.race[0];
    if (s.hold) return s.hold;
    if (s.escort) return live?.escort ? [live.escort.at.x, live.escort.at.z] : s.route[0];
    return null;
  }
  function goal() {
    const s = step();
    if (!s) return null;
    let extra = '';
    if (s.take && live?.items) extra = ` (${s.spots.length - live.items.length} of ${s.spots.length})`;
    if (s.fight && live?.fight?.wave >= 0 && s.waves.length > 1) extra = ` (wave ${live.fight.wave + 1} of ${s.waves.length})`;
    if (s.ask && live?.folk) extra = ` (${live.folk.filter(f => f.heard).length} of ${s.ask.length})`;
    if (s.race && live?.race) extra = live.race.t === null ? ' (the time starts at the S)' : ` (${Math.ceil(live.race.t)} seconds, ${live.race.i} of ${live.race.points.length})`;
    if (s.hold && live?.hold) extra = live.hold.t <= 0 ? ' (finish them)' : live.hold.near ? ` (${Math.ceil(live.hold.t)} seconds)` : ' (get to the S)';
    if (s.escort && live?.escort) extra = live.escort.held ? ' (ambush!)' : ' (stay close)';
    return `${chapter().title}: ${s.goal}${extra}`;
  }

  /* ---------- every frame ---------- */
  let lead = null;   // the leader's marker and goal, when you have joined someone else
  function update(dt) {
    const s = step();
    if (lead || !s) { if (live) tidy(); return; }
    if (live && live.key !== `${data().c}.${data().s}`) tidy();
    if (!live) setUp(s);
    const p = player.model.root.position;
    const near = (x, z, r) => Net.near(x, z, r);   // anyone in your party will do

    if (s.talk) {
      const t = live.npc.root;
      t.position.y = height(t.position.x, t.position.z);
      if (near(t.position.x, t.position.z, 8)) t.rotation.y = Math.atan2(p.x - t.position.x, p.z - t.position.z);
    }
    if (s.go && near(s.go[0], s.go[1], 9)) { say(s.say, 3); return advance(); }
    if (s.take) {
      for (let i = live.items.length - 1; i >= 0; i--) {
        if (near(...live.items[i].at, 2.3)) { scene.remove(live.items[i].mesh); live.items.splice(i, 1); say(s.say, 1.6); Sound.coin(); }
      }
      if (!live.items.length) return advance();
    }
    if (s.fight) {
      const f = live.fight;
      if (f.wave < 0 && !near(...f.at, 24)) return;
      f.left = Battle.list.filter(e => e.tag === 'story' && e.state !== 'dead').length;
      if (f.left) f.wait = 0;
      else {
        if (f.wave >= s.waves.length - 1) { if ((f.wait += dt) > 1.6) return advance(); return; }
        if (f.wave >= 0 && (f.wait += dt) < 2.5) return;
        f.wait = 0; f.wave++;
        band(s.waves[f.wave], ...f.at, s.boss);
        if (f.wave) { player.hp = Math.min(player.maxHp, player.hp + 30); say('More are coming', 1.6); }
      }
    }
    if (s.escort) escort(s, live.escort, dt, p);
    if (s.ask) for (const f of live.folk) {
      const t = f.p.root;
      if (near(t.position.x, t.position.z, 8)) t.rotation.y = Math.atan2(p.x - t.position.x, p.z - t.position.z);
    }
    if (s.race) {
      const r = live.race;
      if (near(...r.points[r.i], 5)) {
        if (!r.i) { r.t = r.secs; say('Ride!', 1.2); }
        Sound.coin();
        if (++r.i >= r.points.length) { say(s.say, 2.5); return advance(); }
      }
      if (r.t !== null && (r.t -= dt) <= 0) { r.t = null; r.i = 0; say('Too slow. Go back to the start', 3); }
    }
    if (s.hold) {
      const h = live.hold;
      h.near = near(...h.at, 22);
      const alive = Battle.list.some(f => f.tag === 'story' && f.state !== 'dead');
      if (h.t <= 0) { if (!alive) return advance(); return; }
      if (!h.near) return;
      h.t -= dt; h.next -= dt;
      if (h.next <= 0 && h.t > 8) {
        h.next = s.every;
        band(s.band, ...h.at);
        if (h.t < s.secs - 1) { player.hp = Math.min(player.maxHp, player.hp + 25); say('More are coming', 1.6); }
      }
    }
  }

  function escort(s, e, dt, p) {
    const dist = Net.distance(e.at.x, e.at.z);
    const enemies = Battle.list.some(f => f.tag === 'story' && f.state !== 'dead');
    if (e.held && !enemies) { e.held = false; player.hp = Math.min(player.maxHp, player.hp + 35); say('The road is clear', 1.6); }
    if (!e.started) {
      if (dist < 6) { e.started = true; say('Stay close to them', 2); }
    }
    const walking = e.started && !e.held && dist < 16;
    let moved = 0;
    if (walking) {
      const [tx, tz] = e.route[e.next];
      const dx = tx - e.at.x, dz = tz - e.at.z, d = Math.hypot(dx, dz);
      moved = Math.min(d, 3.1 * dt);
      if (d > 0.05) {
        e.at.x += dx / d * moved; e.at.z += dz / d * moved;
        e.yaw = Math.atan2(dx, dz);
      }
      if (d < 0.4) {
        const ambush = s.ambush?.[e.next];
        if (ambush) { e.held = true; band(ambush, e.at.x, e.at.z); say('Ambush!', 1.8); Sound.horn(0.8); }
        if (++e.next >= e.route.length) {
          if (!ambush) return advance();
          e.next = e.route.length - 1;
        }
      }
    }
    e.at.y = height(e.at.x, e.at.z);
    e.trail.unshift([e.at.x, e.at.z, e.yaw || 0]);
    if (e.trail.length > 600) e.trail.pop();
    const spot = lag => {   // a point this far back along the way already walked
      let left = lag;
      for (let i = 1; i < e.trail.length; i++) {
        left -= Math.hypot(e.trail[i][0] - e.trail[i - 1][0], e.trail[i][1] - e.trail[i - 1][1]);
        if (left <= 0) return e.trail[i];
      }
      const [x, z, yaw] = e.trail[e.trail.length - 1];
      return [x - Math.sin(yaw) * left, z - Math.cos(yaw) * left, yaw];
    };
    const b = e.beast;
    if (b) {
      b.root.position.set(e.at.x, e.at.y, e.at.z);
      if (e.yaw !== undefined) b.root.rotation.y = e.yaw;
      b.walked = (b.walked || 0) + moved * 2.6;
      b.legs.forEach((g, i) => { g.rotation.x = moved ? Math.sin(b.walked) * (i % 2 ? -0.32 : 0.32) : 0; });
      b.root.visible = Math.hypot(p.x - e.at.x, p.z - e.at.z) < 130;
      if (!Boats.aboard && !Homes.inside) {
        const rad = step().escort === 'cart' ? 1.65 : 1.35, dx = p.x - e.at.x, dz = p.z - e.at.z, d = Math.hypot(dx, dz);
        if (d < rad && d > 0.001) { p.x = e.at.x + dx / d * rad; p.z = e.at.z + dz / d * rad; }
      }
    }
    e.people.forEach((person, i) => {
      const [x, z, yaw] = spot((b ? 2.8 : 0) + i * 1.5);
      const side = (i % 2 ? 0.7 : -0.7);
      person.root.position.set(x + Math.cos(yaw) * side, 0, z - Math.sin(yaw) * side);
      person.root.position.y = height(person.root.position.x, person.root.position.z);
      person.root.rotation.y = yaw;
      swing(person, dt, moved / Math.max(dt, 0.001));
    });
  }

  spotSources.push(() => {
    const s = step(), d = data();
    if (lead || Homes.inside) return [];
    if (s?.ask && live?.folk) return live.folk.filter(f => !f.heard).map(f => ({
      x: f.p.root.position.x, z: f.p.root.position.z, r: 3.4, label: 'F: question ' + f.name.replace(/^(A|The) /, m => m.toLowerCase()),
      act: () => { Net.tell(f.name, f.line); Quests.show(f.name, f.line, [['Continue', () => { f.heard = true; if (live.folk.every(g => g.heard)) advance(); }]]); },
    }));
    if (!d.on) return !d.ending && !d.c && !d.s ? [{ x: startAt()[0], z: startAt()[1], r: 3.4, label: `F: begin the story, ${titleOf()}`, act: begin }] : [];
    if (s?.talk && live?.npc) {
      const t = live.npc.root.position;
      return [{ x: t.x, z: t.z, r: 3.4, label: 'F: talk to ' + CAST[s.talk].name.replace(/^The /, 'the '), act: () => converse(s) }];
    }
    return [];
  });

  /* the tall S over the next place in the story */
  const letter = paint((g, n) => {
    g.clearRect(0, 0, n, n);
    g.fillStyle = '#2c5f9e'; g.beginPath(); g.arc(n / 2, n / 2, n * 0.45, 0, 7); g.fill();
    g.strokeStyle = '#ffe2a0'; g.lineWidth = n * 0.06; g.stroke();
    g.fillStyle = '#ffffff'; g.font = `bold ${n * 0.62}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('S', n / 2, n * 0.54);
  });
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: letter, depthTest: false, fog: false }));
  sign.scale.set(1.5, 1.5, 1);
  scene.add(sign);
  function draw() {
    const at = lead ? lead.mark : target(), p = player.model.root.position;
    sign.visible = !!at && !Homes.inside && !creating && !duel && !Quests.talking && Math.hypot(at[0] - p.x, at[1] - p.z) < 90;
    if (sign.visible) sign.position.set(at[0], height(at[0], at[1]) + 4, at[1]);
  }

  return {
    update, restart, draw, journal, goal, begin, step,
    get title() { return titleOf(); },
    marker: () => lead ? lead.mark : target(),
    // co-op: a companion follows the leader's marker and goal
    follow(info) { lead = info; if (info) tidy(); },
    extras, makeCart,
    get state() { return data(); },
    get active() { return !!(data().on && step()) && !lead; },
  };
})();

addEventListener('keydown', e => {
  if (creating || e.repeat || e.target.tagName === 'INPUT' || !running) return;
  if (e.code === 'KeyY') Quests.talking ? Quests.close() : Story.journal();
});
