'use strict';
/* Sudden storms. Every 15 minutes, with no warning, a sea storm breaks over open water and a sand storm
   breaks over the desert: whichever place you are in gets its storm. Both cut visibility, both kill the
   minimap while they blow, and both pass after a few minutes. The clock and the storm's direction come
   from the real time, so a party sailing or riding together shares the same weather. */
const Storms = (() => {
  const CYCLE = 900, DURATION = 150;   // 15 minutes apart, each blowing for two and a half minutes
  let held = null;                     // a test can pin the moment in the cycle, in seconds
  let phase = 0, on = false, strength = 0, sea = false, sand = false, kind = '', radarDead = false;
  let gust = 0, seaWave = 0, clock = 0, sandScrollX = 0, sandScrollZ = 0;
  let wind = { to: 0, force: 1, gust: false };
  let nextStrike = 1.5, strike = null, wasSeaWeather = false;

  const lin = (r, g, b) => new THREE.Color(r, g, b);
  const SEA_FOG = lin(0.115, 0.145, 0.185), SEA_TINT = lin(0.15, 0.18, 0.225);
  const SEA_HORIZON = lin(0.12, 0.15, 0.19), SEA_MIDDLE = lin(0.085, 0.105, 0.14), SEA_TOP = lin(0.05, 0.065, 0.095), SEA_CLOUD = lin(0.13, 0.155, 0.19);
  const SAND_FOG = lin(0.60, 0.41, 0.205), SAND_TINT = lin(0.70, 0.48, 0.23);
  const SAND_HORIZON = lin(0.64, 0.44, 0.23), SAND_MIDDLE = lin(0.55, 0.37, 0.185), SAND_TOP = lin(0.42, 0.28, 0.14), SAND_CLOUD = lin(0.66, 0.46, 0.25);
  const BASE_NEAR = scene.fog ? scene.fog.near : 60, BASE_FAR = scene.fog ? scene.fog.far : 550;
  const baseRidge = typeof ridges !== 'undefined' ? ridges.map(r => r.material.opacity) : [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const wrap = (v, half) => ((v + half) % (half * 2) + half * 2) % (half * 2) - half;

  /* ---------- where the desert is ---------- */
  function desertAt(x, z) {
    if (Sea.level(x, z) !== null) return false;
    if (Terrain.sample(x, z) < SEA.level + 0.15) return false;
    if (x < -5200) {   // Egypt, Libya, Nubia, Sinai
      if (z < -3000) return false;   // the northern seas and islands
      if (Terrain.nileDist(x, z) < 430) return false;
      const fanT = Terrain.smooth(8700, 1700, z), halfW = 100 + 4200 * fanT, fanC = -17174 - 1676 * fanT;
      if (fanT > 0.02 && Math.abs(x - fanC) < halfW * 1.06) return false;   // the Delta
      return true;
    }
    if (Terrain.wet(x, z)) return false;
    if (x > 480 && x < 2300 && Terrain.jordanDist(x, z) < 150) return false;
    if (x > 1000 && Terrain.riverDist(x, z) < 170) return false;
    if (z < -15000) return false;   // Anatolia and the northern hills
    const green = Math.max(Terrain.smooth(-450, -900, x) * (1 - Terrain.smooth(700, 1300, z)), Terrain.smooth(-900, -1400, z));
    if (green > 0.55) return false;
    const dry = Math.max(Terrain.smooth(340, 560, x) * Terrain.smooth(-500, 0, z), Terrain.smooth(1100, 1600, z));
    if (dry > 0.4) return true;
    if (x > 11000 && z > -14000 && z < 13000) return true;   // Palmyra and the Syrian desert
    if (x > 60000 && z > -12000) return true;                 // Persia and the eastern deserts
    return false;
  }

  /* ---------- rain ---------- */
  const RAIN_N = 1200;
  const rainPos = new Float32Array(RAIN_N * 6), rainSeed = new Float32Array(RAIN_N * 4);
  for (let i = 0; i < RAIN_N; i++) {
    rainSeed[i * 4] = rnd(-17, 17); rainSeed[i * 4 + 1] = rnd(0, 20); rainSeed[i * 4 + 2] = rnd(-17, 17); rainSeed[i * 4 + 3] = rnd(24, 34);
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3).setUsage(THREE.DynamicDrawUsage));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xc9dceb, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 20; scene.add(rain);

  /* ---------- blowing sand ---------- */
  function softDot() {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 1, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  const dotTex = softDot();
  const SAND_N = 1200, PUFF_N = 70, STREAK_N = 260;
  const sandPos = new Float32Array(SAND_N * 3), sandSeed = new Float32Array(SAND_N * 4);
  for (let i = 0; i < SAND_N; i++) {
    sandSeed[i * 4] = rnd(-22, 22); sandSeed[i * 4 + 1] = rnd(-4, 6); sandSeed[i * 4 + 2] = rnd(-22, 22); sandSeed[i * 4 + 3] = rnd(0.55, 1.35);
  }
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(sandPos, 3).setUsage(THREE.DynamicDrawUsage));
  const sandMat = new THREE.PointsMaterial({ color: 0xcf9f5f, size: 0.24, sizeAttenuation: true, map: dotTex, transparent: true, opacity: 0.68, depthWrite: false, alphaTest: 0.03 });
  const sandPts = new THREE.Points(sandGeo, sandMat);
  sandPts.frustumCulled = false; sandPts.visible = false; sandPts.renderOrder = 21; scene.add(sandPts);

  const puffPos = new Float32Array(PUFF_N * 3), puffSeed = new Float32Array(PUFF_N * 3);
  for (let i = 0; i < PUFF_N; i++) { puffSeed[i * 3] = rnd(-22, 22); puffSeed[i * 3 + 1] = rnd(-2, 5.5); puffSeed[i * 3 + 2] = rnd(-22, 22); }
  const puffGeo = new THREE.BufferGeometry();
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3).setUsage(THREE.DynamicDrawUsage));
  const puffMat = new THREE.PointsMaterial({ color: 0xc0965a, size: 5.8, sizeAttenuation: true, map: dotTex, transparent: true, opacity: 0.18, depthWrite: false });
  const puffs = new THREE.Points(puffGeo, puffMat);
  puffs.frustumCulled = false; puffs.visible = false; puffs.renderOrder = 19; scene.add(puffs);

  const streakPos = new Float32Array(STREAK_N * 6), streakSeed = new Float32Array(STREAK_N * 4);
  for (let i = 0; i < STREAK_N; i++) {
    streakSeed[i * 4] = rnd(-22, 22); streakSeed[i * 4 + 1] = rnd(-3, 5); streakSeed[i * 4 + 2] = rnd(-22, 22); streakSeed[i * 4 + 3] = rnd(0.9, 2.4);
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3).setUsage(THREE.DynamicDrawUsage));
  const streakMat = new THREE.LineBasicMaterial({ color: 0xe0bc84, transparent: true, opacity: 0.4, depthWrite: false });
  const streaks = new THREE.LineSegments(streakGeo, streakMat);
  streaks.frustumCulled = false; streaks.visible = false; streaks.renderOrder = 20; scene.add(streaks);

  /* ---------- lightning ---------- */
  const BOLT_N = 15, boltPos = new Float32Array(BOLT_N * 3);
  const boltGeo = new THREE.BufferGeometry();
  boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPos, 3).setUsage(THREE.DynamicDrawUsage));
  const boltMat = new THREE.LineBasicMaterial({ color: 0xeef3ff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const bolt = new THREE.Line(boltGeo, boltMat);
  bolt.frustumCulled = false; bolt.visible = false; bolt.renderOrder = 90; scene.add(bolt);
  const flashLight = new THREE.HemisphereLight(0xdbe6ff, 0x44505c, 0);
  scene.add(flashLight);
  const fwd = new THREE.Vector3();

  function zap() {
    camera.getWorldDirection(fwd);
    const yaw = Math.atan2(fwd.x, fwd.z), ang = yaw + rnd(-0.65, 0.65), dist = rnd(58, 94);
    const bx = camera.position.x + Math.sin(ang) * dist, bz = camera.position.z + Math.cos(ang) * dist;
    const top = camera.position.y + rnd(42, 56), bottom = camera.position.y - 36;
    let jx = 0, jz = 0;
    for (let i = 0; i < BOLT_N; i++) {
      const k = i / (BOLT_N - 1);
      if (i) { jx = jx * 0.72 + rnd(-7, 7); jz = jz * 0.72 + rnd(-7, 7); }
      boltPos[i * 3] = bx + jx; boltPos[i * 3 + 1] = top + (bottom - top) * k; boltPos[i * 3 + 2] = bz + jz;
    }
    boltGeo.attributes.position.needsUpdate = true;
    bolt.visible = true;
    strike = { age: 0 };
    nextStrike = rnd(2.2, 6.2);
    if (typeof Sound !== 'undefined' && Sound.thunder) Sound.thunder(rnd(0.25, 1.05), rnd(0.8, 1.05));
  }

  /* ---------- the clock and where the storm is ---------- */
  function refresh(dt) {
    const live = (typeof running === 'undefined' || running) && !creating;
    const t = Date.now() / 1000;
    phase = held != null ? ((held % CYCLE) + CYCLE) % CYCLE : t % CYCLE;
    on = live && phase < DURATION;
    strength = on ? clamp((DURATION - phase) / 3, 0, 1) : 0;   // sudden onset, a short fade at the end

    const P = player.model.root.position;
    const aboard = typeof Boats !== 'undefined' && Boats.aboard;
    const cabin = aboard && Boats.cabin;
    const inside = typeof Homes !== 'undefined' && !!Homes.inside;
    const swimming = typeof Swim !== 'undefined' && !!Swim.wet;
    const openWater = swimming || Sea.deep(P.x, P.z);
    const seaNow = on && (aboard || openWater);
    const sandNow = on && !seaNow && !aboard && !inside && !cabin && desertAt(P.x, P.z);
    sea = seaNow; sand = sandNow;
    radarDead = on && (seaNow || sandNow);
    kind = !on ? '' : seaNow ? (cabin || inside ? '' : 'sea') : sandNow ? 'sand' : '';

    const cycle = Math.floor(t / CYCLE) + (held != null ? Math.floor(held / CYCLE) : 0);
    const baseDir = (cycle * 2.399963) % (Math.PI * 2);
    const g1 = 0.5 + 0.5 * Math.sin(t * 1.9 + 1.3), g2 = 0.5 + 0.5 * Math.sin(t * 4.7 + 0.4);
    const force = 1.65 + 0.75 * g1 + 0.55 * g1 * g2;
    gust = clamp((force - 1.65) / 1.3, 0, 1);
    wind = { to: baseDir + 0.42 * Math.sin(t * 0.83) + 0.18 * Math.sin(t * 2.6), force, gust: g1 > 0.6 || g2 > 0.82 };
    seaWave = seaNow ? strength : 0;
  }

  function resetVisual() {
    if (sky && sky.material && sky.material.uniforms.storm) sky.material.uniforms.storm.value = 0;
    if (scene.fog) { scene.fog.near = BASE_NEAR; scene.fog.far = BASE_FAR; }
    if (typeof ridges !== 'undefined') ridges.forEach((r, i) => { r.material.opacity = baseRidge[i]; });
    if (typeof Sea !== 'undefined' && Sea.setStorm) Sea.setStorm(0);
    rain.visible = sandPts.visible = puffs.visible = streaks.visible = false;
    bolt.visible = false; flashLight.intensity = 0; strike = null; wasSeaWeather = false;
  }

  function update(dt, quiet) {
    clock += dt;
    refresh(dt || 1 / 60);
    if (quiet) return;
    const apply = kind !== '' && strength > 0.001;
    if (!apply) { resetVisual(); return; }

    const isSea = kind === 'sea', s = strength;
    if (isSea) Sea.setStorm(seaWave || s); else Sea.setStorm(0);

    // sky and fog
    if (sky && sky.material && sky.material.uniforms) {
      const u = sky.material.uniforms;
      u.storm.value = s; u.stormTint.value.copy(isSea ? SEA_TINT : SAND_TINT);
      u.horizon.value.copy(isSea ? SEA_HORIZON : SAND_HORIZON);
      u.middle.value.copy(isSea ? SEA_MIDDLE : SAND_MIDDLE);
      u.top.value.copy(isSea ? SEA_TOP : SAND_TOP);
      u.cloud.value.copy(isSea ? SEA_CLOUD : SAND_CLOUD);
      u.stars.value = 0;
    }
    if (scene.fog) {
      const near = isSea ? 5 : 2.2, far = isSea ? 72 : 27;
      scene.fog.color.copy(isSea ? SEA_FOG : SAND_FOG);
      scene.fog.near = BASE_NEAR + (near - BASE_NEAR) * s;
      scene.fog.far = BASE_FAR + (far - BASE_FAR) * s;
    }
    if (typeof ridges !== 'undefined') ridges.forEach((r, i) => { r.material.opacity = baseRidge[i] * (1 - 0.97 * s); });

    // light
    if (isSea) {
      sun.intensity *= 0.24; hemi.intensity *= 0.42;
      sun.color.lerp(lin(0.52, 0.60, 0.74), 0.6);
      hemi.color.lerp(lin(0.30, 0.36, 0.46), 0.7);
      hemi.groundColor.multiplyScalar(0.45);
    } else {
      sun.intensity *= 0.42; hemi.intensity *= 0.68;
      sun.color.lerp(lin(0.95, 0.64, 0.34), 0.62);
      hemi.color.lerp(lin(0.72, 0.50, 0.28), 0.68);
      hemi.groundColor.lerp(lin(0.42, 0.29, 0.15), 0.65);
    }

    // rain
    const showRain = isSea;
    rain.visible = showRain;
    if (showRain) {
      const dx = Math.sin(wind.to), dz = Math.cos(wind.to);
      rain.material.opacity = 0.55 * s;
      rain.position.copy(camera.position);
      for (let i = 0; i < RAIN_N; i++) {
        const bx = rainSeed[i * 4], by = rainSeed[i * 4 + 1], bz = rainSeed[i * 4 + 2], sp = rainSeed[i * 4 + 3];
        const x = wrap(bx + dx * clock * 9, 17), z = wrap(bz + dz * clock * 9, 17);
        const y = 20 - ((by + clock * sp) % 20) - 2;
        const len = 0.75 + (sp - 24) * 0.07, o = i * 6;
        rainPos[o] = x + dx * len * 0.55; rainPos[o + 1] = y; rainPos[o + 2] = z + dz * len * 0.55;
        rainPos[o + 3] = x; rainPos[o + 4] = y + len; rainPos[o + 5] = z;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // sand
    const showSand = !isSea;
    sandPts.visible = puffs.visible = streaks.visible = showSand;
    if (showSand) {
      const dx = Math.sin(wind.to), dz = Math.cos(wind.to), speed = 17 + 11 * gust;
      sandScrollX += dx * speed * dt; sandScrollZ += dz * speed * dt;
      sandPts.position.copy(camera.position); puffs.position.copy(camera.position); streaks.position.copy(camera.position);
      sandMat.opacity = 0.68 * s; puffMat.opacity = 0.18 * s; streakMat.opacity = 0.4 * s;
      for (let i = 0; i < SAND_N; i++) {
        const bx = sandSeed[i * 4], by = sandSeed[i * 4 + 1], bz = sandSeed[i * 4 + 2], sp = sandSeed[i * 4 + 3];
        const o = i * 3;
        sandPos[o] = wrap(bx + sandScrollX * sp, 22) + Math.sin(clock * 1.3 + bz) * 0.8;
        sandPos[o + 1] = by + Math.sin(clock * 2.1 + bx * 0.4) * 0.9;
        sandPos[o + 2] = wrap(bz + sandScrollZ * sp, 22) + Math.cos(clock * 1.7 + bx) * 0.8;
      }
      sandGeo.attributes.position.needsUpdate = true;
      for (let i = 0; i < PUFF_N; i++) {
        const o = i * 3;
        puffPos[o] = wrap(puffSeed[o] + sandScrollX * 0.22, 22);
        puffPos[o + 1] = puffSeed[o + 1] + Math.sin(clock * 0.8 + i) * 0.7;
        puffPos[o + 2] = wrap(puffSeed[o + 2] + sandScrollZ * 0.22, 22);
      }
      puffGeo.attributes.position.needsUpdate = true;
      for (let i = 0; i < STREAK_N; i++) {
        const bx = streakSeed[i * 4], by = streakSeed[i * 4 + 1], bz = streakSeed[i * 4 + 2], len = streakSeed[i * 4 + 3], o = i * 6;
        const x = wrap(bx + sandScrollX * 1.15, 22), z = wrap(bz + sandScrollZ * 1.15, 22);
        streakPos[o] = x - dx * len; streakPos[o + 1] = by; streakPos[o + 2] = z - dz * len;
        streakPos[o + 3] = x + dx * len; streakPos[o + 4] = by + 0.06; streakPos[o + 5] = z + dz * len;
      }
      streakGeo.attributes.position.needsUpdate = true;
    }

    // lightning and thunder
    if (isSea) {
      if (!wasSeaWeather) { wasSeaWeather = true; nextStrike = rnd(0.7, 2.0); }
      if (strike) {
        strike.age += dt;
        const a = strike.age;
        const pulse = a < 0.075 ? 1 : (a > 0.11 && a < 0.2 ? 0.85 : (a > 0.26 && a < 0.34 ? 0.6 : Math.max(0, 0.5 - a * 1.6)));
        const flick = clamp(pulse * (0.75 + 0.25 * Math.sin(a * 90)), 0, 1) * s;
        bolt.visible = flick > 0.03; boltMat.opacity = flick;
        flashLight.intensity = flick * 2.8;
        if (a > 0.5) { strike = null; bolt.visible = false; flashLight.intensity = 0; }
      } else {
        flashLight.intensity = 0;
        nextStrike -= dt;
        if (nextStrike <= 0) zap();
      }
    } else {
      wasSeaWeather = false; strike = null; bolt.visible = false; flashLight.intensity = 0;
    }
  }

  refresh(1 / 60);
  return {
    update, zap, desertAt,
    hold: v => { held = v == null ? null : Number(v); }, release: () => { held = null; },
    get phase() { return phase; }, get period() { return CYCLE; }, get duration() { return DURATION; },
    get on() { return on; }, get strength() { return strength; }, get sea() { return sea; }, get sand() { return sand; },
    get kind() { return kind; }, get radarDead() { return radarDead; }, get gust() { return gust; },
    get wind() { return wind; }, get seaWave() { return seaWave; }, get striking() { return !!strike; },
  };
})();
