'use strict';
/* The lie of the whole land, from the sea to the hills of Moab. A grid of heights is worked out once as the
   game loads: the broad shape of the country, hills and wadis over it, then level ground for the towns,
   graded roads and the beds of the waters. Everywhere something already stood stays at height nought. */
const LIMIT = 1990;   // the edge of the land you can walk

// ground already in use round Jerusalem, one bit to each eight paces
const KEEP = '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';

// towns and places: where they are, and how wide a stretch of level ground they need
const SITES = {
  jaffa: [-1715, -60, 75], lydda: [-1100, -200, 65], ascalon: [-1710, 700, 70], gaza: [-1650, 1300, 70], acre: [-1715, -1500, 80],
  latrun: [-800, -75, 50], hebron: [-100, 1100, 90], beersheba: [-500, 1650, 55], nablus: [-50, -1560, 75], nazareth: [190, -1790, 60],
  tiberias: [485, -1450, 60], kerak: [1310, 900, 70], nebo: [1290, 100, 45], rachel: [-78, 470, 22], jacob: [-16, -1440, 22],
  engedi: [560, 900, 40], qumran: [515, 500, 30],
};
const HIGHWAYS = [
  [[-490, -40], [-640, -60], [-800, -20], [-950, -110], [-1100, -200], [-1400, -130], [-1700, -60]],   // to Jaffa
  [[-1715, -1500], [-1680, -800], [-1700, -60], [-1700, 700], [-1650, 1300]],                        // the coast road
  [[-40, 330], [-55, 470], [-80, 700], [-110, 900], [-100, 1100], [-280, 1400], [-500, 1650]],       // Hebron and Beersheba
  [[-12, -490], [-30, -800], [-50, -1100], [-30, -1440], [-50, -1560], [20, -1680], [190, -1790], [350, -1640], [490, -1450]],   // Nablus and Galilee
  [[190, -1790], [-600, -1660], [-1200, -1570], [-1715, -1500]],                                     // to Acre
  [[-100, 1100], [-900, 1220], [-1650, 1300]],                                                       // Hebron to Gaza
  [[468, 40], [520, 40], [800, 60], [1100, 90], [1290, 100], [1350, 450], [1310, 900]],              // over Jordan to Kerak
  [[440, 40], [450, 250], [515, 500], [560, 900], [580, 1150], [680, 1340]],                         // down the Dead Sea shore
];
// the Jordan below and above the old stretch of river by Jericho
const REACHES = [
  [[700, -1270], [690, -1100], [640, -900], [530, -640], [485, -500]],
  [[485, 420], [540, 470], [640, 470], [720, 460]],
];
const FORDS = [[600, -790], [485, 40]];
// still waters: centre, half width, half length, surface, bed
const LAKES = [
  { name: 'Dead Sea', x: 800, z: 800, rx: 175, rz: 520, level: -27, bed: -36 },
  { name: 'Sea of Galilee', x: 725, z: -1450, rx: 180, rz: 240, level: -20, bed: -30 },
];
const SEA = { level: -15, bed: -24, edge: z => -1810 + Math.sin(z * 0.006) * 22 + Math.sin(z * 0.017) * 9 };

