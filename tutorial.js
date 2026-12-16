'use strict';
/* Friendly start and optional lessons. One short sentence at a time, the key shown beside it,
   and a small box in the corner that never covers the game. Lessons can be skipped and replayed from the menu. */
const Tutorial = (() => {
  const KEYCAP = { WASD: 'W A S D', Mouse: 'Drag mouse', F: 'F', B: 'B', J: 'J', K: 'K', Enter: 'Enter', M: 'M', X: 'X', H: 'H', Z: 'Z', Space: 'Space', Shift: 'Shift' };
  const td = () => { const s = Quests.store; const t = s.tut ||= { step: 0, finished: false, welcomed: false, lessons: {}, doneOnce: {} }; t.lessons ||= {}; t.doneOnce ||= {}; return t; };
  let built = false, box, cap, text, dots, skipBtn, nextBtn, lesson = null, moveAcc = 0, lastPos = null, lookAcc = 0, wasTalking = false;
  const startStats = { bought: 0, sold: 0 };
  const STEPS = [
    { id: 'move', keys: ['WASD', 'Shift'], text: 'Hold W A S D to walk to the gold marker. Hold Shift to run.' },
    { id: 'look', keys: ['Mouse'], text: 'Drag the mouse on the scene to look around.' },
          { id: 'talk', keys: ['F'], text: 'Walk to the gold marker and press F to open the market. Your pack camel waits at the market to carry what you buy.' },
    { id: 'buy', keys: ['Click'], text: 'Pick 1, 5 or 10, then click Buy on a ware.' },
    { id: 'sell', keys: ['Click'], text: 'Click Sell on that ware. Other towns pay more for goods they want.' },
    { id: 'deliver', keys: ['J'], text: 'Deliver your first parcel to the gold marker on the map.' },
    { id: 'done', keys: ['J', 'B', 'Esc'], text: 'Well done! Press J for jobs, B for your wardrobe, and Esc for the menu.' },
  ];
  const LESSONS = {
    trade: { title: 'Trade and caravans', steps: [
      { keys: ['F'], text: 'Press F at a market post (the scales on a post) to open the market.', done: () => $('talk').style.display === 'block' && $('talk').classList.contains('trade') },
      { keys: ['1', '5', '10'], text: 'Pick an amount, press Buy, and read the best-sale hint on each ware.' },
      { keys: [], text: 'Sell where the hint points to make a profit. Your camel and any ship at the quay each have a hold; pick a carrier before you buy.' },
      { keys: ['Carriers'], text: 'Hire more camels (up to six in a team) or dismiss one in the Carriers tab. Each carries its own goods.' },
      { keys: ['Dispatch'], text: 'The Dispatch box sends goods to another town for a fee. They arrive after a wait; guards cut the risk of loss. Carriers ask for a little upkeep each day.' },
    ] },
    wardrobe: { title: 'Cosmetic preview', steps: [
      { keys: ['B'], text: 'Press B (or Menu, then Wardrobe) to open your wardrobe.', done: () => Cosmetics.openState },
      { keys: ['Drag'], text: 'Pick any item to try it on. Drag the scene or press Turn to see every side.' },
      { keys: ['Compare'], text: 'Compare shows the new item next to what you wear now. Buy or equip with one button, and save up to three outfits.' },
    ] },
    unlocks: { title: 'Unlocks and collection', steps: [
      { keys: [], text: 'Open the All / Collection tab in the wardrobe. Locked items are greyed out.', done: () => Cosmetics.openState && Cosmetics.tab === 'collection' },
      { keys: ['Earn', 'Jobs', 'Travel'], text: 'Each locked item says how to unlock it: earn coins, finish jobs, visit a town or win a festival game.' },
      { keys: [], text: 'Mix any unlocked line: clothes from Jerusalem with a Damascus blade and a festival cloak. Origin sets the start, not a limit.' },
    ] },
    combat: { title: 'Combat', steps: [
      { keys: ['Click'], text: 'Click to slash in a duel. Up to three blows land in a row.' },
      { keys: ['K', 'Space'], text: 'Hold K or right-click to block. Block just as a blow lands to parry. Press Space in a fight to dodge.' },
      { keys: ['Tab', 'Z'], text: 'Tab switches target. Z changes weapon: sword, bow, lance from the saddle, or empty hands (0 puts the weapon away). Hold click with the bow to draw and loose.' },
    ] },
    travel: { title: 'Travel to a new town', steps: [
      { keys: ['M'], text: 'Press M for the great map. Click a town or a spot to set a waypoint.' },
      { keys: ['X'], text: 'Close the map and press X to walk or sail to the waypoint by itself.' },
      { keys: ['H', 'G'], text: 'Own a horse or camel and press H to mount (the horse dealer sells them). Press J at the jobs board to earn silver on the road. At a shipyard you can send a ship by road to another sea for a fee and a wait.' },
    ] },
  };

  function build() {
    if (built) return; built = true;
    box = document.createElement('div');
    box.id = 'tut'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
    box.innerHTML = `<div class="tutTop"><span id="tutTitle">Your first steps</span><span id="tutDots"></span></div>
      <p id="tutText"></p><div class="tutKeys" id="tutKeys"></div>
      <div class="tutBtns"><button type="button" id="tutSkip">Skip</button><button type="button" id="tutNext">Next</button></div>`;
    document.body.append(box);
    cap = box.querySelector('#tutKeys'); text = box.querySelector('#tutText'); dots = box.querySelector('#tutDots'); skipBtn = box.querySelector('#tutSkip'); nextBtn = box.querySelector('#tutNext');
    skipBtn.onclick = () => { if (lesson) { endLesson(true); } else { td().finished = true; td().skipped = true; hide(); Quests.save(); } };
    nextBtn.onclick = () => { if (lesson) { lesson.i++; showLessonStep(); } else stepDone(); };
    // track looking around for the first step
    let downAt = null;
    addEventListener('pointerdown', e => { if (e.target === renderer.domElement) downAt = [e.clientX, e.clientY]; });
    addEventListener('pointerup', e => { if (downAt && e.target === renderer.domElement && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10) lookAcc += 1; downAt = null; });
  }
  function hide() { if (box) box.classList.remove('on'); }
  function keyRow(keys) {
    cap.innerHTML = '';
    for (const k of keys || []) {
      const s = document.createElement('kbd'); s.textContent = KEYCAP[k] || k; cap.append(s);
    }
  }
  function show(step) {
    build();
    box.classList.add('on'); box.classList.remove('lesson');
    box.querySelector('#tutTitle').textContent = 'Your first steps';
    const s = STEPS[step]; if (!s) return hide();
    moveAcc = 0; lastPos = null;
    text.textContent = s.text;
    // buying and selling steps count only what you do after the step begins
    if (s.id === 'buy') startStats.bought = Cosmetics.stats().bought || 0;
    if (s.id === 'sell') startStats.sold = Cosmetics.stats().sold || 0;
    keyRow(s.keys);
    dots.innerHTML = STEPS.map((_, i) => `<i class="${i === step ? 'on' : i < step ? 'past' : ''}"></i>`).join('');
    nextBtn.style.display = step === STEPS.length - 1 ? '' : 'none';
    nextBtn.textContent = 'Finish';
    skipBtn.textContent = step >= 2 ? 'Skip' : 'Skip tour';
    skipBtn.style.display = '';
  }
  function stepDone() {
    const t = td();
    if (t.step >= STEPS.length - 1) { t.finished = true; t.step = STEPS.length; hide(); Quests.save(); Sound.accept?.(); return; }
    if (STEPS[t.step + 1]?.id === 'deliver' && t.starterDone) { t.step += 2; }
    else t.step++;
    Quests.save();
    Sound.accept?.();
    if (td().step >= STEPS.length) { t.finished = true; hide(); return; }
    show(td().step);
  }
  function start(force) {
    build();
    const t = td();
    if (!force && t.finished) { hide(); return; }
    if (t.step >= STEPS.length) { hide(); return; }
    if (t.step === 0) {
      // one short welcome message and one clear first job
      const w = document.getElementById('welcome');
      if (w) {
        w.classList.add('on');
        running = false;
        const take = w.querySelector('#welJob'), skipW = w.querySelector('#welSkip');
        take.onclick = () => { w.classList.remove('on'); running = true; td().welcomed = true; td().step = 0; Quests.save(); Jobs.firstJob(); show(0); if (typeof Sound !== 'undefined') Sound.accept?.(); };
        skipW.onclick = () => { w.classList.remove('on'); running = true; td().welcomed = true; td().finished = true; td().skipped = true; Quests.save(); Jobs.firstJob(); hide(); say('Press J for jobs, B for your wardrobe, Esc for the menu.', 3.2); };
        return;
      }
    }
    show(t.step);
  }
  function onEvent(name) {
    const t = td();
    if (name === 'jobDone') {
      t.starterDone = true;
      if (t.step === STEPS.length - 2) stepDone();
    } else if (name === 'bought' && STEPS[t.step]?.id === 'buy' && t.step > 0) stepDone();
  }
  /* ---------- optional lessons ---------- */
  function startLesson(key) {
    build();
    const l = LESSONS[key]; if (!l) return;
    if (Cosmetics.openState) Cosmetics.close();
    if (Quests.talking) Quests.close();
    if (typeof mapOpen !== 'undefined' && mapOpen) mapOpen = 0;
    lesson = { key, i: 0 };
    showLessonStep();
  }
  function showLessonStep() {
    const l = LESSONS[lesson.key]; if (!l || lesson.i >= l.steps.length) return endLesson(false);
    build(); box.classList.add('on', 'lesson');
    box.querySelector('#tutTitle').textContent = `Lesson: ${l.title}`;
    const s = l.steps[lesson.i];
    text.textContent = s.text; keyRow(s.keys);
    dots.innerHTML = l.steps.map((_, i) => `<i class="${i === lesson.i ? 'on' : i < lesson.i ? 'past' : ''}"></i>`).join('');
    skipBtn.textContent = 'Skip lesson'; skipBtn.style.display = '';
    nextBtn.style.display = '';
    nextBtn.textContent = lesson.i === l.steps.length - 1 ? 'Done' : 'Next';
    td().lessons[lesson.key] = true;
  }
  function endLesson(skipped) {
    if (!lesson) return;
    if (!skipped) td().doneOnce[lesson.key] = true;
    lesson = null; hide(); Quests.save();
  }
  function lessons() {
    if (creating || Cosmetics.openState) return;
    if (Quests.talking) Quests.close();
    Quests.show('Lessons', '', [['Close']]);
    $('talk').classList.add('pack', 'lessons');
    const body = $('talkBody'); body.replaceChildren();
    const wrap = document.createElement('div');
    wrap.innerHTML = `<p class="tradeNote" style="margin-bottom:8px">Short optional lessons. Try one thing at a time, skip any time, and replay them here whenever you like.</p>`;
    const listBox = document.createElement('div'); listBox.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
    for (const [k, l] of Object.entries(LESSONS)) {
      const card = document.createElement('div'); card.className = 'jobCard';
      const done = !!td().doneOnce[k];
      card.innerHTML = `<h4>${l.title} ${done ? '<em>— done</em>' : ''}</h4><p>${l.steps.length} short steps with the keys on screen.</p>`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'risk safe'; b.textContent = done ? 'Replay lesson' : 'Start lesson';
      b.onclick = () => { Quests.close(); startLesson(k); };
      card.append(b); listBox.append(card);
    }
    wrap.append(listBox);
    body.append(wrap);
  }
  function howto() {
    if (creating || Cosmetics.openState) return;
    if (Quests.talking) Quests.close();
    Quests.show('How to play', '', [['Close']]);
    $('talk').classList.add('pack', 'howto');
    const body = $('talkBody'); body.replaceChildren();
    const groups = [
      ['Move and look', [['W A S D', 'Walk'], ['Shift', 'Run'], ['Drag mouse', 'Look around'], ['Arrow keys', 'Walk and turn'], ['L', 'Mouse lock on or off'], ['Space', 'Jump; in a fight, dodge']]],
      ['People, trade and jobs', [['F', 'Talk, trade and use posts'], ['1 2 3 4', 'Greet'], ['5 6 7', 'Emote: wave, cheer, point'], ['Enter', 'Chat (tabs: All, Party, Nearby)'], ['J', 'Jobs board: escort, cargo, race, desert delivery'], ['I', 'Pack: weapons, armour, food, cloaks'], ['B', 'Wardrobe & collection: clothes, preview, outfits']]],
      ['Fight', [['Click or J', 'Slash'], ['Right click or K', 'Block; block as a blow lands to parry'], ['Tab', 'Switch target'], ['Z / 0', 'Switch weapon: sword, bow, lance, or empty hands (0)'], ['Hold click', 'Draw the bow, let go to loose'], ['G', 'Duel a friend'], ['R / T', 'Heal / drink a draught']]],
      ['Road and world', [['M', 'Great map; click to set a waypoint'], ['X', 'Walk or sail to the waypoint by itself'], ['C', 'Mark this spot'], ['H', 'Mount or call your horse or camel'], ['P', 'Furnish your house'], ['Y', 'Your story'], ['O', 'Friends, party and join by code'], ['Esc', 'Close a window or open the menu'], ['?', 'Guide: items, trade and more']]],
    ];
    const wrap = document.createElement('div');
    wrap.innerHTML = `<div class="howGrid">${groups.map(([title, rows]) => `<div class="howCard"><b>${title}</b><table>${rows.map(([k, v]) => `<tr><td><kbd>${k}</kbd></td><td>${v}</td></tr>`).join('')}</table></div>`).join('')}</div>
      <p class="tradeNote" style="margin-top:8px">Your goal: earn silver, dress well and make a name. Press J for a job, B for your wardrobe and Esc for the menu. The festival moves to a new town each week.</p>`;
    body.append(wrap);
  }
  /* ---------- every frame ---------- */
  function update(dt) {
    const t = td();
    if (lesson) {
      const s = LESSONS[lesson.key]?.steps[lesson.i];
      if (s?.done && s.done()) { lesson.i++; showLessonStep(); }
      return;
    }
    if (t.finished || !running || mapOpen || Cosmetics.openState || creating) return;
    const st = STEPS[t.step]; if (!st) return;
    // talk, buy and sell steps happen while a market window is open; pauses still count them
    const inMarketStep = st.id === 'talk' || st.id === 'buy' || st.id === 'sell';
    if (Quests.talking && !inMarketStep) { wasTalking = true; return; }
    const p = player.model.root.position;
    if (st.id === 'move') {
      if (!lastPos) lastPos = { x: p.x, z: p.z };
      const d = Math.hypot(p.x - lastPos.x, p.z - lastPos.z);
      if (d < 30) moveAcc += d;
      lastPos = { x: p.x, z: p.z };
      if (moveAcc > 14) stepDone();
    } else if (st.id === 'look') {
      if (lookAcc > 0) { lookAcc = 0; stepDone(); }
    } else if (st.id === 'talk') {
      // only the market counter counts here, not a menu or another dialog
      const open = $('talk').style.display === 'block' && $('talk').classList.contains('trade');
      if (open && !wasTalking) { wasTalking = true; stepDone(); }
      wasTalking = open;
    } else if (st.id === 'buy') {
      if ((Cosmetics.stats().bought || 0) > startStats.bought) stepDone();
    } else if (st.id === 'sell') {
      if ((Cosmetics.stats().sold || 0) > startStats.sold) stepDone();
    } else if (st.id === 'deliver') {
      if (t.starterDone) stepDone();
    }
    void dt;
  }
  // Escape leaves a lesson instead of opening the menu behind it
  addEventListener('keydown', e => {
    if (e.code !== 'Escape' || !lesson) return;
    e.preventDefault(); e.stopImmediatePropagation(); endLesson(true);
  }, true);
  addEventListener('game-loaded', () => {
    build();
    startStats.bought = Cosmetics.stats().bought || 0;
    startStats.sold = Cosmetics.stats().sold || 0;
  });
  return {
    start, update, onEvent, startLesson, lessons, howto, hide, show, STEPS: () => STEPS, lessonsList: LESSONS,
    reset: () => { const s = Quests.store; s.tut = { step: 0, finished: false, welcomed: false, lessons: {}, doneOnce: {} }; Quests.save(); },
    get active() { return !!lesson || (!td().finished && running && $('tut')?.classList.contains('on')); }, get lesson() { return lesson; },
  };
})();
