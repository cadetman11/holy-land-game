'use strict';
/* Errands from the people of Jerusalem, of all three faiths. */
const QUEST_KEY = 'holy-land-quests';

function folkAt(x, z, face, role, faith) {
  addStander(x, z, face, role, faith);
  return folk[folk.length - 1];
}
const PEOPLE = {
  thomas: { name: 'Brother Thomas', at: [-38, -6], face: 0, role: 'scholar', faith: 'christian' },
  marta:  { name: 'Marta the shepherd', at: [-37, 112], face: Math.PI / 2, role: 'woman', faith: 'christian' },
  keeper: { name: 'The keeper of the tomb', at: [110, -50.5], face: 0, role: 'scholar', faith: 'christian' },
  yusuf:  { name: 'Yusuf the caravan master', at: [-148, 41], face: Math.PI, role: 'merchant', faith: 'muslim' },
  hadiya: { name: 'Hadiya', at: [40, 25], face: -Math.PI / 2, role: 'woman', faith: 'muslim' },
  miriam: { name: 'Miriam the healer', at: [18.5, 22], face: -Math.PI / 2, role: 'woman', faith: 'jewish' },
  natan:  { name: 'Natan the baker', at: [-9, 30], face: -Math.PI / 2, role: 'merchant', faith: 'jewish' },
  agnes:  { name: 'Sister Agnes', at: [10, -126], face: 0, role: 'scholar', faith: 'christian' },
  aymar:  { name: 'Aymar the king’s chamberlain', at: [-80, 6], face: 0, role: 'merchant', faith: 'christian' },
  idris:  { name: 'Idris the miller', at: [-46, -116], face: Math.PI / 2, role: 'townsman', faith: 'muslim' },
  eli:    { name: 'Eli the scribe', at: [18.5, 38], face: -Math.PI / 2, role: 'scholar', faith: 'jewish' },
};
for (const p of Object.values(PEOPLE)) p.body = folkAt(p.at[0], p.at[1], p.face, p.role, p.faith);

const thief = (x, z, n) => ({ quest: true, name: n, at: [x, z], yaw: Math.PI / 2, hp: 60, dmg: 12, wind: 0.75, pause: [1.0, 2.0], guard: 0.15, combo: 1, speed: 2.4,
  look: { tunic: 0x5c4630, armor: 0x4a3a28, trousers: 0x3c3228, head: 'headcloth', cloth: 0x6a2a20, beard: 0x2a1c10, shield: 0x6a4a2a, shieldSize: 0.23 } });

function foeLike(x, z, name, rank = 0) {   // 0 common, 1 leader, 2 master
  const f = thief(x, z, name);
  if (rank) Object.assign(f, { hp: 60 + rank * 30, dmg: 12 + rank * 4, wind: 0.75 - rank * 0.1, guard: 0.15 + rank * 0.18, combo: 1 + rank, speed: 2.4 + rank * 0.15,
    look: { tunic: rank > 1 ? 0x1c1a20 : 0x4a2420, armor: 0x34302c, trousers: 0x26221e, head: rank > 1 ? 'hood' : 'turban', cloth: rank > 1 ? 0x1c1a20 : 0x8a2f24, beard: 0x1c120a, shield: 0x3a2a22, shieldSize: 0.25, sword: 'sabre' } });
  return f;
}

