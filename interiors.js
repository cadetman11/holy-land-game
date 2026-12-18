'use strict';
/* Inside the landmarks, as they stood about 1170. Each hall is built the first time you step in,
   away from the map, the way the rooms of your houses are. */
const Interiors = (() => {
  let inside = null;
  const built = {};
  const STONEWALL = { map: 'flag' }, PLASTER = { map: 'plaster' }, WOODEN = { map: 'wood' }, WOVEN = { map: 'cloth', rough: 1 };
  const GOLD = { metal: 0.85, rough: 0.35 }, LIT = { glow: 0xffa838 };

  /* ---------- what rooms are made of ---------- */
  function kit(room, ox, oz) {
    const put = (geo, color, x, y, z, o) => { const m = mesh(geo, color, room, x, y, z, o); m.castShadow = false; return m; };
    const stop = (x, z, w, d, h, a = 0) => solid(ox + x, oz + z, w, d, h, a);
    const k = {
      put, stop,
      wall(w, h, d, x, y, z, color, o, blocks, a = 0) { const m = put(box(w, h, d), color, x, y, z, o); m.rotation.y = a; if (blocks) stop(x, z, w, d, h, a); return m; },
      column(x, z, h, color = 0xe8dcc0, r = 0.28) {
        put(cyl(r, r * 1.12, h, 14), color, x, h / 2, z, { rough: 0.35 });
        put(box(r * 3.2, 0.3, r * 3.2), 0xd8c49a, x, 0.15, z);
        put(cyl(r * 1.9, r, 0.45, 8), 0xc9a45c, x, h - 0.2, z, GOLD);
        stop(x, z, r * 2.4, r * 2.4, h);
      },
      // an arch from one column to the next, banded light and dark
      arch(x1, z1, x2, z2, y) {
        const span = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(z1 - z2, x2 - x1);
        for (let i = 0; i < 9; i++) put(new THREE.TorusGeometry(span / 2, 0.19, 6, 3, Math.PI / 9).rotateZ(i * Math.PI / 9), i % 2 ? 0x5a4a42 : 0xf0e4c8, (x1 + x2) / 2, y, (z1 + z2) / 2).rotation.y = a;
      },
      lamp(x, y, z, chain = 2) {
        put(cyl(0.012, 0.012, chain, 6), 0x6a5a30, x, y + chain / 2, z, STEEL);
        put(cyl(0.17, 0.07, 0.15, 12), 0xc9a45c, x, y, z, STEEL);
        put(ball(0.07, 8), 0xffc860, x, y + 0.1, z, LIT);
      },
      candles(x, z, y = 0) {
        if (!y) { put(cyl(0.04, 0.16, 1.1, 8), 0x8a6a30, x, 0.55, z, STEEL); stop(x, z, 0.35, 0.35, 1.2); }
        for (const dx of [-0.14, 0, 0.14]) {
          put(cyl(0.025, 0.025, 0.3, 6), 0xf0e8d0, x + dx, (y || 1.1) + 0.15, z);
          put(new THREE.ConeGeometry(0.03, 0.1, 6), 0xffc050, x + dx, (y || 1.1) + 0.35, z, LIT);
        }
      },
      cross(x, y, z, s = 1, color = 0xd8b050) {
        put(box(0.09 * s, 0.8 * s, 0.09 * s), color, x, y + 0.4 * s, z, GOLD);
        put(box(0.46 * s, 0.09 * s, 0.09 * s), color, x, y + 0.57 * s, z, GOLD);
      },
      banner(x, y, z, a, field, mark, device) {
        const g = new THREE.Group();
        g.position.set(x, y, z); g.rotation.y = a;
        mesh(cyl(0.03, 0.03, 1.3, 8), 0x6a4424, g, 0, 0.95, 0, WOODEN).rotation.z = Math.PI / 2;
        mesh(box(1.1, 1.8, 0.03), field, g, 0, 0, 0, WOVEN);
        if (device === 'cross') { mesh(box(0.2, 1.1, 0.045), mark, g, 0, 0, 0, WOVEN); mesh(box(0.75, 0.2, 0.045), mark, g, 0, 0.2, 0, WOVEN); }
        else mesh(box(1.1, 0.75, 0.045), mark, g, 0, 0.52, 0, WOVEN);
        room.add(g);
      },
      window(x, y, z, a, color = 0x9ec4e0) {
        const g = new THREE.Group();
        g.position.set(x, y, z); g.rotation.y = a;
        mesh(box(0.8, 1.4, 0.05), color, g, 0, 0, 0, { glow: 0x486888 });
        mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 14, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), color, g, 0, 0.7, 0, { glow: 0x486888 });
        mesh(box(0.07, 1.8, 0.09), 0x5a4a3a, g, 0, 0.2, 0);
        mesh(box(1, 0.12, 0.18), 0xcdb78a, g, 0, -0.76, 0);
        room.add(g);
      },
      furnish(kind, x, z, r = 0, blocks = true) {
        const g = makeFurnishing(kind);
        g.position.set(x, 0, z); g.rotation.y = r;
        room.add(g);
        if (blocks) { const s = FURNITURE[kind].size, turned = Math.abs(Math.sin(r)) > 0.7; stop(x, z, s[turned ? 1 : 0] * 0.85, s[turned ? 0 : 1] * 0.85, 1); }
      },
      weapon(kind, x, y, z) {
        const g = new THREE.Group();
        buildWeapon(g, { weapon: kind });
        g.rotation.x = -Math.PI / 2; g.position.set(x, y, z);
        room.add(g);
      },
      person(role, faith, x, z, facing) {
        const p = makePerson(role, faith);
        p.root.position.set(x, 0, z); p.root.rotation.y = facing;
        room.add(p.root);
        stop(x, z, 0.5, 0.5, 1.7);
      },
      // a plain hall: floor, four walls, roof beams and the door you came by
      hall(hw, hd, H, floor, wallColor, o = STONEWALL) {
        k.wall(hw * 2 + 0.8, 0.2, hd * 2 + 0.8, 0, -0.1, 0, floor, STONEWALL);
        k.wall(hw * 2 + 0.8, H, 0.4, 0, H / 2, -hd - 0.2, wallColor, o, true);
        k.wall(hw * 2 + 0.8, H, 0.4, 0, H / 2, hd + 0.2, wallColor, o, true);
        for (const s of [-1, 1]) k.wall(0.4, H, hd * 2, s * (hw + 0.2), H / 2, 0, wallColor, o, true);
        k.wall(hw * 2 + 0.8, 0.2, hd * 2 + 0.8, 0, H + 0.1, 0, 0x8a6a44, WOODEN);
        for (let z = -hd + 1.5; z < hd; z += 2.6) k.wall(hw * 2, 0.3, 0.26, 0, H - 0.15, z, 0x5a3a1c, WOODEN);
        k.doorway(0, hd - 0.04, 0);
      },
      doorway(x, z, a) {
        k.wall(1.8, 2.9, 0.12, x, 1.45, z, 0x6a4020, WOODEN, false, a);
        k.wall(2.2, 0.24, 0.18, x, 3, z, 0xcdb78a, undefined, false, a);
      },
    };
    return k;
  }

  /* ---------- the places ---------- */
  // at: where to stand outside (and which way you face coming out). size: [half width, half depth] or a radius
  const PLACES = [
    { id: 'dome', name: 'Dome of the Rock', at: [[34.4, -4, -Math.PI / 2], [50, 11.7, 0]], round: 12.4, door: 11.4,
      about: 'The Franks call it the Templum Domini, the Temple of the Lord. Canons sing at an altar set on the Rock, behind an iron screen. Caliph Abd al-Malik raised the dome nearly five hundred years ago, and his mosaics still shine. Muslims and Jews hold this rock holy too.',
      build(k, room) {
        const A = 13;
        k.wall(30, 0.2, 30, 0, -0.1, 0, 0xc8b48c, STONEWALL);
        for (let i = 0; i < 8; i++) {   // the eight walls
          const a = i * Math.PI / 4, s = Math.sin(a), c = Math.cos(a), at = (side, out) => [s * out + c * side, c * out - s * side];
          k.wall(11.2, 7.4, 0.4, s * (A + 0.2), 3.7, c * (A + 0.2), 0xdfcfa8, STONEWALL, true, a);
          k.wall(10.8, 1.5, 0.06, s * (A - 0.04), 5, c * (A - 0.04), 0x2a6a68, { map: 'tile' }, false, a);
          k.wall(10.8, 0.16, 0.1, s * (A - 0.06), 5.9, c * (A - 0.06), 0xd8b050, GOLD, false, a);
          for (const side of [-2.8, 2.8]) { const [x, z] = at(side, A - 0.08); k.window(x, 3, z, a + Math.PI, i % 2 ? 0x6ac4a0 : 0x6a9ae0); }
        }
        k.doorway(0, A - 0.06, 0);
        // the outer ring of columns, then the inner one round the Rock
        const spot = (i, n, r) => [Math.sin(i / n * Math.PI * 2 + Math.PI / n) * r, Math.cos(i / n * Math.PI * 2 + Math.PI / n) * r];
        for (const [n, r, h] of [[16, 9.6, 4.2], [12, 6.2, 5]]) {
          for (let i = 0; i < n; i++) {
            const [x, z] = spot(i, n, r), [x2, z2] = spot(i + 1, n, r);
            k.column(x, z, h, i % 3 ? 0xd8cbb0 : 0x8a6a62, n === 12 ? 0.36 : 0.28);
            k.arch(x, z, x2, z2, h);
          }
        }
        for (let i = 0; i < 12; i++) {   // the iron screen the Franks set between the columns
          const [x, z] = spot(i, 12, 6.2), [x2, z2] = spot(i + 1, 12, 6.2), a = Math.atan2(z - z2, x2 - x), len = Math.hypot(x2 - x, z2 - z);
          for (const y of [0.5, 2.1]) k.wall(len, 0.07, 0.07, (x + x2) / 2, y, (z + z2) / 2, 0x3a3a40, STEEL, false, a);
          for (let j = 1; j < 11; j++) {
            const bx = x + (x2 - x) * j / 11, bz = z + (z2 - z) * j / 11;
            k.put(cyl(0.022, 0.022, 2.2, 6), 0x3a3a40, bx, 1.1, bz, STEEL);
            k.put(new THREE.ConeGeometry(0.06, 0.18, 6), 0xc9a45c, bx, 2.3, bz, GOLD);
          }
          k.stop((x + x2) / 2, (z + z2) / 2, len, 0.2, 2.3, a);
        }
        // the Rock itself, rough and bare
        const rock = new THREE.IcosahedronGeometry(3, 2), p = rock.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.16 * Math.sin(x * 2.3 + z) * Math.cos(z * 1.7 - y * 2);
          p.setXYZ(i, x * n * 1.15, y * n * 0.34, z * n * 1.4);
        }
        rock.computeVertexNormals();
        k.put(rock, 0xa89272, 0, 0.4, 0, { map: 'flag', rough: 1 }).rotation.y = 0.3;
        k.wall(1.8, 0.95, 0.9, 0, 1.85, -1.4, 0xf2ead8, STONEWALL);
        k.wall(1.86, 0.45, 0.96, 0, 2.15, -1.4, 0x8a2a2a, WOVEN);
        k.cross(0, 2.37, -1.4, 1.1);
        for (const x of [-0.6, 0.6]) k.candles(x, -1.4, 2.37);
        // the drum and the golden dome overhead
        const ceiling = k.put(new THREE.RingGeometry(6.2, 15, 24).rotateX(Math.PI / 2), 0x7a5a34, 0, 7.4, 0, { side: THREE.DoubleSide, map: 'wood' });
        ceiling.receiveShadow = false;
        k.put(new THREE.CylinderGeometry(6.2, 6.2, 4, 48, 1, true), 0x2f7a5a, 0, 9.4, 0, { side: THREE.BackSide, map: 'tile' });
        for (const y of [7.45, 11.4]) k.put(new THREE.TorusGeometry(6.15, 0.16, 8, 64).rotateX(Math.PI / 2), 0xd8b050, 0, y, 0, GOLD);
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; k.window(Math.sin(a) * 6.08, 9.4, Math.cos(a) * 6.08, a + Math.PI, 0xf0c860); }
        k.put(domeGeo(6.2, 48), 0xc89a30, 0, 11.4, 0, { side: THREE.BackSide, metal: 0.55, rough: 0.45, glow: 0x3a2408 });
        for (let i = 0; i < 16; i++) k.put(new THREE.TorusGeometry(6.1, 0.07, 6, 24, Math.PI / 2), 0x8a2a22, 0, 11.4, 0).rotation.y = i / 16 * Math.PI * 2;
        for (const [r, y] of [[4.6, 15.5], [2.2, 17.2]]) k.put(new THREE.TorusGeometry(r, 0.1, 6, 48).rotateX(Math.PI / 2), 0x1f5a52, 0, y, 0);
        for (let i = 0; i < 8; i++) { const [x, z] = spot(i, 8, 8); k.lamp(x, 4, z, 3.4); }
        k.person('scholar', 'christian', -2.4, -7.6, 0.3);
        k.person('pilgrim', 'christian', 4.6, 6.6, Math.PI * 1.2);
      } },

    { id: 'aqsa', name: 'Al-Aqsa, the Temple of Solomon', at: [[48.5, 27.6, Math.PI]], size: [11, 16],
      about: 'The Templars took their name from this hall. The knights keep it as their headquarters, with stores and stables beneath. At the far end the old prayer niche of the mosque is still to be seen.',
      build(k) {
        k.hall(11, 16, 8, 0xc4ac82, 0xe0cea6);
        for (const x of [-7.2, -3.4, 3.4, 7.2]) for (let z = -11; z <= 9; z += 4) {
          k.column(x, z, 5, 0xd8cbb0);
          if (z < 9) k.arch(x, z, x, z + 4, 5);
        }
        k.wall(2.6, 0.02, 24, 0, 0.012, -1, 0x7a2a22, WOVEN);
        // the niche in the south wall
        k.wall(3.2, 3.8, 0.12, 0, 1.9, -15.95, 0x1f4a6a, { map: 'tile' });
        k.put(new THREE.TorusGeometry(1.6, 0.22, 8, 20, Math.PI), 0xd8b050, 0, 3.8, -15.85, GOLD);
        for (const x of [-1.6, 1.6]) k.column(x, -15.5, 3.9, 0x8a6a62, 0.18);
        for (const x of [-7.5, 7.5]) for (const z of [-12, -4, 4]) k.window(x > 0 ? 10.95 : -10.95, 4.6, z, x > 0 ? -Math.PI / 2 : Math.PI / 2);
        for (const x of [-10.9, 10.9]) for (const z of [-8, 0, 8]) k.banner(x, 3.4, z, x > 0 ? -Math.PI / 2 : Math.PI / 2, 0xf2ead8, 0x1a1a1e);
        for (let i = 0; i < 5; i++) k.weapon(i % 2 ? 'spear' : 'sword', -10.7, 1.4, 10 + i * 0.7);
        k.furnish('table', 8.8, 11.5, Math.PI / 2); k.furnish('jars', 9.6, 14.6, Math.PI);
        for (const z of [-9, -1, 7]) k.lamp(0, 4.6, z, 3.3);
        k.person('templar', 'christian', -2, -12, 0.2); k.person('templar', 'christian', 2.2, -12.4, -0.3); k.person('templar', 'christian', 8.4, 9.6, 0.2);
      } },

    { id: 'sepulchre', name: 'Church of the Holy Sepulchre', at: [[-34.8, -11.2, 0]], round: 12, door: 11,
      about: 'The round church stands over the tomb where Christians believe Jesus was laid and rose. Pilgrims from every Christian land wait their turn to stoop into the little shrine at its centre. The Franks consecrated the rebuilt church in 1149.',
      build(k) {
        k.wall(28, 0.2, 28, 0, -0.1, 0, 0xc8b898, STONEWALL);
        for (let i = 0; i < 16; i++) {
          const a = i / 16 * Math.PI * 2;
          k.wall(5.1, 9, 0.4, Math.sin(a) * 12.4, 4.5, Math.cos(a) * 12.4, 0xd8c49c, STONEWALL, true, a);
          if (i % 2) k.window(Math.sin(a) * 12.15, 6, Math.cos(a) * 12.15, a + Math.PI);
        }
        k.doorway(0, 12.1, 0);
        const spot = i => [Math.sin((i + 0.5) / 12 * Math.PI * 2) * 7.4, Math.cos((i + 0.5) / 12 * Math.PI * 2) * 7.4];
        for (let i = 0; i < 12; i++) { const [x, z] = spot(i); k.column(x, z, 6, 0xc8b0a0, 0.4); k.arch(x, z, ...spot(i + 1), 6); k.lamp(x * 0.55, 4.2, z * 0.55, 4); }
        // the shrine over the tomb
        k.wall(3, 2.8, 4, 0, 1.4, -0.6, 0xf2ece0, { map: 'flag', rough: 0.3 }, true);
        k.wall(3.3, 0.24, 4.3, 0, 2.9, -0.6, 0xe0d0a8);
        k.put(cyl(1.1, 1.1, 0.8, 8), 0xf2ece0, 0, 3.4, -1);
        k.put(domeGeo(1.15, 24), 0xb8c0c8, 0, 3.8, -1, GOLD);
        k.cross(0, 4.9, -1);
        k.wall(1, 1.5, 0.06, 0, 0.75, 1.43, 0x1a100a);
        k.put(new THREE.TorusGeometry(0.55, 0.11, 8, 16, Math.PI), 0xd8b050, 0, 1.5, 1.44, GOLD);
        for (const x of [-1.2, 1.2]) { for (const z of [1.7, -2.9]) k.column(x, z, 2.7, 0x8a5a52, 0.12); k.candles(x * 1.5, 2.2); }
        k.put(new THREE.CylinderGeometry(7.6, 12.4, 3.4, 48, 1, true), 0xb89a70, 0, 10.7, 0, { side: THREE.BackSide, map: 'plaster' });
        k.put(new THREE.RingGeometry(3.2, 7.6, 48).rotateX(Math.PI / 2), 0x6a4a2a, 0, 12.4, 0, { map: 'wood', side: THREE.DoubleSide });
        k.put(new THREE.CircleGeometry(3.2, 48).rotateX(Math.PI / 2), 0x9ac8f0, 0, 12.45, 0, { glow: 0x7aa8d8, side: THREE.DoubleSide });
        k.person('pilgrim', 'christian', -1.6, 4, 2.8); k.person('pilgrim', 'christian', 0.2, 5.2, Math.PI); k.person('woman', 'christian', 1.8, 4.2, 3.5);
        k.person('scholar', 'christian', -4.2, -0.5, 1.4);
      } },

    { id: 'nativity', name: 'Church of the Nativity', at: [[-40, 374.6, 0], [-40, 349.4, Math.PI]], size: [10, 15],
      about: 'Pilgrims come to Bethlehem to kneel where Christians believe Jesus was born. The church is more than six hundred years old, and the Greek emperor and the Frankish king have lately paid to line its walls with gold mosaic.',
      build(k) {
        k.hall(10, 15, 8, 0xd0bc94, 0xe0cca0);
        for (const x of [-6.8, -3.6, 3.6, 6.8]) for (let z = -8; z <= 10; z += 3) k.column(x, z, 4.8, 0xc08a78, 0.26);
        for (const x of [-3.6, 3.6]) k.wall(0.4, 1.6, 18.6, x, 5.6, 1, 0xc8a040, { map: 'tile', metal: 0.4 });
        for (const s of [-1, 1]) {
          k.wall(0.06, 1.8, 26, s * 9.96, 5.4, 0, 0xc8a040, { map: 'tile', metal: 0.5 });
          for (let z = -10; z <= 10; z += 5) k.window(s * 9.9, 3, z, -s * Math.PI / 2);
        }
        k.wall(10, 0.3, 4, 0, 0.15, -12.8, 0xe8dcc0, STONEWALL);
        k.wall(2, 1, 0.9, 0, 0.8, -13.4, 0xf2ead8, STONEWALL, true);
        k.cross(0, 1.3, -13.4, 1.4);
        for (const x of [-1.6, 1.6]) k.candles(x, -12.6);
        // the silver star
        for (let i = 0; i < 7; i++) k.put(box(0.12, 0.02, 1.1), 0xd8dce4, 0, 0.33, -11.6, STEEL).rotation.y = i * Math.PI / 7;
        for (const z of [-11.6, -5, 1, 7]) k.lamp(0, 4.4, z, 3.4);
        k.person('scholar', 'christian', 2.4, -10.2, -0.5); k.person('pilgrim', 'christian', -1.2, -9.6, Math.PI); k.person('woman', 'christian', 0.8, -9, Math.PI);
      } },

    { id: 'tomb', name: 'Tomb of the Virgin', at: [[110, -52.2, 0]], size: [5, 10],
      about: 'A church cut down into the floor of the valley, kept by monks of the Latin abbey. It holds the tomb where, by old Christian tradition, Mary was laid. Muslims honour her too.',
      build(k) {
        k.hall(5, 10, 5.4, 0x9a8868, 0xb49a70);
        for (let z = -6; z <= 6; z += 4) for (const x of [-4.4, 4.4]) { k.column(x, z, 3.6, 0xb8a888, 0.22); k.lamp(x * 0.6, 3, z, 2.2); }
        for (let i = 0; i < 4; i++) k.wall(10, 0.05 + i * 0.03, 0.5, 0, 0.02 + i * 0.015, 7 - i * 0.9, 0xc8b490, STONEWALL);
        k.wall(2.6, 0.9, 1.3, 0, 0.45, -7.4, 0xe8e0cc, STONEWALL, true);
        k.wall(2.7, 0.12, 1.4, 0, 0.96, -7.4, 0x2a4a7a, WOVEN);
        for (const x of [-1.6, 1.6]) for (const z of [-6.6, -8.2]) k.column(x, z, 2.6, 0x8a6a62, 0.13);
        k.wall(3.6, 0.2, 2.2, 0, 2.7, -7.4, 0xd8c8a0, STONEWALL);
        k.put(domeGeo(1.1, 20), 0xc89a30, 0, 2.8, -7.4, GOLD);
        for (const x of [-2.4, 2.4]) k.candles(x, -6.4);
        k.person('scholar', 'christian', -2.6, -8, 0.8);
      } },

    { id: 'citadel', name: 'Tower of David', at: [[-71, 18.6, Math.PI]], size: [9, 8],
      about: 'The citadel by the western gate, with stones at its foot laid in Herod’s day. The king’s garrison keeps its arms here, and the watch changes on the stair.',
      build(k) {
        k.hall(9, 8, 6, 0xa89470, 0xc8ac7c);
        for (const x of [-3.4, 3.4]) for (const z of [-3, 3]) k.column(x, z, 6, 0xc0a878, 0.45);
        for (const x of [-1.3, 0, 1.3]) k.furnish('table', x, -1.5);
        for (const x of [-1.2, 1.2]) { k.furnish('stool', x, -0.5, 0, false); k.furnish('stool', x, -2.5, 0, false); }
        for (let i = 0; i < 8; i++) k.weapon(['sword', 'spear', 'mace', 'axe'][i % 4], -8.7, 1.5, -5 + i * 0.75);
        k.furnish('jars', 7.6, -6.8); k.furnish('jars', 8.2, -5.4, -Math.PI / 2); k.furnish('brazier', 5.5, -5.5);
        for (let i = 0; i < 6; i++) k.wall(1.8, 0.4 * (i + 1), 0.7, 7.8, 0.2 * (i + 1), 1 + i * 0.7, 0xb8a078, STONEWALL, true);
        for (const x of [-4.5, 4.5]) k.banner(x, 3.8, -7.9, 0, 0xf2ead8, 0xd8a830, 'cross');
        for (const x of [-5, 5]) k.window(x, 4.2, 7.9, Math.PI);
        for (const x of [-4, 4]) k.lamp(x, 3.6, 0, 2.2);
        k.person('templar', 'christian', -6, -5.6, 0.7); k.person('templar', 'christian', 3, 5.4, Math.PI + 0.4);
      } },

    { id: 'belmont', name: 'Belmont Castle', at: [[-400, -233.8, 0]], size: [10, 12],
      about: 'The great hall of a fortress of the Knights of the Hospital, who guard the western road and care for sick pilgrims. There is always a fire, and a place at the long table for a traveller.',
      build(k) {
        k.hall(10, 12, 6.5, 0x9a8a6c, 0xb8a684);
        for (const x of [-4, 4]) for (let z = -5; z <= 4.5; z += 1.3) k.furnish('table', x, z, Math.PI / 2);
        for (const x of [-5, 5]) for (let z = -4.6; z <= 4; z += 1.7) k.furnish('stool', x, z, 0, false);
        k.wall(3.6, 3, 0.9, 0, 1.5, -11.6, 0x7a6a58, STONEWALL, true);
        k.wall(2.2, 1.6, 0.1, 0, 0.8, -11.12, 0x140a06);
        for (let i = 0; i < 9; i++) k.put(new THREE.ConeGeometry(0.17, 0.5 + (i % 3) * 0.22, 7), i % 2 ? 0xff7a20 : 0xffb040, -0.8 + i * 0.2, 0.34, -11, { glow: 0xff6a10 });
        for (const x of [-5.5, -3, 3, 5.5]) k.banner(x, 3.8, -11.9, 0, 0xa82420, 0xf2ead8, 'cross');
        for (const s of [-1, 1]) for (const z of [-7, 0, 7]) k.window(s * 9.9, 4, z, -s * Math.PI / 2);
        for (const z of [-6, 2, 8]) k.lamp(0, 4, z, 2.4);
        k.furnish('shelf', -8, -11.4); k.furnish('jars', 8.4, -10.8);
        k.person('templar', 'christian', -2.6, -9, 0.3); k.person('townsman', 'christian', 6, 7, -2); k.person('pilgrim', 'christian', -6, 3, 1.6);
      } },

    { id: 'monastery', name: 'Desert Monastery', at: [[270, 339.9, 0]], size: [7, 9],
      about: 'Monks have kept the hours in these cliffs for seven hundred years. They copy books, tend a garden, and give water to anyone who climbs the path, of whatever faith.',
      build(k) {
        k.hall(7, 9, 4.8, 0xa89068, 0xd8c294, PLASTER);
        k.wall(1.8, 1, 0.8, 0, 0.5, -7.6, 0xe8dcc0, STONEWALL, true);
        k.cross(0, 1, -7.6, 1.6, 0x7a4c2a);
        for (const x of [-1.5, 1.5]) k.candles(x, -7.2);
        for (let z = -3; z <= 3; z += 2) for (const x of [-2.6, 2.6]) k.wall(2.4, 0.45, 0.4, x, 0.22, z, 0x7a5030, WOODEN, true);
        for (const z of [-4, 0, 4]) { k.furnish('desk', -6, z, Math.PI / 2); k.furnish('shelf', 6.6, z, -Math.PI / 2); }
        for (const s of [-1, 1]) for (const z of [-5, 3]) k.window(s * 6.9, 3, z, -s * Math.PI / 2);
        for (const z of [-4, 4]) k.lamp(0, 3.2, z, 1.5);
        k.person('scholar', 'christian', -5, -4, -Math.PI / 2); k.person('scholar', 'christian', 1.6, -5.6, Math.PI);
      } },
  ];
  PLACES.forEach((p, i) => { p.origin = [130000 + i * 90, 130000]; });

  /* ---------- coming and going ---------- */
  function move(x, z, facing) {
    const p = player.model.root.position;
    p.set(x, height(x, z), z);
    player.model.root.rotation.y = yaw = facing;
    set(player, 'idle');
    camPos.set(x - Math.sin(facing) * 2.5, p.y + 2.8, z - Math.cos(facing) * 2.5);
    camLook.copy(p).setY(p.y + 1.6);
  }
  const depth = p => p.round ? p.door : p.size[1];
  function build(p) {
    const room = new THREE.Group();
    room.position.set(p.origin[0], 0, p.origin[1]);
    scene.add(room);
    p.build(kit(room, ...p.origin), room);
    built[p.id] = room;
  }
  function enter(id, side = 0) {
    const p = PLACES.find(q => q.id === id);
    if (Shop.mounted) Shop.toggle();
    GPS.stop();
    const first = !built[id];
    if (first) build(p);
    inside = p;
    p.side = side;
    mapOpen = 0;
    move(p.origin[0], p.origin[1] + depth(p) - 1.4, Math.PI);
    say(p.name, 2.2);
    if (first) Quests.show(p.name, p.about, [['Look around']]);
  }
  function leave() {
    if (!inside) return;
    const [x, z, facing] = inside.at[inside.side];
    inside = null;
    move(x, z, facing);
  }
  function view(a) {   // the camera keeps within the walls; drag up to look into the vaults
    const p = inside, [ox, oz] = p.origin, fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const want = a.clone().addScaledVector(fwd, -4.6 * zoom).setY(a.y + clamp(3 + tilt * 0.6, 1.6, 5));
    if (p.clamp) p.clamp(want, ox, oz);
    else if (p.round) {
      const d = Math.hypot(want.x - ox, want.z - oz), most = p.round - 0.6;
      if (d > most) { want.x = ox + (want.x - ox) * most / d; want.z = oz + (want.z - oz) * most / d; }
    } else {
      want.x = clamp(want.x, ox - p.size[0] + 0.3, ox + p.size[0] - 0.3);
      want.z = clamp(want.z, oz - p.size[1] + 0.3, oz + p.size[1] - 0.3);
    }
    return { want, look: a.clone().addScaledVector(fwd, 2).setY(a.y + clamp(1.8 - tilt * 2.6, 0.8, 7)) };
  }

  spotSources.push(() => {
    if (!inside) {
      if (Homes.inside || (typeof Boats !== 'undefined' && Boats.cabin)) return [];
      return PLACES.flatMap(p => p.at.map(([x, z, facing], side) => p.label   // a hidden door waits to be tried; the rest you just walk into
        ? { x, z, r: 1.6, label: p.label, act: () => enter(p.id, side) }
        : { x, z, r: p.round ? 3.3 : 2.2, through: facing + Math.PI, act: () => enter(p.id, side) }));
    }
    const [ox, oz] = inside.origin, p = inside;
    return [{ x: ox, z: oz + depth(p) - 0.7, r: 1, through: 0, act: leave }, ...p.spots?.(ox, oz) || []];
  });

  return { places: PLACES, enter, leave, view, get inside() { return inside; } };
})();
