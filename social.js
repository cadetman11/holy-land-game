'use strict';
/* The social layer: floating reward text, short chat with tabs, emotes, the wealth and weekly
   boards, and the shared camp where a party meets, stores goods and shows off outfits and mounts. */
function floatText(text, color) {
  const layer = document.getElementById('fxLayer'); if (!layer || !text) return;
  while (layer.children.length > 5) layer.firstChild.remove();
  const n = document.createElement('div');
  n.className = 'fxFloat'; n.textContent = text; n.style.color = color || '#f4e8cc';
  n.style.left = (50 + (Math.random() * 16 - 8)) + '%';
  layer.append(n);
  setTimeout(() => n.remove(), 2400);
  const purse = document.getElementById('purse');
  if (purse) { purse.classList.remove('bump'); void purse.offsetWidth; purse.classList.add('bump'); }
}

const Social = (() => {
  const EMOTES = { wave: ['waves', 4], cheer: ['cheers!', 5], point: ['points the way', 6] };
  const weekKey = () => { const d = new Date(); const s = new Date(d.getFullYear(), 0, 1); const w = Math.ceil(((d - s) / 86400000 + s.getDay() + 1) / 7); return `${d.getFullYear()}-W${w}`; };
  const WB_KEY = 'holy-land-weekly-board';
  const cos = () => { const s = Quests.store; const c = s.cos ||= {}; c.stash ||= {}; c.titles ||= {}; c.houses ||= []; c.rare ||= []; return c; };
  const stats = () => Cosmetics.stats();

  /* ---------- chat ---------- */
  const msgs = [];
  let chatOpen = false, chatTab = 'all', peekT = 0, chatBuilt = false, typingIdle = 0;
  const CH_TABS = [['all', 'All'], ['party', 'Party'], ['direct', 'Direct'], ['nearby', 'Nearby']];
  const norm = s => String(s || '').trim().toLowerCase();
  function loadList(key) { try { const a = JSON.parse(localStorage.getItem(key) || '[]'); return new Set(Array.isArray(a) ? a.map(norm) : []); } catch (e) { return new Set(); } }
  const muted = loadList('holy-land-muted'), blocked = loadList('holy-land-blocked');
  function saveList(key, set) { try { localStorage.setItem(key, JSON.stringify([...set])); } catch (e) { /* private window */ } }
  const isMuted = name => muted.has(norm(name));
  const isBlocked = name => blocked.has(norm(name));
  function toggleMute(name) {
    const n = norm(name); if (!n) return false;
    if (muted.has(n)) muted.delete(n); else muted.add(n);
    saveList('holy-land-muted', muted);
    say(`${name} ${muted.has(n) ? 'is muted' : 'is no longer muted'}`, 1.8);
    renderChat(); return muted.has(n);
  }
  function toggleBlock(name) {
    const n = norm(name); if (!n) return false;
    if (blocked.has(n)) blocked.delete(n); else blocked.add(n);
    saveList('holy-land-blocked', blocked);
    if (blocked.has(n) && !muted.has(n)) { muted.add(n); saveList('holy-land-muted', muted); }
    say(`${name} ${blocked.has(n) ? 'is blocked' : 'is no longer blocked'}`, 1.8);
    renderChat(); return blocked.has(n);
  }
  const members = () => { try { return typeof Net !== 'undefined' && Net.members ? Net.members() : []; } catch (e) { return []; } };
  function fillTo() {
    const sel = document.getElementById('chatTo'); if (!sel) return '';
    const cur = sel.value, rows = members();
    sel.innerHTML = '<option value="">Everyone</option>';
    for (const r of rows) { const o = document.createElement('option'); o.value = r.id; o.textContent = r.name; sel.append(o); }
    sel.value = [...sel.options].some(o => o.value === cur) ? cur : '';
    return sel.value;
  }
  function buildChat() {
    if (chatBuilt) return; chatBuilt = true;
    const panel = document.createElement('div');
    panel.id = 'chatPanel'; panel.setAttribute('role', 'log'); panel.setAttribute('aria-label', 'Chat');
    panel.innerHTML = `<div id="chatHead"><div id="chatTabs" role="tablist"></div><span id="chatTyping" aria-live="polite"></span><button type="button" id="chatX" title="Close chat (Esc)">×</button></div>
      <div id="chatMsgs"></div>
      <form id="chatForm" autocomplete="off"><select id="chatTo" aria-label="Send to"><option value="">Everyone</option></select><input id="chatInput" maxlength="120" placeholder="Say something… (Enter)" aria-label="Chat message"><button type="submit">Send</button></form>
      <div id="chatQuick"><span>Quick</span><button type="button" data-quick="Peace be upon you">Greet</button><button type="button" data-quick="Help me here!">Help</button><button type="button" data-quick="Wait for me">Wait</button><button type="button" data-quick="Follow me">Follow</button><button type="button" data-quick="Thank you!">Thanks</button><button type="button" data-quick="Look out!">Look out</button></div>
      <div id="chatEmotes"><span>Emotes</span><button type="button" data-emote="wave">Wave <kbd>5</kbd></button><button type="button" data-emote="cheer">Cheer <kbd>6</kbd></button><button type="button" data-emote="point">Point <kbd>7</kbd></button></div>
      <div id="chatMuted"></div>`;
    document.body.append(panel);
    const tabs = panel.querySelector('#chatTabs');
    for (const [k, label] of CH_TABS) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.tab = k; b.textContent = label;
      b.onclick = () => { chatTab = k; renderChat(); };
      tabs.append(b);
    }
    panel.querySelector('#chatX').onclick = () => hideChat();
    panel.querySelector('#chatForm').onsubmit = e => { e.preventDefault(); sendChat(); };
    panel.querySelector('#chatTo').onchange = () => { renderChat(); };
    const inp = panel.querySelector('#chatInput');
    inp.addEventListener('input', () => {
      if (typeof Net !== 'undefined' && Net.typing) {
        Net.typing(inp.value.trim().length > 0);
        clearTimeout(typingIdle);
        typingIdle = setTimeout(() => { if (typeof Net !== 'undefined' && Net.typing) Net.typing(false); }, 2200);
      }
    });
    panel.querySelectorAll('button[data-quick]').forEach(b => b.onclick = () => quickChat(b.dataset.quick));
    panel.querySelectorAll('button[data-emote]').forEach(b => b.onclick = () => emote(b.dataset.emote));
    document.getElementById('chatMsgs').addEventListener('click', () => { document.getElementById('chatInput').focus(); });
    document.addEventListener('pointerdown', e => { if (chatOpen && !panel.contains(e.target) && e.target.tagName !== 'INPUT') { if (!panel.classList.contains('pinned')) hideChat(); } });
  }
  function addMsg(m) {
    msgs.push({ ...m, t: Date.now() });
    if (msgs.length > 60) msgs.shift();
    renderChat();
    if (!chatOpen) {
      const toast = document.getElementById('chatToast');
      if (toast) {
        toast.textContent = `${m.ch === 'direct' ? '(direct) ' : ''}${m.name}: ${m.text}`;
        toast.style.display = 'block'; toast.classList.remove('show'); void toast.offsetWidth; toast.classList.add('show');
        clearTimeout(peekT); peekT = setTimeout(() => { toast.style.display = 'none'; }, 4200);
        toast.onclick = () => { toast.style.display = 'none'; openChat(); };
      }
    }
  }
  function renderChat() {
    if (!chatBuilt) buildChat();
    const panel = document.getElementById('chatPanel'); if (!panel) return;
    panel.querySelectorAll('#chatTabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === chatTab)));
    fillTo();
    const list = document.getElementById('chatMsgs');
    const shown = msgs.filter(m => {
      if (m.ch === 'system') return chatTab === 'all' || chatTab === 'nearby';
      const who = m.from || m.name;
      if (who !== heroTitle() && (isMuted(who) || isBlocked(who))) return false;
      if (chatTab === 'all') return true;
      if (chatTab === 'party') return m.ch === 'party';
      if (chatTab === 'direct') return m.ch === 'direct';
      return m.ch === 'local';
    });
    list.innerHTML = '';
    if (!shown.length) {
      const empty = document.createElement('div'); empty.className = 'chatEmpty';
      empty.textContent = chatTab === 'party' ? 'No party chat yet. Invite a friend (O) or start a party.' : chatTab === 'direct' ? 'No direct messages yet. Pick a player in the Send to list.' : chatTab === 'nearby' ? 'No talk nearby. Town criers and system notes appear here.' : 'Press Enter to talk with your party and the people near you.';
      list.append(empty);
    }
    for (const m of shown) {
      const row = document.createElement('div'); row.className = 'chatRow ' + m.ch;
      const who = document.createElement('b'); who.textContent = m.name + (m.ch === 'direct' ? ' (direct): ' : ': ');
      const tx = document.createElement('span'); tx.textContent = m.text;
      row.append(who, tx);
      const from = m.from || m.name;
      if (m.ch !== 'system' && from !== heroTitle()) {
        const tools = document.createElement('span'); tools.className = 'chatTools';
        const mb = document.createElement('button'); mb.type = 'button'; mb.textContent = isMuted(from) ? 'Unmute' : 'Mute'; mb.onclick = ev => { ev.stopPropagation(); toggleMute(from); };
        const bb = document.createElement('button'); bb.type = 'button'; bb.textContent = isBlocked(from) ? 'Unblock' : 'Block'; bb.onclick = ev => { ev.stopPropagation(); toggleBlock(from); };
        tools.append(mb, bb); row.append(tools);
      }
      list.append(row);
    }
    const mbox = document.getElementById('chatMuted');
    if (mbox) {
      mbox.innerHTML = '';
      if (muted.size || blocked.size) {
        const lab = document.createElement('span'); lab.textContent = 'Muted / blocked';
        mbox.append(lab);
        for (const n of muted) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Unmute ' + n; b.onclick = () => toggleMute(n); mbox.append(b); }
        for (const n of blocked) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Unblock ' + n; b.onclick = () => toggleBlock(n); mbox.append(b); }
      }
    }
    list.scrollTop = list.scrollHeight;
  }
  function openChat() {
    buildChat(); chatOpen = true;
    const p = document.getElementById('chatPanel'); p.classList.add('on', 'pinned');
    renderChat();
    const input = document.getElementById('chatInput'); if (input && !document.pointerLockElement) input.focus();
  }
  function hideChat() {
    chatOpen = false;
    const p = document.getElementById('chatPanel'); if (p) p.classList.remove('on', 'pinned');
    if (typeof Net !== 'undefined' && Net.typing) Net.typing(false);
  }
  function sendChat() {
    const input = document.getElementById('chatInput'); if (!input) return;
    const text = input.value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120);
    input.value = '';
    clearTimeout(typingIdle);
    if (typeof Net !== 'undefined' && Net.typing) Net.typing(false);
    if (!text) return;
    if (typeof Net === 'undefined') { addMsg({ ch: 'local', name: heroTitle(), from: heroTitle(), text }); return; }
    const toId = document.getElementById('chatTo')?.value || '';
    const target = toId ? members().find(r => r.id === toId) : null;
    if (toId && !target) { say('That player is no longer in your party', 1.6); renderChat(); return; }
    if (target) {
      addMsg({ ch: 'direct', name: heroTitle() + ' → ' + target.name, from: heroTitle(), text });
      floatText(heroTitle() + ': ' + text, '#fff3d0');
      Net.chat?.(text, 'direct', target.id);
    } else {
      const ch = Net.state.links > 0 ? 'party' : 'local';
      const sendCh = chatTab === 'nearby' ? 'local' : ch;
      addMsg({ ch, name: heroTitle(), from: heroTitle(), text });
      floatText(heroTitle() + ': ' + text, '#fff3d0');
      Net.chat?.(text, sendCh);
    }
  }
  function quickChat(text) {
    if (!text) return;
    const linked = typeof Net !== 'undefined' && Net.state.links > 0;
    const ch = linked && chatTab !== 'nearby' ? 'party' : 'local';
    addMsg({ ch, name: heroTitle(), from: heroTitle(), text });
    floatText(heroTitle() + ': ' + text, '#fff3d0');
    Sound.talk?.();
    if (typeof Net !== 'undefined') {
      Net.chat?.(text, ch);
      if (Net.bubble) Net.bubble(text);
    }
  }
  function receiveChat(name, text, ch = 'party') {
    if (!text) return;
    const nm = String(name || 'Traveller').slice(0, 24);
    const kind = ch === 'local' || ch === 'direct' || ch === 'system' ? ch : 'party';
    if (kind !== 'system' && (isMuted(nm) || isBlocked(nm))) return;
    addMsg({ ch: kind, name: nm, from: nm, text: String(text).slice(0, 120) });
    Sound.talk?.();
  }
  function setTyping(names) {
    const el = document.getElementById('chatTyping'); if (!el) return;
    const list = (names || []).filter(Boolean).slice(0, 3);
    el.textContent = !list.length ? '' : list.length === 1 ? `${list[0]} is typing…` : `${list.slice(0, 2).join(', ')} are typing…`;
  }
  function system(text) { addMsg({ ch: 'system', name: 'Town crier', text: String(text).slice(0, 160) }); }

  /* ---------- emotes ---------- */
  let act = null;
  function emote(kind) {
    const e = EMOTES[kind]; if (!e) return;
    if (!running || Quests.talking || Cosmetics.openState || player.state === 'dead') return;
    act = { kind, t: 0 };
    Sound.talk?.();
    if (typeof Net !== 'undefined' && Net.state.links > 0) Net.greet(e[1]);
    floatText(heroTitle() + ' ' + e[0], '#ffe2a0');
  }
  function animateEmote(dt) {
    if (!act) return;
    act.t += dt;
    if (act.t > 1.4 || player.state !== 'idle' || Quests.talking || Cosmetics.openState) { act = null; return; }
    const m = player.model, k = act.t;
    if (act.kind === 'wave') {
      m.right.shoulder.rotation.z = -2.2 + Math.sin(k * 13) * 0.35;
      m.right.shoulder.rotation.x = -0.15;
      m.right.elbow.rotation.x = -0.25;
    } else if (act.kind === 'cheer') {
      const b = Math.abs(Math.sin(k * 8));
      m.right.shoulder.rotation.z = -2.5; m.left.shoulder.rotation.z = 2.5;
      m.right.shoulder.rotation.x = -0.35 - b * 0.25; m.left.shoulder.rotation.x = -0.35 - b * 0.25;
      m.right.elbow.rotation.x = -0.2; m.left.elbow.rotation.x = -0.2;
      m.hips.position.y = 0.9 + b * 0.14;
    } else if (act.kind === 'point') {
      m.right.shoulder.rotation.x = -1.55;
      m.right.shoulder.rotation.z = -0.1;
      m.right.elbow.rotation.x = -0.05;
    }
  }

  /* ---------- wealth and weekly boards ---------- */
  const RIVALS = [
    { name: 'Amin the caravan lord', title: 'Caravan Lord', wealth: 2380, race: 41.2, sold: 58, rival: true },
    { name: 'Layla of Acre', title: 'Silk Merchant', wealth: 1640, race: 37.6, sold: 46, rival: true },
    { name: 'Hanna of Jaffa', title: 'Spice Trader', wealth: 1120, race: 44.8, sold: 33, rival: true },
    { name: 'Sitt Maryam of Cairo', title: 'Master of Mules', wealth: 760, race: 49.3, sold: 24, rival: true },
  ];
  const bk = () => {
    try { const b = JSON.parse(localStorage.getItem(WB_KEY) || 'null'); if (b && b.week === weekKey()) { b.me ||= {}; return b; } } catch (e) { /* fresh week */ }
    return { week: weekKey(), me: {} };
  };
  function netWorth() {
    let n = Quests.state.silver || 0;
    n += Cosmetics.outfitValue();
    const c = cos();
    n += (c.houses?.length || 0) * 680 + (c.rare?.length || 0) * 110;
    try {
      if (typeof GOODS !== 'undefined') for (const k in GOODS) if (GOODS[k].slot === 'mount' && Quests.owns(k)) n += Math.round((GOODS[k].price || 0) * 0.6);
    } catch (e) { /* no mounts */ }
    try {
      if (typeof Homes !== 'undefined') for (const h of Homes.houses) {
        const home = Homes.mine(h.id);
        if (!home) continue;
        n += Math.round((home.paid || 0) * 0.7);
        for (const k of home.stable || []) n += Math.round((GOODS[k]?.price || 0) * 0.6);
      }
    } catch (e) { /* no homes */ }
    try { const cargo = Trade.cargo(); for (const k in cargo) n += (cargo[k]?.n || 0) * (Trade.WARES[k]?.base || 5); } catch (e) { /* no cargo */ }
    return Math.round(n);
  }
  function bestRace() {
    const r = stats().races || {}; let best = null;
    for (const [route, t] of Object.entries(r)) if (t && (!best || t < best.race)) best = { race: Math.round(t * 10) / 10, raceRoute: route };
    return best;
  }
  function saveMe(force) {
    const b = bk(), st = stats(), br = bestRace(), name = heroTitle();
    const now = Date.now();
    if (!force && b.me.t && now - b.me.t < 5000 && b.me.name === name) return;
    const prev = b.me.name === name ? b.me : {};
    b.me = { name, wealth: Math.max(netWorth(), 0), race: br?.race ?? prev.race ?? null, raceRoute: br?.raceRoute ?? prev.raceRoute ?? null,
      sold: st.sold || 0, title: (Quests.store.cos?.title || ''), t: now, isMe: true };
    try { localStorage.setItem(WB_KEY, JSON.stringify(b)); } catch (e) { /* private window */ }
  }
  function peers() { try { return (typeof Net !== 'undefined' && Net.stats) ? Net.stats() : []; } catch (e) { return []; } }
  function board() {
    saveMe(true);
    const b = bk(), me = b.me, all = [];
    if (me && me.name) all.push({ ...me, isMe: true });
    for (const p of peers()) if (p && p.name && p.name !== me?.name) all.push({ ...p, isMe: false });
    for (const r of RIVALS) all.push({ ...r, isMe: false });
    const rich = [...all].sort((a, b2) => (b2.wealth || 0) - (a.wealth || 0));
    const fastest = all.filter(p => p.race).map(p => ({ name: p.name, race: p.race, route: p.raceRoute || 'Town route', isMe: p.isMe })).sort((a, b2) => a.race - b2.race);
    const sellers = [...all].sort((a, b2) => (b2.sold || 0) - (a.sold || 0));
    return { rich, fastest, sellers, week: b.week, me };
  }
  function openBoard() {
    if (creating || Cosmetics.openState) return;
    if (Quests.talking) Quests.close();
    Quests.show('Wealth & weekly boards', '', [['Close']]);
    $('talk').classList.add('pack', 'board');
    drawBoard();
  }
  function drawBoard() {
    const body = $('talkBody'); body.replaceChildren();
    const d = board(), wrap = document.createElement('div');
    const rank = d.rich.findIndex(p => p.isMe) + 1;
    const row = (p, i, col) => `<li class="${p.isMe ? 'me' : ''}"><span class="rk">${i + 1}</span><b>${esc(p.name)}</b>${p.title ? `<em>${esc(p.title)}</em>` : ''}<span class="val">${col(p)}</span></li>`;
    wrap.innerHTML = `<div class="coinline">Your purse: <b>${Quests.state.silver} silver</b> · Your worth (purse, clothes, mounts, houses, rare goods, cargo): <b>${netWorth()} silver</b> · Weekly rank: <b>${rank ? '#' + rank : '—'}</b></div>
      <div class="wbGrid">
        <div><div class="wbHead"><b>Richest players</b><span>${d.week}</span></div><ul class="wb">${d.rich.slice(0, 8).map((p, i) => row(p, i, x => (x.wealth || 0) + ' silver')).join('')}</ul></div>
        <div><div class="wbHead"><b>Fastest route</b><span>best race time</span></div><ul class="wb">${d.fastest.length ? d.fastest.slice(0, 8).map((p, i) => `<li class="${p.isMe ? 'me' : ''}"><span class="rk">${i + 1}</span><b>${esc(p.name)}</b><em>${esc(p.route)}</em><span class="val">${p.race.toFixed(1)}s</span></li>`).join('') : '<li>No race times yet. Take a race job (J) or the festival camel race.</li>'}</ul>
        <div class="wbHead" style="margin-top:10px"><b>Most goods sold</b><span>this week</span></div><ul class="wb">${d.sellers.slice(0, 8).map((p, i) => `<li class="${p.isMe ? 'me' : ''}"><span class="rk">${i + 1}</span><b>${esc(p.name)}</b><span class="val">${p.sold || 0} wares</span></li>`).join('')}</ul></div>
      </div>
      <p class="wbNote">Solo players climb the same boards beside four famous merchants of the week. Sign in (Friends, O) and play together to see real friends on the same lists. Boards reset every Monday.</p>`;
    body.append(wrap);
  }
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  /* ---------- shared camp ---------- */
  let camp = null, campSpots = [], campBanner = null, campFire = null;
  function buildCamp() {
    if (campSpots.length) return;
    // pick a clear spot a short walk from the Jerusalem start, near the road
    const p = player.model.root.position;
    let best = null;
    for (let i = 0; i < 160 && !best; i++) {
      const a = i * 0.7, d = 38 + (i % 22) * 3;
      const x = START[0] + Math.sin(a) * d, z = START[1] + Math.cos(a) * d;
      if (Terrain.wet(x, z) || fromRoad(x, z) > 26) continue;
      let clear = true;
      for (const [ox, oz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) if (insideSolid(new THREE.Vector3(x + ox, height(x + ox, z + oz) + 0.7, z + oz), 1.2)) { clear = false; break; }
      if (clear) best = [x, z];
    }
    const [x, z] = best || [START[0] - 30, START[1] + 24];
    const y = height(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    // two tents
    for (const [ox, oz, col, rot] of [[-3.6, 1.2, 0xe6d7b4, 0.4], [3.8, -1.4, 0x1f3f75, -0.3]]) {
      const t = new THREE.Group(); t.position.set(ox, 0, oz); t.rotation.y = rot; g.add(t);
      mesh(cyl(2.5, 2.5, 1.9, 4, 1), col, t, 0, 0.95, 0, { map: 'cloth' }).rotation.y = Math.PI / 4;
      mesh(cyl(1.9, 0.1, 2.4, 12, 1), 0x7a5030, t, 0, 1.95, 0, { map: 'cloth' });
      mesh(cyl(0.06, 0.06, 3.4, 6), 0x5a3a1c, t, 0, 1.7, 0, { map: 'wood' });
      mesh(box(0.9, 1.3, 0.08), 0x3a2412, t, 0, 0.65, 1.35, { map: 'wood' });
    }
    // wagon with a canvas hoop
    const w = new THREE.Group(); w.position.set(0.2, 0, -4.4); w.rotation.y = 0.5; g.add(w);
    mesh(box(2.6, 0.5, 1.3), 0x7a5030, w, 0, 0.7, 0, { map: 'wood' });
    mesh(cyl(0.95, 0.95, 1.5, 14, 1, false, 0, Math.PI), 0xe9dcc0, w, 0, 0.95, -0.05, { map: 'cloth' }).rotation.z = 0.6;
    for (const sx of [-0.8, 0.8]) for (const sz of [-0.68, 0.68]) mesh(cyl(0.42, 0.42, 0.12, 14), 0x4a3018, w, sx, 0.42, sz, { map: 'wood' }).rotation.x = Math.PI / 2;
    // fire ring and logs
    const fire = new THREE.Group(); fire.position.set(0, 0, 0.4); g.add(fire);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; mesh(ball(0.16, 8), 0x6a6258, fire, Math.sin(a) * 0.7, 0.1, Math.cos(a) * 0.7); }
    for (let i = 0; i < 3; i++) mesh(cyl(0.06, 0.07, 0.9, 7), 0x3a2414, fire, Math.sin(i * 2.1) * 0.18, 0.18, Math.cos(i * 2.1) * 0.18, { map: 'wood' }).rotation.z = 1.2;
    const fl = mesh(new THREE.ConeGeometry(0.28, 0.75, 8), 0xff9a30, fire, 0, 0.55, 0, { glow: 0xff6a20 }); campFire = fl;
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; mesh(cyl(0.34, 0.3, 0.34, 10), 0x8a6a44, fire, Math.sin(a) * 2.1, 0.17, Math.cos(a) * 2.1, { map: 'wood' }); }
    // rug and chest
    mesh(box(3.4, 0.03, 2.3), 0x8a2a22, g, 0, 0.03, 2.4, { map: 'cloth' });
    mesh(box(2.8, 0.035, 1.8), 0x1f3f75, g, 0, 0.04, 2.4, { map: 'cloth' });
    mesh(box(1.1, 0.55, 0.6), 0x6a4424, g, 2.4, 0.3, 2.6, { map: 'wood' });
    mesh(box(1.14, 0.1, 0.64), 0xd9b35c, g, 2.4, 0.55, 2.6, STEEL);
    // banner pole in the middle of camp
    const bp = new THREE.Group(); bp.position.set(-2, 0, -1); g.add(bp);
    mesh(cyl(0.06, 0.08, 5.6, 8), 0x5a3a1c, bp, 0, 2.8, 0, { map: 'wood' });
    mesh(ball(0.15, 12), 0xffd76a, bp, 0, 5.68, 0, STEEL);
    campBanner = bp;
    const lamp = new THREE.PointLight(0xffa850, 1.2, 22, 1.6); lamp.position.set(0, 1.3, 0.4); fire.add(lamp);
    campSpots.push({ x, z, g, lamp, r: 4.6 });
    spotSources.push(() => campSpots.map(c => ({ x: c.x, z: c.z, r: c.r, label: 'F: shared caravan camp', act: openCamp })));
  }
  function dressCampBanner() {
    if (!campBanner) return;
    const prev = campBanner.userData.flags || [];
    for (const f of prev) campBanner.remove(f);
    const it = Cosmetics.catalog.find(i => i.id === (Quests.store.cos?.equip?.banner)), col = it?.color ?? 0xd8c39a, trim = it?.trim ?? 0xd9b35c;
    const flags = [];
    const trimM = mesh(box(0.05, 0.3, 2.2), trim, campBanner, 0.05, 5.05, 1.1, { map: 'cloth' });
    const cloth = mesh(box(0.06, 1.75, 2.05), col, campBanner, 0.05, 4.0, 1.05, { map: 'cloth' });
    flags.push(trimM, cloth);
    campBanner.userData.flags = flags;
  }
  function openCamp() {
    if (creating || Cosmetics.openState) return;
    if (Quests.talking) Quests.close();
    buildCamp(); dressCampBanner();
    if (!campSpots.length) return;
    Quests.show('The shared caravan camp', 'A fire, tents, a wagon and your banner. Friends in your party meet here, store goods in the chest and show off what they ride and wear.', [['Close']]);
    $('talk').classList.add('pack', 'camp');
    drawCamp();
  }
  function drawCamp() {
    const body = $('talkBody'); body.replaceChildren();
    const c = cos(), st = c.stash, cargo = (() => { try { return Trade.cargo(); } catch (e) { return {}; } })();
    const wrap = document.createElement('div');
    const items = Object.entries(cargo).filter(([, v]) => v && v.n > 0);
    const stored = Object.entries(st).filter(([, n]) => n > 0);
    wrap.innerHTML = `<div class="coinline">Purse: <b>${Quests.state.silver} silver</b> · Worth: <b>${netWorth()} silver</b>${c.title ? ` · Title: <b>${esc(c.title)}</b>` : ''}</div>
      <p class="tradeNote" style="margin-bottom:8px">The camp chest is shared with your party. Store goods here to free your camel, or take them back when the road is safe.</p>
      <div class="campSec">In your camel and packs</div>`;
    if (!items.length) wrap.insertAdjacentHTML('beforeend', '<div class="campRow"><em>No goods carried. Buy wares at a market, then store them here.</em></div>');
    for (const [k, v] of items) {
      const r = document.createElement('div'); r.className = 'campRow';
      r.innerHTML = `<b>${esc(Trade.WARES[k]?.name || k)} × ${v.n}</b>`;
      const b1 = document.createElement('button'); b1.type = 'button'; b1.textContent = 'Store 1'; b1.onclick = () => campMove(k, 1, true);
      const b2 = document.createElement('button'); b2.type = 'button'; b2.textContent = 'Store all'; b2.onclick = () => campMove(k, v.n, true);
      r.append(b1, b2); wrap.append(r);
    }
    wrap.insertAdjacentHTML('beforeend', '<div class="campSec">In the camp chest</div>');
    if (!stored.length) wrap.insertAdjacentHTML('beforeend', '<div class="campRow"><em>The chest is empty.</em></div>');
    for (const [k, n] of stored) {
      const r = document.createElement('div'); r.className = 'campRow';
      r.innerHTML = `<b>${esc(Trade.WARES[k]?.name || k)} × ${n}</b>`;
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Take 1'; b.onclick = () => campMove(k, 1, false);
      r.append(b); wrap.append(r);
    }
    const acts = document.createElement('div'); acts.className = 'riskRow'; acts.style.marginTop = '10px';
    const btn = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.onclick = fn; acts.append(b); };
    btn('Rest by the fire', 'safe', () => { player.hp = player.maxHp; player.stam = 100; say('You rest by the camp fire', 2); Sound.accept?.(); });
    btn('Open wardrobe', 'bold', () => { Quests.close(); Cosmetics.open('collection'); });
    btn('Wealth & boards', 'reckless', () => { Quests.close(); openBoard(); });
    wrap.append(acts);
    body.append(wrap);
  }
  function campMove(k, n, toStash) {
    const c = cos(), w = Trade.WARES[k]; if (!w || n <= 0) return;
    const cargo = Trade.cargo();
    if (toStash) {
      if (!cargo[k] || cargo[k].n <= 0) return;
      const take = Math.min(n, cargo[k].n);
      const unit = (cargo[k].paid || 0) / cargo[k].n;
      cargo[k].n -= take; cargo[k].paid = Math.max(0, (cargo[k].paid || 0) - unit * take);
      if (cargo[k].n <= 0) delete cargo[k];
      c.stash[k] = (c.stash[k] || 0) + take;
      floatText?.(`Stored ${w.name} × ${take}`, '#ffe2a0');
    } else {
      if ((c.stash[k] || 0) <= 0) return;
      const take = Math.min(n, c.stash[k]);
      c.stash[k] -= take; if (c.stash[k] <= 0) delete c.stash[k];
      cargo[k] ||= { n: 0, paid: 0 }; cargo[k].n += take;
      floatText?.(`Took ${w.name} × ${take}`, '#ffe2a0');
    }
    Quests.save();
    Sound.rustle?.();
    if (typeof Net !== 'undefined') Net.campOp(k, n, toStash);
    drawCamp();
  }
  function applyCampOp(msg) {
    const c = cos(), k = msg.k, n = Math.max(1, Math.min(99, Math.round(+msg.n || 1)));
    if (!Trade.WARES[k]) return;
    if (msg.to) c.stash[k] = Math.min(999, (c.stash[k] || 0) + n);
    else { c.stash[k] = Math.max(0, (c.stash[k] || 0) - n); if (!c.stash[k]) delete c.stash[k]; }
    Quests.save();
    if ($('talk').style.display === 'block' && $('talk').classList.contains('camp')) drawCamp();
  }
  function markCamp() {
    buildCamp(); const s = campSpots[0]; if (!s) return;
    try { Quests.store.waypoints ||= []; GPS.add(s.x, s.z, 'Shared camp'); say('Camp marked on your map', 1.8); } catch (e) { /* ok */ }
  }

  /* ---------- every frame ---------- */
  let statsClock = 0, saveClock = 0, titleClock = 0, lastTitle = '', lastGuards = 0;
  function update(dt) {
    animateEmote(dt);
    if (!running) return;
    // share your wealth and title with the party
    if ((statsClock += dt) > 2.2) {
      statsClock = 0;
      const br = bestRace(), c = cos();
      if (typeof Net !== 'undefined' && Net.sendStats) Net.sendStats({ name: heroTitle(), wealth: netWorth(), race: br?.race ?? null, raceRoute: br?.raceRoute ?? '', sold: stats().sold || 0, title: c.title || '' });
    }
    if ((saveClock += dt) > 4) { saveClock = 0; saveMe(true); }
    const nowTitle = cos().title || '';
    const nowGuards = Cosmetics.guards ? Cosmetics.guards() : 0;
    if ((nowTitle !== lastTitle || nowGuards !== lastGuards) && (titleClock += dt) > 0.25) { lastTitle = nowTitle; lastGuards = nowGuards; titleClock = 0; saveMe(true); }
    // camp fire flicker and night warmth
    for (const s of campSpots) {
      const near = Math.hypot(player.model.root.position.x - s.x, player.model.root.position.z - s.z) < 260;
      s.g.visible = near;
      if (near && campFire) { campFire.scale.y = 0.85 + Math.sin(performance.now() / 110) * 0.16; s.lamp.intensity = 0.5 + 1.1 * Math.max(0.25, evening()); }
    }
    void titleClock;
  }
  function evening() { const h = Daylight.hour; if (h < 5.6 || h > 18.6) return 1; if (h < 6.6) return 6.6 - h; if (h > 17.6) return h - 17.6; return 0; }
  function draw() { }

  addEventListener('game-loaded', () => {
    buildChat(); buildCamp(); dressCampBanner();
    // the weekly banner and board are refreshed on load
    saveMe(true);
    addEventListener('keydown', e => {
      if (creating || e.target.tagName === 'INPUT') return;
      if (e.code === 'Enter' && running && !chatOpen && !Quests.talking && !Cosmetics.openState && !mapOpen && $('invite').style.display !== 'block' && $('online').style.display !== 'block') {
        e.preventDefault(); openChat(); return;
      }
      if (e.code === 'Escape' && chatOpen) { hideChat(); return; }
      if (e.repeat || !running || Quests.talking || Cosmetics.openState || mapOpen) return;
      if (e.code === 'Digit5') emote('wave');
      else if (e.code === 'Digit6') emote('cheer');
      else if (e.code === 'Digit7') emote('point');
    });
    document.getElementById('chatPanel')?.addEventListener('keydown', e => { if (e.code === 'Escape') { hideChat(); $('chatInput')?.blur(); } });
    // chat message for the local town crier when you first arrive
    const wb = document.getElementById('weeklyBtn');
    if (wb) wb.onclick = () => { wb.blur(); if (running && !Quests.talking) openBoard(); };
  });

  return {
    update, draw, emote, receiveChat, system, openChat, hideChat, openBoard, drawBoard, board, netWorth, saveMe, setTyping, isMuted, isBlocked, toggleMute, toggleBlock, quickChat,
    openCamp, drawCamp, campMove, applyCampOp, markCamp, campOp(k, n, toStash) { if (typeof Net !== 'undefined') Net.campOp(k, n, toStash); },
    get chatOpen() { return chatOpen; }, get chatTab() { return chatTab; }, setChatTab: t => { chatTab = t; renderChat(); }, get msgs() { return msgs; },
    get camp() { buildCamp(); return campSpots[0] ? { x: campSpots[0].x, z: campSpots[0].z } : null; }, get emoteState() { return act; },
    get netWorthNow() { return netWorth(); }, get week() { return weekKey(); },
  };
})();
