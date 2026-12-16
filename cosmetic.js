'use strict';
/* Wardrobe, looks and show-off items. Origin and faith set the first clothes; everything else unlocks
   by earning silver, finishing jobs, visiting towns and winning festival games. Looks never change
   strength or speed. Other players see your clothes, headwear, saddle and paint in the world. */
const Cosmetics = (() => {
  const LINES = { jerusalem: 'Line of Jerusalem', damascus: 'Line of Damascus', petra: 'Line of Petra', baghdad: 'Line of Baghdad',
    cairo: 'Line of Cairo', acre: 'Line of Acre', mecca: 'Line of the Hejaz', nile: 'Line of the Nile', gulf: 'Line of the Gulf', anatolia: 'Line of Anatolia', cyprus: 'Line of Cyprus',
    christian: 'Pilgrim line', muslim: 'Line of the Star', jewish: 'Sabbath line', festival: 'Festival prize' };
  const CATS = { clothes: 'Clothes', headwear: 'Headwear', dye: 'Dyes', sword: 'Swords', saddle: 'Saddles', paint: 'Caravan paint', status: 'Show off' };
  const CAT_ICON = { clothes: 'M24 10l8 6 8-6 8 8-6 6v28H20V24l-6-6z', headwear: 'M12 40c0-16 10-26 20-26s20 10 20 26M20 40h24M14 46h36', dye: 'M32 8c8 12 16 20 16 30a16 16 0 01-32 0c0-10 8-18 16-30z',
    sword: 'M48 10 22 36M36 24l8 8M18 40l6-2-4-4zM10 50l12-12', saddle: 'M12 42c4-14 12-20 20-20s16 6 20 20h-8l-6 10H26l-6-10z', banner: 'M16 8v46M16 12h30l-6 10 6 10H16',
    paint: 'M14 46c0-10 8-18 18-18h8V18h8v22c0 8-6 14-16 14H22a8 8 0 01-8-8zM40 12v8', status: 'M32 8l7 15 17 2-12 12 3 17-15-8-15 8 3-17L8 25l17-2z' };
  const ORIGINS = {
    jerusalem: { name: 'Jerusalem', blurb: 'The holy city: linen, white and gold, and the head cloth of the hill country.', lands: { christian: 10, muslim: 0, jewish: 0 } },
    damascus: { name: 'Damascus', blurb: 'The green city of brocade: deep emerald, gold thread and the Damascus blade.', lands: { christian: 10, muslim: 0, jewish: 0 } },
    petra: { name: 'Petra', blurb: 'The rose-red city of the caravan roads: rose dyes, curved blades and rings of gold.', lands: { christian: 10, muslim: 2, jewish: 0 } },
    baghdad: { name: 'Baghdad', blurb: 'The round city of the Abbasids: ink blue, court gold and the great blade.', lands: { christian: 10, muslim: 3, jewish: 3 } },
    cairo: { name: 'Cairo', blurb: 'The Nile city: pale linen, teal and striped turbans.', lands: { christian: 9, muslim: 1, jewish: 1 } },
    acre: { name: 'Acre', blurb: 'The harbour of the crusaders: sea blue, wool and merchant coats.', lands: { christian: 10, muslim: 0, jewish: 0 } },
    mecca: { name: 'Hejaz (Mecca)', blurb: 'The holy cities of the Hejaz: white and cream cloth, a rose-red sash and the head cloth of the Red Sea road.', lands: { christian: 11, muslim: 10, jewish: 10 } },
    nile: { name: 'Nile Valley (Egypt)', blurb: 'The towns of the upper Nile: pale linen, indigo and saffron, and tall felt caps and turbans.', lands: { christian: 12, muslim: 11, jewish: 11 } },
    gulf: { name: 'Persian Gulf', blurb: 'The pearling ports: pearl white, deep gulf teal and black, with gold thread and soft head cloths.', lands: { christian: 13, muslim: 12, jewish: 12 } },
    anatolia: { name: 'Anatolia', blurb: 'The plateau and southern shore: warm wool, rust and teal kaftans, and tall felt caps.', lands: { christian: 14, muslim: 13, jewish: 13 } },
    cyprus: { name: 'Cyprus', blurb: 'The island of wine and carob: pale linen, teal and wine-red cloth, and light caps and head cloths.', lands: { christian: 15, muslim: 14, jewish: 14 } },
  };
  const FAITH_BLURB = { christian: 'Pilgrim wool, a cowl and a plain cross sword.', muslim: 'White thobe, a white turban and a curved scimitar.', jewish: 'Sabbath blue, a cap and a straight well-balanced blade.' };

  const LIST = [], BY = {};
  function I(id, name, cat, price, x = {}) {
    const it = { id, name, cat, price, ...x };
    LIST.push(it); BY[id] = it;
    return it;
  }
  // clothes: outfit, tunic, trim, sash, trousers
  I('t_sand', "Traveller's tunic", 'clothes', 0, { free: true, outfit: 'surcoat', tunic: 0xd8c39a, trim: 0xc9a45c, sash: 0x6a4424, trousers: 0x5a3a2a, about: 'Sensible wool for the road.' });
  I('jer_cloth1', 'Jerusalem linen robe', 'clothes', 0, { starter: ['origin:jerusalem'], line: 'jerusalem', outfit: 'robe', tunic: 0xece2cc, trim: 0xc9a45c, sash: 0x1f3f75, trousers: 0x5a4a32, about: 'Pale linen with an indigo sash.' });
  I('jer_cloth2', 'Jerusalem festival robe', 'clothes', 140, { line: 'jerusalem', req: { earn: 350 }, outfit: 'robe', tunic: 0xf3ead6, trim: 0xd9b35c, sash: 0x7a1f24, about: 'White and gold for feast days.' });
  I('dam_cloth1', 'Damascus brocade robe', 'clothes', 0, { starter: ['origin:damascus'], line: 'damascus', outfit: 'robe', tunic: 0x1f5a4a, trim: 0xd9b35c, sash: 0x3a1f12, about: 'Emerald cloth edged in gold thread.' });
  I('dam_cloth2', 'Damascus striped coat', 'clothes', 160, { line: 'damascus', req: { earn: 450 }, outfit: 'surcoat', tunic: 0x7a1f24, trim: 0xe4c76a, sash: 0x1f3a3a, about: 'Crimson and gold stripes of the souq.' });
  I('pet_cloth1', 'Petra rose robe', 'clothes', 0, { starter: ['origin:petra'], line: 'petra', outfit: 'robe', tunic: 0xb0505a, trim: 0xe4c76a, sash: 0x3a1a20, about: 'Dyed the colour of the Nabataean cliffs.' });
  I('pet_cloth2', 'Petra silk robe', 'clothes', 150, { line: 'petra', req: { earn: 400 }, outfit: 'robe', tunic: 0xc9646a, trim: 0xf1d58a, sash: 0x5a2a30, about: 'Rose silk from the caravan road.' });
  I('bag_cloth1', 'Baghdad palace robe', 'clothes', 0, { starter: ['origin:baghdad'], line: 'baghdad', outfit: 'robe', tunic: 0x1a2c4a, trim: 0xffd76a, sash: 0x101018, about: 'Ink blue with court gold.' });
  I('bag_cloth2', 'Baghdad court coat', 'clothes', 170, { line: 'baghdad', req: { earn: 500 }, outfit: 'robe', tunic: 0x23213a, trim: 0xffcf5a, sash: 0x8a1f24, about: 'A courtier\'s coat from the round city.' });
  I('cai_cloth1', 'Cairo striped robe', 'clothes', 0, { starter: ['origin:cairo'], line: 'cairo', outfit: 'robe', tunic: 0xe9dcc0, trim: 0x2a7078, sash: 0x2a7078, about: 'Nile linen with a teal sash.' });
  I('cai_cloth2', 'Cairo linen coat', 'clothes', 130, { line: 'cairo', req: { earn: 300 }, outfit: 'surcoat', tunic: 0xf2eee2, trim: 0x2a7078, sash: 0xb8862c, about: 'Fine white linen of the Egyptian looms.' });
  I('acre_cloth1', 'Acre merchant coat', 'clothes', 0, { starter: ['origin:acre'], line: 'acre', outfit: 'surcoat', tunic: 0x2f5573, trim: 0xe6ddc6, sash: 0x8a2f24, about: 'Sea-blue wool for the harbour wind.' });
  I('acre_cloth2', 'Acre velvet coat', 'clothes', 150, { line: 'acre', req: { earn: 350 }, outfit: 'surcoat', tunic: 0x4a1f2a, trim: 0xe6c46a, sash: 0x1c1a20, about: 'Deep velvet from the Italian quarters.' });
  I('mec_cloth1', 'Hejazi white robe', 'clothes', 0, { starter: ['origin:mecca'], line: 'mecca', outfit: 'robe', tunic: 0xf2ecdc, trim: 0xd9b35c, sash: 0x8a2f22, trousers: 0xd8c9a0, about: 'Clean cream-white cloth with a rose-red sash of the holy cities.' });
  I('mec_cloth2', 'Hejazi rose festival robe', 'clothes', 140, { line: 'mecca', req: { earn: 350 }, outfit: 'robe', tunic: 0xe8d6b2, trim: 0xd9a05c, sash: 0x8a2f22, about: 'Warm rose and cream for feast days on the Red Sea road.' });
  I('nil_cloth1', 'Upper Nile robe', 'clothes', 0, { starter: ['origin:nile'], line: 'nile', outfit: 'robe', tunic: 0xe8dcc0, trim: 0x2a7078, sash: 0xc86a2c, about: 'Nile linen with a teal band and a saffron sash.' });
  I('nil_cloth2', 'Luxor indigo robe', 'clothes', 130, { line: 'nile', req: { earn: 300 }, outfit: 'robe', tunic: 0x1f4a7a, trim: 0xe8dcc0, sash: 0xc86a2c, about: 'Deep indigo cloth from the upper river towns.' });
  I('gul_cloth1', 'Gulf pearl robe', 'clothes', 0, { starter: ['origin:gulf'], line: 'gulf', outfit: 'robe', tunic: 0xf4eedc, trim: 0x1f5f6a, sash: 0x232124, about: 'Pearl-white cloth with a black and teal sash of the gulf ports.' });
  I('gul_cloth2', 'Basra indigo coat', 'clothes', 150, { line: 'gulf', req: { earn: 350 }, outfit: 'surcoat', tunic: 0x1f4a6a, trim: 0xe4c76a, sash: 0x232124, about: 'A merchant’s coat from the date markets of Basra.' });
  I('ana_cloth1', 'Anatolian wool kaftan', 'clothes', 0, { starter: ['origin:anatolia'], line: 'anatolia', outfit: 'robe', tunic: 0x7a3a24, trim: 0xd9c79c, sash: 0x2f5a5a, about: 'Warm rust wool with a teal sash of the plateau.' });
  I('ana_cloth2', 'Konya teal kaftan', 'clothes', 150, { line: 'anatolia', req: { earn: 350 }, outfit: 'robe', tunic: 0x2f5a5a, trim: 0xd8a43a, sash: 0x7a3a24, about: 'Teal cloth with gold edging, worn by plateau merchants.' });
  I('cyp_cloth1', 'Cypriot linen tunic', 'clothes', 0, { starter: ['origin:cyprus'], line: 'cyprus', outfit: 'surcoat', tunic: 0xf0e6cc, trim: 0x2f6a6a, sash: 0x8a3a52, about: 'Pale island linen with a teal hem and wine-red sash.' });
  I('cyp_cloth2', 'Famagusta wine coat', 'clothes', 150, { line: 'cyprus', req: { earn: 350 }, outfit: 'surcoat', tunic: 0x8a3a52, trim: 0xe6c46a, sash: 0x2f3a4a, about: 'Wine-red wool of the harbour merchants of Cyprus.' });
  I('chr_cloth1', 'Pilgrim wool robe', 'clothes', 0, { starter: ['faith:christian'], line: 'christian', outfit: 'robe', tunic: 0x7a5a3a, trim: 0xd9c79c, sash: 0xcdbb92, about: 'Rough warm wool for the road to the holy places.' });
  I('chr_cloth2', 'Pilgrim best robe', 'clothes', 110, { line: 'christian', req: { earn: 250 }, outfit: 'robe', tunic: 0x8a6a44, trim: 0xf0e2bc, sash: 0x7a2a22, about: 'Kept for feast days and the arrival at the gate.' });
  I('mus_cloth1', 'White thobe', 'clothes', 0, { starter: ['faith:muslim'], line: 'muslim', outfit: 'robe', tunic: 0xefe9d8, trim: 0xd9b35c, sash: 0x1f4a3a, about: 'Clean white cloth for the heat of the day.' });
  I('mus_cloth2', 'Friday emerald robe', 'clothes', 120, { line: 'muslim', req: { earn: 300 }, outfit: 'robe', tunic: 0x1f5a46, trim: 0xffd76a, sash: 0x0e2a22, about: 'Green cloth with gold edging.' });
  I('jew_cloth1', 'Sabbath robe', 'clothes', 0, { starter: ['faith:jewish'], line: 'jewish', outfit: 'robe', tunic: 0x2a3a5a, trim: 0xe6ddc6, sash: 0x1a243a, about: 'Dark blue cloth for the day of rest.' });
  I('jew_cloth2', 'Sabbath shawl coat', 'clothes', 120, { line: 'jewish', req: { earn: 300 }, outfit: 'surcoat', tunic: 0xf0e9d8, trim: 0x1f3f75, sash: 0x1f3f75, about: 'White with blue bands, worn over the shoulders.' });
  I('nacloth', 'Nablus market coat', 'clothes', 80, { req: { jobs: 2 }, outfit: 'surcoat', tunic: 0x4a5a3a, trim: 0xe6d7b4, sash: 0x6a4424, about: 'Practical olive wool of the hill merchants.' });
  I('emirkaftan', "Emir's kaftan", 'clothes', 260, { req: { earn: 900 }, outfit: 'robe', tunic: 0x3a1f4a, trim: 0xffd76a, sash: 0x8a1f24, about: 'Purple silk with a golden front.' });
  I('fest_cloth', 'Festival gold robe', 'clothes', 0, { line: 'festival', req: { title: 'sword' }, exclusive: true, outfit: 'robe', tunic: 0xd4a017, trim: 0xfff0b0, sash: 0x7a1f24, about: 'Only the winner of the festival sword contest may wear it.' });

  // headwear: head type, cloth colour
  I('none_head', 'Bare head', 'headwear', 0, { free: true, head: 'none', cloth: 0xffffff, about: 'Wind in your hair.' });
  I('jer_hat1', 'Jerusalem head cloth', 'headwear', 0, { starter: ['origin:jerusalem'], line: 'jerusalem', head: 'headcloth', cloth: 0xece2cc, about: 'White cloth kept close with a cord.' });
  I('jer_hat2', 'Jerusalem gold turban', 'headwear', 90, { line: 'jerusalem', req: { earn: 250 }, head: 'turban', cloth: 0xd9b35c, about: 'Gold cloth wound for festival.' });
  I('dam_hat1', 'Damascus turban', 'headwear', 0, { starter: ['origin:damascus'], line: 'damascus', head: 'turban', cloth: 0x1f5a4a, about: 'Emerald green, wound low.' });
  I('dam_hat2', 'Damascus silk turban', 'headwear', 110, { line: 'damascus', req: { earn: 350 }, head: 'turban', cloth: 0x7a1f24, about: 'Crimson silk with a gold edge.' });
  I('pet_hat1', 'Petra head cloth', 'headwear', 0, { starter: ['origin:petra'], line: 'petra', head: 'headcloth', cloth: 0xb0505a, about: 'Rose cloth of the desert road.' });
  I('pet_hat2', 'Petra felt cap', 'headwear', 85, { line: 'petra', req: { earn: 250 }, head: 'cap', cloth: 0xc9646a, about: 'A warm cap for cold desert nights.' });
  I('bag_hat1', 'Baghdad turban', 'headwear', 0, { starter: ['origin:baghdad'], line: 'baghdad', head: 'turban', cloth: 0x1a2c4a, about: 'Ink blue with a dark cord.' });
  I('bag_hat2', 'Baghdad court turban', 'headwear', 130, { line: 'baghdad', req: { earn: 400 }, head: 'turban', cloth: 0x101018, about: 'Black cloth with gold winding.' });
  I('cai_hat1', 'Cairo felt cap', 'headwear', 0, { starter: ['origin:cairo'], line: 'cairo', head: 'felt', cloth: 0x2a7078, about: 'Tall teal felt of the Nile.' });
  I('cai_hat2', 'Cairo striped turban', 'headwear', 80, { line: 'cairo', req: { earn: 220 }, head: 'turban', cloth: 0xb8862c, about: 'Saffron cloth for the markets.' });
  I('acre_hat1', 'Acre hood', 'headwear', 0, { starter: ['origin:acre'], line: 'acre', head: 'hood', cloth: 0x2f5573, about: 'Blue hood for the sea wind.' });
  I('acre_hat2', 'Acre steel cap', 'headwear', 100, { line: 'acre', req: { jobs: 2 }, head: 'kettle', cloth: 0x8b9096, about: 'A shipman\'s cap of steel.' });
  I('mec_hat1', 'Hejazi head cloth', 'headwear', 0, { starter: ['origin:mecca'], line: 'mecca', head: 'headcloth', cloth: 0xf2ecdc, about: 'White cloth bound with a dark cord against the desert sun.' });
  I('mec_hat2', 'Mecca gold turban', 'headwear', 95, { line: 'mecca', req: { earn: 250 }, head: 'turban', cloth: 0xd9b35c, about: 'Gold cloth wound for the pilgrimage season.' });
  I('nil_hat1', 'Nile striped turban', 'headwear', 0, { starter: ['origin:nile'], line: 'nile', head: 'turban', cloth: 0x2a7078, about: 'Teal cloth wound low, cool on the river.' });
  I('nil_hat2', 'Upper Nile felt cap', 'headwear', 85, { line: 'nile', req: { earn: 230 }, head: 'felt', cloth: 0xc86a2c, about: 'A tall saffron felt cap of the upper Nile towns.' });
  I('gul_hat1', 'Gulf head cloth', 'headwear', 0, { starter: ['origin:gulf'], line: 'gulf', head: 'headcloth', cloth: 0xf4eedc, about: 'White cloth for the salt wind of the gulf.' });
  I('gul_hat2', 'Pearl merchant turban', 'headwear', 110, { line: 'gulf', req: { earn: 280 }, head: 'turban', cloth: 0x1f5f6a, about: 'Deep teal cloth with a dark cord.' });
  I('ana_hat1', 'Anatolian felt cap', 'headwear', 0, { starter: ['origin:anatolia'], line: 'anatolia', head: 'felt', cloth: 0x7a3a24, about: 'A warm rust felt cap of the high plateau.' });
  I('ana_hat2', 'Anatolian wool turban', 'headwear', 100, { line: 'anatolia', req: { earn: 260 }, head: 'turban', cloth: 0x2f5a5a, about: 'Thick teal wool wound against the mountain cold.' });
  I('cyp_hat1', 'Cypriot cap', 'headwear', 0, { starter: ['origin:cyprus'], line: 'cyprus', head: 'cap', cloth: 0x2f6a6a, about: 'A neat teal cap for the island roads.' });
  I('cyp_hat2', 'Cypriot head cloth', 'headwear', 85, { line: 'cyprus', req: { earn: 220 }, head: 'headcloth', cloth: 0x8a3a52, about: 'Wine-red cloth tied for the sea wind.' });
  I('chr_hat1', 'Pilgrim cowl', 'headwear', 0, { starter: ['faith:christian'], line: 'christian', head: 'hood', cloth: 0x7a5a3a, about: 'A soft hood against sun and dust.' });
  I('chr_hat2', 'Pilgrim broad hat', 'headwear', 50, { line: 'christian', req: { earn: 150 }, head: 'felt', cloth: 0x3a2a1a, about: 'Wide felt hat with a scallop pin.' });
  I('mus_hat1', 'White turban', 'headwear', 0, { starter: ['faith:muslim'], line: 'muslim', head: 'turban', cloth: 0xf0e9d8, about: 'White cloth, clean and cool.' });
  I('mus_hat2', 'Green turban', 'headwear', 70, { line: 'muslim', req: { earn: 200 }, head: 'turban', cloth: 0x1f5a46, about: 'Green cloth for the day of gathering.' });
  I('jew_hat1', 'Sabbath cap', 'headwear', 0, { starter: ['faith:jewish'], line: 'jewish', head: 'cap', cloth: 0x2a3a5a, about: 'A blue cap for the day of rest.' });
  I('jew_hat2', 'Prayer shawl hood', 'headwear', 70, { line: 'jewish', req: { earn: 200 }, head: 'hood', cloth: 0xf0e9d8, about: 'White over the head with blue threads.' });
  I('silkveil', 'Silk veil', 'headwear', 50, { req: { earn: 120 }, head: 'veil', cloth: 0x8a2f55, about: 'A light rose veil.' });
  I('desertcloth', 'Desert head cloth', 'headwear', 40, { req: { earn: 100 }, head: 'headcloth', cloth: 0xd8c39a, about: 'Sand-coloured cloth wound against the sun.' });
  I('furcap', 'Noble fur cap', 'headwear', 140, { req: { earn: 400 }, head: 'fur', cloth: 0x3a2414, about: 'Dark fur of the northern traders.' });
  I('fest_hat', 'Festival gold turban', 'headwear', 0, { line: 'festival', req: { title: 'sword' }, exclusive: true, head: 'turban', cloth: 0xd4a017, about: 'Worn only by the Festival Champion.' });

  // dyes: tunic colour
  const dye = (id, name, color, price, x = {}) => I(id, name, 'dye', price, { color, about: 'A new colour for your clothes.', ...x });
  dye('dye_saffron', 'Saffron gold dye', 0xd8921e, 40);
  dye('dye_indigo', 'Indigo blue dye', 0x1f3f75, 45);
  dye('dye_rose', 'Rose of Petra dye', 0xb0505a, 45);
  dye('dye_palm', 'Palm green dye', 0x3f6a46, 40);
  dye('dye_sand', 'Desert sand dye', 0xe6d7b4, 30);
  dye('dye_teal', 'Nile teal dye', 0x2a7078, 50);
  dye('dye_pomegranate', 'Pomegranate dye', 0x9b2c22, 50);
  dye('dye_cedar', 'Cedar brown dye', 0x6a4424, 35);
  dye('dye_ink', 'Night ink dye', 0x232228, 60, { req: { earn: 150 } });
  dye('dye_violet', 'Violet dye', 0x6a2f62, 70, { req: { earn: 200 } });
  dye('dye_pearl', 'Pearl white dye', 0xf0e9d8, 60, { req: { earn: 150 } });
  dye('dye_crimson', 'Royal crimson dye', 0x8a1f24, 90, { req: { earn: 250 } });
  dye('fest_dye', 'Festival gold dye', 0xe0a82c, 0, { line: 'festival', req: { title: 'haggle' }, exclusive: true, about: 'Prize for the master of the haggling game.' });

  // swords: visual style only
  I('sw_chr', 'Plain cross sword', 'sword', 0, { starter: ['faith:christian'], line: 'christian', model: 'straight', about: 'A straight blade with a simple guard.' });
  I('sw_mus', 'Star-guard scimitar', 'sword', 0, { starter: ['faith:muslim'], line: 'muslim', model: 'sabre', about: 'A curved blade with a gold guard.' });
  I('sw_jew', 'Sabbath straight blade', 'sword', 0, { starter: ['faith:jewish'], line: 'jewish', model: 'straight', about: 'A straight, well-balanced blade.' });
  I('sw_jer', 'Jerusalem arming sword', 'sword', 90, { line: 'jerusalem', req: { earn: 200 }, model: 'arming', about: 'Short, quick and gold-guarded.' });
  I('sw_dam', 'Damascus masterwork', 'sword', 180, { line: 'damascus', req: { earn: 400 }, model: 'damascus', about: 'Watered steel with a bright edge.' });
  I('sw_pet', 'Nabataean curved blade', 'sword', 140, { line: 'petra', req: { earn: 300 }, model: 'nomad', about: 'A desert sabre with a carved guard.' });
  I('sw_bag', 'Baghdad great blade', 'sword', 240, { line: 'baghdad', req: { earn: 700 }, model: 'great', about: 'A tall blade for a courtier\'s guard.' });
  I('sw_cai', 'Cairo sabre', 'sword', 110, { line: 'cairo', req: { earn: 250 }, model: 'sabre', about: 'Light curved steel of the Nile.' });
  I('sw_acre', 'Acre broadsword', 'sword', 130, { line: 'acre', req: { earn: 300 }, model: 'broad', about: 'A broad blade of the harbour knights.' });
  I('sw_gold', 'Gilded sabre', 'sword', 200, { req: { earn: 500 }, model: 'sabre', about: 'A sabre with gold-work on guard and pommel.' });
  I('sw_mace', 'Jeweled mace', 'sword', 220, { req: { jobs: 3 }, model: 'mace', about: 'A flanged mace set with coloured stones.' });
  I('sw_axe', "Emir's axe", 'sword', 260, { req: { visit: 'Baghdad' }, model: 'axe', about: 'A bearded axe with a gold collar.' });
  I('sw_great', "Hero's great sword", 'sword', 300, { req: { earn: 1000 }, model: 'great', about: 'A great sword with a decorated crossguard.' });
  I('fest_sword', 'Jewel of the Festival', 'sword', 0, { line: 'festival', req: { title: 'treasure' }, exclusive: true, model: 'damascus', about: 'Found in the festival treasure hunt. Only a few exist.' });

  // saddles: pad and trim colours; gold adds tassels
  I('sad_plain', 'Plain saddle', 'saddle', 0, { free: true, pad: 0x8a2f24, trim: 0x4a3018, about: 'Sturdy leather and a red blanket.' });
  I('sad_crimson', 'Crimson saddle cloth', 'saddle', 50, { req: { earn: 100 }, pad: 0x8a1f24, trim: 0xd9b35c, about: 'Deep red cloth with gold edging.' });
  I('sad_white', 'Pilgrim white saddle', 'saddle', 90, { req: { earn: 150 }, pad: 0xece2cc, trim: 0xc9a45c, about: 'White linen over the saddle.' });
  I('sad_indigo', 'Indigo silk saddle', 'saddle', 170, { req: { earn: 300 }, pad: 0x1f3f75, trim: 0xe6d7b4, about: 'Blue silk that shines in the sun.' });
  I('sad_gold', 'Gold saddle', 'saddle', 300, { req: { earn: 500 }, pad: 0x8a1f24, trim: 0xffd76a, gold: true, about: 'Gold cloth, gold tassels. Nobody will miss you on the road.' });
  I('sad_rose', 'Petra rose saddle', 'saddle', 220, { line: 'petra', pad: 0xb0505a, trim: 0xffd76a, about: 'Rose cloth from the Nabataean road.' });
  I('sad_dam', 'Damascus brocade saddle', 'saddle', 280, { line: 'damascus', req: { earn: 600 }, pad: 0x1f5a4a, trim: 0xffd76a, gold: true, about: 'Green brocade with gold tassels.' });
  I('sad_master', "Caravan master's saddle", 'saddle', 0, { req: { jobs: 4 }, pad: 0xd4a017, trim: 0xfff0b0, gold: true, about: 'Earned by finishing four jobs.' });

  // banners
  I('ban_plain', 'Sand pennant', 'banner', 0, { free: true, color: 0xd8c39a, trim: 0xc9a45c, emblem: 'plain', about: 'A plain cloth to show which way the wind blows.' });
  I('ban_jer', 'Banner of Jerusalem', 'banner', 0, { starter: ['origin:jerusalem'], line: 'jerusalem', color: 0xf0e9d8, trim: 0xd9b35c, emblem: 'jerusalem', about: 'White and gold of the holy city.' });
  I('ban_dam', 'Banner of Damascus', 'banner', 0, { starter: ['origin:damascus'], line: 'damascus', color: 0x1f5a4a, trim: 0xd9b35c, emblem: 'star', about: 'Emerald green and gold.' });
  I('ban_pet', 'Banner of Petra', 'banner', 0, { starter: ['origin:petra'], line: 'petra', color: 0xb0505a, trim: 0xffd76a, emblem: 'rings', about: 'Rose red with rings of gold.' });
  I('ban_bag', 'Banner of Baghdad', 'banner', 0, { starter: ['origin:baghdad'], line: 'baghdad', color: 0x1a2c4a, trim: 0xffd76a, emblem: 'star', about: 'Ink blue and gold of the round city.' });
  I('ban_cai', 'Banner of Cairo', 'banner', 0, { starter: ['origin:cairo'], line: 'cairo', color: 0x2a7078, trim: 0xe6d7b4, emblem: 'stripes', about: 'Teal and white of the Nile.' });
  I('ban_acre', 'Banner of Acre', 'banner', 0, { starter: ['origin:acre'], line: 'acre', color: 0x2f5573, trim: 0xe6ddc6, emblem: 'cross', about: 'Sea blue and white.' });
  I('ban_chr', 'Pilgrim banner', 'banner', 0, { starter: ['faith:christian'], line: 'christian', color: 0xf0e9d8, trim: 0x8a2f24, emblem: 'cross', about: 'A white pilgrim banner with a red cross.' });
  I('ban_mus', 'Green star banner', 'banner', 0, { starter: ['faith:muslim'], line: 'muslim', color: 0x1f5a46, trim: 0xffd76a, emblem: 'star', about: 'Green cloth with a gold star.' });
  I('ban_jew', 'Menorah banner', 'banner', 0, { starter: ['faith:jewish'], line: 'jewish', color: 0x1f3f75, trim: 0xe6ddc6, emblem: 'menorah', about: 'Blue and white with a golden menorah.' });
  I('ban_gold', 'Golden caravan banner', 'banner', 120, { req: { earn: 250 }, color: 0xd4a017, trim: 0x7a1f24, emblem: 'stripes', about: 'Gold cloth for a growing caravan.' });
  I('ban_royal', 'Royal purple banner', 'banner', 200, { req: { earn: 500 }, color: 0x4a1f5a, trim: 0xffd76a, emblem: 'rings', about: 'Purple and gold, fit for a court.' });
  I('ban_master', "Caravan master's banner", 'banner', 0, { req: { jobs: 5 }, color: 0x7a1f24, trim: 0xffd76a, emblem: 'stripes', about: 'Earned by finishing five jobs.' });

  // caravan paint: second colour on banner fly, saddle edge and sash
  I('paint_none', 'Natural leather', 'paint', 0, { free: true, color: 0x6a4424, about: 'Unpainted leather and wood.' });
  I('paint_saffron', 'Saffron caravan paint', 'paint', 60, { color: 0xd8921e, about: 'Bright yellow paint for your gear.' });
  I('paint_indigo', 'Indigo caravan paint', 'paint', 80, { color: 0x1f3f75, about: 'Deep blue paint from the Jordan valley.' });
  I('paint_rose', 'Rose caravan paint', 'paint', 80, { color: 0xb0505a, about: 'Rose-red paint of the desert road.' });
  I('paint_emerald', 'Emerald caravan paint', 'paint', 100, { color: 0x2f6a46, about: 'Green paint for a lucky caravan.' });
  I('paint_white', 'Whitewash paint', 'paint', 70, { color: 0xece2cc, about: 'Clean pale paint that shows the dust.' });
  I('paint_midnight', 'Midnight & gold paint', 'paint', 200, { req: { earn: 450 }, color: 0x1c1a28, trim: 0xffd76a, about: 'Dark paint with gold flecks.' });
  I('paint_fest', 'Festival paint', 'paint', 0, { line: 'festival', req: { title: 'race' }, exclusive: true, color: 0xd4a017, trim: 0xfff0b0, about: 'Prize for the winner of the festival camel race.' });

  // show-off items
  const S = (id, name, price, x) => I(id, name, 'status', price, x);
  S('st_guard', 'Caravan guard', 160, { grant: 'guard1', about: 'A hired guard in your colours walks with you and shows your wealth.' });
  S('st_guard2', 'Veteran guard', 300, { grant: 'guard2', req: { jobs: 2 }, about: 'A second, seasoned guard joins your caravan.' });
  S('st_house_jer', 'Fine house in Jerusalem', 750, { grant: 'house:Jerusalem', req: { earn: 600 }, about: 'A fine stone house in the holy city. Rest there to heal.' });
  S('st_house_dam', 'Fine house in Damascus', 1100, { grant: 'house:Damascus', req: { earn: 1000 }, about: 'A fine courtyard house in Damascus. Rest there to heal.' });
  S('st_house_bag', 'Fine house in Baghdad', 1400, { grant: 'house:Baghdad', req: { visit: 'Baghdad' }, about: 'A fine house in the round city. Rest there to heal.' });
  S('st_house_cai', 'Fine house in Cairo', 1100, { grant: 'house:Cairo', req: { visit: 'Cairo' }, about: 'A fine house by the Nile. Rest there to heal.' });
  S('rare_porcelain', 'Chinese porcelain', 0, { rare: 'porcelain', from: 'Baghdad', gather: 'Buy in Baghdad and keep it', about: 'A blue-and-white vase carried from the far east. A rare good that shows your reach.' });
  S('rare_amber', 'Baltic amber', 0, { rare: 'amber', from: 'Alexandria', gather: 'Buy in Alexandria and keep it', about: 'Warm golden amber from the northern seas, sold in Alexandria.' });
  S('rare_musk', 'Arabian musk', 0, { rare: 'musk', from: 'Petra', gather: 'Buy in Petra and keep it', about: 'A tiny flask of musk worth a camel. A rare good of the caravan roads.' });

  const cos = () => { const s = Quests.store; const c = s.cos ||= {}; c.owned ||= []; c.equip ||= {}; c.outfits ||= []; c.titles ||= {}; c.rare ||= []; c.houses ||= []; c.title ||= ''; c.stash ||= {}; c.guards ||= 0; return c; };
  const stats = () => { const s = Quests.store.stats ||= {}; if (s.earned == null) s.earned = Quests.state.silver || 0; s.jobsDone ||= 0; s.visited ||= []; s.bought ||= 0; s.sold ||= 0; s.soldValue ||= 0; s.races ||= {}; return s; };
  const owns = it => it.free || cos().owned.includes(it.id) || (it.starter || []).some(s => s === 'origin:' + choice.origin || s === 'faith:' + choice.faith) || (it.rare && cos().rare.includes(it.rare));
  const match = (req, it) => {
    if (!req) return true;
    if (req.earn != null && stats().earned < req.earn) return false;
    if (req.jobs != null && stats().jobsDone < req.jobs) return false;
    if (req.visit != null && !stats().visited.includes(req.visit)) return false;
    if (req.title != null && !cos().titles[req.title]) return false;
    return true;
  };
  const unlocked = it => it.rare ? cos().rare.includes(it.rare) : match(it.req, it);
  function unlockText(it) {
    if (it.rare) return 'Win it at the festival auction';
    const r = it.req;
    if (!r) return 'For sale';
    if (r.earn != null) return `Earn ${r.earn} coins`;
    if (r.jobs != null) return `Finish ${r.jobs} job${r.jobs > 1 ? 's' : ''}`;
    if (r.visit != null) return `Visit ${r.visit}`;
    if (r.title === 'sword') return 'Win the festival sword contest';
    if (r.title === 'race') return 'Win the festival camel race';
    if (r.title === 'haggle') return 'Win the festival haggling game';
    if (r.title === 'treasure') return 'Find the festival treasure';
    return 'Locked';
  }
  function lineOf(it) { return it.line ? LINES[it.line] : ''; }

  /* ---------- what a look becomes ---------- */
  const apply = (look, it) => {
    if (!it) return look;
    if (it.cat === 'clothes') { look.outfit = it.outfit || 'robe'; look.tunic = it.tunic; if (it.trim != null) look.trim = it.trim; if (it.sash != null) look.sash = it.sash; if (it.trousers != null) look.trousers = it.trousers; }
    else if (it.cat === 'dye') look.tunic = it.color;
    else if (it.cat === 'headwear') { look.head = it.head; look.cloth = it.cloth; }
    else if (it.cat === 'sword') { look.sword = it.model; look.weapon = it.model; }
    else if (it.cat === 'saddle') { look.saddle = it.pad; look.saddleTrim = it.trim; look.saddleGold = !!it.gold; }
    else if (it.cat === 'banner') { look.banner = it.color; look.bannerTrim = it.trim; look.bannerEmblem = it.emblem; }
    else if (it.cat === 'paint') { look.paint = it.color; if (it.trim != null) look.paintTrim = it.trim; }
    return look;
  };
  function dress(look, equip = cos().equip, trial = null) {
    const eq = { ...equip };
    if (trial && trial.cat !== 'status') eq[trial.cat] = trial.id;
    for (const cat of ['clothes', 'headwear', 'dye', 'sword', 'saddle', 'paint']) {
      const it = BY[eq[cat]];
      if (it && (owns(it) || (trial && trial.id === it.id))) apply(look, it);
    }
    // show-off things the player owns
    let guards = (cos().owned.includes('st_guard') ? 1 : 0) + (cos().owned.includes('st_guard2') ? 1 : 0);
    if (trial && trial.grant === 'guard1') guards = Math.max(guards, 1);
    if (trial && trial.grant === 'guard2') guards = Math.max(guards, 2);
    look.guards = Math.min(2, guards);
    return look;
  }
  const rawLook = (eq, trial) => {
    const base = typeof heroRaw === 'function' ? heroRaw() : heroLook();
    return dress(base, eq, trial);
  };

  /* ---------- small pictures for the shop tiles: 3D renders from icons/ ---------- */
  const THUMB = { clothes: 'clothes', headwear: 'ui-turban', dye: 'ui-dye', sword: 'sword', saddle: 'ui-saddle', banner: 'ui-banner', paint: 'ui-paint', status: 'ui-status' };
  function thumb(it) { return `icons/${THUMB[it.cat] || 'star'}.png`; }

  /* ---------- the wardrobe screen ---------- */
  let isOpen = false, tab = 'collection', trialId = null, compare = true, spin = 0.35, spinning = false, outSlot = 0;
  let previewNow = null, previewNew = null, madeFor = '', openTab = '';
  const panelEl = () => document.getElementById('cosmetic');
  const cur = () => BY[trialId] || null;

  function spawnPreviews() {
    if (previewNow) removeFighter(previewNow.model);
    if (previewNew) removeFighter(previewNew.model);
    previewNow = newFighter(rawLook(cos().equip, null), 100, STAGE.x, STAGE.z);
    const trial = cur();
    const showNew = !!trial && trial.cat !== 'status';
    previewNew = showNew ? newFighter(rawLook(cos().equip, trial), 100, STAGE.x, STAGE.z) : null;
    madeFor = JSON.stringify([cos().equip, trialId, compare, cos().owned, choice.tunic, choice.head, choice.weapon]);
  }
  function livePreview() {
    if (!isOpen) return;
    const key = JSON.stringify([cos().equip, trialId, compare, cos().owned, choice.tunic, choice.head, choice.weapon]);
    if (key !== madeFor) spawnPreviews();
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    panelEl().classList.remove('on');
    document.body.classList.remove('cosmetic-open');
    if (previewNow) { removeFighter(previewNow.model); previewNow = null; }
    if (previewNew) { removeFighter(previewNew.model); previewNew = null; }
    madeFor = '';
    if (typeof fill !== 'undefined') fill.visible = false;
    camera.clearViewOffset();
    running = true;
    Sound.close?.();
  }
  function open(startTab) {
    if (creating || isOpen) return;
    if (Quests.talking) Quests.close();
    if (typeof mapOpen !== 'undefined' && mapOpen) mapOpen = 0;
    isOpen = true; tab = startTab || tab || 'collection'; trialId = null;
    running = false;
    for (const k in keys) keys[k] = false;
    if (typeof fill !== 'undefined') fill.visible = true;
    document.body.classList.add('cosmetic-open');
    panelEl().classList.add('on');
    spawnPreviews();
    draw();
    Sound.open?.();
  }
  function frame(dt) {
    if (!previewNow) return;
    if (spinning) spin += dt * 0.6;
    const trial = cur(), showNew = !!previewNew && compare;
    // the camera looks along x, so put the two looks side by side along z
    const a = showNew ? STAGE.z - 0.78 : STAGE.z, b = STAGE.z + 0.78;
    previewNow.model.root.position.x = STAGE.x;
    previewNow.model.root.position.z = a;
    previewNow.model.root.rotation.y = -Math.PI / 2 + spin;
    applyPose(previewNow, dt);
    if (previewNew) {
      previewNew.model.root.visible = showNew;
      previewNew.model.root.position.x = STAGE.x;
      previewNew.model.root.position.z = b;
      previewNew.model.root.rotation.y = -Math.PI / 2 + spin;
      if (showNew) applyPose(previewNew, dt);
    }
    const w = innerWidth, h = innerHeight, r = panelEl().getBoundingClientRect();
    if (w > h) camera.setViewOffset(w, h, r.width / 2, 0, w, h);   // shift the scene left, clear of the panel on the right
    else camera.setViewOffset(w, h, 0, r.height / 2, w, h);
    const far = w > h ? (showNew ? 5.5 : 3.8) : (showNew ? 5.6 : 4.0) * Math.max(1, h / Math.max(1, h - r.height) * 0.62);
    camera.position.set(STAGE.x - far, 1.85, STAGE.z);
    camera.lookAt(STAGE.x, 1.05, STAGE.z);
    followSun(STAGE);
    const labels = document.getElementById('cosLabels');
    if (labels) {
      labels.classList.toggle('on', showNew);
      if (showNew && trial) { document.getElementById('cosLblOld').textContent = 'Now'; document.getElementById('cosLblNew').textContent = trial.name; }
    }
    void trial;
  }

  function buyOrEquip(it) {
    if (!it) return;
    const c = cos(), st = stats();
    if (it.cat !== 'status') {
      if (owns(it)) { c.equip[it.cat] = it.id; Quests.save(); Sound.rustle?.(); floatText?.(`${it.name} equipped`, '#f4e8cc'); livePreview(); if (typeof redress === 'function') redress(); draw(); return; }
      if (!unlocked(it)) return say(`Locked: ${unlockText(it)}`, 1.8);
      if (it.price > 0 && Quests.state.silver < it.price) return say(`You need ${it.price} silver`, 1.4);
      if (it.price > 0) { Quests.spend(it.price); Sound.buy?.(); } else Sound.accept?.();
      c.owned.push(it.id); c.equip[it.cat] = it.id; Quests.save();
      floatText?.(`${it.name}  -${it.price} silver`, '#ffd76a'); burst?.(player.model.root.position.clone().setY(player.model.root.position.y + 1.2), 0xffd76a, 10);
      livePreview(); if (typeof redress === 'function') redress(); draw(); return;
    }
    // show-off items
    if (it.rare) { say(`${it.name}: ${it.gather}`, 2.2); return; }
    if (c.owned.includes(it.id)) { say(`You already own ${it.name}`, 1.4); return; }
    if (!unlocked(it)) return say(`Locked: ${unlockText(it)}`, 1.8);
    if (it.price > 0 && Quests.state.silver < it.price) return say(`You need ${it.price} silver`, 1.4);
    if (it.price > 0) { Quests.spend(it.price); Sound.buy?.(); } else Sound.accept?.();
    c.owned.push(it.id); Quests.save();
    if (it.grant) {
      if (it.grant.startsWith('guard')) c.guards = Math.min(2, (c.grants || 0) + 1);
      if (it.grant.startsWith('house:')) { const city = it.grant.slice(6); if (!c.houses.includes(city)) { c.houses.push(city); buildHouse(city); } }
    }
    floatText?.(`${it.name} is yours!`, '#ffd76a');
    burst?.(player.model.root.position.clone().setY(player.model.root.position.y + 1.2), 0xffd76a, 14);
    say(`${it.name}: yours!`, 2);
    if (typeof redress === 'function') redress();
    draw();
  }

  function saveOutfit(i) {
    const c = cos();
    c.outfits[i] = { equip: { ...c.equip }, name: `Outfit ${i + 1}` };
    Quests.save();
    floatText?.(`Outfit ${i + 1} saved`, '#f4e8cc');
    draw();
  }
  function wearOutfit(i) {
    const c = cos(), o = c.outfits[i];
    if (!o) return saveOutfit(i);
    const eq = {};
    for (const [cat, id] of Object.entries(o.equip)) if (BY[id] && owns(BY[id])) eq[cat] = id;
    c.equip = eq; outSlot = i; Quests.save();
    trialId = null; livePreview(); if (typeof redress === 'function') redress();
    Sound.rustle?.(); floatText?.(`Outfit ${i + 1} on`, '#f4e8cc');
    draw();
  }

  function el(tag, cls, text, parent) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    parent?.append(n);
    return n;
  }
  function draw() {
    const panel = panelEl(); if (!panel || !isOpen) return;
    document.getElementById('cosPurse').textContent = `${Quests.state.silver} silver`;
    const tabs = document.getElementById('cosTabs');
    tabs.replaceChildren();
    for (const [key, label] of [['collection', 'All / Collection'], ...Object.entries(CATS)]) {
      const b = el('button', tab === key ? 'on' : '', label, tabs);
      b.type = 'button'; b.dataset.tab = key;
      b.onclick = () => { tab = key; trialId = null; draw(); };
    }
    const grid = document.getElementById('cosGrid');
    grid.replaceChildren();
    const list = (tab === 'collection' ? LIST.filter(it => it.cat !== 'banner') : LIST.filter(it => it.cat === tab));
    let lastCat = '';
    for (const it of list) {
      if (tab === 'collection' && it.cat !== lastCat) { lastCat = it.cat; el('h4', 'cosGroup', CATS[it.cat], grid); }
      const own = owns(it), lock = !unlocked(it), on = cos().equip[it.cat] === it.id, tr = trialId === it.id;
      const b = el('button', `cosTile${lock ? ' locked' : ''}${own ? ' owned' : ''}${on ? ' on' : ''}${tr ? ' trial' : ''}`, '', grid);
      b.type = 'button'; b.dataset.id = it.id; b.title = `${it.name}${lock ? ' — ' + unlockText(it) : ''}`;
      const img = el('img', '', '', b); img.src = thumb(it); img.alt = '';
      el('b', '', it.name, b);
      el('span', 'cosState', lock ? unlockText(it) : own ? (on ? 'Worn' : 'Owned') : it.price > 0 ? `${it.price} silver` : 'Free', b);
      if (it.line) el('em', 'cosLine', LINES[it.line] || '', b);
      b.onclick = () => {
        trialId = it.id;
        const def = it.cat !== 'status' && lock ? null : null;
        void def;
        // show the item on the character straight away, even when it is still locked
        livePreview(); draw();
        if (it.cat === 'status' && !lock && !own) { /* detail button buys */ }
      };
    }
    // detail card
    const d = document.getElementById('cosDetail');
    d.replaceChildren();
    const it = cur();
    if (!it) {
      const hint = el('p', 'cosHint', 'Pick an item to try it on. Drag the scene or press Turn to see every side. Your origin and faith set your first clothes; earn, travel and finish jobs to unlock more.', d);
      void hint;
    } else {
      const own = owns(it), lock = !unlocked(it), on = it.cat !== 'status' && cos().equip[it.cat] === it.id;
      const head = el('div', 'cosItemHead', '', d);
      const im = el('img', '', '', head); im.src = thumb(it); im.alt = '';
      const txt = el('div', '', '', head);
      el('b', '', it.name, txt);
      const meta = el('span', 'cosMeta', `${CATS[it.cat]}${it.line ? ' · ' + LINES[it.line] : ''}${it.rare ? ' · from ' + it.from : ''}`, txt);
      void meta;
      el('p', 'cosAbout', it.about || '', d);
      const status = el('div', 'cosStatus', '', d);
      if (it.rare && own) el('span', 'cosOwned', 'In your collection', status);
      else if (lock) el('span', 'cosLocked', `Locked — ${unlockText(it)}`, status);
      else if (own) el('span', 'cosOwned', on ? 'Worn now' : it.cat === 'status' ? 'Owned' : 'Owned', status);
      else el('span', 'cosPrice', `${it.price > 0 ? it.price + ' silver' : 'Free'}`, status);
      const actRow = el('div', 'cosActions', '', d);
      if (it.rare) {
        if (own) el('span', 'cosHint', 'A rare good you carried from ' + it.from + '.', actRow);
      } else {
        const b = el('button', 'cosAct', '', actRow);
        b.type = 'button';
        let label = it.cat === 'status' ? (own ? 'Owned' : lock ? 'Locked' : `Buy for ${it.price}`) : lock ? 'Locked' : own ? (on ? 'Worn' : 'Equip') : (it.price > 0 ? `Buy ${it.price} & equip` : 'Take');
        b.textContent = label;
        if (own && (it.cat === 'status' || on) || lock || (it.price > 0 && Quests.state.silver < it.price && !own)) b.disabled = true;
        b.onclick = () => buyOrEquip(it);
      }
    }
    // outfits
    const out = document.getElementById('cosOutfits');
    out.replaceChildren();
    el('span', 'cosOutLabel', 'Outfits', out);
    for (let i = 0; i < 3; i++) {
      const saved = cos().outfits[i];
      const b = el('button', saved ? '' : 'empty', saved ? `Wear ${i + 1}` : `Save ${i + 1}`, out);
      b.type = 'button'; b.title = saved ? 'Click to wear this outfit' : 'Click to save what you wear now';
      b.onclick = () => (saved ? wearOutfit(i) : saveOutfit(i));
      const s = el('button', 'mini', 'Set', out); s.type = 'button'; s.title = `Save your current look to outfit ${i + 1}`;
      s.onclick = () => saveOutfit(i);
    }
    const reset = el('button', 'mini', 'Natural look', out); reset.type = 'button';
    reset.onclick = () => { cos().equip = {}; trialId = null; Quests.save(); livePreview(); if (typeof redress === 'function') redress(); draw(); };
    document.getElementById('cosCompare').setAttribute('aria-pressed', String(compare));
    document.getElementById('cosSpin').setAttribute('aria-pressed', String(spinning));
  }

  /* ---------- prices and value ---------- */
  const priceOf = it => it.price || 0;
  function outfitValue() {
    const c = cos(); let n = 0;
    for (const it of LIST) if (c.owned.includes(it.id)) n += Math.round(priceOf(it) * 0.6);
    return n;
  }
  function title() { return cos().title || ''; }
  function setTitle(t, words) { const c = cos(); c.title = t; Quests.save(); say(words, 3); }
  function award(id, note) {
    const c = cos(), it = BY[id];
    if (!it) return;
    if (!c.owned.includes(id)) c.owned.push(id);
    if (it.cat !== 'status' && !c.equip[it.cat]) c.equip[it.cat] = id;
    Quests.save(); if (typeof redress === 'function') redress();
    floatText?.(`${it.name} unlocked!`, '#ffd76a');
    if (note) say(note, 2.6);
    if (isOpen) draw();
  }
  function startKit(force = false) {
    const c = cos();
    // origin & faith starting clothes, headwear and sword styles are owned from the start
    for (const it of LIST) if ((it.starter || []).some(s => s === 'origin:' + choice.origin || s === 'faith:' + choice.faith) && !c.owned.includes(it.id)) c.owned.push(it.id);
    // put on the origin clothes and headwear if nothing is worn yet (or when choosing a new origin)
    const pick = (cat, line) => LIST.find(it => it.cat === cat && it.line === line && (it.starter || []).some(s => s === 'origin:' + choice.origin || s === 'faith:' + choice.faith))?.id
      || LIST.find(it => it.cat === cat && (it.line === line || it.line === choice.faith) && it.price === 0)?.id;
    if (force) c.equip = {};
    if (!c.equip.clothes) c.equip.clothes = pick('clothes', choice.origin) || (choice.faith && pick('clothes', choice.faith)) || undefined;
    if (!c.equip.headwear) c.equip.headwear = pick('headwear', choice.origin) || (choice.faith && pick('headwear', choice.faith)) || undefined;
    if (!c.equip.sword) c.equip.sword = (choice.faith && pick('sword', choice.faith)) || undefined;
    delete c.equip.banner;
    for (const k of Object.keys(c.equip)) if (!c.equip[k]) delete c.equip[k];
    // origins always own their own line starters even if the chosen faith swaps the worn clothes
    for (const it of LIST) if ((it.starter || []).some(s => s === 'origin:' + choice.origin) && !c.owned.includes(it.id)) c.owned.push(it.id);
    for (const it of LIST) if ((it.starter || []).some(s => s === 'faith:' + choice.faith) && !c.owned.includes(it.id)) c.owned.push(it.id);
    // every new traveller starts with a riding camel and one pack camel, so trade and cargo jobs work from the first minute
    const MOUNTS = ['horse', 'camel', 'courser', 'dromedary', 'stallion', 'whitecamel'];
    if (typeof Gear !== 'undefined' && !MOUNTS.some(k => Quests.owns(k))) {
      Quests.give('camel');
      Gear.wear('mount', 'camel');
    }
    if (typeof Trade !== 'undefined' && Trade.ensureStarter) Trade.ensureStarter();
    Quests.save();
  }

  /* ---------- the world: guards, fine houses, visits, rare goods ---------- */
  const guards = []; let guardBuiltFor = -1;
  const houses = new Map(), houseSpots = [];
  const HOUSE_TOWNS = { Jerusalem: null, Damascus: null, Baghdad: null, Cairo: null };
  function findClear(cx, cz, r, pad = 2) {
    for (let ring = 1; ring <= 5; ring++) for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + ring * 0.4, d = Math.min(r * 0.72, 12 + ring * 8);
      const x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d;
      if (Terrain.wet(x, z)) continue;
      if (!insideSolid(new THREE.Vector3(x, height(x, z) + 0.7, z), pad)) return [x, z];
    }
    return null;
  }
  function buildHouse(city) {
    if (houses.has(city)) return;
    const spot = HOUSE_TOWNS[city] || (Trade.spots.find(s => s.town === city) || { x: 0, z: 0 });
    const at = findClear(spot.x, spot.z, 30, 2.4) || [spot.x + 5, spot.z + 5];
    const [x, z] = at, y = height(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z);
    const blue = 0x1d3f5e, plaster = 0xe2d2b0, wood = { map: 'wood' };
    mesh(box(6.2, 3.4, 5), plaster, g, 0, 1.7, 0, { map: 'stone' });
    mesh(box(6.5, 0.4, 5.3), 0xc9b48a, g, 0, 3.5, 0);
    mesh(box(2.0, 2.5, 0.3), 0x5a3a1c, g, 0, 1.25, 2.55, wood);
    mesh(new THREE.SphereGeometry(1.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xd9b35c, g, 0, 3.7, 0);
    for (const s of [-1, 1]) {
      mesh(cyl(0.1, 0.12, 3.2, 8), 0xd9b35c, g, s * 2.5, 1.6, 2.6, STEEL);
      mesh(ball(0.24, 12), 0xffb347, g, s * 2.5, 3.3, 2.6, { glow: 0xff9a30 });
    }
    // your banner flies on the roof
    const ban = new THREE.Group(); ban.position.set(2.7, 3.75, -1.2); g.add(ban);
    mesh(cyl(0.05, 0.06, 3.6, 6), 0x5a3a1c, ban, 0, 1.8, 0, wood);
    const it = BY[cos().equip.banner], col = it ? it.color : 0xd8c39a, trim = it ? it.trim : 0xd9b35c;
    mesh(box(0.04, 0.24, 1.7), trim, ban, 0.04, 3.25, 0.85, { map: 'cloth' });
    mesh(box(0.05, 1.5, 1.55), col, ban, 0.04, 2.55, 0.8, { map: 'cloth' });
    mesh(box(0.06, 0.35, 1.55), trim, ban, 0.04, 2.05, 0.8, { map: 'cloth' });
    scene.add(g);
    solid(x, z, 3.4, 2.8, y + 3.4);
    const entry = { city, g, x, z, r: 4.2 };
    houses.set(city, entry);
    if (!houseSpots.length || !houseSpots.some(h => h.city === city)) houseSpots.push(entry);
    void blue;
  }
  spotSources.push(() => houses.size || cos().houses.length ? [...houses.values()].filter(h => Math.hypot(h.x - player.model.root.position.x, h.z - player.model.root.position.z) < 9).map(h => ({
    x: h.x, z: h.z + 3.2, r: 3.2, label: `F: your fine house in ${h.city}`, act: () => Quests.show(`Your fine house in ${h.city}`,
      'A fine stone house with a dome, a lantern at the door and your banner on the roof. People stop to look.', [['Rest and heal', () => { player.hp = player.maxHp; player.stam = 100; say('You rest in your fine house', 2); Sound.accept?.(); }], ['Close']], 'house') })) : []);

  function ensureGuards(want) {
    want = Math.min(2, want || 0);
    while (guards.length > want) { removeFighter(guards.pop().model); }
    while (guards.length < want) {
      const i = guards.length;
      const look = Shop.dress({ woman: false, skin: SKINS[2], beard: HAIRS[1], beardStyle: 'full', head: i ? 'turbanhelm' : 'turban', cloth: 0x1f3f75, outfit: 'lamellar', tunic: 0x2a3a55,
        armor: 0x8b9096, trousers: 0x3a2a1e, trim: 0xd9b35c, sash: 0x1a1a20, cape: null, shieldShape: 'round', shield: 0x1f3f75, shieldSize: 0.26, emblem: 'plain', sword: 'straight', mask: false });
      const model = makeFighter(look);
      const p = player.model.root.position;
      model.root.position.set(p.x + (i ? 1 : -1), height(p.x, p.z), p.z + 2);
      guards.push({ model, step: 0 });
    }
  }
  function updateGuards(dt) {
    const p = player.model.root.position, ry = player.model.root.rotation.y;
    const want = (lookGuards());
    if (guardBuiltFor !== want) { guardBuiltFor = want; ensureGuards(want); }
    guards.forEach((g, i) => {
      const tx = p.x - Math.sin(ry) * (2.1 + i * 0.6) + Math.cos(ry) * (i ? 1.3 : -1.3);
      const tz = p.z - Math.cos(ry) * (2.1 + i * 0.6) - Math.sin(ry) * (i ? 1.3 : -1.3);
      const at = g.model.root.position, dx = tx - at.x, dz = tz - at.z, d = Math.hypot(dx, dz);
      let moving = 0;
      if (d > 1.4) {
        const step = Math.min(d, Math.min(14, 3.5 + d * 2) * dt);
        at.x += dx / d * step; at.z += dz / d * step; moving = 1;
        const face = Math.atan2(dx, dz), turn = face - g.model.root.rotation.y;
        g.model.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, 8 * dt);
      }
      at.y = height(at.x, at.z);
      g.step += dt * (moving ? 9 : 2);
      const parts = g.model.root.userData; // animate if helpers are present
      if (parts && parts.legs) parts.legs.forEach((leg, k) => { leg.rotation.x = Math.sin(g.step + k * Math.PI) * 0.5 * moving; });
      g.model.root.position.y += Math.abs(Math.sin(g.step)) * 0.02 * moving;
      // keep out of walls if far behind
      if (d > 45) { at.set(p.x + (i ? 1.2 : -1.2), height(p.x, p.z), p.z + 2); }
    });
  }
  const dressCache = new Map();
  function dressMount(mountObj, look) {
    if (!mountObj || !mountObj.root) return;
    const ud = mountObj.root.userData;
    if (ud._dress === JSON.stringify([look.saddle, look.saddleTrim, look.saddleGold, look.paint])) return;
    ud._dress = JSON.stringify([look.saddle, look.saddleTrim, look.saddleGold, look.paint]);
    // colour the saddle blanket and caparison in your saddle and caravan paint colours
    if (!ud.saddlePad) {
      const parent = mountObj.camel ? mountObj.root : (mountObj.frame || mountObj.body);
      const pad = mesh(box(0.98, 0.14, 1.16), 0x8a2f24, parent, 0, mountObj.camel ? 1.5 : 1.17, 0, { map: 'cloth' });
      ud.saddlePad = pad;
      const gold = mesh(new THREE.TorusGeometry(0.38, 0.026, 8, 24).rotateX(Math.PI / 2), 0xffd76a, pad, 0, 0.085, 0, STEEL);
      gold.visible = false;
      ud.saddleGold = gold;
    }
    if (ud.saddlePad?.material) {
      ud.saddlePad.material = mat(look.saddle ?? 0x8a2f24, { map: 'cloth' });
      if (ud.saddleGold) ud.saddleGold.visible = !!look.saddleGold;
    }
    if (mountObj.rugCloth?.material) mountObj.rugCloth.material = mat(look.saddle ?? 0x8a2f24, { side: THREE.DoubleSide });
    const p = ud.saddlePad;
    if (p && look.paint != null) {
      if (!ud.paintStripe) {
        const st = mesh(box(1.02, 0.04, 0.28), look.paint, p, 0, 0.09, -0.36, { map: 'cloth' });
        ud.paintStripe = st;
        const edge = mesh(box(1.02, 0.04, 0.1), look.paint, p, 0, 0.09, 0.4, { map: 'cloth' });
        ud.paintEdge = edge;
      }
      if (ud.paintStripe.material) ud.paintStripe.material = mat(look.paint, { map: 'cloth' });
      if (ud.paintEdge) ud.paintEdge.material = mat(look.paint, { map: 'cloth' });
    }
  }
  function lookGuards() { return (cos().owned.includes('st_guard') ? 1 : 0) + (cos().owned.includes('st_guard2') ? 1 : 0); }
  function update(dt) {
    if (creating || isOpen) return;
    // keep the guards walking with you
    updateGuards(dt);
    // dress your own mount
    if (typeof Shop !== 'undefined' && Shop.horse?.root) dressMount(Shop.horse, heroLook());
    // visited towns
    const p = player.model.root.position, st = stats();
    for (const t of TOWNS) {
      if (t.small || !t.name || t.r < 20) continue;
      if (!st.visited.includes(t.name) && Math.hypot(p.x - t.x, p.z - t.z) < t.r + 15) {
        st.visited.push(t.name); Quests.save();
        const prize = LIST.find(it => it.req?.visit === t.name && !unlocked(it) === false);
        if (prize) void prize;
        floatText?.(`Visited ${t.name}`, '#ffe2a0');
        if (t.name === 'Baghdad' || t.name === 'Petra' || t.name === 'Damascus') Sound.accept?.();
      }
    }
    // rare goods carried in your train become part of your collection
    if (typeof Trade !== 'undefined' && Trade.cargo) {
      const cargo = Trade.cargo();
      for (const it of LIST) if (it.rare && cargo[it.rare]?.n > 0 && !cos().rare.includes(it.rare)) {
        cos().rare.push(it.rare); Quests.save(); floatText?.(`${it.name} in your train`, '#ffd76a');
      }
    }
    // houses bought while away are built when loaded
    for (const city of cos().houses) buildHouse(city);
  }
  function drawWorld() {
    for (const h of houses.values()) h.g.visible = Math.hypot(h.x - player.model.root.position.x, h.z - player.model.root.position.z) < 150;
  }

  addEventListener('game-loaded', () => {
    // build the fine houses already owned
    for (const city of cos().houses) buildHouse(city);
    for (const [id, handler] of [['cosClose', () => close()], ['cosCompare', () => { compare = !compare; trialId = trialId || null; livePreview(); draw(); }],
      ['cosSpin', () => { spinning = !spinning; draw(); }]]) {
      const n = document.getElementById(id); if (n) n.onclick = handler;
    }
    let turnHold = null;
    const turnBtn = document.getElementById('cosTurn');
    if (turnBtn) turnBtn.onclick = () => { spin += Math.PI / 4; };
    // drag the preview to turn the character
    const cv = renderer.domElement;
    let drag = null;
    addEventListener('pointerdown', e => { if (isOpen && e.target === cv) { drag = { x: e.clientX, moved: 0 }; } }, true);
    addEventListener('pointermove', e => { if (isOpen && drag) { spin += (e.clientX - drag.x) * 0.012; drag.x = e.clientX; } }, true);
    addEventListener('pointerup', () => { drag = null; }, true);
    // while the wardrobe is open, keys go to it alone (so H, F, Z and the rest do not fire behind it)
    addEventListener('keydown', e => {
      if (!isOpen) return;
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (e.code === 'KeyB' && e.target.tagName !== 'INPUT') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (e.target.tagName === 'INPUT') return;
      e.stopImmediatePropagation();
    }, true);
    // keyboard: B opens, Esc closes
    addEventListener('keydown', e => {
      if (creating || e.target.tagName === 'INPUT') return;
      if (e.code === 'KeyB' && !e.repeat && running && !Quests.talking) { e.preventDefault(); open(); }
      else if (e.code === 'Escape' && isOpen) { e.preventDefault(); close(); }
    });
    const btn = document.getElementById('wardrobeOpen');
    if (btn) btn.onclick = () => { btn.blur(); if (running && !Quests.talking) open(); };
    void turnHold;
  });

  return {
    open, close, frame, update, draw: drawWorld, dress, dressMount, buyOrEquip, award, startKit, title, setTitle, unlocked, unlockText,
    owns: id => !!BY[id] && owns(BY[id]), equip: id => BY[id] && owns(BY[id]) && buyOrEquip(BY[id]),
    get openState() { return isOpen; }, get tab() { return tab; }, get trial() { return trialId; }, get compare() { return compare; },
    get spin() { return spin; }, setSpin: v => { spin = v; }, setCompare: v => { compare = !!v; livePreview(); if (isOpen) draw(); },
    setTab: t => { tab = t; trialId = null; if (isOpen) draw(); }, pickTrial: id => { trialId = BY[id] ? id : null; livePreview(); if (isOpen) draw(); },
    get catalog() { return LIST; }, get origins() { return ORIGINS; }, get faithBlurb() { return FAITH_BLURB; }, get lines() { return LINES; },
    stats, outfitValue, guards: () => guards,
    refresh: () => { livePreview(); if (isOpen) draw(); },
  };
})();
