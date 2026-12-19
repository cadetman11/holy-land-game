'use strict';
/* The sound of the world. Small real recordings (sounds/) play for coins, buying, footsteps and jobs done;
   everything else is made as it plays: hooves, steel, bowstrings, water, wind and sail, fire, birds and beasts.
   The recordings are quiet and credited in CREDITS.md. There is no music loop. */
let audio, sfxBus;
const Sound = (() => {
  const KEY = 'holy-land-audio';
  let prefs = { sound: true };
  try { prefs.sound = JSON.parse(localStorage.getItem(KEY))?.sound ?? true; } catch (e) { /* defaults */ }
  let noise, soft, amb, room, lastStep = 0, lastHoof = 0, rose = 0, samplesAsked = false;
  const samples = {};
  const SAMPLE_FILES = { coin: 'sounds/coin.ogg', buy: 'sounds/buy.ogg', done: 'sounds/done.ogg', step1: 'sounds/step01.ogg', step2: 'sounds/step02.ogg', step3: 'sounds/step03.ogg' };
  function loadSamples() {
    if (samplesAsked || !audio || typeof fetch !== 'function') return; samplesAsked = true;
    for (const [k, url] of Object.entries(SAMPLE_FILES)) {
      fetch(url).then(r => { if (!r.ok) throw new Error('no sample'); return r.arrayBuffer(); })
        .then(d => new Promise((res, rej) => audio.decodeAudioData(d, res, rej)))
        .then(b => { samples[k] = b; }).catch(() => { /* recording missing: the made sound stands in */ });
    }
  }
  function playSample(name, vol = 0.25, rate = 1) {
    const b = samples[name];
    if (!b || !audio || audio.state !== 'running' || !prefs.sound) return false;
    const src = audio.createBufferSource(), g = audio.createGain();
    src.buffer = b; src.playbackRate.value = rate; g.gain.value = Math.max(0, vol);
    src.connect(g).connect(sfxBus); src.start();
    return true;
  }
  const wait = { bird: 2, beast: 4, bell: 20, fire: 0, wave: 1, creak: 3, gull: 4, cricket: 0 };
  const rnd = (a, b) => a + Math.random() * (b - a);

  function start() {
    if (!audio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio = new Ctx();
      const press = audio.createDynamicsCompressor();
      press.connect(audio.destination);
      sfxBus = audio.createGain();
      sfxBus.connect(press);
      // a short slap off stone walls, for steel and voices in the streets
      room = audio.createDelay(0.5);
      room.delayTime.value = 0.085;
      const back = audio.createGain(), dull = audio.createBiquadFilter();
      back.gain.value = 0.22;
      dull.type = 'lowpass'; dull.frequency.value = 2400;
      room.connect(dull).connect(back).connect(room);
      dull.connect(sfxBus);
      // two seconds of hiss, and the same again deepened, for everything that rushes, thuds or crunches
      const make = smooth => {
        const b = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), d = b.getChannelData(0);
        for (let i = 0, last = 0; i < d.length; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.035 * white) / 1.035;
          d[i] = smooth ? last * 5 : white;
        }
        return b;
      };
      noise = make(false);
      soft = make(true);
      amb = { murmur: bed('bandpass', 420, 0.8, soft), wind: bed('bandpass', 420, 0.6, noise), gust: bed('bandpass', 900, 3, noise),
        wash: bed('lowpass', 700, 0.4, soft), flap: bed('bandpass', 260, 1.2, noise), rain: bed('highpass', 2600, 0.3, noise) };
      apply();
    }
    if (audio.state !== 'running' && !document.hidden) audio.resume();
    loadSamples();
  }
  function bed(type, freq, q, buffer) {   // endless filtered noise: a crowd, the wind, water along the hull
    const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    src.buffer = buffer; src.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.value = 0;
    src.connect(f).connect(g).connect(sfxBus);
    src.start(0, Math.random());
    return { gain: g.gain, freq: f.frequency };
  }
  function apply() {
    if (audio) sfxBus.gain.value = prefs.sound ? 0.72 : 0;
    const s = document.getElementById('soundToggle');
    if (s) s.textContent = 'Sound: ' + (prefs.sound ? 'on' : 'off');
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* private window */ }
  }
  function toggle() { prefs.sound = !prefs.sound; start(); apply(); }

  /* ---------- the raw makings ---------- */
  const now = () => audio.currentTime;
  function env(g, t, peak, attack, length) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(length, attack + 0.01));
  }
  // a burst of filtered noise, its pitch sliding if asked
  function rush(t, length, freq, q, vol, { type = 'bandpass', to = freq, attack = 0.004, from = noise, echo = false } = {}) {
    const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    src.buffer = from;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(to, t + length);
    env(g, t, vol, attack, length);
    src.connect(f).connect(g).connect(sfxBus);
    if (echo) g.connect(room);
    src.start(t, rnd(0, 1.5 - Math.min(1.4, length))); src.stop(t + length + 0.05);
  }
  // one pitched voice; `path` is how its pitch moves: [when, how high]
  function tone(t, length, path, vol, { type = 'sine', attack = 0.008, echo = false, shake = 0, depth = 0, through = 0, q = 4 } = {}) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(path[0][1], t);
    for (const [when, f] of path.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + when);
    if (shake) {
      const v = audio.createOscillator(), d = audio.createGain();
      v.frequency.value = shake; d.gain.value = depth;
      v.connect(d).connect(o.frequency);
      v.start(t); v.stop(t + length + 0.05);
    }
    env(g, t, vol, attack, length);
    let out = o;
    if (through) {
      const f = audio.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = through; f.Q.value = q;
      out = o.connect(f);
    }
    out.connect(g).connect(sfxBus);
    if (echo) g.connect(room);
    o.start(t); o.stop(t + length + 0.05);
  }
  const thud = (t, freq, vol, length = 0.12) => tone(t, length, [[0, freq], [length, freq * 0.5]], vol, { attack: 0.003 });
  // ringing metal: partials that do not agree with one another, the high ones dying first
  function ring(t, base, vol, length, ratios = [1, 1.47, 2.09, 2.83, 3.91]) {
    ratios.forEach((r, i) => tone(t, length / (1 + i * 0.45), [[0, base * r * rnd(0.985, 1.015)]], vol / (1 + i * 0.6), { attack: 0.001, echo: true }));
  }

  const on = fn => (...a) => { if (audio && audio.state === 'running' && prefs.sound) fn(...a); };
  const voices = {
    /* underfoot */
    step: on((ground = 'earth', weight = 1) => {
      const t = now(), v = 0.55 * weight * rnd(0.85, 1.15), f = rnd(0.9, 1.1);
      if (ground !== 'water') {
        const pick = ground === 'sand' ? ['step3', 'step2'] : ground === 'stone' || ground === 'wood' ? ['step1', 'step2'] : ['step1', 'step2', 'step3'];
        const name = pick[Math.floor(Math.random() * pick.length)];
        if (playSample(name, 0.2 * Math.min(1.5, weight) * (ground === 'grass' ? 0.7 : 1), rnd(0.9, 1.1) * (ground === 'wood' ? 1.12 : 1))) return;
      }
      if (ground === 'stone') { thud(t, 120 * f, 0.09 * v, 0.07); rush(t, 0.05, 2300 * f, 1.4, 0.13 * v, { echo: true }); rush(t + 0.045, 0.04, 3400 * f, 2, 0.05 * v); }
      else if (ground === 'wood') { thud(t, 165 * f, 0.2 * v, 0.11); tone(t, 0.09, [[0, 310 * f], [0.09, 250 * f]], 0.05 * v, { type: 'triangle' }); rush(t, 0.04, 1500, 1, 0.07 * v); }
      else if (ground === 'sand') rush(t, 0.17, 3400 * f, 0.5, 0.075 * v, { to: 1300, attack: 0.04 });
      else if (ground === 'grass') { rush(t, 0.12, 4800 * f, 0.7, 0.05 * v, { type: 'highpass', attack: 0.02 }); thud(t, 85 * f, 0.07 * v, 0.07); }
      else if (ground === 'water') { rush(t, 0.22, 900 * f, 0.8, 0.14 * v, { to: 2600, attack: 0.02 }); rush(t + 0.06, 0.12, 3500, 0.7, 0.05 * v); }
      else { thud(t, 95 * f, 0.11 * v, 0.08); rush(t, 0.09, 1100 * f, 0.9, 0.12 * v, { to: 700 }); rush(t + 0.02, 0.06, 2800, 1, 0.03 * v); }
    }),
    hoof: on((ground = 'earth', gallop = false) => {
      const t = now(), v = (gallop ? 1 : 0.7) * rnd(0.85, 1.15), hard = ground === 'stone' || ground === 'wood';
      for (const [d, f] of [[0, 1], [0.055, 0.86]]) {
        thud(t + d, (hard ? 170 : 110) * f, 0.2 * v, 0.09);
        if (hard) { tone(t + d, 0.05, [[0, 780 * f], [0.05, 520 * f]], 0.11 * v, { type: 'triangle', echo: true }); rush(t + d, 0.035, 2600 * f, 2.5, 0.1 * v); }
        else if (ground === 'water') rush(t + d, 0.18, 1100, 0.7, 0.13 * v, { to: 2800 });
        else rush(t + d, 0.09, (ground === 'sand' ? 2000 : 800) * f, 0.8, 0.12 * v, { to: 500 });
      }
    }),
    rustle: on(() => rush(now(), 0.22, 900, 0.7, 0.09, { to: 2400, attack: 0.07 })),
    splash: on((big = 1) => {
      const t = now();
      rush(t, 0.18 + 0.4 * big, 700, 0.5, 0.28 * big, { type: 'lowpass', to: 2600, attack: 0.015 });
      rush(t + 0.05, 0.15 + 0.5 * big, 4200, 0.6, 0.1 * big, { to: 1800, attack: 0.03 });
      for (let i = 0; i < 2 + big * 4; i++) tone(t + rnd(0.1, 0.5), 0.05, [[0, rnd(500, 1100)], [0.05, rnd(1200, 2000)]], 0.025 * big);   // drops falling back
    }),

    /* steel and bow */
    swish: on(() => rush(now(), 0.19, 500 * rnd(0.85, 1.15), 2.2, 0.3, { to: 2600, attack: 0.09 })),
    clang: on(() => { const t = now(); rush(t, 0.05, 4200, 0.8, 0.22, { echo: true }); ring(t, rnd(560, 700), 0.085, 0.55); thud(t, 180, 0.1, 0.06); }),
    parry: on(() => { const t = now(); rush(t, 0.07, 5200, 0.8, 0.26, { echo: true }); ring(t, rnd(820, 940), 0.11, 1.1); rush(t + 0.03, 0.28, 3000, 5, 0.09, { to: 6500 }); }),
    hit: on(() => { const t = now(); thud(t, 130, 0.42, 0.14); rush(t, 0.11, 620, 0.9, 0.26, { from: noise, to: 240 }); rush(t + 0.01, 0.05, 2000, 1.2, 0.07); }),
    draw: on(() => { const t = now(); for (let i = 0; i < 7; i++) rush(t + i * 0.085 + rnd(0, 0.03), 0.035, rnd(380, 700), 9, 0.07 + i * 0.008); rush(t, 0.7, 1200, 3, 0.02, { to: 2200, attack: 0.3 }); }),
    loose: on(() => {
      const t = now();
      tone(t, 0.3, [[0, 190], [0.04, 120], [0.3, 108]], 0.19, { type: 'triangle', attack: 0.002, shake: 38, depth: 7 });   // the string
      rush(t, 0.05, 2400, 1, 0.13);
      rush(t + 0.02, 0.32, 3000, 3, 0.11, { to: 900, attack: 0.02 });   // the arrow going
    }),
    arrow: on((into = 'wood', loud = 1) => {
      const t = now();
      if (into === 'water') return voices.splash(0.2 * loud);
      thud(t, into === 'flesh' ? 110 : 210, 0.25 * loud, 0.09);
      rush(t, 0.05, into === 'flesh' ? 700 : 1700, 1.5, 0.18 * loud);
      if (into === 'wood') tone(t, 0.22, [[0, 260], [0.22, 235]], 0.05 * loud, { type: 'triangle', shake: 27, depth: 30 });   // the shaft quivering
    }),

    /* people and dealings */
    coin: on(() => {
      if (playSample('coin', 0.34, rnd(0.95, 1.08))) return;
      const t = now(); for (let i = 0; i < 6; i++) ring(t + i * 0.045 + rnd(0, 0.02), rnd(2300, 3300), 0.028, 0.16, [1, 1.53, 2.31]); rush(t, 0.2, 6000, 1, 0.025);
    }),
    buy: on(() => { if (!playSample('buy', 0.22, 1.28)) voices.coin(); }),
    accept: on(() => { const t = now(); thud(t, 240, 0.14, 0.09); thud(t + 0.12, 320, 0.14, 0.09); ring(t + 0.12, 660, 0.03, 0.7, [1, 2, 3.01]); }),
    fanfare: on((done = true) => {
      if (done && playSample('done', 0.32)) { horn(now(), 1, [[0, 196], [0.18, 220], [0.5, 220], [0.58, 294], [1.5, 294]], 1.6, 0.055); return; }
      horn(now(), 1, [[0, 196], [0.18, 220], [0.5, 220], [0.58, 294], [1.5, 294]], 1.6, 0.17);
    }),
    open: on(() => rush(now(), 0.11, 1100, 1.2, 0.025, { to: 1900, attack: 0.02 })),
    close: on(() => rush(now(), 0.11, 1500, 1.2, 0.022, { to: 800, attack: 0.02 })),
    horn: on((far = 1) => horn(now(), far, [[0, 150], [0.22, 172], [1.1, 170], [1.25, 148]], 1.35, 0.2)),
    talk: on(() => {   // a few syllables, no words
      const t = now(), base = rnd(105, 190);
      for (let i = 0; i < 3 + (Math.random() * 3 | 0); i++) tone(t + i * 0.13, 0.11, [[0, base * rnd(0.9, 1.25)], [0.11, base * rnd(0.85, 1.1)]], 0.3, { type: 'sawtooth', attack: 0.025, through: rnd(450, 900), q: 6 });
    }),

    /* the horse */
    whistle: on(() => {   // two notes through the teeth: up, then higher and falling away
      const t = now();
      tone(t, 0.3, [[0, 1150], [0.2, 1850], [0.3, 1800]], 0.075, { attack: 0.04, shake: 6, depth: 14, echo: true });
      tone(t + 0.38, 0.55, [[0, 1500], [0.14, 2250], [0.55, 1200]], 0.085, { attack: 0.05, shake: 6, depth: 22, echo: true });
      rush(t, 0.3, 1600, 12, 0.05, { to: 1800, attack: 0.05 }); rush(t + 0.38, 0.5, 2000, 12, 0.05, { to: 1300, attack: 0.05 });
    }),
    neigh: on((loud = 1) => {   // an answering whinny: a high call shaking apart as it falls
      const t = now();
      for (const [mult, v] of [[1, 0.2], [1.5, 0.09]]) tone(t, 1.25, [[0, 620 * mult], [0.14, 1150 * mult], [0.5, 900 * mult], [1.25, 330 * mult]], v * loud, { type: 'sawtooth', attack: 0.07, shake: 11.5, depth: 90 * mult, through: 1500, q: 1.4, echo: true });
      rush(t, 1.1, 1900, 1.5, 0.05 * loud, { to: 700, attack: 0.1 });
    }),
    snort: on(() => { const t = now(); for (let i = 0; i < 9; i++) rush(t + i * 0.035, 0.03, rnd(350, 700), 1.2, 0.13 * (1 - i / 11)); }),

    /* beasts and birds */
    bleat: on((v = 1) => { const f = rnd(380, 520); tone(now(), 0.7, [[0, f], [0.1, f * 1.08], [0.7, f * 0.86]], 0.11 * v, { type: 'sawtooth', attack: 0.05, shake: 10, depth: f * 0.09, through: 1100, q: 2 }); }),
    cluck: on((v = 1) => { const t = now(); for (let i = 0; i < 4; i++) { const d = i * rnd(0.11, 0.17); tone(t + d, i === 3 ? 0.2 : 0.06, [[0, 480], [0.04, i === 3 ? 900 : 620]], 0.09 * v, { type: 'sawtooth', through: 1400, q: 3 }); } }),
    bark: on((v = 1) => { const t = now(), f = rnd(190, 330); for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) { const d = i * 0.26; tone(t + d, 0.15, [[0, f], [0.04, f * 1.9], [0.15, f * 0.9]], 0.19 * v, { type: 'sawtooth', attack: 0.012, through: 900, q: 1.6, echo: true }); rush(t + d, 0.1, 1200, 1, 0.07 * v); } }),
    bray: on((v = 1) => { const t = now(); for (let i = 0; i < 3; i++) { const d = i * 0.5; tone(t + d, 0.2, [[0, 520], [0.2, 640]], 0.1 * v, { type: 'sawtooth', attack: 0.06, through: 1400, q: 2 }); tone(t + d + 0.22, 0.27, [[0, 250], [0.27, 180]], 0.12 * v, { type: 'sawtooth', attack: 0.04, through: 700, q: 2 }); } }),
    grunt: on((v = 1) => { const f = rnd(110, 160); tone(now(), 0.9, [[0, f], [0.3, f * 1.5], [0.9, f * 0.8]], 0.2 * v, { type: 'sawtooth', attack: 0.15, shake: 17, depth: f * 0.18, through: 420, q: 2 }); }),   // a camel complaining
    bird: on((v = 1) => {
      const t = now(), f = rnd(2300, 3800), kind = Math.random() * 3 | 0;
      if (kind === 0) for (let i = 0; i < 3; i++) tone(t + i * 0.11, 0.07, [[0, f], [0.07, f * 1.3]], 0.022 * v);
      else if (kind === 1) tone(t, 0.4, [[0, f], [0.12, f * 1.4], [0.25, f * 0.9], [0.4, f * 1.2]], 0.02 * v, { shake: 28, depth: f * 0.06 });
      else for (let i = 0; i < 2; i++) tone(t + i * 0.45, 0.32, [[0, 620], [0.08, 690], [0.32, 560]], 0.05 * v, { attack: 0.05 });   // a dove
    }),
    gull: on((v = 1) => { const t = now(); for (let i = 0; i < 3; i++) tone(t + i * 0.34, 0.28, [[0, 1300], [0.07, 1900], [0.28, 1100]], 0.05 * v, { type: 'sawtooth', through: 2100, q: 2, attack: 0.03 }); }),
    cricket: on((v = 1) => { const t = now(); for (let i = 0; i < 4; i++) tone(t + i * 0.045, 0.03, [[0, 4300 + rnd(-30, 30)]], 0.012 * v); }),
    bell: on((v = 1) => { const t = now(); for (const [r, a, d] of [[1, 0.06, 3.4], [2.0, 0.035, 2.4], [2.67, 0.022, 1.6], [4.1, 0.012, 0.9]]) tone(t, d, [[0, 330 * r]], a * v, { attack: 0.004 }); thud(t, 400, 0.03 * v, 0.03); }),
    crackle: on((v = 1) => { const t = now(); for (let i = 0; i < 3; i++) rush(t + rnd(0, 0.18), rnd(0.008, 0.03), rnd(1200, 4200), 1.5, rnd(0.04, 0.13) * v); }),
    wave: on((v = 1) => rush(now(), 2.6, 300, 0.4, 0.2 * v, { type: 'lowpass', to: 1500, attack: 1.2, from: soft })),
    thunder: on((delay = 0, v = 1) => {   // a crack, then rolling thunder that fades away
      const t = now() + Math.max(0, delay), p = rnd(0.85, 1.1);
      rush(t, 0.18, 1800, 0.8, 0.22 * v, { type: 'bandpass', to: 480, attack: 0.006 });
      thud(t, 52, 0.32 * v, 0.6);
      rush(t, 3.6, 170 * p, 0.6, 0.44 * v, { type: 'lowpass', to: 55, attack: 0.05, from: soft });
      rush(t + 0.07, 2.4, 250 * p, 0.8, 0.28 * v, { type: 'lowpass', to: 70, attack: 0.14, from: soft });
      rush(t + rnd(0.28, 0.6), 2.8, 180 * p, 0.7, 0.19 * v, { type: 'lowpass', to: 45, attack: 0.45, from: soft });
    }),
    creak: on((v = 1) => { const f = rnd(90, 150); tone(now(), 0.55, [[0, f], [0.25, f * 1.35], [0.55, f * 1.05]], 0.09 * v, { type: 'sawtooth', attack: 0.12, shake: 23, depth: f * 0.2, through: 620, q: 7 }); }),
    flap: on((v = 1) => rush(now(), 0.14, 420, 0.8, 0.22 * v, { to: 160 })),
    prayer: on(() => {   // a quiet reed-flute call from the minaret: seven soft notes, no voice
      const t = now();
      const notes = [[0, 0.6, 293.66], [0.62, 0.55, 311.13], [1.2, 0.75, 349.23], [2.0, 0.9, 392.0], [2.95, 0.55, 349.23], [3.55, 0.6, 311.13], [4.2, 1.7, 293.66]];
      for (const [at, len, f] of notes) {
        tone(t + at, len, [[0, f * 0.995], [len * 0.3, f], [len, f * 0.99]], 0.07, { type: 'triangle', attack: 0.09, echo: true, shake: 4.5, depth: 1.8 });
        tone(t + at, len, [[0, f * 2], [len, f * 2]], 0.014, { type: 'sine', attack: 0.14, echo: true });
      }
    }),
  };
  function horn(t, far, path, length, vol) {   // a ram's horn
    for (const [mult, v] of [[1, 1], [2.01, 0.45]]) tone(t, length, path.map(([w, f]) => [w, f * mult]), vol * v * far, { type: 'sawtooth', attack: 0.09, through: 640 * mult, q: 1.3, shake: 5, depth: 2 * mult, echo: true });
    rush(t, length * 0.8, 1100, 4, 0.04 * far, { attack: 0.1 });
  }

  /* ---------- the world around you ---------- */
  // what is underfoot
  function ground(x, z) {
    if (platformAt(x, z)) return 'wood';
    if (insideWalls(x, z) || inHouse(x, z)) return 'stone';
    const h = height(x, z);
    if (!platformAt(x, z) && h < SEA.level + 0.35 && (SEA.inland(x, z) < 0 || Terrain.nileDist(x, z) < 60 || Terrain.riverDist(x, z) < 40)) return 'water';
    if (x < -10000 || x > 16000 || z > 10000 || SEA.inland(x, z) < 80) return 'sand';
    if (x < -4500) return Terrain.nileDist(x, z) < 420 ? 'grass' : 'sand';
    if (z < -15000) return h > SEA.level + 35 ? 'grass' : 'earth';
    if (x > 480 && x < 2300 && z < 2200) return Terrain.jordanDist(x, z) < 300 ? 'grass' : 'earth';
    return (x < -450 && z < 700) || z < -900 ? 'grass' : 'earth';
  }
  const set = (g, v, slow = 0.6) => g.setTargetAtTime(prefs.sound ? v : 0, now(), slow);
  const every = (key, dt, low, high, fn) => { if ((wait[key] -= dt) > 0) return; wait[key] = rnd(low, high); fn(); };
  // the nearest of a list to you, as a loudness from nought to one
  const close = (list, p, reach, at = o => o) => {
    let best = reach, found = null;
    for (const o of list) {
      const q = at(o), d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < best) { best = d; found = o; }
    }
    return [found ? 1 - best / reach : 0, found];
  };
  const CRIES = { sheep: 'bleat', goat: 'bleat', donkey: 'bray', dog: 'bark', hen: 'cluck' };

  function update(dt) {
    if (!audio || audio.state !== 'running') return;
    const p = player.model.root.position, playing = running && !mapOpen && !creating;
    const inside = playing && insideWalls(p.x, p.z), roofed = playing && inHouse(p.x, p.z);
    const sailing = playing && Boats.aboard, wind = Wind.now(), hour = Daylight.hour, night = hour < 5.5 || hour > 19;
    const coast = playing ? clamp(1 - Math.abs(SEA.inland(p.x, p.z)) / 130, 0, 1) : 0;
    const stormKind = typeof Storms !== 'undefined' && running && !creating ? Storms.kind : '';
    const stormSea = stormKind === 'sea' ? Storms.strength : 0, stormSand = stormKind === 'sand' ? Storms.strength : 0;
    const stormGust = typeof Storms !== 'undefined' && stormKind ? Storms.gust : 0, stormAny = stormSea + stormSand;

    // the standing sounds
    set(amb.murmur.gain, inside && !roofed && !night ? 0.11 : 0, 0.8);
    amb.murmur.freq.setTargetAtTime(330 + Math.random() * 320, now(), 0.25);
    const open = !playing || roofed ? 0 : inside ? 0.3 : 1;
    const windGain = sailing ? 0.035 + 0.05 * wind.force : 0.018 * wind.force;
    set(amb.wind.gain, open * (windGain + stormAny * (0.13 + 0.13 * stormGust)), 0.35);
    amb.wind.freq.setTargetAtTime(280 + 260 * wind.force + stormAny * 220 + Math.random() * 120, now(), 0.9);
    set(amb.gust.gain, open && ((wind.gust && (sailing || p.x > 300) ? 0.03 : 0) + stormAny * (0.02 + 0.08 * stormGust)), 0.3);
    amb.gust.freq.setTargetAtTime(650 + Math.random() * 500 + stormSand * 700, now(), 0.5);
    const way = sailing ? Math.min(1, Math.abs(Boats.speed) / 22) : 0;
    set(amb.wash.gain, way * 0.3 + stormSea * 0.12, 0.5);
    amb.wash.freq.setTargetAtTime(350 + 900 * way + Math.random() * 180 + stormSea * 500, now(), 0.3);
    const shaking = sailing && Boats.set > 0.1 && Boats.reading().off > 140;
    set(amb.flap.gain, shaking ? 0.04 : 0, 0.3);
    set(amb.rain.gain, open * (stormSea * (0.30 + 0.06 * stormGust) + stormSand * 0.22), 0.5);
    if (!playing) return;

    if (shaking) every('cricket', dt, 0.08, 0.26, () => voices.flap(rnd(0.3, 0.8)));
    else if (night && !inside && !sailing && !stormAny) every('cricket', dt, 0.25, 0.9, () => voices.cricket(rnd(0.4, 1)));
    if (sailing) every('creak', dt, stormSea ? 0.8 : 2.5, stormSea ? 2.2 : 7, () => voices.creak(0.4 + way * 0.6 + stormSea * 0.4));
    if (coast > 0.05 || (sailing && SEA.inland(p.x, p.z) < -60)) every('wave', dt, stormSea ? 1.2 : 2.6, stormSea ? 2.4 : 5, () => voices.wave((sailing ? 0.3 : coast) + stormSea * 0.25));
    if (coast > 0.25 && !night && !stormAny) every('gull', dt, 5, 14, () => voices.gull(coast * rnd(0.4, 1)));
    if (!night && !roofed && !sailing && !stormAny) every('bird', dt, 3, 10, () => voices.bird(inside ? 0.6 : 1));
    if (inside && !night) every('bell', dt, 45, 110, () => voices.bell(rnd(0.4, 0.9)));
    every('beast', dt, 2.5, 7, () => {   // whatever is grazing, barking or clucking nearby
      const [v, herd] = close(Life.herds.filter(h => CRIES[h.kind.name]), p, 55);
      if (herd && Math.random() < 0.6) return voices[CRIES[herd.kind.name]](v);
      const [c] = close(camels, p, 30, o => o.root.position);
      if (c && Math.random() < 0.4) voices.grunt(c);
    });
    const [blaze] = close(Life.fires, p, 26);
    if (blaze) every('fire', dt, 0.05, 0.22, () => voices.crackle(blaze));

    // feet and hooves
    if (Shop.mounted) {
      const fast = Shop.horse.gallop > 0.5, beatNo = Math.floor(Shop.horse.step * (fast ? 3 : 4));
      if (Shop.horse.pace > 0.5 && beatNo !== lastHoof) { lastHoof = beatNo; Shop.camel ? voices.step(ground(p.x, p.z), 1.5) : voices.hoof(ground(p.x, p.z), fast); }   // camels tread softly
      else if (Shop.horse.pace < 0.2 && Math.random() < dt / 14) Shop.camel ? voices.grunt(0.7) : voices.snort();
    } else if (player.moving && player.state === 'idle' && !Swim.wet && !Boats.aboard) {
      const n = Math.floor(player.walk / Math.PI);
      if (Swim.rise === 0 && (n !== lastStep || rose > 0)) { lastStep = n; voices.step(ground(p.x, p.z), rose > 0 ? 1.8 : 1); }
    } else if (rose > 0 && Swim.rise === 0 && !Swim.wet) voices.step(ground(p.x, p.z), 1.8);
    rose = Swim.rise;
  }

  addEventListener('pointerdown', start);
  addEventListener('keydown', e => {
    start();
    if (e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyN') toggle();
  });
  document.addEventListener('visibilitychange', () => { if (audio) audio[document.hidden ? 'suspend' : 'resume'](); });
  addEventListener('game-loaded', () => {
    document.getElementById('soundToggle').onclick = toggle;
    apply();
  });

  return { ...voices, start, update, toggle, ground, playSample, get samples() { return Object.keys(samples); }, get state() { return { prefs, running: !!audio && audio.state === 'running', samples: Object.keys(samples) }; } };
})();
