'use strict';
/* Every enemy on the field. Several can come at once, but only one per defender strikes at a time,
   so a group fight is a matter of footwork rather than luck.
   In co-op the leader's browser runs the enemies; the others see puppets of them. */
const FOES = [
  { name: 'Road Bandit', at: [-44, 12], yaw: -Math.PI / 2, where: 'on David Street', hp: 70, dmg: 14, wind: 0.75, pause: [1.0, 2.0], guard: 0.15, combo: 1, speed: 2.2,
    look: { tunic: 0x6f6a45, armor: 0x5a4a32, trousers: 0x4b4032, head: 'hood', cloth: 0x4f4a30, beard: 0x2a1c10, shield: 0x7a5230, shieldSize: 0.24 } },
  { name: 'Desert Raider', at: [-14, -56], yaw: 0, where: 'on the Cardo, north of the market', hp: 100, dmg: 17, wind: 0.58, pause: [0.7, 1.6], guard: 0.35, combo: 2, speed: 2.8,
    look: { tunic: 0x27384f, armor: 0x1c2738, trousers: 0x2a2a30, head: 'turban', cloth: 0xd9d0bc, beard: 0x17100a, shield: 0x8a6a3a, shieldSize: 0.26 } },
  { name: 'The Knight of the Black Tower', at: [11, 12], yaw: -Math.PI / 2, where: 'at the far end of David Street', hp: 130, dmg: 22, wind: 0.5, pause: [0.5, 1.2], guard: 0.55, combo: 3, speed: 2.6,
    look: { tunic: 0x232124, armor: 0x777d84, trousers: 0x55595f, head: 'helm', cloth: 0x232124, beard: 0x4a3420, shield: 0x2a2628, shieldSize: 0.3, cape: 0x232124, shieldShape: 'kite', sword: 'broad' } },
];