const Terrain = (() => {
  const CELL = 4, MIN = -2200, N = 1101, H = new Float32Array(N * N);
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

  // the broad shape: coast, the hill country of Judea, the great rift, and the tableland of Moab
  function broad(x, z) {
    let h = mix(0, -12, smooth(-520, -1350, x));
    h = mix(h, -24, smooth(530, 700, x));
    h = mix(h, 26, smooth(960, 1240, x));
    return h;
  }
  function relief(x, z) {
    const coast = smooth(-900, -1450, x), rift = smooth(520, 640, x) * (1 - smooth(980, 1150, x)), moab = smooth(1050, 1250, x);
    const desert = Math.max(rift, smooth(1200, 1600, z), smooth(330, 520, x) * smooth(-250, 150, z));
    let amp = 19;
    amp = mix(amp, 3, coast);
    amp = mix(amp, 3.5, rift);
    amp = mix(amp, 17, moab);
    const hills = rolls(x, z);
    // more rise than fall, so the hill country stands up round the holy city
    return (hills * amp + Math.max(0, hills) * amp * 0.35) - wadi(x, z) * 5 * Math.max(desert, moab) * (1 - coast);
  }

  // how far each point is from ground already in use
  function spare() {
    const far = new Float32Array(N * N).fill(1e6), abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const cell = v => Math.round((v - MIN) / CELL);
    const take = (x0, z0, x1, z1) => { for (let j = cell(z0); j <= cell(z1); j++) for (let i = cell(x0); i <= cell(x1); i++) far[j * N + i] = 0; };
    for (let n = 0; n < KEEP.length; n++) {
      const v = abc.indexOf(KEEP[n]);
      for (let k = 0; k < 6; k++) {
        if (!(v >> k & 1)) continue;
        const c = n * 6 + k, x = -504 + (c % 126) * 8, z = -504 + Math.floor(c / 126) * 8;
        take(x, z, x + 8, z + 8);
      }
    }
    take(-190, -220, 100, 110);   // the city itself
    const sweep = (from, to, step) => {
      for (let j = from; j !== to; j += step) for (let i = from; i !== to; i += step) {
        const c = j * N + i;
        let d = far[c];
        if (i - step >= 0 && i - step < N) d = Math.min(d, far[c - step] + CELL);
        if (j - step >= 0 && j - step < N) {
          d = Math.min(d, far[c - step * N] + CELL);
          if (i - step >= 0 && i - step < N) d = Math.min(d, far[c - step * N - step] + CELL * 1.414);
          if (i + step >= 0 && i + step < N) d = Math.min(d, far[c - step * N + step] + CELL * 1.414);
        }
        far[c] = d;
      }
    };
    sweep(0, N, 1);
    sweep(N - 1, -1, -1);
    return far;
  }

  // visit every grid point within a distance of a line
  function along(a, b, reach, fn) {
    const lo = v => Math.max(0, Math.ceil((v - MIN) / CELL)), hi = v => Math.min(N - 1, Math.floor((v - MIN) / CELL));
    const dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz || 1;
    for (let j = lo(Math.min(a[1], b[1]) - reach); j <= hi(Math.max(a[1], b[1]) + reach); j++) {
      for (let i = lo(Math.min(a[0], b[0]) - reach); i <= hi(Math.max(a[0], b[0]) + reach); i++) {
        const x = MIN + i * CELL, z = MIN + j * CELL;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2));
        const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
        if (d < reach) fn(j * N + i, d, t);
      }
    }
  }

  function build() {
    const far = spare();
    for (let j = 0; j < N; j++) {
      const z = MIN + j * CELL;
      for (let i = 0; i < N; i++) {
        const x = MIN + i * CELL, c = j * N + i, m = smooth(6, 90, far[c]);
        if (!m) continue;
        H[c] = (broad(x, z) + relief(x, z)) * m;
        const shore = SEA.edge(z);
        if (x < shore + 90) H[c] = mix(Math.min(H[c], SEA.level + 1.2 + (x - shore) * 0.03), H[c], smooth(shore + 20, shore + 90, x));
        if (x < shore) H[c] = mix(SEA.bed, SEA.level + 0.4, smooth(shore - 60, shore, x));
      }
    }
    for (const l of LAKES) {
      for (let j = Math.floor((l.z - l.rz * 1.5 - MIN) / CELL); j <= (l.z + l.rz * 1.5 - MIN) / CELL; j++) {
        for (let i = Math.floor((l.x - l.rx * 1.5 - MIN) / CELL); i <= (l.x + l.rx * 1.5 - MIN) / CELL; i++) {
          if (i < 0 || j < 0 || i >= N || j >= N) continue;
          const x = MIN + i * CELL, z = MIN + j * CELL, c = j * N + i;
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
    // the river beds
    for (const reach of REACHES) {
      for (let k = 0; k < reach.length - 1; k++) {
        const a = reach[k], b = reach[k + 1], ya = sample(...a), yb = sample(...b);
        along(a, b, 30, (c, d, t) => { if (far[c] > 4) H[c] = Math.min(H[c], mix(mix(ya, yb, t) - 1.3, H[c], smooth(8, 30, d))); });
      }
    }
  }

  function sample(x, z) {
    const u = Math.max(0, Math.min(N - 1.001, (x - MIN) / CELL)), v = Math.max(0, Math.min(N - 1.001, (z - MIN) / CELL));
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, c = j * N + i;
    return mix(mix(H[c], H[c + 1], fu), mix(H[c + N], H[c + N + 1], fu), fv);
  }
  const inLake = (l, x, z) => Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz) < 1.14;   // as far as its water is drawn
  // is there water over your head here?
  function wet(x, z) {
    if (x < SEA.edge(z) && sample(x, z) < SEA.level - 0.6) return true;
    return LAKES.some(l => inLake(l, x, z) && sample(x, z) < l.level - 0.6);
  }
  build();
  return { sample, wet, inLake, noise: value, hash, smooth, mix };
})();
