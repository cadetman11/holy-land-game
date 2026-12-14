'use strict';
/* The guide (press ?): every key, and everything you can own with where to get it. */
const Guide = (() => {
  const TABS = [['keys', 'Keys'], ['weapon', 'Weapons'], ['armour', 'Armour'], ['clothes', 'Cloaks and boots'], ['mount', 'Horses'], ['food', 'Food and drink'], ['home', 'Houses and furniture'], ['silver', 'Earning silver']];
  const WHERE = {
    smith: 'in the Triple Market, on the Cardo', armourer: 'in the Triple Market, on the Cardo', herbalist: 'in the Triple Market, on the Cardo',
    tailor: 'just west of the Cardo, by the Triple Market', dealer: 'on David Street, by the Tower of David',
  };
  const group = g => g.stack ? 'food' : g.slot === 'weapon' || g.slot === 'bow' || g.slot === 'lance' ? 'weapon' : g.slot === 'armour' || g.slot === 'shield' ? 'armour' : g.slot === 'mount' ? 'mount' : 'clothes';
  let tab = 'keys', open_ = false;

  function el(tag, props, parent) {
    const node = Object.assign(document.createElement(tag), props);
    parent?.append(node);
    return node;
  }
  function item(list, name, lines, way) {
    const li = el('li', {}, list), words = el('div', {}, li);
    el('b', { textContent: name }, words);
    for (const [tag, text] of lines) if (text) el(tag, { textContent: text }, words);
    if (way) el('button', { type: 'button', textContent: 'Show the way', onclick: () => {
      GPS.clear();
      GPS.add(way[0][0], way[0][1], way[1]);
      Quests.close();
      say(`Follow the blue line to ${way[1]}. X walks there.`, 3);
    } }, el('div', { className: 'do' }, li));
  }

  function rows(list) {
    if (tab === 'keys') {   // the same table as on the start screen, so the two never disagree
      for (const tr of document.querySelectorAll('#panel table tr')) item(list, tr.cells[0].textContent, [['span', tr.cells[1].textContent]]);
      return;
    }
    if (tab === 'silver') {
      item(list, 'Errands', [['span', 'Talk to anyone under a ! on the map. Finishing their errand pays silver.']]);
      item(list, 'Your story', [['span', 'Follow the S on the map. Each chapter pays well. Y shows where you are.']], Story.marker() && [Story.marker(), 'your story']);
      item(list, 'Winning fights', [['span', 'Beaten enemies drop silver.']]);
      item(list, 'Selling', [['span', 'A merchant buys your gear back for half: open "Your pack and selling" at any stall. A house sells back from its door.']]);
      return;
    }
    if (tab === 'home') {
      el('li', { textContent: 'Press F at the door with the little board to buy a house. Inside your own house, press P to buy furniture and set it out.' }, list);
      for (const h of Homes.houses) item(list, h.name, [['span', `${h.price} silver  ·  ${['one snug room', 'a good room', 'a large hall'][h.size]}`], ['em', Homes.mine(h.id) ? 'yours' : '']], [h.step, h.name]);
      for (const [k, f] of Object.entries(FURNITURE)) item(list, f.name, [['span', `${f.price} silver  ·  press P inside your house`], ['em', Quests.store.furniture?.[k] ? `${Quests.store.furniture[k]} waiting to be set out` : '']]);
      return;
    }
    for (const [k, g] of Object.entries(GOODS)) {
      if (group(g) !== tab) continue;
      const [id, who] = Object.entries(PEOPLE).find(([, w]) => w.stock?.includes(k));
      const have = g.stack ? (Gear.count(k) ? `you carry ${Gear.count(k)} of ${g.stack}` : '') : Quests.owns(k) ? 'you own this' : '';
      item(list, g.name, [['span', g.about], ['span', `${g.price} silver from ${who.name}, ${WHERE[id]}`], ['em', have]], [who.at, who.name]);
    }
    if (tab === 'clothes') {
      const at = PEOPLE.aymar.at, done = Quests.state.done.length;
      item(list, 'Silver mask', [['span', 'Not for sale. After eight other errands, Aymar the king’s chamberlain at the Tower of David asks for your help. Finish his errand to win it, then press V.'],
        ['em', Quests.owns('mask') ? 'you own this' : `errands finished: ${done} (you need 8)`]], [at, 'Aymar']);
    }
  }

  function draw() {
    const body = document.createDocumentFragment(), tabs = el('div', { className: 'tabs' }, body);
    for (const [id, label] of TABS) el('button', { type: 'button', textContent: label, onclick: () => { tab = id; draw(); } }, tabs).setAttribute('aria-pressed', String(tab === id));
    const list = el('ul', {}, body);
    rows(list);
    $('talkText').textContent = `You have ${Quests.state.silver} silver.`;
    $('talkBody').replaceChildren(body);
  }
  function open() {
    Quests.show('Guide', '', [['Close']]);
    $('talk').classList.add('pack');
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
