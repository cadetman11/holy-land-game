'use strict';
/* The doors of every walk-in house, shop and hall. Most stand open: you simply walk in.
   At night a civilian house that is not yours is locked; you may force it, but that is a crime
   and the householder shouts, calls the guards and shoves you out. Taking things is theft too. */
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
  const list = shells.map(s => {
    const { nx, nz, at, out } = s.way;
    const x = s.x + nx * out + nz * at, z = s.z + nz * out - nx * at;
    const hinge = new THREE.Group();
    hinge.position.set(x - nz * DOORWAY - nx * 0.08, s.base || 0, z + nx * DOORWAY - nz * 0.08);
    const yaw = Math.atan2(nx, nz);
    hinge.rotation.y = yaw;
    const mesh_ = new THREE.Mesh(shape, folkMat);
    mesh_.scale.x = DOORWAY * 2 / 1.16;
    mesh_.castShadow = mesh_.receiveShadow = true;
    hinge.add(mesh_);
    scene.add(hinge);
    const openY = yaw + 1.75, closedY = yaw;
    hinge.rotation.y = openY;   // flung open unless night locks it
    return { s, x: s.x + nx * out, z: s.z + nz * out, hinge, openY, closedY, a: openY, home: !!(s.sides && s.sides.length), locked: false, forced: false, blocker: null, insideT: 0, alarm: 0, looted: '', stolen: false };
  });

  // one warm light, carried to whichever house you are standing in
  const lamp = new THREE.PointLight(0xffc48a, 0, 11, 1.6);
  scene.add(lamp);

  let clock = 0;
  const owned = s => {
    if (typeof Homes === 'undefined' || !Homes.houses || !Homes.mine) return false;
    const cx = s.x + s.way.nx * s.way.out, cz = s.z + s.way.nz * s.way.out;
    return Homes.houses.some(h => Homes.mine(h.id) && Math.hypot(h.x - cx, h.z - cz) < 1.3);
  };
  const isNight = () => {
    const h = typeof Daylight !== 'undefined' ? Daylight.hour : 12;
    return h >= 19.5 || h < 5.5;
  };
  const dayKey = () => Math.floor(Date.now() / 480000);
  const entryOf = room => list.find(d => d.s === room);
  const isHome = room => room && room.sides && room.sides.length > 0;

  function setLocked(d, locked) {
    d.locked = locked;
    if (locked && !d.blocker) {
      const alongX = Math.abs(d.s.way.nz) > 0.5, cx = d.s.x + d.s.way.nx * d.s.way.out, cz = d.s.z + d.s.way.nz * d.s.way.out;
      d.blocker = solid(cx, cz, alongX ? 1.3 : 0.3, alongX ? 0.3 : 1.3, (d.s.base || 0) + 2.14);
      d.blocker.door = true;
    } else if (!locked && d.blocker) {
      unsolid(d.blocker); d.blocker = null;
    }
  }

  // a clear spot just outside the door, for putting an intruder back on the street
  function outsideSpot(d) {
    const { nx, nz, out } = d.s.way;
    for (const k of [1.4, 2.1, 2.9, 3.8, 4.6]) for (const side of [0, 1.1, -1.1]) {
      const x = d.s.x + nx * (out + k) + nz * side, z = d.s.z + nz * (out + k) - nx * side;
      if (!Terrain.wet(x, z) && !inHouse(x, z, 0.25) && !insideSolid(new THREE.Vector3(x, height(x, z) + 0.6, z), 0.3)) return [x, z];
    }
    return [d.s.x + nx * (out + 1.6), d.s.z + nz * (out + 1.6)];
  }

  function shoveOut(d) {
    const [x, z] = outsideSpot(d);
    player.model.root.position.set(x, height(x, z), z);
    const stealing = d.stolen;
    d.stolen = false; d.forced = false; d.insideT = 0; d.alarm = 0;
    setLocked(d, isNight() && !owned(d.s));
    say(stealing ? 'The householder shouts “Thief! Guards!” and shoves you out' : 'The householder wakes, shouts “Get out! Guards!” and shoves you out', 2.8);
    if (typeof floatText === 'function') floatText('Shoved out!', '#ffb08a');
    try { Sound.talk?.(); } catch (e) { /* sound may be locked */ }
    if (typeof Justice !== 'undefined') Justice.crime('trespass', stealing ? 'The householder called the guards' : 'Trespassing at night', 1);
  }

  function force(d) {
    if (!d.locked) return;
    d.forced = true;
    setLocked(d, false);
    say('You force the locked door — a voice inside shouts “Thief! Guards!”', 2.6);
    if (typeof floatText === 'function') floatText('Locked door forced', '#ffb08a');
    try { Sound.bump?.() || Sound.rustle?.(); } catch (e) { /* sound may be locked */ }
    if (typeof Justice !== 'undefined') Justice.crime('breakin', 'Breaking into a locked house', 1);
  }

  function steal(d) {
    if (d.looted === dayKey()) return;
    d.looted = dayKey(); d.stolen = true; d.alarm = clock;
    Quests.earn(6);
    try { Sound.coin?.(); } catch (e) { /* sound may be locked */ }
    if (typeof floatText === 'function') floatText('+6 silver stolen', '#ffd76a');
    say('You slip a few coins and a keepsake into your pack — the householder sees you!', 2.4);
    if (typeof Justice !== 'undefined') Justice.crime('theft', 'Stealing from a house', 1);
  }

  // prompts: force a locked house door, or take something inside a house that is not yours
  spotSources.push(() => {
    const out = [], p = player.model.root.position;
    for (const d of list) {
      if (!d.home || !d.locked) continue;
      const cx = d.s.x + d.s.way.nx * (d.s.way.out + 0.7), cz = d.s.z + d.s.way.nz * (d.s.way.out + 0.7);
      if (Math.hypot(p.x - cx, p.z - cz) < 2.2) out.push({ x: cx, z: cz, r: 2.3, label: 'F: break into this locked house', act: () => force(d) });
    }
    const room = inHouse(p.x, p.z), d = entryOf(room);
    if (d && d.home && !owned(room) && d.looted !== dayKey()) {
      out.push({ x: p.x, z: p.z, r: 4, label: 'F: take something from this house', act: () => steal(d) });
    }
    return out;
  });

  function update(dt, hero) {
    clock += dt;
    const room = inHouse(hero.x, hero.z);
    for (const m of furniture) m.visible = m.geometry.boundingSphere.center.distanceTo(hero) < m.geometry.boundingSphere.radius + 22;
    lamp.intensity = room ? 0.85 : 0;
    if (room) lamp.position.set(room.x, (room.base || 0) + Math.min(2.7, room.h - 0.6), room.z);
    const night = isNight();
    if (!night) for (const d of list) if (d.home) d.forced = false;
    for (const d of list) {   // far doors are taken out of the scene, so that they cost nothing
      const seen = Math.hypot(d.x - hero.x, d.z - hero.z) < 110;
      if (seen !== !!d.hinge.parent) seen ? scene.add(d.hinge) : scene.remove(d.hinge);
      if (!d.home) continue;
      const locked = night && !owned(d.s) && !d.forced;
      if (locked !== d.locked) setLocked(d, locked);
      const target = d.locked ? d.closedY : d.openY;
      if (Math.abs(d.a - target) > 0.002) { d.a += (target - d.a) * Math.min(1, dt * 10); d.hinge.rotation.y = d.a; }
      else if (d.a !== target) { d.a = target; d.hinge.rotation.y = target; }
    }
    // inside a house that is not yours: at night, or after forcing the door, the owner shoves you out
    const d = entryOf(room);
    if (d && d.home && !owned(room)) {
      if (d.alarm && clock - d.alarm > 0.35) { shoveOut(d); return; }
      if (night || d.forced) {
        d.insideT += dt;
        if (d.insideT > 1.0) { shoveOut(d); return; }
      } else d.insideT = 0;
    } else if (d) { d.insideT = 0; }
  }

  function reset() {
    for (const d of list) {
      d.forced = false; d.insideT = 0; d.alarm = 0; d.looted = ''; d.stolen = false;
      if (d.blocker) { unsolid(d.blocker); d.blocker = null; }
      d.locked = false;
      d.a = d.openY; d.hinge.rotation.y = d.openY;
    }
  }

  return { list, update, around: p => inHouse(p.x, p.z), reset, force, steal, isNight, owned: s => owned(s) };
})();
