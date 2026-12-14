'use strict';
/* The guide (press ?): how to play, where everything is, every key and everything you can own, all searchable. */
const Guide = (() => {
  const TABS = [['now', 'Start here'], ['how', 'How to play'], ['places', 'Places'], ['keys', 'Keys'], ['weapon', 'Weapons'], ['armour', 'Armour'], ['clothes', 'Cloaks and boots'], ['mount', 'Horses'], ['food', 'Food and drink'], ['home', 'Houses and furniture'], ['silver', 'Earning silver'], ['secrets', 'Rumours']];
  const WHERE = {
    smith: 'in the Triple Market, on the Cardo', armourer: 'in the Triple Market, on the Cardo', herbalist: 'in the Triple Market, on the Cardo',
    tailor: 'just west of the Cardo, by the Triple Market', dealer: 'on David Street, by the Tower of David',
  };
  const HOW = [
    ['Your road', 'The story you play follows the faith you chose when you made your character: Christian, Muslim or Jewish. Each road has its own chapters and shares three with the other two. So the three stories meet at the fever, at the letters and at the gates.'],
    ['Getting about', 'W A S D to walk, Shift to run, Space to jump. Drag the mouse to look, or press L to lock it. Doors stand open: just walk in.'],
    ['Finding your way', 'M opens the great map. Click anywhere to set a waypoint, then follow the blue line. X walks there for you. The Places tab here can set one too.'],
    ['Fighting', 'Click or J to slash, three in a row. Right click or K to block, and block as the blow lands to parry. Space dodges. Tab changes whom you face. R heals.'],
    ['The bow and the lance', 'Once you own them, Z changes weapon. With the bow, hold the button to draw and let go to loose. The lance is for the saddle.'],
    ['Things to do in Egypt', 'Fish from the end of any pier. At Giza, climb the Great Pyramid, dig before the Sphinx once a day, and race your horse or camel round the pyramids. In Cairo watch the snake charmer in the market, read the Nilometer by the river and hear a lesson at al-Azhar. The old synagogue and church of Fustat have their own stories.'],
  ['Life on the road', 'Townsfolk pray, work, go to market and sleep as the day passes. Camel trains, patrols and pedlars travel the high roads. Each day a different town holds a market (traders there pay more), another has a juggler and another a wedding. Lend a hand to fishermen hauling their nets. Away from the towns, beware of ambushes.'],
  ['Hunting', 'Take the bow (Z) and shoot hares, gazelle, ibex and boar in open country. The meat restores health (R). Flocks belong to their shepherds and cannot be hunted.'],
  ['Caravan trading', 'Every town has a market, marked by a pair of scales: press F there. With a camel beside you, buy what is plentiful in one town and sell it where it is wanted. Linen is cheap in Egypt, spices at Alexandria, soap at Nablus, glass at Acre and Hebron. A riding camel carries ten loads, a racing dromedary seven.'],
  ['Riding', 'Buy a horse or a camel from the dealer on David Street, then press H to mount it or call it to you. Horses are best on roads and hills; a camel is slow there and very fast on sand. Sell either from your pack at any merchant, for half its price.'],
    ['Swimming', 'Walk or jump into deep water. W A S D to swim, Shift to swim hard. Your arms are put away until your feet find the bottom. Walk up the shore to come out.'],
    ['Sailing', 'Walk to the end of a harbour pier and press F to board your boat. W and S raise and lower the sail, A and D steer, F goes ashore. Harbours: Jaffa, Acre, Alexandria, Damietta and Cairo.'],
    ['The wind', 'It comes mostly out of the north-west and shifts through the day. No ship sails straight into it: hold her half across the wind, then come about and take the other side, zigzag, until you are there. Q hauls the sheet in and E lets it out, best when the yard lies over the green mark. A gust with all sail set will lay her over, so reef with S. Shift puts out the oars.'],
    ['Pirates', 'They hunt the open sea. Press Z for your bow, or lay alongside and press F to board them for their silver.'],
    ['Homes', 'Press F at a door with a little board to buy or rent. Inside your own house, P sets out furniture.'],
    ['With friends', 'O opens your party: invite others, travel together, and duel with G.'],
  ];
  const SECRETS = [
    ['A second door', 'Old men at Giza say the Great Pyramid keeps a door the robbers never found. Walk its north face and look for a stone darker than its neighbours, scratched with an eye.', 'tomb', 'You have found it, and taken what was there.'],
    ['The silver mask', 'They say the king’s chamberlain has a task for one who has proved themself on eight errands, and a strange reward.', 'mask', 'The mask is yours. V puts it on.'],
    ['The sea wolves', 'Pirates carry their takings with them. A bold sailor who boards one comes home heavier.'],
    ['Above the monastery', 'At Mount Sinai the monks cut steps up the mountain east of their walls. Few pilgrims climb to the little chapel at the end.'],
    ['The hermits of Carmel', 'Lamps burn before the caves where Elijah is said to have prayed, on the western side of the mountain.'],
  ];
  /* ---------- pictures ---------- */
  const PIC = {
    sword: '<path d="M16 48 46 18"/><path d="M28 26l10 10"/><path d="M14 50l6-2-4-4"/>',
    bow: '<path d="M40 10c-14 8-14 36 0 44"/><path d="M40 10v44"/><path d="M22 32h20"/>',
    lance: '<path d="M12 52 46 18"/><path d="M42 12l10 10"/><path d="M32 22l8 8"/>',
    helmet: '<path d="M16 36a16 16 0 0 1 32 0v8H16z"/><path d="M32 28v16"/>',
    shield: '<path d="M32 8l16 6v16c0 14-10 20-16 24-6-4-16-10-16-24V14z"/>',
    mail: '<path d="M22 14h20l4 8-6 28H24L18 22z"/><path d="M22 26h20M24 38h16"/>',
    clothes: '<path d="M24 12l8 6 8-6 8 8-6 6v26H22V26l-6-6z"/>',
    cloak: '<path d="M32 12l12 8 6 32H14l6-32z"/><path d="M32 12v40"/>',
    boots: '<path d="M24 10v28h18c4 0 6 4 6 8v6H18V10z"/><path d="M18 46h30"/>',
    horse: '<path d="M14 46h6l4-10h12l6 10h6"/><path d="M22 36l4-12 12-6 6 8"/><path d="M24 46v6M42 46v6"/>',
    camel: '<path d="M12 48h6c4-10 10-10 14 0h4c4-12 10-12 14 0"/><path d="M20 44l2-10 8-4"/><path d="M32 40v8M44 48v6"/>',
    bread: '<ellipse cx="32" cy="32" rx="18" ry="12"/><path d="M22 28l4 4M30 26l4 4M38 30l4 4"/>',
    fish: '<path d="M46 32c-8-10-22-10-30 0 8 10 22 10 30 0z"/><path d="M46 32l8-6v12z"/>',
    drink: '<path d="M22 14h20l-3 16a8 8 0 0 1-14 0z"/><path d="M32 38v12M22 52h20"/>',
    herb: '<path d="M32 52V28"/><path d="M32 34c-10 0-14-6-14-12 8 0 14 4 14 12z"/><path d="M32 28c10 0 14-6 14-12-8 0-14 4-14 12z"/>',
    jar: '<path d="M24 18h16v6c6 4 6 22 0 26H24c-6-4-6-22 0-26z"/><path d="M22 18h20"/>',
    sack: '<path d="M24 20h16l6 24c-10 6-24 6-34 0z"/><path d="M26 16h12v4H26z"/>',
    scroll: '<rect x="16" y="18" width="26" height="30" rx="3"/><path d="M42 18a6 6 0 0 1 0 12v20a6 6 0 0 0 6 6"/><path d="M24 28h12M24 36h12"/>',
    ring: '<circle cx="32" cy="36" r="12"/><path d="M26 22h12l-6-8z"/>',
    coin: '<circle cx="32" cy="32" r="16"/><path d="M32 24v16"/>',
    house: '<path d="M12 30 32 14l20 16"/><path d="M18 28v22h28V28"/><path d="M28 50V38h8v12"/>',
    chair: '<path d="M20 16v24h24"/><path d="M20 40h24v10"/><path d="M24 50v4M40 50v4"/>',
    mask: '<path d="M16 24c10-6 22-6 32 0 0 14-8 20-16 20s-16-6-16-20z"/><path d="M24 30h4M36 30h4"/>',
    pin: '<path d="M32 52c-10-12-16-18-16-26a16 16 0 0 1 32 0c0 8-6 14-16 26z"/><circle cx="32" cy="26" r="6"/>',
    boat: '<path d="M10 40h44l-8 10H18z"/><path d="M32 12v28M32 16l14 16H32"/>',
    gate: '<path d="M16 52V22a16 16 0 0 1 32 0v30"/><path d="M24 52V24a8 8 0 0 1 16 0v28"/><path d="M12 52h40"/>',
    tower: '<path d="M22 52V20h20v32"/><path d="M18 20h6v-6h4v6h4v-6h4v6h6"/><path d="M28 36h8v16h-8z"/>',
    book: '<path d="M32 18c-6-4-14-4-20-2v30c6-2 14-2 20 2 6-4 14-4 20-2V16c-6-2-14-2-20 2z"/><path d="M32 18v30"/>',
    key: '<circle cx="24" cy="24" r="8"/><path d="M30 30l16 16M40 40l6-6M36 36l4-4"/>',
  };
  // the first rule that matches the name of the entry picks the picture
  const RULES = [
    [/mask/, 'mask'], [/sword|sabre|blade|knife/, 'sword'], [/bow|arrow/, 'bow'], [/lance|spear/, 'lance'],
    [/helmet|helm|turban|skullcap|felt cap|fur cap|veil|head cloth|hood/, 'helmet'], [/shield/, 'shield'],
    [/mail|armour|plate|lamellar/, 'mail'], [/cloak|cape/, 'cloak'], [/boot|shoe/, 'boots'],
    [/horse/, 'horse'], [/camel/, 'camel'], [/bread|loaf|flour|wheat|dates/, 'bread'], [/fish|perch/, 'fish'],
    [/jar|bucket/, 'jar'], [/wine|water|drink|draught|ale|sherbet/, 'drink'], [/herb|root|sage|medicine|fever/, 'herb'],
    [/sack|bale|bag/, 'sack'], [/scroll|letter|map/, 'scroll'], [/ring/, 'ring'], [/mask/, 'mask'],
    [/coin|silver|dinar|money/, 'coin'], [/house|home|room|furniture/, 'house'], [/chair|table|bed|carpet|lamp|chest/, 'chair'],
    [/harbour|pier|boat|ship|sail/, 'boat'], [/gate|wall/, 'gate'], [/tower/, 'tower'], [/church|mosque|synagogue|sepulchre|monastery|aqsa|dome/, 'gate'],
    [/errand|story|guide|secrets|rumour/, 'book'], [/key/, 'key'], [/your story|your road/, 'book'],
  ];
  const pictures = new Map();
  function picture(name) {
    let kind = 'pin';
    for (const [test, id] of RULES) if (test.test(name.toLowerCase())) { kind = id; break; }
    if (!pictures.has(kind)) pictures.set(kind, 'data:image/svg+xml,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#2a1c10"/>` +
      `<g fill="none" stroke="#e2bd6c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${PIC[kind]}</g></svg>`));
    return pictures.get(kind);
  }

  const group = g => g.stack ? 'food' : g.slot === 'weapon' || g.slot === 'bow' || g.slot === 'lance' ? 'weapon' : g.slot === 'armour' || g.slot === 'shield' ? 'armour' : g.slot === 'mount' ? 'mount' : 'clothes';
  const region = ([x, z]) => x < -1900 ? 'Egypt and Sinai' : x > -260 && x < 130 && z > -240 && z < 140 ? 'In Jerusalem'
    : z < -900 ? 'North: Acre and Galilee' : z > 450 ? 'South: Hebron and the desert' : 'Around Jerusalem';
  let tab = 'now', open_ = false, find = '';

  function el(tag, props, parent) {
    const node = Object.assign(document.createElement(tag), props);
    parent?.append(node);
    return node;
  }
  function item(list, name, lines, way) {
    const li = el('li', {}, list);
    el('img', { className: 'pic', src: picture(name), alt: '' }, li);   // a picture beside the words
    const words = el('div', {}, li);
    el('b', { textContent: name }, words);
    for (const [tag, text] of lines) if (text) el(tag, { textContent: text }, words);
    if (way) el('button', { type: 'button', textContent: 'Show the way', onclick: () => {
      GPS.clear();
      GPS.add(way[0][0], way[0][1], way[1]);
      Quests.close();
      say(`Follow the blue line to ${way[1]}. X walks there.`, 3);
    } }, el('div', { className: 'do' }, li));
  }
  const heading = (list, text) => el('li', { className: 'head', textContent: text }, list);

  // everything one tab has to say, as [name, lines, way] rows and plain heading strings
  function entries(id) {
    const out = [], add = (name, lines, way) => out.push([name, lines, way]), p = player.model.root.position;
    const far = at => `${Math.max(10, Math.round(Math.hypot(at[0] - p.x, at[1] - p.z) / 10) * 10)} paces away`;
    if (id === 'now') {
      const story = Story.marker(), goal = Story.goal(), errands = Quests.state.done.length;
      add(`Your story: ${Story.title}`, [['span', goal || (Story.state.on ? 'Follow the S on your map.' : 'It waits at the S on your map. Press Y there.')]], story && [story, 'your story']);
      add('Errands', [['span', `You have finished ${errands}. Look for a ! on the map and talk to whoever stands under it.`]]);
      const nearest = LANDMARKS.filter(l => l.town).sort((a, b) => Math.hypot(a.at[0] - p.x, a.at[1] - p.z) - Math.hypot(b.at[0] - p.x, b.at[1] - p.z))[0];
      if (nearest) add(`Nearest town: ${nearest.name}`, [['span', nearest.note], ['em', far(nearest.at)]], [nearest.at, nearest.name]);
      add('New to all this?', [['span', 'Read "How to play", then buy bread from Maryam in the Triple Market before you go beyond the walls.']], [PEOPLE.herbalist?.at || [-11.4, -28.5], 'Maryam the herbalist']);
      return out;
    }
    if (id === 'how') { for (const [name, text] of HOW) add(name, [['span', text]]); return out; }
    if (id === 'keys') {   // the same table as on the start screen, so the two never disagree
      for (const tr of document.querySelectorAll('#panel table tr')) add(tr.cells[0].textContent, [['span', tr.cells[1].textContent]]);
      return out;
    }
    if (id === 'places') {
      const dist = at => Math.hypot(at[0] - p.x, at[1] - p.z);
      out.push('Harbours');
      for (const q of QUAYS) add(`${q.name} harbour`, [['span', 'A pier, and your boat waiting at it.'], ['em', far(q.end)]], [q.end, `${q.name} harbour`]);
      for (const name of ['In Jerusalem', 'Around Jerusalem', 'North: Acre and Galilee', 'South: Hebron and the desert', 'Egypt and Sinai']) {
        out.push(name);
        for (const l of LANDMARKS.filter(l => region(l.at) === name).sort((a, b) => dist(a.at) - dist(b.at))) add(l.name, [['span', l.note], ['em', far(l.at)]], [l.at, l.name]);
      }
      return out;
    }
    if (id === 'secrets') {
      for (const [name, text, key, found] of SECRETS) {
        const done = key === 'tomb' ? Quests.store.tomb : key === 'mask' ? Quests.owns('mask') : false;
        add(name, [['span', text], ['em', done ? found : '']]);
      }
      return out;
    }
    if (id === 'silver') {
      add('Errands', [['span', 'Talk to anyone under a ! on the map. Finishing their errand pays silver.']]);
      add(`Your story: ${Story.title}`, [['span', 'Follow the S on the map. Each chapter pays well. Y shows where you are.']], Story.marker() && [Story.marker(), 'your story']);
      add('Winning fights', [['span', 'Beaten enemies drop silver.']]);
      add('Selling', [['span', 'A merchant buys your gear back for half: open "Your pack and selling" at any stall. A house sells back from its door.']]);
      return out;
    }
    if (id === 'home') {
      add('Buying a house', [['span', 'Press F at the door with the little board. Inside your own house, press P to buy furniture and set it out.']]);
      for (const h of Homes.houses) add(h.name, [['span', `${h.price} silver  ·  ${['one snug room', 'a good room', 'a large hall'][h.size]}`], ['em', Homes.mine(h.id) ? 'yours' : '']], [h.step, h.name]);
      for (const [k, f] of Object.entries(FURNITURE)) add(f.name, [['span', `${f.price} silver  ·  press P inside your house`], ['em', Quests.store.furniture?.[k] ? `${Quests.store.furniture[k]} waiting to be set out` : '']]);
      return out;
    }
    for (const [k, g] of Object.entries(GOODS)) {
      if (group(g) !== id) continue;
      const seller = Object.entries(PEOPLE).find(([, w]) => w.stock?.includes(k));
      if (!seller) continue;   // nobody sells it (yet), so there is no shop to point at
      const [who_, who] = seller;
      const have = g.stack ? (Gear.count(k) ? `you carry ${Gear.count(k)} of ${g.stack}` : '') : Quests.owns(k) ? 'you own this' : '';
      add(g.name, [['span', g.about], ['span', `${g.price} silver from ${who.name}, ${WHERE[who_]}`], ['em', have || (Quests.state.silver >= g.price ? 'you can afford this' : '')]], [who.at, who.name]);
    }
    if (id === 'clothes') {
      const at = PEOPLE.aymar.at, done = Quests.state.done.length;
      add('Silver mask', [['span', 'Not for sale. After eight other errands, Aymar the king’s chamberlain at the Tower of David asks for your help. Finish his errand to win it, then press V.'],
        ['em', Quests.owns('mask') ? 'you own this' : `errands finished: ${done} (you need 8)`]], [at, 'Aymar']);
    }
    return out;
  }

  function rows(list) {
    list.replaceChildren();
    const want = find.trim().toLowerCase();
    if (!want) {
      for (const e of entries(tab)) typeof e === 'string' ? heading(list, e) : item(list, ...e);
      return;
    }
    // searching looks through every tab at once
    let any = false;
    for (const [id, label] of TABS) {
      if (id === 'now') continue;
      const found = entries(id).filter(e => typeof e !== 'string' && `${e[0]} ${e[1].map(l => l[1]).join(' ')}`.toLowerCase().includes(want));
      if (!found.length) continue;
      heading(list, label);
      for (const e of found) item(list, ...e);
      any = true;
    }
    if (!any) heading(list, 'Nothing by that name.');
  }

  function draw() {
    const body = document.createDocumentFragment();
    const list = document.createElement('ul');
    const search = el('input', { type: 'search', className: 'find', placeholder: 'Search the guide: a place, an item, a key', value: find, ariaLabel: 'Search the guide' }, body);
    search.oninput = () => { find = search.value; rows(list); };
    search.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { find = ''; Quests.close(); } };   // typing is not playing
    const tabs = el('div', { className: 'tabs' }, body);
    for (const [id, label] of TABS) el('button', { type: 'button', textContent: label, onclick: () => { tab = id; find = ''; draw(); } }, tabs).setAttribute('aria-pressed', String(tab === id && !find));
    body.append(list);
    rows(list);
    $('talkText').textContent = `You have ${Quests.state.silver} silver.`;
    $('talkBody').replaceChildren(body);
  }
  function open() {
    Quests.show('Guide', '', [['Close']]);
    $('talk').classList.add('pack');
    find = '';
    draw();
    open_ = true;
  }
  const showing = () => open_ && Quests.talking && $('talkName').textContent === 'Guide';
  const toggle = () => showing() ? Quests.close() : open();

  addEventListener('keydown', e => {
    if (creating || e.repeat || e.target.tagName === 'INPUT' || e.code !== 'Slash') return;
    e.preventDefault();   // some browsers search the page on /
    toggle();
  });
  $('guideOpen').onclick = () => { $('guideOpen').blur(); toggle(); };
  return { open, toggle };
})();
