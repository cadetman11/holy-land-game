'use strict';
/* Remember where the player was: map position, place and town, whether mounted or in a town.
   The place is saved in this computer's own storage, so it lasts through reloads and launcher restarts.
   Guests in another player's party keep the party's spawn rules: only a solo player or a party leader
   is put back at the saved spot. */
const Location = (() => {
  const KEY = 'holy-land-location';
  let started = false, lastGood = null;

  const valid = s => !!(s && s.v === 1 && Number.isFinite(s.x) && Number.isFinite(s.z));
  // the progress store also carries a copy of the spot, so it follows the player to another device (phone, desktop)
  const questLoc = () => {
    try { const s = typeof Quests !== 'undefined' && Quests.store ? Quests.store.loc : null; return valid(s) ? s : null; } catch { return null; }
  };
  const read = () => {
    let s = null, q = questLoc();
    try { const h = JSON.parse(localStorage.getItem(KEY)); if (valid(h)) s = h; } catch { /* private window */ }
    if (q && (!s || (q.at || 0) > (s.at || 0))) return q;
    return s;
  };
  const write = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } };
  const saveQuests = () => { try { if (typeof Boats !== 'undefined' && Boats.keepShip) Boats.keepShip(); } catch { /* private window */ } };

  function placeAt(x, z) {
    let best = null, bd = 1;
    for (const l of LANDMARKS) {
      const d = Math.hypot(x - l.at[0], z - l.at[1]) / l.r;
      if (d < bd) { bd = d; best = l; }
    }
    return best ? best.name : '';
  }
  function townAt(x, z) {
    let best = null, bd = Infinity;
    for (const t of TOWNS) {
      const d = Math.hypot(x - t.x, z - t.z);
      if (d < bd) { bd = d; best = t; }
    }
    if (!best) return { name: '', inTown: false };
    return { name: best.name, inTown: bd <= (best.r || 40) + 10 };
  }

  /** Save the present spot and state: on foot outdoors, or aboard your own ship in open water.
      Also keeps money, cargo, ship, crew and active jobs (all in the quests store) at the same moment.
      Inside a house or on a friend's ship the last saved spot is kept. */
  function save() {
    if (!started || typeof player === 'undefined' || !player || !player.model) return null;
    if (typeof creating !== 'undefined' && creating) return null;
    if (typeof Homes !== 'undefined' && Homes.inside) return null;
    if (typeof Boats !== 'undefined' && Boats.boarding) return null;
    if (player.state === 'dead') return null;
    // aboard your own ship: save the exact spot at sea, where you stand on deck, the helm and the cabin
    const sea = (typeof Boats !== 'undefined' && Boats.seaState) ? Boats.seaState() : null;
    if (typeof Boats !== 'undefined' && Boats.aboard && !sea) return null;
    if (sea) {
      const s = { v: 1, x: sea.x, z: sea.z, yaw: sea.yaw, place: '', town: '', inTown: false, mounted: false, camel: false, sea, at: Date.now() };
      lastGood = s;
      write(s);
      try { if (typeof Quests !== 'undefined' && Quests.store) Quests.store.loc = s; } catch { /* private window */ }
      saveQuests();   // also write the ship's exact spot, money, cargo, jobs and this sea spot together
      return s;
    }
    const p = player.model.root.position;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
    if (p.x < BOUNDS.x0 || p.x > BOUNDS.x1 || p.z < BOUNDS.z0 || p.z > BOUNDS.z1) return null;
    const town = townAt(p.x, p.z);
    const s = {
      v: 1, x: +p.x.toFixed(3), z: +p.z.toFixed(3),
      yaw: +(((typeof yaw === 'number') ? yaw : player.model.root.rotation.y) || 0).toFixed(4),
      place: placeAt(p.x, p.z), town: town.name, inTown: town.inTown,
      mounted: !!(typeof Shop !== 'undefined' && Shop.mounted),
      camel: !!(typeof Shop !== 'undefined' && Shop.mounted && Shop.camel),
      at: Date.now(),
    };
    lastGood = s;
    write(s);
    // on foot the sea spot is past; clear it from the shared progress store too
    try { if (typeof Quests !== 'undefined' && Quests.store && Quests.store.loc) { delete Quests.store.loc; saveQuests(); } } catch { /* private window */ }
    return s;
  }

  function clearAt(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (x < BOUNDS.x0 + 2 || x > BOUNDS.x1 - 2 || z < BOUNDS.z0 + 2 || z > BOUNDS.z1 - 2) return false;
    if (Terrain.wet(x, z)) return false;
    if (inHouse(x, z, 0.45)) return false;
    return !insideSolid(new THREE.Vector3(x, height(x, z) + 1.0, z), 0.35);
  }

  /** Put the solo player or party leader back at the saved spot: mid voyage on their ship if that is where they were, otherwise on foot.
      Guests keep the host's spawn rules. */
  function restore() {
    if (typeof Net !== 'undefined' && Net.guest) return false;
    const s = read() || lastGood;
    if (!s) return false;
    // saved in the middle of a voyage: put the ship back at her exact spot with you aboard where you stood
    if (s.sea && typeof Boats !== 'undefined' && Boats.restoreSea && Boats.restoreSea(s.sea)) {
      const kept = { ...s, sea: Boats.seaState() || s.sea, at: Date.now() };
      lastGood = kept;
      write(kept);
      try { if (typeof Quests !== 'undefined' && Quests.store) { Quests.store.loc = kept; saveQuests(); } } catch { /* private window */ }
      placeNow = null;
      placeTimer = 5;
      say(s.sea.cabin ? 'Below deck at sea' : (s.sea.atHelm ? 'Back at the helm' : 'Back on deck at sea'), 2);
      return true;
    }
    let x = s.x, z = s.z, ok = clearAt(x, z);
    if (!ok) {   // the ground may have changed a little since the spot was saved: look close by
      search: for (let r = 0.8; r <= 12; r += 0.8) for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, px = s.x + Math.sin(a) * r, pz = s.z + Math.cos(a) * r;
        if (clearAt(px, pz)) { x = px; z = pz; ok = true; break search; }
      }
    }
    if (!ok) return false;
    const p = player.model.root.position;
    p.set(x, height(x, z), z);
    const facing = Number.isFinite(s.yaw) ? s.yaw : player.model.root.rotation.y;
    player.model.root.rotation.y = facing;
    yaw = facing;
    player.heading = null;
    // the horse is put beside the restored spot, then the rider is seated again if they were riding
    if (typeof Shop !== 'undefined' && Shop.reset) Shop.reset();
    if (s.mounted && Shop.hasMount && !Shop.mounted) {
      let tries = 0;
      const seat = () => {
        if (Shop.mounted || Net.guest) return;
        if (running && !duel && !Homes.inside && !Boats.aboard && !(typeof Quests !== 'undefined' && Quests.talking) && player.state !== 'dead') {
          if (Shop.horse.root.position.distanceTo(p) > 3.1) Shop.reset();
          Shop.toggle();
          if (Shop.mounted) return;
        }
        // wait while a welcome or first-job window is open, but do not follow the player once they walk away
        if (++tries < 480 && p.distanceTo(player.model.root.position) < 12) setTimeout(seat, 250);
      };
      seat();
    }
    camPos.copy(p).add(new THREE.Vector3(-Math.sin(facing) * 5.6, 3.4, -Math.cos(facing) * 5.6));
    camLook.copy(p).setY(p.y + 1.5);
    placeNow = null;
    placeTimer = 5;
    say(s.place || s.town || 'Jerusalem', 2);
    // keep the exact spot, in case the search moved it clear of a wall; keep the saved riding state too,
    // because a mount restored after a welcome window may not be seated yet
    const kept = { ...s, x: +x.toFixed(3), z: +z.toFixed(3), yaw: +facing.toFixed(4), place: placeAt(x, z), at: Date.now() };
    lastGood = kept;
    write(kept);
    try { if (typeof Quests !== 'undefined' && Quests.store && Quests.store.loc) { delete Quests.store.loc; saveQuests(); } } catch { /* private window */ }
    return true;
  }

  // Start wrapping: game.js has already set its own startGame, and the menu buttons call it by name.
  const baseStart = startGame;
  startGame = function (...args) {
    const result = baseStart.apply(this, args);
    started = true;
    restore();
    return result;
  };
  // entering a house saves the doorway spot first; leaving saves the new outdoor spot
  if (typeof Homes !== 'undefined' && Homes.enter && Homes.leave) {
    const enter = Homes.enter, leave = Homes.leave;
    Homes.enter = function (...args) { save(); return enter.apply(this, args); };
    Homes.leave = function (...args) { const r = leave.apply(this, args); save(); return r; };
  }
  let leaving = false;
  // beforeunload runs before festival.js's pagehide handler dismounts the horse, so the riding state is kept.
  // Later hide/unload events must not overwrite it with that forced dismount.
  addEventListener('beforeunload', () => { if (started) save(); leaving = true; });
  // pagehide also fires on phones and when an app is closed without a beforeunload event
  addEventListener('pagehide', () => { if (started && !leaving) save(); leaving = true; });
  addEventListener('pageshow', () => { leaving = false; });
  document.addEventListener('freeze', () => { if (started) save(); });   // phone app sent to the background
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (started && !leaving) save(); }
    else leaving = false;
  });
  setInterval(() => { if (started && running && !creating && !leaving && (!mapOpen || (typeof Boats !== 'undefined' && Boats.aboard && !Boats.ride))) save(); }, 1000);

  return { save, restore, read, clear() { try { localStorage.removeItem(KEY); } catch { /* private window */ } try { if (typeof Quests !== 'undefined' && Quests.store) { delete Quests.store.loc; saveQuests(); } } catch { /* private window */ } lastGood = null; }, get last() { return lastGood; } };
})();
