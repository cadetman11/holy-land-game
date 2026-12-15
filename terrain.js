'use strict';
/* The lie of the whole land, from the sea to the hills of Moab. A grid of heights is worked out once as the
   game loads: the broad shape of the country, hills and wadis over it, then level ground for the towns,
   graded roads and the beds of the waters. Everywhere something already stood stays at height nought. */
const BOUNDS = { x0: -5400, x1: 8200, z0: -3800, z1: 3300 };   // the edges of the land you can walk
const inX = v => Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, v)), inZ = v => Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, v));
// bridges of boats and the decks of ships: firm footing over water
const PLATFORMS = [];
const platformAt = (x, z) => {
  for (const p of PLATFORMS) {
    const dx = x - p.x, dz = z - p.z, c = Math.cos(p.a || 0), n = Math.sin(p.a || 0);
    if (Math.abs(dx * c - dz * n) < p.hx && Math.abs(dx * n + dz * c) < p.hz) return p;
  }
  return null;
};

// ground already in use round Jerusalem, one bit to each eight paces
const KEEP = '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';

// towns and places: where they are, and how wide a stretch of level ground they need
const SITES = {
  jaffa: [-1715, -60, 75], lydda: [-1100, -200, 65], ascalon: [-1710, 700, 70], gaza: [-1650, 1300, 70], acre: [-1715, -1500, 80],
  latrun: [-800, -75, 50], hebron: [-100, 1100, 90], beersheba: [-500, 1650, 55], nablus: [-50, -1560, 75], nazareth: [190, -1790, 60],
  tiberias: [485, -1450, 60], kerak: [1310, 900, 70], nebo: [1290, 100, 45], rachel: [-78, 470, 22], jacob: [-16, -1440, 22],
  engedi: [560, 900, 40], qumran: [515, 500, 30],
  ramla: [-1390, -110, 58], baytjibrin: [-880, 1220, 46], capernaum: [665, -1735, 40], nain: [310, -1700, 36],
  // Egypt and Sinai
  arish: [-2500, 1620, 55], pelusium: [-3100, 1620, 55], damietta: [-3400, 1460, 55], bilbeis: [-3600, 2120, 60],
  cairo: [-3855, 2500, 112], fustat: [-3870, 2765, 75], giza: [-4125, 2765, 45], alexandria: [-4870, 1720, 100],
  sinai: [-2500, 2800, 55], pyramids: [-4330, 2720, 160],
  // Jordan, Syria and Iraq, to Baghdad
  gadara: [1390, -1370, 52], bosra: [2000, -1760, 64], jerash: [1860, -1080, 68], amman: [2020, -520, 72],
  madaba: [1560, 230, 58], shobak: [1240, 1420, 40], petra: [980, 1880, 62], ayla: [-1720, 2230, 50],
  damascus: [2150, -2460, 118], homs: [3050, -2250, 64], hama: [3370, -2650, 60], aleppo: [3600, -3440, 92],
  palmyra: [4310, -2000, 70], raqqa: [4880, -3010, 64],
  hit: [5670, -1410, 66], anbar: [5970, -1300, 60], baghdad: [6600, -1520, 112], samarra: [6480, -2400, 76],
  ctesiphon: [7110, -1070, 46], karbala: [6120, -330, 62], kufa: [6400, 150, 66], najaf: [6260, 470, 60],
  babylon: [6680, -480, 40], qasrhayr: [5220, -1560, 34], machaerus: [1040, 1180, 30],
};
const HIGHWAYS = [
  [[-490, -40], [-640, -60], [-800, -20], [-950, -110], [-1100, -200], [-1400, -130], [-1700, -60]],   // to Jaffa
  [[-1715, -1500], [-1680, -800], [-1700, -60], [-1700, 700], [-1650, 1300]],                        // the coast road
  [[-40, 330], [-25, 342], [-25, 382], [-42, 413], [-55, 470], [-80, 700], [-110, 900], [-100, 1100], [-280, 1400], [-480, 1656]],       // Hebron and Beersheba
  [[-12, -490], [-30, -800], [-50, -1100], [-46, -1440], [-50, -1560], [20, -1680], [190, -1790], [350, -1640], [490, -1450]],   // Nablus and Galilee
  [[190, -1790], [-600, -1660], [-1200, -1570], [-1715, -1500]],                                     // to Acre
  [[-100, 1100], [-900, 1220], [-1650, 1300]],                                                       // Hebron to Gaza
  [[468, 40], [591, 40], [690, 48], [800, 60], [1100, 90], [1290, 100], [1350, 450], [1343, 860], [1344, 940], [1310, 942], [1310, 912]],              // over Jordan to Kerak
  [[440, 40], [428, 95], [428, 200], [440, 300], [455, 435], [485, 482], [515, 500], [578, 900], [580, 1150], [680, 1340]],                         // down the Dead Sea shore
  [[-1650, 1300], [-1900, 1590], [-2500, 1620], [-3100, 1620], [-3350, 1850], [-3600, 2120], [-3760, 2360], [-3855, 2500]],   // the way to Egypt
  [[-3855, 2500], [-3870, 2765], [-3930, 2765], [-4060, 2765], [-4125, 2765], [-4220, 2740]],       // over the Nile to the pyramids
  [[-4125, 2765], [-4250, 2500], [-4380, 2150], [-4620, 1880], [-4854, 1715], [-4870, 1720]],                      // to Alexandria
  [[-3100, 1620], [-3400, 1460]],                                                                   // to Damietta
  [[-2500, 1620], [-2420, 2200], [-2490, 2766]],                                                    // to Mount Sinai
  // Jordan: north from Kerak to Madaba, Amman, Jerash, Gadara and on into Syria
  [[1343, 860], [1450, 560], [1560, 230], [1700, -100], [1850, -340], [2020, -520], [2040, -800], [1860, -1080], [1520, -1250], [1390, -1370], [1660, -1600], [2000, -1760], [2080, -2060], [2150, -2460]],
  // Kerak south to Shobak, Petra and Ayla on the Red Sea; and Ayla from Beersheba
  [[1310, 912], [1280, 1150], [1240, 1420], [1120, 1650], [980, 1880], [620, 2040], [0, 2150], [-800, 2200], [-1350, 2225], [-1700, 2230]],
  [[-480, 1656], [-760, 1900], [-1150, 2080], [-1500, 2180], [-1700, 2230]],
  // Syria: Damascus to Homs, Hama and Aleppo
  [[2150, -2460], [2550, -2400], [2850, -2300], [3050, -2250], [3200, -2470], [3370, -2650], [3460, -2900], [3540, -3180], [3600, -3440]],
  // Homs to Palmyra, and the desert road on to Hit on the Euphrates
  [[3050, -2250], [3450, -2150], [3900, -2070], [4310, -2000], [4750, -1780], [5220, -1560], [5500, -1450], [5670, -1410]],
  // Aleppo east to Raqqa, then down the Euphrates to Hit, Anbar and Baghdad
  [[3600, -3440], [4150, -3620], [4450, -3380], [4880, -3010], [5040, -2720], [5260, -2350], [5440, -1920], [5560, -1650], [5670, -1410]],
  [[5670, -1410], [5830, -1340], [5970, -1300], [6220, -1340], [6440, -1470], [6600, -1520]],
  // Baghdad north along the Tigris to Samarra, and east over the river to Ctesiphon
  [[6600, -1520], [6450, -1760], [6430, -2020], [6460, -2240], [6480, -2400]],
  [[6600, -1520], [6740, -1430], [6860, -1310], [6990, -1200], [7110, -1070]],
  // Baghdad south over the Euphrates to Karbala, Kufa, Najaf and the ruins of Babylon
  [[6600, -1520], [6520, -1320], [6490, -1176], [6370, -850], [6250, -560], [6120, -330], [6200, -130], [6320, -10], [6400, 150], [6330, 320], [6260, 470]],
  [[6320, -10], [6480, -240], [6680, -480]],
];
// the Nile: the river from the south, parting below Cairo into the two mouths of the delta
const NILE = [
  [[-3990, 3560], [-4010, 3050], [-3985, 2765], [-4005, 2500], [-4000, 2250]],
  [[-4000, 2250], [-3840, 2000], [-3640, 1750], [-3500, 1480], [-3490, 1180]],
  [[-4000, 2250], [-4230, 1960], [-4470, 1650], [-4570, 1400], [-4580, 1180]],
];
const nileDist = (x, z) => {
  let best = 1e9;
  if (x > -3300 || x < -4800) return best;
  for (const way of NILE) for (let k = 1; k < way.length; k++) {
    const a = way[k - 1], b = way[k], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return best;
};
/* The two great rivers of the east: the Euphrates past Raqqa, Hit and Anbar, and the Tigris past Samarra,
   Baghdad and Ctesiphon. Their beds are cut below the plain and the water lies at RIVER_Y. */
const RIVER_Y = -1.0;
const RIVERS = [
  [[4450, -3520], [4700, -3300], [4950, -3080], [5180, -2850], [5300, -2580], [5440, -2250], [5580, -1850], [5700, -1500], [5900, -1400], [6180, -1300], [6480, -1180], [6800, -1000], [7150, -800], [7600, -620], [8100, -440], [8500, -300]],
  [[4800, -3760], [5200, -3520], [5600, -3280], [6000, -3060], [6350, -2860], [6650, -2560], [6780, -2220], [6800, -1880], [6800, -1500], [6860, -1300], [6960, -1100], [7150, -850], [7450, -650], [7900, -450], [8500, -250]],
];
const riverDist = (x, z) => {
  let best = 1e9;
  if (x < 4300 || z > 400) return best;
  for (const way of RIVERS) for (let k = 1; k < way.length; k++) {
    const a = way[k - 1], b = way[k], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return best;
};
/* The Jordan: one river from the Sea of Galilee, south down the rift, then east into the Dead Sea.
   The water falls evenly from the level of the lake (-20) to the level of the salt sea (-27). */
const JORDAN = [[706, -1218], [668, -1130], [640, -1040], [618, -930], [600, -820], [590, -700], [582, -580], [588, -460], [600, -350], [606, -240], [598, -130], [588, -30], [592, 70], [604, 160], [620, 230], [650, 290], [700, 325], [770, 365]];
const JORDAN_LEVEL = [-20, -27];
const JORDAN_SEG = (() => {
  let s = 0; const segs = [];
  for (let k = 0; k < JORDAN.length - 1; k++) {
    const [ax, az] = JORDAN[k], [bx, bz] = JORDAN[k + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    segs.push({ ax, az, dx, dz, len, len2: len * len, s0: s }); s += len;
  }
  return { segs, total: s };
})();
function jordanAt(x, z) {   // how far a place is from the river, and how far along it (0 at Galilee, 1 at the Dead Sea)
  if (x < 430 || x > 850 || z < -1240 || z > 400) return { d: 1e9, t: 0 };
  let best = 1e9, along = 0;
  for (const g of JORDAN_SEG.segs) {
    const t = Math.max(0, Math.min(1, ((x - g.ax) * g.dx + (z - g.az) * g.dz) / g.len2));
    const d = Math.hypot(x - g.ax - g.dx * t, z - g.az - g.dz * t);
    if (d < best) { best = d; along = (g.s0 + g.len * t) / JORDAN_SEG.total; }
  }
  return { d: best, t: along };
}
const jordanDist = (x, z) => jordanAt(x, z).d;
const jordanLevel = (x, z) => { const a = jordanAt(x, z); return JORDAN_LEVEL[0] + (JORDAN_LEVEL[1] - JORDAN_LEVEL[0]) * a.t; };
function jordanPoint(t) {   // a point on the river at fraction t, and the way it flows
  const s = Math.max(0, Math.min(1, t)) * JORDAN_SEG.total;
  let g = JORDAN_SEG.segs[JORDAN_SEG.segs.length - 1];
  for (const q of JORDAN_SEG.segs) if (s <= q.s0 + q.len) { g = q; break; }
  const u = Math.max(0, Math.min(1, (s - g.s0) / g.len));
  return [g.ax + g.dx * u, g.az + g.dz * u, g.dx / g.len, g.dz / g.len];
}
const REACHES = [JORDAN];
const FORDS = [[591, 40], [590, -700]];
// still waters: centre, half width, half length, surface, bed
const LAKES = [
  { name: 'Dead Sea', x: 800, z: 800, rx: 175, rz: 520, level: -27, bed: -36 },
  { name: 'Sea of Galilee', x: 725, z: -1450, rx: 180, rz: 240, level: -20, bed: -30 },
];
/* The coast follows the real one as far as the towns allow: the bay of Acre and the headland of Carmel, the
   long straight shore past Jaffa that bends round at Gaza, the Bardawil sands, the bulge of the delta with its two
   river mouths, and the bay east of Alexandria. South of that the gulfs of Suez and Aqaba run down to the Red Sea
   and leave Sinai standing between them as a peninsula. `edge` is the west coast, `north` the north coast of Sinai
   and Egypt; `inland` is how far a place is from the sea, less than nought out on the water. */
const WEST = [[-2200, -1788], [-1850, -1796], [-1680, -1788], [-1500, -1830], [-1400, -1772], [-1290, -1792], [-1185, -1995], [-1100, -1940], [-900, -1872], [-500, -1842],
  [-60, -1814], [350, -1832], [700, -1822], [1000, -1842], [1200, -1868], [1340, -1945], [1500, -2100]];
const COAST = [[-5600, 1990], [-5250, 1845], [-4900, 1640], [-4760, 1575], [-4655, 1660], [-4575, 1270], [-4420, 1405], [-4150, 1225], [-3850, 1345], [-3640, 1300],
  [-3490, 1195], [-3360, 1440], [-3100, 1535], [-2880, 1420], [-2660, 1405], [-2420, 1530], [-2150, 1520], [-1900, 1410], [-1700, 1240]];
// the two gulfs, each a line down its middle with the half width at every point: x, z, half width
const GULFS = [
  { name: 'Gulf of Suez', way: [[-3150, 2070, 26], [-3105, 2260, 85], [-3000, 2580, 115], [-2900, 2900, 140], [-2800, 3180, 185], [-2740, 3700, 240]] },
  { name: 'Gulf of Aqaba', way: [[-1850, 2290, 22], [-1900, 2430, 70], [-2010, 2700, 90], [-2085, 2950, 105], [-2130, 3200, 150], [-2160, 3700, 220]] },
];
const between = (table, v) => {   // where a broken line stands at v
  let k = 1;
  while (k < table.length - 1 && v > table[k][0]) k++;
  const [av, a] = table[k - 1], [bv, b] = table[k], t = Math.max(0, Math.min(1, (v - av) / (bv - av)));
  return a + (b - a) * t;
};
const SEA = {
  level: -15, bed: -24,
  edge: z => between(WEST, z) + Math.sin(z * 0.017) * 9 + Math.sin(z * 0.047) * 4,
  north: x => between(COAST, x) + Math.sin(x * 0.019) * 12 + Math.sin(x * 0.053) * 5,
  // how far from the gulfs and the Red Sea beyond the point of Sinai
  gulf(x, z) {
    if (z < 1950 || x < -3400 || x > -1650) return 1e9;
    const rough = Math.sin(z * 0.031 + x * 0.008) * 9 + Math.sin(x * 0.043 - z * 0.012) * 6;
    let best = 1e9;
    for (const { way } of GULFS) for (let k = 1; k < way.length; k++) {
      const [ax, az, aw] = way[k - 1], [bx, bz, bw] = way[k], dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - aw - (bw - aw) * t);
    }
    if (x > -2850 && x < -2100) best = Math.min(best, 3255 - Math.abs(x + 2470) * 0.55 - z);
    return best + rough;
  },
  inland(x, z) {
    const a = x - SEA.edge(z), land = a >= 90 ? a : Math.max(a, z - SEA.north(x));
    return Math.min(land, SEA.gulf(x, z));
  },
};

const Terrain = (() => {
  const CELL = 4, MINX = -5600, MINZ = -4000, NX = 3451, NZ = 1826, H = new Float32Array(NX * NZ);
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const value = (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
  };
  // rolling hills with smaller folds on them
  const rolls = (x, z) => value(x / 210, z / 210) * 0.62 + value(x / 90 + 31, z / 90 + 7) * 0.28 + value(x / 34 + 5, z / 34 + 53) * 0.1;
  // dry valleys cut where the noise crosses nought
  const wadi = (x, z) => Math.max(0, 1 - Math.abs(value(x / 160 + 77, z / 260 + 19) + value(x / 60, z / 60 + 3) * 0.18) * 7);
  // the side gullies that run down into them
  const gully = (x, z) => Math.max(0, 1 - Math.abs(value(x / 52 + 13, z / 74 + 29) + value(x / 23 + 2, z / 23) * 0.15) * 6);
  // sharp crests with broad hollows between, as rain leaves bare hills (nought to one, about a half on the whole)
  const fold = v => (1 - Math.abs(v)) * (1 - Math.abs(v));
  const crest = (x, z) => fold(value(x / 175 + 3, z / 175 + 41)) * 0.68 + fold(value(x / 68 + 9, z / 68 + 4)) * 0.32;

  // the broad shape: coast, the hill country of Judea, the great rift, and the tableland of Moab
  function broad(x, z) {
    let h = mix(0, -12, smooth(-520, -1350, x));
    // the central hills stand as a long spine down the land
    h += 9 * (1 - smooth(130, 500, Math.abs(x - 40 + value(z / 310, 7) * 90))) * (1 - smooth(1100, 1600, z));
    // the walls of the great rift are ragged, not ruled; the floor of the rift falls with the Jordan, from the Sea of Galilee to the Dead Sea, and the river runs a little below its banks
    const floor = -17 + (-24 + 17) * Math.max(0, Math.min(1, (z + 1218) / 1583));
    h = mix(h, floor, smooth(535, 665, x + value(z / 95, x / 210) * 42));
    h = mix(h, 30, smooth(950, 1190, x + value(z / 76 + 5, x / 160) * 58));
    // the highlands east of the rift: Gilead in the north, the tableland of Moab, and the mountains of Edom
    const gilead = smooth(1020, 1220, x) * (1 - smooth(1850, 2150, x)) * smooth(-1250, -850, z) * (1 - smooth(-150, 100, z));
    const moab = smooth(1000, 1200, x) * (1 - smooth(1800, 2150, x)) * smooth(-350, 0, z) * (1 - smooth(1050, 1350, z));
    const edom = smooth(980, 1160, x) * (1 - smooth(1700, 2050, x)) * smooth(1100, 1400, z);
    const hauran = smooth(1650, 1900, x) * (1 - smooth(2500, 2800, x)) * smooth(-2350, -2050, z) * (1 - smooth(-1300, -1000, z));
    h += gilead * 13 + moab * 12 + edom * 19 + hauran * 5;
    // eastwards: the high plateau of Jordan slowly falls across the Syrian desert to the flat plain of Iraq
    h = mix(h, mix(26, 15, smooth(-1700, -2600, z)), smooth(2000, 3000, x));
    h = mix(h, 12, smooth(2900, 4000, x));
    h = mix(h, 3, smooth(4400, 5600, x));
    return h;
  }
  function relief(x, z) {
    const coast = smooth(-900, -1450, x), rift = smooth(520, 640, x) * (1 - smooth(980, 1150, x)), moab = smooth(1050, 1250, x);
    const desert = Math.max(rift, smooth(1200, 1600, z), smooth(330, 520, x) * smooth(-250, 150, z));
    let amp = 22;
    amp = mix(amp, 2.2, coast);
    amp = mix(amp, 3.5, rift);
    amp = mix(amp, 23, moab);
    const east = smooth(2300, 3400, x), iraq = smooth(4300, 5600, x);
    amp = mix(amp, 10, east);          // the Syrian desert: long low stony hills
    amp = mix(amp, 3.2, iraq);         // the plain of the two rivers: almost flat, with low tells
    // bend the ground a little before reading it, so that no hill is round and no valley straight
    const wx = x + value(x / 260 + 11, z / 260 + 3) * 55, wz = z + value(x / 260 + 47, z / 260 + 91) * 55;
    const hills = rolls(wx, wz), dry = Math.max(desert, moab);
    // more rise than fall, so the hill country stands up round the holy city
    let y = hills * amp * 0.8 + Math.max(0, hills) * amp * 0.35 + (crest(wx, wz) - 0.52) * amp * 0.8;
    y -= (wadi(wx, wz) * (2.5 + 5 * dry) * (1 - iraq * 0.85) + gully(wx, wz) * (0.6 + 2 * dry) * (1 - iraq * 0.8)) * (1 - coast) * (1 - rift * 0.7);
    // the long ridge of Carmel runs out into the sea
    const cx = x + 1930, cz = z + 1185, k = Math.max(0, Math.min(1, (cx * 420 + cz * 140) / 196000));
    y += (25 - k * 7 + value(x / 40, z / 40) * 6) * (1 - smooth(18, 115, Math.hypot(cx - 420 * k, cz - 140 * k)));
    // low dunes behind the beach
    return y + smooth(-1600, -1680, x) * (1 - smooth(-1760, -1800, x)) * Math.abs(value(x / 25, z / 70)) * 1.8;
  }

  // Sinai and Egypt: flat by the sea and along the river, mountains in Sinai, dunes in the western desert
  const egypt = (x, z) => smooth(-1850, -2150, x) * smooth(1350, 1650, z);
  function south(x, z, h) {
    const e = egypt(x, z);
    if (!e) return h;
    const peaks = smooth(2050, 2750, z) * (1 - smooth(-2900, -3350, x)), rough = rolls(x * 1.3, z * 1.3);
    let y = -13 + value(x / 60, z / 60) * 0.3;
    y += peaks * (8 + rough * 16 + Math.max(0, rough) * 18 + crest(x * 1.6, z * 1.6) * 26 - gully(x, z) * 5);
    // the western desert lies in long dunes, each with a sharp back
    y += smooth(-4350, -4700, x) * smooth(1900, 2300, z) * (1.5 + fold(value((x + z * 0.35) / 42, z / 170)) * 7);
    return mix(h, Math.max(y, -13), e);
  }

  // how far each point is from ground already in use
  function spare() {
    const far = new Float32Array(NX * NZ).fill(1e6), abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const take = (x0, z0, x1, z1) => {
      for (let j = Math.round((z0 - MINZ) / CELL); j <= Math.round((z1 - MINZ) / CELL); j++)
        for (let i = Math.round((x0 - MINX) / CELL); i <= Math.round((x1 - MINX) / CELL); i++) far[j * NX + i] = 0;
    };
    for (let n = 0; n < KEEP.length; n++) {
      const v = abc.indexOf(KEEP[n]);
      for (let k = 0; k < 6; k++) {
        if (!(v >> k & 1)) continue;
        const c = n * 6 + k, x = -504 + (c % 126) * 8, z = -504 + Math.floor(c / 126) * 8;
        take(x, z, x + 8, z + 8);
      }
    }
    take(-190, -220, 100, 110);   // the city itself
    const sweep = step => {
      const fromX = step > 0 ? 0 : NX - 1, fromZ = step > 0 ? 0 : NZ - 1;
      for (let j = fromZ; j >= 0 && j < NZ; j += step) for (let i = fromX; i >= 0 && i < NX; i += step) {
        const c = j * NX + i, back = i - step >= 0 && i - step < NX, ahead = i + step >= 0 && i + step < NX;
        let d = far[c];
        if (back) d = Math.min(d, far[c - step] + CELL);
        if (j - step >= 0 && j - step < NZ) {
          d = Math.min(d, far[c - step * NX] + CELL);
          if (back) d = Math.min(d, far[c - step * NX - step] + CELL * 1.414);
          if (ahead) d = Math.min(d, far[c - step * NX + step] + CELL * 1.414);
        }
        far[c] = d;
      }
    };
    sweep(1);
    sweep(-1);
    return far;
  }

  // visit every grid point within a distance of a line
  function along(a, b, reach, fn) {
    const lo = (v, min) => Math.max(0, Math.ceil((v - min) / CELL)), hi = (v, min, n) => Math.min(n - 1, Math.floor((v - min) / CELL));
    const dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz || 1;
    for (let j = lo(Math.min(a[1], b[1]) - reach, MINZ); j <= hi(Math.max(a[1], b[1]) + reach, MINZ, NZ); j++) {
      for (let i = lo(Math.min(a[0], b[0]) - reach, MINX); i <= hi(Math.max(a[0], b[0]) + reach, MINX, NX); i++) {
        const x = MINX + i * CELL, z = MINZ + j * CELL;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2));
        const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
        if (d < reach) fn(j * NX + i, d, t);
      }
    }
  }

  function build() {
    const far = spare();
    for (let j = 0; j < NZ; j++) {
      const z = MINZ + j * CELL;
      for (let i = 0; i < NX; i++) {
        const x = MINX + i * CELL, c = j * NX + i, m = smooth(6, 90, far[c]);
        if (!m) continue;
        const d = SEA.inland(x, z);
        if (d < -60) { H[c] = SEA.bed; continue; }   // open water
        H[c] = south(x, z, broad(x, z) + relief(x, z)) * m;
        if (d < 90) H[c] = mix(Math.min(H[c], SEA.level + 1.2 + d * 0.03), H[c], smooth(20, 90, d));
        if (d < 0) H[c] = mix(SEA.bed, SEA.level + 0.4, smooth(-60, 0, d));
      }
    }
    for (const l of LAKES) {
      for (let j = Math.floor((l.z - l.rz * 1.5 - MINZ) / CELL); j <= (l.z + l.rz * 1.5 - MINZ) / CELL; j++) {
        for (let i = Math.floor((l.x - l.rx * 1.5 - MINX) / CELL); i <= (l.x + l.rx * 1.5 - MINX) / CELL; i++) {
          if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
          const x = MINX + i * CELL, z = MINZ + j * CELL, c = j * NX + i;
          const d = Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz) + value(x / 70, z / 70) * 0.07;
          // the land round a lake stands above its surface, even down in the rift
          const dry = mix(Math.max(H[c], l.level + 0.6), H[c], smooth(1.22, 1.45, d));
          const shaped = d < 1 ? mix(l.bed, l.level + 0.5, smooth(0.7, 1, d)) : mix(l.level + 0.5, dry, smooth(1, 1.16, d));
          if (far[c] > 20) H[c] = shaped;
        }
      }
    }
    // level ground for the towns, each at the height the country has there
    for (const [x, z, r] of Object.values(SITES)) {
      const y = sample(x, z);
      along([x, z], [x, z], r + 60, (c, d) => { H[c] = mix(y, H[c], smooth(r, r + 60, d)); });
    }
    // the beds of the two eastern rivers: cut below the plain, with low banks falling away
    for (const way of RIVERS) for (let k = 0; k < way.length - 1; k++) {
      along(way[k], way[k + 1], 86, (c, d) => { H[c] = Math.min(H[c], mix(-2.8, H[c], smooth(9, 80, d))); });
    }
    // wadis cut deep into the tablelands of Gilead, Moab and Edom, running down toward the rift
    const WADIS = [
      { way: [[1000, 660], [1120, 630], [1250, 650], [1380, 610], [1520, 630], [1700, 600]], depth: 17, reach: 95 },   // Wadi Mujib
      { way: [[1000, 1020], [1140, 1010], [1280, 1040], [1440, 1030], [1620, 1060]], depth: 13, reach: 85 },              // Wadi al-Hasa
      { way: [[1000, -560], [1120, -600], [1240, -660], [1360, -740], [1470, -850]], depth: 11, reach: 80 },              // Wadi Zarqa
      { way: [[990, -950], [1090, -980], [1190, -1040], [1310, -1140], [1420, -1260]], depth: 10, reach: 80 },             // Yarmouk
      { way: [[1220, 1500], [1310, 1540], [1410, 1610], [1520, 1680]], depth: 10, reach: 75 },                            // Wadi Musa
      { way: [[1010, 300], [1110, 310], [1210, 290], [1330, 300]], depth: 8, reach: 65 },                                  // Wadi Nimrin
    ];
    for (const wd of WADIS) for (let k = 0; k < wd.way.length - 1; k++) {
      along(wd.way[k], wd.way[k + 1], wd.reach, (c, d) => { if (far[c] > 4) H[c] -= wd.depth * smooth(wd.reach, wd.reach * 0.22, d); });
    }
    // roads are graded: an even climb, with banks falling away on each side
    for (const way of HIGHWAYS) {
      const points = [], lift = [];
      for (let k = 0; k < way.length - 1; k++) {
        const [a, b] = [way[k], way[k + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20);
        for (let s = 0; s < n; s++) points.push([a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n]);
      }
      points.push(way[way.length - 1]);
      for (const p of points) lift.push(sample(p[0], p[1]));
      for (let pass = 0; pass < 14; pass++) for (let k = 1; k < lift.length - 1; k++) lift[k] = (lift[k - 1] + lift[k] * 2 + lift[k + 1]) / 4;
      for (let k = 0; k < points.length - 1; k++) {
        along(points[k], points[k + 1], 26, (c, d, t) => { if (far[c] > 4) H[c] = mix(mix(lift[k], lift[k + 1], t), H[c], smooth(7, 26, d)); });
      }
    }
    // the bed of the Jordan, cut below the stream, with low banks standing above the water, and shallow gravel fords where the roads cross
    for (let z = -1280; z <= 420; z += CELL) for (let x = 520; x <= 860; x += CELL) {
      const i = (x - MINX) / CELL, j = (z - MINZ) / CELL, c = j * NX + i;
      if (i < 0 || j < 0 || i >= NX || j >= NZ || far[c] <= 4) continue;
      const d = jordanDist(x, z);
      if (d > 64) continue;
      const s = jordanLevel(x, z), ford = FORDS.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 15);
      // the shelf beside the stream is never below the water: it stands at least 2.5 m above it, up to the old ground where that is higher
      H[c] = mix(ford ? s - 0.25 : s - 1.4, Math.max(H[c], s + 2.5), smooth(6, 24, d));
    }
    // the Nile runs level with the sea, so a ship can go up it from either mouth
    for (const way of NILE) for (let k = 0; k < way.length - 1; k++) {
      along(way[k], way[k + 1], 100, (c, d) => {
        H[c] = Math.min(H[c], mix(SEA.level + 1.6, H[c], smooth(46, 100, d)));
        H[c] = Math.min(H[c], mix(SEA.bed + 2, H[c], smooth(22, 40, d)));
      });
    }
  }

  function sample(x, z) {
    const u = Math.max(0, Math.min(NX - 1.001, (x - MINX) / CELL)), v = Math.max(0, Math.min(NZ - 1.001, (z - MINZ) / CELL));
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, c = j * NX + i;
    return mix(mix(H[c], H[c + 1], fu), mix(H[c + NX], H[c + NX + 1], fu), fv);
  }
  const inLake = (l, x, z) => Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz) < 1.14;   // as far as its water is drawn
  // is there water over your head here?
  function wet(x, z) {
    if (platformAt(x, z)) return false;
    // nothing in the west lies this low but the sea and the river
    if (x < -1700 && sample(x, z) < SEA.level - 0.6) return true;
    // the Euphrates and the Tigris in the east
    if (x > 4300 && z < 400 && sample(x, z) < RIVER_Y - 0.7 && riverDist(x, z) < 36) return true;
    return LAKES.some(l => inLake(l, x, z) && sample(x, z) < l.level - 0.6);
  }
  build();
  return { sample, wet, inLake, noise: value, hash, smooth, mix, nileDist, riverDist, RIVER_Y, jordanDist, jordanLevel, jordanPoint };
})();
