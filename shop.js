'use strict';
/* Three merchants, and a horse to ride. Gear is earned with silver, never tied to faith or homeland. */
const GOODS = {
  sword:  { name: 'Damascus blade', price: 70, about: 'your cuts do a third more harm' },
  mail:   { name: 'Mail shirt', price: 80, about: 'blows hurt you a third less' },
  shield: { name: 'Braced shield', price: 45, about: 'blocking tires you far less' },
  remedy: { name: 'Healing salve', price: 15, about: 'restores all your health, used at once', again: true },
  horse:  { name: 'Arabian horse', price: 110, about: 'press H to mount, dismount or call it' },
};
Object.assign(PEOPLE, {
  smith:    { name: 'Karim the swordsmith', at: [-11.4, -18.5], face: -Math.PI / 2, role: 'merchant', faith: 'muslim', stock: ['sword', 'remedy'], greet: 'Good steel, folded and tested. Look, but mind the edge.' },
  armourer: { name: 'Vartan the armourer', at: [-11.4, -3.5], face: -Math.PI / 2, role: 'merchant', faith: 'christian', stock: ['mail', 'shield', 'remedy'], greet: 'The roads are not safe. Better to carry the weight than the wound.' },
  dealer:   { name: 'Shimon the horse dealer', at: [-80, 17.5], face: Math.PI, role: 'merchant', faith: 'jewish', stock: ['horse'], greet: 'Look at those legs. To the Mount of Olives and back before your bread cools.' },
});
for (const id of ['smith', 'armourer', 'dealer']) PEOPLE[id].body = folkAt(...PEOPLE[id].at, PEOPLE[id].face, PEOPLE[id].role, PEOPLE[id].faith);

/* ---------- the horse ---------- */
function makeHorse() {
  const root = new THREE.Group(), coat = 0x8a4f28, dark = 0x2a1a10;
  mesh(new THREE.CylinderGeometry(0.3, 0.31, 1.0, 16), coat, root, 0, 1.0, 0).rotation.x = Math.PI / 2;
  mesh(ball(0.33, 14), coat, root, 0, 1.02, 0.48);
  mesh(ball(0.33, 14), coat, root, 0, 1.02, -0.48);
  mesh(cyl(0.12, 0.21, 0.72, 10), coat, root, 0, 1.38, 0.78).rotation.x = 0.7;
  mesh(cyl(0.085, 0.15, 0.5, 10), coat, root, 0, 1.6, 1.16).rotation.x = 1.95;
  for (const s of [-1, 1]) {
    mesh(new THREE.ConeGeometry(0.045, 0.14, 6), coat, root, s * 0.08, 1.85, 1.0);
    mesh(ball(0.022, 6), 0x100a06, root, s * 0.105, 1.69, 1.13);
  }
  mesh(box(0.06, 0.62, 0.16), dark, root, 0, 1.54, 0.7).rotation.x = 0.7;       // mane
  mesh(cyl(0.05, 0.13, 0.75, 8), dark, root, 0, 0.88, -0.86).rotation.x = 0.35;  // tail
  mesh(box(0.66, 0.06, 0.62), 0x8d2f24, root, 0, 1.31, -0.02);                   // saddle cloth
  mesh(box(0.34, 0.1, 0.46), dark, root, 0, 1.37, -0.02);                        // saddle
  const legs = [[-0.2, 0.46], [0.2, 0.46], [-0.2, -0.46], [0.2, -0.46]].map(([x, z]) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.92, z);
    root.add(leg);
    mesh(cyl(0.095, 0.06, 0.5, 8), coat, leg, 0, -0.22, 0);
    mesh(cyl(0.055, 0.05, 0.42, 8), coat, leg, 0, -0.65, 0);
    mesh(cyl(0.07, 0.085, 0.1, 8), dark, leg, 0, -0.86, 0);
    return leg;
  });
  scene.add(root);
  return { root, legs, step: 0, pace: 0 };
}

