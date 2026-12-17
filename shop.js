'use strict';
/* The merchants, what they sell, your pack, and your horse.
   Gear is earned with silver, never tied to faith or homeland. */
const GOODS = {
  arming:    { name: 'Arming sword', slot: 'weapon', kind: 'arming', dmg: 1.18, price: 40, about: 'A sound blade that does a little more harm.' },
  sword:     { name: 'Damascus blade', slot: 'weapon', kind: 'damascus', dmg: 1.35, price: 70, about: 'Your cuts do a third more harm.' },
  mace:      { name: 'Flanged mace', slot: 'weapon', kind: 'mace', dmg: 1.2, breaks: true, price: 95, about: 'Any blow breaks a raised shield.' },
  sabre:     { name: 'Curved sabre', slot: 'weapon', kind: 'sabre', dmg: 1.2, quick: 0.72, price: 110, about: 'It strikes noticeably faster.' },
  axe:       { name: 'Bearded axe', slot: 'weapon', kind: 'axe', dmg: 1.55, quick: 1.25, breaks: true, price: 140, about: 'Heavy and slow, but it breaks guards.' },
  great:     { name: 'Great sword', slot: 'weapon', kind: 'great', dmg: 1.8, quick: 1.4, price: 220, about: 'The hardest hit, and the slowest.' },
  padded:    { name: 'Padded coat', slot: 'armour', gear: 'padded', harm: 0.85, price: 35, about: 'Quilted linen. Blows hurt a little less.' },
  mail:      { name: 'Mail shirt', slot: 'armour', gear: 'mail', harm: 0.67, price: 80, about: 'Blows hurt you a third less.' },
  lamellar:  { name: 'Lamellar cuirass', slot: 'armour', gear: 'lamellar', harm: 0.6, price: 150, about: 'Laced plates, stronger than mail.' },
  hauberk:   { name: 'Long hauberk', slot: 'armour', gear: 'hauberk', harm: 0.5, price: 260, about: 'Mail to the knee. Blows hurt half as much.' },
  shield:    { name: 'Braced shield', slot: 'shield', block: 0.55, size: 0.29, price: 45, about: 'Blocking tires you far less.' },
  tower:     { name: 'Great shield', slot: 'shield', block: 0.35, size: 0.37, price: 115, about: 'Blocking hardly tires you at all.' },
  hornbow:   { name: 'Horn bow', slot: 'bow', dmg: 1.4, price: 130, about: 'Horn and sinew. Arrows bite much deeper.' },
  camel:     { name: 'Riding camel', slot: 'mount', camel: true, speed: 0.8, sand: 1.2, coat: [0xc29660, 0xa87c48], price: 90, about: 'Slow on roads and hills, and at home on sand (H to mount or call).' },
  dromedary: { name: 'Racing dromedary', slot: 'mount', camel: true, speed: 0.95, sand: 1.45, coat: [0xe4d2ac, 0xc4ac80], price: 210, about: 'Nothing crosses the desert faster.' },
  linencloak:{ name: 'White linen cloak', slot: 'cloak', cape: 0xf2eee2, price: 40, about: 'The fine linen of Egypt.' },
  tirazcloak:{ name: 'Tiraz cloak', slot: 'cloak', cape: 0x1f4a5a, price: 90, about: 'Banded work from the palace looms.' },
  saffroncloak:{ name: 'Saffron cloak', slot: 'cloak', cape: 0xd8921e, price: 45, about: 'Bright as the market it came from.' },
  game:      { name: 'Roast game', stack: 8, heal: 45, price: 9, about: 'Hunted with the bow. Restores health (R).' },
  fuul:      { name: 'Stewed beans', stack: 6, heal: 40, price: 7, about: 'Restores health (R).' },
  perch:     { name: 'Nile fish', stack: 8, heal: 55, price: 11, about: 'Restores much health (R).' },
  sherbet:   { name: 'Rosewater sherbet', stack: 3, rush: 45, price: 16, about: 'Restores full stamina, and it returns faster for a while (T).' },
  lance:     { name: 'Cavalry lance', slot: 'lance', dmg: 1, price: 60, about: 'Mount, press Z, and gallop at your foe.' },
  horse:     { name: 'Arabian horse', slot: 'mount', speed: 1, coat: [0x8a4f28, 0x2a1a10], price: 110, about: 'Press H to mount, dismount, or call it.' },
  courser:   { name: 'Grey courser', slot: 'mount', speed: 1.3, coat: [0xb9b4ac, 0x3c3a3a], price: 240, about: 'Much faster than any other horse.' },
  stallion:  { name: 'Golden-maned stallion', slot: 'mount', speed: 1.45, coat: [0xd9a441, 0x6a4424], price: 520, about: 'A show horse: the fastest of all, with a golden mane.' },
  whitecamel: { name: 'White royal camel', slot: 'mount', camel: true, speed: 1.05, sand: 1.6, coat: [0xf0e6d0, 0xcbb894], price: 480, about: 'A rare white camel, the pride of a rich caravan (H to mount).' },
  boots:     { name: 'Riding boots', slot: 'boots', price: 50, about: 'You run faster on foot.' },
  waterskin: { name: 'Waterskin', slot: 'pack', price: 35, about: 'Your stamina returns faster.' },
  redcloak:  { name: 'Crimson cloak', slot: 'cloak', cape: 0x8a2a24, price: 30, about: 'Dyed with care.' },
  bluecloak: { name: 'Indigo cloak', slot: 'cloak', cape: 0x243a63, price: 30, about: 'Indigo from the Jordan valley.' },
  greencloak:{ name: 'Olive cloak', slot: 'cloak', cape: 0x4a5a2c, price: 25, about: 'Good on the road.' },
  whitecloak:{ name: 'Undyed cloak', slot: 'cloak', cape: 0xd9d0bc, price: 20, about: 'Plain wool.' },
  remedy:    { name: 'Healing salve', stack: 5, heal: 100, price: 15, about: 'Restores all your health (R).' },
  bread:     { name: 'Bread and dates', stack: 8, heal: 25, price: 4, about: 'Restores some health (R).' },
  draught:   { name: 'Honey and mint draught', stack: 3, rush: 60, price: 25, about: 'Restores full stamina, and it returns twice as fast for a minute (T).' },
};
Object.assign(PEOPLE, {
  smith:    { name: 'Karim the swordsmith', at: [-11.4, -18.5], face: -Math.PI / 2, role: 'merchant', faith: 'muslim', stock: ['arming', 'sword', 'mace', 'sabre', 'axe', 'great', 'lance', 'hornbow'], greet: 'Good steel, folded and tested. Look, but mind the edge.' },
  armourer: { name: 'Vartan the armourer', at: [-11.4, -3.5], face: -Math.PI / 2, role: 'merchant', faith: 'christian', stock: ['padded', 'mail', 'lamellar', 'hauberk', 'shield', 'tower'], greet: 'The roads are not safe. Better to carry the weight than the wound.' },
  dealer:   { name: 'Shimon the horse dealer', at: [-80, 17.5], face: Math.PI, role: 'merchant', faith: 'jewish', stock: ['horse', 'courser', 'camel', 'dromedary', 'stallion', 'whitecamel'], greet: 'Horses for the hills, camels for the sand. Look at those legs. To the Mount of Olives and back before your bread cools.' },
  herbalist:{ name: 'Maryam the herbalist', at: [-11.4, -28.5], face: -Math.PI / 2, role: 'woman', faith: 'christian', stock: ['remedy', 'bread', 'draught'], greet: 'Eat first, then be brave. In that order.' },
  tailor:   { name: 'Yitzhak the leatherworker', at: [-16.6, -8.5], face: Math.PI / 2, role: 'merchant', faith: 'jewish', stock: ['boots', 'waterskin', 'redcloak', 'bluecloak', 'greencloak', 'whitecloak'], greet: 'Stitched to last longer than the man wearing it, God forbid.' },
});
for (const id of ['smith', 'armourer', 'dealer', 'herbalist', 'tailor']) PEOPLE[id].body = folkAt(...PEOPLE[id].at, PEOPLE[id].face, PEOPLE[id].role, PEOPLE[id].faith);

