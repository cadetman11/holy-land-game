'use strict';
/* Everything is loaded: put the first swordsman out and start the clock. */
foe = Battle.nobody;
Battle.hunt.reset();
if (typeof Jobs !== 'undefined' && Jobs.restore) Jobs.restore();
requestAnimationFrame(frame);