// Each quest is a list of stages. A stage is finished by talking to someone, picking things up or winning fights.
const QUESTS = [
  { id: 'letter', from: 'thomas', title: 'A letter to the valley', pay: 30,
    offer: 'The brothers who tend the Tomb of the Virgin have had no word from us in weeks. Will you carry a letter to them? Leave by the eastern gate and look for the church at the foot of the Mount of Olives.',
    stages: [
      { talk: 'keeper', goal: 'Take the letter to the Tomb of the Virgin, east of the city', say: 'From Brother Thomas? God be thanked. Wait a moment... there. Carry him my answer.' },
      { talk: 'thomas', goal: 'Bring the answer back to Brother Thomas', say: 'They are well, then. You have eased an old man’s mind. Take this for your trouble.' },
    ] },
  { id: 'lambs', from: 'marta', title: 'Three strayed lambs', pay: 35,
    offer: 'Three of my lambs wandered off toward the southern fields, and I cannot leave the rest. Find them. They will follow you home if you let them keep up.',
    stages: [
      { follow: { kind: 'lamb', at: [[-52, 138], [18, 150], [-8, 196]] }, goal: 'Find the lambs in the fields south of the city' },
      { talk: 'marta', goal: 'Lead the lambs back to Marta on the Bethlehem road', needFollowers: true, say: 'All three, and not a scratch on them. Bless you.' },
    ] },
  { id: 'water', from: 'hadiya', title: 'Water from Siloam', pay: 25,
    offer: 'My mother is ill and asks for water from the spring at Siloam, not from any cistern. Would you fill this jar? The pool lies below the southern wall.',
    stages: [
      { take: [[58, 91]], kind: 'jar', goal: 'Fill the jar at the Pool of Siloam', say: 'The jar is full.' },
      { talk: 'hadiya', goal: 'Carry the water to Hadiya by Al-Aqsa', say: 'Still cool. May you be well rewarded for it.' },
    ] },
  { id: 'thieves', from: 'yusuf', title: 'Thieves on the Jaffa road', pay: 60,
    offer: 'Two thieves wait on the western road and strip every traveller who comes up from Jaffa. My camels cannot go until they are gone. You look as if you can use that sword.',
    stages: [
      { fight: [thief(-184, 7, 'Road Thief'), thief(-196, 2, 'Second Thief')], goal: 'Drive off the thieves far along the Jaffa road' },
      { talk: 'yusuf', goal: 'Return to Yusuf at the caravanserai', say: 'The road is open! My caravan leaves at dawn, and you have earned your share.' },
    ] },
  { id: 'herbs', from: 'miriam', title: 'Herbs from the mountain', pay: 35,
    offer: 'I need hyssop and sage for the sick, and the best grows on the Mount of Olives. Gather four bunches from its slopes.',
    stages: [
      { take: [[150, -40], [168, 8], [196, -36], [190, 6]], kind: 'herb', goal: 'Gather herbs on the Mount of Olives', say: 'You picked a bunch of herbs.' },
      { talk: 'miriam', goal: 'Bring the herbs to Miriam by the Temple Mount wall', say: 'Fresh and fragrant. Half the street will thank you this winter.' },
    ] },
  { id: 'bread', from: 'natan', title: 'Bread for neighbours', pay: 30,
    offer: 'I baked more than I can sell, and it is a poor thing to let bread go stale. Take a loaf each to Brother Thomas, to Hadiya, and to Yusuf outside the walls.',
    stages: [
      { each: { thomas: 'Bread from Natan? Tell him the brothers will remember him.', hadiya: 'Still warm! I will send him figs in return.', yusuf: 'A good neighbour is worth more than gold. Thank him for me.' }, goal: 'Deliver a loaf to each neighbour' },
      { talk: 'natan', goal: 'Tell Natan the bread is delivered', say: 'Good. A city stands on such small things.' },
    ] },
  { id: 'wax', from: 'thomas', title: 'Candles for Easter', pay: 35,
    offer: 'Easter comes and the Sepulchre is short of candles. The hives in the northern fields should give us wax. Bring me three combs.',
    stages: [
      { take: [[40, -108], [62, -112], [55, -137]], kind: 'sack', goal: 'Collect wax in the fields north of the city', say: 'You wrapped up a comb of wax.' },
      { talk: 'thomas', goal: 'Bring the wax to Brother Thomas', say: 'Enough to light the whole rotunda. Thank you.' },
    ] },
  { id: 'ring', from: 'hadiya', title: 'The ring at Mamilla', pay: 30,
    offer: 'I washed linen at the Mamilla Pool and came home without my wedding ring. It must be lying by the water, west of the walls.',
    stages: [
      { take: [[-150, -6]], kind: 'ring', goal: 'Search the south bank of the Mamilla Pool', say: 'A ring, half hidden in the dust.' },
      { talk: 'hadiya', goal: 'Return the ring to Hadiya', say: 'My ring! I had given up hope. You are an honest one.' },
    ] },
  { id: 'bales', from: 'yusuf', title: 'Bales along the road', pay: 35,
    offer: 'A camel broke its straps and scattered my cloth along the Jaffa road. Three bales. Gather them before someone else does.',
    stages: [
      { take: [[-178, 14], [-201, -7], [-162, -1]], kind: 'sack', goal: 'Gather the bales along the Jaffa road', say: 'You shouldered a bale.' },
      { talk: 'yusuf', goal: 'Bring the bales back to Yusuf', say: 'All three, and dry. You save me a month of profit.' },
    ] },
  { id: 'medicine', from: 'miriam', title: 'Medicine for two doors', pay: 35,
    offer: 'Two people cannot walk to me: the keeper of the tomb has a cough, and Marta has a cut that will not close. Take each their medicine.',
    stages: [
      { each: { keeper: 'From Miriam? My chest thanks her already.', marta: 'Tell her I will keep it clean, as she always says.' }, goal: 'Take medicine to the keeper of the tomb and to Marta' },
      { talk: 'miriam', goal: 'Tell Miriam it is delivered', say: 'Good. Healing asks no one where they pray.' },
    ] },
  { id: 'flour', from: 'natan', title: 'Flour from the north', pay: 40,
    offer: 'My oven is hot and my bins are empty. Idris grinds barley and wheat north of the walls. Ask him for my order.',
    stages: [
      { talk: 'idris', goal: 'Ask Idris for flour, north of the city', say: 'Natan’s order? Two sacks. I left them drying at the edge of the field.' },
      { take: [[-52, -112], [-86, -110]], kind: 'sack', goal: 'Pick up the flour at the edge of the western field', say: 'A heavy sack of flour.' },
      { talk: 'natan', goal: 'Carry the flour to Natan', say: 'Now the street will smell as it should.' },
    ] },
  { id: 'rustlers', from: 'marta', title: 'Rustlers in the night', pay: 55,
    offer: 'Men have been taking sheep from the southern fields. I saw their fire last night. I cannot face them, but you can.',
    stages: [
      { fight: [foeLike(14, 163, 'Sheep Rustler'), foeLike(27, 174, 'Rustler Chief', 1)], goal: 'Drive the rustlers out of the southern fields' },
      { talk: 'marta', goal: 'Tell Marta the fields are safe', say: 'I will sleep tonight for the first time in a week.' },
    ] },
  { id: 'barley', from: 'idris', title: 'Swords in the barley', pay: 70,
    offer: 'Three brigands camp beyond my western field and take a sack in every four. My sons want to fight them. Better you than my sons.',
    stages: [
      { fight: [foeLike(-84, -137, 'Field Brigand'), foeLike(-94, -126, 'Second Brigand'), foeLike(-100, -142, 'Brigand Captain', 1)], goal: 'Clear the brigands west of the northern fields' },
      { talk: 'idris', goal: 'Return to Idris', say: 'My sons are disappointed and my wife is delighted. Here.' },
    ] },
  { id: 'pilgrims', from: 'agnes', title: 'Lost pilgrims', pay: 55,
    offer: 'Three pilgrims in my care went up toward the Mount of Olives and have not returned. Find them and bring them here.',
    stages: [
      { follow: { kind: 'pilgrim', at: [[152, 34], [186, 30], [148, -62]] }, goal: 'Find the pilgrims around the Mount of Olives' },
      { talk: 'agnes', goal: 'Lead the pilgrims to Sister Agnes, north of the city', needFollowers: true, say: 'Safe, all of them, and with stories to tell. God keep you.' },
    ] },
  { id: 'pages', from: 'eli', title: 'Pages on the wind', pay: 40,
    offer: 'The wind took four leaves of a book older than these walls. I saw them blow east, toward the old tombs in the Kidron Valley.',
    stages: [
      { take: [[103, 22], [119, 34], [104, 47], [119, 63]], kind: 'scroll', goal: 'Gather the pages by the tombs in the Kidron Valley', say: 'You saved a page.' },
      { talk: 'eli', goal: 'Return the pages to Eli by the Temple Mount wall', say: 'Every leaf. You have rescued more than parchment.' },
    ] },
  { id: 'mask', from: 'aymar', title: 'The king’s silver mask', pay: 100, needs: 8, unlocks: 'mask',
    offer: 'The young king is ill, and veils his face. His silversmith has made a mask for him, and a second for the one who carries him through this week. Assassins watch the court, so I need a stranger I can trust.',
    stages: [
      { talk: 'miriam', goal: 'Ask Miriam for a balm for the king', say: 'For the king? Then I have made it with my best oil. Go gently.' },
      { talk: 'smith', goal: 'Collect the finished silver from Karim in the Triple Market', say: 'Wrapped in cloth. Do not open it in the street.' },
      { fight: [foeLike(-35, 150, 'Masked Assassin', 1), foeLike(-31, 172, 'Master Assassin', 2)], goal: 'Stop the assassins waiting on the Bethlehem road' },
      { talk: 'aymar', goal: 'Return to Aymar at the Tower of David', say: 'The king has his medicine and his life. He bids you take this: the second mask. Press V to wear it or put it away.' },
    ] },
];