const Shop = (() => {
  const horse = makeHorse();
  let mounted = false, coming = false;
  const last = new THREE.Vector3(), moved = new THREE.Vector3();
  const has = id => Quests.owns(id);

  function open(id) {
    const who = PEOPLE[id];
    const lines = who.stock.map(k => `${GOODS[k].name}: ${GOODS[k].about}${has(k) ? ' (yours)' : ''}`);
    const buttons = who.stock.filter(k => !has(k)).map(k => [`${GOODS[k].name} (${GOODS[k].price})`, () => buy(id, k)]);
    Quests.show(who.name, `${who.greet}\n\n${lines.join('\n')}\n\nYou carry ${Quests.state.silver} silver.`, [...buttons, ['Leave']]);
  }
  function buy(id, k) {
    const g = GOODS[k];
    if (k === 'remedy' && player.hp >= player.maxHp) say('You are not hurt', 1.2);
    else if (!Quests.spend(g.price)) say('Not enough silver', 1.2);
    else {
      if (k === 'remedy') player.hp = player.maxHp;
      else Quests.give(k);
      if (k === 'horse') horse.root.position.set(PEOPLE.dealer.at[0] + 2.5, 0, PEOPLE.dealer.at[1] - 2);
      say(`You bought: ${g.name}`, 1.8);
      Sound.coin();
    }
    open(id);
  }

  function seat(on) {   // put the rider on the horse, or back on their feet
    mounted = on;
    coming = false;
    const m = player.model;
    m.body.position.y = on ? 0.55 : 0;
    m.legs.forEach((leg, i) => { leg.rotation.z = on ? (i ? 0.6 : -0.6) : 0; });
    if (on) { horse.root.position.copy(player.model.root.position); set(player, 'idle'); }
  }
  function toggle() {
    if (!has('horse') || !running || duel || Quests.talking || player.state === 'dead') return;
    const p = player.model.root.position;
    if (mounted) {
      seat(false);
      const y = player.model.root.rotation.y;
      horse.root.position.set(p.x + Math.cos(y) * 1.1, p.y, p.z - Math.sin(y) * 1.1);
    } else if (horse.root.position.distanceTo(p) < 3.2) seat(true);
    else { coming = true; say('You whistle for your horse', 1.4); Sound.whistle(); }
  }
  function reset() {   // a new start: the horse waits beside you
    if (mounted) seat(false);
    coming = false;
    horse.root.position.set(START[0], 0, START[1] + 3);
    horse.root.rotation.y = EAST;
  }

  function update(dt) {
    horse.root.visible = has('horse');
    if (!has('horse')) return;
    const p = player.model.root.position, at = horse.root.position;
    if (mounted && (duel || player.state === 'dead')) {   // jump down to fight
      seat(false);
      at.set(p.x - 2, p.y, p.z - 2);
    }
    if (mounted) {
      at.copy(p);
      horse.root.rotation.y = player.model.root.rotation.y;
    } else {
      if (coming) {
        const d = Math.hypot(p.x - at.x, p.z - at.z);
        if (d > 45) at.set(p.x - Math.sin(yaw) * 12, 0, p.z - Math.cos(yaw) * 12);
        else if (d > 1.8) {
          const s = Math.min(d, 13 * dt);
          at.x += (p.x - at.x) / d * s;
          at.z += (p.z - at.z) / d * s;
          horse.root.rotation.y = Math.atan2(p.x - at.x, p.z - at.z);
        } else coming = false;
      }
      pushOut(at, 0.5);
      at.y = height(at.x, at.z);
    }
    moved.copy(at).sub(last).setY(0);
    last.copy(at);
    const speed = Math.min(16, moved.length() / Math.max(dt, 0.001));
    horse.pace += ((speed > 0.5 ? 1 : 0) - horse.pace) * Math.min(1, 8 * dt);
    horse.step += dt * Math.min(16, 4 + speed);
    const swingAmount = (speed > 9 ? 0.75 : 0.45) * horse.pace;
    horse.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(horse.step + (i === 0 || i === 3 ? 0 : Math.PI)) * swingAmount; });
    if (mounted) {   // the rider sits, whatever the walking pose says
      player.model.legs.forEach(leg => { leg.rotation.x = -0.55; });
      player.model.body.position.y = 0.55 + Math.abs(Math.sin(horse.step)) * 0.07 * horse.pace;
    }
  }

  return { open, update, toggle, reset, horse, has, reseat: () => { if (mounted) seat(true); }, get mounted() { return mounted; } };
})();

addEventListener('keydown', e => {
  if (!creating && !e.repeat && e.target.tagName !== 'INPUT' && e.code === 'KeyH') Shop.toggle();
});
