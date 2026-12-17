'use strict';
/* Pictures for the game's windows: small 3D renders (icons/*.png, in the game's own low-poly style, packed as
   data: addresses in icon-data.js) so a stall, a ship, a ware or a place can show a picture beside its words.
   The guide, shop, market, shipyard, story cards and house doors all share them. */
const Images = (() => {
  const PIC = {
    // weapons and gear
    sword: '<path d="M16 48 46 18"/><path d="M28 26l10 10"/><path d="M14 50l6-2-4-4"/>',
    bow: '<path d="M40 10c-14 8-14 36 0 44"/><path d="M40 10v44"/><path d="M22 32h20"/>',
    lance: '<path d="M12 52 46 18"/><path d="M42 12l10 10"/><path d="M32 22l8 8"/>',
    helmet: '<path d="M16 36a16 16 0 0 1 32 0v8H16z"/><path d="M32 28v16"/>',
    shield: '<path d="M32 8l16 6v16c0 14-10 20-16 24-6-4-16-10-16-24V14z"/>',
    mail: '<path d="M22 14h20l4 8-6 28H24L18 22z"/><path d="M22 26h20M24 38h16"/>',
    clothes: '<path d="M24 12l8 6 8-6 8 8-6 6v26H22V26l-6-6z"/>',
    cloak: '<path d="M32 12l12 8 6 32H14l6-32z"/><path d="M32 12v40"/>',
    boots: '<path d="M24 10v28h18c4 0 6 4 6 8v6H18V10z"/><path d="M18 46h30"/>',
    horse: '<path d="M14 46h6l4-10h12l6 10h6"/><path d="M22 36l4-12 12-6 6 8"/><path d="M24 46v6M42 46v6"/>',
    camel: '<path d="M12 48h6c4-10 10-10 14 0h4c4-12 10-12 14 0"/><path d="M20 44l2-10 8-4"/><path d="M32 40v8M44 48v6"/>',
    // food and goods
    bread: '<ellipse cx="32" cy="32" rx="18" ry="12"/><path d="M22 28l4 4M30 26l4 4M38 30l4 4"/>',
    fish: '<path d="M46 32c-8-10-22-10-30 0 8 10 22 10 30 0z"/><path d="M46 32l8-6v12z"/><circle cx="24" cy="31" r="1.5"/>',
    drink: '<path d="M22 14h20l-3 16a8 8 0 0 1-14 0z"/><path d="M32 38v12M22 52h20"/>',
    herb: '<path d="M32 52V28"/><path d="M32 34c-10 0-14-6-14-12 8 0 14 4 14 12z"/><path d="M32 28c10 0 14-6 14-12-8 0-14 4-14 12z"/>',
    jar: '<path d="M24 18h16v6c6 4 6 22 0 26H24c-6-4-6-22 0-26z"/><path d="M22 18h20"/>',
    pottery: '<path d="M26 50c-8-6-8-20 0-26h12c8 6 8 20 0 26z"/><path d="M26 16h12v8H26zM28 12h8"/>',
    sack: '<path d="M24 20h16l6 24c-10 6-24 6-34 0z"/><path d="M26 16h12v4H26z"/>',
    scroll: '<rect x="16" y="18" width="26" height="30" rx="3"/><path d="M42 18a6 6 0 0 1 0 12v20a6 6 0 0 0 6 6"/><path d="M24 28h12M24 36h12"/>',
    ring: '<circle cx="32" cy="36" r="12"/><path d="M26 22h12l-6-8z"/>',
    coin: '<circle cx="32" cy="32" r="16"/><path d="M32 24v16"/>',
    scales: '<path d="M32 10v42M20 52h24M14 20h36"/><path d="M14 20l-6 12h12zM50 20l-6 12h12z"/>',
    wheat: '<path d="M32 54V18"/><path d="M32 24c-8-2-10-8-8-14 6 2 8 8 8 14zM32 24c8-2 10-8 8-14-6 2-8 8-8 14z"/><path d="M32 36c-8-2-10-8-8-14 6 2 8 8 8 14zM32 36c8-2 10-8 8-14-6 2-8 8-8 14z"/>',
    salt: '<path d="M10 46h44l-6-8H16z"/><path d="M20 38l6-12 6 12M32 38V20M38 38l6-10 6 10"/><circle cx="24" cy="52" r="1.5"/><circle cx="40" cy="53" r="1.5"/>',
    dates: '<path d="M32 12c-8 8-10 16-10 24M32 12c8 8 10 16 10 24"/><ellipse cx="22" cy="42" rx="4" ry="6"/><ellipse cx="32" cy="46" rx="4" ry="6"/><ellipse cx="42" cy="42" rx="4" ry="6"/>',
    oil: '<path d="M24 16h10v8c6 4 6 22 0 26h-8c-6-4-6-22 0-26z"/><path d="M26 12h6"/><path d="M42 20c6 4 8 12 4 18-2-6-6-8-4-18z"/>',
    soap: '<rect x="12" y="34" width="18" height="12" rx="3"/><rect x="30" y="34" width="18" height="12" rx="3"/><rect x="21" y="20" width="18" height="12" rx="3"/><path d="M40 18c4-4 2-8-2-10 2 4 0 6-2 8"/>',
    glass: '<path d="M24 12h16l-2 12c6 4 6 20 0 24H26c-6-4-6-20 0-24z"/><path d="M26 34h12"/><path d="M20 54h24"/>',
    linen: '<path d="M12 26h40v20H12z"/><path d="M12 34h40M22 26v20M32 26v20M42 26v20"/><path d="M16 26c4-8 12-10 16-6 4-4 12-2 16 6"/>',
    spices: '<path d="M18 30h28c0 12-6 20-14 20s-14-8-14-20z"/><path d="M16 30h32"/><path d="M24 24c2-6 6-8 8-4 2-4 6-2 8 4"/><path d="M46 14l6 14"/>',
    incense: '<path d="M22 34h20l-2 12c-2 6-14 6-16 0z"/><path d="M18 34h28M28 44h8"/><path d="M28 26c-4-4 2-6-2-10M36 26c4-4-2-6 2-10"/><path d="M32 46v8M24 54h16"/>',
    sugar: '<path d="M18 44c0-10 6-16 14-16s14 6 14 16z"/><path d="M14 44h36"/><path d="M24 30l4-8 4 8M34 26l3-10 3 10"/><path d="M32 16v-6"/>',
    silk: '<path d="M12 18c8-4 14 2 22 0s12-2 18 0v28c-6-2-10-4-18 0s-14-2-22 0z"/><path d="M12 28c8-4 14 2 22 0s12-2 18 0M12 38c8-4 14 2 22 0s12-2 18 0"/>',
    bitumen: '<path d="M12 44c0-8 8-12 20-12s20 4 20 12-8 8-20 8-20 0-20-8z"/><path d="M22 30c2-8 6-14 10-18 4 4 8 10 10 18"/><path d="M32 22v8"/>',
    honey: '<path d="M20 26h24l-3 24c-6 5-14 5-18 0z"/><path d="M18 26h28"/><path d="M26 26c0-8 4-12 10-12"/><path d="M36 14l10-8"/><path d="M24 38h16"/>',
    nuts: '<ellipse cx="22" cy="38" rx="8" ry="12" transform="rotate(-24 22 38)"/><ellipse cx="42" cy="36" rx="8" ry="12" transform="rotate(22 42 36)"/><ellipse cx="32" cy="20" rx="7" ry="11" transform="rotate(8 32 20)"/><path d="M18 46l8-16M38 44l8-16M29 27l6-14"/>',
    henna: '<path d="M32 52V22"/><path d="M32 30c-10 0-14-6-14-12 8 0 14 4 14 12zM32 24c10 0 14-6 14-12-8 0-14 4-14 12z"/><path d="M32 42c-8 0-12-4-12-10 7 0 12 3 12 10zM32 44c8 0 12-4 12-10-7 0-12 3-12 10z"/>',
    copper: '<path d="M12 40h40v10H12z"/><path d="M18 28h28v12H18z"/><path d="M24 18h16v10H24z"/>',
    rugs: '<rect x="12" y="18" width="40" height="28" rx="2"/><path d="M12 26h40M12 38h40"/><path d="M20 26l6 12 6-12 6 12 6-12"/><path d="M8 22v20M56 22v20"/>',
    // home and powers
    house: '<path d="M12 30 32 14l20 16"/><path d="M18 28v22h28V28"/><path d="M28 50V38h8v12"/>',
    chair: '<path d="M20 16v24h24"/><path d="M20 40h24v10"/><path d="M24 50v4M40 50v4"/>',
    mask: '<path d="M16 24c10-6 22-6 32 0 0 14-8 20-16 20s-16-6-16-20z"/><path d="M24 30h4M36 30h4"/>',
    pin: '<path d="M32 52c-10-12-16-18-16-26a16 16 0 0 1 32 0c0 8-6 14-16 26z"/><circle cx="32" cy="26" r="6"/>',
    boat: '<path d="M10 40h44l-8 10H18z"/><path d="M32 12v28M32 16l14 16H32"/>',
    ship: '<path d="M8 42h48c-4 8-10 10-18 10H22c-6 0-10-4-14-10z"/><path d="M32 8v34"/><path d="M32 12c10 4 14 12 12 24H32z"/><path d="M24 20h8"/><path d="M4 56c6 3 10-3 16 0s10-3 16 0 10-3 16 0 8-2 8-2"/>',
    shipyard: '<path d="M8 46h48l-6 8H16z"/><path d="M22 22l24 0-4 18H26z"/><path d="M18 54l8-30M46 54l-8-30"/><path d="M32 14v22"/><path d="M44 10l8 8-3 3-8-8z"/>',
    anchor: '<circle cx="32" cy="12" r="5"/><path d="M32 17v34M20 26h24"/><path d="M14 38c0 10 8 16 18 16s18-6 18-16"/>',
    gate: '<path d="M16 52V22a16 16 0 0 1 32 0v30"/><path d="M24 52V24a8 8 0 0 1 16 0v28"/><path d="M12 52h40"/>',
    tower: '<path d="M22 52V20h20v32"/><path d="M18 20h6v-6h4v6h4v-6h4v6h6"/><path d="M28 36h8v16h-8z"/>',
    wall: '<path d="M8 50V26h10V14h8v12h12V14h8v12h10v24z"/><path d="M8 38h48M20 38v12M32 38v12M44 38v12"/>',
    book: '<path d="M32 18c-6-4-14-4-20-2v30c6-2 14-2 20 2 6-4 14-4 20-2V16c-6-2-14-2-20 2z"/><path d="M32 18v30"/>',
    key: '<circle cx="24" cy="24" r="8"/><path d="M30 30l16 16M40 40l6-6M36 36l4-4"/>',
    church: '<path d="M32 8v10M27 13h10"/><path d="M20 52V30l12-8 12 8v22z"/><path d="M27 52V40a5 5 0 0 1 10 0v12"/><path d="M12 52h40"/>',
    mosque: '<path d="M14 52V30c0-8 6-10 8-16 2 6 8 8 8 16v22"/><path d="M30 52V34c0-6 6-10 10-10s10 4 10 10v18"/><path d="M44 24V10"/><path d="M10 52h44"/><path d="M42 8c4 2 4 6 0 8"/>',
    synagogue: '<path d="M32 10l18 34H14z"/><path d="M32 54L14 20h36z"/><path d="M26 32h12"/>',
    minaret: '<path d="M26 54V28h12v26z"/><path d="M23 28h18l-3-6h-12z"/><path d="M27 22V12h10v10z"/><path d="M32 6l3 6h-6z"/><path d="M20 54h24"/>',
    dome: '<path d="M12 46c0-14 9-22 20-22s20 8 20 22z"/><path d="M8 46h48M8 52h48"/><path d="M32 24V14M28 18h8"/><path d="M22 46c0-8 4-14 10-14s10 6 10 14"/>',
    market: '<path d="M8 24l6-10h36l6 10z"/><path d="M14 24v26h36V24"/><path d="M22 24v26M42 24v26M22 50V36h20v14"/><path d="M8 24c4 4 8 4 12 0 4 4 8 4 12 0 4 4 8 4 12 0 4 4 8 4 12 0"/>',
    palm: '<path d="M28 54c2-12 4-22 4-34"/><path d="M32 20c-8-8-16-6-20-2 6 0 12 2 18 6M32 20c8-8 16-6 20-2-6 0-12 2-18 6M32 20c-4-10-2-14 0-16 4 4 4 10 2 16"/><path d="M22 54h20"/>',
    lighthouse: '<path d="M24 54l4-28h8l4 28z"/><path d="M26 26h12l-2-6H28z"/><path d="M28 14h8v6h-8z"/><path d="M32 8v4"/><path d="M18 12l4 4M46 12l-4 4M12 24h8M44 24h8"/>',
    pyramid: '<path d="M32 10l24 42H8z"/><path d="M32 10v42M22 32h20M16 44h32"/>',
    sphinx: '<path d="M8 48h48v6H8z"/><path d="M14 48V36h26l8-10 6 6-4 8v8"/><path d="M40 26l4-4 6 2M26 48v-8M34 48v-8"/>',
    column: '<path d="M22 52h20M20 46h24M24 46V18M40 46V18M20 14h24l-3 4H23z"/><path d="M26 22h12M26 28h12"/>',
    well: '<path d="M18 54V34h28v20z"/><path d="M12 34h40l-6-6H18z"/><path d="M20 28V16h4v12M40 28V16h-4v12M16 16h32"/><path d="M20 44h24"/>',
    tent: '<path d="M8 52 32 12l24 40z"/><path d="M32 12v40M32 34l8 18M32 34l-8 18"/><path d="M4 54h56"/>',
    camp: '<path d="M32 8v8M26 16h12l-2-6h-8z"/><path d="M24 54V34h16v20z"/><path d="M16 54V40h8M40 54V40h8"/><path d="M10 54h44"/>',
    windmill: '<path d="M27 54l3-26h4l3 26z"/><path d="M32 28V6M32 28l16-10M32 28l14 14M32 28 18 14M32 28 16 42"/><path d="M20 54h24"/>',
    waterwheel: '<circle cx="32" cy="34" r="18"/><path d="M32 16v36M14 34h36M20 22l24 24M44 22 20 46"/><path d="M8 54h48"/>',
    road: '<path d="M22 54 28 10M42 54 36 10"/><path d="M32 20v6M32 32v8M32 46v4"/>',
    // people
    person: '<circle cx="32" cy="20" r="9"/><path d="M14 54c0-12 8-18 18-18s18 6 18 18z"/>',
    woman: '<circle cx="32" cy="20" r="9"/><path d="M12 54l10-22h20l10 22z"/><path d="M20 30c2-10 22-10 24 0"/>',
    scholar: '<circle cx="32" cy="20" r="9"/><path d="M14 54c0-12 8-18 18-18s18 6 18 18z"/><path d="M24 16c4-6 12-6 16 0M32 12v8"/>',
    merchant: '<circle cx="32" cy="18" r="8"/><path d="M16 54c0-12 6-18 16-18s16 6 16 18z"/><path d="M14 26h10v8H14zM40 26h10v8H40z"/><path d="M32 28v10"/>',
    pilgrim: '<circle cx="32" cy="18" r="8"/><path d="M18 54c0-12 6-18 14-18s14 6 14 18z"/><path d="M46 12v42M40 14l6-4 6 4"/>',
    soldier: '<path d="M22 22a10 10 0 0 1 20 0v4H22z"/><path d="M18 54c0-12 6-20 14-20s14 8 14 20z"/><path d="M16 34h32M32 14v48"/>',
    sailor: '<path d="M22 22a10 10 0 0 1 20 0z"/><path d="M18 54c0-12 6-20 14-20s14 8 14 20z"/><path d="M24 46h16"/>',
    star: '<path d="M32 8l7 16 17 2-12 12 3 18-15-8-15 8 3-18L8 26l17-2z"/>',
    heart: '<path d="M32 52S10 38 10 24c0-8 12-12 22 0 10-12 22-8 22 0 0 14-22 28-22 28z"/>',
  };
  // the first rule that matches the name picks the picture
  const RULES = [
    [/mask/, 'mask'], [/sword|sabre|blade|knife/, 'sword'], [/bow|arrow/, 'bow'], [/lance|spear/, 'lance'],
    [/shipyard|slipway|dry dock|shipwright/, 'shipyard'], [/harbour|pier|port\b/, 'boat'],
    [/great ship|cog\b|galley|dhow|felucca|caravel|merchant ship|skiff|sailing ship|your ship|ship for sale|sea wolf/, 'ship'],
    [/anchor/, 'anchor'], [/scales|market|bazaar|trade|caravan|crier|merchandise/, 'market'],
    [/helmet|helm|turban|skullcap|felt cap|fur cap|veil|head cloth|hood/, 'helmet'],     [/mace|axe|hammer|great sword/, 'sword'], [/shield/, 'shield'],
    [/mail|armour|plate|lamellar|hauberk|padded|cuirass|coat\b/, 'mail'], [/cloak|cape/, 'cloak'], [/boot|shoe/, 'boots'],
    [/horse|courser|stallion|mare\b/, 'horse'], [/camel|dromedary/, 'camel'],
    [/wheat|grain|flour|barley|bread|loaf|roast|game\b|stew|beans|fuul/, 'bread'], [/fish|perch/, 'fish'], [/salt\b/, 'salt'], [/date/, 'dates'],
    [/olive oil|oil\b/, 'oil'], [/soap/, 'soap'], [/glass/, 'glass'], [/linen|flax|cotton|cloth\b/, 'linen'],
    [/pottery|earthenware|amphora/, 'pottery'], [/spice|pepper|cumin/, 'spices'], [/incense|frankincense|myrrh/, 'incense'],
    [/sugar/, 'sugar'], [/silk|brocade/, 'silk'], [/bitumen|pitch|\btar\b/, 'bitumen'],
    [/henna|indigo|madder/, 'henna'], [/copper|bronze/, 'copper'], [/rug|carpet/, 'rugs'],
    [/jar|bucket/, 'jar'], [/wine|water|drink|draught|ale|sherbet/, 'drink'], [/\bhoney\b/, 'honey'], [/almond|pistachio|\bnuts?\b/, 'nuts'],
    [/herb|root|sage|medicine|fever|salve/, 'herb'],
    [/sack|bale|bag|basket/, 'sack'], [/scroll|letter|map/, 'scroll'], [/ring/, 'ring'],
    [/coin|silver|dinar|money|purse/, 'coin'], [/house|home|room|furniture|cottage|townhouse|farmhouse|apartment|hall\b/, 'house'],
    [/chair|table|bed|carpet|lamp|chest|divan|shelf/, 'chair'],
    [/church|cathedral|basilica|chapel|sepulchre|monastery|nativity|annunciation|st george|st peter|apostle/, 'church'],
    [/mosque|aqsa|azhar|hakim|amr|omari|hashim|haram|jami|madrasa|nizamiyya/, 'mosque'],
    [/khazneh|treasury|taq\b|\barch\b|iwan/, 'gate'],
    [/temple\b|artemis|\bbel\b|zeus|hercules/, 'column'],
    [/synagogue|ben ezra|yeshiva/, 'synagogue'],
    [/minaret/, 'minaret'], [/dome of the rock|dome\b|qubba|shrine|tomb\b/, 'dome'], [/palm|oasis/, 'palm'],
    [/lighthouse|pharos/, 'lighthouse'], [/pyramid/, 'pyramid'], [/sphinx/, 'sphinx'],
    [/column|colonnade|cardo|pillar|pompey|obelisk/, 'column'], [/well|spring|pool|nilometer|cistern|aqueduct/, 'well'],
    [/tent|bedouin|camp\b/, 'tent'], [/windmill/, 'windmill'], [/waterwheel|noria|sakieh|shaduf/, 'waterwheel'],
    [/gate|walls?\b|citadel|fortress|castle|krak|kerak|khan|caravanserai/, 'gate'], [/tower|towers|toron/, 'tower'],
    [/ship|boat|sail|galley/, 'ship'], [/scholar|rabbi|imam|monk|priest|teacher|scribe/, 'scholar'], [/merchant|seller|keeper|dealer|master/, 'merchant'],
    [/woman|sister|mother|bride|girl/, 'woman'], [/pilgrim/, 'pilgrim'], [/soldier|guard|templar|sergeant/, 'soldier'],
    [/sailor|fisher|captain|boatman/, 'sailor'], [/errand|story|guide|secrets|rumour|road|chapter/, 'book'], [/key/, 'key'],
    [/your story|your road/, 'book'], [/person|man\b|he\b|she\b/, 'person'],
  ];
  // every kind is a small 3D render; an unknown kind falls back to the pin
  function src(name) { return (typeof ICON_DATA !== 'undefined' && ICON_DATA[name]) || ''; }
  function pic(kind) { return src(PIC[kind] ? kind : 'pin'); }
  function kindOf(name) {
    for (const [test, id] of RULES) if (test.test(String(name).toLowerCase())) return id;
    return 'pin';
  }
  const forName = name => pic(kindOf(name));
  function el(kind, cls = 'pic') {
    const img = document.createElement('img');
    img.className = cls; img.alt = '';
    img.src = PIC[kind] ? pic(kind) : forName(kind);
    return img;
  }
  try { document.querySelectorAll('img[data-icon]').forEach(img => { img.src = src(img.getAttribute('data-icon')); }); } catch (e) { /* cosmetic only */ }
  return { pic, for: forName, kindOf, el, src, PIC, RULES };
})();
