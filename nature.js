'use strict';
/* Living things that are not people: game you can hunt with the bow, fish that jump and dolphins
   that run beside a boat. (The wind in the grass is in land.js, the animals themselves in life.js.) */
const Nature = (() => {
  /* ---------- hunting ---------- */
  const MEAT = { hare: 1, gazelle: 2, ibex: 2, boar: 3 };
  const down = [];   // shot animals: { herd, beast, left }
  function prey() {
    const at = player.model.root.position, out = [];
    if (Arms.held !== 'bow' && !Arms.flying) return out;
    for (const h of Life.herds) {
      if (!MEAT[h.kind.name] || !h.body.visible) continue;
      for (const c of h.all) {
        if (c.dead || Math.hypot(c.x - at.x, c.z - at.z) > 75) continue;
        out.push({ pos: new THREE.Vector3(c.x, height(c.x, c.z) - 0.2, c.z), hit: () => shoot(h, c) });
      }
    }
    return out;
  }
  function shoot(herd, beast) {
    beast.dead = true;
    down.push({ herd, beast, left: 300 });
    const n = MEAT[herd.kind.name], room = Math.max(0, GOODS.game.stack - Gear.count('game')), keep = Math.min(n, room);
    if (keep) Gear.put('game', keep);
    if (n > keep) Quests.earn((n - keep) * 5);
    say(keep ? `A clean shot: ${herd.kind.name}  +${keep} game` : `A clean shot  +${n * 5} silver from a passing butcher`, 2.4);
    // the rest of them run for it
    for (const c of herd.all) if (!c.dead) c.to = [c.x + (c.x - beast.x || 1) * 4, c.z + (c.z - beast.z || 1) * 4];
  }

  /* ---------- fish and dolphins ---------- */
  const skin = color => new THREE.MeshStandardMaterial({ color: linear(color), roughness: 0.45, metalness: 0.15 });
  function swimmer(size, color) {
    const g = new THREE.Group(), m = skin(color), dark = skin(new THREE.Color(color).multiplyScalar(0.72).getHex()), pale = skin(new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35).getHex());
    const body = new THREE.Mesh(ball(0.5, 16).scale(0.5, 0.62, 2.15), m);
    const belly = new THREE.Mesh(ball(0.44, 14).scale(0.46, 0.4, 1.7), pale); belly.position.set(0, -0.16, 0.1);
    const back = new THREE.Mesh(ball(0.46, 14).scale(0.46, 0.3, 1.55), dark); back.position.set(0, 0.22, -0.05);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 6).scale(0.22, 1, 1), dark);
    fin.position.set(0, 0.38, -0.1); fin.rotation.x = -0.55;
    const fluke = new THREE.Mesh(ball(0.32, 10).scale(1.15, 0.1, 0.65), dark); fluke.position.z = -1.32; fluke.rotation.x = 0.25;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 6).scale(1, 1, 0.45), m);
    tail.position.z = -1.18; tail.rotation.x = Math.PI / 2;
    g.add(body, belly, back, fin, fluke, tail);
    for (const s of [-1, 1]) {
      const pec = new THREE.Mesh(ball(0.16, 8).scale(1.3, 0.18, 0.7), dark);
      pec.position.set(s * 0.34, -0.18, 0.32); pec.rotation.z = s * 0.45; pec.rotation.y = -s * 0.4; g.add(pec);
      const eye = new THREE.Mesh(ball(0.032, 6), skin(0x12100e)); eye.position.set(s * 0.21, 0.08, 0.78); g.add(eye);
    }
    const snout = new THREE.Mesh(ball(0.2, 10).scale(0.62, 0.52, 0.8), m); snout.position.z = 1.04; g.add(snout);
    g.scale.setScalar(size);
    g.rotation.order = 'YXZ';
    g.visible = false;
    scene.add(g);
    return g;
  }
  const dolphins = [0, 1, 2].map(i => ({ g: swimmer(1.05, 0x6a7f8e), u: i * 0.33, side: (i % 2 ? 1 : -1) * (6 + i * 2), ahead: i * 3 - 2 }));
  const fish = Array.from({ length: 7 }, () => ({ g: swimmer(0.2, 0xb8c6cc), t: 0, wait: rand(0, 5), x: 0, z: 0, a: 0 }));
  let pod = 0, rest = 8;

  function leap(g, x, z, a, u, high, long) {   // an arc out of the water, nose first
    const s = Math.sin(u * Math.PI);
    g.position.set(x + Math.sin(a) * (u - 0.5) * long, SEA.level - 0.5 + s * high, z + Math.cos(a) * (u - 0.5) * long);
    g.rotation.set(-Math.cos(u * Math.PI) * 0.9, a, 0);
  }
  const sea = (x, z) => Sea.deep(x, z);

  function update(dt) {
    for (let i = down.length - 1; i >= 0; i--) {
      const d = down[i];
      if ((d.left -= dt) <= 0) { d.beast.dead = false; d.beast.fallen = 0; d.beast.to = null; down.splice(i, 1); }
    }
    const at = player.model.root.position;

    // dolphins keep company with a ship under way in deep water, for a while
    if (pod > 0) pod -= dt;
    else if ((rest -= dt) <= 0 && Boats.aboard && sea(at.x, at.z)) { pod = rand(18, 34); rest = rand(30, 80); }
    const heading = Boats.aboard ? Boats.heading : 0;
    for (const d of dolphins) {
      if (pod <= 0 || !Boats.aboard) { d.g.visible = false; continue; }
      d.u = (d.u + dt * 0.55) % 1.6;   // part of the time under
      const x = at.x + Math.sin(heading) * d.ahead + Math.cos(heading) * d.side, z = at.z + Math.cos(heading) * d.ahead - Math.sin(heading) * d.side;
      d.g.visible = d.u < 1 && sea(x, z);
      if (d.g.visible) leap(d.g, x, z, heading, d.u, 2.2, 7);
    }

    // fish jump in whatever water is near
    for (const f of fish) {
      if (f.wait > 0) {
        f.g.visible = false;
        if ((f.wait -= dt) > 0) continue;
        const a = rand(0, 6.3), r = rand(6, 32), x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r;
        if (!sea(x, z)) { f.wait = rand(1, 4); continue; }
        Object.assign(f, { x, z, a: rand(0, 6.3), t: 0, wait: 0 });
      }
      f.t += dt * 1.5;
      if (f.t >= 1) { f.wait = rand(1, 6); f.g.visible = false; continue; }
      f.g.visible = true;
      leap(f.g, f.x, f.z, f.a, f.t, 1.3, 1.6);
    }
  }
  return { update, prey, shoot, dolphins, get pod() { return pod; }, summon() { pod = 25; } };
})();
