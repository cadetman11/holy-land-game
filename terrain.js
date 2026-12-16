'use strict';
/* The lie of the whole land, from the sea to the hills of Moab. A grid of heights is worked out once as the
   game loads: the broad shape of the country, hills and wadis over it, then level ground for the towns,
   graded roads and the beds of the waters. Everywhere something already stood stays at height nought. */
const BOUNDS = { x0: -12000, x1: 13000, z0: -9600, z1: 8600 };   // the edges of the land you can walk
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
  // Upper Egypt along the Nile
  aswan: [-3180, 6200, 72], luxor: [-3290, 5200, 76], qus: [-3250, 4860, 54], asyut: [-3410, 4200, 66], minya: [-3540, 3860, 62], benisuef: [-3740, 3630, 58],
  // The Red Sea and the Hijaz
  jeddah: [-640, 4800, 82], yanbu: [-1440, 4030, 74], mecca: [-250, 5260, 92], taif: [-50, 4860, 72], tabuk: [-900, 3300, 68],
  // The Persian Gulf and southern Iraq
  basra: [7420, 310, 88], ubulla: [7795, 830, 72], qatif: [7800, 1250, 74], hormuz: [9180, 2800, 80],
  // Anatolia
  konya: [-1150, -6320, 82], antalya: [-2900, -5900, 82], alanya: [-2000, -5450, 68], kayseri: [1200, -6400, 78], sivas: [3200, -6600, 76], tarsus: [-250, -4700, 78],
  // Cyprus
  nicosia: [-2500, -4300, 82], famagusta: [-2000, -4170, 72], limassol: [-2600, -4050, 72], paphos: [-3000, -4100, 68],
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
  // up the Nile: Beni Suef, Minya, Asyut, Qus, Luxor and Aswan
  [[-3855, 2500], [-3860, 2900], [-3800, 3350], [-3740, 3630], [-3540, 3860], [-3410, 4200], [-3300, 4550], [-3250, 4860], [-3290, 5200], [-3210, 5700], [-3180, 6200]],
  // from Ayla along the incense road: Tabuk, Yanbu, Jeddah, Mecca and Taif
  [[-1720, 2230], [-1300, 2550], [-900, 2860], [-900, 3300], [-1000, 3650], [-1200, 3850], [-1440, 4030], [-1150, 4250], [-900, 4500], [-760, 4700], [-640, 4800], [-500, 4950], [-380, 5110], [-250, 5260], [-160, 5090], [-50, 4860]],
  // the road down to Basra and round the Persian Gulf
  [[6260, 470], [6800, 430], [7150, 340], [7420, 310], [7600, 250], [8000, 300], [8300, 500], [8650, 900], [8850, 1500], [8920, 2100], [9180, 2800]],
  [[7420, 310], [7500, 520], [7750, 660], [7850, 920], [7800, 1250]],
  // Anatolia: Aleppo to Tarsus, the south coast and the high plateau
  [[3600, -3440], [3200, -3700], [2700, -4000], [2100, -4200], [1400, -4350], [700, -4520], [150, -4650], [-250, -4700]],
  [[-250, -4700], [-550, -4900], [-900, -5060], [-1250, -5200], [-1600, -5320], [-2000, -5450]],
  [[-2000, -5450], [-2250, -5650], [-2550, -5800], [-2900, -5900]],
  [[-2900, -5900], [-2600, -6100], [-2200, -6270], [-1800, -6340], [-1450, -6350], [-1150, -6320]],
  [[-1150, -6320], [-700, -6450], [-150, -6500], [350, -6520], [800, -6480], [1200, -6400]],
  [[1200, -6400], [1700, -6500], [2200, -6600], [2700, -6650], [3200, -6600]],
  [[-250, -4700], [100, -5100], [400, -5600], [700, -6000], [1000, -6300], [1200, -6400]],
  // Cyprus: roads from Nicosia to its three harbours
  [[-2500, -4300], [-2300, -4200], [-2000, -4170]],
  [[-2500, -4300], [-2550, -4180], [-2600, -4050]],
  [[-2500, -4300], [-2770, -4220], [-3000, -4100]],
  [[-2600, -4050], [-2800, -4080], [-3000, -4100]],
  // short harbour roads to the new quays and shipyards
  [[-640, 4800], [-740, 4790], [-838, 4750]], [[-1440, 4030], [-1540, 4040], [-1636, 4050]], [[-1720, 2230], [-1825, 2260]],
  [[7420, 310], [7705, 500]], [[7795, 830], [7893, 840]], [[7800, 1250], [7917, 1245]], [[9180, 2800], [9100, 2800]],
  [[-2900, -5900], [-2900, -5634]], [[-2000, -5450], [-2000, -5210]], [[-250, -4700], [-380, -4600], [-450, -4479]],
  [[-2000, -4170], [-1800, -4170]], [[-2600, -4050], [-2600, -3855]], [[-3000, -4100], [-3180, -4100], [-3272, -4100]],
  [[-3180, 6200], [-3211, 6200]], [[-3290, 5200], [-3345, 5200]], [[-3250, 4860], [-3278, 4860]], [[-3410, 4200], [-3445, 4200]], [[-3540, 3860], [-3582, 3860]], [[-3740, 3630], [-3773, 3630]],
];
// the Nile: the river from the south, parting below Cairo into the two mouths of the delta
const NILE = [
  [[-3260, 8500], [-3290, 7350], [-3260, 6250], [-3300, 5900], [-3370, 5550], [-3400, 5200], [-3330, 4880], [-3370, 4550], [-3500, 4200], [-3620, 3880], [-3800, 3660], [-3930, 3520], [-4010, 3050], [-3985, 2765], [-4005, 2500], [-4000, 2250]],
  [[-4000, 2250], [-3840, 2000], [-3640, 1750], [-3500, 1480], [-3490, 1180]],
  [[-4000, 2250], [-4230, 1960], [-4470, 1650], [-4570, 1400], [-4580, 1180]],
];
const nileDist = (x, z) => {
  let best = 1e9;
  if (x > -2900 || x < -4900) return best;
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
  [[4450, -3520], [4700, -3300], [4950, -3080], [5180, -2850], [5300, -2580], [5440, -2250], [5580, -1850], [5700, -1500], [5900, -1400],
    [6100, -1240], [6220, -920], [6260, -650], [6360, -460], [6540, -390], [6720, -450], [6900, -360], [7090, -180], [7270, 50], [7400, 150], [7500, 240], [7560, 330], [7680, 400], [7800, 455], [7885, 520], [7880, 580], [7865, 600]],
  [[4750, -3950], [5100, -3700], [5480, -3400], [5850, -3110], [6180, -2870], [6450, -2660], [6620, -2360], [6650, -2050], [6700, -1800], [6790, -1600],
    [6880, -1400], [7020, -1260], [7180, -1180], [7300, -1050], [7380, -850], [7460, -620], [7540, -400], [7630, -180], [7710, 30], [7760, 200], [7810, 380], [7860, 470], [7910, 530], [7900, 590], [7875, 600]],
];
const riverDist = (x, z) => {
  let best = 1e9;
  if (x < 4300 || z > 620) return best;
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
/* The lie of the Middle East, as one set of coasts: the Great Sea from Libya to the Levant and round the south
   of Anatolia, the Black Sea, the Caspian, Cyprus and Crete, the Red Sea with Suez and Aqaba round Sinai, the
   Persian Gulf and the Gulf of Oman, and the Gulf of Aden and the Arabian Sea round Arabia and Persia.
   `edge` is the west coast of the Levant, `north` the north coast of Egypt and Sinai; `inland` is how far a
   place is from any sea, less than nought out on the water. */
// Levant coast: x = edge(z). Keeps the old shore from Acre south, and bends east going north to the Cilician corner.
const WEST = [[-4350, -250], [-4150, -430], [-3900, -680], [-3600, -940], [-3300, -1180], [-3000, -1380], [-2700, -1560], [-2400, -1720], [-2120, -1840],
  [-1900, -1950], [-1700, -1910], [-1550, -1980], [-1330, -2110], [-1200, -1870], [-1060, -1800], [-860, -1860], [-600, -1820], [-350, -1880], [-60, -1865], [160, -1800], [430, -1835], [700, -1890], [960, -1800], [1140, -1795], [1270, -1830], [1350, -1790]];
// North coast of Egypt and Libya: z = north(x), sea to the north
const COAST = [[-12000, 2500], [-11200, 2150], [-10400, 1900], [-9600, 1820], [-9000, 1990], [-8400, 2040], [-7800, 1800], [-7200, 1640], [-6600, 1680], [-6100, 1580], [-5700, 1500], [-5400, 1510], [-5100, 1540], [-4950, 1550], [-4870, 1560], [-4800, 1572], [-4700, 1470], [-4620, 1310], [-4500, 1250], [-4300, 1210], [-4050, 1170], [-3850, 1200], [-3600, 1285], [-3430, 1320], [-3250, 1390], [-3100, 1475], [-2900, 1505], [-2650, 1510], [-2400, 1525], [-2150, 1520], [-1950, 1460], [-1830, 1345]];
// Southern coast of Anatolia: z = south(x), sea to the south
const TURK = [[-4500, -5000], [-4400, -5100], [-4200, -5300], [-3950, -5520], [-3700, -5680], [-3450, -5750], [-3200, -5740], [-2950, -5650], [-2700, -5620], [-2450, -5540], [-2200, -5360], [-1950, -5160], [-1700, -4980], [-1450, -4820], [-1200, -4690], [-950, -4590], [-700, -4520], [-450, -4450], [-250, -4370]];
// Southern coast of Europe, from Italy to Greece: z = euro(x), sea to the south
const EURO = [[-12000, -4900], [-11300, -5050], [-10600, -4950], [-10100, -5200], [-9700, -5500], [-9350, -5400], [-9000, -5750], [-8650, -5650], [-8300, -5900], [-7950, -5700], [-7600, -5950], [-7300, -6150], [-7000, -6000], [-6700, -6200], [-6400, -6050], [-6100, -6150], [-5850, -6350], [-5600, -6150], [-5400, -6300], [-5200, -6100], [-4950, -5900], [-4700, -5650], [-4500, -5200]];
const between = (table, v) => {   // where a broken line stands at v
  let k = 1;
  while (k < table.length - 1 && v > table[k][0]) k++;
  const [av, a] = table[k - 1], [bv, b] = table[k], t = Math.max(0, Math.min(1, (v - av) / (bv - av)));
  return a + (b - a) * t;
};
const waveZ = (z, ph = 0) => Math.sin(z * 0.017 + ph) * 15 + Math.sin(z * 0.047 + 1.2 + ph) * 6 + Math.sin(z * 0.101 + 0.4 + ph) * 2.5;
const waveX = (x, ph = 0) => Math.sin(x * 0.019 + ph) * 13 + Math.sin(x * 0.053 + 2 + ph) * 6 + Math.sin(x * 0.113 + 1 + ph) * 3;
// layered sea noise: broad bays and headlands, then coves and points down to the smallest
const wave = (x, z) => Math.sin(x * 0.0024 + z * 0.0029 + 0.7) * 0.34 + Math.sin(x * 0.0061 - z * 0.0053 + 2.1) * 0.24
  + Math.sin(x * 0.0145 + z * 0.0107 + 1.3) * 0.21 + Math.sin(x * 0.033 - z * 0.025 + 0.4) * 0.12
  + Math.sin(x * 0.079 + z * 0.061 + 2.5) * 0.06 + Math.sin(x * 0.19 - z * 0.16) * 0.03;

// closed seas and islands: signed distance to a polygon (negative inside), skipped outside its box
function polygon(pts) {
  const seg = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1];
    seg.push([a[0], a[1], b[0], b[1], dx, dz, 1 / Math.hypot(dx, dz)]);
    x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]);
  }
  return { seg, x0, x1, z0, z1 };
}
function polyDist(p, x, z, pad = 40) {
  if (x < p.x0 - pad || x > p.x1 + pad || z < p.z0 - pad || z > p.z1 + pad) return 1e9;
  let inside = false, best = 1e18;
  for (const [ax, az, bx, bz, dx, dz, inv] of p.seg) {
    if ((az > z) !== (bz > z) && x < ax + dx * (z - az) / dz) inside = !inside;
    let t = ((x - ax) * dx + (z - az) * dz) * inv * inv;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ddx = x - ax - dx * t, ddz = z - az - dz * t, d = ddx * ddx + ddz * ddz;
    if (d < best) best = d;
  }
  best = Math.sqrt(best);
  return inside ? -best : best;
}
// long channels with a half width at every point: gulfs, the Red Sea, the ocean
function channel(pts) {   // [x, z, halfWidth]
  const seg = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let k = 1; k < pts.length; k++) {
    const [ax, az, aw] = pts[k - 1], [bx, bz, bw] = pts[k];
    seg.push([ax, az, bx, bz, bx - ax, bz - az, 1 / Math.hypot(bx - ax, bz - az), aw, bw - aw]);
    x0 = Math.min(x0, ax - aw, bx - bw); x1 = Math.max(x1, ax + aw, bx + bw);
    z0 = Math.min(z0, az - aw, bz - bw); z1 = Math.max(z1, az + aw, bz + bw);
  }
  return { seg, x0: x0 - 40, x1: x1 + 40, z0: z0 - 40, z1: z1 + 40 };
}
function channelDist(c, x, z) {
  if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) return 1e9;
  let best = 1e18;
  for (const [ax, az, bx, bz, dx, dz, inv, aw, dw] of c.seg) {
    let t = ((x - ax) * dx + (z - az) * dz) * inv * inv;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ddx = x - ax - dx * t, ddz = z - az - dz * t;
    const v = Math.sqrt(ddx * ddx + ddz * ddz) - aw - dw * t;
    if (v < best) best = v;
  }
  return best;
}

