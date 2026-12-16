'use strict';
/* Reputation: honor and fear, and the way the world answers them.
   Honor comes from fair market trades, errands, jobs, story chapters and festival wins.
   Fear comes from crime, killing, pickpocketing and the wanted level itself.
   Merchants change their prices; a feared player is followed and searched by a town guard;
   townsfolk greet a famous honourable player and step out of the way of a feared one;
   titles show beside the player's name and on the small reputation panel. */
const Rep = (() => {
  const HONOR_TITLES = [[50, 'Beloved of the Towns'], [25, 'Friend of the People'], [10, 'Honest Trader']];
  const FEAR_TITLES = [[40, 'Terror of the Roads'], [22, 'Dreaded Rogue'], [10, 'Shady Figure']];
  const FEARED_AT = 18;     // a guard follows and searches from here
  const GREET_AT = 20;      // famous and honoured townsfolk greet from here
  const WATCH_TAG = 'repWatch';
  const JAIL = { pickpocket: 2, brawl: 1, kill: 4, guard: 4, vandal: 1 };

  let clock = 0, lastFair = -99, watch = null, nextSearch = 0, nextGreet = 0, nextAvoid = 0, shownRep = null, shownCity = null;

  const data = () => {
    const s = Quests.store, r = s.rep ||= { honor: 0, fear: 0 };
    if (!Number.isFinite(r.honor)) r.honor = 0;
    if (!Number.isFinite(r.fear)) r.fear = 0;
    return r;
  };
  const here = () => player.model.root.position;
  const clampPts = n => Math.max(0, Math.min(100, Math.round(n)));

  // same list of towns as the wanted system, plus Jerusalem
  const towns = [];
  for (const t of TOWNS) if (!t.small) towns.push({ name: t.name, x: t.x, z: t.z, r: t.r || 35 });
  if (!towns.some(t => t.name === 'Jerusalem')) towns.unshift({ name: 'Jerusalem', x: -150, z: 20, r: 95 });
  function nearTown() {
    const p = here();
    let best = null, bd = Infinity;
    for (const t of towns) { const d = Math.hypot(p.x - t.x, p.z - t.z); if (d < bd) { bd = d; best = t; } }
    return best && bd < Math.max(75, best.r + 30) ? best : null;
  }

  /* ---------- titles and panel ---------- */
  function tierOf(value, table) {
    for (let i = 0; i < table.length; i++) if (value >= table[i][0]) return { tier: table.length - i, name: table[i][1] };
    return { tier: 0, name: '' };
  }
  function repTitle(r) {
    const h = tierOf(r.honor, HONOR_TITLES), f = tierOf(r.fear, FEAR_TITLES);
    if (f.tier > h.tier || (f.tier === h.tier && r.fear > r.honor)) return f.name;
    return h.name;
  }
  function festivalTitle() {
    try { return typeof Cosmetics !== 'undefined' && Cosmetics.title ? Cosmetics.title() : ''; } catch (e) { return ''; }
  }
  function title() {
    const r = repTitle(data()), f = festivalTitle();
    if (r && f && r !== f && r.length + f.length <= 36) return r + ' · ' + f;
    return r || f;
  }
  function attitude() {
    const r = data();
    if (r.fear >= FEARED_AT) return 'avoid';
    if (r.honor >= GREET_AT) return 'greet';
    return '';
  }
  function aura() {
    const r = data();
    return { honor: r.honor, fear: r.fear, attitude: r.fear >= FEARED_AT ? 'avoid' : (r.honor >= GREET_AT ? 'greet' : '') };
  }
  function drawHud() {
    const r = data(), rt = repTitle(r), ft = festivalTitle(), t = rt || ft;
    const box = $('reputation');
    if (!box) return;
    const hEl = $('repHonor'), fEl = $('repFear'), tEl = $('repTitle');
    if (hEl.textContent !== String(r.honor)) hEl.textContent = String(r.honor);
    if (fEl.textContent !== String(r.fear)) fEl.textContent = String(r.fear);
    const words = t || 'Traveller';
    if (tEl.textContent !== words) tEl.textContent = words;
    box.classList.toggle('feared', r.fear >= FEARED_AT);
    box.classList.toggle('honored', r.honor >= GREET_AT && r.fear < FEARED_AT);
    const nm = heroTitle() + (t ? ' · ' + t : '');
    const nameEl = $('youName');
    if (nameEl && nameEl.textContent !== nm) nameEl.textContent = nm;
    if (shownRep === null) shownRep = rt;
    else if (rt && rt !== shownRep) {
      shownRep = rt;
      if (typeof floatText === 'function') floatText(`Title earned: ${rt}`, '#ffe08a');
    }
    if (shownCity === null) shownCity = t;
    else if (t !== shownCity) shownCity = t;
  }

  /* ---------- points ---------- */
  function saveAndDraw() { Quests.save(); drawHud(); }
  function addHonor(n, why) {
    const r = data(), before = r.honor;
    r.honor = clampPts(r.honor + (Number(n) || 0));
    if (r.honor === before) return r.honor;
    saveAndDraw();
    return r.honor;
  }
  function bumpFear(n, floor) {
    const r = data(), before = r.fear;
    r.fear = clampPts(Math.max(r.fear + (Number(n) || 0), floor || 0));
    if (r.fear === before) return r.fear;
    saveAndDraw();
    return r.fear;
  }
  function addFear(n, why) { return bumpFear(n, 0); }
  // called by Justice whenever the wanted level rises: crimes bring fear, and the stars keep a floor under it
  function onCrime(kind, delta, wanted) {
    const r = data(), gain = JAIL[kind] ?? (kind === 'crime' ? 1 : Math.max(1, delta || 1));
    const floor = clampPts((wanted || 0) * 4);   // 1 star = 4 fear ... 5 stars = 20 fear
    return bumpFear(gain, Math.max(r.fear, floor));
  }
  function onFairTrade(n, town) {
    if (clock - lastFair < 12) return false;
    lastFair = clock;
    addHonor(n >= 5 ? 2 : 1, 'Fair trade');
    return true;
  }
  function onHelp(what) {
    const gain = { errand: 5, job: 4, story: 5, festival: 4 }[what] ?? 4;
    return addHonor(gain, what === 'errand' ? 'Errand done' : what === 'job' ? 'Job done' : what === 'story' ? 'Story chapter done' : 'Festival win');
  }

  /* ---------- merchant prices ---------- */
  // honor lowers buy prices and raises sell prices; fear does the opposite
  const honorPct = r => Math.min(0.15, r.honor * 0.0025);
  const fearBuyPct = r => Math.min(0.20, r.fear * 0.004);
  const fearSellPct = r => Math.min(0.15, r.fear * 0.003);
  function marketBuy(base) {
    const r = data(), mul = Math.max(0.78, 1 - honorPct(r) + fearBuyPct(r));
    return Math.max(1, Math.round(base * mul));
  }
  function marketSell(base) {
    const r = data(), mul = Math.max(0.80, 1 + honorPct(r) - fearSellPct(r));
    return Math.max(1, Math.floor(base * mul));
  }
  function shopPrice(base) { return marketBuy(base); }

  /* ---------- town guard follower for a feared player ---------- */
  function liveWatch() {
    if (!watch) return null;
    if (!Battle.list.includes(watch) || watch.state === 'dead') { watch = null; return null; }
    return watch;
  }
  function clearWatch() {
    if (watch) { if (Battle.list.includes(watch)) Battle.remove(watch); watch = null; }
  }
  function watchSpot() {
    const p = here();
    for (let rad = 6; rad <= 20; rad += 2.4) for (let k = 0; k < 16; k++) {
      const a = k * (Math.PI * 2 / 16) + rad * 0.53, x = p.x + Math.sin(a) * rad, z = p.z + Math.cos(a) * rad;
      if (Terrain.wet(x, z) || inHouse(x, z, 0.8)) continue;
      if (typeof fromRoad === 'function' && fromRoad(x, z) < 0.8) continue;
      if (insideSolid(new THREE.Vector3(x, height(x, z) + 0.8, z), 0.6)) continue;
      return [x, z];
    }
    return null;
  }
  const WATCH_LOOK = {
    tunic: 0x5a6068, armor: 0x8a9098, trousers: 0x3c3a36, head: 'helm', cloth: 0xe8e2d2, beard: 0x241810,
    shield: 0x8a5a2a, shieldSize: 0.27, sword: 'sabre',
  };
  function spawnWatch() {
    const s = watchSpot();
    if (!s) return null;
    const [x, z] = s;
    const def = {
      name: 'Town guard', at: [x, z], yaw: 0, hp: 85, dmg: 10, wind: 0.66, pause: [1.2, 2.0],
      guard: 0.4, combo: 1, speed: 4.7, look: WATCH_LOOK,
    };
    watch = Battle.spawn(def, { tag: WATCH_TAG, aggro: 0, x, z, onDie: f => {
      if (watch === f) watch = null;
      if (typeof Justice !== 'undefined') Justice.crime('guard', 'Attacking a town guard', 1);
    } });
    watch.repWatch = true;
    watch.model.root.rotation.y = Math.atan2(here().x - x, here().z - z);
    nextSearch = clock + 5;
    return watch;
  }
  function safeSideSpot(p, yaw) {
    // a place beside and a little behind the player, so the guard does not stand in the way
    const tries = [[-2.4, 1.7], [-2.1, -1.8], [1.8, 2.0], [-3.0, 0]];
    for (const [back, side] of tries) {
      const x = p.x + Math.sin(yaw) * back + Math.cos(yaw) * side;
      const z = p.z + Math.cos(yaw) * back - Math.sin(yaw) * side;
      if (!insideSolid(new THREE.Vector3(x, height(x, z) + 0.8, z), 0.45)) return [x, z];
    }
    return [p.x + Math.sin(yaw) * -2.2, p.z + Math.cos(yaw) * -2.2];
  }
  function updateWatch(dt) {
    const r = data(), hot = r.fear >= FEARED_AT;
    const town = nearTown();
    const bad = typeof Justice !== 'undefined' && Justice.wanted >= 2;
    const paused = !running || mapOpen || (typeof Homes !== 'undefined' && Homes.inside) || (typeof Boats !== 'undefined' && Boats.aboard) || player.state === 'dead' || (typeof Net !== 'undefined' && Net.guest);
    if (!hot || bad || !town || paused) { clearWatch(); return; }
    const w = liveWatch();
    if (!w) { spawnWatch(); return; }
    const p = here(), wp = w.model.root.position;
    const dist = Math.hypot(wp.x - p.x, wp.z - p.z);
    if (dist > 44) { clearWatch(); return; }
    const [tx, tz] = safeSideSpot(p, player.model.root.rotation.y);
    w.home = [tx, tz];
    if (dist < 5.4 && clock >= nextSearch) {
      nextSearch = clock + 28;
      say('A town guard stops you and searches your pack for stolen goods — nothing found', 2.9);
    }
  }

  /* ---------- citizens greet or avoid ---------- */
  const GREETINGS = [
    'A townsman bows: "Well met, friend of the people!"',
    'A merchant smiles: "Honoured one — fair roads to you!"',
    'A woman greets you: "Peace be with you, friend of the town!"',
    'A pilgrim nods: "Your good name walks before you."',
  ];
  function updateCitizens() {
    const mode = attitude();
    if (!running || mapOpen || duel || Quests.talking || player.state === 'dead') return;
    if (mode === 'greet' && clock >= nextGreet) {
      const p = here();
      for (const f of folk) {
        if (f.dead || Math.hypot(f.root.position.x - p.x, f.root.position.z - p.z) > 6.5) continue;
        if (typeof Civilians !== 'undefined' && Civilians.isProtected(f)) continue;
        nextGreet = clock + 14;
        say(GREETINGS[Math.floor(clock * 7) % GREETINGS.length], 2.6);
        break;
      }
    } else if (mode === 'avoid' && clock >= nextAvoid) {
      const p = here();
      for (const f of folk) {
        if (f.dead || Math.hypot(f.root.position.x - p.x, f.root.position.z - p.z) > 6) continue;
        if (typeof Civilians !== 'undefined' && Civilians.isProtected(f)) continue;
        nextAvoid = clock + 18;
        say('People step out of your way — they know your face', 2.5);
        break;
      }
    }
  }

  /* ---------- frame and reset ---------- */
  function update(dt) {
    clock += dt;
    updateCitizens();
    updateWatch(dt);
    drawHud();
  }
  function draw() { drawHud(); }
  function reset() {
    clock = 0; lastFair = -99; nextSearch = 0; nextGreet = 0; nextAvoid = 0;
    clearWatch();
    drawHud();
  }

  drawHud();
  return {
    update, draw, reset, addHonor, addFear, onCrime, onFairTrade, onHelp,
    marketBuy, marketSell, shopPrice, title, repTitle, attitude, aura,
    get honor() { return data().honor; },
    get fear() { return data().fear; },
    get feared() { return data().fear >= FEARED_AT; },
    get watcher() { return liveWatch(); },
    get clock() { return clock; },
    get panelText() {
      const r = data(), box = $('reputation');
      return box ? box.textContent.replace(/\s+/g, ' ').trim() : '';
    },
  };
})();
