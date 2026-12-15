'use strict';
/* The radar in the corner and the great map. The radar turns with your view, draws back as you speed up and
   keeps what matters on its rim. The great map is dragged and zoomed like any map, and can jump to places. */
const Radar = (() => {
  const mini = $('mini'), full = $('map'), side = $('mapSide');
  const stored = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } };
  let near = clamp(+stored('holy-land-radar', 1) || 1, 0.3, 3), northUp = stored('holy-land-north', '0') === '1';
  let pace = 0, turn = 0, clock = 0, then = performance.now(), spot = '', wasOpen = false;
  const last = new THREE.Vector3();
  const view = { x: 0, z: 0, ppu: 1.4 };   // the great map
  let goal = null, drag = null;

  function sizeTo(canvas) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return null;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, w, h };
  }

  function dot(g, x, y, r, colour) {
    g.fillStyle = colour; g.strokeStyle = '#f8eed6'; g.lineWidth = r / 3;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  }
  function arrow(g, x, y, r, angle) {   // you, pointing the way you face
    g.save(); g.translate(x, y); g.rotate(angle);
    g.fillStyle = '#2a1f16'; g.strokeStyle = '#f8eed6'; g.lineWidth = r / 4.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, -r * 1.25); g.lineTo(r * 0.85, r * 0.9); g.lineTo(0, r * 0.45); g.lineTo(-r * 0.85, r * 0.9); g.closePath();
    g.fill(); g.stroke(); g.restore();
  }
  function star(g, x, y, r) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
      g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    g.closePath();
    g.fillStyle = '#d9a62e'; g.strokeStyle = '#2a1f16'; g.lineWidth = r / 5;
    g.fill(); g.stroke();
  }
  function storyMark(g, x, y, r) {
    dot(g, x, y, r, '#2f5470');
    g.fillStyle = '#fff'; g.font = `bold ${r * 1.3}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('S', x, y + r * 0.08);
  }
  function pin(g, x, y, r, n) {
    g.fillStyle = '#8e2a1b'; g.strokeStyle = '#f8eed6'; g.lineWidth = r / 4;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y - r * 1.5, r, Math.PI * 0.8, Math.PI * 2.2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#f8eed6'; g.font = `600 ${r * 1.2}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), x, y - r * 1.45);
  }
  function route(g, on, width) {
    const trace = pts => { g.beginPath(); pts.forEach(([x, z], i) => { const [a, b] = on(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); };
    g.lineCap = g.lineJoin = 'round';
    if (GPS.path.length > 1) {
      g.strokeStyle = '#3a1a12'; g.lineWidth = width + 3; trace(GPS.path);
      g.strokeStyle = '#a2301f'; g.lineWidth = width; trace(GPS.path);
    }
    if (GPS.points.length > 1) {
      g.setLineDash([width * 2, width * 2]);
      g.strokeStyle = '#a2301f'; g.lineWidth = width * 0.6; trace(GPS.points.map(w => [w.x, w.z]));
      g.setLineDash([]);
    }
  }

  // everything that moves or changes, for either map; `put(x, z, keep, draw)` places it
  function marks(put, size, close) {
    for (const p of Carto.places()) if (close || p.kind === 'harbour') put(p.x, p.z, false, (g, x, y) => Carto.icon(g, p.kind, x, y, size));
    const marked = [];
    for (const h of [...Homes.houses].sort((a, b) => !!Homes.mine(b.id) - !!Homes.mine(a.id))) {
      const own = !!Homes.mine(h.id);
      if (!own && marked.some(([x, z]) => Math.hypot(h.x - x, h.z - z) < 16)) continue;
      marked.push([h.x, h.z]);
      if (own || close) put(h.x, h.z, false, (g, x, y) => Carto.icon(g, own ? 'home' : 'house', x, y, size * (own ? 1.15 : 0.8)));
    }
    for (const c of Camps.list) if (c.rest <= 0) put(c.x, c.z, false, (g, x, y) => Carto.icon(g, 'camp', x, y, size));
    if (Shop.hasMount && !Shop.mounted) put(Shop.horse.root.position.x, Shop.horse.root.position.z, false, (g, x, y) => Carto.icon(g, 'horse', x, y, size));
    if (!Boats.aboard && !Boats.boarding) put(Boats.x, Boats.z, false, (g, x, y) => Carto.icon(g, 'boat', x, y, size * 1.1));
    for (const [x, z] of Quests.offers()) put(x, z, false, (g, a, b) => Carto.icon(g, 'errand', a, b - size, size));
    for (const [x, z] of Quests.targets()) put(x, z, true, (g, a, b) => star(g, a, b, size * 1.2));
    const story = Story.marker();
    if (story) put(story[0], story[1], true, (g, x, y) => storyMark(g, x, y, size * 1.1));
    for (const at of Net.positions()) put(at.x, at.z, true, (g, x, y) => dot(g, x, y, size * 0.75, '#2f9f50'));
    if (Boats.pirate && !Boats.pirate.sinking) put(Boats.pirate.x, Boats.pirate.z, true, (g, x, y) => Carto.icon(g, 'pirate', x, y, size * 1.2));
    for (const f of Battle.list) if (f.state !== 'dead') {
      const p = f.model.root.position;
      put(p.x, p.z, f.engaged, (g, x, y) => dot(g, x, y, size * 0.65, '#d0261a'));
    }
    GPS.points.forEach((w, i) => put(w.x, w.z, i === 0, (g, x, y) => pin(g, x, y, size * 0.85, i + 1)));
  }

  function whereAt(x, z) {
    let best = '', bd = 1.6;
    for (const l of LANDMARKS) { const d = Math.hypot(x - l.at[0], z - l.at[1]) / l.r; if (d < bd) { bd = d; best = l.name; } }
    if (best) return best;
    if (!Terrain.wet(x, z) && x > -180 && x < 90 && z > -200 && z < 95) return 'Jerusalem';
    if (x < -1700 && Terrain.wet(x, z)) return Terrain.nileDist(x, z) < 90 ? 'The Nile' : SEA.gulf(x, z) < 0 ? (z > 3150 ? 'The Red Sea' : x < -2500 ? 'Gulf of Suez' : 'Gulf of Aqaba') : 'The Great Sea';
    if (x < -1250 && z > 1950) return x < -1800 ? 'Sinai' : 'The head of the gulf';
    if (x < -1850) return z > 1600 && x > between(GULFS[0].way.map(p => [p[1], p[0]]), z) ? 'Sinai' : 'Egypt';
    if (x > 4300 && z < 400 && Terrain.riverDist(x, z) < 48) return (x > 6650 && z > -1750) || (x > 6300 && z < -2750) ? 'The Tigris' : 'The Euphrates';
    if (x > 4700) return z < -2700 ? 'Upper Mesopotamia' : z < -900 ? 'Iraq' : 'The lower Euphrates';
    if (x > 1150) {
      if (z < -1950 || (x > 2100 && z < -1500)) return 'Syria';
      if (z < -900 && x < 2150) return 'The Hauran';
      return z > 1150 && x < 1800 ? 'The red mountains' : 'Jordan';
    }
    if (x > 960) return 'Moab';
    if (x > 540) return 'The Jordan valley';
    if (z < -900) return 'Galilee';
    if (z > 900) return 'The Negev';
    return x < -900 ? 'The coastal plain' : 'The hills of Judea';
  }

  function radar(dt) {
    const s = sizeTo(mini);
    if (!s) return;
    const { g, w, h } = s;
    const p = player.model.root.position, moved = Math.hypot(p.x - last.x, p.z - last.z);
    last.copy(p);
    const speed = moved > 30 || !dt ? 0 : moved / dt;
    pace += (Math.min(32, speed) - pace) * Math.min(1, 1.5 * dt);
    // close in the streets and in a fight, drawn back on horseback and at sea
    const ppu = near * (duel ? 2.6 : 1.9) * (w / 300) / (1 + pace / 11) * (Boats.aboard ? 0.65 : 1);
    const want = northUp ? 0 : yaw - Math.PI;
    turn += Math.atan2(Math.sin(want - turn), Math.cos(want - turn)) * Math.min(1, 14 * dt);
    const cx = w / 2, cy = h * (northUp ? 0.5 : 0.64), cos = Math.cos(turn), sin = Math.sin(turn);
    const on = (x, z) => { const dx = (x - p.x) * ppu, dz = (z - p.z) * ppu; return [cx + dx * cos - dz * sin, cy + dx * sin + dz * cos]; };

    g.save();
    g.translate(cx, cy); g.rotate(turn); g.scale(ppu, ppu); g.translate(-p.x, -p.z);
    const reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) / ppu;
    Carto.paint(g, { x0: p.x - reach, z0: p.z - reach, x1: p.x + reach, z1: p.z + reach }, ppu, { left: 1 });
    g.restore();
    route(g, on, 4);

    const edge = 11;
    marks((x, z, keep, draw) => {
      let [a, b] = on(x, z);
      if (a < -edge || a > w + edge || b < -edge || b > h + edge || (keep && (a < edge || a > w - edge || b < edge || b > h - edge))) {
        if (!keep) return;
        const k = Math.min(1, a > cx ? (w - edge - cx) / (a - cx) : (edge - cx) / (a - cx - 1e-6), b > cy ? (h - edge - cy) / (b - cy) : (edge - cy) / (b - cy - 1e-6));
        a = cx + (a - cx) * k; b = cy + (b - cy) * k;
      }
      draw(g, a, b);
    }, 8, ppu > 0.7);
    arrow(g, cx, cy, 8, turn - player.model.root.rotation.y + Math.PI);

    // north on the rim
    const nx = sin, ny = -cos, k = Math.min((nx > 0 ? w - 11 - cx : cx - 11) / Math.abs(nx || 1e-6), (ny > 0 ? h - 24 - cy : cy - 11) / Math.abs(ny || 1e-6));
    dot(g, cx + nx * k, cy + ny * k, 9, '#2a1f16');
    g.fillStyle = '#f8eed6'; g.font = '600 12px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', cx + nx * k, cy + ny * k + 0.5);
    // where you are
    if ((clock += dt) > 0.4 || !spot) { clock = 0; spot = whereAt(p.x, p.z); }
    g.fillStyle = 'rgba(42,31,22,.85)'; g.fillRect(0, h - 19, w, 19);
    g.fillStyle = '#f6e9cd'; g.font = '14px "EB Garamond", Georgia, serif';
    g.fillText(spot, cx, h - 8.5);
  }

  /* ---------- the great map ---------- */
  const BIG = [[-30, -55, 'JERUSALEM'], [2150, -2460, 'DAMASCUS'], [6600, -1520, 'BAGHDAD'], [2020, -520, 'AMMAN'], [3600, -3440, 'ALEPPO']];
  const REGIONS = [[-3300, -300, 'The Great Sea'], [-4700, 2350, 'EGYPT'], [-2480, 2330, 'SINAI'], [-3010, 2640, 'Gulf of Suez'], [-2000, 2720, 'Gulf of Aqaba'], [-2450, 3420, 'Red Sea'], [-1640, -1220, 'Carmel'], [-300, -1250, 'Galilee'], [-450, 700, 'Judea'], [1250, -200, 'Moab'], [-700, 1800, 'The Negev'], [800, 800, 'Dead Sea'], [725, -1450, 'Sea of Galilee'],
    [1750, 300, 'JORDAN'], [1500, 1650, 'PALMYRA ROAD'], [3250, -2650, 'SYRIA'], [3900, -900, 'Syrian Desert'], [5550, 500, 'ARABIA'], [5650, -2300, 'IRAQ'], [7800, -1400, 'IRAQ']];
  function names(g, on, w, h) {
    const taken = [];
    const put = (text, x, z, size, colour = '#2a1f16', halo = 'rgba(246,236,214,.92)', lift = 0, italic = '') => {
      let [a, b] = on(x, z);
      b += lift;
      if (a < -80 || b < -20 || a > w + 80 || b > h + 20) return;
      g.font = `${italic} 400 ${size}px "IM Fell English", "EB Garamond", Georgia, serif`;
      const half = g.measureText(text).width / 2 + 4, box = [a - half, b - size * 0.6, a + half, b + size * 0.6];
      if (taken.some(t => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) return;
      taken.push(box);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.lineWidth = 4; g.strokeStyle = halo; g.strokeText(text, a, b);
      g.fillStyle = colour; g.fillText(text, a, b);
    };
    const z = view.ppu;
    if (z < 0.55) for (const [x, y, t] of BIG) put(t, x, y, 21);
    if (z < 0.7) for (const [x, y, t] of REGIONS) put(t, x, y, z < 0.2 ? 17 : 22, '#4a3826', 'rgba(246,236,214,.62)', 0, 'italic');
    for (const l of LANDMARKS) if (l.town) put(l.name, ...l.at, z < 0.2 ? 13 : 17, '#2a1f16', 'rgba(246,236,214,.92)', 14);
    if (z > 0.22) for (const l of LANDMARKS) if (!l.town && (z > 0.9 || l.r >= 24)) put(l.name, ...l.at, z > 1.8 ? 15 : 13, '#2a1f16', 'rgba(246,236,214,.92)', -12);
    if (z > 1.3) for (const s of STREETS) if (s.name) put(s.name, (s.from[0] + s.to[0]) / 2, (s.from[1] + s.to[1]) / 2, 12, '#5a4426', 'rgba(246,236,214,.9)', 0, 'italic');
  }

  function open() {
    const p = player.model.root.position;
    Object.assign(view, { x: p.x, z: p.z, ppu: Math.abs(p.x) < 500 && Math.abs(p.z) < 500 ? 2.2 : 1 });
    goal = null;
  }
  function great(dt) {
    const s = sizeTo(full);
    if (!s) return;
    const { g, w, h } = s;
    if (goal) {
      const k = 1 - Math.exp(-7 * dt);
      view.x += (goal.x - view.x) * k; view.z += (goal.z - view.z) * k;
      view.ppu *= Math.exp(Math.log(goal.ppu / view.ppu) * k);
      if (Math.hypot(goal.x - view.x, goal.z - view.z) * view.ppu < 0.5 && Math.abs(goal.ppu / view.ppu - 1) < 0.01) { Object.assign(view, goal); goal = null; }
    }
    const step = 520 * dt / view.ppu;
    if (keys.KeyW || keys.ArrowUp) { view.z -= step; goal = null; }
    if (keys.KeyS || keys.ArrowDown) { view.z += step; goal = null; }
    if (keys.KeyA || keys.ArrowLeft) { view.x -= step; goal = null; }
    if (keys.KeyD || keys.ArrowRight) { view.x += step; goal = null; }
    view.x = clamp(view.x, BOUNDS.x0, BOUNDS.x1); view.z = clamp(view.z, BOUNDS.z0 - 900, BOUNDS.z1);
    const on = (x, z) => [w / 2 + (x - view.x) * view.ppu, h / 2 + (z - view.z) * view.ppu];
    g.save();
    g.translate(w / 2, h / 2); g.scale(view.ppu, view.ppu); g.translate(-view.x, -view.z);
    Carto.paint(g, { x0: view.x - w / 2 / view.ppu, z0: view.z - h / 2 / view.ppu, x1: view.x + w / 2 / view.ppu, z1: view.z + h / 2 / view.ppu }, view.ppu, { left: goal ? 2 : 5 });
    g.restore();
    route(g, on, 5);
    names(g, on, w, h);
    const size = view.ppu > 1.5 ? 11 : 9;
    marks((x, z, keep, draw) => { const [a, b] = on(x, z); if (a > -20 && b > -20 && a < w + 20 && b < h + 30) draw(g, a, b); }, size, view.ppu > 0.55);
    const p = player.model.root.position;
    arrow(g, ...on(p.x, p.z), 12, Math.PI - player.model.root.rotation.y);
    // a measure of distance, and north
    const unit = [25, 50, 100, 200, 500, 1000, 2000].find(u => u * view.ppu > 70) || 2000;
    g.fillStyle = 'rgba(42,31,22,.85)'; g.fillRect(12, h - 34, unit * view.ppu + 16, 26);
    g.strokeStyle = '#f6e9cd'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, h - 17); g.lineTo(20 + unit * view.ppu, h - 17); g.stroke();
    g.fillStyle = '#f6e9cd'; g.font = '13px "EB Garamond", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(unit + ' paces', 20 + unit * view.ppu / 2, h - 27);
    dot(g, w - 30, 30, 15, '#2a1f16');
    g.fillStyle = '#f8eed6'; g.font = '600 16px Georgia'; g.fillText('N', w - 30, 31);
  }

  function zoomBy(factor, sx, sy) {   // keeping the place under the pointer where it is
    goal = null;
    const r = full.getBoundingClientRect(), dx = (sx ?? r.width / 2) - r.width / 2, dy = (sy ?? r.height / 2) - r.height / 2;
    const ppu = clamp(view.ppu * factor, 0.05, 5);
    view.x += dx / view.ppu - dx / ppu;
    view.z += dy / view.ppu - dy / ppu;
    view.ppu = ppu;
  }
  function zoomRadar(factor) {
    near = clamp(near * factor, 0.3, 3);
    store('holy-land-radar', near);
  }
  const fly = (x, z, ppu) => { goal = { x, z, ppu }; };

  /* ---------- the side of the great map: jump about, and find things ---------- */
  const SPOTS = [['You'], ['Jerusalem', -45, -55, 2.6], ['Around the city', 0, 0, 0.85], ['The whole Kingdom', -200, -100, 0.21], ['Egypt and all', -1800, 600, 0.11],
    ['Jaffa', -1735, -60, 2], ['Acre', -1715, -1500, 2], ['Galilee', 500, -1500, 0.6], ['Dead Sea', 700, 800, 0.55], ['Cairo', -3860, 2560, 1.6], ['Alexandria', -4870, 1720, 1.8], ['Sinai', -2500, 2700, 0.9],
    ['Jordan', 1400, 600, 0.24], ['Syria', 3100, -2400, 0.24], ['Iraq', 6300, -1300, 0.24], ['Amman', 2020, -520, 1.9], ['Petra', 980, 1880, 1.9], ['Damascus', 2150, -2460, 1.8], ['Aleppo', 3600, -3440, 1.8], ['Palmyra', 4310, -2000, 1.8], ['Baghdad', 6600, -1520, 1.8], ['Babylon', 6680, -480, 1.9]];
  const KINDS = [['smith', 'Swordsmith'], ['armourer', 'Armourer'], ['stable', 'Horses'], ['food', 'Food'], ['clothes', 'Cloth and boots'], ['harbour', 'Harbour'], ['church', 'Church'], ['mosque', 'Mosque'], ['synagogue', 'Synagogue'], ['home', 'Your home'], ['camp', 'Bandit camp']];
  const seen = {};
  function find(kind) {   // the nearest of a kind, and the next nearest each time you press again
    const p = player.model.root.position;
    const all = kind === 'home' ? Homes.houses.filter(h => Homes.mine(h.id)) : kind === 'camp' ? Camps.list.filter(c => c.rest <= 0) : Carto.places().filter(o => o.kind === kind);
    if (!all.length) return say(kind === 'home' ? 'You do not own a house yet.' : 'None found.', 1.4);
    all.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    const i = seen[kind] = ((seen[kind] ?? -1) + 1) % all.length;
    fly(all[i].x, all[i].z, 2.4);
  }
  const make = (tag, text, parent, act) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    parent.append(el);
    if (act) { el.type = 'button'; el.onclick = () => { el.blur(); act(); }; }
    return el;
  };
  make('b', 'Find a place', side);
  const search = make('input', '', side);
  search.setAttribute('list', 'placeNames'); search.placeholder = 'Type a name'; search.setAttribute('aria-label', 'Find a place');
  const list = make('datalist', '', side); list.id = 'placeNames';
  for (const name of [...new Set(LANDMARKS.map(l => l.name))].sort()) { const o = document.createElement('option'); o.value = name; list.append(o); }
  search.addEventListener('keydown', e => {   // typing is not playing
    e.stopPropagation();
    if (e.key === 'Escape') search.blur();
  });
  search.addEventListener('change', () => {
    const want = search.value.trim().toLowerCase();
    const l = want && (LANDMARKS.find(l => l.name.toLowerCase() === want) || LANDMARKS.find(l => l.name.toLowerCase().includes(want)));
    if (l) { fly(l.at[0], l.at[1], l.r > 60 ? 1.4 : 2.4); search.value = ''; search.blur(); } else say('No place with that name.', 1.2);
  });
  make('b', 'Jump to', side);
  const jumps = make('div', '', side);
  for (const [name, x, z, ppu] of SPOTS) make('button', name, jumps, () => { if (name !== 'You') return fly(x, z, ppu); const p = player.model.root.position; fly(p.x, p.z, 2.2); });
  make('b', 'Nearest (press again for the next)', side);
  const legend = make('div', '', side);
  for (const [kind, name] of KINDS) {
    const b = make('button', '', legend, () => find(kind)), c = make('canvas', '', b);
    c.width = c.height = 36;
    Carto.icon(c.getContext('2d'), kind, 18, 18, 16);
    make('span', name, b);
  }

  /* ---------- hands on the maps ---------- */
  const fingers = new Map();   // two of them pinch
  const spread = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  full.addEventListener('pointerdown', e => {
    if (!mapOpen) return;
    search.blur();
    if (e.button === 2 || e.ctrlKey) { if (GPS.points.length) GPS.remove(GPS.points.length - 1); return; }
    if (e.button !== 0) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag = fingers.size === 1 ? { moved: 0 } : { moved: 99 };
  });
  addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId);
    if (!drag || !was || !mapOpen) return;
    const before = fingers.size === 2 && spread();
    const dx = e.clientX - was.x, dy = e.clientY - was.y;
    was.x = e.clientX; was.y = e.clientY;
    if ((drag.moved += Math.abs(dx) + Math.abs(dy)) < 5) return;
    goal = null;
    if (before) {
      const now = spread(), r = full.getBoundingClientRect();
      zoomBy(now.d / (before.d || 1), now.x - r.left, now.y - r.top);
      view.x -= (now.x - before.x) / view.ppu; view.z -= (now.y - before.y) / view.ppu;
    } else if (fingers.size === 1) { view.x -= dx / view.ppu; view.z -= dy / view.ppu; }
  });
  const lift = e => {
    if (!fingers.delete(e.pointerId)) return;
    if (drag && mapOpen && !fingers.size && drag.moved < 5 && e.type === 'pointerup') {   // a click that stayed put marks a waypoint
      const r = full.getBoundingClientRect();
      GPS.mapClick(view.x + (e.clientX - r.left - r.width / 2) / view.ppu, view.z + (e.clientY - r.top - r.height / 2) / view.ppu, 14 / view.ppu);
    }
    if (!fingers.size) drag = null;
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  const onWheel = (el, fn) => el.addEventListener('wheel', e => {
    e.preventDefault();
    fn(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 18 : 1), -120, 120) * (e.ctrlKey ? 0.015 : 0.004)), e);
  }, { passive: false });
  onWheel(full, (f, e) => { const r = full.getBoundingClientRect(); zoomBy(f, e.clientX - r.left, e.clientY - r.top); });
  onWheel(mini, f => zoomRadar(f));
  mini.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    if (e.button === 0 && running && !Homes.inside && !Quests.talking) { mapOpen = 1; }
  });
  addEventListener('keydown', e => {
    if (creating || e.target.tagName === 'INPUT') return;
    const more = e.code === 'Equal' || e.code === 'NumpadAdd', less = e.code === 'Minus' || e.code === 'NumpadSubtract';
    if (!more && !less) return;
    e.preventDefault();
    mapOpen ? zoomBy(more ? 1.35 : 1 / 1.35) : zoomRadar(more ? 1.25 : 0.8);
  });
  const faces = () => { $('mapNorth').textContent = northUp ? 'Radar: north up' : 'Radar: turns with you'; };
  faces();
  $('mapNorth').onclick = () => { $('mapNorth').blur(); northUp = !northUp; store('holy-land-north', northUp ? '1' : '0'); faces(); };
  $('mapIn').onclick = () => { $('mapIn').blur(); zoomBy(1.5); };
  $('mapOut').onclick = () => { $('mapOut').blur(); zoomBy(1 / 1.5); };
  $('mapUndo').onclick = () => { $('mapUndo').blur(); if (GPS.points.length) GPS.remove(GPS.points.length - 1); };
  $('mapClear').onclick = () => { $('mapClear').blur(); GPS.clear(); };
  $('mapClose').onclick = () => { $('mapClose').blur(); mapOpen = 0; };

  function draw() {
    const now = performance.now(), dt = Math.min(0.1, (now - then) / 1000);
    then = now;
    if (mapOpen && !wasOpen) open();
    if (!mapOpen) { drag = null; fingers.clear(); }
    wasOpen = !!mapOpen;
    full.style.display = mapOpen ? 'block' : 'none';
    document.body.classList.toggle('mapping', !!mapOpen);
    side.style.display = mapOpen ? 'block' : 'none';
    $('mapBar').style.display = mapOpen ? 'flex' : 'none';
    $('msg').style.visibility = mapOpen ? 'hidden' : 'visible';
    mini.style.visibility = mapOpen || Homes.inside ? 'hidden' : 'visible';
    if (mapOpen) great(dt);
    else if (!Homes.inside) radar(dt);
  }
  return { draw, open, fly, zoomBy, zoomRadar, view, get near() { return near; } };
})();
const drawMaps = () => Radar.draw();
