'use strict';
/* Life in the wider Kingdom: townsfolk, travellers and caravans on the high roads, bandit camps in the wild,
   and errands from people of all three faiths far from Jerusalem. */
Object.assign(PEOPLE, (() => {
  const at = (site, dx = 6, dz = 5) => [SITES[site][0] + dx, SITES[site][1] + dz];
  const who = (name, place, face, role, faith) => ({ name, at: place, face, role, faith });
  return {
    pietro: who('Pietro the sea captain', at('jaffa'), -Math.PI / 2, 'merchant', 'christian'),
    rivka:  who('Rivka the dyer', at('hebron'), 0, 'woman', 'jewish'),
    salim:  who('Salim the shepherd', at('hebron', -6, -5), Math.PI, 'townsman', 'muslim'),
    khalid: who('Umm Khalid the soapmaker', at('nablus'), 0, 'woman', 'muslim'),
    marie:  who('Sister Marie', at('nazareth'), 0, 'scholar', 'christian'),
    shlomo: who('Shlomo the fisherman', at('tiberias', 6, 6), Math.PI / 2, 'townsman', 'jewish'),
    yehuda: who('Yehuda the glassmaker', at('acre'), 0, 'merchant', 'jewish'),
    hasan:  who('Hasan the salt merchant', at('gaza'), 0, 'merchant', 'muslim'),
    walter: who('Sir Walter the castellan', [SITES.kerak[0] + 2, SITES.kerak[1] + 11], 0, 'templar', 'christian'),
    layla:  who('Layla of the wells', [SITES.beersheba[0] + 3, SITES.beersheba[1] + 6], 0, 'woman', 'muslim'),
  };
})());
for (const id of ['pietro', 'rivka', 'salim', 'khalid', 'marie', 'shlomo', 'yehuda', 'hasan', 'walter', 'layla']) {
  const w = PEOPLE[id];
  w.body = folkAt(...w.at, w.face, w.role, w.faith);
}

