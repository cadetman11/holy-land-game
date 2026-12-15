'use strict';
/* Ray-traced light, two kinds of ray from every point on screen. Short ones run through the picture's own depth
   for the fine shadows under feet, folds and stones. Long ones search the whole city (raycity.js), in front of
   you or behind: what they strike shuts out the sky, and sunlit walls and ground send their colour back. */
const Rays = (() => {
  const gl2 = renderer.capabilities.isWebGL2 && HD;   // the downloaded game only
  // off until someone turns it on: some graphics cards draw a black picture with it
  let on = false;
  try { on = gl2 && localStorage.getItem('rtj-rays') === 'on'; } catch (e) { on = false; }

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false;
  flat.add(quad);
  const vertex = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const common = `uniform sampler2D depthMap; uniform mat4 proj, unproj; varying vec2 v;
    vec3 place(vec2 uv) { vec4 p = unproj * vec4(vec3(uv, texture2D(depthMap, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;
  const shader = (fragment, uniforms) => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: common + fragment, uniforms, depthTest: false, depthWrite: false, extensions: { derivatives: true } });
  const shared = { depthMap: { value: null }, proj: { value: new THREE.Matrix4() }, unproj: { value: new THREE.Matrix4() } };

  const trace = shader(`uniform sampler2D colorMap; uniform vec3 sunDir, worldSun; uniform mat4 camWorld; uniform vec2 texel; uniform float indoors, sunPower;
    ${RayCity.glsl}
    float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    // march from a point; returns how far along the ray something on screen stands in the way, or -1
    float march(vec3 from, vec3 dir, float len, int steps, float jitter, float thick, out vec2 hit) {
      for (int i = 0; i < 14; i++) {
        if (i >= steps) break;
        float t = (float(i) + jitter) / float(steps);
        vec3 p = from + dir * len * t * t + dir * 0.03;
        vec4 c = proj * vec4(p, 1.0);
        hit = c.xy / c.w * 0.5 + 0.5;
        if (hit.x < 0.0 || hit.x > 1.0 || hit.y < 0.0 || hit.y > 1.0) break;
        float gap = place(hit).z - p.z;   // positive: the scene is nearer the eye than the ray
        if (gap > 0.025 && gap < thick) return t * t;
      }
      return -1.0;
    }
    void main() {
      float d = texture2D(depthMap, v).x;
      vec3 p = place(v);
      if (d > 0.99999 || -p.z > 60.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
      vec3 l = place(v - vec2(texel.x, 0.0)), r = place(v + vec2(texel.x, 0.0)), b = place(v - vec2(0.0, texel.y)), t = place(v + vec2(0.0, texel.y));
      vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l, dy = abs(t.z - p.z) < abs(p.z - b.z) ? t - p : p - b;
      vec3 n = normalize(cross(dx, dy));
      vec3 from = p + n * (0.012 - p.z * 0.0015);
      vec3 side = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0))), up = cross(n, side);
      float spin = noise(gl_FragCoord.xy), jit = noise(gl_FragCoord.yx + 17.0);
      float blocked = 0.0; vec3 bounce = vec3(0.0); vec2 hit;
      for (int i = 0; i < 6; i++) {   // short rays spread over the half sphere above the surface
        float a = (float(i) + spin) * 2.39996, q = (float(i) + 0.5) / 6.0;
        vec3 dir = (side * cos(a) + up * sin(a)) * sqrt(q) + n * sqrt(1.0 - q);
        float at = march(from, dir, 1.7, 7, fract(jit + float(i) * 0.618), 0.7, hit);
        if (at >= 0.0) { blocked += 1.0 - at * 0.6; bounce += texture2D(colorMap, hit).rgb * (1.0 - at); }
      }
      float sunlit = 1.0;
      if (dot(n, sunDir) > 0.05 && march(from, sunDir, 1.1, 14, jit, 0.35, hit) >= 0.0) sunlit = 0.0;
      // long rays into the city
      vec3 wp = (camWorld * vec4(p, 1.0)).xyz, wn = normalize(mat3(camWorld) * n);
      vec3 wfrom = wp + wn * 0.08;
      vec3 ws = normalize(abs(wn.y) < 0.9 ? cross(wn, vec3(0.0, 1.0, 0.0)) : cross(wn, vec3(1.0, 0.0, 0.0))), wu = cross(wn, ws);
      float shut = 0.0; vec3 glow = vec3(0.0), colour, face, c2, f2;
      for (int i = 0; i < 3; i++) {
        float a = (float(i) + jit) * 2.39996 + spin * 6.2832, q = (float(i) + spin) / 3.0;
        vec3 dir = (ws * cos(a) + wu * sin(a)) * sqrt(q) + wn * sqrt(max(0.0, 1.0 - q));
        float t = castRay(wfrom, dir, 14.0, colour, face);
        if (t >= 14.0) continue;
        shut += 1.0 - t / 14.0 * 0.6;
        float facing = max(0.0, dot(face, worldSun));
        if (facing > 0.0 && castRay(wfrom + dir * t + face * 0.06, worldSun, 28.0, c2, f2) >= 28.0) glow += colour * facing * (1.0 - t / 14.0);
      }
      float far = smoothstep(35.0, 60.0, -p.z);
      float light = (1.0 - min(0.85, blocked / 6.0)) * mix(0.62, 1.0, sunlit) * (1.0 - shut / 3.0 * mix(0.7, 0.15, indoors));   // a room is meant to be lit by its own lamp
      gl_FragColor = vec4((bounce / 6.0 * 0.7 + glow / 3.0 * 1.8 * sunPower) * (1.0 - far), mix(light, 1.0, far));
    }`, { ...shared, ...RayCity.uniforms, colorMap: { value: null }, sunDir: { value: new THREE.Vector3() }, worldSun: { value: SUN_DIR }, camWorld: { value: new THREE.Matrix4() }, texel: { value: new THREE.Vector2() } });

  const compose = shader(`uniform sampler2D colorMap, rayMap; uniform vec2 texel;
    void main() {
      vec4 base = texture2D(colorMap, v), sum = vec4(0.0);
      float z = place(v).z, total = 0.0;
      for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) {   // smooth the few rays, without bleeding across edges
        vec2 at = v + (vec2(float(i), float(j)) + 0.5) * texel;
        float w = max(0.0, 1.0 - abs(place(at).z - z) / (0.12 - z * 0.012)) + 0.0001;
        sum += texture2D(rayMap, at) * w; total += w;
      }
      sum /= total;
      gl_FragColor = vec4(base.rgb * sum.a + base.rgb * sum.rgb * 0.95, 1.0);
    }`, { ...shared, colorMap: { value: null }, rayMap: { value: null }, texel: { value: new THREE.Vector2() } });

  let picture = null, traced = null, width = 0, height_ = 0;
  const size = new THREE.Vector2();
  /* Built to run smoothly on an M4 MacBook Air: the city is drawn at no more than about three million points,
     and at fewer when frames start coming slowly, then sharpened again once there is time to spare. */
  const MOST = 1.9e6, LEAST = 0.6;
  let detail = 1, last = 0, spent = 0, frames = 0, calm = 0;
  function pace() {
    const t = performance.now(), gap = t - last;
    last = t;
    if (gap > 100) return;   // the tab was away, or something was loading
    spent += gap;
    if (++frames < 60) return;
    const each = spent / frames;
    spent = frames = 0;
    if (each > 17.8) { detail = Math.max(LEAST, detail - 0.1); calm = 0; }   // dropping frames, which shows as stutter
    else if (each < 17 && ++calm >= 5) { detail = Math.min(1, detail + 0.05); calm = 0; }
  }
  function fit() {
    renderer.getDrawingBufferSize(size);
    const k = Math.min(detail, Math.sqrt(MOST / (size.x * size.y)));
    size.x = Math.round(size.x * k); size.y = Math.round(size.y * k);
    if (size.x === width && size.y === height_) return;
    width = size.x; height_ = size.y;
    picture?.dispose(); traced?.dispose(); picture?.depthTexture.dispose();
    picture = new THREE.WebGLMultisampleRenderTarget(width, height_);
    picture.samples = 4;
    picture.texture.encoding = renderer.outputEncoding;
    picture.depthTexture = new THREE.DepthTexture(width, height_, THREE.UnsignedIntType);
    const w = Math.ceil(width * 0.4), h = Math.ceil(height_ * 0.4);
    traced = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
    trace.uniforms.texel.value.set(1 / width, 1 / height_);
    compose.uniforms.texel.value.set(1 / w, 1 / h);
    shared.depthMap.value = picture.depthTexture;
    trace.uniforms.colorMap.value = compose.uniforms.colorMap.value = picture.texture;
    compose.uniforms.rayMap.value = traced.texture;
  }
  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(flat, eye);
  }
  let proven = false, gave = false;
  const pixel = new Uint8Array(4), gl = renderer.getContext();
  function blackFrame() {   // the ray passes ran, but the picture on screen is black
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    for (let i = 1; i <= 4; i++) for (let j = 1; j <= 3; j++) {
      gl.readPixels(Math.round(w * i / 5), Math.round(h * j / 4), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      if (pixel[0] + pixel[1] + pixel[2] > 12) return false;
    }
    return true;
  }
  function render() {
    if (!on) return renderer.render(scene, camera);
    try {
      pace();
      fit();
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      shared.proj.value.copy(camera.projectionMatrix);
      shared.unproj.value.copy(camera.projectionMatrixInverse);
      trace.uniforms.sunDir.value.copy(SUN_DIR).transformDirection(camera.matrixWorldInverse);
      RayCity.update();
      trace.uniforms.camWorld.value.copy(camera.matrixWorld);
      pass(trace, traced);
      pass(compose, null);
      if (!proven) {   // a graphics card that cannot run the passes gets the ordinary picture, not a black one
        proven = true;
        if (renderer.info.programs.some(q => q.diagnostics && !q.diagnostics.runnable) || blackFrame()) {
          on = false; gave = true; label_();
          renderer.setRenderTarget(null);
          renderer.render(scene, camera);
        }
      }
    } catch (e) {   // any trouble in the ray passes: show the ordinary picture instead of stopping the game
      on = false; gave = true; label_();
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }
  }
  const label = () => `Ray tracing: ${on ? 'on' : 'off'}`;
  const label_ = () => { const b = document.getElementById('raysToggle'); if (b) b.textContent = label(); };
  function toggle() {
    if (!gl2 || gave) return;
    on = !on;
    proven = false;
    try { localStorage.setItem('rtj-rays', on ? 'on' : 'off'); } catch (e) { /* not kept, then */ }
    label_();
  }
  const button = document.getElementById('raysToggle');
  if (button) { button.textContent = label(); button.onclick = toggle; button.hidden = !gl2; }
  return { render, toggle, label, get available() { return !!gl2 && !gave; }, get on() { return on; }, get size() { return [width, height_, detail]; } };
})();