const Battle = (() => {
  const list = [];
  let nextId = 1;
  // stands in when there is nobody to fight
  const nobody = { id: 0, state: 'dead', hp: 0, maxHp: 1, t: 0, moving: 0, swing: 0, data: { name: '', at: [0, 0], yaw: 0 },
    model: { root: new THREE.Group() } };

  function spawn(def, o = {}) {
    const x = o.x ?? def.at[0], z = o.z ?? def.at[1];
    const f = newFighter(def.look, Math.round(def.hp * (o.tough || 1)), x, z);
    Object.assign(f, { id: nextId++, data: def, tag: o.tag || 'quest', home: [x, z], onDie: o.onDie, onDown: o.onDown, onSwing: null,
      aggro: o.aggro ?? 9, engaged: false, aim: null, aiWait: 1.5, strafe: 1, next: 0, trail: makeTrail(), puppet: !!o.puppet, calm: 0 });
    f.model.root.position.y = height(x, z);
    f.model.root.rotation.y = def.yaw ?? 0;
    if (o.scale) f.model.root.scale.setScalar(o.scale);
    list.push(f);
    return f;
  }
  function remove(f) {
    const i = list.indexOf(f);
    if (i < 0) return;
    list.splice(i, 1);
    removeFighter(f.model);
    scene.remove(f.trail.mesh);
    f.trail.mesh.geometry.dispose();
    if (foe === f) { foe = nobody; }
  }
  const clear = tag => list.filter(f => !tag || f.tag === tag).forEach(remove);
  const byId = id => list.find(f => f.id === id);

  /* ---------- the three swordsmen of the city ---------- */
  const hunt = {
    index: 0, done: false,
    get def() { return FOES[this.index]; },
    reset() {
      clear('hunt');
      const saved = typeof Quests !== 'undefined' && Quests.store && Quests.store.hunt;
      this.index = saved && Number.isInteger(saved.index) ? clamp(saved.index, 0, FOES.length - 1) : 0;
      this.done = !!(saved && saved.done);
      if (!this.done) this.spawn(this.index);
    },
    save() {
      if (typeof Quests === 'undefined' || !Quests.save) return;
      Quests.store.hunt = { index: this.index, done: this.done };
      Quests.save();
    },
    spawn(i) {
      this.index = i; this.save();
      spawn(FOES[i], { tag: 'hunt', scale: 1 + i * 0.05,
        onDie: f => {
          const loot = [20, 35, 60][i];
          Quests.earn(loot);
          Net.reward(loot);
          if (i === FOES.length - 1) {
            this.done = true;
            this.save();
            f.next = 4;
            return end('The city is safe', 'Your caravan can trade in Jerusalem in peace. There are still people who could use your help, and the S on your map marks where a longer story begins.', 'Keep exploring');
          }
          this.index = i + 1;
          this.save();
          say(`${f.data.name} is defeated  +${loot} silver`, 2.4);
        },
        onDown: () => {
          if (this.done) return;
          this.spawn(i + 1);
          player.hp = Math.min(player.maxHp, player.hp + 45);
          say(FOES[i + 1].name + ' waits ' + FOES[i + 1].where, 2.6);
        } });
    },
  };

  /* ---------- blows ---------- */
  const reach = (a, d) => d.state !== 'dead' && gap(a, d) <= 2.15 && facing(a, d) >= 0.45;

  function wallInFront(a) {   // the first solid thing a blade meets, if any
    const pos = a.model.root.position, fx = Math.sin(a.model.root.rotation.y), fz = Math.cos(a.model.root.rotation.y), p = new THREE.Vector3();
    for (let d = 0.7; d <= 2.16; d += 0.12) for (const h of [0.45, 0.95, 1.45, 1.9]) {
      p.set(pos.x + fx * d, pos.y + h, pos.z + fz * d);
      if (insideSolid(p, 0.04)) return p.clone();
    }
    return null;
  }
  function playerStrikes() {
    if (Net.dueling) return Net.swing(player.swing);
    // from the saddle you reach further and to the side, and speed is weight behind the blade
    const saddle = Shop.mounted, weight = saddle ? 1 + Math.min(Arms.pace, 22) / 18 : 1;
    const hit = list.filter(f => (saddle ? f.state !== 'dead' && gap(player, f) <= 3.3 && facing(player, f) >= -0.6 : reach(player, f)) && clearBetween(player, f))
      .sort((a, b) => (a === foe ? -1 : b === foe ? 1 : gap(player, a) - gap(player, b)));
    if (!hit.length) {
      if (typeof Civilians !== 'undefined' && Civilians.tryHit(player)) return;
      if (typeof Justice !== 'undefined' && (Justice.trySmash(player) || Justice.swingAtTown(player))) return;
      const w = wallInFront(player);
      if (w) { burst(w, 0xffd070, 8); sfx.clang(); shake = 0.05; }
      return;
    }
    for (const f of hit.slice(0, player.swing === 2 ? 2 : 1)) {   // an overhead cut can catch two
      if (f.puppet) Net.hitEnemy(f, player.swing);
      else land(player, f, Gear.damage(player.swing) * weight);
    }
  }
  // a blow from a or an ally of ours arriving on d
  function land(a, d, power) {
    if (d.state === 'dead') return;
    if (d.state === 'dodge' && d.t < 0.3) return;
    const at = d.model.root.position.clone().lerp(a.model.root.position, 0.3);
    at.y = d.model.root.position.y + 1.35;
    if (d.state === 'block' && facing(d, a) > 0.3) {
      if (d === player && d.blockAge < 0.22) {
        set(a, 'stagger'); a.stun = 1.2; a.combo = 0;
        burst(at, 0xfff3b0, 26); sfx.parry(); shake = 0.12; say('Parry!', 0.8);
        if (a.puppet) Net.parried(a);
        return;
      }
      burst(at, 0xffd070, 10); sfx.clang(); shake = 0.05;
      if (d === player) {
        d.stam -= (a.swing === 2 ? 40 : 26) * (a.data?.pvp ? 1 : Gear.blockCost());
        if (d.stam <= 0) { d.stam = 0; set(d, 'stagger'); d.stun = 0.9; say('Guard broken', 0.9); }
      } else if (a.swing === 2 || (a === player && Gear.breaksGuard())) {   // heavy blows break a guard
        set(d, 'stagger'); d.stun = 0.7;
      }
      return;
    }
    d.hp = Math.max(0, d.hp - power);
    burst(at, 0xb3261c, 12); sfx.hit(); shake = d === player ? 0.2 : 0.09;
    d.model.root.position.addScaledVector(dirTo(a, d), 0.25);
    if (d !== player && !d.puppet) pushOut(d.model.root.position, 0.36);
    d.combo = 0; d.queued = false;
    if (d !== player) { d.engaged = true; }
    if (d.hp <= 0) return die(d);
    if (d !== player && !d.puppet && d.hp < d.maxHp * 0.5) {
      d.retreat = d.hp < d.maxHp * 0.28 ? 1.5 : 0.9;   // hurt: give ground and call the band
      if (!d.calledHelp || performance.now() - d.calledHelp > 12000) { d.calledHelp = performance.now(); rally(d); }
    }
    if (d === player || d.state !== 'strike') { set(d, 'stagger'); d.stun = a.swing === 2 ? 0.55 : 0.3; }
  }
  function enemyPower(f) { return f.data.dmg * (f.swing === 2 ? 1.35 : 1); }
  function strikes(f) {   // an enemy's blade comes down
    const d = f.aim || player;
    if (!reach(f, d)) return;
    if (!clearBetween(f, d)) { const w = wallInFront(f); if (w) { burst(w, 0xffd070, 6); sfx.clang(); } return; }
    if (d.remote) return Net.strike(d, f);
    land(f, d, enemyPower(f) * Gear.harm());
  }

  function die(f) {
    set(f, 'dead');
    if (f === player) {
      if (Net.dueling) return Net.lost();
      return end('You have fallen', 'The road claims another guard. You will start again from your bed or the city gate.', 'Fight again');
    }
    f.engaged = false;
    f.next = 2.2;
    say(f.data.name + ' is defeated', 1.5);
    Net.fallen?.(f);
    f.onDie?.(f);
  }

  /* ---------- each frame ---------- */
  const defenders = () => [player, ...Net.allies()].filter(p => p.state !== 'dead');

  // shout for help: nearby idle enemies of the same band join the fight
  function rally(f) {
    let joined = 0;
    for (const e of list) {
      if (e === f || e.puppet || e.state === 'dead' || e.engaged) continue;
      const a = e.model.root.position, b = f.model.root.position;
      if (e.tag === f.tag && Math.hypot(a.x - b.x, a.z - b.z) < 34) { e.engaged = true; e.aim = player; e.aiWait = Math.min(e.aiWait, 0.9); joined++; }
    }
    const line = joined ? `${f.data.name} shouts for help!` : `${f.data.name} shouts a warning!`;
    if (f.lastShout !== line || performance.now() - (f.lastShoutAt || 0) > 12000) {
      f.lastShout = line; f.lastShoutAt = performance.now();
      say(line, 1.8);
    }
    f.helpPulse = 1.2;
  }

  function think(f, dt, who) {
    const d = f.data;
    let aim = f.aim && who.includes(f.aim) ? f.aim : null;
    const nearest = who.slice().sort((a, b) => gap(f, a) - gap(f, b))[0];
    if (!nearest) return;
    if (!aim || gap(f, nearest) < gap(f, aim) - 2.5) aim = nearest;
    f.aim = aim;
    const dist = gap(f, aim), to = dirTo(f, aim);
    if (f.calm > 0) f.calm = Math.max(0, f.calm - dt);   // you gave them the slip: they leave you be for a while
    if (!f.engaged) {
      f.hp = f.maxHp;
      const home = new THREE.Vector3(f.home[0], f.model.root.position.y, f.home[1]).sub(f.model.root.position).setY(0);
      if (dist < f.aggro && !f.calm && clearBetween(f, aim)) {
        const first = !list.some(e => e.engaged);
        f.engaged = true; f.aiWait = rand(0.8, 1.6);
        if (first && aim === player) say(d.name, 1.6);
      } else if (home.length() > 0.3 && f.state === 'idle') move(f, home, d.speed, dt);
      return;
    }
    if (dist > 24) { f.engaged = false; if (aim === player && !list.some(e => e.engaged)) say('You got away', 1.2); return; }

    if (f.state === 'block' && f.t > 0.55) set(f, 'idle');
    if (f.state !== 'idle') return;

    if (f.retreat > 0) {   // hurt enemies back off and keep their guard up
      f.retreat -= dt;
      if (dist < 6.2) {
        move(f, to.clone().negate(), d.speed * 0.85, dt);
        if (aim.state === 'wind' && dist < 2.9 && Math.random() < Math.min(0.85, d.guard + 0.25)) return set(f, 'block');
        return;
      }
    }
    const hurt = d.hp < d.maxHp * 0.5;

    // react to the defender's swing by raising the shield (a hurt fighter guards more)
    if (aim.state === 'wind' && aim.t < dt * 1.5 && dist < (hurt ? 2.9 : 2.4) && Math.random() < Math.min(0.9, d.guard * (hurt ? 1.35 : 1))) return set(f, 'block');

    // wait your turn: only one blade at each defender
    const busy = list.some(e => e !== f && e.aim === aim && e.engaged && (e.state === 'wind' || e.state === 'strike' || e.state === 'recover'));
    f.aiWait -= dt;
    const ring = busy ? 3.1 : hurt ? 2.85 : 1.75;
    if (dist > ring) move(f, to.clone(), d.speed, dt);
    else if (dist < (busy ? 2.5 : hurt ? 2.75 : 1.05)) move(f, to.clone().negate(), d.speed * (hurt ? 0.8 : 0.7), dt);
    else {   // circle the defender, waiting a turn
      if (Math.random() < dt * 0.65) f.strafe = -f.strafe;
      move(f, new THREE.Vector3(to.z * f.strafe, 0, -to.x * f.strafe), d.speed * (busy ? 0.55 : 0.42), dt);
    }
    if (!busy && f.aiWait <= 0 && dist < 1.95) {
      f.combo = Math.floor(rand(0, d.combo));
      attack(f, Math.floor(rand(0, 3)));
      f.aiWait = rand(d.pause[0], d.pause[1]);
    }
  }

  function turnEnemy(f, dt) {
    if (f.state === 'dead' || f.state === 'strike') return;
    const aim = f.aim || player;
    const dir = f.engaged || gap(f, aim) < 14 ? dirTo(f, aim) : new THREE.Vector3(Math.sin(f.data.yaw || 0), 0, Math.cos(f.data.yaw || 0));
    const want = Math.atan2(dir.x, dir.z);
    let diff = want - f.model.root.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    f.model.root.rotation.y += diff * Math.min(1, (f.state === 'wind' ? 3 : 8) * dt);
  }

  function update(dt) {
    const who = defenders();
    for (const f of list.slice()) {
      f.moving = 0;
      if (f.puppet) continue;
      if (f.state === 'dead') {
        f.t += dt;
        if ((f.next -= dt) <= 0 && !over) { remove(f); f.onDown?.(f); }
        continue;
      }
      if (!who.length) continue;
      think(f, dt, who);
      animate(f, dt);
      turnEnemy(f, dt);
    }
    // keep bodies apart and out of walls
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.puppet || a.state === 'dead') continue;
      const at = a.model.root.position;
      for (const b of [player, ...list.slice(i + 1)]) {
        if (b.state === 'dead') continue;
        const bt = b.model.root.position;
        const dx = at.x - bt.x, dz = at.z - bt.z, len = Math.hypot(dx, dz);
        if (len < 0.9 && len > 0.001) {
          const k = (0.9 - len) / len / 2;
          at.x += dx * k; at.z += dz * k; bt.x -= dx * k; bt.z -= dz * k;
        }
      }
      pushOut(at, 0.36);
      at.x = inX(at.x); at.z = inZ(at.z); at.y = height(at.x, at.z);
    }
  }

  // who the camera and your blows are turned on
  function target() {
    if (Net.dueling) return;
    const live = list.filter(f => f.state !== 'dead').sort((a, b) => gap(player, a) - gap(player, b));
    const near = live.filter(f => f.engaged && gap(player, f) < 22);
    // on a horse or at the helm you are free to ride past and turn away
    duel = near.length > 0 && player.state !== 'dead' && !Shop.mounted && !Boats.aboard;
    if (!duel) { foe = live[0] || (foe && foe.state === 'dead' && list.includes(foe) ? foe : nobody); return; }
    if (!near.includes(foe) || (player.state === 'idle' && gap(player, near[0]) < gap(player, foe) - 1.5)) foe = near[0];
  }
  function nextTarget() {
    const near = list.filter(f => f.state !== 'dead' && f.engaged);
    if (near.length > 1) foe = near[(near.indexOf(foe) + 1) % near.length];
  }

  // running away: every enemy in the fight loses interest and lets you go
  function flee() {
    let n = 0;
    for (const f of list) {
      if (f.puppet || f.state === 'dead' || !(f.engaged || f.aim === player)) continue;
      f.engaged = false; f.aim = null; f.retreat = 0; f.calm = 10; f.aiWait = 1.5;
      if (f.state !== 'idle') set(f, 'idle');
      n++;
    }
    return n;
  }
  function nearest(from) {   // where the closest enemy still in the fight stands
    let best = null, bd = Infinity;
    for (const f of list) {
      if (f.puppet || f.state === 'dead' || !(f.engaged || f === foe)) continue;
      const d = gap(from, f);
      if (d < bd) { bd = d; best = f.model.root.position; }
    }
    return best;
  }

  function draw(dt) {   // poses, falls and the streaks blades leave
    for (const f of list) {
      applyPose(f, dt);
      if (f.state === 'dead') fall(f);
      updateTrail(f.trail, f);
    }
  }

  return { list, nobody, spawn, remove, clear, byId, hunt, playerStrikes, land, enemyPower, strikes, die, update, target, nextTarget, draw, flee, nearest,
    get engaged() { return list.filter(f => f.engaged && f.state !== 'dead').length; } };
})();