// Black Sea, north of Anatolia, with the peninsula of Crimea on its northern shore
const BLACK = polygon([
  [-1500, -8350], [-1800, -8650], [-1800, -9000], [-1400, -9300], [-700, -9440], [200, -9450], [1100, -9400], [1700, -9300],
  [2300, -9350], [2900, -9280], [3600, -9300], [4200, -9100], [4650, -8800], [4800, -8400], [4700, -8050], [4400, -7750],
  [3900, -7580], [3300, -7480], [2600, -7520], [1900, -7460], [1200, -7520], [500, -7560], [-100, -7660], [-700, -7850], [-1150, -8080],
]);
const CRIMEA = polygon([[1800, -9420], [2700, -9420], [2650, -9200], [2550, -9080], [2420, -8950], [2300, -9000], [2200, -9120], [1950, -9180], [1760, -9280]]);
// Caspian Sea, tall and narrow, with a hooked southern end
const CASPIAN = polygon([
  [7050, -9250], [7350, -9380], [7900, -9420], [8450, -9350], [8780, -9080], [8960, -8750], [8780, -8420], [8480, -8120], [8420, -7780],
  [8620, -7350], [8780, -6850], [8820, -6250], [8680, -5650], [8450, -5120], [8260, -4700], [8150, -4230], [7850, -3980], [7550, -3930],
  [7350, -4080], [7250, -4380], [7400, -4780], [7600, -5180], [7750, -5620], [7650, -6060], [7400, -6500], [7250, -7000], [7300, -7500],
  [7150, -8000], [7150, -8500], [7000, -8850], [7000, -9100],
]);
// the sea between Greece and Asia Minor, joining the Black Sea through the straits
const AEGEAN = polygon([
  [-5050, -9050], [-4700, -9150], [-4380, -8920], [-4480, -8480], [-4230, -8100], [-4380, -7600], [-4100, -7150], [-4350, -6650],
  [-4200, -6150], [-4400, -5650], [-4750, -5500], [-5100, -5750], [-4950, -6250], [-5200, -6800], [-5050, -7400], [-5250, -7950], [-5150, -8450],
]);
// Cyprus, with its long north-eastern Karpass peninsula, and Crete far out in the Great Sea
const CYPRUS = polygon([
  [-3120, -3960], [-3000, -3895], [-2820, -3855], [-2620, -3825], [-2420, -3850], [-2220, -3860], [-2040, -3890], [-1940, -3970],
  [-1880, -4070], [-1778, -4158], [-1768, -4248], [-1720, -4350], [-1650, -4450], [-1580, -4520], [-1640, -4390], [-1750, -4280],
  [-1880, -4230], [-2000, -4280], [-2140, -4340], [-2280, -4400], [-2440, -4440], [-2600, -4420], [-2760, -4370], [-2920, -4320],
  [-3080, -4270], [-3230, -4220], [-3340, -4140], [-3240, -4040],
]);
const CRETE = polygon([
  [-6420, -4380], [-6160, -4270], [-5820, -4220], [-5460, -4180], [-5110, -4250], [-4910, -4390], [-5050, -4520],
  [-5390, -4580], [-5740, -4530], [-6080, -4570], [-6340, -4490],
]);
// small islands of the Aegean
const ISLETS = [
  polygon([[-4920, -6100], [-4800, -5980], [-4720, -6080], [-4800, -6220]]),
  polygon([[-5000, -6900], [-4830, -6800], [-4750, -6930], [-4890, -7060]]),
  polygon([[-4780, -7560], [-4570, -7480], [-4490, -7620], [-4670, -7710]]),
  polygon([[-4560, -6560], [-4420, -6470], [-4340, -6580], [-4470, -6680]]),
];
// signed distance to an island: positive inside, a shallow shelf outside, and no effect far away
function islandField(p, x, z, pad, amp) {
  if (x < p.x0 - pad || x > p.x1 + pad || z < p.z0 - pad || z > p.z1 + pad) return -1e9;
  const d = polyDist(p, x, z, pad);
  if (d >= pad) return -1e9;
  if (d > 0) return -d;
  return -d + wave(x * 1.6 + 30, z * 1.6 - 10) * amp;
}
// the straits from the Aegean to the Black Sea, widening at the Sea of Marmara
const STRAIT = channel([[-4750, -8650, 60], [-4450, -8800, 55], [-4100, -8750, 45], [-3850, -8550, 40], [-3650, -8350, 45], [-3500, -8180, 120], [-3300, -8150, 150], [-3100, -8180, 90], [-2900, -8140, 32], [-2600, -8080, 26], [-2300, -8160, 26], [-2000, -8220, 28], [-1750, -8230, 35], [-1550, -8280, 60]]);
// the Red Sea: two arms round Sinai, then the long sea running south-east
const SUEZ = channel([[-3270, 2130, 14], [-3200, 2260, 30], [-3100, 2440, 52], [-2990, 2670, 78], [-2880, 2940, 100], [-2750, 3210, 120], [-2590, 3420, 145], [-2420, 3600, 170]]);
const AQABA = channel([[-1870, 2250, 36], [-1862, 2360, 40], [-1880, 2500, 47], [-1920, 2670, 60], [-1980, 2860, 74], [-2060, 3060, 90], [-2160, 3260, 108], [-2270, 3440, 132], [-2370, 3600, 155], [-2430, 3720, 175]]);
const REDSEA = channel([[-2380, 3620, 175], [-2170, 3850, 190], [-1880, 4100, 198], [-1560, 4370, 206], [-1240, 4660, 218], [-940, 4980, 232], [-660, 5340, 252], [-360, 5710, 274], [20, 6080, 300], [450, 6430, 326], [920, 6750, 348], [1430, 7060, 370], [1950, 7350, 380], [2500, 7680, 360]]);
// Persian Gulf from the mouths of Iraq past Qatif and Hormuz, then the Gulf of Oman
const GULF = channel([[7705, 555, 46], [7815, 590, 68], [7945, 655, 88], [8018, 790, 115], [8060, 980, 160], [8145, 1110, 190], [8145, 1300, 215], [8220, 1540, 235], [8300, 1800, 250], [8420, 2040, 260], [8540, 2270, 262], [8670, 2500, 250], [8790, 2710, 240], [8860, 2850, 225], [9000, 3010, 175], [9260, 3070, 180], [9580, 3150, 230], [9950, 3270, 320], [10400, 3450, 450], [11000, 3750, 650], [11700, 4150, 880], [12600, 4700, 1150], [13400, 5300, 1300]]);
// Gulf of Aden and the Arabian Sea, which wrap round Arabia and Persia
const ADEN = channel([[2330, 7590, 230], [2800, 7690, 255], [3450, 7720, 275], [4200, 7700, 300], [5050, 7770, 340], [5850, 7920, 405], [6600, 8170, 520], [7250, 8500, 720], [8000, 8920, 1000]]);
const ARABIAN = channel([[9300, 3030, 150], [9700, 3140, 220], [10150, 3320, 320], [10600, 3600, 440], [11050, 4050, 600], [11350, 4700, 760], [11400, 5600, 900], [11100, 6600, 1050], [10400, 7600, 1150], [9400, 8400, 1250], [8400, 9000, 1300], [7400, 9300, 1300]]);
const QATAR = channel([[8125, 1990, 90], [8180, 1870, 65], [8220, 1760, 42], [8235, 1690, 26]]);   // a thumb of land in the Gulf

