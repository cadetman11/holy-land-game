'use strict';
/* All music and sound is made here as it plays: original melodies, no recordings. */
let audio, sfxBus, musicBus;
const Sound = (() => {
  const KEY = 'holy-land-audio';
  let prefs = { music: true, sound: true };
  try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { /* defaults */ }
  let master, echo, noise, amb, timer;
  let mode = 'city', nextNote = 0, beat = 0, phrase = 0, lastStep = 0, lastHoof = 0, chirp = 2, bleatIn = 4;

  function start() {
    if (!audio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio = new Ctx();
      master = audio.createDynamicsCompressor();
      master.connect(audio.destination);
      sfxBus = audio.createGain();
      musicBus = audio.createGain();
      sfxBus.connect(master);
      musicBus.connect(master);
      // a little stone-hall echo for the instruments
      echo = audio.createDelay(1);
      echo.delayTime.value = 0.31;
      const back = audio.createGain(), soft = audio.createBiquadFilter();
      back.gain.value = 0.28;
      soft.type = 'lowpass'; soft.frequency.value = 2200;
      echo.connect(soft).connect(back).connect(echo);
      soft.connect(musicBus);
      noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      amb = { murmur: bed('bandpass', 420, 0.8), wind: bed('lowpass', 380, 0.5) };
      apply();
      nextNote = audio.currentTime + 0.1;
      timer = setInterval(schedule, 80);
    }
    if (audio.state !== 'running' && !document.hidden) audio.resume();
  }
  function bed(type, freq, q) {   // endless filtered noise: a crowd, or the wind
    const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    src.buffer = noise; src.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.value = 0;
    src.connect(f).connect(g).connect(sfxBus);
    src.start(0, Math.random());
    return { gain: g.gain, freq: f.frequency };
  }
  function apply() {
    if (audio) {
      sfxBus.gain.value = prefs.sound ? 1 : 0;
      musicBus.gain.value = prefs.sound && prefs.music ? 0.55 : 0;
    }
    const m = document.getElementById('musicToggle'), s = document.getElementById('soundToggle');
    if (m) m.textContent = 'Music: ' + (prefs.music ? 'on' : 'off');
    if (s) s.textContent = 'Sound: ' + (prefs.sound ? 'on' : 'off');
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* private window */ }
  }
  function toggle(which) { prefs[which] = !prefs[which]; start(); apply(); }

  /* ---------- instruments ---------- */
  const hz = n => 146.83 * Math.pow(2, n / 12);   // semitones above D
  function env(g, t, peak, attack, length) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  }
  const strings = new Map();
  function pluck(n, t, vol, out = musicBus) {   // an oud: a plucked string that rings and fades
    let buf = strings.get(n);
    if (!buf) {
      const rate = audio.sampleRate, len = Math.floor(rate * 1.6), period = Math.round(rate / hz(n));
      buf = audio.createBuffer(1, len, rate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = i < period ? Math.random() * 2 - 1 : (d[i - period] + d[i - period + 1 < i ? i - period + 1 : i - period]) * 0.4975;
      strings.set(n, buf);
    }
    const src = audio.createBufferSource(), g = audio.createGain(), f = audio.createBiquadFilter();
    src.buffer = buf;
    f.type = 'lowpass'; f.frequency.value = 2600;
    g.gain.value = vol;
    src.connect(f).connect(g).connect(out);
    if (out === musicBus) g.connect(echo);
    src.start(t);
  }
  function flute(n, t, length, vol) {   // a reed flute, breathy with a slow vibrato
    const o = audio.createOscillator(), v = audio.createOscillator(), depth = audio.createGain(), g = audio.createGain();
    o.type = 'triangle'; o.frequency.value = hz(n);
    v.frequency.value = 5.2; depth.gain.value = hz(n) * 0.011;
    v.connect(depth).connect(o.frequency);
    env(g, t, vol, 0.14, length);
    o.connect(g).connect(musicBus);
    g.connect(echo);
    o.start(t); v.start(t); o.stop(t + length); v.stop(t + length);
    hiss(t, length, hz(n) * 2, 9, vol * 0.5, musicBus, 0.12);
  }
  function hiss(t, length, freq, q, vol, out = sfxBus, attack = 0.005, type = 'bandpass') {
    const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    src.buffer = noise;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    env(g, t, Math.max(0.0002, vol), attack, length);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random()); src.stop(t + length + 0.05);
  }
  function note(freq, t, length, vol, type = 'sine', slide = 1, out = sfxBus, attack = 0.008) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
    env(g, t, vol, attack, length);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + length + 0.05);
  }
  const doum = (t, v) => note(105, t, 0.3, v, 'sine', 0.55, musicBus);
  const tek = (t, v) => hiss(t, 0.08, 3200, 1.5, v, musicBus);

  /* ---------- the music ---------- */
  // Scales in semitones above D, and short melodies written as steps of the scale.
  const SONGS = {
    city:    { scale: [0, 1, 4, 5, 7, 8, 10], bpm: 84, drum: 'D..t.tD.t...D.t.',
      tunes: [[0, , 2, 3, 4, , 3, 2, 3, , 2, 1, 0, , , ,], [4, , 4, 5, 4, 3, 2, , 3, 4, 3, 2, 1, , 0, ,], [7, , 6, 5, 4, , 5, 4, 3, , 2, 3, 4, , , ,], [2, 3, 4, , 2, 1, 0, , 1, 2, 1, 0, -1, , 0, ,]] },
    country: { scale: [0, 2, 3, 5, 7, 9, 10], bpm: 66, drum: 'D.......t.......',
      tunes: [[0, , , , 4, , , , 3, , 2, , 4, , , ,], [7, , , , 6, , 4, , 5, , , , 4, , , ,], [2, , 3, , 4, , , , 1, , 2, , 0, , , ,]] },
    battle:  { scale: [0, 1, 4, 5, 7, 8, 10], bpm: 138, drum: 'D.tDD.t.D.tDDttt',
      tunes: [[0, 0, 7, , 0, 0, 5, , 0, 0, 4, , 3, 2, 1, ,], [4, 5, 4, 3, 4, , 7, , 4, 5, 4, 3, 2, , 1, ,]] },
  };
  const degree = (song, d) => song.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);

  function schedule() {
    if (!audio || audio.state !== 'running') return;
    if (nextNote < audio.currentTime - 0.2) nextNote = audio.currentTime + 0.05;
    while (nextNote < audio.currentTime + 0.25) {
      const song = SONGS[mode], step = 60 / song.bpm / 4, i = beat % 16, t = nextNote;
      const d = song.tunes[phrase % song.tunes.length][i];
      if (prefs.music && prefs.sound) {
        const battle = mode === 'battle', turn = Math.floor(phrase / song.tunes.length) % 2;   // oud first, then flute
        if (d !== undefined) {
          if (mode === 'country' || (turn && !battle)) flute(degree(song, d) + 12, t, step * 3.6, 0.09);
          else pluck(degree(song, d) + 12, t, battle ? 0.3 : 0.34);
        }
        if (i % 8 === 0) { pluck(-12, t, 0.34); pluck(battle ? -5 : 7 - 12, t + step * (battle ? 2 : 4), 0.2); }
        if (i === 0) note(hz(-12), t, step * 15, 0.035, 'sawtooth', 1, musicBus, 0.6);   // drone
        if (song.drum[i] === 'D') doum(t, battle ? 0.34 : 0.2);
        else if (song.drum[i] === 't') tek(t, battle ? 0.16 : 0.07);
      }
      nextNote += step;
      if (++beat % 16 === 0) phrase++;
    }
  }

  /* ---------- the world around you ---------- */
  const at = () => audio.currentTime;
  const on = fn => (...a) => { if (audio && audio.state === 'running') fn(...a); };
  const sfxOnly = {
    step: on(soft => hiss(at(), 0.09, soft ? 900 : 1700, 1.2, soft ? 0.07 : 0.1)),
    hoof: on(loud => { for (const [d, f] of [[0, 620], [0.09, 540]]) { note(f * 0.35, at() + d, 0.07, 0.09 * loud, 'triangle', 0.6); hiss(at() + d, 0.05, f * 3, 3, 0.09 * loud); } }),
    coin: on(() => [1760, 2350, 2790].forEach((f, i) => note(f, at() + i * 0.07, 0.28, 0.07, 'triangle'))),
    accept: on(() => [0, 7].forEach((n, i) => pluck(n + 12, at() + i * 0.14, 0.5, sfxBus))),
    fanfare: on(() => [0, 4, 7, 12, 16].forEach((n, i) => pluck(n + 12, at() + i * 0.11, 0.55, sfxBus))),
    talk: on(() => note(330, at(), 0.09, 0.06, 'triangle', 1.25)),
    whistle: on(() => { note(1400, at(), 0.16, 0.09, 'sine', 1.5); note(2100, at() + 0.18, 0.24, 0.09, 'sine', 0.75); }),
    bleat: on(v => { for (let i = 0; i < 5; i++) note(520 - i * 12, at() + i * 0.07, 0.09, 0.05 * (v ?? 1), 'sawtooth', 0.94); }),
    bell: on(() => [392, 784, 1180].forEach((f, i) => note(f, at(), 2.6 - i * 0.6, 0.035 / (i + 1), 'sine', 0.998))),
    bird: on(() => { const f = 2400 + Math.random() * 1400; for (let i = 0; i < 3; i++) note(f, at() + i * 0.11, 0.08, 0.025, 'sine', 1.25); }),
  };

  function update(dt) {
    if (!audio) return;
    const p = player.model.root.position, inside = !creating && insideWalls(p.x, p.z);
    const playing = running && !mapOpen && !creating;
    const want = !creating && running && duel && player.state !== 'dead' && foe.state !== 'dead' ? 'battle' : creating || !running || inside ? 'city' : 'country';
    if (want !== mode) { mode = want; beat = 0; phrase = 0; }
    amb.murmur.gain.setTargetAtTime(playing && inside ? 0.05 : 0, at(), 0.8);
    amb.wind.gain.setTargetAtTime(playing && !inside ? 0.09 : 0, at(), 0.8);
    amb.murmur.freq.setTargetAtTime(380 + Math.random() * 260, at(), 0.3);
    amb.wind.freq.setTargetAtTime(260 + Math.random() * 300, at(), 1.2);
    if (!playing) return;

    if ((chirp -= dt) < 0) {
      chirp = 3 + Math.random() * 7;
      if (!inside) sfxOnly.bird();
      else if (Math.random() < 0.25) sfxOnly.bell();
    }
    if ((bleatIn -= dt) < 0) {   // flocks on the hillsides
      bleatIn = 2 + Math.random() * 5;
      const d = Math.min(...[[160, 40], [-105, 85], [95, -135], [-130, -130]].map(([x, z]) => Math.hypot(p.x - x, p.z - z)));
      if (d < 45) sfxOnly.bleat(1 - d / 45);
    }
    if (Shop.mounted) {
      const beatNo = Math.floor(Shop.horse.step * (Shop.horse.gallop > 0.5 ? 3 : 4));   // three or four hoofbeats to a stride
      if (Shop.horse.pace > 0.5 && beatNo !== lastHoof) { lastHoof = beatNo; sfxOnly.hoof(1); }
    } else if (player.moving && player.state === 'idle') {
      const n = Math.floor(player.walk / Math.PI);
      if (n !== lastStep) { lastStep = n; sfxOnly.step(!inside); }
    }
  }

  addEventListener('pointerdown', start);
  addEventListener('keydown', e => {
    start();
    if (e.repeat || e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyN') toggle('sound');
    if (e.code === 'KeyB') toggle('music');
  });
  document.addEventListener('visibilitychange', () => { if (audio) audio[document.hidden ? 'suspend' : 'resume'](); });
  addEventListener('DOMContentLoaded', () => {
    document.getElementById('musicToggle').onclick = () => toggle('music');
    document.getElementById('soundToggle').onclick = () => toggle('sound');
    apply();
  });

  return { ...sfxOnly, start, update, toggle, get state() { return { mode, prefs, running: !!audio && audio.state === 'running', notes: beat }; } };
})();
