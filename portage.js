'use strict';
/* Ship portage across Sinai. A timber cradle and quay stand at El Arish on the Mediterranean coast and at
   Ayla on the Gulf of Aqaba. Press F at either station and your ship is taken apart and rebuilt afloat at
   the other one at once, with you, your horse or camel, your pack and her whole hold. Walk to the quay end
   and press F to board her as usual. */
const Portage = (() => {
  const quayOf = name => (typeof QUAYS !== 'undefined' && QUAYS.find(q => q.name === name)) || null;

  function station(id, name, side, quayName, other, dest, destSide, banner, note) {
    const q = quayOf(quayName);
    if (!q) return null;
    // the station yard sits a few paces inland of the shore end of the pier, clear of the pier itself
    const dx = q.root[0] - q.end[0], dz = q.root[1] - q.end[1], len = Math.hypot(dx, dz) || 1;
    const inX = dx / len, inZ = dz / len, sideX = inZ, sideZ = -inX;
    const x = q.root[0] + inX * 8, z = q.root[1] + inZ * 8;
    // the map marker sits on the timber cradle beside the station yard, away from the pier and ship icons
    const markX = x + inX * -4 + sideX * -5.8, markZ = z + inZ * -4 + sideZ * -5.8;
    return {
      id, name, side, title: `${name} ship portage`, quay: quayName, other, dest, destSide, banner, note,
      x, z, markX, markZ, r: 28,
      end: [...q.end], berth: [...q.berth], turn: q.turn, inX, inZ, sideX, sideZ,
    };
  }

  const arish = station('arish', 'El Arish', 'Mediterranean', 'El Arish', 'ayla', 'Ayla', 'Red Sea', 0x2f5573,
    'Timber cradles on the Mediterranean shore of Sinai, where your ship is taken apart and rebuilt afloat at Ayla on the Red Sea.');
  const ayla = station('ayla', 'Ayla', 'Red Sea', 'Ayla', 'arish', 'El Arish', 'Mediterranean', 0x8a2f22,
    'Timber cradles on the Gulf of Aqaba, where your ship is taken apart and rebuilt afloat at El Arish on the Mediterranean.');
  const stations = [arish, ayla].filter(Boolean);
  for (const s of stations) {
    s.partner = stations.find(o => o.id === s.other) || null;
  }

  // a timber ship cradle, a banner pole and a clear yard beside each station quay
  function raise(s) {
    // local x runs sideways (inZ,-inX), local z runs inland (inX,inZ) when rotated by ry
    const sideX = s.sideX, sideZ = s.sideZ, ry = Math.atan2(s.inX, s.inZ), sideTurn = ry + Math.PI / 2;
    const at = (along, sideways) => [s.x + s.inX * along + sideX * sideways, s.z + s.inZ * along + sideZ * sideways];
    const put = (kind, geo, along, sideways, lift, colour, turn = ry) => {
      const [px, pz] = at(along, sideways);
      add(kind, geo, px, height(px, pz) + lift, pz, colour, turn);
    };
    const ca = -4, cs = -5.8, wood = 0x6a4a2c, pale = 0x8a6a42, cloth = s.banner;
    // two long sledge runners and their cross ties
    for (const w of [-1.1, 1.1]) put('wood', box(0.34, 0.34, 6.2), ca, cs + w, 0.24, wood);
    for (const a of [-2.2, -0.8, 0.8, 2.2]) put('wood', box(2.9, 0.2, 0.3), ca + a, cs, 0.47, pale);
    // upright ribs and rails of the cradle, with a cloth cap in the port's colour
    for (const a of [-1.65, 1.65]) for (const w of [-1.05, 1.05]) put('wood', box(0.24, 1.0, 0.24), ca + a, cs + w, 0.95, pale);
    for (const w of [-1.05, 1.05]) put('wood', box(0.2, 0.2, 3.9), ca, cs + w, 1.43, wood);
    for (const a of [-1.35, 1.35]) put('wood', box(2.5, 0.22, 0.22), ca + a, cs, 1.5, wood);
    put('cloth', box(2.0, 0.12, 2.6), ca, cs, 0.64, cloth);
    // the station's banner pole, arm and hanging pennant, on the other side of the yard path
    const [bx, bz] = at(ca, cs);
    solid(bx, bz, 2.9, 6.2, height(bx, bz) + 1.6, ry);
    const [px, pz] = at(-4.4, -3.2), gy = height(px, pz);
    add('wood', cyl(0.09, 0.12, 4.1, 6), px, gy + 2.05, pz, wood);
    add('gold', ball(0.17, 8), px, gy + 4.15, pz, 0xd8b050);
    const ax = px + sideX * 0.75, az = pz + sideZ * 0.75;
    add('wood', box(0.1, 0.1, 1.55), ax, gy + 3.78, az, pale, sideTurn);
    add('cloth', box(0.08, 1.05, 1.25), px + sideX * 0.95, gy + 3.2, pz + sideZ * 0.95, cloth, sideTurn);
  }
  for (const s of stations) raise(s);
  if (stations.length) finishGeometry();

  // places for the map search, the place banner and the guide
  for (const s of stations) LANDMARKS.push({ name: s.title, at: [s.x, s.z], r: 32, note: s.note, portage: true });

  function port(from) {
    const to = from && from.partner;
    if (!to) return false;
    if (Boats.aboard) return say('Step ashore to use the portage', 1.6);
    if (Boats.boarding) return say('Not while boarding', 1.2);
    if (Boats.voyage) return say(`Your ${Boats.shipName()} is on the road to ${Boats.voyage.to}`, 1.8);
    if (typeof duel !== 'undefined' && duel) return say('Not while you are fighting', 1.2);
    if (typeof Swim !== 'undefined' && Swim.wet) return say('Step ashore to use the portage', 1.4);

    // take the ship apart at this station and rebuild her afloat at the other side
    Boats.put(to.berth[0], to.berth[1], to.turn);
    Quests.store.boat = { x: Math.round(to.berth[0]), z: Math.round(to.berth[1]), a: +to.turn.toFixed(2) };
    delete Quests.store.boatVoyage;

    // move the player and their mount to the yard on the far side
    const p = player.model.root.position, py = height(to.x, to.z);
    const face = Math.atan2(to.end[0] - to.x, to.end[1] - to.z);
    GPS.stop();
    if (Shop.mounted) {
      Shop.horse.root.position.set(to.x, py, to.z);
      Shop.horse.root.rotation.y = face;
      p.set(to.x, py, to.z);
      player.model.root.rotation.y = face;
      yaw = face;
      Shop.reseat();
    } else {
      p.set(to.x, py, to.z);
      player.model.root.rotation.y = face;
      yaw = face;
      if (Shop.hasMount) Shop.reset();
    }
    player.heading = null;
    camPos.copy(p).add(new THREE.Vector3(-Math.sin(face) * 5.6, 3.4, -Math.cos(face) * 5.6));
    camLook.copy(p).setY(p.y + 1.5);
    placeNow = null; placeTimer = 5;

    Quests.save();
    Location.save?.();
    Sound.accept?.();
    const mount = Shop.hasMount ? (Shop.camel ? ', your camel' : ', your horse') : '';
    say(`Your ${Boats.shipName()} is taken apart and rebuilt afloat at ${to.name}, with you${mount}, your pack and her whole hold.`, 3.8);
    return true;
  }

  // what F does at the two stations
  spotSources.push(() => {
    if (!stations.length || Homes.inside || Boats.aboard || Boats.boarding || Boats.voyage) return [];
    if (typeof duel !== 'undefined' && duel) return [];
    if (player.state === 'dead' || (typeof Swim !== 'undefined' && Swim.wet)) return [];
    return stations.map(s => ({
      x: s.x, z: s.z, r: s.r,
      label: `F: portage ship to ${s.dest} (${s.destSide})`,
      act: () => port(s),
    }));
  });

  return { stations, port };
})();
