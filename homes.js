'use strict';
/* Houses you can buy, sell and live in: sleep there, furnish the room, keep arms in the chest
   and horses in the yard. */
const FOR_SALE = [   // id, name, where to look for it, size (0 to 2), price
  ['david', 'Cottage off David Street', [-135, 26], 0, 200],
  ['armenian', 'Cottage in the Armenian Quarter', [-138, 68], 0, 180],
  ['smiths', 'House on Smiths Street', [-78, 66], 1, 360],
  ['bezetha', 'House in Bezetha', [8, -134], 1, 400],
  ['north', 'House by the north wall', [-92, -136], 1, 420],
  ['patriarch', "Townhouse near the Patriarch's Street", [-76, -56], 2, 850],
  ['bethany', 'Cottage in Bethany', [330, 40], 0, 160],
  ['bethlehem', 'House in Bethlehem', [-55, 345], 0, 220],
  ['jericho', 'Garden house in Jericho', [430, 112], 1, 380],
  ['einkarem', 'Farmhouse at Ein Karem', [-405, 115], 1, 340],
  ['galilee', 'Stone house by the Northern Inn', [-50, -420], 0, 200],
];
const ROOMS = [[7, 6], [10, 8], [13, 10]];
const FURNITURE = {
  rug:      { name: 'Woven rug', price: 30, flat: true, size: [2.4, 1.7] },
  table:    { name: 'Low table', price: 40, size: [1.3, 0.9] },
  cushions: { name: 'Cushions', price: 25, size: [1.2, 0.7] },
  stool:    { name: 'Stool', price: 12, size: [0.5, 0.5] },
  divan:    { name: 'Divan', price: 75, size: [2, 0.8] },
  lamp:     { name: 'Brass lamp stand', price: 20, size: [0.35, 0.35] },
  brazier:  { name: 'Brazier', price: 45, size: [0.7, 0.7] },
  jars:     { name: 'Storage jars', price: 18, size: [1, 0.55] },
  shelf:    { name: 'Shelf of vessels', price: 35, size: [1.6, 0.45] },
  loom:     { name: 'Loom', price: 60, size: [1.5, 0.5] },
  desk:     { name: 'Writing desk and scrolls', price: 55, size: [1.1, 0.7] },
  palm:     { name: 'Potted palm', price: 22, size: [0.6, 0.6] },
  hanging:  { name: 'Wall hanging', price: 35, flat: true, size: [1.4, 0.2] },
  fountain: { name: 'Little fountain', price: 220, size: [1.9, 1.9] },
};

