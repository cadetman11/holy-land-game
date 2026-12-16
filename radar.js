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
    g.fillStyle = colour; g.strokeStyle = '#f3e6ca'; g.lineWidth = r / 3;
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

  // town dots: a plain atlas mark instead of a game icon when the map is pulled back
  const MAJOR_NAMES = ['Jerusalem', 'Cairo', 'Alexandria', 'Damascus', 'Aleppo', 'Baghdad', 'Basra', 'Mecca', 'Amman', 'Konya', 'Tarsus', 'Acre'];
  const MAJOR_SET = new Set(MAJOR_NAMES);
  const JERUSALEM_AT = [-45, -55];
  function townDots(g, on, ppu, close) {
    const W = g.canvas.clientWidth || g.canvas.width, H = g.canvas.clientHeight || g.canvas.height;
    const mark = (x, z, big, major) => {
      const [a, b] = on(x, z);
      if (a < -12 || b < -12 || a > W + 12 || b > H + 12) return;
      if (major) {
        const r = close ? 3.2 : ppu < 0.15 ? 3.5 : 2.9;
        g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(a, b, r + 1.5, 0, 7); g.fill();
        g.fillStyle = '#7d2a1c'; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill();
        g.strokeStyle = '#3c1c14'; g.lineWidth = 0.75; g.stroke();
      } else if (big) {
        const r = close ? 2.8 : 2.1;
        g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(a, b, r + 1.1, 0, 7); g.fill();
        g.fillStyle = '#5a2a1b'; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill();
      } else {
        const r = close ? 1.9 : 1.35;
        if (close) { g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(a, b, r + 0.9, 0, 7); g.fill(); }
        g.fillStyle = close ? '#4b3523' : 'rgba(70,48,30,.72)';
        g.beginPath(); g.arc(a, b, r, 0, 7); g.fill();
      }
    };
    for (const t of TOWNS) {
      if (t.small && !close) continue;
      const major = MAJOR_SET.has(t.name);
      if (ppu < 0.15 && !close) mark(t.x, t.z, t.great, major);
      else mark(t.x, t.z, t.great && (close || ppu > 0.16), major);
    }
    mark(JERUSALEM_AT[0], JERUSALEM_AT[1], true, true);
  }

  // everything that moves or changes, for either map; `put(x, z, keep, draw)` places it
  function marks(put, size, close) {
    if (close) for (const p of Carto.places()) put(p.x, p.z, false, (g, x, y) => Carto.icon(g, p.kind, x, y, size));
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
      if (!Boats.aboard && !Boats.boarding) put(Boats.x, Boats.z, false, (g, x, y) => Carto.icon(g, 'boat', x, y, size * 1.1));
    }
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
      if (Terrain.nileDist(x, z) < 90) return 'The Nile';
      if (x > 9300 && z > 2600) return z > 4300 ? 'The Arabian Sea' : 'Gulf of Oman';
      if (x > 7600 && z > 450) return x < 9350 ? 'The Persian Gulf' : 'Gulf of Oman';
      if (x > 6200 && z > 6800) return 'The Arabian Sea';
      if (x > 2000 && z > 6950) return x > 6500 ? 'The Arabian Sea' : 'The Gulf of Aden';
      if (x > -2550 && x < 5350 && z < -7100) return 'The Black Sea';
      if (x > 6300 && x < 9400 && z < -3400) return 'The Caspian Sea';
      if (x > -8200 && x < -3780 && z < -5000) return 'The Aegean Sea';
      if (x > -4500 && x < -250 && z < -3950) return 'The Sea off Anatolia';
      if (z > 3450) return 'The Red Sea';
      if (x < -2600) return 'Gulf of Suez';
      if (x > -2450) return 'Gulf of Aqaba';
      return 'The Red Sea';
    }
    if (SEA.cyprus(x, z) > -8) return 'Cyprus';
    if (SEA.crete(x, z) > -8) return 'Crete';
    if (SEA.islets(x, z) > -8) return 'The Aegean isles';
    if (x < -4300 && z < -4500) return 'Europe';
    if (z < -6500) {
      if (x < 4900 && z > -7700) return 'Anatolia';   // south of the Black Sea
      if (x < 4900) return 'The northern shore';
      if (x < 6800) return 'The Caucasus';
      return x < 8000 ? 'Armenia' : 'Persia';
    }
    if (z < -3900) return x > 6300 ? 'Persia' : x > 4700 ? 'Armenia' : 'Anatolia';
    if (x < -1850 && z > 1150) {
      if (z > 5900) return x < -2700 ? 'Nubia' : 'The Hejaz';
      if (x > -2600 && x < -1650 && z < 3700) return 'Sinai';
      if (z > 4150 && x < -2600) return 'Upper Egypt';
      if (z > 3500 && x > -1900) return 'The Hejaz';
      if (z > 3000 && x > -2600) return 'The Hejaz';
      return 'Egypt';
    }
    if (x > 4300 && z < 620 && Terrain.riverDist(x, z) < 48) return (x > 6650 && z > -1750) || (x > 6300 && z < -2750) ? 'The Tigris' : 'The Euphrates';
    if (x > 4300 && z < 2000) return z < -3300 ? 'Armenia' : z < -900 ? 'Upper Mesopotamia' : (x > 6800 ? 'Persia' : 'Iraq');
    if (x > 6900 && z < 2400) return 'Persia';
    if (z > 2400) {
      if (z > 6200) return x < 4700 ? 'Yemen' : 'Arabia';
      if (x > 8600) return 'Oman';
      if (x > 7550 && z < 3700) return 'The Gulf coast';
      if (x > 6900) return 'Persia';
      if (x < 350 && z > 3300 && z < 5900) return 'The Hejaz';
      return 'Arabia';
    }
    if (x > -1900 && x < -1400 && z > 2000 && z < 3000) return 'The Aqaba road';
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
    // where you are, on a little strip of parchment along the bottom edge
    if ((clock += dt) > 0.4 || !spot) { clock = 0; spot = whereAt(p.x, p.z); }
    g.fillStyle = 'rgba(239,227,201,.92)'; g.fillRect(0, h - 20, w, 20);
    g.strokeStyle = 'rgba(74,55,36,.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h - 20.5); g.lineTo(w, h - 20.5); g.stroke();
    g.fillStyle = '#3b2b1c'; g.font = '13px "EB Garamond", Georgia, serif';
    g.fillText(spot, cx, h - 8.5);
  }

  /* ---------- the great map ---------- */
  const REGIONS = [
    [-4300, -3050, 'MEDITERRANEAN SEA', 1], [1400, -8350, 'BLACK SEA', 1], [8050, -5900, 'CASPIAN SEA', 1],
    [-100, 6200, 'RED SEA', 1], [-2800, 3000, 'Gulf of Suez', 1], [-1960, 2450, 'Gulf of Aqaba', 1],
    [8450, 1300, 'PERSIAN GULF', 1], [10600, 3800, 'Gulf of Oman', 1], [10600, 6900, 'ARABIAN SEA', 1], [4450, 7800, 'GULF OF ADEN', 1],
    [-250, -6950, 'ANATOLIA', 0], [-450, -1900, 'LEVANT', 0], [-5700, 3600, 'EGYPT', 0], [-4900, 6050, 'UPPER EGYPT', 0], [-4860, 8040, 'NUBIA', 0], [-2550, 2600, 'SINAI', 0],
    [150, 4300, 'THE HEJAZ', 0], [2100, 5650, 'ARABIA', 0], [3150, 6850, 'YEMEN', 0], [9350, 4850, 'OMAN', 0],
    [3350, -1400, 'SYRIA', 0], [5800, -2500, 'MESOPOTAMIA', 0], [6650, -520, 'BABYLONIA', 0], [9750, -500, 'PERSIA', 0], [11100, -2600, 'KHORASAN', 0],
    [4800, -5100, 'ARMENIA', 0], [5600, -8050, 'THE CAUCASUS', 0],
    [-1640, -1220, 'Carmel', 2], [-300, -1250, 'Galilee', 2], [-450, 700, 'Judea', 2], [1250, -200, 'Moab', 2], [-700, 1800, 'The Negev', 2],
    [800, 800, 'Dead Sea', 2], [725, -1450, 'Sea of Galilee', 2], [1750, 300, 'JORDAN', 2], [1500, 1650, 'PALMYRA ROAD', 2],
  ];
  const LOCAL_LABELS = new Set(['Carmel', 'Galilee', 'Judea', 'Moab', 'The Negev', 'Dead Sea', 'Sea of Galilee', 'JORDAN', 'PALMYRA ROAD', 'BABYLONIA', 'Gulf of Suez', 'Gulf of Aqaba']);
  // mountains, deserts, rivers, lakes and islands, in a quieter letter than the great names of the lands
  const GEO_LABELS = [
    ['ZAGROS MOUNTAINS', 11000, 1800, 11.5, 'rgba(84,62,42,.82)', '', '1.4px', 0],
    ['ALBORZ MOUNTAINS', 7800, -3200, 11.5, 'rgba(84,62,42,.82)', '', '1.4px', 0],
    ['TAURUS MOUNTAINS', 180, -5360, 11.5, 'rgba(84,62,42,.82)', '', '1.4px', 0],
    ['PONTIC MOUNTAINS', 3200, -7000, 10.5, 'rgba(84,62,42,.78)', '', '1.2px', 0],
    ['MOUNT ARARAT', 6250, -6550, 10.5, 'rgba(84,62,42,.86)', '', '1px', 0],
    ['HAJAR MOUNTAINS', 10100, 4350, 10.5, 'rgba(84,62,42,.78)', '', '1px', 0],
    ['KOPET DAG', 9560, -3900, 10.5, 'rgba(84,62,42,.82)', '', '1px', 0],
    ['HINDU KUSH', 13100, -3780, 11, 'rgba(84,62,42,.86)', '', '1px', 0, 'right'],
    ['SULAIMAN MOUNTAINS', 12800, -1600, 10.5, 'rgba(84,62,42,.8)', '', '1px', 0, 'right'],
    ['HEJAZ MOUNTAINS', -620, 3560, 10.5, 'rgba(84,62,42,.74)', '', '1px', 2],
    ['MOUNT LEBANON', 300, -2900, 10, 'rgba(84,62,42,.8)', '', '0.8px', 2],
    ['ETHIOPIAN HIGHLANDS', -500, 8100, 11, 'rgba(84,62,42,.82)', '', '1.2px', 0],
    ['SYRIAN DESERT', 3800, 200, 12.5, 'rgba(108,74,40,.8)', 'italic', '1.3px', 2],
    ["AN-NAFUD", 1050, 3400, 12, 'rgba(108,74,40,.8)', 'italic', '1.3px', 2],
    ["RUB' AL KHALI", 3500, 6100, 13.5, 'rgba(108,74,40,.8)', 'italic', '1.4px', 2],
    ['LIBYAN DESERT', -4900, 5200, 12, 'rgba(108,74,40,.72)', 'italic', '1.3px', 2],
    ['Nubian Desert', -2500, 7600, 11.5, 'rgba(108,74,40,.72)', 'italic', '1.1px', 2],
    ['CYPRUS', -2560, -4080, 11, 'rgba(72,52,33,.8)', 'italic', '0.8px', 2],
    ['CRETE', -5660, -4340, 11, 'rgba(72,52,33,.76)', 'italic', '0.8px', 2],
    ['Nile', -3640, 3900, 13, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Euphrates', 5535, -1830, 12, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Tigris', 5820, -3130, 12, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Jordan', 750, -850, 10.5, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Orontes', 3360, -2980, 10, 'rgba(38,84,112,.86)', 'italic', '', 1],
    ['Dead Sea', 900, 1000, 10.5, 'rgba(38,84,112,.92)', 'italic', '', 2],
    ['Sea of Galilee', 725, -1450, 10, 'rgba(38,84,112,.92)', 'italic', '', 2],
    ['Lake Van', 6000, -5850, 11, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Lake Urmia', 6650, -4800, 10.5, 'rgba(38,84,112,.9)', 'italic', '', 2],
    ['Lake Assad', 3920, -3450, 9.5, 'rgba(38,84,112,.8)', 'italic', '', 1],
    ['Lake Nasser', -3500, 6920, 10, 'rgba(38,84,112,.9)', 'italic', '', 1],
    ['Horn of Africa', 5900, 8390, 10.5, 'rgba(108,74,40,.82)', 'italic', '0.9px', 1],
  ];
  const TOWN_NAMES = new Set(TOWNS.map(t => t.name));

  function neatline(g, on) {
    const [a0, b0] = on(ATLAS.x0, ATLAS.z0), [a1, b1] = on(ATLAS.x1, ATLAS.z1);
    g.save();
    g.strokeStyle = 'rgba(48, 42, 34, .58)'; g.lineWidth = 1.2; g.strokeRect(a0, b0, a1 - a0, b1 - b0);
    g.strokeStyle = 'rgba(48, 42, 34, .3)'; g.lineWidth = 1; g.strokeRect(a0 - 4, b0 - 4, a1 - a0 + 8, b1 - b0 + 8);
    g.restore();
  }

  function graticule(g, on, w, h) {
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

  function names(g, on, w, h) {
    const taken = [];
    const put = (text, x, z, size, colour = '#3b2b1c', halo = 'rgba(244,236,214,.88)', lift = 0, italic = '', spacing = '0px', align = 'center') => {
      let [a, b] = on(x, z);
      b += lift;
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
    if (z > 0.55) {
      const r = z > 1.5 ? 13 : 11;
      for (const p of Carto.places()) { const [a, b] = on(p.x, p.z); taken.push([a - r, b - r, a + r, b + r]); }
      for (const [x, zz] of Quests.offers()) { const [a, b] = on(x, zz); taken.push([a - r, b - r - 9, a + r, b + r - 9]); }
    }
    // the seas and great lands first; on the whole map only the great names
    if (z < 0.85) for (const [x, y, t, kind] of REGIONS) {
      if (kind === 2 && z < 0.78) continue;
      if (z < 0.15 && (kind === 2 || LOCAL_LABELS.has(t))) continue;
      const sea = kind === 1;
      const upper = t === t.toUpperCase();
      const size = z < 0.15 ? (sea ? 14 : 13.5) : 17.5;
      put(t, x, y, size, sea ? 'rgba(37,72,99,.92)' : 'rgba(72,52,33,.84)', sea ? 'rgba(242,237,221,.58)' : 'rgba(246,239,220,.66)', 0, sea ? 'italic' : '', upper ? (z < 0.15 ? (sea ? '1.5px' : '2.1px') : '2.6px') : '0.6px');
    }
    // the great cities next, so they win a place against the smaller names
    if (z < 1.5) {
      const list = z < 0.15 ? MAJOR_NAMES.map(nm => nm === 'Jerusalem' ? { name: 'Jerusalem', x: JERUSALEM_AT[0], z: JERUSALEM_AT[1] } : TOWNS.find(t => t.name === nm)).filter(Boolean)
        : TOWNS.filter(t => t.great);
      for (const t of list) {
        const size = z < 0.15 ? 13.2 : z < 0.6 ? 17 : 16;
        const lift = z < 0.15 ? (t.name === 'Jerusalem' ? 19 : 11) : 12;
        put(t.name.toUpperCase(), t.x, t.z, size, '#2a1c11', 'rgba(249,242,224,.95)', lift, '', z < 0.15 ? '0.65px' : '1.2px');
      }
    }
    // mountains, deserts, rivers, lakes and islands: the whole map carries the great ones,
    // the middle views carry the local ones, the closest views let the town names take over
    for (const [t, x, y, size, colour, italic, spacing, local, align] of GEO_LABELS) {
      // 0 = whole map only, 1 = middle views only, 2 = both whole map and middle views
      if (z < 0.15) { if (local === 1) continue; }
      else if (z < 0.95) { if (local === 0) continue; }
      else continue;
      put(t, x, y, z < 0.15 ? size : size + 2, colour, 'rgba(246,239,220,.6)', 0, italic, spacing, align);
    }
    // every ordinary town, and the small shrines and villages when close enough to read them
    for (const t of TOWNS) {
      if (t.great) continue;
      if (t.small) {
        if (z >= 0.55) put(t.name, t.x, t.z, 11, '#4a3725', 'rgba(246,239,220,.86)', 10, 'italic');
      } else if (z >= 0.22) put(t.name, t.x, t.z, z < 0.45 ? 12 : 13, '#3b2b1c', 'rgba(246,239,220,.9)', 11);
    }
    // the landmarks: harbours and shipyards at close range, great buildings from farther out
    for (const l of LANDMARKS) {
      if (TOWN_NAMES.has(l.name)) continue;
      const port = / harbour$| shipyard$/.test(l.name);
      const show = port ? z > 0.95 : (z > 0.68 || (l.r >= 24 && z > 0.36));
      if (show) put(l.name, l.at[0], l.at[1], z > 1.7 ? 14 : 12, '#42301e', 'rgba(246,239,220,.86)', z > 0.55 ? -19 : -12, port ? '' : 'italic');
    }
    if (z > 1.5) for (const s of STREETS) if (s.name) put(s.name, (s.from[0] + s.to[0]) / 2, (s.from[1] + s.to[1]) / 2, 12, '#5a4426', 'rgba(246,239,220,.86)', 0, 'italic');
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
    view.x = clamp(view.x, ATLAS.x0, ATLAS.x1); view.z = clamp(view.z, ATLAS.z0, ATLAS.z1);
    const on = (x, z) => [w / 2 + (x - view.x) * view.ppu, h / 2 + (z - view.z) * view.ppu];
    g.save();
    g.translate(w / 2, h / 2); g.scale(view.ppu, view.ppu); g.translate(-view.x, -view.z);
    Carto.paint(g, { x0: view.x - w / 2 / view.ppu, z0: view.z - h / 2 / view.ppu, x1: view.x + w / 2 / view.ppu, z1: view.z + h / 2 / view.ppu }, view.ppu, { left: goal ? 2 : 5 });
    g.restore();
    route(g, on, 5);
    neatline(g, on);
    graticule(g, on, w, h);
    townDots(g, on, view.ppu, view.ppu > 0.55);
    names(g, on, w, h);
    const size = view.ppu > 1.5 ? 11 : 9;
    marks((x, z, keep, draw) => { const [a, b] = on(x, z); if (a > -20 && b > -20 && a < w + 20 && b < h + 30) draw(g, a, b); }, size, view.ppu > 0.55, view.ppu >= 0.1);
    const p = player.model.root.position;
    arrow(g, ...on(p.x, p.z), 12, Math.PI - player.model.root.rotation.y);
    // a measure of distance, drawn as an old map's rule on a slip of parchment
    const unit = [25, 50, 100, 200, 500, 1000, 2000].find(u => u * view.ppu > 70) || 2000;
    const [scaleL, scaleB] = on(ATLAS.x0, ATLAS.z1);
    const bx = Math.max(12, Math.min(w - 150, scaleL + 10)), by = Math.min(h - 34, Math.max(8, scaleB + 4)), bw = unit * view.ppu + 18, bh = 27;
    g.fillStyle = 'rgba(242,230,204,.92)'; g.fillRect(bx, by, bw, bh);
    g.strokeStyle = 'rgba(74,55,36,.85)'; g.lineWidth = 1.4; g.strokeRect(bx, by, bw, bh);
    g.beginPath(); g.moveTo(bx + 9, by + 18.5); g.lineTo(bx + 9 + unit * view.ppu, by + 18.5);
    for (let k = 0; k <= 4; k++) { const tx = bx + 9 + unit * view.ppu * k / 4; g.moveTo(tx, by + 15); g.lineTo(tx, by + (k % 2 ? 19.5 : 22)); }
    g.strokeStyle = '#3b2b1c'; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = '#3b2b1c'; g.font = '12px "EB Garamond", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(unit + ' paces', bx + 9 + unit * view.ppu / 2, by + 7.5);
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
    g.fillText('N', 0, -nr - 8.5);
    g.restore();
  }

  function zoomBy(factor, sx, sy) {   // keeping the place under the pointer where it is
    goal = null;
    const r = full.getBoundingClientRect(), dx = (sx ?? r.width / 2) - r.width / 2, dy = (sy ?? r.height / 2) - r.height / 2;
    const ppu = clamp(view.ppu * factor, 0.035, 5);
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
  const SPOTS = [['The Middle East'], ['You'], ['Jerusalem', -45, -55, 2.6], ['Around the city', 0, 0, 0.85], ['The whole Kingdom', -200, -100, 0.21], ['Egypt and all', -1800, 600, 0.11],
    ['Jaffa', -1735, -60, 2], ['Acre', -1715, -1500, 2], ['Galilee', 500, -1500, 0.6], ['Dead Sea', 700, 800, 0.55], ['Cairo', -3860, 2560, 1.6], ['Alexandria', -4870, 1720, 1.8], ['Sinai', -2450, 2850, 0.9],
    ['Jordan', 1400, 600, 0.24], ['Syria', 3100, -2400, 0.24], ['Iraq', 6300, -1300, 0.24], ['Amman', 2020, -520, 1.9], ['Petra', 980, 1880, 1.9], ['Damascus', 2150, -2460, 1.8], ['Aleppo', 3600, -3440, 1.8], ['Palmyra', 4310, -2000, 1.8], ['Baghdad', 6600, -1520, 1.8], ['Babylon', 6680, -480, 1.9],
    ['Nile and Upper Egypt', -3350, 5200, 0.24], ['Aswan', -3180, 6200, 1.9], ['Luxor', -3290, 5200, 1.9], ['The Red Sea', -200, 5750, 0.19], ['Yanbu', -1440, 4030, 1.9], ['Jeddah', -640, 4800, 1.9], ['Mecca', -250, 5260, 1.9], ['Taif', -50, 4860, 1.9],
    ['The Persian Gulf', 8250, 1750, 0.22], ['Basra', 7420, 310, 1.9], ['Anatolia', -600, -6500, 0.22], ['Antalya', -2900, -5900, 1.9], ['Konya', -1150, -6320, 1.9], ['Alanya', -2000, -5450, 1.9], ['Tarsus', -250, -4700, 1.8], ['Kayseri', 1200, -6400, 1.9], ['Cyprus', -2500, -4200, 0.62], ['Nicosia', -2500, -4300, 1.9], ['Famagusta', -2000, -4170, 1.9],
    ['The Black Sea', 1700, -8450, 0.16], ['The Caspian Sea', 8050, -6500, 0.16], ['Crete', -5660, -4340, 0.18], ['Arabia', 1200, 6100, 0.11], ['Yemen and Aden', 3000, 7200, 0.1], ['Oman and Hormuz', 9100, 4200, 0.11], ['Persia', 9500, -300, 0.12], ['Nubia', -3500, 7500, 0.13], ['Aegean and Greece', -5800, -6500, 0.22], ['The Caucasus', 6000, -7800, 0.22]];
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
  for (const [name, x, z, ppu] of SPOTS) make('button', name, jumps, () => { if (name === 'The Middle East') { const v = overview(); return fly(v.x, v.z, v.ppu); } if (name !== 'You') return fly(x, z, ppu); const p = player.model.root.position; fly(p.x, p.z, 2.2); });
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
    if (!mapOpen) { drag = null; fingers.clear(); }
    full.style.display = mapOpen ? 'block' : 'none';
    document.body.classList.toggle('mapping', !!mapOpen);
    side.style.display = mapOpen ? 'block' : 'none';
    $('mapBar').style.display = mapOpen ? 'flex' : 'none';
    if (mapOpen && !wasOpen) open();
    wasOpen = !!mapOpen;
    $('msg').style.visibility = mapOpen ? 'hidden' : 'visible';
    mini.style.visibility = mapOpen || Homes.inside ? 'hidden' : 'visible';
    if (mapOpen) great(dt);
    else if (!Homes.inside) radar(dt);
  }
  return { draw, open, fly, zoomBy, zoomRadar, view, get near() { return near; } };
})();
const drawMaps = () => Radar.draw();
