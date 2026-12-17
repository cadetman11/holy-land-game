'use strict';
/* The character creator. Faith and homeland set a starting outfit; every choice can then be changed.
   Looks never change strength or speed. Places are as people knew them around 1170. */
const SKINS = [0xe8c4a0, 0xd4a57c, 0xbd8a60, 0x9c6a44, 0x74492c, 0x50321f];
const HAIRS = [0x14100c, 0x3a2414, 0x6a4424, 0xa87838, 0x8a3a1c, 0x9a9690];
const PAINTS = [0xe6ddc6, 0x9b2c22, 0x1f4a7a, 0x2f6a46, 0x6a2f62, 0x232124, 0xb8862c, 0x2a7078, 0x7a5236, 0xc86a2c];

const HEADS = { helm: 'Nasal helmet', turbanhelm: 'Turban helmet', kettle: 'Broad helmet', turban: 'Turban', headcloth: 'Head cloth',
  felt: 'Tall felt cap', fur: 'Fur cap', cap: 'Skullcap', hood: 'Hood', veil: 'Veil', none: 'Bare head' };
const OUTFITS = { surcoat: 'Surcoat and mail', robe: 'Long robe', lamellar: 'Plate armour' };
const SHIELDS = { round: 'Round', kite: 'Kite', heater: 'Pointed' };
const SWORDS = { straight: 'Straight', broad: 'Broad', sabre: 'Curved' };
const EMBLEMS = { plain: 'Plain', cross: 'Cross', jerusalem: 'Jerusalem cross', menorah: 'Menorah', star: 'Eight-point star', rings: 'Rings', stripes: 'Stripes' };
const FAITH_EMBLEMS = { christian: ['cross', 'jerusalem'], muslim: ['star'], jewish: ['menorah'] };
const BEARDS = { none: 'None', short: 'Short', full: 'Full', long: 'Long' };

