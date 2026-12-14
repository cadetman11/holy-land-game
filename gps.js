'use strict';
/* The GPS: click the map to drop waypoints, then follow the line. The route goes through the gates
   and round walls and buildings, and prefers roads. X walks you along it. */
const GPS = (() => {
  const MOST = 8, ARRIVE = 5, NEAR = 492;
  // a fine grid round the city for its gates and alleys, and a coarser one for the whole land
  const CITY = { CELL: 2, MINX: -496, MINZ: -496, NX: 496, NZ: 496, pad: 0.45, hurry: 1, grid: null };
  const LAND = { CELL: 4, MINX: -5408, MINZ: -1992, NX: 1850, NZ: 1324, pad: 1.1, hurry: 1.2, grid: null };
  // the water a ship can use, for sailing to a waypoint
  const WATER = { CELL: 6, MINX: -5600, MINZ: -2196, NX: 700, NZ: 918, hurry: 1.1, grid: null };
  // where the high roads leave the city's grid
  const GATEWAYS = [[-488, -40], [-40, 330], [-12, -488], [440, 40]];
  const points = () => (Quests.store.waypoints ||= []);
  let CELL, MINX, MINZ, NX, NZ, grid, path = [], made = '', wait = 0, auto = false, stuck = 0, last = null;
  const use = sheet => { ({ CELL, MINX, MINZ, NX, NZ } = sheet); if (!sheet.grid) sheet.grid = sheet === WATER ? sea() : build(sheet); grid = sheet.grid; };

  /* ---------- finding a way ---------- */
  const col = x => clamp(Math.floor((x - MINX) / CELL), 0, NX - 1), row = z => clamp(Math.floor((z - MINZ) / CELL), 0, NZ - 1);
  const midX = i => MINX + (i + 0.5) * CELL, midZ = j => MINZ + (j + 0.5) * CELL;
  function sea() {   // 0 too shallow or narrow for a hull, 1 open water, 2 close to a bank
    const grid = new Uint8Array(NX * NZ);
    const room = (x, z, r) => Terrain.wet(x - r, z) && Terrain.wet(x + r, z) && Terrain.wet(x, z - r) && Terrain.wet(x, z + r);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = midX(i), z = midZ(j);
      if (x < -1600 && Terrain.wet(x, z) && room(x, z, 3)) grid[j * NX + i] = room(x, z, 14) ? 1 : 2;
    }
    return grid;
  }
  function build(sheet) {   // 0 blocked, 1 road, 2 open ground
    const grid = new Uint8Array(NX * NZ).fill(2), pad = sheet.pad;
    const roads = [...ROADS.map(([a, b, w]) => [a, b, w]), ...STREETS.map(s => [s.from, s.to, s.w])];
    const each = (x0, z0, x1, z1, fn) => {
      for (let j = row(z0); j <= row(z1); j++) for (let i = col(x0); i <= col(x1); i++) fn(j * NX + i, midX(i), midZ(j));
    };
    for (const [a, b, w] of roads) {
      const h = w / 2;
      each(Math.min(a[0], b[0]) - h, Math.min(a[1], b[1]) - h, Math.max(a[0], b[0]) + h, Math.max(a[1], b[1]) + h,
        (c, x, z) => { if (segDist(x, z, a, b) < h) grid[c] = 1; });
    }
    for (const h of shells) each(h.x - h.w / 2, h.z - h.d / 2, h.x + h.w / 2, h.z + h.d / 2, (c, x, z) => {   // routes never cut through a house
      if (Math.abs(x - h.x) < h.w / 2 && Math.abs(z - h.z) < h.d / 2) grid[c] = 0;
    });
    if (sheet === LAND) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (Terrain.wet(midX(i), midZ(j))) grid[j * NX + i] = 0;
    for (const s of solids) {
      if (s.x > 5000) continue;   // the inside of a house is not on the map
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
        if (i < 0 || j < 0 || i >= NX || j >= NZ || Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !grid[j * NX + i]) continue;
        const d = Math.hypot(midX(i) - x, midZ(j) - z);
        if (d < bd) { bd = d; best = j * NX + i; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  function clearLine(a, b) {   // can you walk straight from one to the other?
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.ceil(d);
    for (let i = 1; i < steps; i++) {
      const c = grid[row(a[1] + (b[1] - a[1]) * i / steps) * NX + col(a[0] + (b[0] - a[0]) * i / steps)];
      if (!c) return false;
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
        const n = z * NX + x, kind = grid[n];
        if (!kind || done[n] || (di && dj && (!grid[j * NX + x] || !grid[z * NX + i]))) continue;   // no squeezing past corners
        const g = cost[c] + (di && dj ? 1.414 : 1) * (kind === 1 ? 1 : 1.35);
        if (g < cost[n]) { cost[n] = g; parent[n] = c; push(n, g + guess(x, z)); }
      }
    }
    if (parent[goal] < 0 && goal !== start) return [from, to];
    const cells = [];
    for (let c = goal; c >= 0; c = parent[c]) cells.push([midX(c % NX), midZ((c / NX) | 0)]);
    cells.reverse();
    // pull the line taut, but only a little at a time so it still follows the road
    const out = [from];
    for (let i = 0; i < cells.length - 1;) {
      let j = i + 1;
      while (j + 1 < cells.length && j - i < 7 && clearLine(cells[i], cells[j + 1])) j++;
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
  function update(dt) {
    const p = player.model.root.position, list = points();
    // a spot you have just marked is not somewhere to go until you have walked away from it
    for (const w of list) if (w.fresh && Math.hypot(p.x - w.x, p.z - w.z) > ARRIVE + 3) { delete w.fresh; Quests.save(); }
    let next = list.findIndex(w => !w.fresh);
    const shipEnd = Boats.aboard && made && path.length > 1 && path[path.length - 2];
    if (next >= 0 && !Homes.inside && (Math.hypot(p.x - list[next].x, p.z - list[next].z) < (Boats.aboard ? 16 : ARRIVE) ||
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
    const key = goal.x + ',' + goal.z + (Boats.aboard ? ',1' : '');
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
    const show = !!goal && path.length > 1 && running && !duel && !Homes.inside && !mapOpen && !creating;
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
    if (list.length >= MOST) return say(`${MOST} waypoints is the most`, 1.4);
    list.push({ x: Math.round(inX(x) * 10) / 10, z: Math.round(inZ(z) * 10) / 10, name });
    Quests.save();
    made = '';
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

  function line(g, pts, width, dashed) {
    if (pts.length < 2) return;
    g.save();
    g.lineCap = g.lineJoin = 'round';
    g.setLineDash(dashed ? [width * 2, width * 2] : []);
    for (const [w, c] of [[width + 3, 'rgba(255,255,255,.85)'], [width, '#1673d1']]) {
      g.lineWidth = w; g.strokeStyle = c;
      g.beginPath();
      pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.stroke();
    }
    g.restore();
  }
  function pin(g, x, y, r, n) {
    g.fillStyle = '#1673d1'; g.strokeStyle = '#fff'; g.lineWidth = r / 4;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y - r * 1.5, r, Math.PI * 0.8, Math.PI * 2.2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${r * 1.3}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), x, y - r * 1.45);
  }
  // on: turns a place in the world into a point on that map
  function drawMap(g, on, width, rim) {
    const list = points();
    if (!list.length) return;
    line(g, path.map(p => on(...p)), width, false);
    line(g, list.map(w => on(w.x, w.z)), width * 0.7, true);
    list.forEach((w, i) => {
      let [x, y] = on(w.x, w.z);
      if (rim) {   // on the small map, keep the next one at the edge
        const dx = x - rim / 2, dy = y - rim / 2, far = Math.hypot(dx, dy), max = rim / 2 - 14;
        if (far > max) { if (i) return; x = rim / 2 + dx * max / far; y = rim / 2 + dy * max / far; }
      }
      pin(g, x, y, rim ? 8 : 12, i + 1);
    });
  }

  function toggleWalk() {
    if (!running || Quests.talking || mapOpen || duel) return;
    auto = !auto;
    stuck = 0; last = null;
    say(auto ? (points().some(w => !w.fresh) ? (Boats.aboard ? 'Sailing to your waypoint' : 'Walking to your waypoint') : Boats.aboard ? 'Sailing ahead' : 'Walking ahead') : 'You stop', 1.2);
  }

  addEventListener('keydown', e => {
    if (creating || e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyX') toggleWalk();
    if (e.code === 'KeyC' && running && !mapOpen && !Homes.inside) {
      const p = player.model.root.position;
      const mark = add(p.x, p.z, 'your mark');
      if (mark) { mark.fresh = true; Quests.save(); say('Waypoint marked here', 1.4); }
    }
    // any step of your own takes over again
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown'].includes(e.code)) stop();
    if (e.code === 'Escape') mapOpen = 0;
  });
  const world = e => {
    const r = full.getBoundingClientRect(), v = VIEWS[mapOpen], edge = 4;
    const u = (e.clientX - r.left - edge) / (r.width - edge * 2), w = (e.clientY - r.top - edge) / (r.height - edge * 2);
    return [v.x + u * v.size, v.z + w * v.size, v.size * 22 / full.width];
  };
  $('map').addEventListener('mousedown', e => {
    if (!mapOpen) return;
    if (e.button === 2 || e.ctrlKey) { if (points().length) remove(points().length - 1); }
    else if (e.button === 0) mapClick(...world(e));
  });
  $('mapUndo').onclick = () => { $('mapUndo').blur(); if (points().length) remove(points().length - 1); };
  $('mapClear').onclick = () => { $('mapClear').blur(); clear(); };
  $('mapClose').onclick = () => { $('mapClose').blur(); mapOpen = 0; };

  return {
    update, draw, drawMap, add, remove, clear, mapClick, toggleWalk, stop,
    get auto() { return auto; }, get points() { return points(); }, get path() { return path; },
    // which way to step when walking by itself
    steer() {
      const p = player.model.root.position;
      if (!points().length) return null;
      const to = ahead(Math.min(Boats.aboard ? 22 : 1.8, length()));
      return to && new THREE.Vector3(to.x - p.x, 0, to.z - p.z);
    },
  };
})();
