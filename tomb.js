'use strict';
/* A tomb nobody has found, under the Great Pyramid. One stone on its north face gives way. Inside are a
   low passage, a burial chamber and a hoard you can carry off once. */
(() => {
  const GOLD = 1500, DOOR = [-4271, 2666];   // the stone, on the north face of the Great Pyramid
  const taken = () => !!Quests.store.tomb;
  let hoard = null, lidGold = null;

  // the loose stone: a shade darker than its neighbours, with a scratched eye on it
  const g0 = height(DOOR[0], DOOR[1] - 1);
  const face = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 0.12), new THREE.MeshStandardMaterial({ color: linear(0x9c8358), roughness: 1, map: TEX.ashlar }));
  face.position.set(DOOR[0], g0 + 0.95, DOOR[1] - 0.04);
  scene.add(face);
  const mark = new THREE.MeshBasicMaterial({ color: linear(0x3a2c18) });
  for (const [w, h, dx, dy, tilt] of [[0.34, 0.03, 0, 0.09, 0], [0.34, 0.03, 0, -0.01, 0.16], [0.08, 0.08, 0, 0.045, 0.78], [0.2, 0.03, 0.1, -0.12, -0.9]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), mark);
    s.position.set(DOOR[0] + dx, g0 + 1.2 + dy, DOOR[1] - 0.11);
    s.rotation.z = tilt;
    scene.add(s);
  }

  /* ---------- the inside: torchlight is painted straight onto the stone ---------- */
  const TORCHES = [[-1.45, 2.3, 8], [1.45, 2.3, 2.5], [-1.45, 2.3, -0.5], [-5.6, 2.6, -5], [5.6, 2.6, -5], [-3, 2.6, -11.5], [3, 2.6, -11.5]];
  function glow(x, y, z) {
    let lit = 0;
    for (const [tx, ty, tz] of TORCHES) lit += 1 / (1 + 0.3 * ((x - tx) ** 2 + (y - ty) ** 2 + (z - tz) ** 2));
    return lit;
  }
  function painter(parent, map) {
    const pos = [], col = [], uv = [];
    return {
      add(geo, color, x, y, z, shine = 0, ry = 0) {
        const g = geo.index ? geo.toNonIndexed() : geo;
        if (ry) g.rotateY(ry);
        g.translate(x, y, z);
        g.computeVertexNormals();
        const p = g.attributes.position, n = g.attributes.normal, c = linear(color);
        for (let i = 0; i < p.count; i++) {
          const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
          // metal catches the flame in flecks, so a heap of coins glitters
          const fleck = shine ? Math.abs(Math.sin(px * 91 + py * 57 + pz * 73)) * shine : 0;
          const k = 0.035 + glow(px + nx * 0.4, py + ny * 0.4, pz + nz * 0.4) * 0.9 + fleck;
          pos.push(px, py, pz);
          col.push(c.r * k, c.g * k * 0.86, c.b * k * 0.66);
          if (Math.abs(ny) > 0.7) uv.push(px / 2.4, pz / 2.4);
          else uv.push((Math.abs(nx) > Math.abs(nz) ? pz : px) / 2.4, py / 2.4);
        }
      },
      finish() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, map: map || null, fog: false }));
        parent.add(m);
        return m;
      },
    };
  }
  const slab = (w, h, d) => new THREE.BoxGeometry(w, h, d, Math.ceil(w / 0.7), Math.ceil(h / 0.7), Math.ceil(d / 0.7));

  function build(k, room) {
    const stone = painter(room, TEX.ashlar), things = painter(room), riches = new THREE.Group();
    room.add(riches);
    const gold = painter(riches);
    const wall = (w, h, d, x, y, z) => { stone.add(slab(w, h, d), 0xc9a977, x, y, z); k.stop(x, z, w, d, h + y); };
    stone.add(slab(3.6, 0.2, 14), 0xa88a5e, 0, -0.1, 5);          // passage floor and roof
    stone.add(slab(3.6, 0.2, 14), 0x8a7350, 0, 3.5, 5);
    stone.add(slab(12.4, 0.2, 10), 0xa88a5e, 0, -0.1, -7);        // chamber floor and roof
    stone.add(slab(12.4, 0.2, 10), 0x6a5a48, 0, 4.3, -7);
    for (const s of [-1, 1]) {
      wall(0.4, 3.6, 14, s * 1.8, 1.8, 5);
      wall(0.4, 4.4, 10, s * 6.2, 2.2, -7);
      wall(4.8, 4.4, 0.4, s * 4, 2.2, -1.85);                     // the shoulders where the passage opens out
    }
    wall(12.8, 4.4, 0.4, 0, 2.2, -12.2);
    wall(4, 3.6, 0.4, 0, 1.8, 12.2);
    stone.add(slab(3.2, 1.1, 0.4), 0xb89664, 0, 3.9, -1.85);
    things.add(slab(1.7, 2.6, 0.1), 0x3a2a18, 0, 1.3, 11.96);     // the stone you came in by

    // painted columns of signs down the chamber walls
    const INK = [0x2f6a72, 0x9a3a24, 0x2c4a7a, 0xc9992c];
    let n = 0;
    for (const [x, z, turn, wide] of [[-5.97, -7, 1, 8.4], [5.97, -7, 1, 8.4], [0, -11.97, 0, 10]]) {
      for (let a = -wide / 2; a <= wide / 2; a += 0.55) {
        for (let y = 1.1; y < 3.3; y += 0.36) {
          const c = INK[(n += 7) % 4], w = 0.1 + (n % 5) * 0.035, h = 0.08 + (n % 3) * 0.06;
          if (n % 11 === 0) continue;
          things.add(new THREE.BoxGeometry(turn ? 0.02 : w, h, turn ? w : 0.02), c, x + (turn ? 0 : a), y, z + (turn ? a : 0));
        }
        things.add(new THREE.BoxGeometry(turn ? 0.02 : 0.04, 2.6, turn ? 0.04 : 0.02), 0x6a5230, x + (turn ? 0 : a + 0.27), 2.1, z + (turn ? a + 0.27 : 0));
      }
    }
    // the stone coffin, its lid slid aside, and the king's gilded face
    things.add(slab(1.5, 0.9, 3), 0x8a6a62, 0, 0.45, -8);
    k.stop(0, -8, 1.5, 3, 1.4);
    things.add(slab(1.5, 0.24, 3), 0x9a7a70, 0.55, 1.02, -8, 0, 0.12);
    gold.add(new THREE.SphereGeometry(0.3, 14, 10).scale(1, 0.55, 1.25), 0xf0c040, -0.3, 0.98, -8.9, 0.5);
    gold.add(slab(0.8, 0.1, 0.5), 0x2c4a8a, -0.3, 0.93, -9.3);
    lidGold = gold;

    // heaps of coin, cups, bars and open chests
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const [hx, hz, r, h] of [[-3.8, -9.8, 1.6, 0.9], [3.6, -9.6, 1.9, 1.15], [-4.6, -4.4, 1.1, 0.55], [4.5, -4.6, 1.2, 0.65], [0, -10.8, 1, 0.5]]) {
      gold.add(new THREE.ConeGeometry(r * 0.9, h * 0.85, 24, 5), 0xc89828, hx, h * 0.42, hz, 0.25);
      for (let i = 0; i < 260 * r; i++) {
        const t = rnd() * 6.283, u = Math.sqrt(rnd()) * r, y = Math.max(0.02, h * (1 - u / r) + rnd() * 0.05);
        const coin = new THREE.CylinderGeometry(0.07, 0.07, 0.018, 7).rotateX(rnd() - 0.5).rotateZ(rnd() - 0.5);
        gold.add(coin, rnd() < 0.85 ? 0xf2c230 : 0xd8d0c0, hx + Math.cos(t) * u, y, hz + Math.sin(t) * u, 0.9);
      }
      k.stop(hx, hz, r * 1.2, r * 1.2, 1);
      for (let i = 0; i < 3; i++) {   // cups and ewers poking out
        const x = hx + (rnd() - 0.5) * r, z = hz + (rnd() - 0.5) * r, y = h * 0.55;
        gold.add(new THREE.CylinderGeometry(0.14, 0.05, 0.22, 10), 0xf0c040, x, y + 0.2, z, 0.6);
        gold.add(new THREE.CylinderGeometry(0.03, 0.09, 0.16, 8), 0xf0c040, x, y + 0.02, z, 0.6);
        gold.add(new THREE.OctahedronGeometry(0.07), [0x3aa0d0, 0xc02838, 0x2ea050][i], x + 0.3, y + 0.1, z + 0.2, 1.2);
      }
    }
    for (const [x, z, a] of [[-2.4, -10.9, 0.3], [2.2, -5, -0.5]]) {
      things.add(slab(1.1, 0.6, 0.7), 0x6a4020, x, 0.3, z, 0, a);
      things.add(slab(1.1, 0.14, 0.7).rotateX(-1.15).translate(0, 0.3, -0.45), 0x5a3418, x, 0.55, z, 0, a);
      for (const s of [-0.42, 0.42]) things.add(new THREE.BoxGeometry(0.08, 0.64, 0.74), 0x8a7a50, x + Math.cos(a) * s, 0.3, z - Math.sin(a) * s, 0, a);
      for (let i = 0; i < 40; i++) gold.add(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 8), 0xf2c230, x + (rnd() - 0.5) * 0.8, 0.62 + rnd() * 0.08, z + (rnd() - 0.5) * 0.45, 0.9);
      k.stop(x, z, 1.1, 0.8, 0.9);
    }
    for (const [x, z] of [[-1.3, 6], [1.3, -0.4], [-5.5, -11.2], [5.5, -11.3], [5.4, -2.8], [-5.4, -2.9]]) {   // jars
      things.add(new THREE.LatheGeometry([[0, 0], [0.2, 0.02], [0.3, 0.32], [0.22, 0.62], [0.12, 0.72], [0.17, 0.8]].map(p => new THREE.Vector2(...p)), 14), 0xb0643a, x, 0, z);
      k.stop(x, z, 0.5, 0.5, 0.8);
    }
    // old bones in the passage, to show you are not the first to try
    things.add(new THREE.SphereGeometry(0.16, 10, 8), 0xe8dcc0, 1.25, 0.14, 4.4);
    for (let i = 0; i < 7; i++) things.add(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6).rotateZ(Math.PI / 2), 0xd8ccb0, 1.1 + (i % 3) * 0.12, 0.04, 4.7 + i * 0.11, 0, i * 1.3);

    const flame = new THREE.MeshBasicMaterial({ color: 0xffb040, fog: false });
    TORCHES.forEach(([x, y, z], i) => {
      things.add(new THREE.CylinderGeometry(0.045, 0.03, 0.5, 8), 0x5a3a1c, x, y - 0.3, z);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 8), flame);
      f.position.set(x, y + 0.08, z);
      f.onBeforeRender = () => { const t = performance.now() / 90 + i * 2.1; f.scale.set(1 + Math.sin(t * 1.7) * 0.12, 1 + Math.sin(t) * 0.2 + Math.sin(t * 2.6) * 0.1, 1); f.updateMatrixWorld(); };
      room.add(f);
    });

    stone.finish();
    things.finish();
    gold.finish();
    hoard = riches;
    hoard.visible = !taken();
  }

  function loot() {
    if (taken()) return;
    Quests.store.tomb = true;
    Quests.earn(GOLD);
    if (hoard) hoard.visible = false;
    Sound.fanfare();
    Quests.show('The king’s hoard', `You fill your belt and your saddlebags until you can carry no more. The gold is worth ${GOLD} silver.\n\nYou leave the old king his coffin.`, [['Close']]);
  }

  const i = Interiors.places.length;
  Interiors.places.push({
    id: 'hoard', name: 'The hidden tomb', hidden: true, label: 'F: push the loose stone',
    at: [[DOOR[0], DOOR[1] - 1.1, Math.PI]], size: [6, 12], origin: [130000 + i * 90, 130000], build,
    about: 'The stone swings on a pin. Beyond it the air is four thousand years old, and somebody has left torches burning. Or has something?',
    clamp(want, ox, oz) {   // the camera follows the shape of the place
      want.z = Math.min(11.7, Math.max(-11.7, want.z - oz)) + oz;
      const half = want.z - oz > -1.7 ? 1.35 : 5.7;
      want.x = Math.min(half, Math.max(-half, want.x - ox)) + ox;
      want.y = Math.min(want.y, want.z - oz > -1.7 ? 3.1 : 3.9);
    },
    spots: (ox, oz) => taken() ? [] : [{ x: ox, z: oz - 8, r: 3.6, label: 'F: take the gold', act: loot }],
  });
})();
