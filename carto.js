'use strict';
/* The map of the land, as both the radar and the great map show it. It is drawn like an old parchment
   survey: watercolour ground with shaded hills, fine ink coasts and waterlines, sepia roads, tiny roofs
   for the houses and hand-drawn marks for the towns and landmarks. It is made in square tiles as they
   are wanted, finely close to and coarsely far off. */
const Carto = (() => {
  // Tiles are chosen so each one covers about 330–660 real screen pixels, then drawn at PIX pixels.
  // Zooming in or raising devicePixelRatio picks smaller tiles, so roads, coasts and buildings are
  // rebuilt at a finer resolution instead of stretching a cached picture.
  const PIX = 512, GRID = 192, KEPT = 64, TILE_SCREEN = 330;
  const SIZES = [32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536];
  const TOP = SIZES.length - 1;
  const tiles = new Map();
  const styleFor = size => size <= 512 ? 0 : size <= 2048 ? 1 : size <= 8192 ? 2 : 3;
  const levelFor = dppu => { for (let l = 0; l < SIZES.length; l++) if (SIZES[l] * dppu >= TILE_SCREEN) return l; return TOP; };
  const mix = (a, b, t) => t <= 0 ? a : t >= 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const { smooth, noise } = Terrain;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

  /* ---------- the colours of a physical atlas ---------- */
  const PARCH = [239, 230, 207];
  const SAND = [234, 218, 176], DESERT = [239, 221, 176], DESERT2 = [226, 195, 146], STEPPE = [218, 208, 168], PLAIN = [166, 190, 134], PLAIN2 = [126, 156, 106],
    UPLAND = [196, 170, 127], HEIGHT = [160, 132, 101], ROCK = [131, 111, 95], PEAK = [222, 214, 199], SNOW = [243, 242, 234],
    WASTE = [231, 214, 172], REDLAND = [189, 140, 104], SALT = [242, 236, 220], BEACH = [238, 227, 194],
    SHALLOW = [160, 202, 211], MIDSEA = [93, 148, 178], DEEP = [36, 82, 120],
    INK = [34, 45, 55], SHADOW = [86, 79, 78], LIGHT = [255, 249, 232];

  // Past the edge of the land that can be walked the map fades into a clean parchment sheet.
  const beyond = (x, z) => Math.max(ATLAS.x0 - x, x - ATLAS.x1, ATLAS.z0 - z, z - ATLAS.z1) - 30 + noise(x / 140, z / 140) * 60;

  // The relief is read straight from the same real height grid the 3D land uses: no hand-drawn ranges
  // or peaks are painted on any more. Inside the terrain grid this is the ground the player walks on,
  // and beyond its edge it falls back to the real elevation field.
  const elevAt = (x, z) => (x >= BOUNDS.x0 && x <= BOUNDS.x1 && z >= BOUNDS.z0 && z <= BOUNDS.z1) ? Terrain.sample(x, z) : Terrain.ground(x, z);

  const DESERTS = [
    [20650, -8655, 9000, 7000, 0.95],   // Syrian desert
    [27200, 16400, 6000, 5000, 1.0],    // An-Nafud
    [53200, 51400, 12000, 9000, 1.0],   // Rub al Khali
    [-44300, 23900, 14000, 12000, 0.85], // Libyan desert
    [-13900, 53900, 5000, 6000, 0.55],   // Nubian desert
  ];
  function desertAt(x, z) {
    let d = 0;
    for (const [cx, cz, rx, rz, st] of DESERTS) {
      const q = Math.hypot((x - cx) / rx, (z - cz) / rz) + (noise(x / 850 + 5, z / 850 + 2) - 0.5) * 0.24;
      if (q < 1.3) d = Math.max(d, st * smooth(1.25, 0.35, q));
    }
    return d;
  }

  const lie = (x0, z0) => {
    const out = Math.max(ATLAS.x0 - x0, x0 - ATLAS.x1, ATLAS.z0 - z0, z0 - ATLAS.z1);
    if (out <= 0) return elevAt(x0, z0);
    const k = smooth(0, 180, out), x = clamp(x0 + noise(x0 / 150 + 4, z0 / 150) * 90 * k, ATLAS.x0, ATLAS.x1), z = clamp(z0 + noise(x0 / 150, z0 / 150 + 9) * 90 * k, ATLAS.z0, ATLAS.z1);
    return elevAt(x, z);
  };
  const riverZone = (x, z) => x > 20000 && z > -30000 && z < 12000;
  const shoreField = (x, z) => {
    let s = SEA.inland(x, z);
    const nd = nileDistAt(x, z) - 46; if (nd < s) s = nd;
    if (riverZone(x, z)) { const rd = Terrain.riverDist(x, z) - 35; if (rd < s) s = rd; }
    return s;
  };
  const OASES = [[62250, 31900, 500, 0.5], [-42150, 12900, 420, 0.38], [19917, 51745, 260, 0.25], [13162, -13905, 260, 0.35], [33100, -7400, 280, 0.4], [67000, 18000, 450, 0.45]];
  // the Nile south of Cairo keeps to the real river course used on the map, not the old straight reach
  const NILE_PTS = (() => {
    if (typeof HYDRO === 'undefined') return null;
    const r = HYDRO.rivers.find(v => v.name === 'Nile'); if (!r) return null;
    const segs = [];
    for (const seg of r.segs) {
      const part = seg.filter(p => p[1] > 1200 && p[1] < 82000);
      if (part.length > 1) segs.push(part.filter((p, i) => i % 2 === 0 || i === part.length - 1));
    }
    return segs.length ? segs : null;
  })();
  function polyDistTo(pts, x, z) {
    let d = 1e9;
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1][0], az = pts[i - 1][1], bx = pts[i][0], bz = pts[i][1];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? clamp01(((x - ax) * dx + (z - az) * dz) / l2) : 0;
      const ex = x - ax - dx * t, ez = z - az - dz * t, dd = ex * ex + ez * ez;
      if (dd < d) d = dd;
    }
    return Math.sqrt(d);
  }
  function nileDistAt(x, z) {
    if (NILE_PTS && x < -8500 && z > 1200) {
      if (z > 82000) return 1e9;   // south of Aswan the reservoir is a lake, not a green valley
      let best = 1e9; for (const seg of NILE_PTS) best = Math.min(best, polyDistTo(seg, x, z)); return best;
    }
    return Terrain.nileDist(x, z);
  }

  // the colour of the country at a place
  function ground(x, z, h, steep) {
    const nW = noise(x / 520 + 3, z / 520 + 9), nM = noise(x / 170 + 11, z / 170 + 5), nF = noise(x / 44 + 2, z / 44 + 9);
    const des = desertAt(x, z);
    let c = mix(SAND, WASTE, clamp01(0.38 + nW * 0.34));
    c = mix(c, STEPPE, smooth(-8, 4, h) * 0.24);
    c = mix(c, DESERT, des * 0.72);
    c = mix(c, DESERT2, des * smooth(0.28, 0.82, nW) * 0.44);
    c = mix(c, UPLAND, smooth(8, 32, h) * (0.36 + 0.16 * nM));

    const seaNear = SEA.inland(x, z);
    // fertile land: the Nile and its delta, the Levant and its hills, the Jordan, Cyprus, Anatolia's shores,
    // the banks of the two rivers, the oases, and the green foothills of the northern mountains
    const nile = smooth(300, 46, nileDistAt(x, z));
    // the green fan of the Nile delta, narrowing to the apex at Cairo and widening to the two mouths
    const fanT = smooth(8700, 1700, z), halfW = 100 + 4200 * fanT, fanC = -17174 - 1676 * fanT;
    const fanX = Math.abs(x - fanC + noise(z / 320 + 4, x / 380) * 130);
    const delta = fanT * (1 - smooth(halfW * 0.68, halfW * 1.08, fanX));
    const levZ = (1 - smooth(2300, 3800, z)) * (1 - smooth(-6000, -7600, z));
    const lev = smooth(-3900, -1800, x) * (1 - smooth(2200, 3800, x)) * levZ;
    const jv = smooth(120, 20, Terrain.jordanDist(x, z));
    const cyp = Math.max(SEA.cyprus(x, z) > 0 ? 0.86 : 0, SEA.crete(x, z) > 0 ? 0.55 : 0, SEA.crimea(x, z) > 0 ? 0.4 : 0, SEA.islets(x, z) > 0 ? 0.48 : 0);
    const ana = smooth(-15000, -20000, z) * smooth(-22000, -17000, x) * (1 - smooth(11000, 14000, x));
    const anaGreen = ana * (0.30 + 0.44 * smooth(650, 90, seaNear) + 0.32 * smooth(-30000, -42000, z));
    const riverG = riverZone(x, z) ? smooth(300, 50, Terrain.riverDist(x, z)) * 0.9 : 0;
    const meso = smooth(43000, 52000, x) * (1 - smooth(11000, 14000, z)) * (1 - smooth(-12000, -9000, z)) * 0.3;
    const cauc = smooth(-45000, -52000, z) * smooth(30000, 38000, x) * (1 - smooth(60000, 68000, x)) * 0.42;
    const euroG = smooth(-40000, -48000, z) * (1 - smooth(-30000, -24000, x)) * 0.34;
    let oasis = 0;
    for (const [ox, oz, orad, str] of OASES) {
      const dd = Math.hypot(x - ox, z - oz);
      if (dd < orad) oasis = Math.max(oasis, str * smooth(orad, orad * 0.25, dd));
    }
    const green = clamp01(Math.max(nile * 0.78, delta * 0.98, lev * 0.58, jv * 0.54, cyp * 0.78, anaGreen * 0.88, riverG * (1 - des * 0.25) * 0.88, meso * 0.78, cauc * 0.86, euroG, oasis * 0.9));
    const patch = 0.8 + 0.2 * smooth(0.22, 0.78, noise(x / 95 + 2, z / 95 + 7));
    c = mix(c, PLAIN, green * patch * (0.78 + 0.14 * nM));
    c = mix(c, PLAIN2, green * smooth(0.05, 0.55, nF) * 0.34);

    // the rosy rock of Sinai, Edom, Moab and the Red Sea hills
    const arid = clamp01(1 - green * 1.15);
    const red = arid * Math.max(smooth(9, 28, h) * 0.42,
      smooth(1500, 2900, x) * smooth(0, 4500, z) * smooth(8, 30, h) * 0.34,
      smooth(-2500, -4300, x) * smooth(12500, 18000, z) * smooth(14, 42, h) * 0.62,
      smooth(0, 1400, x) * smooth(4500, 9000, z) * smooth(12, 38, h) * 0.44);
    c = mix(c, REDLAND, red);

    // bare rock, high limestone and snow on the tallest ranges
    const rock = clamp01(Math.max(smooth(30, 74, h) * (0.38 + steep * 1.15), smooth(0.55, 1.0, steep) * 0.38) * (0.55 + 0.45 * (1 - green * 0.45)));
    c = mix(c, HEIGHT, rock * 0.68);
    c = mix(c, ROCK, smooth(74, 118, h) * (0.46 + 0.22 * nM));
    c = mix(c, PEAK, smooth(86, 120, h) * 0.5);
    const snowLine = smooth(122, 158, h) * (0.6 + 0.4 * smooth(0.42, 0.84, noise(x / 120 + 4, z / 120 + 8)));
    c = mix(c, SNOW, snowLine * 0.86);

    // sand ripples on the great dune seas
    if (des > 0.35) {
      const rip = Math.sin((x * 0.72 + z * 0.34) * 0.038 + noise(x / 420 + 3, z / 420) * 3.2);
      const k = des * (0.46 - green * 0.3) * (0.028 + 0.02 * rip);
      c = [c[0] * (1 + k), c[1] * (1 + k * 0.92), c[2] * (1 + k * 0.8)];
    }

    // the pale salt shore of the Dead Sea, and the sandy edge of every sea
    const deadE = Math.hypot((x - 1180) / 510, (z - 1645) / 1900);
    if (deadE < 1.55) c = mix(c, SALT, smooth(1.55, 1.12, deadE) * 0.42);
    if (seaNear < 150) c = mix(c, BEACH, smooth(150, 36, seaNear) * 0.7);
    const nld = nileDistAt(x, z);
    if (nld < 170) c = mix(c, BEACH, smooth(170, 70, nld) * 0.28);

    const fleck = 1 + noise(x / 57 + 1, z / 57 + 7) * 0.010 + noise(x / 31 + 12, z / 31 + 4) * 0.006;
    return [c[0] * fleck, c[1] * fleck, c[2] * fleck];
  }

  /* ---------- one tile ---------- */
  const LAKE_POLYS = (typeof HYDRO !== 'undefined' ? HYDRO.lakes : []).map(l => ({
    name: l.name, pts: l.pts,
    x0: Math.min(...l.pts.map(p => p[0])), x1: Math.max(...l.pts.map(p => p[0])),
    z0: Math.min(...l.pts.map(p => p[1])), z1: Math.max(...l.pts.map(p => p[1]))
  }));
  function inPoly(x, z, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
    }
    return inside;
  }
  function polyDist(x, z, pts) {
    let d = 1e9;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, segDist(x, z, pts[j], pts[i]));
    return d;
  }
  function relief(pen, level, x0, z0, size) {
    const style = styleFor(size), cell = size / GRID, n = GRID + 2, H = new Float32Array(n * n), S = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = x0 + (i - 0.5) * cell, z = z0 + (j - 0.5) * cell;
      H[k] = lie(x, z); S[k] = shoreField(x, z);
    }
    const img = pen.createImageData(GRID, GRID);
    const rise = [1.35, 1.65, 2.0, 2.0][style], cStep = [5, 11, 28, 28][style], wStep = [36, 70, 150, 420][style];
    const inkW = cell * 0.72, ringW = cell * 0.46;
    const lx = -0.52, ly = 0.68, lz = -0.52, llen = Math.hypot(lx, ly, lz);
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const k = (j + 1) * n + i + 1, h = H[k], s = S[k], x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell;
      const gx = (H[k + 1] - H[k - 1]) / (2 * cell), gz = (H[k + n] - H[k - n]) / (2 * cell), slope = Math.hypot(gx, gz);

      // water: the depth is read from the distance to the shore, so it stays smooth at every scale
      const wMain = smooth(inkW * 1.25, -inkW * 1.25, s);
      const depth = Math.max(0, -s);
      let wc = mix(mix(SHALLOW, MIDSEA, smooth(0, 560, depth)), DEEP, smooth(650, 2000, depth));
      const bathy = smooth(0.45, 0.86, noise(x / 850 + 2, z / 850 + 7));
      wc = mix(wc, [38, 86, 124], bathy * 0.22);
      wc = mix(wc, [186, 218, 220], smooth(140, 0, depth) * 0.2);
      wc = mix(wc, PARCH, 0.035 + 0.02 * noise(x / 130 + 5, z / 130 + 2));

      let r, g, b;
      const landHere = s > -inkW * 1.6;
      if (landHere) {
        let lr, lg, lb;
        [lr, lg, lb] = ground(x, z, h, slope);
        // ink contours, soft and thin: every fourth line is a little heavier
        if (s > inkW * 2.2) {
          const hh = h / cStep, step = slope > 0.035 ? cStep / slope : 1e9, toC = Math.abs(hh - Math.round(hh)) * step;
          const cw = cell * 0.62;
          if (toC < cw) {
            const heavy = ((Math.round(hh) % 4) + 4) % 4 === 0;
            const a = (heavy ? 0.11 : 0.055) * (1 - toC / cw) * smooth(-8, 2, h);
            lr = lr + (INK[0] - lr) * a; lg = lg + (INK[1] - lg) * a; lb = lb + (INK[2] - lb) * a;
          }
        }
        // hillshade with the sun in the north-west, painted in sepia shadows and cream light
        const nx = -gx * rise, nz = -gz * rise, len = Math.hypot(nx, 1, nz);
        const lit = (nx * lx + ly + nz * lz) / (len * llen);
        const rough = 0.24 + 0.76 * smooth(9, 44, h);
        const shade = 0.95 + (lit - 0.67) * 1.34 * rough;
        if (shade < 1) {
          const t = clamp01((1 - shade) * 0.86);
          lr = lr + (SHADOW[0] - lr) * t; lg = lg + (SHADOW[1] - lg) * t; lb = lb + (SHADOW[2] - lb) * t;
        } else {
          const t = clamp01((shade - 1) * 0.9);
          lr = lr + (LIGHT[0] - lr) * t; lg = lg + (LIGHT[1] - lg) * t; lb = lb + (LIGHT[2] - lb) * t;
        }
        r = lr + (wc[0] - lr) * wMain; g = lg + (wc[1] - lg) * wMain; b = lb + (wc[2] - lb) * wMain;
      } else { r = wc[0]; g = wc[1]; b = wc[2]; }

      // real lakes, drawn from Natural Earth outlines in the atlas blue
      let lakeInk = 0;
      for (const l of LAKE_POLYS) {
        if (x < l.x0 - inkW * 2.5 || x > l.x1 + inkW * 2.5 || z < l.z0 - inkW * 2.5 || z > l.z1 + inkW * 2.5) continue;
        const inside = inPoly(x, z, l.pts);
        const ld = polyDist(x, z, l.pts) * (inside ? -1 : 1);
        if (ld < inkW * 2.4) {
          const wl = smooth(inkW * 1.1, -inkW * 1.1, ld);
          if (wl > 0) {
            const lcol = l.name === 'Dead Sea' ? [118, 158, 170] : mix(SHALLOW, MIDSEA, 0.62);
            r = r + (lcol[0] - r) * wl; g = g + (lcol[1] - g) * wl; b = b + (lcol[2] - b) * wl;
          }
          const li = 1 - Math.abs(ld) / inkW;
          if (li > 0) lakeInk = Math.max(lakeInk, li * 0.82);
        }
      }

      // the dark ink line of the coast and the faint parallel waterlines of an old sea chart
      const coast = s < 0 ? 1 - Math.abs(s) / inkW : 1 - Math.abs(s) / inkW;
      if (coast > 0) { const a = coast * 0.86; r = r + (INK[0] - r) * a; g = g + (INK[1] - g) * a; b = b + (INK[2] - b) * a; }
      if (lakeInk > 0) { r = r + (INK[0] - r) * lakeInk; g = g + (INK[1] - g) * lakeInk; b = b + (INK[2] - b) * lakeInk; }
      if (s < -ringW * 0.8) {
        for (let q = 1; q <= 4; q++) {
          const dl = s + q * wStep;
          if (Math.abs(dl) < ringW) {
            const a = 0.16 * (1 - q * 0.16) * (1 - Math.abs(dl) / ringW);
            r = r + (INK[0] - r) * a; g = g + (INK[1] - g) * a; b = b + (INK[2] - b) * a;
          }
        }
      }

      // paper grain and the fade into blank parchment past the edge of the walkable land
      const grain = 1 + noise(x / 61 + 9, z / 43 + 2) * 0.014 + noise(x / 23 + 4, z / 29 + 8) * 0.008;
      r *= grain; g *= grain; b *= grain;
      const gone = smooth(25, 520, beyond(x, z));
      if (gone > 0) {
        const pg = 1 + noise(x / 37, z / 37) * 0.025;
        r = r + (PARCH[0] * pg - r) * gone; g = g + (PARCH[1] * pg - g) * gone; b = b + (PARCH[2] * pg - b) * gone;
      }
      const o = (j * GRID + i) * 4;
      img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
    }
    pen.putImageData(img, 0, 0);
  }

  // every solid thing standing in a square (the walls of towns, towers and the like)
  function solidsIn(x0, z0, size) {
    const found = new Set(), step = Math.max(4, Math.min(16, size / 24));
    for (let z = z0 + step * 0.5; z < z0 + size; z += step) for (let x = x0 + step * 0.5; x < x0 + size; x += step) for (const s of solidsAt(x, z)) found.add(s);
    return found;
  }

  const toneCache = new Map();
  function tone(hex) {   // bring the old flat colours into the warm range of the parchment map
    if (toneCache.has(hex)) return toneCache.get(hex);
    let h = String(hex || '#b09a78').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    let r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    if (!Number.isFinite(r)) { r = 176; g = 154; b = 120; }
    const k = (r + g + b) / 3 < 70 ? 0.22 : 0.48;
    const out = `rgb(${Math.round(r * (1 - k) + 212 * k)},${Math.round(g * (1 - k) + 186 * k)},${Math.round(b * (1 - k) + 146 * k)})`;
    toneCache.set(hex, out);
    return out;
  }
  const ROOFS = ['#d7b382', '#caa172', '#dfc294', '#bf936a', '#d1aa7d', '#bb9878', '#d9b98e'];

  function built(g, level, x0, z0, size) {
    const u = size / PIX;   // one pixel of the tile, in paces
    const style = styleFor(size), detail = size <= 2048, fine = size <= 512;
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
    const outline = (x, z, w, d, c, lw, a = 0) => {
      g.strokeStyle = c; g.lineWidth = lw;
      g.save(); g.translate(x, z); g.rotate(-a); g.strokeRect(-w / 2, -d / 2, w, d); g.restore();
    };
    g.lineCap = g.lineJoin = 'round';
    if (detail) for (const f of mapShapes.fields) if (near(f.x, f.z, f.w + f.d)) {   // patchwork of fields
      rect(f.x, f.z, f.w, f.d, 'rgba(176,188,136,.58)');
      g.strokeStyle = 'rgba(74,78,42,.42)'; g.lineWidth = u * 0.8;
      g.beginPath();
      for (let z = f.z - f.d / 2 + u * 1.5; z < f.z + f.d / 2; z += Math.max(u * 2.4, 1.2)) { g.moveTo(f.x - f.w / 2 + u * 0.5, z); g.lineTo(f.x + f.w / 2 - u * 0.5, z); }
      g.stroke();
      outline(f.x, f.z, f.w, f.d, 'rgba(78,66,38,.38)', u * 0.7);
    }
    // real rivers from Natural Earth: the Nile and its delta, the Tigris, Euphrates, Jordan and Orontes
    if (typeof HYDRO !== 'undefined') {
      for (const r of HYDRO.rivers) {
        const major = /Nile|Tigris|Euphrates/.test(r.name);
        const w = u * (major ? [6.8, 5.6, 4.8, 4.8][style] : [4.4, 3.6, 3.3, 3.3][style]);
        for (const seg of r.segs) {
          let hit = false;
          for (let i = 1; i < seg.length && !hit; i++) {
            const ax = seg[i - 1][0], az = seg[i - 1][1], bx = seg[i][0], bz = seg[i][1];
            if (Math.max(ax, bx) + 1800 > x0 && Math.min(ax, bx) - 1800 < x0 + size && Math.max(az, bz) + 1800 > z0 && Math.min(az, bz) - 1800 < z0 + size) hit = true;
          }
          if (!hit) continue;
          line(seg, w * 1.26, '#2c536a');
          line(seg, w, '#76aec8');
          line(seg, w * 0.38, '#b9dbe8');
        }
      }
    }
    const wall = () => { g.beginPath(); WALL.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.closePath(); };
    if (near(-45, -55, 190)) { wall(); g.fillStyle = 'rgba(218,201,168,.55)'; g.fill(); rect(50, 8, 60, 84, 'rgba(214,194,158,.78)'); }

    // roads: a soft sepia casing and a warm pale track. At the widest view only the great roads show.
    const roads = ROADS.filter(([a, b, w]) => (detail || w >= 4.2) && near((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + w + u * 4));
    const wide = (w) => Math.max(w * 0.82, u * [2.5, 2.0, 1.15, 1.35][style]);
    for (const [a, b, w] of roads) {
      const major = w >= 4.2;
      g.globalAlpha = major ? (detail ? 0.58 : 0.32) : 0.4;
      line([a, b], wide(w) + u * [1.8, 1.4, 0.75, 0.8][style], '#6b5338');
      g.globalAlpha = 1;
    }
    for (const [a, b, w] of roads) line([a, b], wide(w), w >= 4.2 ? (detail ? '#f4e6c6' : '#f0dfbb') : '#ead8b3');
    if (detail) for (const s of STREETS) if (near((s.from[0] + s.to[0]) / 2, (s.from[1] + s.to[1]) / 2, 200)) {
      line([s.from, s.to], s.w + u * 2.2, 'rgba(92,72,48,.65)');
      line([s.from, s.to], Math.max(s.w * 0.78, u * 1.8), '#f6ead0');
    }

    // the walls of the towns: only the long low stretches of wall, drawn as warm stone ribbons
    if (detail) {
      for (const s of solidsIn(x0, z0, size)) {
        if (s.x > 125000 || s.river) continue;
        const mx = Math.max(s.hx, s.hz), mn = Math.min(s.hx, s.hz);
        if (mx < 1.6 || mn < 0.45 || mn > 1.35) continue;
        const cx = Math.cos(s.a), sn = Math.sin(s.a), hw = mx, hd = mn;
        g.save(); g.translate(s.x, s.z); g.rotate(-s.a);
        g.fillStyle = 'rgba(118,95,68,.88)'; g.fillRect(-hw, -hd, hw * 2, hd * 2);
        g.fillStyle = 'rgba(214,192,154,.55)'; g.fillRect(-hw + u * 0.25, -hd + u * 0.25, hw * 2 - u * 0.5, Math.max(u * 0.28, hd * 0.55));
        g.restore();
        void cx; void sn;
      }
    }

    // houses: small warm roofs with a ridge, a light side and a fine sepia outline
    const least = fine ? 0 : u * 2.1;
    if (detail) for (const list of [mapShapes.houses, shells]) for (const h of list) {
      if (h.x > 125000 || !near(h.x, h.z, h.w + h.d)) continue;
      const w = Math.max(h.w, least), d = Math.max(h.d, least), a = h.a || 0;
      const roof = ROOFS[Math.abs(Math.round(h.x * 0.37 + h.z * 0.53 + h.w * 1.7)) % ROOFS.length];
      if (fine) rect(h.x + u * 0.65, h.z + u * 0.75, w, d, 'rgba(58,40,24,.24)', a);
      else rect(h.x + u * 0.45, h.z + u * 0.55, w, d, 'rgba(58,40,24,.18)', a);
      rect(h.x, h.z, w, d, roof, a);
      {
        // one half of the roof in a lighter wash, and the ridge line along its length
        const inset = Math.min(u * 0.3, w * 0.12);
        g.save(); g.translate(h.x, h.z); g.rotate(-a);
        g.fillStyle = 'rgba(250,236,204,.26)';
        if (w >= d) g.fillRect(-w / 2 + inset, -d / 2 + inset, w - inset * 2, d * 0.42);
        else g.fillRect(-w / 2 + inset, -d / 2 + inset, w * 0.42, d - inset * 2);
        g.strokeStyle = 'rgba(78,55,34,.6)'; g.lineWidth = u * 0.42;
        g.strokeRect(-w / 2, -d / 2, w, d);
        g.strokeStyle = 'rgba(78,55,34,.36)'; g.lineWidth = u * 0.3;
        g.beginPath();
        if (w >= d) { g.moveTo(-w / 2 + Math.min(u * 0.9, w * 0.25), 0); g.lineTo(w / 2 - Math.min(u * 0.9, w * 0.25), 0); }
        else { g.moveTo(0, -d / 2 + Math.min(u * 0.9, d * 0.25)); g.lineTo(0, d / 2 - Math.min(u * 0.9, d * 0.25)); }
        g.stroke();
        g.restore();
      }
    }

    // the great buildings, domes and courtyards, in muted pigments with sepia outlines
    if (detail) for (const s of mapShapes.big) {
      if (!near(s.x, s.z, Math.max(s.w, s.d))) continue;
      const c = tone(s.c), sh = fine ? u * 0.75 : u * 0.5;
      if (!s.round) rect(s.x + sh, s.z + sh * 1.1, s.w, s.d, 'rgba(58,40,24,.2)', s.a || 0);
      g.fillStyle = c;
      if (s.round) {
        g.beginPath(); g.arc(s.x, s.z, s.w / 2, 0, 7); g.fill();
        g.strokeStyle = 'rgba(72,52,34,.72)'; g.lineWidth = u * 0.8; g.stroke();
        g.strokeStyle = 'rgba(250,236,204,.35)'; g.lineWidth = u * 0.55;
        g.beginPath(); g.arc(s.x, s.z, Math.max(u * 0.6, s.w / 2 - u * 0.9), Math.PI * 1.05, Math.PI * 1.65); g.stroke();
      } else {
        rect(s.x, s.z, s.w, s.d, c, s.a || 0);
        outline(s.x, s.z, s.w, s.d, 'rgba(72,52,34,.65)', u * 0.7, s.a || 0);
        const inset = Math.min(u * 0.5, s.w * 0.1);
        g.save(); g.translate(s.x, s.z); g.rotate(-(s.a || 0));
        g.fillStyle = 'rgba(252,240,212,.18)'; g.fillRect(-s.w / 2 + inset, -s.d / 2 + inset, s.w - inset * 2, Math.max(u * 0.6, s.d * 0.24));
        g.restore();
      }
    }
    if (near(-45, -55, 190)) { wall(); g.strokeStyle = '#4b3622'; g.lineWidth = u * 2; g.stroke(); }
    if (detail) for (const p of PLATFORMS) if (near(p.x, p.z, p.hx + p.hz)) {
      rect(p.x, p.z, p.hx * 2, Math.max(p.hz * 2, u * 2), '#9b7c52', p.a || 0);
      outline(p.x, p.z, p.hx * 2, Math.max(p.hz * 2, u * 2), 'rgba(72,52,34,.6)', u * 0.5, p.a || 0);
    }
  }

  function make(level, i, j) {
    const size = SIZES[level], x0 = i * size, z0 = j * size;
    const small = document.createElement('canvas'), tile = document.createElement('canvas');
    small.width = small.height = GRID;
    tile.width = tile.height = PIX;
    relief(small.getContext('2d'), level, x0, z0, size);
    const g = tile.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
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
    if (tiles.size > KEPT) for (const old of tiles.keys()) { if (!old.startsWith(TOP + ':')) { tiles.delete(old); break; } }
    return t;
  }

  /* Paint the ground on to g, already turned and scaled so that one unit is one pace.
     `view` is the part of the world that shows, `ppu` pixels to a pace, `may` how many new tiles to make now. */
  function paint(g, view, ppu, may, devicePpu = ppu) {
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = '#e6d5b0';
    g.fillRect(view.x0, view.z0, view.x1 - view.x0, view.z1 - view.z0);
    const want = levelFor(devicePpu);
    let missing = 0;
    // coarse first, so that something shows while the finer tiles are being made
    for (let level = TOP; level >= want; level--) {
      const size = SIZES[level], cx = (view.x0 + view.x1) / 2, cz = (view.z0 + view.z1) / 2, wanted = [];
      for (let j = Math.floor(view.z0 / size); j <= Math.floor(view.z1 / size); j++)
        for (let i = Math.floor(view.x0 / size); i <= Math.floor(view.x1 / size); i++) wanted.push([i, j, Math.hypot((i + 0.5) * size - cx, (j + 0.5) * size - cz)]);
      wanted.sort((a, b) => a[2] - b[2]);
      for (const [i, j] of wanted) {
        const t = get(level, i, j, level === want || level === TOP ? may : null);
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
    portage: 'M4 8h16l-3 5H7zM12 3v5M2 18h20M5 15l-3 3 3 3M19 15l3 3-3 3',
  };
  const COLOURS = { smith: '#56636a', armourer: '#56636a', stable: '#8a6238', food: '#6f7d3c', clothes: '#7b506b', home: '#3b7748', house: '#a87818',
    harbour: '#3d7188', shipyard: '#8a6238', church: '#6f6188', mosque: '#397a6c', synagogue: '#43639b', camp: '#a03a2e', boat: '#3d7188', horse: '#8a6238', pirate: '#a12b20', errand: '#c8962a', portage: '#b05828' };
  const glyphs = {};
  function icon(g, kind, x, y, r) {
    g.save();
    g.translate(x, y);
    // a small parchment rim, then a muted wash and a sepia ink ring, like a seal on an old chart
    g.fillStyle = 'rgba(243,231,205,.92)';
    g.beginPath(); g.arc(0, 0, r * 1.16, 0, 7); g.fill();
    g.fillStyle = COLOURS[kind] || COLOURS.house;
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.strokeStyle = '#4a3522'; g.lineWidth = r * 0.15; g.stroke();
    const k = r * 1.24 / 24;
    g.scale(k, k); g.translate(-12, -12);
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = kind === 'errand' ? 3.4 : 2.2;
    g.strokeStyle = '#fbf2df';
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
    if (typeof Portage !== 'undefined') for (const s of Portage.stations) list.push({ kind: 'portage', x: s.markX, z: s.markZ, name: s.title });
    if (typeof SHIPYARDS !== 'undefined') for (const y of SHIPYARDS) list.push({ kind: 'shipyard', x: y.x, z: y.z, name: y.town + ' shipyard' });
    for (const p of mapShapes.pray || []) list.push({ kind: p.kind === 'mosque' || p.kind === 'synagogue' ? p.kind : 'church', x: p.x, z: p.z, name: p.kind });
    list.push({ kind: 'church', x: -38, z: -12, name: 'Church of the Holy Sepulchre' }, { kind: 'mosque', x: 50, z: 37, name: 'Al-Aqsa Mosque' });
    return still = list.filter(p => p.x < 125000);
  }

  return { paint, icon, places, get made() { return tiles.size; } };
})();