// [name, skin, hair, head, head cloth, outfit, tunic, shield shape, shield colour, emblem, sword, beard]
const HOMELANDS = {
  christian: { label: 'Christian', lands: [
    ['France', 0, 2, 'helm', 0, 'surcoat', 2, 'kite', 2, 'cross', 'straight', 'short'],
    ['England', 0, 3, 'helm', 0, 'surcoat', 1, 'kite', 1, 'cross', 'straight', 'short'],
    ['German lands', 0, 3, 'kettle', 0, 'surcoat', 6, 'kite', 5, 'cross', 'broad', 'full'],
    ['Italy (Genoa)', 1, 1, 'kettle', 1, 'surcoat', 0, 'kite', 0, 'cross', 'straight', 'none'],
    ['Castile (Spain)', 1, 1, 'helm', 1, 'surcoat', 1, 'kite', 6, 'cross', 'broad', 'full'],
    ['Byzantine Empire', 1, 1, 'kettle', 4, 'lamellar', 4, 'kite', 4, 'jerusalem', 'straight', 'full'],
    ['Armenia', 1, 0, 'felt', 1, 'lamellar', 1, 'kite', 8, 'cross', 'straight', 'full'],
    ['Georgia', 1, 1, 'fur', 1, 'lamellar', 5, 'round', 1, 'cross', 'sabre', 'short'],
    ['Ethiopia', 4, 0, 'headcloth', 0, 'robe', 0, 'round', 8, 'cross', 'sabre', 'short'],
    ['Egypt (Coptic)', 2, 0, 'turban', 2, 'robe', 2, 'round', 8, 'cross', 'straight', 'full'],
    ['Jerusalem and Syria', 2, 0, 'hood', 8, 'robe', 8, 'round', 0, 'jerusalem', 'straight', 'full'],
    ['Hejaz (Mecca)', 2, 0, 'headcloth', 0, 'robe', 0, 'round', 8, 'cross', 'straight', 'short'],
    ['Nile Valley (Egypt)', 2, 0, 'turban', 7, 'robe', 7, 'round', 8, 'cross', 'straight', 'short'],
    ['Persian Gulf', 2, 0, 'headcloth', 4, 'robe', 4, 'round', 8, 'rings', 'sabre', 'short'],
    ['Anatolia', 1, 0, 'felt', 6, 'robe', 1, 'round', 2, 'cross', 'sabre', 'short'],
    ['Cyprus', 1, 0, 'cap', 4, 'robe', 0, 'round', 0, 'jerusalem', 'straight', 'short'],
  ] },
  muslim: { label: 'Muslim', lands: [
    ['Syria', 1, 0, 'turbanhelm', 0, 'lamellar', 3, 'round', 3, 'star', 'straight', 'full'],
    ['Egypt', 2, 0, 'turban', 0, 'robe', 6, 'round', 6, 'star', 'straight', 'short'],
    ['Arabia', 2, 0, 'headcloth', 0, 'robe', 8, 'round', 8, 'rings', 'straight', 'full'],
    ['Iraq', 2, 0, 'turban', 5, 'robe', 5, 'round', 5, 'star', 'straight', 'full'],
    ['Persia', 1, 0, 'turbanhelm', 7, 'lamellar', 7, 'round', 7, 'star', 'sabre', 'full'],
    ['Kurdistan', 1, 0, 'felt', 6, 'lamellar', 6, 'round', 1, 'rings', 'sabre', 'short'],
    ['Turkish Anatolia', 1, 0, 'fur', 1, 'lamellar', 2, 'round', 2, 'rings', 'sabre', 'short'],
    ['Morocco', 2, 0, 'headcloth', 2, 'robe', 2, 'round', 8, 'star', 'straight', 'short'],
    ['Al-Andalus (Spain)', 1, 1, 'turban', 3, 'surcoat', 3, 'heater', 3, 'stripes', 'straight', 'short'],
    ['Mali and the Sahel', 5, 0, 'turban', 2, 'robe', 6, 'round', 8, 'rings', 'broad', 'short'],
    ['Hejaz (Mecca)', 2, 0, 'headcloth', 0, 'robe', 0, 'round', 8, 'star', 'straight', 'short'],
    ['Nile Valley (Egypt)', 2, 0, 'turban', 7, 'robe', 7, 'round', 7, 'star', 'straight', 'short'],
    ['Persian Gulf', 2, 0, 'headcloth', 4, 'robe', 4, 'round', 8, 'rings', 'sabre', 'short'],
    ['Anatolia', 1, 0, 'felt', 6, 'robe', 1, 'round', 2, 'star', 'sabre', 'short'],
    ['Cyprus', 2, 0, 'cap', 4, 'robe', 0, 'round', 0, 'star', 'straight', 'short'],
  ] },
  jewish: { label: 'Jewish', lands: [
    ['Jerusalem and Galilee', 2, 0, 'headcloth', 0, 'robe', 2, 'round', 2, 'menorah', 'straight', 'full'],
    ['Egypt', 2, 0, 'turban', 0, 'robe', 7, 'round', 7, 'menorah', 'straight', 'full'],
    ['Yemen', 3, 0, 'cap', 5, 'robe', 5, 'round', 8, 'menorah', 'sabre', 'long'],
    ['Iraq', 2, 0, 'turban', 2, 'robe', 8, 'round', 6, 'menorah', 'straight', 'long'],
    ['Persia', 1, 0, 'felt', 4, 'robe', 4, 'round', 4, 'menorah', 'sabre', 'full'],
    ['Al-Andalus (Spain)', 1, 1, 'turban', 0, 'surcoat', 3, 'heater', 3, 'menorah', 'straight', 'short'],
    ['Morocco', 2, 0, 'hood', 8, 'robe', 8, 'round', 8, 'menorah', 'straight', 'full'],
    ['France', 0, 2, 'cap', 2, 'surcoat', 2, 'kite', 2, 'menorah', 'straight', 'full'],
    ['German lands', 0, 3, 'hood', 1, 'surcoat', 6, 'kite', 6, 'menorah', 'broad', 'full'],
    ['Byzantine Empire', 1, 1, 'cap', 4, 'lamellar', 4, 'kite', 4, 'menorah', 'straight', 'full'],
    ['Hejaz (Mecca)', 2, 0, 'headcloth', 0, 'robe', 0, 'round', 8, 'menorah', 'straight', 'short'],
    ['Nile Valley (Egypt)', 2, 0, 'turban', 7, 'robe', 7, 'round', 7, 'menorah', 'straight', 'full'],
    ['Persian Gulf', 2, 0, 'headcloth', 4, 'robe', 4, 'round', 4, 'menorah', 'straight', 'short'],
    ['Anatolia', 1, 0, 'felt', 4, 'robe', 2, 'round', 2, 'menorah', 'sabre', 'short'],
    ['Cyprus', 2, 0, 'cap', 4, 'robe', 0, 'round', 0, 'menorah', 'straight', 'short'],
  ] },
};

