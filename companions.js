'use strict';
/* Helpers so pack camels, pack merchants and riding mounts keep clear of the camera,
   doorways, buildings, rocks, trees, water and other camels. */
const Companion = (() => {
  const doorNear = (x, z, gap = 1.7) => {
    if (typeof Doors === 'undefined' || !Doors.list) return false;
    for (const d of Doors.list) {
      if (!d.home) continue;
      if (Math.hypot(d.x - x, d.z - z) < gap) return true;
    }
    return false;
  };
  // how far a point is from the camera-to-player line on the ground
  function camDist(x, z) {
    if (typeof player === 'undefined' || typeof camera === 'undefined' || !camera.position) return 99;
    const p = player.model.root.position, cx = camera.position.x, cz = camera.position.z;
    const vx = p.x - cx, vz = p.z - cz, l2 = vx * vx + vz * vz;
    if (l2 < 1.44) return 99;
    const t = Math.max(0, Math.min(1, ((x - cx) * vx + (z - cz) * vz) / l2));
    return Math.hypot(x - (cx + vx * t), z - (cz + vz * t));
  }
  const inCamCorridor = (x, z, margin = 2.05) => camDist(x, z) < margin;
  const clearOf = (x, z, radius = 0.7) => {
    if (Terrain.wet(x, z)) return false;
    if (insideSolid(new THREE.Vector3(x, height(x, z) + 0.9, z), radius)) return false;
    if (doorNear(x, z, 1.7)) return false;
    if (inHouse(x, z, 0.4)) return false;
    return true;
  };
  const otherCamel = (x, z, self, gap = 1.7) => {
    if (typeof camels !== 'undefined') {
      for (const c of camels) {
        const q = c.root.position;
        if (q !== self && Math.hypot(q.x - x, q.z - z) < gap) return true;
      }
    }
    return false;
  };
  const free = (x, z, radius, self, checkCamels = true) => clearOf(x, z, radius) && (!checkCamels || !otherCamel(x, z, self));

  // a spot beside and a little behind the player, never in the camera corridor or a doorway.
  // `prev` (the last chosen spot) keeps the companion on the same side instead of jumping across the camera line.
  function spot(p, yaw, side, back, self, radius = 0.8, prev = null) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const tries = [
      [side, back], [-side, back],
      [side * 0.82, back * 0.7], [-side * 0.82, back * 0.7],
      [side + 1.3, back + 1.0], [-side - 1.3, back + 1.0],
      [side + 1.6, 0.8], [-side - 1.6, 0.8],
      [side, back + 2.4], [-side, back + 2.4],
      [side * 0.9, 0.5], [-side * 0.9, 0.5],
      [side + 2.6, back - 0.4], [-side - 2.6, back - 0.4],
    ].map(([a, b]) => [p.x + rx * a - fx * b, p.z + rz * a - fz * b]);
    if (prev) tries.sort((A, B) => Math.hypot(A[0] - prev[0], A[1] - prev[1]) - Math.hypot(B[0] - prev[0], B[1] - prev[1]));
    let bestFallback = null, bestCam = -1;
    for (const [x, z] of tries) {
      if (!free(x, z, radius, self)) continue;
      const cd = camDist(x, z);
      if (cd > 2.3) return [x, z];
      if (cd > bestCam) { bestCam = cd; bestFallback = [x, z]; }
    }
    if (bestFallback) return bestFallback;
    return [p.x + rx * side - fx * back, p.z + rz * side - fz * back];
  }

  // one step toward a target, steering around solids, water, doors, other camels and the camera line
  function step(fromX, fromZ, tx, tz, speed, dt, radius, self) {
    const dx = tx - fromX, dz = tz - fromZ, d = Math.hypot(dx, dz);
    if (d < 0.02) return { x: fromX, z: fromZ, vx: 0, vz: 0, moving: false };
    const want = Math.min(d, speed * dt), bx = dx / d, bz = dz / d;
    const c0 = camDist(fromX, fromZ), near = c0 < 2.25;
    const angles = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45, 1.9, -1.9, 2.4, -2.4, Math.PI];
    const tryMove = requireOut => {
      for (const a of angles) {
        const c = Math.cos(a), s = Math.sin(a), ux = bx * c - bz * s, uz = bx * s + bz * c;
        const nx = fromX + ux * want, nz = fromZ + uz * want;
        const look = Math.min(1.25, d), ax = fromX + ux * look, az = fromZ + uz * look;
        const c1 = camDist(nx, nz);
        if (near ? c1 < c0 + 0.02 : (c1 < 2.05 || (c1 < 2.4 && c1 < c0 - 0.005))) continue;
        if (c1 < 2.05 && requireOut) continue;
        if (free(nx, nz, radius, self) && free(ax, az, radius, self)) return { x: nx, z: nz, vx: ux, vz: uz, moving: true };
      }
      return null;
    };
    let mv = tryMove(false);
    if (mv) return mv;
    if (near) { mv = tryMove(true); if (mv) return mv; }
    return { x: fromX, z: fromZ, vx: 0, vz: 0, moving: false };
  }

  function inFight(p) {
    if (typeof Battle !== 'undefined' && Battle.list) {
      for (const f of Battle.list) {
        if (f.state === 'dead' || !f.model?.root) continue;
        const q = f.model.root.position;
        if (Math.hypot(q.x - p.x, q.z - p.z) < 16) return true;
      }
    }
    return typeof duel !== 'undefined' && !!duel;
  }

  return { free, clearOf, otherCamel, doorNear, camDist, inCamCorridor, spot, step, inFight };
})();
