'use strict';
/* Towns visited: every real town and city the player has entered, with a count out of all of them.
   The list lives in the same per-player save as the rest of the journey (Quests.store.stats.visited),
   so it stays after closing the game and follows a signed-in player to another computer.
   The 21 small shrines, castles and villages in TOWNS are sights, not towns, and are not counted. */
const Visited = (() => {
  // Jerusalem is built apart from TOWNS. Its walls and streets fill this box (the same one routines.js uses).
  const JERUSALEM = { name: 'Jerusalem', x: -45, z: -55, box: [-176, -192, 92, 102] };
  const CITIES = [JERUSALEM, ...TOWNS.filter(t => !t.small && t.name && t.r >= 20 && t.name !== 'Jerusalem')];
  const BY_NAME = new Map(CITIES.map(t => [t.name, t]));
  const SLACK = 15;   // the visit mark and the wardrobe unlocks use the town edge plus 15 paces
  let version = 0;

  const saved = () => {
    const st = Quests.store.stats ||= {};
    if (!Array.isArray(st.visited)) st.visited = [];
    return st.visited;
  };
  const inside = (t, x, z) => t.box
    ? x > t.box[0] - SLACK && x < t.box[2] + SLACK && z > t.box[1] - SLACK && z < t.box[3] + SLACK
    : Math.hypot(x - t.x, z - t.z) < t.r + SLACK;

  function update() {
    if (typeof player === 'undefined' || !player.model || !player.model.root) return;
    const p = player.model.root.position, list = saved();
    for (const t of CITIES) {
      if (list.includes(t.name) || !inside(t, p.x, p.z)) continue;
      list.push(t.name); version++;
      Quests.save();
      floatText?.(`Visited ${t.name}`, '#ffe2a0');
      if (t.name === 'Baghdad' || t.name === 'Petra' || t.name === 'Damascus') Sound.accept?.();
    }
  }
  const has = name => BY_NAME.has(name) && saved().includes(name);
  const towns = () => {   // the towns the player has entered, in the order they entered them
    const out = [], seen = new Set();
    for (const name of saved()) {
      const t = BY_NAME.get(name);
      if (t && !seen.has(name)) { seen.add(name); out.push(t); }
    }
    return out;
  };
  return {
    update, towns, has, visited: has,
    count: () => towns().length,
    get total() { return CITIES.length; },
    get version() { return version; },
    all: () => CITIES.slice(),
  };
})();