const SAVE_KEY = 'holy-land-character';
const ORIGIN_KEYS = ['jerusalem', 'damascus', 'petra', 'baghdad', 'cairo', 'acre', 'mecca', 'nile', 'gulf', 'anatolia', 'cyprus'];
const ORIGIN_NAMES = { jerusalem: 'Jerusalem', damascus: 'Damascus', petra: 'Petra', baghdad: 'Baghdad', cairo: 'Cairo', acre: 'Acre', mecca: 'Hejaz (Mecca)', nile: 'Nile Valley (Egypt)', gulf: 'Persian Gulf', anatolia: 'Anatolia', cyprus: 'Cyprus' };
const ORIGIN_BLURB = { jerusalem: 'Linen, white and gold, and the head cloth of the hill country.', damascus: 'Emerald brocade, gold thread and the Damascus blade.', petra: 'Rose-red cloth, curved blades and rings of gold.', baghdad: 'Ink blue, court gold and the great blade.', cairo: 'Pale Nile linen, teal and striped turbans.', acre: 'Sea-blue wool and merchant coats.',
  mecca: 'Cream-white robes, a rose-red sash and the head cloth of the Red Sea road.', nile: 'Pale Nile linen, indigo and saffron, with turbans and tall felt caps.', gulf: 'Pearl-white cloth, deep teal and black, and the head cloths of the gulf ports.', anatolia: 'Warm rust and teal wool kaftans and tall felt caps of the plateau.', cyprus: 'Pale island linen, teal and wine-red cloth, and light caps and head cloths.' };
const ORIGIN_LANDS = { jerusalem: { christian: 10, muslim: 0, jewish: 0 }, damascus: { christian: 10, muslim: 0, jewish: 0 }, petra: { christian: 10, muslim: 2, jewish: 0 },
  baghdad: { christian: 10, muslim: 3, jewish: 3 }, cairo: { christian: 9, muslim: 1, jewish: 1 }, acre: { christian: 10, muslim: 0, jewish: 0 },
  mecca: { christian: 11, muslim: 10, jewish: 10 }, nile: { christian: 12, muslim: 11, jewish: 11 }, gulf: { christian: 13, muslim: 12, jewish: 12 },
  anatolia: { christian: 14, muslim: 13, jewish: 13 }, cyprus: { christian: 15, muslim: 14, jewish: 14 } };
function inferOrigin(faith, land) {
  const newer = ['mecca', 'nile', 'gulf', 'anatolia', 'cyprus'];
  const base = faith === 'christian' ? 11 : 10;
  if (land >= base) return newer[Math.min(4, land - base)];
  if (faith === 'muslim') return ({ 1: 'cairo', 2: 'petra', 3: 'baghdad' })[land] || 'jerusalem';
  if (faith === 'christian' && land === 9) return 'cairo';
  if (faith === 'jewish' && land === 3) return 'baghdad';
  return 'jerusalem';
}
function preset(faith, land, keep = {}) {
  const row = HOMELANDS[faith].lands[land];
  const [, skin, hair, head, cloth, outfit, tunic, shield, shieldColor, emblem, sword, beard] = row;
  const woman = !!keep.woman;
  return { name: keep.name || '', faith, land, origin: keep.origin || inferOrigin(faith, land), woman, skin, hair, beard, head: woman && ['hood', 'turban', 'cap', 'headcloth', 'felt'].includes(head) ? 'veil' : head,
    cloth, outfit, tunic, cape: keep.cape ?? -1, shield, shieldColor, emblem, sword, mask: !!keep.mask };
}
function loadChoice() {
  try {
    const c = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (c && HOMELANDS[c.faith]?.lands[c.land] && HEADS[c.head] && OUTFITS[c.outfit]) return { ...preset(c.faith, c.land, c), ...c, origin: c.origin || inferOrigin(c.faith, c.land) };
  } catch (e) { /* no saved character */ }
  return preset('christian', 0, { cape: 1 });
}
let choice = loadChoice();

