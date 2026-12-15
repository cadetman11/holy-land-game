'use strict';
/* Ships as they were built on the Great Sea in these years: a curved plank hull rising to a high stem and stern,
   a deck, two steering oars over the quarters and one great three-cornered sail on a slanting yard. Each ship is
   a list of small shapes, so that the same builder serves your boat, the pirates and the ships in harbour. */
const Shipyard = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const DECK = 1.5, HALF = 7.4, BEAM = 2.3, MAST = 0.6;
  // the lines of the hull at a station, s running from the stern (-1) to the bow (1)
  const beam = s => BEAM * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.6)), 0.7) + 0.06;
  const sheer = s => 1.95 + (s > 0 ? 1.45 : 1.15) * Math.pow(Math.abs(s), 3);
  const keel = s => -0.95 + 1.7 * Math.pow(Math.abs(s), 4);
  const hull = (s, t, side) => V(side * beam(s) * Math.pow(Math.sin(t * Math.PI / 2), 0.55), keel(s) + (sheer(s) - keel(s)) * Math.pow(1 - Math.cos(t * Math.PI / 2), 0.8), s * HALF);
  // how wide the deck is where it meets the planks
  const inside = s => {
    for (let t = 0.3; t < 1; t += 0.02) if (hull(s, t, 1).y >= DECK) return Math.max(0.05, hull(s, t, 1).x - 0.08);
    return 0.1;
  };
  function shell(points) {   // triangles seen from either side
    const pos = [];
    for (let i = 0; i < points.length; i += 3) for (const k of [0, 1, 2, 0, 2, 1]) pos.push(points[i + k].x, points[i + k].y, points[i + k].z);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }
  const quad = (list, a, b, c, d) => list.push(a, b, c, a, c, d);
  const rod = (from, to, r, r2 = r, n = 6) => {
    const way = to.clone().sub(from), g = new THREE.CylinderGeometry(r2, r, way.length(), n);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.normalize())));
    const mid = from.clone().add(to).multiplyScalar(0.5);
    return g.translate(mid.x, mid.y, mid.z);
  };
  const tube = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 5, false);
  const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

  /* opts: sail colour, stripe colour, plank colours, trim; oars and shields for a galley; cargo on deck */
  function parts(opts = {}) {
    const { sail = 0xe8dcc0, stripe = null, planks = [0x7a5030, 0x6a4326], trim = 0x8a2f22, oars = false, shields = false, cargo = true } = opts;
    const out = [], put = (geo, color, kind = 'wood', role = '') => out.push({ geo, color, kind, role });
    const N = 28, T = 9, at = i => -1 + 2 * i / N;
    // the planks, strake by strake, with a dark wale below a painted top strake
    for (let k = 0; k < T; k++) {
      const tri = [];
      for (const side of [-1, 1]) for (let i = 0; i < N; i++)
        quad(tri, hull(at(i), k / T, side), hull(at(i + 1), k / T, side), hull(at(i + 1), (k + 1) / T, side), hull(at(i), (k + 1) / T, side));
      put(shell(tri), k === T - 1 ? trim : k === T - 3 ? 0x3a2414 : planks[k % 2]);
    }
    // deck boards, laid fore and aft
    const boards = 8;
    for (let b = 0; b < boards; b++) {
      const tri = [], u0 = b / boards * 2 - 1, u1 = (b + 1) / boards * 2 - 1;
      for (let i = 0; i < 20; i++) {
        const a = -0.9 + i * 0.09, c = a + 0.09, wa = inside(a), wc = inside(c);
        quad(tri, V(u0 * wa, DECK, a * HALF), V(u0 * wc, DECK, c * HALF), V(u1 * wc, DECK, c * HALF), V(u1 * wa, DECK, a * HALF));
      }
      put(shell(tri), [0xa27c50, 0x93704a, 0xab8558][b % 3]);
    }
    const along = (t, side, from = -1, to = 1) => Array.from({ length: 17 }, (_, i) => hull(from + (to - from) * i / 16, t, side));
    for (const side of [-1, 1]) {
      put(tube(along(1, side), 0.09), 0x4a2e18);
      put(tube(along(7 / T, side), 0.07), 0x33200f);
      for (let s = -0.62; s <= 0.63; s += 0.155) put(rod(V(side * (inside(s) - 0.03), DECK, s * HALF), hull(s, 1, side), 0.05), 0x5a3a1c);   // the frames
    }
    // stem and sternpost, carried high
    for (const e of [-1, 1]) {
      const top = e > 0 ? 4.5 : 4.1;
      put(tube([V(0, -0.9, e * HALF * 0.55), V(0, -0.35, e * HALF * 0.86), V(0, 1.3, e * HALF), V(0, sheer(1) + 0.2, e * (HALF + 0.35)), V(0, top, e * (HALF + 0.05))], 0.15), 0x3a2414);
      put(new THREE.SphereGeometry(0.2, 8, 6).translate(0, top + 0.05, e * (HALF + 0.05)), trim);
    }
    put(rod(V(0, -0.98, -4), V(0, -0.98, 4), 0.1), 0x2a1a0e);
    // the helmsman's little deck in the stern, railed
    put(boxAt(2.3, 0.14, 1.5, 0, 2.35, -5.3), 0x93704a);
    for (const x of [-1.1, 1.1]) for (const z of [-4.6, -5.95]) put(boxAt(0.1, 1.55, 0.1, x * (z < -5 ? 0.75 : 1), 2.25, z), 0x4a2e18);
    for (const x of [-1, 1]) put(rod(V(x * 1.1, 3.0, -4.6), V(x * 0.82, 3.0, -5.95), 0.05), 0x4a2e18);
    put(rod(V(-0.82, 3.0, -5.95), V(0.82, 3.0, -5.95), 0.05), 0x4a2e18);
    // two steering oars over the quarters
    for (const side of [-1, 1]) {
      const head = V(side * 1.55, 3.1, -4.5), foot = V(side * 2.35, -0.7, -6.6);
      put(rod(head, foot, 0.08), 0x5a3a1c);
      put(boxAt(0.09, 1.5, 0.55, 0, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(0.5)).translate(side * 2.33, -0.55, -6.5), 0x5a3a1c);
      put(rod(head, V(side * 0.9, 3.15, -4.5), 0.04), 0x5a3a1c);   // the tiller
    }
    // the mast, the slanting yard and the sail, swung a little across the ship so that it draws
    const top = V(0, 10.4, MAST + 0.3);
    put(rod(V(0, DECK - 0.2, MAST), top, 0.2, 0.11, 9), 0x6a4a2c);
    put(boxAt(0.55, 0.35, 0.55, 0, DECK + 0.15, MAST), 0x4a2e18);
    const swing = p => { const x = p.x, z = p.z - MAST, c = Math.cos(0.42), n = Math.sin(0.42); return V(x * c + z * n, p.y, MAST - x * n + z * c); };
    const tack = V(0, 4.3, 5.9), peak = V(0, 12.2, -3.9), clew = V(0, 3.9, -3.7);
    put(rod(swing(tack.clone().add(V(0, -0.15, 0.3))), swing(peak.clone().add(V(0, 0.15, -0.3))), 0.11, 0.07), 0x6a4a2c);
    const M = 12, cloth = (i, j) => {   // i from the yard toward the clew, j along the yard
      const u = i / M, v = j / M, w = 1 - u - v;
      const p = V(0, 0, 0).addScaledVector(clew, u).addScaledVector(peak, v).addScaledVector(tack, w);
      p.x = 27 * Math.max(0, u + 0.04) * v * w * 1.5 + 6 * v * w * 0.4;
      return swing(p);
    };
    const bands = [[], []];
    for (let i = 0; i < M; i++) for (let j = 0; j < M - i; j++) {
      const list = bands[stripe === null ? 0 : (j >> 1) % 2];
      list.push(cloth(i, j), cloth(i + 1, j), cloth(i, j + 1));
      if (j < M - i - 1) list.push(cloth(i + 1, j), cloth(i + 1, j + 1), cloth(i, j + 1));
    }
    put(shell(bands[0]), sail, 'cloth', 'sail');
    if (bands[1].length) put(shell(bands[1]), stripe, 'cloth', 'sail');
    for (let j = 2; j < M; j += 2) put(tube(Array.from({ length: M - j + 1 }, (_, i) => cloth(i, j)).concat(), 0.018, 10), 0x8a7650, 'cloth', 'sail');   // seams
    // the furled cloth and its lashings on the yard
    for (let k = 1; k < 9; k++) {
      const p = swing(tack.clone().lerp(peak, k / 9));
      put(new THREE.SphereGeometry(0.17, 6, 5).scale(1, 1, 1.5).translate(p.x, p.y, p.z), 0xcdbf9a, 'cloth');
    }
    // the rigging
    const rope = 0x3a2c1c;
    put(rod(top, V(0, 4.3, HALF + 0.1), 0.025), rope);
    for (const side of [-1, 1]) for (const z of [-1.2, -2.6]) put(rod(top, hull(z / HALF, 1, side), 0.022), rope);
    put(rod(swing(peak), V(0.4, 3.0, -5.9), 0.02), rope);
    put(rod(swing(clew), V(1.2, DECK + 0.6, -4.4), 0.02), rope, 'wood', 'sail');
    put(rod(swing(tack), V(0, sheer(0.82), 0.82 * HALF), 0.03), rope);
    // a pennant at the masthead
    put(shell([V(0, 10.7, 0.9), V(0, 10.35, 0.9), V(0.15, 10.45, -0.6)]), trim, 'cloth');
    put(rod(top, V(0, 10.8, 0.9), 0.04), 0x6a4a2c);
    // an anchor at the bow and a coil of rope
    put(rod(V(1.35, 2.5, 4.9), V(1.35, 1.1, 4.9), 0.06), 0x2e2a28);
    put(new THREE.TorusGeometry(0.42, 0.06, 5, 12, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(1.38, 1.45, 4.9), 0x2e2a28);
    put(new THREE.TorusGeometry(0.34, 0.09, 6, 14).rotateX(Math.PI / 2).translate(-0.7, DECK + 0.09, 3.3), 0x8a7650, 'cloth');
    if (cargo) {
      for (const [x, z] of [[-0.55, 4.4], [0.15, 4.85], [0.6, 4.1]]) {
        put(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 10).translate(x, DECK + 0.4, z), 0x7a5a30);
        for (const y of [0.18, 0.62]) put(new THREE.TorusGeometry(0.31, 0.025, 4, 12).rotateX(Math.PI / 2).translate(x, DECK + y, z), 0x33261a);
      }
      put(boxAt(0.7, 0.55, 0.7, -0.9, DECK + 0.28, -3.9), 0x93704a);
      put(boxAt(0.5, 0.4, 0.5, -0.85, DECK + 0.75, -3.85), 0x805c38);
      for (const z of [-0.9, -1.45]) put(new THREE.LatheGeometry([[0.04, 0], [0.16, 0.14], [0.25, 0.45], [0.19, 0.68], [0.08, 0.76], [0.1, 0.9]].map(p => new THREE.Vector2(...p)), 9).translate(1.45, DECK, z), 0xb0603a);
    }
    if (oars) for (const side of [-1, 1]) for (let k = 0; k < 7; k++) {
      const z = -3.9 + k * 1.15, foot = V(side * 4.7, -0.15, z - 0.5);
      put(rod(V(side * 1.5, 1.85, z + 0.12), foot, 0.055), 0x8a6a42, 'wood', 'oar');
      put(boxAt(0.75, 0.06, 0.28, foot.x, foot.y, foot.z), 0x8a6a42, 'wood', 'oar');
    }
    if (shields) for (const side of [-1, 1]) for (let k = 0; k < 6; k++) {
      const s = -0.45 + k * 0.18, x = side * (beam(s) + 0.07);
      put(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14).rotateZ(Math.PI / 2).translate(x, 1.95, s * HALF), [0x6a1c14, 0x2b2624][k % 2]);
      put(new THREE.SphereGeometry(0.1, 6, 5).translate(x + side * 0.06, 1.95, s * HALF), 0x8a8a90);
    }
    if (shields) put(rod(V(0, 0.7, HALF - 0.4), V(0, 0.9, HALF + 1.7), 0.2, 0.03), 0x33261a);   // the beak
    return out;
  }

  // the parts of one material gathered into one mesh, each keeping its own colour
  const skins = {};
  function skin(kind) {
    if (skins[kind]) return skins[kind];
    const k = KINDS[kind], opts = { vertexColors: true, roughness: k.rough, metalness: 0, envMapIntensity: 0.25 };
    if (k.map) Object.assign(opts, { map: TEX[k.map], bumpMap: TEX[k.map], bumpScale: 0.03 });
    return skins[kind] = new THREE.MeshStandardMaterial(opts);
  }
  function mesh(list, kind, parent) {
    const pos = [], nor = [], col = [], uv = [], s = KINDS[kind].scale || 1;
    for (const part of list) {
      const g = part.geo.index ? part.geo.toNonIndexed() : part.geo, c = linear(part.color);
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i);
        pos.push(x, y, z); nor.push(nx, ny, n.getZ(i)); col.push(c.r, c.g, c.b);
        if (Math.abs(ny) > 0.7) uv.push(x / s, z / s); else uv.push((Math.abs(nx) > 0.7 ? z : x) / s, y / s);
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, data, size] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    const m = new THREE.Mesh(g, skin(kind));
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  // a ship of her own, to be moved about: userData.sail and userData.oars can be hidden
  function make(opts) {
    const all = parts(opts), group = new THREE.Group();
    for (const role of ['', 'sail', 'oar']) {
      const own = all.filter(p => p.role === role);
      if (!own.length) continue;
      let home = group;
      if (role) { home = new THREE.Group(); group.add(home); group.userData[role === 'oar' ? 'oars' : 'sail'] = home; }
      for (const kind of ['wood', 'cloth']) { const list = own.filter(p => p.kind === kind); if (list.length) mesh(list, kind, home); }
    }
    return group;
  }
  /* Ships for sale at the yards: cargo in loads, speed against a fair wind, size on the water. Prices in silver. */
  const SHIPS = {
    skiff:   { name: 'Fishing skiff', price: 0, cap: 6, top: 0.82, scale: 0.56, sail: 0xcfc0a0, stripe: null, trim: 0x8a5a3a, about: 'A small open boat: a few loads along the coast, and through the river mouths.' },
    felucca: { name: 'Felucca', price: 220, cap: 12, top: 0.95, scale: 0.76, sail: 0xe8dcc0, stripe: 0x2f4a7a, trim: 0x2f4a7a, about: 'A nimble lateen-rigged boat for river and shore. Twice the skiff’s hold, and quicker.' },
    qarib:   { name: 'Coastal qarib', price: 520, cap: 24, top: 1.0, scale: 0.95, sail: 0xd9cdae, stripe: 0x9a3b2c, trim: 0x8a2f22, about: 'The merchant dhow of the Levantine coast. Room for twenty-four loads.' },
    cog:     { name: 'Frankish cog', price: 1050, cap: 36, top: 1.06, scale: 1.08, sail: 0xf2eee2, stripe: 0x8a2a24, trim: 0x8a2a24, about: 'A stout round ship of the Italian quarters: steady in a sea, with a deep hold.' },
    galley:  { name: 'Pilgrim galley', price: 1850, cap: 28, top: 1.22, scale: 1.1, sail: 0xe8d6b0, stripe: 0x243a63, trim: 0x243a63, oars: true, shields: true, about: 'Long and fast, with oars when the wind fails. The lord of a quick passage.' },
    dhow:    { name: 'Great dhow', price: 2900, cap: 54, top: 0.94, scale: 1.28, sail: 0xd8b06a, stripe: 0x6a2a24, trim: 0x6a2a24, about: 'A deep-sea trader with a hold for fifty-four loads. Slow, but she pays for herself.' },
  };
  return { parts, make, DECK, SHIPS };
})();
