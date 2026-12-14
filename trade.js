'use strict';
/* The caravan trade: load your camel where a thing is made, lead it to where it is wanted, and sell.
   Prices are the same for everyone and shift a little from day to day. */
const Trade = (() => {
  // what travels, and what it fetches in an ordinary market
  const WARES = {
    grain:   { name: 'Wheat', price: 5 },
    salt:    { name: 'Salt', price: 6 },
    dates:   { name: 'Dates', price: 7 },
    oil:     { name: 'Olive oil', price: 11 },
    soap:    { name: 'Soap', price: 12 },
    glass:   { name: 'Glassware', price: 18 },
    linen:   { name: 'Fine linen', price: 22 },
    spices:  { name: 'Pepper and spices', price: 34 },
    incense: { name: 'Frankincense', price: 40 },
  };
  // for each town: what it has plenty of (cheap there) and what it lacks (dear there)
  const MARKETS = {
    'Jerusalem':   ['', 'grain salt spices linen glass'],
    'Jaffa':       ['', 'oil soap dates'],
    'Acre':        ['glass', 'dates incense linen'],
    'Lydda':       ['grain', 'salt glass'],
    'Ascalon':     ['dates', 'oil linen'],
    'Gaza':        ['grain incense', 'soap glass'],
    'Hebron':      ['glass oil', 'grain spices'],
    'Nablus':      ['soap oil', 'salt dates'],
    'Nazareth':    ['grain', 'soap glass'],
    'Tiberias':    ['dates', 'spices linen'],
    'El Arish':    ['dates salt', 'grain oil'],
    'Pelusium':    ['salt', 'oil soap'],
    'Damietta':    ['linen', 'oil incense'],
    'Bilbeis':     ['grain dates', 'glass soap'],
    'Cairo':       ['linen', 'soap oil glass incense'],
    'Fustat':      ['linen glass', 'oil incense'],
    'Giza':        ['grain', 'soap salt'],
    'Alexandria':  ['spices', 'soap dates glass'],
    'Kerak':       ['salt', 'spices linen grain'],
    'Beersheba':   ['incense', 'grain dates oil'],
  };
  const LOADS = { camel: 10, dromedary: 7 };
  const CUT = 0.9;   // the market's share when you sell

  const data = () => { const s = Quests.store; s.cargo ||= {}; return s.cargo; };
  const carried = () => Object.values(data()).reduce((n, c) => n + c.n, 0);
  const camel = () => { const g = Gear.worn('mount'); return g?.camel ? g : null; };
  const room = () => camel() ? Math.max(0, LOADS[camel().id] - carried()) : 0;
  const nearby = () => camel() && (Shop.mounted || (Shop.horse && Shop.horse.root.position.distanceTo(player.model.root.position) < 30));

  const day = () => Math.floor(Date.now() / 86400000);
  function price(town, k) {
    const [plenty, lacks] = MARKETS[town];
    const lean = plenty.split(' ').includes(k) ? 0.6 : lacks.split(' ').includes(k) ? 1.55 : 1;
    let n = day();
    for (const c of town + k) n = (n * 31 + c.charCodeAt(0)) % 100003;
    return Math.max(1, Math.round(WARES[k].price * lean * (0.92 + (n % 17) / 100)));
  }
  const fetches = (town, k) => Math.floor(price(town, k) * CUT * (typeof Events !== 'undefined' && Events.marketTown === town ? 1.2 : 1));
  const dearest = k => Object.keys(MARKETS).reduce((a, b) => fetches(b, k) > fetches(a, k) ? b : a);

  function el(tag, props, parent) {
    const node = Object.assign(document.createElement(tag), props);
    parent?.append(node);
    return node;
  }
  function draw(town) {
    const body = document.createDocumentFragment(), list = el('ul', {}, body), held = data();
    for (const [k, w] of Object.entries(WARES)) {
      const buy = price(town, k), sell = fetches(town, k), have = held[k];
      const li = el('li', { className: have ? 'worn' : '' }, list), words = el('div', {}, li);
      el('b', { textContent: have ? `${w.name}  ×${have.n}` : w.name }, words);
      const plenty = MARKETS[town][0].split(' ').includes(k), wanted = MARKETS[town][1].split(' ').includes(k);
      el('span', { textContent: `Buy ${buy}, sell ${sell}${plenty ? '  ·  plentiful here' : wanted ? '  ·  wanted here' : ''}` }, words);
      if (have) {
        const gain = sell - Math.round(have.paid / have.n);
        el('em', { textContent: `${gain >= 0 ? `${gain} silver profit` : `${-gain} silver loss`} a load here  ·  best heard of: ${dearest(k)}` }, words);
      }
      const acts = el('div', { className: 'do' }, li);
      const button = (label, on, act) => el('button', { type: 'button', textContent: label, disabled: !on, onclick: () => { act(); draw(town); } }, acts);
      button('Buy', room() > 0 && Quests.state.silver >= buy && nearby(), () => {
        if (!Quests.spend(buy)) return;
        const c = held[k] ||= { n: 0, paid: 0 };
        c.n++; c.paid += buy;
        Quests.save(); Sound.coin();
      });
      button(have ? 'Sell' : 'Sell', have && nearby(), () => {
        const c = held[k];
        c.paid -= c.paid / c.n;
        if (--c.n <= 0) delete held[k];
        Quests.earn(sell); Quests.save(); Sound.coin();
      });
    }
    const why = !camel() ? 'You need a camel to carry goods. The horse dealer on David Street sells them.'
      : !nearby() ? 'Your camel is not here. Close this, press H to call it, and wait for it.'
      : `Your camel carries ${carried()} of ${LOADS[camel().id]} loads.`;
    $('talkText').textContent = `${why}  You carry ${Quests.state.silver} silver.`;
    $('talkBody').replaceChildren(body);
  }
  function open(town) {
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

  return { open, carried, price, fetches, WARES, MARKETS, spots };
})();
