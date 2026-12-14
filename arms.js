'use strict';
/* The bow and the lance. Z changes what is in your hand. With the bow, hold the mouse button (or J) to draw
   and let go to loose; the arrow bends a little toward an enemy you nearly have. The lance is couched from the
   saddle, and the faster you are riding when it lands, the harder it hits. */
POSE.aim = { rs: -1.5, re: -2.3, rw: 0, ro: -0.45, ls: -1.57, le: -0.04, lean: 0, twist: -0.25, crouch: 0.05 };
POSE.bowRest = { rs: -0.3, re: -0.6, rw: 0, ro: -0.15, ls: -0.55, le: -0.6, lean: 0.04, twist: 0, crouch: 0.03 };
POSE.couch = { rs: 0.1, re: -1.5, rw: 1.4, ro: -0.12, ls: -0.6, le: -1.1, lean: 0.16, twist: 0.1, crouch: 0.04 };

const Arms = (() => {
  const QUIVER = 30, FULL = 0.65, GRAVITY = 9;
  const NAMES = { sword: 'Sword', bow: 'Bow', lance: 'Lance' };
  let held = 'sword', drawing = false, drawn = 0, arrows = QUIVER, refill = 0, pace = 0;
  const flying = [], last = new THREE.Vector3(), pointer = new THREE.Vector2(0, 0), ray = new THREE.Raycaster();
  const spent = new Map();   // who your lance has lately struck

  const wood = new THREE.MeshStandardMaterial({ color: linear(0x6a4424), roughness: 0.8 });
  const horn = new THREE.MeshStandardMaterial({ color: linear(0x3a2414), roughness: 0.5 });
  const iron = new THREE.MeshStandardMaterial({ color: linear(0xb8bec6), roughness: 0.35, metalness: 0.8 });
  const pale = new THREE.MeshStandardMaterial({ color: linear(0xe8dcc0), roughness: 0.9 });
  const part = (geo, material, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  // the bow and lance are hung on whatever body you are wearing just now
  function kit(model) {
    if (model.arms) return model.arms;
    const bow = new THREE.Group();
    bow.position.y = -0.31;
    model.left.elbow.add(bow);
    const arc = 1.9, limb = new THREE.TorusGeometry(0.62, 0.02, 6, 24, arc);
    limb.rotateZ(-Math.PI / 2 - arc / 2).rotateY(Math.PI / 2).translate(0, 0.62, 0);
    part(limb, wood, bow);
    part(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8).rotateX(Math.PI / 2), horn, bow, 0, 0.005, 0);
    part(new THREE.BoxGeometry(0.006, 0.006, 1.01), pale, bow, 0, 0.62 * (1 - Math.cos(arc / 2)), 0);
    const sword = model.right.elbow.children[model.right.elbow.children.length - 1];
    const blade = [...sword.children];
    const lance = new THREE.Group();
    sword.add(lance);
    part(new THREE.CylinderGeometry(0.028, 0.045, 3.4, 8).rotateX(Math.PI / 2), wood, lance, 0, 0, 0.9);
    part(new THREE.ConeGeometry(0.06, 0.34, 6).rotateX(Math.PI / 2), iron, lance, 0, 0, 2.76);
    part(new THREE.ConeGeometry(0.13, 0.22, 10).rotateX(Math.PI / 2), iron, lance, 0, 0, 0.26);
    part(new THREE.BoxGeometry(0.012, 0.16, 0.5), new THREE.MeshStandardMaterial({ color: linear(0x8a2a24), roughness: 1 }), lance, 0, -0.1, 2.3);
    bow.visible = lance.visible = false;
    return model.arms = { bow, lance, blade };
  }

  // from the saddle you have the sword and the lance; on foot, the sword and the bow
  const choices = () => Shop.mounted ? ['sword', ...(Quests.owns('lance') ? ['lance'] : [])] : ['sword', 'bow'];
  function swap() {
    if (!running || Quests.talking || mapOpen || player.state === 'dead' || Net.dueling) return;
    const list = choices(), next = list[(list.indexOf(held) + 1) % list.length];
    if (list.length < 2) return say('Buy a lance from the swordsmith to charge from the saddle', 2);
    held = next;
    drawing = false;
    if (next === 'bow') say(`Bow  (${arrows} arrows)  Hold the mouse button to draw, let go to loose`, 2.4);
    else say(NAMES[next] + (next === 'lance' ? '  Gallop at them' : ''), 1.4);
  }

  function press() {   // the mouse button or J goes down with the bow in hand
    if (held !== 'bow' || !running || Quests.talking || mapOpen || player.state === 'dead' || Net.dueling) return false;
    if (arrows < 1) { say('Your quiver is empty', 1.2); return true; }
    if (!drawing) { drawing = true; drawn = 0; Sound.draw(); }
    return true;
  }
  function release() {
    if (!drawing) return;
    drawing = false;
    if (drawn > 0.18) loose();
  }

  // who you might be shooting at
  const marks = () => [
    ...Battle.list.filter(f => f.state !== 'dead').map(f => ({ pos: f.model.root.position, hit: power => f.puppet ? Net.hitEnemy(f, 0) : Battle.land(player, f, power), foe: f })),
    ...Boats.crew(),
    ...Nature.prey(),
  ];

  function aim(from) {
    // the pointer, or the middle of the screen when the mouse is caught
    ray.setFromCamera(locked() ? new THREE.Vector2(0, 0) : pointer, camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    let t = d.y < -0.02 ? (from.y - o.y) / d.y : 60;
    t = clamp(t, 2, 90);
    let way = new THREE.Vector3(o.x + d.x * t - from.x, 0, o.z + d.z * t - from.z);
    if (way.lengthSq() < 4 || (locked() && way.dot(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw))) < 0)) way.set(d.x, 0, d.z).multiplyScalar(30);
    let far = clamp(way.length(), 8, 60);
    way.normalize();
    // a little help: lean on to an enemy close to where you are pointing
    let best = null, off = 0.22;
    for (const m of marks()) {
      const dx = m.pos.x - from.x, dz = m.pos.z - from.z, d2 = Math.hypot(dx, dz);
      if (d2 > 70 || d2 < 1) continue;
      const turn = Math.acos(clamp((dx * way.x + dz * way.z) / d2, -1, 1));
      if (turn < off) { off = turn; best = m; far = d2; }
    }
    const height_ = best ? best.pos.y + 1.2 - from.y : 0;
    if (best) way.set(best.pos.x - from.x, 0, best.pos.z - from.z).normalize();
    return { way, far, up: height_ };
  }

  function shaft() {
    const g = new THREE.Group();
    part(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6).rotateX(Math.PI / 2), wood, g);
    part(new THREE.ConeGeometry(0.045, 0.14, 6).rotateX(Math.PI / 2), iron, g, 0, 0, 0.5);
    part(new THREE.BoxGeometry(0.12, 0.008, 0.2), pale, g, 0, 0, -0.38);
    part(new THREE.BoxGeometry(0.008, 0.12, 0.2), pale, g, 0, 0, -0.38);
    scene.add(g);
    return g;
  }
  // an arrow in the air; `mine` says whose it is
  function fly(from, way, far, up, speed, power, mine) {
    const time = far / speed, v = way.clone().multiplyScalar(speed);
    v.y = up / time + GRAVITY * time / 2;
    const mesh = shaft();
    mesh.position.copy(from);
    flying.push({ mesh, v, power, mine, t: 0 });
  }
  function loose() {
    const full = Math.min(1, drawn / FULL), at = player.model.root.position;
    const from = at.clone().setY(at.y + 1.5);
    const { way, far, up } = aim(from);
    from.addScaledVector(way, 0.7);
    const bow = Gear.worn('bow')?.dmg || 1;
    player.model.root.rotation.y = Math.atan2(way.x, way.z);
    fly(from, way, far, up, 34 + 30 * full, (9 + 17 * full) * bow, true);
    arrows--;
    Sound.loose();
  }

  function land(a, i) {
    scene.remove(a.mesh);
    a.mesh.traverse(o => o.geometry && o.geometry.dispose());
    flying.splice(i, 1);
  }
  function fliers(dt) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const a = flying[i];
      if (a.stuck) { if ((a.stuck -= dt) <= 0) land(a, i); continue; }
      a.t += dt;
      const p = a.mesh.position, was = p.clone();
      a.v.y -= GRAVITY * dt;
      p.addScaledVector(a.v, dt);
      a.mesh.lookAt(p.clone().add(a.v));
      let hit = null;
      const targets = a.mine ? marks() : player.state === 'dead' ? [] : [{ pos: player.model.root.position, hit: power => Boats.wound(power) }];
      // tried at several points along the step, so a fast arrow cannot pass through anyone
      for (let k = 1; k <= 4 && !hit; k++) {
        const q = was.clone().lerp(p, k / 4);
        hit = targets.find(m => Math.hypot(m.pos.x - q.x, m.pos.z - q.z) < 0.6 && q.y > m.pos.y && q.y < m.pos.y + 2.2);
      }
      if (hit) {
        if (hit.foe) hit.foe.chase = 8;
        hit.hit(a.power);
        Sound.arrow('flesh');
        land(a, i);
      } else if (p.y < Math.max(height(p.x, p.z), p.x < -1700 ? SEA.level : -1e3) || insideSolid(p, 0.02)) {
        const sunk = p.x < -1700 && p.y < SEA.level, far = Math.hypot(p.x - player.model.root.position.x, p.z - player.model.root.position.z);
        a.stuck = sunk ? 0.02 : 4;
        if (far < 60) Sound.arrow(sunk ? 'water' : 'wood', 1 - far / 70);
      }
      else if (a.t > 4) land(a, i);
    }
  }

  function charge() {   // the couched lance does its own striking
    if (pace < 9) return;
    for (const f of Battle.list) {
      if (f.state === 'dead' || (spent.get(f) || 0) > 0) continue;
      if (gap(player, f) > 3.6 || facing(player, f) < 0.86) continue;
      spent.set(f, 1.4);
      f.chase = 8;
      Battle.land(player, f, pace * 2.6 * (Gear.worn('lance')?.dmg || 1));
      if (f.state !== 'dead') { set(f, 'stagger'); f.stun = 1.6; f.model.root.position.addScaledVector(dirTo(player, f), 1.4); }
      shake = 0.2;
      sfx.clang();
    }
  }

  function update(dt) {
    const at = player.model.root.position;
    pace = Shop.mounted ? Math.min(30, Math.hypot(at.x - last.x, at.z - last.z) / Math.max(dt, 0.001)) : 0;
    last.copy(at);
    for (const [f, t] of spent) t > dt ? spent.set(f, t - dt) : spent.delete(f);
    if (player.state === 'dead') { drawing = false; arrows = Math.max(arrows, 10); }
    if (!choices().includes(held)) { held = 'sword'; drawing = false; }
    if (drawing) {
      drawn += dt;
      const { way } = aim(at.clone().setY(at.y + 1.5));
      player.model.root.rotation.y = Math.atan2(way.x, way.z);
    }
    if (held === 'lance') charge();
    // you gather and fletch arrows again when nobody is pressing you
    if (arrows < QUIVER && !drawing && !Battle.engaged && !Boats.fighting) {
      if ((refill += dt) > 0.8) { refill = 0; arrows++; }
    }
    fliers(dt);
  }

  // what your arms are doing, laid over the pose of your body
  function pose() {
    const k = kit(player.model), dead = player.state === 'dead';
    k.bow.visible = held === 'bow' && !dead;
    k.lance.visible = held === 'lance' && !dead;
    for (const m of k.blade) m.visible = held === 'sword' || dead;
    player.model.shield.visible = held !== 'bow' || dead;
    if (dead || player.state !== 'idle') return;
    if (held === 'bow') { player.target = drawing ? POSE.aim : POSE.bowRest; player.ease = 18; }
    else if (held === 'lance') { player.target = POSE.couch; player.ease = 12; }
  }

  addEventListener('keydown', e => {
    if (creating || e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyZ') swap();
  });
  addEventListener('keyup', e => { if (e.code === 'KeyJ') release(); });
  addEventListener('mouseup', e => { if (e.button === 0) release(); });
  addEventListener('mousemove', e => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  addEventListener('blur', () => { drawing = false; });

  return {
    update, pose, swap, press, release, fly, choices,
    get held() { return held; }, set held(k) { held = k; }, get drawing() { return drawing; }, get arrows() { return arrows; },
    get pace() { return pace; }, get flying() { return flying.length; },
    reset() { drawing = false; arrows = QUIVER; held = 'sword'; while (flying.length) land(flying[0], 0); spent.clear(); },
  };
})();