function heroRaw(c = choice) {
  const tunic = PAINTS[c.tunic];
  return Shop.dress({ woman: c.woman, skin: SKINS[c.skin], beard: HAIRS[c.hair], beardStyle: c.beard, head: c.head, cloth: PAINTS[c.cloth], outfit: c.outfit,
    tunic, armor: 0x8b9096, trousers: 0x5a3a2a, trim: c.tunic === 6 ? 0xe6ddc6 : 0xd8b050, sash: c.tunic === 1 ? 0x232124 : 0x8a2f24,
    cape: c.cape >= 0 ? PAINTS[c.cape] : null, shieldShape: c.shield, shield: PAINTS[c.shieldColor], shieldSize: 0.27, emblem: c.emblem, sword: c.sword,
    mask: !!c.mask && Quests.owns('mask') });
}
function heroLook(c = choice) {
  const look = heroRaw(c);
  return typeof Cosmetics !== 'undefined' ? Cosmetics.dress(look) : look;
}
/* Signed in, your knight goes by your account name. */
const accountName = () => { try { return JSON.parse(localStorage.getItem('railmaps-account'))?.owner || ''; } catch (e) { return ''; } };
const heroTitle = () => accountName() || choice.name.trim() || 'Caravan Guard';

/* ---------- the screen ---------- */
let creating = false, preview = null, spin = 0.35, spinning = false;
const STAGE = new THREE.Vector3(-192, 0, 36);
const fill = new THREE.DirectionalLight(linear(0xffeedd), 0.9);   // lights the face while you choose
fill.position.set(-6, 3, -2);
fill.target.position.set(0, 0, 0);
fill.visible = false;
scene.add(fill, fill.target);