const SEA = {
  level: -15, bed: -24,
  edge: z => between(WEST, z) + waveZ(z),
  north: x => between(COAST, x) + waveX(x, 0.4),
  south: x => between(TURK, x) + waveX(x, 1.3),
  euro: x => between(EURO, x) + waveX(x, 2.2) + Math.sin(x * 0.0083 + 1.1) * 55,
  cyprus: (x, z) => islandField(CYPRUS, x, z, 320, 9),
  crete: (x, z) => islandField(CRETE, x, z, 320, 8),
  crimea: (x, z) => islandField(CRIMEA, x, z, 320, 6),
  islets(x, z) {
    let m = -1e9;
    for (const p of ISLETS) m = Math.max(m, islandField(p, x, z, 320, 2));
    return m;
  },
  // signed distance to the sea: negative in water, positive on land, with a jagged, many-scaled coast
  inland(x, z) {
    const rough = amp => wave(x, z) * amp + Math.sin(x * 0.33 + z * 0.27) * amp * 0.14;
    let s = 1e9;
    if (z > -4350 && z < 1360) s = Math.min(s, x - SEA.edge(z) + rough(17));              // the Great Sea west of the Levant
    if (x > -4500 && x < -250 && z <= -4350) s = Math.min(s, SEA.south(x) - z + rough(18)); // sea south of Anatolia
    if (x < -4400 && z < 1200) s = Math.min(s, SEA.euro(x) - z + rough(22));              // sea south of Europe
    if (x < -1900 && z > 1000) s = Math.min(s, z - SEA.north(x) + rough(15));             // sea north of Egypt and Libya
    if (x > -1550 && x < 5000 && z > -9580 && z < -7200) s = Math.min(s, polyDist(BLACK, x, z, 55) + rough(26));
    if (x > 6900 && x < 9100 && z > -9500 && z < -3800) s = Math.min(s, polyDist(CASPIAN, x, z, 55) + rough(26));
    if (x > -5400 && x < -4050 && z > -9250 && z < -5350) s = Math.min(s, polyDist(AEGEAN, x, z, 55) + rough(16));
    s = Math.min(s, channelDist(STRAIT, x, z) + rough(10));
    s = Math.min(s, channelDist(SUEZ, x, z) + rough(8), channelDist(AQABA, x, z) + rough(7), channelDist(REDSEA, x, z) + rough(15),
      channelDist(GULF, x, z) + rough(13), channelDist(ADEN, x, z) + rough(13), channelDist(ARABIAN, x, z) + rough(22));
    s = Math.min(s, channelDist(QATAR, x, z) - 16);   // the Qatar peninsula rises from the western shore of the Gulf
    s = Math.max(s, SEA.cyprus(x, z) - 14, SEA.crete(x, z) - 14, SEA.crimea(x, z) - 10, SEA.islets(x, z) - 4);
    return s;
  },
};

