'use strict';
/* The doors of the city's houses. They swing open for whoever walks up and fall shut behind them.
   The houses you can buy keep theirs shut: you go in by the doorstep, as before. */
const Doors = (() => {
  const wood = 0x7a4c2a, iron = 0x2e2620;
  const leaf = [   // hinged at x = 0
    ...[0, 1, 2, 3].map(i => [box(0.282, 2.1, 0.09), i % 2 ? wood : 0x6c4224, 0.145 + i * 0.29, 1.07, 0]),
    ...[0.3, 1.07, 1.84].flatMap(y => [[box(1.1, 0.075, 0.12), iron, 0.57, y, 0]]),
    ...[0.3, 1.07, 1.84].flatMap(y => [0.18, 0.55, 0.92].map(x => [ball(0.022, 6), 0x8a8478, x, y, 0.07])),
    [torusG(0.08, 0.018, 6, 14), 0x8a6a30, 0.92, 1.05, 0.1],
    [torusG(0.08, 0.018, 6, 14), 0x8a6a30, 0.92, 1.05, -0.1],
  ];
  const shape = part(leaf).geometry;
  const locked = s => Homes.houses.some(h => s.sides.some(a => Math.hypot(h.x - (s.x + a.nx * a.out + a.nz * a.at), h.z - (s.z + a.nz * a.out - a.nx * a.at)) < 0.1));
  const list = shells.map(s => {
    const { nx, nz, at, out } = s.way;
    const x = s.x + nx * out + nz * at, z = s.z + nz * out - nx * at;
    const hinge = new THREE.Group();
    hinge.position.set(x - nz * DOORWAY - nx * 0.08, 0, z + nx * DOORWAY - nz * 0.08);
    const yaw = Math.atan2(nx, nz);
    hinge.rotation.y = yaw;
    const mesh_ = new THREE.Mesh(shape, folkMat);
    mesh_.scale.x = DOORWAY * 2 / 1.16;
    mesh_.castShadow = mesh_.receiveShadow = true;
    hinge.add(mesh_);
    scene.add(hinge);
    const shut = locked(s);
    if (shut) solid(x - nx * 0.12, z - nz * 0.12, nx ? 0.2 : DOORWAY * 2, nx ? DOORWAY * 2 : 0.2, 2.2);
    return { s, x, z, hinge, yaw, angle: 0, turn: 0, shut };
  });

  // one warm light, carried to whichever house you are standing in
  const lamp = new THREE.PointLight(0xffc48a, 0, 11, 1.6);
  scene.add(lamp);

  function update(dt, hero) {
    const room = inHouse(hero.x, hero.z);
    for (const m of furniture) m.visible = m.geometry.boundingSphere.center.distanceTo(hero) < m.geometry.boundingSphere.radius + 22;
    lamp.intensity = room ? 0.85 : 0;
    if (room) lamp.position.set(room.x, Math.min(2.7, room.h - 0.6), room.z);
    for (const d of list) {
      const far = Math.hypot(d.x - hero.x, d.z - hero.z);
      d.hinge.visible = far < 110;
      if (far > 45) continue;
      const near = !d.shut && (far < 1.9 || folk.some(p => p.root.visible && Math.hypot(d.x - p.root.position.x, d.z - p.root.position.z) < 1.3));
      // a weighted swing: it overshoots a little and settles
      const want = near ? 1.75 : 0;
      d.turn += (want - d.angle) * 38 * dt - d.turn * Math.min(1, 7.5 * dt);
      d.angle = clamp(d.angle + d.turn * dt, 0, 2);
      d.hinge.rotation.y = d.yaw + d.angle;
    }
  }
  return { list, update, around: p => inHouse(p.x, p.z) };
})();
