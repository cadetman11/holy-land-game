'use strict';
/* Things happening: market days, street performers, wedding parties, fishermen hauling their nets and
   bandits lying in wait on the roads. Which town has what changes with the game's days. */
const Events = (() => {
  const dayNo = () => Math.floor(Date.now() / 1000 / 480);
  const towns = () => Routines.towns;
  const me = () => player.model.root.position;
  const from = (x, z) => Math.hypot(me().x - x, me().z - z);
  const tell = (title, text, pic) => Quests.show(title, text, [['Close']], pic || title);
  const FAITH = ['muslim', 'christian', 'jewish'];
  let cultureNow = null;
  const person = (role, i) => makePerson(role, FAITH[i % 3], cultureNow);
  const stand = (p, x, z, face) => { p.root.position.set(x, height(x, z), z); p.root.rotation.y = face; };

  // open ground near a point, with room round it
  function clearing(x, z, pad, r0 = 3) {
    const probe = new THREE.Vector3();
    for (let r = r0; r < 45; r += 1.5) for (let a = 0.3; a < 6.5; a += 0.45) {
      const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      if (!inHouse(px, pz, pad) && !insideSolid(probe.set(px, height(px, pz) + 0.6, pz), pad) && !Terrain.wet(px, pz)) return [px, pz];
    }
    return null;
  }
  const centre = t => t.name === 'Jerusalem' ? [-14, 12] : [t.x, t.z];

  /* A happening that belongs to a town: built when you come near, cleared when you leave or the day turns. */
  function happening(offset, build) {
    let now = null;
    return {
      get town() { const list = towns(); return list[(dayNo() + offset) % list.length]; },
      get live() { return now; },
      step(dt) {
        const t = this.town, near = from(...centre(t)) < t.r + 110;
        if (now && (now.town !== t || now.day !== dayNo() || from(...centre(now.town)) > now.town.r + 160)) {
          for (const g of now.things) scene.remove(g);
          now = null;
        }
        if (!now && near) {
          const things = [], add = g => (scene.add(g), things.push(g), g);
          cultureNow = t.culture;
          const made = build(t, add);
          cultureNow = null;
          if (made) now = { town: t, day: dayNo(), things, ...made };
        }
        now?.step?.(dt);
      },
    };
  }
  const folkOf = (add, role, i) => { const p = person(role, i); add(p.root); return p; };

  /* ---------- market day ---------- */
  const market = happening(0, (t, add) => {
    const stalls = [], cloths = [0xb8432f, 0x2f6f8f, 0xd8a43a, 0x6f8a3a];
    const [cx, cz] = centre(t);
    let k = 0;
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.8, at = clearing(cx + Math.sin(a) * 9, cz + Math.cos(a) * 9, 1.9, 0);
      if (!at || stalls.some(s => Math.hypot(s.x - at[0], s.z - at[1]) < 4)) continue;
      const [x, z] = at, face = Math.atan2(cx - x, cz - z), g = new THREE.Group();
      g.position.set(x, height(x, z), z);
      g.rotation.y = face;
      mesh(box(2.2, 0.85, 0.8), 0x7a5030, g, 0, 0.43, 0.3, { map: 'wood' });
      for (const sx of [-1.15, 1.15]) for (const sz of [-0.75, 0.75]) mesh(cyl(0.05, 0.06, 2.4, 6), 0x6a4424, g, sx, 1.2, sz);
      mesh(box(2.6, 0.07, 1.9), cloths[i], g, 0, 2.43, 0, { map: 'cloth' });
      for (let j = -1; j <= 1; j++) mesh(ball(0.22, 8).scale(1, 0.6, 1), [0xc8562a, 0x7a9a3a, 0xe0a82c][(i + j + 3) % 3], g, j * 0.65, 0.94, 0.3);
      add(g);
      stalls.push({ x, z, face });
      stand(folkOf(add, i % 2 ? 'woman' : 'merchant', k++), x - Math.sin(face) * 0.5, z - Math.cos(face) * 0.5, face);
      const buyer = clearing(x + Math.sin(face) * 1.6, z + Math.cos(face) * 1.6, 0.5, 0);
      if (buyer) stand(folkOf(add, 'townsman', k++), ...buyer, face + Math.PI);
    }
    const crier = clearing(cx + 3, cz - 3, 0.9, 0);
    if (!crier || !stalls.length) return null;
    stand(folkOf(add, 'merchant', 2), ...crier, Math.atan2(cx - crier[0], cz - crier[1]));
    say(`It is market day at ${t.name}`, 3);
    return { crier, stalls };
  });

  /* ---------- a juggler, and a teller of tales ---------- */
  const TALES = [
    'There was once a fisherman of Tiberias who drew up a jar, and in the jar was nothing at all. He sold the jar, bought a net twice as wide, and never complained of an empty jar again.',
    'A merchant asked his camel which road it preferred, the steep one or the flat. "Is there," said the camel, "something wrong with the one where we stay here?"',
    'Three men of three faiths shared one well and could not agree whose it was. While they argued, their three daughters drew the water, and it was good.',
    'A thief broke into a scholar\'s house by night and found only books. He left a coin on the sill, out of pity.',
  ];
  const show = happening(3, (t, add) => {
    const [cx, cz] = centre(t);
    const at = clearing(cx - 8, cz + 7, 2.4, 0);
    if (!at) return null;
    const [x, z] = at, face = Math.atan2(cx - x, cz - z);
    const juggler = folkOf(add, 'townsman', 0);
    stand(juggler, x, z, face);
    const balls = [0xc8432f, 0xd8b040, 0x3f7fbf].map(c => add(new THREE.Mesh(ball(0.11, 10), new THREE.MeshStandardMaterial({ color: linear(c) }))));
    for (let i = 0; i < 4; i++) {
      const a = face - 0.9 + i * 0.6, w = clearing(x + Math.sin(a) * 2.6, z + Math.cos(a) * 2.6, 0.4, 0);
      if (w) stand(folkOf(add, ['child', 'woman', 'townsman', 'child'][i], i), ...w, Math.atan2(x - w[0], z - w[1]));
    }
    let clock = 0;
    return {
      at,
      step(dt) {
        clock += dt;
        swing(juggler, dt, 0);
        juggler.arms[0].rotation.x = -1.2 + Math.sin(clock * 7) * 0.3;
        juggler.arms[1].rotation.x = -1.2 - Math.sin(clock * 7) * 0.3;
        const y = height(x, z);
        balls.forEach((b, i) => {
          const u = (clock * 0.9 + i / 3) % 1, side = Math.sin(u * Math.PI * 2) * 0.42;
          b.position.set(x + Math.cos(face) * side + Math.sin(face) * 0.4, y + 1.2 + Math.abs(Math.sin(u * Math.PI)) * 1.2, z - Math.sin(face) * side + Math.cos(face) * 0.4);
        });
      },
    };
  });
  let tale = 0;
  function listen() {
    if (!Quests.spend(1)) return say('You have no coin for the hat', 1.4);
    Sound.coin();
    tell('A tale in the street', `The juggler catches your coin among the balls, and tells you this while they fly.\n\n${TALES[tale++ % TALES.length]}`);
  }

  /* ---------- a wedding party ---------- */
  const wedding = happening(5, (t, add) => {
    const [cx, cz] = centre(t), loop = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, at = clearing(cx + Math.sin(a) * 12, cz + Math.cos(a) * 12, 1, 0);
      if (at) loop.push(at);
    }
    if (loop.length < 3) return null;
    // the way round, street by street
    const g = ground(), path = [];
    for (let i = 0; i < loop.length; i++) {
      const way = Routines.route(g, loop[i], loop[(i + 1) % loop.length]);
      if (way) path.push(...way);
    }
    function ground() { return Routines.ground(t); }
    if (path.length < 3) return null;
    const lengths = [0];
    for (let i = 1; i <= path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(path[i % path.length][0] - path[i - 1][0], path[i % path.length][1] - path[i - 1][1]));
    const total = lengths[path.length];
    const at = s => {
      s = ((s % total) + total) % total;
      let i = 1;
      while (lengths[i] < s) i++;
      const a = path[i - 1], b = path[i % path.length], k = (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
      return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, a: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    };
    const party = ['woman', 'merchant', 'woman', 'townsman', 'child', 'woman', 'townsman', 'child'].map((role, i) => ({ p: folkOf(add, role, 1), back: i < 2 ? 0 : 1 + Math.floor(i / 2) * 1.3, side: i % 2 ? 0.55 : -0.55 }));
    // the bride in white with a garland, the groom beside her
    const garland = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 18).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: linear(0xd8405a) }));
    garland.position.y = 1.86;
    party[0].p.frame.add(garland);
    const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.8, 12, 1, true), new THREE.MeshStandardMaterial({ color: linear(0xf6f2e8), side: THREE.DoubleSide }));
    veil.position.set(0, 1.45, -0.05);
    party[0].p.frame.add(veil);
    const petals = Array.from({ length: 24 }, (_, i) => add(new THREE.Mesh(box(0.07, 0.015, 0.07), new THREE.MeshStandardMaterial({ color: linear(i % 2 ? 0xd8405a : 0xf0e4d0) }))));
    let s = 0;
    const out = {
      bride: party[0].p.root.position, greeted: false,
      step(dt) {
        const head = at(s), waiting = Math.hypot(me().x - head.x, me().z - head.z) < 2.4;
        const speed = waiting ? 0 : 0.9;
        s += speed * dt;
        for (const m of party) {
          const w = at(s - m.back), x = w.x + Math.cos(w.a) * m.side, z = w.z - Math.sin(w.a) * m.side;
          stand(m.p, x, z, w.a);
          m.p.root.visible = from(x, z) < (HD ? 70 : 100);
          if (m.p.root.visible) swing(m.p, dt, speed);
        }
        petals.forEach((q, i) => {
          const fall = (s * 0.5 + i * 0.137) % 1;
          q.position.set(head.x + Math.sin(i * 2.4) * (0.5 + (i % 4) * 0.3), height(head.x, head.z) + 2.6 - fall * 2.5, head.z + Math.cos(i * 2.4) * (0.5 + (i % 5) * 0.25));
          q.rotation.set(fall * 9, i, fall * 7);
        });
      },
    };
    return out;
  });
  function bless() {
    const w = wedding.live;
    if (w.greeted) return say('They thank you again', 1.4);
    w.greeted = true;
    const n = Math.min(2, GOODS.bread.stack - Gear.count('bread'));
    if (n > 0) Gear.put('bread', n);
    Sound.fanfare();
    say(n > 0 ? 'Joy to you both!  They press bread and dates on you' : 'Joy to you both!  They beam at you', 2.6);
  }

  /* ---------- fishermen hauling a net ---------- */
  const hauls = [];
  for (const q of QUAYS) {
    const u = q.turn - Math.PI / 2, ux = Math.sin(u), uz = Math.cos(u);
    for (const side of [24, -24, 32, -32]) {
      // walk from the town side until the ground gives way to water
      const bx = q.end[0] - ux * 30 - uz * side, bz = q.end[1] - uz * 30 + ux * side;
      let d = 0;
      while (d < 60 && !Terrain.wet(bx + ux * d, bz + uz * d)) d++;
      const x = bx + ux * (d - 3), z = bz + uz * (d - 3);
      if (d < 4 || d >= 60 || inHouse(x, z, 3) || !Terrain.wet(x + ux * 9, z + uz * 9) || insideSolid(new THREE.Vector3(x, height(x, z) + 0.6, z), 2)) continue;
      hauls.push({ name: q.name, x, z, ux, uz, live: null });
      break;
    }
  }
  function raiseHaul(h) {
    const things = [], add = g => (scene.add(g), things.push(g), g);
    const men = [0, 1, 2].map(i => folkOf(add, 'townsman', i));
    const net = add(new THREE.Group());
    const cord = new THREE.LineBasicMaterial({ color: linear(0x8a7450) });
    const points = [];
    for (let i = -6; i <= 6; i++) points.push(new THREE.Vector3(i * 0.3, 0, -1.2), new THREE.Vector3(i * 0.3, 0, 1.2));
    for (let j = -4; j <= 4; j++) points.push(new THREE.Vector3(-1.8, 0, j * 0.3), new THREE.Vector3(1.8, 0, j * 0.3));
    net.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), cord));
    const catch_ = Array.from({ length: 6 }, (_, i) => mesh(ball(0.14, 8).scale(0.6, 0.45, 1.7), 0xa8bcc4, net, Math.sin(i * 2.2) * 1.1, 0.08, Math.cos(i * 1.7) * 0.7));
    const ropes = add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]), cord));
    ropes.frustumCulled = false;
    h.live = { things, men, net, catch_, ropes, t: 0, taken: -1, cycle: 0 };
  }
  function haulStep(h, dt) {
    const d = from(h.x, h.z);
    if (d > 130) { if (h.live) { for (const g of h.live.things) scene.remove(g); h.live = null; } return; }
    if (!h.live) { if (d > 100) return; raiseHaul(h); }
    const l = h.live;
    l.t += dt;
    const u = (l.t % 30) / 30;
    l.cycle = Math.floor(l.t / 30);
    // the net comes in slowly, lies on the edge a while, then is taken out again
    const out = u < 0.6 ? 11 - u / 0.6 * 9 : u < 0.82 ? 2 : 2 + (u - 0.82) / 0.18 * 9;
    const nx = h.x + h.ux * out, nz = h.z + h.uz * out, turn = Math.atan2(h.ux, h.uz);
    l.near = out <= 2.6;
    l.net.position.set(nx, Math.max(SEA.level + 0.06, height(nx, nz) + 0.06), nz);
    l.net.rotation.y = turn;
    l.catch_.forEach((f, i) => { f.visible = out < 4; f.position.y = 0.08 + (l.near ? Math.max(0, Math.sin(l.t * 9 + i * 2)) * 0.12 : 0); f.rotation.y = Math.sin(l.t * 4 + i) * 0.7; });
    const hauling = u < 0.6, hands = [];
    l.men.forEach((p, i) => {
      const back = 0.3 + i * 1.3 + (hauling ? Math.sin(l.t * 2.2) * 0.25 : 0), x = h.x - h.ux * back, z = h.z - h.uz * back;
      stand(p, x, z, turn);
      swing(p, dt, hauling ? 0.5 : 0);
      p.arms[0].rotation.x = p.arms[1].rotation.x = -1.15 + (hauling ? Math.sin(l.t * 2.2) * 0.25 : 0);
      if (i === 0 || i === 2) hands.push(new THREE.Vector3(x + h.ux * 0.45, height(x, z) + 1.05, z + h.uz * 0.45));
    });
    const pos = l.ropes.geometry.attributes.position;
    const corner = s => new THREE.Vector3(nx - h.uz * s - h.ux * 1.2, l.net.position.y, nz + h.ux * s - h.uz * 1.2);
    [hands[0], corner(1.6), hands[1], corner(-1.6)].forEach((v, i) => pos.setXYZ(i, v.x, v.y, v.z));
    pos.needsUpdate = true;
  }
  function lend(h) {
    const l = h.live;
    if (!l.near) return say('The net is still far out', 1.4);
    if (l.taken === l.cycle) return say('Your share is already given', 1.4);
    l.taken = l.cycle;
    const room = GOODS.perch.stack - Gear.count('perch');
    if (room > 0) Gear.put('perch', 1);
    Quests.earn(4);
    Sound.splash(0.6);
    say(room > 0 ? 'A good haul!  Your share: a fish and 4 silver' : 'A good haul!  Your share: 4 silver', 2.4);
  }

  /* ---------- ambush on the road ---------- */
  let rest = 240, gang = null;
  function ambush(dx, dz) {
    const p = me(), foes = 2 + (Math.random() < 0.3 ? 1 : 0), names = ['Waylayer', 'Second Waylayer', 'Ambush Captain'];
    let left = foes;
    gang = { x: p.x, z: p.z };
    for (let i = 0; i < foes; i++) {
      const spread = (i - (foes - 1) / 2) * 4, x = p.x + dx * 11 - dz * spread, z = p.z + dz * 11 + dx * spread;
      Battle.spawn(foeLike(x, z, names[i], i === 2 ? 1 : 0), { tag: 'ambush', aggro: 30, onDie: () => {
        if (--left) return;
        const loot = 25 + foes * 10;
        gang = null;
        Quests.earn(loot);
        Net.reward(loot);
        say(`The road is safe again  +${loot} silver`, 2.8);
      } });
    }
    say('Ambush!', 2);
    Sound.horn(0.8);
  }
  const wild = p => Math.hypot(p.x + 44, p.z + 30) > 300 && !TOWNS.some(t => Math.hypot(p.x - t.x, p.z - t.z) < (t.r || 30) + 90)
    && !Camps.list.some(c => Math.hypot(p.x - c.x, p.z - c.z) < 90);
  const onRoad = p => HIGHWAYS.some(way => way.some((b, i) => i && segDist(p.x, p.z, way[i - 1], b) < 9));
  const last = new THREE.Vector3();
  let tick = 0;
  function watch(dt) {
    const p = me();
    if (gang) {
      if (from(gang.x, gang.z) > 90 || player.state === 'dead') { Battle.clear('ambush'); gang = null; }
      return;
    }
    rest -= dt;
    if ((tick += dt) < 1) return;
    const moved = Math.hypot(p.x - last.x, p.z - last.z);
    last.copy(p);
    tick = 0;
    if (rest > 0 || moved < 1.5 || moved > 60 || Net.guest || Boats.aboard || duel || Quests.talking || Homes.inside || player.state === 'dead' || !wild(p) || !onRoad(p)) return;
    if (Math.random() > 1 / 90) return;
    rest = 420;
    const way = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    ambush(way.x, way.z);
  }

  spotSources.push(() => {
    if (Boats.aboard || gang) return [];
    const out = [];
    if (market.live) out.push({ x: market.live.crier[0], z: market.live.crier[1], r: 3, label: 'F: hear the crier', act: () => tell('Market day', `"Come one, come all! It is market day at ${market.town.name}!"\n\nTraders pay a fifth more today for whatever your camel or ship carries.`) });
    if (show.live) out.push({ x: show.live.at[0], z: show.live.at[1], r: 3, label: 'F: toss the juggler a coin', act: listen });
    const w = wedding.live;
    if (w) out.push({ x: w.bride.x, z: w.bride.z, r: 3, label: 'F: wish the couple joy', act: bless });
    for (const h of hauls) if (h.live) out.push({ x: h.x - h.ux * 1.5, z: h.z - h.uz * 1.5, r: 4, label: 'F: lend a hand with the net', act: () => lend(h) });
    return out;
  });

  function update(dt) {
    market.step(dt);
    show.step(dt);
    wedding.step(dt);
    for (const h of hauls) haulStep(h, dt);
    watch(dt);
  }
  return { update, market, show, wedding, hauls, ambush, get gang() { return gang; }, get marketTown() { return market.town.name; } };
})();
