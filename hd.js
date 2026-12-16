'use strict';
/* High detail for the downloaded computer version (the Caravan Games launcher serves it from game://).
   The website stays light; add ?hd to its address to try the same detail there.
   Nothing here may move a wall or change a seeded random number: both versions must be the same city. */
const HD = location.protocol === 'game:' || /[?&]hd\b/.test(location.search);
let segFine = true;   // false while building the lighter people of the far towns
// more sides on round things; shapes with fewer than 8 are meant to look angular
const seg = n => (HD && segFine && n >= 20 ? n + 4 : n);   // only the largest curves get extra sides; small props keep a light mesh
const sphereG = (r, w, h, ...rest) => (r < 0.07 ? new THREE.SphereGeometry(r, w, h, ...rest) : new THREE.SphereGeometry(r, seg(w), seg(h), ...rest));
const pebble = r => new THREE.IcosahedronGeometry(r, 0);   // twenty faces: enough for tiny things, and there are thousands
const cylinderG = (a, b, h, n, ...rest) => new THREE.CylinderGeometry(a, b, h, seg(n), ...rest);
const torusG = (r, t, a, b, arc) => new THREE.TorusGeometry(r, t, seg(a), seg(b), arc);
const coneG = (r, h, n, ...rest) => new THREE.ConeGeometry(r, h, seg(n), ...rest);
// random numbers for decoration only
let hdSeed = 4099;
const hr = (a = 0, b = 1) => a + (hdSeed = (hdSeed * 16807) % 2147483647) / 2147483647 * (b - a);
