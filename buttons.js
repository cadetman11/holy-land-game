/* The button bar: a raised button for everything that otherwise needs a key. Each one presses that key,
   so a button and its key always do the same thing. */
const Buttons = (() => {
  // each action shows a small 3D render from the icon pack (named after the object it shows)
  const ICON = {
    slash: 'sword', block: 'shield', dodge: 'boots', next: 'ui-next', heal: 'bread', drink: 'drink', pack: 'sack', story: 'book',
    mark: 'pin', walk: 'ui-walk', mask: 'mask', furnish: 'chair', duel: 'ui-duel', greet: 'ui-greet',
    friends: 'ui-friends', guide: 'ui-guide', menu: 'ui-menu',
  };
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
  const tap = code => { key('keydown', code); key('keyup', code); };

  const walking = () => running && !Quests.talking && !mapOpen && player.state !== 'dead';
  const out = () => walking() && !duel;
  const meals = () => Gear.count('bread') + Gear.count('remedy');
  let said = 0;

  // [name, label, key shown, when to show it, what it does]
  // Jump, map, mount, mouse lock and weapon have their keys and the Weapons panel in the right corner instead
  const LIST = [
    ['slash', 'Slash', 'J', () => walking() && duel],
    ['block', 'Block', 'K', () => walking() && duel],
    ['dodge', 'Dodge', 'Space', () => walking() && duel, () => tap('Space')],
    ['next', 'Switch', 'Tab', () => walking() && duel, () => tap('Tab')],
    ['heal', 'Heal', 'R', () => walking() && (duel || meals() > 0), () => tap('KeyR')],
    ['drink', 'Drink', 'T', () => walking() && Gear.count('draught') > 0, () => tap('KeyT')],
    ['pack', 'Pack', 'I', out, () => tap('KeyI')],
    ['story', 'Story', 'Y', out, () => tap('KeyY')],
    ['mark', 'Mark', 'C', () => out() && !Homes.inside, () => tap('KeyC')],
    ['walk', 'Auto walk', 'X', () => out() && !Homes.inside, () => tap('KeyX')],
    ['mask', 'Mask', 'V', () => out() && Quests.owns('mask'), () => tap('KeyV')],
    ['furnish', 'Furnish', 'P', () => out() && $('hint').style.display === 'block', () => tap('KeyP')],
    ['duel', 'Duel', 'G', () => walking() && Net.state.links > 0, () => tap('KeyG')],
    ['greet', 'Greet', '1-4', () => out() && Net.state.links > 0, () => tap('Digit' + (said++ % 4 + 1))],
    ['friends', 'Friends', 'O', out, () => tap('KeyO')],
    ['guide', 'Guide', '?', out, () => tap('Slash')],
    ['menu', 'Menu', '', out, menu],
  ];

  function menu() {
    if (creating || Cosmetics.openState) return;
    if (Quests.talking) Quests.close();
    Quests.show('Menu', '', [['Close']]);
    $('talk').classList.add('pack', 'menu');
    const body = $('talkBody'), grid = document.createElement('div'); grid.className = 'menuGrid';
    const add = (icon, label, sub, act) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'menuItem';
      b.innerHTML = `<span class="mi"><img src="${Images.src(icon)}" alt="" draggable="false"></span><span class="mt"><b></b><span></span></span>`;
      b.querySelector('b').textContent = label; b.querySelector('.mt span').textContent = sub;
      b.onclick = () => { Quests.close(); act(); };
      grid.append(b);
    };
    add('book', 'How to play', 'Main keys, all on one page', () => Tutorial.howto());
    add('scroll', 'Lessons', 'Trade, wardrobe, unlocks, combat, travel', () => Tutorial.lessons());
    add('clothes', 'Wardrobe and cosmetics', 'Preview, compare, outfits  (B)', () => Cosmetics.open('collection'));
    add('ui-jobs', 'Jobs board', 'Escort, cargo, race, desert delivery  (J)', () => Jobs.open());
    add('ui-festival', 'Festival', 'Games, prizes and the weekly town', () => Festival.open());
    add('coin', 'Wealth and weekly boards', 'Richest, fastest route, most goods sold', () => Social.openBoard());
    add('camp', 'Shared camp', 'Mark a camp here and store goods in the chest', () => Social.markCamp());
    add('ui-friends', 'Friends and party', 'Invite, join with a code, see who is online  (O)', () => Net.toggle(true));
    add('ui-guide', 'Field guide', 'Everything in the world, searchable  (/)', () => Guide.open());
    body.append(grid);
    const row = document.createElement('div'); row.className = 'menuRow';
    const sBtn = document.createElement('button'); sBtn.type = 'button'; sBtn.textContent = `Sound: ${Sound.state.prefs.sound ? 'on' : 'off'}`;
    sBtn.onclick = () => { Sound.toggle(); menu(); }; row.append(sBtn);
    if (Rays.available) {
      const rBtn = document.createElement('button'); rBtn.type = 'button'; rBtn.textContent = Rays.label();
      rBtn.onclick = () => { Rays.toggle(); menu(); }; row.append(rBtn);
    }
    body.append(row);
    const label = document.createElement('label'), slider = $('camSpeed').cloneNode();
    label.className = 'camera'; label.style.display = 'block';
    slider.removeAttribute('id'); slider.value = $('camSpeed').value;
    slider.oninput = () => { $('camSpeed').value = slider.value; $('camSpeed').dispatchEvent(new Event('input')); };
    label.append('Camera speed ', slider);
    body.append(label);
  }

  const dock = $('dock'), made = {};
  for (const [name, text, hint, , act] of LIST) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.act = name;
    b.title = hint ? `${text} (${hint})` : text;
    b.innerHTML = `<img class="ico" src="${Images.src(ICON[name])}" alt="" draggable="false"><span>${text}</span><kbd>${hint}</kbd><em></em>`;
    b.addEventListener('pointerdown', e => e.preventDefault());   // keeps the keyboard with the game
    if (act) b.onclick = () => { b.blur(); act(); };
    made[name] = b;
    dock.append(b);
  }
  // a blow lands the moment you press, and the shield stays up for as long as you hold
  made.slash.addEventListener('pointerdown', e => { if (e.button === 0) tap('KeyJ'); });
  made.slash.onclick = e => { if (!e.detail) tap('KeyJ'); };   // pressed with the keyboard
  let held = 0;
  const lower = () => {
    if (!held) return;
    if (performance.now() - held < 250) guardUntil = performance.now() + 900;   // a quick tap still guards
    held = 0;
    key('keyup', 'KeyK');
    made.block.classList.remove('down');
  };
  made.block.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    held = performance.now();
    key('keydown', 'KeyK');
    made.block.classList.add('down');
    try { made.block.setPointerCapture(e.pointerId); } catch (err) { /* no such pointer */ }
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) made.block.addEventListener(end, lower);
  made.block.onclick = e => { if (!e.detail) guardUntil = performance.now() + 900; };

  const count = (name, n) => {
    const tag = made[name].querySelector('em'), text = n ? String(n) : '';
    if (tag.textContent !== text) tag.textContent = text;
  };

  /* ---------- weapons in the right corner ---------- */
  const armsHud = $('armsHud'), wSlots = {};
  const WNAME = { sword: 'Sword', bow: 'Bow', lance: 'Lance', none: 'No weapon' };
  const WSLOTS = ['sword', 'bow', 'lance', 'none'];
  if (armsHud) {
    armsHud.innerHTML = '<h3><span>Weapons</span><span>Z switches · 0 puts away</span></h3>';
    for (const k of WSLOTS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'slot'; b.dataset.weapon = k; b.hidden = true;
      b.innerHTML = `<img class="wico" src="${Images.src(k === 'none' ? 'ui-unarmed' : k)}" alt="" draggable="false"><span class="words"><b></b><span></span></span><em></em>`;
      b.addEventListener('pointerdown', e => e.preventDefault());
      b.onclick = () => { b.blur(); Arms.pick(k); armsUpdate(); };
      armsHud.append(b);
      wSlots[k] = { b, name: b.querySelector('b'), sub: b.querySelector('.words span'), em: b.querySelector('em') };
    }
    const bar = document.createElement('div'); bar.className = 'drawbar'; bar.title = 'Draw strength';
    bar.innerHTML = '<i></i>'; armsHud.append(bar);
    wSlots.bar = bar; wSlots.barFill = bar.firstChild;
  }
  function armsUpdate() {
    if (!armsHud) return;
    const show = running && !creating && walking() && !Cosmetics.openState && (duel || (Arms.held === 'bow' && Arms.drawing)) && Arms.choices().length > 1;
    armsHud.classList.toggle('on', show);
    if (!show) return;
    const list = Arms.choices(), held = Arms.held, sword = Gear.worn('weapon'), bow = Gear.worn('bow');
    const q = sword?.quick || 1, pct = Math.round((sword?.dmg || 1) * 100);
    const info = {
      sword: [sword?.name || 'Arming sword', `Harm ${pct}%${q < 0.95 ? ' · quick' : q > 1.05 ? ' · heavy' : ''}`],
      bow: [bow?.name || 'Bow', 'Hold click to draw'],
      lance: ['Cavalry lance', 'Charge from the saddle'],
      none: ['Empty hands', 'Walk, run and ride unarmed'],
    };
    for (const k of WSLOTS) {
      const s = wSlots[k], on = list.includes(k);
      if (s.b.hidden === on) s.b.hidden = !on;
      if (!on) continue;
      if (s.b.getAttribute('aria-pressed') !== String(held === k)) s.b.setAttribute('aria-pressed', String(held === k));
      s.b.title = held === k ? `${WNAME[k]} in hand (Z switches)` : k === 'none' ? 'Put your weapon away (0)' : `Take the ${WNAME[k].toLowerCase()} (Z switches)`;
      if (s.name.textContent !== info[k][0]) s.name.textContent = info[k][0];
      const sub = k === 'bow' ? `${Arms.arrows} of ${Arms.quiverMax} arrows` : info[k][1];
      if (s.sub.textContent !== sub) s.sub.textContent = sub;
      const em = k === 'bow' ? String(Arms.arrows) : '';
      if (s.em.textContent !== em) s.em.textContent = em;
    }
    const drawing = Arms.held === 'bow' && Arms.drawing;
    wSlots.bar.classList.toggle('on', drawing);
    wSlots.barFill.style.width = drawing ? Math.round(Arms.draw * 100) + '%' : '0%';
  }
  function update() {
    for (const [name, , , when] of LIST) {
      const show = running && !creating && when();
      if (made[name].hidden === show) made[name].hidden = !show;
    }
    if (made.block.hidden) lower();
    if (dock) dock.classList.toggle('duel', !!(running && !creating && walking() && duel));
    if (!running) { armsHud?.classList.remove('on'); return; }
    count('heal', meals());
    count('drink', Gear.count('draught'));
    armsUpdate();
  }
  addEventListener('game-loaded', () => {
    update(); setInterval(update, 120);
    const mb = $('menuBtn');
    if (mb) mb.onclick = () => { mb.blur(); if (running && !Quests.talking && !Cosmetics.openState && !mapOpen) menu(); };
  });
  return { update, menuMenu: menu };
})();
