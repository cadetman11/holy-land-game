'use strict';
/* The bow and the lance. Z changes what is in your hand, or click the Weapons panel in the right corner.
   With the bow, hold the mouse button (or J) to draw and let go to loose; the string bends back, an arrow
   slides onto it, and the arrow flies fast and bends a little toward an enemy you nearly have. The lance is
   couched from the saddle, and the faster you are riding when it lands, the harder it hits. */
POSE.aim = { rs: -1.5, re: -2.3, rw: 0, ro: -0.45, ls: -1.57, le: -0.04, lean: 0, twist: -0.25, crouch: 0.05 };
POSE.bowRest = { rs: -0.3, re: -0.6, rw: 0, ro: -0.15, ls: -0.55, le: -0.6, lean: 0.04, twist: 0, crouch: 0.03 };
POSE.couch = { rs: 0.1, re: -1.5, rw: 1.4, ro: -0.12, ls: -0.6, le: -1.1, lean: 0.16, twist: 0.1, crouch: 0.04 };
POSE.unarmed = { rs: 0.08, re: -0.22, rw: 0, ro: 0.06, ls: 0.1, le: -0.2, lean: 0.02, twist: 0, crouch: 0.015 };

const Arms = (() => {
  const QUIVER = 30, FULL = 0.62, GRAVITY = 8.2;
  const NAMES = { sword: 'Sword', bow: 'Bow', lance: 'Lance', none: 'Hands free' };
  let held = 'sword', drawing = false, drawn = 0, pull = 0, arrows = QUIVER, refill = 0, pace = 0;
  const flying = [], last = new THREE.Vector3(), pointer = new THREE.Vector2(0, 0), ray = new THREE.Raycaster();
  const spent = new Map();   // who your lance has lately struck

  const wood = new THREE.MeshStandardMaterial({ color: linear(0x7a5330), roughness: 0.75 });
  const darkWood = new THREE.MeshStandardMaterial({ color: linear(0x4a2e18), roughness: 0.8 });
  const leather = new THREE.MeshStandardMaterial({ color: linear(0x3a2414), roughness: 0.7 });
  const horn = new THREE.MeshStandardMaterial({ color: linear(0x2c1a0e), roughness: 0.45 });
  const iron = new THREE.MeshStandardMaterial({ color: linear(0xb8bec6), roughness: 0.3, metalness: 0.85 });
  const bright = new THREE.MeshStandardMaterial({ color: linear(0xeef3f7), roughness: 0.25, metalness: 0.85 });
  const pale = new THREE.MeshStandardMaterial({ color: linear(0xe8dcc0), roughness: 0.9 });
  const red = new THREE.MeshStandardMaterial({ color: linear(0x9a3328), roughness: 0.9 });
  const gold = new THREE.MeshStandardMaterial({ color: linear(0xc9a45c), roughness: 0.35, metalness: 0.8 });
  const part = (geo, material, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  // a compact belt quiver on the left hip: nothing hangs off the back
  function makeQuiver(model) {
    const q = new THREE.Group();
    q.position.set(-0.245, 0.04, -0.045);
    q.rotation.set(-0.22, 0.1, 0.34);
    (model.hips || model.torso).add(q);
    part(cyl(0.052, 0.04, 0.32, 12, 1, true), leather, q, 0, 0, 0).material.side = THREE.DoubleSide;
    part(ball(0.042, 10), darkWood, q, 0, -0.16, 0).scale.y = 0.55;
    part(torusG(0.052, 0.006, 6, 14), gold, q, 0, 0.14, 0).rotation.x = Math.PI / 2;
    part(torusG(0.047, 0.005, 6, 14), gold, q, 0, -0.08, 0).rotation.x = Math.PI / 2;
    part(box(0.02, 0.13, 0.035), leather, q, 0.045, 0.1, 0);      // belt loop
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2, ox = Math.sin(a) * 0.021, oz = Math.cos(a) * 0.021, top = 0.22 + i * 0.022;
      part(cyl(0.007, 0.007, 0.26, 6), wood, q, ox, top - 0.04, oz);
      part(box(0.017, 0.05, 0.019), horn, q, ox, top + 0.02, oz);
      for (let k = 0; k < 3; k++) {
        const v = part(box(0.0022, 0.036, 0.07), i === 1 ? red : pale, q, ox + Math.sin(k * 2.094) * 0.016, top + 0.062, oz + Math.cos(k * 2.094) * 0.015);
        v.rotation.y = k * 2.094;
      }
    }
    return q;
  }

  // the bow, the string and the nocked arrow hang on whatever body you are wearing just now
  function kit(model) {
    if (model.arms) return model.arms;
    const bow = new THREE.Group();
    bow.position.y = -0.31;
    model.left.elbow.add(bow);
    // two recurved limbs: thick at the riser, bending to a horn nock
    const limb = s => [[0, 0, 0], [0, -0.055, 0.15 * s], [0, -0.094, 0.31 * s], [0, -0.072, 0.46 * s], [0, -0.016, 0.56 * s], [0, 0.05, 0.625 * s]];
    for (const s of [-1, 1]) {
      part(taper(limb(s), 0.036, 0.014, 18, 8), wood, bow);
      part(ball(0.024, 8), horn, bow, 0, 0.05, 0.625 * s).scale.z = 0.8;      // horn nock
      part(torusG(0.03, 0.006, 6, 12), gold, bow, 0, -0.064, 0.41 * s).rotation.y = Math.PI / 2 * (1 - s);   // binding near the tip
    }
    // riser with a wrapped leather grip and a little horn arrow shelf
    part(cyl(0.045, 0.05, 0.25, 12), darkWood, bow, 0, -0.018, 0).rotation.x = Math.PI / 2;
    part(cyl(0.043, 0.045, 0.19, 12), leather, bow, 0, -0.01, 0).rotation.x = Math.PI / 2;
    for (const z of [-0.075, -0.037, 0, 0.037, 0.075]) part(torusG(0.046, 0.0052, 6, 14), gold, bow, 0, -0.01, z);
    part(box(0.034, 0.014, 0.07), horn, bow, 0.058, -0.002, 0.015);
    // the string: three points, pulled back when you draw
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const string = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: linear(0xe8dcc0) }));
    string.frustumCulled = false;
    bow.add(string);
    // the arrow that lies on the string while you draw
    const nockArrow = arrowMesh(null);
    nockArrow.rotation.x = Math.PI / 2;
    nockArrow.visible = false;
    bow.add(nockArrow);
    const quiver = makeQuiver(model);

    const sword = model.right.elbow.children[model.right.elbow.children.length - 1];
    const blade = [...sword.children];
    const lance = new THREE.Group();
    sword.add(lance);
    part(cyl(0.026, 0.04, 3.4, 10).rotateX(Math.PI / 2), wood, lance, 0, 0, 0.9);
    part(cyl(0.03, 0.034, 0.34, 10).rotateX(Math.PI / 2), leather, lance, 0, 0, 0.05);
    part(torusG(0.036, 0.008, 6, 12), gold, lance, 0, 0, -0.1).rotation.x = Math.PI / 2;
    part(cyl(0.042, 0.042, 0.05, 10).rotateX(Math.PI / 2), gold, lance, 0, 0, 0.22);
    part(coneG(0.06, 0.34, 8).rotateX(Math.PI / 2), iron, lance, 0, 0, 2.76);
    part(coneG(0.13, 0.22, 10).rotateX(Math.PI / 2), iron, lance, 0, 0, 0.26);
    const pennant = part(box(0.012, 0.18, 0.5), red, lance, 0, -0.11, 2.25);
    bow.visible = lance.visible = quiver.visible = false;
    return model.arms = { bow, lance, blade, string, nockArrow, quiver, pennant };
  }

  // from the saddle you have the sword, the lance and empty hands; on foot, the sword, the bow and empty hands
  const choices = () => Shop.mounted ? ['sword', ...(Quests.owns('lance') ? ['lance'] : []), 'none'] : ['sword', 'bow', 'none'];
  function pick(kind) {
    if (!running || Quests.talking || mapOpen || player.state === 'dead' || Net.dueling) return false;
    const list = choices();
    if (!list.includes(kind)) return false;
    if (held === kind) return true;
    held = kind; drawing = false; drawn = 0; pull = 0;
    if (kind === 'bow') say(`Bow ready  ·  ${arrows} arrows  ·  hold click to draw`, 2.2);
    else if (kind === 'none') say('Hands free', 1.1);
    else say(NAMES[kind] + (kind === 'lance' ? '  Gallop at them' : ''), 1.4);
    return true;
  }
  function swap() {
    if (!running || Quests.talking || mapOpen || player.state === 'dead' || Net.dueling) return;
    const list = choices();
    if (list.length < 2) return say('Buy a lance from the swordsmith to charge from the saddle', 2);
    pick(list[(list.indexOf(held) + 1) % list.length]);
  }

  function press() {   // the mouse button or J goes down with the bow in hand
    if (held !== 'bow' || !running || Quests.talking || mapOpen || player.state === 'dead' || Net.dueling) return false;
    if (arrows < 1) { say('Your quiver is empty. Wait a moment, or look for a quiet spot.', 1.5); return true; }
    if (!drawing) { drawing = true; drawn = 0; Sound.draw(); }
    return true;
  }
  function release() {
    if (!drawing) return;
    drawing = false;
    if (drawn > 0.12) loose();
    drawn = 0;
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
    let best = null, off = 0.26;
    for (const m of marks()) {
      const dx = m.pos.x - from.x, dz = m.pos.z - from.z, d2 = Math.hypot(dx, dz);
      if (d2 > 72 || d2 < 1) continue;
      const turn = Math.acos(clamp((dx * way.x + dz * way.z) / d2, -1, 1));
      if (turn < off) { off = turn; best = m; far = d2; }
    }
    const height_ = best ? best.pos.y + 1.2 - from.y : 0;
    if (best) way.set(best.pos.x - from.x, 0, best.pos.z - from.z).normalize();
    return { way, far, up: height_ };
  }

  // a fletched arrow: tapered shaft, three vanes, horn nock and a leaf-shaped broadhead
  function arrowMesh(parent) {
    const g = new THREE.Group();
    part(cyl(0.011, 0.013, 0.9, 8).rotateX(Math.PI / 2), wood, g);
    part(cyl(0.016, 0.016, 0.05, 8).rotateX(Math.PI / 2), red, g, 0, 0, 0.37);      // painted band
    part(cyl(0.015, 0.017, 0.036, 8).rotateX(Math.PI / 2), horn, g, 0, 0, -0.455);  // nock
    for (let k = 0; k < 3; k++) {
      const v = new THREE.Group();
      v.rotation.z = k * Math.PI * 2 / 3;
      g.add(v);
      part(box(0.0022, 0.042, 0.2), k === 1 ? red : pale, v, 0, 0.028, -0.33);
    }
    // broadhead, drawn flat and thin through the middle
    const head = flatMetal([[0.43, 0], [0.465, 0.03], [0.52, 0.034], [0.6, 0]], 0.011, 0.0025);
    part(head, bright, g, 0, 0, 0);
    part(cyl(0.017, 0.019, 0.04, 8).rotateX(Math.PI / 2), iron, g, 0, 0, 0.445);
    if (parent !== null) (parent || scene).add(g);
    return g;
  }
  const shaft = () => arrowMesh(scene);

  // an arrow in the air; `mine` says whose it is
  function fly(from, way, far, up, speed, power, mine) {
    const time = far / speed, v = way.clone().multiplyScalar(speed);
    v.y = up / time + GRAVITY * time / 2;
    const mesh = shaft();
    mesh.position.copy(from);
    flying.push({ mesh, v, power, mine, t: 0 });
  }
  function loose() {
    const full = clamp(drawn / FULL, 0, 1), at = player.model.root.position;
    const from = at.clone().setY(at.y + 1.52);
    const { way, far, up } = aim(from);
    from.addScaledVector(way, 0.75);
    const bow = Gear.worn('bow')?.dmg || 1;
    player.model.root.rotation.y = Math.atan2(way.x, way.z);
    fly(from, way, far, up, 48 + 32 * full, (10 + 18 * full) * bow, true);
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
      let hit = null, hitK = 0, blocked = null, blockK = 0;
      const targets = a.mine ? marks() : player.state === 'dead' ? [] : [{ pos: player.model.root.position, hit: power => Boats.wound(power) }];
      // tried closely along the step, so a fast arrow cannot pass through anyone or anything thin
      const n = Math.min(120, Math.max(6, Math.ceil(was.distanceTo(p) / 0.14)));
      for (let k = 1; k <= n; k++) {
        const q = was.clone().lerp(p, k / n);
        if (!hit) { const m = targets.find(m => Math.hypot(m.pos.x - q.x, m.pos.z - q.z) < 0.68 && q.y > m.pos.y && q.y < m.pos.y + 2.25); if (m) { hit = m; hitK = k; } }
        if (!blocked && (q.y < Math.max(height(q.x, q.z), Terrain.wet(q.x, q.z) ? SEA.level : -1e3) || insideSolid(q, 0.02))) { blocked = q; blockK = k; }
      }
      if (hit && (!blocked || hitK <= blockK)) {
        if (hit.foe) hit.foe.chase = 8;
        hit.hit(a.power);
        Sound.arrow('flesh');
        land(a, i);
      } else if (blocked) {
        p.copy(blocked);
        const sunk = Terrain.wet(p.x, p.z) && p.y < SEA.level, far = Math.hypot(p.x - player.model.root.position.x, p.z - player.model.root.position.z);
        a.stuck = sunk ? 0.02 : 14;
        if (far < 60) Sound.arrow(sunk ? 'water' : 'wood', 1 - far / 70);
      }
      else if (a.t > 4) land(a, i);
    }
  }

  function charge() {   // the couched lance does its own striking
    if (pace < 9) return;
    for (const f of Battle.list) {
      if (f.state === 'dead' || (spent.get(f) || 0) > 0) continue;
      if (gap(player, f) > 3.6 || facing(player, f) < 0.86 || !clearBetween(player, f)) continue;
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
      const { way } = aim(at.clone().setY(at.y + 1.52));
      player.model.root.rotation.y = Math.atan2(way.x, way.z);
    }
    pull += ((drawing ? clamp(drawn / FULL, 0, 1) : 0) - pull) * Math.min(1, 18 * dt);
    if (held === 'lance') charge();
    // you gather and fletch arrows again when nobody is pressing you
    if (arrows < QUIVER && !drawing && !Battle.engaged && !Boats.fighting) {
      if ((refill += dt) > 0.6) { refill = 0; arrows++; }
    }
    fliers(dt);
  }

  // what your arms are doing, laid over the pose of your body
  function pose() {
    const k = kit(player.model), dead = player.state === 'dead', swimming = Swim.wet;
    const rigging = typeof Boats !== 'undefined' && !!Boats.climbing;   // hands are busy on the ropes
    const lying = typeof Boats !== 'undefined' && !!Boats.resting;   // weapons are set aside in the cabin bed
    k.bow.visible = held === 'bow' && !dead && !swimming && !rigging && !lying;
    k.lance.visible = held === 'lance' && !dead && !swimming && !rigging && !lying;
    k.quiver.visible = held === 'bow' && !dead && !swimming && !rigging && !lying;
    for (const m of k.blade) m.visible = ((held === 'sword' && !rigging) || (dead && held === 'sword')) && !lying;
    player.model.shield.visible = held !== 'none' && (held !== 'bow' || dead) && !rigging && !lying;
    if (k.bow.visible) {
      const ny = 0.05 + (drawing ? pull * 0.48 : 0), pos = k.string.geometry.attributes.position;
      pos.setXYZ(0, 0, 0.05, 0.625); pos.setXYZ(1, 0, ny, 0); pos.setXYZ(2, 0, 0.05, -0.625);
      pos.needsUpdate = true;
      k.nockArrow.visible = drawing && pull > 0.005;
      k.nockArrow.position.set(0, ny - 0.46, 0);
    } else k.nockArrow.visible = false;
    if (k.pennant && HD) k.pennant.rotation.x = Math.sin(performance.now() / 160) * 0.12;
    document.body.classList.toggle('bow-held', !!running && held === 'bow' && !dead);
    if (dead || player.state !== 'idle') return;
    if (held === 'bow') { player.target = drawing ? POSE.aim : POSE.bowRest; player.ease = 18; }
    else if (held === 'lance') { player.target = POSE.couch; player.ease = 12; }
    else if (held === 'none') { player.target = POSE.unarmed; player.ease = 10; }
  }

  addEventListener('keydown', e => {
    if (creating || e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyZ') swap();
    if (e.code === 'Digit0' || e.code === 'Numpad0') pick('none');
  });
  addEventListener('keyup', e => { if (e.code === 'KeyJ') release(); });
  addEventListener('mouseup', e => { if (e.button === 0) release(); });
  addEventListener('mousemove', e => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  addEventListener('blur', () => { drawing = false; });

  return {
    update, pose, swap, pick, press, release, fly, choices,
    get held() { return held; }, set held(k) { held = k; }, get drawing() { return drawing; }, get arrows() { return arrows; },
    get quiverMax() { return QUIVER; }, get draw() { return drawing ? clamp(drawn / FULL, 0, 1) : 0; },
    get pace() { return pace; }, get flying() { return flying.length; },
    reset() { drawing = false; arrows = QUIVER; held = 'sword'; drawn = 0; pull = 0; while (flying.length) land(flying[0], 0); spent.clear(); document.body.classList.remove('bow-held'); },
  };
})();
