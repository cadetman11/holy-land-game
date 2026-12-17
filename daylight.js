'use strict';
/* Day and night: four minutes of each. The hour comes from the real clock, so everyone playing together
   sees the same sky. Night is moonlit, so you can still see to walk and fight. */
const Daylight = (() => {
  const LENGTH = 480;   // seconds for a whole day and night
  const lin = linear, plain = (r, g, b) => new THREE.Color(r, g, b);
  const lerp = (a, b, k) => a + (b - a) * k;
  // hour, sun or moon [colour, strength], sky light [above, below, strength], then horizon, middle, top and cloud of the sky, stars
  const key = (hour, light, power, up, down, fill, horizon, middle, top, cloud, stars) =>
    ({ hour, light: lin(light), power, up: lin(up), down: lin(down), fill, horizon: plain(...horizon), middle: plain(...middle), top: plain(...top), cloud: plain(...cloud), stars });
  const NIGHT = [0x9ab8ff, 0.74, 0x647cc0, 0x343240, 0.5, [0.14, 0.19, 0.33], [0.065, 0.10, 0.235], [0.015, 0.028, 0.115], [0.15, 0.19, 0.32], 1];
  const EDGE = [0xff9a58, 0.3, 0x9a93b8, 0x5a4438, 0.42, [0.9, 0.42, 0.24], [0.38, 0.29, 0.46], [0.07, 0.1, 0.28], [0.95, 0.55, 0.4], 0.35];
  const LOW = [0xffa860, 1.85, 0xc6cee8, 0x8e6040, 0.5, [0.95, 0.58, 0.32], [0.38, 0.45, 0.66], [0.085, 0.16, 0.4], [1.0, 0.74, 0.54], 0];
  const HIGH = [0xffe4bc, 2.35, 0xc2d4ee, 0x8f6a44, 0.52, [0.86, 0.66, 0.44], [0.35, 0.53, 0.78], [0.095, 0.22, 0.5], [0.98, 0.9, 0.78], 0];
  const AFTERNOON = [0xffcf96, 2.2, 0xc2cfea, 0x8f6842, 0.52, [0.9, 0.6, 0.36], [0.35, 0.48, 0.7], [0.085, 0.18, 0.42], [0.98, 0.78, 0.6], 0];
  const KEYS = [[0, NIGHT], [4.8, NIGHT], [6, EDGE], [7.2, LOW], [11, HIGH], [15, AFTERNOON], [16.8, LOW], [18, EDGE], [19.2, NIGHT], [24, NIGHT]].map(([h, k]) => key(h, ...k));
  const now = plain(0, 0, 0);
  const blend = hour => {
    let i = 0;
    while (i < KEYS.length - 2 && hour >= KEYS[i + 1].hour) i++;
    const a = KEYS[i], b = KEYS[i + 1];
    return { a, b, k: clamp((hour - a.hour) / (b.hour - a.hour), 0, 1) };
  };

  const skies = [sky.material.uniforms, envScene.children[0].material.uniforms];
  function paintSky(u, a, b, k) {
    for (const name of ['horizon', 'middle', 'top', 'cloud']) u[name].value.copy(a[name]).lerp(b[name], k);
    u.stars.value = lerp(a.stars, b.stars, k);
  }
  // what steel and gold reflect, ready-made for every couple of hours so nothing stalls mid-game
  const reflect = [];
  for (let h = 0; h < 24; h += 2) {
    const { a, b, k } = blend(h);
    paintSky(skies[1], a, b, k);
    place(h);
    reflect.push(pmrem.fromScene(envScene, 0, 1, 900).texture);
  }

  function place(hour) {   // where the light comes from: the sun from east to west, then the moon across the night
    if (hour >= 5.9 && hour < 18.1) {
      const a = (hour - 6) / 12 * Math.PI;
      SUN_DIR.set(Math.cos(a) * 0.75, Math.max(0.3, Math.sin(a) * 0.85), 0.42);
    } else {
      const t = (((hour - 18.1) + 24) % 24) / 11.9;   // sunset to sunrise
      const a = Math.PI * (0.08 + 0.84 * Math.min(1, Math.max(0, t)));
      SUN_DIR.set(Math.cos(a) * 0.7, Math.max(0.22, Math.sin(a) * 0.72), -0.35);
    }
    SUN_DIR.normalize();
    if (typeof sky !== 'undefined') sky.material.uniforms.starTurn.value = ((hour % 24) / 24) * Math.PI * 2;   // stars wheel with the clock
  }

  // a little light goes with you in the dark
  const torch = new THREE.PointLight(0xffb060, 0, 14, 1.8);
  scene.add(torch);
  // warm pools from the nearest lamps and lit windows
  const pool = [];
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffb45c, 0, 19, 1.75); scene.add(l); pool.push(l); }
  const CELL = 20;
  let lampGrid = null;
  function nearLamps(px, pz) {
    if (!lampGrid) {
      lampGrid = new Map();
      for (const s of LAMP_SPOTS) {
        const k = Math.floor(s[0] / CELL) + ',' + Math.floor(s[2] / CELL);
        let a = lampGrid.get(k); if (!a) lampGrid.set(k, a = []);
        a.push(s);
      }
    }
    const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL), out = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const a = lampGrid.get((cx + i) + ',' + (cz + j));
      if (!a) continue;
      for (const s of a) { const d = Math.hypot(s[0] - px, s[2] - pz); if (d < 28) out.push([d, s]); }
    }
    out.sort((a, b) => a[0] - b[0]);
    return out;
  }

  let held = null, dark = null;
  const clock = () => {
    const t = (Date.now() / 1000) % LENGTH / LENGTH;   // first half day, second half night
    return (6 + t * 24) % 24;
  };

  function update() {
    const hour = creating ? 15 : held ?? clock();
    const { a, b, k } = blend(hour);
    place(hour);
    paintSky(skies[0], a, b, k);
    sun.color.copy(a.light).lerp(b.light, k);
    // the light dims to nothing as the sun hands over to the moon, so the change is not seen
    sun.intensity = lerp(a.power, b.power, k) * clamp(Math.min(Math.abs(hour - 5.9), Math.abs(hour - 18.1)) / 0.5, 0.05, 1);
    hemi.color.copy(a.up).lerp(b.up, k);
    hemi.groundColor.copy(a.down).lerp(b.down, k);
    hemi.intensity = lerp(a.fill, b.fill, k);
    scene.fog.color.copy(a.horizon).lerp(b.horizon, k);
    now.copy(scene.fog.color);
    for (const r of ridges) r.material.color.copy(r.userData.day).multiply(now).multiplyScalar(1 / 0.62);
    scene.environment = reflect[Math.round(hour / 2) % 12];
    const night = lerp(a.stars, b.stars, k);
    const inside = inHouse(player.model.root.position.x, player.model.root.position.z);
    torch.intensity = creating || inside ? 0 : night * 0.9;
    torch.position.copy(player.model.root.position).y += 2.6;
    // lamps and windows glow at dusk and night; daylight leaves them dark
    const glow = clamp((night - 0.12) / 0.7, 0, 1);
    KINDS.lamp.material.emissiveIntensity = 0.12 + glow * 2.7;
    const hero = player.model.root.position, spots = (!creating && !inside && glow > 0.01) ? nearLamps(hero.x, hero.z) : [];
    const now2 = performance.now() / 1000;
    for (let i = 0; i < pool.length; i++) {
      const l = pool[i], s = spots[i];
      if (!s) { l.intensity = 0; continue; }
      const [d, p] = s;
      l.position.set(p[0], p[1] + 0.12, p[2]);
      l.intensity = glow * 2.35 * (1 - 0.45 * clamp(d / 28, 0, 1)) * (0.94 + 0.06 * Math.sin(now2 * 5.3 + i * 2.1));
    }
    RayCity.uniforms.sunPower.value = sun.intensity / 2.1;
    if (!creating && dark !== night > 0.5) {
      if (dark !== null && running) say(night > 0.5 ? 'Night falls over the city' : 'The sun rises', 2.5);
      dark = night > 0.5;
    }
  }
  // the hills were painted for the afternoon haze
  for (const r of ridges) { const c = r.material.color; r.userData.day = new THREE.Color(c.r / 0.82, c.g / 0.6, c.b / 0.4).multiplyScalar(0.62); }

  return { update, hold: h => { held = h; }, get hour() { return held ?? clock(); } };
})();