/* ---------- the furnishings ---------- */
function makeFurnishing(k) {
  const g = new THREE.Group();
  const wood = { map: 'wood' }, cloth = { map: 'cloth' };
  const put = (geo, c, x, y, z, o) => mesh(geo, c, g, x, y, z, o);
  if (k === 'rug') {
    put(box(2.4, 0.02, 1.7), 0x8a2a22, 0, 0.012, 0, cloth);
    put(box(2.05, 0.022, 1.35), 0xd0a857, 0, 0.014, 0, cloth);
    put(box(1.85, 0.024, 1.15), 0x243a63, 0, 0.016, 0, cloth);
    for (const x of [-0.5, 0, 0.5]) put(box(0.3, 0.026, 0.3), 0xb8432f, x, 0.018, 0, cloth).rotation.y = Math.PI / 4;
  } else if (k === 'table') {
    put(box(1.3, 0.07, 0.9), 0x8a5c34, 0, 0.44, 0, wood);
    for (const x of [-0.55, 0.55]) for (const z of [-0.36, 0.36]) put(cyl(0.035, 0.045, 0.42, 8), 0x6a4424, x, 0.21, z, wood);
    put(cyl(0.2, 0.13, 0.06, 16), 0xc9a45c, -0.2, 0.51, 0, STEEL);
    put(cyl(0.06, 0.09, 0.22, 12), 0xb0643a, 0.3, 0.59, 0.1);
  } else if (k === 'cushions') {
    [[-0.32, 0x8a2f24], [0.34, 0x2f5573]].forEach(([x, c]) => put(ball(0.34, 14), c, x, 0.13, 0, cloth).scale.set(1, 0.4, 0.95));
    put(ball(0.22, 12), 0xd0a857, 0, 0.3, -0.06, cloth).scale.set(1.2, 0.5, 0.8);
  } else if (k === 'stool') {
    put(cyl(0.25, 0.25, 0.06, 16), 0x8a5c34, 0, 0.46, 0, wood);
    for (let i = 0; i < 3; i++) put(cyl(0.028, 0.036, 0.46, 8), 0x6a4424, Math.sin(i * 2.09) * 0.16, 0.23, Math.cos(i * 2.09) * 0.16, wood);
  } else if (k === 'divan') {
    put(box(2, 0.3, 0.8), 0x6a4424, 0, 0.17, 0, wood);
    put(box(1.94, 0.16, 0.74), 0x7a2a2a, 0, 0.4, 0, cloth);
    put(box(1.94, 0.45, 0.14), 0x6a2424, 0, 0.66, -0.31, cloth);
    for (const x of [-0.8, 0.8]) put(cyl(0.14, 0.14, 0.62, 14), 0xd0a857, x, 0.56, 0.02, cloth).rotation.x = Math.PI / 2;
  } else if (k === 'lamp') {
    put(cyl(0.14, 0.17, 0.06, 14), 0xc9a45c, 0, 0.03, 0, STEEL);
    put(cyl(0.022, 0.03, 1.25, 10), 0xc9a45c, 0, 0.66, 0, STEEL);
    put(cyl(0.12, 0.05, 0.09, 14), 0xc9a45c, 0, 1.3, 0, STEEL);
    put(new THREE.ConeGeometry(0.035, 0.13, 10), 0xffb347, 0, 1.42, 0, { glow: 0xff9a30 });
  } else if (k === 'brazier') {
    put(cyl(0.34, 0.2, 0.22, 16), 0x7a5a30, 0, 0.55, 0, STEEL);
    for (let i = 0; i < 3; i++) put(cyl(0.025, 0.025, 0.5, 8), 0x4a3a28, Math.sin(i * 2.09) * 0.22, 0.24, Math.cos(i * 2.09) * 0.22, STEEL);
    for (let i = 0; i < 9; i++) put(ball(0.07, 8), i % 2 ? 0xff7a20 : 0x3a1a10, Math.sin(i * 2.4) * 0.17 * (i % 3) / 2, 0.67, Math.cos(i * 2.4) * 0.17 * (i % 3) / 2, i % 2 ? { glow: 0xff5a10 } : {});
  } else if (k === 'jars') {
    [[-0.32, 0.3, 0xb0643a], [0.08, 0.36, 0x9a5430], [0.4, 0.22, 0xc07a48]].forEach(([x, r, c]) => {
      put(ball(r * 0.72, 16), c, x, r * 0.9, 0).scale.y = 1.25;
      put(cyl(r * 0.28, r * 0.24, r * 0.35, 12), c, x, r * 1.85, 0);
    });
  } else if (k === 'shelf') {
    for (const y of [0.5, 1.15, 1.8]) put(box(1.6, 0.06, 0.4), 0x8a5c34, 0, y, 0, wood);
    for (const x of [-0.77, 0.77]) put(box(0.07, 1.9, 0.4), 0x6a4424, x, 0.95, 0, wood);
    for (let i = 0; i < 12; i++) {
      const y = [0.5, 1.15, 1.8][i % 3], c = [0xb0643a, 0xc9a45c, 0x2f8a8a, 0xd9d0bc][i % 4];
      put(cyl(0.05 + (i % 2) * 0.03, 0.08, 0.16 + (i % 3) * 0.06, 12), c, -0.6 + Math.floor(i / 3) * 0.4, y + 0.13, 0);
    }
  } else if (k === 'loom') {
    for (const x of [-0.7, 0.7]) put(box(0.08, 1.7, 0.08), 0x6a4424, x, 0.85, 0, wood);
    for (const y of [0.25, 1.62]) put(cyl(0.05, 0.05, 1.5, 10), 0x8a5c34, 0, y, 0, wood).rotation.z = Math.PI / 2;
    for (let i = 0; i < 24; i++) put(box(0.012, 1.35, 0.012), 0xe6ddc6, -0.6 + i * 0.052, 0.94, 0);
    put(box(1.28, 0.55, 0.03), 0x8a2f24, 0, 0.55, 0, cloth);
    put(box(1.28, 0.08, 0.035), 0xd0a857, 0, 0.62, 0, cloth);
  } else if (k === 'desk') {
    put(box(1.1, 0.06, 0.7), 0x7a4c2a, 0, 0.62, 0, wood).rotation.x = 0.12;
    for (const x of [-0.45, 0.45]) put(box(0.07, 0.62, 0.55), 0x5a3a1c, x, 0.31, 0, wood);
    for (const x of [-0.25, 0.05]) put(cyl(0.035, 0.035, 0.4, 10), 0xe8d8a8, x, 0.69, -0.1).rotation.z = Math.PI / 2;
    put(box(0.28, 0.02, 0.36), 0xf0e4c0, 0.25, 0.67, 0.08).rotation.x = 0.12;
    put(cyl(0.04, 0.05, 0.08, 10), 0x2a2420, 0.45, 0.71, -0.14);
  } else if (k === 'palm') {
    put(cyl(0.26, 0.18, 0.42, 14), 0xb0643a, 0, 0.21, 0);
    put(cyl(0.04, 0.06, 0.8, 8), 0x7a5a36, 0, 0.8, 0);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, leaf = put(new THREE.ConeGeometry(0.06, 0.75, 6), 0x4f7a32, Math.sin(a) * 0.26, 1.3, Math.cos(a) * 0.26);
      leaf.rotation.set(Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1);
      leaf.scale.z = 0.25;
    }
  } else if (k === 'hanging') {
    put(cyl(0.025, 0.025, 1.6, 8), 0x6a4424, 0, 2.6, 0, wood).rotation.z = Math.PI / 2;
    put(box(1.4, 1.5, 0.03), 0x243a63, 0, 1.85, 0, cloth);
    put(box(1.1, 1.2, 0.035), 0xd0a857, 0, 1.85, 0, cloth);
    put(box(0.9, 1, 0.04), 0x8a2a22, 0, 1.85, 0, cloth);
    put(box(0.42, 0.42, 0.045), 0xe8dcb8, 0, 1.85, 0, cloth).rotation.z = Math.PI / 4;
  } else if (k === 'fountain') {
    put(cyl(0.9, 0.95, 0.4, 8), 0xd8c8a0, 0, 0.2, 0, { map: 'flag' });
    put(cyl(0.76, 0.76, 0.05, 8), 0x3f8a9a, 0, 0.41, 0, { metal: 0.7, rough: 0.1 });
    put(cyl(0.09, 0.14, 0.55, 10), 0xd8c8a0, 0, 0.65, 0);
    put(cyl(0.3, 0.14, 0.14, 16), 0xd8c8a0, 0, 0.98, 0);
    put(ball(0.09, 12), 0xbfe4ee, 0, 1.12, 0, { metal: 0.6, rough: 0.1 });
  }
  return g;
}

