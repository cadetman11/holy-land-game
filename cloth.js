'use strict';
/* Clothes that move. A skirt, robe or cloak keeps its cut and is bent afresh as its wearer moves:
   the legs push it out, the hem ripples, and it trails behind. */
// pivot: the height of the hips, in the garment's own measure; reach: how far down it hangs from them
function garment(mesh, pivot, reach) {
  const g = mesh.geometry;
  mesh.userData.cloth = { pivot, reach, rest: Float32Array.from(g.attributes.position.array), still: true };
  return mesh;
}
// legs: [thigh, knee] angles of the leg on the garment's -x side and of the one on +x. pace: 0 standing, 1 walking
function flutter(mesh, legs, pace, phase, trail, breeze = 0) {
  const c = mesh.userData.cloth, still = pace < 0.02 && trail < 0.02 && !breeze && legs.every(l => Math.abs(l[0]) < 0.03 && Math.abs(l[1]) < 0.03);
  if (still && c.still) return;
  c.still = still;
  const attr = mesh.geometry.attributes.position, p = attr.array, rest = c.rest;
  const [[a0, k0], [a1, k1]] = legs;
  const s0 = Math.sin(a0), t0 = Math.sin(a0 + k0), s1 = Math.sin(a1), t1 = Math.sin(a1 + k1);
  for (let i = 0; i < p.length; i += 3) {
    const x = rest[i], y = rest[i + 1], z = rest[i + 2];
    const h = c.pivot - y, w = clamp(h / c.reach, 0, 1);
    if (!w) continue;
    // how far forward each leg has come at this height
    const thigh = Math.min(h, 0.44), shin = Math.max(0, h - 0.44);
    const z0 = -(thigh * s0 + shin * t0), z1 = -(thigh * s1 + shin * t1);
    const side = clamp(0.5 + x / 0.22, 0, 1), r = Math.hypot(x, z) || 1, facing = z / r;
    const own = z0 + (z1 - z0) * side;
    const push = facing > 0 ? Math.max(0, own) * facing + Math.min(0, own) * 0.22 : Math.min(0, own) * -facing + Math.max(0, own) * 0.22;
    const fold = 1 + w * (0.075 * pace * Math.sin(Math.atan2(x, z) * 6 + phase * 2) + breeze * Math.sin(Math.atan2(x, z) * 3 + phase));
    const dz = push * 0.95 * w ** 0.35 - trail * w * w * (0.16 + 0.045 * Math.sin(phase * 2 + x * 11));
    p[i] = x * fold + 0.028 * w * w * pace * Math.sin(phase);
    p[i + 2] = z * fold + dz;
    p[i + 1] = y + Math.abs(dz) * 0.14 * w;
  }
  attr.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}
