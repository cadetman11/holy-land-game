'use strict';
/* People with somewhere to be. Townsfolk leave their doors in the morning, pray, work, go to market and
   go home at night. Camel trains, riders and pedlars travel the high roads. Only what is near you is drawn. */
const Routines = (() => {
  const REACH = HD ? 65 : 95;

  /* ---------- finding a way round a town ---------- */
  const CELL = 1.2;
  function ground(town) {
    const [x0, z0, x1, z1] = town.box, nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL);
    const open = new Uint8Array(nx * nz), probe = new THREE.Vector3();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL;
      open[j * nx + i] = !insideSolid(probe.set(x, height(x, z) + 0.6, z), 0.35) && (!Terrain.wet(x, z) || platformAt(x, z)) ? 1 : 0;
    }
    return { x0, z0, nx, nz, open };
  }
  function route(g, from, to) {
    const { x0, z0, nx, nz, open } = g;
    const cell = (x, z) => clamp(Math.floor((z - z0) / CELL), 0, nz - 1) * nx + clamp(Math.floor((x - x0) / CELL), 0, nx - 1);
    const mid = c => [x0 + (c % nx + 0.5) * CELL, z0 + (Math.floor(c / nx) + 0.5) * CELL];
    const nearest = c => {
      for (let r = 0; r < 8; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const x = c % nx + i, z = Math.floor(c / nx) + j;
        if (x >= 0 && z >= 0 && x < nx && z < nz && open[z * nx + x]) return z * nx + x;
      }
      return -1;
    };
    const start = nearest(cell(...from)), goal = nearest(cell(...to));
    if (start < 0 || goal < 0) return null;
    const cost = new Float32Array(nx * nz).fill(Infinity), parent = new Int32Array(nx * nz).fill(-1), done = new Uint8Array(nx * nz);
    const heap = [], rank = [];
    const push = (c, f) => {
      let i = heap.length;
      while (i > 0) { const p = (i - 1) >> 1; if (rank[p] <= f) break; heap[i] = heap[p]; rank[i] = rank[p]; i = p; }
      heap[i] = c; rank[i] = f;
    };
    const pop = () => {
      const top = heap[0], c = heap.pop(), f = rank.pop(), n = heap.length;
      if (n) {
        let i = 0;
        while (2 * i + 1 < n) {
          let j = 2 * i + 1;
          if (j + 1 < n && rank[j + 1] < rank[j]) j++;
          if (rank[j] >= f) break;
          heap[i] = heap[j]; rank[i] = rank[j]; i = j;
        }
        heap[i] = c; rank[i] = f;
      }
      return top;
    };
    const guess = c => Math.hypot(c % nx - goal % nx, Math.floor(c / nx) - Math.floor(goal / nx));
    cost[start] = 0;
    push(start, guess(start));
    while (heap.length) {
      const c = pop();
      if (c === goal) break;
      if (done[c]) continue;
      done[c] = 1;
      const i = c % nx, j = Math.floor(c / nx);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const x = i + di, z = j + dj;
        if ((!di && !dj) || x < 0 || z < 0 || x >= nx || z >= nz) continue;
        const n = z * nx + x;
        if (!open[n] || done[n] || (di && dj && (!open[j * nx + x] || !open[z * nx + i]))) continue;
        const g2 = cost[c] + (di && dj ? 1.414 : 1);
        if (g2 < cost[n]) { cost[n] = g2; parent[n] = c; push(n, g2 + guess(n)); }
      }
    }
    if (goal !== start && parent[goal] < 0) return null;
    const cells = [];
    for (let c = goal; c >= 0; c = parent[c]) cells.push(mid(c));
    cells.reverse();
    // keep only the corners
    const clear = (a, b) => {
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6);
      for (let k = 1; k < steps; k++) if (!open[cell(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps)]) return false;
      return true;
    };
    const out = [];
    for (let i = 0; i < cells.length - 1;) {
      let j = i + 1;
      while (j + 1 < cells.length && j - i < 24 && clear(cells[i], cells[j + 1])) j++;
      out.push(cells[j]);
      i = j;
    }
    return out;
  }

  /* ---------- the townsfolk ---------- */
  const HOUSE_OF = { muslim: 'mosque', christian: 'church', jewish: 'synagogue' };
  const towns = [{ name: 'Jerusalem', x: -44, z: -30, r: 135, count: 22, box: [-176, -192, 92, 102], faiths: ['muslim', 'christian', 'jewish'] },
    ...TOWNS.filter(t => !t.small).map(t => ({ ...t, count: clamp(Math.round(t.r / 6), 5, 11), box: [t.x - t.r - 6, t.z - t.r - 6, t.x + t.r + 6, t.z + t.r + 6] }))];
  const within = (t, x, z) => x > t.box[0] && x < t.box[2] && z > t.box[1] && z < t.box[3];

  function plan(t) {   // who lives here and where each of their places is
    const g = ground(t);
    const openAt = (x, z) => within(t, x, z) && g.open[Math.floor((z - g.z0) / CELL) * g.nx + Math.floor((x - g.x0) / CELL)];
    const somewhere = (x, z, r0, r1) => {
      for (let i = 0; i < 40; i++) {
        const a = rand(0, 6.3), r = rand(r0, r1), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
        if (openAt(px, pz)) return [px, pz];
      }
      return [x, z];
    };
    const centre = t.name === 'Jerusalem' ? [-14, 12] : [t.x, t.z];
    const homes = Homes.houses.filter(h => within(t, h.x, h.z) && Math.hypot(h.x - t.x, h.z - t.z) < t.r + 4).map(h => ({ at: h.step, look: [h.x, h.z] }));
    if (homes.length < 2) return null;
    const shops = [...SHOPS.filter(s => s.town === t.name).map(s => ({ at: [s.x + Math.sin(s.face) * 2, s.z + Math.cos(s.face) * 2], look: [s.x, s.z] })),
      ...BAZAARS.filter(b => b.town === t.name).map(b => ({ at: b.front, look: [b.x, b.z] }))];
    const holy = (mapShapes.pray || []).filter(h => within(t, h.x, h.z) && Math.hypot(h.x - t.x, h.z - t.z) < t.r + 4);
    const people = [];
    for (let i = 0; i < t.count; i++) {
      const faith = t.faiths?.[i % t.faiths.length] || ['muslim', 'christian', 'jewish'][i % 3];
      const home = homes[(i * 7 + 3) % homes.length];
      const house = holy.filter(h => h.kind === HOUSE_OF[faith])[0];
      const work = shops.length && i % 3 === 0 ? shops[(i / 3 | 0) % shops.length] : { at: somewhere(centre[0], centre[1], t.r * 0.25, Math.min(t.r * 0.75, 60)), look: null };
      const market = { at: somewhere(centre[0], centre[1], 4, 16), look: centre };
      let pray = home;
      if (house) {
        const fx = house.x + house.way[0] * (house.w / 2 + 2.2), fz = house.z + house.way[1] * (house.d / 2 + 2.2);
        pray = { at: somewhere(fx, fz, 0, 2.8), look: [house.x, house.z] };
      }
      people.push({ faith, culture: t.culture, role: ['townsman', 'woman', 'merchant', 'townsman', 'woman', 'scholar', 'child'][i % 7],
        early: rand(-0.6, 0.6), speed: rand(1.2, 1.7), load: i % 4 === 1 ? 'sack' : i % 6 === 2 ? 'jar' : null, home, pray, work, market,
        lane: [rand(-0.5, 0.5), rand(-0.5, 0.5)] });
    }
    return { g, people };
  }
  function errand(q, hour) {   // where this one should be at this hour
    const h = (hour + q.early + 24) % 24;
    if (h < 5.4 || h >= 19.6) return 'home';
    if (h < 6.6 || h >= 18.3) return 'pray';
    if (h >= 11.2 && h < 12.8) return 'market';
    if (h >= 16.6) return 'market';
    return q.role === 'child' || (q.role === 'woman' && h >= 14) ? 'market' : 'work';
  }
  const goalOf = (q, what) => what === 'home' ? q.home.at : [q[what].at[0] + q.lane[0], q[what].at[1] + q.lane[1]];

  function body(q) {
    const p = makePerson(q.role, q.faith, q.culture);
    Object.assign(p, { speed: q.speed });
    if (q.load && q.role !== 'child') {
      const m = new THREE.Mesh(q.load === 'sack' ? ball(0.24, 10).scale(1.3, 1, 1) : new THREE.CylinderGeometry(0.1, 0.16, 0.36, 10),
        new THREE.MeshStandardMaterial({ color: linear(q.load === 'sack' ? 0xb59a6a : 0xb0643a), roughness: 1 }));
      m.position.set(0, q.load === 'sack' ? 1.55 : 1.9, q.load === 'sack' ? -0.26 : 0);
      p.frame.add(m);
    }
    scene.remove(p.root);   // whoever is indoors or far off is not in the scene at all
    return p;
  }
  const enter = p => { if (!p.root.parent) scene.add(p.root); };
  const leave = p => { if (p.root.parent) scene.remove(p.root); };

  let making = 0, seeking = 0;
  function townStep(t, dt, hero, hour) {
    const d = Math.hypot(hero.x - t.x, hero.z - t.z);
    if (d > t.r + 200) {
      if (t.awake) { t.awake = false; for (const q of t.plan.people) { if (q.body) leave(q.body); q.doing = null; } }
      return;
    }
    if (d > t.r + 150 && !t.awake) return;
    if (t.plan === undefined) t.plan = plan(t);
    if (!t.plan) return;
    t.awake = true;
    for (const q of t.plan.people) {
      if (!q.body) { if (making > 0) continue; making++; q.body = body(q); }
      const p = q.body, at = p.root.position, what = errand(q, hour);
      if (!q.doing) {   // first sight of them: they are already where they should be
        q.doing = what;
        q.path = null;
        const [x, z] = goalOf(q, what);
        at.set(x, height(x, z), z);
        q.inside = what === 'home';
        q.there = true;
        q.turned = false;
      } else if (q.doing !== what) {
        if (seeking > 0) continue;   // one new way found each frame is plenty
        seeking++;
        const way = route(t.plan.g, [at.x, at.z], goalOf(q, what));
        q.doing = what;
        q.there = false;
        q.inside = false;
        q.path = way || [goalOf(q, what)];
        q.lost = !way;
      }
      if (q.inside) { leave(p); continue; }
      const off = Math.hypot(at.x - hero.x, at.z - hero.z);
      if (off > 220) leave(p); else enter(p);
      p.root.visible = off < REACH;
      let speed = 0, look = null;
      if (!q.there) {
        if (q.lost) {   // no way through: go quietly, out of sight
          const [x, z] = goalOf(q, what);
          if (off > 40) at.set(x, height(x, z), z), q.path = [];
          else q.path = [];
          q.lost = false;
        }
        const next = q.path[0];
        if (!next) { q.there = true; q.inside = q.doing === 'home'; q.turned = false; }
        else {
          let dx = next[0] - at.x, dz = next[1] - at.z;
          const far = Math.hypot(dx, dz);
          if (far < 0.25) q.path.shift();
          else {
            const go = Math.min(far, q.speed * dt);
            dx /= far; dz /= far;
            // step round whoever is standing in the way
            const gx = at.x - hero.x, gz = at.z - hero.z, near = Math.hypot(gx, gz);
            if (near < 1.1 && near > 0.001 && dx * gx + dz * gz < 0) { at.x += -dz * go; at.z += dx * go; }
            else { at.x += dx * go; at.z += dz * go; }
            look = Math.atan2(dx, dz);
            speed = q.speed;
          }
        }
      } else {
        const place = q[q.doing] || q.home;
        if (place.look) look = Math.atan2(place.look[0] - at.x, place.look[1] - at.z);
      }
      const gx = at.x - hero.x, gz = at.z - hero.z, near = Math.hypot(gx, gz);
      if (near < 0.7 && near > 0.001) { at.x += gx / near * (0.7 - near); at.z += gz / near * (0.7 - near); }
      if (look !== null) turnTo(p.root, look, q.turned ? 7 * dt : 1);
      q.turned = true;
      at.y = height(at.x, at.z);
      if (p.root.visible) swing(p, dt, speed);
    }
  }

  /* ---------- the high roads ---------- */
  function track(way) {
    const lengths = [0];
    for (let i = 1; i < way.length; i++) lengths.push(lengths[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
    return { way, lengths, total: lengths[lengths.length - 1] };
  }
  function along(t, s, side) {   // the point `s` along the road, `side` to the right of the way it runs
    s = clamp(s, 0, t.total);
    let i = 1;
    while (i < t.way.length - 1 && t.lengths[i] < s) i++;
    const [ax, az] = t.way[i - 1], [bx, bz] = t.way[i], len = t.lengths[i] - t.lengths[i - 1] || 1, k = (s - t.lengths[i - 1]) / len;
    const dx = (bx - ax) / len, dz = (bz - az) / len;
    return { x: ax + (bx - ax) * k - dz * side, z: az + (bz - az) * k + dx * side, a: Math.atan2(dx, dz) };
  }
  const bands = [];
  // kind: 'camels' a merchant train, 'riders' a patrol, 'walkers' pedlars and pilgrims
  function band(kind, road, start, extra = {}) {
    const t = track(HIGHWAYS[road]);
    bands.push({ kind, t, s: t.total * start, dir: bands.length % 2 ? -1 : 1, speed: kind === 'riders' ? 4.2 : kind === 'camels' ? 1.35 : 1.5, rest: 0, members: null, ...extra });
  }
  for (const [road, start] of [[0, 0.35], [1, 0.6], [2, 0.45], [3, 0.2], [3, 0.75], [5, 0.5], [6, 0.4], [8, 0.3], [8, 0.8], [10, 0.5], [12, 0.4]]) band('camels', road, start);
  for (const [road, start, faith] of [[0, 0.7, 'christian'], [1, 0.25, 'christian'], [3, 0.5, 'christian'], [6, 0.7, 'christian'], [8, 0.55, 'muslim'], [10, 0.25, 'muslim'], [4, 0.5, 'christian'], [5, 0.15, 'muslim']]) band('riders', road, start, { faith });
  for (const [road, start] of [[0, 0.1], [0, 0.55], [2, 0.15], [2, 0.7], [3, 0.1], [3, 0.4], [1, 0.45], [4, 0.3], [9, 0.5], [8, 0.1], [11, 0.5], [12, 0.6]]) band('walkers', road, start);

  const steel = () => new THREE.MeshStandardMaterial({ color: linear(0x9a9ca2), metalness: 0.6, roughness: 0.4 });
  function raise(b) {
    const members = [];
    if (b.kind === 'camels') {
      const lead = makePerson('merchant');
      members.push({ p: lead, back: 0, side: 0.2 });
      for (let i = 0; i < 3; i++) members.push({ c: makeCamel(false), back: 2.8 + i * 3.4, side: 0 });
      members.push({ p: makePerson('townsman'), back: 12.4, side: -0.5 });
    } else if (b.kind === 'riders') {
      for (let i = 0; i < 3; i++) {
        const h = makeMount({ coat: [[0x6a4228, 0x1c140c], [0x2a221e, 0x0e0a08], [0x9a8a78, 0x4a3a2c]][i] }, false);
        const p = makePerson(b.faith === 'christian' ? 'templar' : 'townsman', b.faith);
        const spear = new THREE.Group();
        spear.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.8, 6), new THREE.MeshStandardMaterial({ color: linear(0x5a3a1c), roughness: 1 })));
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 6), steel());
        tip.position.y = 1.55;
        spear.add(tip);
        spear.position.set(0.36, 1.5, 0.15);
        p.frame.add(spear);
        scene.add(h.root);
        members.push({ p, h, back: i === 0 ? 0 : 3.2, side: i === 0 ? 0 : i === 1 ? -1 : 1 });
      }
    } else for (let i = 0; i < 2 + (bands.indexOf(b) % 2); i++) {
      const p = makePerson(['merchant', 'pilgrim', 'townsman', 'woman', 'pilgrim'][(i + bands.indexOf(b)) % 5]);
      members.push({ p, back: i * 1.7, side: i % 2 ? 0.7 : -0.4 });
    }
    for (const m of members) if (m.c) scene.add(m.c.root);
    b.members = members;
  }
  const roots = m => [m.p?.root, m.c?.root, m.h?.root].filter(Boolean);
  function bandStep(b, dt, hero) {
    const lead = along(b.t, b.s, 0), off = Math.hypot(lead.x - hero.x, lead.z - hero.z);
    // a band waits for a player or a fight in its road
    const ahead = Math.hypot(lead.x + Math.sin(lead.a) * b.dir * 3 - hero.x, lead.z + Math.cos(lead.a) * b.dir * 3 - hero.z) < 2.6;
    const moving = b.rest <= 0 && !ahead && !(duel && off < 14);
    if (b.rest > 0) b.rest -= dt;
    if (moving) b.s += b.dir * b.speed * dt;
    const tail = b.kind === 'camels' ? 13 : b.kind === 'riders' ? 4 : 4;
    if (b.dir > 0 && b.s >= b.t.total) { b.dir = -1; b.s = b.t.total - tail; b.rest = 20; }
    else if (b.dir < 0 && b.s <= 0) { b.dir = 1; b.s = tail; b.rest = 20; }
    if (off > 240) { if (b.shown) { b.shown = false; for (const m of b.members) for (const r of roots(m)) scene.remove(r); } return; }
    if (!b.members) { if (off > 180 || making > 0) return; making += 3; raise(b); b.shown = true; }
    else if (!b.shown) { b.shown = true; for (const m of b.members) for (const r of roots(m)) scene.add(r); }
    const speed = moving ? b.speed : 0;
    for (const m of b.members) {
      const at = along(b.t, b.s - b.dir * m.back, (m.side + 1.1) * b.dir);   // keeping to the right
      const face = b.dir > 0 ? at.a : at.a + Math.PI, y = height(at.x, at.z);
      for (const r of roots(m)) r.visible = off < (HD ? 80 : 110);
      if (m.c) {
        const c = m.c, k = c.root.position;
        k.set(at.x, y, at.z);
        turnTo(c.root, face, 4 * dt);
        c.pace += ((speed ? 1 : 0) - c.pace) * Math.min(1, 4 * dt);
        c.walked = (c.walked || 0) + speed * dt * 2.6;
        const swingLeg = Math.sin(c.walked) * 0.32 * c.pace;
        c.legs.forEach((g, i) => { g.rotation.x = i % 2 ? -swingLeg : swingLeg; });
        c.frame.position.y = Math.abs(Math.cos(c.walked)) * 0.05 * c.pace;
        const gx = hero.x - at.x, gz = hero.z - at.z, d = Math.hypot(gx, gz);
        if (d < 1.2 && d > 0.001) { hero.x += gx / d * (1.2 - d); hero.z += gz / d * (1.2 - d); }
      } else if (m.h) {
        const h = m.h, p = m.p;
        h.root.position.set(at.x, y, at.z);
        turnTo(h.root, face, 5 * dt);
        strideHorse(h, dt, speed);
        p.root.position.set(at.x, y, at.z);
        p.root.rotation.y = h.root.rotation.y;
        p.frame.position.set(0, 0.62 + (h.body.position.y - 1), -0.05);
        p.legs.forEach((leg, i) => { leg.rotation.set(-1.15, 0, i ? 0.42 : -0.42); });
        p.shins?.forEach(s => { s.rotation.x = 1.25; });
        p.arms[0].rotation.x = -0.6;
        p.arms[1].rotation.x = -0.7;
      } else {
        const p = m.p;
        p.root.position.set(at.x, y, at.z);
        turnTo(p.root, face, 6 * dt);
        if (p.root.visible) swing(p, dt, speed);
      }
    }
  }

  function update(dt, hero) {
    making = Math.max(0, making - 2);
    seeking = 0;
    const hour = Daylight.hour;
    for (const t of towns) townStep(t, dt, hero, hour);
    for (const b of bands) bandStep(b, dt, hero);
  }
  return { update, towns, bands, along, ground, route };
})();
