'use strict';
/* Your pack: everything you own, sorted, with what each thing does next to what you use now.
   Opened from a merchant, you can also sell gear back for half its price. */
const Pack = (() => {
  const TABS = [['all', 'All'], ['weapon', 'Weapons'], ['armour', 'Armour'], ['clothes', 'Cloaks and boots'], ['mount', 'Horses and camels'], ['food', 'Food and drink']];
  const group = g => g.stack ? 'food' : g.slot === 'weapon' || g.slot === 'bow' || g.slot === 'lance' ? 'weapon' : g.slot === 'armour' || g.slot === 'shield' ? 'armour' : g.slot === 'mount' ? 'mount' : 'clothes';
  const worth = g => { const half = Math.floor(g.price / 2); return typeof Rep !== 'undefined' ? Rep.marketSell(half) : half; };
  const percent = v => Math.round(v * 100);
  let tab = 'all', selling = false, sure = '';

  // how a thing compares with the one in use
  function compare(k, g) {
    const now = Gear.worn(g.slot);
    if (g.stack || now?.id === k) return '';
    const diff = (a, b, more, less) => { const d = percent(a) - percent(b); return d ? `${Math.abs(d)}% ${d > 0 ? more : less}` : ''; };
    let parts = [];
    if (g.slot === 'weapon') parts = [diff(g.dmg, now?.dmg || 1, 'more harm', 'less harm'), diff(now?.quick || 1, g.quick || 1, 'faster', 'slower'), g.breaks && !now?.breaks ? 'breaks shields' : !g.breaks && now?.breaks ? 'no longer breaks shields' : ''];
    else if (g.slot === 'armour') parts = [diff(now?.harm || 1, g.harm, 'safer', 'less safe')];
    else if (g.slot === 'bow' || g.slot === 'lance') parts = [diff(g.dmg, now?.dmg || 1, 'more harm', 'less harm')];
    else if (g.slot === 'shield') parts = [diff(now?.block || 1, g.block, 'easier to hold', 'harder to hold')];
    else if (g.slot === 'mount') parts = [diff(g.speed, now?.speed || 0, 'faster', 'slower')];
    return parts.filter(Boolean).join(', ');
  }
  const summary = () => `Harm ${percent(Gear.worn('weapon')?.dmg || 1)}%  ·  Blows against you ${percent(Gear.harm())}%  ·  Blocking effort ${percent(Gear.blockCost())}%  ·  ${Quests.state.silver} silver`;

  function el(tag, props, parent) {
    const node = Object.assign(document.createElement(tag), props);
    parent?.append(node);
    return node;
  }
  function button(label, act, parent) {
    return el('button', { type: 'button', textContent: label, onclick: () => { act(); draw(); } }, parent);
  }
  function card(list, name, about, note, inUse) {
    const li = el('li', { className: inUse ? 'worn' : '' }, list);
    const words = el('div', {}, li);
    el('b', { textContent: name }, words);
    el('span', { textContent: about }, words);
    if (note) el('em', { textContent: note }, words);
    return el('div', { className: 'do' }, li);
  }

  function draw() {
    const body = document.createDocumentFragment();
    const tabs = el('div', { className: 'tabs' }, body);
    for (const [id, label] of TABS) button(label, () => { tab = id; sure = ''; }, tabs).setAttribute('aria-pressed', String(tab === id));
    const list = el('ul', {}, body);

    if (Quests.owns('mask') && (tab === 'all' || tab === 'clothes')) {
      const acts = card(list, 'Silver mask', 'Won, not bought (V)', '', choice.mask);
      button(choice.mask ? 'Take off' : 'Wear', () => wearMask(!choice.mask), acts);
    }
    const mine = Object.entries(GOODS).filter(([k, g]) => (tab === 'all' || group(g) === tab) && (g.stack ? Gear.count(k) : Quests.owns(k)));
    const order = TABS.map(t => t[0]);
    mine.sort((a, b) => order.indexOf(group(a[1])) - order.indexOf(group(b[1])) || a[1].price - b[1].price);
    for (const [k, g] of mine) {
      if (g.stack) {
        const acts = card(list, `${g.name}  ×${Gear.count(k)}`, g.about, `Room for ${g.stack}`, false);
        button('Use', () => Gear.use(k), acts);
        continue;
      }
      const on = Gear.worn(g.slot)?.id === k;
      const acts = card(list, g.name, g.about, on ? 'In use' : compare(k, g), on);
      button(on ? 'Put away' : 'Use', () => { Gear.wear(g.slot, on ? '' : k); sure = ''; }, acts);
      if (selling) button(sure === k ? `Sure? ${worth(g)} silver` : `Sell (${worth(g)})`, () => {
        if (sure !== k) { sure = k; return; }   // press twice, so nothing goes by accident
        sure = '';
        if (on) Gear.wear(g.slot, '');
        Quests.drop(k);
        Quests.earn(worth(g));
        redress();
        say(`You sold: ${g.name}`, 1.6);
        Sound.coin();
      }, acts);
    }
    if (!list.children.length) el('li', { textContent: tab === 'all' ? 'Nothing yet but your own sword and the clothes you stand in.' : 'Nothing of this kind.' }, list);
    $('talkText').textContent = summary();
    $('talkBody').replaceChildren(body);
  }

  function open(atMerchant = false) {
    selling = atMerchant;
    sure = '';
    Quests.show('Your pack', '', [['Close']]);
    $('talk').classList.add('pack');
    draw();
  }
  return { open };
})();
