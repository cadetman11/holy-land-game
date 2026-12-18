'use strict';
/* Jumping and swimming. Space jumps (in a fight it still dodges). Walk into deep water and you swim: tread
   water standing still, stroke when you move, and Shift swims hard. */
const Swim = (() => {
  let rise = 0, speed = 0, lie = 0, phase = 0, wet = false, hidden = null;

  const free = () => !duel && !Boats.aboard && !Boats.boarding && !Homes.inside && player.state !== 'dead';

  function jump() {
    if (!running || mapOpen || Quests.talking || !free() || wet || rise > 0 || player.state !== 'idle') return;
    speed = 5.6;
    rise = 0.001;
    Sound.rustle();
  }
  const splash = (at, y, n) => burst(new THREE.Vector3(at.x, y, at.z), 0xe8f8ff, n);

  // once a frame, after the player has moved
  function update(dt) {
    const at = player.model.root.position, was = wet;
    wet = free() && !Shop.mounted && Sea.deep(at.x, at.z);
    if (wet) {
      if (!was) { splash(at, Sea.height(at.x, at.z), rise > 0 ? 26 : 14); Sound.splash(rise > 0 ? 1 : 0.6); GPS.stop(); }
      rise = speed = 0;
    } else if (rise > 0) {
      speed -= 16 * dt;
      rise = Math.max(0, rise + speed * dt);
    }
    lie += ((wet && player.moving ? 1 : 0) - lie) * Math.min(1, 5 * dt);
    phase += dt * (player.moving ? (keys.ShiftLeft || keys.ShiftRight ? 7.5 : 5) : 2.4);
    if (wet && player.moving && Math.sin(phase) * Math.sin(phase - dt * 6) < 0) { splash(at, Sea.height(at.x, at.z), 3); Sound.splash(keys.ShiftLeft || keys.ShiftRight ? 0.3 : 0.18); }
    if (!wet) lie = 0;
    // sword and shield are slung while you swim
    const m = player.model;
    if (wet && !hidden) {
      const hand = m.right.elbow.children[m.right.elbow.children.length - 1];
      hidden = [hand, m.shield].map(o => [o, o.visible]);
      for (const [o] of hidden) o.visible = false;
    } else if (!wet && hidden) {
      for (const [o, seen] of hidden) o.visible = seen;
      hidden = null;
    }
  }

  // where your feet are: on the ground, in the air above it, or hung in the water
  const y = (x, z) => wet ? Sea.height(x, z) - (1.42 - 1.05 * lie) : height(x, z) + rise;

  // the strokes, laid over whatever the body was doing
  function stroke(m, t, flat) {
    m.root.rotation.order = 'YXZ';
    m.root.rotation.x = flat * 1.25;
    const tread = 1 - flat, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
    for (const [arm, side, off] of [[m.right, -1, 0], [m.left, 1, Math.PI]]) {
      // front crawl wheels the arms over; treading water sweeps them out at the sides
      arm.shoulder.rotation.set(flat > 0.5 ? turn(-t - off) : -0.5 + Math.sin(t + off) * 0.25, 0, side * (tread * (0.9 + Math.sin(t) * 0.3) + 0.12));
      arm.elbow.rotation.x = -0.35 - tread * 0.6;
    }
    m.legs.forEach((leg, i) => {
      leg.rotation.x = Math.sin(t * (flat > 0.5 ? 2.4 : 1.6) + i * Math.PI) * (0.25 + tread * 0.2);
      m.knees[i].rotation.x = 0.3 + tread * 0.5 + Math.sin(t * 2.4 + i * Math.PI) * 0.18;
    });
    m.torso.rotation.x = 0;
    poseRobes(m, 0, 0, 0, 0.01);
  }

  // after the usual pose each frame
  function pose() {
    const m = player.model;
    if (wet) {
      for (const [o] of hidden || []) o.visible = false;   // the arms put them back each frame
      return stroke(m, phase, lie);
    }
    if (m.root.rotation.x && player.state !== 'dead' && !(typeof Boats !== 'undefined' && Boats.resting)) m.root.rotation.x = 0;   // the bed rests the player on their back
    if (rise > 0.15) {   // knees up in the air
      m.legs.forEach((leg, i) => { leg.rotation.x = -0.7 + i * 0.25; m.knees[i].rotation.x = 1.25; });
      m.left.shoulder.rotation.x -= 0.7;
      poseRobes(m, 0, 0, 0, 0.01);
    }
  }

  // a friend seen in the water swims too
  function other(o) {
    const at = o.model.root.position, swimming = !o.boat && !o.mounted && o.state !== 'dead' && Sea.deep(at.x, at.z);
    if (swimming) stroke(o.model, performance.now() / (o.moving ? 200 : 420), o.moving ? 1 : 0);
    else if (o.model.root.rotation.x) o.model.root.rotation.x = 0;
  }

  return { jump, update, y, pose, other, get wet() { return wet; }, get rise() { return rise; } };
})();
