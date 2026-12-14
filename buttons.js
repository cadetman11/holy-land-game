/* The button bar: a raised button for everything that otherwise needs a key. Each one presses that key,
   so a button and its key always do the same thing. */
const Buttons = (() => {
  const ICONS = {
    map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
    pack: 'M6 8h12a2 2 0 012 2v10H4V10a2 2 0 012-2zM9 8V5h6v3M4 13h16',
    story: 'M12 6c-2-2-6-2-9-1v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zM12 6v14',
    horse: 'M8 4v8a4 4 0 008 0V4M5 4h5M14 4h5M9 8h1M14 8h1M10 13h1M13 13h1',
    heal: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z',
    drink: 'M10 3h4M11 3v5l-5 8a3 3 0 003 5h6a3 3 0 003-5l-5-8V3M8 15h8',
    mark: 'M12 21s7-6 7-12a7 7 0 00-14 0c0 6 7 12 7 12zM12 7v4M10 9h4',
    walk: 'M13 4a1.5 1.5 0 100 .1M12 8l-3 4 3 3v6M12 8l3 4 3 1M10 15l-3 6',
    mask: 'M5 4h14v8c0 5-4 8-7 9-3-1-7-4-7-9zM8 10h3M13 10h3',
    furnish: 'M6 3v18M6 12h12v9M6 15h12',
    friends: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-4 3-6 6-6s6 2 6 6M17 11a2.5 2.5 0 100-5M17 14c3 0 4 3 4 6',
    greet: 'M4 5h16v11H11l-5 4v-4H4z',
    duel: 'M5 4l12 12M19 4L7 16M14 19l5-5M10 19l-5-5M19 19l-2-2M5 19l2-2',
    guide: 'M9 9a3 3 0 115 2c-2 1-2 2-2 4M12 19v.1',
    menu: 'M4 7h16M4 12h16M4 17h16',
    lock: 'M12 3a6 6 0 016 6v6a6 6 0 01-12 0V9a6 6 0 016-6zM12 3v7M6 10h12',
    slash: 'M19 4l-10 10M19 4v4M19 4h-4M6 13l5 5M5 19l3-3',
    block: 'M4 5l8-2 8 2v7c0 5-4 8-8 9-4-1-8-4-8-9z',
    dodge: 'M4 7h9M4 12h6M4 17h9M13 6l6 6-6 6',
    jump: 'M12 15V4M7 9l5-5 5 5M5 20h14',
    weapon: 'M7 3c9 3 9 15 0 18M7 3v18M3 12h18M17 9l4 3-4 3',
    next: 'M12 4a8 8 0 108 8M12 4v3M12 12h.1M17 3l4 4-4 1',
  };
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
  const tap = code => { key('keydown', code); key('keyup', code); };

  const walking = () => running && !Quests.talking && !mapOpen && player.state !== 'dead';
  const out = () => walking() && !duel;
  const meals = () => Gear.count('bread') + Gear.count('remedy');
  let said = 0;

  // [name, label, key shown, when to show it, what it does]
  const LIST = [
    ['slash', 'Slash', 'J', () => walking() && duel],
    ['block', 'Block', 'K', () => walking() && duel],
    ['dodge', 'Dodge', 'Space', () => walking() && duel, () => tap('Space')],
    ['jump', 'Jump', 'Space', () => out() && !Boats.aboard && !Swim.wet, () => tap('Space')],
    ['next', 'Switch', 'Tab', () => walking() && duel, () => tap('Tab')],
    ['weapon', 'Weapon', 'Z', () => walking() && Arms.choices().length > 1, () => tap('KeyZ')],
    ['heal', 'Heal', 'R', () => walking() && (duel || meals() > 0), () => tap('KeyR')],
    ['drink', 'Drink', 'T', () => walking() && Gear.count('draught') > 0, () => tap('KeyT')],
    ['map', 'Map', 'M', () => out() && !Homes.inside, () => tap('KeyM')],
    ['pack', 'Pack', 'I', out, () => tap('KeyI')],
    ['story', 'Story', 'Y', out, () => tap('KeyY')],
    ['horse', 'Horse', 'H', () => out() && !Homes.inside && Shop.hasMount, () => tap('KeyH')],
    ['mark', 'Mark', 'C', () => out() && !Homes.inside, () => tap('KeyC')],
    ['walk', 'Auto walk', 'X', () => out() && !Homes.inside, () => tap('KeyX')],
    ['mask', 'Mask', 'V', () => out() && Quests.owns('mask'), () => tap('KeyV')],
    ['furnish', 'Furnish', 'P', () => out() && $('hint').style.display === 'block', () => tap('KeyP')],
    ['duel', 'Duel', 'G', () => walking() && Net.state.links > 0, () => tap('KeyG')],
    ['greet', 'Greet', '1-4', () => out() && Net.state.links > 0, () => tap('Digit' + (said++ % 4 + 1))],
    ['lock', 'Mouse lock', 'L', () => out() && matchMedia('(pointer: fine)').matches, () => tap('KeyL')],
    ['friends', 'Friends', 'O', out, () => tap('KeyO')],
    ['guide', 'Guide', '?', out, () => tap('Slash')],
    ['menu', 'Menu', '', out, menu],
  ];

  function menu() {
    const { music, sound } = Sound.state.prefs;
    const flip = what => () => { Sound.toggle(what); menu(); };
    Quests.show('Menu', '', [[`Music: ${music ? 'on' : 'off'}`, flip('music')], [`Sound: ${sound ? 'on' : 'off'}`, flip('sound')], [Rays.label(), Rays.toggle], ['Close']]);
    const label = document.createElement('label'), slider = $('camSpeed').cloneNode();
    label.className = 'camera'; label.style.display = 'block';
    slider.removeAttribute('id'); slider.value = $('camSpeed').value;
    slider.oninput = () => { $('camSpeed').value = slider.value; $('camSpeed').dispatchEvent(new Event('input')); };
    label.append('Camera speed ', slider);
    $('talkBody').append(label);
  }

  const dock = $('dock'), made = {};
  for (const [name, text, hint, , act] of LIST) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.act = name;
    b.title = hint ? `${text} (${hint})` : text;
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg><span>${text}</span><kbd>${hint}</kbd><em></em>`;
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
  function update() {
    for (const [name, , , when] of LIST) {
      const show = running && !creating && when();
      if (made[name].hidden === show) made[name].hidden = !show;
    }
    if (made.block.hidden) lower();
    if (!running) return;
    count('heal', meals());
    count('drink', Gear.count('draught'));
  }
  addEventListener('DOMContentLoaded', () => { update(); setInterval(update, 120); });
  return { update };
})();
