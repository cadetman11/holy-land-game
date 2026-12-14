'use strict';
/* The wind. On this coast it comes mostly out of the north-west, which is why ships ran up the Nile under
   sail; it backs and veers through the day and freshens in gusts. It is read from the real clock, so a party
   sailing together feels the same wind. Angles are the way it blows toward, in the same sense as a heading. */
const Wind = (() => {
  const PREVAIL = Math.PI / 4;   // out of the north-west, toward the south-east
  let held = null;               // a test can pin it down
  function now() {
    if (held) return held;
    const t = (Date.now() / 1000) % 100000;
    const to = PREVAIL + 0.55 * Math.sin(t / 97) + 0.3 * Math.sin(t / 41 + 2);
    const gust = Math.pow(Math.max(0, Math.sin(t / 11)), 6) * Math.max(0, Math.sin(t / 53 + 1));
    const force = 0.82 + 0.2 * Math.sin(t / 67) + 0.1 * Math.sin(t / 23 + 1) + 0.45 * gust;
    return { to, force, gust: gust > 0.3 };
  }
  const word = f => f < 0.65 ? 'light' : f < 0.95 ? 'fair' : f < 1.15 ? 'fresh' : 'strong';
  // the quarter it comes from, on the map (north is -z, east is +x)
  const from = to => {
    const x = -Math.sin(to), z = -Math.cos(to);
    const n = (Math.round(Math.atan2(x, -z) / (Math.PI / 4)) + 8) % 8;
    return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][n];
  };
  return { now, word, from, hold: w => { held = w; } };
})();
