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
    // Use the real screen pixel size, including every devicePixelRatio step (Retina, browser zoom, fullscreen).
    const dpr = Math.max(1, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return null;
    const pw = Math.max(1, Math.round(w * dpr)), ph = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const sx = pw / w, sy = ph / h, g = canvas.getContext('2d');
    g.setTransform(sx, 0, 0, sy, 0, 0);
    return { g, w, h, sx, sy };
  }
  // put glyphs on the device pixel grid so canvas text stays crisp at every scale
  const snapX = (v, s) => Math.round(v * s) / s;
  const snapY = (v, s) => Math.round(v * s) / s;

  function dot(g, x, y, r, colour) {
    g.fillStyle = colour; g.strokeStyle = '#f3e6ca'; g.lineWidth = r / 3;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  }
  function arrow(g, x, y, r, angle) {   // you, pointing the way you face
    g.save(); g.translate(x, y); g.rotate(angle);
    g.fillStyle = '#2a1f16'; g.strokeStyle = '#f8eed6'; g.lineWidth = r / 4.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, -r * 1.25); g.lineTo(r * 0.85, r * 0.9); g.lineTo(0, r * 0.45); g.lineTo(-r * 0.85, r * 0.9); g.closePath();
    g.fill(); g.stroke(); g.restore();
  }
  function shipMark(g, x, y, r, angle) {   // your own ship: a hull with an arrow showing the way she points
    g.save(); g.translate(x, y); g.rotate(angle); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, -r * 1.25);
    g.quadraticCurveTo(r * 1.02, -r * 0.3, r * 0.7, r * 0.82);
    g.lineTo(r * 0.55, r * 1.0); g.lineTo(-r * 0.55, r * 1.0); g.lineTo(-r * 0.7, r * 0.82);
    g.quadraticCurveTo(-r * 1.02, -r * 0.3, 0, -r * 1.25); g.closePath();
    g.fillStyle = '#b5432a'; g.strokeStyle = '#f8eed6'; g.lineWidth = Math.max(1.5, r * 0.26);
    g.fill(); g.stroke();
    g.fillStyle = '#f8eed6';
    g.beginPath(); g.arc(0, -r * 0.05, r * 0.2, 0, 7); g.fill();
    g.fillRect(-r * 0.5, r * 0.34, r * 1.0, Math.max(1.2, r * 0.14));
    g.beginPath(); g.moveTo(0, -r * 2.5); g.lineTo(r * 0.6, -r * 1.62); g.lineTo(0, -r * 1.82); g.lineTo(-r * 0.6, -r * 1.62); g.closePath();
    g.fillStyle = '#f8eed6'; g.strokeStyle = '#2a1f16'; g.lineWidth = Math.max(1.1, r * 0.16);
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
    const m = g.getTransform();
    g.fillStyle = '#fff'; g.font = `bold ${r * 1.3}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('S', snapX(x, m.a), snapY(y + r * 0.08, m.d));
  }
  function pin(g, x, y, r, n) {
    g.fillStyle = '#8e2a1b'; g.strokeStyle = '#f8eed6'; g.lineWidth = r / 4;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y - r * 1.5, r, Math.PI * 0.8, Math.PI * 2.2); g.closePath(); g.fill(); g.stroke();
    const m = g.getTransform();
    g.fillStyle = '#f8eed6'; g.font = `600 ${r * 1.2}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), snapX(x, m.a), snapY(y - r * 1.45, m.d));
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

  // town dots: a plain atlas mark instead of a game icon when the map is pulled back
  const MAJOR_NAMES = ['Jerusalem', 'Cairo', 'Alexandria', 'Damascus', 'Aleppo', 'Baghdad', 'Basra', 'Mecca', 'Amman', 'Konya', 'Tarsus', 'Acre'];
  const MAJOR_SET = new Set(MAJOR_NAMES);
  const JERUSALEM_AT = [-45, -55];
  function townDots(g, on, ppu, close) {
    const W = g.canvas.clientWidth || g.canvas.width, H = g.canvas.clientHeight || g.canvas.height;
    const mark = (x, z, big, major, seen) => {
      const [a, b] = on(x, z);
      if (a < -12 || b < -12 || a > W + 12 || b > H + 12) return;
      const r = major ? (close ? 3.2 : ppu < 0.018 ? 3.5 : 2.9) : big ? (close ? 2.8 : 2.1) : close ? 1.9 : 1.35;
      if (seen) {   // a town you have entered: gold, so it stands out from the towns not yet visited
        g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(a, b, r + (major ? 1.6 : 1.2), 0, 7); g.fill();
        g.fillStyle = '#efb32a'; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill();
        g.strokeStyle = '#4b2e12'; g.lineWidth = r > 2.4 ? 0.9 : 0.65; g.stroke();
        return;
      }
      if (major) {
        g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(a, b, r + 1.5, 0, 7); g.fill();
        g.fillStyle = '#7d2a1c'; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill();
        g.strokeStyle = '#3c1c14'; g.lineWidth = 0.75; g.stroke();
      } else if (big) {
        g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(a, b, r + 1.1, 0, 7); g.fill();
        g.fillStyle = '#5a2a1b'; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill();
      } else {
        if (close) { g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(a, b, r + 0.9, 0, 7); g.fill(); }
        g.fillStyle = close ? '#4b3523' : 'rgba(70,48,30,.72)';
        g.beginPath(); g.arc(a, b, r, 0, 7); g.fill();
      }
    };
    const entered = name => typeof Visited !== 'undefined' && Visited.visited(name);
    for (const t of TOWNS) {
      if (t.small && !close) continue;
      const major = MAJOR_SET.has(t.name);
      const seen = !t.small && entered(t.name);
      if (ppu < 0.018 && !close) mark(t.x, t.z, t.great, major, seen);
      else mark(t.x, t.z, t.great && (close || ppu > 0.02), major, seen);
    }
    mark(JERUSALEM_AT[0], JERUSALEM_AT[1], true, true, entered('Jerusalem'));
  }

  let mapTurn = 0;   // rotation of the map being drawn (radar turns with you, the great map is north up)
  // everything that moves or changes, for either map; `put(x, z, keep, draw)` places it
  function marks(put, size, close) {
    if (typeof Portage !== 'undefined') for (const s of Portage.stations) put(s.markX, s.markZ, true, (g, x, y) => Carto.icon(g, 'portage', x, y, size * 1.05));
    if (close) for (const p of Carto.places()) if (p.kind !== 'portage') put(p.x, p.z, false, (g, x, y) => Carto.icon(g, p.kind, x, y, size));
    if (close) {
      const marked = [];
      for (const h of [...Homes.houses].sort((a, b) => !!Homes.mine(b.id) - !!Homes.mine(a.id))) {
        const own = !!Homes.mine(h.id);
        if (!own && marked.some(([x, z]) => Math.hypot(h.x - x, h.z - z) < 16)) continue;
        marked.push([h.x, h.z]);
        if (own) put(h.x, h.z, false, (g, x, y) => Carto.icon(g, 'home', x, y, size * 1.15));
        else if (close === true) put(h.x, h.z, false, (g, x, y) => Carto.icon(g, 'house', x, y, size * 0.8));
      }
      for (const c of Camps.list) if (c.rest <= 0) put(c.x, c.z, false, (g, x, y) => Carto.icon(g, 'camp', x, y, size));
      if (Shop.hasMount && !Shop.mounted) put(Shop.horse.root.position.x, Shop.horse.root.position.z, false, (g, x, y) => Carto.icon(g, 'horse', x, y, size));
    }
    // your own ship, always marked with a heading arrow (on foot, on a mount or aboard)
    if (!Boats.transit) put(Boats.x, Boats.z, true, (g, x, y) => shipMark(g, x, y, size * 1.5, mapTurn + Math.PI - Boats.heading));
    if (close) for (const [x, z] of Quests.offers()) put(x, z, false, (g, a, b) => Carto.icon(g, 'errand', a, b - size, size));
    for (const [x, z] of Quests.targets()) put(x, z, true, (g, a, b) => star(g, a, b, size * 1.2));
    const story = Story.marker();
    if (story) put(story[0], story[1], true, (g, x, y) => storyMark(g, x, y, size * 1.1));
    for (const at of Net.positions()) put(at.x, at.z, true, (g, x, y) => dot(g, x, y, size * 0.75, '#2f9f50'));
    if (close && Boats.pirate && !Boats.pirate.sinking) put(Boats.pirate.x, Boats.pirate.z, true, (g, x, y) => Carto.icon(g, 'pirate', x, y, size * 1.2));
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
    if (Terrain.wet(x, z) && Terrain.sample(x, z) < SEA.level - 0.5) {
      const lake = LAKES.find(l => ((x - l.x) / (l.rx * 1.15)) ** 2 + ((z - l.z) / (l.rz * 1.15)) ** 2 < 1);
      if (lake) return lake.name;
      if (Terrain.nileDist(x, z) < 110) return 'The Nile';
      if (x > 86000 && z > 50000) return 'The Arabian Sea';
      if (x > 82000 && z > 20000) return 'Gulf of Oman';
      if (x > 45000 && x < 95000 && z > 3000 && z < 42000) return 'The Persian Gulf';
      if (x > 25000 && z > 80000) return 'The Gulf of Aden';
      if (z > 68000) return 'The Arabian Sea';
      if (x > 1000 && z > 12000) return 'The Red Sea';
      if (z < -40000 && x < 20000 && z > -65000) return 'The Black Sea';
      if (x > 45000 && x < 85000 && z < -25000 && z > -62000) return 'The Caspian Sea';
      if (x < -32000 && z < -10000 && z > -45000) return 'The Aegean Sea';
      if (z < -12000) return 'The Sea off Anatolia';
      if (z > 4000 && x < -2000) return 'The Red Sea';
      return 'The Mediterranean Sea';
    }
    if (SEA.cyprus(x, z) > -8) return 'Cyprus';
    if (SEA.crete(x, z) > -8) return 'Crete';
    if (SEA.islets(x, z) > -8) return 'The Aegean isles';
    if (x < -11000) {
      if (z < 4500) return 'Lower Egypt';
      if (z < 42000) return 'Upper Egypt';
      if (z < 85000) return 'Nubia';
      return 'The Sudan';
    }
    if (z < -18000) {
      if (x < 11000) return 'Anatolia';
      if (x < 33000) return 'Armenia';
      if (x < 60000) return 'The northern passes';
      return 'Persia';
    }
    if (x > 60000) {
      if (z > 48000) return 'Oman';
      if (z > 35000) return 'The Rub al Khali';
      if (z > 6000) return 'The Gulf coast';
      return z < -18000 ? 'Khorasan' : 'Persia';
    }
    if (x > 25000) {
      if (z > 36000) return 'Arabia';
      if (z > 9000) return 'The Gulf coast';
      if (Terrain.riverDist(x, z) < 60) return x > 42500 && z < -2000 ? 'The Tigris' : 'The Euphrates';
      if (z < -16000) return 'Upper Mesopotamia';
      if (z < 1500) return 'Iraq';
      return 'The Syrian desert';
    }
    if (x > 6000 || z < -12000) {
      if (z < -7000) return x < 13000 ? 'Syria' : 'The Syrian desert';
      if (x > 11000) return z > 5000 ? 'The Syrian desert' : 'Palmyra';
      return 'Syria';
    }
    if (x > -3500 && z > 10000 && z < 22000 && x < -800) return 'Sinai';
    if (x > 9000 || (x > 4000 && z > 3000)) {
      if (z > 14000) return 'The Hejaz';
      return z > 4500 ? 'The red mountains' : 'Jordan';
    }
    if (x > 2500 && z > -9000) return 'The Hauran';
    if (x > 1000) {
      if (z < -5000) return 'Galilee';
      if (z < 3500) return 'Moab';
      return 'The red mountains';
    }
    if (x > 400) return z < -3000 ? 'Galilee' : 'The Jordan valley';
    if (z < -5000) return 'Galilee';
    if (x < -2600 && z > -1200) return 'The coastal plain';
    if (x < -1900 && z > 1000) return 'The Negev';
    if (x < -1200 && z > -4000) return 'The coastal plain';
    return 'The hills of Judea';
  }

  /* ---------- the radar's ground bitmap ---------- */
  // The ground does not change while the radar turns and moves, so keep one bitmap of it around
  // the player and blit that. Repaint it only when the view drifts past its margin, the scale
  // changes, or new map tiles are still being made.
  let ground = null, groundVer = 0, lastKey = '', ownedHomes = 0;
  function paintGround(p, ppu, sx, sy, w, h, cx, cy, sizeKey) {
    const reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) / ppu;
    const half = reach * 1.5, dpr = Math.max(sx, sy), px = Math.max(32, Math.ceil(2 * half * ppu * dpr));
    if (!ground) {
      const canvas = document.createElement('canvas');
      ground = { canvas, g: canvas.getContext('2d'), cx: 0, cz: 0, half: 0, ppu: 0, key: '', missing: 0 };
    }
    const canvas = ground.canvas;
    if (canvas.width !== px || canvas.height !== px) { canvas.width = canvas.height = px; }
    const cg = ground.g, k = px / (2 * half);   // device pixels to a pace
    cg.setTransform(1, 0, 0, 1, 0, 0);
    cg.clearRect(0, 0, px, px);
    cg.setTransform(k, 0, 0, k, px / 2, px / 2);
    cg.translate(-p.x, -p.z);
    const missing = Carto.paint(cg, { x0: p.x - half, z0: p.z - half, x1: p.x + half, z1: p.z + half }, k, { left: 2 }, k);
    Object.assign(ground, { cx: p.x, cz: p.z, half, ppu, key: sizeKey, missing });
    groundVer++;
  }
  function radar(dt) {
    const s = sizeTo(mini);
    if (!s) return;
    const { g, w, h, sx, sy } = s;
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

    // where you are, and how many homes you own, checked now and then rather than every frame
    if ((clock += dt) > 0.4 || !spot) {
      clock = 0; spot = whereAt(p.x, p.z);
      ownedHomes = 0; for (const h of Homes.houses) if (Homes.mine(h.id)) ownedHomes++;
    }
    const sizeKey = w + 'x' + h + ':' + sx + 'x' + sy;
    const reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) / ppu;
    const drift = ground ? Math.hypot(p.x - ground.cx, p.z - ground.cz) : Infinity;
    if (!ground || ground.key !== sizeKey || ground.missing > 0 || Math.abs(ppu / ground.ppu - 1) > 0.04 || drift + reach * 1.02 > ground.half) {
      paintGround(p, ppu, sx, sy, w, h, cx, cy, sizeKey);
    }

    // draw only when something on the radar changed: the view, the ground, or a moving mark
    const dyn = [], offers = Quests.offers();
    for (const [x, z] of offers) dyn.push(x.toFixed(1), z.toFixed(1));
    for (const [x, z] of Quests.targets()) dyn.push(x.toFixed(1), z.toFixed(1));
    for (const at of Net.positions()) dyn.push(at.x.toFixed(1), at.z.toFixed(1));
    for (const f of Battle.list) if (f.state !== 'dead') { const q = f.model.root.position; dyn.push(q.x.toFixed(1), q.z.toFixed(1), f.engaged ? 1 : 0); }
    const story = Story.marker(); if (story) dyn.push(story[0], story[1]);
    if (Shop.hasMount && !Shop.mounted) dyn.push(Shop.horse.root.position.x.toFixed(1), Shop.horse.root.position.z.toFixed(1));
    for (const c of Camps.list) if (c.rest <= 0) dyn.push(c.x, c.z);
    for (const w of GPS.points) dyn.push(w.x.toFixed(1), w.z.toFixed(1));
    if (GPS.path.length) dyn.push(GPS.path.length, GPS.path[GPS.path.length - 1][0].toFixed(1), GPS.path[GPS.path.length - 1][1].toFixed(1));
    const pirate = Boats.pirate && !Boats.pirate.sinking ? Boats.pirate.x.toFixed(1) + ',' + Boats.pirate.z.toFixed(1) : '';
    const sig = [sizeKey, groundVer, northUp ? 1 : 0, p.x.toFixed(2), p.z.toFixed(2), player.model.root.rotation.y.toFixed(3), turn.toFixed(3), ppu.toFixed(3),
      spot, ownedHomes, typeof Visited !== 'undefined' ? Visited.version : 0, Boats.x.toFixed(1), Boats.z.toFixed(1), Boats.heading.toFixed(2), Boats.transit ? 1 : 0, Boats.aboard ? 1 : 0, pirate,
      offers.length, dyn.join(',')].join('|');
    if (sig === lastKey) return;
    lastKey = sig;

    g.save();
    g.fillStyle = '#e6d5b0'; g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium';
    g.translate(cx, cy); g.rotate(turn); g.scale(ppu, ppu); g.translate(-p.x, -p.z);
    g.drawImage(ground.canvas, ground.cx - ground.half, ground.cz - ground.half, ground.half * 2, ground.half * 2);
    g.restore();
    route(g, on, 4);
    townDots(g, on, ppu, true);

    const edge = 11;
    mapTurn = turn;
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
    g.fillText('N', snapX(cx + nx * k, sx), snapY(cy + ny * k + 0.5, sy));
    // where you are, on a little strip of parchment along the bottom edge
    g.fillStyle = 'rgba(239,227,201,.92)'; g.fillRect(0, h - 20, w, 20);
    g.strokeStyle = 'rgba(74,55,36,.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h - 20.5); g.lineTo(w, h - 20.5); g.stroke();
    g.fillStyle = '#3b2b1c'; g.font = '13px "EB Garamond", Georgia, serif';
    g.fillText(spot, snapX(cx, sx), snapY(h - 8.5, sy));
  }

  /* ---------- the great map ---------- */
  const REGIONS = [
    [-22000, -12000, 'MEDITERRANEAN SEA', 1], [-5200, -57000, 'BLACK SEA', 1], [64000, -45000, 'CASPIAN SEA', 1],
    [14500, 46000, 'RED SEA', 1], [-9500, 14200, 'Gulf of Suez', 1], [-2200, 14500, 'Gulf of Aqaba', 1],
    [70000, 20000, 'PERSIAN GULF', 1], [98000, 34000, 'Gulf of Oman', 1], [95000, 73000, 'ARABIAN SEA', 1], [52000, 96000, 'GULF OF ADEN', 1],
    [-9000, -35000, 'ANATOLIA', 0], [4000, -15000, 'LEVANT', 0], [-23000, 18000, 'EGYPT', 0], [-14000, 26000, 'UPPER EGYPT', 0], [-13000, 56000, 'NUBIA', 0], [-5000, 16200, 'SINAI', 0],
    [15500, 38500, 'THE HEJAZ', 0], [38000, 52000, 'ARABIA', 0], [46000, 86000, 'YEMEN', 0], [88000, 56000, 'OMAN', 0],
    [24000, -17000, 'SYRIA', 0], [34000, -11000, 'MESOPOTAMIA', 0], [40000, -2500, 'BABYLONIA', 0], [74000, -5000, 'PERSIA', 0], [95000, -15000, 'KHORASAN', 0],
    [32000, -37000, 'ARMENIA', 0], [42000, -52000, 'THE CAUCASUS', 0],
    [-1100, -4820, 'Carmel', 2], [700, -4750, 'Galilee', 2], [-300, 700, 'Judea', 2], [2300, 1800, 'Moab', 2], [-1800, 3000, 'The Negev', 2],
    [1180, 1645, 'Dead Sea', 2], [1600, -5105, 'Sea of Galilee', 2], [1900, -1500, 'JORDAN', 2], [10000, -11000, 'PALMYRA ROAD', 2],
  ];
  const LOCAL_LABELS = new Set(['Carmel', 'Galilee', 'Judea', 'Moab', 'The Negev', 'Dead Sea', 'Sea of Galilee', 'JORDAN', 'PALMYRA ROAD', 'BABYLONIA', 'Gulf of Suez', 'Gulf of Aqaba']);
  // mountains, deserts, rivers, lakes and islands, in a quieter letter than the great names of the lands
  const GEO_LABELS = [
    ['ZAGROS MOUNTAINS', 52000, -3500, 11.5, 'rgba(84,62,42,.82)', '', '1.4px', 0],
    ['ALBORZ MOUNTAINS', 72000, -21000, 11.5, 'rgba(84,62,42,.82)', '', '1.4px', 0],
    ['TAURUS MOUNTAINS', 13000, -30000, 11.5, 'rgba(84,62,42,.82)', '', '1.4px', 0],
    ['PONTIC MOUNTAINS', 9000, -44500, 10.5, 'rgba(84,62,42,.78)', '', '1.2px', 0],
    ['MOUNT ARARAT', 39000, -39000, 10.5, 'rgba(84,62,42,.86)', '', '1px', 0],
    ['HAJAR MOUNTAINS', 93000, 42000, 10.5, 'rgba(84,62,42,.78)', '', '1px', 0],
    ['KOPET DAG', 96000, -28000, 10.5, 'rgba(84,62,42,.82)', '', '1px', 0],
    ['HINDU KUSH', 106000, -23000, 11, 'rgba(84,62,42,.86)', '', '1px', 0, 'right'],
    ['SULAIMAN MOUNTAINS', 104000, -4000, 10.5, 'rgba(84,62,42,.8)', '', '1px', 0, 'right'],
    ['HEJAZ MOUNTAINS', 19500, 31500, 10.5, 'rgba(84,62,42,.74)', '', '1px', 2],
    ['MOUNT LEBANON', 2900, -12100, 10, 'rgba(84,62,42,.8)', '', '0.8px', 2],
    ['ETHIOPIAN HIGHLANDS', 16400, 103900, 11, 'rgba(84,62,42,.82)', '', '1.2px', 0],
    ['SYRIAN DESERT', 19000, -5500, 12.5, 'rgba(108,74,40,.8)', 'italic', '1.3px', 2],
    ["AN-NAFUD", 27100, 16400, 12, 'rgba(108,74,40,.8)', 'italic', '1.3px', 2],
    ["RUB' AL KHALI", 53200, 51400, 13.5, 'rgba(108,74,40,.8)', 'italic', '1.4px', 2],
    ['LIBYAN DESERT', -44300, 23900, 12, 'rgba(108,74,40,.72)', 'italic', '1.3px', 2],
    ['Nubian Desert', -14000, 53900, 11.5, 'rgba(108,74,40,.72)', 'italic', '1.1px', 2],
    ['CYPRUS', -8800, -16500, 11, 'rgba(72,52,33,.8)', 'italic', '0.8px', 2],
    ['CRETE', -44200, -17100, 11, 'rgba(72,52,33,.76)', 'italic', '0.8px', 2],
    ['Nile', -17000, 26000, 13, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Euphrates', 46000, 2000, 12, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Tigris', 43000, -15000, 12, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Jordan', 1500, -2500, 10.5, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Orontes', 5000, -14500, 10, 'rgba(38,84,112,.86)', 'italic', '', 1],
    ['Dead Sea', 1180, 1645, 10.5, 'rgba(38,84,112,.92)', 'italic', '', 2],
    ['Sea of Galilee', 1600, -5105, 10, 'rgba(38,84,112,.92)', 'italic', '', 2],
    ['Lake Van', 35000, -34000, 11, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Lake Urmia', 43500, -29500, 10.5, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Lake Assad', 12500, -19500, 9.5, 'rgba(38,84,112,.8)', 'italic', '', 1],
    ['Lake Nasser', -12500, 46500, 10, 'rgba(38,84,112,.9)', 'italic', '', 1],
    ['Horn of Africa', 55000, 104000, 10.5, 'rgba(108,74,40,.82)', 'italic', '0.9px', 1],
  ];
  const TOWN_NAMES = new Set(TOWNS.map(t => t.name));

  function neatline(g, on) {
    const [a0, b0] = on(ATLAS.x0, ATLAS.z0), [a1, b1] = on(ATLAS.x1, ATLAS.z1);
    g.save();
    g.strokeStyle = 'rgba(48, 42, 34, .58)'; g.lineWidth = 1.2; g.strokeRect(a0, b0, a1 - a0, b1 - b0);
    g.strokeStyle = 'rgba(48, 42, 34, .3)'; g.lineWidth = 1; g.strokeRect(a0 - 4, b0 - 4, a1 - a0 + 8, b1 - b0 + 8);
    g.restore();
  }

  function graticule(g, on, w, h, sx = 1, sy = 1) {
    if (typeof HYDRO === 'undefined' || !HYDRO.graticule) return;
    g.save();
    g.strokeStyle = 'rgba(68, 86, 96, .2)'; g.lineWidth = 1; g.setLineDash([4, 4]);
    // the Natural Earth lines end at the old map edge: carry each straight on until it leaves the atlas window
    const grow = seg => {
      if (seg.length < 2) return seg;
      const out = seg.slice();
      const extend = (a, b, front) => {
        let dx = a[0] - b[0], dz = a[1] - b[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        let x = a[0], z = a[1];
        for (let n = 0; n < 140 && x > ATLAS.x0 - 500 && x < ATLAS.x1 + 500 && z > ATLAS.z0 - 500 && z < ATLAS.z1 + 500; n++) { x += dx * 120; z += dz * 120; }
        const pts = [];
        for (let k = 1; k <= 4; k++) pts.push([a[0] + (x - a[0]) * k / 4, a[1] + (z - a[1]) * k / 4]);
        if (front) out.unshift(...pts.reverse()); else out.push(...pts);
      };
      extend(seg[seg.length - 1], seg[seg.length - 2], false);
      extend(seg[0], seg[1], true);
      return out;
    };
    const LONS = HYDRO.graticule.lon.map(l => ({ deg: l.deg, segs: l.segs.map(grow) }));
    const LATS = HYDRO.graticule.lat.map(l => ({ deg: l.deg, segs: l.segs.map(grow) }));
    const draw = segs => { for (const seg of segs) { g.beginPath(); let pen = false; for (const [x, z] of seg) { const [a, b] = on(x, z); if (a < -200 || a > w + 200 || b < -200 || b > h + 200) { pen = false; continue; } if (pen) g.lineTo(a, b); else { g.moveTo(a, b); pen = true; } } g.stroke(); } };
    const [leftA, topB] = on(ATLAS.x0, ATLAS.z0), [rightA, bottomB] = on(ATLAS.x1, ATLAS.z1);
    g.save(); g.beginPath(); g.rect(leftA, topB, rightA - leftA, bottomB - topB); g.clip();
    for (const l of LONS) draw(l.segs);
    for (const l of LATS) draw(l.segs);
    g.restore();
    g.setLineDash([]);
    g.font = '500 10px "EB Garamond", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    try { g.letterSpacing = '0.5px'; } catch (e) { /* older canvas */ }
    const label = (text, a, b) => {
      a = snapX(a, sx); b = snapY(b, sy);
      g.lineWidth = 2.6; g.strokeStyle = 'rgba(246,239,222,.78)'; g.strokeText(text, a, b);
      g.fillStyle = 'rgba(50,72,86,.76)'; g.fillText(text, a, b);
    };
    for (const l of LONS) {
      let hit = null;
      for (const seg of l.segs) {
        for (let i = 1; i < seg.length && hit === null; i++) {
          const [a1, b1] = on(seg[i - 1][0], seg[i - 1][1]), [a2, b2] = on(seg[i][0], seg[i][1]);
          if ((b1 - topB) * (b2 - topB) <= 0 && b1 !== b2) {
            const a = a1 + (a2 - a1) * (topB - b1) / (b2 - b1);
            if (a > leftA + 24 && a < rightA - 24) hit = a;
          }
        }
        if (hit !== null) break;
      }
      if (hit !== null) label(l.deg + '°E', hit, topB - 10);
    }
    for (const l of LATS) {
      let hit = null;
      for (const seg of l.segs) {
        for (let i = 1; i < seg.length && hit === null; i++) {
          const [a1, b1] = on(seg[i - 1][0], seg[i - 1][1]), [a2, b2] = on(seg[i][0], seg[i][1]);
          if ((a1 - rightA) * (a2 - rightA) <= 0 && a1 !== a2) {
            const b = b1 + (b2 - b1) * (rightA - a1) / (a2 - a1);
            if (b > topB + 26 && b < bottomB - 26) hit = b;
          }
        }
        if (hit !== null) break;
      }
      if (hit !== null) label(l.deg + '°N', Math.min(w - 14, rightA + 17), hit);
    }
    try { g.letterSpacing = '0px'; } catch (e) { /* ignore */ }
    g.restore();
  }

  function names(g, on, w, h, sx = 1, sy = 1) {
    const taken = [];
    const put = (text, x, z, size, colour = '#3b2b1c', halo = 'rgba(244,236,214,.88)', lift = 0, italic = '', spacing = '0px', align = 'center', dx = 0) => {
      let [a, b] = on(x, z);
      a = snapX(a + dx, sx);
      b = snapY(b + lift, sy);
      if (a < -180 || b < -30 || a > w + 180 || b > h + 30) return false;
      g.font = `${italic} 500 ${size}px "EB Garamond", "IM Fell English", Georgia, serif`;
      try { g.letterSpacing = spacing; } catch (e) { /* older canvas */ }
      const tw = g.measureText(text).width, half = tw / 2 + 5;
      const bx0 = align === 'right' ? a - tw - 5 : align === 'left' ? a - 5 : a - half;
      const bx1 = align === 'right' ? a + 5 : align === 'left' ? a + tw + 5 : a + half;
      const box = [bx0, b - size * 0.68, bx1, b + size * 0.68];
      if (taken.some(t => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) { try { g.letterSpacing = '0px'; } catch (e) { /* ignore */ } return false; }
      taken.push(box);
      g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
      const lw = Math.max(2.4, size * 0.22);
      g.lineWidth = lw; g.strokeStyle = halo; g.strokeText(text, a, b);
      g.fillStyle = colour; g.fillText(text, a, b);
      try { g.letterSpacing = '0px'; } catch (e) { /* ignore */ }
      return true;
    };
    const z = view.ppu;
    // at close range keep labels clear of the map's own point icons
    if (z > 0.068) {
      const r = z > 0.19 ? 13 : 11;
      for (const p of Carto.places()) { const [a, b] = on(p.x, p.z); taken.push([a - r, b - r, a + r, b + r]); }
      for (const [x, zz] of Quests.offers()) { const [a, b] = on(x, zz); taken.push([a - r, b - r - 9, a + r, b + r - 9]); }
    }
    // the great cities first, so they win a place against the smaller names
    if (z < 0.19) {
      const list = z < 0.018 ? MAJOR_NAMES.map(nm => nm === 'Jerusalem' ? { name: 'Jerusalem', x: JERUSALEM_AT[0], z: JERUSALEM_AT[1] } : TOWNS.find(t => t.name === nm)).filter(Boolean)
        : TOWNS.filter(t => t.great);
      for (const t of list) {
        const size = z < 0.018 ? 13.2 : z < 0.075 ? 17 : 16;
        const off = z < 0.018 ? ({ Amman: [42, 0, 'left'], Acre: [-2, 11, 'right'], Tarsus: [-6, 11, 'right'], Alexandria: [-14, 11, 'center'], Damascus: [0, 11, 'left'] })[t.name] : null;
        const lift = off ? off[1] : z < 0.018 ? (t.name === 'Jerusalem' ? 20 : 11) : 12;
        const align = off ? off[2] : '';
        put(t.name.toUpperCase(), t.x, t.z, size, '#2a1c11', 'rgba(249,242,224,.95)', lift, '', z < 0.018 ? '0.65px' : '1.2px', align, off ? off[0] : 0);
      }
    }
    // the seas and great lands next
    if (z < 0.12) for (const [x, y, t, kind] of REGIONS) {
      if (kind === 2 && z < 0.11) continue;
      if (z < 0.018 && (kind === 2 || LOCAL_LABELS.has(t))) continue;
      const sea = kind === 1;
      const upper = t === t.toUpperCase();
      const size = z < 0.018 ? (sea ? 14 : 13.5) : 17.5;
      put(t, x, y, size, sea ? 'rgba(37,72,99,.92)' : 'rgba(72,52,33,.84)', sea ? 'rgba(242,237,221,.58)' : 'rgba(246,239,220,.66)', 0, sea ? 'italic' : '', upper ? (z < 0.018 ? (sea ? '1.5px' : '2.1px') : '2.6px') : '0.6px');
    }
    // mountains, deserts, rivers, lakes and islands: the whole map carries the great ones,
    // the middle views carry the local ones, the closest views let the town names take over
    for (const [t, x, y, size, colour, italic, spacing, local, align] of GEO_LABELS) {
      // 0 = whole map only, 1 = middle views only, 2 = both whole map and middle views
      if (z < 0.018) { if (local === 1) continue; }
      else if (z < 0.12) { if (local === 0) continue; }
      else continue;
      put(t, x, y, z < 0.018 ? size : size + 2, colour, 'rgba(246,239,220,.6)', 0, italic, spacing, align);
    }
    // every ordinary town, and the small shrines and villages when close enough to read them
    for (const t of TOWNS) {
      if (t.great) continue;
      if (t.small) {
        if (z >= 0.068) put(t.name, t.x, t.z, 11, '#4a3725', 'rgba(246,239,220,.86)', 10, 'italic');
      } else if (z >= 0.027) put(t.name, t.x, t.z, z < 0.055 ? 12 : 13, '#3b2b1c', 'rgba(246,239,220,.9)', 11);
    }
    // the landmarks: harbours and shipyards at close range, great buildings from farther out
    for (const l of LANDMARKS) {
      if (TOWN_NAMES.has(l.name)) continue;
      const port = / harbour$| shipyard$/.test(l.name);
      const show = port ? z > 0.12 : (z > 0.085 || (l.r >= 24 && z > 0.045));
      if (show) put(l.name, l.at[0], l.at[1], z > 0.21 ? 14 : 12, '#42301e', 'rgba(246,239,220,.86)', z > 0.068 ? -19 : -12, port ? '' : 'italic');
    }
    if (z > 0.19) for (const s of STREETS) if (s.name) put(s.name, (s.from[0] + s.to[0]) / 2, (s.from[1] + s.to[1]) / 2, 12, '#5a4426', 'rgba(246,239,220,.86)', 0, 'italic');
  }

  function overview() {   // the whole atlas sheet, fitted beside the side panel (or centred when it is hidden)
    const w = full.clientWidth || innerWidth, h = full.clientHeight || innerHeight;
    const r = side.getBoundingClientRect(), left = r.width > 0 ? Math.max(0, r.right + 10) : 0;
    const usable = Math.max(240, w - left), pad = 34;
    const ppu = Math.min((usable - pad * 2) / (ATLAS.x1 - ATLAS.x0), (h - pad * 2) / (ATLAS.z1 - ATLAS.z0));
    const mx = (ATLAS.x0 + ATLAS.x1) / 2, mz = (ATLAS.z0 + ATLAS.z1) / 2;
    return { x: mx + (w / 2 - (left + usable / 2)) / ppu, z: mz, ppu };
  }
  function open() {
    Object.assign(view, overview());
    goal = null;
    refreshTowns();
  }
  function great(dt) {
    const s = sizeTo(full);
    if (!s) return;
    if (townVer !== (typeof Visited !== 'undefined' ? Visited.version : 0)) refreshTowns();
    const { g, w, h, sx, sy } = s;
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
    view.x = clamp(view.x, ATLAS.x0, ATLAS.x1); view.z = clamp(view.z, ATLAS.z0, ATLAS.z1);
    const on = (x, z) => [w / 2 + (x - view.x) * view.ppu, h / 2 + (z - view.z) * view.ppu];
    g.save();
    g.translate(w / 2, h / 2); g.scale(view.ppu, view.ppu); g.translate(-view.x, -view.z);
    Carto.paint(g, { x0: view.x - w / 2 / view.ppu, z0: view.z - h / 2 / view.ppu, x1: view.x + w / 2 / view.ppu, z1: view.z + h / 2 / view.ppu }, view.ppu, { left: goal ? 2 : 5 }, view.ppu * sx);
    g.restore();
    route(g, on, 5);
    neatline(g, on);
    graticule(g, on, w, h, sx, sy);
    townDots(g, on, view.ppu, view.ppu > 0.07);
    names(g, on, w, h, sx, sy);
    const size = view.ppu > 0.19 ? 11 : 9;
    mapTurn = 0;
    marks((x, z, keep, draw) => { const [a, b] = on(x, z); if (a > -20 && b > -20 && a < w + 20 && b < h + 30) draw(g, a, b); }, size, view.ppu > 0.07, view.ppu >= 0.012);
    const p = player.model.root.position;
    arrow(g, ...on(p.x, p.z), 12, Math.PI - player.model.root.rotation.y);
    // a measure of distance, drawn as an old map's rule on a slip of parchment
    const unit = [500, 1000, 2000, 5000, 10000, 20000, 50000].find(u => u * view.ppu > 70) || 50000;
    const [scaleL, scaleB] = on(ATLAS.x0, ATLAS.z1);
    const bx = Math.max(12, Math.min(w - 150, scaleL + 10)), by = Math.min(h - 34, Math.max(8, scaleB + 4)), bw = unit * view.ppu + 18, bh = 27;
    g.fillStyle = 'rgba(242,230,204,.92)'; g.fillRect(bx, by, bw, bh);
    g.strokeStyle = 'rgba(74,55,36,.85)'; g.lineWidth = 1.4; g.strokeRect(bx, by, bw, bh);
    g.beginPath(); g.moveTo(bx + 9, by + 18.5); g.lineTo(bx + 9 + unit * view.ppu, by + 18.5);
    for (let k = 0; k <= 4; k++) { const tx = bx + 9 + unit * view.ppu * k / 4; g.moveTo(tx, by + 15); g.lineTo(tx, by + (k % 2 ? 19.5 : 22)); }
    g.strokeStyle = '#3b2b1c'; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = '#3b2b1c'; g.font = '12px "EB Garamond", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(unit + ' paces', snapX(bx + 9 + unit * view.ppu / 2, sx), snapY(by + 7.5, sy));
    // a small compass rose in the corner
    const [compR, compT] = on(ATLAS.x1, ATLAS.z0);
    const nx = Math.min(w - 26, compR + 26), ny = Math.min(h - 28, Math.max(26, compT + 2)), nr = 17;
    g.save(); g.translate(nx, ny);
    g.fillStyle = 'rgba(242,230,204,.93)'; g.beginPath(); g.arc(0, 0, nr + 4, 0, 7); g.fill();
    g.strokeStyle = 'rgba(74,55,36,.85)'; g.lineWidth = 1.3; g.stroke();
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, len = k % 2 ? nr * 0.52 : nr, wd = k % 2 ? 2.2 : 3.2;
      g.save(); g.rotate(a);
      g.fillStyle = k === 4 ? '#8a3a2a' : k === 0 ? '#33261a' : 'rgba(74,55,36,.68)';
      g.beginPath(); g.moveTo(0, -len); g.lineTo(wd, 0); g.lineTo(0, 3); g.lineTo(-wd, 0); g.closePath(); g.fill();
      g.restore();
    }
    g.fillStyle = '#33261a'; g.font = '600 11px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', 0, snapY(-nr - 8.5, sy));
    g.restore();
  }

  function zoomBy(factor, sx, sy) {   // keeping the place under the pointer where it is
    goal = null;
    const r = full.getBoundingClientRect(), dx = (sx ?? r.width / 2) - r.width / 2, dy = (sy ?? r.height / 2) - r.height / 2;
    const ppu = clamp(view.ppu * factor, 0.0035, 5);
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
  const SPOTS = [['The Middle East'], ['You'], ['Jerusalem', -45, -55, 0.32], ['Around the city', 0, 0, 0.11], ['The Levant', 300, -3500, 0.045],
    ['Jaffa', -2071, -1420, 0.25], ['Acre', -638, -5795, 0.25], ['Galilee', 700, -4700, 0.08], ['Dead Sea', 1180, 1645, 0.07], ['Cairo', -17174, 8740, 0.22], ['Alexandria', -22995, 2845, 0.24], ['Sinai', -5436, 16145, 0.08],
    ['Jordan', 2000, 1000, 0.03], ['Syria', 6000, -6000, 0.03], ['Iraq', 42000, -4000, 0.03], ['Amman', 3029, -905, 0.24], ['Petra', 908, 7195, 0.24], ['Damascus', 4588, -8705, 0.24], ['Aleppo', 8355, -22155, 0.24], ['Palmyra', 13162, -13905, 0.24], ['Baghdad', 39532, -7705, 0.24], ['Babylon', 39792, -3855, 0.25],
    ['Nile and Upper Egypt', -15000, 25000, 0.025], ['Aswan', -10009, 38269, 0.24], ['Luxor', -11118, 30448, 0.24], ['The Red Sea', 9000, 36000, 0.03], ['Yanbu', 12209, 38395, 0.24], ['Jeddah', 17059, 51395, 0.24], ['Mecca', 19917, 51745, 0.24], ['Taif', 22472, 52445, 0.24], ['El Arish portage', -6200, 3078, 0.3], ['Ayla portage', -1124, 11195, 0.3],
    ['The Persian Gulf', 72000, 16000, 0.03], ['Basra', 54471, 6295, 0.24], ['Anatolia', -6000, -29000, 0.025], ['Antalya', -19574, -25655, 0.24], ['Konya', -11910, -30505, 0.24], ['Alanya', -14013, -23984, 0.24], ['Tarsus', -1431, -25755, 0.24], ['Kayseri', 1081, -34805, 0.24], ['Cyprus', -9000, -16000, 0.07], ['Nicosia', -8099, -17005, 0.24], ['Famagusta', -5588, -16755, 0.24],
    ['The Black Sea', 10000, -48000, 0.025], ['The Caspian Sea', 72000, -45000, 0.025], ['Crete', -22000, -35000, 0.03], ['Arabia', 35000, 45000, 0.02], ['Yemen and Aden', 35000, 75000, 0.02], ['Oman and Hormuz', 85000, 45000, 0.02], ['Persia', 70000, -5000, 0.02], ['Nubia', -12000, 60000, 0.025], ['Aegean and Greece', -45000, -35000, 0.025], ['The Caucasus', 50000, -55000, 0.03]];
  const KINDS = [['smith', 'Swordsmith'], ['armourer', 'Armourer'], ['stable', 'Horses'], ['food', 'Food'], ['clothes', 'Cloth and boots'], ['harbour', 'Harbour'], ['portage', 'Ship portage'], ['church', 'Church'], ['mosque', 'Mosque'], ['synagogue', 'Synagogue'], ['home', 'Your home'], ['camp', 'Bandit camp']];
  const seen = {};
  function find(kind) {   // the nearest of a kind, and the next nearest each time you press again
    const p = player.model.root.position;
    const all = kind === 'home' ? Homes.houses.filter(h => Homes.mine(h.id)) : kind === 'camp' ? Camps.list.filter(c => c.rest <= 0) : Carto.places().filter(o => o.kind === kind);
    if (!all.length) return say(kind === 'home' ? 'You do not own a house yet.' : 'None found.', 1.4);
    all.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    const i = seen[kind] = ((seen[kind] ?? -1) + 1) % all.length;
    fly(all[i].x, all[i].z, 0.3);
  }
  const make = (tag, text, parent, act) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    parent.append(el);
    if (act) { el.type = 'button'; el.onclick = () => { el.blur(); act(); }; }
    return el;
  };
  // the towns and cities you have entered, with the count out of all the towns in the game
  const townHead = make('b', 'Towns visited', side);
  const townCount = make('span', '', townHead); townCount.className = 'townCount';
  const townKey = make('div', '', side); townKey.className = 'townKey';
  for (const [kind, words] of [['vis', 'Visited'], ['not', 'Not yet visited']]) {
    const k = make('span', '', townKey), dot = make('i', '', k);
    dot.className = 'kDot ' + kind; k.append(document.createTextNode(words));
  }
  const townList = make('div', '', side); townList.className = 'townList'; townList.id = 'townList';
  let townVer = -1;
  function refreshTowns() {
    const total = typeof Visited !== 'undefined' ? Visited.total : 0;
    const list = typeof Visited !== 'undefined' ? Visited.towns() : [];
    townCount.textContent = `${list.length} / ${total}`;
    townList.textContent = '';
    if (!list.length) { const none = make('span', 'None yet.', townList); none.className = 'townNone'; }
    for (const t of list) {
      const b = make('button', '', townList), dot = make('i', '', b);
      b.type = 'button'; dot.className = 'kDot vis';
      b.append(document.createTextNode(t.name));
      b.onclick = () => { b.blur(); fly(t.x, t.z, t.name === 'Jerusalem' ? 0.32 : 0.24); };
    }
    townVer = typeof Visited !== 'undefined' ? Visited.version : 0;
  }
  refreshTowns();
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
    if (l) { fly(l.at[0], l.at[1], l.r > 60 ? 0.18 : 0.3); search.value = ''; search.blur(); } else say('No place with that name.', 1.2);
  });
  make('b', 'Jump to', side);
  const jumps = make('div', '', side);
  for (const [name, x, z, ppu] of SPOTS) make('button', name, jumps, () => { if (name === 'The Middle East') { const v = overview(); return fly(v.x, v.z, v.ppu); } if (name !== 'You') return fly(x, z, ppu); const p = player.model.root.position; fly(p.x, p.z, 0.28); });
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
    if (e.button === 0 && running && !Homes.inside && !Boats.cabin && !Quests.talking && !(typeof Storms !== 'undefined' && Storms.radarDead)) { mapOpen = 1; }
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

  // the minimap goes dead in a storm: torn static and a crossed-out cover, until the storm passes
  function deadRadar() {
    const s = sizeTo(mini); if (!s) return;
    const { g, w, h, sx, sy } = s;
    const sand = typeof Storms !== 'undefined' && (Storms.kind === 'sand' || (!Storms.kind && Storms.sand));
    let seed = ((Math.floor(performance.now() / 55) * 16807 + 12345) >>> 0) || 1;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    g.save();
    g.fillStyle = sand ? '#8e6b3d' : '#2c353d'; g.fillRect(0, 0, w, h);
    // torn bands of the old map and static
    for (let i = 0; i < 55; i++) {
      const yy = rnd() * h, hh = 2 + rnd() * h * 0.09, xx = rnd() * w * 0.9 - w * 0.2, ww = w * (0.15 + rnd() * 0.85), k = rnd();
      g.fillStyle = sand
        ? `rgba(${180 + k * 60 | 0},${135 + k * 45 | 0},${75 + k * 30 | 0},${0.18 + rnd() * 0.35})`
        : `rgba(${70 + k * 110 | 0},${85 + k * 110 | 0},${100 + k * 110 | 0},${0.18 + rnd() * 0.35})`;
      g.fillRect(xx, yy, ww, hh);
    }
    for (let i = 0; i < 240; i++) {
      g.fillStyle = sand ? `rgba(60,40,18,${0.15 + rnd() * 0.35})` : `rgba(10,14,18,${0.15 + rnd() * 0.4})`;
      g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 9, 1.5 + rnd() * 2.5);
    }
    for (let i = 0; i < 5; i++) {
      g.fillStyle = sand ? 'rgba(232,196,132,.30)' : 'rgba(194,214,234,.22)';
      g.fillRect(0, rnd() * (h - 22), w, 1 + rnd() * 3);
    }
    g.strokeStyle = sand ? 'rgba(250,222,170,.55)' : 'rgba(205,225,245,.5)'; g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      let xx = rnd() * w, yy = rnd() * (h - 20);
      g.moveTo(xx, yy);
      for (let k = 0; k < 6; k++) { xx += (rnd() - 0.5) * w * 0.45; yy += (rnd() - 0.5) * h * 0.25; g.lineTo(xx, yy); }
      g.stroke();
    }
    const wash = g.createLinearGradient(0, 0, w, h);
    if (sand) { wash.addColorStop(0, 'rgba(110,72,30,.55)'); wash.addColorStop(1, 'rgba(196,150,84,.42)'); }
    else { wash.addColorStop(0, 'rgba(8,12,18,.62)'); wash.addColorStop(1, 'rgba(58,72,86,.5)'); }
    g.fillStyle = wash; g.fillRect(0, 0, w, h);
    // a big cross over the dead screen
    g.strokeStyle = sand ? 'rgba(92,54,22,.85)' : 'rgba(232,240,250,.85)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w * 0.18, h * 0.2); g.lineTo(w * 0.82, h * 0.62); g.moveTo(w * 0.82, h * 0.2); g.lineTo(w * 0.18, h * 0.62); g.stroke();
    g.fillStyle = sand ? 'rgba(58,38,18,.92)' : 'rgba(12,16,22,.92)'; g.fillRect(0, h - 21, w, 21);
    g.strokeStyle = sand ? 'rgba(244,214,160,.6)' : 'rgba(190,210,232,.55)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, h - 21.5); g.lineTo(w, h - 21.5); g.stroke();
    g.fillStyle = sand ? '#f3dfbb' : '#d9e6f2';
    g.font = '600 ' + Math.max(10, Math.round(w * 0.06)) + 'px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(sand ? 'NO MAP  ·  SAND STORM' : 'NO MAP  ·  STORM', snapX(w / 2, sx), snapY(h - 10.5, sy));
    g.restore();
  }

  function draw() {
    const now = performance.now(), dt = Math.min(0.1, (now - then) / 1000);
    then = now;
    if (!mapOpen) { drag = null; fingers.clear(); }
    full.style.display = mapOpen ? 'block' : 'none';
    document.body.classList.toggle('mapping', !!mapOpen);
    side.style.display = mapOpen ? 'block' : 'none';
    $('mapBar').style.display = mapOpen ? 'flex' : 'none';
    if (mapOpen && !wasOpen) open();
    wasOpen = !!mapOpen;
    $('msg').style.visibility = mapOpen ? 'hidden' : 'visible';
    const under = Homes.inside || Boats.cabin;   // indoors or below deck the radar has nothing to show
    const dead = typeof Storms !== 'undefined' && Storms.radarDead;
    mini.style.visibility = mapOpen || under ? 'hidden' : 'visible';
    mini.classList.toggle('dead', dead && !under);
    if (mapOpen) great(dt);
    else if (!under) { if (dead) { lastKey = ''; deadRadar(); } else radar(dt); }
  }
  return { draw, open, fly, zoomBy, zoomRadar, view, get near() { return near; } };
})();
const drawMaps = () => Radar.draw();
