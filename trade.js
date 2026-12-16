'use strict';
/* The caravan and sea trade. Load goods where they are made, carry them by camel and by ship to where they are
   wanted, and sell. Each town has its own makers and wants, prices drift a little every day, and buying or
   selling moves the price until the market settles. Your camel and your ship both add room in the hold. */
const Trade = (() => {
  // what travels, what it is worth in an ordinary market, and the picture that goes with it
  const WARES = {
    wheat:   { name: 'Wheat', base: 5, kind: 'wheat', about: 'The bread of every table. The Nile, the Hauran and the river plains grow it.' },
    salt:    { name: 'Salt', base: 6, kind: 'salt', about: 'Cut from the Salt Sea and raked from the pans of the coast.' },
    dates:   { name: 'Dates', base: 7, kind: 'dates', about: 'Sweet fruit of the oases, the Jordan valley and the palms of Iraq.' },
    fish:    { name: 'Dried fish', base: 9, kind: 'fish', about: 'Salted and dried for the road: Galilee, the Nile and the Red Sea.' },
    oil:     { name: 'Olive oil', base: 11, kind: 'oil', about: 'Pressed in the hill towns for lamps, cooking and soap.' },
    pottery: { name: 'Pottery', base: 12, kind: 'pottery', about: 'Jars and bowls of Gaza, Egypt and the workshops of Iraq.' },
    bitumen: { name: 'Bitumen', base: 13, kind: 'bitumen', about: 'Black pitch from the pits of Hit, used to caulk boats and seal jars.' },
    honey:   { name: 'Honey', base: 14, kind: 'honey', about: 'Wild honey of the Galilee hills and the gardens of Nablus.' },
    nuts:    { name: 'Nuts', base: 14, kind: 'nuts', about: 'Pistachios of Aleppo and walnuts of the Damascus orchards.' },
    soap:    { name: 'Olive soap', base: 15, kind: 'soap', about: 'Olive oil and lye, cut in bars and stamped in Nablus, Damascus and Aleppo.' },
    sugar:   { name: 'Sugar', base: 17, kind: 'sugar', about: 'Cane sugar from the mills of the Euphrates, the Syrian gardens and the Nile.' },
    glass:   { name: 'Glass', base: 20, kind: 'glass', about: 'Blown from sand and ash at Hebron, Damascus and Baghdad.' },
    linen:   { name: 'Fine linen', base: 22, kind: 'linen', about: 'Flax of the Nile, spun and woven in Damietta and the Egyptian towns.' },
    rugs:    { name: 'Woven rugs', base: 26, kind: 'rugs', about: 'Carpets from the desert looms and the Syrian towns.' },
    copper:  { name: 'Copper', base: 30, kind: 'copper', about: 'Ingots from the mines of the hills beyond the Jordan.' },
    spices:  { name: 'Spices', base: 34, kind: 'spices', about: 'Pepper and cinnamon, carried up the Red Sea to Alexandria and sold on from there.' },
    silk:    { name: 'Syrian silk', base: 38, kind: 'silk', about: 'Silk and brocade of Damascus, Aleppo and Baghdad, woven and dyed by hand.' },
    incense: { name: 'Frankincense', base: 40, kind: 'incense', about: 'From Arabia, through Gaza, Petra and the oasis of Palmyra.' },
    porcelain: { name: 'Chinese porcelain', base: 85, kind: 'pottery', about: 'Blue-and-white vases carried from the far east to Baghdad. A rare good that shows your reach.' },
    amber:   { name: 'Baltic amber', base: 70, kind: 'glass', about: 'Warm golden amber from the northern seas, sold in Alexandria. A rare good and a status item.' },
    musk:    { name: 'Arabian musk', base: 90, kind: 'incense', about: 'A tiny flask of rare perfume from Arabia, sold in Petra. A rare good and a status item.' },
  };
  const RARE = ['porcelain', 'amber', 'musk'];
  // for each town: what is made there (exports: cheap and plentiful) and what it lacks (imports: dear)
  const MARKETS = {
    'Jerusalem':  { makes: ['soap', 'pottery'], wants: ['wheat', 'spices', 'linen', 'glass', 'incense', 'silk', 'sugar', 'nuts'] },
    'Jaffa':      { makes: ['oil', 'wheat'], wants: ['spices', 'linen', 'glass', 'incense', 'copper', 'silk', 'sugar', 'honey'] },
    'Acre':       { makes: ['sugar', 'oil', 'soap'], wants: ['spices', 'incense', 'linen', 'copper', 'dates', 'salt', 'silk', 'nuts', 'honey'] },
    'Lydda':      { makes: ['oil', 'wheat'], wants: ['glass', 'salt', 'linen', 'soap', 'copper', 'spices'] },
    'Ramla':      { makes: ['oil', 'wheat', 'soap'], wants: ['linen', 'glass', 'spices', 'salt', 'silk', 'copper'] },
    'Bayt Jibrin': { makes: ['oil', 'wheat'], wants: ['glass', 'salt', 'soap', 'fish', 'linen'] },
    'Ascalon':    { makes: ['dates', 'wheat', 'pottery'], wants: ['oil', 'linen', 'copper', 'spices', 'silk', 'glass'] },
    'Gaza':       { makes: ['incense', 'dates', 'pottery'], wants: ['soap', 'glass', 'wheat', 'linen', 'copper', 'silk', 'oil'] },
    'Hebron':     { makes: ['glass', 'oil', 'dates'], wants: ['wheat', 'spices', 'linen', 'salt', 'soap', 'copper', 'silk'] },
    'Nablus':     { makes: ['soap', 'oil', 'honey'], wants: ['wheat', 'dates', 'salt', 'fish', 'glass', 'spices', 'pottery', 'nuts'] },
    'Nazareth':   { makes: ['oil', 'wheat', 'honey'], wants: ['soap', 'glass', 'fish', 'linen', 'pottery', 'salt'] },
    'Capernaum':  { makes: ['fish', 'wheat'], wants: ['oil', 'soap', 'glass', 'salt', 'pottery'] },
    'Nain':       { makes: ['oil', 'wheat'], wants: ['fish', 'soap', 'salt', 'glass', 'pottery'] },
    'Tiberias':   { makes: ['fish', 'wheat'], wants: ['spices', 'linen', 'soap', 'copper', 'oil', 'glass'] },
    'El Arish':   { makes: ['dates', 'salt'], wants: ['wheat', 'oil', 'pottery', 'soap', 'fish'] },
    'Pelusium':   { makes: ['salt', 'fish'], wants: ['oil', 'soap', 'glass', 'wheat', 'linen', 'pottery', 'spices'] },
    'Damietta':   { makes: ['linen', 'fish', 'wheat'], wants: ['spices', 'incense', 'glass', 'soap', 'silk', 'copper'] },
    'Bilbeis':    { makes: ['wheat', 'dates'], wants: ['glass', 'soap', 'linen', 'spices', 'copper', 'silk', 'sugar'] },
    'Cairo':      { makes: ['linen', 'pottery', 'sugar'], wants: ['soap', 'oil', 'incense', 'spices', 'copper', 'glass', 'silk', 'bitumen', 'musk', 'porcelain'] },
    'Fustat':     { makes: ['glass', 'pottery', 'linen'], wants: ['oil', 'incense', 'soap', 'copper', 'spices', 'silk', 'sugar', 'nuts'] },
    'Giza':       { makes: ['wheat', 'dates'], wants: ['soap', 'salt', 'fish', 'oil', 'pottery', 'linen', 'honey'] },
    'Alexandria': { makes: ['spices', 'linen', 'amber'], wants: ['soap', 'oil', 'dates', 'wheat', 'copper', 'rugs', 'glass', 'silk', 'sugar', 'honey', 'porcelain', 'musk'] },
    'Kerak':      { makes: ['salt', 'copper', 'rugs'], wants: ['spices', 'linen', 'wheat', 'oil', 'glass', 'fish', 'silk', 'sugar'] },
    'Beersheba':  { makes: ['incense', 'dates', 'rugs'], wants: ['wheat', 'oil', 'pottery', 'soap', 'fish', 'glass', 'linen'] },
    'Gadara':     { makes: ['oil', 'wheat'], wants: ['spices', 'linen', 'glass', 'soap', 'silk', 'fish', 'sugar'] },
    'Jerash':     { makes: ['oil', 'pottery'], wants: ['spices', 'silk', 'glass', 'incense', 'copper', 'sugar', 'linen', 'bitumen'] },
    'Amman':      { makes: ['wheat', 'oil', 'rugs'], wants: ['silk', 'spices', 'linen', 'glass', 'copper', 'sugar', 'bitumen'] },
    'Madaba':     { makes: ['wheat', 'oil', 'pottery'], wants: ['silk', 'spices', 'linen', 'fish', 'glass', 'sugar', 'honey'] },
    'Petra':      { makes: ['incense', 'dates', 'rugs', 'musk'], wants: ['wheat', 'oil', 'silk', 'glass', 'linen', 'soap', 'copper', 'sugar', 'porcelain', 'amber'] },
    'Ayla':       { makes: ['dates', 'fish', 'incense'], wants: ['wheat', 'oil', 'linen', 'glass', 'silk', 'soap', 'copper', 'sugar', 'bitumen'] },
    'Bosra':      { makes: ['wheat', 'oil', 'rugs'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'bitumen', 'sugar'] },
    'Damascus':   { makes: ['silk', 'sugar', 'soap', 'glass', 'nuts'], wants: ['spices', 'incense', 'linen', 'copper', 'bitumen', 'wheat', 'dates', 'fish'] },
    'Homs':       { makes: ['wheat', 'sugar', 'oil'], wants: ['silk', 'spices', 'linen', 'glass', 'bitumen', 'copper', 'dates', 'soap'] },
    'Hama':       { makes: ['wheat', 'sugar', 'pottery'], wants: ['silk', 'spices', 'linen', 'oil', 'glass', 'bitumen', 'dates', 'copper'] },
    'Aleppo':     { makes: ['silk', 'soap', 'rugs', 'nuts'], wants: ['spices', 'linen', 'glass', 'incense', 'sugar', 'bitumen', 'copper', 'wheat', 'dates'] },
    'Palmyra':    { makes: ['incense', 'dates', 'rugs'], wants: ['silk', 'spices', 'wheat', 'oil', 'glass', 'linen', 'copper', 'sugar'] },
    'Raqqa':      { makes: ['sugar', 'wheat'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'bitumen', 'dates', 'pottery'] },
    'Hit':        { makes: ['bitumen'], wants: ['wheat', 'oil', 'dates', 'linen', 'silk', 'soap', 'fish', 'sugar', 'pottery'] },
    'Anbar':      { makes: ['wheat', 'dates'], wants: ['silk', 'spices', 'linen', 'glass', 'sugar', 'soap', 'copper', 'pottery', 'bitumen'] },
    'Baghdad':    { makes: ['silk', 'glass', 'sugar', 'pottery', 'porcelain'], wants: ['spices', 'linen', 'incense', 'copper', 'bitumen', 'soap', 'dates', 'wheat', 'rugs', 'nuts', 'honey', 'amber', 'musk'] },
    'Samarra':    { makes: ['pottery', 'wheat'], wants: ['silk', 'spices', 'linen', 'bitumen', 'oil', 'dates', 'glass', 'sugar', 'copper'] },
    'Karbala':    { makes: ['dates', 'rugs'], wants: ['silk', 'spices', 'bitumen', 'linen', 'sugar', 'glass', 'wheat', 'honey'] },
    'Kufa':       { makes: ['wheat', 'dates', 'pottery'], wants: ['silk', 'spices', 'linen', 'bitumen', 'sugar', 'soap', 'copper', 'glass'] },
    'Najaf':      { makes: ['dates', 'rugs'], wants: ['silk', 'spices', 'bitumen', 'linen', 'sugar', 'glass', 'wheat', 'honey'] },
  };
  const LOADS = { camel: 10, dromedary: 7 };

  const data = () => { const s = Quests.store; s.cargo ||= {}; return s.cargo; };
  const carried = () => Object.values(data()).reduce((n, c) => n + c.n, 0);
  const camel = () => { const g = Gear.worn('mount'); return g?.camel ? g : null; };
  const camelNear = () => !!camel() && (Shop.mounted || (Shop.horse && Shop.horse.root.position.distanceTo(player.model.root.position) < 30));
  const hasQuay = town => typeof QUAYS !== 'undefined' && QUAYS.some(q => q.name === town);
  const shipHere = town => hasQuay(town) && typeof Boats !== 'undefined' && Boats.atPort && Boats.atPort(town);
  function capacity(town) {
    const m = camelNear() ? LOADS[camel().id] : 0, s = shipHere(town) ? (Boats.capacity() || 0) : 0;
    return { camel: m, ship: s, total: m + s };
  }
  const room = town => Math.max(0, capacity(town).total - carried());

  // the market moves a little each day, and each ware has its own drift in each town
  const day = () => Math.floor(Date.now() / 86400000);
  const record = () => { const s = Quests.store; s.market ||= {}; return s.market; };
  const shiftOf = (town, k) => { const r = record()[town + '|' + k]; return r && r.d === day() ? r.n : 0; };
  function shift(town, k, add) {
    const key = town + '|' + k, r = record(), cur = r[key] && r[key].d === day() ? r[key].n : 0;
    r[key] = { d: day(), n: clamp(cur + add, -0.3, 0.3) };
  }
  const lean = (town, k) => { const m = MARKETS[town]; return !m ? 1 : m.makes.includes(k) ? 0.58 : m.wants.includes(k) ? 1.55 : 1; };
  function basePrice(town, k) {
    let n = day();
    for (const c of town + k) n = (n * 31 + c.charCodeAt(0)) % 100003;
    const drift = 0.93 + (n % 15) * 0.01, ev = typeof Events !== 'undefined' && Events.marketTown === town ? 1.1 : 1;
    return Math.max(1, Math.round(WARES[k].base * lean(town, k) * drift * ev * (1 + shiftOf(town, k))));
  }
  function price(town, k) {
    const base = basePrice(town, k);
    return typeof Rep !== 'undefined' ? Rep.marketBuy(base) : base;   // reputation changes what a merchant asks
  }
  function fetches(town, k) {
    const ev = typeof Events !== 'undefined' && Events.marketTown === town ? 1.2 : 1;
    const base = Math.max(1, Math.floor(basePrice(town, k) * 0.86 * ev));
    return typeof Rep !== 'undefined' ? Rep.marketSell(base) : base;   // and what a merchant pays
  }
  // only towns that exist on the map (guards against stray keys)
  const TOWN_NAMES = new Set(TOWNS.map(t => t.name));
  // the best markets to carry a ware to, apart from the town you stand in
  const bestDests = (k, from, n = 2) => Object.keys(MARKETS).filter(t => t !== from && TOWN_NAMES.has(t))
    .map(t => [t, fetches(t, k)]).sort((a, b) => b[1] - a[1]).slice(0, n);
  const best = (k, from, n = 2) => bestDests(k, from, n).map(([t]) => t).join(', ');

  function maxBuy(town, k) {
    const p = price(town, k);
    return Math.max(0, Math.min(room(town), Math.floor(Quests.state.silver / p)));
  }
  function buy(town, k, n = 1) {
    if (typeof Prayer !== 'undefined' && Prayer.closed) { say('The market is closed for prayer', 1.8); return 0; }
    const p = price(town, k), c = data();
    let got = 0;
    for (let i = 0; i < n; i++) {
      if (room(town) <= 0 || Quests.state.silver < p || !Quests.spend(p)) break;
      const h = c[k] ||= { n: 0, paid: 0 };
      h.n++; h.paid += p; got++;
    }
    if (got) {
      shift(town, k, got * 0.014);
      const st = typeof Cosmetics !== 'undefined' ? Cosmetics.stats() : (Quests.store.stats ||= {});
      st.bought = (st.bought || 0) + got;
      if (RARE.includes(k)) { const c = Quests.store.cos ||= {}; c.rare ||= []; if (!c.rare.includes(k)) c.rare.push(k); }
      Quests.save(); Sound.buy();
      if (typeof floatText === 'function') floatText(`Bought ${WARES[k].name} × ${got}`, '#ffe2a0');
    }
    return got;
  }
  function sell(town, k, n = 1) {
    if (typeof Prayer !== 'undefined' && Prayer.closed) { say('The market is closed for prayer', 1.8); return 0; }
    const c = data(), p = fetches(town, k);
    let sold = 0;
    while (sold < n && c[k] && c[k].n > 0) {
      c[k].paid -= c[k].paid / c[k].n;
      if (--c[k].n <= 0) delete c[k];
      Quests.earn(p); sold++;
    }
    if (sold) {
      shift(town, k, -sold * 0.014);
      const st = typeof Cosmetics !== 'undefined' ? Cosmetics.stats() : (Quests.store.stats ||= {});
      st.sold = (st.sold || 0) + sold; st.soldValue = (st.soldValue || 0) + sold * p;
      if (typeof Rep !== 'undefined' && Rep.onFairTrade) Rep.onFairTrade(sold, town);
      Quests.save(); Sound.coin();
      if (typeof floatText === 'function') floatText(`Sold ${WARES[k].name} × ${sold}  +${sold * p} silver`, '#ffd76a');
      if (typeof Tutorial !== 'undefined') Tutorial.onEvent('sold', { k, n: sold, p });
    }
    return sold;
  }

  function el(tag, props, parent) {
    const node = Object.assign(document.createElement(tag), props);
    parent?.append(node);
    return node;
  }
  let filt = 'all', amt = '1', order = 'useful';
  function whyNot(town) {
    if (!camel()) return hasQuay(town)
      ? 'You have no pack animal yet. A camel carries goods overland; your ship carries them by sea. Shimon the horse dealer on David Street sells camels.'
      : 'You need a camel to carry goods. Shimon the horse dealer on David Street sells them.';
    return 'Your camel is not here. Close this, press H to call it, and wait for it to come.';
  }
  const tabsList = [['all', 'All wares'], ['exports', 'Exports'], ['imports', 'Imports'], ['cargo', 'My cargo']];
  const orders = [['useful', 'Best for trading'], ['cheap', 'Cheapest to buy'], ['dear', 'Best to sell here'], ['az', 'Name A–Z']];
  const amounts = [['1', '1'], ['5', '5'], ['10', '10'], ['all', 'All']];

  function draw(town) {
    const held = data(), m = MARKETS[town], cap = capacity(town), used = carried(), roomNow = Math.max(0, cap.total - used);
    const oldList = $('talkBody').querySelector('ul.wareList'), keepScroll = oldList ? oldList.scrollTop : 0;
    const body = document.createDocumentFragment();
    // who and what this market is
    const head = el('div', { className: 'tradeHead' }, body);
    head.append(Images.el('market', 'pic'));
    const info = el('div', {}, head), t = TOWNS.find(t => t.name === town);
    el('b', { textContent: `${town} market` }, info);
    const chips = el('div', { className: 'chips' }, info);
    el('span', { className: 'chipLabel', textContent: 'Exports:' }, chips);
    if (m.makes.length) for (const k of m.makes) el('span', { className: 'chip exp', textContent: WARES[k].name, title: `Made here: ${WARES[k].name} is cheap to buy here` }, chips);
    else el('span', { className: 'chip none', textContent: 'Nothing made here' }, chips);
    el('span', { className: 'chipLabel', textContent: 'Imports:' }, chips);
    if (m.wants.length) for (const k of m.wants) el('span', { className: 'chip imp', textContent: WARES[k].name, title: `Wanted here: ${WARES[k].name} sells high here` }, chips);
    else el('span', { className: 'chip none', textContent: 'Nothing in demand' }, chips);
    // purse, cargo and pack animals
    const bar = el('div', { className: 'tradeBar' }, body);
    const purse = el('span', {}, bar);
    purse.append('Purse: ');
    el('b', { className: 'purseNow', textContent: `${Quests.state.silver} silver` }, purse);
    const cw = el('div', { className: 'cargoWrap' }, bar);
    el('span', { textContent: cap.total ? `Cargo ${used} / ${cap.total}` : `Cargo ${used}` }, cw);
    const meter = el('div', { className: 'cargoBar', title: 'Room in your packs and holds' }, cw);
    el('i', { style: `width:${cap.total ? Math.round(100 * Math.min(1, used / cap.total)) : 0}%` }, meter);
    const how = [];
    if (cap.camel) how.push(`Camel: ${cap.camel} loads`);
    if (cap.ship) how.push(`Ship: ${cap.ship} loads`);
    if (how.length) el('span', { className: 'muted', textContent: `(${how.join(' + ')})` }, bar);
    if (!cap.total) el('div', { className: 'tradeNote', textContent: whyNot(town) }, body);
    if (used) {
      let worth = 0, cost = 0;
      for (const [k, h] of Object.entries(held)) { worth += fetches(town, k) * h.n; cost += h.paid; }
      const diff = worth - cost;
      el('div', { className: 'tradeNote good', textContent: `Your cargo: you paid ${Math.round(cost)} silver; here it sells for ${worth} silver (${diff >= 0 ? '+' : ''}${diff}).` }, body);
    }
    if (typeof Events !== 'undefined' && Events.marketTown === town) el('div', { className: 'tradeNote good', textContent: 'Market day! Buyers crowd the square and pay a fifth more today.' }, body);
    // ways to sort and filter
    const tools = el('div', { className: 'tradeTools' }, body);
    const tabs = el('div', { className: 'tabs' }, tools);
    for (const [id, label] of tabsList) el('button', { type: 'button', textContent: label, 'aria-pressed': String(filt === id), onclick: () => { filt = id; draw(town); } }, tabs);
    const orderLabel = el('label', {}, tools);
    orderLabel.append('Order ');
    const sel = el('select', { 'aria-label': 'Order of wares' }, orderLabel);
    for (const [id, label] of orders) { const o = el('option', { value: id, textContent: label }, sel); if (order === id) o.selected = true; }
    sel.onchange = () => { order = sel.value; draw(town); };
    const amtBox = el('div', { className: 'amt' }, tools);
    amtBox.append('Each press:');
    for (const [id, label] of amounts) el('button', { type: 'button', textContent: label, 'aria-pressed': String(amt === id), title: id === 'all' ? 'Buy or sell as many as you can' : `Trade ${label} at a time`, onclick: () => { amt = id; draw(town); } }, amtBox);

    // the wares
    const list = el('ul', { className: 'wareList' }, body);
    const keys = Object.keys(WARES).filter(k => filt === 'all' || (filt === 'exports' && m.makes.includes(k)) || (filt === 'imports' && m.wants.includes(k)) || (filt === 'cargo' && held[k]));
    const buyP = k => price(town, k), sellP = k => fetches(town, k);
    const group = k => held[k] ? 0 : m.makes.includes(k) ? 1 : m.wants.includes(k) ? 2 : 3;
    if (order === 'useful') keys.sort((a, b) => group(a) - group(b) || WARES[a].name.localeCompare(WARES[b].name));
    else if (order === 'cheap') keys.sort((a, b) => buyP(a) - buyP(b));
    else if (order === 'dear') keys.sort((a, b) => sellP(b) - sellP(a));
    else keys.sort((a, b) => WARES[a].name.localeCompare(WARES[b].name));
    if (!keys.length) el('li', { className: 'wareEmpty', textContent: filt === 'cargo' ? 'Your packs and holds are empty. Buy goods at their home towns and carry them to places that want them.' : 'Nothing of that sort here today.' }, list);
    for (const k of keys) {
      const w = WARES[k], bp = buyP(k), sp = sellP(k), have = held[k], made = m.makes.includes(k), wanted = m.wants.includes(k);
      const li = el('li', { className: 'ware' + (have ? ' carrying' : '') }, list);
      li.append(Images.el(w.kind, 'pic'));
      const words = el('div', { className: 'wareInfo' }, li);
      const title = el('b', {}, words);
      el('span', { textContent: w.name }, title);
      if (made) el('span', { className: 'chip exp', textContent: 'Export', title: 'Made here — cheap and plentiful' }, title);
      if (wanted) el('span', { className: 'chip imp', textContent: 'Import', title: 'Wanted here — sells high' }, title);
      if (RARE.includes(k)) el('span', { className: 'chip imp', textContent: 'Rare', title: 'Rare good from a far town: it becomes a status item in your collection' }, title);
      if (have) el('span', { className: 'had', textContent: `×${have.n} in cargo` }, title);
      el('span', { className: 'about', textContent: w.about }, words);
      const avg = have ? Math.round(have.paid / have.n) : 0, gain = have ? sp - avg : 0;
      const line = el('em', { className: 'neutral' }, words);
      line.append(`Buy ${bp} silver · Sell ${sp} silver here · `);
      const dests = bestDests(k, town, 1);
      if (!dests.length) line.append('No other market known.');
      else if (sp >= dests[0][1]) line.append('Best sale is here.');
      else line.append('Best sale: ', Object.assign(document.createElement('span'), { className: 'best', textContent: `${dests[0][0]} (${dests[0][1]} silver)` }));
      if (have) {
        const profit = el('em', { className: gain > 0 ? '' : gain < 0 ? 'loss' : 'neutral' }, words);
        profit.textContent = `You paid ${avg} a load · ${gain >= 0 ? '+' : ''}${gain} each if sold here`;
      }
      const acts = el('div', { className: 'wareActs' }, li);
      const maxB = maxBuy(town, k);
      const want = amt === 'all' ? maxB : Math.min(+amt, maxB);
      const buyLabel = amt === 'all' ? (maxB ? `Buy all (${maxB})` : 'Buy all') : (maxB > 0 ? `Buy ${want}` : `Buy ${amt}`);
      const bb = el('button', { type: 'button', textContent: buyLabel, disabled: maxB < 1 }, acts);
      bb.title = maxB < 1
        ? (!roomNow ? 'No room in your packs or hold' : Quests.state.silver < bp ? 'Not enough silver' : 'You cannot buy this here')
        : `Costs ${want * bp} silver${want < +amt && amt !== 'all' ? ` — you can only buy ${want} now` : ''}`;
      bb.onclick = () => { buy(town, k, want); draw(town); };
      if (have) {
        const sq = amt === 'all' ? have.n : Math.min(+amt, have.n);
        const sb = el('button', { type: 'button', className: 'sell', textContent: amt === 'all' ? `Sell all (${have.n})` : `Sell ${sq}` }, acts);
        sb.title = `You get ${sq * sp} silver`;
        sb.onclick = () => { sell(town, k, sq); draw(town); };
      }
    }
    $('talkText').textContent = '';
    $('talkBody').replaceChildren(body);
    const fresh = $('talkBody').querySelector('ul.wareList');
    if (fresh) fresh.scrollTop = keepScroll;
  }
  function open(town) {
    if (typeof Prayer !== 'undefined' && Prayer.closed) { say(`The market of ${town} is closed for prayer`, 2); return; }
    if (!MARKETS[town]) return;
    filt = 'all'; amt = '1'; order = 'useful';
    Quests.show(`The market of ${town}`, '', [['Close']]);
    $('talk').classList.add('pack', 'trade');
    draw(town);
  }

  /* ---------- where the markets are ---------- */
  const spots = TOWNS.filter(t => MARKETS[t.name]).map(t => ({ town: t.name, x: t.x, z: t.z }));
  // on David Street, a short walk before the Road Bandit, so the first market trip is not a fight
  spots.push({ town: 'Jerusalem', x: -64, z: 12.5 });
  // a pair of scales on a post marks each one
  for (const s of spots) {
    const g = new THREE.Group(), wood = { map: 'wood' };
    // beside the way, not in it
    const [x, z] = [[2.6, 2.6], [-2.6, 2.6], [2.6, -2.6], [-2.6, -2.6], [0, 2.8]].map(([a, b]) => [s.x + a, s.z + b])
      .find(([px, pz]) => !insideSolid(new THREE.Vector3(px, height(px, pz) + 0.5, pz), 0.4)) || [s.x, s.z];
    g.position.set(x, height(x, z), z);
    mesh(box(0.14, 2.3, 0.14), 0x5a3a1c, g, 0, 1.15, 0, wood);
    mesh(box(1.3, 0.09, 0.09), 0x5a3a1c, g, 0, 2.25, 0, wood);
    for (const side of [-0.58, 0.58]) {
      mesh(box(0.015, 0.55, 0.015), 0x3a2a1a, g, side, 1.95, 0);
      mesh(cyl(0.24, 0.16, 0.08, 14), 0xc9a45c, g, side, 1.65, 0, STEEL);
    }
    for (const [dx, c] of [[-0.5, 0xb59a6a], [0.1, 0x8a6a42], [0.55, 0xa8432f]]) mesh(ball(0.3, 12).scale(1, 0.75, 1), c, g, dx, 0.2, 0.45, { map: 'cloth' });
    scene.add(g);
    s.mark = g;
    solid(x, z, 0.3, 0.3, height(x, z) + 2.3);
  }
  spotSources.push(() => {
    const p = player.model.root.position;
    for (const s of spots) s.mark.visible = Math.hypot(s.x - p.x, s.z - p.z) < 160;
    const closed = typeof Prayer !== 'undefined' && Prayer.closed;
    const friday = typeof Prayer !== 'undefined' && Prayer.friday;
    return spots.map(s => ({ x: s.x, z: s.z, r: 4,
      label: closed ? `${s.town} market — closed for prayer` : friday ? `F: trade at the Friday market of ${s.town}` : `F: trade at the market of ${s.town}`,
      act: () => open(s.town) }));
  });

  return { open, carried, price, fetches, WARES, MARKETS, spots, capacity, buy, sell, best, maxBuy, cargo: () => data(), RARE };
})();
