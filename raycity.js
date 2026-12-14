'use strict';
/* What the rays are cast against beyond the screen: every building near you as a box, and every person as an
   upright cylinder, packed into textures the graphics card can search. */
const RayCity = (() => {
  const CELL = 5, N = 32, PER = 12, MOST = 2048, PEOPLE = 10;
  const boxData = new Float32Array(MOST * 3 * 4), gridData = new Float32Array(PER * N * N * 4);
  const tex = (data, w, h) => {
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    return t;
  };
  const uniforms = {
    boxMap: { value: tex(boxData, 3, MOST) }, gridMap: { value: tex(gridData, PER, N * N) },
    gridAt: { value: new THREE.Vector2() }, indoors: { value: 0 }, sunPower: { value: 1 }, people: { value: Array.from({ length: PEOPLE }, () => new THREE.Vector4(0, -99, 0, 0)) },
  };
  let at = null, room = null;

  // the boxes: whole houses, except the one you are in, which is its walls and roof
  function gather(cx, cz, inside) {
    const reach = CELL * N / 2 + 6, list = [];
    const near = (x, z, r) => Math.abs(x - cx) - r < reach && Math.abs(z - cz) - r < reach;
    const stone = linear(0xd9c09a);
    for (const s of solids) {
      if (!near(s.x, s.z, s.hx + s.hz)) continue;
      if (s.wall && !(inside && Math.abs(s.x - inside.x) <= inside.w / 2 && Math.abs(s.z - inside.z) <= inside.d / 2)) continue;
      if (s.h < 0.4) continue;
      list.push([s.x, s.z, s.cos, s.sin, s.hx, s.hz, s.y0, s.h, stone]);
    }
    for (const h of shells) {
      if (!near(h.x, h.z, h.w)) continue;
      list.push([h.x, h.z, 1, 0, h.w / 2, h.d / 2, (h.base || 0) + (h === inside ? h.h - 0.2 : 0), (h.base || 0) + h.h, linear(h.color)]);
    }
    return list.slice(0, MOST);
  }
  function build(cx, cz, inside) {
    const list = gather(cx, cz, inside), x0 = cx - CELL * N / 2, z0 = cz - CELL * N / 2, filled = new Uint8Array(N * N);
    gridData.fill(0);
    list.forEach(([x, z, cos, sin, hx, hz, y0, y1, c], i) => {
      boxData.set([x, z, cos, sin, hx, hz, y0, y1, c.r, c.g, c.b, 0], i * 12);
      const ex = Math.abs(cos) * hx + Math.abs(sin) * hz, ez = Math.abs(sin) * hx + Math.abs(cos) * hz;
      for (let j = Math.max(0, Math.floor((z - ez - z0) / CELL)); j <= Math.min(N - 1, Math.floor((z + ez - z0) / CELL)); j++) {
        for (let k = Math.max(0, Math.floor((x - ex - x0) / CELL)); k <= Math.min(N - 1, Math.floor((x + ex - x0) / CELL)); k++) {
          const cell = j * N + k;
          if (filled[cell] < PER) gridData[(cell * PER + filled[cell]++) * 4] = i + 1;
        }
      }
    });
    uniforms.gridAt.value.set(x0, z0);
    uniforms.boxMap.value.needsUpdate = uniforms.gridMap.value.needsUpdate = true;
  }

  function update() {
    const p = player.model.root.position, inside = inHouse(p.x, p.z) || null;
    if (!at || Math.hypot(p.x - at.x, p.z - at.z) > 20 || inside !== room) {
      at = { x: p.x, z: p.z }; room = inside;
      build(p.x, p.z, inside);
    }
    uniforms.indoors.value = inside ? 1 : 0;
    // the people nearest the eye
    const c = camera.position, near = [];
    const take = (o, tall) => { if (o.visible === false) return; const d = o.position.distanceToSquared(c); if (d < 900) near.push([d, o.position, tall]); };
    take(player.model.root, 1.75);
    for (const f of folk) take(f.root, f.role === 'child' ? 1.15 : 1.75);
    for (const f of Battle.list) if (f.model && f.state !== 'dead') take(f.model.root, 1.8);
    near.sort((a, b) => a[0] - b[0]);
    uniforms.people.value.forEach((v, i) => near[i] ? v.set(near[i][1].x, near[i][1].y, near[i][1].z, near[i][2]) : v.set(0, -99, 0, 0));
  }

  // the search itself, in the graphics card's language
  const glsl = `
    uniform sampler2D boxMap, gridMap; uniform vec2 gridAt; uniform vec4 people[${PEOPLE}];
    // nearest thing along a ray: its distance (or far), with its colour and the way its face looks
    float castRay(vec3 o, vec3 d, float far, out vec3 colour, out vec3 face) {
      float best = far; colour = vec3(0.3, 0.24, 0.16); face = vec3(0.0, 1.0, 0.0);
      if (d.y < -0.001 && o.y > 0.0) best = min(best, -o.y / d.y);   // the ground
      vec2 g = (o.xz - gridAt) / ${CELL}.0, dir = d.xz;
      dir.x = abs(dir.x) < 0.0001 ? 0.0001 : dir.x; dir.y = abs(dir.y) < 0.0001 ? 0.0001 : dir.y;
      ivec2 cell = ivec2(floor(g)), stepTo = ivec2(sign(dir));
      vec2 span = abs(${CELL}.0 / dir), next = (vec2(cell) + max(sign(dir), 0.0) - g) * ${CELL}.0 / dir;
      for (int walk = 0; walk < 6; walk++) {
        if (cell.x < 0 || cell.y < 0 || cell.x >= ${N} || cell.y >= ${N}) break;
        for (int k = 0; k < ${PER}; k++) {
          int id = int(texelFetch(gridMap, ivec2(k, cell.y * ${N} + cell.x), 0).r) - 1;
          if (id < 0) break;
          vec4 a = texelFetch(boxMap, ivec2(0, id), 0), b = texelFetch(boxMap, ivec2(1, id), 0);
          vec2 rel = o.xz - a.xy;
          vec3 lo = vec3(rel.x * a.z - rel.y * a.w, o.y, rel.x * a.w + rel.y * a.z);
          vec3 ld = vec3(dir.x * a.z - dir.y * a.w, d.y == 0.0 ? 0.0001 : d.y, dir.x * a.w + dir.y * a.z);
          vec3 half3 = vec3(b.x, (b.w - b.z) * 0.5, b.y); lo.y -= (b.w + b.z) * 0.5;
          vec3 t0 = (-half3 - lo) / ld, t1 = (half3 - lo) / ld, tn = min(t0, t1), tf = max(t0, t1);
          float enter = max(tn.x, max(tn.y, tn.z)), leave = min(tf.x, min(tf.y, tf.z));
          if (enter < leave && enter > 0.0 && enter < best) {
            best = enter; colour = texelFetch(boxMap, ivec2(2, id), 0).rgb;
            vec3 n = enter == tn.x ? vec3(-sign(ld.x), 0.0, 0.0) : enter == tn.y ? vec3(0.0, -sign(ld.y), 0.0) : vec3(0.0, 0.0, -sign(ld.z));
            face = vec3(n.x * a.z + n.z * a.w, n.y, -n.x * a.w + n.z * a.z);
          }
        }
        float edge = min(next.x, next.y);
        if (edge > best) break;
        if (next.x < next.y) { next.x += span.x; cell.x += stepTo.x; } else { next.y += span.y; cell.y += stepTo.y; }
      }
      for (int i = 0; i < ${PEOPLE}; i++) {   // people: upright cylinders
        vec4 p = people[i];
        vec2 rel = o.xz - p.xz;
        float qa = dot(d.xz, d.xz), qb = dot(rel, d.xz), qc = dot(rel, rel) - 0.075, disc = qb * qb - qa * qc;
        if (disc <= 0.0 || qc <= 0.02) continue;   // missed, or the point is on this very person
        float t = (-qb - sqrt(disc)) / qa, y = o.y + d.y * t - p.y;
        if (t > 0.0 && t < best && y > 0.0 && y < p.w) { best = t; colour = vec3(0.16, 0.12, 0.1); face = normalize(vec3(rel.x + d.x * t, 0.0, rel.y + d.z * t)); }
      }
      return best;
    }`;
  return { uniforms, update, glsl };
})();