QUESTS.push(
  { id: 'cargo', from: 'pietro', title: 'Cargo on the shore', pay: 60,
    offer: 'A wave took three bales off my boat and laid them along the sand. Bring them in before the tide wants them back.',
    stages: [
      { take: [[-2133, -1420], [-2110, -1450], [-2100, -1380]], kind: 'sack', goal: 'Gather the bales on the shore at Jaffa', say: 'You hauled up a wet bale.' },
      { talk: 'pietro', goal: 'Return to Pietro at Jaffa', say: 'Salt-stained, but cloth is cloth. Here is your share.' },
    ] },
  { id: 'glass', from: 'yehuda', title: 'Glass for a captain', pay: 120,
    offer: 'A captain at Jaffa waits for a crate of my glass, and the coast road is long. You have the look of someone who does not drop things.',
    stages: [
      { talk: 'pietro', goal: 'Carry the glass down the coast road to Pietro at Jaffa', say: 'From Yehuda? Not a crack in it. Take him word that it is paid.' },
      { talk: 'yehuda', goal: 'Return to Yehuda at Acre', say: 'Paid and whole. A rare thing on that road.' },
    ] },
  { id: 'dye', from: 'rivka', title: 'Madder on the hill', pay: 60,
    offer: 'My vats want red. Madder grows on the slope east of the town; bring me four roots.',
    stages: [
      { take: [[-480, 1100], [-450, 1140], [-500, 1180], [-440, 1200]], kind: 'herb', goal: 'Dig madder on the hill east of Hebron', say: 'You dug up a root.' },
      { talk: 'rivka', goal: 'Bring the madder to Rivka', say: 'Good deep colour in these. Thank you.' },
    ] },
  { id: 'strays', from: 'salim', title: 'The flock at dusk', pay: 65,
    offer: 'Three of the flock have gone south after green grass. My knees will not follow. Will yours?',
    stages: [
      { follow: { kind: 'lamb', at: [[-700, 1600], [-600, 1640], [-730, 1680]] }, goal: 'Find Salim’s lambs south of Hebron' },
      { talk: 'salim', goal: 'Lead the lambs back to Salim', needFollowers: true, say: 'Every one. Sit, drink something; you have walked far for another man’s sheep.' },
    ] },
  { id: 'soap', from: 'khalid', title: 'The oil road', pay: 110,
    offer: 'Robbers hold the way my oil comes in, north of the two mountains. No oil, no soap, and no bread for my children.',
    stages: [
      { fight: [foeLike(-430, -2950, 'Oil Thief'), foeLike(-400, -2990, 'Second Thief'), foeLike(-460, -3030, 'Thief Captain', 1)], goal: 'Drive the robbers off the road north of Nablus' },
      { talk: 'khalid', goal: 'Return to Umm Khalid at Nablus', say: 'The oil will come. You will not buy soap in Nablus again while I live; it is yours.' },
    ] },
  { id: 'tabor', from: 'marie', title: 'Pilgrims below Tabor', pay: 75,
    offer: 'Three pilgrims set out for the holy mount and have not come back. The road east is the way they went.',
    stages: [
      { follow: { kind: 'pilgrim', at: [[820, -4740], [860, -4780], [790, -4800]] }, goal: 'Find the pilgrims below Mount Tabor' },
      { talk: 'marie', goal: 'Lead the pilgrims to Sister Marie at Nazareth', needFollowers: true, say: 'Here they are, footsore and thankful. God reward you.' },
    ] },
  { id: 'nets', from: 'shlomo', title: 'Nets after the storm', pay: 55,
    offer: 'The storm tore my floats loose and threw them along the shore. Without them the nets lie on the bottom.',
    stages: [
      { take: [[1400, -4800], [1350, -4880], [1380, -4830]], kind: 'sack', goal: 'Gather the floats along the Sea of Galilee', say: 'You picked up a bundle of floats.' },
      { talk: 'shlomo', goal: 'Return to Shlomo at Tiberias', say: 'Now I can fish. The first good one is yours, in silver.' },
    ] },
  { id: 'salt', from: 'hasan', title: 'Wolves of the Gaza road', pay: 130,
    offer: 'Armed men take toll of every load between here and Hebron, and they answer to no lord. Break them.',
    stages: [
      { fight: [foeLike(-2350, 1370, 'Road Wolf'), foeLike(-2300, 1400, 'Second Wolf', 1), foeLike(-2400, 1340, 'Wolf of Gaza', 2)], goal: 'Break the robbers on the road east of Gaza' },
      { talk: 'hasan', goal: 'Return to Hasan at Gaza', say: 'Salt will move again. You have earned this twice over.' },
    ] },
  { id: 'raiders', from: 'walter', title: 'Raiders under the walls', pay: 160,
    offer: 'Outlaws, of no lord and no faith I know, have made a nest south of the castle and prey on pilgrims and traders alike. My men cannot leave the walls.',
    stages: [
      { fight: [foeLike(2100, 3300, 'Desert Raider', 1), foeLike(2140, 3340, 'Second Raider', 1), foeLike(2060, 3320, 'Raider Lord', 2)], goal: 'Clear the raiders south of Kerak' },
      { talk: 'walter', goal: 'Report to Sir Walter at Kerak', say: 'Then the road is the pilgrims’ again. Take this from the castle’s chest.' },
    ] },
  { id: 'word', from: 'layla', title: 'Word to my sister', pay: 70,
    offer: 'My sister married into Hebron and does not know our mother is well again. Carry her the news; ask for Umm Salim’s neighbour, the shepherd.',
    stages: [
      { talk: 'salim', goal: 'Take Layla’s news to Salim at Hebron', say: 'I will tell her tonight. She will weep, the good kind. Tell Layla so.' },
      { talk: 'layla', goal: 'Return to Layla at the wells of Beersheba', say: 'She knows. That is worth more than I can pay, but take this.' },
    ] },
);

/* ---------- the shopkeepers ---------- */
(() => {
  const keepers = { christian: ['Agnes', 'Baldwin', 'Sargis', 'Theodora'], muslim: ['Yusuf', 'Amina', 'Daoud', 'Zainab'], jewish: ['Miriam', 'Eliahu', 'Dalia', 'Menahem'] };
  const trade = {
    provisions: ['the grocer', ['bread', 'remedy', 'draught'], 'Fresh this morning. Take something for the road.'],
    smith: ['the swordsmith', ['arming', 'sword', 'mace', 'sabre', 'axe', 'great'], 'Feel the balance of that one. No charge for looking.'],
    armourer: ['the armourer', ['padded', 'mail', 'lamellar', 'hauberk', 'shield', 'tower'], 'Ring by ring, every one of them closed.'],
    spice: ['the spice seller', ['fuul', 'perch', 'sherbet', 'bread'], 'Cumin from Upper Egypt, pepper from India. Sit, smell, then buy.'],
    linen: ['the linen weaver', ['linencloak', 'tirazcloak', 'saffroncloak'], 'Feel it. Caliphs have asked for worse cloth than this.'],
    stable: ['the camel trader', ['camel', 'dromedary', 'horse'], 'Look at the teeth, look at the feet. Mine are honest camels.'],
    clothier: ['the clothier', ['boots', 'waterskin', 'redcloak', 'bluecloak', 'greencloak', 'whitecloak'], 'Good wool and good leather. The roads are long.'],
  };
  const faiths = Object.keys(keepers);
  SHOPS.forEach((s, i) => {
    const faith = faiths[i % 3], town = TOWNS.find(t => t.name === s.town), culture = town?.culture || 'levantine';
    const { name, woman } = typeof cultureName === 'function' ? cultureName(culture, faith, Math.floor(i / 3)) : { name: keepers[faith][Math.floor(i / 3) % 4], woman: /Agnes|Theodora|Amina|Zainab|Miriam|Dalia/.test(keepers[faith][Math.floor(i / 3) % 4]) };
    const [title, stock, greet] = trade[s.kind];
    const w = PEOPLE['keeper' + i] = { name: `${name} ${title}`, at: [s.x, s.z], face: s.face, role: woman ? 'woman' : 'merchant', faith, stock, greet, culture };
    w.body = folkAt(s.x, s.z, s.face, w.role, faith, culture, !!town?.remote);
  });
})();

