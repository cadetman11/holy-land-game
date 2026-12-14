'use strict';
/* Online play. One player hosts a room and the others join with its code.
   PeerJS introduces the browsers to each other; after that they talk directly.
   Everything that arrives from another player is checked before it is used. */
const Net = (() => {
  const PREFIX = 'road-to-jerusalem-', LIMIT = 8, KEYS = Object.keys(POSE.guard);
  const SAYINGS = ['Peace be upon you', 'Follow me', 'Help me here', 'Well fought'];
  const others = new Map(), links = new Map();   // players by id; open connections by id
  let peer = null, myId = '', hostId = '', code = '', hosting = false;
  let clock = 0, lookClock = 0, sentLook = '', asked = null, asking = null, fight = null, bubble = 0;

  const num = (v, lo, hi, or = 0) => Number.isFinite(v) ? clamp(v, lo, hi) : or;
  const colour = v => Math.round(num(v, 0, 0xffffff, 0x888888));
  const oneOf = (v, table, or) => Object.prototype.hasOwnProperty.call(table, v) ? v : or;
  const cleanName = v => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 24) : '') || 'Traveller';
  function cleanLook(l = {}) {
    return { woman: !!l.woman, mask: !!l.mask, skin: colour(l.skin), beard: colour(l.beard), cloth: colour(l.cloth), tunic: colour(l.tunic), armor: colour(l.armor),
      trousers: colour(l.trousers), trim: colour(l.trim), sash: colour(l.sash), cape: l.cape == null ? null : colour(l.cape), shield: colour(l.shield),
      beardStyle: oneOf(l.beardStyle, BEARDS, 'short'), head: oneOf(l.head, HEADS, 'none'), outfit: oneOf(l.outfit, OUTFITS, 'surcoat'),
      shieldShape: oneOf(l.shieldShape, SHIELDS, 'round'), emblem: oneOf(l.emblem, EMBLEMS, 'plain'), sword: oneOf(l.sword, SWORDS, 'straight'), shieldSize: 0.27 };
  }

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
    for (const [text, y, size, fillStyle] of [[words, 50, 36, '#fff3d0'], [name, 104, 44, '#ffd76a']]) {
      if (!text) continue;
      g.font = `bold ${size}px Palatino, Georgia, serif`;
      g.fillStyle = fillStyle;
      g.strokeText(text, 256, y, 500);
      g.fillText(text, 256, y, 500);
    }
    tag.tex.needsUpdate = true;
  }

  /* ---------- the other players ---------- */
  function addPlayer(id, name, look) {
    let o = others.get(id);
    if (o) { removeFighter(o.model); o.model = makeFighter(cleanLook(look)); o.name = cleanName(name); return; }
    o = { id, name: cleanName(name), model: makeFighter(cleanLook(look)), hp: 100, maxHp: 100, stam: 100, state: 'idle', t: 0, swing: 0, combo: 0, stun: 0, blockAge: 9,
      walk: 0, moving: 0, pose: { ...POSE.guard }, target: null, ease: 14, snap: true, to: new THREE.Vector3(0, -50, 0), ry: 0, mounted: false, horse: null, tag: makeTag(), words: '', wordsFor: 0 };
    o.data = { pvp: true, name: o.name, dmg: 16, at: [0, 0] };
    o.model.root.position.copy(o.to);
    others.set(id, o);
    say(o.name + ' has arrived', 1.8);
  }
  function removePlayer(id) {
    const o = others.get(id);
    if (!o) return;
    if (fight && fight.id === id) endDuel(o.name + ' has left');
    removeFighter(o.model);
    scene.remove(o.tag.sprite);
    o.tag.tex.dispose(); o.tag.sprite.material.dispose();
    if (o.horse) scene.remove(o.horse.root);
    others.delete(id);
    if (asked === id) asked = null;
    if (asking === id) asking = null;
  }
  function drawPlayers(dt) {
    for (const o of others.values()) {
      const at = o.model.root.position, far = at.distanceTo(o.to);
      if (far > 8) at.copy(o.to); else at.lerp(o.to, 1 - Math.exp(-14 * dt));
      let turn = o.ry - o.model.root.rotation.y;
      o.model.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, 14 * dt);
      o.t += dt; o.target = o.pose;
      applyPose(o, dt);
      o.model.body.position.y = o.mounted ? 0.55 : 0;
      o.model.legs.forEach((leg, i) => { leg.rotation.z = o.mounted ? (i ? 0.6 : -0.6) : 0; if (o.mounted) leg.rotation.x = -0.55; });
      if (o.mounted && !o.horse) o.horse = makeHorse();
      if (o.horse) {
        o.horse.root.visible = o.mounted;
        o.horse.root.position.copy(at);
        o.horse.root.rotation.y = o.model.root.rotation.y;
        o.horse.step += dt * Math.min(16, 4 + far * 14);
        o.horse.legs.forEach((leg, i) => { leg.rotation.x = far > 0.05 ? Math.sin(o.horse.step + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55 : 0; });
      }
      if (o.wordsFor > 0 && (o.wordsFor -= dt) <= 0) o.words = '';
      writeTag(o.tag, o.name, o.words);
      o.tag.sprite.position.set(at.x, at.y + (o.mounted ? 3.05 : 2.5), at.z);
      o.tag.sprite.visible = !(fight && fight.id === o.id);
    }
  }

  /* ---------- messages ---------- */
  function send(msg, to) {
    msg.from = myId;
    if (to) msg.to = to;
    if (!hosting) { const c = links.get(hostId); if (c?.open) c.send(msg); return; }
    for (const [id, c] of links) if (c.open && (!to || id === to)) c.send(msg);
  }
  function hello(to) { send({ t: 'hello', name: heroTitle(), look: heroLook() }, to); }

  function take(msg, conn) {
    if (!msg || typeof msg.t !== 'string') return;
    if (hosting) {
      msg.from = conn.peer;                                   // nobody can speak for someone else
      if (msg.to && msg.to !== myId) { const c = links.get(msg.to); if (c?.open) c.send(msg); return; }
      if (!msg.to) for (const [id, c] of links) if (id !== conn.peer && c.open) c.send(msg);
    }
    const id = msg.from;
    if (typeof id !== 'string' || id === myId) return;
    if (msg.t === 'hello') {
      const known = others.has(id);
      if (!known && others.size >= LIMIT - 1) return;
      addPlayer(id, msg.name, msg.look);
      if (!known) hello(id);                                   // introduce yourself back
      return;
    }
    if (msg.t === 'gone' && !hosting && id === hostId) return removePlayer(msg.who);
    const o = others.get(id);
    if (!o) return;
    if (msg.t === 's' && Array.isArray(msg.p) && Array.isArray(msg.pose)) {
      o.to.set(num(msg.p[0], -215, 215), num(msg.p[1], -1, 25), num(msg.p[2], -215, 215));
      o.ry = num(msg.r, -100, 100);
      KEYS.forEach((k, i) => { o.pose[k] = num(msg.pose[i], -4, 4, POSE.guard[k]); });
      const state = ['idle', 'wind', 'strike', 'recover', 'block', 'dodge', 'stagger'].includes(msg.st) ? msg.st : 'idle';
      if (state !== o.state) { o.state = state; o.t = 0; if (state === 'strike' && at3(o) < 20) sfx.swish(); }
      o.walk = num(msg.w, 0, 1e7); o.moving = msg.mv ? 1 : 0; o.mounted = !!msg.m;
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
        resolveHit(o, player);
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
  const at3 = o => o.model.root.position.distanceTo(player.model.root.position);

  /* ---------- friendly duels: nobody dies, and bought gear does not count ---------- */
  function startDuel(id) {
    const o = others.get(id);
    if (!o || fight) return;
    fight = { id, foe, visible: foe.model.root.visible, hp: player.hp };
    foe.model.root.visible = false;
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
    foe = fight.foe;
    foe.model.root.visible = fight.visible;
    $('foeName').textContent = foe.data.name;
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
  function watchDuel() {
    if (fight && foe.model.root.position.distanceTo(player.model.root.position) > 22) { send({ t: 'stop' }, fight.id); endDuel('You left the duel'); }
  }
  const nearest = () => [...others.values()].filter(o => at3(o) < 6).sort((a, b) => at3(a) - at3(b))[0];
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

  /* ---------- connecting ---------- */
  function status(text) { $('netStatus').textContent = text; }
  function refresh() {
    $('netHost').style.display = $('netJoinRow').style.display = peer ? 'none' : '';
    $('netLeave').style.display = peer ? '' : 'none';
    $('room').textContent = peer && code ? `Room ${code}, ${others.size + 1} playing. O: online, G: duel, 1 to 4: greet` : '';
  }
  function leave(words) {
    if (fight) endDuel();
    for (const id of [...others.keys()]) removePlayer(id);
    links.clear();
    const old = peer;
    peer = null; code = myId = hostId = ''; hosting = false; asked = asking = null; sentLook = '';
    old?.destroy();
    status(words || 'You are playing alone.');
    refresh();
  }
  function wire(conn) {
    conn.on('open', () => {
      links.set(conn.peer, conn);
      if (!hosting) { status(`Joined room ${code}.`); refresh(); hello(); }
    });
    conn.on('data', msg => take(msg, conn));
    conn.on('close', () => {
      if (links.get(conn.peer) !== conn) return;
      links.delete(conn.peer);
      if (!hosting) return leave('The host has left, so the room is closed.');
      removePlayer(conn.peer);
      send({ t: 'gone', who: conn.peer });
      refresh();
    });
  }
  function open(asHost, wanted) {
    if (peer) return;
    if (!window.Peer) return status('The online library did not load. Check your internet connection and reload.');
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const pickCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), v => letters[v % letters.length]).join('');
    hosting = asHost;
    code = asHost ? pickCode() : wanted.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) { code = ''; hosting = false; return status('A room code has six letters and numbers.'); }
    status(asHost ? 'Opening a room…' : 'Looking for that room…');
    const p = asHost ? new Peer(PREFIX + code) : new Peer();
    peer = p;
    refresh();
    p.on('open', id => {
      if (peer !== p) return;
      myId = id; hostId = PREFIX + code;
      if (asHost) { status(`Your room code is ${code}. Give it to your friends.`); refresh(); }
      else wire(p.connect(hostId, { reliable: true }));
    });
    p.on('connection', conn => {
      if (!hosting || links.size >= LIMIT - 1) return conn.on('open', () => conn.close());
      wire(conn);
    });
    p.on('error', err => {
      if (peer !== p) return;
      const why = { 'peer-unavailable': 'No room has that code. Is the host still there?', network: 'Cannot reach the meeting server. Check your connection.', 'browser-incompatible': 'This browser cannot play online.' };
      if (err.type === 'network' && links.size) return;   // already connected directly
      leave(why[err.type] || 'The connection failed. Try again.');
    });
  }

  /* ---------- every frame ---------- */
  function update(dt) {
    drawPlayers(dt);
    if (bubble > 0 && (bubble -= dt) <= 0) asked = null;
    const near = running && !duel && !Quests.talking && !mapOpen ? nearest() : null;
    const line = fight ? 'G: end the duel' : asked && others.has(asked) ? `G: accept the duel with ${others.get(asked).name}` : near ? `G: challenge ${near.name} to a friendly duel` : '';
    $('netPrompt').style.display = line && running ? 'block' : 'none';
    if ($('netPrompt').textContent !== line) $('netPrompt').textContent = line;
    if (!links.size || (clock += dt) < 1 / 15) return;
    clock = 0;
    if ((lookClock += 1) > 14) {   // tell the others when your looks change
      lookClock = 0;
      const look = heroTitle() + JSON.stringify(heroLook());
      if (sentLook && look !== sentLook) hello();
      sentLook = look;
      refresh();
    }
    const p = player.model.root.position, r = v => Math.round(v * 100) / 100;
    send({ t: 's', p: [r(p.x), r(p.y), r(p.z)], r: r(player.model.root.rotation.y), pose: KEYS.map(k => r(player.pose[k])), st: player.state, w: r(player.walk), mv: player.moving, m: Shop.mounted });
  }
  function greet(i) {
    if (!links.size) return;
    send({ t: 'say', i });
    say(SAYINGS[i], 1.4);
  }

  addEventListener('keydown', e => {
    if (creating || e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyO') toggle();
    if (e.code === 'KeyG' && links.size) challenge();
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (n >= 0) greet(n);
  });
  function toggle(on) {
    const box = $('online'), show = on ?? box.style.display !== 'block';
    box.style.display = show ? 'block' : 'none';
    for (const k in keys) keys[k] = false;
  }
  $('netOpen').onclick = () => { $('netOpen').blur(); toggle(true); };
  $('netClose').onclick = () => toggle(false);
  $('netHost').onclick = () => open(true);
  $('netJoin').onclick = () => open(false, $('netCode').value);
  $('netCode').addEventListener('keydown', e => { if (e.key === 'Enter') open(false, $('netCode').value); });
  $('netLeave').onclick = () => leave();
  addEventListener('pagehide', () => peer?.destroy());

  return {
    update, watchDuel, endDuel, lost, open, leave, challenge, greet,
    swing(n) { if (fight) send({ t: 'swing', n }, fight.id); },
    positions: () => [...others.values()].map(o => o.model.root.position),
    get state() { return { code, hosting, links: links.size, players: [...others.values()].map(o => ({ name: o.name, hp: o.hp, at: o.model.root.position.toArray().map(v => +v.toFixed(1)), words: o.words })), duel: fight?.id || null, asked }; },
  };
})();
