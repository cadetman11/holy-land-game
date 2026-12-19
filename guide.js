'use strict';
/* The guide (press ?): how to play, where everything is, every key and everything you can own, all searchable. */
const Guide = (() => {
  const TABS = [['now', 'Start here'], ['how', 'How to play'], ['places', 'Places'], ['keys', 'Keys'], ['weapon', 'Weapons'], ['armour', 'Armour'], ['clothes', 'Cloaks and boots'], ['mount', 'Horses'], ['ships', 'Ships'], ['food', 'Food and drink'], ['home', 'Houses and furniture'], ['silver', 'Earning silver'], ['secrets', 'Rumours']];
  const WHERE = {
    smith: 'in the Triple Market, on the Cardo', armourer: 'in the Triple Market, on the Cardo', herbalist: 'in the Triple Market, on the Cardo',
    tailor: 'just west of the Cardo, by the Triple Market', dealer: 'on David Street, by the Tower of David',
  };
  const HOW = [
    ['Your road', 'The story you play follows the faith you chose when you made your character: Christian, Muslim or Jewish. Each road has its own chapters and shares three with the other two. So the three stories meet at the fever, at the letters and at the gates.'],
    ['Getting about', 'W A S D to walk, Shift to run, Space to jump. Drag the mouse to look, or press L to lock it. Doors stand open: just walk in.'],
    ['Finding your way', 'M opens the great map. Click anywhere to set a waypoint, then follow the blue line. X walks there for you. The Places tab here can set one too.'],
    ['Fighting', 'Click to slash in a duel, three in a row (J also slashes while you duel); with no weapon in hand you fight with your fists. Right click or K to block, and block as the blow lands to parry. Space dodges. Tab changes whom you face. R heals. U runs away: you sprint off and your foes let you go.'],
    ['Jobs and silver', 'Press J for the jobs board: escort, cargo, race or desert delivery. Pick Safe, Bold or Reckless: more risk pays more. The gold marker shows the way, and your purse is always at the top left.'],
    ['Wardrobe and unlocks', 'Press B for your wardrobe. Pick a category and an item to see a live preview you can turn. Use Compare, then Equip or Buy. Save outfits to switch fast. Greyed items show how to unlock them.'],
    ['Festival and weekly boards', 'Each week a town holds a festival with a camel race, sword contest, haggling game and treasure hunt. Esc opens the menu with the festival, wealth and weekly boards, Lessons and How to play.'],
    ['Chat, emotes and camp', 'Press Enter to chat (tabs: All, Party, Nearby). Press 5, 6 or 7 to wave, cheer or point. The menu has your shared camp, friends and party (O) and your friend code. Solo players can do everything.'],
    ['The bow and the lance', 'The Weapons panel in the right corner shows what you carry and what it can do; click a weapon there, or press Z to change, or press 0 to put your weapon away and walk, run or ride with empty hands. The bow comes with thirty arrows. Hold the button to draw: the bar shows your draw and the arrow bends toward an enemy near where you point. Let go to loose. Out of a fight you gather spent arrows again. The lance is for the saddle: gallop at a foe with it couched.'],
    ['Things to do in Egypt', 'Fish from the end of any pier. At Giza, climb the Great Pyramid, dig before the Sphinx once a day, and race your horse or camel round the pyramids. In Cairo watch the snake charmer in the market, read the Nilometer by the river and hear a lesson at al-Azhar. The old synagogue and church of Fustat have their own stories.'],
  ['Life on the road', 'Townsfolk pray, work, go to market and sleep as the day passes. Camel trains, patrols and pedlars travel the high roads. Each day a different town holds a market (traders there pay more), another has a juggler and another a wedding. Lend a hand to fishermen hauling their nets. Away from the towns, beware of ambushes. East of the Jordan lie the highlands, Damascus, Aleppo and Palmyra, and the two great rivers, the Euphrates and the Tigris, with Baghdad beyond. Far to the south the Nile runs past Aswan, Luxor, Qus, Asyut, Minya and Beni Suef; the Red Sea leads to Yanbu, Jeddah and Mecca; the Persian Gulf to Basra, Ubulla, Qatif and Hormuz; Anatolia has Konya, Antalya, Alanya, Kayseri, Sivas and Tarsus; and Cyprus has Nicosia, Famagusta, Limassol and Paphos. Each land has its own people, clothes and goods.'],
  ['Hunting', 'Take the bow (Z) and shoot hares, gazelle, ibex and boar in open country. The meat restores health (R). Flocks belong to their shepherds and cannot be hunted.'],
  ['Caravan trading', 'Every town has a market, marked by a pair of scales: press F there. The stall shows each town\'s exports (what it makes cheaply) and imports (what it lacks and pays well for). Buy where a thing is made and sell it where it is wanted. Wheat, linen, glass, spice, silk, sugar, olive soap, honey, nuts and more: all follow the roads that suit them. The tabs sort wares into all, exports, imports and your cargo. Choose an amount with 1, 5, 10 or All before you press Buy or Sell, and use Order to put the best goods for trading first. The stall tells you what each ware paid, what it sells for here, and the best market for it. Prices drift a little every day and move when you buy or sell. You carry nothing yourself: goods ride in the holds of your carriers. Your first camel carries ten loads (a dromedary eight), and up to six camels can travel as a team, each with its own hold. A ship lying at that town\'s quay adds her hold. Hire or dismiss camels in the Carriers tab, pick a carrier before buying, and use Dispatch to send goods to another town for a fee and a wait; a guard lowers the risk of loss on the road. Carriers and ships ask for a little upkeep each day.'],
  ['Riding', 'Buy a horse or a camel from the dealer on David Street, then press H to mount it or call it to you. Horses are best on roads and hills; a camel is slow there and very fast on sand. Sell either from your pack at any merchant, for half its price.'],
    ['Swimming', 'Walk or jump into deep water. W A S D to swim, Shift to swim hard. Your arms are put away until your feet find the bottom. Walk up the shore to come out.'],
    ['Sailing', 'Walk to the end of a harbour pier and press F to board your ship. On deck walk about with W A S D. Your crew sail her to your waypoint by themselves: set a waypoint on the map (M) and press X, or press X to sail straight ahead; X again brings her to a stop. To sail yourself, stand by the steering oar at the stern and press F to take the helm: W and S raise and lower the sail, A and D steer, Q and E trim, Shift rows. F at the helm gives her back to the crew. F near the shore goes ashore. Your crew bring the ship round whenever you walk to a quay: Jaffa, Acre, Alexandria, Damietta, Cairo, Aswan, Luxor, Yanbu, Jeddah, Basra, Hormuz, Antalya, Famagusta and Limassol, among others.'],
    ['Below deck', 'On deck, press F at the hatch amidships to go down to the cabin. There are three tables: F at the chess table, the checkers table or the nine men\'s morris table opens the board. The board and pieces sit on the table in 3D: click a piece and then the square or point to move it there. Play alone against the computer, or invite a friend from your party to play: each of you plays from their own screen. Nine men\'s morris (also called mills) has three rings and lines: place nine pieces, then move along a line to a free point. Three in a line is a mill and lets you capture an enemy piece not in a mill; with only three pieces left you may fly to any free point. Leave your foe with two pieces or no move to win. A bed sits in the corner behind the checkers table: F at the bed lies down to rest, and health slowly comes back until you are fully rested. F again gets you up. F at the ladder goes back up on deck.'],
    ['Friends aboard your ship', 'Use Ask (R) on a party member and choose "Come aboard my ship" while you are aboard your own ship. They step aboard, walk your deck, go below to the cabin, and can play chess, checkers or nine men\'s morris with you. Their ship stays where they left her.'],
    ['Ship portage across Sinai', 'El Arish on the Mediterranean coast and Ayla on the Gulf of Aqaba have timber ship portages, marked on the map and in Places. Stand by the cradle beside the quay and press F: your ship is taken apart and rebuilt afloat at the other station, with you, your horse, your pack and everything in her hold. Walk to the quay end and press F to board her as usual.'],
    ['Ships and shipyards', 'You start with a fishing skiff with a hold of six loads. Ports with a shipyard include Jaffa, Acre, Damietta, Cairo, Alexandria, Aswan, Luxor, Yanbu, Jeddah, Basra, Hormuz, Antalya, Famagusta and Limassol. The yard stands on the shore near the quay; walk there and press F. Buy a felucca, coastal qarib, Frankish cog, pilgrim galley or great dhow from the shipwright, who takes your old ship in part exchange for half its price. Bigger ships carry more (up to 54 loads) and some are faster. At the yard you can also send your ship overland to a quay on another sea for a fee and a wait; she is away while she travels.'],
    ['The wind', 'It comes mostly out of the north-west and shifts through the day. No ship sails straight into it: hold her half across the wind, then come about and take the other side, zigzag, until you are there. Q hauls the sheet in and E lets it out, best when the yard lies over the green mark. A gust with all sail set will lay her over, so reef with S. Shift puts out the oars.'],
    ['Pirates', 'They hunt the open sea. Press Z for your bow, or lay alongside and press F to board them for their silver.'],
    ['Sudden storms', 'With no warning, a sea storm can break over open water every 15 minutes, with heavy rain, lightning, thunder, hard gusting wind and big waves that push and rock your ship. In the desert a sand storm can strike the same way, with fierce wind and blowing sand. Both cut visibility a lot and make your minimap go dead until they pass.'],
    ['Homes', 'Press F at a door with a little board to buy or rent. Inside your own house, P sets out furniture.'],
    ['With friends', 'O opens your party: invite others, travel together, carry each other on your ships, play chess, checkers and nine men\'s morris, and duel with G.'],
  ];
  const SECRETS = [
    ['A second door', 'Old men at Giza say the Great Pyramid keeps a door the robbers never found. Walk its north face and look for a stone darker than its neighbours, scratched with an eye.', 'tomb', 'You have found it, and taken what was there.'],
    ['The silver mask', 'They say the king’s chamberlain has a task for one who has proved themself on eight errands, and a strange reward.', 'mask', 'The mask is yours. V puts it on.'],
    ['The sea wolves', 'Pirates carry their takings with them. A bold sailor who boards one comes home heavier.'],
    ['Above the monastery', 'At Mount Sinai the monks cut steps up the mountain east of their walls. Few pilgrims climb to the little chapel at the end.'],
    ['The hermits of Carmel', 'Lamps burn before the caves where Elijah is said to have prayed, on the western side of the mountain.'],
  ];
  // pictures come from images.js, shared with the shop, market and shipyard windows
  const picture = Images.for;

  const group = g => g.stack ? 'food' : g.slot === 'weapon' || g.slot === 'bow' || g.slot === 'lance' ? 'weapon' : g.slot === 'armour' || g.slot === 'shield' ? 'armour' : g.slot === 'mount' ? 'mount' : 'clothes';
  const region = ([x, z]) => x > 4700 ? 'Iraq and Baghdad'
    : x > 1150 || (x < -1400 && z > 1900) ? (z < -1950 || (x > 2100 && z < -1500) ? 'Syria and the north' : 'Jordan and the east')
    : x < -1900 ? 'Egypt and Sinai' : x > -260 && x < 130 && z > -240 && z < 140 ? 'In Jerusalem'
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
      out.push('Harbours and shipyards');
      for (const q of QUAYS) add(`${q.name} harbour`, [['span', q.note || (q.great ? 'A great port: long moles, lantern towers and ships riding at anchor. Your ship waits here.' : q.size === 2 ? 'A busy port with a stone mole and a lantern tower. Your ship waits here.' : 'A pier, and your ship waiting at it.')], ['em', far(q.end)]], [q.end, `${q.name} harbour`]);
      if (typeof SHIPYARDS !== 'undefined') for (const y of SHIPYARDS) add(`${y.town} shipyard`, [['span', 'Slipways, timber and a pitch cauldron. Press F here to buy a ship or trade in the one you sail.'], ['em', far([y.x, y.z])]], [[y.x, y.z], `${y.town} shipyard`]);
      if (typeof Portage !== 'undefined') {
        out.push('Ship portage across Sinai');
        for (const s of Portage.stations) add(s.title, [['span', s.note], ['em', far([s.x, s.z])]], [[s.x, s.z], s.title]);
      }
      for (const name of ['In Jerusalem', 'Around Jerusalem', 'North: Acre and Galilee', 'South: Hebron and the desert', 'Jordan and the east', 'Syria and the north', 'Iraq and Baghdad', 'Egypt and Sinai']) {
        out.push(name);
        for (const l of LANDMARKS.filter(l => !l.portage && region(l.at) === name).sort((a, b) => dist(a.at) - dist(b.at))) add(l.name, [['span', l.note], ['em', far(l.at)]], [l.at, l.name]);
      }
      return out;
    }
    if (id === 'ships') {
      add(`Your ship: ${Boats.shipName()}`, [['span', `Her hold takes ${Boats.capacity()} loads. Board her at the end of any harbour pier; buy another at a shipyard.`], ['em', 'F at a harbour boards her. F at a yard opens the shipwright\'s list.']]);
      if (typeof Portage !== 'undefined') {
        add('Sinai ship portage', [['span', 'Two shore stations carry your ship across Sinai in a moment, with you, your horse, your pack and her whole hold.'], ['span', 'Stand by the timber cradle beside the quay and press F to take her apart and rebuild her afloat at the other station. Then walk to the quay end and press F to board as usual.']]);
        for (const s of Portage.stations) add(s.title, [['span', s.note], ['em', far([s.x, s.z])]], [[s.x, s.z], s.title]);
      }
      for (const [key, d] of Object.entries(Boats.ships)) add(d.name, [['span', d.about], ['span', `${d.price ? `${d.price} silver at a shipyard` : 'You begin with her'}  ·  hold ${d.cap} loads  ·  speed ${Math.round((d.top || 0.82) * 100)}%${d.oars ? '  ·  rowed with oars' : ''}`], ['em', key === Boats.shipId ? 'This is your ship' : '']]);
      for (const y of SHIPYARDS) add(`${y.town} shipyard`, [['span', 'The shipwright builds and sells ships here, and takes your old one in part exchange.'], ['em', far([y.x, y.z])]], [[y.x, y.z], `${y.town} shipyard`]);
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
      for (const h of Homes.houses) add(h.name, [['span', `${h.price} silver  ·  ${['One snug room', 'A good room', 'A large hall'][h.size]}`], ['em', Homes.mine(h.id) ? 'Yours' : '']], [h.step, h.name]);
      for (const [k, f] of Object.entries(FURNITURE)) add(f.name, [['span', `${f.price} silver  ·  press P inside your house`], ['em', Quests.store.furniture?.[k] ? `${Quests.store.furniture[k]} waiting to be set out` : '']]);
      return out;
    }
    for (const [k, g] of Object.entries(GOODS)) {
      if (group(g) !== id) continue;
      const seller = Object.entries(PEOPLE).find(([, w]) => w.stock?.includes(k));
      if (!seller) continue;   // nobody sells it (yet), so there is no shop to point at
      const [who_, who] = seller;
      const have = g.stack ? (Gear.count(k) ? `You carry ${Gear.count(k)} of ${g.stack}.` : '') : Quests.owns(k) ? 'You own this.' : '';
      add(g.name, [['span', g.about], ['span', `${g.price} silver from ${who.name}, ${WHERE[who_]}`], ['em', have || (Quests.state.silver >= g.price ? 'You can afford this.' : '')]], [who.at, who.name]);
    }
    if (id === 'clothes') {
      const at = PEOPLE.aymar.at, done = Quests.state.done.length;
      add('Silver mask', [['span', 'Not for sale. After eight other errands, Aymar the king’s chamberlain at the Tower of David asks for your help. Finish his errand to win it, then press V.'],
        ['em', Quests.owns('mask') ? 'You own this.' : `Errands finished: ${done} of 8.`]], [at, 'Aymar']);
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
