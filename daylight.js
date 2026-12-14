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
  const NIGHT = [0x9db4ee, 0.55, 0x5a6fa8, 0x2a2a38, 0.5, [0.13, 0.17, 0.28], [0.06, 0.09, 0.2], [0.015, 0.025, 0.09], [0.16, 0.19, 0.28], 1];
  const EDGE = [0xff9a58, 0.25, 0x9a93b8, 0x5a4438, 0.45, [0.85, 0.44, 0.27], [0.36, 0.3, 0.46], [0.07, 0.11, 0.28], [0.9, 0.55, 0.42], 0.3];
  const LOW = [0xffb46e, 1.6, 0xbfccee, 0x8a6244, 0.52, [0.88, 0.6, 0.38], [0.36, 0.46, 0.66], [0.09, 0.17, 0.4], [0.96, 0.76, 0.6], 0];
  const HIGH = [0xffe2b8, 2.2, 0xbfd4f2, 0x8a6a48, 0.56, [0.8, 0.66, 0.5], [0.36, 0.53, 0.76], [0.1, 0.22, 0.48], [0.95, 0.9, 0.82], 0];
  const AFTERNOON = [0xffd8a4, 2.1, 0xbfd4f2, 0x8a6a48, 0.55, [0.82, 0.6, 0.4], [0.34, 0.48, 0.68], [0.09, 0.18, 0.4], [0.93, 0.8, 0.66], 0];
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

  function place(hour) {   // where the light comes from: the sun from east to west, then the moon
    if (hour >= 5.9 && hour < 18.1) {
      const a = (hour - 6) / 12 * Math.PI;
      SUN_DIR.set(Math.cos(a) * 0.75, Math.max(0.3, Math.sin(a) * 0.85), 0.42);
    } else SUN_DIR.set(0.45, 0.65, -0.4);
    SUN_DIR.normalize();
  }

  // a little light goes with you in the dark
  const torch = new THREE.PointLight(0xffb060, 0, 14, 1.8);
  scene.add(torch);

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
    torch.intensity = creating || inHouse(player.model.root.position.x, player.model.root.position.z) ? 0 : night * 0.9;
    torch.position.copy(player.model.root.position).y += 2.6;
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
