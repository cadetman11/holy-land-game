'use strict';
/* The loading screen. index.html lists the game's files without running them; this runs them one at a
   time, in order, letting the screen draw in between so you can see how far it has got. */
(() => {
  const files = [...document.querySelectorAll('script[type="text/game"]')].map(s => s.getAttribute('src'));
  const screen = document.getElementById('loading'), bar = document.getElementById('loadBar'), what = document.getElementById('loadWhat');
  // what each big step is doing, and roughly how long it takes beside the others
  const STEPS = {
    'three.min.js': ['Fetching the tools', 4], 'terrain.js': ['Shaping the hills and coasts', 12], 'world.js': ['Raising Jerusalem', 10],
    'towns.js': ['Building the towns and harbours', 12], 'land.js': ['Planting olives and palms', 6], 'daylight.js': ['Setting the sun', 3],
    'sea.js': ['Filling the seas', 4], 'crowd.js': ['Waking the townsfolk', 4], 'game.js': ['Sharpening swords', 2],
    'marks.js': ['Carving the landmarks', 6], 'life.js': ['Opening the markets', 6], 'main.js': ['Opening the gates', 5],
  };
  const info = src => STEPS[src.split('/').pop()] || [null, 1];
  const total = files.reduce((n, src) => n + info(src)[1], 0);
  let done = 0, next = 0, ready = false;

  // keys and clicks wait until everything is there to answer them
  const hold = e => { if (!ready) e.stopImmediatePropagation(); };
  for (const type of ['keydown', 'pointerdown']) addEventListener(type, hold, true);

  // let the screen draw before the next piece of work (a hidden window does not draw, so do not wait there)
  const breathe = fn => document.hidden ? fn() : requestAnimationFrame(() => setTimeout(fn));

  function run() {
    if (next === files.length) return finish();
    const src = files[next++], [words, size] = info(src);
    if (words) what.textContent = words;
    done += size;
    bar.style.width = Math.max(2, 100 * done / total) + '%';
    breathe(() => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = run;
      s.onerror = () => { what.textContent = 'Part of the game did not load. Check your connection, then reload the page.'; };
      document.body.append(s);
    });
  }
  function finish() {
    dispatchEvent(new Event('game-loaded'));
    // two frames drawn behind the screen, then lift it
    breathe(() => breathe(() => {
      ready = true;
      screen.classList.add('gone');
      setTimeout(() => screen.remove(), 600);
    }));
  }
  run();
})();
