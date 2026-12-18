'use strict';
/* World polish: wind-blown sand and cloth, ripples on the dunes, mud by the spring houses,
   fading footprints, short speech bubbles over the crowd, and the money counter. */
const Polish = (() => {
  const windClock = { value: 0 };
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- cloth in the wind (banners, tents, awnings) ---------- */
  try {
    const mat_ = KINDS.cloth.material;
    if (mat_ && !mat_.userData.windPatched) {
      mat_.userData.windPatched = true;
      mat_.onBeforeCompile = shader => {
        shader.uniforms.uWindClock = windClock;
        shader.vertexShader = 'uniform float uWindClock;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float wPhase = uWindClock * 2.4 + position.x * 0.7 + position.z * 0.5 + position.y * 1.1;
          transformed.x += sin(wPhase) * 0.035;
          transformed.z += cos(uWindClock * 1.8 + position.z * 0.6 + position.y * 0.9) * 0.03;`);
      };
      mat_.customProgramCacheKey = () => 'windcloth';
      mat_.needsUpdate = true;
    }
  } catch (e) { /* cosmetic only */ }

  /* ---------- blown sand ---------- */
  const SAND_N = 170, sandOff = [];
  const sandPos = new Float32Array(SAND_N * 3);
  for (let i = 0; i < SAND_N; i++) sandOff.push({ x: rnd(-28, 28), y: rnd(0.15, 3.4), z: rnd(-28, 28), s: rnd(0.7, 1.6) });
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(sandPos, 3));
  let sandTex = null;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.5)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    sandTex = new THREE.CanvasTexture(c);
  } catch (e) { sandTex = null; }
  const sandMat = new THREE.PointsMaterial({ color: 0xe2c084, map: sandTex, size: 0.32, transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true, alphaTest: 0.01 });
  const sandPts = new THREE.Points(sandGeo, sandMat);
  sandPts.frustumCulled = false;
  sandPts.renderOrder = 2;
  scene.add(sandPts);

  /* ---------- sand ripple overlay ---------- */
  let ripple = null;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 512);
    for (let i = 0; i < 26; i++) {
      const y = (i + 0.5) * 512 / 26;
      g.strokeStyle = `rgba(96,68,34,${0.14 + (i % 3) * 0.035})`;
      g.lineWidth = 1.4 + (i % 2);
      g.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const yy = y + Math.sin(x / 37 + i * 1.7) * 6 + Math.sin(x / 13 + i) * 2;
        x ? g.lineTo(x, yy) : g.moveTo(x, yy);
      }
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    ripple = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), mat);
    ripple.rotation.x = -Math.PI / 2;
    ripple.renderOrder = 1;
    scene.add(ripple);
  } catch (e) { ripple = null; }

  /* ---------- mud patches beside the spring houses ---------- */
  let mudTex = null;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
    gr.addColorStop(0, 'rgba(66,46,28,0.78)');
    gr.addColorStop(0.55, 'rgba(84,60,36,0.55)');
    gr.addColorStop(1, 'rgba(84,60,36,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
    mudTex = new THREE.CanvasTexture(c);
  } catch (e) { mudTex = null; }
  let mudBuilt = false;
  function buildMud() {
    if (mudBuilt || !mudTex) return;
    mudBuilt = true;
    try {
      const mat = new THREE.MeshBasicMaterial({ map: mudTex, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const geo = new THREE.CircleGeometry(3.6, 20);
      for (const s of shells) {
        if (s.kind !== 'stone' || Math.abs(s.w - 7.5) > 0.25 || Math.abs(s.d - 5.5) > 0.25) continue;
        const x = s.x, z = s.z + 5.2;
        if (Terrain.wet(x, z)) continue;
        const m = new THREE.Mesh(geo, mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, height(x, z) + 0.045, z);
        m.scale.set(1, 0.75, 1);
        m.renderOrder = 1;
        scene.add(m);
      }
    } catch (e) { /* cosmetic only */ }
  }

  /* ---------- fading footprints ---------- */
  const FOOT_N = 44, feet = [];
  let footMat = null, footNext = 0, footSide = 1, footLast = null;
  try {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(30,20,12,0.72)';
    g.beginPath(); g.ellipse(32, 38, 17, 31, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(32, 96, 13, 20, 0, 0, 7); g.fill();
    footMat = new THREE.CanvasTexture(c);
    const geo = new THREE.PlaneGeometry(0.22, 0.42);
    for (let i = 0; i < FOOT_N; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: footMat, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const m = new THREE.Mesh(geo, mat);
      m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2;
      m.visible = false; m.renderOrder = 1;
      scene.add(m);
      feet.push({ m, life: 0 });
    }
  } catch (e) { /* cosmetic only */ }

  /* ---------- short speech bubbles over the crowd ---------- */
  const PHRASES = ['Peace be upon you', 'Fresh water here!', 'Good bread today', 'God keep you', 'Dates, sweet dates', 'Mind the cart', 'Lovely morning', 'Blessings on you', 'Welcome, traveller', 'Fair prices!'];
  const EVENING_PHRASES = PHRASES.map(p => p === 'Lovely morning' ? 'Cool night air' : p);
  const bubbles = [];
  let bubbleCool = 2;
  try {
    for (let i = 0; i < 4; i++) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const tex = new THREE.CanvasTexture(c);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0 }));
      spr.scale.set(2.9, 0.72, 1); spr.visible = false; scene.add(spr);
      bubbles.push({ c, tex, spr, life: 0 });
    }
  } catch (e) { /* cosmetic only */ }
  function showBubble(b, text, x, y, z) {
    const g = b.c.getContext('2d');
    g.clearRect(0, 0, 512, 128);
    g.font = 'bold 38px Georgia, serif';
    const w = Math.min(490, Math.max(140, g.measureText(text).width + 62));
    g.fillStyle = 'rgba(247,238,216,0.94)'; g.strokeStyle = 'rgba(54,36,20,0.9)'; g.lineWidth = 5;
    const x0 = (512 - w) / 2;
    g.beginPath();
    if (g.roundRect) g.roundRect(x0, 12, w, 78, 20); else g.rect(x0, 12, w, 78);
    g.fill(); g.stroke();
    g.beginPath(); g.moveTo(240, 90); g.lineTo(272, 90); g.lineTo(256, 116); g.closePath(); g.fillStyle = 'rgba(247,238,216,0.94)'; g.fill();
    g.fillStyle = '#2e1f12'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 52);
    b.tex.needsUpdate = true;
    b.spr.position.set(x, y, z);
    b.life = 3.0; b.spr.material.opacity = 0.98; b.spr.visible = true;
  }

  function update(dt, p) {
    const w = typeof Wind !== 'undefined' ? Wind.now() : { to: 0.7, force: 1 };
    windClock.value += dt * (0.75 + 0.45 * w.force);
    const indoors = typeof Homes !== 'undefined' && Homes.inside;
    const show = running && !indoors && !(typeof mapOpen !== 'undefined' && mapOpen);
    if (typeof breeze !== 'undefined') breeze.value = performance.now() / 1000 * (0.72 + 0.4 * w.force);

    /* sand particles drifting with the wind */
    sandPts.visible = show;
    if (show) {
      const dx = Math.sin(w.to), dz = Math.cos(w.to), speed = (5 + 5 * w.force) * dt;
      for (let i = 0; i < SAND_N; i++) {
        const o = sandOff[i];
        o.x += dx * speed * o.s; o.z += dz * speed * o.s;
        if (o.x > 28) o.x -= 56; else if (o.x < -28) o.x += 56;
        if (o.z > 28) o.z -= 56; else if (o.z < -28) o.z += 56;
        const px = p.x + o.x, pz = p.z + o.z;
        sandPos[i * 3] = px;
        sandPos[i * 3 + 1] = height(px, pz) + o.y + Math.sin(windClock.value * 2 + i) * 0.25;
        sandPos[i * 3 + 2] = pz;
      }
      sandGeo.attributes.position.needsUpdate = true;
      sandMat.opacity = 0.25 + 0.3 * Math.min(1.4, w.force);
    }

    /* ripples on sand */
    if (ripple) {
      const sandy = show && typeof Sound !== 'undefined' && Sound.ground && Sound.ground(p.x, p.z) === 'sand';
      ripple.visible = !!sandy;
      if (sandy) {
        ripple.position.set(p.x, height(p.x, p.z) + 0.055, p.z);
        ripple.rotation.z = -w.to;
      }
    }

    /* mud around spring houses (once, after the world is built) */
    if (!mudBuilt && shells.length) buildMud();

    /* footprints behind the player */
    if (show && typeof Boats !== 'undefined' && !Boats.aboard && player.state !== 'dead') {
      if (!footLast) footLast = { x: p.x, z: p.z };
      const moved = Math.hypot(p.x - footLast.x, p.z - footLast.z);
      if (moved > 0.52) {
        const heading = Math.atan2(p.x - footLast.x, p.z - footLast.z);
        const sideX = Math.cos(heading) * 0.13 * footSide, sideZ = -Math.sin(heading) * 0.13 * footSide;
        const fx = p.x + sideX, fz = p.z + sideZ;
        if (!Terrain.wet(fx, fz)) {
          const f = feet[footNext++ % FOOT_N];
          f.m.position.set(fx, height(fx, fz) + 0.035, fz);
          f.m.rotation.y = heading + Math.PI;   // the toe of the print points the way you walk
          f.life = 7; f.m.visible = true; f.m.material.opacity = 0.5;
          footSide = -footSide;
        }
        footLast.x = p.x; footLast.z = p.z;
      }
    } else footLast = null;
    for (const f of feet) {
      if (!f.m.visible) continue;
      f.life -= dt;
      if (f.life <= 0) { f.m.visible = false; f.m.material.opacity = 0; }
      else f.m.material.opacity = 0.5 * Math.min(1, f.life / 4);
    }

    /* short speech bubbles over nearby townsfolk */
    bubbleCool -= dt;
    if (show && bubbleCool <= 0 && typeof folk !== 'undefined') {
      bubbleCool = rnd(2.8, 5.2);
      const near = [];
      for (const f of folk) {
        if (!f || f.dead || !f.root || f.role === 'templar') continue;
        if (Math.hypot(f.root.position.x - p.x, f.root.position.z - p.z) < 16) near.push(f);
      }
      const slot = bubbles.find(b => b.life <= 0);
      if (near.length && slot) {
        const f = near[Math.floor(Math.random() * near.length)];
        const q = f.root.position;
        const hourNow = typeof Daylight !== 'undefined' ? Daylight.hour : 12;
        const words = (hourNow >= 18 || hourNow < 5.5) ? EVENING_PHRASES : PHRASES;
        const text = words[Math.floor(Math.random() * words.length)];
        showBubble(slot, text, q.x, height(q.x, q.z) + (f.role === 'child' ? 1.7 : 2.25), q.z);
      }
    }
    for (const b of bubbles) {
      if (b.life <= 0) continue;
      b.life -= dt;
      b.spr.material.opacity = Math.min(1, b.life / 0.6) * 0.98;
      if (b.life <= 0) b.spr.visible = false;
    }
  }

  return { update };
})();