/* ---------- what you wear and carry ---------- */
const Gear = (() => {
  const data = () => { const s = Quests.store; s.equipped ||= {}; s.bag ||= {}; return s; };
  function worn(slot) {
    let k = data().equipped[slot];
    if (k === undefined) k = Object.keys(GOODS).filter(g => GOODS[g].slot === slot && Quests.owns(g)).pop();
    return k && GOODS[k] && Quests.owns(k) ? { id: k, ...GOODS[k] } : null;
  }
  function wear(slot, id) { data().equipped[slot] = id; Quests.save(); redress(); }
  const count = k => data().bag[k] || 0;
  function put(k, n) { data().bag[k] = Math.max(0, count(k) + n); Quests.save(); }

  let rest = 0, rush = 0;
  function use(k) {
    const g = GOODS[k];
    if (!count(k) || player.state === 'dead') return false;
    if (rest > 0) { say('Catch your breath first', 0.9); return false; }
    if (g.heal) {
      if (player.hp >= player.maxHp) { say('You are not hurt', 1); return false; }
      player.hp = Math.min(player.maxHp, player.hp + g.heal);
    } else { player.stam = 100; rush = g.rush; }
    put(k, -1);
    rest = 5;
    say(`${g.name}  (${count(k)} left)`, 1.4);
    return true;
  }
  const heal = () => {
    const k = (player.hp > 70 ? ['bread', 'fuul', 'game', 'perch', 'remedy'] : ['remedy', 'perch', 'game', 'fuul', 'bread']).find(count);
    if (!k) return say('Nothing to eat or bind a wound with. Try the herbalist.', 1.6);
    use(k);
  };

  return {
    worn, wear, count, put, use, heal,
    tick(dt) { rest -= dt; rush -= dt; },
    damage: swing => [13, 15, 24][swing] * (worn('weapon')?.dmg || 1),
    speed: () => worn('weapon')?.quick || 1,
    harm: () => worn('armour')?.harm || 1,
    blockCost: () => worn('shield')?.block || 1,
    breaksGuard: () => !!worn('weapon')?.breaks,
    run: () => worn('boots') ? 1.18 : 1,
    recover: () => (worn('pack') ? 1.3 : 1) * (rush > 0 ? 2 : 1),
    dress(look) {   // what you have on shows on your knight
      const w = worn('weapon'), a = worn('armour'), s = worn('shield'), c = worn('cloak');
      if (w) look.weapon = w.kind;
      if (a) look.gear = a.gear;
      if (s) look.shieldSize = s.size;
      if (c) look.cape = c.cape;
      if (worn('boots')) look.boots = true;
      return look;
    },
  };
})();

