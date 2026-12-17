'use strict';
/* Graphics settings: the resolution the 3D picture is drawn at. Low and Medium trade sharpness for speed;
   High is the standard picture; Ultra draws more pixels than the screen has on standard displays.
   The choice is kept in this computer's storage. The window still fills the screen at every setting. */
const Graphics = (() => {
  const KEY = 'holy-land-graphics';
  const MODES = [
    ['low', 'Low', 'Fastest, softest picture'],
    ['medium', 'Medium', 'Light and quick'],
    ['high', 'High', 'Standard picture'],
    ['ultra', 'Ultra', 'Sharpest, heaviest'],
  ];
  const dpr = () => Math.max(1, window.devicePixelRatio || 1);
  function ratioFor(id) {
    const d = dpr();
    if (id === 'low') return 0.5;
    if (id === 'medium') return 0.75;
    if (id === 'ultra') return Math.min(2.25, Math.max(1.5, d * 1.25));
    return HD ? clamp(d, 1.5, 2) : Math.min(d, 1.75);   // High: the picture the game has always drawn
  }
  const known = id => MODES.some(m => m[0] === id);
  let mode = 'high';
  try { const s = localStorage.getItem(KEY); if (known(s)) mode = s; } catch (e) { /* private window */ }
  function apply() {
    renderer.setPixelRatio(ratioFor(mode));
    renderer.setSize(innerWidth, innerHeight);
  }
  function set(id) {
    if (!known(id)) return;
    mode = id;
    try { localStorage.setItem(KEY, mode); } catch (e) { /* private window */ }
    apply();
  }
  function sizeFor(id) {
    const r = ratioFor(id);
    return { w: Math.floor(innerWidth * r), h: Math.floor(innerHeight * r) };
  }
  apply();
  return { MODES, get mode() { return mode; }, set, apply, sizeFor, size: () => sizeFor(mode), ratio: () => ratioFor(mode) };
})();
