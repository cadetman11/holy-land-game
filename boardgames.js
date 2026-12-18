'use strict';
/* Chess and checkers below deck. Play alone against the computer, or invite a friend from your party.
   In a game with a friend the host's browser keeps the true board and sends it after every move,
   so both players always see the same position. Friend messages go through Net (relayed by the leader). */
const BoardGames = (() => {
  const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const rowOf = i => i >> 3, colOf = i => i & 7, sq = (r, c) => r * 8 + c;
  const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const is = (p, t, c) => !!p && p.t === t && p.c === c;

  /* ================= chess ================= */
  const Chess = (() => {
    const START = ['rnbqkbnr', 'pppppppp', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'];
    const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
    function start() {
      const b = [];
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const ch = START[r][c];
        b.push(ch === '.' ? null : { t: ch.toLowerCase(), c: ch === ch.toUpperCase() ? 0 : 1 });
      }
      return { b, turn: 0, ep: -1, castle: { 0: { k: true, q: true }, 1: { k: true, q: true } }, plies: 0, over: null };
    }
    // is square i attacked by side `by`?
    function attacked(b, i, by) {
      const r = rowOf(i), c = colOf(i), dir = by === 0 ? -1 : 1, pr = r - dir;
      if (on(pr, c - 1) && is(b[sq(pr, c - 1)], 'p', by)) return true;
      if (on(pr, c + 1) && is(b[sq(pr, c + 1)], 'p', by)) return true;
      for (const [dr, dc] of KNIGHT) if (on(r + dr, c + dc) && is(b[sq(r + dr, c + dc)], 'n', by)) return true;
      for (const [dr, dc] of [...DIAG, ...ORTH]) if (on(r + dr, c + dc) && is(b[sq(r + dr, c + dc)], 'k', by)) return true;
      for (const [dr, dc] of DIAG) {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc)) {
          const p = b[sq(rr, cc)];
          if (p) { if (p.c === by && (p.t === 'b' || p.t === 'q')) return true; break; }
          rr += dr; cc += dc;
        }
      }
      for (const [dr, dc] of ORTH) {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc)) {
          const p = b[sq(rr, cc)];
          if (p) { if (p.c === by && (p.t === 'r' || p.t === 'q')) return true; break; }
          rr += dr; cc += dc;
        }
      }
      return false;
    }
    function kingSq(b, side) {
      for (let i = 0; i < 64; i++) if (b[i] && b[i].t === 'k' && b[i].c === side) return i;
      return -1;
    }
    function inCheck(st, side) {
      const k = kingSq(st.b, side);
      return k >= 0 && attacked(st.b, k, 1 - side);
    }
    // every move that follows the rules of the pieces, before the king-safety test
    function pseudo(st, side, capsOnly) {
      const b = st.b, out = [], add = (from, to, flag, promo) => out.push({ from, to, flag: flag || '', promo: !!promo, path: [from, to] });
      for (let i = 0; i < 64; i++) {
        const p = b[i];
        if (!p || p.c !== side) continue;
        const r = rowOf(i), c = colOf(i);
        if (p.t === 'p') {
          const dir = side === 0 ? -1 : 1, home = side === 0 ? 6 : 1, last = side === 0 ? 0 : 7, r1 = r + dir;
          if (!capsOnly && on(r1, c) && !b[sq(r1, c)]) {
            if (r1 === last) add(i, sq(r1, c), 'promo', true);
            else {
              add(i, sq(r1, c), '');
              if (r === home && !b[sq(r + 2 * dir, c)]) add(i, sq(r + 2 * dir, c), '2');
            }
          }
          for (const dc of [-1, 1]) {
            if (!on(r1, c + dc)) continue;
            const to = sq(r1, c + dc), t = b[to];
            if (t && t.c !== side) add(i, to, r1 === last ? 'promo' : '', r1 === last);
            else if (!t && to === st.ep) add(i, to, 'ep');
          }
        } else if (p.t === 'n' || p.t === 'k') {
          const dirs = p.t === 'n' ? KNIGHT : [...DIAG, ...ORTH];
          for (const [dr, dc] of dirs) {
            const rr = r + dr, cc = c + dc;
            if (!on(rr, cc)) continue;
            const t = b[sq(rr, cc)];
            if (t && t.c === side) continue;
            if (capsOnly && !t) continue;
            add(i, sq(rr, cc), '');
          }
          if (p.t === 'k' && !capsOnly) {   // castling
            const home = side === 0 ? 7 : 0, cs = st.castle[side];
            if (i === sq(home, 4) && !attacked(b, i, 1 - side)) {
              if (cs.k && !b[sq(home, 5)] && !b[sq(home, 6)] && is(b[sq(home, 7)], 'r', side) && !attacked(b, sq(home, 5), 1 - side) && !attacked(b, sq(home, 6), 1 - side)) add(i, sq(home, 6), 'castleK');
              if (cs.q && !b[sq(home, 3)] && !b[sq(home, 2)] && !b[sq(home, 1)] && is(b[sq(home, 0)], 'r', side) && !attacked(b, sq(home, 3), 1 - side) && !attacked(b, sq(home, 2), 1 - side)) add(i, sq(home, 2), 'castleQ');
            }
          }
        } else {
          const dirs = p.t === 'b' ? DIAG : p.t === 'r' ? ORTH : [...DIAG, ...ORTH];
          for (const [dr, dc] of dirs) {
            let rr = r + dr, cc = c + dc;
            while (on(rr, cc)) {
              const t = b[sq(rr, cc)];
              if (t && t.c === side) break;
              if (!capsOnly || t) add(i, sq(rr, cc), '');
              if (t) break;
              rr += dr; cc += dc;
            }
          }
        }
      }
      return out;
    }
    // play a move on a copy of the state, with no tests
    function raw(st, mv) {
      const b = st.b.slice(), p = b[mv.from];
      b[mv.from] = null;
      if (mv.flag === 'ep') b[mv.to + (p.c === 0 ? 8 : -8)] = null;
      b[mv.to] = mv.promo ? { t: 'q', c: p.c } : p;
      const castle = { 0: { k: st.castle[0].k, q: st.castle[0].q }, 1: { k: st.castle[1].k, q: st.castle[1].q } };
      const home = p.c === 0 ? 7 : 0;
      if (p.t === 'k') {
        castle[p.c].k = castle[p.c].q = false;
        if (mv.flag === 'castleK') { b[sq(home, 5)] = b[sq(home, 7)]; b[sq(home, 7)] = null; }
        if (mv.flag === 'castleQ') { b[sq(home, 3)] = b[sq(home, 0)]; b[sq(home, 0)] = null; }
      }
      if (p.t === 'r') {
        if (mv.from === sq(home, 7)) castle[p.c].k = false;
        if (mv.from === sq(home, 0)) castle[p.c].q = false;
      }
      for (const s of [0, 1]) {   // a rook taken on its home square ends that side of castling
        const h = s === 0 ? 7 : 0;
        if (mv.to === sq(h, 7)) castle[s].k = false;
        if (mv.to === sq(h, 0)) castle[s].q = false;
      }
      const ep = p.t === 'p' && Math.abs(mv.to - mv.from) === 16 ? (mv.from + mv.to) / 2 : -1;
      return { b, turn: 1 - p.c, ep, castle, plies: st.plies + 1, over: null };
    }
    const safe = (st, mv, side) => { const n = raw(st, mv), k = kingSq(n.b, side); return k >= 0 && !attacked(n.b, k, 1 - side); };
    function moves(st, side = st.turn) {
      if (st.over) return [];
      return pseudo(st, side).filter(m => safe(st, m, side));
    }
    function finish(st) {
      const ms = moves(st, st.turn);
      if (ms.length) { if (st.plies > 180) st.over = 'Draw'; return st; }
      st.over = inCheck(st, st.turn) ? (st.turn === 0 ? 'Black wins' : 'White wins') : 'Draw — stalemate';
      return st;
    }
    const play = (st, mv) => finish(raw(st, mv));
    function score(st) {
      let s = 0;
      for (let i = 0; i < 64; i++) {
        const p = st.b[i];
        if (!p) continue;
        let v = VAL[p.t];
        const r = rowOf(i), c = colOf(i), centre = 4 - (Math.abs(3.5 - r) + Math.abs(3.5 - c));
        if (p.t !== 'k') v += centre * (p.t === 'n' || p.t === 'b' ? 4 : 2);
        if (p.t === 'p') v += (p.c === 0 ? 6 - r : r - 1) * 6;
        s += p.c === 0 ? v : -v;
      }
      return s;
    }
    // two moves ahead for each side, taking captures first
    function search(st, depth, alpha, beta) {
      if (st.over) return st.over === 'White wins' ? 90000 : st.over === 'Black wins' ? -90000 : 0;
      if (depth <= 0) return score(st);
      const ms = pseudo(st, st.turn, false).filter(m => safe(st, m, st.turn));
      if (!ms.length) return inCheck(st, st.turn) ? (st.turn === 0 ? -90000 : 90000) : 0;
      ms.sort((x, y) => ((y.flag === 'ep' || st.b[y.to]) ? 1 : 0) - ((x.flag === 'ep' || st.b[x.to]) ? 1 : 0));
      if (st.turn === 0) {
        let best = -Infinity;
        for (const m of ms) { best = Math.max(best, search(raw(st, m), depth - 1, alpha, beta)); alpha = Math.max(alpha, best); if (beta <= alpha) break; }
        return best;
      }
      let best = Infinity;
      for (const m of ms) { best = Math.min(best, search(raw(st, m), depth - 1, alpha, beta)); beta = Math.min(beta, best); if (beta <= alpha) break; }
      return best;
    }
    function pick(st, side) {
      const ms = moves(st, side);
      if (!ms.length) return null;
      let best = ms[0], bv = side === 0 ? -Infinity : Infinity;
      for (const m of ms) {
        const n = raw(st, m);
        const v = search(finish(n), 2, -Infinity, Infinity) + (Math.random() - 0.5) * 8;
        if (side === 0 ? v > bv : v < bv) { bv = v; best = m; }
      }
      return best;
    }
    function clean(o) {   // a board sent by the other player, checked before use
      if (!o || !Array.isArray(o.b) || o.b.length !== 64) return null;
      const b = o.b.map(p => (p && typeof p.t === 'string' && p.t.length === 1 && 'pnbrqk'.includes(p.t) && (p.c === 0 || p.c === 1)) ? { t: p.t, c: p.c } : null);
      if (kingSq(b, 0) < 0 || kingSq(b, 1) < 0) return null;
      const cs = s => ({ k: !!(o.castle && o.castle[s] && o.castle[s].k), q: !!(o.castle && o.castle[s] && o.castle[s].q) });
      return {
        b, turn: o.turn === 1 ? 1 : 0, ep: Number.isInteger(o.ep) && o.ep >= 0 && o.ep < 64 ? o.ep : -1,
        castle: { 0: cs(0), 1: cs(1) }, plies: Math.max(0, Math.min(9999, +o.plies || 0)),
        over: typeof o.over === 'string' ? o.over.slice(0, 40) : null,
      };
    }
    return { start, moves, play, pick, clean, inCheck };
  })();

  /* ================= checkers ================= */
  const Checkers = (() => {
    const dark = i => (rowOf(i) + colOf(i)) % 2 === 1;
    function start() {
      const b = new Array(64).fill(null);
      for (let i = 0; i < 64; i++) if (dark(i)) {
        const r = rowOf(i);
        if (r < 3) b[i] = { c: 1, k: false };
        else if (r > 4) b[i] = { c: 0, k: false };
      }
      return { b, turn: 0, plies: 0, over: null };
    }
    // all full jump sequences from pos; complete sequences are added to out
    function jumpSeq(b, pos, king, side, path, caps, out) {
      const r = rowOf(pos), c = colOf(pos), dirs = king ? [-1, 1] : [side === 0 ? -1 : 1];
      let found = 0;
      for (const dr of dirs) for (const dc of [-1, 1]) {
        const tr = r + 2 * dr, tc = c + 2 * dc;
        if (!on(tr, tc)) continue;
        const mid = sq(r + dr, c + dc), to = sq(tr, tc), t = b[mid];
        if (!t || t.c === side || b[to] || caps.includes(mid)) continue;
        found++;
        const kingMe = !king && tr === (side === 0 ? 0 : 7);
        const np = [...path, to], nc = [...caps, mid];
        if (kingMe) { out.push({ from: path[0], to, path: np, caps: nc }); continue; }   // crowning ends the move
        const b2 = b.slice();
        b2[mid] = null; b2[pos] = null;
        if (!jumpSeq(b2, to, king, side, np, nc, out)) out.push({ from: path[0], to, path: np, caps: nc });
      }
      return found;
    }
    function moves(st, side = st.turn) {
      if (st.over) return [];
      const out = [], b = st.b;
      for (let i = 0; i < 64; i++) { const p = b[i]; if (p && p.c === side && dark(i)) jumpSeq(b, i, p.k, side, [i], [], out); }
      if (out.length) return out;   // a jump must be taken
      for (let i = 0; i < 64; i++) {
        const p = b[i];
        if (!p || p.c !== side) continue;
        const r = rowOf(i), c = colOf(i), dirs = p.k ? [-1, 1] : [side === 0 ? -1 : 1];
        for (const dr of dirs) for (const dc of [-1, 1]) {
          const rr = r + dr, cc = c + dc;
          if (!on(rr, cc)) continue;
          const to = sq(rr, cc);
          if (!b[to]) out.push({ from: i, to, path: [i, to], caps: [] });
        }
      }
      return out;
    }
    function raw(st, mv) {
      const b = st.b.slice(), p = b[mv.from];
      b[mv.from] = null;
      for (const cap of mv.caps) b[cap] = null;
      const end = mv.path[mv.path.length - 1];
      b[end] = { c: p.c, k: p.k || rowOf(end) === (p.c === 0 ? 0 : 7) };
      return { b, turn: 1 - p.c, plies: st.plies + 1, over: null };
    }
    function finish(st) {
      const ms = moves(st, st.turn);
      if (!ms.length) st.over = st.turn === 0 ? 'Black wins' : 'White wins';
      else if (st.plies > 160) st.over = 'Draw';
      else if (!st.b.some(p => p && p.c !== st.turn)) st.over = st.turn === 0 ? 'White wins' : 'Black wins';
      return st;
    }
    const play = (st, mv) => finish(raw(st, mv));
    function score(st) {
      let s = 0;
      for (let i = 0; i < 64; i++) {
        const p = st.b[i];
        if (!p) continue;
        const r = rowOf(i), c = colOf(i), adv = p.c === 0 ? 7 - r : r;
        const v = p.k ? 190 : 100 + adv * 4 + (p.c === 0 ? (c > 0 && c < 7 ? 4 : 0) : (r === 0 && (c === 1 || c === 3 || c === 5) ? 8 : 0));
        s += p.c === 0 ? v : -v;
      }
      return s;
    }
    function search(st, depth, alpha, beta) {
      if (st.over) return st.over === 'White wins' ? 50000 : st.over === 'Black wins' ? -50000 : 0;
      if (depth <= 0) return score(st);
      const ms = moves(st, st.turn);
      if (st.turn === 0) {
        let best = -Infinity;
        for (const m of ms) { best = Math.max(best, search(raw(st, m), depth - 1, alpha, beta)); alpha = Math.max(alpha, best); if (beta <= alpha) break; }
        return best;
      }
      let best = Infinity;
      for (const m of ms) { best = Math.min(best, search(raw(st, m), depth - 1, alpha, beta)); beta = Math.min(beta, best); if (beta <= alpha) break; }
      return best;
    }
    function pick(st, side) {
      const ms = moves(st, side);
      if (!ms.length) return null;
      let best = ms[0], bv = side === 0 ? -Infinity : Infinity;
      for (const m of ms) {
        const v = search(finish(raw(st, m)), 4, -Infinity, Infinity) + (Math.random() - 0.5) * 6;
        if (side === 0 ? v > bv : v < bv) { bv = v; best = m; }
      }
      return best;
    }
    function clean(o) {
      if (!o || !Array.isArray(o.b) || o.b.length !== 64) return null;
      const b = o.b.map((p, i) => (dark(i) && p && (p.c === 0 || p.c === 1) ? { c: p.c, k: !!p.k } : null));
      const men = side => b.filter(p => p && p.c === side).length;
      if (!men(0) || !men(1)) return null;
      return { b, turn: o.turn === 1 ? 1 : 0, plies: Math.max(0, Math.min(9999, +o.plies || 0)), over: typeof o.over === 'string' ? o.over.slice(0, 40) : null };
    }
    return { start, moves, play, pick, clean };
  })();

  const Rules = { chess: Chess, checkers: Checkers };

  /* ================= the panel ================= */
  let panel = null, cvs = null, ctx = null, titleEl = null, statusEl = null, setupEl = null, footEl = null;
  let kind = 'chess', solo = null, friend = null, pending = null, waiting = null, sel = -1, lastFrom = -1, lastTo = -1;

  const btn = (label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.onclick = () => { b.blur(); fn(); }; return b; };

  function ensurePanel() {
    if (panel) return;
    panel = document.createElement('div');
    panel.id = 'boardGame'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Board games');
    panel.innerHTML = '<div class="bgHead"><b id="bgTitle"></b><button id="bgX" type="button">Close</button></div>'
      + '<div id="bgSetup"></div><div id="bgStatus"></div><canvas id="bgCanvas" width="480" height="480"></canvas><div id="bgFoot"></div>';
    document.body.append(panel);
    cvs = panel.querySelector('#bgCanvas'); ctx = cvs.getContext('2d');
    titleEl = panel.querySelector('#bgTitle'); statusEl = panel.querySelector('#bgStatus');
    setupEl = panel.querySelector('#bgSetup'); footEl = panel.querySelector('#bgFoot');
    panel.querySelector('#bgX').onclick = () => { panel.querySelector('#bgX').blur(); hide(); };
    cvs.addEventListener('click', e => {
      const r = cvs.getBoundingClientRect(), x = (e.clientX - r.left) / Math.max(1, r.width) * 480, y = (e.clientY - r.top) / Math.max(1, r.height) * 480;
      click(Math.floor(x / 60) - 0, Math.floor(y / 60) - 0, x, y);
    });
    panel.addEventListener('keydown', e => e.stopPropagation());
    panel.addEventListener('pointerdown', e => e.stopPropagation());
  }
  const pair = () => (friend && friend.kind === kind ? friend : null);
  const shown = () => { const f = pair(); return f ? f.game : solo && solo.kind === kind ? solo.game : null; };
  const mySide = () => { const f = pair(); return f ? f.side : 0; };

  function open(k) {
    ensurePanel();
    kind = k === 'checkers' ? 'checkers' : 'chess';
    sel = -1;
    panel.style.display = 'block';
    render();
  }
  function hide() { if (panel) panel.style.display = 'none'; sel = -1; }

  function startSolo() {
    solo = { kind, game: Rules[kind].start() };
    lastFrom = lastTo = -1; sel = -1;
    render();
  }
  function invite(id, name) {
    if (!Net.sendBoard) return say('Join a party to play with a friend', 1.8);
    if (!Net.sendBoard(kind, { m: 'inv' }, id)) return say('Join a party to play with a friend', 1.8);
    waiting = { id, name, kind, sent: true };
    render();
    say(`You asked ${name} to play ${kind}`, 2);
  }
  function answerInvite(yes) {
    const p = pending; pending = null;
    if (!p) return;
    if (!yes) { Net.sendBoard(p.kind, { m: 'decline' }, p.fromId); render(); say(`You declined ${p.name}'s game`, 1.6); return; }
    if (friend) { Net.sendBoard(p.kind, { m: 'decline', why: 'busy' }, p.fromId); render(); return; }
    kind = p.kind; waiting = { id: p.fromId, name: p.name, kind: p.kind, sent: false };
    Net.sendBoard(p.kind, { m: 'accept' }, p.fromId);
    render();
    say(`You accepted ${p.name}'s game of ${p.kind}`, 2);
  }
  function sendSync() {
    if (!friend || !friend.host) return;
    Net.sendBoard(friend.kind, { m: 'sync', st: friend.game, lf: lastFrom, lt: lastTo }, friend.oppId);
  }
  function resign() {
    if (!friend) return;
    Net.sendBoard(friend.kind, { m: 'resign' }, friend.oppId);
    friend.game.over = 'You resigned';
    render();
  }
  function resetFriend() {
    friend.game = Rules[friend.kind].start();
    lastFrom = lastTo = -1; sel = -1;
    sendSync();
    render();
  }
  function newGame() {
    if (!friend) return;
    if (friend.host) resetFriend();
    else { Net.sendBoard(friend.kind, { m: 'rematch' }, friend.oppId); say(`Asked ${friend.oppName} for a new game`, 1.8); }
  }

  function statusText() {
    if (pending) return `${pending.name} invites you to play ${pending.kind}.`;
    if (waiting) return waiting.sent ? `Waiting for ${waiting.name} to accept…` : `Starting the game with ${waiting.name}…`;
    const g = shown();
    if (!g) return 'Play the computer, or invite a friend from your party.';
    const f = pair();
    if (g.over) return `Game over — ${g.over}.`;
    const chk = kind === 'chess' && Chess.inCheck(g, g.turn) ? '  Check!' : '';
    if (f) return (g.turn === f.side ? 'Your move' : `${f.oppName} to move`) + chk;
    return (g.turn === 0 ? 'Your move' : 'The computer is thinking…') + chk;
  }

  function render() {
    if (!panel) return;
    titleEl.textContent = kind === 'chess' ? 'Chess' : 'Checkers';
    setupEl.replaceChildren();
    footEl.textContent = '';
    panel.classList.toggle('inviting', !!pending);
    if (pending) {
      statusEl.textContent = statusText();
      setupEl.append(btn('Accept', () => answerInvite(true)), btn('Decline', () => answerInvite(false)));
      return;
    }
    const f = pair(), g = shown();
    if (f) {
      const tag = document.createElement('span'); tag.className = 'bgTag';
      tag.textContent = `With ${f.oppName} — you play ${f.side === 0 ? 'White' : 'Black'}`;
      setupEl.append(tag);
      if (!g.over) setupEl.append(btn('Resign', resign));
      else setupEl.append(btn(f.host ? 'New game' : 'Ask for a new game', newGame));
    } else {
      setupEl.append(btn(solo && solo.kind === kind ? 'New game alone' : 'Play alone', startSolo));
      if (waiting) {
        const w = document.createElement('span'); w.className = 'bgTag'; w.textContent = `Asked ${waiting.name}…`;
        setupEl.append(w, btn('Cancel', () => { waiting = null; render(); }));
      } else if (!friend) {
        const members = Net.members ? Net.members() : [];
        for (const m of members) setupEl.append(btn(`Invite ${m.name}`, () => invite(m.id, m.name)));
        if (!members.length) { const n = document.createElement('span'); n.className = 'bgTag'; n.textContent = 'No friends in your party yet — press O to join or invite one.'; setupEl.append(n); }
      }
    }
    statusEl.textContent = statusText();
    draw();
  }

  /* ---------- the board on screen ---------- */
  const B = 16, S = 56, GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  function draw() {
    if (!ctx) return;
    const g = shown() || Rules[kind].start(), c = ctx;
    c.clearRect(0, 0, 480, 480);
    c.fillStyle = '#4a2e18'; c.fillRect(0, 0, 480, 480);
    for (let r = 0; r < 8; r++) for (let cc = 0; cc < 8; cc++) {
      const light = (r + cc) % 2 === 0;
      c.fillStyle = kind === 'chess' ? (light ? '#e8d7b0' : '#8a5a34') : (light ? '#e0c088' : '#9a3b2c');
      c.fillRect(B + cc * S, B + r * S, S, S);
    }
    if (g && lastFrom >= 0 && lastTo >= 0) {
      c.fillStyle = 'rgba(255,220,110,.3)';
      c.fillRect(B + colOf(lastFrom) * S, B + rowOf(lastFrom) * S, S, S);
      c.fillRect(B + colOf(lastTo) * S, B + rowOf(lastTo) * S, S, S);
    }
    if (g && sel >= 0) { c.strokeStyle = '#ffd76a'; c.lineWidth = 4; c.strokeRect(B + colOf(sel) * S + 2, B + rowOf(sel) * S + 2, S - 4, S - 4); }
    if (g) {
      if (kind === 'chess') {
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = 'bold 46px "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "DejaVu Sans", serif';
        c.lineWidth = 3; c.lineJoin = 'round';
        for (let i = 0; i < 64; i++) {
          const p = g.b[i]; if (!p) continue;
          const x = B + colOf(i) * S + S / 2, y = B + rowOf(i) * S + S / 2 + 2;
          c.strokeStyle = p.c === 0 ? '#2a1a0c' : '#e8d7b0';
          c.fillStyle = p.c === 0 ? '#fbf3dc' : '#1c140c';
          c.strokeText(GLYPH[p.t], x, y); c.fillText(GLYPH[p.t], x, y);
        }
      } else {
        for (let i = 0; i < 64; i++) {
          const p = g.b[i]; if (!p) continue;
          const x = B + colOf(i) * S + S / 2, y = B + rowOf(i) * S + S / 2;
          c.beginPath(); c.arc(x, y + 2, 21, 0, 7); c.fillStyle = 'rgba(0,0,0,.32)'; c.fill();
          c.beginPath(); c.arc(x, y, 21, 0, 7);
          c.fillStyle = p.c === 0 ? '#ece0c4' : '#3a2420'; c.fill();
          c.lineWidth = 3; c.strokeStyle = p.c === 0 ? '#8a6a3a' : '#120c08'; c.stroke();
          if (p.k) { c.beginPath(); c.arc(x, y, 13, 0, 7); c.strokeStyle = '#d8b050'; c.lineWidth = 3; c.stroke(); }
        }
      }
      // where the chosen piece may go
      if (!g.over && g.turn === mySide() && sel >= 0) {
        const seen = new Set();
        for (const m of Rules[kind].moves(g, mySide())) {
          if (m.from !== sel || seen.has(m.to)) continue;
          seen.add(m.to);
          c.beginPath(); c.arc(B + colOf(m.to) * S + S / 2, B + rowOf(m.to) * S + S / 2, 10, 0, 7);
          c.fillStyle = g.b[m.to] || (kind === 'checkers' && m.caps.length) ? 'rgba(190,40,30,.65)' : 'rgba(36,110,58,.6)';
          c.fill();
        }
      }
    }
    c.strokeStyle = '#2a1a0c'; c.lineWidth = 4; c.strokeRect(2, 2, 476, 476);
  }

  /* ---------- moves ---------- */
  function click(c, r, px, py) {
    if (pending || !panel) return;
    const g = shown();
    if (!g || g.over || c < 0 || c > 7 || r < 0 || r > 7) return;
    const side = mySide();
    if (g.turn !== side) return;
    const i = sq(r, c), R = Rules[kind], ms = R.moves(g, side);
    if (sel >= 0) {
      const opts = ms.filter(m => m.from === sel && m.to === i);
      if (opts.length) { makeMove(g, opts[0]); return; }
    }
    const p = g.b[i];
    if (p && p.c === side) {
      if (!ms.some(m => m.from === i)) {
        const jumps = kind === 'checkers' && i >= 0 && ms.some(m => m.caps.length);
        say(jumps ? 'A jump is waiting: that man must jump' : 'That piece has no move', 1.6);
        return;
      }
      sel = i; draw();
      return;
    }
    sel = -1; draw();
  }
  function makeMove(g, mv) {
    const R = Rules[kind], f = pair();
    sel = -1; lastFrom = mv.from; lastTo = mv.to;
    if (f) {
      f.game = R.play(g, mv);
      if (f.host) sendSync();
      else Net.sendBoard(kind, { m: 'move', from: mv.from, to: mv.to, path: mv.path }, f.oppId);
    } else if (solo && solo.kind === kind) {
      solo.game = R.play(g, mv);
      if (!solo.game.over) setTimeout(aiMove, 300);
    }
    render();
    const res = shown();
    if (res && res.over && !f) { Sound.accept?.(); say(`Game over: ${res.over}`, 2.6); }
  }
  function aiMove() {
    if (!solo) return;
    const g = solo.game;
    if (!g || g.over || g.turn !== 1) return;
    const mv = Rules[solo.kind].pick(g, 1);
    if (!mv) return;
    solo.game = Rules[solo.kind].play(g, mv);
    lastFrom = mv.from; lastTo = mv.to; sel = -1;
    if (panel && kind === solo.kind && panel.style.display !== 'none' && !pending) render();
    if (solo.game.over) { Sound.accept?.(); say(`Game over: ${solo.game.over}`, 2.6); }
  }

  /* ---------- games with a friend, over Net ---------- */
  function receive(fromId, name, msg) {
    if (!msg || typeof msg.m !== 'string') return;
    const k = msg.b === 'checkers' ? 'checkers' : 'chess';
    const nm = String(name || 'Friend').slice(0, 24);
    switch (msg.m) {
      case 'inv':
        if (friend) { Net.sendBoard(k, { m: 'decline', why: 'busy' }, fromId); return; }
        if (waiting && waiting.id === fromId && waiting.sent) return;   // both asked at once: leave it to the other offer
        pending = { fromId, name: nm, kind: k };
        ensurePanel(); kind = k; panel.style.display = 'block'; sel = -1; render();
        Sound.talk?.(); say(`${nm} invites you to a game of ${k}`, 2.4);
        return;
      case 'decline':
        if (waiting && waiting.id === fromId) {
          const what = waiting.kind;
          waiting = null;
          say(msg.why === 'busy' ? `${nm} is busy with another game` : `${nm} declined the ${what} game`, 2.2);
          if (panel) render();
        }
        return;
      case 'accept':
        if (!waiting || waiting.id !== fromId || !waiting.sent) return;
        if (friend) { Net.sendBoard(k, { m: 'decline', why: 'busy' }, fromId); return; }
        friend = { kind: waiting.kind, oppId: fromId, oppName: nm, host: true, side: 0, game: Rules[waiting.kind].start() };
        kind = friend.kind; waiting = null; sel = -1; lastFrom = lastTo = -1;
        ensurePanel(); panel.style.display = 'block';
        sendSync(); render();
        say(`You play ${nm} at ${friend.kind}`, 2.2);
        return;
      case 'move': {
        if (!friend || !friend.host || fromId !== friend.oppId || friend.kind !== k) return;
        const g = friend.game;
        if (g.over || g.turn !== 1) { sendSync(); return; }
        const mv = Rules[k].moves(g, 1).find(m => m.from === msg.from && m.to === msg.to);
        if (!mv) { sendSync(); return; }
        friend.game = Rules[k].play(g, mv);
        lastFrom = mv.from; lastTo = mv.to;
        sendSync();
        if (panel && kind === friend.kind) render();
        if (friend.game.over) { Sound.accept?.(); say(`Game over: ${friend.game.over}`, 2.6); }
        return;
      }
      case 'sync': {
        if (friend && (friend.host || fromId !== friend.oppId || friend.kind !== k)) return;
        const g = Rules[k].clean(msg.st);
        if (!g) return;
        if (!friend) {   // the first board after accepting an invitation: you are the guest and play Black
          if (!waiting || waiting.id !== fromId || waiting.sent) return;
          friend = { kind: k, oppId: fromId, oppName: nm, host: false, side: 1, game: null };
          waiting = null; kind = k;
        }
        friend.game = g; sel = -1;
        lastFrom = Number.isInteger(msg.lf) && msg.lf >= 0 && msg.lf < 64 ? msg.lf : -1;
        lastTo = Number.isInteger(msg.lt) && msg.lt >= 0 && msg.lt < 64 ? msg.lt : -1;
        ensurePanel();
        if (panel.style.display === 'none' || kind !== k) { kind = k; panel.style.display = 'block'; }
        render();
        if (g.over) { Sound.accept?.(); say(`Game over: ${g.over}`, 2.6); }
        return;
      }
      case 'resign':
        if (!friend || fromId !== friend.oppId) return;
        friend.game.over = `${nm} resigned`;
        if (panel) render();
        say(`${nm} resigned the ${friend.kind} game`, 2.4);
        return;
      case 'rematch':
        if (friend && friend.host && fromId === friend.oppId && friend.game.over) { kind = friend.kind; ensurePanel(); panel.style.display = 'block'; resetFriend(); say(`${nm} asks for a new game`, 1.8); }
        return;
      case 'leave':
        if (friend && fromId === friend.oppId) { say(`${nm} left the ${friend.kind} game`, 2.2); friend = null; sel = -1; if (panel) render(); }
        return;
    }
  }
  function partyLeft() {
    if (!friend && !waiting && !pending) return;
    friend = null; waiting = null; pending = null; sel = -1;
    if (panel) render();
  }
  // drop a game whose friend is no longer in the party
  setInterval(() => {
    if (!friend) return;
    const list = typeof Net !== 'undefined' && Net.members ? Net.members() : [];
    if (list.some(m => m.id === friend.oppId)) return;
    say(`${friend.oppName} left the party — the ${friend.kind} game is over`, 2.6);
    friend = null; sel = -1;
    if (panel) render();
  }, 900);

  return {
    open, close: hide, receive, partyLeft, rules: Rules,
    get openKind() { return !panel || panel.style.display === 'none' ? '' : kind; },
    get current() {
      const g = shown(), f = pair();
      return { kind, mode: f ? 'friend' : g ? 'solo' : '', over: g ? g.over : null, turn: g ? g.turn : -1, friend: !!f, opp: f ? f.oppName : '', waiting: !!waiting, pending: !!pending };
    },
    get board() { return shown(); },
  };
})();