/* ---------- the horse ---------- */
function makeHorse(coat = 0x8a4f28, dark = 0x2a1a10, rug = 0x8d2f24) {
  const root = new THREE.Group();
  // body pivots about the horse's middle; inside it everything is measured from the ground
  const body = new THREE.Group(), frame = new THREE.Group();
  body.position.y = 1; frame.position.y = -1;
  body.add(frame); root.add(body);
  const hinge = (x, y, z, parent) => {   // a joint at (x, y, z); what hangs on it is measured from the ground too
    const turn = new THREE.Group(), inner = new THREE.Group();
    turn.position.set(x, y, z); inner.position.set(-x, -y, -z);
    turn.add(inner); parent.add(turn);
    return [turn, inner];
  };
  const [neck, head] = hinge(0, 1.14, 0.45, frame), [tail, hair] = hinge(0, 1.24, -0.74, frame);
  const put = (geo, c, x = 0, y = 0, z = 0, parent = frame) => mesh(geo, c, parent, x, y, z);
  put(ball(0.33, 24), coat, 0, 1.04, 0).scale.set(0.94, 0.98, 1.75);      // barrel
  put(ball(0.33, 22), coat, 0, 1.08, 0.44).scale.set(0.9, 1.06, 0.92);    // chest and shoulders
  put(ball(0.33, 22), coat, 0, 1.11, -0.46).scale.set(1, 1.02, 0.98);     // hindquarters
  put(taper([[0, 1.14, 0.5], [0, 1.45, 0.82], [0, 1.73, 0.98]], 0.23, 0.11, 16, 16), coat, 0, 0, 0, head);
  put(ball(0.13, 18), coat, 0, 1.73, 1.0, head).scale.set(0.9, 1, 1.1);
  put(taper([[0, 1.74, 1.02], [0, 1.6, 1.22], [0, 1.47, 1.37]], 0.12, 0.066, 12, 14), coat, 0, 0, 0, head);
  put(ball(0.07, 14), 0x4a2a1a, 0, 1.465, 1.375, head).scale.set(1.02, 0.95, 1);
  for (const s of [-1, 1]) {
    const ear = put(new THREE.ConeGeometry(0.04, 0.15, 10), coat, s * 0.075, 1.89, 0.96, head);
    ear.rotation.z = -s * 0.22;
    put(new THREE.ConeGeometry(0.022, 0.1, 8), 0x6a4434, s * 0.073, 1.88, 0.975, head).rotation.z = -s * 0.22;   // inner ear
    put(ball(0.026, 10), 0x100a06, s * 0.104, 1.73, 1.09, head);
    put(ball(0.009, 6), 0xf0e8d8, s * 0.112, 1.742, 1.112, head, { glow: 0x444444 });   // light in the eye
    put(ball(0.016, 8), 0x100a06, s * 0.038, 1.49, 1.432, head);
    // bridle: cheek strap, browband, throat latch, bit ring
    put(taper([[s * 0.065, 1.88, 0.94], [s * 0.115, 1.73, 1.07], [s * 0.085, 1.55, 1.27]], 0.013, 0.011, 14, 6), 0x3a2010, 0, 0, 0, head);
    put(taper([[s * 0.07, 1.88, 0.94], [s * 0.06, 1.68, 0.86], [s * 0.045, 1.5, 0.9]], 0.011, 0.01, 10, 6), 0x3a2010, 0, 0, 0, head);
    put(new THREE.TorusGeometry(0.042, 0.011, 6, 12), 0xb8a878, s * 0.1, 1.535, 1.3, head).rotation.y = Math.PI / 2;
    put(ball(0.022, 8), 0xd8b050, s * 0.1, 1.535, 1.31, head, { metal: 0.7, rough: 0.35 });
    put(taper([[s * 0.07, 1.5, 1.34], [s * 0.2, 1.55, 0.8], [s * 0.12, 1.45, 0.25]], 0.009, 0.009, 14, 6), 0x3a2010);   // reins
    put(taper([[s * 0.29, 1.3, 0.02], [s * 0.34, 1.02, 0.05], [s * 0.34, 0.86, 0.06]], 0.011, 0.011, 8, 6), 0x3a2010);  // stirrup leather
    put(new THREE.TorusGeometry(0.055, 0.012, 8, 14), 0x9aa0a8, s * 0.34, 0.8, 0.06).rotation.y = Math.PI / 2;
  }
  put(new THREE.TorusGeometry(0.084, 0.013, 8, 20), 0x3a2010, 0, 1.53, 1.29, head).rotation.x = 0.85;   // noseband
  put(new THREE.TorusGeometry(0.108, 0.012, 6, 18), 0x3a2010, 0, 1.78, 1.0, head).rotation.x = -0.5;   // browband
  // breast strap with a brass boss, and a sheepskin girth pad
  put(taper([[-0.3, 1.3, 0.6], [-0.17, 1.02, 0.79], [0, 0.96, 0.83], [0.17, 1.02, 0.79], [0.3, 1.3, 0.6]], 0.022, 0.022, 18, 6), 0x3a2010);
  put(ball(0.05, 10), 0xd8b050, 0, 0.965, 0.84).scale.set(1, 1, 0.5);
  put(ball(0.16, 12), 0xb8a888, 0, 1.08, 0.74).scale.set(1.45, 1.0, 0.42);   // fleece on the chest
  // saddle bags behind the cantle and a rolled blanket across the back
  for (const s of [-1, 1]) {
    put(ball(0.17, 12), 0x7a5434, s * 0.35, 0.9, -0.24).scale.set(0.48, 0.95, 1.2);
    put(ball(0.175, 10), 0x9a7446, s * 0.36, 0.98, -0.24).scale.set(0.46, 0.3, 1.14);   // flap
    put(taper([[s * 0.3, 1.34, -0.2], [s * 0.36, 1.1, -0.22], [s * 0.36, 0.94, -0.24]], 0.014, 0.014, 8, 5), 0x3a2010);
    put(ball(0.02, 6), 0xd8b050, s * 0.385, 0.98, -0.24, frame, { metal: 0.7, rough: 0.35 });
  }
  const roll = cyl(0.105, 0.105, 0.62, 12); roll.rotateZ(Math.PI / 2);
  put(roll, 0xb8a888, 0, 1.42, -0.37);
  for (const s of [-0.2, 0.2]) put(torusG(0.108, 0.012, 6, 12).rotateZ(Math.PI / 2), 0x6a4424, s, 1.42, -0.37);
  put(new THREE.TorusGeometry(0.338, 0.016, 6, 24), 0xd8b050, 0, 1.04, 0.275);   // gold edge of the saddle cloth
  put(new THREE.TorusGeometry(0.338, 0.016, 6, 24), 0xd8b050, 0, 1.04, -0.335);
  for (let i = 0; i < 9; i++) {   // mane
    const t = i / 8, lock = put(ball(0.07, 8), dark, 0, 1.3 + t * 0.55, 0.45 + t * 0.48, head);
    lock.scale.set(0.5, 1.5, 1);
    lock.rotation.x = 0.75;
  }
  put(ball(0.055, 8), dark, 0, 1.83, 1.07, head).scale.set(0.9, 1.4, 1);        // forelock
  put(taper([[0, 1.26, -0.74], [0, 1.16, -0.98], [0, 0.82, -1.04]], 0.065, 0.11, 12, 12), dark, 0, 0, 0, hair);
  put(taper([[0, 0.82, -1.04], [0, 0.6, -1.02], [0, 0.45, -0.96]], 0.11, 0.015, 8, 12), dark, 0, 0, 0, hair);
  const rugCloth = put(new THREE.CylinderGeometry(0.338, 0.338, 0.6, 24, 1, true, Math.PI * 0.55, Math.PI * 0.9), rug, 0, 1.04, -0.03);
  rugCloth.rotation.x = Math.PI / 2;
  rugCloth.material = mat(rug, { side: THREE.DoubleSide });
  put(ball(0.2, 16), 0x4a2c16, 0, 1.36, -0.02).scale.set(0.85, 0.42, 1.35);   // saddle
  put(ball(0.075, 10), 0x3a2010, 0, 1.45, 0.22).scale.set(1.1, 1, 0.8);       // pommel
  put(ball(0.1, 10), 0x3a2010, 0, 1.43, -0.27).scale.set(1.5, 0.9, 0.6);      // cantle
  put(new THREE.TorusGeometry(0.325, 0.015, 8, 30), 0x3a2010, 0, 1.05, 0.04);  // girth
  const knees = [];
  const legs = [[-0.2, 0.46], [0.2, 0.46], [-0.2, -0.46], [0.2, -0.46]].map(([x, z]) => {   // fore left, fore right, hind left, hind right
    const leg = new THREE.Group(), knee = new THREE.Group(), back = z < 0 ? -1 : 1;
    leg.position.set(x, 0.92, z);
    knee.position.set(0, -0.43, 0.04 * back);
    frame.add(leg); leg.add(knee);
    put(taper([[0, 0.14, 0], [0, -0.14, 0.02 * back], [0, -0.42, 0.04 * back]], 0.13, 0.056, 10, 12), coat, 0, 0, 0, leg);
    put(ball(0.062, 10), coat, 0, 0, 0, knee);
    put(taper([[0, 0, 0], [0, -0.23, -0.04 * back], [0, -0.39, 0.01 - 0.04 * back]], 0.052, 0.042, 10, 10), coat, 0, 0, 0, knee);
    put(ball(0.052, 10), dark, 0, -0.38, 0.012 - 0.04 * back, knee);
    put(torusG(0.069, 0.014, 5, 12).rotateX(Math.PI / 2), 0x3a2414, 0, -0.392, 0.012 - 0.04 * back, knee);   // coronet band
    put(cyl(0.055, 0.082, 0.1, 14), 0x1c120a, 0, -0.44, 0.025 - 0.04 * back, knee);
    knees.push(knee);
    return leg;
  });
  scene.add(root);
  return { root, body, frame, neck, tail, legs, knees, rugCloth, step: 0, pace: 0, gallop: 0, t: 0 };
}

