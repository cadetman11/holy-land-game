'use strict';
/* Weekly festival in a different town: banners, lights, a crowd and four festival games
   (camel race, sword contest, haggling, treasure hunt) with coins, titles and exclusive clothes.
   Every so often a short timed event calls all players: a great caravan needing guards, or a rare goods auction. */
const Festival = (() => {
  const WEEK = 7 * 86400000, PERIOD = 420, ACTIVE = 150;
  const ROTATION = ['Jerusalem', 'Damascus', 'Petra', 'Baghdad', 'Cairo', 'Acre', 'Alexandria'];
  const weekNo = () => Math.floor(Date.now() / WEEK);
  const townName = () => ROTATION[((weekNo() % ROTATION.length) + ROTATION.length) % ROTATION.length];
  const TOWN = () => {
    const name = townName();
    const t = TOWNS.find(x => x.name === name);
    if (t) return t;
    const s = Trade.spots && Trade.spots.find(x => x.town === name);
    return s ? { name, x: s.x, z: s.z, r: 46 } : { name: 'Jerusalem', x: START[0], z: START[1], r: 44 };
  };
  const TITLES = { sword: 'Festival Champion', race: 'Camel Race Champion', haggle: 'Master Haggler', treasure: 'Festival Treasure Hunter', guard: 'Caravan Guardian' };
  const cos = () => { const s = Quests.store; const c = s.cos ||= {}; c.titles ||= {}; return c; };
  const fdata = () => { const s = Quests.store; const f = s.fest ||= { wins: {}, raceBest: 0 }; f.wins ||= {}; return f; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const evClock = () => { const s = Date.now() / 1000; const t = s % PERIOD; return { slot: Math.floor(s / PERIOD), kind: Math.floor(s / PERIOD) % 2 ? 'auction' : 'caravan', left: ACTIVE - t, active: t < ACTIVE, nextIn: Math.ceil(PERIOD - t) }; };
  const evening = () => { const h = Daylight.hour; if (h < 5.6 || h > 18.6) return 1; if (h < 6.6) return 6.6 - h; if (h > 17.6) return h - 17.6; return 0; };

  let site = null, SX = 0, SZ = 0, SY = 0, townR = 40;
  let siteBuilt = false, game = null, lights = [], people = [], gateRings = [], beacon = null, ck = null;
  let caravanGroup = null, auctionGroup = null, guardState = null, eventSlot = -1, hag = null, lastFire = 0, herald = null, boardSpot = null;

  function clearAt(cx, cz, pad = 2) {
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2, d = 6 + (i % 4) * 3, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d;
      if (Terrain.wet(x, z) || insideSolid(new THREE.Vector3(x, height(x, z) + 0.8, z), pad)) continue;
      return [x, z];
    }
    return [cx, cz];
  }
  const flagColors = [0x1f3f75, 0xd9b35c, 0xb0505a, 0x2f6a46, 0xe6d7b4, 0x7a1f24];
  function buildSite() {
    if (siteBuilt) return; siteBuilt = true;
    const t = TOWN(), spot = (typeof Trade !== 'undefined' && Trade.spots.find(s => s.town === t.name)) || { x: t.x, z: t.z };
    townR = t.r || 40;
    const [sx, sz] = clearAt(spot.x + 2, spot.z - 2, 3.4);
    SX = sx; SZ = sz; SY = height(sx, sz);
    site = new THREE.Group(); site.position.set(SX, SY, SZ); scene.add(site);
    // bunting poles and lantern strings around a small square
    const R = 7.5;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, px = Math.sin(a) * R, pz = Math.cos(a) * R;
      mesh(cyl(0.08, 0.11, 4.6, 8), 0x5a3a1c, site, px, 2.3, pz, { map: 'wood' });
      mesh(ball(0.09, 10), 0xd9b35c, site, px, 4.68, pz, STEEL);
      const lamp = mesh(ball(0.22, 12), 0xffc36a, site, px, 4.25, pz, { glow: 0xff9a30 });
      lamp.userData.lamp = true;
      // bunting to the next pole
      const a2 = (i + 1) / 6 * Math.PI * 2, qx = Math.sin(a2) * R, qz = Math.cos(a2) * R;
      for (let k = 1; k < 7; k++) {
        const u = k / 7, bx = px + (qx - px) * u, bz = pz + (qz - pz) * u, by = 4.2 - Math.sin(u * Math.PI) * 0.65;
        const f = mesh(box(0.34, 0.42, 0.03), flagColors[(i + k) % flagColors.length], site, bx, by, bz, { map: 'cloth' });
        f.rotation.y = a - 0.2 * k; f.rotation.z = 0.2 * Math.sin(u * Math.PI);
      }
    }
    // festival arch at the entrance with a great gold star banner
    for (const s of [-1, 1]) {
      mesh(box(0.34, 5.4, 0.34), 0x4a3018, site, s * 2.6, 2.7, R - 1.2, { map: 'wood' });
      mesh(ball(0.3, 12), 0xd9b35c, site, s * 2.6, 5.5, R - 1.2, STEEL);
    }
    mesh(box(5.9, 0.5, 0.3), 0x1f3f75, site, 0, 5.15, R - 1.2, { map: 'cloth' });
    mesh(box(3.4, 2.0, 0.08), 0x1f3f75, site, 0, 4.65, R - 1.05, { map: 'cloth' });
    mesh(box(3.5, 0.24, 0.1), 0xffd76a, site, 0, 5.72, R - 1.05, { map: 'cloth' });
    mesh(box(3.5, 0.24, 0.1), 0xffd76a, site, 0, 3.58, R - 1.05, { map: 'cloth' });
    mesh(ball(0.42, 16), 0xffd76a, site, 0, 4.65, R - 0.95, { glow: 0xffb040 }).scale.z = 0.28;
    // stalls
    const cloths = [0xb8432f, 0x2f6f8f, 0xd8a43a, 0x6f8a3a];
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.78, px = Math.sin(a) * (R + 2.6), pz = Math.cos(a) * (R + 2.6), face = Math.atan2(-px, -pz);
      const g = new THREE.Group(); g.position.set(px, 0, pz); g.rotation.y = face; site.add(g);
      mesh(box(2.2, 0.85, 0.8), 0x7a5030, g, 0, 0.43, 0.3, { map: 'wood' });
      for (const sx of [-1.15, 1.15]) for (const sz of [-0.75, 0.75]) mesh(cyl(0.05, 0.06, 2.4, 6), 0x6a4424, g, sx, 1.2, sz);
      mesh(box(2.6, 0.07, 1.9), cloths[i], g, 0, 2.43, 0, { map: 'cloth' });
      for (const j of [-1, 0, 1]) mesh(ball(0.22, 8).scale(1, 0.6, 1), [0xc8562a, 0x7a9a3a, 0xe0a82c][(i + j + 3) % 3], g, j * 0.65, 0.94, 0.3);
    }
    // stage with braziers, and the sword contest ring beside it
    mesh(box(6, 0.45, 4), 0x6a4424, site, -10.5, 0.22, -2, { map: 'wood' });
    mesh(box(6.2, 0.12, 4.2), 0xb8862c, site, -10.5, 0.5, -2);
    for (const s of [-1, 1]) {
      const b = mesh(cyl(0.3, 0.22, 0.9, 12), 0x3a2a1c, site, -10.5 + s * 2.4, 0.95, -0.4);
      const fl = mesh(new THREE.ConeGeometry(0.22, 0.55, 8), 0xffa040, b, 0, 0.6, 0, { glow: 0xff6a20 });
      fl.userData.lamp = true;
    }
    const ring = mesh(new THREE.TorusGeometry(4.2, 0.09, 8, 40).rotateX(Math.PI / 2), 0xe6d7b4, site, 10.5, 0.08, -2);
    ring.material = new THREE.MeshBasicMaterial({ color: 0xe8d9b0 });
    // real warm lights for the evening
    for (const [lx, lz] of [[-4, 2], [4, 2], [0, -5]]) {
      const li = new THREE.PointLight(0xffb45c, 0, 26, 1.5);
      li.position.set(lx, 4.2, lz); site.add(li); lights.push(li);
    }
    for (const li of lights) li.userData.base = 1.4;
    // festival goers
    const looks = [['townsman', 'muslim'], ['woman', 'christian'], ['merchant', 'jewish'], ['townsman', 'christian'], ['woman', 'muslim'], ['child', 'jewish'], ['merchant', 'muslim']];
    looks.forEach(([role, faith], i) => {
      const p = makePerson(role, faith);
      const a = i / looks.length * Math.PI * 2, r = 4.5 + (i % 3) * 2.2;
      p.root.position.set(SX + Math.sin(a) * r, SY, SZ + Math.cos(a) * r);
      p.base = a; p.r = r; p.sp = (i % 2 ? 1 : -1) * rnd(0.08, 0.2); p.ph = rnd(0, 6);
      if (role === 'child') p.root.scale.setScalar(0.7);
      people.push(p);
    });
    herald = makePerson('merchant', 'christian');
    herald.root.position.set(SX + 1.8, SY, SZ + R + 1.5);
    herald.root.rotation.y = Math.atan2(-1.8, -(R + 1.5));
    herald.root.scale.setScalar(1.0);
    herald.isHerald = true;
    // hidden event props: the great caravan and the auction stall
    caravanGroup = new THREE.Group(); caravanGroup.position.set(SX + 9, SY, SZ + 7); caravanGroup.visible = false; site.add(caravanGroup);
    for (let i = 0; i < 3; i++) {
      const m = makeMount({ camel: true, coat: [i % 2 ? 0xc29660 : 0xe4d2ac, 0x8a6c48] }, false);
      m.root.position.set(i * 2.6 - 2.6, 0, (i % 2) * 1.4 - 0.7); m.root.rotation.y = 0.6 + i * 0.1;
      const load = new THREE.Group();
      mesh(box(0.7, 0.7, 1.0), [0x8a2f24, 0x1f3f75, 0xd9b35c][i], load, 0, 0.2, 0, { map: 'cloth' });
      load.position.set(0, 1.55, -0.1); m.root.add(load);
      caravanGroup.add(m.root);
    }
    mesh(box(4.2, 0.4, 0.4), 0x8a5c34, caravanGroup, 0, 2.5, 2.6, { map: 'wood' });
    for (const s of [-2, 2]) mesh(cyl(0.08, 0.1, 3, 8), 0x5a3a1c, caravanGroup, s, 1.5, 2.6, { map: 'wood' });
    mesh(box(3.4, 1.2, 0.08), 0xffd76a, caravanGroup, 0, 2.3, 2.6, { map: 'cloth' });
    auctionGroup = new THREE.Group(); auctionGroup.position.set(SX - 9, SY, SZ + 7); auctionGroup.visible = false; site.add(auctionGroup);
    mesh(box(3.5, 0.95, 1.2), 0x7a5030, auctionGroup, 0, 0.48, 0, { map: 'wood' });
    mesh(box(4.0, 0.1, 2.3), 0x1f3f75, auctionGroup, 0, 2.7, 0, { map: 'cloth' });
    for (const s of [-1.7, 1.7]) mesh(cyl(0.06, 0.07, 2.8, 6), 0x5a3a1c, auctionGroup, s, 1.4, 0.8, { map: 'wood' });
    for (const [ox, col] of [[-0.9, 0x2f6f9e], [0, 0xd9b35c], [0.9, 0x8a2f24]]) {
      mesh(cyl(0.24, 0.16, 0.6, 12), col, auctionGroup, ox, 1.25, 0, STEEL);
      mesh(cyl(0.1, 0.16, 0.18, 12), col, auctionGroup, ox, 1.66, 0);
    }
    mesh(ball(0.34, 14), 0xffd76a, auctionGroup, 0, 3.6, 0, { glow: 0xffb040 });
    // interaction spots
    spotSources.push(() => {
      const out = [];
      out.push({ x: herald.root.position.x, z: herald.root.position.z, r: 3.6, label: `F: festival of ${townName()} — games and prizes`, act: open });
      if (game?.kind === 'treasure') out.push({ x: game.x, z: game.z, r: 3.2, label: 'F: dig for the festival treasure', act: digTreasure });
      const ev = evClock();
      if (ev.active) {
        if (ev.kind === 'caravan' && caravanGroup?.visible) out.push({ x: SX + 9, z: SZ + 8.4, r: 3.8, label: 'F: guard the great caravan', act: acceptCaravan });
        if (ev.kind === 'auction' && auctionGroup?.visible) out.push({ x: SX - 9, z: SZ + 8.4, r: 3.8, label: 'F: join the rare goods auction', act: openAuction });
      }
      return out;
    });
  }

  /* ---------- prize helpers ---------- */
  function giveTitle(key) {
    const c = cos(), words = TITLES[key] || '';
    if (!c.titles[key]) c.titles[key] = true;
    c.title = words; Quests.save();
    floatText?.(`Title earned: ${words}`, '#ffe08a');
  }
  function win(kind, pay, note) {
    const f = fdata();
    f.wins[kind] = (f.wins[kind] || 0) + 1;
    const first = !(cos().titles[kind]);
    Quests.earn(pay);
    Sound.fanfare();
    floatText?.(`${note}  +${pay} silver`, '#ffe08a');
    burst?.(player.model.root.position.clone().setY(player.model.root.position.y + 1.6), 0xffd76a, 26);
    const c = cos();
    if (first || kind === 'haggle' || kind === 'race' || kind === 'sword') {
      if (first) {
        if (kind === 'sword') { Cosmetics.award('fest_cloth', ''); Cosmetics.award('fest_hat', ''); }
        else if (kind === 'race') Cosmetics.award('paint_fest', '');
        else if (kind === 'haggle') Cosmetics.award('fest_dye', '');
        else if (kind === 'treasure') Cosmetics.award('fest_sword', '');
      }
      giveTitle(kind);
    }
    void c;
    say(`${note}  +${pay} silver${first && kind !== 'guard' ? ' (new prize unlocked!)' : ''}`, 3.4);
  }

  /* ---------- games ---------- */
  function startRace() {
    if (game) return say('Finish the festival game you started', 1.6);
    const pts = [];
    const corners = 5, baseA = Math.atan2(player.model.root.position.x - SX, player.model.root.position.z - SZ);
    for (let i = 1; i <= corners; i++) {
      const a = baseA + i / corners * Math.PI * 2, rr = Math.max(13, Math.min(townR * 0.62, 30));
      const [x, z] = clearAt(SX + Math.sin(a) * rr, SZ + Math.cos(a) * rr, 1.2);
      pts.push({ x, z, r: 11 });
    }
    // make sure the gates are not on top of each other
    game = { kind: 'race', pts, i: 0, t: 0, started: false, sx: player.model.root.position.x, sz: player.model.root.position.z, borrowed: false, prev: null };
    // bring your own mount, or borrow a camel when you have none, so everyone can race
    if (!Shop.mounted) {
      if (!Gear.worn('mount')) {
        const had = Quests.owns('camel') || Quests.owns('dromedary');
        if (!had) { Quests.give('camel'); game.borrowed = true; }
        Gear.wear('mount', Quests.owns('dromedary') ? 'dromedary' : 'camel');
        if (game.borrowed) say('A festival camel is saddled for you', 2.4);
      }
      const p = player.model.root.position;
      Shop.horse.root.position.set(p.x + 1.5, p.y, p.z + 0.5);
      setTimeout(() => {
        if (!game || game.kind !== 'race' || Shop.mounted) return;
        const pp = player.model.root.position;
        Shop.horse.root.position.set(pp.x + 1.5, pp.y, pp.z + 0.5);
        Shop.toggle();
      }, 240);
    }
    Quests.close();
    Sound.accept();
    floatText?.('Camel race: ride through the five gates!', '#ffe2a0');
  }
  function endRace(winIt) {
    if (!game || game.kind !== 'race') return;
    const g = game; game = null;
    for (const r of gateRings) { scene.remove(r); }
    gateRings = [];
    if (ck) ck.visible = false;
    if (g.borrowed) {
      if (Shop.mounted) Shop.toggle();
      Gear.wear('mount', '');
      Quests.drop('camel');
    }
    if (winIt) {
      const f = fdata(), t = Math.round(g.t * 10) / 10;
      if (!f.raceBest || t < f.raceBest) f.raceBest = t;
      Cosmetics.stats().races['Festival'] = f.raceBest;
      win('race', 70 + (t < 35 ? 20 : 0), `Camel race won in ${t}s!`);
    } else say('The camel race is over. Try again at the herald.', 2.4);
  }
  function spawnContestFoe(round) {
    if (!game || game.kind !== 'sword') return;
    const a = Math.random() * Math.PI * 2, rr = 6.5;
    let x = SX + 10.5 + Math.sin(a) * rr, z = SZ - 2 + Math.cos(a) * rr;
    if (insideSolid(new THREE.Vector3(x, height(x, z) + 0.6, z), 0.5)) { x = SX + 10.5 + 2.4; z = SZ - 2 + 1.2; }
    const names = ['Festival Swordsman', 'Festival Veteran', 'Festival Champion'];
    const def = foeLike(x, z, names[round], round === 2 ? 1 : 0);
    def.hp = [55, 75, 105][round]; def.dmg = [11, 14, 17][round];
    def.at = [x, z];
    const foe = Battle.spawn(def, { tag: 'festival', aggro: 32, scale: 1 + round * 0.04, onDie: () => {
      if (!game || game.kind !== 'sword') return;
      game.round++;
      player.hp = Math.min(player.maxHp, player.hp + 35);
      if (game.round >= 3) { game = null; win('sword', 90, 'You win the festival sword contest!'); }
      else { say(`Round ${game.round + 1} of 3`, 1.8); setTimeout(() => spawnContestFoe(game?.round || 0), 1200); }
    } });
    game.foes = [foe];
  }
  function startContest() {
    if (game) return say('Finish the festival game you started', 1.6);
    if (player.state === 'dead') return;
    game = { kind: 'sword', round: 0, foes: [], x: player.model.root.position.x, z: player.model.root.position.z };
    Quests.close(); Sound.accept();
    floatText?.('Sword contest: beat three fighters in the ring', '#ffe2a0');
    spawnContestFoe(0);
  }
  function digTreasure() {
    if (!game || game.kind !== 'treasure') return;
    game = null;
    burst?.(new THREE.Vector3(player.model.root.position.x, player.model.root.position.y + 1, player.model.root.position.z), 0xffd76a, 24);
    win('treasure', 55, 'You found the festival treasure!');
    Quests.save();
  }
  function startTreasure() {
    if (game) return say('Finish the festival game you started', 1.6);
    let x = SX, z = SZ, placed = false;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2, d = rnd(13, Math.min(34, townR * 0.65));
      const px = SX + Math.sin(a) * d, pz = SZ + Math.cos(a) * d;
      if (Terrain.wet(px, pz) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.6, pz), 1.2)) continue;
      if (Math.hypot(px - player.model.root.position.x, pz - player.model.root.position.z) < 9) continue;
      x = px; z = pz; placed = true; break;
    }
    if (!placed) { x = SX + 16; z = SZ + 9; }
    const dx = x - SX, dz = z - SZ, d = Math.round(Math.hypot(dx, dz));
    const ns = dz > 0 ? 'south' : 'north', ew = dx > 0 ? 'east' : 'west';
    const dir = (Math.abs(dx) > Math.abs(dz) * 1.6) ? ew : (Math.abs(dz) > Math.abs(dx) * 1.6) ? ns : ns + '-' + ew;
    game = { kind: 'treasure', x, z, clue: `A festival coin is buried about ${Math.round(d / 5) * 5} paces ${dir} of the festival square. Walk there and press F where the ground glows.` };
    Quests.close(); Sound.accept();
    say(game.clue, 4.2); floatText?.('Treasure hunt: ' + game.clue, '#ffe2a0');
  }
  function openHaggle() {
    const rounds = 3;
    const lots = ['Damascus brocade', 'Frankincense from Arabia', 'Glass of Hebron'].map(name => {
      const v = Math.round(rnd(55, 125)), ask = Math.round(v * rnd(1.22, 1.4));
      return { name, v, ask, hints: [] };
    });
    hag = { round: 0, wins: 0, lots, result: '' };
    Quests.close(); drawHaggle();
    $('talk').style.display = 'block'; Quests.show('The haggling game', '', [['Leave the game', () => { hag = null; }]]);
    $('talk').classList.add('pack', 'fest'); drawHaggle();
  }
  function hagOffer(mul) {
    if (!hag) return;
    const lot = hag.lots[hag.round];
    if (!lot) return;
    const offer = Math.round(lot.ask * mul);
    const deal = offer >= lot.v * 0.94;
    if (deal) hag.wins++;
    hag.result = deal ? `The merchant takes ${offer} silver for the ${lot.name}. A good bargain!` : `You offer ${offer}. The merchant laughs: "It cost me more than that!"`;
    hag.round++;
    Sound.coin();
    if (hag.round >= hag.lots.length) {
      const won = hag.wins >= 2;
      hag.done = true;
      if (won) {
        Quests.earn(60); Sound.fanfare(); giveTitle('haggle');
        if (!Quests.store.cos.owned.includes('fest_dye')) Cosmetics.award('fest_dye', '');
        floatText?.('Haggling won!  +60 silver', '#ffe08a');
      }
      Sound.coin();
    }
    drawHaggle();
  }
  function drawHaggle() {
    const t = $('talk'); Quests.show('The haggling game', '', [['Leave the game', () => { hag = null; }]]);
    t.classList.add('pack', 'fest');
    const body = $('talkBody'); body.replaceChildren();
    const wrap = document.createElement('div');
    if (!hag) { wrap.innerHTML = '<p>No game running.</p>'; body.append(wrap); return; }
    if (hag.done) {
      wrap.innerHTML = `<div class="coinline">You struck <b>${hag.wins} of ${hag.lots.length}</b> deals. ${hag.wins >= 2 ? 'A fine haggler! Your prize is <b>60 silver</b> and the Festival gold dye.' : 'The prize needs two good deals. Try again.'}</div><p style="margin-bottom:8px">${hag.result || ''}</p>`;
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Play another round'; b.onclick = () => openHaggle();
      const c = document.createElement('button'); c.type = 'button'; c.textContent = 'Close'; c.style.marginLeft = '8px'; c.onclick = () => { hag = null; Quests.close(); };
      wrap.append(b, c);
    } else {
      const lot = hag.lots[hag.round];
      const low = Math.round(lot.ask * 0.6), mid = Math.round(lot.ask * 0.82), high = Math.round(lot.ask * 0.97);
      wrap.innerHTML = `<div class="coinline">Lot ${hag.round + 1} of ${hag.lots.length} · Deals struck: <b>${hag.wins}</b> · <b>${hag.lots.length - hag.round}</b> lots left</div>
        <div class="jobCard"><h4>${lot.name}</h4><p>The merchant watches you closely. They ask <b>${lot.ask} silver</b> and will not go below a fair price. What do you offer?</p>
        <div class="riskRow"><button type="button" class="safe" data-m="0.6">Offer ${low}<small>Low offer · big saving if taken</small></button>
        <button type="button" class="bold" data-m="0.82">Offer ${mid}<small>Fair offer · may be refused</small></button>
        <button type="button" class="reckless" data-m="0.97">Offer ${high}<small>Near the asking price · almost sure</small></button></div></div>
        <p style="font-size:13px;color:#dccaa6">${hag.result || ''}</p>`;
      wrap.querySelectorAll('button[data-m]').forEach(b => b.onclick = () => hagOffer(+b.dataset.m));
    }
    body.append(wrap);
  }

  /* ---------- timed events ---------- */
  function acceptCaravan() {
    if (guardState) return say('You are already guarding the caravan', 1.6);
    const now = evClock();
    if (!now.active || now.kind !== 'caravan') return say('The caravan has already left', 1.6);
    guardState = { left: 4, t: 0, slot: now.slot };
    const p = player.model.root.position, base = caravanGroup.position;
    const names = ['Caravan Raider', 'Second Raider', 'Raider Captain', 'Desert Raider'];
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2, x = base.x + 11 + Math.sin(a) * 4, z = base.z + Math.cos(a) * 4;
      const def = foeLike(x, z, names[i], i === 2 ? 1 : 0);
      def.hp = [65, 65, 95, 65][i];
      Battle.spawn(def, { tag: 'festivalEv', aggro: 40, onDie: () => {
        if (!guardState) return;
        guardState.left--;
        if (guardState.left <= 0) {
          guardState = null;
          if (!cos().titles.guard) { Quests.store.cos.titles.guard = true; fdata().wins.guard = (fdata().wins.guard || 0) + 1; }
          win('guard', 95, 'The great caravan is safe!');
        }
      } });
    }
    Quests.close(); Sound.accept(); Sound.horn(0.8);
    floatText?.('Defend the great caravan from the raiders!', '#ffe2a0');
  }
  function openAuction() {
    const now = evClock();
    if (!now.active || now.kind !== 'auction') return say('The auction has ended', 1.4);
    Quests.show('Rare goods auction', '', [['Close']]);
    $('talk').classList.add('pack', 'fest');
    const body = $('talkBody'); body.replaceChildren();
    const c = cos(), wrap = document.createElement('div');
    wrap.innerHTML = `<div class="coinline">You carry <b>${Quests.state.silver} silver</b> · Rare lots from far roads, sold once each auction.</div>`;
    const lots = [['porcelain', 'Chinese porcelain from Baghdad', 85], ['amber', 'Baltic amber from Alexandria', 70], ['musk', 'Arabian musk from Petra', 95]];
    for (const [k, label, price] of lots) {
      const card = document.createElement('div'); card.className = 'jobCard';
      const sold = c.rare.includes(k) || (auctionGroup?.userData['sold_' + k] === now.slot);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'risk safe';
      b.textContent = sold ? 'In your collection' : `Bid ${price} silver`;
      b.disabled = sold || Quests.state.silver < price;
      if (!sold && Quests.state.silver < price) b.title = 'Not enough silver';
      b.onclick = () => {
        if (auctionGroup) auctionGroup.userData['sold_' + k] = now.slot;
        if (Quests.spend(price)) {
          if (!c.rare.includes(k)) c.rare.push(k);
          Quests.save(); Sound.buy(); floatText?.(`Won: ${label}`, '#ffd76a'); say(`You won the ${label.split(' from ')[0]}! It is now in your collection.`, 2.6);
        }
        openAuction();
      };
      card.innerHTML = `<h4>${label}</h4><p>${({ porcelain: 'A blue-and-white vase carried from the far east.', amber: 'Warm golden amber from the northern seas.', musk: 'A tiny flask of musk worth a camel.' })[k]}</p>`;
      card.append(b); wrap.append(card);
    }
    body.append(wrap);
  }

  /* ---------- the festival window ---------- */
  function open() {
    if (creating || Cosmetics.openState) return;
    if (Quests.talking && $('talk').classList.contains('fest') && $('talkName').textContent === 'The haggling game') { /* allow */ }
    Quests.show(`The festival of ${townName()}`, '', [['Close']]);
    $('talk').classList.add('pack', 'fest');
    drawPanel();
  }
  function nearEvent() { const p = player.model.root.position; return Math.hypot(p.x - SX, p.z - SZ) < townR + 130; }
  function drawPanel() {
    const body = $('talkBody'); body.replaceChildren();
    const p = player.model.root.position, here = TOWN(), inTown = Math.hypot(p.x - SX, p.z - SZ) < (here.r || 40) + 90;
    const c = cos(), f = fdata(), ev = evClock();
    const wrap = document.createElement('div');
    wrap.innerHTML = `<style>${document.getElementById('festStyle')?.textContent || ''}</style>
      <div class="festHead"><div><b>Festival of ${here.name}</b><span>This week's festival · it moves to a new town every week and brings banners, lights, music and a crowd.</span></div></div>
      <div class="coinline">${inTown ? 'You are at the festival. The herald stands by the arch; the games are open to all.' : `The festival is in <b>${here.name}</b> this week. Travel there to join the games. ${ev.active ? '' : ''}`}</div>
      <div class="festTitles">${Object.entries(TITLES).map(([k, v]) => `<span class="${c.titles[k] ? 'won' : ''}">${c.titles[k] ? '★' : '☆'} ${v}</span>`).join('')}</div>
      <div class="festEvent">${ev.active ? `<b>Live now: ${ev.kind === 'caravan' ? 'the great caravan needs guards' : 'the rare goods auction'}</b><span>At the festival square in ${townName()} · ${Math.floor(ev.left / 60)}:${String(Math.floor(ev.left % 60)).padStart(2, '0')} left</span>`: `<b>Next timed event</b><span>${ev.kind === 'caravan' ? 'The great caravan needs guards' : 'Rare goods auction'} in ${Math.ceil(ev.nextIn / 60)} min (watch the banner at the top of the screen).</span>`}</div>`;
    const games = [
      ['race', 'Camel race', 'Ride a festival camel (yours or a borrowed one) through five gates around the town. 70 silver and the Festival paint.', () => startRace(), c.titles.race],
      ['sword', 'Sword contest', 'Beat three fighters in the ring. 90 silver, the Festival gold robe and turban, and the title Festival Champion.', () => startContest(), c.titles.sword],
      ['haggle', 'Haggling game', 'Strike two good deals out of three. 60 silver, the Festival gold dye and the title Master Haggler.', () => openHaggle(), c.titles.haggle],
      ['treasure', 'Treasure hunt', 'Follow the clue to a buried festival coin. 55 silver, the Jewel of the Festival blade and the title Festival Treasure Hunter.', () => startTreasure(), c.titles.treasure],
    ];
    for (const [k, name, text, act, won] of games) {
      const card = document.createElement('div'); card.className = 'jobCard';
      card.innerHTML = `<h4>${name} ${won ? '<em>— title earned</em>' : ''}</h4><p>${text}</p>`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'risk safe';
      b.textContent = game ? 'Finish your current game first' : `Play: ${name}`;
      b.disabled = !!game || !inTown || player.state === 'dead';
      if (!inTown) b.title = `Travel to ${here.name} to play`;
      b.onclick = act; card.append(b); wrap.append(card);
    }
    if (ev.active) {
      const card = document.createElement('div'); card.className = 'jobCard';
      const isCar = ev.kind === 'caravan';
      card.innerHTML = `<h4>Live event: ${isCar ? 'Guard the great caravan' : 'Rare goods auction'}</h4><p>${isCar ? 'Raiders are closing in on a great caravan at the festival square. Defeat all four to earn 95 silver and the title Caravan Guardian.' : 'Three rare goods are under the hammer: Chinese porcelain, Baltic amber and Arabian musk. Each becomes a status item in your collection.'}</p>`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'risk bold';
      b.textContent = inTown ? (isCar ? 'Go to the caravan (F there)' : 'Go to the auction (F there)') : `Travel to ${townName()} (${Math.floor(ev.left / 60)}:${String(Math.floor(ev.left % 60)).padStart(2, '0')} left)`;
      b.disabled = !inTown;
      b.onclick = () => Quests.close();
      card.append(b); wrap.append(card);
    }
    body.append(wrap);
  }

  /* ---------- every frame ---------- */
  function update(dt) {
    if (creating || !siteBuilt) return;
    const p = player.model.root.position, near = Math.hypot(p.x - SX, p.z - SZ) < 320;
    site.visible = near;
    const dark = evening();
    for (const li of lights) li.intensity = dark * 1.5;
    for (const pp of people) {
      pp.root.visible = near;
      if (!near) continue;
      pp.ph += dt;
      pp.base += pp.sp * dt * 0.35;
      const r = pp.r + Math.sin(pp.ph * 0.7) * 0.5, x = SX + Math.sin(pp.base) * r, z = SZ + Math.cos(pp.base) * r;
      pp.root.position.set(x, height(x, z) + Math.abs(Math.sin(pp.ph * 3)) * 0.03, z);
      pp.root.rotation.y = Math.atan2(Math.cos(pp.base) * pp.sp, -Math.sin(pp.base) * pp.sp);
      swing(pp, dt, 1.2);
    }
    if (herald) { herald.visible = near; if (near && Math.random() < dt * 0.15) swing(herald, dt, 0.2); }
    // timed event props and banner
    const ev = evClock(), bnr = document.getElementById('eventBanner');
    if (caravanGroup) caravanGroup.visible = near && ev.active && ev.kind === 'caravan';
    if (auctionGroup) auctionGroup.visible = near && ev.active && ev.kind === 'auction';
    if (guardState && (!ev.active || ev.slot !== guardState.slot || Math.hypot(p.x - SX, p.z - SZ) > 260)) {
      Battle.clear('festivalEv'); guardState = null; say('The caravan event has ended', 2);
    }
    if (ev.slot !== eventSlot) {
      eventSlot = ev.slot;
      if (ev.active) {
        const words = ev.kind === 'caravan' ? 'The great caravan needs guards' : 'Rare goods auction';
        Sound.horn(0.7);
        floatText?.(`Festival event in ${townName()}: ${words}`, '#ffe08a');
        if (bnr) bnr.classList.add('pulse');
      }
    }
    if (bnr) {
      const tutDone = !!(Quests.store.tut && Quests.store.tut.finished);
      const show = ev.active && running && !creating && !Cosmetics.openState && (tutDone || near);
      bnr.style.display = show ? 'block' : 'none';
      if (show) {
        const words = ev.kind === 'caravan' ? 'Great caravan needs guards' : 'Rare goods auction';
        const txt = `★ Festival event in ${townName()}: ${words} · ${Math.floor(Math.max(0, ev.left) / 60)}:${String(Math.floor(Math.max(0, ev.left) % 60)).padStart(2, '0')}`;
        if (bnr.textContent !== txt) bnr.textContent = txt;
        bnr.onclick = open;
      }
    }
    // fireworks at night over the festival town
    if (near && dark > 0.6 && running && !creating) {
      lastFire -= dt;
      if (lastFire <= 0) {
        lastFire = rnd(1.8, 4.2);
        const fxp = SX + rnd(-14, 14), fzp = SZ + rnd(-14, 14), fyp = SY + rnd(10, 20);
        burst?.(new THREE.Vector3(fxp, fyp, fzp), flagColors[Math.floor(Math.random() * flagColors.length)], 22);
      }
    }
    // active game
    if (!game) return;
    if (game.kind === 'race') {
      const moved = Math.hypot(p.x - game.sx, p.z - game.sz);
      if (!game.started && moved > 3) game.started = true;
      if (game.started) game.t += dt;
      while (game.i < game.pts.length) {
        const g = game.pts[game.i];
        if (Math.hypot(p.x - g.x, p.z - g.z) < g.r) {
          const ring = gateRings[game.i]; if (ring) ring.visible = false;
          game.i++; Sound.accept(); floatText?.(`Gate ${game.i} of ${game.pts.length}`, '#ffe2a0');
        } else break;
      }
      if (game.i >= game.pts.length && Math.hypot(p.x - game.sx, p.z - game.sz) < 12) return endRace(true);
      if (game.t > 210) return endRace(false);
    } else if (game.kind === 'sword') {
      if (player.state === 'dead') { Battle.clear('festival'); game = null; say('You were bested in the ring. Speak to the herald to try again.', 2.8); }
      else if (Math.hypot(p.x - SX, p.z - SZ) > 140) { Battle.clear('festival'); game = null; say('You left the contest', 1.8); }
    } else if (game.kind === 'treasure') {
      if (Math.hypot(p.x - game.x, p.z - game.z) > 160) { game = null; say('You lost the treasure trail', 2); }
    }
  }
  function draw(dt) {
    if (!siteBuilt) return;
    const p = player.model.root.position, show = running && !mapOpen && !creating && !Cosmetics.openState;
    if (game?.kind === 'race') {
      if (gateRings.length !== game.pts.length) {
        for (const r of gateRings) scene.remove(r);
        gateRings = [];
        for (const pt of game.pts) {
          const ring = new THREE.Group();
          const tor = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.16, 8, 34), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.92 }));
          tor.rotation.x = Math.PI / 2; ring.add(tor);
          const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 10, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
          pil.position.y = 5; ring.add(pil);
          ring.position.set(pt.x, height(pt.x, pt.z) + 0.3, pt.z);
          scene.add(ring); gateRings.push(ring);
        }
      }
      gateRings.forEach((r, i) => { r.visible = show && i >= game.i && Math.hypot(r.position.x - p.x, r.position.z - p.z) < 260; });
    } else if (gateRings.length) { for (const r of gateRings) scene.remove(r); gateRings = []; }
    if (game?.kind === 'treasure') {
      if (!beacon) {
        beacon = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.1, 8, 26), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.85 }));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; beacon.add(ring);
        beacon.userData.ring = ring;
        scene.add(beacon);
      }
      const d = Math.hypot(p.x - game.x, p.z - game.z);
      beacon.visible = show && d < 38;
      if (beacon.visible) {
        beacon.position.set(game.x, height(game.x, game.z), game.z);
        const k = 1 + Math.sin(performance.now() / 300) * 0.12; beacon.userData.ring.scale.setScalar(d < 12 ? k : 0.8);
      }
    } else if (beacon) beacon.visible = false;
    void dt;
  }
  function goal() {
    if (!game) return null;
    if (game.kind === 'race') {
      if (game.i < game.pts.length) return `Festival camel race: ride through gate ${game.i + 1} of ${game.pts.length} (${Math.round(game.t)}s)`;
      return `Festival camel race: back to the start arch (${Math.round(game.t)}s)`;
    }
    if (game.kind === 'sword') return `Festival sword contest: round ${Math.min(3, (game.round || 0) + 1)} of 3`;
    if (game.kind === 'treasure') return 'Festival treasure hunt: ' + game.clue;
    return null;
  }
  function closeWorld() { if (game?.kind === 'race') endRace(false); Battle.clear('festival'); Battle.clear('festivalEv'); game = null; guardState = null; hag = null; }

  addEventListener('game-loaded', () => {
    // style for the festival cards (injected once)
    const st = document.createElement('style'); st.id = 'festStyle';
    st.textContent = `.festHead{margin-bottom:6px}.festHead b{display:block;color:#ffe2a0;font-size:20px}.festHead span{font-size:13px;color:#cdb98f}.festTitles{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}.festTitles span{padding:2px 8px;border-radius:999px;border:1px solid #3d5a74;background:rgba(18,36,54,.6);font-size:12px;color:#bda77c}.festTitles span.won{border-color:#ffd76a;color:#ffe08a}.festEvent{margin:6px 0 8px;padding:7px 10px;border:1px solid #c9a45c;border-radius:8px;background:rgba(201,164,92,.12)}.festEvent b{display:block;color:#ffe2a0}.festEvent span{font-size:12.5px;color:#e6d6b0}.jobCard h4 em{font-style:normal;font-size:11px;color:#ffd76a;font-weight:normal}.jobCard button.risk{flex:none;width:auto;padding:6px 14px}`;
    document.head.append(st);
    buildSite();
  });
  addEventListener('keydown', e => {
    if (creating || e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'Escape') { if (game?.kind === 'race') endRace(false); else if (game?.kind === 'sword') { Battle.clear('festival'); game = null; } else if (game?.kind === 'treasure') game = null; }
  });
  addEventListener('pagehide', () => { try { if (Shop.mounted) Shop.toggle(); } catch (e) { /* ok */ } });

  return { open, draw, update, goal, closeWorld, acceptCaravan, openAuction, startRace, startContest, startTreasure, openHaggle,
    get game() { return game; }, get guard() { return guardState; }, get site() { return site; }, get at() { return { x: SX, z: SZ, town: townName() }; },
    get town() { return townName(); }, get townInfo() { return TOWN(); }, get event() { return evClock(); }, get titles() { return TITLES; },
    get hag() { return hag; }, weekNo };
})();