/* ---------- people in the towns ---------- */
(() => {
  const crowd = ['townsman', 'woman', 'merchant', 'townsman', 'woman', 'pilgrim', 'child', 'scholar'];
  for (const t of TOWNS) {
    const faiths = t.faiths || ['christian', 'muslim', 'jewish'];
    const remote = !!t.remote, people = remote ? Math.min(t.people, 4) : t.people, camels = remote ? Math.min(t.camels, 1) : t.camels;
    for (let i = 0; i < people; i++) {
      const role = faiths.length === 1 && faiths[0] === 'christian' && i < 2 ? 'templar' : crowd[(i + t.x + 9999) % crowd.length | 0];
      if (i % 2 || t.small) {   // standing about
        const a = i * 2.4, d = 5 + (i % 3) * 2;
        addStander(t.x + Math.sin(a) * d, t.z + Math.cos(a) * d, a + Math.PI, role, faiths[i % faiths.length], t.culture, remote);
      } else {
        const k = 12 + (i % 3);
        addWalker([[t.x - k, t.z - k], [t.x + k, t.z - k], [t.x + k, t.z + k], [t.x - k, t.z + k], [t.x - k, t.z - k]], 1, role, undefined, faiths[i % faiths.length], t.culture, remote);
      }
    }
    for (let i = 0; i < camels; i++) addRestingCamel(t.x - 14 + i * 4, t.z + 14, i * 2, remote);
  }
})();

/* ---------- travellers and caravans on the high roads ---------- */
(() => {
  const long = way => way.reduce((n, p, i) => i ? n + Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0, 0);
  const farFrom = typeof WIDER_HIGHWAYS_FROM === 'number' ? WIDER_HIGHWAYS_FROM : HIGHWAYS.length;
  for (const [wi, way] of HIGHWAYS.entries()) {
    const len = long(way);
    // the long caravan roads of the wider world carry a few travellers each, not a crowd at every few paces
    const far = wi >= farFrom;
    // roads are long now: a few light travellers each, not a crowd every few paces
    const n = far ? (len > 14000 ? 1 : 0) : Math.max(1, Math.min(3, Math.round(len / 1800)));
    for (let i = 0; i < n; i++) addWalker(way, 1.6, ['pilgrim', 'pilgrim', 'merchant', 'townsman', 'woman'][(i + wi) % 5], 1.5, undefined, undefined, true);
    // a caravan sets out from somewhere along the long roads
    const cars = far ? (len > 22000 ? 1 : 0) : (len > 11000 ? 1 : 0);
    for (let k = 0; k < cars; k++) {
      const from = (k * 2) % Math.max(1, way.length - 1);
      addCaravan([...way.slice(from), ...way.slice(0, from).reverse()].slice(0, way.length - from), 1.2, true);
    }
  }
})();

/* ---------- bandit camps ---------- */
const Camps = (() => {
  const list = BANDIT_CAMPS.map(([x, z], i) => ({ x, z, rank: i % 3 === 2 ? 2 : i % 3, up: false, left: 0, rest: 0 }));
  const names = ['Bandit', 'Cutthroat', 'Bandit Chief'];
  function strike(c) {   // the camp's men come out
    c.up = true;
    c.left = 3;
    for (let i = 0; i < 3; i++) {
      const rank = i === 2 ? c.rank : 0;
      Battle.spawn(foeLike(c.x + (i - 1) * 4, c.z + 4 + (i % 2) * 3, names[i], rank), { tag: 'camp' + c.x, onDie: () => {
        player.hp = Math.min(player.maxHp, player.hp + 15);
        if (--c.left) return;
        const loot = 45 + c.rank * 25;
        c.rest = 600;   // others move in after a while
        c.up = false;
        Quests.earn(loot);
        Net.reward(loot);
        say(`The camp is broken. +${loot} silver.`, 2.8);
      } });
    }
  }
  function update(dt) {
    if (Net.guest) return;
    const p = player.model.root.position;
    for (const c of list) {
      if (c.rest > 0) { c.rest -= dt; continue; }
      const d = Math.hypot(p.x - c.x, p.z - c.z);
      if (!c.up && d < 26 && player.state !== 'dead' && !Homes.inside) strike(c);
      else if (c.up && (d > 90 || player.state === 'dead')) { Battle.clear('camp' + c.x); c.up = false; }
    }
  }
  return { list, update };
})();