// where each hoof is in the stride: a walk puts down one at a time, a gallop hind pair then fore pair
const WALK_ORDER = [0.25, 0.75, 0, 0.5], GALLOP_ORDER = [0.5, 0.62, 0, 0.12];
function makeMount(g, mine = true) {
  if (!g.camel) return makeHorse(...(g.coat || []));
  const c = makeCamel(false, g.coat);
  return { ...c, camel: true, mine, seat: 1.72, step: 0, gallop: 0, t: 0 };
}
function strideCamel(c, dt, speed) {
  c.t += dt;
  if (c.mine && c.load) c.load.visible = typeof Trade !== 'undefined' && Trade.carried() > 0;
  c.pace += ((speed > 0.5 ? 1 : 0) - c.pace) * Math.min(1, 6 * dt);
  c.gallop += ((speed > 9.5 ? 1 : 0) - c.gallop) * Math.min(1, 4 * dt);
  if (speed > 0.5) c.step = (c.step + dt * Math.min(1.6, 0.4 + speed * 0.085)) % 1;
  const turn = c.step * Math.PI * 2, swing = Math.sin(turn) * (0.34 + 0.3 * c.gallop) * c.pace;
  // a camel moves both legs of one side together, the hind a little ahead of the fore
  c.legs.forEach((leg, i) => { leg.rotation.x = (i % 2 ? -swing : swing) + (i > 1 ? Math.cos(turn) * 0.08 * c.pace * (i % 2 ? -1 : 1) : 0); });
  c.frame.position.y = Math.abs(Math.cos(turn)) * (0.07 + 0.08 * c.gallop) * c.pace;
  c.frame.rotation.z = Math.sin(turn) * 0.045 * (1 - c.gallop) * c.pace;   // the roll of the ship of the desert
  c.neck.rotation.x = Math.sin(turn * 2) * 0.06 * c.pace + c.gallop * c.pace * 0.25 + Math.sin(c.t * 0.6) * 0.04 * (1 - c.pace);
}