const Terrain = (() => {
  const CELL = 8, MINX = -12200, MINZ = -9800, NX = 3175, NZ = 2325, H = new Float32Array(NX * NZ);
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

  // the dry south: the Hijaz and the Arabian shore, and the high plateau of Anatolia
  function arabia(x, z, h) {
    const a = smooth(-1850, -1480, x) * smooth(2100, 2600, z);
    if (a <= 0) return h;
    const ridge = Math.max(0, crest(x * 1.35, z * 1.35) - 0.46) * 30;
    const rolling = (rolls(x * 1.2, z * 1.2) * 0.5 + 0.5) * 12;
    const plain = 3 + 7 * smooth(-1000, -350, x);
    return mix(h, Math.max(1.8, plain + rolling + ridge), a);
  }
  function anatolia(x, z, h) {
    const a = smooth(-4000, -4450, z) * smooth(-4500, -3950, x) * (1 - smooth(6000, 6500, x));
    if (a <= 0) return h;
    const high = smooth(-200, 1800, x) * (1 - smooth(3600, 4800, x));
    const rolling = (rolls(x * 1.15, z * 1.15) * 0.5 + 0.5) * 14;
    const ridge = Math.max(0, crest(x * 1.3, z * 1.3) - 0.48) * 38;
    return mix(h, 15 + high * 9 + rolling + ridge, a);
  }
  // the hills of Europe, from Italy and the Balkans to Greece, north of the Great Sea
  function europe(x, z, h) {
    const a = smooth(-4500, -5600, z) * (1 - smooth(-4700, -4000, x));
    if (a <= 0) return h;
    const rolling = (rolls(x * 1.15, z * 1.15) * 0.5 + 0.5) * 13;
    const ridge = Math.max(0, crest(x * 1.3, z * 1.3) - 0.48) * 32;
    return mix(h, 13 + rolling + ridge, a);
  }
  // the plateau of Persia, between the Caspian and the Gulf, with long dry ranges
  function persia(x, z, h) {
    const a = smooth(6700, 7700, x) * smooth(-5600, -4500, z) * (1 - smooth(2700, 3600, z));
    if (a <= 0) return h;
    const rolling = (rolls(x * 1.1, z * 1.1) * 0.5 + 0.5) * 12;
    const ridge = Math.max(0, crest(x * 1.25, z * 1.25) - 0.46) * 30;
    return mix(h, 18 + rolling + ridge, a);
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
        H[c] = persia(x, z, anatolia(x, z, europe(x, z, arabia(x, z, south(x, z, broad(x, z) + relief(x, z)))))) * m;
        if (d < 90) H[c] = mix(Math.min(H[c], SEA.level + 1.2 + d * 0.03), H[c], smooth(20, 90, d));
        if (d < 0) H[c] = mix(SEA.bed, SEA.level + 0.4, smooth(-60, 0, d));
      }
    }
    // raise Cyprus, Crete, the peninsula of Crimea and the Aegean islets from the sea, with their own hills
    for (const [isle, top, jx0, jx1, jz0, jz1] of [[SEA.cyprus, 11, -3420, -1500, -4600, -3740], [SEA.crete, 7, -6500, -4830, -4660, -4110], [SEA.crimea, 8, 1700, 2800, -9500, -8850], [SEA.islets, 5, -5000, -4300, -7800, -5900]]) {
      for (let j = Math.max(0, Math.floor((jz0 - MINZ) / CELL)); j <= Math.min(NZ - 1, Math.ceil((jz1 - MINZ) / CELL)); j++) {
        for (let i = Math.max(0, Math.floor((jx0 - MINX) / CELL)); i <= Math.min(NX - 1, Math.ceil((jx1 - MINX) / CELL)); i++) {
          const x = MINX + i * CELL, z = MINZ + j * CELL, c = j * NX + i, d = isle(x, z);
          if (d <= 0) continue;
          const upland = (rolls(x * 1.5, z * 1.5) * 0.5 + 0.5) * 8 + Math.max(0, crest(x * 1.6, z * 1.6) - 0.5) * 22;
          H[c] = SEA.level + 1.0 + smooth(0, 26, d) * (top - 3) + smooth(24, 150, d) * upland;
        }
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
    for (let j = Math.ceil((-1280 - MINZ) / CELL); j <= Math.floor((420 - MINZ) / CELL); j++) for (let i = Math.ceil((520 - MINX) / CELL); i <= Math.floor((860 - MINX) / CELL); i++) {
      const x = MINX + i * CELL, z = MINZ + j * CELL, c = j * NX + i;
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
    // the sea, the gulfs, the Red Sea, the Persian Gulf and the Nile
    if ((SEA.inland(x, z) < 0 || nileDist(x, z) < 48) && sample(x, z) < SEA.level - 0.6) return true;
    // the Euphrates and the Tigris in the east
    if (x > 4300 && z < 620 && sample(x, z) < RIVER_Y - 0.7 && riverDist(x, z) < 36) return true;
    return LAKES.some(l => inLake(l, x, z) && sample(x, z) < l.level - 0.6);
  }
  build();
  return { sample, wet, inLake, noise: value, hash, smooth, mix, nileDist, riverDist, RIVER_Y, jordanDist, jordanLevel, jordanPoint };
})();
