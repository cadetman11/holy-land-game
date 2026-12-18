'use strict';
/* Ships as they were built on the Great Sea in these years: a curved plank hull rising to a high stem and stern,
   a laid deck with castles and cargo, two steering oars over the quarters, and one great lateen sail on a slanted,
   curved yard. The sail is real cloth in the builder's hands: it rolls up along the yard when lowered, swings
   across the deck with the sheet, and bellies and flutters with the wind. One builder serves your boat, the
   pirates, the ships in harbour and the fleets at sea. */
const Shipyard = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const DECK = 1.5, HALF = 7.4, MAST = 0.6;
  const MAST_TOP = 12.0, SWING_REST = 0.34, NEST_Y = 10.95, SHROUD_TOP = 10.70;
  // each kind of ship has her own hull lines, planking and colours
  const STYLES = {
    skiff:   { beam: 1.92, sheer: 1.66, bow: 0.92, stern: 0.72, keel: -0.50, rise: 1.10, p: 3.0, pow: 2.8, pow2: 0.62, planks: [0x8a6a44, 0x7b5c38] },
    felucca: { beam: 1.98, sheer: 1.78, bow: 1.22, stern: 0.98, keel: -0.72, rise: 1.40, p: 3.0, planks: [0x9a7448, 0x88633c] },
    qarib:   { beam: 2.34, sheer: 1.95, bow: 1.42, stern: 1.28, keel: -0.95, rise: 1.70, p: 2.8, planks: [0x7c5332, 0x6a4326] },
    cog:     { beam: 2.72, sheer: 1.95, bow: 1.15, stern: 1.22, keel: -1.22, rise: 1.55, p: 2.1, pow: 2.1, pow2: 0.78, planks: [0x6b4526, 0x5c3a1e] },
    galley:  { beam: 1.86, sheer: 1.95, bow: 1.28, stern: 1.50, keel: -0.82, rise: 1.50, p: 3.4, pow: 3.0, pow2: 0.62, planks: [0x7a5434, 0x684428] },
    dhow:    { beam: 2.50, sheer: 1.95, bow: 1.50, stern: 1.70, keel: -1.05, rise: 1.65, p: 2.7, planks: [0x6e4a2a, 0x5d3c20] },
  };
  const styleOf = type => STYLES[type] || STYLES.qarib;
  let ST = STYLES.qarib;
  const withStyle = (type, fn) => { const was = ST; ST = styleOf(type); try { return fn(); } finally { ST = was; } };
  // the lines of the hull at a station, s running from the stern (-1) to the bow (1)
  const beam = s => ST.beam * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), ST.pow || 2.6)), ST.pow2 || 0.7) + 0.06;
  const sheer = s => ST.sheer + (s > 0 ? ST.bow : ST.stern) * Math.pow(Math.abs(s), ST.p || 3);
  const keel = s => ST.keel + ST.rise * Math.pow(Math.abs(s), 4);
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
  const tube = (pts, r, n = 24, radial = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, radial, false);
  const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const ballAt = (r, x, y, z, sc = 1) => new THREE.SphereGeometry(r, 7, 5).scale(sc, sc, sc).translate(x, y, z);
  const latheAt = (prof, x, y, z, seg = 10) => new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg).translate(x, y, z);
  const ringAt = (r, tubeR, x, y, z) => new THREE.TorusGeometry(r, tubeR, 4, 12).rotateX(Math.PI / 2).translate(x, y, z);

  /* ---------- the rig's geometry: yard, curved lateen sail, cloth points ---------- */
  function rigGeo(opts, lod) {
    const square = opts.type === 'cog' || opts.rig === 'square';   // the cog carries a square sail on a level yard
    const R = square ? (lod ? 5 : 16) : (lod ? 4 : 10), K = square ? (lod ? 5 : 12) : (lod ? 6 : 14);
    const A0 = square ? V(-3.15, 9.55, 0) : V(0, 4.05, 5.05), B0 = square ? V(3.15, 9.55, 0) : V(0, 11.25, -4.45), C0 = square ? V(0, 2.55, 0) : V(0, 3.35, -3.0);
    const yardAt = t => {
      if (square) { const x = A0.x + (B0.x - A0.x) * t; return V(x, A0.y + 0.24 * Math.cos(Math.PI * (t - 0.5) * 1.1) - 0.04, 0); }
      const p = A0.clone().lerp(B0, t); p.y += 0.24 * Math.sin(Math.PI * t); p.z += 0.16 * Math.sin(Math.PI * t); return p;
    };
    const u0 = square ? 0.03 : 0.035, u1 = 0.965;
    const yardU = u => yardAt(u0 + (u1 - u0) * u);
    const sailColor = opts.sail ?? 0xe8dcc0, stripe = opts.stripe ?? null;
    function colorHexAt(u, t) {
      if (stripe === null) return t > 0.9 ? shadeHex(sailColor, 0.82) : sailColor;
      if (square) {   // a red cross on a pale cog sail
        const inV = Math.abs(u - 0.5) < 0.09 && t > 0.08 && t < 0.92, inH = Math.abs(t - 0.43) < 0.085 && u > 0.1 && u < 0.9;
        return t > 0.93 || inV || inH ? stripe : sailColor;
      }
      const band = Math.floor(u * 6.0001);
      if (t > 0.9 || band === 1 || band === 4) return stripe ?? shadeHex(sailColor, 0.78);
      return sailColor;
    }
    const colCache = new Map();
    function colorAt(u, t) {
      const hex = colorHexAt(u, t);
      let c = colCache.get(hex);
      if (!c) { c = linear(hex); colCache.set(hex, c); }
      return c;
    }
    // p in rig-local space: the mast stands at x = 0, z = 0
    function clothPoint(u, t, st) {
      const onYard = yardU(u);
      let p;
      if (square) {
        const w = 0.5 + (u - 0.5) * 0.94;
        p = V(onYard.x * w, onYard.y - 0.04 + (C0.y - onYard.y) * t, 0);
        const env = Math.pow(Math.sin(Math.PI * Math.max(0.02, Math.min(0.98, u))), 0.7) * Math.sin(Math.PI * Math.min(1, Math.max(0.04, t * 0.86 + 0.08)));
        p.z += st.billow * env * 1.05;                              // the wind bellies the sail forward
        p.y -= 0.18 * t * t * Math.sin(Math.PI * u);
        p.z += (Math.sin(st.time * 4.6 + u * 8 + t * 5) * 0.05 + Math.sin(st.time * 7.1 - u * 5 + t * 10) * 0.02) * env * st.force;
      } else {
        p = onYard.clone().lerp(C0, t);
        const env = Math.sin(Math.PI * t) * Math.pow(Math.sin(Math.PI * Math.max(0.02, Math.min(0.98, u))), 0.72);
        p.x += st.lee * st.billow * (env * 1.25 + 0.2 * Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * u));
        p.y -= 0.32 * t * t * Math.sin(Math.PI * u);                 // the foot sags in a round
        p.x += (Math.sin(st.time * 4.6 + u * 9 + t * 6) * 0.05 + Math.sin(st.time * 7.1 - u * 5 + t * 11) * 0.022) * env * st.force;
      }
      const h = Math.max(0, Math.min(1, st.hoist));
      if (h < 0.999) {
        const k = 1 - h, gather = onYard.clone();
        gather.y -= 0.15 + 0.08 * Math.sin(Math.PI * u);
        gather.z += 0.03 * Math.sin(u * 23);
        gather.x += st.lee * (0.10 * Math.sin(u * 31.4) + 0.05 * k * Math.sin(t * 14 + u * 18));
        p.lerp(gather, k);
      }
      return p;
    }
    return { R, K, A0, B0, C0, yardAt, yardU, u0, u1, sailColor, stripe, square, colorAt, colorHexAt, clothPoint };
  }
  // darken / lighten a hex colour by a factor (no colour management assumptions)
  function shadeHex(hex, f) {
    const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
    return (Math.round(Math.min(255, r * f)) << 16) | (Math.round(Math.min(255, g * f)) << 8) | Math.round(Math.min(255, b * f));
  }

  /* ---------- the hull, deck, castles, mast, cargo, oars and shields ---------- */
  function hullAll(opts = {}) {
    const type = opts.type && STYLES[opts.type] ? opts.type : (opts.open ? 'felucca' : opts.shields ? 'galley' : 'qarib');
    ST = styleOf(type);
    const style = ST;
    const { sail = 0xe8dcc0, stripe = null, planks = style.planks, trim = 0x8a2f22,
      oars = false, shields = false, cargo = true, open = false, lod = false } = opts;
    const out = [], put = (geo, color, kind = 'wood', role = '', oar = null) => out.push({ geo, color, kind, role, oar });
    const N = lod ? 13 : 32, T = lod ? 5 : 10, at = i => -1 + 2 * i / N;
    // the planks, strake by strake, with a dark wale below a painted top strake
    for (let k = 0; k < T; k++) {
      const tri = [];
      for (const side of [-1, 1]) for (let i = 0; i < N; i++)
        quad(tri, hull(at(i), k / T, side), hull(at(i + 1), k / T, side), hull(at(i + 1), (k + 1) / T, side), hull(at(i), (k + 1) / T, side));
      const col = k === T - 1 ? trim : k === T - 2 ? 0x8a6a3e : k === T - 4 ? 0x35200f : planks[(k + (k > T - 5 ? k : 0)) % 2];
      put(shell(tri), col);
    }
    // the cog is clinker built: raised lapstrakes run the length of her round sides
    if (type === 'cog' && !lod) {
      for (let k = 1; k < T - 1; k += 2) for (const side of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 22; i++) { const s = -0.94 + 1.88 * i / 22, p = hull(s, (k + 0.15) / T, side); pts.push(V(p.x + side * 0.035, p.y, p.z)); }
        put(tube(pts, 0.032, 20, 4), shadeHex(planks[0], 0.80));
      }
    }
    // inner bulwark face so the rail has thickness from on deck
    for (const side of [-1, 1]) {
      const tri = [];
      for (let i = 0; i < N; i++) {
        const p0 = hull(at(i), 0.86, side), p1 = hull(at(i + 1), 0.86, side), p2 = hull(at(i + 1), 1, side), p3 = hull(at(i), 1, side);
        p0.x -= side * 0.1; p1.x -= side * 0.1; p2.x -= side * 0.1; p3.x -= side * 0.1;
        quad(tri, p0, p1, p2, p3);
      }
      put(shell(tri), 0x7a5a38);
      // the cap rail along the sheer, a little proud of the planking
      const pts = [];
      for (let i = 0; i <= 20; i++) { const s = -0.94 + 1.88 * i / 20, p = hull(s, 1, side); pts.push(V(p.x + side * 0.03, p.y + 0.07, p.z)); }
      put(tube(pts, 0.085, lod ? 8 : 26, lod ? 3 : 5), 0x5a3a1c);
      // rubbing strake below the sheer
      const low = [];
      for (let i = 0; i <= 18; i++) { const s = -0.86 + 1.72 * i / 18; const p = hull(s, 1 - 1.4 / T, side); low.push(V(p.x + side * 0.02, p.y, p.z)); }
      put(tube(low, 0.055, lod ? 7 : 22, lod ? 3 : 5), trim);
    }
    // deck boards, laid fore and aft, with dark seams between them
    const boards = lod ? 3 : 9;
    const deckCols = type === 'cog' ? [0x8a6842, 0x7e5c38, 0x93704a, 0x775534] : type === 'galley' ? [0x9a7a50, 0x8d6d45, 0xa28258, 0x876742]
      : type === 'dhow' ? [0x9c7446, 0x8d673c, 0xa47c4e, 0x865f36] : [0xa27c50, 0x96734c, 0xab8558, 0x8f6c46];
    for (let b = 0; b < boards; b++) {
      const tri = [], v0 = b / boards * 2 - 1, v1 = (b + 1) / boards * 2 - 1;
      const dn = lod ? 6 : 20, step = 1.8 / dn;
      for (let i = 0; i < dn; i++) {
        const a = -0.9 + i * step, c = a + step, wa = inside(a), wc = inside(c);
        quad(tri, V(v0 * wa, DECK, a * HALF), V(v0 * wc, DECK, c * HALF), V(v1 * wc, DECK, c * HALF), V(v1 * wa, DECK, a * HALF));
      }
      put(shell(tri), deckCols[b % 4]);
    }
    if (!lod) for (let b = 0; b <= boards; b++) {
      const v = b / boards * 2 - 1, zs = [];
      for (let i = 0; i <= 16; i++) { const s = -0.9 + i * 1.8 / 16, w = inside(s); if (Math.abs(v) < 0.98) zs.push(V(v * (w - 0.02), DECK + 0.012, s * HALF)); }
      if (zs.length > 2) put(tube(zs, 0.016, 18, 4), 0x4a3018);
    }
    // deck beams showing their ends through the planking
    for (let s = -0.62; s <= 0.63; s += lod ? 0.31 : 0.155) {
      for (const side of [-1, 1]) put(rod(V(side * (inside(s) - 0.03), DECK - 0.06, s * HALF), hull(s, 1, side), 0.052), 0x5a3a1c);
      put(boxAt(inside(s) * 2 - 0.04, 0.11, 0.13, 0, DECK - 0.075, s * HALF), 0x5f3e20);
    }
    // a hatch amidships: coaming, dark hold and slatted cover
    if (!lod && !open) {
      put(boxAt(1.32, 0.07, 1.34, 0, DECK + 0.022, 2.2), 0x2a1a0e);
      for (const x of [-0.7, 0.7]) put(boxAt(0.1, 0.16, 1.5, x, DECK + 0.07, 2.2), 0x6a4424);
      for (const z of [1.5, 2.9]) put(boxAt(1.5, 0.16, 0.1, 0, DECK + 0.07, z), 0x6a4424);
      for (let k = 0; k < 5; k++) put(boxAt(1.22, 0.05, 0.11, 0, DECK + 0.1, 1.72 + k * 0.24), 0x8f6c46);
      put(boxAt(0.09, 0.06, 1.2, -0.28, DECK + 0.135, 2.2), 0x6a4424);
    }
    // stem and sternpost, carried high, with carved finials and a painted collar
    const bowTop = sheer(1) + (type === 'galley' || type === 'skiff' ? 0.85 : 1.0);
    const sternTop = sheer(-1) + (type === 'dhow' ? 0.95 : type === 'skiff' ? 0.55 : 0.85);
    for (const e of [-1, 1]) {
      const top = e > 0 ? bowTop : sternTop, se = sheer(e);
      put(tube([V(0, ST.keel * 0.9, e * HALF * 0.55), V(0, se * 0.35, e * HALF * 0.86), V(0, se * 0.68, e * HALF), V(0, se + 0.2, e * (HALF + 0.35)), V(0, top, e * (HALF + 0.05))], 0.16, lod ? 6 : 22, lod ? 3 : 5), 0x3a2414);
      put(ballAt(0.2, 0, top + 0.04, e * (HALF + 0.05)), trim);
      put(ringAt(0.17, 0.055, 0, top - 0.38, e * (HALF + 0.1)), 0xc9a45c);
      if (e > 0) put(new THREE.ConeGeometry(0.22, 0.55, 8).rotateX(Math.PI / 2).translate(0, top + 0.2, HALF + 0.32), trim);
    }
    // keel and garboard strake follow the hull's own bottom line (the skiff and felucca draw less water)
    {
      const kp = [];
      for (let i = 0; i <= 10; i++) { const s = -0.68 + 1.36 * i / 10; kp.push(V(0, keel(s) - 0.02, s * HALF)); }
      put(tube(kp, 0.09, 14, 5), 0x2a1a0e);
      put(tube(kp.map(p => V(0, p.y + 0.115, p.z * 0.9)), 0.05, 12, 4), 0x8a6a3e);
    }
    if (!open && lod) {   // far ships: simple raised decks in place of the carved castles
      put(boxAt(2.2, 0.75, 2.4, 0, 2.0, -4.9), 0x8a6a42);
      put(boxAt(1.7, 0.5, 1.5, 0, 1.95, 4.9), 0x8a6a42);
      put(boxAt(2.3, 0.1, 2.5, 0, 2.4, -4.9), 0x5a3a1c);
    } else if (!open) {
      // the helmsman's quarterdeck in the stern, railed with turned balusters
      for (let k = 0; k < 5; k++) put(boxAt(2.25, 0.09, 0.3, 0, 2.32, -4.72 - k * 0.32), k & 1 ? 0x96734c : 0x8a6a42);
      for (const x of [-1.02, 1.02]) put(boxAt(0.12, 1.5, 0.12, x, 2.3, -4.62), 0x4a2e18);
      for (const x of [-0.78, 0.78]) put(boxAt(0.11, 1.5, 0.11, x, 2.3, -6.08), 0x4a2e18);
      for (let k = 0; k < 8; k++) {
        const x = -0.86 + k * 0.245;
        put(rod(V(x, 2.38, -6.08), V(x, 3.02, -6.08), 0.035, 0.028, 5), 0x6a4424);
      }
      for (let k = 0; k < 6; k++) for (const x of [-1.02, 1.02]) put(rod(V(x, 2.38, -4.8 - k * 0.24), V(x, 3.02, -4.8 - k * 0.24), 0.032, 0.026, 5), 0x6a4424);
      for (const x of [-0.95, 0.95]) put(rod(V(x, 3.05, -4.62), V(x * 0.82, 3.05, -6.08), 0.055), 0x5a3a1c);
      put(rod(V(-0.82, 3.05, -6.08), V(0.82, 3.05, -6.08), 0.06), 0x5a3a1c);
      // rail around the break of the quarterdeck, and steps up
      for (const x of [-0.92, -0.46, 0, 0.46, 0.92]) put(rod(V(x, 2.38, -4.46), V(x, 2.95, -4.46), 0.04, 0.032, 5), 0x6a4424);
      put(rod(V(-0.98, 2.97, -4.46), V(0.98, 2.97, -4.46), 0.055), 0x5a3a1c);
      put(boxAt(0.85, 1.05, 0.08, 0, 2.92, -4.46), 0x2a1a0e);
      put(boxAt(0.62, 0.82, 0.12, 0, 2.78, -4.45), 0x3a2414);
      for (let k = 0; k < 3; k++) put(boxAt(0.72, 0.09, 0.26, 0, DECK + 0.22 + k * 0.24, -4.18 + k * 0.05), 0x8a6a42);
      // painted transom board and gilded bosses
      const decY = Math.max(2.85, sheer(-0.97) - 0.32);
      put(boxAt(2.1, 0.8, 0.1, 0, decY, -7.48), 0x6a4424);
      put(boxAt(1.7, 0.5, 0.06, 0, decY, -7.54), trim);
      for (const x of [-0.6, 0, 0.6]) put(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10).rotateX(Math.PI / 2).translate(x, decY, -7.58), 0xc9a45c);
      // small forecastle deck at the bow with a low rail
      for (let k = 0; k < 4; k++) put(boxAt(1.7 - k * 0.22, 0.09, 0.34, 0, 2.08, 4.75 + k * 0.34), k & 1 ? 0x96734c : 0x8a6a42);
      for (const x of [-0.78, 0.78]) put(boxAt(0.1, 1.0, 0.1, x, 1.8, 4.66), 0x4a2e18);
      for (const x of [-0.66, -0.22, 0.22, 0.66]) put(rod(V(x, 2.2, 5.9), V(x, 2.72, 5.9), 0.036, 0.03, 5), 0x6a4424);
      put(rod(V(-0.72, 2.75, 5.9), V(0.72, 2.75, 5.9), 0.05), 0x5a3a1c);
      for (const x of [-0.72, 0.72]) put(rod(V(x, 2.75, 5.9), V(x * 0.8, 2.75, 4.66), 0.05), 0x5a3a1c);
    } else {
      // an open boat: thwarts, a mast thwart, stern sheets and a bailer
      for (const z of [-2.5, -0.7, 2.6]) {
        const w = inside(z / HALF) * 2 - 0.08;
        put(boxAt(w, 0.09, 0.36, 0, DECK + 0.36, z), 0x96734c);
        for (const s of [-1, 1]) put(boxAt(0.09, 0.36, 0.3, s * (w / 2 - 0.1), DECK + 0.18, z), 0x6a4424);
      }
      put(boxAt(1.5, 0.09, 0.28, 0, DECK + 0.42, 1.35), 0x8a6a42);
      put(boxAt(1.3, 0.36, 0.08, 0, DECK + 0.24, 1.35), 0x6a4424);
      put(rod(V(0.55, DECK + 0.05, -5.4), V(0.35, DECK + 0.08, -6.1), 0.07), 0x7a5a34);
      put(latheAt([[0.11, 0], [0.15, 0.16], [0.13, 0.3], [0.15, 0.32]], -0.35, DECK + 0.02, -3.4, 8), 0x8a6a42);
    }
    // two steering oars over the quarters (one in an open boat; the cog has a sternpost rudder instead)
    const steerSides = type === 'cog' && !lod ? [] : open || lod ? [1] : [-1, 1];
    for (const side of steerSides) {
      const head = V(side * 1.55, 3.15, -4.35), foot = V(side * 2.5, -0.7, -6.6);
      put(rod(head, foot, 0.075, 0.06, 7), 0x5a3a1c);
      put(boxAt(0.85, 0.16, 0.1, 0, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(0.3)).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).translate(side * 2.42, -0.5, -6.5), 0x5a3a1c);
      put(rod(head.clone().add(V(0, 0.05, 0)), V(side * 0.85, 3.12, -4.35), 0.042), 0x6a4424);   // the tiller
      put(ringAt(0.095, 0.03, side * 1.72, 2.85, -4.62), 0x33261a);
      put(boxAt(0.16, 0.2, 0.3, side * 1.7, 2.64, -4.62), 0x6a4424);
    }
    if (type === 'cog' && !lod) {   // a heavy sternpost rudder with iron straps and a long tiller
      put(boxAt(0.18, 4.0, 0.2, 0, 0.45, -HALF - 0.3), 0x4a2e18);
      put(boxAt(0.15, 2.4, 0.95, 0, -0.85, -HALF - 0.62), 0x5a3a1c);
      for (const y of [-1.65, -0.6, 0.45]) put(boxAt(0.22, 0.11, 1.0, 0, y, -HALF - 0.62), 0x2e2a28);
      put(rod(V(0, 2.4, -HALF - 0.3), V(0, 2.92, -5.45), 0.06), 0x5a3a1c);
      put(ringAt(0.13, 0.04, 0, 2.25, -HALF - 0.28), 0x33261a);
    }
    // mast, partners, wooldings and masthead
    put(boxAt(0.62, 0.16, 0.62, 0, DECK + 0.09, MAST), 0x4a2e18);
    put(rod(V(0, 0.15, MAST), V(0, MAST_TOP, MAST), 0.2, 0.095, lod ? 6 : 10), 0x6a4a2c);
    put(boxAt(0.48, 0.22, 0.48, 0, DECK + 0.02, MAST), 0x33200f);
    // wooldings sit proud of the tapering mast instead of hiding inside it
    const mastR = y => 0.2 + (0.095 - 0.2) * Math.max(0, Math.min(1, (y - 0.15) / (MAST_TOP - 0.15)));
    for (const y of lod ? [3.1, 11.25] : [2.4, 3.1, 4.1, 11.25]) put(ringAt(mastR(y) + 0.022, 0.026, 0, y, MAST), 0x3a2a1c);
    put(boxAt(0.34, 0.16, 0.34, 0, MAST_TOP - 0.12, MAST), 0x4a2e18);
    put(ballAt(0.15, 0, MAST_TOP + 0.04, MAST), 0xc9a45c);
    // a masthead pennant and its little staff (the static pennant is for baked harbour ships; live ships flutter theirs)
    put(rod(V(0, MAST_TOP + 0.05, MAST), V(0, MAST_TOP + 0.72, MAST), 0.035), 0x5a3a1c);
    put(shell([V(0, MAST_TOP + 0.68, MAST), V(0, MAST_TOP + 0.3, MAST), V(0.02, MAST_TOP + 0.49, MAST - 1.3)]), trim, 'cloth', 'flag');
    // a crow's nest high on the mast: floor, rail with a gap on each side for the shrouds, posts and brackets
    if (!lod) {
      put(new THREE.CylinderGeometry(0.88, 0.72, 0.12, 18).translate(0, 10.89, MAST), 0x7a5a38);
      put(ringAt(0.79, 0.035, 0, NEST_Y, MAST), 0x5a3a1c);
      const gaps = [-1, 1].map(side => { const f = hull(-1.25 / HALF, 1, side); return Math.atan2(f.z - MAST, f.x); }).sort((a, b) => a - b);
      const gapHalf = 0.36;
      for (const [a0, a1] of [[gaps[0] + gapHalf, gaps[1] - gapHalf], [gaps[1] + gapHalf, gaps[0] + Math.PI * 2 - gapHalf]]) {
        put(new THREE.TorusGeometry(0.86, 0.05, 4, 14, a1 - a0).rotateZ(a0).rotateX(Math.PI / 2).translate(0, 11.45, MAST), 0x5a3a1c);
      }
      const nearGap = a => gaps.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < gapHalf + 0.05);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4; if (nearGap(a)) continue;
        const x = Math.cos(a) * 0.83, z = Math.sin(a) * 0.83;
        put(rod(V(x, NEST_Y, MAST + z), V(x, 11.45, MAST + z), 0.035, 0.03, 5), 0x6a4424);
      }
      for (const gA of gaps) for (const s of [-1, 1]) {
        const a = gA + s * gapHalf, x = Math.cos(a) * 0.83, z = Math.sin(a) * 0.83;
        put(rod(V(x, NEST_Y, MAST + z), V(x, 11.45, MAST + z), 0.04, 0.032, 5), 0x5a3a1c);
      }
      put(rod(V(0, 10.45, MAST), V(0, 10.83, MAST), 0.3, 0.22, 8), 0x5a3a1c);
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + k * Math.PI / 2, x = Math.cos(a) * 0.72, z = Math.sin(a) * 0.72;
        put(rod(V(0, 10.15, MAST), V(x, 10.84, MAST + z), 0.05, 0.04, 5), 0x5a3a1c);
      }
    }
    // standing rigging: forestay, backstays and shrouds with ratlines; they meet the mast at the hounds under the nest
    const rope = 0x3a2c1c, topPt = V(0, SHROUD_TOP, MAST);
    if (!lod) put(ringAt(0.225, 0.055, 0, SHROUD_TOP, MAST), 0x33200f);
    put(rod(topPt, V(0, 4.1, HALF + 0.02), 0.026, 0.022, 5), rope);
    for (const side of [-1, 1]) {
      put(rod(topPt, V(side * 0.9, 3.2, -6.2), 0.024, 0.02, 5), rope);
      const zs = lod ? [-1.25] : [-0.4, -1.25, -2.1];
      for (const z of zs) put(rod(topPt, hull(z / HALF, 1, side), 0.022, 0.018, 5), rope);
      const chain = hull(-1.25 / HALF, 1, side);
      put(boxAt(0.16, 0.16, 0.62, side * (Math.abs(chain.x) + 0.02), chain.y + 0.02, -1.25), 0x33200f);
      if (!lod) {
        // ratlines bridge the three shrouds all the way from the rail up to under the nest
        const shroudAt = (z, y) => { const foot = hull(z / HALF, 1, side), k = clamp((topPt.y - y) / (topPt.y - foot.y), 0, 1); return topPt.clone().lerp(foot, k); };
        for (let k = 0; k < 21; k++) {
          const y = 2.35 + k * 0.4;
          if (y > 10.36) break;
          const a = shroudAt(-0.4, y), m = shroudAt(-1.25, y), b = shroudAt(-2.1, y);
          put(rod(a, m, 0.013, 0.013, 4), rope); put(rod(m, b, 0.013, 0.013, 4), rope);
        }
        // wooden ratboard steps just above the rail
        for (let k = 0; k < 2; k++) {
          const y = 2.14 + k * 0.42, a = shroudAt(-0.4, y), m = shroudAt(-1.25, y), b = shroudAt(-2.1, y);
          put(rod(a, m, 0.028, 0.026, 5), 0x6a4424); put(rod(m, b, 0.028, 0.026, 5), 0x6a4424);
        }
      }
    }
    // a braced yard lift and parrel line up the mast
    // anchor with stock, ring and cable at the bow
    const ax = 1.38, az = 4.85;
    put(rod(V(ax, 2.55, az), V(ax, 1.15, az), 0.055, 0.045, 7), 0x2e2a28);
    put(boxAt(0.1, 0.1, 0.95, ax, 2.25, az), 0x2e2a28);
    put(new THREE.TorusGeometry(0.44, 0.06, 5, 12, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(ax, 1.18, az), 0x2e2a28);
    put(new THREE.TorusGeometry(0.12, 0.03, 5, 10, Math.PI).rotateZ(Math.PI / 2).translate(ax, 2.62, az), 0x2e2a28);
    if (!lod) put(tube([V(ax, 2.6, az), V(1.2, 3.1, 5.6), V(0.5, sheer(0.85) + 0.05, 0.85 * HALF)], 0.03, 14, 4), 0x8a7650, 'cloth');
    // coils of rope and a belaying rail
    if (!lod) for (let k = 0; k < 3; k++) put(ringAt(0.34 - k * 0.01, 0.07, -0.65, DECK + 0.09 + k * 0.09, 3.35 + (k === 2 ? 0.05 : 0)), k & 1 ? 0x8a7650 : 0x9a8660, 'cloth');
    if (!lod) for (const side of [-1, 1]) {
      put(boxAt(0.07, 0.08, 1.1, side * 1.04, 2.24, -1.1), 0x4a2e18);
      for (let k = 0; k < 5; k++) put(rod(V(side * 1.04, 2.28, -1.56 + k * 0.23), V(side * 1.04, 2.48, -1.56 + k * 0.23), 0.022, 0.026, 5), 0x8a6a3e);
    }
    // cargo: each trade has her own load of jars, casks, crates, bales and baskets
    if (cargo) {
      const jar = (x, z, s = 1) => {
        put(latheAt([[0.045, 0], [0.17, 0.14], [0.26, 0.48], [0.2, 0.7], [0.085, 0.78], [0.115, 0.92], [0.13, 0.94]].map(([r, y]) => [r * s, y * s]), x, DECK + 0.01, z, lod ? 7 : 10), [0xb0603a, 0xa8562f, 0xc17a4c][Math.abs(Math.round((x + z) * 10)) % 3]);
        if (!lod) put(ringAt(0.105 * s, 0.02, x, DECK + 0.01 + 0.95 * s, z), 0x8a2f22);
      };
      const cask = (x, z, s = 1) => {
        put(latheAt([[0.24, 0], [0.31, 0.22], [0.33, 0.45], [0.31, 0.68], [0.24, 0.9]].map(([r, y]) => [r * s, y * s]), x, DECK + 0.01, z, 9), 0x7a5a30);
        for (const y of [0.2, 0.68]) put(ringAt(0.323 * s, 0.025, x, DECK + 0.01 + y * s, z), 0x33261a);
      };
      const crate = (x, z, s = 1, lift2 = 0) => {
        put(boxAt(0.72 * s, 0.55 * s, 0.72 * s, x, DECK + lift2 + 0.3 * s, z), 0x93704a);
        for (const d of [-0.25, 0.25]) put(boxAt(0.07 * s, 0.57 * s, 0.77 * s, x + d * s, DECK + lift2 + 0.3 * s, z), 0x3a2a1c);
      };
      const bale = (x, z, l2 = 0.62, col = 0xbfa274, s = 1) => put(latheAt([[0.24 * s, 0], [0.32 * s, 0.16], [0.33 * s, 0.45], [0.26 * s, 0.72], [0.12 * s, 0.82]], x, DECK + l2, z, 8), col, 'cloth');
      const basket = (x, z) => put(latheAt([[0.16, 0], [0.26, 0.1], [0.28, 0.34], [0.24, 0.36]], x, DECK + 0.01, z, 8), 0xb08a58);
      if (open) {
        basket(-0.35, 4.9); basket(0.2, 4.55);
        if (type === 'skiff' && !lod) {
          put(boxAt(0.5, 0.34, 0.5, 0.15, DECK + 0.2, -3.9), 0x8a6a42); basket(0.7, 2.9);
          put(ringAt(0.3, 0.07, -0.5, DECK + 0.08, 2.6), 0x9a8660, 'cloth');
          put(tube([V(-0.65, DECK + 0.06, 3.3), V(0.2, DECK + 0.07, 3.55), V(0.68, DECK + 0.06, 3.1)], 0.07, 8, 4), 0x8a7650, 'cloth');
        } else if (!lod) {
          bale(-0.55, -2.4, 0.15, 0xbfa274); bale(0.45, -2.0, 0.15, 0x8f7450); jar(0.15, -3.6, 0.8);
          put(latheAt([[0.17, 0], [0.17, 0.5], [0.15, 0.52]], 0.6, DECK + 0.02, 3.1, 8), 0x2f6f8f, 'cloth');
        }
      } else if (lod) {
        for (const [x, z] of [[-0.4, 4.2], [0.35, 3.6]]) jar(x, z);
      } else if (type === 'dhow') {
        for (const [x, z] of [[-0.55, 4.35], [0.0, 4.55], [0.55, 4.3], [-0.35, 3.85], [0.3, 3.8]]) jar(x, z);
        put(boxAt(1.2, 0.14, 0.45, 0.05, DECK + 0.05, 4.25), 0x6a4424);
        cask(-0.75, -2.6, 1.05); cask(0.78, -2.0, 0.95);
        crate(-0.8, -4.1, 1.05); crate(-0.78, -4.1, 0.82, 0.58);
        bale(0.75, -4.2, 0.1, 0xb59a6a); bale(0.75, -4.2, 0.75, 0x8a6a42, 0.92); bale(-0.85, -3.3, 0.15, 0x8f7450, 0.95);
        put(boxAt(0.5, 0.34, 0.5, 0.1, DECK + 0.17, -1.4), 0x7a5630);
      } else if (type === 'cog') {
        cask(-0.75, 4.15, 1.05); cask(0.72, 4.2, 1.0); cask(0.15, 4.35, 0.92);
        cask(-0.78, -3.2); cask(0.78, -2.55, 0.92);
        crate(-0.82, -4.2, 1.05); crate(-0.8, -4.2, 0.82, 0.58); crate(0.8, -4.05, 0.95); bale(0.15, -4.3);
        put(boxAt(1.1, 0.14, 0.36, 0, DECK + 0.05, 4.1), 0x6a4424);
      } else if (type === 'galley') {
        for (const [x, z] of [[-0.45, 4.25], [0.05, 4.55], [0.5, 4.2]]) jar(x, z, 0.9);
        put(boxAt(1.1, 0.14, 0.4, 0, DECK + 0.05, 4.2), 0x6a4424);
        crate(-0.8, -3.0, 0.9); crate(0.78, -2.5, 0.85); cask(-0.8, 3.0, 0.9);
      } else {
        for (const [x, z] of [[-0.5, 4.25], [0.1, 4.6], [0.55, 4.15], [-0.2, 3.75]]) jar(x, z);
        put(boxAt(1.15, 0.14, 0.45, 0.05, DECK + 0.05, 4.2), 0x6a4424);
        cask(-0.72, -3.55, 0.95); cask(0.78, -2.9, 0.85);
        crate(-0.85, -4.25, 1.0); crate(-0.82, -4.2, 0.78, 0.55); bale(0.82, -3.55, 0.62);
      }
    }
    // round shields along the rail for a galley
    if (shields) for (const side of [-1, 1]) for (let k = 0; k < 6; k++) {
      const s = -0.46 + k * 0.18, x = side * (beam(s) + 0.07), y = 1.98 + k * 0.02, z = s * HALF;
      put(new THREE.CylinderGeometry(0.42, 0.42, 0.075, 14).rotateZ(Math.PI / 2).translate(x, y, z), k % 2 ? 0x2b2624 : trim);
      put(new THREE.TorusGeometry(0.42, 0.045, 5, 16).rotateY(Math.PI / 2).translate(x + side * 0.03, y, z), 0xc9a45c);
      put(new THREE.SphereGeometry(0.1, 7, 6).translate(x + side * 0.08, y, z), 0x9a9aa0);
      if (!lod) put(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10).rotateZ(Math.PI / 2).translate(x + side * 0.16, y, z), 0xe8dcc0);
    }
    if (shields) put(rod(V(0, 0.72, HALF - 0.4), V(0, 0.92, HALF + 1.6), 0.2, 0.03), 0x33261a);   // the beak
    // oars: tapered loom, leather collar and a broad blade, each one tagged so it can swing on its own thole pin
    if (oars) {
      const nOar = type === 'skiff' ? 3 : type === 'felucca' ? 4 : type === 'qarib' ? 5 : type === 'cog' ? 3 : type === 'galley' ? 8 : 6;
      for (const side of [-1, 1]) for (let k = 0; k < nOar; k++) {
        const z = nOar > 1 ? -3.6 + k * (7.2 / (nOar - 1)) : 0;
        const inner = V(side * 1.35, 1.9, z + 0.18), grip = V(side * -0.35, 2.1, z - 0.05), foot = V(side * 4.85, -0.12, z - 0.62);
        const tag = { side, k, z };
        put(rod(inner, foot, 0.055, 0.04, 6), 0x8a6a42, 'wood', 'oar', tag);
        put(rod(grip, inner, 0.045, 0.05, 6), 0x74562f, 'wood', 'oar', tag);
        put(boxAt(0.72, 0.075, 0.3, 0, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(0.25)).translate(foot.x, foot.y, foot.z), 0x8f6c46, 'wood', 'oar', tag);
        put(ringAt(0.07, 0.028, side * 1.48, 1.88, z + 0.14), 0x33261a, 'wood', 'oar', tag);
        put(boxAt(0.08, 0.16, 0.12, side * (inside(z / HALF) + 0.02), 2.05, z + 0.16), 0x4a2e18);
      }
    }
    // fittings that give each kind of ship her own face: lanterns, guns, ensigns, painted eyes and trim
    if (!lod) {
      const lantern = (x, y, z, arm = 0, side = 1) => {
        if (arm) put(rod(V(x - side * arm, y + 0.42, z), V(x, y + 0.42, z), 0.026), 0x3a2414);
        put(rod(V(x, y + 0.42, z), V(x, y + 0.2, z), 0.02), 0x3a2414);
        put(boxAt(0.15, 0.05, 0.15, x, y + 0.21, z), 0x6a4a2c);
        put(boxAt(0.12, 0.17, 0.12, x, y + 0.1, z), 0xffd27a, 'plain');
        for (const [dx, dz] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) put(rod(V(x + dx, y + 0.02, z + dz), V(x + dx, y + 0.2, z + dz), 0.016, 0.016, 4), 0x4a2e18);
      };
      const swivel = (x, z, side, y = DECK) => {   // a small iron gun on a wooden carriage
        put(boxAt(0.34, 0.28, 0.42, x, y + 0.2, z), 0x6a4424);
        put(boxAt(0.4, 0.1, 0.5, x, y + 0.08, z), 0x4a2e18);
        put(rod(V(x - side * 0.1, y + 0.34, z), V(x + side * 0.5, y + 0.4, z), 0.085, 0.065, 8), 0x2e2a28);
        put(latheAt([[0.1, 0], [0.14, 0.18], [0.12, 0.36]], x - side * 0.1, y + 0.42, z, 7), 0x3a3632);
        put(ballAt(0.06, x + side * 0.53, y + 0.41, z), 0x1c1a18);
      };
      if (type === 'skiff') {
        const py = DECK + 1.1;
        put(rod(V(0, DECK, -6.55), V(0, py, -6.55), 0.035), 0x4a2e18);
        lantern(0, py - 0.42, -6.55, 0);
      } else if (type === 'felucca') {
        put(rod(V(0, DECK + 0.4, -5.32), V(0, DECK + 1.65, -5.32), 0.045), 0x4a2e18);
        lantern(0.28, DECK + 1.22, -5.32, 0.28, 1);
        put(shell([V(0, DECK + 1.62, -5.34), V(0, DECK + 1.36, -5.34), V(0.02, DECK + 1.5, -6.0)]), stripe ?? trim, 'cloth', 'flag');
      } else {
        // decked ships: a pair of stern lanterns beside the ensign, and guns where they belong
        const sy = sheer(-0.86) + 0.12, sx = inside(-0.86) * 0.55;
        for (const s of [-1, 1]) {
          put(rod(V(s * sx, sy - 0.1, -6.4), V(s * sx, sy + 0.55, -6.4), 0.04, 0.035, 5), 0x4a2e18);
          lantern(s * (sx + 0.16), sy + 0.42, -6.4, 0.16, s);
        }
        if (type === 'cog') {
          put(rod(V(0, DECK, -6.9), V(0, sheer(-0.94) + 1.35, -6.9), 0.05), 0x4a2e18);
          put(shell([V(0, sheer(-0.94) + 1.3, -6.92), V(0, sheer(-0.94) + 0.95, -6.92), V(0.03, sheer(-0.94) + 1.12, -8.1)]), trim, 'cloth', 'flag');
          for (const s of [-1, 1]) { swivel(s * (inside(-2) - 0.35), -2.0, s, DECK); swivel(s * (inside(2.0) - 0.35), 2.9, s, DECK); }
        } else if (type === 'galley') {
          for (const s of [-1, 1]) swivel(s * (inside(3.2) - 0.3), 3.2, s, DECK + 0.28);
          // painted eyes at the bow and a painted collar at the stem
          for (const s of [-1, 1]) {
            const p = hull(0.74, 0.87, s);
            put(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10).rotateZ(Math.PI / 2).translate(p.x + s * 0.03, p.y, p.z), 0xf2eee2);
            put(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 10).rotateZ(Math.PI / 2).translate(p.x + s * 0.05, p.y, p.z), 0x1c1410);
          }
          put(boxAt(0.26, 0.46, 0.26, 0, bowTop - 0.05, HALF + 0.05), 0x243a63);
          put(shell([V(0, bowTop + 0.35, HALF + 0.05), V(0, bowTop + 0.12, HALF + 0.05), V(0.02, bowTop + 0.24, HALF + 1.0)]), trim, 'cloth', 'flag');
        } else if (type === 'dhow') {
          for (const s of [-1, 1]) swivel(s * (inside(-2.4) - 0.35), -2.4, s, DECK + 0.34);
          // a carved rail and painted top band across the high poop
          const decY = Math.max(2.85, sheer(-0.97) - 0.32);
          put(boxAt(1.6, 0.14, 0.1, 0, decY + 0.62, -7.44), trim);
          for (const x of [-0.65, -0.22, 0.22, 0.65]) put(rod(V(x, decY + 0.42, -7.44), V(x, decY + 0.66, -7.44), 0.035, 0.03, 5), 0x6a4424);
          put(rod(V(0, DECK, -7.0), V(0, sheer(-0.95) + 1.5, -7.0), 0.055), 0x4a2e18);
          put(shell([V(0, sheer(-0.95) + 1.45, -7.02), V(0, sheer(-0.95) + 1.05, -7.02), V(0.03, sheer(-0.95) + 1.25, -8.35)]), trim, 'cloth', 'flag');
        } else {
          swivel(inside(4.3) - 0.32, 4.3, 1, DECK + 0.28);
        }
      }
    }
    return out;
  }

  /* ---------- a lightweight baked rig for the harbour ships built into the static world ---------- */
  function rigStatic(opts = {}) {
    const out = [], put = (geo, color, kind = 'wood', role = 'sail') => out.push({ geo, color, kind, role });
    const g = rigGeo(opts, true), a = SWING_REST, c = Math.cos(a), s = Math.sin(a);
    const rot = p => V(p.x * c + p.z * s, p.y, MAST - p.x * s + p.z * c);
    // curved yard
    for (let i = 0; i < 5; i++) {
      const t0 = -0.05 + 1.1 * i / 5, t1 = -0.05 + 1.1 * (i + 1) / 5;
      put(rod(rot(g.yardAt(t0)), rot(g.yardAt(t1)), 0.065 + 0.045 * Math.sin(Math.PI * (i + 0.5) / 5)), 0x6a4a2c);
    }
    for (const t of [-0.06, 1.06]) put(ballAt(0.085, rot(g.yardAt(t)).x, rot(g.yardAt(t)).y, rot(g.yardAt(t)).z), 0x4a2e18);
    // rails (parrel) around the mast at the yard
    put(ringAt(0.26, 0.035, 0, g.yardAt(0.5).y, MAST), 0x3a2a1c);
    // the set sail at rest, in colour bands
    const st = { hoist: 1, lee: -1, billow: 0.92, time: 0, force: 0 };
    const bands = new Map();
    const SR = 4, SK = 5;
    for (let r = 0; r < SR; r++) for (let j = 0; j < SK; j++) {
      const u0 = j / SK, u1 = (j + 1) / SK, t0 = r / SR, t1 = (r + 1) / SR;
      const key = g.colorHexAt((u0 + u1) / 2, (t0 + t1) / 2);
      const list = bands.get(key) || []; bands.set(key, list);
      const p = (u, t) => rot(g.clothPoint(u, t, st));
      quad(list, p(u0, t0), p(u1, t0), p(u1, t1), p(u0, t1));
    }
    for (const [key, list] of bands) put(shell(list), key, 'cloth');
    // one dark seam across the sail
    {
      const pts = [];
      for (let j = 0; j <= 4; j++) { const p = rot(g.clothPoint(j / 4, 0.5, st)); pts.push(V(p.x * 1.01, p.y, p.z)); }
      put(tube(pts, 0.03, 5, 3), 0x7a6444, 'cloth');
    }
    // sheets and lifting tackle
    if (g.square) {
      put(rod(rot(g.clothPoint(0, 1, st)), V(-1.1, 2.0, -5.1), 0.024), 0x3a2c1c);
      put(rod(rot(g.clothPoint(1, 1, st)), V(1.1, 2.0, -5.1), 0.024), 0x3a2c1c);
      put(rod(V(0, MAST_TOP - 0.2, MAST), rot(g.yardAt(0.5)), 0.024), 0x3a2c1c);
      put(rod(rot(g.yardAt(0)), V(-1.15, 2.1, -5.2), 0.02), 0x3a2c1c);
    } else {
      const clew = rot(g.clothPoint(0.5, 1, st)), tack = rot(g.yardU(0)), peak = rot(g.yardU(1));
      put(rod(clew, V(1.15, 2.0, -5.2), 0.024), 0x3a2c1c);
      put(rod(tack, V(0, 2.75, HALF + 0.1), 0.03), 0x3a2c1c);
      put(rod(V(0, MAST_TOP - 0.2, MAST), rot(g.yardAt(0.52)), 0.024), 0x3a2c1c);
      put(rod(peak, V(-1.05, 3.0, -6.1), 0.02), 0x3a2c1c);
    }
    return out;
  }
  function parts(opts = {}) {
    const out = hullAll(opts).concat(rigStatic(opts));
    return out;
  }

  /* ---------- the living rig: real deforming cloth for your boat, pirates and fleets ---------- */
  let sailMat = null;
  function sailMaterial() {
    if (sailMat) return sailMat;
    const k = KINDS.cloth, opts = { vertexColors: true, roughness: k.rough ?? 0.95, metalness: 0, envMapIntensity: 0.2, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1.5 };
    if (k.map && typeof TEX !== 'undefined' && TEX && TEX[k.map]) Object.assign(opts, { map: TEX[k.map], bumpMap: TEX[k.map], bumpScale: 0.022 });
    return sailMat = new THREE.MeshStandardMaterial(opts);
  }
  let lineMat = null;
  function rigLineMaterial() {
    if (lineMat) return lineMat;
    return lineMat = new THREE.LineBasicMaterial({ color: 0x53402a, transparent: true, opacity: 0.88 });
  }
  function buildRig(opts = {}) {
    const lod = !!opts.lod, g = rigGeo(opts, lod);
    const rig = new THREE.Group();
    rig.position.set(0, 0, MAST);
    rig.rotation.order = 'YXZ';
    // yard and its fittings
    const wood = [], square = !!g.square;
    const yardRing = (r, tubeR, p) => square ? new THREE.TorusGeometry(r, tubeR, 4, 10).rotateY(Math.PI / 2).translate(p.x, p.y, p.z) : ringAt(r, tubeR, p.x, p.y, p.z);
    for (let i = 0; i < 10; i++) {
      const t0 = -0.05 + 1.1 * i / 10, t1 = -0.05 + 1.1 * (i + 1) / 10;
      wood.push({ geo: rod(g.yardAt(t0), g.yardAt(t1), 0.07 + 0.045 * Math.sin(Math.PI * (i + 0.5) / 10), 0.07 + 0.045 * Math.sin(Math.PI * (i + 0.5) / 10), 7), color: i & 1 ? 0x6a4a2c : 0x74522f });
    }
    for (const t of [-0.06, 1.06]) { const p = g.yardAt(t); wood.push({ geo: ballAt(0.09, p.x, p.y, p.z), color: 0x4a2e18 }); }
    { const p = g.yardAt(0.53); wood.push({ geo: yardRing(0.125, 0.03, p), color: 0x33261a }); }
    for (const t of [0.15, 0.85]) { const p = g.yardAt(t); wood.push({ geo: yardRing(0.1, 0.022, p), color: 0x8a6a3e }); }
    // parrel rope loop around the mast, lashed to the yard
    { const p = g.yardAt(0.52); wood.push({ geo: ringAt(0.265, 0.034, square ? 0 : p.x, p.y, square ? 0 : p.z), color: 0x3a2a1c }); wood.push({ geo: ballAt(0.075, 0, p.y, -0.27), color: 0x5a3a1c }); }
    meshList(wood, 'wood', rig);
    // furled roll along the yard (shown when the sail is lowered)
    const roll = new THREE.Group(), rollCloth = [], rollTies = [];
    const nRoll = lod ? 5 : 9;
    for (let k = 0; k < nRoll; k++) {
      const t = 0.07 + k * 0.86 / (nRoll - 1), p = g.yardAt(t), r = lod ? 0.17 : 0.18;
      rollCloth.push({ geo: (square ? new THREE.SphereGeometry(r, 6, 4).scale(1.5, 1, 1.15) : new THREE.SphereGeometry(r, 6, 4).scale(1.15, 1, 1.5)).translate(p.x, p.y - 0.15, p.z), color: shadeHex(g.sailColor, 0.92) });
      if (k % 2 === 0) rollTies.push({ geo: square ? new THREE.TorusGeometry(r * 1.02, 0.028, 4, 10).rotateY(Math.PI / 2).translate(p.x, p.y - 0.15, p.z) : ringAt(r * 1.02, 0.028, p.x, p.y - 0.15, p.z), color: 0x3a2a1c });
    }
    meshList(rollCloth, 'cloth', roll); meshList(rollTies, 'wood', roll);
    rig.add(roll);
    // sail cloth grid
    const { R, K } = g, cols = (K + 1) * (R + 1), clothGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(cols * 3), col = new Float32Array(cols * 3), uv = new Float32Array(cols * 2), idx = [];
    for (let r = 0; r <= R; r++) for (let j = 0; j <= K; j++) {
      const i = r * (K + 1) + j, u = j / K, t = r / R, c = g.colorAt(u, t);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      uv[i * 2] = u * 2.4; uv[i * 2 + 1] = t * 1.8;
    }
    for (let r = 0; r < R; r++) for (let j = 0; j < K; j++) {
      const a = r * (K + 1) + j, b = a + 1, c = a + K + 1, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
    clothGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    clothGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    clothGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    clothGeo.setIndex(idx);
    const cloth = new THREE.Mesh(clothGeo, sailMaterial());
    cloth.castShadow = true; cloth.frustumCulled = false;
    rig.add(cloth);
    // seams, boltrope, reef bands and reef points as thin dark lines on the cloth
    const segs = [];
    const seam = (u0, t0, u1, t1) => segs.push([u0, t0, u1, t1]);
    for (const u of lod ? [0.34, 0.67] : [0.2, 0.4, 0.6, 0.8]) for (let r = 0; r < R; r++) seam(u, r / R, u, (r + 1) / R);
    if (!lod) {
      for (const t of [0.26, 0.33]) for (let j = 0; j < K; j++) seam(j / K, t, (j + 1) / K, t);
      for (let k = 1; k < 8; k++) seam(k / 8, 0.31, k / 8 + 0.008, 0.355);
      for (const u of [0.25, 0.5, 0.75]) for (let r = 0; r < 3; r++) seam(u, 0.5 + r * 0.12, u, 0.0);
    }
    for (let r = 0; r < R; r++) { seam(0, r / R, 0, (r + 1) / R); seam(1, r / R, 1, (r + 1) / R); }
    for (let j = 0; j < K; j++) seam(j / K, 0, (j + 1) / K, 0);
    const linePos = new Float32Array(segs.length * 6), lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    const lines = new THREE.LineSegments(lineGeo, rigLineMaterial());
    lines.frustumCulled = false;
    rig.add(lines);
    // running rigging in ship space: sheet, tack, halyard and brace (kept outside the swinging rig)
    const runPos = new Float32Array(4 * 6), runGeo = new THREE.BufferGeometry();
    runGeo.setAttribute('position', new THREE.BufferAttribute(runPos, 3));
    const running = new THREE.LineSegments(runGeo, rigLineMaterial());
    running.frustumCulled = false;
    rig.userData = { g, cloth, lines, roll, segs, running, lod };
    return rig;
  }
  function meshList(list, kind, parent) {
    if (!list.length) return null;
    const pos = [], nor = [], col = [], uv = [], k = KINDS[kind], s = k.scale || 1;
    for (const part of list) {
      const g = part.geo.index ? part.geo.toNonIndexed() : part.geo, c = linear(part.color);
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i);
        pos.push(x, y, z); nor.push(nx, ny, n.getZ(i)); col.push(c.r, c.g, c.b);
        if (Math.abs(ny) > 0.7) uv.push(x / s, z / s); else uv.push((Math.abs(nx) > 0.7 ? z : x) / s, y / s);
      }
    }
    const geo = new THREE.BufferGeometry();
    for (const [name, data, size] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    const m = new THREE.Mesh(geo, skin(kind));
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // pose the cloth and the rig from sail state: set 0..1 (hoisted), sheet 0..1 (let out), lee +1/-1
  const _p = V(0, 0, 0), _q = V(0, 0, 0);
  function dress(ship, state = {}) {
    const rig = ship && ship.userData && ship.userData.sail, data = rig && rig.userData, g = data && data.g;
    if (!data || !g) return;
    const set = clamp(state.set ?? 1, 0, 1), sheet = clamp(state.sheet ?? 0.42, 0, 1);
    const lee = state.lee == null ? 1 : Math.sign(state.lee) || 1, force = state.force ?? 1;
    const time = state.time == null ? performance.now() / 1000 : state.time;
    const aboard = state.aboard !== false, square = !!g.square;
    const swing = aboard ? (square ? -lee * (0.04 + 0.42 * sheet) : -lee * (0.1 + 1.06 * sheet)) : SWING_REST;
    rig.rotation.y = swing;
    const side = aboard ? lee : -Math.sign(SWING_REST);
    const hoist = set, billow = (0.42 + 0.78 * sheet) * (0.72 + 0.34 * Math.min(1.25, force)) * (1 + 0.08 * Math.sin(time * 1.6 + sheet * 3));
    const st = { hoist, lee: side, billow, time, force };
    // cloth vertices
    const { R, K } = g, p = data.cloth.geometry.attributes.position;
    for (let r = 0; r <= R; r++) for (let j = 0; j <= K; j++) {
      const q = g.clothPoint(j / K, r / R, st), i = r * (K + 1) + j;
      p.setXYZ(i, q.x, q.y, q.z);
    }
    p.needsUpdate = true;
    data.cloth.geometry.computeVertexNormals();
    const shown = set > 0.14;
    data.cloth.visible = shown;
    data.lines.visible = shown;
    data.roll.visible = set <= 0.14;
    // seams and reef lines, lifted just off the belly side of the cloth
    if (shown) {
      const lp = data.lines.geometry.attributes.position, off = side * 0.03;
      for (let i = 0; i < data.segs.length; i++) {
        const [u0, t0, u1, t1] = data.segs[i];
        const a = g.clothPoint(u0, t0, st), b = g.clothPoint(u1, t1, st);
        lp.setXYZ(i * 2, a.x + off, a.y, a.z);
        lp.setXYZ(i * 2 + 1, b.x + off, b.y, b.z);
      }
      lp.needsUpdate = true;
    }
    // running rigging: endpoints follow the swung yard and the clew (fresh vectors: each line needs its own)
    const run = data.running, rp = run.geometry.attributes.position, cs = Math.cos(swing), sn = Math.sin(swing);
    const toShip = v => V(v.x * cs + v.z * sn, v.y, MAST - v.x * sn + v.z * cs);
    const clew = g.clothPoint(0.5, 1, st), tack = g.yardU(0), peak = g.yardU(1), sling = g.yardAt(0.52);
    const pairs = square ? [
      [toShip(g.clothPoint(0, 1, st)), V(-1.2, DECK + 0.42, -4.3)],
      [toShip(g.clothPoint(1, 1, st)), V(1.2, DECK + 0.42, -4.3)],
      [V(0, MAST_TOP - 0.2, MAST), toShip(sling)],
      [toShip(tack), V(-1.15, 2.1, -5.2)],
    ] : [
      [toShip(clew), V(1.15, DECK + 0.45, -5.05)],
      [toShip(tack), V(0, 2.85, HALF + 0.1)],
      [V(0, MAST_TOP - 0.2, MAST), toShip(sling)],
      [toShip(peak), V(-1.05, 3.0, -6.05)],
    ];
    pairs.forEach(([a, b], i) => { rp.setXYZ(i * 2, a.x, a.y, a.z); rp.setXYZ(i * 2 + 1, b.x, b.y, b.z); });
    rp.needsUpdate = true;
    run.visible = rig.visible;
    // oars: each swings on its thole pin, dipping on the drive and lifting on the recovery, all in time
    const oarList = ship.userData.oarList, row = clamp(state.row ?? 0, 0, 1), rowT = state.rowT ?? 0;
    if (oarList) {
      const swing = Math.sin(rowT) * 0.44 * row, dip = (0.08 + Math.max(0, Math.cos(rowT)) * 0.34) * row;
      for (const o of oarList) { o.group.rotation.y = o.side * swing; o.group.rotation.z = -o.side * dip; }
    }
    // the masthead pennant streams aft and flutters with the wind
    const flag = ship.userData.flag, fl = flag && flag.userData;
    if (fl) {
      const pos = fl.geo.attributes.position, gust = 0.55 + 0.45 * Math.min(1.3, force);
      for (let j = 0; j <= fl.cols; j++) {
        const u = j / fl.cols, z = fl.z0 - fl.len * u;
        const wave = Math.sin(time * 4.6 + u * 5.4) * 0.15 * u * gust + side * 0.06 * u;
        const lift = Math.sin(time * 3.2 + u * 4.2) * 0.035 * u * gust;
        const yTop = fl.y0 - 0.16 * u, yBot = fl.y1 + 0.3 * u;
        pos.setXYZ(j * 2, wave, yTop + lift, z);
        pos.setXYZ(j * 2 + 1, wave * 0.8, yBot + lift, z);
      }
      pos.needsUpdate = true;
      fl.geo.computeVertexNormals();
    }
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
    return meshList(list.map(part => ({ geo: part.geo, color: part.color })), kind, parent);
  }
  // a small pennant mesh whose vertices the dress function streams aft in the wind
  function makeFlag(color) {
    const cols = 6, geo = new THREE.BufferGeometry();
    const pos = new Float32Array((cols + 1) * 2 * 3), uv = new Float32Array((cols + 1) * 2 * 2), col = new Float32Array((cols + 1) * 2 * 3), idx = [];
    const c = linear(color);
    for (let j = 0; j <= cols; j++) for (let r = 0; r < 2; r++) {
      const i = j * 2 + r; col.set([c.r, c.g, c.b], i * 3); uv[i * 2] = j / cols * 1.4; uv[i * 2 + 1] = r * 0.35;
    }
    for (let j = 0; j < cols; j++) { const a = j * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, skin('cloth'));
    m.castShadow = true; m.frustumCulled = false;
    m.userData = { geo, cols, len: 1.35, z0: MAST + 0.02, y0: MAST_TOP + 0.68, y1: MAST_TOP + 0.32 };
    return m;
  }
  // a ship of her own, to be moved about: userData.sail (the rig) and userData.oars can be hidden; userData.ship is the hull
  function make(opts = {}) {
    const group = new THREE.Group(), all = hullAll(opts);
    for (const kind of ['wood', 'cloth', 'plain']) {
      const list = all.filter(p => p.role === '' && p.kind === kind);
      if (list.length) mesh(list, kind, group);
    }
    // each pair of oar parts gets its own pivot at the thole pin so it dips and pulls on its own
    const oars = new THREE.Group(); group.add(oars); group.userData.oars = oars;
    const oarList = [], byOar = new Map();
    for (const p of all.filter(p => p.role === 'oar')) {
      const key = p.oar.side + ':' + p.oar.k;
      let o = byOar.get(key);
      if (!o) {
        const pivot = V(p.oar.side * 1.48, 1.88, p.oar.z + 0.14);
        const g = new THREE.Group(); g.position.copy(pivot); oars.add(g);
        o = { group: g, pivot, side: p.oar.side, k: p.oar.k, parts: [] };
        byOar.set(key, o); oarList.push(o);
      }
      o.parts.push(p);
    }
    for (const o of oarList) {
      for (const kind of ['wood', 'cloth', 'plain']) {
        const list = o.parts.filter(p => p.kind === kind).map(p => ({ geo: p.geo.clone().translate(-o.pivot.x, -o.pivot.y, -o.pivot.z), color: p.color }));
        if (list.length) meshList(list, kind, o.group);
      }
    }
    group.userData.oarList = oarList;
    const rig = buildRig(opts);
    group.add(rig);
    group.userData.sail = rig;
    group.userData.sailRig = rig;
    group.add(rig.userData.running);
    const flag = makeFlag(opts.trim ?? 0x8a2f22); group.add(flag); group.userData.flag = flag;
    dress(group, { set: 1, sheet: 0.42, lee: 1, force: 1, time: 0, aboard: false, row: 0, rowT: 0 });
    return group;
  }
  /* Ships for sale at the yards: cargo in loads, speed against a fair wind, size on the water. Prices in silver. */
  const SHIPS = {
    skiff:   { name: 'Fishing skiff', price: 0, cap: 6, top: 0.82, scale: 0.56, sail: 0xcfc0a0, stripe: null, trim: 0x8a5a3a, open: true, oars: true, about: 'A small open boat: a few loads along the coast, and through the river mouths.' },
    felucca: { name: 'Felucca', price: 220, cap: 12, top: 0.95, scale: 0.76, sail: 0xe8dcc0, stripe: 0x2f4a7a, trim: 0x2f4a7a, oars: true, about: 'A nimble lateen-rigged boat for river and shore. Twice the skiff’s hold, and quicker.' },
    qarib:   { name: 'Coastal qarib', price: 520, cap: 24, top: 1.0, scale: 0.95, sail: 0xd9cdae, stripe: 0x9a3b2c, trim: 0x8a2f22, oars: true, about: 'The merchant dhow of the Levantine coast. Room for twenty-four loads.' },
    cog:     { name: 'Frankish cog', price: 1050, cap: 36, top: 1.06, scale: 1.08, sail: 0xf2eee2, stripe: 0x8a2a24, trim: 0x8a2a24, oars: true, about: 'A stout round ship of the Italian quarters: steady in a sea, with a deep hold.' },
    galley:  { name: 'Pilgrim galley', price: 1850, cap: 28, top: 1.22, scale: 1.1, sail: 0xe8d6b0, stripe: 0x243a63, trim: 0x243a63, oars: true, shields: true, about: 'Long and fast, with oars when the wind fails. The lord of a quick passage.' },
    dhow:    { name: 'Great dhow', price: 2900, cap: 54, top: 0.94, scale: 1.28, sail: 0xd8b06a, stripe: 0x6a2a24, trim: 0x6a2a24, oars: true, about: 'A deep-sea trader with a hold for fifty-four loads. Slow, but she pays for herself.' },
  };

  /* ---------- the rigging line a climber follows, in the hull's own lengths ---------- */
  function rigInfo(type) {
    return withStyle(type, () => {
      const f = hull(-1.25 / HALF, 1, 1), dx = f.x, dz = f.z - MAST, L = Math.hypot(dx, dz) || 1;
      return { foot: f, top: V(0, SHROUD_TOP, MAST), gap: [dx / L, dz / L], gapAngles: [-1, 1].map(s => { const q = hull(-1.25 / HALF, 1, s); return Math.atan2(q.z - MAST, q.x); }), nestY: NEST_Y };
    });
  }
  const climbCache = {};
  function climbKeys(type, side) {
    return withStyle(type, () => {
      const f = hull(-1.25 / HALF, 1, side), top = V(0, SHROUD_TOP, MAST), dx = f.x, dz = f.z - MAST, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
      const off = 0.44, atShroud = y => { const k = clamp((top.y - y) / (top.y - f.y), 0, 1); return V(f.x * k + ux * off, y, MAST + (f.z - MAST) * k + uz * off); };
      const arena = (r, y) => V(ux * r, y, MAST + uz * r);
      return [
        V(side * 0.95, DECK + 0.02, -1.25),
        V(side * Math.max(0.9, Math.abs(f.x) - 0.5), Math.max(f.y + 0.05, DECK + 0.3), -1.25),
        atShroud(f.y + 0.5),
        atShroud(4.3), atShroud(6.3), atShroud(8.2),
        arena(1.42, 8.7), arena(1.38, 9.8), arena(1.22, 10.7), arena(1.08, 11.02),
        arena(0.62, NEST_Y), arena(0.32, NEST_Y),
      ];
    });
  }
  function climbPoint(type, side, t) {
    const key = (type || 'qarib') + ':' + side;
    const cache = climbCache[key] || (() => {
      const K = climbKeys(type, side), cum = [0];
      for (let i = 1; i < K.length; i++) cum.push(cum[i - 1] + K[i].distanceTo(K[i - 1]));
      return climbCache[key] = { K, cum, total: cum[cum.length - 1] };
    })();
    const K = cache.K, target = clamp(t, 0, 1) * cache.total;
    let i = 0; while (i < K.length - 2 && cache.cum[i + 1] < target) i++;
    const u = clamp((target - cache.cum[i]) / ((cache.cum[i + 1] - cache.cum[i]) || 1), 0, 1);
    const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)];
    const u2 = u * u, u3 = u2 * u, out = V(0, 0, 0);
    for (const ax of ['x', 'y', 'z']) out[ax] = 0.5 * (2 * p1[ax] + (-p0[ax] + p2[ax]) * u + (2 * p0[ax] - 5 * p1[ax] + 4 * p2[ax] - p3[ax]) * u2 + (-p0[ax] + 3 * p1[ax] - 3 * p2[ax] + p3[ax]) * u3);
    out.y = Math.max(out.y, DECK + 0.02);
    return out;
  }
  function climbAngle(type, side, t) {
    const inf = rigInfo(type), ux = inf.gap[0] * side, uz = inf.gap[1];
    const face = Math.atan2(-ux, -uz), out = Math.atan2(ux, uz);
    const k = clamp((t - 0.84) / 0.12, 0, 1), s = k * k * (3 - 2 * k);
    return face + Math.atan2(Math.sin(out - face), Math.cos(out - face)) * s;
  }
  return { parts, make, dress, DECK, SHIPS, MAST, rigInfo, climbPoint, climbAngle, nestY: NEST_Y, shroudTop: SHROUD_TOP };
})();
