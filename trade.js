'use strict';
/* The caravan and sea trade. Load goods where they are made, carry them by camel and by ship to where they are
   wanted, and sell. Each town has its own makers and wants, prices drift a little every day, and buying or
   selling moves the price until the market settles. Your camel and your ship both add room in the hold. */
const Trade = (() => {
  // what travels, what it is worth in an ordinary market, and the picture that goes with it
  const WARES = {
    wheat:   { name: 'Wheat', base: 5, kind: 'wheat', about: 'The bread of every table. Egypt and the plains grow it.' },
    salt:    { name: 'Salt', base: 6, kind: 'salt', about: 'From the Salt Sea and the pans of the coast.' },
    dates:   { name: 'Dates', base: 7, kind: 'dates', about: 'Sweet fruit of the oases and the Jordan valley.' },
    fish:    { name: 'Dried fish', base: 9, kind: 'fish', about: 'Salted and dried for the road: Galilee and the Nile.' },
    oil:     { name: 'Olive oil', base: 11, kind: 'oil', about: 'Pressed in Nablus and Hebron; lamps and cooking both want it.' },
    soap:    { name: 'Nabulsi soap', base: 13, kind: 'soap', about: 'Olive oil and lye, cut in bars and stamped in Nablus.' },
    pottery: { name: 'Pottery', base: 12, kind: 'pottery', about: 'Jars and bowls of Gaza and the Nile.' },
    glass:   { name: 'Hebron glass', base: 19, kind: 'glass', about: 'Blown from sand and ash at Hebron, green and blue.' },
    linen:   { name: 'Fine linen', base: 22, kind: 'linen', about: 'Flax of the Nile, spun and woven in Egypt.' },
    rugs:    { name: 'Woven rugs', base: 26, kind: 'rugs', about: 'Carpets from the desert looms and the Syrian towns.' },
    copper:  { name: 'Copper', base: 30, kind: 'copper', about: 'Ingots from the hills beyond the Jordan.' },
    spices:  { name: 'Spices', base: 34, kind: 'spices', about: 'Pepper and cinnamon, carried up the Red Sea and the Nile to Alexandria.' },
    incense: { name: 'Frankincense', base: 40, kind: 'incense', about: 'From Arabia, through Gaza and Kerak.' },
    sugar:   { name: 'Sugar', base: 17, kind: 'sugar', about: 'Cane sugar from the mills of the Euphrates and the gardens of Syria.' },
    silk:    { name: 'Syrian silk', base: 38, kind: 'silk', about: 'Silk and brocade of Damascus and Baghdad, woven and dyed by hand.' },
    bitumen: { name: 'Bitumen', base: 13, kind: 'bitumen', about: 'Black pitch from the pits of Hit, used to caulk boats and seal jars.' },
  };
  // for each town: what is made there (cheap) and what it wants (dear)
  const MARKETS = {
    'Jerusalem':  { makes: [], wants: ['wheat', 'salt', 'spices', 'linen', 'glass', 'soap', 'incense'] },
    'Jaffa':      { makes: ['wheat', 'oil', 'soap'], wants: ['spices', 'linen', 'glass', 'incense', 'copper'] },
    'Acre':       { makes: ['glass', 'soap', 'oil', 'wheat'], wants: ['spices', 'incense', 'linen', 'copper', 'dates', 'salt'] },
    'Lydda':      { makes: ['oil', 'wheat'], wants: ['glass', 'salt', 'linen', 'soap'] },
    'Ramla':      { makes: ['oil', 'wheat', 'soap'], wants: ['linen', 'glass', 'spices', 'salt'] },
    'Bayt Jibrin': { makes: ['oil', 'wheat'], wants: ['glass', 'salt', 'soap', 'fish'] },
    'Ascalon':    { makes: ['dates', 'wheat', 'pottery'], wants: ['oil', 'linen', 'copper', 'spices'] },
    'Gaza':       { makes: ['pottery', 'incense', 'dates'], wants: ['soap', 'glass', 'wheat', 'linen'] },
    'Hebron':     { makes: ['glass', 'oil', 'dates'], wants: ['wheat', 'spices', 'linen', 'salt', 'soap'] },
    'Nablus':     { makes: ['soap', 'oil', 'pottery'], wants: ['wheat', 'dates', 'salt', 'fish', 'glass'] },
    'Nazareth':   { makes: ['oil', 'wheat'], wants: ['soap', 'glass', 'fish', 'linen'] },
    'Capernaum':  { makes: ['fish', 'wheat'], wants: ['oil', 'soap', 'glass', 'salt'] },
    'Nain':       { makes: ['oil', 'wheat'], wants: ['fish', 'soap', 'salt'] },
    'Tiberias':   { makes: ['fish', 'wheat'], wants: ['spices', 'linen', 'soap', 'copper', 'oil'] },
    'El Arish':   { makes: ['dates', 'salt'], wants: ['wheat', 'oil', 'pottery'] },
    'Pelusium':   { makes: ['salt', 'fish'], wants: ['oil', 'soap', 'glass', 'wheat'] },
    'Damietta':   { makes: ['linen', 'wheat', 'fish', 'pottery'], wants: ['spices', 'incense', 'glass', 'soap'] },
    'Bilbeis':    { makes: ['wheat', 'dates'], wants: ['glass', 'soap', 'linen', 'spices', 'copper'] },
    'Cairo':      { makes: ['linen', 'pottery'], wants: ['soap', 'oil', 'incense', 'spices', 'copper', 'glass'] },
    'Fustat':     { makes: ['linen', 'pottery', 'glass'], wants: ['oil', 'incense', 'soap', 'copper'] },
    'Giza':       { makes: ['wheat', 'dates'], wants: ['soap', 'salt', 'fish', 'oil'] },
    'Alexandria': { makes: ['spices', 'linen'], wants: ['soap', 'oil', 'dates', 'wheat', 'copper', 'rugs', 'glass'] },
    'Kerak':      { makes: ['salt', 'copper', 'rugs'], wants: ['spices', 'linen', 'wheat', 'oil', 'glass'] },
    'Beersheba':  { makes: ['incense', 'dates'], wants: ['wheat', 'oil', 'pottery', 'soap'] },
    'Gadara':     { makes: ['oil', 'wheat'], wants: ['spices', 'linen', 'glass', 'soap', 'silk'] },
    'Jerash':     { makes: ['pottery', 'oil'], wants: ['spices', 'silk', 'glass', 'incense', 'copper'] },
    'Amman':      { makes: ['wheat', 'oil', 'rugs'], wants: ['silk', 'spices', 'linen', 'glass', 'copper'] },
    'Madaba':     { makes: ['wheat', 'oil', 'pottery'], wants: ['silk', 'spices', 'linen', 'fish'] },
    'Petra':      { makes: ['incense', 'rugs', 'dates'], wants: ['wheat', 'oil', 'silk', 'glass', 'linen', 'soap'] },
    'Ayla':       { makes: ['dates', 'fish', 'incense'], wants: ['wheat', 'oil', 'linen', 'glass', 'silk', 'soap'] },
    'Bosra':      { makes: ['wheat', 'oil', 'rugs'], wants: ['silk', 'spices', 'linen', 'glass', 'soap'] },
    'Damascus':   { makes: ['silk', 'sugar', 'soap', 'rugs', 'glass'], wants: ['spices', 'incense', 'linen', 'copper', 'bitumen', 'wheat'] },
    'Homs':       { makes: ['wheat', 'sugar', 'oil'], wants: ['silk', 'spices', 'linen', 'glass', 'bitumen'] },
    'Hama':       { makes: ['wheat', 'sugar', 'pottery'], wants: ['silk', 'spices', 'linen', 'oil', 'glass'] },
    'Aleppo':     { makes: ['silk', 'soap', 'rugs', 'copper'], wants: ['spices', 'linen', 'glass', 'incense', 'sugar', 'bitumen'] },
    'Palmyra':    { makes: ['incense', 'dates', 'rugs'], wants: ['silk', 'spices', 'wheat', 'oil', 'glass', 'linen'] },
    'Raqqa':      { makes: ['sugar', 'wheat', 'bitumen'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper'] },
    'Hit':        { makes: ['bitumen'], wants: ['wheat', 'oil', 'dates', 'linen', 'silk'] },
    'Anbar':      { makes: ['wheat', 'dates', 'bitumen'], wants: ['silk', 'spices', 'linen', 'glass', 'sugar', 'soap'] },
    'Baghdad':    { makes: ['silk', 'glass', 'sugar', 'pottery', 'rugs'], wants: ['spices', 'linen', 'incense', 'copper', 'bitumen', 'soap', 'dates'] },
    'Samarra':    { makes: ['wheat', 'pottery'], wants: ['silk', 'spices', 'linen', 'bitumen', 'oil'] },
    'Karbala':    { makes: ['dates', 'rugs'], wants: ['silk', 'spices', 'bitumen', 'linen', 'sugar', 'glass'] },
    'Kufa':       { makes: ['wheat', 'dates', 'pottery'], wants: ['silk', 'spices', 'linen', 'bitumen', 'sugar', 'soap'] },
    'Najaf':      { makes: ['dates', 'rugs'], wants: ['silk', 'spices', 'bitumen', 'linen', 'sugar', 'glass'] },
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
  function price(town, k) {
    let n = day();
    for (const c of town + k) n = (n * 31 + c.charCodeAt(0)) % 100003;
    const drift = 0.93 + (n % 15) * 0.01, ev = typeof Events !== 'undefined' && Events.marketTown === town ? 1.1 : 1;
    return Math.max(1, Math.round(WARES[k].base * lean(town, k) * drift * ev * (1 + shiftOf(town, k))));
  }
  function fetches(town, k) {
    const ev = typeof Events !== 'undefined' && Events.marketTown === town ? 1.2 : 1;
    return Math.max(1, Math.floor(price(town, k) * 0.86 * ev));
  }
  const best = (k, from, n = 2) => Object.keys(MARKETS).filter(t => t !== from && !MARKETS[t].makes.includes(k))
    .map(t => [t, fetches(t, k)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(([t]) => t).join(', ');

  function buy(town, k, n = 1) {
    const p = price(town, k), c = data();
    let got = 0;
    for (let i = 0; i < n; i++) {
      if (room(town) <= 0 || Quests.state.silver < p || !Quests.spend(p)) break;
      const h = c[k] ||= { n: 0, paid: 0 };
      h.n++; h.paid += p; got++;
    }
    if (got) { shift(town, k, got * 0.014); Quests.save(); Sound.coin(); }
    return got;
  }
  function sell(town, k, n = 1) {
    const c = data(), p = fetches(town, k);
    let sold = 0;
    while (sold < n && c[k] && c[k].n > 0) {
      c[k].paid -= c[k].paid / c[k].n;
      if (--c[k].n <= 0) delete c[k];
      Quests.earn(p); sold++;
    }
    if (sold) { shift(town, k, -sold * 0.014); Quests.save(); Sound.coin(); }
    return sold;
  }

  function el(tag, props, parent) {
    const node = Object.assign(document.createElement(tag), props);
    parent?.append(node);
    return node;
  }
  let filt = 'all';
  function whyNot(town) {
    if (!camel()) return hasQuay(town) ? 'You have no goods with you. A camel carries goods overland; your ship carries them by sea.' : 'You need a camel to carry goods. The horse dealer on David Street sells them.';
    if (hasQuay(town) && !shipHere(town)) return 'Your camel is not here (press H to call it); your ship is not in this port.';
    return 'Your camel is not here. Close this, press H to call it, and wait for it.';
  }
  function draw(town) {
    const held = data(), m = MARKETS[town], cap = capacity(town), used = carried(), roomNow = Math.max(0, cap.total - used);
    const body = document.createDocumentFragment();
    // who and what this market is
    const head = el('div', { className: 'townHead' }, body);
    head.append(Images.el('market', 'pic'));
    const info = el('div', {}, head), t = TOWNS.find(t => t.name === town);
    el('b', { textContent: `${town} market` }, info);
    el('span', { textContent: `${t?.label ? t.label + ' country. ' : ''}${m.makes.length ? 'Makes ' + m.makes.map(k => WARES[k].name.toLowerCase()).join(', ') : 'Makes nothing itself'}${m.wants.length ? '. Wants ' + m.wants.map(k => WARES[k].name.toLowerCase()).join(', ') + '.' : ''}` }, info);
    // how you carry
    const how = [];
    if (cap.camel) how.push(`camel ${cap.camel} loads`);
    if (cap.ship) how.push(`ship ${cap.ship} loads`);
    el('div', { className: 'coinline', textContent: `You carry ${Quests.state.silver} silver.  ${cap.total ? `Cargo: ${used} of ${cap.total} loads (${how.join(' + ')}).` : whyNot(town)}` }, body);
    if (typeof Events !== 'undefined' && Events.marketTown === town) el('div', { className: 'coinline', textContent: 'Market day! Buyers crowd the square and pay well today.' }, body);
    // filter tabs
    const tabs = el('div', { className: 'tabs' }, body);
    for (const [id, label] of [['all', 'All wares'], ['here', 'Made here'], ['wanted', 'Wanted here'], ['cargo', 'In my cargo']]) {
      el('button', { type: 'button', textContent: label, 'aria-pressed': String(filt === id), onclick: () => { filt = id; draw(town); } }, tabs);
    }
    const list = el('ul', {}, body);
    const keys = Object.keys(WARES).filter(k => filt === 'all' || (filt === 'here' && m.makes.includes(k)) || (filt === 'wanted' && m.wants.includes(k)) || (filt === 'cargo' && held[k]));
    if (!keys.length) el('li', { textContent: filt === 'cargo' ? 'Your packs and holds are empty.' : 'Nothing of that sort here today.' }, list);
    for (const k of keys) {
      const w = WARES[k], buyP = price(town, k), sellP = fetches(town, k), have = held[k], made = m.makes.includes(k), wanted = m.wants.includes(k);
      const li = el('li', { className: have ? 'worn' : '' }, list);
      li.append(Images.el(w.kind, 'pic'));
      const words = el('div', {}, li);
      el('b', { textContent: have ? `${w.name}  ×${have.n}` : w.name }, words);
      el('span', { textContent: `${w.about}${made ? ' Made here.' : ''}${wanted ? ' Wanted here.' : ''}` }, words);
      let note = `Buy ${buyP} silver · sells for ${sellP}`;
      if (have) {
        const avg = Math.round(have.paid / have.n), gain = sellP - avg;
        note += ` · you paid ${avg} a load (${gain >= 0 ? '+' : ''}${gain} here)`;
      }
      el('em', { textContent: note }, words);
      if (!made) el('span', { textContent: `Best heard of: ${best(k, town)}` }, words);
      const acts = el('div', { className: 'do' }, li);
      const button = (label, on, act, title) => {
        const b = el('button', { type: 'button', textContent: label, disabled: !on }, acts);
        if (title) b.title = title;
        b.onclick = () => { act(); draw(town); };
        return b;
      };
      const whyBuy = !roomNow ? 'No room in your packs or hold' : Quests.state.silver < buyP ? 'Not enough silver' : '';
      button('Buy 1', roomNow > 0 && Quests.state.silver >= buyP, () => buy(town, k, 1), whyBuy);
      button('Buy 5', roomNow >= 5 && Quests.state.silver >= buyP * 5, () => buy(town, k, 5), whyBuy);
      if (have) {
        button('Sell 1', true, () => sell(town, k, 1));
        button(`Sell all (${have.n})`, true, () => sell(town, k, have.n));
      }
    }
    $('talkText').textContent = '';
    $('talkBody').replaceChildren(body);
  }
  function open(town) {
    if (!MARKETS[town]) return;
    filt = 'all';
    Quests.show(`The market of ${town}`, '', [['Close']]);
    $('talk').classList.add('pack');
    draw(town);
  }

  /* ---------- where the markets are ---------- */
  const spots = TOWNS.filter(t => MARKETS[t.name]).map(t => ({ town: t.name, x: t.x, z: t.z }));
  spots.push({ town: 'Jerusalem', x: -44, z: 12 });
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
    return spots.map(s => ({ x: s.x, z: s.z, r: 4, label: `F: trade at the market of ${s.town}`, act: () => open(s.town) }));
  });

  return { open, carried, price, fetches, WARES, MARKETS, spots, capacity, buy, sell };
})();
