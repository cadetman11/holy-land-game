'use strict';
/* Gamepad support. Left stick walks, right stick looks, face and shoulder buttons press the same keys
   as the keyboard so every action stays in one place.
   A / Cross: interact (F)   B / Circle: dodge or jump (Space)   X / Square: attack (J)   Y / Triangle: mount (H)
   LB/LT: hold block (K)     RB/RT: hold run (Shift)             D-pad: walk and turn
   Start: menu (Esc)         Back/Select: map (M) */
const Gamepad = (() => {
  const DEAD = 0.22;
  let activeId = null, prev = [], said = 0, ticker = null;
  const held = new Set();
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
  const down = code => { if (!held.has(code)) { held.add(code); key('keydown', code); } };
  const up = code => { if (held.has(code)) { held.delete(code); key('keyup', code); } };
  const tap = code => { key('keydown', code); key('keyup', code); };
  const clean = () => { for (const c of [...held]) up(c); };

  function poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const p of pads) if (p && p.connected) { pad = p; break; }
    if (!pad) { if (activeId !== null) { clean(); activeId = null; } return; }
    if (activeId !== pad.index && performance.now() - said > 3000) {
      activeId = pad.index; said = performance.now();
      if (typeof say === 'function') say('Gamepad connected — left stick walks, A talks, X strikes, B dodges', 2.6);
    }
    const usable = typeof running !== 'undefined' && running && !(typeof creating !== 'undefined' && creating) &&
      !(typeof Quests !== 'undefined' && Quests.talking) && !(typeof mapOpen !== 'undefined' && mapOpen) &&
      !(typeof Cosmetics !== 'undefined' && Cosmetics.openState);
    const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0, rx = pad.axes[2] || 0, ry = pad.axes[3] || 0;
    const b = i => !!(pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.5));
    const pressed = i => b(i) && !prev[i];

    if (usable) {
      if (ay < -DEAD || b(12)) down('KeyW'); else up('KeyW');
      if (ay > DEAD || b(13)) down('KeyS'); else up('KeyS');
      if (ax < -DEAD || b(14)) down('KeyA'); else up('KeyA');
      if (ax > DEAD || b(15)) down('KeyD'); else up('KeyD');
      if (b(4) || b(6)) down('KeyK'); else up('KeyK');
      if (b(5) || b(7)) down('ShiftLeft'); else up('ShiftLeft');
      if (Math.abs(rx) > DEAD || Math.abs(ry) > DEAD) {
        const dt = 1 / 60;
        if (typeof look === 'function') look(-rx * 2.3 * dt, ry * 1.5 * dt);
      }
      if (pressed(0)) tap('KeyF');
      if (pressed(1)) tap('Space');
      if (pressed(2)) tap('KeyJ');
      if (pressed(3)) tap('KeyH');
      if (pressed(8)) tap('KeyM');
      if (pressed(9)) tap('Escape');
    } else {
      clean();
    }
    prev = pad.buttons.map((_, i) => b(i));
  }

  function start() {
    if (ticker) return;
    addEventListener('gamepadconnected', e => { if (typeof say === 'function') say(`Gamepad connected: ${e.gamepad.id.split('(')[0].trim()}`, 2); });
    addEventListener('gamepaddisconnected', () => { clean(); if (typeof say === 'function') say('Gamepad disconnected', 1.8); });
    ticker = setInterval(poll, 16);
  }
  start();
  return { poll, get connected() { return activeId !== null; } };
})();
