'use strict';
/* Caravan Games accounts: the same name and password as the Play Chip Casino, which keeps them.
   Signing in is optional. When signed in, your character and quests follow you to any computer. */
const Studio = (() => {
  const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname) || location.hostname.endsWith('.localhost');
  const STUDIO = LOCAL ? 'http://127.0.0.1:8797' : 'https://casino-game-x5ud.onrender.com';
  const ACCOUNT = 'railmaps-account';   // { name, key, synced, owner }
  const el = id => document.getElementById(id);
  const read = () => { try { return JSON.parse(localStorage.getItem(ACCOUNT)) || {}; } catch { return {}; } };
  const write = a => localStorage.setItem(ACCOUNT, JSON.stringify(a));
  let session = null, busy = false;

  const progress = () => ({ character: localStorage.getItem(SAVE_KEY), quests: localStorage.getItem(QUEST_KEY) });
  const text = p => JSON.stringify([p?.character ?? null, p?.quests ?? null]);
  function apply(p) {
    for (const [key, value] of [[SAVE_KEY, p?.character], [QUEST_KEY, p?.quests]])
      if (typeof value === 'string') localStorage.setItem(key, value); else localStorage.removeItem(key);
  }

  async function post(path, body, extra = {}) {
    const res = await fetch(STUDIO + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...extra });
    return { status: res.status, ok: res.ok, data: await res.json().catch(() => ({})) };
  }
  function show(note = '') {
    const a = read();
    el('accForm').style.display = session ? 'none' : '';
    el('accIn').style.display = session ? '' : 'none';
    el('accName').textContent = a.name || '';
    el('accNote').textContent = note;
    if (!session && a.name && !el('accUser').value) el('accUser').value = a.name;
  }

  function nameKnight() {
    const name = accountName();
    if (!name) return;
    choice.name = name;
    if (localStorage.getItem(SAVE_KEY)) localStorage.setItem(SAVE_KEY, JSON.stringify(choice));
    el('youName').textContent = name;
    if (creating) { el('name').value = name; el('name').readOnly = true; }
  }

  async function signIn(name, password, newPassword) {
    if (busy) return;
    busy = true;
    const was = read(), same = (was.name || '').toLowerCase() === name.trim().toLowerCase();
    show('Signing in. The first time can take a minute.');
    try {
      const { ok, data } = await post('/api/studio/signin', { name, password, newPassword, key: same ? was.key : '' });
      if (!ok) {
        show(data.error || 'Could not sign in.');
        // an account that still has a PIN from before passwords chooses one now
        if (data.upgrade) { el('accNew').hidden = false; el('accNew').focus(); }
        return;
      }
      session = data.session;
      el('accPass').value = el('accNew').value = '';
      el('accNew').hidden = true;
      const a = { name: data.name, key: data.key || was.key, owner: data.name, synced: was.synced };
      const server = data.saves?.jerusalem, here = progress();
      // Unsent progress from this computer wins if the account has not changed since it was last saved.
      const unsent = was.owner === data.name && server && text(server) === was.synced && text(here) !== was.synced;
      const guest = !was.owner && !server;   // progress made before having an account goes into the new one
      const keep = unsent || guest || (was.owner === data.name && !server);
      let reload = false;
      if (!keep && text(server) !== text(here)) { apply(server); reload = true; }
      a.synced = keep ? (server ? text(server) : null) : text(progress());
      write(a);
      if (reload) { session = null; return location.reload(); }
      nameKnight();
      show(data.kept || LOCAL ? '' : 'The server is not keeping accounts permanently yet.');
      await save();
    } catch {
      show('The account server is not answering. You can still play; try again in a minute.');
    } finally { busy = false; }
  }

  async function save(leaving) {
    if (!session) return false;
    const a = read(), now = progress();
    if (text(now) === a.synced) return true;
    try {
      const { ok, status } = await post('/api/studio/save', { session, game: 'jerusalem', data: now }, leaving ? { keepalive: true } : {});
      if (status === 401) { session = null; show('Please sign in again.'); }
      if (!ok) return false;
      write({ ...read(), synced: text(now) });
      return true;
    } catch { return false; }
  }

  async function signOut() {
    if (!(await save())) return show('Your progress could not be saved, so you are still signed in. Try again.');
    session = null;   // or leaving the page would save the cleared game over the account
    localStorage.removeItem(ACCOUNT);
    apply(null);
    location.reload();
  }

  // playing together: who is online, friends and invitations
  async function call(body) {
    if (!session) return null;
    try {
      const reply = await post('/api/studio/play', { session, game: 'jerusalem', ...body });
      if (reply.status === 401) { session = null; signIn(read().name, ''); return null; }   // the server restarted
      return reply;
    } catch { return null; }
  }

  el('accForm').addEventListener('submit', e => { e.preventDefault(); signIn(el('accUser').value, el('accPass').value, el('accNew').value); });
  el('accOut').onclick = signOut;
  for (const id of ['accUser', 'accPass', 'accNew']) el(id).addEventListener('keydown', e => e.stopPropagation());   // typing is not playing
  setInterval(save, 5000);
  addEventListener('pagehide', () => save(true));
  show();
  const a = read();
  if (a.name && a.key) signIn(a.name, '');
  return { call, get signedIn() { return !!session; } };
})();