const Homes = (() => {
  const ROOM = [130000, 130000];
  const data = () => { const s = Quests.store; s.homes ||= {}; s.furniture ||= {}; return s; };
  const mine = id => data().homes[id];

  /* ---------- finding the houses ---------- */
  const houses = [], used = new Set();
  const clear = (x, z) => !insideSolid(new THREE.Vector3(x, height(x, z) + 0.5, z), 0.2) && !inHouse(x, z, 0.2);
  for (const [id, name, at, size, price] of FOR_SALE) {
    const near = mapShapes.houses.filter(h => !used.has(h) && h.doors)
      .sort((a, b) => Math.hypot(a.x - at[0], a.z - at[1]) - Math.hypot(b.x - at[0], b.z - at[1]));
    for (const h of near) {
      // the door that stands open, if there is room before it
      const way = shells.find(s => s.x === h.x && s.z === h.z)?.way;
      const doors = way ? [...h.doors].sort((a, b) => (b[2] === way.nx && b[3] === way.nz) - (a[2] === way.nx && a[3] === way.nz)) : h.doors;
      const door = doors.find(([x, z, nx, nz]) => clear(x + nx * 0.9, z + nz * 0.9) && clear(x + nx * 2, z + nz * 2));
      if (!door) continue;
      const [x, z, nx, nz] = door;
      used.add(h);
      houses.push({ id, name, size, price, x, z, nx, nz, step: [x + nx * 1.3, z + nz * 1.3], yaw: Math.atan2(nx, nz) });
      break;
    }
  }
  // rooms to let in every city
  const doors = {};
  for (const a of APARTMENTS) {
    const n = doors[a.town] = (doors[a.town] || 0) + 1;
    houses.push({ id: `apt-${a.town.toLowerCase()}-${n}`, name: `Apartment ${n} in ${a.town}`, size: 0, price: { Jerusalem: 240, Acre: 200, Jaffa: 170 }[a.town] || 130,
      x: a.x, z: a.z, nx: a.nx, nz: a.nz, step: [a.x + a.nx * 1.3, a.z + a.nz * 1.3], yaw: Math.atan2(a.nx, a.nz) });
  }
  const byId = id => houses.find(h => h.id === id);

  // a little board by each door
  for (const h of houses) {
    const post = new THREE.Group();
    post.position.set(h.x + h.nx * 0.35 + h.nz * 1.05, height(h.x, h.z), h.z + h.nz * 0.35 - h.nx * 1.05);
    post.rotation.y = h.yaw;
    mesh(box(0.09, 1.5, 0.09), 0x5a3a1c, post, 0, 0.75, 0, { map: 'wood' });
    mesh(box(0.62, 0.42, 0.06), 0x8a5c34, post, 0, 1.55, 0, { map: 'wood' });
    h.flag = mesh(box(0.34, 0.2, 0.08), 0xd8b050, post, 0, 1.55, 0);
    scene.add(post);
  }

  /* ---------- the room ---------- */
  let inside = null, guest = null, room = null, walls = [], pieces = [];
  const state = () => guest || (inside && mine(inside.id));
  const half = () => ROOMS[inside.size].map(v => v / 2);
  const at = (x, z) => [ROOM[0] + x, ROOM[1] + z];
  const spotsInRoom = () => {
    const [hw, hd] = half();
    return { door: at(0, hd - 0.7), bed: at(-hw + 1.1, -hd + 1.6), chest: at(hw - 1.1, -hd + 0.9) };
  };

  function wall(w, h, d, x, y, z, color, opts, solidToo) {
    const m = mesh(box(w, h, d), color, room, x, y, z, opts);
    m.castShadow = false;
    if (solidToo) { solid(ROOM[0] + x, ROOM[1] + z, w, d, h); walls.push(solids[solids.length - 1]); }
    return m;
  }
  function drop(group) {
    group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    group.parent?.remove(group);
  }
  function tear() {
    if (room) drop(room);
    for (const s of walls) unsolid(s);
    room = null; walls = []; pieces = [];
  }
  function build() {
    tear();
    const [hw, hd] = half(), H = 4.4;
    room = new THREE.Group();
    room.position.set(ROOM[0], 0, ROOM[1]);
    scene.add(room);
    const plaster = { map: 'plaster' };
    wall(hw * 2 + 0.6, 0.2, hd * 2 + 0.6, 0, -0.1, 0, 0xb89a70, { map: 'flag' });
    wall(hw * 2 + 0.6, H, 0.3, 0, H / 2, -hd - 0.15, 0xe6d2a8, plaster, true);
    wall(hw * 2 + 0.6, H, 0.3, 0, H / 2, hd + 0.15, 0xe6d2a8, plaster, true);
    wall(0.3, H, hd * 2, -hw - 0.15, H / 2, 0, 0xdcc498, plaster, true);
    wall(0.3, H, hd * 2, hw + 0.15, H / 2, 0, 0xdcc498, plaster, true);
    wall(hw * 2 + 0.6, 0.2, hd * 2 + 0.6, 0, H + 0.1, 0, 0x9a7a50, { map: 'wood' });
    for (let x = -hw + 1; x < hw; x += 1.6) wall(0.2, 0.22, hd * 2, x, H - 0.11, 0, 0x5a3a1c, { map: 'wood' });
    // door and windows
    wall(1.2, 2.2, 0.1, 0, 1.1, hd - 0.02, 0x7a4c2a, { map: 'wood' });
    wall(1.5, 0.16, 0.14, 0, 2.3, hd - 0.04, 0xcdb78a);
    for (const x of [-hw + 1.6, hw - 1.6]) {
      wall(1, 1.1, 0.06, x, 2.2, -hd + 0.03, 0x9ec4e0, { glow: 0x3a5a7a });
      wall(0.08, 1.1, 0.08, x, 2.2, -hd + 0.06, 0x6a4424);
      wall(1.2, 0.12, 0.2, x, 1.58, -hd + 0.1, 0xcdb78a);
    }
    // bed
    const bed = [-hw + 0.75, -hd + 1.25];
    wall(1.2, 0.32, 2.2, bed[0], 0.2, bed[1], 0x6a4424, { map: 'wood' }, true);
    wall(1.12, 0.18, 2.1, bed[0], 0.45, bed[1], 0xd9d0bc, { map: 'cloth' });
    wall(1.14, 0.06, 1.3, bed[0], 0.56, bed[1] + 0.4, 0x7a2a2a, { map: 'cloth' });
    wall(0.8, 0.14, 0.4, bed[0], 0.6, bed[1] - 0.8, 0xf0e8d4, { map: 'cloth' });
    // chest
    const chest = [hw - 1.1, -hd + 0.5];
    wall(1.3, 0.6, 0.7, chest[0], 0.3, chest[1], 0x6a4424, { map: 'wood' }, true);
    wall(1.34, 0.18, 0.74, chest[0], 0.69, chest[1], 0x7a4c2a, { map: 'wood' });
    for (const x of [-0.45, 0.45]) wall(0.09, 0.82, 0.76, chest[0] + x, 0.4, chest[1], 0x4a4a50, STEEL);
    wall(0.16, 0.2, 0.05, chest[0], 0.58, chest[1] + 0.38, 0xc9a45c, STEEL);
    refresh();
  }
  function refresh() {   // the furnishings you have set out, and what hangs on the wall
    for (const p of pieces) { drop(p.group); if (p.solid) { unsolid(p.solid); walls.splice(walls.indexOf(p.solid), 1); } }
    pieces = [];
    const s = state(), [hw, hd] = half();
    for (const it of s.items) {
      const f = FURNITURE[it.k];
      if (!f) continue;
      const group = makeFurnishing(it.k);
      group.position.set(it.x, 0, it.z);
      group.rotation.y = it.r;
      room.add(group);
      const piece = { group, it };
      if (!f.flat) {
        const turned = Math.abs(Math.sin(it.r)) > 0.7;
        solid(ROOM[0] + it.x, ROOM[1] + it.z, f.size[turned ? 1 : 0] * 0.85, f.size[turned ? 0 : 1] * 0.85, 1);
        piece.solid = solids[solids.length - 1];
        walls.push(piece.solid);
      }
      pieces.push(piece);
    }
    // arms in your keeping hang on the east wall
    (s.chest || []).slice(0, 8).forEach((k, i) => {
      const g = GOODS[k], group = new THREE.Group();
      if (g?.slot === 'weapon') {
        buildWeapon(group, { weapon: g.kind });
        group.rotation.x = -Math.PI / 2;
        group.position.set(hw - 0.08, 1.5, -hd + 1.9 + i * 0.55);
      } else if (g?.slot === 'shield') {
        buildShield(group, { ...heroLook(), shieldSize: g.size });
        group.rotation.y = -Math.PI / 2;
        group.position.set(hw - 0.1, 1.9, -hd + 1.9 + i * 0.6);
      } else {
        mesh(box(0.08, 0.9, 0.5), g?.cape ?? 0x9aa0a8, group, 0, 0, 0, g?.gear === 'padded' || g?.cape ? CLOTH : MAIL);
        group.position.set(hw - 0.08, 1.7, -hd + 1.9 + i * 0.6);
      }
      room.add(group);
      pieces.push({ group });
    });
  }

  /* ---------- coming and going ---------- */
  function move(x, z, facing) {
    const p = player.model.root.position;
    p.set(x, height(x, z), z);
    player.model.root.rotation.y = yaw = facing;
    set(player, 'idle');
    const back = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing));
    camPos.copy(p).addScaledVector(back, -2.5).setY(p.y + 2.8);
    camLook.copy(p).setY(p.y + 1.4);
  }
  function enter(h, visiting) {
    Interiors.leave();
    GPS.stop();
    if (Shop.mounted) Shop.toggle();
    inside = h;
    guest = visiting || null;
    mapOpen = 0;
    build();
    const [x, z] = spotsInRoom().door;
    move(x, z - 0.6, Math.PI);
    say(h.name, 1.6);
  }
  function leave() {
    Interiors.leave();
    if (!inside) return;
    const h = inside;
    inside = guest = null;
    tear();
    move(h.step[0], h.step[1], h.yaw);
  }

  /* ---------- menus ---------- */
  const menu = (title, text, buttons, pic) => Quests.show(title, text, [...buttons, ['Close']], pic);
  function doorstep(h) {
    const home = mine(h.id);
    if (!home) {
      return menu(h.name, `For sale: ${h.price} silver.\n\n${['One snug room', 'A good room with space to furnish', 'A large hall'][h.size]}, a bed, a chest for your arms and room in the yard for your horses.\n\nYou carry ${Quests.state.silver} silver.`,
        [[`Buy for ${h.price}`, () => {
          if (!Quests.spend(h.price)) return say('Not enough silver', 1.4);
          data().homes[h.id] = { paid: h.price, items: [], chest: [], stable: [] };
          if (!data().home) data().home = h.id;
          Quests.save(); Sound.buy(); if (typeof floatText === 'function') floatText(`${h.name} is yours!`, '#ffd76a'); say(h.id.startsWith('apt') ? 'The apartment is yours' : 'The house is yours', 2.2); doorstep(h);
        }]], 'house');
    }
    const buttons = [['Go inside', () => enter(h)]];
    const riding = Shop.hasMount && Gear.worn('mount');
    if (riding) buttons.push([`Stable your ${riding.name.toLowerCase()}`, () => {
      if (Shop.mounted) Shop.toggle();
      home.stable.push(riding.id); Quests.drop(riding.id); Gear.wear('mount', ''); say(`${riding.name} stabled`, 1.6); doorstep(h);
    }]);
    for (const k of home.stable) buttons.push([`Ride out the ${GOODS[k].name.toLowerCase()}`, () => {
      home.stable.splice(home.stable.indexOf(k), 1); Quests.give(k); Gear.wear('mount', k);
      Shop.horse.root.position.set(h.step[0] + h.nz * 2, 0, h.step[1] - h.nx * 2);
      say(`${GOODS[k].name} saddled`, 1.6);
      doorstep(h);
    }]);
    const worth = Math.round(home.paid * 0.7);
    buttons.push([`Sell for ${worth}`, () => menu('Sell this house?', `You will get ${worth} silver. Your furnishings, arms and horses come back to you.`,
      [[`Yes, sell it`, () => sell(h, worth)]], 'coin')]);
    menu(h.name, `Your ${h.id.startsWith('apt') ? 'apartment' : 'house'}.${data().home === h.id ? ' You start your days here.' : ''}${home.stable.length ? `\nIn the yard: ${home.stable.map(k => GOODS[k].name).join(', ')}.` : ''}`, buttons, 'house');
  }
  function sell(h, worth) {
    const home = mine(h.id);
    for (const k of [...home.chest, ...home.stable]) Quests.give(k);
    for (const it of home.items) data().furniture[it.k] = (data().furniture[it.k] || 0) + 1;
    delete data().homes[h.id];
    if (data().home === h.id) data().home = Object.keys(data().homes)[0] || '';
    Quests.earn(worth);
    Sound.coin();
    if (typeof floatText === 'function') floatText(`Sold for ${worth} silver`, '#ffd76a');
    say(`Sold for ${worth} silver`, 2.2);
  }
  function sleep() {
    player.hp = player.maxHp;
    player.stam = 100;
    if (!guest) { data().home = inside.id; Quests.save(); }
    fade();
    say(guest ? 'You rest well' : 'You wake rested. You will start your days here.', 2.6);
  }
  function fade() {
    const el = $('fade');
    el.style.transition = 'none'; el.style.opacity = 1;
    el.offsetWidth;   // apply before fading back
    el.style.transition = 'opacity 1.8s'; el.style.opacity = 0;
  }
  function chest() {
    const home = mine(inside.id), buttons = [], lines = [];
    for (const [k, g] of Object.entries(GOODS)) {
      if (g.stack || g.slot === 'mount' || !Quests.owns(k)) continue;
      buttons.push([`Store ${g.name}`, () => { home.chest.push(k); Quests.drop(k); redress(); refresh(); chest(); }]);
    }
    for (const k of home.chest) {
      lines.push(GOODS[k].name);
      buttons.push([`Take ${GOODS[k].name}`, () => { home.chest.splice(home.chest.indexOf(k), 1); Quests.give(k); refresh(); chest(); }]);
    }
    menu('Your chest', lines.length ? 'Kept here:\n' + lines.join('\n') : 'Nothing is kept here yet. Weapons, armour and cloaks you store will hang on the wall.', buttons, 'key');
  }
  function placeAhead(k) {
    const home = mine(inside.id), [hw, hd] = half(), f = FURNITURE[k];
    const p = player.model.root.position, turn = player.model.root.rotation.y;
    const r = Math.round((turn + Math.PI) / (Math.PI / 2)) * (Math.PI / 2);
    const reach = Math.max(...f.size) / 2 + 0.9;
    let x = p.x - ROOM[0] + Math.sin(turn) * reach, z = p.z - ROOM[1] + Math.cos(turn) * reach;
    const turned = Math.abs(Math.sin(r)) > 0.7, w = f.size[turned ? 1 : 0] / 2, d = f.size[turned ? 0 : 1] / 2;
    x = clamp(x, -hw + w, hw - w); z = clamp(z, -hd + d, hd - d);
    const item = { k, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, r: Math.round(r * 100) / 100 };
    if (k === 'hanging') {   // goes flat against the nearest wall
      const gaps = [[hd + z, 0], [hd - z, Math.PI], [hw + x, Math.PI / 2], [hw - x, -Math.PI / 2]].sort((a, b) => a[0] - b[0]);
      item.r = Math.round(gaps[0][1] * 100) / 100;
      if (gaps[0][1] === 0) item.z = -hd + 0.06; else if (gaps[0][1] === Math.PI) item.z = hd - 0.06;
      else item.x = gaps[0][1] > 0 ? -hw + 0.06 : hw - 0.06;
    }
    data().furniture[k]--;
    home.items.push(item);
    Quests.save();
    refresh();
  }
  function furnish() {
    if (!inside || guest) return;
    const home = mine(inside.id), stock = data().furniture, buttons = [], full = home.items.length >= [10, 16, 24][inside.size];
    for (const [k, f] of Object.entries(FURNITURE)) if (stock[k] > 0 && !full) buttons.push([`Set out ${f.name}`, () => placeAhead(k)]);
    for (const [k, f] of Object.entries(FURNITURE)) buttons.push([`Buy ${f.name} (${f.price})`, () => {
      if (full) return say('This room is full', 1.4);
      if (!Quests.spend(f.price)) return say('Not enough silver', 1.4);
      stock[k] = (stock[k] || 0) + 1;
      Sound.buy();
      if (typeof floatText === 'function') floatText(`${f.name}  -${f.price} silver`, '#ffd76a');
      placeAhead(k);
    }]);
    menu('Furnish your house', `It will be set down in front of you. Walk up to a piece and press F to turn it or put it away.\n\nYou carry ${Quests.state.silver} silver.`, buttons, 'chair');
  }
  function handle(it) {
    menu(FURNITURE[it.k].name, 'What would you like to do with it?', [
      ['Turn it', () => { it.r = Math.round((it.r + Math.PI / 2) % (Math.PI * 2) * 100) / 100; Quests.save(); refresh(); }],
      ['Put it away', () => { const home = mine(inside.id); home.items.splice(home.items.indexOf(it), 1); data().furniture[it.k] = (data().furniture[it.k] || 0) + 1; Quests.save(); refresh(); }],
    ]);
  }

  /* ---------- what F does here ---------- */
  spotSources.push(() => {
    if (!inside) return houses.flatMap(h => [
      { x: h.step[0], z: h.step[1], r: 1.8, label: mine(h.id) ? `F: your ${h.id.startsWith('apt') ? 'apartment' : 'house'}` : `F: ${h.name.toLowerCase()}, for sale`, act: () => doorstep(h) },
      ...mine(h.id) ? [{ x: h.x, z: h.z, r: 1.1, through: h.yaw + Math.PI, act: () => enter(h) }] : [],
    ]);
    const s = spotsInRoom();
    const out = [
      { x: s.door[0], z: s.door[1] + 0.2, r: 0.9, through: 0, act: leave },
      { x: s.bed[0], z: s.bed[1], r: 1.5, label: 'F: sleep', act: sleep },
    ];
    if (!guest) {
      out.push({ x: s.chest[0], z: s.chest[1], r: 1.4, label: 'F: open your chest', act: chest });
      for (const p of pieces) if (p.it) out.push({ x: ROOM[0] + p.it.x, z: ROOM[1] + p.it.z, r: Math.max(...FURNITURE[p.it.k].size) / 2 + 0.8, label: `F: ${FURNITURE[p.it.k].name.toLowerCase()}`, act: () => handle(p.it) });
    }
    return out;
  });

  function update() {
    for (const h of houses) h.flag.visible = !mine(h.id);
    $('hint').style.display = inside && !guest ? 'block' : 'none';
  }
  function camera_(a) {   // indoors the camera stays close and inside the walls
    const [hw, hd] = half(), fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const want = a.clone().addScaledVector(fwd, -3.4).setY(a.y + 3.1);
    want.x = clamp(want.x, ROOM[0] - hw + 0.25, ROOM[0] + hw - 0.25);
    want.z = clamp(want.z, ROOM[1] - hd + 0.25, ROOM[1] + hd - 0.25);
    return { want, look: a.clone().addScaledVector(fwd, 1.2).setY(a.y + 1.1) };
  }
  function spawn() {   // where a new day begins
    const h = byId(data().home);
    return h && mine(h.id) ? h : null;
  }

  return {
    houses, enter, leave, furnish, update, view: a => Interiors.inside ? Interiors.view(a) : camera_(a), spawn, refresh, mine,
    get inside() { return inside || Interiors.inside; },   // any roof over your head
    // what a visitor needs to see the same room
    share() { const home = inside && !guest && mine(inside.id); return home ? { id: inside.id, items: home.items, chest: home.chest } : null; },
    visit(shared) {   // somebody else's house, as they describe it
      const h = byId(shared?.id);
      if (!h) return;
      const has = (table, k) => Object.prototype.hasOwnProperty.call(table, k), near = v => Number.isFinite(v) ? clamp(v, -8, 8) : 0;
      const theirs = {
        items: (shared.items || []).slice(0, 30).filter(it => it && has(FURNITURE, it.k)).map(it => ({ k: it.k, x: near(it.x), z: near(it.z), r: near(it.r) })),
        chest: (shared.chest || []).slice(0, 8).filter(k => has(GOODS, k)),
      };
      if (inside && guest && inside.id === h.id) { guest = theirs; refresh(); }
      else enter(h, theirs);
    },
    get visiting() { return !!guest; },
  };
})();

addEventListener('keydown', e => {
  if (creating || e.repeat || e.target.tagName === 'INPUT' || !running) return;
  if (e.code === 'KeyP' && Homes.inside) Quests.talking ? Quests.close() : Homes.furnish();
});
