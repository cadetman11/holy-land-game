'use strict';
/* Playing together. Signed-in players see who else is in the game and invite them, the account
   server passes on the invitation, and PeerJS then connects the two browsers directly.
   The player who invited leads: their browser runs the enemies, errands and story, and the others
   join in. Everything that arrives from another player is checked before it is used. */
const Net = (() => {
  const PARTY = 4, KEYS = Object.keys(POSE.guard);
  const SAYINGS = ['Peace be upon you', 'Follow me', 'Help me here', 'Well fought', 'waves hello', 'cheers!', 'points the way'];
  const FRIEND_KEY = 'holy-land-friend';
  let peerStats = new Map(), leaderJob = null, jobClock = 0, lastJobSent = '', hostStats = null, codeWired = false;
  const STATES = ['idle', 'wind', 'strike', 'recover', 'block', 'dodge', 'stagger', 'dead'];
  const WEAPONS = ['straight', 'broad', 'sabre', 'arming', 'damascus', 'mace', 'axe', 'great', 'nomad'];
  const GEARS = ['padded', 'mail', 'lamellar', 'hauberk'];
  const RELAYED = ['hello', 's', 'say', 'ask', 'no', 'yes', 'swing', 'res', 'yield', 'stop', 'chat', 'req', 'reqres', 'reqTimeout', 'bubble', 'typing', 'board'];   // guest to guest, through the leader
  const myId = 'rtj-' + Array.from(crypto.getRandomValues(new Uint8Array(24)), v => 'abcdefghijklmnopqrstuvwxyz0123456789'[v % 36]).join('');

  const others = new Map(), links = new Map();   // party members by id; open connections by id
  const expected = new Map();                     // ids the server says were invited and accepted -> their names
  let peer = null, open_ = false, role = 'solo', hostId = '', hostName = '';
  let clock = 0, worldClock = 0, lookClock = 0, sentLook = '', asked = null, asking = null, fight = null, bubble = 0;
  let roster = [], invites = [], shownList = '', houseOffer = null, sentHome = 'null', note = '', lineFor = 0, beating = false;
  // requests between players, and a friend knocking to join an open party
  let incomingReq = null, outgoingReq = null, reqSeq = 0, askConn = null, askBuilt = false, askingFriend = null, openAsk = false;
  let handed = false, leavingPage = false, localTyping = false, typingOn = false, typingSent = 0, typingClock = 0, reqShown = -1;
  // the leader's enemies and things, as a companion sees them
  const foeDefs = new Map(), puppets = new Map(), props = new Map(), sentFoes = new Set();
  let leading = { goal: '', mark: null, gold: [] };

  const num = (v, lo, hi, or = 0) => Number.isFinite(v) ? clamp(v, lo, hi) : or;
  const colour = v => Math.round(num(v, 0, 0xffffff, 0x888888));
  const maybe = v => v == null ? null : colour(v);
  const oneOf = (v, table, or) => Object.prototype.hasOwnProperty.call(table, v) ? v : or;
  const among = (v, list, or) => list.includes(v) ? v : or;
  const text = (v, most) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, most) : '');
  const cleanName = v => text(v, 24) || 'Traveller';
  const silenced = nm => typeof Social !== 'undefined' && ((Social.isMuted && Social.isMuted(nm)) || (Social.isBlocked && Social.isBlocked(nm)));
  const REQ_LABEL = { trade: 'wants to trade with you', duel: 'challenges you to a friendly duel', join: 'asks to join your party', errand: 'wants to share their errand or story with you', come: 'asks you to come to them', home: 'asks to visit your home', board: 'asks to come aboard your ship' };
  const REQ_ASK = { trade: 'trade', duel: 'a friendly duel', errand: 'share their errand or story', come: 'come to you', home: 'visit your home', board: 'come aboard your ship' };
  function cleanLook(l = {}) {
    const w = { woman: !!l.woman, mask: !!l.mask, boots: !!l.boots, skin: colour(l.skin), beard: colour(l.beard), cloth: colour(l.cloth), tunic: colour(l.tunic), armor: colour(l.armor),
      trousers: colour(l.trousers), trim: colour(l.trim), sash: colour(l.sash), cape: maybe(l.cape), cross: maybe(l.cross), shield: colour(l.shield),
      beardStyle: oneOf(l.beardStyle, BEARDS, 'short'), head: oneOf(l.head, HEADS, 'none'), outfit: oneOf(l.outfit, OUTFITS, 'surcoat'),
      shieldShape: oneOf(l.shieldShape, SHIELDS, 'round'), emblem: oneOf(l.emblem, EMBLEMS, 'plain'), sword: among(l.sword, WEAPONS, 'straight'),
      weapon: among(l.weapon, WEAPONS, undefined), gear: among(l.gear, GEARS, undefined), shieldSize: num(l.shieldSize, 0.2, 0.36, 0.27) };
    // visible status items: banner, paint, saddle and hired guards
    if (l.banner != null) { w.banner = colour(l.banner); w.bannerTrim = colour(l.bannerTrim ?? 0xd9b35c); w.bannerEmblem = oneOf(l.bannerEmblem, EMBLEMS, 'plain'); }
    if (l.paint != null) w.paint = colour(l.paint);
    if (l.saddle != null) { w.saddle = colour(l.saddle); w.saddleTrim = colour(l.saddleTrim ?? 0xd9b35c); w.saddleGold = !!l.saddleGold; }
    const g = num(l.guards, 0, 2, 0); if (g) w.guards = Math.round(g);
    return w;
  }
  const flat = o => Math.round(o * 100) / 100;

  /* ---------- name tags ---------- */
  function makeTag() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const tex = new THREE.CanvasTexture(c);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    sprite.scale.set(2.6, 0.65, 1);
    scene.add(sprite);
    return { c, tex, sprite, text: null };
  }
  function writeTag(tag, name, words) {
    const key = name + '|' + words;
    if (tag.text === key) return;
    tag.text = key;
    const g = tag.c.getContext('2d');
    g.clearRect(0, 0, 512, 128);
    g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,12,6,.9)'; g.lineWidth = 8;
    for (const [line, y, size, fillStyle] of [[words, 50, 36, '#fff3d0'], [name, 104, 44, '#ffd76a']]) {
      if (!line) continue;
      g.font = `bold ${size}px Palatino, Georgia, serif`;
      g.fillStyle = fillStyle;
      g.strokeText(line, 256, y, 500);
      g.fillText(line, 256, y, 500);
    }
    tag.tex.needsUpdate = true;
  }

  /* ---------- the other players ---------- */
  function addPlayer(id, name, look) {
    let o = others.get(id);
    if (o) { removeFighter(o.model); o.look = cleanLook(look); o.model = makeFighter(o.look); o.name = cleanName(name); return; }
    o = { id, remote: true, name: cleanName(name), model: makeFighter(cleanLook(look)), look: cleanLook(look), hp: 100, maxHp: 100, stam: 100, state: 'idle', t: 0, swing: 0, combo: 0, stun: 0, blockAge: 9,
      walk: 0, moving: 0, pose: { ...POSE.guard }, target: null, ease: 14, snap: true, to: new THREE.Vector3(0, -50, 0), ry: 0, mounted: false, camel: false, horse: null, inside: '', hitAt: 0, tag: makeTag(), words: '', wordsFor: 0 };
    o.data = { pvp: true, name: o.name, dmg: 16, at: [0, 0] };
    o.model.root.position.copy(o.to);
    others.set(id, o);
    say(o.name + ' is with you', 1.8);
    shownList = '';
  }
  function removePlayer(id) {
    const o = others.get(id);
    if (!o) return;
    if (fight && fight.id === id) endDuel(o.name + ' has left');
    removeFighter(o.model);
    scene.remove(o.tag.sprite);
    o.tag.tex.dispose(); o.tag.sprite.material.dispose();
    if (o.horse) scene.remove(o.horse.root);
    if (o.ship) scene.remove(o.ship);
    others.delete(id);
    if (asked === id) asked = null;
    if (asking === id) asking = null;
    shownList = '';
  }
  const here = o => o.inside === (Homes.inside?.id || '');   // in the same house, or both out of doors
  function drawPlayers(dt) {
    for (const o of others.values()) {
      const at = o.model.root.position, far = at.distanceTo(o.to);
      const was = at.clone();
      if (far > 8) at.copy(o.to); else at.lerp(o.to, 1 - Math.exp(-12 * dt));
      if (here(o) && !o.inside && !o.boat) pushOut(at, 0.36);
      const speed = far > 8 ? 0 : Math.min(16, Math.hypot(at.x - was.x, at.z - was.z) / Math.max(dt, 0.001));
      o.pacing = (o.pacing || 0) + (speed - (o.pacing || 0)) * Math.min(1, 8 * dt);
      o.moving = o.pacing > 0.4 ? 1 : 0;
      o.walk = (o.walk || 0) + dt * (o.moving ? cadence(o.pacing) : 0);
      const turn = o.ry - o.model.root.rotation.y;
      o.model.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, 16 * dt);
      o.t += dt; o.target = o.pose;
      applyPose(o, dt);
      o.model.body.rotation.x = o.state === 'dead' ? -1.5 : 0;
      o.model.body.position.y = o.mounted ? o.camel ? 1.72 : 0.55 : 0;
      o.model.legs.forEach((leg, i) => { leg.rotation.z = o.mounted ? (i ? 0.6 : -0.6) : 0; if (o.mounted) { leg.rotation.x = -0.75; o.model.knees[i].rotation.x = 1.15; } });
      if (o.horse && o.mounted && !!o.horse.camel !== o.camel) { removeFighter(o.horse); o.horse = null; }
      if (o.mounted && !o.horse) o.horse = makeMount(o.camel ? GOODS.camel : {}, false);
      if (o.horse) {
        if (typeof Cosmetics !== 'undefined' && o.look) Cosmetics.dressMount(o.horse, o.look);
        o.horse.root.visible = o.mounted && here(o);
        o.horse.root.position.copy(at);
        o.horse.root.rotation.y = o.model.root.rotation.y;
        strideHorse(o.horse, dt, o.pacing);
        if (o.mounted) ride(o.model, o.horse);
      }
      Swim.other(o);
      if (o.boat && (!o.ship || o.shipId !== o.sid)) {   // build their ship of the kind they sail
        if (o.ship) { scene.remove(o.ship); o.ship.traverse(x => { if (x.geometry) x.geometry.dispose(); }); }
        const d = Boats.ships[o.sid] || Boats.ships.skiff;
        o.ship = Boats.build(d.sail, { stripe: d.stripe, trim: d.trim, oars: !!d.oars, shields: !!d.shields, cargo: true, open: !!d.open });
        o.ship.scale.setScalar(d.scale || 1);
        o.shipId = o.sid;
      }
      if (o.ship) {
        o.ship.visible = !!o.boat && here(o);
        if (o.boat) { o.ship.position.set(o.boat[0], SEA.level, o.boat[1]); o.ship.rotation.y = o.boat[2]; }
      }
      if (o.wordsFor > 0 && (o.wordsFor -= dt) <= 0) o.words = '';
      writeTag(o.tag, o.name, o.words);
      o.tag.sprite.position.set(at.x, at.y + (o.mounted ? o.camel ? 4.2 : 3.05 : 2.5), at.z);
      o.model.root.visible = here(o);
      o.tag.sprite.visible = here(o) && !(fight && fight.id === o.id);
    }
  }

  /* ---------- requests between players ---------- */
  function ensureReqBox() {
    if (document.getElementById('reqPrompt')) return;
    const box = document.createElement('div');
    box.id = 'reqPrompt'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-live', 'assertive');
    box.innerHTML = '<b id="reqText"></b><small id="reqTime"></small><div class="reqBtns"><button id="reqYes" type="button">Accept (Enter)</button><button id="reqNo" type="button">Decline (Backspace)</button></div>';
    document.body.append(box);
    document.getElementById('reqYes').onclick = () => { document.getElementById('reqYes').blur(); answerReq(true); };
    document.getElementById('reqNo').onclick = () => { document.getElementById('reqNo').blur(); answerReq(false); };
  }
  function showReq() {
    ensureReqBox();
    const box = document.getElementById('reqPrompt');
    if (!box) return;
    if (!incomingReq) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    const label = REQ_LABEL[incomingReq.kind] || 'asks you';
    reqShown = Math.ceil(incomingReq.timer);
    document.getElementById('reqText').textContent = `${incomingReq.fromName} ${label}`;
    document.getElementById('reqTime').textContent = `From ${incomingReq.fromName} · ${Math.max(0, reqShown)}s`;
  }
  function closeIncoming() { incomingReq = null; showReq(); }
  function applyErrand(name, payload) {
    const goal = text(payload && payload.goal, 160) || 'their errand';
    const mark = payload && Array.isArray(payload.mark) ? payload.mark : null;
    Social.system(`${name} shared: ${goal}`);
    say(`${name} shared: ${goal}`, 3);
    if (mark && typeof GPS !== 'undefined' && GPS.add) GPS.add(num(mark[0], BOUNDS.x0, BOUNDS.x1), num(mark[1], BOUNDS.z0, BOUNDS.z1), 'Shared by ' + name);
  }
  function answerReq(yes) {
    const r = incomingReq; if (!r) return;
    closeIncoming();
    if (r.conn) {
      const c = r.conn;
      if (yes && role !== 'guest' && links.size < PARTY - 1) {
        try { c.send({ t: 'joinYes', name: heroTitle(), code: myId }); } catch (e) { /* link dropped */ }
        say(`You welcomed ${r.fromName} — they are joining your party`, 2.4);
      } else {
        try { c.send({ t: 'joinNo', why: yes ? 'full' : 'declined' }); } catch (e) { /* link dropped */ }
        say(yes ? 'Your party is full' : `You declined ${r.fromName}`, 2);
      }
      setTimeout(() => { try { c.close(); } catch (e) { /* already closed */ } }, 900);
      return;
    }
    if (yes && r.kind === 'home') {
      const share = typeof Homes !== 'undefined' && Homes.share ? Homes.share() : null;
      if (!share) { send({ t: 'reqres', id: r.id, yes: false, why: 'notHome' }, r.fromId); say('Be inside your own home to invite visitors', 2.4); return; }
      send({ t: 'reqres', id: r.id, yes: true, share }, r.fromId);
      say(`You invited ${r.fromName} to visit your home`, 2.2);
      return;
    }
    if (yes && r.kind === 'board') {
      const share = typeof Boats !== 'undefined' && Boats.boardShare ? Boats.boardShare() : null;
      if (!share) { send({ t: 'reqres', id: r.id, yes: false, why: 'notAboard' }, r.fromId); say('Be aboard your own ship to invite a friend aboard', 2.4); return; }
      send({ t: 'reqres', id: r.id, yes: true, share }, r.fromId);
      say(`You invited ${r.fromName} aboard your ship`, 2.2);
      return;
    }
    send({ t: 'reqres', id: r.id, yes: !!yes }, r.fromId);
    if (!yes) { say(`You declined ${r.fromName}`, 1.8); return; }
    if (r.kind === 'trade') say(`Trade agreed with ${r.fromName}`, 2.2);
    else if (r.kind === 'duel') startDuel(r.fromId);
    else if (r.kind === 'errand') applyErrand(r.fromName, r.payload);
    else if (r.kind === 'come') {
      const x = num(r.payload && r.payload.x, BOUNDS.x0, BOUNDS.x1), z = num(r.payload && r.payload.z, BOUNDS.z0, BOUNDS.z1);
      if (typeof GPS !== 'undefined' && GPS.add) { GPS.add(x, z, 'To ' + r.fromName); say(`Waypoint set to ${r.fromName}`, 2.2); }
      else say(`You agreed to meet ${r.fromName}`, 2);
    }
  }
  function sendRequest(kind, toId) {
    if (!REQ_ASK[kind]) return;
    if (!links.size) return say('Join a party to send requests', 1.8);
    const o = others.get(toId); if (!o) return say('Pick a party member first', 1.8);
    if (typeof Social !== 'undefined' && Social.isBlocked && Social.isBlocked(o.name)) return say(`${o.name} is blocked`, 1.8);
    if (outgoingReq) return say('Wait for your last request to be answered', 1.8);
    let payload = null;
    if (kind === 'errand') {
      const goal = text($('goal')?.textContent, 160);
      const mark = typeof Story !== 'undefined' && Story.marker ? Story.marker() : null;
      const tgt = typeof Quests !== 'undefined' && Quests.targets ? Quests.targets()[0] : null;
      const m = Array.isArray(mark) ? mark : Array.isArray(tgt) ? tgt : null;
      payload = { goal, mark: m ? [num(m[0], BOUNDS.x0, BOUNDS.x1), num(m[1], BOUNDS.z0, BOUNDS.z1)] : null };
    } else if (kind === 'come') {
      const p = player.model.root.position;
      payload = { x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 };
    }
    const id = 'rq' + (++reqSeq) + '-' + Date.now().toString(36);
    outgoingReq = { id, kind, toId, toName: o.name, timer: 21 };
    send({ t: 'req', id, kind, data: payload }, toId);
    say(`You asked ${o.name} to ${REQ_ASK[kind]}`, 2);
  }
  function handleReq(msg, o) {
    if (msg.t === 'req') {
      const kind = among(msg.kind, ['trade', 'duel', 'errand', 'come', 'home', 'board'], null);
      const id = text(msg.id, 64);
      if (!kind || !id) return;
      if (typeof Social !== 'undefined' && Social.isBlocked && Social.isBlocked(o.name)) { send({ t: 'reqres', id, yes: false, why: 'blocked' }, o.id); return; }
      if (outgoingReq && outgoingReq.id === id && outgoingReq.toId === o.id) return;
      if (incomingReq) { send({ t: 'reqres', id, yes: false, why: 'busy' }, o.id); return; }
      incomingReq = { id, kind, fromId: o.id, fromName: o.name, payload: msg.data && typeof msg.data === 'object' ? msg.data : null, timer: 20, conn: null };
      Sound.talk?.(); say(`${o.name} ${REQ_LABEL[kind]}`, 2.2);
      showReq();
    } else if (msg.t === 'reqres') {
      const id = text(msg.id, 64);
      if (!outgoingReq || outgoingReq.id !== id || outgoingReq.toId !== o.id) return;
      const r = outgoingReq; outgoingReq = null;
      if (!msg.yes) {
        say(msg.why === 'notHome' ? `${o.name} is not inside their home` : msg.why === 'notAboard' ? `${o.name} is not aboard their own ship` : msg.why === 'blocked' ? `${o.name} cannot receive your request` : msg.why === 'busy' ? `${o.name} is busy with another request` : `${o.name} declined`, 2.2);
        return;
      }
      if (r.kind === 'trade') say(`${o.name} agreed to trade with you`, 2.2);
      else if (r.kind === 'duel') startDuel(r.toId);
      else if (r.kind === 'errand') say(`${o.name} accepted — your errand is shared`, 2.4);
      else if (r.kind === 'come') say(`${o.name} is coming to you`, 2);
      else if (r.kind === 'home') {
        const s = msg.share && typeof msg.share === 'object' ? msg.share : null;
        if (s && typeof Homes !== 'undefined' && Homes.visit) { Homes.visit(s); say(`Visiting ${o.name}'s home`, 2.4); }
        else say(`${o.name} is not inside their home right now`, 2.2);
      } else if (r.kind === 'board') {
        const s = msg.share && typeof msg.share === 'object' ? msg.share : null;
        if (s && typeof Boats !== 'undefined' && Boats.rideShip) Boats.rideShip(o.id, { sid: s.sid, name: o.name });
        else say(`${o.name} is not aboard a ship right now`, 2.2);
      }
    } else if (msg.t === 'reqTimeout') {
      const id = text(msg.id, 64);
      if (incomingReq && incomingReq.id === id) { say(`${incomingReq.fromName}'s request timed out`, 2); closeIncoming(); }
      if (outgoingReq && outgoingReq.id === id) { say(`Your request to ${outgoingReq.toName} timed out`, 2); outgoingReq = null; }
    }
  }
  const partyOpen = () => { try { return localStorage.getItem('holy-land-open-party') !== '0'; } catch (e) { return true; } };
  function setPartyOpen(v) {
    try { localStorage.setItem('holy-land-open-party', v ? '1' : '0'); } catch (e) { /* private window */ }
    say(v ? 'Your party is open: friends may ask to join' : 'Your party is closed: friends cannot ask to join', 2.2);
    shownList = ''; list();
  }
  function askPanel(force) {
    openAsk = force ?? !openAsk;
    let p = document.getElementById('askPanel');
    if (!p) {
      p = document.createElement('div'); p.id = 'askPanel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Ask a player');
      p.innerHTML = '<b>Ask a player</b><label>Party member<select id="askWho"></select></label>'
        + '<div class="askBtns"><button type="button" data-ask="trade">Trade</button><button type="button" data-ask="duel">Duel</button><button type="button" data-ask="errand">Share errand / story</button><button type="button" data-ask="come">Come to me</button><button type="button" data-ask="home">Visit my home</button><button type="button" data-ask="board">Come aboard my ship</button></div>'
        + '<details id="askJoinBox"><summary>Join party by friend code</summary><label>Friend code<input id="askCode" maxlength="80" autocomplete="off" placeholder="Paste friend code"></label><label>Their name<input id="askName" maxlength="16" autocomplete="off" placeholder="Name"></label><button id="askJoinBtn" type="button">Ask to join party</button></details>'
        + '<button id="askX" type="button">Close</button>';
      document.body.append(p);
      p.querySelector('#askX').onclick = () => { p.style.display = 'none'; openAsk = false; };
      p.querySelectorAll('button[data-ask]').forEach(b => b.onclick = () => { b.blur(); sendRequest(b.dataset.ask, p.querySelector('#askWho').value); p.style.display = 'none'; openAsk = false; });
      p.querySelector('#askJoinBtn').onclick = () => { const c = p.querySelector('#askCode').value, n = p.querySelector('#askName').value; p.style.display = 'none'; openAsk = false; askJoin(c, n); };
    } else { p.style.display = openAsk ? 'block' : 'none'; }
    if (!openAsk) return;
    const sel = p.querySelector('#askWho'), old = sel.value;
    sel.innerHTML = '';
    for (const o of others.values()) { const op = document.createElement('option'); op.value = o.id; op.textContent = o.name; sel.append(op); }
    if (!sel.options.length) { const op = document.createElement('option'); op.value = ''; op.textContent = 'No one in your party yet'; sel.append(op); }
    if ([...sel.options].some(op => op.value === old)) sel.value = old;
    p.querySelectorAll('button[data-ask]').forEach(b => { b.disabled = !sel.value; });
  }
  function askJoin(code, name) {
    code = text(code, 80).replace(/\s+/g, '');
    if (!code) return say('Enter a friend code first', 1.8);
    if (code === myId) return say('That is your own code', 1.6);
    if (!window.Peer) return say('The online library did not load. Check your connection and reload.', 2.4);
    if (role === 'guest') return say('Leave your current party before joining another', 2);
    startPeer();
    const nm = cleanName(name || 'Friend');
    const go = () => {
      try { askConn?.close(); } catch (e) { /* old ask */ }
      const conn = askConn = peer.connect(code, { reliable: true, metadata: { ask: true, name: heroTitle() } });
      let done = false;
      const finish = why => {
        if (done) return; done = true; clearTimeout(timer);
        if (askConn === conn) askConn = null;
        try { conn.close(); } catch (e) { /* already closed */ }
        if (why) say(why, 2.4);
      };
      const timer = setTimeout(() => finish(`No answer from ${nm} — the party may be closed or full`), 20000);
      askingFriend = nm;
      conn.on('data', msg => {
        if (!msg || done) return;
        if (msg.t === 'joinYes') { finish(); rememberFriend(nm, code); connectCode(code, nm); }
        else if (msg.t === 'joinNo') finish(msg.why === 'closed' ? `${nm}'s party is closed to asks` : msg.why === 'full' ? `${nm}'s party is full` : msg.why === 'busy' ? `${nm} is busy` : msg.why === 'timeout' ? `${nm} did not answer — the ask timed out` : `${nm} declined your request to join`);
      });
      conn.on('error', () => finish(`${nm} could not be reached`));
      conn.on('close', () => { if (!done) finish(`${nm} did not answer`); });
      say(`Asking ${nm} to join their party…`, 2.2);
    };
    if (open_) go(); else {
      let tries = 0;
      const t = setInterval(() => { if (open_) { clearInterval(t); go(); } else if (++tries > 60) { clearInterval(t); say('The network is not ready. Try again in a moment.', 2.4); } }, 200);
    }
  }

  /* ---------- messages ---------- */
  function send(msg, to) {
    msg.from = myId;
    if (to) msg.to = to;
    if (role === 'guest') { const c = links.get(hostId); if (c?.open) c.send(msg); return; }
    for (const [id, c] of links) if (c.open && (!to || id === to)) c.send(msg);
  }
  const hello = to => send({ t: 'hello', name: heroTitle(), look: heroLook() }, to);
  const at3 = o => o.model.root.position.distanceTo(player.model.root.position);

  function take(msg, conn) {
    if (!msg || typeof msg.t !== 'string' || links.get(conn.peer) !== conn) return;
    if (role === 'leader') {
      const sender = others.get(conn.peer);
      msg.from = conn.peer;                                        // nobody can speak for someone else,
      if (msg.t === 'hello' && expected.has(conn.peer)) msg.name = expected.get(conn.peer);   // or under another name
      if (msg.t === 'typing' && !msg.to) {
        if (sender && !silenced(sender.name)) sender.typingUntil = msg.on ? performance.now() + 3200 : 0;
        msg.on = !!msg.on;
        for (const [id2, c2] of links) if (id2 !== conn.peer && c2.open) c2.send(msg);
        return;
      }
      if (msg.t === 'bubble' && !msg.to) {
        const txt = text(msg.text, 60);
        if (txt) {
          if (sender && !silenced(sender.name)) { sender.words = txt.slice(0, 28); sender.wordsFor = 3.4; }
          msg.text = txt;
          for (const [id2, c2] of links) if (id2 !== conn.peer && c2.open) c2.send(msg);
        }
        return;
      }
      if ((msg.t === 'chat' || msg.t === 'stat' || msg.t === 'camp') && !msg.to) {
        if (msg.t === 'chat') {
          msg.name = sender?.name || 'Traveller'; msg.text = text(msg.text, 120); msg.tab = msg.tab === 'local' ? 'local' : 'party';
          if (msg.text) {
            if (!silenced(msg.name)) Social.receiveChat(msg.name, msg.text, msg.tab);
            if (sender && !silenced(sender.name)) { sender.words = msg.text.slice(0, 28); sender.wordsFor = 3.2; }
          }
        }
        else if (msg.t === 'stat') { msg.name = sender?.name || 'Traveller'; if (sender) sender.stats = { name: msg.name, wealth: Math.round(num(msg.wealth, 0, 1e9)), race: msg.race == null ? null : num(msg.race, 0, 9999), raceRoute: text(msg.raceRoute, 40), sold: Math.round(num(msg.sold, 0, 1e6)), title: text(msg.title, 40), isMe: false }; }
        else if (msg.t === 'camp') { Social.applyCampOp(msg); }
        for (const [id2, c2] of links) if (id2 !== conn.peer && c2.open) c2.send(msg);
        return;
      }
      const through = msg.to ? msg.to !== myId : true;
      if (through && RELAYED.includes(msg.t)) {
        if (msg.to) { const c = links.get(msg.to); if (c?.open) c.send(msg); return; }
        for (const [id, c] of links) if (id !== conn.peer && c.open) c.send(msg);
      }
      if (msg.to && msg.to !== myId) return;
    }
    const id = msg.from;
    if (typeof id !== 'string' || id === myId) return;
    if (msg.t === 'hello') {
      const known = others.has(id);
      if (!known && others.size >= PARTY - 1) return;
      addPlayer(id, msg.name, msg.look);
      if (!known) hello(id);                                        // introduce yourself back
      return;
    }
    if (role === 'guest' && id === hostId && fromLeader(msg, id)) return;
    const o = others.get(id);
    if (!o) return;
    if (msg.t === 'req' || msg.t === 'reqres' || msg.t === 'reqTimeout') { handleReq(msg, o); return; }
    if (msg.t === 'chat') {
      const txt = text(msg.text, 120);
      if (txt && !silenced(o.name)) {
        const dm = !!msg.to;
        Social.receiveChat(o.name, txt, dm ? 'direct' : msg.tab === 'local' ? 'local' : 'party');
        o.words = txt.slice(0, 28); o.wordsFor = 3.2;
        if (at3(o) < 25) Sound.talk?.();
      }
      return;
    }
    if (msg.t === 'typing') { if (!silenced(o.name)) o.typingUntil = msg.on ? performance.now() + 3200 : 0; return; }
    if (msg.t === 'bubble') {
      const txt = text(msg.text, 60);
      if (txt && !silenced(o.name)) { o.words = txt.slice(0, 28); o.wordsFor = 3.4; if (at3(o) < 25) Sound.talk?.(); }
      return;
    }
    if (msg.t === 'board') {   // board games with a friend, relayed by the leader
      if (typeof BoardGames !== 'undefined' && BoardGames.receive && !silenced(o.name)) BoardGames.receive(o.id, o.name, msg);
      return;
    }
    if (role === 'leader' && fromGuest(msg, o)) return;
    if (msg.t === 's' && Array.isArray(msg.p) && Array.isArray(msg.pose)) {
      o.to.set(num(msg.p[0], -7500, 7500), num(msg.p[1], -45, 90), num(msg.p[2], -7500, 7500));
      o.ry = num(msg.r, -100, 100);
      KEYS.forEach((k, i) => { o.pose[k] = num(msg.pose[i], -4, 4, POSE.guard[k]); });
      const state = among(msg.st, STATES, 'idle');
      if (state !== o.state) { o.state = state; o.t = 0; if (state === 'strike' && at3(o) < 20) sfx.swish(); }
      o.boat = Array.isArray(msg.bt) ? [num(msg.bt[0], -7500, 7500), num(msg.bt[1], -7500, 7500), num(msg.bt[2], -100, 100)] : null;
      o.sid = among(msg.sid, typeof Boats !== 'undefined' && Boats.ships ? Object.keys(Boats.ships) : ['skiff'], 'skiff');
      o.moving = msg.mv ? 1 : 0; o.mounted = !!msg.m; o.camel = msg.m === 2; o.inside = text(msg.in, 16); o.hp = num(msg.hp, 0, 100, o.hp);
    } else if (msg.t === 'say') {
      o.words = SAYINGS[Math.round(num(msg.i, 0, SAYINGS.length - 1))];
      o.wordsFor = 4;
      if (at3(o) < 25) Sound.talk();
    } else if (msg.t === 'ask') {
      if (fight || duel || player.state === 'dead') return send({ t: 'no' }, id);
      asked = id; bubble = 12; Sound.accept();
    } else if (msg.t === 'yes' && asking === id) {
      asking = null;
      startDuel(id);
    } else if (msg.t === 'no' && asking === id) {
      asking = null;
      say(o.name + ' cannot duel now', 1.6);
    } else if (fight && fight.id === id) {
      if (msg.t === 'swing' && running) {                      // their blade: your browser judges whether it lands
        const before = player.hp, state = player.state;
        o.swing = Math.round(num(msg.n, 0, 2));
        o.state = 'strike';
        if (o.model.root.position.distanceTo(player.model.root.position) <= 2.15 && facing(o, player) >= 0.45) Battle.land(o, player, o.data.dmg * (o.swing === 2 ? 1.35 : 1));
        if (!fight) return;
        const kind = o.state === 'stagger' ? 'parry' : player.hp < before ? 'hit' : state === 'block' && player.stam < 100 ? 'block' : 'miss';
        send({ t: 'res', kind, hp: player.hp }, id);
      } else if (msg.t === 'res') {
        o.hp = num(msg.hp, 0, 100, o.hp);
        const spot = o.model.root.position.clone(); spot.y += 1.35;
        if (msg.kind === 'parry') { set(player, 'stagger'); player.stun = 1.2; burst(spot, 0xfff3b0, 22); sfx.parry(); say('Parried!', 0.8); }
        else if (msg.kind === 'block') { burst(spot, 0xffd070, 10); sfx.clang(); }
        else if (msg.kind === 'hit') { burst(spot, 0xb3261c, 12); sfx.hit(); shake = 0.09; }
      } else if (msg.t === 'yield') {
        endDuel(`${o.name} yields. You win the duel.`);
        Sound.fanfare();
      } else if (msg.t === 'stop') endDuel('The duel is over');
    }
  }

  /* what only a companion may tell the leader */
  function fromGuest(msg, o) {
    if (msg.t !== 'hit' && msg.t !== 'parried') return false;
    const f = Battle.byId(msg.i);
    if (!f || f.puppet || f.state === 'dead' || o.inside || gap(o, f) > 3.4) return true;
    if (msg.t === 'hit') {
      const now = performance.now();
      if (now - o.hitAt < 220) return true;   // no faster than a sword can swing
      o.hitAt = now;
      o.swing = Math.round(num(msg.n, 0, 2));
      Battle.land(o, f, num(msg.d, 0, 60));
    } else { set(f, 'stagger'); f.stun = 1.2; f.combo = 0; }
    return true;
  }

  /* what only the leader may tell a companion */
  function fromLeader(msg, id) {
    if (msg.t === 'gone') removePlayer(msg.who);
    else if (msg.t === 'foe') {
      if (Number.isInteger(msg.i) && foeDefs.size < 400) foeDefs.set(msg.i, { name: cleanName(msg.name), look: cleanLook(msg.look), scale: num(msg.scale, 0.9, 1.3, 1) });
    } else if (msg.t === 'w') world(msg);
    else if (msg.t === 'blow') {
      const f = puppets.get(msg.i);
      if (!f || !running || player.state === 'dead' || Homes.inside || gap(f, player) > 3) return true;
      f.swing = Math.round(num(msg.n, 0, 2));
      Battle.land(f, player, num(msg.d, 0, 60) * Gear.harm());
    } else if (msg.t === 'heal') {
      player.hp = Math.min(player.maxHp, player.hp + num(msg.hp, 0, 40));
    } else if (msg.t === 'reward') {
      const n = Math.round(num(msg.n, 0, 300));
      if (n) { Quests.earn(n); say(`+${n} silver, your share`, 2.4); Sound.coin(); }
    } else if (msg.t === 'line') {
      $('lineName').textContent = cleanName(msg.name);
      $('lineText').textContent = text(msg.text, 600);
      $('line').style.display = 'block';
      lineFor = 4 + $('lineText').textContent.length / 18;
    } else if (msg.t === 'chat') {
      const nm = cleanName(msg.name ?? (id === hostId ? hostName : 'Traveller'));
      const txt = text(msg.text, 120);
      if (txt && !silenced(nm)) {
        Social.receiveChat(nm, txt, msg.to ? 'direct' : msg.tab === 'local' ? 'local' : 'party');
        const oo = others.get(id); if (oo) { oo.words = txt.slice(0, 28); oo.wordsFor = 3.2; }
      }
    } else if (msg.t === 'typing') {
      const oo = others.get(id); if (oo && !silenced(oo.name)) oo.typingUntil = msg.on ? performance.now() + 3200 : 0;
    } else if (msg.t === 'bubble') {
      const txt = text(msg.text, 60);
      const oo = others.get(id);
      if (txt && oo && !silenced(oo.name)) { oo.words = txt.slice(0, 28); oo.wordsFor = 3.4; }
    } else if (msg.t === 'stat') {
      if (id === hostId || msg.name) { const nm = cleanName(msg.name ?? (id === hostId ? hostName : 'Traveller')); const oo = others.get(id); const rec = { name: nm, wealth: Math.round(num(msg.wealth, 0, 1e9)), race: msg.race == null ? null : num(msg.race, 0, 9999), raceRoute: text(msg.raceRoute, 40), sold: Math.round(num(msg.sold, 0, 1e6)), title: text(msg.title, 40), isMe: false }; if (id === hostId) hostStats = rec; if (oo) oo.stats = rec; }
    } else if (msg.t === 'camp') {
      Social.applyCampOp(msg);
    } else if (msg.t === 'job') {
      leaderJob = msg.info && typeof msg.info === 'object' ? { title: text(msg.info.title, 80), type: text(msg.info.type, 20), dest: text(msg.info.dest, 40), fromName: text(msg.info.fromName, 24), pay: Math.round(num(msg.info.pay, 0, 9999)) } : null;
    } else if (msg.t === 'home') {
      const s = msg.share;
      houseOffer = s && typeof s === 'object' ? { id: text(s.id, 16), items: Array.isArray(s.items) ? s.items : [], chest: Array.isArray(s.chest) ? s.chest : [] } : null;
      if (!houseOffer && Homes.visiting) Homes.leave();
      else if (houseOffer && Homes.visiting) Homes.visit(houseOffer);
      banner();
    } else if (msg.t === 'handover') {
      handed = true;
      const peerId = text(msg.peer, 80), nm = cleanName(msg.name), old = cleanName(msg.oldName || hostName);
      say(`${old} left the party. ${nm} now leads — rejoining ${nm}…`, 3.4);
      Social.system(`${old} left the party. ${nm} now leads the party. Rejoining ${nm}…`);
      setTimeout(() => {
        if (role === 'guest' && handed && peerId && peerId !== myId) { handed = false; connectCode(peerId, nm); }
      }, 700);
    } else if (msg.t === 'becomeHost') {
      promote(cleanName(msg.name || hostName));
    } else return false;
    return true;
  }

  /* ---------- the leader's world, sent ten times a second ---------- */
  function sendWorld() {
    const foes = Battle.list.filter(f => !f.puppet);
    for (const f of foes) if (!sentFoes.has(f.id)) {
      sentFoes.add(f.id);
      send({ t: 'foe', i: f.id, name: f.data.name, look: f.data.look, scale: f.model.root.scale.x });
    }
    send({ t: 'w',
      e: foes.slice(0, 24).map(f => { const p = f.model.root.position; return [f.id, flat(p.x), flat(p.z), flat(f.model.root.rotation.y), f.state, f.swing, Math.round(f.hp), f.maxHp, f.engaged ? 1 : 0, ...KEYS.map(k => flat(f.pose[k]))]; }),
      x: [...Story.extras(), ...Quests.extras()].slice(0, 30),
      g: $('goal').textContent, m: Story.marker(), y: Quests.targets().slice(0, 10) });
  }
  function world(msg) {
    const point = v => Array.isArray(v) ? [num(v[0], BOUNDS.x0 - 10, BOUNDS.x1 + 10), num(v[1], BOUNDS.z0 - 10, BOUNDS.z1 + 10)] : null;
    leading = { goal: text(msg.g, 200), mark: point(msg.m), gold: (Array.isArray(msg.y) ? msg.y.slice(0, 10) : []).map(point).filter(Boolean) };
    Story.follow(leading);
    const seen = new Set();
    for (const e of Array.isArray(msg.e) ? msg.e.slice(0, 24) : []) {
      const def = foeDefs.get(e?.[0]);
      if (!def) continue;
      const [id, x, z, r, state, swing_, hp, max, engaged] = e;
      seen.add(id);
      let f = puppets.get(id);
      if (f && !Battle.list.includes(f)) f = null;
      if (!f) {
        f = Battle.spawn({ name: def.name, look: def.look, hp: num(max, 1, 999, 100), dmg: 0, yaw: 0, eid: id }, { x: num(x, BOUNDS.x0 - 10, BOUNDS.x1 + 10), z: num(z, BOUNDS.z0 - 10, BOUNDS.z1 + 10), tag: 'party', puppet: true, scale: def.scale });
        f.to = f.model.root.position.clone();
        f.aimAt = { ...POSE.guard };
        puppets.set(id, f);
      }
      f.to.set(num(x, BOUNDS.x0 - 10, BOUNDS.x1 + 10), 0, num(z, BOUNDS.z0 - 10, BOUNDS.z1 + 10));
      f.to.y = height(f.to.x, f.to.z);
      f.ry = num(r, -100, 100);
      const next = among(state, STATES, 'idle');
      if (next !== f.state) { f.state = next; f.t = 0; if (next === 'strike' && at3(f) < 20) sfx.swish(); }
      f.swing = Math.round(num(swing_, 0, 2));
      f.hp = num(hp, 0, f.maxHp, f.hp);
      f.engaged = !!engaged && f.state !== 'dead';
      f.data.at = [f.to.x, f.to.z];
      KEYS.forEach((k, i) => { f.aimAt[k] = num(e[9 + i], -4, 4, POSE.guard[k]); });
    }
    for (const [id, f] of puppets) if (!seen.has(id)) { Battle.remove(f); puppets.delete(id); }
    things(Array.isArray(msg.x) ? msg.x.slice(0, 30) : []);
  }
  function things(list) {   // the people, goods and animals of the leader's errand
    const seen = new Set();
    for (const x of list) {
      const id = text(x?.id, 40), k = among(x?.k, ['person', 'item', 'lamb', 'camel', 'cart'], null);
      if (!id || !k) continue;
      seen.add(id);
      let p = props.get(id);
      if (!p) {
        const px = num(x.x, BOUNDS.x0 - 10, BOUNDS.x1 + 10), pz = num(x.z, BOUNDS.z0 - 10, BOUNDS.z1 + 10);
        const made = k === 'person' ? makePerson(among(x.role, ['merchant', 'woman', 'scholar', 'templar', 'townsman', 'pilgrim', 'child'], 'townsman'), among(x.faith, ['christian', 'muslim', 'jewish'], 'christian'))
          : k === 'item' ? makeItem(among(x.kind, ['sack', 'ring', 'scroll', 'herb', 'jar'], 'sack'))
          : k === 'lamb' ? makeLamb(px, pz) : k === 'camel' ? makeCamel(false) : Story.makeCart();
        p = { k, made, root: made.root || made };
        p.root.position.set(px, height(px, pz), pz);
        props.set(id, p);
      }
      p.to = new THREE.Vector3(num(x.x, BOUNDS.x0 - 10, BOUNDS.x1 + 10), 0, num(x.z, BOUNDS.z0 - 10, BOUNDS.z1 + 10));
      p.ry = num(x.ry, -100, 100);
    }
    for (const [id, p] of props) if (!seen.has(id)) { scene.remove(p.root); props.delete(id); }
  }
  function drawWorld(dt) {
    const k = 1 - Math.exp(-12 * dt);
    for (const f of puppets.values()) {
      const at = f.model.root.position;
      if (at.distanceTo(f.to) > 8) at.copy(f.to); else at.lerp(f.to, k);
      const turn = f.ry - f.model.root.rotation.y;
      f.model.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
      f.t += dt; f.target = f.aimAt; f.ease = 18; f.snap = false;
    }
    for (const p of props.values()) {
      const moved = Math.hypot(p.to.x - p.root.position.x, p.to.z - p.root.position.z);
      p.root.position.x += (p.to.x - p.root.position.x) * k;
      p.root.position.z += (p.to.z - p.root.position.z) * k;
      p.root.position.y = height(p.root.position.x, p.root.position.z);
      if (p.k !== 'item') p.root.rotation.y = p.ry;
      if (p.k === 'person') swing(p.made, dt, moved > 0.05 ? 3 : 0);
    }
  }
  function forgetWorld() {
    for (const f of puppets.values()) Battle.remove(f);
    for (const p of props.values()) scene.remove(p.root);
    puppets.clear(); props.clear(); foeDefs.clear();
    leading = { goal: '', mark: null, gold: [] };
  }

  /* ---------- friendly duels: nobody dies, and bought gear does not count ---------- */
  function startDuel(id) {
    const o = others.get(id);
    if (!o || fight) return;
    fight = { id, hp: player.hp };
    o.hp = 100;
    foe = o;
    player.hp = 100; player.stam = 100;
    $('foeName').textContent = o.name;
    duel = true;
    Quests.close();
    say('Duel with ' + o.name, 1.8);
  }
  function endDuel(words) {
    if (!fight) return;
    foe = Battle.nobody;
    player.hp = fight.hp;
    set(player, 'idle');
    fight = null;
    duel = false;
    if (words) say(words, 2.4);
  }
  function lost() {
    const o = others.get(fight.id);
    send({ t: 'yield' }, fight.id);
    endDuel(`You yield. ${o.name} wins the duel.`);
  }
  function flee() {   // break off a friendly duel and run (Battle.flee handles the road bandits)
    if (!fight) return false;
    const o = others.get(fight.id);
    send({ t: 'stop' }, fight.id);
    endDuel(`You break off the duel with ${o ? o.name : 'your foe'} and run`);
    return true;
  }
  function watchDuel() {
    if (fight && foe.model.root.position.distanceTo(player.model.root.position) > 22) { send({ t: 'stop' }, fight.id); endDuel('You left the duel'); }
  }
  const nearest = () => [...others.values()].filter(o => here(o) && at3(o) < 6).sort((a, b) => at3(a) - at3(b))[0];
  function challenge() {
    if (!running || Quests.talking) return;
    if (fight) { send({ t: 'stop' }, fight.id); return endDuel('You end the duel'); }
    if (duel || player.state === 'dead') return;
    if (asked && others.has(asked) && at3(others.get(asked)) < 12) { const id = asked; asked = null; send({ t: 'yes' }, id); return startDuel(id); }
    const o = nearest();
    if (!o) return say('Stand next to a player to challenge them', 1.6);
    asking = o.id;
    send({ t: 'ask' }, o.id);
    say('You challenge ' + o.name, 1.6);
  }

  /* ---------- the party ---------- */
  function leaveParty(words) {
    if (fight) endDuel();
    const was = role;
    // hand the party to the oldest guest before the links close
    if (was === 'leader' && links.size) {
      const ids = [...links.keys()];
      const nextId = ids[0], nextName = others.get(nextId)?.name || 'Traveller';
      for (const [id, c] of links) if (c.open) {
        try {
          if (id === nextId) c.send({ t: 'becomeHost', from: myId, name: heroTitle() });
          else c.send({ t: 'handover', from: myId, peer: nextId, name: nextName, oldName: heroTitle() });
        } catch (e) { /* link already closing */ }
      }
    }
    handed = false;
    role = 'solo';
    incomingReq = null; outgoingReq = null; showReq();
    try { askConn?.close(); } catch (e) { /* old ask */ } askConn = null;
    for (const id of [...others.keys()]) removePlayer(id);
    if (typeof BoardGames !== 'undefined' && BoardGames.partyLeft) BoardGames.partyLeft();
    if (typeof Boats !== 'undefined' && Boats.leaveRide) Boats.leaveRide(true);
    const open = [...links.values()];
    links.clear(); expected.clear(); sentFoes.clear();
    for (const c of open) setTimeout(() => { try { c.close(); } catch (e) { /* already closed */ } }, 140);
    hostId = hostName = ''; houseOffer = null; sentHome = 'null'; asked = asking = null; shownList = ''; hostStats = null; leaderJob = null; localTyping = false; typingOn = false;
    $('line').style.display = 'none';
    if (was === 'guest') {   // back to your own errands
      if (Homes.visiting) Homes.leave();
      forgetWorld();
      Story.follow(null);
      Quests.restart();
      if (!Battle.hunt.done && !Battle.list.some(f => f.tag === 'hunt')) Battle.hunt.spawn(Battle.hunt.index);
    }
    banner();
    if (words) say(words, 3);
  }
  function promote(old) {
    if (role !== 'guest') return;
    leaveParty();
    handed = false;
    role = 'leader'; hostId = hostName = ''; sentFoes.clear(); sentHome = ''; incomingReq = null; outgoingReq = null; showReq();
    say(`You now lead the party (${old} left)`, 3.2);
    if (typeof Social !== 'undefined' && Social.system) Social.system(`${old} left the party. You now lead the party.`);
    shownList = ''; list();
  }
  function wire(conn) {
    conn.on('data', msg => take(msg, conn));
    conn.on('close', () => {
      if (links.get(conn.peer) !== conn) return;
      links.delete(conn.peer);
      if (role === 'guest') {
        if (handed) return;   // the leader handed the party over; a handover or promote message is on its way
        // the leader's link dropped: try once to rejoin before the party closes
        const id = hostId, nm = hostName;
        if (!id) return leaveParty(`${nm} has left, so the party is over`);
        const rest = [...others.values()].filter(o => o.id !== id);
        if (!rest.length) {
          // a two-player party: the leader's window closed without a word; take over after a short grace for a handover message
          setTimeout(() => { if (role === 'guest' && hostId === id && !handed && !links.size) promote(nm); }, 500);
          return;
        }
        say(`${nm} dropped out — trying to reconnect…`, 2.2);
        setTimeout(() => { if (role === 'guest' && hostId === id && !links.size) join(nm, id); }, 1600);
        return;
      }
      const name = others.get(conn.peer)?.name;
      removePlayer(conn.peer);
      send({ t: 'gone', who: conn.peer });
      if (!links.size) { role = 'solo'; sentFoes.clear(); }
      if (name) say(name + ' has left the party', 2.2);
    });
  }
  function rememberFriend(name, code) {
    try { if (code) localStorage.setItem(FRIEND_KEY, JSON.stringify({ name: cleanName(name || 'Friend'), code: String(code).slice(0, 80) })); } catch (e) { /* private window */ }
  }
  function connectCode(code, name) {
    code = text(code, 80).replace(/\s+/g, '');
    if (!code) return say('Enter a friend code first', 1.8);
    if (!window.Peer) return say('The online library did not load. Check your connection and reload.', 2.4);
    if (code === myId) return say('That is your own code', 1.6);
    startPeer();
    const go = () => {
      if (hostId === code) return;
      expected.set(code, cleanName(name || 'Friend'));
      rememberFriend(name || 'Friend', code);
      join(name || 'Friend', code);
      $('online').style.display = 'none';
    };
    if (open_) go(); else {
      let tries = 0;
      const t = setInterval(() => { if (open_) { clearInterval(t); go(); } else if (++tries > 60) { clearInterval(t); say('The network is not ready. Try again in a moment.', 2.4); } }, 200);
    }
  }
  function join(name, id) {
    leaveParty();
    role = 'guest'; hostId = id; hostName = cleanName(name);
    Battle.clear(); Quests.hide(); Story.follow(leading);
    const conn = peer.connect(id, { reliable: true });
    wire(conn);
    conn.on('open', () => {
      if (hostId !== id) return conn.close();
      links.set(id, conn);
      say(`You have joined ${hostName}`, 2.4);
      // say hello until the leader answers: they may not have heard from the server yet
      const greetHost = tries => { if (hostId === id && !others.has(id) && tries) { hello(); setTimeout(greetHost, 1500, tries - 1); } };
      greetHost(10);
      Homes.leave();
      player.model.root.position.set(START[0], height(...START), START[1]);
    });
    setTimeout(() => { if (hostId === id && !others.size) leaveParty('Could not connect to ' + hostName); }, 20000);
  }
  function arrive(conn) {   // somebody is connecting to you
    wire(conn);
    conn.on('open', () => {
      if (conn.metadata && conn.metadata.ask === true) {   // a friend asks to join an open party
        const nm = cleanName(conn.metadata.name);
        if (typeof Social !== 'undefined' && Social.isBlocked && Social.isBlocked(nm)) { try { conn.send({ t: 'joinNo', why: 'busy' }); } catch (e) { /* closed */ } return; }
        if (role === 'guest') { try { conn.send({ t: 'joinNo', why: 'busy' }); } catch (e) { /* closed */ } return; }
        if (!partyOpen()) { try { conn.send({ t: 'joinNo', why: 'closed' }); } catch (e) { /* closed */ } return; }
        if (links.size >= PARTY - 1) { try { conn.send({ t: 'joinNo', why: 'full' }); } catch (e) { /* closed */ } return; }
        if (incomingReq) { try { conn.send({ t: 'joinNo', why: 'busy' }); } catch (e) { /* closed */ } return; }
        incomingReq = { id: 'join-' + conn.peer, kind: 'join', fromId: conn.peer, fromName: nm, payload: null, timer: 20, conn };
        Sound.talk?.(); say(`${nm} asks to join your party`, 2.2); showReq();
        return;
      }
      const admit = () => {
        if (role === 'guest' || links.size >= PARTY - 1) return false;
        // invited players come from the account server; a friend with your code may also knock
        links.set(conn.peer, conn);
        if (role === 'solo') { role = 'leader'; say('A friend joins your party', 1.8); }
        sentFoes.clear(); sentHome = '';
        return true;
      };
      if (!admit()) beat().then(() => { if (!admit()) setTimeout(() => admit() || conn.close(), 4000); });
    });
  }
  function startPeer() {
    if (peer || !window.Peer) return;
    const p = peer = new Peer(myId);
    p.on('open', () => { if (peer === p) { open_ = true; beat(); } });
    p.on('connection', arrive);
    p.on('disconnected', () => { if (peer === p && !p.destroyed) p.reconnect(); });
    p.on('error', err => {
      if (peer !== p) return;
      if (err.type === 'peer-unavailable') return leaveParty('They could not be reached');
      if (!links.size) { peer = null; open_ = false; p.destroy(); }   // try again at the next beat
    });
  }

  /* ---------- the account server: who is playing, and invitations ---------- */
  async function beat(action = {}) {
    startPeer();
    if (!Studio.signedIn) {
      roster = []; invites = []; banner(); list();
      return;
    }
    if (!open_ || (beating && !action.do)) return;
    beating = true;
    const reply = await Studio.call({ peer: myId, busy: role === 'guest', ...action });
    beating = false;
    if (!reply) { note = 'The account server is not answering.'; return list(); }
    if (!reply.ok) { note = reply.data.error || 'That did not work.'; return list(); }
    const d = reply.data;
    note = '';
    roster = d.players || [];
    const fresh = (d.invites || []).filter(n => !invites.includes(n));
    invites = d.invites || [];
    if (fresh.length) { Sound.accept(); say(`${fresh[0]} has invited you`, 2.4); }
    for (const n of d.news || []) {
      if (n.t === 'joining') { expected.set(n.peer, cleanName(n.name)); say(`${n.name} is on the way`, 2); }
      else if (n.t === 'declined') say(`${n.name} declined`, 2);
    }
    if (d.join) { rememberFriend(d.join.name, d.join.peer); join(d.join.name, d.join.peer); }
    banner();
    list();
  }
  function banner() {
    const name = invites[0], house = !name && houseOffer && role === 'guest' && !Homes.visiting;
    $('invite').style.display = name || house ? 'block' : 'none';
    if (!name && !house) return;
    $('inviteText').textContent = name ? `${name} invites you to join them` : `${hostName} is at home. Visit?`;
    $('inviteYes').textContent = name ? 'Accept (Enter)' : 'Go in (Enter)';
  }
  function answer(yes) {
    const name = invites.shift();
    if (name) { beat({ do: yes ? 'accept' : 'decline', name }); return banner(); }
    if (houseOffer && role === 'guest') {
      if (yes) Homes.visit(houseOffer);
      else houseOffer = null;
      banner();
    }
  }
  function button(label, act) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.onclick = () => { b.blur(); act(); };
    return b;
  }
  function list() {
    if ($('online').style.display !== 'block') return;
    const party = [...others.values()].map(o => o.name);
    const blockedList = roster.map(p => typeof Social !== 'undefined' && Social.isBlocked ? Social.isBlocked(p.name) : false);
    const key = JSON.stringify([Studio.signedIn, open_, role, party, roster, note, blockedList, partyOpen()]);
    if (key === shownList) return;
    shownList = key;
    $('netStatus').textContent = !window.Peer ? 'The online library did not load. Check your connection and reload.'
      : !Studio.signedIn ? 'Share the code above: a friend who enters it joins your world in one click. Sign in on the start screen to see the online list and send invitations.'
      : note || (role === 'guest' ? `You are in ${hostName}'s party. Their errands and story are the ones being played.`
        : role === 'leader' ? `You lead a party: ${party.join(', ')}. They join in your errands, jobs and story. Up to four ride together.`
        : 'Invite someone from the list, or share your code. Up to four can ride together, do jobs and split the pay.');
    $('netLeave').style.display = role === 'solo' ? 'none' : '';
    // direct friend code
    if (!codeWired) {
      codeWired = true;
      const mc = $('myCode'); if (mc) mc.textContent = myId;
      const cp = $('copyCode'); if (cp) cp.onclick = () => { try { navigator.clipboard?.writeText(myId); } catch (e) { /* ok */ } cp.textContent = 'Copied!'; setTimeout(() => { cp.textContent = 'Copy'; }, 1400); };
      const ao = $('askOpen'); if (ao) ao.onclick = () => { ao.blur(); askPanel(true); };
      const opx = $('openParty'); if (opx) { opx.checked = partyOpen(); opx.onchange = () => setPartyOpen(opx.checked); }
      const fa = $('friendAsk'); if (fa) fa.onclick = () => { const c = $('friendCode')?.value || '', n = $('friendName')?.value || 'Friend'; askJoin(c, n); };
      const fj = $('friendJoin'); if (fj) fj.onclick = () => { const c = $('friendCode')?.value || '', n = $('friendName')?.value || 'Friend'; if (c.trim()) connectCode(c, n); };
      const rc = $('recentJoin'); if (rc) rc.onclick = () => { try { const f = JSON.parse(localStorage.getItem(FRIEND_KEY) || 'null'); if (f) { if ($('friendCode')) $('friendCode').value = f.code; connectCode(f.code, f.name); } } catch (e) { /* ok */ } };
    }
    let recent = null; try { recent = JSON.parse(localStorage.getItem(FRIEND_KEY) || 'null'); } catch (e) { /* no recent friend */ }
    const rc = $('recentJoin'); if (rc) { rc.style.display = recent?.code ? '' : 'none'; if (recent) rc.textContent = `Join ${recent.name} again (one click)`; }
    const rows = !Studio.signedIn ? [] : roster.map(p => {
      const row = document.createElement('li');
      const who = document.createElement('span');
      who.textContent = p.name;
      const state = document.createElement('em');
      const blocked = typeof Social !== 'undefined' && Social.isBlocked && Social.isBlocked(p.name);
      state.textContent = blocked ? 'blocked' : party.includes(p.name) ? 'in your party' : !p.online ? 'away' : p.busy ? 'with friends' : 'online';
      row.append(who, state);
      if (p.online && !blocked && role !== 'guest' && !party.includes(p.name) && party.length < PARTY - 1) row.append(button('Invite', () => { beat({ do: 'invite', name: p.name }); say(`Invitation sent to ${p.name}`, 1.8); }));
      row.append(button(p.friend ? 'Unfriend' : 'Add friend', () => beat({ do: p.friend ? 'unfriend' : 'friend', name: p.name })));
      row.append(button(blocked ? 'Unblock' : 'Block', () => { if (typeof Social !== 'undefined') Social.toggleBlock(p.name); shownList = ''; list(); }));
      return row;
    });
    if (Studio.signedIn && !rows.length) { const row = document.createElement('li'); row.textContent = 'Nobody else is playing just now.'; rows.push(row); }
    $('netList').replaceChildren(...rows);
  }
  function toggle(on) {
    const box = $('online'), show = on ?? box.style.display !== 'block';
    box.style.display = show ? 'block' : 'none';
    for (const k in keys) keys[k] = false;
    if (show) { shownList = ''; list(); beat(); }
  }
  setInterval(() => beat(), 3000);

  /* ---------- every frame ---------- */
  function update(dt) {
    if (incomingReq) {
      incomingReq.timer -= dt;
      if (incomingReq.timer <= 0) {
        const r = incomingReq;
        say(`${r.fromName}'s request timed out`, 2);
        if (r.conn) { try { r.conn.send({ t: 'joinNo', why: 'timeout' }); } catch (e) { /* closed */ } setTimeout(() => { try { r.conn.close(); } catch (e) { /* closed */ } }, 300); }
        else send({ t: 'reqTimeout', id: r.id }, r.fromId);
        closeIncoming();
      } else if (Math.ceil(incomingReq.timer) !== reqShown) { reqShown = Math.ceil(incomingReq.timer); showReq(); }
    }
    if (outgoingReq) {
      outgoingReq.timer -= dt;
      if (outgoingReq.timer <= 0) {
        const r = outgoingReq; outgoingReq = null;
        send({ t: 'reqTimeout', id: r.id }, r.toId);
        say(`Your request to ${r.toName} timed out`, 2);
      }
    }
    drawPlayers(dt);
    if (role === 'guest') drawWorld(dt);
    if (bubble > 0 && (bubble -= dt) <= 0) asked = null;
    if (lineFor > 0 && (lineFor -= dt) <= 0) $('line').style.display = 'none';
    const near = running && !duel && !Quests.talking && !mapOpen ? nearest() : null;
    const line = fight ? 'G: end the duel' : asked && others.has(asked) ? `G: accept the duel with ${others.get(asked).name}` : near ? `G: challenge ${near.name} to a friendly duel` : '';
    $('netPrompt').style.display = line && running ? 'block' : 'none';
    if ($('netPrompt').textContent !== line) $('netPrompt').textContent = line;
    const party = role === 'solo' ? '' : `Party: ${[heroTitle(), ...[...others.values()].map(o => o.name)].join(', ')}. O: friends, G: duel, R: ask, Enter: chat, 1 to 7: greet and emote`;
    if ($('room').textContent !== party) $('room').textContent = party;
    if ((typingClock += dt) >= 0.2) {
      typingClock = 0;
      const now = performance.now();
      const ty = [...others.values()].filter(o => o.typingUntil > now).map(o => o.name);
      if (typeof Social !== 'undefined' && Social.setTyping) Social.setTyping(ty);
    }
    if (localTyping && links.size && performance.now() - typingSent > 1400) {
      typingSent = performance.now(); typingOn = true;
      send({ t: 'typing', on: true });
    }
    if (!links.size) return;
    if (role === 'leader' && (jobClock += dt) >= 0.5) {
      jobClock = 0;
      const info = typeof Jobs !== 'undefined' && Jobs.syncInfo ? Jobs.syncInfo() : null;
      const json = info ? JSON.stringify(info) : '';
      if (json !== lastJobSent) { lastJobSent = json; send({ t: 'job', info: info ? { ...info, fromName: heroTitle() } : null }); }
    }
    if (role === 'leader' && (worldClock += dt) >= 0.1) { worldClock = 0; sendWorld(); }
    if ((clock += dt) < 1 / 15) return;
    clock = 0;
    if ((lookClock += 1) > 14) {   // tell the others when your looks change, and show them your house
      lookClock = 0;
      const look = heroTitle() + JSON.stringify(heroLook());
      if (sentLook && look !== sentLook) hello();
      sentLook = look;
      if (role === 'leader') {
        const share = Homes.share(), json = JSON.stringify(share);
        if (json !== sentHome) { sentHome = json; send({ t: 'home', share }); }
      }
    }
    const p = player.model.root.position, aboardOwn = Boats.aboard && !Boats.ride;   // a guest on a friend's ship does not move their own
    send({ t: 's', p: [flat(p.x), flat(p.y), flat(p.z)], r: flat(player.model.root.rotation.y), pose: KEYS.map(k => flat(player.pose[k])), st: player.state, w: flat(player.walk), mv: player.moving, m: Shop.mounted ? Shop.camel ? 2 : 1 : 0, bt: aboardOwn ? [flat(Boats.x), flat(Boats.z), flat(Boats.heading)] : 0, sid: aboardOwn ? Boats.shipId : '', hp: Math.round(player.hp), in: Homes.inside?.id || '' });
  }
  function greet(i) {
    if (!links.size) return;
    send({ t: 'say', i });
    say(SAYINGS[i], 1.4);
  }
  function typing(on) {
    localTyping = !!on;
    const now = performance.now();
    if (!links.size) return;
    if (typingOn !== localTyping || now - typingSent > 1400) {
      typingOn = localTyping; typingSent = now;
      send({ t: 'typing', on: typingOn });
    }
  }
  function sayBubble(words) {
    const w = text(words, 60);
    if (!w || !links.size) return;
    send({ t: 'bubble', text: w });
  }

  addEventListener('keydown', e => {
    if (creating || e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyO') toggle();
    if (e.code === 'KeyR') askPanel();
    if (e.code === 'KeyG' && links.size) challenge();
    if ($('invite').style.display === 'block' && (e.code === 'Enter' || e.code === 'Backspace')) { e.preventDefault(); answer(e.code === 'Enter'); }
    if ($('reqPrompt')?.style.display === 'block' && (e.code === 'Enter' || e.code === 'Backspace')) { e.preventDefault(); answerReq(e.code === 'Enter'); return; }
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (n >= 0) greet(n);
  });
  $('netOpen').onclick = () => { $('netOpen').blur(); toggle(true); };
  $('netClose').onclick = () => toggle(false);
  $('netLeave').onclick = () => { leaveParty('You left the party'); list(); };
  $('inviteYes').onclick = () => { $('inviteYes').blur(); answer(true); };
  $('inviteNo').onclick = () => { $('inviteNo').blur(); answer(false); };
  function pageLeave() {
    if (leavingPage) return;
    leavingPage = true;
    try {
      if (role === 'leader' && links.size) {
        leaveParty();
        setTimeout(() => { try { peer?.destroy(); } catch (e) { /* closed */ } }, 300);
      } else {
        try { peer?.destroy(); } catch (e) { /* closed */ }
        peer = null; open_ = false;
      }
    } catch (e) { try { peer?.destroy(); } catch (e2) { /* closed */ } }
  }
  addEventListener('pagehide', pageLeave);

  // out of doors, you and everyone in your party
  const around = () => [...(Homes.inside ? [] : [player]), ...(role === 'leader' ? [...others.values()].filter(o => !o.inside) : [])];

  return {
    get dueling() { return !!fight; },
    get guest() { return role === 'guest'; },
    get goal() { return role === 'guest' ? leading.goal : ''; },
    get gold() { return leading.gold; },
    // the leader's enemies can go for any of the party
    allies: () => role === 'leader' ? [...others.values()].filter(o => !o.inside && o.hp > 0) : [],
    strike(d, f) { send({ t: 'blow', i: f.id, n: f.swing, d: Battle.enemyPower(f) }, d.id); },
    hitEnemy(f, n) {
      send({ t: 'hit', i: f.data.eid, n, d: Gear.damage(n) }, hostId);
      const at = f.model.root.position.clone(); at.y += 1.35;
      if (f.state !== 'block') { burst(at, 0xb3261c, 10); sfx.hit(); } else { burst(at, 0xffd070, 8); sfx.clang(); }
    },
    parried(f) { send({ t: 'parried', i: f.data.eid }, hostId); },
    fallen(f) { if (role === 'leader') for (const o of others.values()) if (!f.puppet && gap(o, f) < 30) send({ t: 'heal', hp: 20 }, o.id); },
    reward(n) { if (role === 'leader') send({ t: 'reward', n }); },
    tell(name, words) { if (role === 'leader') send({ t: 'line', name, text: words }); },
    // chat, wealth stats and shared camp storage (relayed by the leader)
    chat(words, tab, toId) {
      const w = text(words, 120); if (!w || !links.size) return;
      const t = tab === 'local' ? 'local' : 'party';
      if (toId) send({ t: 'chat', name: heroTitle(), text: w, tab: t }, toId);
      else send({ t: 'chat', name: heroTitle(), text: w, tab: t });
      send({ t: 'bubble', text: w.slice(0, 60) }, toId || undefined);
    },
    bubble: sayBubble, typing,
    // board games with friends: sent like chat, relayed by the leader
    sendBoard(kind, payload, toId) {
      if (!links.size) return false;
      const msg = Object.assign({}, payload, { t: 'board', b: kind === 'checkers' ? 'checkers' : kind === 'morris' ? 'morris' : 'chess' });
      delete msg.to; delete msg.from;
      if (toId) send(msg, toId); else send(msg);
      return true;
    },
    shipOf(id) {
      const o = others.get(id);
      return o && o.boat ? { x: o.boat[0], z: o.boat[1], a: o.boat[2], sid: o.sid || 'skiff' } : null;
    },
    members: () => [...others.values()].map(o => ({ id: o.id, name: o.name })),
    sendStats(st) {
      if (!links.size) return;
      const m = { t: 'stat', name: heroTitle(), wealth: Math.round(num(st.wealth, 0, 1e9)), race: st.race == null ? null : num(st.race, 0, 9999), raceRoute: text(st.raceRoute, 40), sold: Math.round(num(st.sold, 0, 1e6)), title: text(st.title, 40) };
      if (role === 'leader') send(m); else { const c = links.get(hostId); if (c?.open) c.send({ ...m, from: myId }); }
    },
    stats() {
      const out = [];
      if (role === 'guest' && hostStats) out.push(hostStats);
      for (const o of others.values()) if (o.stats && (role === 'leader' || o.id !== hostId)) out.push(o.stats);
      return out;
    },
    campOp(k, n, toStash) {
      if (!links.size) return;
      if (role === 'leader') send({ t: 'camp', k: String(k).slice(0, 20), n: Math.max(1, Math.round(+n || 1)), to: !!toStash });
      else { const c = links.get(hostId); if (c?.open) c.send({ t: 'camp', k: String(k).slice(0, 20), n: Math.max(1, Math.round(+n || 1)), to: !!toStash }); }
    },
    connectCode,
    get myCode() { return myId; },
    get job() { return role === 'guest' ? leaderJob : null; },
    get open() { return open_; },
    near: (x, z, r) => around().some(f => Math.hypot(f.model.root.position.x - x, f.model.root.position.z - z) < r),
    distance: (x, z) => Math.min(Infinity, ...around().map(f => Math.hypot(f.model.root.position.x - x, f.model.root.position.z - z))),
    // a companion who falls gets up beside the leader, not back at the gate
    regroup() {
      const o = role === 'guest' && others.get(hostId);
      if (!o || o.inside) return;
      const at = o.model.root.position;
      player.model.root.position.set(at.x + 2, height(at.x + 2, at.z), at.z);
    },
    update, watchDuel, endDuel, lost, flee, challenge, greet, toggle, beat, answer, leaveParty, request: sendRequest, askJoin, askPanel, answerRequest: answerReq, askOpen: () => askPanel(true), partyOpen,
    swing(n) { if (fight) send({ t: 'swing', n }, fight.id); },
    positions: () => [...others.values()].filter(o => !o.inside).map(o => o.model.root.position),
    get state() { return { role, host: hostId || '', links: links.size, open: open_, roster, invites, note, puppets: puppets.size, props: props.size, goal: leading.goal, players: [...others.values()].map(o => ({ name: o.name, hp: o.hp, at: o.model.root.position.toArray().map(v => +v.toFixed(1)), words: o.words || '', typing: (o.typingUntil || 0) > performance.now() })), duel: fight?.id || null, request: incomingReq ? { kind: incomingReq.kind, from: incomingReq.fromName, timer: +incomingReq.timer.toFixed(1) } : null, outgoing: outgoingReq ? { kind: outgoingReq.kind, to: outgoingReq.toName, timer: +outgoingReq.timer.toFixed(1) } : null }; },
  };
})();
