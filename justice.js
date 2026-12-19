'use strict';
/* Wanted level, town guard captains, fines and breakable town jars.
   Stars rise when the player commits a crime in or near a town. At two stars and above,
   town guards and soldiers come to stop the player. Away from the guards, or out of sight
   indoors, the trail grows cold and the stars fall one by one. A captain in every town
   takes a fine or a bribe to clear the matter. */
const Justice = (() => {
  let wanted = 0, heat = 0, decayClock = 0, spawnClock = 0, brawlAt = -99, clock = 0;
  let lastReason = '';
  const captains = [], jars = [];
  const JAR_W = 0.78;
  const jarMat = new THREE.MeshStandardMaterial({ color: linear(0xa85a32), roughness: 0.86 });
  const jarGeo = new THREE.LatheGeometry([[0, 0], [0.16, 0.02], [0.27, 0.28], [0.22, 0.52], [0.1, 0.66], [0.14, 0.74]].map(p => new THREE.Vector2(...p)), 12);
  const jarGeo2 = new THREE.LatheGeometry([[0, 0], [0.2, 0.04], [0.3, 0.3], [0.24, 0.54], [0.13, 0.66], [0.19, 0.7]].map(p => new THREE.Vector2(...p)), 12);
  const starEls = [], towns = [];

  // every real town on the map, plus Jerusalem itself
  for (const t of TOWNS) if (!t.small) towns.push({ name: t.name, x: t.x, z: t.z, r: t.r || 35 });
  if (!towns.some(t => t.name === 'Jerusalem')) towns.unshift({ name: 'Jerusalem', x: -150, z: 20, r: 95 });

  const here = () => player.model.root.position;
  const dist2 = (x, z) => Math.hypot(here().x - x, here().z - z);
  function nearestTown() {
    let best = null, bd = Infinity;
    for (const t of towns) { const d = Math.hypot(here().x - t.x, here().z - t.z); if (d < bd) { bd = d; best = t; } }
    return best ? { town: best, d: bd } : null;
  }
  function openSpot(cx, cz, r0, r1, pad, roadClear = 1.5, avoid = 3.5, clearMarket = false) {
    for (let rad = r0; rad <= r1; rad += 2.2) for (let k = 0; k < 18; k++) {
      const a = k * (Math.PI * 2 / 18) + rad * 0.37, x = cx + Math.sin(a) * rad, z = cz + Math.cos(a) * rad;
      if (Terrain.wet(x, z) || inHouse(x, z, 1.2) || fromRoad(x, z) < roadClear) continue;
      const y = height(x, z);
      if (insideSolid(new THREE.Vector3(x, y + 0.8, z), pad)) continue;
      if (captains.some(c => Math.hypot(c.x - x, c.z - z) < avoid) || jars.some(j => Math.hypot(j.x - x, j.z - z) < avoid)) continue;
      // keep the captain outside every market prompt, so trading is never hidden behind "talk to the captain"
      if (clearMarket && typeof Trade !== 'undefined' && Trade.spots.some(m => Math.hypot(m.x - x, m.z - z) < 9)) continue;
      return [x, z];
    }
    return null;
  }

  // a guard captain in each town, with a clear prompt to pay a fine or a bribe
  for (const t of towns) {
    const s = openSpot(t.x, t.z, 10, Math.max(18, t.r * 0.75), 0.7, 1.2, 4.5, true);
    if (!s) continue;
    const [x, z] = s;
    const face = Math.atan2(t.x - x, t.z - z);
    addStander(x, z, face, 'templar', 'christian', t.culture);
    const cap = { town: t, name: 'Captain of ' + t.name, x, z, face, body: folk[folk.length - 1] };
    captains.push(cap);
  }

  // clay jars near each town market: hitting one with a blade breaks it and raises the stars
  function makeJar(x, z, i) {
    const y = height(x, z);
    const mesh = new THREE.Mesh(i % 2 ? jarGeo : jarGeo2, jarMat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = (i * 1.7 + x * 0.1 + z * 0.07) % 6.28;
    mesh.castShadow = true;
    scene.add(mesh);
    const solidRef = solid(x, z, JAR_W, JAR_W, y + 0.7);
    solidRef.jar = true;
    const jar = { x, z, y, mesh, solid: solidRef, broken: false };
    jars.push(jar);
    return jar;
  }
  for (const t of towns) {
    for (let i = 0; i < 2; i++) {
      const s = openSpot(t.x, t.z, 5, Math.max(20, t.r * 0.7), 1.0, 3.2, 3.5);
      if (!s) break;
      makeJar(s[0], s[1], jars.length);
    }
  }

  /* ---------- HUD ---------- */
  function buildHud() {
    const row = $('wantedStars');
    if (!row) return;
    for (let i = 0; i < 5; i++) {
      const s = document.createElement('span');
      s.className = 'star'; s.textContent = '★'; s.setAttribute('aria-hidden', 'true');
      row.append(s); starEls.push(s);
    }
  }
  const PHRASES = ['Clean · no bounty', 'Disturbance', 'Guards searching', 'Guards hunting', 'Soldiers called', 'Full manhunt'];
  function drawHud() {
    for (let i = 0; i < starEls.length; i++) starEls[i].classList.toggle('on', i < wanted);
    const label = $('wantedLabel');
    if (label) label.textContent = `Wanted · ${wanted} / 5 · ${PHRASES[wanted]}`;
    const box = $('wanted');
    if (box) box.classList.toggle('hot', wanted > 0);
  }
  function flash() {
    const box = $('wanted');
    if (!box) return;
    box.classList.remove('bump');
    void box.offsetWidth;
    box.classList.add('bump');
  }

  /* ---------- stars and guards ---------- */
  function liveGuards() { return Battle.list.filter(f => f.tag === 'justice' && f.state !== 'dead'); }
  function clearGuards() { if (Battle.list.some(f => f.tag === 'justice')) Battle.clear('justice'); }
  function quota() { return wanted >= 5 ? 4 : wanted >= 4 ? 3 : wanted >= 3 ? 2 : wanted >= 2 ? 1 : 0; }
  function guardDef(soldier, x, z) {
    return {
      name: soldier ? 'Town soldier' : 'Town guard', at: [x, z], yaw: 0,
      hp: soldier ? 125 : 85, dmg: soldier ? 17 : 12, wind: soldier ? 0.56 : 0.64, pause: soldier ? [0.8, 1.5] : [1.1, 2.0],
      guard: soldier ? 0.45 : 0.32, combo: soldier ? 2 : 1, speed: soldier ? 2.75 : 2.5,
      look: {
        tunic: soldier ? 0x4a3038 : 0x5a6068, armor: soldier ? 0x7a7f86 : 0x8a9098, trousers: soldier ? 0x302a2a : 0x3c3a36,
        head: 'helm', cloth: soldier ? 0x7a2f24 : 0xe8e2d2, beard: 0x241810,
        shield: soldier ? 0x5a3020 : 0x8a5a2a, shieldSize: 0.27, sword: 'sabre', cape: soldier ? 0x6a2a22 : undefined,
      },
    };
  }
  function spawnPointNearPlayer() {
    const p = here();
    for (let rad = 11; rad <= 24; rad += 3) for (let k = 0; k < 14; k++) {
      const a = k * (Math.PI * 2 / 14) + rad * 0.71, x = p.x + Math.sin(a) * rad, z = p.z + Math.cos(a) * rad;
      if (Terrain.wet(x, z) || inHouse(x, z, 0.6)) continue;
      if (insideSolid(new THREE.Vector3(x, height(x, z) + 0.8, z), 0.7)) continue;
      return [x, z];
    }
    return null;
  }
  function addGuard(soldier) {
    const s = spawnPointNearPlayer();
    if (!s) return;
    const [x, z] = s;
    const g = Battle.spawn(guardDef(soldier, x, z), { tag: 'justice', aggro: 75, x, z, onDie: f => guardDown(f) });
    g.model.root.rotation.y = Math.atan2(here().x - x, here().z - z);
    g.justice = true;
    return g;
  }
  function guardDown(f) {
    if (f._down) return;
    f._down = true;
    raise(1, 'A town guard has fallen', 'guard');
  }
  function syncGuards(dt) {
    spawnClock -= dt;
    const live = liveGuards();
    if (wanted < 2) { if (Battle.list.some(f => f.tag === 'justice')) clearGuards(); return; }
    const near = nearestTown();
    const policed = near && near.d < Math.max(85, near.town.r + 38);
    // guards who have been left far behind give up and go home
    if (live.length && live.every(g => Math.hypot(g.model.root.position.x - here().x, g.model.root.position.z - here().z) > 44) && !Battle.list.some(g => g.tag === 'justice' && g.engaged)) {
      clearGuards(); return;
    }
    const want = quota(), have = live.length;
    if (have > want) {   // one fewer star: send the furthest guard back to his post
      const far = live.slice().sort((a, b) => Math.hypot(b.model.root.position.x - here().x, b.model.root.position.z - here().z) - Math.hypot(a.model.root.position.x - here().x, a.model.root.position.z - here().z))[0];
      if (far) Battle.remove(far);
      return;
    }
    if (!policed || Homes.inside || player.state === 'dead') return;
    if (have >= want || spawnClock > 0) return;
    const soldiers = live.filter(g => g.data.name === 'Town soldier').length;
    const needSoldiers = wanted >= 5 ? 2 : wanted >= 4 ? 1 : 0;
    const soldier = soldiers < needSoldiers;
    if (addGuard(soldier)) spawnClock = 1.4;
  }
  function raise(delta, reason, kind = 'crime') {
    const before = wanted;
    wanted = Math.max(0, Math.min(5, wanted + delta));
    heat = 0; decayClock = 0; lastReason = reason;
    if (typeof Rep !== 'undefined' && Rep.onCrime) Rep.onCrime(kind, delta, wanted);
    if (wanted !== before) {
      say(`Wanted ${wanted} of 5 — ${reason}`, 2.4);
      flash();
    } else if (wanted >= 5) {
      say('Wanted 5 of 5 — the whole town is after you', 1.8);
    }
    drawHud();
    if (wanted < 2) clearGuards();
    else syncGuards(0);
    return wanted;
  }
  function clearWanted(msg) {
    const had = wanted;
    wanted = 0; heat = 0; decayClock = 0; spawnClock = 0;
    clearGuards();
    drawHud();
    if (had > 0) { say(msg || 'Wanted cleared — you are free to go', 2.6); flash(); }
  }
  function decayFrom(dt) {
    if (wanted <= 0) return;
    heat += dt;
    const live = liveGuards();
    const p = here();
    const nearGuard = !Homes.inside && live.some(g => Math.hypot(g.model.root.position.x - p.x, g.model.root.position.z - p.z) < 30);
    if (heat < 7 || nearGuard) { decayClock = Math.max(0, decayClock - dt * 0.25); return; }
    decayClock += dt;
    const need = 10 + wanted * 4;
    if (decayClock < need) return;
    decayClock = 0;
    wanted--;
    const hadGuards = Battle.list.some(f => f.tag === 'justice');
    drawHud();
    if (wanted < 2 && hadGuards) clearGuards();
    if (wanted <= 0) { heat = 0; say('Wanted cleared — the trail has gone cold', 2.6); flash(); }
    else { say(`Wanted lowered to ${wanted} of 5 — the trail grows cold`, 2.2); flash(); }
  }

  /* ---------- crimes ---------- */
  function crime(kind, reason, delta) {
    const d = delta ?? (kind === 'kill' ? 2 : 1);
    return raise(d, reason || {
      pickpocket: 'Pickpocket seen', brawl: 'Brawling in town', kill: 'A townsperson is dead',
      vandal: 'Breaking town property', guard: 'Attacking a town guard',
    }[kind] || 'Crime in town', kind);
  }
  function pay(kind) {
    if (wanted <= 0) { say('You have no bounty to clear', 1.8); return false; }
    const fine = wanted * 12, bribe = wanted * 22;
    const cost = kind === 'bribe' ? bribe : fine;
    if (Quests.state.silver < cost) {
      say(`You need ${cost} silver for the ${kind === 'bribe' ? 'bribe' : 'fine'}`, 2.4);
      return false;
    }
    Quests.spend(cost);
    const tail = kind === 'bribe' ? 'Bribe paid' : 'Fine paid';
    clearWanted(`${tail} (${cost} silver) — wanted cleared`);
    try { Sound.accept?.(); } catch (e) { /* no sound yet */ }
    return true;
  }
  function openCaptain(cap) {
    if (wanted <= 0) {
      return Quests.show(cap.name, 'The streets are quiet and your name is clear. Move along, traveller.', [['Farewell']], 'templar');
    }
    const fine = wanted * 12, bribe = wanted * 22, silver = Quests.state.silver;
    const text = `You are wanted at ${wanted} of 5 stars. You can settle this here: a fine of ${fine} silver clears the charge, or a bribe of ${bribe} silver makes it disappear quietly. You carry ${silver} silver.`;
    Quests.show(cap.name, text, [
      [`Pay fine (${fine} silver)`, () => pay('fine')],
      [`Pay bribe (${bribe} silver)`, () => pay('bribe')],
      ['Not now'],
    ], 'templar');
  }
  spotSources.push(() => captains.map(c => ({
    x: c.x, z: c.z, r: 3.6,
    label: wanted > 0 ? `F: ${c.name} — fine ${wanted * 12} or bribe ${wanted * 22} silver` : `F: talk to ${c.name}`,
    act: () => openCaptain(c),
  })));

  // a blade swung at a captain or a townsperson starts a brawl
  function swingAtTown(a) {
    if (a !== player || wanted >= 5) return false;
    const p = here(), fx = Math.sin(a.model.root.rotation.y), fz = Math.cos(a.model.root.rotation.y);
    let struck = null, best = 4;
    for (const c of captains) { const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d < 2.5 && (dx * fx + dz * fz) / (d || 1) > 0.25 && d < best) { best = d; struck = c; } }
    if (!struck) for (const f of folk) {
      const at = f.root.position, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz);
      if (d > 0.1 && d < 2.1 && (dx * fx + dz * fz) / d > 0.2 && d < best) { best = d; struck = f; }
    }
    if (!struck) return false;
    if (clock - brawlAt > 2.5) { brawlAt = clock; crime('brawl', 'Brawling in town', 1); }
    return true;
  }

  // breakable jars
  function smash(jar) {
    if (jar.broken) return;
    jar.broken = true;
    scene.remove(jar.mesh);
    unsolid(jar.solid);
    burst(new THREE.Vector3(jar.x, jar.y + 0.6, jar.z), 0xb06236, 12);
    try { sfx.clang(); } catch (e) { /* fine */ }
    say('You smash a clay jar', 1.6);
    crime('vandal', 'Breaking town property', 1);
  }
  function trySmash(a) {
    if (a !== player) return false;
    const p = here(), fx = Math.sin(a.model.root.rotation.y), fz = Math.cos(a.model.root.rotation.y);
    let jar = null, best = 4;
    for (const j of jars) {
      if (j.broken) continue;
      const dx = j.x - p.x, dz = j.z - p.z, d = Math.hypot(dx, dz);
      if (d < 2.35 && (dx * fx + dz * fz) / (d || 1) > 0.15 && d < best) { best = d; jar = j; }
    }
    if (!jar) return false;
    smash(jar);
    return true;
  }
  function restoreJars() {
    for (const j of jars) {
      if (!j.broken) continue;
      j.broken = false;
      scene.add(j.mesh);
      const s = solid(j.x, j.z, JAR_W, JAR_W, j.y + 0.7);
      s.jar = true;
      j.solid = s;
    }
  }

  /* ---------- frame and reset ---------- */
  function update(dt) {
    clock += dt;
    if (Net.guest) return;
    if (wanted > 0) decayFrom(dt);
    if (wanted > 0) syncGuards(dt);
  }
  function draw() { drawHud(); }
  function reset() {
    wanted = 0; heat = 0; decayClock = 0; spawnClock = 0; clock = 0; brawlAt = -99;
    clearGuards();
    restoreJars();
    drawHud();
  }

  buildHud();
  drawHud();
  return {
    update, draw, reset, crime, pay, trySmash, swingAtTown,
    openCaptain,
    get wanted() { return wanted; },
    get heat() { return heat; },
    get guards() { return liveGuards(); },
    get captains() { return captains; },
    get jars() { return jars; },
    get starsText() { return `Wanted ${wanted} of 5 — ${PHRASES[wanted]}`; },
    lastReason: () => lastReason,
  };
})();