function strideHorse(h, dt, speed) {
  if (h.camel) return strideCamel(h, dt, speed);
  h.t += dt;
  h.pace += ((speed > 0.5 ? 1 : 0) - h.pace) * Math.min(1, 6 * dt);
  h.gallop += ((speed > 9.5 ? 1 : 0) - h.gallop) * Math.min(1, 4 * dt);
  const g = h.gallop, p = h.pace;
  if (speed > 0.5) h.step = (h.step + dt * (g > 0.5 ? 1.9 + Math.min(0.4, (speed - 10) * 0.04) : Math.min(1.5, 0.55 + speed * 0.11))) % 1;
  h.legs.forEach((leg, i) => {
    const u = (h.step + WALK_ORDER[i] * (1 - g) + GALLOP_ORDER[i] * g) * Math.PI * 2;
    const fold = Math.max(0, -Math.cos(u)), fore = i < 2 ? 1 : -1;   // folds while the hoof comes forward
    leg.rotation.x = Math.sin(u) * (0.36 + 0.34 * g) * p;
    h.knees[i].rotation.x = fore * fold * (0.95 + 0.65 * g) * p;
  });
  const turn = h.step * Math.PI * 2;
  h.body.position.y = 1 + (Math.abs(Math.sin(turn * 2)) * 0.025 * (1 - g) + Math.max(0, Math.sin(turn)) * 0.11 * g) * p;
  h.body.rotation.x = Math.sin(turn + 0.9) * 0.085 * g * p;   // rocking through the gallop
  h.neck.rotation.x = (Math.sin(turn * 2) * 0.07 * (1 - g) + (0.2 + Math.sin(turn + 2.2) * 0.16) * g) * p + Math.sin(h.t * 0.7) * 0.03 * (1 - p);
  h.tail.rotation.x = g * p * 0.75 + Math.sin(turn) * 0.08 * p;
  h.tail.rotation.z = Math.sin(h.t * 1.3) * 0.09 * (1 - p);
}