/* ---------- things in the world ---------- */
const gold = new THREE.MeshBasicMaterial({ color: linear(0xffb400), fog: false, toneMapped: false });
function beacon(size = 0.22) {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(size).scale(1, 1.5, 1), gold);
  scene.add(m);
  return m;
}
const beacons = Array.from({ length: 10 }, () => beacon());
const solidMat = c => new THREE.MeshStandardMaterial({ color: linear(c), roughness: 0.9 });

function makeItem(kind) {
  const g = new THREE.Group(), add1 = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, solidMat(color)); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
  if (kind === 'sack') { add1(ball(0.34, 10).scale(1, 0.85, 1), 0xc2a878, 0, 0.28, 0); add1(cyl(0.08, 0.14, 0.14, 8), 0x8a7048, 0, 0.6, 0); }
  else if (kind === 'ring') add1(new THREE.TorusGeometry(0.14, 0.04, 8, 18), 0xffc83a, 0, 0.18, 0);
  else if (kind === 'scroll') for (const x of [-0.22, 0, 0.22]) add1(box(0.18, 0.02, 0.26), 0xf0e2bc, x, 0.06 + Math.abs(x) * 0.2, x * 0.4);
  else if (kind === 'herb') for (const [x, z, s] of [[0, 0, 0.3], [0.25, 0.1, 0.22], [-0.2, 0.15, 0.2]]) { add1(new THREE.IcosahedronGeometry(s, 0), 0x4f7a2c, x, s, z); add1(new THREE.IcosahedronGeometry(0.06, 0), 0x8a6ac0, x, s * 2, z); }
  else { add1(cyl(0.2, 0.26, 0.5, 10), 0xb06a3c, 0, 0.25, 0); add1(cyl(0.11, 0.16, 0.18, 10), 0xb06a3c, 0, 0.58, 0); }
  scene.add(g);
  return g;
}
function makeLamb(x, z) {
  const g = new THREE.Group();
  const list = [
    [ball(0.3, 10).scale(0.85, 0.8, 1.2), 0xf6efdc, 0, 0.5, 0],
    [ball(0.15, 8).scale(0.85, 1, 1.1), 0x4a3a2c, 0, 0.66, 0.42],
    ...[[-0.15, 0.2], [0.15, 0.2], [-0.15, -0.2], [0.15, -0.2]].map(([lx, lz]) => [cyl(0.04, 0.035, 0.32, 6), 0x4a3a2c, lx, 0.16, lz]),
  ];
  g.add(part(list));
  g.position.set(x, height(x, z), z);
  scene.add(g);
  return g;
}

