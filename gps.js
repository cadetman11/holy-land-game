'use strict';
/* The GPS: click the map to drop waypoints, then follow the line. The route goes through the gates
   and round walls and buildings, and prefers roads. X walks you along it. */
const GPS = (() => {
  const MOST = 8, ARRIVE = 5, NEAR = 492;
  // a fine grid round the city for its gates and alleys, and a coarser one for the whole land
  const CITY = { CELL: 2, MINX: -496, MINZ: -496, NX: 496, NZ: 496, pad: 0.45, hurry: 1, grid: null };
  const LAND = { CELL: 48, MINX: BOUNDS.x0, MINZ: BOUNDS.z0, NX: Math.ceil((BOUNDS.x1 - BOUNDS.x0) / 48), NZ: Math.ceil((BOUNDS.z1 - BOUNDS.z0) / 48), pad: 1.1, hurry: 1.2, grid: null };
  // the water a ship can use, for sailing to a waypoint
  const WATER = { CELL: 128, MINX: BOUNDS.x0, MINZ: BOUNDS.z0, NX: Math.ceil((BOUNDS.x1 - BOUNDS.x0) / 128), NZ: Math.ceil((BOUNDS.z1 - BOUNDS.z0) / 128), hurry: 1.1, grid: null };
  // where the high roads leave the city's grid
  const GATEWAYS = [[-488, -40], [-40, 330], [-12, -488], [440, 40]];
  const points = () => (Quests.store.waypoints ||= []);
  let CELL, MINX, MINZ, NX, NZ, grid, known = null, path = [], made = '', wait = 0, auto = false, stuck = 0, last = null;
  const use = sheet => { ({ CELL, MINX, MINZ, NX, NZ } = sheet); if (!sheet.grid) sheet.grid = sheet === WATER ? sea() : build(sheet); grid = sheet.grid; known = sheet.known || null; };
  // the land's water is worked out only for cells a route looks at, so the first long route does not scan the whole map
  const WET_TOP = Math.max(SEA.level - 0.6, Terrain.RIVER_Y - 0.7, ...LAKES.map(l => l.level - 0.6));
  function checkWet(c, i, j) {
    if (!known || known[c]) return;
    known[c] = 1;
    if (!grid[c]) return;
    const x = MINX + (i + 0.5) * CELL, z = MINZ + (j + 0.5) * CELL;
    if (Terrain.wet(x, z)) grid[c] = 0;
  }

  /* ---------- finding a way ---------- */
  const col = x => clamp(Math.floor((x - MINX) / CELL), 0, NX - 1), row = z => clamp(Math.floor((z - MINZ) / CELL), 0, NZ - 1);
  const midX = i => MINX + (i + 0.5) * CELL, midZ = j => MINZ + (j + 0.5) * CELL;
  function sea() {   // 0 too shallow or narrow for a hull, 1 open water, 2 close to a bank
    const grid = new Uint8Array(NX * NZ);
    const room = (x, z, r) => Terrain.wet(x - r, z) && Terrain.wet(x + r, z) && Terrain.wet(x, z - r) && Terrain.wet(x, z + r);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = midX(i), z = midZ(j);
      if (Terrain.wet(x, z) && room(x, z, 3)) grid[j * NX + i] = room(x, z, 14) ? 1 : 2;
    }
    return grid;
  }
  function build(sheet) {   // 0 blocked, 1 road, 2 open ground
    const grid = new Uint8Array(NX * NZ).fill(2), pad = sheet.pad;
    const roads = [...STREETS.map(s => [s.from, s.to, s.w])];
    for (const way of HIGHWAYS) for (let i = 1; i < way.length; i++) roads.push([way[i - 1], way[i], 6.5]);
    for (const [a, b, w] of ROADS) roads.push([a, b, w]);
    const each = (x0, z0, x1, z1, fn) => {
      for (let j = row(z0); j <= row(z1); j++) for (let i = col(x0); i <= col(x1); i++) fn(j * NX + i, midX(i), midZ(j));
    };
    for (const [a, b, w] of roads) {
      const h = Math.max(w / 2, CELL * 0.55);   // every road keeps at least one row of cells
      each(Math.min(a[0], b[0]) - h, Math.min(a[1], b[1]) - h, Math.max(a[0], b[0]) + h, Math.max(a[1], b[1]) + h,
        (c, x, z) => { if (segDist(x, z, a, b) < h) grid[c] = 1; });
    }
    for (const h of shells) each(h.x - h.w / 2, h.z - h.d / 2, h.x + h.w / 2, h.z + h.d / 2, (c, x, z) => {   // routes never cut through a house
      if (Math.abs(x - h.x) < h.w / 2 && Math.abs(z - h.z) < h.d / 2) grid[c] = 0;
    });
    if (sheet === LAND) sheet.known = new Uint8Array(NX * NZ);
    for (const s of solids) {
      if (s.x > 125000) continue;   // the inside of a house is not on the map
      const r = Math.hypot(s.hx, s.hz) + pad;
      each(s.x - r, s.z - r, s.x + r, s.z + r, (c, x, z) => {
        const dx = x - s.x, dz = z - s.z;
        if (Math.abs(dx * s.cos - dz * s.sin) < s.hx + pad && Math.abs(dx * s.sin + dz * s.cos) < s.hz + pad) grid[c] = 0;
      });
    }
    return grid;
  }
  function nearestOpen(x, z) {
    const ci = col(x), cj = row(z);
    for (let r = 0; r < 20; r++) {
      let best = -1, bd = Infinity;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= NX || j >= NZ || Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue;
        const c = j * NX + i;
        checkWet(c, i, j);
        if (!grid[c]) continue;
        const d = Math.hypot(midX(i) - x, midZ(j) - z);
        if (d < bd) { bd = d; best = c; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  function clearLine(a, b, road) {   // can you walk straight from one to the other? on a road, must it stay on the road?
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.ceil(d);
    for (let i = 1; i < steps; i++) {
      const x = a[0] + (b[0] - a[0]) * i / steps, z = a[1] + (b[1] - a[1]) * i / steps;
      const ci = col(x), cj = row(z), c = cj * NX + ci;
      checkWet(c, ci, cj);
      const kind = grid[c];
      if (!kind || (road && kind !== 1)) return false;
    }
    return true;
  }
  function route(from, to) {
    if (Boats.aboard) return search(WATER, from, to);
    const near = p => Math.abs(p[0]) < NEAR && Math.abs(p[1]) < NEAR;
    if (near(from) && near(to)) return search(CITY, from, to);
    if (!near(from) && !near(to)) return search(LAND, from, to);
    // one end in the city's grid and one outside: go by way of the nearest high road
    const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const gate = [...GATEWAYS].sort((a, b) => gap(from, a) + gap(a, to) - gap(from, b) - gap(b, to))[0];
    const first = search(near(from) ? CITY : LAND, from, gate), then = search(near(to) ? CITY : LAND, gate, to);
    return [...first, ...then.slice(1)];
  }
  function search(sheet, from, to) {
    use(sheet);
    const start = nearestOpen(...from), goal = nearestOpen(...to);
    if (start < 0 || goal < 0) return [from, to];
    const cost = new Float32Array(NX * NZ).fill(Infinity), parent = new Int32Array(NX * NZ).fill(-1), done = new Uint8Array(NX * NZ);
    const heap = [], rank = [];   // the cells still to look at, best first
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
    const gi = goal % NX, gj = (goal / NX) | 0;
    const guess = (i, j) => { const dx = Math.abs(i - gi), dz = Math.abs(j - gj); return (dx + dz - 0.586 * Math.min(dx, dz)) * sheet.hurry; };
    cost[start] = 0;
    push(start, guess(start % NX, (start / NX) | 0));
    while (heap.length) {
      const c = pop();
      if (c === goal) break;
      if (done[c]) continue;
      done[c] = 1;
      const i = c % NX, j = (c / NX) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const x = i + di, z = j + dj;
        if ((!di && !dj) || x < 0 || z < 0 || x >= NX || z >= NZ) continue;
        const n = z * NX + x;
        checkWet(n, x, z);
        if (di && dj) { checkWet(j * NX + x, x, j); checkWet(z * NX + i, i, z); }
        const kind = grid[n];
        if (!kind || done[n] || (di && dj && (!grid[j * NX + x] || !grid[z * NX + i]))) continue;   // no squeezing past corners
        const g = cost[c] + (di && dj ? 1.414 : 1) * (kind === 1 ? 1 : 2.6);   // roads are far cheaper than open ground
        if (g < cost[n]) { cost[n] = g; parent[n] = c; push(n, g + guess(x, z)); }
      }
    }
    if (parent[goal] < 0 && goal !== start) return [from, to];
    const cells = [];
    for (let c = goal; c >= 0; c = parent[c]) cells.push([midX(c % NX), midZ((c / NX) | 0)]);
    cells.reverse();
    // pull the line taut, but never off a road: from road to road the straight line must stay on road cells
    const onRoad = p => {
      const i = col(p[0]), j = row(p[1]), c = j * NX + i;
      checkWet(c, i, j);
      return grid[c] === 1;
    };
    const out = [from];
    for (let i = 0; i < cells.length - 1;) {
      let j = i + 1;
      const startRoad = onRoad(cells[i]);
      while (j + 1 < cells.length && j - i < 10 && clearLine(cells[i], cells[j + 1], startRoad && onRoad(cells[j + 1]))) j++;
      out.push(cells[j]);
      i = j;
    }
    out.push(to);
    return out;
  }

  /* ---------- what you see in the world ---------- */
  const glow = new THREE.MeshBasicMaterial({ color: 0x55b8ff, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 40, 16, 1, true), glow);
  beacon.visible = false;
  scene.add(beacon);

  // the place on the route a given distance ahead of you
  function ahead(dist) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (dist <= d && d > 0) return { x: a[0] + (b[0] - a[0]) * dist / d, z: a[1] + (b[1] - a[1]) * dist / d, angle: Math.atan2(b[0] - a[0], b[1] - a[1]) };
      dist -= d;
    }
    return null;
  }
  const length = () => path.reduce((n, p, i) => i ? n + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0, 0);

  function follow(p) {   // drop the part of the route you have walked, and find another if you have strayed
    let best = 0, bd = Infinity;
    for (let i = 0; i < path.length - 1 && i < 6; i++) {
      const d = segDist(p.x, p.z, path[i], path[i + 1]);
      if (d < bd) { bd = d; best = i; }
    }
    if (bd > (Boats.aboard ? 20 : 7)) return false;
    path.splice(0, best + 1, [p.x, p.z]);
    // if the next corner is behind you, leave it out
    while (path.length > 2 && Math.hypot(path[1][0] - p.x, path[1][1] - p.z) < (Boats.aboard ? 9 : 1.8)) path.splice(1, 1);
    return true;
  }

  function stop(words) { if (auto && words) say(words, 1.4); auto = false; }
  // aboard your own ship (even below deck) the route is measured from the ship, not from your feet
  const boatNow = () => (typeof Boats !== 'undefined' && Boats.aboard && !Boats.ride ? Boats : null);
  const feet = () => { const b = boatNow(); return b ? { x: b.x, z: b.z } : player.model.root.position; };
  function update(dt) {
    const boat = boatNow(), p = boat ? { x: boat.x, z: boat.z } : player.model.root.position, list = points();
    // a spot you have just marked is not somewhere to go until you have walked away from it
    for (const w of list) if (w.fresh && Math.hypot(p.x - w.x, p.z - w.z) > ARRIVE + 3) { delete w.fresh; Quests.save(); }
    let next = list.findIndex(w => !w.fresh);
    // a two-point route has no "end" to sail to; without this, boarding anywhere would count as arrival
    const shipEnd = boat && made && path.length > 2 && path[path.length - 2];
    if (next >= 0 && !Homes.inside && (Math.hypot(p.x - list[next].x, p.z - list[next].z) < (boat ? 16 : ARRIVE) ||
        (shipEnd && made === list[next].x + ',' + list[next].z + ',1' && Math.hypot(p.x - shipEnd[0], p.z - shipEnd[1]) < 18))) {
      const [at] = list.splice(next, 1);
      Quests.save();
      say(`You have reached ${at.name}`, 2);
      Sound.accept();
      next = list.findIndex(w => !w.fresh);
      if (next < 0) stop();
    }
    const goal = list[next];
    if (!goal || Homes.inside) { path = []; made = ''; return; }
    const key = goal.x + ',' + goal.z + (boat ? ',1' : '');
    wait -= dt;
    if (key !== made || (wait <= 0 && !follow(p))) {
      path = route([p.x, p.z], [goal.x, goal.z]);
      made = key;
      wait = 1;
    } else if (key === made) follow(p);
    if (auto && running && !Quests.talking && !mapOpen) {   // wedged against something: look again
      stuck = last && Math.hypot(p.x - last.x, p.z - last.z) < 0.02 ? stuck + dt : 0;
      if (stuck > 1.2) { stuck = 0; made = ''; }
      last = { x: p.x, z: p.z };
    }
  }

  function draw() {
    const p = player.model.root.position, goal = points()[0];
    const show = !!goal && path.length > 1 && running && !duel && !Homes.inside && !(typeof Boats !== 'undefined' && Boats.cabin) && !mapOpen && !creating;
    beacon.visible = show;
    if (show) beacon.position.set(goal.x, height(goal.x, goal.z) + 20, goal.z);
    const box = $('gps');
    box.style.display = (show || auto) && running && !mapOpen && !Quests.talking ? 'block' : 'none';
    if (box.style.display === 'none') return;
    let words = 'Walking ahead', turn = 0;
    if (show) {
      const to = ahead(Math.min(4, length())) || { x: goal.x, z: goal.z };
      const dx = to.x - p.x, dz = to.z - p.z;
      turn = Math.atan2(-dx * Math.cos(yaw) + dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw));
      words = `${goal.name}  ·  ${Math.round(length())} paces`;
    }
    $('gpsArrow').style.transform = `rotate(${turn.toFixed(2)}rad)`;
    $('gpsText').textContent = words;
    $('gpsHint').textContent = auto ? (Boats.aboard ? 'X: stop sailing' : 'X: stop walking') : Boats.aboard ? 'X: sail there' : 'X: walk there';
  }

  /* ---------- waypoints ---------- */
  function add(x, z, name = 'Waypoint') {
    const list = points();
    if (list.length >= MOST) return say(`You can set up to ${MOST} waypoints.`, 1.4);
    list.push({ x: Math.round(inX(x) * 10) / 10, z: Math.round(inZ(z) * 10) / 10, name });
    Quests.save();
    made = '';
    // on deck the crew get under way as soon as you mark a spot
    if (typeof Boats !== 'undefined' && Boats.aboard && !Boats.atHelm && !Boats.ride) { auto = true; stuck = 0; last = null; }
    return list[list.length - 1];
  }
  function remove(i) { points().splice(i, 1); if (!points().length) stop(); Quests.save(); made = ''; }
  function clear() { points().length = 0; stop(); Quests.save(); made = ''; path = []; }

  // places worth naming when you click near one
  function places() {
    const story = Story.marker();
    return [
      ...(story ? [{ at: story, name: 'your story' }] : []),
      ...Homes.houses.map(h => ({ at: h.step, name: Homes.mine(h.id) ? 'home' : h.name })),
      ...Object.values(PEOPLE).filter(w => w.stock).map(w => ({ at: w.at, name: w.name })),
      ...Quests.targets().map(at => ({ at, name: 'your errand' })),
      ...LANDMARKS.map(l => ({ at: l.at, name: l.name })),
    ];
  }
  function mapClick(x, z, reach) {   // reach: how far a click can miss, in world units
    const list = points();
    const hit = list.findIndex(w => Math.hypot(w.x - x, w.z - z) < reach);
    if (hit >= 0) return remove(hit);
    let best = null, bd = reach;
    for (const place of places()) {
      const d = Math.hypot(place.at[0] - x, place.at[1] - z);
      if (d < bd) { bd = d; best = place; }
    }
    best ? add(best.at[0], best.at[1], best.name) : add(x, z);
  }

  function toggleWalk() {
    if (!running || Quests.talking || mapOpen || duel) return;
    if (Boats.ride) return say('You are a passenger here: ask your friend to sail', 2.2);
    if (Boats.aboard && Boats.atHelm) {   // hand her to the crew, who sail to the waypoint
      Boats.takeHelm(false); auto = true; stuck = 0; last = null;
      say(points().some(w => !w.fresh) ? 'You leave the helm. The crew sail to your waypoint.' : 'You leave the helm. The crew take her.', 2);
      return;
    }
    auto = !auto;
    stuck = 0; last = null;
    say(auto ? (points().some(w => !w.fresh) ? (Boats.aboard ? 'The crew sail to your waypoint.' : 'Walking to your waypoint.') : Boats.aboard ? 'The crew sail ahead.' : 'Walking ahead.')
      : (Boats.aboard ? 'The crew bring her to a stop.' : 'You stop.'), 1.5);
  }

  addEventListener('keydown', e => {
    if (creating || e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyX') toggleWalk();
    if (e.code === 'KeyC' && running && !mapOpen && !Homes.inside && !(typeof Boats !== 'undefined' && Boats.cabin)) {
      const p = player.model.root.position;
      const mark = add(p.x, p.z, 'your mark');
      if (mark) { mark.fresh = true; Quests.save(); say('Waypoint marked here.', 1.4); }
    }
    // any step of your own takes over again (but walking the deck does not stop the crew at the waypoint)
    if (!mapOpen && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown'].includes(e.code) && !(Boats.aboard && !Boats.atHelm)) stop();   // on the map those keys move the map
    if (e.code === 'Escape') mapOpen = 0;
  });
  return {
    update, draw, add, remove, clear, mapClick, toggleWalk, stop,
    get auto() { return auto; }, set auto(v) { auto = !!v; if (auto) { stuck = 0; last = null; } },
    get points() { return points(); }, get path() { return path; },
    // which way to step when walking by itself
    steer() {
      const p = feet();
      if (!points().length) return null;
      const to = ahead(Math.min(Boats.aboard ? 22 : 1.8, length()));
      return to && new THREE.Vector3(to.x - p.x, 0, to.z - p.z);
    },
  };
})();
