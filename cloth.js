'use strict';
/* Clothes that move. A skirt, robe or cloak keeps its cut and is bent afresh as its wearer moves:
   the legs push it out, the hem ripples, and it trails behind. */
// pivot: the height of the hips, in the garment's own measure; reach: how far down it hangs from them
// rig: the leg sizes (in the garment parent's units) so the cloth can stay outside the legs
function garment(mesh, pivot, reach, rig = null, ringRadius = 0) {
  const g = mesh.geometry;
  mesh.userData.cloth = { pivot, reach, rig, ringRadius, rest: Float32Array.from(g.attributes.position.array), still: true };
  return mesh;
}
const ZERO_LEGS = [[0, 0, 0], [0, 0, 0]];

// How far the horizontal slice of a tilted leg capsule reaches along the unit direction (dx, dz).
function legReach(dx, dz, cx, cz, lx, ly, lz, r, margin) {
  const hl = Math.hypot(lx, lz);
  const ux = hl > 1e-5 ? lx / hl : 0, uz = hl > 1e-5 ? lz / hl : 1;
  const vx = -uz, vz = ux;
  const a = r / Math.max(0.35, Math.abs(ly)) + margin, b = r + margin;
  const ud = ux * dx + uz * dz, vd = vx * dx + vz * dz;
  return cx * dx + cz * dz + Math.sqrt((a * ud) ** 2 + (b * vd) ** 2);
}

// legs: [thigh, knee, splay] angles of the leg on the garment's -x side and of the one on +x.
// pace: 0 standing, 1 walking. opts: { hipY, yaw } of the leg roots in the garment's parent space.
function flutter(mesh, legs, pace, phase, trail, breeze = 0, opts = {}) {
  const c = mesh.userData.cloth;
  if (!c) return;
  const rig = c.rig, free = !rig;
  const moving = legs.some(l => Math.abs(l[0]) > 0.03 || Math.abs(l[1]) > 0.03 || Math.abs(l[2] || 0) > 0.03);
  const still = pace < 0.02 && trail < 0.02 && !breeze && (free || !moving);
  if (still && c.still) return;
  c.still = still;
  const attr = mesh.geometry.attributes.position, p = attr.array, rest = c.rest;
  const sx = mesh.scale.x || 1, sy = mesh.scale.y || 1, sz = mesh.scale.z || 1;
  const mx = mesh.position.x, my = mesh.position.y, mz = mesh.position.z;
  const hipY = opts.hipY ?? 0, yaw = opts.yaw ?? 0;
  const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  const legData = [];
  if (!free) {
    for (let li = 0; li < 2; li++) {
      const L = legs[li] || ZERO_LEGS[0], a = L[0], k = L[1], z = L[2] || 0;
      const ca = Math.cos(a), sa = Math.sin(a), cz = Math.cos(z), szz = Math.sin(z), ck = Math.cos(k), sk = Math.sin(k);
      const side = li === 0 ? -1 : 1;
      const hx = side * rig.legX * cosY, hy = hipY, hz = side * rig.legX * sinY;
      const tbx = szz, tby = -cz * ca, tbz = -cz * sa;
      const sbx = ck * szz, sby = -ck * cz * ca + sk * sa, sbz = -ck * cz * sa - sk * ca;
      const tx = tbx * cosY - tbz * sinY, ty = tby, tz = tbx * sinY + tbz * cosY;
      const shx = sbx * cosY - sbz * sinY, shy = sby, shz = sbx * sinY + sbz * cosY;
      const kx = hx + rig.thighLen * tx, ky = hy + rig.thighLen * ty, kz = hz + rig.thighLen * tz;
      const ax = kx + rig.shinLen * shx, ay = ky + rig.shinLen * shy, az = kz + rig.shinLen * shz;
      legData.push({ hx, hy, hz, tx, ty, tz, kx, ky, kz, shx, shy, shz, ax, ay, az });
    }
  }
  for (let i = 0; i < p.length; i += 3) {
    const x0 = rest[i] * sx, y0 = rest[i + 1] * sy, z0 = rest[i + 2] * sz;
    const yw = y0 + my;
    const h = free ? c.pivot - y0 : hipY - yw;
    const w = clamp(h / c.reach, 0, 1);
    if (!w) { p[i] = rest[i]; p[i + 1] = rest[i + 1]; p[i + 2] = rest[i + 2]; continue; }
    const ang = Math.atan2(x0, z0);
    const fold = 1 + w * (0.05 * pace * Math.sin(ang * 6 + phase) + breeze * Math.sin(ang * 3 + phase));
    let xw = x0 * fold + mx + 0.028 * w * w * pace * Math.sin(phase);
    let zw = z0 * fold + mz - trail * w * w * (0.16 + 0.045 * Math.sin(phase + x0 * 11));
    if (!free) {
      const rx = xw - mx, rz = zw - mz, rad = Math.hypot(rx, rz);
      const dx = rad > 1e-5 ? rx / rad : 0, dz = rad > 1e-5 ? rz / rad : 1;
      let reach = -Infinity;
      for (const g of legData) {
        // thigh
        let dy = g.ky - g.hy;
        if (Math.abs(dy) > 1e-4) {
          const t = (yw - g.hy) / dy;
          if (t >= 0 && t <= 1) {
            const cx = g.hx + (g.kx - g.hx) * t, cz = g.hz + (g.kz - g.hz) * t;
            reach = Math.max(reach, legReach(dx, dz, cx, cz, g.tx, g.ty, g.tz, rig.thighR, rig.margin));
          }
        }
        // shin
        dy = g.ay - g.ky;
        if (Math.abs(dy) > 1e-4) {
          const t = (yw - g.ky) / dy;
          if (t >= 0 && t <= 1) {
            const cx = g.kx + (g.ax - g.kx) * t, cz = g.kz + (g.az - g.kz) * t;
            reach = Math.max(reach, legReach(dx, dz, cx, cz, g.shx, g.shy, g.shz, rig.shinR, rig.margin));
          }
        }
      }
      if (reach > rad) {
        const target = c.ringRadius ? rad + Math.max(0, reach - c.ringRadius) : reach;
        xw = mx + dx * target; zw = mz + dz * target;
      }
    }
    p[i] = (xw - mx) / sx;
    p[i + 1] = rest[i + 1];
    p[i + 2] = (zw - mz) / sz;
  }
  attr.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

// Pose every garment on a fighter from its current legs (walking, crouched, mounted or swimming).
function poseRobes(m, pace = 0, phase = 0, trail = 0, breeze = 0) {
  if (!m || !m.robes || !m.legs) return;
  const legs = m.legs.map((leg, i) => [leg.rotation.x, m.knees[i].rotation.x, leg.rotation.z || 0]);
  const opts = { hipY: m.legs[0].position.y - (m.hips ? m.hips.position.y : 0), yaw: m.hips ? m.hips.rotation.y : 0 };
  for (const r of m.robes) flutter(r.mesh, r.free ? ZERO_LEGS : legs, pace, phase, trail * (r.trail ?? 0.55), breeze, opts);
}