/* ---------- progress ---------- */
const Quests = (() => {
  let done = [], silver = 0, owned = [];
  try { ({ done = [], silver = 0, owned = [] } = JSON.parse(localStorage.getItem(QUEST_KEY)) || {}); } catch (e) { /* fresh start */ }
  let quest = null, stage = 0, items = [], followers = [], given = [], fights = 0, stash = null;
  let talking = false, near = null, spin = 0, shown = '';

  const save = () => { try { localStorage.setItem(QUEST_KEY, JSON.stringify({ done, silver, owned })); } catch (e) { /* private window */ } };
  const now = () => quest && quest.stages[stage];
  const found = () => followers.filter(l => l.following).length;
  const nextFrom = id => QUESTS.find(q => q.from === id && !done.includes(q.id));   // one errand at a time from each person
  const open = id => { const q = nextFrom(id); return q && q !== quest && !(q.needs > done.length) ? q : undefined; };
  const locked = id => { const q = nextFrom(id); return q && q.needs > done.length ? q : undefined; };

  function clearThings() {
    for (const it of items) scene.remove(it.mesh);
    for (const l of followers) scene.remove(l.mesh);
    items = []; followers = [];
  }
  function endFight() {   // put the hunted swordsman back
    if (!stash) return;
    scene.remove(foe.model.root);
    ({ foe } = stash);
    foe.model.root.visible = stash.visible;
    $('foeName').textContent = foe.data.name;
    stash = null;
    duel = false;
  }
  function begin(n) {
    stage = n;
    const s = now();
    given = []; fights = 0;
    if (s.take) items = s.take.map(at => { const mesh = makeItem(s.kind); mesh.position.set(at[0], height(at[0], at[1]), at[1]); return { at, mesh }; });
    if (s.follow) followers = s.follow.at.map(([x, z]) => {
      if (s.follow.kind === 'lamb') return { mesh: makeLamb(x, z), following: false, step: 0 };
      const person = makePerson('pilgrim', 'christian');
      person.root.position.set(x, height(x, z), z);
      return { mesh: person.root, person, following: false, step: 0 };
    });
  }
  function accept(q) {
    drop();
    quest = q;
    begin(0);
    say(q.title, 2);
    Sound.accept();
  }
  function drop() { endFight(); clearThings(); quest = null; }
  function restart() { endFight(); clearThings(); if (quest) begin(stage); }   // after a fall, try the step again
  function advance() {
    if (stage + 1 < quest.stages.length) return begin(stage + 1);
    done.push(quest.id);
    silver += quest.pay;
    player.hp = player.maxHp;
    say(done.length === QUESTS.length ? 'Every errand is done' : `${quest.title}: done  +${quest.pay} silver`, 3);
    save();
    Sound.fanfare();
    const prize = quest.unlocks;
    drop();
    if (prize) { owned.push(prize); save(); wearMask(true); say('You have won the silver mask', 3.5); }
  }

  /* ---------- talking ---------- */
  function show(name, text, buttons) {
    talking = true;
    for (const k in keys) keys[k] = false;
    mouseBlock = dragging = false;
    $('talkName').textContent = name;
    $('talkText').textContent = text;
    $('talkButtons').replaceChildren(...buttons.map(([label, act]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.onclick = () => { close(); if (act) act(); };
      return b;
    }));
    $('talk').style.display = 'block';
  }
  function close() { talking = false; $('talk').style.display = 'none'; }
  function talk(id) {
    const who = PEOPLE[id], s = now();
    const t = who.body.root;
    t.rotation.y = Math.atan2(player.model.root.position.x - t.position.x, player.model.root.position.z - t.position.z);
    if (s && s.talk === id) {
      if (s.needFollowers && followers.some(l => l.mesh.position.distanceTo(t.position) > 9)) return show(who.name, 'I do not see all three yet. Give them a moment to catch up.', [['Wait for them']]);
      return show(who.name, s.say, [['Farewell', advance]]);
    }
    if (s && s.each && s.each[id] && !given.includes(id)) {
      return show(who.name, s.each[id], [['Farewell', () => { given.push(id); if (given.length === Object.keys(s.each).length) advance(); }]]);
    }
    if (who.stock) return Shop.open(id);
    const q = open(id);
    if (q) {
      const warn = quest ? `\n\n(Taking this sets aside "${quest.title}".)` : '';
      return show(who.name, q.offer + warn, [[`Accept (${q.pay} silver)`, () => accept(q)], ['Not now']]);
    }
    const later = locked(id);
    show(who.name, quest && quest.from === id ? 'Have you done what I asked? Do not let me keep you.'
      : later ? `I have a weighty matter, but not for a stranger. Serve the people of this city first. (${done.length} of ${later.needs} errands done.)`
      : 'Peace be with you, traveller.', [['Farewell']]);
  }
  const canTalk = id => (now() && (now().talk === id || (now().each && now().each[id] && !given.includes(id)))) || open(id) || locked(id) || (quest && quest.from === id) || !!PEOPLE[id].stock;

  /* ---------- where to go ---------- */
  function targets() {   // places for the gold markers
    const s = now();
    if (!s) return [];
    if (s.talk) return [PEOPLE[s.talk].at];
    if (s.each) return Object.keys(s.each).filter(id => !given.includes(id)).map(id => PEOPLE[id].at);
    if (s.take) return items.map(i => i.at);
    if (s.follow) return followers.filter(l => !l.following).map(l => [l.mesh.position.x, l.mesh.position.z]);
    if (s.fight) return stash ? [] : [s.fight[fights].at];
    return [];
  }
  const offers = () => Object.keys(PEOPLE).filter(id => open(id)).map(id => PEOPLE[id].at);

  function goal() {
    const s = now();
    if (!s) return null;
    let extra = '';
    if (s.take && s.take.length > 1) extra = ` (${s.take.length - items.length} of ${s.take.length})`;
    if (s.follow) extra = ` (${found()} of ${followers.length})`;
    if (s.each) extra = ` (${given.length} of ${Object.keys(s.each).length})`;
    return `${quest.title}: ${s.goal}${extra}`;
  }

  /* ---------- every frame ---------- */
  function update(dt) {
    const p = player.model.root.position, s = now();
    // pick things up
    if (s && s.take) for (let i = items.length - 1; i >= 0; i--) {
      if (Math.hypot(p.x - items[i].at[0], p.z - items[i].at[1]) < 2.2) {
        scene.remove(items[i].mesh); items.splice(i, 1); say(s.say, 1.5);
        if (!items.length) { advance(); break; }
      }
    }
    // lambs and pilgrims walking home with you
    for (let i = 0; i < followers.length; i++) {
      const l = followers[i], at = l.mesh.position;
      let d = Math.hypot(p.x - at.x, p.z - at.z), moving = 0;
      if (!l.following && d < 3) { l.following = true; say(l.person ? 'A pilgrim follows you' : 'A lamb follows you', 1.2); l.person ? Sound.talk() : Sound.bleat(); }
      if (l.following) {
        if (d > 24) { at.set(p.x + (i - 1) * 0.9, 0, p.z + 1.5); d = 2; }   // never lose one for good
        if (d > 2 + i * 0.7) {
          moving = 7.5;
          const step = Math.min(d, moving * dt);
          at.x += (p.x - at.x) / d * step;
          at.z += (p.z - at.z) / d * step;
          l.mesh.rotation.y = Math.atan2(p.x - at.x, p.z - at.z);
          if (!l.person) l.step += dt * 12;
        }
        pushOut(at, 0.25);
      }
      at.y = height(at.x, at.z) + Math.abs(Math.sin(l.step)) * 0.08;
      if (l.person) swing(l.person, dt, moving * 0.45);
    }
    if (s && s.follow && followers.length && found() === followers.length) begin(stage + 1);
    // quest fights take the place of the hunted swordsman for a while
    if (s && s.fight && !stash && !duel && (foe.state !== 'dead' || storyDone)) {
      const d = s.fight[fights];
      if (Math.hypot(p.x - d.at[0], p.z - d.at[1]) < 22) {
        stash = { foe, visible: foe.model.root.visible };
        foe.model.root.visible = false;
        foe = newFighter(d.look, d.hp, d.at[0], d.at[1]);
        foe.data = d;
        foe.model.root.rotation.y = d.yaw;
        $('foeName').textContent = d.name;
        aiWait = 1.5;
      }
    }
  }
  function foeDown() {
    const s = now();
    endFight();
    player.hp = Math.min(player.maxHp, player.hp + 35);
    if (s && s.fight && ++fights >= s.fight.length) advance();
  }

  function draw(dt) {   // gold markers, the talk prompt and the goal line
    spin += dt;
    const p = player.model.root.position;
    const spots = [...targets(), ...offers()];
    beacons.forEach((b, i) => {
      const at = spots[i];
      b.visible = !!at && Math.hypot(at[0] - p.x, at[1] - p.z) < 120;
      if (!b.visible) return;
      b.position.set(at[0], height(at[0], at[1]) + 2.6 + Math.sin(spin * 3) * 0.1, at[1]);
      b.rotation.y = spin * 2;
    });
    near = null;
    if (running && !duel && !talking && !mapOpen) {
      for (const id in PEOPLE) {
        const t = PEOPLE[id].body.root.position;
        if (canTalk(id) && Math.hypot(t.x - p.x, t.z - p.z) < 3.4) near = id;
      }
    }
    $('prompt').style.display = near ? 'block' : 'none';
    if (near) $('prompt').textContent = 'F: talk to ' + PEOPLE[near].name.replace(/^The /, 'the ');
    const hunt = storyDone ? 'The city is safe. Look for the gold markers.' : `Find the ${foe.data && !foe.data.quest && !foe.data.pvp ? foe.data.name.replace(/^The /, '') : FOES[foeIndex].name} ${FOES[foeIndex].where}`;
    const text = goal() || hunt + (storyDone || done.length === QUESTS.length ? '' : '. Gold markers have work for you.');
    if (text !== shown) $('goal').textContent = shown = text;
    $('purse').textContent = silver ? silver + ' silver' : '';
  }

  return {
    update, draw, foeDown, restart, close, show,
    owns: k => owned.includes(k),
    give(k) { owned.push(k); save(); },
    spend(n) { if (silver < n) return false; silver -= n; save(); return true; },
    earn(n) { silver += n; save(); }, targets, offers,
    get talking() { return talking; },
    get state() { return { quest: quest && quest.id, stage, done: [...done], silver }; },
    interact() { if (near) talk(near); },
  };
})();

$('prompt').onclick = () => Quests.interact();
addEventListener('keydown', e => {
  if (creating || e.repeat || e.target.tagName === 'INPUT') return;
  if (e.code === 'KeyF') Quests.interact();
  if (e.code === 'Escape' && Quests.talking) Quests.close();
});