function refreshPreview() {
  if (preview) removeFighter(preview.model);
  preview = newFighter(heroLook(), 100, STAGE.x, STAGE.z);
}
function chips(label, key, options, swatch) {
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = `<label>${label}</label><div class="chips"></div>`;
  for (const [value, text] of options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(choice[key] === value));
    if (swatch) {
      b.className = 'sw';
      b.setAttribute('aria-label', `${label} ${text}`);
      if (value < 0) b.textContent = 'None';
      else b.style.background = css(swatch[value]);
    } else b.textContent = text;
    b.onclick = () => pickOption(key, value);
    row.lastChild.append(b);
  }
  return row;
}
function pickOption(key, value) {
  if (key === 'origin') {
    const land = ORIGIN_LANDS[value]?.[choice.faith] ?? 0;
    choice = preset(choice.faith, land, { ...choice, origin: value });
    if (typeof Cosmetics !== 'undefined') Cosmetics.startKit(true);
  } else if (key === 'faith') {
    const land = ORIGIN_LANDS[choice.origin]?.[value] ?? 0;
    choice = preset(value, land, { ...choice, origin: choice.origin });
    if (typeof Cosmetics !== 'undefined') Cosmetics.startKit(true);
  } else if (key === 'land') { choice = preset(choice.faith, value, choice); }
  else if (key === 'woman') choice = preset(choice.faith, choice.land, { ...choice, woman: value });
  else choice[key] = value;
  refreshPreview();
  drawForm();
}
const entries = o => Object.entries(o);
const swatches = list => list.map((_, i) => [i, String(i + 1)]);
function drawForm() {
  const box = $('choices'), at = box.scrollTop;
  box.textContent = '';
  const emblems = ['plain', ...FAITH_EMBLEMS[choice.faith], 'rings', 'stripes', ...(choice.faith === 'muslim' ? [] : ['star'])];
  box.append(
    chips('Land of origin', 'origin', ORIGIN_KEYS.map(k => [k, ORIGIN_NAMES[k]])),
    chips('Faith', 'faith', entries(HOMELANDS).map(([k, v]) => [k, v.label])),
    (() => { const note = document.createElement('p'); note.className = 'originNote'; note.textContent = `${ORIGIN_BLURB[choice.origin]} Faith and origin are about identity and style only. Every faith and origin is equal and respected; you can wear any unlocked line.`; return note; })(),
    chips('Family heritage', 'land', HOMELANDS[choice.faith].lands.map((l, i) => [i, l[0]])),
    chips('Body', 'woman', [[false, 'Man'], [true, 'Woman']]),
    chips('Skin', 'skin', swatches(SKINS), SKINS),
    chips('Hair', 'hair', swatches(HAIRS), HAIRS),
    ...(choice.woman ? [] : [chips('Beard', 'beard', entries(BEARDS))]),
    ...(Quests.owns('mask') ? [chips('Silver mask', 'mask', [[false, 'Off'], [true, 'On']])] : []),
    chips('Head', 'head', entries(HEADS)),
    chips('Head cloth colour', 'cloth', swatches(PAINTS), PAINTS),
    chips('Clothing', 'outfit', entries(OUTFITS)),
    chips('Clothing colour', 'tunic', swatches(PAINTS), PAINTS),
    chips('Cloak', 'cape', [[-1, 'None'], ...swatches(PAINTS)], PAINTS),
    chips('Shield', 'shield', entries(SHIELDS)),
    chips('Shield colour', 'shieldColor', swatches(PAINTS), PAINTS),
    chips('Shield design', 'emblem', emblems.map(k => [k, EMBLEMS[k]])),
    chips('Sword', 'sword', entries(SWORDS)),
  );
  box.scrollTop = at;
}
function openCreator() {
  creating = true;
  fill.visible = true;
  running = false;
  document.body.classList.add('creating');
  $('panel').style.display = 'none';
  $('creator').style.display = 'flex';
  $('name').value = accountName() || choice.name;
  $('name').readOnly = !!accountName();
  refreshPreview();
  drawForm();
}
function closeCreator() {
  choice.name = $('name').value.trim().slice(0, 24);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(choice)); } catch (e) { /* private window */ }
  if (typeof Cosmetics !== 'undefined') Cosmetics.startKit(false);
  creating = false;
  fill.visible = false;
  document.body.classList.remove('creating');
  $('creator').style.display = 'none';
  camera.clearViewOffset();
  removeFighter(preview.model);
  preview = null;
}
function creatorFrame(dt) {
  if (spinning) spin += dt * 0.6;
  preview.model.root.rotation.y = -Math.PI / 2 + spin;
  applyPose(preview, dt);
  // keep the figure clear of the form, whether it sits beside it or below it
  const w = innerWidth, h = innerHeight, panel = $('creator').getBoundingClientRect();
  if (w > h) camera.setViewOffset(w, h, -panel.width / 2, 0, w, h);
  else camera.setViewOffset(w, h, 0, panel.height / 2, w, h);
  const far = w > h ? 3.7 : 3.7 * Math.max(1, h / Math.max(1, h - panel.height) * 0.62);
  camera.position.set(STAGE.x - far, 1.75, STAGE.z);
  camera.lookAt(STAGE.x, 1.05, STAGE.z);
  followSun(STAGE);
}
$('spin').onclick = () => { spinning = !spinning; $('spin').setAttribute('aria-pressed', String(spinning)); };
$('turn').onclick = () => { spin += Math.PI / 4; };
$('dice').onclick = () => {
  const any = list => list[Math.floor(Math.random() * list.length)], faith = any(Object.keys(HOMELANDS));
  choice = preset(faith, Math.floor(Math.random() * HOMELANDS[faith].lands.length), { name: $('name').value, woman: Math.random() < 0.5 });
  choice.cape = Math.random() < 0.5 ? -1 : Math.floor(Math.random() * PAINTS.length);
  refreshPreview();
  drawForm();
};