// the rider sits, whatever the walking pose says, and goes with the horse
function ride(m, h) {
  const g = h.gallop * h.pace;
  m.legs.forEach(leg => { leg.rotation.x = h.camel ? -1.05 : -0.75; });
  m.knees.forEach(knee => { knee.rotation.x = h.camel ? 1.45 : 1.15; });
  m.body.position.y = h.camel ? h.seat + h.frame.position.y : 0.55 + (h.body.position.y - 1) * 0.9;
  m.torso.rotation.x += g * 0.3 + Math.sin(h.step * Math.PI * 2) * 0.05 * g;
  poseRobes(m, 0, 0, 0, 0.01);
}

const Shop = (() => {
  let horse = makeHorse(), coat = 'horse';
  let mounted = false, coming = false, stuck = 0;
  const last = new THREE.Vector3(), moved = new THREE.Vector3();
  const has = id => Quests.owns(id);
  const mount = () => Gear.worn('mount');

  function status(k) {
    const g = GOODS[k];
    if (g.stack) return Gear.count(k) ? ` — you carry ${Gear.count(k)}` : '';
    return Gear.worn(g.slot)?.id === k ? ' — in use' : has(k) ? ' — in your pack' : '';
  }
  function open(id) {
    const who = PEOPLE[id];
    if (typeof Prayer !== 'undefined' && Prayer.closed && who && who.stock) { say(`${who.name}'s shop is closed for prayer`, 2); return; }
    Quests.show(who.name, '', [['Your pack and selling', () => Pack.open(true)], ['Leave']], who.role);
    $('talk').classList.add('pack');
    drawShop(id);
  }
  function drawShop(id) {
    const who = PEOPLE[id], body = document.createDocumentFragment(), mk = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    };
    const head = mk('div', 'townHead');
    head.append(Images.el(who.role === 'woman' ? 'woman' : 'merchant', 'pic'));
    const info = mk('div');
    info.append(mk('b', '', who.name), mk('span', '', who.greet));
    head.append(info); body.append(head);
    body.append(mk('div', 'coinline', `You carry ${Quests.state.silver} silver.`));
    const list = mk('ul');
    for (const k of who.stock) {
      const g = GOODS[k], have = g.stack ? Gear.count(k) : (Quests.owns(k) ? 1 : 0);
      const full = g.stack ? have >= g.stack : have > 0;
      const price = typeof Rep !== 'undefined' ? Rep.shopPrice(g.price) : g.price;
      const li = mk('li', have ? 'worn' : '');
      li.append(Images.el(g.name, 'pic'));
      const words = mk('div');
      words.append(mk('b', '', have ? `${g.name}  ×${have}` : g.name), mk('span', '', g.about));
      words.append(mk('em', '', `${price} silver${g.stack ? ` · you carry ${have} of ${g.stack}` : have ? ' · you own this' : ''}`));
      li.append(words);
      const box = mk('div', 'do'), b = mk('button', '', have && !g.stack ? 'Owned' : `Buy (${price})`);
      b.type = 'button';
      b.disabled = full || Quests.state.silver < price;
      if (Quests.state.silver < price) b.title = 'Not enough silver';
      b.onclick = () => { buy(id, k); drawShop(id); };
      box.append(b); li.append(box); list.append(li);
    }
    body.append(list);
    const pic = $('talkPic');
    if (pic) pic.style.display = 'none';
    $('talkText').textContent = '';
    $('talkBody').replaceChildren(body);
  }
  function buy(id, k) {
    const g = GOODS[k], price = typeof Rep !== 'undefined' ? Rep.shopPrice(g.price) : g.price;
    if (typeof Prayer !== 'undefined' && Prayer.closed) { say(`${PEOPLE[id].name}'s shop is closed for prayer`, 2); return; }
    if (!Quests.spend(price)) say('Not enough silver', 1.2);
    else {
      if (g.stack) Gear.put(k, 1);
      else { Quests.give(k); Gear.wear(g.slot, k); }
      if (g.slot === 'mount') horse.root.position.set(PEOPLE[id].at[0] + 2.5, 0, PEOPLE[id].at[1] - 2);
      say(`You bought: ${g.name}`, 1.8);
      Sound.buy();
      if (typeof floatText === 'function') floatText(`${g.name}  -${price} silver`, '#ffd76a');
    }
    open(id);
  }

  const pack = () => Pack.open();

  function seat(on) {   // put the rider on the horse, or back on their feet
    mounted = on;
    coming = false; stuck = 0;
    const m = player.model;
    m.body.position.y = on ? horse.seat || 0.55 : 0;
    m.legs.forEach((leg, i) => { leg.rotation.z = on ? (i ? 0.6 : -0.6) : 0; });
    if (on) { horse.root.position.copy(player.model.root.position); set(player, 'idle'); }
  }
  function toggle() {
    if (!mount() || !running || duel || Quests.talking || Homes.inside || Boats.aboard || Boats.boarding || player.state === 'dead') return;
    const p = player.model.root.position;
    if (mounted) {
      seat(false);
      const y = player.model.root.rotation.y;
      const beside = horse.camel ? 2.8 : 2.2;
      const spot = Companion.spot(p, y, beside, 1.0, horse.root, horse.camel ? 0.85 : 0.55);
      horse.root.position.set(spot[0], height(spot[0], spot[1]), spot[1]);
    } else if (horse.root.position.distanceTo(p) < 3.2) seat(true);
    else { coming = true; say(`You whistle for your ${horse.camel ? 'camel' : 'horse'}`, 1.4); Sound.whistle(); setTimeout(() => { if (coming) horse.camel ? Sound.grunt(0.8) : Sound.neigh(0.6); }, 1300); }
  }
  function reset() {   // a new start: the horse waits beside you
    if (mounted) seat(false);
    coming = false;
    const p = player.model.root.position, y = player.model.root.rotation.y;
    const spot = Companion.spot(p, y, 2.8, 1.2, horse.root, horse.camel ? 0.85 : 0.55);
    horse.root.position.set(spot[0], height(spot[0], spot[1]), spot[1]);
    horse.root.rotation.y = y;
  }

  function update(dt) {
    const mine = mount();
    horse.root.visible = !!mine;
    if (!mine) { if (mounted) seat(false); return; }
    if (mine.id !== coat) {   // a different horse from the stable
      const old = horse;
      coat = mine.id;
      horse = makeMount(mine);
      horse.root.position.copy(old.root.position);
      horse.root.rotation.copy(old.root.rotation);
      removeFighter(old);
    }
    const p = player.model.root.position, at = horse.root.position;
    if (mounted && player.state === 'dead') {
      seat(false);
      at.set(p.x - 2, p.y, p.z - 2);
    }
    if (mounted) {
      at.copy(p);
      horse.root.rotation.y = player.model.root.rotation.y;
    } else {
      // walking up to a market with your mount left far behind: it comes to you by itself
      if (!coming && typeof Trade !== 'undefined' && Trade.spots && Math.hypot(p.x - at.x, p.z - at.z) > 30 && Trade.spots.some(s => Math.hypot(p.x - s.x, p.z - s.z) < 24)) {
        coming = true;
        if (!(msgTimer > 0)) say(`You whistle for your ${horse.camel ? 'camel' : 'horse'}`, 1.4);   // keep a job or story message on screen
        Sound.whistle();
        setTimeout(() => { if (coming) horse.camel ? Sound.grunt(0.8) : Sound.neigh(0.6); }, 1300);
      }
      const py = player.model.root.rotation.y, was = Math.hypot(p.x - at.x, p.z - at.z);
      const fight = Companion.inFight(p), radius = horse.camel ? 0.85 : 0.55;
      if (fight && was < 12 && !Homes.inside) {
        // a fight starts: the camel backs clear of blades, the camera and any doorway
        const spot = Companion.spot(p, py, 5.4, 3.0, horse.root, radius, [at.x, at.z]);
        const mv = Companion.step(at.x, at.z, spot[0], spot[1], 8.5, dt, radius, horse.root);
        if (mv.moving) { at.x = mv.x; at.z = mv.z; horse.root.rotation.y = Math.atan2(mv.vx, mv.vz); }
        coming = false; stuck = 0;
      } else if (coming) {
        const spot = Companion.spot(p, py, horse.camel ? 2.9 : 2.3, 1.0, horse.root, radius);
        const d = Math.hypot(p.x - at.x, p.z - at.z), dtSpot = Math.hypot(spot[0] - at.x, spot[1] - at.z);
        if (d > 140) {   // left far behind: catch up at a walk beside the rider
          at.set(spot[0], height(spot[0], spot[1]), spot[1]); stuck = 0; coming = false;
        } else if (dtSpot > 0.7) {
          const speed = d > 38 ? 18 : d > 18 ? 14.5 : 12;
          const mv = Companion.step(at.x, at.z, spot[0], spot[1], speed, dt, radius, horse.root);
          if (mv.moving) { at.x = mv.x; at.z = mv.z; horse.root.rotation.y = Math.atan2(mv.vx, mv.vz); }
          stuck = mv.moving ? 0 : stuck + dt;
          if (stuck > 2.2) {   // boxed in: try the other side of the rider
            const alt = Companion.spot(p, py, -(horse.camel ? 2.9 : 2.3), 1.2, horse.root, radius);
            const mv2 = Companion.step(at.x, at.z, alt[0], alt[1], speed, dt, radius, horse.root);
            if (mv2.moving) { at.x = mv2.x; at.z = mv2.z; horse.root.rotation.y = Math.atan2(mv2.vx, mv2.vz); stuck = 0; }
          }
        } else { coming = false; stuck = 0; }
      }
      pushOut(at, horse.camel ? 0.7 : 0.5);
      at.y = height(at.x, at.z);
    }
    moved.copy(at).sub(last).setY(0);
    last.copy(at);
    const speed = Math.min(16, moved.length() / Math.max(dt, 0.001));
    horse.speed = (horse.speed || 0) + ((speed > 40 ? 0 : speed) - (horse.speed || 0)) * Math.min(1, 10 * dt);
    strideHorse(horse, dt, horse.speed);
    if (mounted) ride(player.model, horse);
  }

  return { open, pack, update, toggle, reset, has, dress: look => Gear.dress(look), get horse() { return horse; }, get hasMount() { return !!mount(); },
    get pace() {   // a camel comes into its own on sand; the wider world is crossed at a faster pace
      const g = mount(), p = player.model.root.position;
      return ((g?.camel && Sound.ground(p.x, p.z) === 'sand' ? g.sand : g?.speed || 1)) * 1.65;
    },
    get camel() { return !!mount()?.camel; },
    reseat: () => { if (mounted) seat(true); }, get mounted() { return mounted; } };
})();

addEventListener('keydown', e => {
  if (creating || e.repeat || e.target.tagName === 'INPUT') return;
  if (e.code === 'KeyH') Shop.toggle();
  if (e.code === 'KeyI' && running) Quests.talking ? Quests.close() : Shop.pack();
  if (e.code === 'KeyR' && running) Gear.heal();
  if (e.code === 'KeyT' && running) Gear.count('draught') ? Gear.use('draught') : say('No draught in your pack', 1);
});
