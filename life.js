'use strict';
/* Life on the land: flocks and their shepherds, donkeys, dogs, hens and gazelle, gulls over the harbours,
   ships working the coast, loaded wharves, camp fires with their smoke. It is all laid out after the towns,
   with a dice of its own, so the city itself is the same as ever. Far off, it rests. */
const Life = (() => {
  let seed = 4127;
  const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const choose = list => list[Math.floor(rnd(0, list.length))];

  /* ---------- shapes ---------- */
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  // many coloured pieces as one shape
  function merge(parts) {
    const pos = [], nor = [], col = [];
    for (const [geo, color, x = 0, y = 0, z = 0] of parts) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.translate(x, y, z);
      const p = g.attributes.position, n = g.attributes.normal, c = linear(color);
      for (let i = 0; i < p.count; i++) {
        pos.push(p.getX(i), p.getY(i), p.getZ(i));
        nor.push(n.getX(i), n.getY(i), n.getZ(i));
        col.push(c.r, c.g, c.b);
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return out;
  }
  const oval = (rx, ry, rz) => (Math.max(rx, ry, rz) < 0.06 ? new THREE.IcosahedronGeometry(1, 0) : new THREE.SphereGeometry(1, 6, 4)).scale(rx, ry, rz);
  const rod = (r1, r2, h, n = 6) => new THREE.CylinderGeometry(r1, r2, h, n);
  const cube = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // a leg hangs from its hip, so it can swing
  const leg = (r, len, color, hoof) => merge([[rod(r, r * 0.7, len), color, 0, -len / 2], [cube(r * 1.8, r, r * 2.2), hoof, 0, -len + r / 2, r * 0.3]]);
  const KINDS_OF = {
    sheep: () => ({
      body: merge([[oval(0.3, 0.3, 0.46), 0xe9dfc8, 0, 0.62], [oval(0.24, 0.22, 0.24), 0xe9dfc8, 0, 0.72, -0.2], [oval(0.12, 0.13, 0.19), 0x3a2e26, 0, 0.78, 0.53],
        [oval(0.13, 0.1, 0.1), 0xe9dfc8, 0, 0.88, 0.47], [cube(0.05, 0.09, 0.16), 0x3a2e26, 0.15, 0.82, 0.5], [cube(0.05, 0.09, 0.16), 0x3a2e26, -0.15, 0.82, 0.5], [oval(0.08, 0.1, 0.08), 0xe9dfc8, 0, 0.66, -0.47],
        // tufts of fleece, muzzle and eyes
        [new THREE.IcosahedronGeometry(0.17, 0).scale(1, 0.8, 1.1), 0xf2ead6, -0.14, 0.84, 0.1], [new THREE.IcosahedronGeometry(0.16, 0).scale(1, 0.8, 1.1), 0xe4d9c0, 0.13, 0.85, -0.12],
        [oval(0.075, 0.07, 0.08), 0x4a3c30, 0, 0.735, 0.69], [oval(0.022, 0.022, 0.022), 0x14100c, 0.09, 0.84, 0.61], [oval(0.022, 0.022, 0.022), 0x14100c, -0.09, 0.84, 0.61],
        [new THREE.CylinderGeometry(0.008, 0.006, 0.05, 5), 0x2a2018, 0.17, 0.74, 0.56], [new THREE.CylinderGeometry(0.008, 0.006, 0.05, 5), 0x2a2018, -0.17, 0.74, 0.56]]),
      leg: leg(0.045, 0.42, 0x3a2e26, 0x1c140c), hip: 0.42, legs: [[0.15, 0.26], [-0.15, 0.26], [0.15, -0.26], [-0.15, -0.26]], pace: 0.9, shy: 2.2, graze: 0.32,
    }),
    goat: () => ({
      body: merge([[oval(0.22, 0.24, 0.42), 0x4a382a, 0, 0.66], [rod(0.08, 0.11, 0.32), 0x4a382a, 0, 0.84, 0.38], [oval(0.1, 0.11, 0.18), 0x6a5038, 0, 1, 0.5],
        [rod(0.012, 0.035, 0.26), 0xb8a888, 0.06, 1.18, 0.42], [rod(0.012, 0.035, 0.26), 0xb8a888, -0.06, 1.18, 0.42],
        [cube(0.03, 0.12, 0.05), 0x2a2018, 0, 0.88, 0.62], [cube(0.06, 0.14, 0.05), 0x4a382a, 0, 0.86, -0.42],
        // beard, ears, eyes and a bell on a collar
        [new THREE.ConeGeometry(0.035, 0.13, 6), 0x2e241c, 0, 0.81, 0.59], [cube(0.13, 0.035, 0.06), 0x6a5038, 0.13, 1.05, 0.43], [cube(0.13, 0.035, 0.06), 0x6a5038, -0.13, 1.05, 0.43],
        [oval(0.018, 0.018, 0.018), 0x120e0a, 0.08, 1.05, 0.61], [oval(0.018, 0.018, 0.018), 0x120e0a, -0.08, 1.05, 0.61],
        [new THREE.CylinderGeometry(0.115, 0.125, 0.035, 10), 0x8c2f24, 0, 0.95, 0.4], [new THREE.SphereGeometry(0.045, 7, 5), 0xd8b050, 0, 0.88, 0.52],
        [new THREE.IcosahedronGeometry(0.13, 0), 0x54412f, 0.09, 0.78, -0.08], [new THREE.IcosahedronGeometry(0.12, 0), 0x3e2f24, -0.08, 0.8, -0.1]]),
      leg: leg(0.038, 0.48, 0x3a2c20, 0x15100a), hip: 0.48, legs: [[0.12, 0.25], [-0.12, 0.25], [0.12, -0.25], [-0.12, -0.25]], pace: 1.1, shy: 2.4, graze: 0.3,
    }),
    donkey: () => ({
      body: merge([[oval(0.3, 0.33, 0.62), 0x8a8078, 0, 1.02], [rod(0.13, 0.19, 0.6, 8).rotateX(0.7), 0x8a8078, 0, 1.28, 0.6], [oval(0.13, 0.15, 0.3), 0x8a8078, 0, 1.5, 0.86],
        [oval(0.09, 0.09, 0.1), 0xd8d0c4, 0, 1.42, 1.1], [rod(0.015, 0.06, 0.34), 0x6a605a, 0.09, 1.76, 0.78], [rod(0.015, 0.06, 0.34), 0x6a605a, -0.09, 1.76, 0.78], [rod(0.02, 0.05, 0.55), 0x3a322c, 0, 0.82, -0.66],
        [cube(0.7, 0.08, 0.66), 0x8c2f24, 0, 1.36, -0.05], [oval(0.18, 0.24, 0.34), 0xb59a6a, 0.42, 1.14, -0.05], [oval(0.18, 0.24, 0.34), 0x9a7a4a, -0.42, 1.14, -0.05], [oval(0.22, 0.14, 0.26), 0xc9b088, 0, 1.52, -0.08],
        // pale belly and muzzle, dark dorsal stripe, eyes and a rope halter
        [oval(0.24, 0.16, 0.5), 0xc8beb2, 0, 0.86, 0.02], [oval(0.095, 0.085, 0.07), 0x5a524c, 0, 1.44, 1.15], [cube(0.04, 0.03, 0.8), 0x4a423c, 0, 1.36, 0],
        [oval(0.025, 0.025, 0.025), 0x120e0a, 0.125, 1.57, 0.95], [oval(0.025, 0.025, 0.025), 0x120e0a, -0.125, 1.57, 0.95],
        [new THREE.TorusGeometry(0.115, 0.018, 5, 12), 0x6a4424, 0, 1.44, 1.06], [new THREE.TorusGeometry(0.14, 0.016, 5, 12), 0x6a4424, 0, 1.47, 0.86],
        [new THREE.IcosahedronGeometry(0.16, 0), 0xdad0c4, 0.15, 1.3, 0.5], [new THREE.IcosahedronGeometry(0.14, 0), 0xdad0c4, -0.12, 1.22, 0.3]]),
      leg: leg(0.065, 0.78, 0x6a605a, 0x1c140c), hip: 0.78, legs: [[0.17, 0.38], [-0.17, 0.38], [0.17, -0.38], [-0.17, -0.38]], pace: 0.8, shy: 1.4, graze: 0.25,
    }),
    dog: () => ({
      body: merge([[oval(0.14, 0.16, 0.34), 0xb08a58, 0, 0.45], [oval(0.11, 0.11, 0.12), 0xb08a58, 0, 0.66, 0.34], [cube(0.09, 0.07, 0.15), 0x8a6a42, 0, 0.62, 0.47], [cube(0.04, 0.11, 0.05), 0x6a4a2a, 0.07, 0.77, 0.32],
        [cube(0.04, 0.11, 0.05), 0x6a4a2a, -0.07, 0.77, 0.32], [rod(0.015, 0.035, 0.3).rotateX(-0.9), 0xb08a58, 0, 0.6, -0.4],
        // pale chest and muzzle, black nose, eyes, collar and a lighter tail tip
        [oval(0.1, 0.13, 0.18), 0xe0cfa8, 0, 0.48, 0.2], [oval(0.045, 0.04, 0.05), 0x2a2018, 0, 0.635, 0.56],
        [oval(0.016, 0.016, 0.016), 0x120e0a, 0.05, 0.69, 0.43], [oval(0.016, 0.016, 0.016), 0x120e0a, -0.05, 0.69, 0.43],
        [new THREE.TorusGeometry(0.085, 0.015, 5, 12), 0x8c2f24, 0, 0.59, 0.3], [oval(0.05, 0.05, 0.07), 0xd8c8a8, 0, 0.53, -0.55]]),
      leg: leg(0.032, 0.34, 0xa07c4c, 0x3a2a1a), hip: 0.34, legs: [[0.08, 0.2], [-0.08, 0.2], [0.08, -0.2], [-0.08, -0.2]], pace: 1.6, shy: 1.2, graze: 0,
    }),
    hen: () => ({
      body: merge([[oval(0.11, 0.11, 0.16), 0xe8e0d0, 0, 0.24], [oval(0.055, 0.06, 0.06), 0xe8e0d0, 0, 0.39, 0.12], [cube(0.015, 0.05, 0.06), 0xc02820, 0, 0.46, 0.12],
        [cube(0.03, 0.025, 0.06), 0xd8a030, 0, 0.38, 0.19], [cube(0.03, 0.13, 0.09), 0x8a3a1a, 0, 0.33, -0.17]]),
      leg: leg(0.012, 0.15, 0xd8a030, 0xd8a030), hip: 0.15, legs: [[0.045, 0], [-0.045, 0]], pace: 0.7, shy: 3, graze: 0.7,
    }),
    ibex: () => ({
      body: merge([[oval(0.22, 0.26, 0.45), 0x9a7248, 0, 0.82], [rod(0.07, 0.11, 0.4).rotateX(0.5), 0x9a7248, 0, 1.06, 0.42], [oval(0.09, 0.1, 0.18), 0x8a6440, 0, 1.24, 0.6],
        [new THREE.TorusGeometry(0.28, 0.03, 6, 12, 2.6).rotateY(Math.PI / 2), 0x4a3a2a, 0.07, 1.4, 0.34], [new THREE.TorusGeometry(0.28, 0.03, 6, 12, 2.6).rotateY(Math.PI / 2), 0x4a3a2a, -0.07, 1.4, 0.34], [cube(0.05, 0.14, 0.05), 0x3a2a1a, 0, 1.08, 0.68]]),
      leg: leg(0.045, 0.62, 0x8a6440, 0x241a10), hip: 0.62, legs: [[0.12, 0.28], [-0.12, 0.28], [0.12, -0.28], [-0.12, -0.28]], pace: 1.3, shy: 14, graze: 0.5, run: 8,
    }),
    boar: () => ({
      body: merge([[oval(0.3, 0.34, 0.55), 0x3c3028, 0, 0.6], [oval(0.18, 0.2, 0.26), 0x342a22, 0, 0.6, 0.6], [rod(0.07, 0.09, 0.16, 8).rotateX(Math.PI / 2), 0x6a5044, 0, 0.52, 0.86],
        [rod(0.004, 0.022, 0.16).rotateX(-0.6), 0xe8e0c8, 0.09, 0.53, 0.82], [rod(0.004, 0.022, 0.16).rotateX(-0.6), 0xe8e0c8, -0.09, 0.53, 0.82], [cube(0.05, 0.1, 0.04), 0x241c16, 0.11, 0.82, 0.56], [cube(0.05, 0.1, 0.04), 0x241c16, -0.11, 0.82, 0.56], [cube(0.05, 0.14, 0.6), 0x1c140e, 0, 0.94, -0.05]]),
      leg: leg(0.055, 0.34, 0x2e241e, 0x120c08), hip: 0.34, legs: [[0.17, 0.3], [-0.17, 0.3], [0.17, -0.3], [-0.17, -0.3]], pace: 1, shy: 9, graze: 0.3, run: 6,
    }),
    hare: () => ({
      body: merge([[oval(0.1, 0.12, 0.18), 0xb09468, 0, 0.22], [oval(0.07, 0.075, 0.09), 0xb09468, 0, 0.34, 0.16], [oval(0.022, 0.12, 0.012), 0x9a7c54, 0.035, 0.5, 0.13], [oval(0.022, 0.12, 0.012), 0x9a7c54, -0.035, 0.5, 0.13], [oval(0.05, 0.05, 0.04), 0xf0ece0, 0, 0.24, -0.18]]),
      leg: leg(0.02, 0.14, 0xa08458, 0x6a5030), hip: 0.14, legs: [[0.06, 0.09], [-0.06, 0.09], [0.06, -0.1], [-0.06, -0.1]], pace: 1.6, shy: 9, graze: 0.4, run: 10,
    }),
    gazelle: () => ({
      body: merge([[oval(0.17, 0.2, 0.42), 0xc89a5c, 0, 0.86], [oval(0.15, 0.1, 0.3), 0xf0e8d8, 0, 0.76], [rod(0.05, 0.08, 0.5).rotateX(0.55), 0xc89a5c, 0, 1.1, 0.42], [oval(0.075, 0.085, 0.16), 0xc89a5c, 0, 1.34, 0.6],
        [rod(0.006, 0.022, 0.36).rotateX(-0.35), 0x2a2018, 0.045, 1.56, 0.5], [rod(0.006, 0.022, 0.36).rotateX(-0.35), 0x2a2018, -0.045, 1.56, 0.5], [oval(0.08, 0.1, 0.06), 0xffffff, 0, 0.9, -0.42]]),
      leg: leg(0.032, 0.72, 0xb88a4c, 0x241a10), hip: 0.72, legs: [[0.09, 0.27], [-0.09, 0.27], [0.09, -0.27], [-0.09, -0.27]], pace: 1.5, shy: 16, graze: 0.55, run: 9,
    }),
  };
  const made = {};
  const kindOf = name => made[name] || (made[name] = Object.assign(KINDS_OF[name](), { name }));

  /* ---------- the herds ---------- */
  const herds = [];
  const openAt = (x, z) => !Terrain.wet(x, z) && !inHouse(x, z, 0.3) && !insideSolid(new THREE.Vector3(x, height(x, z) + 0.5, z), 0.3);
  function instanced(geo, n) {
    const m = new THREE.InstancedMesh(geo, skin, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;   // the herd moves; it is switched off whole when you are far away
    m.castShadow = HD;
    m.receiveShadow = true;
    m.visible = false;
    scene.add(m);
    return m;
  }
  function herd(name, x, z, n, roam) {
    const kind = kindOf(name), all = [];
    for (let i = 0, tries = 0; i < n && tries < n * 12; tries++) {
      const px = x + rnd(-roam, roam) * 0.7, pz = z + rnd(-roam, roam) * 0.7;
      if (!openAt(px, pz)) continue;
      all.push({ x: px, z: pz, a: rnd(0, 6.3), to: null, wait: rnd(0, 6), step: rnd(0, 6), size: rnd(0.85, 1.12), going: 0, down: 0 });
      i++;
    }
    if (!all.length) return;
    const body = instanced(kind.body, all.length), legs = instanced(kind.leg, all.length * kind.legs.length);
    herds.push({ kind, x, z, roam, all, body, legs });
  }

  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  function moveHerd(h, dt, hero) {
    const k = h.kind;
    h.all.forEach((c, i) => {
      if (c.dead) {   // where it fell, tipped on its side, and gone after a few breaths
        c.fallen = (c.fallen || 0) + dt;
        S.setScalar(c.fallen < 7 ? c.size : 0);
        const y = height(c.x, c.z), tip = Math.min(1, c.fallen * 4) * 1.5;
        M.compose(P.set(c.x, y + Math.sin(tip) * 0.25, c.z), Q.setFromEuler(E.set(0, c.a, tip)), S);
        h.body.setMatrixAt(i, M);
        k.legs.forEach(([lx, lz], j) => { T.makeRotationX(0.3).setPosition(lx, k.hip, lz); h.legs.setMatrixAt(i * k.legs.length + j, L.multiplyMatrices(M, T)); });
        return;
      }
      const dx = c.x - hero.x, dz = c.z - hero.z, near = Math.hypot(dx, dz), scared = near < k.shy;
      if (scared && near > 0.01) c.to = [c.x + dx / near * (k.run ? 14 : 3), c.z + dz / near * (k.run ? 14 : 3)];
      else if (!c.to && (c.wait -= dt) <= 0) {
        const a = rnd(0, 6.3), r = rnd(0, h.roam);
        c.to = [h.x + Math.sin(a) * r, h.z + Math.cos(a) * r];
      }
      let speed = 0;
      if (c.to) {
        const tx = c.to[0] - c.x, tz = c.to[1] - c.z, d = Math.hypot(tx, tz);
        speed = scared ? (k.run || k.pace * 2.4) : k.pace;
        const nx = c.x + tx / d * speed * dt, nz = c.z + tz / d * speed * dt;
        if (d < 0.3 || !openAt(nx, nz)) { c.to = null; c.wait = rnd(1, 9); speed = 0; }
        else {
          c.x = nx; c.z = nz;
          const off = Math.atan2(tx, tz) - c.a;
          c.a += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, 7 * dt);
        }
      }
      c.going += ((speed ? 1 : 0) - c.going) * Math.min(1, 6 * dt);
      c.step += dt * speed * 5.2 / Math.max(0.3, k.hip);
      c.down += ((!c.to && Math.sin(c.step + c.wait * 1.3) > 0 ? 1 : 0) - c.down) * Math.min(1, 2 * dt);   // head down to feed
      const y = height(c.x, c.z), bob = Math.abs(Math.sin(c.step)) * k.hip * 0.07 * c.going;
      S.setScalar(c.size);
      M.compose(P.set(c.x, y, c.z), Q.setFromEuler(E.set(0, c.a, 0)), S);
      // tip about the hips to put the nose to the ground
      T.makeTranslation(0, k.hip + bob, 0).multiply(L.makeRotationX(c.down * k.graze)).multiply(L.makeTranslation(0, -k.hip, 0));
      h.body.setMatrixAt(i, L.multiplyMatrices(M, T));
      k.legs.forEach(([lx, lz], j) => {
        const swing = Math.sin(c.step + (j === 0 || j === 3 ? 0 : Math.PI)) * 0.55 * c.going;
        T.makeRotationX(swing).setPosition(lx, k.hip + bob, lz);
        h.legs.setMatrixAt(i * k.legs.length + j, L.multiplyMatrices(M, T));
      });
    });
    h.body.instanceMatrix.needsUpdate = h.legs.instanceMatrix.needsUpdate = true;
  }

  /* ---------- birds ---------- */
  const flocks = [];
  function birds(x, z, n, high, wide, color, size) {
    const body = instanced(merge([[oval(0.1, 0.09, 0.28), color], [oval(0.06, 0.06, 0.07), color, 0, 0.05, 0.27], [cube(0.03, 0.02, 0.1), 0xd8a030, 0, 0.04, 0.37], [cube(0.16, 0.02, 0.18), color, 0, 0, -0.3]]), n);
    const wing = instanced(merge([[cube(0.55, 0.015, 0.2), color, 0.3], [cube(0.3, 0.012, 0.13), 0x2a2a30, 0.7, 0, -0.03]]), n * 2);
    const all = Array.from({ length: n }, () => ({ r: rnd(wide * 0.3, wide), a: rnd(0, 6.3), y: rnd(high * 0.7, high * 1.3), v: rnd(0.16, 0.34) * (rnd() < 0.5 ? 1 : -1), beat: rnd(0, 6) }));
    flocks.push({ x, z, base: Math.max(height(x, z), SEA.level), all, body, wing, size });
  }
  function moveBirds(f, dt, t) {
    f.all.forEach((b, i) => {
      b.a += b.v * dt * 12 / b.r;
      const x = f.x + Math.sin(b.a) * b.r, z = f.z + Math.cos(b.a) * b.r, y = f.base + b.y + Math.sin(t * 0.7 + b.beat) * 1.5;
      const way = b.a + (b.v > 0 ? Math.PI / 2 : -Math.PI / 2), flap = Math.sin(t * (f.size > 1.5 ? 2.2 : 8) + b.beat) * (Math.sin(t * 0.6 + b.beat) > 0 ? 0.6 : 0.08);
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, way, b.v > 0 ? -0.2 : 0.2)), S.setScalar(f.size));
      f.body.setMatrixAt(i, M);
      for (const s of [0, 1]) {
        T.makeRotationY(s ? Math.PI : 0).multiply(L.makeRotationZ(flap));
        f.wing.setMatrixAt(i * 2 + s, L.multiplyMatrices(M, T));
      }
    });
    f.body.instanceMatrix.needsUpdate = f.wing.instanceMatrix.needsUpdate = true;
  }

  /* ---------- fires ---------- */
  const fires = [];
  const puff = new THREE.IcosahedronGeometry(1, 1), haze = new THREE.MeshBasicMaterial({ color: linear(0x9a948c), transparent: true, opacity: 0.16, depthWrite: false });
  const flame = new THREE.MeshBasicMaterial({ color: 0xffa030 });
  function fire(x, z) {
    const y = height(x, z);
    for (let i = 0; i < 7; i++) add('stone', new THREE.DodecahedronGeometry(0.16), x + Math.sin(i * 0.9) * 0.55, y + 0.08, z + Math.cos(i * 0.9) * 0.55, 0x6a625a);
    for (let i = 0; i < 3; i++) add('wood', rod(0.08, 0.08, 0.9).rotateZ(Math.PI / 2), x, y + 0.1 + i * 0.03, z, 0x3a2414, i * 1.05);
    add('cloth', oval(0.2, 0.18, 0.2), x + 1, y + 0.2, z, 0x3a3a3e);   // the pot
    solid(x, z, 1.3, 1.3, y + 0.55);
    const tongues = new THREE.Mesh(merge([[new THREE.ConeGeometry(0.2, 0.55, 6), 0xffffff, 0, 0.3], [new THREE.ConeGeometry(0.11, 0.4, 5), 0xffffff, 0.14, 0.22, 0.05], [new THREE.ConeGeometry(0.1, 0.36, 5), 0xffffff, -0.13, 0.2, -0.06]]), flame);
    tongues.position.set(x, y, z);
    scene.add(tongues);
    const smoke = new THREE.InstancedMesh(puff, haze, 9);
    smoke.frustumCulled = false;
    scene.add(smoke);
    fires.push({ x, y, z, tongues, smoke, phase: rnd(0, 6) });
  }
  function burn(f, t) {
    f.tongues.scale.set(1 + Math.sin(t * 13 + f.phase) * 0.12, 1 + Math.sin(t * 9 + f.phase) * 0.22, 1);
    for (let i = 0; i < 9; i++) {
      const u = (t * 0.16 + i / 9 + f.phase) % 1;
      M.compose(P.set(f.x + u * u * 2.4 + Math.sin(u * 9 + i) * 0.2, f.y + 0.7 + u * 6, f.z + Math.cos(u * 7 + i) * 0.25), Q.identity(), S.setScalar(0.08 + u * 0.55 * (1 - u * 0.5)));
      f.smoke.setMatrixAt(i, M);
    }
    f.smoke.instanceMatrix.needsUpdate = true;
  }

  /* ---------- ships at work ---------- */
  const fleet = [];
  // sail a long loop, if the whole of it is good deep water
  function voyage(x, z, rx, rz, size, sail, speed) {
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * Math.PI * 2;
      if (!Sea.deep(x + Math.sin(a) * rx, z + Math.cos(a) * rz)) return false;
    }
    const ship = Shipyard.make({ sail, cargo: size > 0.5, lod: true });
    ship.scale.setScalar(size);
    ship.rotation.order = 'YXZ';
    scene.add(ship);
    fleet.push({ ship, x, z, rx, rz, a: rnd(0, 6.3), v: speed / ((rx + rz) / 2) });
    return true;
  }
  function cruise(s, dt) {
    s.a += s.v * dt;
    const x = s.x + Math.sin(s.a) * s.rx, z = s.z + Math.cos(s.a) * s.rz;
    const way = Math.atan2(Math.cos(s.a) * s.rx * Math.sign(s.v), -Math.sin(s.a) * s.rz * Math.sign(s.v)), y = Sea.height(x, z) ?? SEA.level;
    s.ship.position.set(x, y, z);
    s.ship.rotation.set(Math.sin(performance.now() / 900 + s.x) * 0.02, way, Math.sin(performance.now() / 700 + s.z) * 0.03);
  }

  /* ---------- things to stand about ---------- */
  const thing = {
    crate(x, y, z) {
      const s = rnd(0.6, 0.95), turn = rnd(0, 1.5), col = choose([0x9a7a4a, 0x8a6a3c, 0xa8865a]);
      add('wood', cube(s, s, s), x, y + s / 2, z, col, turn);
      for (const yy of [0.16, 0.84]) add('wood', cube(s + 0.04, 0.1, s + 0.04), x, y + yy * s, z, 0x6a4c2a, turn);   // iron-strapped battens
      add('wood', cube(s * 0.16, s + 0.02, s + 0.03), x, y + s / 2, z, 0x7a5a34, turn);
      add('plain', cube(s * 0.08, s * 0.16, 0.03), x + Math.cos(turn) * s * 0.25, y + s * 0.6, z - Math.sin(turn) * s * 0.25 + s * 0.5, 0x3a3632, turn);   // rope handle
      solid(x, z, s * 0.95, s * 0.95, y + s);
    },
    barrel(x, y, z) {
      add('wood', rod(0.34, 0.34, 0.9, 10), x, y + 0.45, z, 0x7a5a34);
      add('wood', rod(0.37, 0.37, 0.34, 10), x, y + 0.45, z, 0x86643a);   // bulging staves
      for (const h of [0.18, 0.45, 0.72]) add('lead', rod(h === 0.45 ? 0.372 : 0.355, h === 0.45 ? 0.372 : 0.355, 0.055, 10), x, y + h, z, 0x3a3a40);
      add('wood', rod(0.3, 0.3, 0.04, 10), x, y + 0.9, z, 0x6a4a28);
      add('wood', cube(0.07, 0.05, 0.07), x + 0.22, y + 0.9, z, 0x4a3018);   // bung
      solid(x, z, 0.68, 0.68, y + 0.9);
    },
    jars(x, y, z) {
      for (let i = 0; i < 3; i++) {
        const g = new THREE.LatheGeometry([[0, 0], [0.12, 0.02], [0.2, 0.25], [0.14, 0.5], [0.07, 0.58], [0.1, 0.65], [0.11, 0.67]].map(p => new THREE.Vector2(...p)), 6);
        const jx = x + rnd(-0.4, 0.4), jz = z + rnd(-0.4, 0.4), col = choose([0xb0643a, 0x9a5430, 0xc08050]);
        add('plain', g, jx, y, jz, col);
        add('cloth', rod(0.115, 0.1, 0.05, 6), jx, y + 0.67, jz, 0xd8c8a0);   // cloth cover tied over the mouth
        add('plain', rod(0.14, 0.14, 0.025, 6), jx, y + 0.36, jz, 0x5a3a24);   // painted band
      }
      solid(x, z, 0.95, 0.95, y + 0.55);
    },
    sacks(x, y, z) {
      const cols = [0xc9b088, 0xb59a6a, 0xa8905c];
      for (const [dx, dy, dz, turn, ci] of [[0, 0.22, 0, 0.2, 0], [0.55, 0.22, 0.1, -0.3, 1], [0.25, 0.55, 0.05, 0.1, 2]]) {
        add('cloth', oval(0.34, 0.24, 0.3), x + dx, y + dy, z + dz, cols[ci], turn);
        add('cloth', oval(0.09, 0.07, 0.08), x + dx + 0.26, y + dy + 0.1, z + dz, cols[(ci + 1) % 3], turn);   // tied neck
      }
      solid(x + 0.25, z + 0.05, 1.15, 0.9, y + 0.75);
    },
    basket(x, y, z, fruit) {
      add('wood', rod(0.36, 0.26, 0.3, 7), x, y + 0.15, z, 0x9a7436);
      add('wood', torusG(0.276, 0.03, 3, 6).rotateX(Math.PI / 2), x, y + 0.3, z, 0xb08a48);
      for (let i = 0; i < 4; i++) {
        const a = i * 2.4, r = i ? 0.17 : 0;
        add('plain', pebble(0.08).scale(1, 1.1, 1), x + Math.cos(a) * r, y + 0.35 + (i % 3) * 0.035, z + Math.sin(a) * r, i % 4 === 3 ? 0x6a9a30 : fruit);
      }
      solid(x, z, 0.62, 0.62, y + 0.42);
    },
  };
  // an awning on poles with a table of goods under it
  function stallAt(x, z, turn, tint) {
    const y = height(x, z), c = tint || choose([0x9b3224, 0x2f5573, 0x7a5a22, 0x4a6a34, 0x6a2a5a]), cs = Math.cos(turn), sn = Math.sin(turn), at = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
    for (const u of [-1.4, 1.4]) for (const v of [-0.9, 0.9]) { const [px, pz] = at(u, v); add('wood', rod(0.06, 0.07, 2.5), px, y + 1.25, pz, 0x6a4a28); }
    for (let i = 0; i < 5; i++) { const [px, pz] = at(-1.24 + i * 0.62, 0); add('cloth', cube(0.62, 0.07, 2.3).rotateX(0.14), px, y + 2.52, pz, i % 2 ? 0xe8dcc0 : c, turn); }
    add('wood', cube(2.4, 0.12, 0.9), x, y + 0.85, z, 0x8a6a42, turn);
    for (const u of [-1.1, 1.1]) { const [px, pz] = at(u, 0); add('wood', cube(0.1, 0.8, 0.8), px, y + 0.4, pz, 0x6a4a28, turn); }
    const goods = [0xd8702a, 0x8a2a5a, 0xc8b040, 0x6a9a30, 0xb03020];
    for (let i = 0; i < 4; i++) { const [px, pz] = at(-0.9 + i * 0.6, 0); thing.basket(px, y + 0.9, pz, choose(goods)); }
    solid(x, z, 2.6, 1, y + 1.3, turn);
  }
  function cart(x, z, turn, tint, tileAt = null) {
    const y = height(x, z), cs = Math.cos(turn), sn = Math.sin(turn), at = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
    const wood = 0x8a6a42, dark = 0x5a3a1c;
    add('wood', cube(2.5, 0.16, 1.25), x, y + 0.72, z, wood, turn, tileAt);
    for (const s of [-1, 1]) { const [px, pz] = at(0, s * 0.62); add('wood', cube(2.5, 0.34, 0.08), px, y + 0.92, pz, dark, turn, tileAt); }
    for (const s of [-1, 1]) {
      const [px, pz] = at(0.1, s * 0.72);
      add('wood', rod(0.56, 0.56, 0.12, 10).rotateX(Math.PI / 2), px, y + 0.56, pz, dark, turn, tileAt);
      add('wood', rod(0.16, 0.16, 0.16, 8).rotateX(Math.PI / 2), px, y + 0.56, pz, 0x3a2414, turn, tileAt);
      for (let k = 0; k < 2; k++) add('wood', cube(0.08, 1.0, 0.06).rotateZ(k ? Math.PI / 4 : -Math.PI / 4), px, y + 0.56, pz, 0x7a5a32, turn, tileAt);
    }
    for (const s of [-1, 1]) { const [px, pz] = at(1.9, s * 0.42); add('wood', cube(1.8, 0.08, 0.08), px, y + 0.78, pz, dark, turn, tileAt); }
    for (const s of [-1, 1]) for (const u of [-0.9, 0.9]) { const [px, pz] = at(u, s * 0.58); add('wood', rod(0.045, 0.05, 1.25, 6), px, y + 1.42, pz, dark, 0, tileAt); }
    for (let k = -1; k <= 1; k++) { const [px, pz] = at(k * 0.62, 0); add('cloth', cube(0.62, 0.06, 1.5), px, y + 2.06, pz, k % 2 ? 0xe8dcc0 : (tint || 0x9b3224), turn, tileAt); }
    for (let k = 0; k < 2; k++) { const [px, pz] = at(-0.55 + k * 0.9, k ? 0.2 : -0.2); add('cloth', oval(0.32, 0.26, 0.3), px, y + 1.02, pz, k ? 0xc9b088 : 0xb59a6a, turn, tileAt); }
    solid(x, z, 2.8, 1.7, y + 1.4, turn);
  }
  function laundry(x, z, turn, tileAt = null) {
    const y = height(x, z), cs = Math.cos(turn), sn = Math.sin(turn);
    for (const s of [-2, 2]) { add('wood', rod(0.06, 0.08, 2.2), x + s * cs, y + 1.1, z - s * sn, 0x6a4a28, 0, tileAt); solid(x + s * cs, z - s * sn, 0.2, 0.2, y + 2.2); }
    add('wood', cube(4, 0.02, 0.02), x, y + 2.15, z, 0x3a2a1a, turn, tileAt);
    for (let i = 0; i < 5; i++) { const u = -1.6 + i * 0.8, h = rnd(0.6, 1.1); add('cloth', cube(0.62, h, 0.03), x + u * cs, y + 2.12 - h / 2, z - u * sn, choose([0xe8dcc0, 0x9a3a2a, 0x3a5a80, 0xc8a050, 0xf0ece0]), turn, tileAt); }
  }
  // the ground before every door is left free
  const steps = [...APARTMENTS.map(a => [a.x, a.z, a.nx, a.nz]), ...SHOPS.map(s => [s.x, s.z, Math.sin(s.face), Math.cos(s.face)]), ...Homes.houses.map(h => [h.x, h.z, h.nx, h.nz])];
  const doorway = (x, z, pad) => steps.some(([sx, sz, nx, nz]) => [0.5, 2, 3.5].some(k => Math.hypot(x - sx - nx * k, z - sz - nz * k) < pad + 1));
  // somewhere clear within a ring, off the roads
  function spot(x, z, r0, r1, pad) {
    for (let i = 0; i < 60; i++) {
      const a = rnd(0, 6.3), r = rnd(r0, r1), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      if (fromRoad(px, pz) < 4.5 || Terrain.wet(px, pz) || Terrain.wet(px + pad, pz) || Terrain.wet(px - pad, pz) || Terrain.wet(px, pz + pad) || Terrain.wet(px, pz - pad)) continue;
      if (typeof clearOfRoads === 'function' && !clearOfRoads(px, pz, 4.6, 4.6, 0, 0.9)) continue;
      if (inHouse(px, pz, pad) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.6, pz), pad) || platformAt(px, pz) || doorway(px, pz, pad)) continue;
      return [px, pz];
    }
    return null;
  }
  const stander = (x, z, face, role, faith, culture, lite) => { addStander(x, z, face, role, faith, culture, lite); return folk[folk.length - 1]; };
  // something carried: it rides on the person's back or in the hand
  function give(p, geo, color, x, y, z) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: linear(color), roughness: 1 }));
    m.position.set(x, y, z);
    p.root.add(m);
  }

  /* ---------- town life: ovens, dovecotes, mills, water lifting, milestones ---------- */
  function townOven(x, z, cKey, tint) {
    const y = height(x, z);
    add('plain', oval(1.15, 0.95, 1.15), x, y + 0.5, z, 0xa97a52);
    add('plain', cube(0.75, 0.5, 0.25), x, y + 0.4, z + 0.95, 0x3a2418);
    add('lamp', cube(0.55, 0.3, 0.08), x, y + 0.37, z + 1.08, 0xff8a24);
    add('paving', rod(1.4, 1.5, 0.14, 10), x, y + 0.07, z, 0x8a7a62);
    if (tint) add('cloth', cube(1.2, 0.05, 0.5), x + 1.9, y + 0.9, z, tint, 0.3);
    solid(x, z, 2.4, 2.4, y + 1.3);
    stander(x + 1.9, z + 0.3, -Math.PI / 2, 'woman', choose(['muslim', 'christian', 'jewish']), cKey);
  }
  function doveTower(x, z, cKey) {
    const y = height(x, z), h = rnd(5.5, 8), w = rnd(2.4, 3.2), tone = cKey === 'egyptian' || cKey === 'fellahin' ? 0xc8a878 : 0xb0906a;
    add('stone', new THREE.CylinderGeometry(w * 0.5, w * 0.62, h, 8), x, y + h / 2, z, tone);
    add('stone', new THREE.CylinderGeometry(w * 0.72, w * 0.55, 1.0, 8), x, y + h + 0.4, z, tone);
    add('wood', rod(w * 0.78, w * 0.78, 0.14, 8), x, y + h + 1.0, z, 0x6a4a2a);
    for (let i = 0; i < 3; i++) add('cloth', cube(0.5, 0.36, 0.1), x + Math.sin(i * 2.1) * w * 0.5, y + h - 0.6 - i * 1.4, z + Math.cos(i * 2.1) * w * 0.5, 0x2a2220, i * 2.1);
    add('wood', rod(0.05, 0.05, 1.4), x, y + h + 1.7, z, 0x4a3018);
    solid(x, z, w + 0.4, w + 0.4, y + h + 0.5);
  }
  function millAt(x, z, turn) {
    const y = height(x, z);
    add('stone', new THREE.CylinderGeometry(2.1, 2.7, 6.2, 10), x, y + 3.1, z, 0xc9b48a);
    add('wood', new THREE.ConeGeometry(2.7, 1.8, 10), x, y + 7.1, z, 0x6a4a2a);
    add('lamp', cube(0.9, 1.6, 0.2), x + Math.sin(turn) * 2.5, y + 1.0, z + Math.cos(turn) * 2.5, 0x3a2a1a, turn);
    const px = x + Math.sin(turn) * 2.6, pz = z + Math.cos(turn) * 2.6, hy = y + 6.6, ct = Math.cos(turn), st = Math.sin(turn);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.3, lx = -Math.sin(a) * 0.62;
      add('wood', cube(0.2, 5.6, 0.16).rotateZ(a), px, hy, pz, 0x5a3a1c, turn);
      add('cloth', cube(0.95, 4.8, 0.06).rotateZ(a), px + lx * ct, hy + Math.cos(a) * 0.62, pz - lx * st, 0xe8dcc0, turn);
    }
    add('wood', rod(0.24, 0.24, 0.8, 8).rotateX(Math.PI / 2), px, hy, pz, 0x4a3018, turn);
    solid(x, z, 5, 5, y + 6);
  }
  function shadufAt(x, z, turn) {
    const y = height(x, z), cs = Math.cos(turn), sn = Math.sin(turn);
    for (const s of [-0.7, 0.7]) add('wood', rod(0.09, 0.12, 3.2), x + s * cs, y + 1.6, z - s * sn, 0x6a4a28);
    add('wood', cube(1.7, 0.12, 0.12), x, y + 3.25, z, 0x5a3a1c, turn);
    add('wood', rod(0.08, 0.1, 5.4).rotateZ(0.36), x - 0.9 * cs, y + 3.35, z + 0.9 * sn, 0x6a4a28, turn);
    add('wood', rod(0.26, 0.2, 0.42, 8), x - 2.85 * cs, y + 2.0, z + 2.85 * sn, 0x7a5a34);
    add('cloth', cube(0.03, 1.7, 0.03), x - 2.85 * cs, y + 2.95, z + 2.85 * sn, 0x3a2a1a);
    add('stone', oval(0.36, 0.34, 0.36), x + 2.3 * cs, y + 3.5, z - 2.3 * sn, 0x8a8078);
    solid(x, z, 2, 2, y + 3.2, turn);
  }
  function wheelAt(x, z, turn) {
    const y = height(x, z), cs = Math.cos(turn), sn = Math.sin(turn);
    add('wood', new THREE.TorusGeometry(2.4, 0.16, 6, 18), x, y + 2.9, z, 0x7a5a34, turn);
    add('wood', rod(0.09, 0.09, 4.8, 6), x, y + 2.9, z, 0x6a4a28, turn);
    add('wood', rod(0.09, 0.09, 4.8, 6).rotateZ(Math.PI / 2), x, y + 2.9, z, 0x6a4a28, turn);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; add('wood', cube(0.6, 0.06, 1.5), x + Math.cos(a) * 2.2 * cs, y + 2.9 + Math.sin(a) * 2.2, z - Math.cos(a) * 2.2 * sn, 0x8a6a42, turn); }
    for (const s of [-2.6, 2.6]) add('stone', cube(1.1, 2.6, 1.1), x + cs * 2.6 - sn * s, y + 1.3, z - sn * 2.6 - cs * s, 0xb09a78, turn);
    add('wood', cube(1.6, 0.16, 0.5), x - cs * 2.4, y + 4.9, z + sn * 2.4, 0x6a4a28, turn);
    solid(x, z, 3.2, 3.2, y + 3);
  }
  function milepost(x, z) {
    const y = height(x, z);
    add('stone', cube(0.55, 1.05, 0.35), x, y + 0.5, z, 0xd8c8a2, rnd(0, 3));
    add('stone', cube(0.66, 0.16, 0.46), x, y + 1.05, z, 0xc4b48e, rnd(0, 3));
    solid(x, z, 0.6, 0.5, y + 1.1);
  }

  /* ---------- the harbours ---------- */
  for (const q of QUAYS) {
    const qTown = TOWNS.find(t => t.name === q.name);
    const cKey = qTown?.culture || 'levantine', remote = !!qTown?.remote;
    const cult = typeof CULTURES !== 'undefined' && CULTURES[cKey] ? CULTURES[cKey] : null;
    const busy = q.size || 1;
    // turn (u out to sea, v along the shore) into the world, measuring from the pier's landward end
    const ux = Math.sin(q.turn - Math.PI / 2), uz = Math.cos(q.turn - Math.PI / 2), rx = q.root ? q.root[0] : q.end[0] - ux * 15.5, rz = q.root ? q.root[1] : q.end[1] - uz * 15.5;
    const at = (u, v) => [rx + ux * u - uz * v, rz + uz * u + ux * v];
    const free = (x, z, w = 4, d = w) => openAt(x, z) && fromRoad(x, z) > Math.max(w, d) / 2 + 1.5 && !platformAt(x, z) && !doorway(x, z, 1)
      && (typeof clearOfRoads !== 'function' || clearOfRoads(x, z, w + 1.4, d + 1.4, 0, 0.9));
    const along = Math.atan2(ux, uz), qy = q.deck != null ? q.deck : SEA.level + 1.35;
    // a paved wharf from the town to the pier, and lamps down the middle of it
    for (let u = -25; u <= -10.4; u += 2.4) for (let v = -15.6; v <= 15.6; v += 2.4) {
      const [x, z] = at(u, v);
      if (!Terrain.wet(x, z) && !inHouse(x, z, 1.2) && !platformAt(x, z)) add('paving', cube(2.38, 0.12, 2.38), x, height(x, z) + 0.01, z, choose([0xc9b48a, 0xc2ad82, 0xd0bc92]), along);
    }
    for (const u of [-24, -11]) for (const v of [-3.4, 3.4]) {
      const [x, z] = at(u, v);
      if (!free(x, z)) continue;
      const y = height(x, z);
      add('wood', rod(0.08, 0.11, 2.9), x, y + 1.45, z, 0x4a3018);
      add('lead', cube(0.34, 0.06, 0.34), x, y + 3.2, z, 0x3a3a40);
      add('lamp', new THREE.SphereGeometry(0.13, 8, 6), x, y + 3.02, z, 0xffb040);
      solid(x, z, 0.3, 0.3, y + 3);
    }
    // two open storehouses, each with its goods stood in rows by kind
    for (const [side, kinds] of [[1, ['barrel', 'crate']], [-1, ['sacks', 'jars']]]) {
      const [x, z] = at(-19, side * 10.5);
      if (!free(x, z, 12, 10)) continue;
      const y = height(x, z);
      for (const du of [-4.2, 4.2]) for (const dv of [-3.6, 3.6]) {
        const [px, pz] = at(-19 + du, side * 10.5 + dv);
        if (!free(px, pz, 0.4, 0.4)) continue;
        add('wood', rod(0.14, 0.17, 3.4, 8), px, y + 1.7, pz, 0x6a4a28); solid(px, pz, 0.4, 0.4, y + 3.4);
      }
      // a pitched awning roof of striped sailcloth
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const [px, pz] = at(-19 - 3.6 + i * 1.2, side * 10.5 + s * 2.1); add('cloth', cube(1.2, 0.1, 4.6).rotateX(0.2 * s * side), px, y + 3.62, pz, i % 2 ? 0xe8dcc0 : cult ? cult.stall[(side > 0 ? 0 : 1) % cult.stall.length] : side > 0 ? 0x9b3224 : 0x2f5573, along + Math.PI / 2); }
      for (let row = 0; row < 3; row++) for (let k = 0; k < 4; k++) {
        const [px, pz] = at(-21.6 + k * 1.5, side * (9 + row * 1.6)), what = kinds[row % 2];
        if (!free(px, pz)) continue;
        thing[what](px, height(px, pz), pz);
        if (what === 'crate' && (k + row) % 3 === 0) thing.crate(px, height(px, pz) + 0.72, pz);
        solid(px, pz, 0.9, 0.9, height(px, pz) + 0.8);
      }
    }
    const fish = at(-13, -6);
    if (free(...fish)) {
      stallAt(...fish, along, 0x3a6a7a);
      for (let i = 0; i < 7; i++) add('plain', oval(0.07, 0.06, 0.24), fish[0] + rnd(-0.6, 0.6), height(...fish) + 1.32, fish[1] + rnd(-0.6, 0.6), choose([0x9ab0b8, 0x7a98a8, 0xc0c8c8]), rnd(0, 3));
    }
    // a crane for the cargo
    for (const v of [9, -9]) {
      const [x, z] = at(-10, v);
      if (!free(x, z)) continue;
      const y = height(x, z);
      add('wood', rod(0.2, 0.28, 5.6, 8), x, y + 2.8, z, 0x6a4a28);
      add('wood', cube(0.2, 0.2, 5).rotateX(-0.25), x + ux * 2, y + 5.6, z + uz * 2, 0x5a3a1c, Math.atan2(ux, uz));
      add('wood', cube(0.04, 2.8, 0.04), x + ux * 4.3, y + 4.6, z + uz * 4.3, 0x2a2018);
      add('cloth', oval(0.5, 0.45, 0.5), x + ux * 4.3, y + 2.9, z + uz * 4.3, 0xb59a6a);
      solid(x, z, 0.7, 0.7, y + 5);
      break;
    }
    // nets drying on racks
    for (const v of [-13, 14]) {
      const [x, z] = at(-8.5, v);
      if (!free(x, z)) continue;
      const y = height(x, z), t = Math.atan2(ux, uz);
      for (const s of [-1.8, 1.8]) add('wood', rod(0.06, 0.07, 1.9), x - uz * s, y + 0.95, z + ux * s, 0x6a4a28);
      add('wood', cube(3.7, 0.07, 0.07), x, y + 1.85, z, 0x6a4a28, t);
      for (let i = -8; i <= 8; i++) add('cloth', cube(0.025, 1.3, 0.025), x - uz * i * 0.21, y + 1.18, z + ux * i * 0.21, 0x6a5a40);
      for (let j = 0; j < 4; j++) add('cloth', cube(3.5, 0.025, 0.025), x, y + 0.6 + j * 0.4, z, 0x6a5a40, t);
      solid(x, z, 3.7, 0.3, y + 1.9, t);
    }
    // posts to tie up to, and coils of rope, along the pier
    for (let u = -6; u <= 14; u += 5) for (const v of [-1.45, 1.45]) {
      const [x, z] = at(u, v);
      if (typeof clearOfRoads === 'function' && !clearOfRoads(x, z, 0.8, 0.8, 0, 0.6)) continue;
      add('wood', rod(0.13, 0.16, 0.6, 8), x, qy + 0.25, z, 0x4a3018); solid(x, z, 0.3, 0.3, qy + 0.55);
    }
    for (const [u, v] of [[2, 1], [9, -1]]) { const [x, z] = at(u, v); add('cloth', new THREE.TorusGeometry(0.28, 0.08, 6, 14).rotateX(Math.PI / 2), x, qy + 0.08, z, 0x9a8050); }
    // fishers, porters, and the master with his tally
    for (const [u, v, face] of [[13.5, 1, Math.PI / 2], [6, -1.1, -Math.PI / 2]]) {
      const [x, z] = at(u, v), p = stander(x, z, Math.atan2(ux, uz) + face, 'townsman', choose(['muslim', 'christian', 'jewish']), cKey, remote);
      give(p, rod(0.012, 0.025, 2.6).rotateX(1.0), 0x6a4a28, 0.2, 1.7, 1.1);
      give(p, cube(0.006, 2.3, 0.006), 0xd8d0c0, 0.2, 1.3, 2.2);
    }
    for (let i = 0; i < 4 + busy * 2; i++) {
      const [x0, z0] = at(12 - (i % 5) * 2, i % 2 ? 0.7 : -0.7), [x1, z1] = at(-9, i % 2 ? 0.7 : -0.7), [x2, z2] = at(-19, (i % 2 ? 3 : -3));
      if (!free(x2, z2)) continue;
      addWalker([[x0, z0], [x1, z1], [x2, z2]], 0.3, choose(['townsman', 'townsman', 'merchant']), rnd(1, 1.5), undefined, cKey, remote);
      give(folk[folk.length - 1], oval(0.34, 0.24, 0.24), 0xb59a6a, 0.27, 1.24, 0.12);
    }
    if (q.great) {   // a great port never sleeps: more cargo about, and ships working the roads
      for (const [u, v] of [[-8, 12], [-8, -12], [-21, 13], [-21, -13]]) { const [x, z] = at(u, v); if (free(x, z)) thing[choose(['crate', 'barrel', 'sacks'])](x, height(x, z), z); }
      for (const [u, v, sail] of [[95, -90, 0xb04a34], [110, 95, 0xd8c49a]]) {
        const [x, z] = at(u, v);
        voyage(x, z, 22, 28, 0.4, sail, 2.6);
      }
      for (let i = 0; i < 2; i++) { const [x0, z0] = at(10 - i * 3, 1.1), [x1, z1] = at(-12, 1.1); addWalker([[x0, z0], [x1, z1]], 0.2, 'merchant', rnd(0.9, 1.3), undefined, cKey, remote); }
    }
    const s = spot(...at(-13, 0), 3, 9, 0.6);
    if (s) stander(s[0], s[1], Math.atan2(ux, uz), 'merchant', undefined, cKey, remote);
    herd('donkey', ...at(-18, 9), 2, 4);
    herd('dog', ...at(-14, -6), 2, 6);
    birds(q.end[0] + ux * 10, q.end[1] + uz * 10, 14, 11, 24, 0xf0f0ec, 1);
    // boats working off the harbour
    for (const [u, v, size, sail] of [[70, 40, 0.36, 0xd8c49a], [60, -55, 0.36, 0x9a5a3a], [150, 10, 0.85, 0xe8dcc0]]) {
      const [x, z] = at(u, v);
      voyage(x, z, size > 0.5 ? 55 : 18, size > 0.5 ? 70 : 24, size, sail, size > 0.5 ? 6 : 2.2);
    }
  }
  // further out to sea, up the Nile and on the lake of Galilee
  for (const [x, z, rx, rz] of [[-9000, -2500, 220, 320], [-13000, -4500, 260, 280], [-20000, -5000, 320, 300], [-30000, -1500, 340, 260]]) voyage(x, z, rx, rz, 0.9, choose([0xe8dcc0, 0xc8a060, 0x9a4a34]), 7);
  for (const z of [9600, 11800, 15000]) voyage(nileX(0, z), z, 6, 70, 0.34, 0xe8dcc0, 3);
  for (const z of [18600, 21500, 24800, 30600, 35800]) voyage(nileX(0, z), z, 6, 60, 0.32, choose([0xe8dcc0, 0xd0b48a, 0xb07a4a]), 2.8);
  for (const [x, z, rx, rz] of [[-5200, -1800, 140, 220], [-7600, 400, 220, 140], [-11000, -1500, 200, 180]]) voyage(x, z, rx, rz, 0.8, choose([0xe8dcc0, 0xc8a060, 0xb05a3a]), 6.5);
  for (const [x, z] of [[1580, -5090], [1630, -5140]]) voyage(x, z, 28, 42, 0.36, choose([0xd8c49a, 0xb07a4a]), 2.4);
  birds(1600, -5105, 10, 9, 60, 0xf0f0ec, 0.9);

  /* ---------- the towns ---------- */
  const harbourNear = (x, z) => QUAYS.some(q => Math.hypot(q.end[0] - x, q.end[1] - z) < 24);
  for (const t of TOWNS.filter(t => !t.small)) {
    const { x, z, r } = t, big = r >= 60, cKey = t.culture || 'levantine';
    const cult = typeof CULTURES !== 'undefined' && CULTURES[cKey] ? CULTURES[cKey] : null;
    const faiths = t.faiths || ['christian', 'muslim', 'jewish'];
    if (t.remote) {   // far towns: one stall and a few folk in the lighter crowd
      const s = spot(x, z, 8, r * 0.75, 2);
      if (s && !harbourNear(...s)) { const turn = Math.floor(rnd(0, 4)) * Math.PI / 2; stallAt(...s, turn, cult ? choose(cult.stall) : undefined); stander(s[0] - Math.sin(turn) * 1.1, s[1] - Math.cos(turn) * 1.1, turn, choose(['merchant', 'woman']), undefined, cKey, true); }
      for (let i = 0; i < 2; i++) {
        const a = spot(x, z, 6, r * 0.7, 1), b = spot(x, z, 6, r * 0.7, 1);
        if (a && b) addWalker([a, b], 0.8, choose(['townsman', 'woman', 'merchant', 'pilgrim', 'child', 'scholar']), undefined, choose(faiths), cKey, true);
      }
      continue;
    }
    for (let i = 0; i < (big ? 4 : 2) + (t.great ? 2 : 0); i++) { const s = spot(x, z, 8, r * 0.75, 2); if (s && !harbourNear(...s)) { const turn = Math.floor(rnd(0, 4)) * Math.PI / 2; stallAt(...s, turn, cult ? choose(cult.stall) : undefined); stander(s[0] - Math.sin(turn) * 1.1, s[1] - Math.cos(turn) * 1.1, turn, choose(['merchant', 'woman']), undefined, cKey); } }
    const cartSpot = spot(x, z, 10, r * 0.72, 2.4);
    if (cartSpot) cart(cartSpot[0], cartSpot[1], rnd(0, 6.3), cult ? choose(cult.stall) : undefined, DECOR_TILE);
    if (big) { const c2 = spot(x, z, 12, r * 0.8, 2.4); if (c2) cart(c2[0], c2[1], rnd(0, 6.3), cult ? choose(cult.stall) : undefined, DECOR_TILE); }
    for (let i = 0; i < (big ? 3 : 1); i++) { const s = spot(x, z, 14, r * 0.85, 2.4); if (s) laundry(...s, rnd(0, 3.1), DECOR_TILE); }
    if (big) { const s = spot(x, z, 14, r * 0.85, 2.4); if (s) laundry(...s, rnd(0, 3.1), DECOR_TILE); }
    for (let i = 0; i < (big ? 9 : 5); i++) { const s = spot(x, z, 7, r * 0.8, 0.8); if (s) thing[choose(['jars', 'sacks', 'barrel', 'crate'])](s[0], height(...s), s[1]); }
    const hearth = spot(x, z, 16, r * 0.8, 1.6);
    if (hearth) { fire(...hearth); stander(hearth[0] - 1.3, hearth[1], Math.PI / 2, 'woman', undefined, cKey); }
    const coop = spot(x, z, 14, r * 0.8, 2), yard = spot(x, z, 12, r * 0.8, 1.5), lane = spot(x, z, 6, r * 0.6, 1);
    if (coop) herd('hen', ...coop, big ? 8 : 5, 5);
    if (yard) herd('donkey', ...yard, big ? 2 : 1, 4);
    if (lane) herd('dog', ...lane, big ? 2 : 1, 12);
    for (let i = 0; i < (big ? 6 : 3) + (cult ? 2 : 0); i++) {   // folk about their business
      const a = spot(x, z, 6, r * 0.7, 1), b = spot(x, z, 6, r * 0.7, 1);
      if (a && b) addWalker([a, b], 0.8, choose(['townsman', 'woman', 'merchant', 'pilgrim', 'child', 'scholar']), undefined, choose(faiths), cKey);
    }
    const play = spot(x, z, 8, r * 0.6, 3.5);   // children chasing each other round
    if (play) for (let i = 0; i < 3; i++) addWalker([0, 1, 2, 3, 4].map(k => [play[0] + Math.sin((k + i) * Math.PI / 2) * 3, play[1] + Math.cos((k + i) * Math.PI / 2) * 3]), 0.2, 'child', rnd(2.2, 3.2), choose(faiths), cKey);
    // a public oven and doves on the roofs: every town has them, in every style
    const oven = spot(x, z, 10, r * 0.7, 1.6);
    if (oven) townOven(oven[0], oven[1], cKey, cult ? choose(cult.stall) : undefined);
    birds(x, z, big ? 12 : 7, 14 + r * 0.12, r * 0.8, 0xc8c4bc, 0.62);
    if (t.great) birds(x, z, 10, 26, r, 0xf0f0ec, 0.9);
    // Egypt, the desert and the hill country: dovecotes against the sky
    if (['egyptian', 'fatimid', 'alexandrian', 'fellahin', 'desert', 'samaritan', 'jordanian', 'hawrani', 'syrian', 'palmyrene', 'mesopotamian', 'abbasid', 'iraqi'].includes(cKey)) {
      for (let i = 0; i < (big ? 2 : 1); i++) {
        const s = spot(x, z, r * 0.55, r + 22, 3);
        if (s) { doveTower(s[0], s[1], cKey); birds(s[0], s[1], 12, 9, 16, 0x9a9aa2, 0.55); }
      }
    }
    // flocks kept at the edge of the town in the dry lands and the hills
    if (['desert', 'fellahin', 'samaritan', 'basalt', 'jordanian', 'hawrani', 'palmyrene', 'mesopotamian', 'iraqi'].includes(cKey)) {
      const fold = spot(x, z, r * 0.7, r + 14, 2);
      if (fold) { herd(cKey === 'desert' ? 'goat' : choose(['sheep', 'goat']), ...fold, 7, 10); stander(fold[0] + 5, fold[1], -Math.PI / 2, 'townsman', choose(faiths), cKey); }
    }
  }
  // life at the shipyards: shipwrights, sawyers, timber and a watchman
  if (typeof SHIPYARDS !== 'undefined') for (const y of SHIPYARDS) {
    const cKey = TOWNS.find(t => t.name === y.town)?.culture || 'levantine', faith = choose(['muslim', 'christian', 'jewish']);
    for (let i = 0; i < 3; i++) {
      const a = spot(y.x, y.z, 5, 14, 1.4), b = spot(y.x, y.z, 4, 12, 1.4);
      if (a && b) addWalker([a, b], 0.6, choose(['townsman', 'townsman', 'merchant']), rnd(0.8, 1.2), faith, cKey);
    }
    const w = spot(y.x, y.z, 3, 9, 1);
    if (w) { const p = stander(w[0], w[1], rnd(0, 6.3), 'merchant', faith, cKey); give(p, cube(0.06, 1.4, 0.06), 0x6a4a28, 0.45, 1.2, 0.1); }
    const stack = spot(y.x, y.z, 4, 12, 1.2);
    if (stack) for (let k = 0; k < 5; k++) add('wood', rod(0.14, 0.16, rnd(2.2, 3.6), 6).rotateZ(Math.PI / 2), stack[0] + rnd(-0.5, 0.5), height(stack[0], stack[1]) + 0.16 + (k > 2 ? 0.3 : 0), stack[1] + (k % 3) * 0.34, 0x7a5a38, rnd(0, 3));
    if (stack) solid(stack[0], stack[1], 3.6, 1.1, height(stack[0], stack[1]) + 0.7);
    herd('donkey', y.x + rnd(-14, 14), y.z + rnd(-14, 14), 2, 5);
  }
  // windmills on the heights near the coast and the lake
  for (const [name, turn] of [['Jaffa', 0.4], ['Acre', -0.3], ['Ramla', 0.8], ['Ascalon', 0.2], ['Gaza', -0.5], ['Tiberias', 0.6]]) {
    const t = TOWNS.find(t => t.name === name); if (!t) continue;
    for (let k = 0; k < 18; k++) {
      const a = rnd(0, 6.3), d = t.r + rnd(10, 34), x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d;
      if (openAt(x, z) && !platformAt(x, z) && fromRoad(x, z) > 8) { millAt(x, z, turn + rnd(-0.5, 0.5)); break; }
    }
  }
  // along the Nile: shadufs and waterwheels lifting water to the fields
  for (const [z, side] of [[10600, 1], [14000, -1], [17400, 1], [20800, -1], [24200, 1], [27600, -1], [31000, 1], [34400, -1]]) {
    for (const off of [34, 58, 90, 130]) {
      const x = nileX(0, z) + side * off;
      if (!openAt(x, z) || Terrain.wet(x, z) || platformAt(x, z)) continue;
      if (rnd() < 0.34) wheelAt(x, z, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      else shadufAt(x, z, side > 0 ? Math.PI / 2 : -Math.PI / 2);
      break;
    }
  }
  // along the Euphrates and the Tigris: shadufs and waterwheels lifting water to the fields
  for (const way of RIVERS) for (let i = 1; i < way.length; i++) {
    const [ax, az] = way[i - 1], [bx, bz] = way[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let s = 120; s < len; s += 260) {
      const side = Math.floor(s / 260) % 2 ? 1 : -1, x = ax + dx * s - dz * side * 46, z = az + dz * s + dx * side * 46;
      if (!openAt(x, z) || Terrain.wet(x, z) || platformAt(x, z) || fromRoad(x, z) < 5) continue;
      if (rnd() < 0.45) wheelAt(x, z, side > 0 ? 0 : Math.PI);
      else shadufAt(x, z, side > 0 ? 0 : Math.PI);
    }
  }
  // milestones along every high road (sparser on the long caravan roads of the wider world)
  const farFrom = typeof WIDER_HIGHWAYS_FROM === 'number' ? WIDER_HIGHWAYS_FROM : HIGHWAYS.length;
  for (const [wi, way] of HIGHWAYS.entries()) {
    const far = wi >= farFrom, gap = far ? 5000 : 1300;
    for (let i = 1; i < way.length; i++) {
      const [ax, az] = way[i - 1], [bx, bz] = way[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
      for (let s = far ? 300 : 60; s < len; s += gap) {
        const side = Math.floor((i + s) / gap) % 2 ? 1 : -1, off = 7.2, x = ax + dx * s - dz * off * side, z = az + dz * s + dx * off * side;
        if (openAt(x, z) && !platformAt(x, z) && !doorway(x, z, 1) && fromRoad(x, z) > 5.2 && (typeof clearOfRoads !== 'function' || clearOfRoads(x, z, 1.2, 1.2, 0, 0.8))) milepost(x, z);
      }
    }
  }
  // game for the bow: ibex on the rocks, boar in the reeds, hares everywhere
  for (const [name, x, z, n, roam] of [['ibex', 410, 640, 6, 22], ['ibex', 620, 960, 5, 22], ['ibex', -2350, 2150, 6, 26], ['ibex', 900, -700, 5, 24],
    ['boar', 330, -950, 4, 18], ['boar', 120, -1560, 4, 18], ['boar', -1250, -420, 3, 18], ['boar', -3300, 1900, 4, 20],
    ['hare', -320, 420, 5, 18], ['hare', -900, -380, 5, 18], ['hare', -650, 850, 5, 18], ['hare', 220, 720, 4, 18], ['hare', -1400, 320, 5, 18], ['hare', -420, -700, 5, 18], ['hare', 140, -420, 4, 16], ['hare', -3000, 1750, 4, 18],
    ['gazelle', -600, 560, 6, 22], ['gazelle', -1250, -900, 6, 22]]) herd(name, x, z, n, roam);
  // Jerusalem's own strays
  for (const [name, x, z, n, roam] of [['hen', -52, 30, 7, 6], ['hen', 40, 40, 6, 6], ['dog', -110, 20, 2, 16], ['dog', 20, -40, 2, 16], ['donkey', -150, 20, 2, 5], ['donkey', -26, 36, 2, 4], ['goat', 150, 80, 6, 12], ['sheep', 140, -90, 8, 14]]) herd(name, x, z, n, roam);
  birds(-20, -10, 9, 16, 45, 0xc8c4bc, 0.6);   // doves over the city

  /* ---------- the open country ---------- */
  const settled = (x, z, pad) => TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < (t.r || 30) + pad) || (x > -260 && x < 130 && z > -240 && z < 140);
  const arid = (x, z) => {
    if (x < -9000 && Terrain.nileDist(x, z) < 900) return false;
    if (z < -20000) return false;
    if (x < -11000 || z > 12000 || x > 16000) return true;
    return (x > 500 && z > -1200) || (x > 900 && z < -1200);
  };
  let n = 0;
  for (const [wi, way] of HIGHWAYS.entries()) {
    const far = wi >= farFrom, gap = far ? 12000 : 6000, maxStops = far ? 1 : 3;
    let gone = far ? 900 : 110, stops = 0;
    for (let i = 1; i < way.length && stops < maxStops; i++) {
      const [ax, az] = way[i - 1], [bx, bz] = way[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
      for (; gone < len && stops < maxStops; gone += gap) {
        const side = rnd() < 0.5 ? 1 : -1, off = rnd(18, 34), x = ax + dx * gone - dz * off * side, z = az + dz * gone + dx * off * side;
        if (settled(x, z, 30) || !openAt(x, z) || fromRoad(x, z) < 12 || Terrain.wet(x + 8, z) || Terrain.wet(x - 8, z)) continue;
        const kind = far ? [3, 0, 1, 3][n++ % 4] : n++ % 4;
        stops++;
      if (kind === 0) {   // a shepherd and his flock
        herd(rnd() < 0.6 ? 'sheep' : 'goat', x, z, far ? 4 : Math.round(rnd(7, 12)), 11);
        stander(x + 9, z, -Math.PI / 2, 'townsman', choose(['muslim', 'christian', 'jewish']), undefined, true);
        herd('dog', x + 7, z + 3, 1, 9);
      } else if (kind === 1) {   // travellers camped by the road
        const y = height(x, z), c = choose([0x2a221c, 0x5a4434, 0x8a3a28]);
        for (const s of [-1, 1]) add('cloth', cube(2.9, 0.08, 4).rotateZ(-0.62 * s), x + 1.18 * s, y + 0.86, z, c);
        for (const s of [-2, 2]) add('wood', rod(0.06, 0.07, 1.8), x, y + 0.9, z + s, 0x5a3a1c);
        add('cloth', cube(4, 0.05, 4.4), x, y + 0.03, z, 0x8a5a3a);
        solid(x, z, 4.4, 4, y + 1.6);
        const fx = x + 5, fz = z + 1;
        if (openAt(fx, fz)) { fire(fx, fz); stander(fx + 1.5, fz, -Math.PI / 2, choose(['pilgrim', 'merchant']), undefined, undefined, true); stander(fx - 0.2, fz - 1.6, 0, choose(['townsman', 'woman']), undefined, undefined, true); }
        if (openAt(x - 5, z)) herd('donkey', x - 5, z, 2, 3);
        for (let k = 0; k < 4; k++) { const px = x + rnd(-4, 4), pz = z + rnd(3.5, 6); if (openAt(px, pz)) thing[choose(['sacks', 'jars', 'crate'])](px, height(px, pz), pz); }
      } else if (kind === 2) {
        if (arid(x, z)) herd('gazelle', x - dz * side * 40, z + dx * side * 40, 7, 16);
        else {   // a field being worked
          const y = height(x, z);
          for (let row = -3; row <= 3; row++) for (let k = -3; k <= 3; k++) {
            const px = x + row * 1.5, pz = z + k * 1.3 + rnd(-0.2, 0.2);
            if (openAt(px, pz)) add('grass', new THREE.ConeGeometry(0.22, rnd(0.45, 0.75), 5), px, height(px, pz) + 0.3, pz, choose([0xb8a040, 0xc8ac48, 0x8a9a38]));
          }
          stander(x + 9.5, z + 2, -Math.PI / 2, 'townsman', undefined, undefined, true); stander(x + 9.5, z - 3, -Math.PI / 2, 'woman', undefined, undefined, true);
          thing.basket(x + 9, y, z, 0xc8ac48);
        }
      } else {   // a wayside well
        const y = height(x, z);
        add('stone', new THREE.CylinderGeometry(1.1, 1.2, 0.8, 12, 1, true), x, y + 0.4, z, 0xc9ab74);
        add('stone', new THREE.TorusGeometry(1.1, 0.14, 6, 14).rotateX(Math.PI / 2), x, y + 0.8, z, 0xd8c49a);
        add('plain', new THREE.CircleGeometry(1.05, 14).rotateX(-Math.PI / 2), x, y + 0.35, z, 0x23404a);
        for (const s of [-1, 1]) add('wood', rod(0.08, 0.09, 2.2), x + s * 1.15, y + 1.1, z, 0x6a4a28);
        add('wood', cube(2.6, 0.14, 0.14), x, y + 2.2, z, 0x6a4a28);
        solid(x, z, 2.4, 2.4, y + 0.9);
        stander(x, z + 2, Math.PI, 'woman', undefined, undefined, true);
        thing.jars(x + 1.8, height(x + 1.8, z), z);
        herd(rnd() < 0.5 ? 'goat' : 'donkey', x + 6, z, 3, 6);
      }
    }
      gone -= len;
    }
  }
  // wild things far from any road, and the carrion birds over the deserts
  for (const [x, z] of [[-700, 1400], [500, 1900], [-2900, 2300], [-2200, 1900], [900, 500], [-1200, 500], [-4700, 2400], [1500, -300]]) herd('gazelle', x, z, 6, 20);
  for (const [x, z] of [[600, 1300], [-2450, 2900], [-800, 1700], [-4300, 2600], [1200, 400]]) birds(x, z, 5, 45, 60, 0x3a2c22, 2.2);
  finishGeometry();

  /* ---------- every frame ---------- */
  let clock = 0;
  function update(dt, hero) {
    clock += dt;
    const near = (x, z, r) => Math.abs(x - hero.x) < r && Math.abs(z - hero.z) < r;
    for (const h of herds) {
      const on = near(h.x, h.z, HD ? 150 : 110);
      h.body.visible = h.legs.visible = on;
      if (on) moveHerd(h, dt, hero);
    }
    for (const f of flocks) {
      const on = near(f.x, f.z, 330);
      f.body.visible = f.wing.visible = on;
      if (on) moveBirds(f, dt, clock);
    }
    for (const f of fires) {
      const on = near(f.x, f.z, 160);
      f.tongues.visible = f.smoke.visible = on;
      if (on) burn(f, clock);
    }
    for (const s of fleet) {
      const on = near(s.x, s.z, 600 + Math.max(s.rx, s.rz));
      s.ship.visible = on;
      if (on) cruise(s, dt);
    }
  }

  return { update, herds, flocks, fires, fleet };
})();
