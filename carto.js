'use strict';
/* The map of the land, as both the radar and the great map show it. The ground is shaded from its true
   heights, with contour lines, and everything built is drawn on top. It is made in square tiles as they are
   wanted, finely close to and coarsely far off. */
const Carto = (() => {
  const PIX = 384, GRID = 192, SIZES = [256, 1024, 4096], KEPT = 110;
  const tiles = new Map();
  const mix = (a, b, t) => t <= 0 ? a : t >= 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const { smooth, noise } = Terrain;

  const SAND = [212, 194, 154], PLAIN = [142, 154, 106], UPLAND = [182, 160, 120], HEIGHT = [162, 134, 100], PEAK = [222, 210, 186],
    WASTE = [218, 193, 146], REDLAND = [184, 138, 100], SALT = [232, 224, 202], BEACH = [224, 208, 168], CLIFF = [122, 102, 80],
    SHALLOW = [150, 178, 188], DEEP = [84, 116, 138];

  // Past the edge of the land that can be walked the map does not invent country: the coasts, the river and the
  // gulfs carry on, and the rest fades into blank parchment.
  const PARCH = [225, 210, 176];
  const beyond = (x, z) => Math.max(BOUNDS.x0 - x, x - BOUNDS.x1, BOUNDS.z0 - z, z - BOUNDS.z1) + noise(x / 140, z / 140) * 60;
  const lie = (x, z) => {
    const out = Math.max(BOUNDS.x0 - x, x - BOUNDS.x1, BOUNDS.z0 - z, z - BOUNDS.z1);
    if (out <= 0) return height(x, z, true);
    const k = smooth(0, 160, out);   // so that a coast meanders on instead of running off dead straight
    return height(clamp(x + noise(x / 150 + 4, z / 150) * 110 * k, BOUNDS.x0, BOUNDS.x1), clamp(z + noise(x / 150, z / 150 + 9) * 110 * k, BOUNDS.z0, BOUNDS.z1), true);
  };
  const river = (x, z, h) => x > 4300 && z < 400 && h < Terrain.RIVER_Y - 0.5 && Terrain.riverDist(x, z) < 36;
  const jordan = (x, z, h) => h < Terrain.jordanLevel(x, z) - 0.25 && Terrain.jordanDist(x, z) < 16;
  const watery = (x, z, h) => x < -1700 ? h < SEA.level - 0.6 : river(x, z, h) || jordan(x, z, h) || LAKES.some(l => Terrain.inLake(l, x, z) && h < l.level - 0.6);
  // the colour of the country at a place
  function ground(x, z, h, steep) {
    let c = SAND;
    const south = x < -1850 && z > SEA.north(x) - 40;
    if (south) {
      const near = Terrain.nileDist(x, Math.min(z, 3500)), delta = smooth(2300, 2000, z) * smooth(-4560, -4300, x) * smooth(-3350, -3600, x);
      c = mix(mix(SAND, WASTE, 0.7), PLAIN, Math.max(smooth(150, 55, near), delta * 0.9));
      c = mix(c, REDLAND, smooth(-10, 14, h));
      c = mix(c, PEAK, smooth(22, 55, h));
      c = mix(c, BEACH, smooth(75, 30, SEA.inland(x, z)));
    } else {
      const lush = Math.max(smooth(-450, -900, x) * (1 - smooth(700, 1300, z)), smooth(-900, -1400, z));
      const dry = Math.max(smooth(340, 560, x) * smooth(-500, 0, z), smooth(1100, 1600, z) * (x < 1000 ? 1 : 0.25), smooth(2800, 3800, x) * 0.8);
      c = mix(c, PLAIN, lush);
      c = mix(c, UPLAND, smooth(-6, 8, h) * (1 - dry * 0.6));
      c = mix(c, WASTE, dry);
      if (x <= 1000) c = mix(c, REDLAND, smooth(960, 1160, x) * 0.6);
      if (x > 940) {   // Jordan, Syria and Iraq: the green rift valley, the highlands, the desert and the river bands
        const rv = Terrain.riverDist(x, z), bank = smooth(140, 26, rv), jv = Terrain.jordanDist(x, z);
        const upl = smooth(1150, 1600, x) * smooth(-1400, -2200, z), high = smooth(1000, 1200, x) * (1 - smooth(2000, 2350, x));
        c = mix(c, PLAIN, Math.max(smooth(78, 14, jv) * 0.75, upl * 0.55 * (1 - bank)));
        c = mix(c, PLAIN, bank * 0.9);
        c = mix(c, UPLAND, high * smooth(20, 32, h) * 0.5);
        c = mix(c, HEIGHT, high * smooth(32, 44, h) * 0.5);
        c = mix(c, REDLAND, smooth(1050, 1220, x) * (1 - smooth(1550, 1850, x)) * smooth(1100, 1400, z) * smooth(20, 34, h) * 0.8);
        c = mix(c, WASTE, Math.max(smooth(2700, 3700, x), smooth(1300, 1700, z) * smooth(1500, 1850, x)) * (1 - bank) * 0.7);
        if (x > 4300 && z < 400) c = mix(c, [132, 144, 84], smooth(4300, 5700, x) * (1 - bank) * 0.32);
      }
      c = mix(c, HEIGHT, smooth(8, 24, h));
      c = mix(c, PEAK, smooth(26, 52, h));
      if (z < 1500 && x < SEA.edge(z) + 75) c = mix(c, BEACH, smooth(SEA.edge(z) + 75, SEA.edge(z) + 30, x));
      if (x < -1650 && z > 1900) c = mix(c, BEACH, smooth(75, 30, SEA.gulf(x, z)));
      for (const l of LAKES) {   // the shore, fading out in a ring round the water
        const away = Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz);
        if (away < 1.5) c = mix(c, l.name === 'Dead Sea' ? SALT : BEACH, smooth(l.level + 5, l.level + 1.2, h) * smooth(1.5, 1.15, away));
      }
    }
    c = mix(c, CLIFF, smooth(0.3, 0.8, steep) * 0.75);
    const fleck = 1 + noise(x / 23, z / 23) * 0.05 + noise(x / 97 + 11, z / 97) * 0.07;
    return fleck === 1 ? c : [c[0] * fleck, c[1] * fleck, c[2] * fleck];
  }

  /* ---------- one tile ---------- */
  function relief(pen, level, x0, z0, size) {
    const cell = size / GRID, n = GRID + 2, H = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = lie(x0 + (i - 0.5) * cell, z0 + (j - 0.5) * cell);
    const img = pen.createImageData(GRID, GRID), rise = [2.6, 3, 2.8][level], step = [3, 6, 14][level];
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const k = (j + 1) * n + i + 1, h = H[k], x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell;
      let r, g, b;
      if (watery(x, z, h)) {
        const under = SEA.level - h;
        const deep = x < -1700 ? smooth(0.6, 9, under) : river(x, z, h) ? smooth(0.5, 2.2, Terrain.RIVER_Y - h)
          : jordan(x, z, h) ? smooth(0.4, 1.8, Terrain.jordanLevel(x, z) - h)
          : smooth(1, 9, under + SEA.level - LAKES[x > 0 && z > 0 ? 0 : 1].level);
        [r, g, b] = mix(SHALLOW, DEEP, deep);
      } else {
        const gx = (H[k + 1] - H[k - 1]) / (2 * cell), gz = (H[k + n] - H[k - n]) / (2 * cell);
        // the sun stands in the north-west; steeper than life, so the shape of the land reads
        const nx = -gx * rise, nz = -gz * rise, len = Math.hypot(nx, 1, nz);
        const lit = (nx * -0.55 + 0.62 + nz * -0.56) / len;
        let shade = 0.55 + lit * 0.74;
        // contour lines, with every fourth one heavier
        const here = Math.floor(h / step), a = Math.floor(H[k + 1] / step), c = Math.floor(H[k + n] / step);
        if ((here !== a || here !== c) && Math.hypot(gx, gz) > 0.03) shade *= level === 2 ? 0.93 : Math.max(here, a, c) % 4 ? 0.9 : 0.78;
        [r, g, b] = ground(x, z, h, Math.hypot(gx, gz));
        r *= shade; g *= shade; b *= shade;
        const gone = smooth(0, 260, beyond(x, z));
        if (gone) {
          const grain = 1 + noise(x / 37, z / 37) * 0.025;
          [r, g, b] = mix([r, g, b], [PARCH[0] * grain, PARCH[1] * grain, PARCH[2] * grain], gone);
        }
      }
      const o = (j * GRID + i) * 4;
      img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
    }
    pen.putImageData(img, 0, 0);
  }

  // every solid thing standing in a square (the walls of towns, towers and the like)
  function solidsIn(x0, z0, size) {
    const found = new Set();
    for (let z = z0 + 8; z < z0 + size; z += 16) for (let x = x0 + 8; x < x0 + size; x += 16) for (const s of solidsAt(x, z)) found.add(s);
    return found;
  }

  function built(g, level, x0, z0, size) {
    const u = size / PIX;   // one pixel of the tile, in paces
    const near = (x, z, r) => x + r > x0 && x - r < x0 + size && z + r > z0 && z - r < z0 + size;
    const line = (pts, w, c) => {
      g.strokeStyle = c; g.lineWidth = w;
      g.beginPath();
      pts.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z));
      g.stroke();
    };
    const rect = (x, z, w, d, c, a = 0) => {
      g.fillStyle = c;
      if (!a) return g.fillRect(x - w / 2, z - d / 2, w, d);
      g.save(); g.translate(x, z); g.rotate(-a); g.fillRect(-w / 2, -d / 2, w, d); g.restore();
    };
    g.lineCap = g.lineJoin = 'round';
    if (level < 2) for (const f of mapShapes.fields) if (near(f.x, f.z, f.w + f.d)) {   // rows in the fields
      rect(f.x, f.z, f.w, f.d, '#93a06c');
      g.strokeStyle = 'rgba(60,66,30,.5)'; g.lineWidth = Math.max(0.5, u);
      g.beginPath();
      for (let z = f.z - f.d / 2 + 2; z < f.z + f.d / 2; z += 3) { g.moveTo(f.x - f.w / 2, z); g.lineTo(f.x + f.w / 2, z); }
      g.stroke();
    }
    // the Jordan, from the Sea of Galilee to the Dead Sea
    if (near(650, -420, 900)) {
      const jordanLine = [];
      for (let i = 0; i <= 56; i++) { const [jx, jz] = Terrain.jordanPoint(i / 56); jordanLine.push([jx, jz]); }
      line(jordanLine, Math.max(16, u * 3.6), '#466e86');
      line(jordanLine, Math.max(11, u * 2.6), '#6f9eb4');
    }
    for (const way of RIVERS) line(way, Math.max(16, u * 3.4), '#6f96ab');
    const wall = () => { g.beginPath(); WALL.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.closePath(); };
    if (near(-45, -55, 190)) { wall(); g.fillStyle = 'rgba(214,198,166,.95)'; g.fill(); rect(50, 8, 60, 84, '#d9c6a0'); }
    // roads: a dark edge, then the pale way
    const roads = ROADS.filter(([a, b, w]) => near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + w + u * 4));
    const wide = w => Math.max(w * 0.85, u * [3, 2.4, 1.6][level]);
    if (level < 2) for (const [a, b, w] of roads) line([a, b], wide(w) + u * 2.4, '#5a4a36');
    for (const [a, b, w] of roads) line([a, b], wide(w), '#f6ecd4');
    for (const s of STREETS) if (near((s.from[0] + s.to[0]) / 2, (s.from[1] + s.to[1]) / 2, 200)) {
      if (level < 2) line([s.from, s.to], s.w + u * 2.4, '#6a5c48');
      line([s.from, s.to], Math.max(s.w * 0.8, u * 2), '#f9f1de');
    }
    if (level < 2) {   // walls, towers and great stones, from the things you cannot walk through
      for (const s of solidsIn(x0, z0, size)) {
        if (s.x > 11000 || s.river || Math.max(s.hx, s.hz) < 1.4 || Math.min(s.hx, s.hz) < 0.35) continue;
        rect(s.x, s.z, Math.max(s.hx * 2, u * 1.6), Math.max(s.hz * 2, u * 1.6), '#6b5a47', s.a);
      }
    }
    // houses
    const least = [0, u * 2.2, u * 1.8][level];
    for (const list of [mapShapes.houses, shells]) for (const h of list) {
      if (h.x > 11000 || !near(h.x, h.z, h.w + h.d)) continue;
      const w = Math.max(h.w, least), d = Math.max(h.d, least);
      if (level === 0) rect(h.x + 0.9, h.z + 1.1, w, d, 'rgba(30,22,14,.35)');   // its shadow
      rect(h.x, h.z, w, d, '#a28c74');
      if (level === 0) rect(h.x - 0.35, h.z - 0.45, Math.max(0.5, w - 1.4), Math.max(0.5, d - 1.4), '#b8a48b');
    }
    for (const s of mapShapes.big) {
      if (!near(s.x, s.z, Math.max(s.w, s.d))) continue;
      g.fillStyle = s.c;
      if (s.round) { g.beginPath(); g.arc(s.x, s.z, s.w / 2, 0, 7); g.fill(); }
      else rect(s.x, s.z, s.w, s.d, s.c, s.a);
    }
    if (near(-45, -55, 190)) { wall(); g.strokeStyle = '#3d2f20'; g.lineWidth = Math.max(3, u * 2); g.stroke(); }
    for (const p of PLATFORMS) if (near(p.x, p.z, p.hx + p.hz)) rect(p.x, p.z, p.hx * 2, Math.max(p.hz * 2, u * 2), '#8a6a44', p.a || 0);
  }

  function make(level, i, j) {
    const size = SIZES[level], x0 = i * size, z0 = j * size;
    const small = document.createElement('canvas'), tile = document.createElement('canvas');
    small.width = small.height = GRID;
    tile.width = tile.height = PIX;
    relief(small.getContext('2d'), level, x0, z0, size);
    const g = tile.getContext('2d');
    g.drawImage(small, 0, 0, PIX, PIX);
    g.scale(PIX / size, PIX / size);
    g.translate(-x0, -z0);
    built(g, level, x0, z0, size);
    return tile;
  }
  function get(level, i, j, may) {
    const key = level + ':' + i + ':' + j;
    let t = tiles.get(key);
    if (t) { tiles.delete(key); tiles.set(key, t); return t; }   // newest last
    if (!may || may.left <= 0) return null;
    may.left--;
    tiles.set(key, t = make(level, i, j));
    if (tiles.size > KEPT) for (const old of tiles.keys()) { if (old[0] !== '2') { tiles.delete(old); break; } }
    return t;
  }

  /* Paint the ground on to g, already turned and scaled so that one unit is one pace.
     `view` is the part of the world that shows, `ppu` pixels to a pace, `may` how many new tiles to make now. */
  function paint(g, view, ppu, may) {
    g.fillStyle = '#e3d2ac';
    g.fillRect(view.x0, view.z0, view.x1 - view.x0, view.z1 - view.z0);
    const want = ppu >= 0.85 ? 0 : ppu >= 0.22 ? 1 : 2;
    let missing = 0;
    // coarse first, so that something shows while the fine tiles are being made
    for (let level = 2; level >= want; level--) {
      const size = SIZES[level], cx = (view.x0 + view.x1) / 2, cz = (view.z0 + view.z1) / 2, wanted = [];
      for (let j = Math.floor(view.z0 / size); j <= Math.floor(view.z1 / size); j++)
        for (let i = Math.floor(view.x0 / size); i <= Math.floor(view.x1 / size); i++) wanted.push([i, j, Math.hypot((i + 0.5) * size - cx, (j + 0.5) * size - cz)]);
      wanted.sort((a, b) => a[2] - b[2]);
      for (const [i, j] of wanted) {
        const t = get(level, i, j, level === want || level === 2 ? may : null);
        if (t) g.drawImage(t, i * size, j * size, size + 1 / ppu, size + 1 / ppu);
        else if (level === want) missing++;
      }
    }
    return missing;
  }

  /* ---------- the marks on the map ---------- */
  const PATHS = {
    smith: 'M19 4l-1 5-8 8-3-3 8-8zM5 13l6 6M5 19l3-3',
    armourer: 'M5 5l7-2 7 2v6c0 5-3 8-7 10-4-2-7-5-7-10z',
    stable: 'M7 4v9a5 5 0 0010 0V4M5 4h4M15 4h4',
    food: 'M5 11c0-4 3-6 7-6s7 2 7 6v8H5zM9 9v3M13 8v3',
    clothes: 'M9 4l-6 4 3 4 2-1v9h8v-9l2 1 3-4-6-4c-1 2-5 2-6 0z',
    home: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
    harbour: 'M12 7a2 2 0 100-4 2 2 0 000 4zM12 7v14M6 11h12M4 14c0 4 4 7 8 7s8-3 8-7',
    shipyard: 'M4 16h16l-3 4H7zM12 3v9M9 6h6M8 10l-4 3M16 10l4 3',
    church: 'M12 3v18M6 8h12',
    mosque: 'M15 4a8 8 0 100 16 6.5 6.5 0 110-16z',
    synagogue: 'M12 3l8 13H4zM12 21L4 8h16z',
    camp: 'M12 4L3 20h18zM12 11l-4 9M12 11l4 9',
    boat: 'M3 16h18l-3 4H6zM12 3v10M12 4l7 9h-7z',
    horse: 'M7 21c0-6 3-7 4-9l-4 1-2-3 7-6 1-2 2 3c4 2 4 9 3 16z',
    pirate: 'M3 17h18l-3 4H6zM12 4v10M12 5l7 8h-7zM12 5l-6 8h6',
    errand: 'M12 4v10M12 19v.5',
  };
  const COLOURS = { smith: '#4d5a66', armourer: '#4d5a66', stable: '#8a5a2e', food: '#6a7a34', clothes: '#7a4a6a', home: '#2f7a3a', house: '#a87818',
    harbour: '#2c6a8a', shipyard: '#8a5a2e', church: '#6a5a8a', mosque: '#2f7a6a', synagogue: '#3a5a9a', camp: '#a03028', boat: '#2c6a8a', horse: '#8a5a2e', pirate: '#a01a14', errand: '#d8a018' };
  const glyphs = {};
  function icon(g, kind, x, y, r) {
    g.save();
    g.translate(x, y);
    g.fillStyle = COLOURS[kind] || COLOURS.house;
    g.strokeStyle = '#f6ecd4'; g.lineWidth = r * 0.16;
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
    const k = r * 1.3 / 24;
    g.scale(k, k); g.translate(-12, -12);
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = kind === 'errand' ? 3.6 : 2.2;
    g.stroke(glyphs[kind] ||= new Path2D(PATHS[kind] || PATHS.home));
    g.restore();
  }

  const TRADES = { smith: 'smith', armourer: 'armourer', dealer: 'stable', herbalist: 'food', tailor: 'clothes' };
  const SELLS = { provisions: 'food', smith: 'smith', armourer: 'armourer', clothier: 'clothes', spice: 'food', linen: 'clothes', stable: 'stable' };
  let still = null;
  // the places that do not move
  function places() {
    if (still) return still;
    const list = [];
    for (const [id, who] of Object.entries(PEOPLE)) if (TRADES[id]) list.push({ kind: TRADES[id], x: who.at[0], z: who.at[1], name: who.name });
    for (const s of SHOPS) list.push({ kind: SELLS[s.kind] || 'food', x: s.x, z: s.z, name: s.town });
    for (const q of QUAYS) list.push({ kind: 'harbour', x: q.end[0], z: q.end[1], name: q.name + ' harbour' });
    if (typeof SHIPYARDS !== 'undefined') for (const y of SHIPYARDS) list.push({ kind: 'shipyard', x: y.x, z: y.z, name: y.town + ' shipyard' });
    for (const p of mapShapes.pray || []) list.push({ kind: p.kind === 'mosque' || p.kind === 'synagogue' ? p.kind : 'church', x: p.x, z: p.z, name: p.kind });
    list.push({ kind: 'church', x: -38, z: -12, name: 'Church of the Holy Sepulchre' }, { kind: 'mosque', x: 50, z: 37, name: 'Al-Aqsa Mosque' });
    return still = list.filter(p => p.x < 11000);
  }

  return { paint, icon, places, get made() { return tiles.size; } };
})();
