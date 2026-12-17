'use strict';
/* Fast ways to earn silver: escort jobs, cargo runs, town races, risky desert deliveries and horse couriers.
   Every job is a card with three choices: Safe, Bold and Reckless. More risk means more pay,
   more time pressure and more bandits on the road. Courier work opens when you own a horse. */
const Jobs = (() => {
  const RISK = {
    safe:     { label: 'Safe',     mul: 1,    ambush: 0, tough: 1,    time: 1 },
    bold:     { label: 'Bold',     mul: 1.65, ambush: 1, tough: 1,    time: 0.88 },
    reckless: { label: 'Reckless', mul: 2.6,  ambush: 2, tough: 1.18, time: 0.76 },
  };
  const ICON = { escort: 'camel', cargo: 'sack', race: 'horse', delivery: 'scroll', courier: 'horse' };
  const hasHorse = () => ['horse', 'courser', 'stallion'].some(k => Quests.owns(k));
  const jd = () => { const s = Quests.store; const j = s.jobs ||= { active: null, done: 0, log: [], best: {} }; j.log ||= []; j.best ||= {}; return j; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const dist = (p, t) => Math.hypot(p.x - t.x, p.z - t.z);
  const townList = () => [{ name: 'Jerusalem', x: START[0], z: START[1], r: 44 }, ...TOWNS.filter(t => !t.small && t.name && t.r >= 20 && t.name !== 'Jerusalem')];
  function nearestTown(p) {
    let best = null, bd = 1e9;
    for (const t of townList()) { const d = Math.hypot(p.x - t.x, p.z - t.z); if (d < bd) { bd = d; best = t; } }
    return best || { name: 'Jerusalem', x: -184, z: 12, r: 40 };
  }
  function farTown(p, fromName) {
    const named = ['Baghdad', 'Alexandria', 'Damascus', 'Cairo', 'Petra', 'Gaza', 'Acre'];
    let pool = townList().filter(t => t.name !== fromName && t.name !== 'Jerusalem');
    if (!pool.length) return nearestTown(p);
    // a long desert road you can still ride in time: about half a kilometre to a couple of kilometres
    const band = pool.filter(t => dist(p, t) >= 450 && dist(p, t) <= 2400);
    if (band.length) pool = band;
    else { const wide = pool.filter(t => dist(p, t) >= 300 && dist(p, t) <= 3800); if (wide.length) pool = wide; }
    const famous = pool.filter(t => named.includes(t.name)); if (famous.length) pool = famous;
    pool.sort((a, b) => dist(p, a) - dist(p, b));
    const top = pool.slice(Math.max(0, pool.length - 3));
    return top[Math.floor(Math.random() * top.length)] || nearestTown(p);
  }
  function hash(str) { let n = 7; for (const ch of str) n = (n * 31 + ch.charCodeAt(0)) % 99991; return n; }
  const day = () => Math.floor(Date.now() / 86400000);

  function makeOffers() {
    const p = player.model.root.position, here = nearestTown(p);
    const near = townList().filter(t => t.name !== here.name && t.name !== 'Jerusalem' || (here.name !== 'Jerusalem' && t.name === 'Jerusalem'))
      .map(t => ({ t, d: dist(p, t) }));
    const byDist = [...near].sort((a, b) => a.d - b.d);
    const close = byDist.filter(o => o.d >= 120 && o.d <= 750);
    const shortList = [...byDist.filter(o => o.d > 50 && o.d <= 620), ...close, ...byDist].filter(o => o.d > 40);
    // quick jobs stay in the nearest towns (a few minutes each way), varied by the day
    const nearby = byDist.filter(o => o.d > 40 && o.d <= 1750);
    const pool3 = (nearby.length >= 3 ? nearby : byDist).slice(0, 6);
    const pickO = (k = 0) => pool3.length ? pool3[Math.abs(h + k) % pool3.length] : { t: here, d: 100 };
    const h = hash(here.name + '|' + day());
    const eo = pickO(0), co = pickO(1), ro = pickO(2);
    const escortT = eo.t, cargoT = co.t, raceT = ro.t;
    const farT = farTown(p, here.name), farD = dist(p, farT);
    const courierT = farTown(p, here.name), courierD = dist(p, courierT);
    const mk = (type, dest, base, title, desc, icon) => ({ id: type + '|' + dest.name + '|' + day(), type, title, desc, icon, dest: { name: dest.name, x: dest.x, z: dest.z, r: dest.r || 30 }, from: here.name, base: Math.max(18, Math.round(base)) });
    return [
      mk('escort', escortT, 26 + eo.d * 0.05, `Escort a merchant to ${escortT.name}`, 'A merchant and a pack camel walk with you. Bandits may ambush the caravan on the road.', 'escort'),
      mk('cargo', cargoT, 24 + co.d * 0.055, `Cargo run to ${cargoT.name}`, 'A loaded camel follows you. Deliver the goods before the merchant\'s patience runs out.', 'cargo'),
      mk('race', raceT, 20 + ro.d * 0.06, `Race to ${raceT.name}`, 'Ride through three gold gates to the finish. The clock starts when you move; your best time is kept.', 'race'),
      mk('delivery', farT, 75 + Math.max(600, farD) * 0.055, `Desert delivery to ${farT.name}`, 'A long, hot road to a far city. Big pay, and raiders know the desert well.', 'delivery'),
      mk('courier', courierT, 140 + Math.max(900, courierD) * 0.09, `Courier run to ${courierT.name}`, 'A sealed packet and a fast horse. A long road, high pay, and bandits who know a courier when they see one.', 'courier'),
    ];
  }

  let follower = null, ambushDone = 0, foesLeft = 0, startPos = null, moved = 0, warnAt = 0;
  let beacon = null, ckRing = null, visitedWaypoints = [];
  function ensureBeacon() {
    if (beacon) return;
    beacon = new THREE.Group();
    const pillar = mesh(cyl(0.7, 1.0, 26, 12, 1, true), 0xffd76a, beacon, 0, 13, 0, { glow: 0xffb040, side: THREE.DoubleSide });
    pillar.material = new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    const ring = mesh(new THREE.TorusGeometry(2.4, 0.14, 8, 28).rotateX(Math.PI / 2), 0xffd76a, beacon, 0, 0.3, 0, { glow: 0xffb040 });
    ring.material = new THREE.MeshBasicMaterial({ color: 0xffe29a, transparent: true, opacity: 0.85, depthWrite: false });
    beacon.visible = false;
    scene.add(beacon);
  }
  function clearFollower() {
    if (!follower) return;
    if (follower.kind === 'person') removeFighter(follower.person);
    else if (follower.mount) { scene.remove(follower.mount.root); removeFighter(follower.mount); }
    follower = null;
  }
  function makeFollower(job) {
    clearFollower();
    const p = player.model.root.position;
    if (job.type === 'escort') {
      const m = makeMount({ camel: true, coat: [0xc29660, 0xa87c48] }, false);
      scene.add(m.root); m.root.position.set(p.x + 1.5, height(p.x + 1.5, p.z + 2), p.z + 2);
      const person = makeFighter({ woman: false, skin: SKINS[2], beard: HAIRS[1], beardStyle: 'full', head: 'turban', cloth: 0xece2cc, outfit: 'robe', tunic: 0x7a5a3a, armor: 0x8b9096,
        trousers: 0x4a3624, trim: 0xd9b35c, sash: 0x1f3f5e, cape: null, shieldShape: 'round', shield: 0x7a5a3a, shieldSize: 0.25, emblem: 'plain', sword: 'straight', mask: false });
      person.root.position.set(p.x - 1.6, height(p.x - 1.6, p.z + 2), p.z + 2);
      follower = { kind: 'person', person, mount: m, step: 0, off: [-2.4, 4.6] };   // side, back: keep the pair clear of the camera
    } else if (job.type === 'cargo') {
      const m = makeMount({ camel: true, coat: [0xb8875a, 0x8a5c3a] }, false);
      scene.add(m.root); m.root.position.set(p.x + 1.4, height(p.x + 1.4, p.z + 2), p.z + 2);
      // bundles of goods on its back
      const load = new THREE.Group();
      mesh(box(0.62, 0.5, 0.8), 0xb08a5a, load, 0, 0.2, 0, { map: 'cloth' });
      mesh(box(0.5, 0.4, 0.62), 0x7a5a3a, load, 0, 0.6, 0.05, { map: 'cloth' });
      for (const sx of [-0.34, 0.34]) mesh(box(0.12, 0.55, 0.75), 0xc9a45c, load, sx, 0.34, 0, { map: 'cloth' });
      load.position.set(0, 1.62, -0.1);
      m.root.add(load);
      follower = { kind: 'camel', mount: m, load, x: p.x + 1.4, z: p.z + 2, off: [2.5, 5.4] };   // side, back: keep it clear of the camera
    }
  }
  function restore() {   // after a reload or a fall: bring the job's followers back while the job is still running
    const a = jd().active;
    if (!a || (typeof Net !== 'undefined' && Net.guest)) return;
    if ((a.type === 'escort' || a.type === 'cargo') && !follower) makeFollower(a);
  }
  function waypointAdd(dest, label) {
    try {
      Quests.store.waypoints ||= [];
      const list = Quests.store.waypoints;
      for (let i = list.length - 1; i >= 0; i--) if (list[i].job) { GPS.remove(i); }
      if (typeof GPS !== 'undefined') GPS.add(dest.x, dest.z, label);
      const last = list[list.length - 1]; if (last) { last.job = true; Quests.save(); }
      visitedWaypoints = [];
    } catch (e) { /* waypoint is only a help */ }
  }
  function waypointDrop() {
    try { const list = Quests.store.waypoints || []; for (let i = list.length - 1; i >= 0; i--) if (list[i].job) GPS.remove(i); } catch (e) { /* fine */ }
  }

  /* ---------- starting and ending ---------- */
  function riskPay(job, riskKey) { const r = RISK[riskKey] || RISK.safe; return Math.round(job.base * r.mul); }
  function timeFor(job, riskKey) {
    const p = player.model.root.position;
    const d = Math.hypot(job.dest.x - p.x, job.dest.z - p.z);
    const r = RISK[riskKey];
    if (job.type === 'race') {
      const byFoot = d / 4.2 + 45;
      return Math.max(55, Math.round(byFoot * r.time));
    }
    if (job.type === 'delivery') return Math.max(90, Math.round((150 + d / 5.4) * r.time));
    if (job.type === 'courier') return Math.max(80, Math.round((120 + d / 6.2) * r.time));
    return Math.max(70, Math.round((90 + d / 4.6) * r.time));
  }
  function accept(job, riskKey) {
    if (jd().active) return say('Finish your current job first', 1.4);
    if (job.type === 'courier' && !hasHorse()) return say('A horse is needed for courier work', 1.8);
    if (!RISK[riskKey]) return;
    const p = player.model.root.position;
    const r = RISK[riskKey];
    const active = { ...job, risk: riskKey, pay: riskPay(job, riskKey), limit: timeFor(job, riskKey), t: 0, started: false, stage: 0, sx: p.x, sz: p.z };
    if (job.type === 'race') {
      active.checkpoints = [];
      for (let i = 1; i <= 3; i++) {
        const k = i / 4, t = { x: job.dest.x, z: job.dest.z }, s = { x: p.x, z: p.z };
        active.checkpoints.push({ x: s.x + (t.x - s.x) * k, z: s.z + (t.z - s.z) * k, r: 20 });
      }
    }
    jd().active = active; jd().done = jd().done || 0;
    Quests.save();
    ambushDone = 0; foesLeft = 0; moved = 0; startPos = { x: p.x, z: p.z };
    clearFollower(); waypointAdd(job.dest, `Job: ${job.dest.name}`);
    if (job.type === 'escort' || job.type === 'cargo') makeFollower(active);
    for (const k in keys) keys[k] = false;
    Quests.close();
    Sound.accept();
    say(`${job.title}  (${r.label})`, 2.2);
    floatText?.(`Job taken: ${job.title}`, '#ffe2a0');
  }
  function abandon() {
    const a = jd().active; if (!a) return;
    finishUiCleanup(); jd().active = null; Quests.save();
    say('Job dropped', 1.6);
    open();
  }
  function finishUiCleanup() {
    clearFollower(); waypointDrop(); Battle.clear('job'); foesLeft = 0;
    if (beacon) beacon.visible = false;
    if (ckRing) ckRing.visible = false;
  }
  function fail(why) {
    const a = jd().active; if (!a) return;
    finishUiCleanup(); jd().active = null; Quests.save();
    Sound.horn(0.7);
    floatText?.('Job failed', '#ff9a8a');
    say(`Job failed: ${why}`, 3);
  }
  function complete() {
    const a = jd().active; if (!a) return;
    const players = typeof Net !== 'undefined' && !Net.guest ? Net.state.players.length : 0;
    const parts = players + 1, share = Math.max(1, Math.round((Number.isFinite(+a.pay) ? +a.pay : 20) / parts));
    finishUiCleanup(); jd().active = null; jd().done = (jd().done || 0) + 1;
    const st = Cosmetics.stats(); st.jobsDone = (st.jobsDone || 0) + 1;
    if (a.type === 'race') {
      const key = a.dest.name; if (!jd().best[key] || a.t < jd().best[key]) jd().best[key] = Math.round(a.t * 10) / 10;
      st.races[a.dest.name] = jd().best[key];
    }
    Quests.earn(share);
    if (typeof Rep !== 'undefined' && Rep.onHelp) Rep.onHelp('job');
    Quests.store.stats.bestEarn ||= 0; Quests.store.stats.bestEarn = Math.max(Quests.store.stats.bestEarn, share);
    let msg = `Job done: ${a.title}  +${share} silver`;
    if (players > 0) { Net.reward(share); msg += `  (split ${parts} ways)`; }
    Quests.save();
    Sound.fanfare();
    floatText?.(`JOB DONE  +${share} silver`, '#ffe08a');
    burst?.(player.model.root.position.clone().setY(player.model.root.position.y + 1.6), 0xffd76a, 26);
    say(msg, 3.4);
    Net.tell?.(heroTitle(), `Job done: ${a.title}`);
    if (typeof Tutorial !== 'undefined' && Tutorial.onEvent) Tutorial.onEvent('jobDone', a);
  }

  /* ---------- bandits ---------- */
  function ambushCount(a) { return (RISK[a.risk] || RISK.safe).ambush + (a.type === 'courier' ? 1 : 0); }
  function ambush(a) {
    const p = player.model.root.position, n = ambushCount(a);
    if (!n || ambushDone >= n) return;
    ambushDone++;
    const count = 1 + (a.risk === 'reckless' ? 2 : 0) + (ambushDone > 1 ? 1 : 0) + (a.type === 'courier' ? 1 : 0);
    foesLeft += count;
    const yaw = player.model.root.rotation.y, fx = p.x + Math.sin(yaw) * 14, fz = p.z + Math.cos(yaw) * 14;
    const names = ['Road Bandit', 'Second Bandit', 'Bandit Captain', 'Bandit Archer'];
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 3.5;
      const x = fx + Math.cos(yaw) * spread, z = fz - Math.sin(yaw) * spread;
      const def = foeLike(x, z, names[i % names.length], i === 0 && a.risk === 'reckless' ? 1 : 0);
      def.hp = Math.round(def.hp * (RISK[a.risk]?.tough || 1));
      Battle.spawn(def, { tag: 'job', aggro: 34, onDie: () => {
        foesLeft = Math.max(0, foesLeft - 1);
        if (a.type === 'escort' && follower?.kind === 'person' && !follower.personFallen) void 0;
      } });
    }
    say('Ambush on the road!', 2.2);
    Sound.horn(0.85);
    if (Tutorial.onEvent) Tutorial.onEvent('ambush', a);
  }

  /* ---------- every frame ---------- */
  let doneClock = 0;
  function update(dt) {
    const j = jd(), a = j.active, p = player.model.root.position;
    if (!a) { if (beacon) beacon.visible = false; if (ckRing) ckRing.visible = false; return; }
    if (Net.guest) { if (beacon) beacon.visible = false; return; }
    if ((a.type === 'escort' || a.type === 'cargo') && !follower) makeFollower(a);   // never leave an active job without its camel after a reload
    const movedNow = Math.hypot(p.x - a.sx, p.z - a.sz);
    a.moved = movedNow;
    if (!a.started && movedNow > 6) a.started = true;
    if (a.started) a.t += dt;
    if (a.started && a.t > a.limit + 0.5) return fail('out of time');
    // race checkpoints
    let target = { x: a.dest.x, z: a.dest.z, r: a.dest.r || 30 }, label = a.dest.name, gateTarget = false;
    if (a.type === 'race') {
      while (a.stage < a.checkpoints.length) {
        const c = a.checkpoints[a.stage], dc = Math.hypot(p.x - c.x, p.z - c.z);
        if (dc < c.r) { a.stage++; Sound.accept(); floatText?.(`Gate ${a.stage} of ${a.checkpoints.length}`, '#ffe2a0'); Quests.save(); }
        else break;
      }
      if (a.stage < a.checkpoints.length) { target = a.checkpoints[a.stage]; label = `Gate ${a.stage + 1} of ${a.checkpoints.length}`; gateTarget = true; }
      else { target = a.dest; label = `Finish at ${a.dest.name}`; }
      // keep the job waypoint on the next gate, so X walks gate by gate
      if (a.gpsStage !== a.stage) {
        a.gpsStage = a.stage;
        waypointAdd(target, gateTarget ? `Race gate ${a.stage + 1}` : `Finish: ${a.dest.name}`);
      }
    }
    const dTarget = Math.hypot(p.x - target.x, p.z - target.z);
    // a race only ends at the finish line after every gate is passed; the first parcel ends at the scales
    if (!gateTarget && dTarget < (a.starter ? 4.2 : (target.r || 30) + 6)) { complete(); return; }
    // ambushes along the road
    const prog = movedNow;
    const total = Math.hypot(a.dest.x - a.sx, a.dest.z - a.sz) || 1;
    const frac = prog / total;
    const mistakes = ambushCount(a);
    if (mistakes && a.type !== 'race') {
      const thresh = ambushDone === 0 ? 0.28 : 0.62;
      if (ambushDone < mistakes && frac > thresh && dTarget > 60) ambush(a);
    }
    // followers: pack camels and merchants stay beside and a little behind the player,
    // walk around solids, wait clear of doorways, and back off in a fight
    if (follower) {
      const f = follower, py = player.model.root.rotation.y;
      const obj = f.kind === 'person' ? f.person.root : f.mount.root;
      const fx = obj.position.x, fz = obj.position.z, radius = f.kind === 'person' ? 0.45 : 0.85;
      const stride = vel => {
        f.vel = vel; f.step = (f.step || 0) + dt * (vel > 0.6 ? 8 : 0);
        if (f.kind === 'camel') strideCamel(f.mount, dt, vel > 0.6 ? 4 : 0.2);
      };
      if (Homes.inside) {
        // wait outside, away from the doorway
        if (f.park) {
          const mv = Companion.step(fx, fz, f.park[0], f.park[1], 7, dt, radius, obj);
          if (mv.moving) { obj.position.set(mv.x, height(mv.x, mv.z), mv.z); obj.rotation.y = Math.atan2(mv.vx, mv.vz); stride(7); f.stuck = 0; }
          else stride(0);
        } else stride(0);
      } else {
        const fight = Companion.inFight(p);
        const side = fight ? 5.4 : f.kind === 'person' ? 2.4 : 3.2;
        const back = fight ? 3.0 : 2.2;
        const spot = Companion.spot(p, py, side, back, obj, radius, f.spot);
        f.spot = spot;
        f.park = Companion.spot(p, py, 3.8, 3.0, obj, radius, f.park);
        const far = Math.hypot(p.x - fx, p.z - fz);
        const d = Math.hypot(spot[0] - fx, spot[1] - fz);
        if (far > 150) {   // lost far behind: catch up at a clear spot beside the player
          obj.position.set(f.park[0], height(f.park[0], f.park[1]), f.park[1]);
          f.stuck = 0; stride(0);
        } else if (d > 0.7) {
          const speed = fight ? 8.5 : far > 35 ? 13.5 : far > 16 ? 10.5 : 8.8;
          const mv = Companion.step(fx, fz, spot[0], spot[1], speed, dt, radius, obj);
          if (mv.moving) {
            obj.position.set(mv.x, height(mv.x, mv.z), mv.z);
            obj.rotation.y = Math.atan2(mv.vx, mv.vz);
            f.stuck = 0; stride(speed);
          } else {
            f.stuck = (f.stuck || 0) + dt; stride(0);
            if (f.stuck > 1.8 && far > 25) {   // try the open side of the player
              const alt = Companion.spot(p, py, -side, back + 1.2, obj, radius);
              const mv2 = Companion.step(fx, fz, alt[0], alt[1], speed, dt, radius, obj);
              if (mv2.moving) { obj.position.set(mv2.x, height(mv2.x, mv2.z), mv2.z); obj.rotation.y = Math.atan2(mv2.vx, mv2.vz); f.stuck = 0; stride(speed); }
            }
          }
        } else { f.stuck = 0; stride(0); }
      }
    }
    // beacon
    ensureBeacon();
    const inHouse = Homes.inside;
    beacon.visible = !inHouse;
    if (beacon.visible) beacon.position.set(target.x, height(target.x, target.z), target.z);
    void label;
  }
  function drawWorld() {
    const a = jd().active; if (!a || Net.guest) return;
    ensureBeacon();
    const show = !Homes.inside && running && !mapOpen;
    if (beacon) beacon.visible = show;
    // ring at each race gate ahead
    const p = player.model.root.position;
    if (a.type === 'race' && a.checkpoints) {
      if (!ckRing) {
        ckRing = new THREE.Group();
        const tor = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.16, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.9 }));
        tor.rotation.x = Math.PI / 2; ckRing.add(tor);
        scene.add(ckRing);
      }
      const c = a.checkpoints[a.stage];
      ckRing.visible = show && !!c && Math.hypot(c.x - p.x, c.z - p.z) < 220;
      if (c && ckRing.visible) { ckRing.position.set(c.x, height(c.x, c.z) + 0.25, c.z); ckRing.rotation.y += 0.02; }
    } else if (ckRing) ckRing.visible = false;
  }
  function goal() {
    const a = jd().active; if (!a) return null;
    if (Net.guest) return Net.job ? `Helping ${Net.job.fromName || 'a friend'}: ${Net.job.title}` : null;
    const p = player.model.root.position;
    let target = { x: a.dest.x, z: a.dest.z }, words;
    if (a.type === 'race') {
      const c = a.checkpoints[a.stage];
      if (c) { target = c; words = `Race gate ${a.stage + 1} of ${a.checkpoints.length}`; }
      else words = `Finish at ${a.dest.name}`;
    } else if (a.type === 'escort') words = `Escort the merchant to ${a.dest.name}`;
    else if (a.type === 'cargo') words = `Deliver the cargo to ${a.dest.name}`;
    else if (a.type === 'courier') words = `Courier the packet to ${a.dest.name}`;
    else words = `Deliver to ${a.dest.name}`;
    const d = Math.round(Math.hypot(p.x - target.x, p.z - target.z));
    let extra = '';
    if (a.started) {
      const left = Math.max(0, a.limit - a.t);
      extra = `  ${Math.ceil(left)}s left`;
    } else if (a.type === 'race') extra = '  Clock starts when you move.';
    const where = typeof Interiors !== 'undefined' && Interiors.inside ? '  (Leave the building first.)' : `  (${d} m)`;
    extra += `${where}  Risk: ${(RISK[a.risk] || RISK.safe).label} · ${a.pay} silver`;
    if (foesLeft > 0) extra += '  — fight off the bandits!';
    return `Job: ${words}${extra}`;
  }

  /* ---------- the board (styles live in ui.css) ---------- */
  function open() {
    if (creating || Cosmetics.openState) return;
    if (Quests.talking) Quests.close();
    Quests.show('Jobs board', '', [['Close']]);
    $('talk').classList.add('pack', 'jobs');
    draw();
  }
  function draw() {
    const body = $('talkBody'), a = jd().active;
    const p = player.model.root.position, here = nearestTown(p);
    const offers = makeOffers();
    const wrap = document.createElement('div');
    wrap.innerHTML = `<div class="coinline">Carrying <b>${Quests.state.silver} silver</b> · Jobs done: <b>${jd().done || 0}</b> · Nearest town: <b>${here.name}</b></div>
      ${a ? `<div class="jobActive"><b>Current job: ${a.title} (${(RISK[a.risk] || RISK.safe).label})</b><span>${goal() || ''}</span></div><div class="riskRow" style="margin-bottom:8px"><button type="button" data-abandon="1" class="risk safe">Drop this job</button></div>` : ''}
      <p class="tradeNote" style="margin-bottom:8px">Choose how much risk you take. Bold and Reckless jobs pay far more, but bandits ambush the road and the clock is tighter. Friends in your party share the pay.</p>`;
    const horsed = hasHorse();
    for (const job of offers) {
      const card = document.createElement('div');
      const locked = job.type === 'courier' && !horsed;
      card.className = 'jobCard' + (locked ? ' locked' : '');
      const d = Math.round(Math.hypot(p.x - job.dest.x, p.z - job.dest.z));
      const times = {};
      let row = '';
      for (const [k, r] of Object.entries(RISK)) {
        const pay = riskPay(job, k), lim = timeFor(job, k), amb = job.type === 'race' ? 0 : r.ambush + (job.type === 'courier' ? 1 : 0);
        const ambText = amb ? amb + ' ambush' + (amb > 1 ? 'es' : '') : 'No ambush';
        times[k] = lim;
        row += `<button type="button" class="risk ${k}" data-job="${job.id}" data-risk="${k}" ${a || locked ? 'disabled' : ''} title="${ambText} · about ${Math.round(lim / 60)} min limit">${r.label} · ${pay} silver<small>${ambText} · ${Math.round(lim / 60)} min</small></button>`;
      }
      if (locked) row = `<button type="button" class="risk safe" disabled>Locked · a horse unlocks couriers</button>`;
      card.innerHTML = `<h4><img class="jico" src="${Images.src(ICON[job.type])}" alt="">${job.title}${locked ? ' <em>Locked</em>' : ''}</h4>
        <p>${job.desc}</p>
        <small>${locked ? 'A horse unlocks courier missions. Buy one from the horse dealer in Jerusalem.' : `From ${job.from} to ${job.dest.name} · about ${d} m away · fastest gate time limit ${Math.round(times.safe / 60)} min on Safe`}</small>
        <div class="riskRow">${row}</div>`;
      wrap.append(card);
    }
    body.replaceChildren(wrap);
    body.querySelectorAll('button[data-job]').forEach(b => b.onclick = () => {
      const job = offers.find(j => j.id === b.dataset.job), risk = b.dataset.risk;
      if (job && risk) accept(job, risk);
    });
    const ab = body.querySelector('button[data-abandon]'); if (ab) ab.onclick = abandon;
  }

  /* ---------- first job ---------- */
  function starter() {
    const p = player.model.root.position, here = nearestTown(p);
    const spots = Trade.spots.map(s => ({ s, d: dist(p, s) })).filter(o => o.d > 18).sort((a, b) => a.d - b.d);
    const near = spots[0] && spots[0].d < 520 ? spots[0].s : null;
    const dest = near ? { name: near.town + ' market', x: near.x, z: near.z, r: 13 } : { name: here.name + ' market', x: here.x + 38, z: here.z, r: 15 };
    const from = near ? near.town : here.name;
    return { id: 'starter|' + from, type: 'cargo', title: `Deliver the parcel to the ${dest.name}`, desc: 'A market trader needs this parcel today. A pack camel carries it for you.',
      icon: 'cargo', dest, from, base: 36, starter: true };
  }
  function firstJob() {
    if (jd().active) { open(); return; }
    accept(starter(), 'safe');
    if (typeof Tutorial !== 'undefined') Tutorial.onEvent('jobTaken', jd().active);
  }
  function syncInfo() { const a = jd().active; return a ? { type: a.type, title: a.title, dest: a.dest.name, risk: a.risk, pay: a.pay } : null; }

  const boardSpots = [];
  addEventListener('game-loaded', () => {
    // a market scale may stand on the edge of a street: move its post and foot clear of the roadway
    for (const s of Trade.spots) {
      const mark = s.mark; if (!mark) continue;
      const ox = mark.position.x, oz = mark.position.z;
      if (clearOfRoads(ox, oz, 0.3, 0.3, 0, 0.45)) continue;
      let place = null;
      for (let r = 2.6; r <= 9 && !place; r += 0.25) for (let k = 0; k < 32; k++) {
        const a = k * Math.PI / 16, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r;
        if (Terrain.wet(x, z) || inHouse(x, z, 0.6)) continue;
        if (!clearOfRoads(x, z, 0.3, 0.3, 0, 0.45)) continue;
        if (insideSolid(new THREE.Vector3(x, height(x, z) + 0.5, z), 0.55)) continue;
        place = [x, z]; break;
      }
      if (!place) continue;
      const [x, z] = place;
      const old = solids.find(c => c.hx === 0.15 && c.hz === 0.15 && Math.abs(c.x - ox) < 0.02 && Math.abs(c.z - oz) < 0.02);
      if (old) unsolid(old);
      mark.position.set(x, height(x, z), z);
      solid(x, z, 0.3, 0.3, height(x, z) + 2.3);
    }
    // notice boards set well apart from each market's scales, with clear walking space between
    boardSpots.length = 0;
    for (const s of Trade.spots) {
      const mx = s.mark ? s.mark.position.x : s.x, mz = s.mark ? s.mark.position.z : s.z;
      const boardOk = (x, z) => Math.hypot(x - mx, z - mz) >= 8.8 && !Terrain.wet(x, z) && !inHouse(x, z, 0.5)
        && clearOfRoads(x, z, 1.6, 0.8, 0.5, 0.5)
        && !insideSolid(new THREE.Vector3(x, height(x, z) + 0.9, z), 0.7)
        && !insideSolid(new THREE.Vector3((x + mx) / 2, height((x + mx) / 2, (z + mz) / 2) + 0.9, (z + mz) / 2), 0.7);
      let at = null;
      for (let r = 8.8; r <= 14 && !at; r += 0.45) for (let k = 0; k < 24; k++) {
        const a = k * Math.PI / 12 + 0.15, x = mx + Math.sin(a) * r, z = mz + Math.cos(a) * r;
        if (boardOk(x, z)) { at = [x, z]; break; }
      }
      if (!at) at = [mx + 9.2, mz];
      const [x, z] = at, g = new THREE.Group(); g.position.set(x, height(x, z), z);
      g.rotation.y = Math.atan2(mx - x, mz - z);   // the board faces the market scales
      mesh(box(0.1, 2.4, 0.1), 0x4a3018, g, -1.05, 1.2, 0, { map: 'wood' });
      mesh(box(0.1, 2.4, 0.1), 0x4a3018, g, 1.05, 1.2, 0, { map: 'wood' });
      mesh(box(2.5, 1.5, 0.1), 0x8a5c34, g, 0, 1.75, 0, { map: 'wood' });
      mesh(box(2.3, 0.06, 0.14), 0xd9b35c, g, 0, 2.53, 0, STEEL);
      mesh(box(2.32, 0.1, 0.14), 0xd9b35c, g, 0, 0.99, 0, STEEL);
      for (const [ox, oy, c] of [[-0.6, 0.25, 0xf0e2bc], [0.1, 0.34, 0xf0e2bc], [0.7, 0.2, 0xf6ead2], [-0.3, -0.2, 0xf6ead2], [0.45, -0.22, 0xf0e2bc]]) mesh(box(0.6, 0.45, 0.03), c, g, ox, 1.75 + oy, 0.08);
      scene.add(g);
      solid(x, z, 1.4, 0.4, height(x, z) + 2.5);
      boardSpots.push({ x, z, g, r: 3.1 });
    }
    spotSources.push(() => {
      const p = player.model.root.position;
      return boardSpots.filter(b => Math.hypot(b.x - p.x, b.z - p.z) < 90).map(b => ({ x: b.x, z: b.z, r: b.r, label: 'F: read the jobs board', act: open }));
    });
  });
  addEventListener('keydown', e => {
    if (creating || e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyJ' && running && !duel && !Quests.talking && !Cosmetics.openState && !mapOpen) { e.preventDefault(); open(); }
  });

  return { open, draw: drawWorld, drawUI: draw, update, goal, firstJob, starter, accept, abandon, restore, makeOffers, riskPay, timeFor, syncInfo, RISK,
    get active() { return jd().active; }, get done() { return jd().done || 0; }, get best() { return jd().best || {}; }, get beacon() { return beacon; }, get follower() { return follower; }, get boards() { return boardSpots; } };
})();
