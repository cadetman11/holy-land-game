'use strict';
/* Townsfolk who can be hurt or robbed.
   A sword swing kills an ordinary townsperson: they fall, the wanted level rises, and after a
   short while a new person takes their place so the town stays alive. Walking beside or behind
   someone shows a pickpocket prompt (F). A small purse is stolen if nobody notices; being in
   front of them or moving fast makes them much more likely to notice, which raises the wanted level. */
const Civilians = (() => {
  const protectedBodies = new Set();
  for (const q of Object.values(PEOPLE)) if (q.body) protectedBodies.add(q.body);
  for (const c of Justice.captains) if (c.body) protectedBodies.add(c.body);

  let clock = 0, playerSpeed = 0, lastHitCrime = -99, lastAttempt = -99;
  const lastPos = new THREE.Vector3(NaN, 0, NaN);
  const replacements = [];
  const COOLDOWN = 1.4;

  function rebuildProtected() {
    for (const q of Object.values(PEOPLE)) if (q.body) protectedBodies.add(q.body);
    for (const c of Justice.captains) if (c.body) protectedBodies.add(c.body);
  }
  const isProtected = p => !p || p.dead || protectedBodies.has(p) || p.role === 'templar';
  const isPickable = p => p && !p.dead && !isProtected(p) && p.role !== 'child';
  const place = p => p.root.position;
  const facingOf = p => ({ x: Math.sin(p.root.rotation.y), z: Math.cos(p.root.rotation.y) });
  const here = () => player.model.root.position;

  // forward = how much the player stands in front of the townsperson (+1 front, -1 behind)
  function frontness(p) {
    const at = place(p), q = here(), dx = q.x - at.x, dz = q.z - at.z, d = Math.hypot(dx, dz) || 1;
    const f = facingOf(p);
    return (dx * f.x + dz * f.z) / d;
  }
  function inReach(p, maxDist) {
    const at = place(p), q = here(), d = Math.hypot(q.x - at.x, q.z - at.z);
    if (d > maxDist || d < 0.05) return false;
    const f = facingOf(p), dx = at.x - q.x, dz = at.z - q.z;
    return (dx * f.x + dz * f.z) / d > 0.15;
  }

  function kill(p, byPlayer) {
    if (p.dead) return;
    p.dead = true; p.deadT = 0; p.deadX = p.root.position.x; p.deadZ = p.root.position.z;
    p.root.rotation.x = 0;
    const at = p.root.position.clone(); at.y += 1.0;
    burst(at, 0xb3261c, 14);
    const rec = {
      kind: p.kind, route: p.route, width: p.width, role: p.role, faith: p.faith, culture: p.culture,
      speed: p.speed, home: p.home ? [...p.home] : [p.root.position.x, p.root.position.z], face: p.face || p.root.rotation.y,
    };
    replacements.push({ due: clock + rand(18, 30), rec });
    if (byPlayer) {
      say('A townsperson falls — the town will remember that', 2.3);
      Justice.crime('kill', 'A townsperson is dead', 2);
    }
  }

  // a sword swing at a nearby townsperson; returns true if a person was struck
  function tryHit(a) {
    if (a !== player) return false;
    const q = here();
    let best = 4, hit = null;
    for (const p of folk) {
      if (p.dead || isProtected(p)) continue;
      const at = p.root.position, dx = at.x - q.x, dz = at.z - q.z, d = Math.hypot(dx, dz);
      if (d > 2.15 || d >= best) continue;
      const fx = Math.sin(a.model.root.rotation.y), fz = Math.cos(a.model.root.rotation.y);
      if (d > 0.01 && (dx * fx + dz * fz) / d < 0.2) continue;
      best = d; hit = p;
    }
    if (!hit) return false;
    if (clock - lastHitCrime > 2.0) lastHitCrime = clock;
    kill(hit, true);
    return true;
  }

  function eligibleSpot(p) {
    if (!isPickable(p) || p.pickCool > clock) return false;
    const at = place(p), q = here(), d = Math.hypot(q.x - at.x, q.z - at.z);
    if (d < 0.55 || d > 2.2) return false;
    if (Shop.mounted || Boats.aboard || Homes.inside) return false;
    return true;   // any side: beside and behind are safer, in front is risky
  }
  function pickpocketSpots() {
    if (!running || duel || Quests.talking || mapOpen || player.state === 'dead' || Net.dueling) return [];
    const out = [];
    for (const p of folk) {
      if (!eligibleSpot(p)) continue;
      const at = place(p), d = Math.hypot(here().x - at.x, here().z - at.z);
      const label = frontness(p) > 0.35 ? 'F: pickpocket (in front — risky)' : 'F: pickpocket';
      out.push({ x: at.x, z: at.z, r: 2.25, d, label, act: () => attempt(p) });
    }
    // return nearest first so the prompt picks the closest person
    return out.sort((a, b) => a.d - b.d).slice(0, 4);
  }

  function attempt(p) {
    if (!eligibleSpot(p)) return false;
    const q = here(), at = place(p), d = Math.hypot(q.x - at.x, q.z - at.z);
    if (d > 2.4) return false;
    const front = frontness(p);   // +1 player is in front, -1 behind
    let chance = 0.26;            // behind and still: a good chance to go unseen
    if (front > 0.35) chance += 0.42;          // standing in front of them
    if (playerSpeed > 6.2) chance += 0.4;      // sprinting or galloping past
    else if (playerSpeed > 3.4) chance += 0.16;
    chance = clamp(chance, 0.05, 0.95);
    const noticed = Math.random() < chance;
    p.pickCool = clock + (noticed ? 8 : COOLDOWN);
    p.attempt = (p.attempt || 0) + 1;
    if (noticed) {
      p.root.rotation.y = Math.atan2(q.x - at.x, q.z - at.z);   // spins round to face you
      p.pickCool = clock + 10;
      say('Caught! The pickpocket is seen — wanted level rises', 2.2);
      try { Sound.talk?.(); } catch (e) { /* no sound yet */ }
      Justice.crime('pickpocket', 'Pickpocket seen', 1);
      return false;
    }
    const coins = Math.floor(rand(2, 8));   // 2 to 7 silver
    Quests.earn(coins);
    if (typeof Rep !== 'undefined' && Rep.addFear) Rep.addFear(1, 'Pickpocketing');
    say(`Pickpocketed ${coins} silver — nobody noticed`, 1.9);
    try { Sound.accept?.(); } catch (e) { /* no sound yet */ }
    return true;
  }

  spotSources.push(pickpocketSpots);

  function update(dt) {
    clock += dt;
    // speed of the player, for the pickpocket notice chance
    const q = here();
    if (Number.isFinite(lastPos.x)) {
      const moved = Math.hypot(q.x - lastPos.x, q.z - lastPos.z);
      playerSpeed = dt > 0 && moved < 20 ? moved / dt : 0;
    }
    lastPos.copy(q);
    // clear old bodies and bring new people into town later
    for (let i = folk.length - 1; i >= 0; i--) {
      const p = folk[i];
      if (!p.dead) continue;
      if (p.deadT >= 14) {
        if (p.root.parent) p.root.parent.remove(p.root);
        folk.splice(i, 1);
      }
    }
    for (let i = replacements.length - 1; i >= 0; i--) {
      const r = replacements[i];
      if (clock < r.due) continue;
      replacements.splice(i, 1);
      const rec = r.rec;
      let np = null;
      if (rec.kind === 'walk' && rec.route && rec.route.length > 1) {
        np = addWalker(rec.route, rec.width, rec.role, rec.speed, rec.faith, rec.culture);
      } else {
        const h = rec.home || [rec.x || 0, rec.z || 0];
        addStander(h[0], h[1], rec.face, rec.role, rec.faith, rec.culture);
        np = folk[folk.length - 1];
      }
      if (np) np.replaced = true;
    }
  }

  function reset() {
    clock = 0; playerSpeed = 0; lastHitCrime = -99; lastAttempt = -99;
    lastPos.set(NaN, 0, NaN);
    // remove corpses from a previous run and clear pending replacements
    for (let i = folk.length - 1; i >= 0; i--) {
      const p = folk[i];
      if (p.dead && !p.wasDead) { if (p.root.parent) p.root.parent.remove(p.root); folk.splice(i, 1); }
    }
    replacements.length = 0;
    for (const p of folk) { p.dead = false; p.deadT = 0; p.pickCool = 0; p.hp = undefined; p.root.rotation.x = 0; }
  }

  // expose for checks and for the wanted system in tests
  return {
    update, reset, tryHit, pickpocketSpots, attempt, kill,
    isProtected, isPickable, eligibleSpot, frontness,
    get clock() { return clock; },
    get speed() { return playerSpeed; },
    get pending() { return replacements.length; },
    get bodies() { return folk; },
  };
})();
