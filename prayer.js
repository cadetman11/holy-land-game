'use strict';
/* Prayer times and the life of the day.
   The day clock on screen follows the five prayers: Fajr, Dhuhr, Asr, Maghrib and Isha.
   At each prayer a quiet reed-flute cue sounds from the nearest mosque (no recorded voice and no AI voice),
   the markets and shops close for a short while, walkers pause and a few townsfolk walk to the mosque.
   Friday is market day with extra traders and walkers near the market.
   Ramadan nights are busy: lamps are lit round the market and extra people walk the streets. */
const Prayer = (() => {
  const PRAYERS = [
    { key: 'fajr', name: 'Fajr', start: 4.75, end: 6.25 },      // dawn
    { key: 'dhuhr', name: 'Dhuhr', start: 11.5, end: 13.0 },    // midday
    { key: 'asr', name: 'Asr', start: 15.0, end: 16.5 },        // afternoon
    { key: 'maghrib', name: 'Maghrib', start: 18.5, end: 20.0 },// sunset
    { key: 'isha', name: 'Isha', start: 21.25, end: 22.75 },    // night
  ];
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const WEEK_OFFSET = 3;          // the opening days of this build fall on Thursday, so Friday comes next
  const HOURS_PER_SEC = 24 / 480; // Daylight's eight-minute day
  const mosques = (mapShapes.pray || []).filter(m => m && m.kind === 'mosque');
  // Jerusalem's Al-Aqsa is built in world.js, so add it here for the call to prayer
  if (!mosques.some(m => Math.hypot(m.x - 50, m.z - 39) < 20)) mosques.push({ x: 50, z: 39, way: [0, -1], w: 24, d: 17, kind: 'mosque', name: 'Al-Aqsa' });

  let activeKey = null, activeName = '', clock = 0, lastSeasonKey = '', lastSeasonSay = -99;
  let worshippers = [], seasonFolk = [], lanterns = [];
  const forced = { friday: null, ramadan: null };
  let ramadanCache = null, ramadanCacheAt = 0;
  let shownTime = '', shownDay = '', shownNote = '', shownCls = '';
  const here = () => player.model.root.position;

  /* ---------- clock and calendar ---------- */
  const hourNow = () => ((Daylight.hour % 24) + 24) % 24;
  function fmtHour(h) {
    const total = Math.floor((((h % 24) + 24) % 24) * 60 + 1e-4);
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  }
  const dayNumber = () => Math.floor((Date.now() / 1000 * HOURS_PER_SEC + 6) / 24);
  const weekdayIndex = () => ((dayNumber() + WEEK_OFFSET) % 7 + 7) % 7;
  function hijriMonthNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' }).formatToParts(new Date());
      const m = parts.find(p => p.type === 'month');
      const v = m ? parseInt(m.value, 10) : 0;
      if (v >= 1 && v <= 12) return v;
    } catch (e) { /* fall through */ }
    const jd = Math.floor(Date.now() / 86400000) + 2440588;
    const l = jd - 1948440 + 10632, n = Math.floor((l - 1) / 10631), l2 = l - 10631 * n + 354;
    const j = Math.floor((10985 - l2) / 5316) * Math.floor(50 * l2 / 17719) + Math.floor(l2 / 5670) * Math.floor(43 * l2 / 15238);
    const l3 = l2 - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29;
    return Math.floor(24 * l3 / 709);
  }
  function isRamadan() {
    if (forced.ramadan !== null) return !!forced.ramadan;
    const t = Date.now();
    if (ramadanCache === null || Math.abs(t - ramadanCacheAt) > 3600000) { ramadanCache = hijriMonthNow() === 9; ramadanCacheAt = t; }
    return ramadanCache;
  }
  const isFriday = () => forced.friday !== null ? !!forced.friday : weekdayIndex() === 5;
  const ramadanNightAt = (h, ram) => ram && (h >= 18.5 || h < 4.75);
  function activeAt(h) { return PRAYERS.find(p => h >= p.start && h < p.end) || null; }
  function nextAt(h) { return PRAYERS.find(p => p.start > h) || PRAYERS[0]; }

  /* ---------- HUD ---------- */
  function refreshHud(h) {
    h = h === undefined ? hourNow() : h;
    const box = $('prayerHud');
    if (!box) return;
    const day = DAY_NAMES[weekdayIndex()];
    const act = activeAt(h), fri = isFriday(), ram = isRamadan(), rn = ramadanNightAt(h, ram);
    const time = fmtHour(h);
    let note = '';
    if (act) note = `${act.name} prayer`;
    else if (fri) note = 'Friday market';
    else if (rn) note = 'Ramadan night';
    else { const np = nextAt(h); note = `Next ${np.name} ${fmtHour(np.start)}`; }
    if (shownTime !== time) { const el = $('clockNow'); if (el) el.textContent = time; shownTime = time; }
    if (shownDay !== day) { const el = $('clockDay'); if (el) el.textContent = day; shownDay = day; }
    if (shownNote !== note) { const el = $('clockNote'); if (el) el.textContent = note; shownNote = note; }
    const cls = (act ? 'praying ' : '') + (fri ? 'friday ' : '') + (rn ? 'ramadan' : '');
    if (shownCls !== cls) { box.className = cls.trim(); shownCls = cls; }
  }

  /* ---------- mosques and worshippers ---------- */
  function nearestMosque(maxDist) {
    const p = here();
    let best = null, bd = Infinity;
    for (const m of mosques) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; best = m; } }
    return best && bd < maxDist ? { m: best, d: bd } : null;
  }
  function clearWorshippers() {
    for (const p of worshippers) { delete p.praySpot; delete p.prayLook; }
    worshippers = [];
  }
  function doorSpot(m, i, total) {
    const [nx, nz] = m.way || [0, -1], out = (nx ? m.w : m.d) / 2;
    const px = nz, pz = -nx;
    const spread = (i - (total - 1) / 2) * 0.9;
    for (let layer = 0; layer < 4; layer++) for (const side of [0, -1, 1]) {
      const x = m.x + nx * (out + 2.0 + layer * 0.85) + px * (spread + side * 0.4);
      const z = m.z + nz * (out + 2.0 + layer * 0.85) + pz * (spread + side * 0.4);
      if (Terrain.wet(x, z)) continue;
      if (insideSolid(new THREE.Vector3(x, height(x, z) + 0.8, z), 0.3)) continue;
      if (typeof inHouse === 'function' && inHouse(x, z, 0.3)) continue;
      return [x, z];
    }
    return null;
  }
  function startWorshippers() {
    clearWorshippers();
    const p = here();
    let best = null, bd = Infinity;
    for (const m of mosques) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; best = m; } }
    if (!best || bd > 150) return;
    const pool = [];
    for (const f of folk) {
      if (f.dead || f.praySpot) continue;
      if (typeof Civilians !== 'undefined' && Civilians.isProtected(f)) continue;
      const d = Math.hypot(f.root.position.x - best.x, f.root.position.z - best.z);
      if (d < 65) pool.push({ f, d });
    }
    pool.sort((a, b) => a.d - b.d);
    const chosen = pool.slice(0, 8);
    let n = 0;
    for (const o of chosen) {
      const s = doorSpot(best, n, chosen.length);
      if (!s) continue;
      o.f.praySpot = [s[0], s[1]];
      o.f.prayLook = Math.atan2(best.x - s[0], best.z - s[1]);
      worshippers.push(o.f); n++;
    }
  }
  function startPrayer(cur) {
    const near = running && !mapOpen && nearestMosque(170);
    if (near) {
      say(`The call to prayer rises from the mosques — ${cur.name}`, 2.9);
      try { Sound.prayer?.(); } catch (e) { /* sound unavailable */ }
    }
    startWorshippers();
  }

  /* ---------- Friday market and Ramadan nights ---------- */
  function freeSpotNear(cx, cz, r0, r1, pad = 0.5) {
    for (let rad = r0; rad <= r1 + 0.001; rad += 1.3) for (let k = 0; k < 12; k++) {
      const a = k * (Math.PI * 2 / 12) + rad * 0.71, x = cx + Math.sin(a) * rad, z = cz + Math.cos(a) * rad;
      if (Terrain.wet(x, z)) continue;
      if (typeof inHouse === 'function' && inHouse(x, z, 0.35)) continue;
      if (insideSolid(new THREE.Vector3(x, height(x, z) + 0.9, z), pad)) continue;
      return [x, z];
    }
    return null;
  }
  function nearestTradeSpot(p, reach) {
    if (typeof Trade === 'undefined' || !Trade.spots) return null;
    let best = null, bd = reach;
    for (const s of Trade.spots) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  function townCulture(name) { const t = TOWNS.find(x => x.name === name); return t ? t.culture : undefined; }
  function clearSeason() {
    for (const f of seasonFolk) {
      if (f.root.parent) f.root.parent.remove(f.root);
      const i = folk.indexOf(f);
      if (i >= 0) folk.splice(i, 1);
    }
    seasonFolk = [];
    for (const g of lanterns) scene.remove(g);
    lanterns = [];
    lastSeasonKey = '';
  }
  function seasonStander(spot, culture, tag) {
    const s = freeSpotNear(spot.x, spot.z, 3.4, 8.5, 0.5);
    if (!s) return null;
    addStander(s[0], s[1], Math.atan2(spot.x - s[0], spot.z - s[1]), 'merchant', undefined, culture);
    const f = folk[folk.length - 1]; f.season = tag; seasonFolk.push(f); return f;
  }
  function seasonWalker(spot, culture, i, kind, tag) {
    const a = freeSpotNear(spot.x, spot.z, 5 + (i % 3) * 1.1, 12, 0.5);
    const b = freeSpotNear(spot.x, spot.z, 7 + (i % 2) * 1.6, 14, 0.5);
    if (!a || !b || (Math.abs(a[0] - b[0]) < 1 && Math.abs(a[1] - b[1]) < 1)) return null;
    const f = addWalker([a, b], 0.9, kind, 1.15 + (i % 3) * 0.18, undefined, culture);
    f.season = tag; seasonFolk.push(f); return f;
  }
  function spawnFriday(spot) {
    const culture = townCulture(spot.town);
    for (let i = 0; i < 4; i++) seasonStander(spot, culture, 'friday');
    const kinds = ['townsman', 'woman', 'merchant', 'townsman', 'woman', 'child'];
    for (let i = 0; i < 6; i++) seasonWalker(spot, culture, i, kinds[i % kinds.length], 'friday');
  }
  let lampPostMat = null, lampMat = null, lampGeo = null, postGeo = null;
  function spawnRamadan(spot) {
    const culture = townCulture(spot.town);
    if (!lampPostMat) {
      lampPostMat = new THREE.MeshStandardMaterial({ color: 0x4a3620, roughness: 0.9 });
      lampMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
      lampGeo = new THREE.SphereGeometry(0.17, 10, 8);
      postGeo = new THREE.CylinderGeometry(0.035, 0.05, 2.6, 6);
    }
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, x = spot.x + Math.sin(a) * 5.6, z = spot.z + Math.cos(a) * 5.6;
      if (Terrain.wet(x, z)) continue;
      if (insideSolid(new THREE.Vector3(x, height(x, z) + 1.4, z), 0.3)) continue;
      const y = height(x, z);
      const post = new THREE.Mesh(postGeo, lampPostMat); post.position.set(x, y + 1.3, z);
      const lamp = new THREE.Mesh(lampGeo, lampMat); lamp.position.set(x, y + 2.7, z);
      g.add(post, lamp);
    }
    if (g.children.length) { scene.add(g); lanterns.push(g); }
    for (let i = 0; i < 3; i++) seasonStander(spot, culture, 'ramadan');
    const kinds = ['townsman', 'woman', 'merchant', 'townsman', 'woman', 'child', 'pilgrim'];
    for (let i = 0; i < 7; i++) seasonWalker(spot, culture, i, kinds[i % kinds.length], 'ramadan');
  }
  function updateSeason(h, fri, ram, rn) {
    const p = here();
    const nearSpot = running && !mapOpen && !(typeof Homes !== 'undefined' && Homes.inside) && !(typeof Boats !== 'undefined' && Boats.aboard) ? nearestTradeSpot(p, 125) : null;
    let key = '';
    if (nearSpot) key = rn ? 'ram:' + nearSpot.town : fri ? 'fri:' + nearSpot.town : '';
    if (key === lastSeasonKey) return;
    clearSeason();
    lastSeasonKey = key;
    if (!key) return;
    if (key.startsWith('ram:')) spawnRamadan(nearSpot); else spawnFriday(nearSpot);
    if (running && !mapOpen && !activeKey && clock - lastSeasonSay > 24) {
      lastSeasonSay = clock;
      say(key.startsWith('ram:') ? 'Ramadan nights: the lamps stay lit and the market is busy' : 'Friday market day: the square is full of traders and people', 2.7);
    }
  }

  /* ---------- frame and reset ---------- */
  function update(dt) {
    clock += dt || 0;
    if (!running) { refreshHud(); return; }
    const h = hourNow();
    const cur = activeAt(h), key = cur ? cur.key : null;
    if (key !== activeKey) {
      const was = activeKey;
      activeKey = key; activeName = cur ? cur.name : '';
      clearWorshippers();
      if (cur) startPrayer(cur);
      else if (was && !mapOpen && nearestMosque(170)) say('The prayer is over — the shops open again', 2.2);
    }
    const fri = isFriday(), ram = isRamadan(), rn = ramadanNightAt(h, ram);
    updateSeason(h, fri, ram, rn);
    refreshHud(h);
  }
  function draw() { refreshHud(); }
  function reset() {
    activeKey = null; activeName = ''; clock = 0; lastSeasonSay = -99;
    clearWorshippers();
    clearSeason();
    refreshHud();
  }
  function override(o = {}) {
    if ('friday' in o) forced.friday = o.friday;
    if ('ramadan' in o) forced.ramadan = o.ramadan;
    if (lastSeasonKey) clearSeason();
    return { ...forced };
  }

  refreshHud();
  return {
    update, draw, reset, override,
    get active() { return activeKey !== null; },
    get closed() { return activeKey !== null; },
    get current() { return activeName; },
    get friday() { return isFriday(); },
    get ramadan() { return isRamadan(); },
    get ramadanNight() { return ramadanNightAt(hourNow(), isRamadan()); },
    get dayName() { return DAY_NAMES[weekdayIndex()]; },
    get timeText() { return fmtHour(hourNow()); },
    get noteText() { return shownNote; },
    get hour() { return hourNow(); },
    get mosques() { return mosques; },
    get worshippers() { return worshippers; },
    get seasonFolk() { return seasonFolk; },
    get lanterns() { return lanterns.length; },
    get seasonKey() { return lastSeasonKey; },
    prayers: PRAYERS,
    startWorshippers,
  };
})();
