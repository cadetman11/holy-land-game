'use strict';
/* Real 3D boards, pieces and move markers for the three cabin games. The boards sit on the
   three cabin tables as part of the room, and BoardGames drives them with the same game states. */
const Board3D = (() => {
  const KINDS = ['chess', 'checkers', 'morris'];
  const HALF = 0.38, CELL = 0.095, STEP = 0.112, SURF = 0.05, MARK = 0.056, RAIL_TOP = 0.062;
  const D2R = Math.PI / 180;
  const colOf = i => i & 7, rowOf = i => i >> 3;
  let R = null;                      // the rules, given by BoardGames
  let seat = { kind: '', side: 0 };
  let tableLight = null;             // a warm lamp over the table in use
  const tables = {};
  const G = {}, M = {};

  const geo = (key, make) => G[key] || (G[key] = make());
  const pmat = (key, color, o = {}) => M[key] || (M[key] = new THREE.MeshStandardMaterial({
    color: linear(color), roughness: o.rough ?? .5, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .5,
  }));
  const fmat = (key, color, opacity) => M[key] || (M[key] = new THREE.MeshBasicMaterial({
    color, transparent: opacity < 1, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  }));

  const boxG = (w, h, d) => geo(`b:${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  const cylG = (rt, rb, h, s = 18) => geo(`c:${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
  const sphG = (r, s = 14) => geo(`s:${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.max(8, s - 2)));
  const latheG = (key, pts, seg = 18) => geo('l:' + key, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
  const torFlatG = (r, tube) => geo(`tf:${r},${tube}`, () => new THREE.TorusGeometry(r, tube, 8, 26).rotateX(Math.PI / 2));
  const planeG = s => geo(`pl:${s}`, () => new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2));
  const discG = r => geo(`d:${r}`, () => new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2));
  const ringG = (ri, ro) => geo(`r:${ri},${ro}`, () => new THREE.RingGeometry(ri, ro, 36).rotateX(-Math.PI / 2));

  const addMesh = (parent, g, m, x = 0, y = 0, z = 0, shadow = true) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    if (shadow) { mesh.castShadow = true; mesh.receiveShadow = true; }
    parent.add(mesh);
    return mesh;
  };
  const flat = (g, m, x, y, z) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.renderOrder = 2;
    return mesh;
  };

  /* ---------- pieces ---------- */
  const CH_PROFILE = {
    p: [[0, 0], [.028, 0], [.031, .004], [.030, .009], [.023, .013], [.017, .017], [.014, .023], [.013, .042], [.016, .047], [.021, .050], [.021, .054], [.014, .057], [.010, .061], [0, .061]],
    r: [[0, 0], [.029, 0], [.032, .004], [.031, .010], [.024, .014], [.019, .018], [.017, .024], [.017, .056], [.021, .062], [.026, .066], [.026, .078], [0, .078]],
    n: [[0, 0], [.029, 0], [.032, .004], [.031, .010], [.025, .014], [.021, .019], [0, .019]],
    b: [[0, 0], [.029, 0], [.032, .004], [.031, .010], [.024, .014], [.018, .018], [.015, .024], [.013, .034], [.012, .052], [.016, .057], [.022, .060], [.020, .064], [.016, .067], [.019, .072], [.021, .078], [.019, .086], [.014, .093], [.007, .098], [0, .099]],
    q: [[0, 0], [.030, 0], [.033, .005], [.031, .011], [.025, .015], [.019, .020], [.016, .027], [.015, .060], [.019, .068], [.026, .073], [.025, .077], [.019, .080], [0, .080]],
    k: [[0, 0], [.031, 0], [.034, .005], [.032, .012], [.026, .016], [.020, .021], [.017, .028], [.016, .060], [.020, .067], [.027, .072], [.026, .076], [.019, .078], [0, .078]],
  };
  const knightGeo = () => geo('knight', () => {
    const s = new THREE.Shape();
    const pts = [[-.018, .004], [-.021, .018], [-.018, .036], [-.010, .050], [-.002, .058], [0, .074], [-.003, .062], [.006, .060], [.010, .074],
      [.013, .062], [.021, .059], [.029, .050], [.035, .038], [.034, .030], [.025, .027], [.013, .022], [.008, .012], [.004, .004]];
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .016, bevelEnabled: true, bevelSize: .0025, bevelThickness: .002, bevelSegments: 2, curveSegments: 2 });
    g.translate(0, 0, -.008);
    return g;
  });
  const CH_SIDE = side => side === 0
    ? pmat('ivory', 0xf5ecd6, { rough: .32, metal: .02, env: .65 })
    : pmat('ebony', 0x2b2320, { rough: .30, metal: .08, env: .65 });
  const CHK_BODY = [[0, 0], [.024, 0], [.029, .002], [.030, .006], [.029, .011], [.025, .013], [.020, .014], [.022, .016], [.023, .019], [.022, .022], [.018, .024], [.012, .025], [.008, .024], [0, .022]];
  const MR_PROFILE = [[0, 0], [.023, 0], [.026, .002], [.026, .006], [.024, .009], [.019, .011], [.015, .014], [.012, .020], [.011, .028], [.014, .033], [.018, .036],
    [.018, .039], [.014, .042], [.010, .044], [.014, .049], [.017, .055], [.015, .061], [.009, .065], [.004, .066], [0, .066]];

  function addBlob(g, r) {
    const m = flat(discG(r), fmat('blob', 0x160c05, .24), 0, .0026, 0);
    m.renderOrder = 1;
    g.add(m);
  }
  function chessPiece(type, side) {
    const g = new THREE.Group(), m = CH_SIDE(side);
    addBlob(g, .034);
    addMesh(g, latheG('ch-' + type, CH_PROFILE[type]), m);
    if (type === 'p') {
      addMesh(g, sphG(.0155), m, 0, .072, 0);
    } else if (type === 'r') {
      addMesh(g, cylG(.026, .024, .016, 18), m, 0, .086, 0);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2, x = Math.cos(a) * .019, z = Math.sin(a) * .019;
        const merlon = addMesh(g, boxG(.012, .014, .010), m, x, .101, z);
        merlon.rotation.y = -a;
      }
    } else if (type === 'n') {
      const head = addMesh(g, knightGeo(), m, 0, .017, 0);
      head.rotation.y = side === 0 ? 0 : Math.PI;
    } else if (type === 'b') {
      addMesh(g, torFlatG(.016, .0022), m, 0, .058, 0);
    } else if (type === 'q') {
      addMesh(g, torFlatG(.020, .0035), m, 0, .081, 0);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        addMesh(g, sphG(.0055, 10), m, Math.cos(a) * .021, .088, Math.sin(a) * .021);
      }
      addMesh(g, sphG(.010, 12), m, 0, .092, 0);
    } else if (type === 'k') {
      addMesh(g, torFlatG(.021, .0035), m, 0, .079, 0);
      addMesh(g, boxG(.008, .034, .008), m, 0, .101, 0);
      addMesh(g, boxG(.020, .008, .008), m, 0, .105, 0);
    }
    return g;
  }
  function checkerPiece(side, king) {
    const g = new THREE.Group();
    const m = side === 0 ? pmat('chk-w', 0xf7ecd2, { rough: .28, metal: .02, env: .65 }) : pmat('chk-b', 0x2c211c, { rough: .28, metal: .06, env: .65 });
    addBlob(g, .037);
    addMesh(g, latheG('chk', CHK_BODY), m);
    if (king) {
      addMesh(g, latheG('chk', CHK_BODY), m, 0, .016, 0);
      addMesh(g, torFlatG(.019, .0028), pmat('goldp', 0xe2b24a, { rough: .26, metal: .85, env: .9 }), 0, .043, 0);
    }
    return g;
  }
  function morrisPiece(side) {
    const g = new THREE.Group();
    const m = side === 0 ? pmat('mr-w', 0xf0e1bf, { rough: .34, metal: .02, env: .6 }) : pmat('mr-b', 0x32211c, { rough: .32, metal: .06, env: .6 });
    addBlob(g, .031);
    addMesh(g, latheG('mr', MR_PROFILE), m);
    return g;
  }
  function makePiece(kind, p) {
    if (kind === 'chess') return chessPiece(p.t, p.c);
    if (kind === 'checkers') return checkerPiece(p.c, !!p.k);
    return morrisPiece(p.c);
  }
  function xy(kind, i) {
    if (kind === 'morris') { const q = R.morris.MP[i]; return [(q[1] - 3) * STEP, (q[0] - 3) * STEP]; }
    return [(colOf(i) - 3.5) * CELL, (rowOf(i) - 3.5) * CELL];
  }

  /* ---------- boards on the three tables ---------- */
  function buildTable(room, kind, tx, tz, top, wx, wz) {
    const root = new THREE.Group();
    root.position.set(tx, top, tz);
    room.add(root);
    const frame = pmat('frame', 0x4a2c16, { rough: .5, env: .4 });
    const frameHi = pmat('frame-hi', 0x6a4324, { rough: .46, env: .4 });
    const slab = addMesh(root, boxG(.80, .04, .80), pmat('slab', 0x35200f, { rough: .65, env: .3 }), 0, .02, 0, false);
    slab.receiveShadow = true;
    const railW = .02;
    for (const s of [-1, 1]) {
      addMesh(root, boxG(railW, RAIL_TOP, .80), frame, s * (HALF + railW / 2), RAIL_TOP / 2, 0);
      addMesh(root, boxG(.80 - 2 * railW, RAIL_TOP, railW), frameHi, 0, RAIL_TOP / 2, s * (HALF + railW / 2));
    }
    if (kind === 'morris') {
      const board = addMesh(root, boxG(.76, .012, .76), pmat('morris-board', 0xead7b2, { rough: .55, env: .3 }), 0, .044, 0, false);
      board.receiveShadow = true;
      const lineMat = pmat('morris-line', 0x4a2c16, { rough: .5, env: .3 });
      const MP = R.morris.MP, ADJ = R.morris.ADJ;
      for (let i = 0; i < 24; i++) {
        const [x, z] = xy('morris', i);
        addMesh(root, cylG(.017, .017, .004, 16), lineMat, x, .051, z, false);
      }
      for (let i = 0; i < 24; i++) for (const j of ADJ[i]) if (j > i) {
        const [x1, z1] = xy('morris', i), [x2, z2] = xy('morris', j);
        const w = Math.abs(x2 - x1) + .010, d = Math.abs(z2 - z1) + .010;
        addMesh(root, boxG(w, .004, d), lineMat, (x1 + x2) / 2, .051, (z1 + z2) / 2, false);
      }
    } else {
      const lightC = kind === 'chess' ? 0xead5ab : 0xe7ca95;
      const darkC = kind === 'chess' ? 0x865631 : 0x9e4a32;
      const light = pmat(kind + '-light', lightC, { rough: .52, env: .32 });
      const dark = pmat(kind + '-dark', darkC, { rough: .52, env: .32 });
      const tileG = boxG(CELL, .012, CELL);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const tile = addMesh(root, tileG, (r + c) % 2 === 0 ? light : dark, (c - 3.5) * CELL, .044, (r - 3.5) * CELL, false);
        tile.receiveShadow = true;
      }
    }
    const pieces = new THREE.Group(), markers = new THREE.Group(), fx = new THREE.Group();
    root.add(pieces, markers, fx);
    return { kind, root, wx, wz, wy: top, surfaceY: top + SURF, lx: tx, lz: tz, ly: top, pieces, markers, fx, anim: null, sig: '' };
  }
  function attachCabin(room, info) {
    if (tables.chess) return;
    for (const k of KINDS) {
      const at = info.tables[k];
      tables[k] = buildTable(room, k, at[0], at[1], info.top, info.cabin[0] + at[0], info.cabin[1] + at[1]);
    }
    tableLight = new THREE.PointLight(0xffe3b5, 0, 3.4, 2);
    room.add(tableLight);
  }

  /* ---------- markers on the playing surface ---------- */
  const FM = {
    warm: () => fmat('m-warm', 0xffc84a, .28),
    warm2: () => fmat('m-warm2', 0xffc84a, .40),
    red: () => fmat('m-red', 0xe84832, .36),
    redS: () => fmat('m-redS', 0xf2503a, .92),
    green: () => fmat('m-green', 0x37ba63, .92),
    greenSoft: () => fmat('m-greenSoft', 0x37ba63, .6),
    gold: () => fmat('m-gold', 0xffd35a, .95),
    goldSoft: () => fmat('m-goldSoft', 0xffd35a, .45),
  };
  function borderSquare(mg, i, mat) {
    const [x, z] = xy('chess', i), h = CELL / 2 - .004, len = CELL - .008, t = .008;
    const barX = boxG(len, .003, t), barZ = boxG(t, .003, len);
    for (const [dx, dz, g] of [[0, -h, barX], [0, h, barX], [-h, 0, barZ], [h, 0, barZ]]) {
      const m = flat(g, mat, x + dx, MARK, z + dz);
      m.renderOrder = 3;
      mg.add(m);
    }
  }
  function strip(mg, x1, z1, x2, z2, mat, w = .008) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    if (!len) return;
    const m = flat(boxG(w, .002, 1), mat, (x1 + x2) / 2, MARK, (z1 + z2) / 2);
    m.rotation.y = Math.atan2(dx, dz);
    m.scale.z = len;
    m.renderOrder = 3;
    mg.add(m);
  }
  function buildMarkers(t, kind, g, side, sel, lf, lt) {
    const mg = t.markers, add = m => { mg.add(m); return m; };
    if (kind === 'morris') {
      const mr = R.morris;
      if (lf >= 0) { const [x, z] = xy(kind, lf); add(flat(discG(.046), FM.warm(), x, MARK, z)); }
      if (lt >= 0) { const [x, z] = xy(kind, lt); add(flat(discG(.046), g.lastCap >= 0 ? FM.red() : FM.warm2(), x, MARK, z)); }
      for (const m of mr.MILLS) {
        const p0 = g.b[m[0]];
        if (!p0 || !m.every(i => g.b[i] && g.b[i].c === p0.c)) continue;
        const fresh = g.lastMill && m.every(i => g.lastMill.includes(i));
        for (const i of m) { const [x, z] = xy(kind, i); add(flat(ringG(.029, fresh ? .038 : .034), fresh ? FM.gold() : FM.goldSoft(), x, MARK, z)); }
        if (fresh) {
          const a = xy(kind, m[0]), b = xy(kind, m[1]), c = xy(kind, m[2]);
          strip(mg, a[0], a[1], c[0], c[1], FM.goldSoft(), .010);
          strip(mg, b[0], b[1], c[0], c[1], FM.goldSoft(), .010);
        }
      }
      if (g && !g.over && g.turn === side) {
        const ms = mr.moves(g, side);
        if (g.awaiting != null) {
          for (const m of ms) {
            const [x, z] = xy(kind, m.to);
            add(flat(ringG(.030, .039), FM.redS(), x, MARK + .001, z));
            const dot = flat(discG(.012), FM.redS(), x, SURF + .085, z);
            dot.renderOrder = 4;
            add(dot);
          }
        } else if (g.placed[side] < 9) {
          for (const m of ms) { const [x, z] = xy(kind, m.to); add(flat(discG(.014), FM.green(), x, MARK, z)); }
        } else {
          const movable = new Set(ms.map(m => m.from));
          for (const i of movable) if (i !== sel) { const [x, z] = xy(kind, i); add(flat(ringG(.029, .035), FM.greenSoft(), x, MARK, z)); }
          if (sel >= 0) {
            const [sx, sz] = xy(kind, sel);
            add(flat(ringG(.029, .039), FM.gold(), sx, MARK + .001, sz));
            for (const m of ms) if (m.from === sel) { const [x, z] = xy(kind, m.to); add(flat(discG(.014), FM.green(), x, MARK, z)); }
          }
        }
      }
      return;
    }
    // chess and checkers squares
    if (lf >= 0) { const [x, z] = xy(kind, lf); add(flat(planeG(CELL * .94), FM.warm(), x, MARK, z)); }
    if (lt >= 0) { const [x, z] = xy(kind, lt); add(flat(planeG(CELL * .94), FM.warm2(), x, MARK, z)); }
    if (!g || g.over || g.turn !== side) return;
    const ms = R[kind].moves(g, side);
    if (sel >= 0) {
      borderSquare(mg, sel, FM.gold());
      const seen = new Set();
      for (const m of ms) {
        if (m.from !== sel || seen.has(m.to)) continue;
        seen.add(m.to);
        const [x, z] = xy(kind, m.to);
        const target = g.b[m.to];
        const capture = !!target || (kind === 'checkers' && m.caps.length > 0);
        if (capture) {
          if (target) add(flat(ringG(.033, .044), FM.redS(), x, MARK + .001, z));
          else add(flat(discG(.018), FM.redS(), x, MARK, z));
          if (kind === 'checkers') for (const ci of m.caps) {
            const [cx, cz] = xy(kind, ci);
            add(flat(ringG(.033, .044), FM.redS(), cx, MARK + .001, cz));
          }
        } else {
          add(flat(discG(.018), FM.green(), x, MARK, z));
        }
      }
    }
  }

  /* ---------- syncing a table with a game state ---------- */
  function gSig(kind, g) {
    let s = kind + '|' + g.turn + '|' + (g.over || '') + '|' + (g.ep ?? '') + '|' + (g.castle ? JSON.stringify(g.castle) : '') + '|';
    for (let i = 0; i < g.b.length; i++) {
      const p = g.b[i];
      s += p ? (kind === 'chess' ? p.t + p.c : kind === 'checkers' ? (p.k ? 'K' : 'M') + p.c : p.c) : '.';
    }
    if (kind === 'morris') s += '|' + g.placed[0] + ',' + g.placed[1] + '|' + g.awaiting + '|' + (g.lastMill ? g.lastMill.join(',') : '') + '|' + g.lastCap;
    return s;
  }
  function sync(kind, g, o) {
    const t = tables[kind]; if (!t || !g) return;
    o = o || {};
    const active = !!o.active, real = active && !!o.real;
    const side = o.side === 1 ? 1 : 0;
    const sel = real && o.sel >= 0 ? o.sel : -1;
    const lf = real && o.lastFrom >= 0 ? o.lastFrom : -1;
    const lt = real && o.lastTo >= 0 ? o.lastTo : -1;
    const sig = gSig(kind, g) + '|' + active + '|' + (active ? [side, sel, lf, lt, real ? 1 : 0].join(',') : '');
    if (t.sig === sig) return;
    t.sig = sig;
    const hide = t.anim ? t.anim.hide : [];
    const pg = t.pieces, mg = t.markers;
    while (pg.children.length) pg.remove(pg.children[0]);
    while (mg.children.length) mg.remove(mg.children[0]);
    for (let i = 0; i < g.b.length; i++) {
      const p = g.b[i]; if (!p) continue;
      const group = makePiece(kind, p);
      const [x, z] = xy(kind, i);
      group.position.set(x, SURF, z);
      group.userData.sq = i;
      if (hide && hide.includes(i)) group.visible = false;
      pg.add(group);
    }
    if (real) buildMarkers(t, kind, g, side, sel, lf, lt);
    return t;
  }

  /* ---------- moving pieces ---------- */
  function stopAnim(t) {
    if (!t.anim) return;
    const a = t.anim;
    if (a.group && a.group.parent) a.group.parent.remove(a.group);
    if (a.rook && a.rook.group && a.rook.group.parent) a.rook.group.parent.remove(a.rook.group);
    t.anim = null;
    for (const c of t.pieces.children) c.visible = true;
  }
  function anim(kind, mv, after) {
    const t = tables[kind]; if (!t || !mv || !after) return;
    stopAnim(t);
    if (kind === 'morris') {
      if (mv.capture) return;
      const p = mv.to >= 0 ? after.b[mv.to] : null; if (!p) return;
      const [x2, z2] = xy(kind, mv.to);
      if (mv.from < 0 || mv.from >= 24) {
        const g = makePiece(kind, p); g.position.set(x2, SURF + .26, z2); t.fx.add(g);
        t.anim = { group: g, dur: .26, drop: .26, x: x2, z: z2, hide: [mv.to], t: 0 };
      } else {
        const [x1, z1] = xy(kind, mv.from), flying = !!mv.fly;
        const g = makePiece(kind, p); g.position.set(x1, SURF, z1); t.fx.add(g);
        t.anim = { group: g, dur: flying ? .30 : .20, pts: [[x1, z1], [x2, z2]], lift: flying ? .12 : .035, hide: [mv.to], t: 0 };
      }
      t.sig = '';
      return;
    }
    if (mv.from < 0 || mv.to < 0 || mv.from === mv.to) return;
    const p = after.b[mv.to]; if (!p) return;
    if (kind === 'checkers') {
      const path = Array.isArray(mv.path) && mv.path.length >= 2 ? mv.path : [mv.from, mv.to];
      const pts = path.map(i => xy(kind, i));
      const g = makePiece(kind, p), [x0, z0] = pts[0];
      g.position.set(x0, SURF, z0); t.fx.add(g);
      t.anim = { group: g, dur: .16 * Math.max(1, pts.length - 1) + .04, pts, lift: .065, hide: [mv.to], t: 0 };
      t.sig = '';
      return;
    }
    const [x1, z1] = xy(kind, mv.from), [x2, z2] = xy(kind, mv.to);
    const g = makePiece(kind, p); g.position.set(x1, SURF, z1); t.fx.add(g);
    const hide = [mv.to];
    let rook = null;
    if (mv.flag === 'castleK' || mv.flag === 'castleQ') {
      const home = p.c === 0 ? 7 : 0;
      const rf = home * 8 + (mv.flag === 'castleK' ? 7 : 0), rt = home * 8 + (mv.flag === 'castleK' ? 5 : 3);
      hide.push(rt);
      const rp = after.b[rt];
      if (rp) {
        const rg = makePiece(kind, rp), [rx, rz] = xy(kind, rf), [tx, tz] = xy(kind, rt);
        rg.position.set(rx, SURF, rz); t.fx.add(rg);
        rook = { group: rg, pts: [[rx, rz], [tx, tz]] };
      }
    }
    t.anim = { group: g, dur: .24, pts: [[x1, z1], [x2, z2]], lift: .045, hide, rook, t: 0 };
    t.sig = '';
  }
  function animSync(kind, lf, lt, prev, after, by) {
    const t = tables[kind]; if (!t || !prev || !after || (by !== 0 && by !== 1)) return;
    if (gSig(kind, prev) === gSig(kind, after)) return;   // this browser already played the move
    if (lt < 0 || lt >= after.b.length) return;
    if (kind === 'morris') {
      const p = after.b[lt]; if (!p || lf === lt) return;
      if (lf < 0) {
        if (after.placed[p.c] > prev.placed[p.c]) anim(kind, { from: -1, to: lt, place: true }, after);
        return;
      }
      const [x1, z1] = xy(kind, lf), [x2, z2] = xy(kind, lt);
      anim(kind, { from: lf, to: lt, fly: Math.hypot(x2 - x1, z2 - z1) > STEP * 1.5 }, after);
      return;
    }
    if (lf < 0 || lf === lt) return;
    anim(kind, { from: lf, to: lt, path: [lf, lt], flag: '' }, after);
  }
  function update(dt) {
    dt = Math.min(.06, Math.max(0, dt || 0));
    for (const k of KINDS) {
      const t = tables[k], a = t && t.anim; if (!a) continue;
      a.t += dt;
      const p = Math.min(1, a.t / a.dur);
      if (a.drop != null) {
        const u = 1 - p;
        a.group.position.set(a.x, SURF + a.drop * u * u, a.z);
      } else {
        const pts = a.pts, n = Math.max(1, pts.length - 1);
        const f = Math.min(n - 1e-6, p * n), seg = Math.floor(f), u = f - seg;
        const e = u * u * (3 - 2 * u);
        const [x1, z1] = pts[seg], [x2, z2] = pts[Math.min(n, seg + 1)];
        a.group.position.set(x1 + (x2 - x1) * e, SURF + Math.sin(Math.PI * u) * (a.lift || 0), z1 + (z2 - z1) * e);
      }
      if (a.rook) {
        const e = p * p * (3 - 2 * p);
        const [x1, z1] = a.rook.pts[0], [x2, z2] = a.rook.pts[1];
        a.rook.group.position.set(x1 + (x2 - x1) * e, SURF + Math.sin(Math.PI * p) * .015, z1 + (z2 - z1) * e);
      }
      if (p >= 1) stopAnim(t);
    }
  }

  /* ---------- the seated view and pointer picking ---------- */
  function setView(kind, side) {
    seat.kind = kind || ''; seat.side = side === 1 ? 1 : 0;
    const t = seat.kind ? tables[seat.kind] : null;
    if (tableLight) {
      if (t) { tableLight.position.set(t.lx, t.ly + 1.12, t.lz + .10); tableLight.intensity = .95; }
      else tableLight.intensity = 0;
    }
  }
  function camView() {
    const t = seat.kind ? tables[seat.kind] : null; if (!t) return null;
    const dir = seat.side === 1 ? -1 : 1;
    const aspect = Math.max(.25, (typeof camera !== 'undefined' && camera.aspect) || 1.6);
    const narrow = Math.max(0, Math.min(1, (1.2 - aspect) / .74));   // 0 on a wide screen, 1 on a held phone
    const back = .96 + .24 * narrow, up = .47 + .17 * narrow, ahead = .055;
    const sy = t.wy + SURF;
    const want = new THREE.Vector3(t.wx, sy + up, t.wz + dir * back);
    const look = new THREE.Vector3(t.wx, sy - .015, t.wz - dir * ahead);
    // widen the lens on a narrow screen so the near corners of the board still fit
    const dY = up + .015, dZ = back + ahead, len = Math.hypot(dY, dZ);
    const depth = up * (dY / len) + Math.max(.1, back - HALF) * (dZ / len);
    const needV = Math.max(Math.tan(27.5 * D2R), .40 / (depth * aspect * .90));
    const fov = Math.min(102, 2 * Math.atan(needV) / D2R);
    return { want, look, focus: new THREE.Vector3(t.wx, 0, t.wz), fov };
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function pick(kind, clientX, clientY) {
    const t = tables[kind]; if (!t || typeof camera === 'undefined' || typeof renderer === 'undefined') return null;
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc, camera);
    plane.setFromNormalAndCoplanarPoint(up, new THREE.Vector3(t.wx, t.wy + SURF, t.wz));
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    const lx = hit.x - t.wx, lz = hit.z - t.wz;
    if (kind === 'morris') {
      const MP = R.morris.MP;
      let best = -1, bd = .066;
      for (let i = 0; i < 24; i++) {
        const x = (MP[i][1] - 3) * STEP, z = (MP[i][0] - 3) * STEP, d = Math.hypot(lx - x, lz - z);
        if (d < bd) { bd = d; best = i; }
      }
      return best >= 0 ? { point: best } : null;
    }
    if (Math.abs(lx) > HALF || Math.abs(lz) > HALF) return null;
    const col = Math.floor((lx + HALF) / CELL), row = Math.floor((lz + HALF) / CELL);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    return { c: col, r: row };
  }

  function init(rules) { R = rules; }
  return { init, attachCabin, hasTables: () => !!tables.chess, sync, anim, animSync, update, pick, camView, setView, stopAnim };
})();
