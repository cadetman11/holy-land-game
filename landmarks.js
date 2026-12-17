'use strict';
/* The many peoples of the land and the great buildings each town raised: churches, mosques, synagogues,
   khans, fondacos, soap works, glass furnaces, pigeon towers, shipyards. Used by towns.js and life.js. */

/* Each culture has its own way of building, dressing and naming. `wear` colours the crowd; `names` gives the
   shopkeepers of each faith (a name marked with * is a woman's). */
const CULTURES = {
  levantine: {
    label: 'Levantine', blurb: 'Pale stone houses with flat roofs and little domes. Mosque, church and synagogue stand close together, as they have for centuries.',
    house: { kinds: ['plaster', 'plaster', 'stone'], colors: [0xeed9ae, 0xe2c490, 0xf2e4c2, 0xd9b788, 0xe8cfa6], cloth: [0x9b3224, 0xd8c9a0, 0x2f5573, 0xb8862c], roofs: ['flat', 'flat', 'dome', 'box', 'flat', 'shade'], awning: 0.35, bay: false },
    stall: [0xb8432f, 0x2f6f8f, 0xd8a43a, 0x6f8a3a], wall: [0xdcbf90, 0xe8d2a4],
    wear: { robes: [0xe6ddc6, 0x9a8a6a, 0x6a5a7a, 0x4a6a5a, 0xb8a88a, 0x7a5236], cloth: [0xf0e8d8, 0x9b2c22, 0x1f4a7a, 0xb8862c], heads: ['headcloth', 'turban', 'veil', 'felt', 'none'] },
    names: { christian: ['Sargis', 'Theodora*', 'Boutros', 'Elena*'], muslim: ['Yusuf', 'Amina*', 'Daoud', 'Zainab*'], jewish: ['Miriam*', 'Eliahu', 'Dalia*', 'Menahem'] },
  },
  frankish: {
    label: 'Frankish', blurb: 'Stone houses with pitched red-tiled roofs and shuttered windows, tall church bell towers, and the halls of the military orders.',
    house: { kinds: ['stone', 'stone', 'plaster'], colors: [0xe0cfa8, 0xd8c49a, 0xe6d6b4, 0xcdb488, 0xdcc8a0], cloth: [0x8a2f22, 0x243a63, 0xe6ddc6, 0xb8862c], roofs: ['pitched', 'pitched', 'pitched', 'flat', 'box'], shutters: [0x2f4a7a, 0x3a5a3a, 0x6a3a22], trim: 0x9a8a70, awning: 0.2, bay: false },
    stall: [0x8a2a24, 0x243a63, 0xd8a43a, 0x3a5a3a], wall: [0xb8ad98, 0xd0c4a8],
    wear: { robes: [0x5a5248, 0x7a2f2a, 0x2f3f5a, 0x7a6a52, 0x3f4a3a, 0x9a8a70], cloth: [0xe6ddc6, 0xb8862c, 0x9b2c22, 0x1f4a7a], heads: ['hood', 'felt', 'veil', 'none'] },
    names: { christian: ['Baldwin', 'Agnes*', 'Renier', 'Isabelle*'], muslim: ['Yusuf', 'Amina*', 'Daoud', 'Zainab*'], jewish: ['Miriam*', 'Eliahu', 'Dalia*', 'Menahem'] },
  },
  coastal: {
    label: 'Coastal', blurb: 'Whitewashed houses with blue shutters and awnings, open to the sea wind. Fishermen, sailors and pilgrims of every faith pass through.',
    house: { kinds: ['plaster', 'plaster', 'stone'], colors: [0xf2ead6, 0xe8dcc0, 0xf6f0e0, 0xdfd0ae, 0xeadfc8], cloth: [0x2f5573, 0x2f6f8f, 0xe6ddc6, 0xc86a2c], roofs: ['flat', 'flat', 'dome', 'shade', 'flat'], shutters: [0x2f5f8a, 0x3a7a8a, 0x2f4a7a], awning: 0.45, bay: false },
    stall: [0x2f6f8f, 0xd8a43a, 0xb8432f, 0x4a8a7a], wall: [0xe6d2a8, 0xf0e2c2],
    wear: { robes: [0xe6ddc6, 0x2a7078, 0x7a5236, 0x9b2c22, 0x1f4a7a, 0xc86a2c], cloth: [0xf0e8d8, 0x1f4a7a, 0x2f6a46, 0xc86a2c], heads: ['headcloth', 'turban', 'veil', 'cap', 'none'] },
    names: { christian: ['Sargis', 'Theodora*', 'Marco', 'Elena*'], muslim: ['Yusuf', 'Amina*', 'Salim', 'Zainab*'], jewish: ['Miriam*', 'Eliahu', 'Dalia*', 'Menahem'] },
  },
  galilean: {
    label: 'Galilean', blurb: 'Small hillside towns of pale limestone and olive wood, with flat roofs, shaded courtyards and fishing boats drawn up nearby.',
    house: { kinds: ['plaster', 'stone', 'plaster'], colors: [0xf0e4c6, 0xe6d4ac, 0xecdcb8, 0xd9c49a], cloth: [0x6f8a3a, 0x9b3224, 0xe6ddc6, 0x2f5573], roofs: ['flat', 'dome', 'shade', 'box', 'flat'], awning: 0.3, bay: false },
    stall: [0x6f8a3a, 0x9b3224, 0xd8a43a, 0x2f6f8f], wall: [0xd8c8a0, 0xe6d6b0],
    wear: { robes: [0xe6ddc6, 0x7a5236, 0x6a5a7a, 0x9a8a6a, 0x2a7078], cloth: [0xf0e8d8, 0x9b2c22, 0x1f4a7a, 0xb8862c], heads: ['headcloth', 'veil', 'felt', 'turban', 'none'] },
    names: { christian: ['Boutros', 'Mariam*', 'Yuhanna', 'Martha*'], muslim: ['Yusuf', 'Amina*', 'Daoud', 'Layla*'], jewish: ['Miriam*', 'Shlomo', 'Dalia*', 'Yitzhak'] },
  },
  basalt: {
    label: 'Basalt', blurb: 'Dark basalt stone from the lake shore, flat roofs and low doorways that keep out the heat, with the tombs of sages close by.',
    house: { kinds: ['stone', 'stone', 'plaster'], colors: [0x6a6864, 0x7a7670, 0x5c5a56, 0x8a857c, 0xd8c8a8], cloth: [0x2a2a2c, 0xe6ddc6, 0x2f4a7a, 0x8a2f22], roofs: ['flat', 'flat', 'dome', 'flat', 'box'], trim: 0x4a4844, awning: 0.2, bay: false },
    stall: [0x2f4a7a, 0x8a2a24, 0xd8a43a, 0x3a6a5a], wall: [0x5c5a56, 0x74706a],
    wear: { robes: [0xe6ddc6, 0x9b2c22, 0x1f4a7a, 0x6a2f62, 0x232124, 0x7a5236], cloth: [0xf0e8d8, 0xb8862c, 0x1f4a7a, 0x9b2c22], heads: ['turban', 'cap', 'headcloth', 'veil', 'none'] },
    names: { christian: ['Boutros', 'Mariam*', 'Yuhanna', 'Martha*'], muslim: ['Yusuf', 'Amina*', 'Daoud', 'Layla*'], jewish: ['Miriam*', 'Shlomo', 'Dalia*', 'Yitzhak'] },
  },
  samaritan: {
    label: 'Samaritan', blurb: 'Between the two mountains: pale stone houses with arches, long soap works, and a people who keep their own ancient worship on Mount Gerizim.',
    house: { kinds: ['stone', 'plaster', 'stone'], colors: [0xe8d8b4, 0xdccaa2, 0xf0e2c2, 0xd2bc92], cloth: [0x2f4a7a, 0xe6ddc6, 0x9b3224, 0x6a5a7a], roofs: ['flat', 'dome', 'flat', 'box', 'shade'], shutters: [0x2f4a7a, 0x5a6a4a], awning: 0.3, bay: false },
    stall: [0x2f4a7a, 0xb8432f, 0xd8a43a, 0x5a7a4a], wall: [0xd2bc92, 0xe2d0aa],
    wear: { robes: [0xe6ddc6, 0x1f4a7a, 0x9a8a6a, 0x232124, 0x7a5236, 0xb8a88a], cloth: [0x1f4a7a, 0xf0e8d8, 0x9b2c22, 0xb8862c], heads: ['turban', 'veil', 'turban', 'felt', 'none'] },
    names: { christian: ['Sargis', 'Theodora*', 'Boutros', 'Elena*'], muslim: ['Yusuf', 'Amina*', 'Daoud', 'Zainab*'], jewish: ['Miriam*', 'Eliahu', 'Dalia*', 'Menahem'] },
  },
  egyptian: {
    label: 'Egyptian', blurb: 'Warm mud-plaster and brick, tall pigeon towers, wooden bay windows and windcatchers, flat roofs crowded with jars and hanging cloth.',
    house: { kinds: ['plaster', 'plaster', 'plaster', 'stone'], colors: [0xd9b788, 0xe2c490, 0xcfae82, 0xead0a0, 0xc89e6e], cloth: [0xf0e8d8, 0x1f4a7a, 0xc86a2c, 0x2f6a46], roofs: ['flat', 'flat', 'box', 'pigeon', 'flat', 'shade'], bay: true, lattice: true, shutters: [0x3a5a7a, 0x6a4a2a, 0x2f6a5a], awning: 0.35, tile: 0x9a6a48 },
    stall: [0xc86a2c, 0x1f4a7a, 0xd8a43a, 0x2f6a46, 0x9b3224], wall: [0xcfae82, 0xdcc090],
    wear: { robes: [0xf0ece0, 0xd9d0bc, 0x7a5236, 0x1f4a7a, 0x9a7a4a, 0x2a7078], cloth: [0xf2eee2, 0xc86a2c, 0x1f4a7a, 0xb8862c], heads: ['turban', 'headcloth', 'veil', 'cap', 'turban'] },
    names: { christian: ['Boutros', 'Mariam*', 'Sargis', 'Elena*'], muslim: ['Yusuf', 'Amina*', 'Daoud', 'Zainab*'], jewish: ['Miriam*', 'Eliahu', 'Dalia*', 'Menahem'] },
  },
  fatimid: {
    label: 'Fatimid', blurb: 'The caliph’s city: sandstone walls and gates, mosques of brick and turquoise tile, palaces, sabils and minarets above the crowded streets.',
    house: { kinds: ['plaster', 'plaster', 'stone'], colors: [0xe8d2a4, 0xdcc08c, 0xf0dcb4, 0xd4b280], cloth: [0x2f7a6a, 0x1f4a7a, 0x9b2c22, 0xb8862c], roofs: ['flat', 'dome', 'box', 'flat', 'flat'], bay: true, lattice: true, shutters: [0x2f6a7a, 0x6a4a2a], awning: 0.35, tile: 0x2f7a8a },
    stall: [0x2f7a8a, 0xc86a1e, 0x9b2c22, 0xd8a43a, 0x6a2f62], wall: [0xd2b480, 0xe2c898],
    wear: { robes: [0xf0ece0, 0xe6ddc6, 0x9b2c22, 0x1f4a7a, 0x2a7078, 0x7a5236], cloth: [0xf2eee2, 0x2a7078, 0xc86a2c, 0xb8862c], heads: ['turban', 'headcloth', 'veil', 'felt', 'turban'] },
    names: { christian: ['Boutros', 'Mariam*', 'Sargis', 'Elena*'], muslim: ['Yusuf', 'Amina*', 'Daoud', 'Zainab*'], jewish: ['Miriam*', 'Eliahu', 'Dalia*', 'Menahem'] },
  },
  alexandrian: {
    label: 'Alexandrian', blurb: 'A Greek and Roman city beneath the dust: marble columns, a theatre, cisterns and merchant fondacos of Genoa, Pisa and Venice beside the harbour.',
    house: { kinds: ['stone', 'plaster', 'stone'], colors: [0xe6d8b8, 0xd8c8a4, 0xf0e4c8, 0xcdb890], cloth: [0x243a63, 0x9b2c22, 0xf0e8d8, 0x2f6a5a], roofs: ['pitched', 'flat', 'flat', 'dome', 'box'], shutters: [0x2f4a7a, 0x5a6a4a], trim: 0xb8a888, awning: 0.4, bay: false },
    stall: [0x243a63, 0x9b2c22, 0xd8a43a, 0x2f6a7a], wall: [0xd8c8a4, 0xe6d6b2],
    wear: { robes: [0xf0ece0, 0xe6ddc6, 0x243a63, 0x9b2c22, 0x9a7a4a, 0x2a7078], cloth: [0xf2eee2, 0x1f4a7a, 0xc86a2c, 0xb8862c], heads: ['turban', 'headcloth', 'veil', 'felt', 'hood', 'none'] },
    names: { christian: ['Marco', 'Theodora*', 'Sargis', 'Elena*'], muslim: ['Yusuf', 'Amina*', 'Daoud', 'Zainab*'], jewish: ['Miriam*', 'Eliahu', 'Dalia*', 'Menahem'] },
  },
  desert: {
    label: 'Desert', blurb: 'Sand-coloured mud houses with flat roofs and striped tent cloth, wells and palm groves, and the caravan road running through.',
    house: { kinds: ['plaster', 'plaster', 'plaster', 'stone'], colors: [0xd8bc8c, 0xcfae82, 0xe0c698, 0xc4a274, 0xd4b888], cloth: [0x8a2f22, 0x232124, 0xd8c9a0, 0x6a4a8a], roofs: ['flat', 'flat', 'shade', 'box', 'flat'], awning: 0.35, bay: false },
    stall: [0x8a2f22, 0x232124, 0xd8a43a, 0x6a4a8a], wall: [0xcfae82, 0xdcbf90],
    wear: { robes: [0xe6ddc6, 0x232124, 0x9a8a6a, 0x7a5236, 0x8a2f22, 0xd8c9a0], cloth: [0xf0e8d8, 0x232124, 0x9b2c22, 0xb8862c], heads: ['headcloth', 'turban', 'veil', 'headcloth', 'none'] },
    names: { christian: ['Sargis', 'Theodora*', 'Boutros', 'Elena*'], muslim: ['Yusuf', 'Amina*', 'Salim', 'Zainab*'], jewish: ['Miriam*', 'Eliahu', 'Dalia*', 'Menahem'] },
  },
  fellahin: {
    label: 'Fellahin', blurb: 'Village farmers of the Nile: mudbrick houses, pigeon towers, shadufs and waterwheels, and fields green with the flood.',
    house: { kinds: ['plaster', 'plaster', 'plaster'], colors: [0xcfa878, 0xbb9262, 0xd8b888, 0xc49c6c], cloth: [0x2f5573, 0xd8c9a0, 0x8a2f22], roofs: ['flat', 'shade', 'box', 'flat'], awning: 0.25, bay: false },
    stall: [0x2f5573, 0x8a2f22, 0xd8a43a, 0x6f8a3a], wall: [0xc49c6c, 0xd0ac7c],
    wear: { robes: [0xf0ece0, 0x3a3a5c, 0x7a5236, 0xe6ddc6, 0x8a6a4a], cloth: [0xf2eee2, 0x1f4a7a, 0xc86a2c], heads: ['turban', 'headcloth', 'veil', 'cap', 'none'] },
    names: { christian: ['Boutros', 'Mariam*', 'Sargis', 'Elena*'], muslim: ['Yusuf', 'Amina*', 'Daoud', 'Zainab*'], jewish: ['Miriam*', 'Eliahu', 'Dalia*', 'Menahem'] },
  },
  jordanian: {
    label: 'Jordanian', blurb: 'Highland towns of pale limestone and Roman marble: colonnaded streets, theatres and hilltop castles, with the black tents of the desert close by.',
    house: { kinds: ['plaster', 'stone', 'plaster'], colors: [0xe8d6b0, 0xdcc8a0, 0xf0e0be, 0xd2ba90], cloth: [0x8a2f22, 0x2f4a7a, 0xe6ddc6, 0xb8862c], roofs: ['flat', 'flat', 'dome', 'box', 'shade'], awning: 0.3, bay: false },
    stall: [0x8a2f22, 0x2f4a7a, 0xd8a43a, 0x3a6a4a], wall: [0xd8c49a, 0xe6d4ac],
    wear: { robes: [0xe6ddc6, 0x8a2f22, 0x232124, 0x2f4a7a, 0x9a8a6a, 0x7a5236], cloth: [0xf0e8d8, 0x9b2c22, 0xd8c9a0, 0x232124], heads: ['headcloth', 'turban', 'veil', 'felt', 'none'] },
    names: { christian: ['Hanna', 'Mariam*', 'Yuhanna', 'Salma*'], muslim: ['Tariq', 'Layla*', 'Zayd', 'Rania*'], jewish: ['Eliyahu', 'Rivka*', 'Shlomo', 'Esther*'] },
  },
  nabataean: {
    label: 'Nabataean', blurb: 'Towns carved from rose-red sandstone: rock-cut tombs and façades, rock-cut stairs and cisterns, mules and camels on the incense road.',
    house: { kinds: ['stone', 'stone', 'plaster'], colors: [0xc98a6a, 0xd49a78, 0xbd7e60, 0xdaa588, 0xe0b090], cloth: [0x8a2f22, 0xd8a43a, 0x232124, 0x2f4a7a], roofs: ['flat', 'flat', 'box', 'flat', 'dome'], trim: 0xa06850, awning: 0.25, bay: false },
    stall: [0x9b3a24, 0xd8a43a, 0x232124, 0x2f5a7a], wall: [0xb87a5c, 0xc98a6a],
    wear: { robes: [0xf0ece0, 0x9b2c22, 0x232124, 0x7a5236, 0xd8a43a, 0x2f4a7a], cloth: [0xf2eee2, 0x9b2c22, 0xd8a43a, 0x232124], heads: ['headcloth', 'veil', 'turban', 'headcloth', 'none'] },
    names: { christian: ['Yuhanna', 'Mariam*', 'Saba', 'Laila*'], muslim: ['Wahb', 'Khawla*', 'Malik', 'Hind*'], jewish: ['Yosef', 'Mariam*', 'Levi', 'Hannah*'] },
  },
  hawrani: {
    label: 'Hawrani', blurb: 'Towns of black basalt on the lava plain: low houses of dark stone, a theatre cut of basalt, and old mosques of the first days of Islam.',
    house: { kinds: ['stone', 'stone', 'plaster'], colors: [0x5e5c58, 0x6e6b66, 0x504e4a, 0x7c7872, 0xcab896], cloth: [0xe6ddc6, 0x8a2f22, 0x2f4a7a, 0x232124], roofs: ['flat', 'flat', 'dome', 'box', 'flat'], trim: 0x44423e, awning: 0.2, bay: false },
    stall: [0x8a2f22, 0x232124, 0xd8a43a, 0x2f5a4a], wall: [0x55535a, 0x6a6660],
    wear: { robes: [0xe6ddc6, 0x232124, 0x8a2f22, 0x7a5236, 0x3a3a5c], cloth: [0xf0e8d8, 0x9b2c22, 0x1f4a7a, 0x232124], heads: ['turban', 'headcloth', 'veil', 'felt', 'none'] },
    names: { christian: ['Boutros', 'Elena*', 'Sargis', 'Mariam*'], muslim: ['Nasr', 'Fatima*', 'Salim', 'Suad*'], jewish: ['Yehuda', 'Esther*', 'Eliezer', 'Leah*'] },
  },
  syrian: {
    label: 'Syrian', blurb: 'The great cities of Syria: whitewashed stone, striped ablaq masonry, arcaded bazaars, mosques with tall minarets and houses round green courts.',
    house: { kinds: ['stone', 'plaster', 'stone'], colors: [0xf0e6d0, 0xe6d8bc, 0xf6eedc, 0xdccaa8], cloth: [0x2f6a4a, 0x9b2c22, 0x1f4a7a, 0xb8862c], roofs: ['pitched', 'flat', 'dome', 'flat', 'box'], shutters: [0x2f6a5a, 0x6a3a22, 0x2f4a7a], bay: true, lattice: true, awning: 0.3, tile: 0x8a6a4a },
    stall: [0x2f6a4a, 0xb8862c, 0x9b2c22, 0x1f4a7a, 0x6a2f62], wall: [0xd8c8a4, 0xe8d8b6],
    wear: { robes: [0xf4f0e6, 0x2f6a4a, 0x1f4a7a, 0x9b2c22, 0xd8c9a0, 0x3a3a3e], cloth: [0xf6f2e8, 0xb8862c, 0x2f6a4a, 0x9b2c22], heads: ['turban', 'felt', 'veil', 'headcloth', 'turban'] },
    names: { christian: ['Boutros', 'Hanna', 'Mariam*', 'Elias'], muslim: ['Nur', 'Zaynab*', 'Tariq', 'Fatima*'], jewish: ['Menahem', 'Dalia*', 'Shmuel', 'Rivka*'] },
  },
  palmyrene: {
    label: 'Palmyrene', blurb: 'An oasis city of pale limestone: long colonnades, a great temple court, tower tombs on the hills and the caravan roads of the desert meeting in its market.',
    house: { kinds: ['stone', 'plaster', 'stone'], colors: [0xe6d0a8, 0xdcc298, 0xeedcba, 0xd2b084], cloth: [0x8a2f22, 0x2a3a5a, 0xd8a43a, 0x5a3a6a], roofs: ['flat', 'flat', 'box', 'flat', 'shade'], awning: 0.35, bay: false },
    stall: [0x8a2f22, 0x2a3a5a, 0xd8a43a, 0x6a4a8a], wall: [0xd2b484, 0xe2c698],
    wear: { robes: [0xf0ece0, 0x2a3a5a, 0x9b2c22, 0xd8a43a, 0x7a5236, 0x232124], cloth: [0xf2eee2, 0x9b2c22, 0x1f4a7a, 0xb8862c], heads: ['headcloth', 'turban', 'veil', 'headcloth', 'none'] },
    names: { christian: ['Boutros', 'Mariam*', 'Hanna', 'Salma*'], muslim: ['Wahb', 'Amina*', 'Tadmur', 'Hind*'], jewish: ['Eliezer', 'Esther*', 'Shlomo', 'Leah*'] },
  },
  mesopotamian: {
    label: 'Mesopotamian', blurb: 'Towns of the Euphrates: mud brick and burnt brick, flat roofs shading the lanes, date palms by the water and bridges of boats.',
    house: { kinds: ['plaster', 'plaster', 'plaster', 'stone'], colors: [0xcfa878, 0xc29a6a, 0xd8b888, 0xb88e60], cloth: [0x2f5573, 0x9b2c22, 0xd8c9a0, 0x232124], roofs: ['flat', 'flat', 'box', 'shade', 'flat'], awning: 0.35, bay: false },
    stall: [0xc86a2c, 0x2f5573, 0xd8a43a, 0x9b2c22, 0x4a6a34], wall: [0xc29a6a, 0xd0ab7c],
    wear: { robes: [0xf0ece0, 0x232124, 0xc86a2c, 0x7a5236, 0x2a3a5a, 0xd8c9a0], cloth: [0xf2eee2, 0x232124, 0x9b2c22, 0xd8a43a], heads: ['headcloth', 'turban', 'veil', 'headcloth', 'none'] },
    names: { christian: ['Hanna', 'Mariam*', 'Yuhanna', 'Salma*'], muslim: ['Ali', 'Fatima*', 'Hasan', 'Zaynab*'], jewish: ['Ezra', 'Naima*', 'Sasson', 'Rachel*'] },
  },
  abbasid: {
    label: 'Abbasid', blurb: 'The cities of the caliphs: burnt brick glazed in turquoise, great domes and spiral minarets, arcaded bazaars, date palms and houses with windcatchers above the roofs.',
    house: { kinds: ['plaster', 'stone', 'plaster'], colors: [0xd9b788, 0xcf9e6c, 0xe2c490, 0xc89060], cloth: [0x2f8a8a, 0xb8862c, 0x9b2c22, 0x232124], roofs: ['flat', 'dome', 'box', 'flat', 'shade'], bay: true, lattice: true, shutters: [0x2f6a7a, 0x6a4a2a], awning: 0.35, tile: 0x2f8a9a },
    stall: [0x2f8a9a, 0xb8862c, 0x9b2c22, 0x6a2f62, 0xd8a43a], wall: [0xc89a6a, 0xd8b082],
    wear: { robes: [0xf4f0e6, 0x232124, 0x2f8a8a, 0xb8862c, 0x7a5236, 0x3a3a5c], cloth: [0xf6f2e8, 0x232124, 0x2f8a8a, 0xb8862c], heads: ['turban', 'headcloth', 'veil', 'turban', 'cap'] },
    names: { christian: ['Hanna', 'Mariam*', 'Butros', 'Nasra*'], muslim: ['Harun', 'Zubayda*', 'Ali', 'Fatima*'], jewish: ['Sasson', 'Rachel*', 'Ezra', 'Naima*'] },
  },
  iraqi: {
    label: 'Iraqi', blurb: 'The shrine cities of southern Iraq: brick houses and palm groves, gold domes and tall minarets by the old canals, and the ruins of Babylon close by.',
    house: { kinds: ['plaster', 'plaster', 'stone'], colors: [0xd4ae80, 0xc8a070, 0xdfbc8e, 0xbe9666], cloth: [0x2f6a6a, 0x9b2c22, 0xd8c9a0, 0x232124], roofs: ['flat', 'flat', 'dome', 'box', 'shade'], awning: 0.35, bay: false },
    stall: [0x2f6a6a, 0x9b2c22, 0xd8a43a, 0x232124, 0x4a6a34], wall: [0xc8a070, 0xd6b082],
    wear: { robes: [0xf0ece0, 0x232124, 0x7a5236, 0x2f6a6a, 0xd8c9a0, 0x9b2c22], cloth: [0xf2eee2, 0x232124, 0x2f6a6a, 0xd8a43a], heads: ['headcloth', 'turban', 'veil', 'headcloth', 'none'] },
    names: { christian: ['Hanna', 'Mariam*', 'Yuhanna', 'Elena*'], muslim: ['Ali', 'Zahra*', 'Abbas', 'Zaynab*'], jewish: ['Ezra', 'Rachel*', 'Sasson', 'Naima*'] },
  },
  hejazi: {
    label: 'Hejazi', blurb: 'The cities of the Red Sea coast and the western mountains: tall coral-stone houses with carved wooden screens, shaded souks, date palms and the camel roads of the pilgrimage.',
    house: { kinds: ['stone', 'stone', 'plaster'], colors: [0xe6c9a0, 0xd8b486, 0xeed8b6, 0xcfa87a, 0xf0e0c4], cloth: [0x8a2f22, 0x1f4a5a, 0xd8a43a, 0x232124], roofs: ['flat', 'flat', 'shade', 'box', 'dome'], bay: true, lattice: true, shutters: [0x2f6a7a, 0x6a4a2a, 0x25706a], awning: 0.45, tile: 0xa0684a },
    stall: [0x1f5f6a, 0x9b3224, 0xd8a43a, 0x232124, 0xe8dcc0], wall: [0xdab88a, 0xe8cca0],
    wear: { robes: [0xf4efe2, 0xe8ddc6, 0x232124, 0x1f4a5a, 0x9b2c22, 0xc9a15a], cloth: [0xf6f1e4, 0x8a2f22, 0x1f4a5a, 0xd8a43a], heads: ['headcloth', 'headcloth', 'turban', 'veil', 'cap'] },
    names: { christian: ['Boutros', 'Mariam*', 'Sargis', 'Elena*'], muslim: ['Abdullah', 'Fatima*', 'Omar', 'Khadija*'], jewish: ['Yosef', 'Sarah*', 'Shlomo', 'Rivka*'] },
  },
  nilevalley: {
    label: 'Upper Egyptian', blurb: 'The towns of the Nile above Cairo: mudbrick and ochre plaster, pigeon towers, painted doorways, sugar and linen, and fields bright green against the desert.',
    house: { kinds: ['plaster', 'plaster', 'plaster', 'stone'], colors: [0xd4a878, 0xc89868, 0xe2bc8c, 0xbf8e60, 0xead0a8], cloth: [0x2a7078, 0x1f4a7a, 0xc86a2c, 0xf0e8d8], roofs: ['flat', 'flat', 'box', 'dome', 'shade'], bay: true, lattice: true, shutters: [0x2f6a7a, 0x6a4a2a], awning: 0.35, tile: 0x9a6a48 },
    stall: [0x1f4a7a, 0xc86a2c, 0xd8a43a, 0x6f8a3a, 0x9b3224], wall: [0xc89a6a, 0xd8b080],
    wear: { robes: [0xf0ece0, 0xe6ddc6, 0x1f4a7a, 0xc9a15a, 0x7a5236, 0x3a3a5c], cloth: [0xf2eee2, 0x1f4a7a, 0xc86a2c, 0xb8862c], heads: ['turban', 'headcloth', 'veil', 'cap', 'headcloth'] },
    names: { christian: ['Boutros', 'Mariam*', 'Sargis', 'Elena*'], muslim: ['Mahmud', 'Zeinab*', 'Hamza', 'Nadia*'], jewish: ['Yosef', 'Esther*', 'Eliezer', 'Leah*'] },
  },
  gulfi: {
    label: 'Gulfi', blurb: 'The pearling and date ports of the Persian Gulf: whitewashed houses with windcatchers, carved balconies, date groves and the dhows of Basra, Qatif and Hormuz.',
    house: { kinds: ['plaster', 'stone', 'plaster'], colors: [0xf0e4cc, 0xe2cfa8, 0xf6eedc, 0xd8be94, 0xe8d6b6], cloth: [0x1f5f6a, 0x9b2c22, 0xd8a43a, 0x232124], roofs: ['flat', 'flat', 'box', 'shade', 'dome'], bay: true, lattice: true, shutters: [0x2f6a7a, 0x6a4a2a], awning: 0.4, tile: 0x2f7a8a },
    stall: [0x1f5f6a, 0xd8a43a, 0x9b2c22, 0xe8dcc0, 0x6a2f62], wall: [0xdcc49a, 0xe8d4b0],
    wear: { robes: [0xf6f2e8, 0x232124, 0x1f5f6a, 0xd8c9a0, 0xe8dcc6, 0x9b2c22], cloth: [0xf8f4ea, 0x232124, 0x1f5f6a, 0xd8a43a], heads: ['headcloth', 'turban', 'veil', 'cap', 'headcloth'] },
    names: { christian: ['Hanna', 'Mariam*', 'Butros', 'Nasra*'], muslim: ['Jabir', 'Lulwa*', 'Salim', 'Maryam*'], jewish: ['Ezra', 'Rachel*', 'Sasson', 'Naima*'] },
  },
  anatolian: {
    label: 'Anatolian', blurb: 'The plateau and southern shore of Anatolia: stone houses under tiled roofs, timber balconies, caravanserais, orchards and the mountain roads of Rum.',
    house: { kinds: ['stone', 'stone', 'plaster'], colors: [0xe4d2ac, 0xd6bf94, 0xeadcbc, 0xcbb286, 0xf0e4c8], cloth: [0x7a3a24, 0x2f5a5a, 0x9b2c22, 0xd8a43a], roofs: ['pitched', 'pitched', 'flat', 'dome', 'box'], shutters: [0x2f5a6a, 0x6a3a22, 0x3a5a3a], trim: 0x8a6a4a, bay: true, awning: 0.3, tile: 0x9a5438 },
    stall: [0x7a3a24, 0x2f5a5a, 0xd8a43a, 0x3a5a3a, 0x9b2c22], wall: [0xccb48a, 0xdcc8a0],
    wear: { robes: [0xe8ddc4, 0x7a3a24, 0x2f5a5a, 0x3a3a3e, 0xc9a15a, 0x9b2c22], cloth: [0xf0e8d6, 0x7a3a24, 0x2f5a5a, 0xd8a43a], heads: ['felt', 'turban', 'cap', 'veil', 'headcloth'] },
    names: { christian: ['Yorgos', 'Eleni*', 'Krikor', 'Anna*'], muslim: ['Mehmet', 'Ayse*', 'Hasan', 'Emine*'], jewish: ['Yosef', 'Sarah*', 'Moshe', 'Rebecca*'] },
  },
  cypriot: {
    label: 'Cypriot', blurb: 'The towns of Cyprus: pale limestone and timber, pitched roofs and shaded balconies, vineyards and carob groves, and harbours busy with the trade of three seas.',
    house: { kinds: ['stone', 'stone', 'plaster'], colors: [0xf0e6cc, 0xe6d6b2, 0xf6eedc, 0xdcc8a0, 0xeadcbc], cloth: [0x2f6a6a, 0x9b3a5a, 0xe6ddc6, 0xb8862c], roofs: ['pitched', 'pitched', 'flat', 'dome', 'shade'], shutters: [0x2f6a6a, 0x3a5a8a, 0x6a3a22], trim: 0x9a8a6a, awning: 0.35, bay: true, tile: 0xa8583c },
    stall: [0x2f6a6a, 0x9b3a5a, 0xd8a43a, 0x5a7a4a, 0xe8dcc0], wall: [0xdcc8a0, 0xe8d8b6],
    wear: { robes: [0xf2ead6, 0xe6dcc2, 0x2f6a6a, 0x8a3a52, 0x7a5236, 0x243a63], cloth: [0xf4eee0, 0x2f6a6a, 0x8a3a52, 0xd8a43a], heads: ['headcloth', 'felt', 'cap', 'veil', 'turban'] },
    names: { christian: ['Andreas', 'Maria*', 'Nikolaos', 'Eleni*'], muslim: ['Ahmed', 'Leyla*', 'Mustafa', 'Emine*'], jewish: ['Yosef', 'Sarah*', 'Shlomo', 'Rivka*'] },
  },
};
const cultureOf = (name) => CULTURES[name] || CULTURES.levantine;
// a shopkeeper's name of the given culture and faith, chosen by index
function cultureName(culture, faith, i) {
  const list = cultureOf(culture).names[faith] || CULTURES.levantine.names[faith];
  const raw = list[i % list.length];
  return { name: raw.replace('*', ''), woman: raw.endsWith('*') };
}

const SHIPYARDS = [];

/* ---------- building helpers ---------- */
// a pitched roof of red tiles over a hall; returns the height it rises
function tileRoof(x, z, w, d, y, color = 0xa8543a, along) {
  if (along === undefined) along = w >= d;
  const len = (along ? w : d) + 0.4, span = (along ? d : w) + 0.4, rise = span * 0.3;
  const g = new THREE.ConeGeometry(span / Math.SQRT2, rise, 4).rotateY(Math.PI / 4);
  g.scale(along ? len / span : 1, 1, along ? 1 : len / span);
  add('plain', g, x, y + rise / 2, z, color);
  add('plain', box(along ? len * 0.7 : 0.22, 0.22, along ? 0.22 : len * 0.7), x, y + rise - 0.05, z, 0x6a3c28);
  // the eaves line
  add('wood', box(along ? len : 0.2, 0.16, along ? 0.2 : len), x, y - 0.02, z, 0x5a3a1c);
  return rise;
}
// a drum and dome on top of a roof
function drumDome(x, z, y, r, color = 0x8d97a0, squash = 1) {
  add('stone', cyl(r * 1.12, r * 1.16, 0.24, 16), x, y + 0.12, z, 0xd6c298);            // base step
  add('stone', cyl(r * 1.04, r * 1.09, 0.78, 16), x, y + 0.55, z, 0xe0cda0);            // drum
  add('stone', cyl(r * 1.1, r * 1.1, 0.14, 16), x, y + 0.3, z, 0xd4b886);               // lower string
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, wx = x + Math.sin(a) * r * 1.07, wz = z + Math.cos(a) * r * 1.07;
    add('plain', box(0.28, 0.5, 0.06), wx, y + 0.55, wz, 0x2a1d12, a);
    if (HD) {
      add('stone', box(0.5, 0.1, 0.14), wx, y + 0.27, wz, 0xd4b886, a);
      add('stone', box(0.5, 0.1, 0.14), wx, y + 0.83, wz, 0xd4b886, a);
      add('stone', new THREE.TorusGeometry(0.22, 0.06, 4, 8, Math.PI), wx, y + 0.68, wz, 0xd4b886, a);
      const pa = a + Math.PI / 10;   // slim pilaster between the windows
      add('stone', box(0.14, 0.76, 0.12), x + Math.sin(pa) * r * 1.08, y + 0.55, z + Math.cos(pa) * r * 1.08, 0xe8d8b4, pa);
    }
  }
  add('stone', cyl(r * 1.12, r * 1.12, 0.16, 16), x, y + 0.95, z, 0xd4b886);
  dome('lead', x, y + 1.0, z, r, color, squash);
  const top = y + 1.0 + r * squash + 0.05;
  add('gold', cyl(0.05, 0.07, 0.5, 6), x, top + 0.2, z, 0xd8b050);
  add('gold', ball(0.15, 8), x, top + 0.42, z, 0xd8b050);
  if (HD) for (let i = 0; i < 8; i++) {   // ribs on the lead
    const a = i / 8 * Math.PI * 2, pts = [];
    for (let k = 0; k <= 5; k++) { const f = k / 5 * Math.PI * 0.46, rr = (r + 0.04) * Math.cos(f); pts.push(new THREE.Vector3(x + Math.sin(a) * rr, y + 1.0 + (r + 0.04) * squash * Math.sin(f), z + Math.cos(a) * rr)); }
    add('lead', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.045, 4, false), 0, 0, 0, 0x7d868e);
  }
}
// a stone ablution fountain: octagonal basin under a little dome
function sabil(x, z, r = 2) {
  add('stone', cyl(r * 1.08, r * 1.16, 0.2, 8), x, 0.1, z, 0xdccba4);                   // low step round the basin
  add('stone', cyl(r, r, 0.85, 8), x, 0.52, z, STONE);
  add('stone', cyl(r * 1.04, r * 1.04, 0.14, 8), x, 0.86, z, STONE2);                   // marble rim
  add('water', cyl(r * 0.82, r * 0.82, 0.1, 16), x, 0.9, z, 0x3f7f86);
  add('gold', cyl(0.1, 0.07, 0.34, 8), x, 1.06, z, 0xb08a3c);                            // brass spout
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, px = x + Math.sin(a) * r * 0.82, pz = z + Math.cos(a) * r * 0.82;
    add('marble', box(0.6, 0.16, 0.6), px, 1.0, pz, 0xe8dcc0, a);
    add('marble', cyl(0.13, 0.17, 2.15, 10), px, 2.1, pz, 0xf0e2c4);
    add('marble', box(0.46, 0.2, 0.46), px, 3.2, pz, 0xe6d4ae, a);                       // capital
    add('gold', box(0.5, 0.06, 0.5), px, 3.32, pz, 0xd8b050, a);
  }
  add('tile', cyl(r * 0.96, r * 1.02, 0.22, 8), x, 3.15, z, 0xffffff);                    // tiled frieze
  add('stone', cyl(r * 0.92, r * 1.05, 0.3, 8), x, 3.4, z, STONE);
  dome('lead', x, 3.55, z, r * 0.72, 0x9aa4aa, 0.9);
  add('gold', ball(0.14, 8), x, 3.55 + r * 0.72 * 0.9 + 0.25, z, 0xd8b050);
  solid(x, z, r * 1.5, r * 1.5, 1.1);
}
function minaretAt(x, z, h = 16, color = PALE, cap = 0x6f9a90) {
  // square tower below, round lantern above, with balconies, corbels and finials
  block('stone', x, z, 3, 4.2, 3, color);
  add('stone', box(3.3, 0.55, 3.3), x, 0.28, z, STONE2);                                  // plinth
  add('stone', box(3.22, 0.2, 3.22), x, 4.05, z, STONE2);                                 // string course
  for (const [fx, fz, fa] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) {
    add('plain', box(0.28, 1.0, 0.1), x + fx * 1.53, 2.4, z + fz * 1.53, 0x2a1d12, fa);
    add('stone', new THREE.TorusGeometry(0.24, 0.07, 4, 8, Math.PI), x + fx * 1.55, 2.9, z + fz * 1.55, STONE2, fa);
  }
  add('stone', cyl(1.1, 1.45, h, 12), x, 4.2 + h / 2, z, color);
  // stone bands up the round shaft
  add('stone', cyl(1.28, 1.32, 0.22, 12), x, 4.2 + h * 0.34, z, STONE2);
  add('stone', cyl(1.18, 1.22, 0.22, 12), x, 4.2 + h * 0.68, z, STONE2);
  for (let i = 0; i < 4; i++) {   // narrow slit windows on the shaft
    const a = i * Math.PI / 2 + 0.4;
    add('plain', box(0.22, 0.7, 0.08), x + Math.sin(a) * 1.14, 4.2 + h * 0.5, z + Math.cos(a) * 1.14, 0x2a1d12, a);
  }
  if (HD) for (let i = 0; i < 9; i++) {   // corbels carrying the balcony
    const a = i / 9 * Math.PI * 2;
    add('stone', box(0.3, 0.34, 0.62), x + Math.sin(a) * 1.42, 4.2 + h - 0.18, z + Math.cos(a) * 1.42, STONE2, a);
  }
  add('stone', cyl(1.85, 1.25, 0.5, 12), x, 4.2 + h, z, STONE);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add('stone', box(0.16, 0.7, 0.16), x + Math.sin(a) * 1.8, 4.2 + h + 0.6, z + Math.cos(a) * 1.8, STONE2, a); }
  add('stone', torusG(1.8, 0.07, 5, 16).rotateX(Math.PI / 2), x, 4.2 + h + 0.98, z, STONE);   // handrail
  add('stone', cyl(0.55, 0.55, 1.9, 10), x, 4.2 + h + 1.3, z, color);
  add('stone', cyl(0.7, 0.66, 0.18, 10), x, 4.2 + h + 1.28, z, STONE2);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; add('plain', box(0.26, 0.75, 0.08), x + Math.sin(a) * 0.57, 4.2 + h + 1.55, z + Math.cos(a) * 0.57, 0x2a1d12, a); }
  add('stone', cyl(0.66, 0.58, 0.16, 10), x, 4.2 + h + 2.2, z, STONE);
  dome('lead', x, 4.2 + h + 2.25, z, 1.05, cap);
  add('gold', cyl(0.05, 0.07, 0.5, 6), x, 4.2 + h + 3.3, z, 0xd8b050);
  add('gold', ball(0.2, 8), x, 4.2 + h + 3.6, z, 0xd8b050);
  if (HD) add('gold', new THREE.TorusGeometry(0.28, 0.045, 5, 12, Math.PI * 1.2), x, 4.2 + h + 4.15, z, 0xd8b050);
  solid(x, z, 3, 3, 4.2 + h + 2);
}
// a church bell tower with a belfry and a spire
function bellTowerAt(x, z, h = 15, color = STONE, roof = 0xa8543a) {
  block('stone', x, z, 3.6, h, 3.6, color);
  add('stone', box(4.1, 0.9, 4.1), x, 0.45, z, STONE2);                                   // plinth
  add('stone', box(4.1, 0.26, 4.1), x, h * 0.33, z, STONE2);
  add('stone', box(4.4, 0.35, 4.4), x, h * 0.5, z, STONE2);
  add('stone', box(4.2, 0.35, 4.2), x, h + 0.15, z, STONE2);
  add('stone', box(4.05, 0.24, 4.05), x, h - 2.85, z, STONE2);
  for (const s of [-1, 1]) {
    add('plain', box(0.8, 1.8, 3.74), x + s * 1.86, h - 1.6, z, 0x2a1d12);
    add('plain', box(3.74, 1.8, 0.8), x, h - 1.6, z + s * 1.86, 0x2a1d12);
    add('plain', box(0.3, 1.2, 3.78), x + s * 0.5, h - 1.6, z, color);
    add('stone', new THREE.TorusGeometry(0.52, 0.11, 5, 10, Math.PI), x + s * 1.89, h - 1.2, z, STONE2, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    add('stone', new THREE.TorusGeometry(0.52, 0.11, 5, 10, Math.PI), x, h - 1.2, z + s * 1.89, STONE2, s > 0 ? 0 : Math.PI);
    // louvers across the belfry openings
    for (let k = 0; k < 3; k++) {
      add('wood', box(0.06, 0.08, 2.4), x + s * 1.9, h - 1.95 + k * 0.35, z, 0x6a5238);
      add('wood', box(2.4, 0.08, 0.06), x, h - 1.95 + k * 0.35, z + s * 1.9, 0x6a5238);
    }
    // narrow slit windows lower down
    add('plain', box(0.26, 0.95, 0.1), x + s * 1.82, h * 0.68, z, 0x2a1d12);
    add('plain', box(0.1, 0.95, 0.26), x, h * 0.68, z + s * 1.82, 0x2a1d12);
    // a stone sun-dial niche or round window above the belfry
    if (s > 0) add('plain', cyl(0.42, 0.42, 0.1, 12).rotateZ(Math.PI / 2), x + 1.83, h * 0.84, z, 0x2a1d12);
    else add('plain', cyl(0.42, 0.42, 0.1, 12).rotateZ(Math.PI / 2), x - 1.83, h * 0.84, z, 0x2a1d12);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add('stone', box(0.42, 0.85, 0.42), x + sx * 1.82, h + 0.72, z + sz * 1.82, STONE2);
    add('stone', new THREE.ConeGeometry(0.34, 0.85, 4).rotateY(Math.PI / 4), x + sx * 1.82, h + 1.55, z + sz * 1.82, roof);
  }
  add('stone', new THREE.ConeGeometry(2.9, 3.4, 4).rotateY(Math.PI / 4), x, h + 2.0, z, roof);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // stone ribs along the four hips of the spire
    const g = new THREE.CylinderGeometry(0.06, 0.06, 4.24, 5);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-sx * 2.05, -3.6, -sz * 2.05).normalize())));
    add('stone', g, x + sx * 1.02, h + 1.9, z + sz * 1.02, STONE2);
  }
  add('gold', ball(0.16, 8), x, h + 3.72, z, 0xd8b050);
  cross(x, h + 3.9, z);
  solid(x, z, 3.8, 3.8, h + 3);
}

/* ---------- great houses of prayer ---------- */
function greatChurch(x, z, way, opt = {}) {
  const w = opt.w || 14, d = opt.d || 20, h = opt.h || 9, color = opt.color || 0xeadfc4, tile = opt.tile || 0xa8543a;
  const [nx, nz] = way, face = Math.atan2(nx, nz), P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  (mapShapes.pray ||= []).push({ x, z, kind: 'church', way, w, d, h });
  hall(x, z, w, d, h, way, 'church', color);
  const rise = tileRoof(x, z, w + 0.2, d + 0.2, h + 0.34, tile, d >= w);
  // an apse behind the altar
  const [ax, az] = P(0, d / 2 + 1.5), ar = Math.min(w * 0.32, 3.4);
  if (fromRoad(ax, az) > 4 && !Terrain.wet(ax, az)) {
    add('stone', cyl(ar, ar, h * 0.72, 14), ax, h * 0.36, az, color);
    add('plain', new THREE.ConeGeometry(ar * 1.14, 2.2, 14), ax, h * 0.72 + 1.1, az, tile);
  }
  // eaves cornice under the roof, and buttresses between the windows
  add('stone', box(w + 0.7, 0.26, d + 0.7), x, h + 0.18, z, STONE2, face);
  for (const s of [-1, 1]) {
    for (const k of [-0.34, -0.17, 0, 0.17, 0.34]) {
      const [bx, bz] = P(s * (w / 2 + 0.28), k * d);
      add('stone', box(0.5, h * 0.82, 0.66), bx, h * 0.41, bz, STONE2, face);
      add('stone', box(0.6, 0.7, 0.66), bx, 0.35, bz, STONE, face);
    }
  }
  // tall lancet windows down both sides, with stone arches and leading
  for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) {
    const [wx, wz] = P(s * (w / 2 + 0.04), k * d * 0.15);
    add('plain', box(0.16, 1.9, 0.9), wx, h * 0.55, wz, 0x2a1d12, face);
    if (HD) {
      add('plain', box(0.14, 1.4, 0.62), wx, h * 0.55, wz, (k & 1) ? 0x35507a : 0x6a3a4a, face);
      add('stone', new THREE.TorusGeometry(0.45, 0.11, 4, 10, Math.PI), wx, h * 0.55 + 0.95, wz, STONE2, face);
      for (const lk of [-0.2, 0.2]) add('plain', box(0.18, 1.4, 0.05), wx, h * 0.55, wz + lk, 0x241c14, face);
    }
  }
  // the west front: gabled portal with a round window, doors folded open, steps
  { const [px, pz] = P(0, -(d / 2 + 0.04));
    if (fromRoad(px, pz) > 2.2) {
      add('plain', box(2.6, 4.2, 0.14), px, 2.1, pz, 0x241c14, face);
      add('stone', new THREE.TorusGeometry(1.4, 0.28, 6, 14, Math.PI), px, 4.2, pz, STONE2, face);
      for (const s of [-1, 1]) { const [jx, jz] = P(s * 1.5, -(d / 2 + 0.12)); add('stone', box(0.36, 4.2, 0.4), jx, 2.1, jz, STONE2, face); }
      add('stone', box(3.6, 0.34, 0.5), px, 5.75, pz, STONE2, face);
      for (const s of [-1, 1]) { const [dx2, dz2] = P(s * 0.58, -(d / 2 + 0.1)); add('wood', box(1.1, 3.5, 0.16), dx2, 1.8, dz2, 0x5a3a1c, face); }
      add('wood', box(2.0, 0.16, 0.3), px, 4.25, pz, 0x5a3a1c, face);
      add('plain', cyl(0.62, 0.62, 0.12, 14).rotateX(Math.PI / 2), px, h * 0.74, pz, 0x2a1d12, face);
      add('stone', new THREE.TorusGeometry(0.66, 0.13, 5, 14), px, h * 0.74, pz, STONE2, face);
      for (let k = 0; k < 3; k++) add('stone', box(3.6 + k * 0.3, 0.18, 0.7), px, 0.09, pz - 0.4 - k * 0.3, 0xd8c8a4, face);
      for (let k = 0; k < 5; k++) { const th = Math.PI * (k + 0.5) / 5; const vg = box(0.32, 0.34, 0.44); vg.rotateZ(th - Math.PI / 2); const [vx, vz] = P(-Math.cos(th) * 1.22, -(d / 2 + 0.1)); add('stone', vg, vx, 4.2 + Math.sin(th) * 1.22, vz, 0xe8d8b4, face); }
    }
  }
  // a bell tower beside the door
  const side = opt.side ?? 1, [tx, tz] = P(side * (w / 2 + 2.5), -(d * (opt.towerAt ?? 0.34)));
  if (opt.tower !== 0 && fromRoad(tx, tz) > 3 && !Terrain.wet(tx, tz)) bellTowerAt(tx, tz, h + (opt.tower ?? 7), color, tile);
  if (opt.dome) drumDome(x, z, h + 0.34 + rise * 0.6, Math.min(w, d) * 0.21, opt.dome);
  mapShapes.big.push({ x, z, w: w + 2, d: d + 2, c: '#9a8a78', a: face });
}

function greatMosque(x, z, way, opt = {}) {
  const w = opt.w || 15, d = opt.d || 19, h = opt.h || 8, color = opt.color || PALE, dc = opt.dome || 0x6f9a90;
  const [nx, nz] = way, face = Math.atan2(nx, nz), P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  (mapShapes.pray ||= []).push({ x, z, kind: 'mosque', way, w, d, h });
  hall(x, z, w, d, h, way, 'mosque', color);
  add('stone', box(w + 0.6, 0.28, d + 0.6), x, h - 0.05, z, STONE2, face);
  drumDome(x, z, h + 0.35, Math.min(w, d) * 0.3, dc);
  // the prayer hall front: a tiled portal, arched doors and windows, steps
  { const [px, pz] = P(0, -(d / 2 + 0.05));
    if (fromRoad(px, pz) > 2.2) {
      add('plain', box(2.3, 3.6, 0.14), px, 1.8, pz, 0x2a1d12, face);
      add('tile', box(3.6, 0.5, 0.18), px, 4.05, pz, 0xffffff, face);
      add('stone', new THREE.TorusGeometry(1.3, 0.24, 6, 14, Math.PI), px, 3.6, pz, STONE2, face);
      for (const s of [-1, 1]) { const [jx, jz] = P(s * 1.42, -(d / 2 + 0.14)); add('stone', box(0.36, 3.7, 0.44), jx, 1.85, jz, STONE2, face); }
      for (const s of [-1, 1]) for (const k of [-0.3, 0.3]) {
        const [wx, wz] = P(s * (w * 0.27 + k * 3), -(d / 2 + 0.05));
        add('plain', box(0.56, 1.4, 0.12), wx, 3.4, wz, 0x2a1d12, face);
        add('stone', new THREE.TorusGeometry(0.3, 0.08, 4, 8, Math.PI), wx, 4.1, wz, STONE2, face);
        add('stone', box(0.74, 0.1, 0.22), wx, 2.64, wz, STONE2, face);
      }
      for (let k = 0; k < 3; k++) add('stone', box(3.4 + k * 0.3, 0.16, 0.7), px, 0.08, pz - 0.4 - k * 0.3, 0xd8c8a4, face);
    }
  }
  if (HD) for (const s of [-1, 1]) for (const k of [-0.36, -0.18, 0, 0.18, 0.36]) {   // tall side windows
    const [wx, wz] = P(s * (w / 2 + 0.04), k * d);
    add('plain', box(0.16, 1.6, 0.75), wx, h * 0.6, wz, 0x2a1d12, face);
    add('stone', new THREE.TorusGeometry(0.38, 0.1, 4, 8, Math.PI), wx, h * 0.6 + 0.8, wz, STONE2, face);
  }
  // a paved court in front, arcades on three sides, and a fountain to wash in
  const c = opt.court ?? 7.5, [cx, cz] = P(0, -(d / 2 + c));
  add('paving', box(w + 4, 0.06, c * 2), cx, 0.04, cz, 0xd8c39a, face);
  arcade(...P(0, -(d / 2 + 2 * c - 0.7)), w + 4, face, 3.3);
  for (const s of [-1, 1]) {
    const [sx, sz] = P(s * (w / 2 + 2), -(d / 2 + c));
    arcade(sx, sz, c * 2 - 1.4, Math.atan2(-nz, nx), 3.3);
    if (s > 0) { const [mx, mz] = P(s * (w / 2 + 2.6), -(d / 2 + 0.6)); if (fromRoad(mx, mz) > 3 && !Terrain.wet(mx, mz)) minaretAt(mx, mz, opt.minaret || h + 8, color, dc); }
  }
  sabil(cx, cz, Math.min(2.2, w * 0.15));
  mapShapes.big.push({ x, z, w: w + 2, d: d + 2, c: '#8a8f96', a: face });
}

function greatSynagogue(x, z, way, opt = {}) {
  const w = opt.w || 12, d = opt.d || 17, h = opt.h || 8, color = opt.color || 0xeadfc4;
  const [nx, nz] = way, face = Math.atan2(nx, nz), P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  (mapShapes.pray ||= []).push({ x, z, kind: 'synagogue', way, w, d, h });
  hall(x, z, w, d, h, way, 'synagogue', color);
  drumDome(x, z, h + 0.35, Math.min(w, d) * 0.26, opt.dome || 0xe8dcc0, 0.8);
  // an arcaded porch and arched windows
  const [px, pz] = P(0, -(d / 2 + 2.2));
  add('stone', box(w * 0.72, 0.32, 4.2), px, h * 0.74, pz, STONE2, face);
  for (const s of [-1, 0, 1]) {
    const [qx, qz] = P(s * w * 0.24, -(d / 2 + 3.4));
    add('marble', cyl(0.24, 0.28, h * 0.74, 10), qx, h * 0.37, qz, 0xf0e2c4); solid(qx, qz, 0.6, 0.6, h * 0.74);
  }
  for (const s of [-1, 1]) for (const k of [-0.3, 0, 0.3]) { const [wx, wz] = P(s * (w / 2 + 0.04), k * d * 0.5); add('plain', box(0.16, 1.6, 0.8), wx, h * 0.55, wz, 0x2a1d12, face); }
  mapShapes.big.push({ x, z, w: w + 2, d: d + 2, c: '#9a8a78', a: face });
}

/* The Haram al-Khalil at Hebron: a massive stone enclosure over the cave of Machpelah, with a mosque and
   domed tombs within, and minarets at the corners. */
function haram(x, z, way, opt = {}) {
  const [nx, nz] = way, face = Math.atan2(nx, nz), P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  const W = 34, D = 26, H = 6.5, wall = (a, b, w, d) => {
    const [px, pz] = P(a, b);
    block('stone', px, pz, w, H, d, 0xe2d2a8, face);
    merlons(px, pz, Math.max(w, d), w >= d ? face : Math.atan2(-nz, nx), H, Math.min(w, d), STONE);
  };
  wall(0, D / 2, W, 1.8); wall(-W / 2, 0, 1.8, D); wall(W / 2, 0, 1.8, D);
  const gap = 5;
  for (const s of [-1, 1]) wall(s * (gap + (W / 2 - gap) / 2), -D / 2, W / 2 - gap, 1.8);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const [px, pz] = P(s * W / 2, t * D / 2); add('stone', box(3.8, H + 1.4, 3.8), px, (H + 1.4) / 2, pz, 0xe8d8b0, face); }
  add('paving', box(W - 3.6, 0.06, D - 3.6), x, 0.04, z, 0xd8c8a4, face);
  // the mosque toward the back of the court
  const [hx, hz] = P(0, D / 2 - 8.6);
  (mapShapes.pray ||= []).push({ x: hx, z: hz, kind: 'mosque', way, w: 16, d: 12, h: 8 });
  hall(hx, hz, 16, 12, 8, way, 'mosque', 0xe6d6b0);
  drumDome(hx, hz, 8.35, 4.2, 0x6f9a90);
  // domed tombs at the front, minarets at the corners
  for (const s of [-1, 1]) { const [tx, tz] = P(s * 11.5, -D / 2 + 5); block('stone', tx, tz, 5, 4, 5, 0xe6d6b0, face); dome('lead', tx, 4, tz, 2.5, 0x6f9a90); }
  for (const s of [-1, 1]) { const [mx, mz] = P(s * (W / 2 + 0.4), -D / 2 - 0.4); if (fromRoad(mx, mz) > 3) minaretAt(mx, mz, 17, 0xe6d6b0); }
  sabil(...P(0, -D / 2 + 7), 1.8);
  mapShapes.big.push({ x, z, w: W + 2, d: D + 2, c: '#c9b48a', a: face });
}

/* ---------- keeps and merchant houses ---------- */
function keep(x, z, w = 9, h = 18, color = STONE2, flag = 0xb02a20) {
  block('stone', x, z, w, h, w, color);
  // battered plinth and string courses
  add('stone', box(w + 1.0, 1.5, w + 1.0), x, 0.75, z, STONE);
  add('stone', box(w + 0.5, 0.3, w + 0.5), x, 1.55, z, STONE2);
  add('stone', box(w + 0.3, 0.28, w + 0.3), x, h * 0.48, z, STONE);
  add('stone', box(w + 0.45, 0.26, w + 0.45), x, h - 1.35, z, STONE);
  // corbels under the parapet on all four sides
  for (const s of [-1, 1]) for (let k = -w / 2 + 0.6; k <= w / 2 - 0.5; k += 1.05) {
    add('stone', box(0.34, 0.4, 0.5), x + k, h - 1.02, z + s * (w / 2 + 0.12), STONE2);
    add('stone', box(0.5, 0.4, 0.34), x + s * (w / 2 + 0.12), h - 1.02, z + k, STONE2);
  }
  add('stone', box(w + 0.8, 0.5, w + 0.8), x, h + 0.25, z, STONE);
  for (const s of [-1, 1]) {
    merlons(x, z + s * w / 2, w, 0, h + 0.5, 0.55, STONE);
    merlons(x + s * w / 2, z, w, Math.PI / 2, h + 0.5, 0.55, STONE);
  }
  // corner turrets rising above the battlements
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tx = x + sx * (w / 2 - 0.3), tz = z + sz * (w / 2 - 0.3);
    add('stone', cyl(1.25, 1.55, 3.0, 12), tx, h + 0.8, tz, color);
    add('stone', cyl(1.38, 1.38, 0.3, 12), tx, h + 2.4, tz, STONE);
    add('stone', new THREE.ConeGeometry(1.4, 2.0, 12), tx, h + 3.55, tz, 0x5a6270);
  }
  // the way in: a deep arch with a studded double door and an iron portcullis above
  add('plain', box(2.0, 3.2, 0.16), x, 1.7, z + w / 2 + 0.06, 0x1e1612);
  add('stone', new THREE.TorusGeometry(1.05, 0.24, 6, 14, Math.PI), x, 3.3, z + w / 2 + 0.12, STONE);
  for (const s of [-1, 1]) add('stone', box(0.34, 3.3, 0.36), x + s * 1.2, 1.65, z + w / 2 + 0.12, STONE);
  for (const s of [-1, 1]) {
    add('wood', box(0.86, 2.9, 0.16), x + s * 0.44, 1.52, z + w / 2 + 0.14, 0x5a3a1c);
    for (const y of [0.8, 1.9, 2.7]) {
      add('plain', box(0.88, 0.12, 0.18), x + s * 0.44, y, z + w / 2 + 0.16, 0x2e2c2a);
      add('plain', new THREE.SphereGeometry(0.045, 5, 4), x + s * 0.2, y, z + w / 2 + 0.24, 0x8a8680);
      add('plain', new THREE.SphereGeometry(0.045, 5, 4), x + s * 0.7, y, z + w / 2 + 0.24, 0x8a8680);
    }
  }
  for (let k = 0; k < 5; k++) add('plain', box(0.12, 0.78, 0.12), x - 0.72 + k * 0.36, 4.82, z + w / 2 + 0.14, 0x3a3632);
  add('plain', box(1.9, 0.12, 0.14), x, 4.6, z + w / 2 + 0.14, 0x3a3632);
  add('wood', box(2.7, 0.26, 0.6), x, 3.75, z + w / 2 + 0.26, 0x4a2e18);
  // tall arrow loops with stone surrounds, and cross-shaped loopholes
  for (const s of [-1, 1]) for (const k of [-0.3, 0.3]) {
    add('plain', box(0.28, 1.25, 0.1), x + k * w, h * 0.7, z + s * (w / 2 + 0.03), 0x231810);
    add('plain', box(0.1, 1.25, 0.28), x + s * (w / 2 + 0.03), h * 0.7, z + k * w, 0x231810);
    add('stone', box(0.56, 0.14, 0.2), x + k * w, h * 0.7 - 0.7, z + s * (w / 2 + 0.06), STONE);
    add('stone', box(0.2, 0.14, 0.56), x + s * (w / 2 + 0.06), h * 0.7 - 0.7, z + k * w, STONE);
    add('stone', box(0.56, 0.14, 0.2), x + k * w, h * 0.7 + 0.7, z + s * (w / 2 + 0.06), STONE);
    add('stone', box(0.2, 0.14, 0.56), x + s * (w / 2 + 0.06), h * 0.7 + 0.7, z + k * w, STONE);
  }
  // the banner of the garrison on a pole above the battlements
  add('wood', cyl(0.07, 0.09, 4.2, 6), x, h + 2.3, z, 0x5a3a1c);
  add('cloth', box(0.08, 1.55, 1.8), x + 0.92, h + 3.85, z, flag);
  add('cloth', box(0.09, 0.34, 1.35), x + 0.92, h + 3.55, z, 0xe0c060);
  add('cloth', box(0.07, 0.5, 0.4), x + 1.9, h + 4.2, z, flag);
  if (HD) {   // a lantern over the door and quoins down the corners
    add('wood', box(0.08, 0.08, 0.55), x + 1.7, 4.9, z + w / 2 + 0.28, 0x30241a);
    add('lamp', ball(0.13, 8), x + 1.7, 4.72, z + w / 2 + 0.5, 0xffb050);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = 0.9; y < h - 1.6; y += 1.5) {
      const odd = Math.round(y * 2 / 1.5) & 1;
      add('stone', box(odd ? 1.0 : 0.62, 0.42, 0.34), x + sx * (w / 2 - (odd ? 0.4 : 0.22)), y, z + sz * (w / 2 + 0.02), STONE);
      add('stone', box(0.34, 0.42, odd ? 1.0 : 0.62), x + sx * (w / 2 + 0.02), y, z + sz * (w / 2 - (odd ? 0.4 : 0.22)), STONE);
    }
  }
  mapShapes.big.push({ x, z, w, d: w, c: '#a89272' });
}

// a merchant house of Genoa, Venice or Pisa: arcaded base, upper windows, awning, a tower with the company's colours
function fondaco(x, z, way, color = 0xd9c49a, accent = 0x8a2a24) {
  const [nx, nz] = way, face = Math.atan2(nx, nz), w = 12, d = 15, h = 10;
  const P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  cell(x, z, w, d, h, way, color, 'stone');
  add('stone', box(w + 0.6, 0.4, d + 0.6), x, h + 0.2, z, STONE2, face);
  for (const s of [-1, 1]) add('stone', box(w + 0.6, 0.7, 0.5), ...(() => { const [px, pz] = P(0, s * (d / 2 + 0.05)); return [px, h + 0.75, pz]; })(), STONE2, face);
  add('stone', box(w + 0.6, 0.3, 0.9), ...(() => { const [px, pz] = P(0, -d / 2 - 0.1); return [px, 4.35, pz]; })(), STONE2, face);
  // three arches on the ground floor
  for (const a of [-4.2, 4.2]) {
    const [px, pz] = P(a, -(d / 2 + 0.08));
    add('plain', box(2.2, 3.1, 0.16), px, 1.65, pz, 0x2a1d12, face);
    add('stone', new THREE.TorusGeometry(1.15, 0.2, 5, 12, Math.PI), px, 3.2, pz, STONE2, face);
    for (const s of [-1, 1]) { const [cx2, cz2] = P(a + s * 1.3, -(d / 2 + 0.08)); add('stone', box(0.34, 3.2, 0.34), cx2, 1.6, cz2, STONE2, face); }
  }
  // two rows of windows upstairs, with coloured shutters
  for (const row of [5.5, 8.0]) for (let k = -2; k <= 2; k++) {
    const [wx, wz] = P(k * 2.2, -(d / 2 + 0.06));
    add('plain', box(0.95, 1.35, 0.12), wx, row, wz, 0x2a1d12, face);
    add('stone', box(1.3, 0.14, 0.2), wx, row - 0.78, wz, STONE2, face);
    for (const s of [-1, 1]) { const [sx, sz] = P(k * 2.2 + s * 0.66, -(d / 2 + 0.09)); add('wood', box(0.42, 1.35, 0.08), sx, row, sz, accent, face); }
  }
  for (const s of [-1, 1]) for (const k of [-3.6, 0, 3.6]) for (const row of [5.5, 8.0]) {
    const [wx, wz] = P(s * (w / 2 + 0.04), k);
    add('plain', box(0.14, 1.3, 0.9), wx, row, wz, 0x2a1d12, face);
  }
  // a tower at the back corner
  const [tx, tz] = P(w / 2 - 1.7, d / 2 - 1.7);
  block('stone', tx, tz, 4.6, h + 5, 4.6, color, face);
  add('stone', box(5.2, 0.4, 5.2), tx, h + 5.15, tz, STONE2, face);
  // a striped awning over the arcade
  for (let i = -3; i <= 3; i++) { const [ax, az] = P(i * 1.85, -(d / 2 + 1.7)); add('cloth', box(1.86, 0.08, 3.2), ax, 4.25, az, i & 1 ? 0xe8dcc0 : accent, face); }
  for (const a of [-6.2, 6.2]) { const [px, pz] = P(a, -(d / 2 + 3.1)); add('wood', cyl(0.09, 0.11, 3.3, 6), px, 2.6, pz, 0x6a4424); solid(px, pz, 0.4, 0.4, 4.2); }
  mapShapes.big.push({ x, z, w: w + 2, d: d + 2, c: '#b09a78', a: face });
}

/* ---------- workshops, markets and waterworks ---------- */
function prop(x, z, what) {   // packs and jars standing on the ground of a building
  const gy = ground(x, z);
  if (what === 'barrel') { add('wood', cyl(0.34, 0.34, 0.9, 10), x, 0.45, z, 0x7a5a34); solid(x, z, 0.68, 0.68, gy + 0.9); return; }
  if (what === 'crate') { add('wood', box(0.8, 0.8, 0.8), x, 0.4, z, 0x9a7a4a, 0.3); solid(x, z, 0.85, 0.85, gy + 0.8); return; }
  if (what === 'jar') {
    for (let i = 0; i < 3; i++) add('plain', new THREE.LatheGeometry([[0, 0], [0.12, 0.02], [0.2, 0.25], [0.14, 0.5], [0.07, 0.58], [0.1, 0.65]].map(p => new THREE.Vector2(...p)), 8), x + (i - 1) * 0.5, 0, z + (i % 2) * 0.3, [0xb0643a, 0x9a5430, 0xc08050][i]);
    solid(x, z + 0.15, 1.4, 0.75, gy + 0.65);
    return;
  }
  for (const [dx, dy, dz, c] of [[0, 0.22, 0, 0xc9b088], [0.55, 0.22, 0.1, 0xb59a6a], [0.25, 0.55, 0.05, 0xa8905c]]) add('cloth', ball(0.32, 10).scale(1, 0.75, 0.9), x + dx, dy, z + dz, c, 0.4);
  solid(x + 0.25, z + 0.05, 1.1, 0.9, gy + 0.8);
}

// Nabulsi soap: domed stone boiling house, copper cauldron, racks of pale soap drying in rows
function soapWorks(x, z) {
  const h = 5, d = 10;
  cell(x, z - 2, 14, d, h, [0, 1], 0xe2cda4, 'stone');
  for (const dx of [-4.4, 0, 4.4]) {
    add('stone', cyl(2.2, 2.4, 1.3, 12), x + dx, h + 0.65, z - 2, 0xdcc398);
    dome('plaster', x + dx, h + 1.3, z - 2, 1.9, 0xf0e2c2, 0.8);
  }
  add('plain', box(1.4, 4.5, 1.4), x - 6.4, h + 3.6, z - 5.6, 0x8a7a68);
  add('plain', box(1.9, 0.4, 1.9), x - 6.4, h + 5.9, z - 5.6, 0x5a5048);
  const cx = x + 7.6, cz = z + 3;
  if (fromRoad(cx, cz) > 4 && !Terrain.wet(cx, cz)) {
    add('stone', cyl(1.6, 1.8, 0.5, 12), cx, 0.25, cz, 0x8a7a68);
    add('gold', cyl(1.25, 1.1, 1.2, 14), cx, 1.1, cz, 0x9a7a3c);
    add('plain', cyl(1.3, 1.3, 0.08, 14), cx, 1.74, cz, 0x6a5a2a);
    add('lamp', ball(0.3, 8), cx, 0.3, cz + 1.7, 0xffa030);
    solid(cx, cz, 3.4, 3.4, 1.8);
  }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const rx = x - 7 + c * 4.2, rz = z + 8.6 + r * 2.2;
    if (fromRoad(rx, rz) < 4.5 || Terrain.wet(rx, rz)) continue;
    add('wood', box(3.6, 0.14, 0.9), rx, 0.72, rz, 0x8a6a42);
    for (const s of [-1.6, 1.6]) add('wood', cyl(0.07, 0.08, 1.5, 6), rx + s, 0.75, rz, 0x6a4424);
    for (let b = 0; b < 5; b++) add('plain', box(0.55, 0.18, 0.42), rx - 1.2 + b * 0.6, 0.9, rz, b & 1 ? 0xe8dcc0 : 0xdcd0b4);
    solid(rx, rz, 3.6, 0.9, 1.0);
  }
  mapShapes.big.push({ x, z: z + 2, w: 16, d: 18, c: '#b8a078' });
}

// Hebron glass: a domed furnace house with a glowing mouth and objects cooling on a bench
function glassWorks(x, z) {
  const h = 4.5, d = 9;
  cell(x, z, 12, d, h, [0, 1], 0xd9c49a, 'stone');
  dome('plaster', x - 3.2, h, z, 2.5, 0xe8d6b0, 0.9);
  dome('plaster', x + 3.2, h, z, 2.1, 0xe8d6b0, 0.9);
  add('plain', box(0.9, 3.4, 0.9), x + 5.2, h + 4.2, z - 3.4, 0x8a7a68);
  add('plain', box(2.1, 1.5, 0.2), x - 1.6, 0.85, z + d / 2 + 0.05, 0x2a1d12);
  add('lamp', box(1.5, 1.0, 0.14), x - 1.6, 0.8, z + d / 2 + 0.12, 0xffa030);
  add('stone', new THREE.TorusGeometry(0.82, 0.18, 5, 12, Math.PI), x - 1.6, 1.6, z + d / 2 + 0.08, STONE2);
  for (let i = 0; i < 9; i++) {
    const gx = x - 4.6 + i * 1.15, gz = z + 7.4;
    if (fromRoad(gx, gz) < 4) continue;
    add('wood', box(1.0, 0.14, 0.8), gx, 0.72, gz, 0x8a6a42);
    add('plain', new THREE.LatheGeometry([[0, 0], [0.11, 0.02], [0.17, 0.24], [0.09, 0.42], [0.05, 0.52], [0.07, 0.6]].map(p => new THREE.Vector2(...p)), 8), gx, 0.8, gz, [0x2f6a7a, 0x3a7a5a, 0x4a8a9a, 0x6aa8a0, 0x1f4a6a][i % 5]);
    solid(gx, gz, 1.0, 0.8, 0.9);
  }
  for (const [dx, dz] of [[-6, 5], [-6.8, 6.2]]) { add('plain', cyl(0.5, 0.38, 0.9, 10), x + dx, 0.45, z + dz, 0xa89070); solid(x + dx, z + dz, 0.95, 0.95, ground(x + dx, z + dz) + 0.9); }
  mapShapes.big.push({ x, z: z + 2, w: 14, d: 17, c: '#b8a078' });
}

// clay kilns and a shed of jars drying in rows
function potteryWorks(x, z) {
  const clay = 0xb07a52;
  for (const [dx, dz, r, h] of [[-5, -3, 2.4, 3.2], [0, -4, 2.8, 3.6], [5, -3, 2.2, 3]]) {
    const px = x + dx, pz = z + dz;
    add('plain', cyl(r, r * 1.12, h, 12), px, h / 2, pz, clay);
    dome('plain', px, h, pz, r * 0.98, 0xa06a44, 0.75);
    add('lamp', box(0.75, 0.7, 0.16), px, 0.4, pz + r * 1.03, 0xff8a28);
    solid(px, pz, r * 2, r * 2, h + r * 0.5);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { add('wood', cyl(0.12, 0.14, 3, 6), x + s * 5.6, 1.5, z + 5.4 + t * 2.4, 0x6a4424); solid(x + s * 5.6, z + 5.4 + t * 2.4, 0.35, 0.35, 3); }
  add('cloth', box(12.4, 0.08, 5.8), x, 3.05, z + 5.4, 0xcbb894);
  add('wood', cyl(0.5, 0.5, 0.16, 12), x - 2.4, 0.95, z + 5.4, 0x8a6a42);
  add('wood', cyl(0.18, 0.22, 0.8, 8), x - 2.4, 0.5, z + 5.4, 0x6a4424);
  solid(x - 2.4, z + 5.4, 1.2, 1.2, 1.0);
  for (let i = 0; i < 7; i++) {
    const jx = x - 3.9 + i * 1.3, jz = z + 4.6 + (i % 2) * 1.4;
    if (fromRoad(jx, jz) < 4) continue;
    add('plain', new THREE.LatheGeometry([[0, 0], [0.14, 0.02], [0.24, 0.3], [0.2, 0.55], [0.1, 0.68], [0.13, 0.76]].map(p => new THREE.Vector2(...p)), 9), jx, 0.02, jz, i % 3 ? 0xb0643a : 0xc07a48);
    solid(jx, jz, 0.65, 0.65, ground(jx, jz) + 0.8);
  }
  mapShapes.big.push({ x, z, w: 16, d: 18, c: '#b07a52' });
}

function oilPress(x, z) {
  cell(x, z - 2, 8, 7, 4.2, [0, 1], 0xe0cda4, 'stone');
  add('stone', box(9, 0.3, 8), x, 4.35, z - 2, STONE2);
  const sx = x + 5.5, sz = z + 3;
  if (fromRoad(sx, sz) > 4 && !Terrain.wet(sx, sz)) {
    add('stone', new THREE.TorusGeometry(1.4, 0.42, 8, 18).rotateX(Math.PI / 2), sx, 0.42, sz, 0xc9b48a);
    add('stone', cyl(1.3, 1.3, 0.12, 16), sx, 0.2, sz, 0xb8a078);
    add('stone', cyl(0.6, 0.6, 0.9, 14).rotateZ(Math.PI / 2), sx, 0.95, sz, 0xa8905c);
    add('wood', cyl(0.09, 0.09, 3.6, 6), sx, 1.2, sz, 0x6a4424);
    solid(sx, sz, 3.6, 3.6, 1.4);
  }
  for (const [dx, dz, col] of [[-5.2, 3, 0x4a3a22], [-6.2, 4, 0x2a2a1e], [-5.8, 5.4, 0x5a4a2a]]) { add('wood', cyl(0.42, 0.34, 0.5, 10), x + dx, 0.25, z + dz, 0xa8803c); add('plain', ball(0.3, 8), x + dx, 0.5, z + dz, col); solid(x + dx, z + dz, 0.85, 0.85, ground(x + dx, z + dz) + 0.8); }
  for (let i = 0; i < 4; i++) { add('plain', new THREE.LatheGeometry([[0, 0], [0.16, 0.02], [0.28, 0.35], [0.2, 0.62], [0.09, 0.72], [0.12, 0.8]].map(p => new THREE.Vector2(...p)), 9), x - 5.5 + i * 0.9, 0.02, z + 6.4, 0x9a6a3a); solid(x - 5.5 + i * 0.9, z + 6.4, 0.7, 0.7, ground(x - 5.5 + i * 0.9, z + 6.4) + 0.85); }
  mapShapes.big.push({ x, z: z + 2, w: 16, d: 14, c: '#b8a078' });
}

// an open fish market: striped awning, slabs of silver fish on wooden tables
function fishMarket(x, z, color = 0x2f5573) {
  const w = 11, d = 6;
  for (const [s, t] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { add('wood', cyl(0.09, 0.11, 3.2, 6), x + s * (w / 2 - 0.4), 1.6, z + t * (d / 2 - 0.3), 0x6a4424); solid(x + s * (w / 2 - 0.4), z + t * (d / 2 - 0.3), 0.3, 0.3, 3.2); }
  for (let i = 0; i < 7; i++) add('cloth', box(w / 7 + 0.02, 0.08, d + 1.4), x - w / 2 + (i + 0.5) * w / 7, 3.25, z, i & 1 ? 0xe8dcc0 : color);
  for (let i = 0; i < 3; i++) {
    const tx = x - 3.4 + i * 3.4, tz = z;
    add('wood', box(2.9, 0.12, 1.5), tx, 0.9, tz, 0x8a6a42);
    for (const s of [-1.2, 1.2]) add('wood', box(0.12, 0.85, 1.3), tx + s, 0.45, tz, 0x6a4424);
    for (let k = 0; k < 5; k++) add('plain', ball(0.16, 8).scale(0.55, 35 / 100, 1.5), tx - 0.9 + k * 0.45, 1.0, tz + (k % 2 ? 0.3 : -0.25), k % 3 ? 0x9ab0b8 : 0xc0c8c8, 0.3 * (k - 2));
    solid(tx, tz, 2.9, 1.4, 1.0);
  }
  for (const [dx, dz] of [[w / 2 + 0.8, 1.2], [w / 2 + 1.4, -0.4], [-w / 2 - 0.9, 0.9]]) {
    add('wood', cyl(0.42, 0.34, 0.42, 10), x + dx, 0.21, z + dz, 0xb08a48);
    for (let k = 0; k < 4; k++) add('plain', ball(0.12, 6).scale(0.5, 0.4, 1.4), x + dx + (k - 1.5) * 0.13, 0.44, z + dz, 0x9ab0b8, k);
    solid(x + dx, z + dz, 0.95, 0.95, ground(x + dx, z + dz) + 0.6);
  }
  mapShapes.big.push({ x, z, w: w + 2, d: d + 2, c: '#8a7a62' });
}

// a bath house or hot spring: small domes, steam vents, and a bathing pool before the door
function bathHouse(x, z, spring = true, color = 0xd9c49a) {
  const h = 5;
  const c = cell(x, z - 2, 13, 11, h, [0, 1], color, 'stone');
  c.put('water', new THREE.PlaneGeometry(4.2, 2.6).rotateX(-Math.PI / 2), 0, 0.6, 0.06, 0x4a8a90);
  c.put('stone', box(4.8, 0.22, 0.35), 0, 0.6, 0.14, 0xc9b48a);
  for (const s of [-1, 1]) c.put('wood', box(0.35, 0.5, 2.4), s * 3.8, 2.4, 0.28, 0x7a5030);
  drumDome(x - 3, z - 2, h + 0.04, 2.9, 0x8d97a0, 1.1);
  for (const dx of [1.8, 4.6]) { add('stone', cyl(1.5, 1.7, 1.4, 12), x + dx, h + 0.7, z - 3, color); dome('lead', x + dx, h + 1.4, z - 3, 1.35, 0x8d97a0); }
  add('plain', box(0.8, 3.2, 0.8), x - 5.6, h + 3.8, z - 6, 0x8a7a68);
  for (let i = 0; i < 3; i++) add('cloth', ball(0.5 - i * 0.1, 8), x - 5.6 + (i - 1) * 0.5, h + 5.7 + i * 0.7, z - 6 + i * 0.2, 0xe8e4dc);
  if (spring) {
    const pz = z + 8, r = 2.8;
    add('water', cyl(r, r, 0.12, 20), x, 0.12, pz, 0x4a8a90);
    add('stone', new THREE.TorusGeometry(r, 0.34, 6, 22).rotateX(Math.PI / 2), x, 0.25, pz, 0xc9b48a);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add('cloth', ball(0.45, 8), x + Math.sin(a) * r * 0.55, 1.2 + (i % 3) * 0.55, pz + Math.cos(a) * r * 0.55, 0xeeebe4); }
    solid(x, pz, r * 1.5, r * 1.5, 0.5);
  }
  mapShapes.big.push({ x, z: z + 2, w: 15, d: 21, c: '#b09a78' });
}

// a tower for pigeons: mud plaster, a flared top, rows of nesting holes and wooden perches
function pigeonTower(x, z, h = 8, color = 0xd2b688) {
  block('plaster', x, z, 4, h, 4, color);
  add('wood', box(5.6, 0.3, 5.6), x, h + 0.15, z, 0x6a4424);
  add('plaster', box(4.4, 2.4, 4.4), x, h + 1.5, z, color);
  add('wood', box(5, 0.24, 5), x, h + 2.75, z, 0x6a4424);
  for (let r = 0; r < 4; r++) for (const s of [-1, 1]) for (const u of [-1.2, 0, 1.2]) {
    add('plain', box(0.55, 0.38, 0.1), x + u, 1.3 + r * 1.5, z + s * 2.04, 0x2a1d12);
    add('plain', box(0.1, 0.38, 0.55), x + s * 2.04, 1.3 + r * 1.5, z + u, 0x2a1d12);
  }
  add('wood', cyl(0.06, 0.06, 2.4, 6), x, h + 4, z, 0x5a3a1c);
  add('cloth', box(1.0, 0.55, 0.05), x + 0.5, h + 4.8, z, 0x9b3224);
  solid(x, z, 4, 4, h + 2.8);
  mapShapes.big.push({ x, z, w: 4.6, d: 4.6, c: '#c9b28a' });
}

// an open stone reservoir with steps going down into the water
function tank(x, z, w, d, color = STONE) {
  // keep the water above the highest ground inside the basin, and the rim above the water on a slope
  let hi = -Infinity;
  for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) {
    const h = height(x + (i / 4 - 0.5) * (w - 1.4), z + (k / 4 - 0.5) * (d - 1.4));
    if (h > hi) hi = h;
  }
  const wy = Math.max(lift + 0.36, hi + 0.1), rim = (xx, zz, ww, dd) => block('stone', xx, zz, ww, Math.max(1.1, wy + 0.55 - footBase(xx, zz, ww, dd)), dd, color);
  add('water', new THREE.PlaneGeometry(w - 0.8, d - 0.8).rotateX(-Math.PI / 2), x, wy - lift, z, 0x3f7f86);
  rim(x, z - d / 2, w + 1, 1);
  rim(x, z + d / 2, w + 1, 1);
  rim(x - w / 2, z, 1, d - 1);
  rim(x + w / 2, z, 1, d - 1);
  for (let k = 0; k < 3; k++) add('stone', box(w * 0.5, 0.24, 1.2), x, (wy - lift) + 0.33 - k * 0.24, z - d / 2 + 1.6 + k * 1.2, 0xd4c090);
  mapShapes.big.push({ x, z, w: w + 1, d: d + 1, c: '#3f7f86' });
}

// a street of marble columns carrying a stone beam, as in a Roman city
function pillarStreet(x1, z1, x2, z2, n = 5) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx);
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0, px = x1 + dx * t, pz = z1 + dz * t;
    if (fromRoad(px, pz) < 4.5 || Terrain.wet(px, pz) || inHouse(px, pz, 1) || insideSolid(new THREE.Vector3(px, height(px, pz) + 0.5, pz), 0.8)) continue;
    add('marble', cyl(0.32, 0.42, 4.6, 10), px, 2.3, pz, 0xe4d6b8);
    add('marble', box(1.05, 0.3, 1.05), px, 4.75, pz, 0xe8dcc0, ang);
    add('marble', cyl(0.5, 0.36, 0.25, 10), px, 0.13, pz, 0xded0b0);
    solid(px, pz, 0.85, 0.85, 4.8);
    if (n > 1) add('marble', box(len / (n - 1) - 0.5, 0.42, 0.8), px + dx / (n - 1) * 0.5, 4.98, pz + dz / (n - 1) * 0.5, 0xded0b0, ang);
  }
}

// the domed tomb or shrine of a holy man, white against the dust
function tombDome(x, z, r = 2.6, color = 0xf0e2c2, accent = 0x2f7a6a) {
  add('stone', cyl(r, r * 1.06, 3.4, 8), x, 1.7, z, color);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    add('plain', box(r * 0.62, 1.9, 0.16), x + Math.sin(a) * r * 0.96, 1.05, z + Math.cos(a) * r * 0.96, 0x2a1d12, a);
    add('stone', box(0.35, 3.4, 0.35), x + Math.sin(a + Math.PI / 4) * r * 1.02, 1.7, z + Math.cos(a + Math.PI / 4) * r * 1.02, STONE2, a);
  }
  add('stone', cyl(r * 0.99, r * 1.0, 0.3, 8), x, 3.55, z, STONE2);
  dome('plaster', x, 3.7, z, r * 0.86, color, 1);
  add('gold', ball(0.2, 8), x, 3.7 + r * 0.86 + 0.25, z, 0xd8b050);
  add('cloth', box(0.06, 1.3, 0.9), x + r * 1.02, 2.6, z, accent);
  solid(x, z, r * 1.8, r * 1.8, 3.6);
}

// the spring house of Mary's Well, or any village spring: domed stone house, channel, stone basin
function wellHouse(x, z, opt = {}) {
  const color = opt.color || 0xe6d6b0, bz = z + 5.2, r = opt.r || 2.4;
  const c = cell(x, z - 1.6, 7.5, 5.5, 4.6, [0, 1], color, 'stone');
  c.put('water', cyl(0.9, 0.9, 0.08, 14), 0, 0.7, 0.48, 0x3f7f86);
  c.put('stone', new THREE.TorusGeometry(0.92, 0.16, 6, 14).rotateX(Math.PI / 2), 0, 0.7, 0.72, 0xc9b48a);
  drumDome(x, z - 1.6, 4.6, 2.5, opt.dome || 0x8d97a0, 0.9);
  const by = Math.max(0.34, ground(x, bz) + 0.14);   // keep the basin water above rising ground
  add('water', cyl(r, r, 0.1, 18), x, by, bz, 0x3f7f86);
  add('stone', new THREE.TorusGeometry(r, 0.32, 6, 20).rotateX(Math.PI / 2), x, by - 0.04, bz, 0xc9b48a);
  add('plain', box(0.9, 0.35, 2.4), x, 0.2, z + 2.4, 0x9aa4a8);
  for (const s of [-1, 1]) { add('stone', cyl(0.5, 0.4, 0.55, 10), x + s * (r + 1.2), 0.27, bz + 1.4, 0xc9b48a); solid(x + s * (r + 1.2), bz + 1.4, 0.9, 0.9, 0.55); }
  solid(x, bz, r * 1.7, r * 1.7, 0.45);
  mapShapes.big.push({ x, z: z + 1.5, w: 9, d: 14, c: '#b8a078' });
}

/* A khan or caravanserai: a walled court with a gatehouse, an arcade, a well, and packs of goods inside. */
function serai(x, z, way, color = 0xdcc8a0, accent = 0x2f7a6a) {
  const [nx, nz] = way, face = Math.atan2(nx, nz), P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  const W = 26, D = 22, H = 5.2, wall = (a, b, w, d) => { const [px, pz] = P(a, b); block('stone', px, pz, w, H, d, color, face); };
  wall(0, D / 2, W, 1.4); wall(-W / 2, 0, 1.4, D); wall(W / 2, 0, 1.4, D);
  for (const s of [-1, 1]) wall(s * (4.6 + (W / 2 - 4.6) / 2), -D / 2, W / 2 - 4.6, 1.4);
  // gatehouse above the entrance: the middle stands open so you can walk into the court
  for (const s of [-1, 1]) { const [px, pz] = P(s * 3.25, -D / 2); block('stone', px, pz, 3.1, H + 2.4, 2.2, color, face); }
  { const [lx, lz] = P(0, -D / 2); add('stone', box(9.6, H + 2.4 - 3.6, 2.2), lx, 3.6 + (H + 2.4 - 3.6) / 2, lz, color, face); }
  { const [px, pz] = P(0, -D / 2 - 1.12); add('stone', new THREE.TorusGeometry(1.55, 0.26, 5, 14, Math.PI), px, 3.6, pz, STONE2, face); add('cloth', box(3.2, 0.6, 0.08), px, H + 1.6, pz - 0.1, accent, face); }
  add('paving', box(W - 3.2, 0.06, D - 3.2), x, 0.04, z, 0xd0bb90, face);
  // arcade along the inside of the front wall, and a well in the court
  { const [ax, az] = P(0, -D / 2 + 3.4); arcade(ax, az, W * 0.7, face, 3.4); }
  well(...P(-1, 2));
  prop(...P(-7, 4), 'sack'); prop(...P(7, 5), 'jar'); prop(...P(-8, -4), 'crate'); prop(...P(8, -3), 'barrel');
  mapShapes.big.push({ x, z, w: W + 2, d: D + 2, c: '#c9b48a', a: face });
}

// the tiered half-round seats of a Roman theatre, with a columned stage before them
function theatre(x, z, r0 = 7) {
  for (let i = 0; i < 6; i++) add('marble', new THREE.CylinderGeometry(r0 + i * 1.7, r0 + i * 1.7, 0.6, 20, 1, true, 0, Math.PI), x, 0.35 + i * 0.55, z, i & 1 ? 0xe4d6b8 : 0xdacaa8, Math.PI / 2);
  add('paving', box(r0 * 2, 0.08, 6), x, 0.05, z + 3, 0xd8c8a4);
  block('stone', x, z + 6.4, r0 * 1.7, 4.6, 1.4, 0xe0d2b4);
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) {
    const px = x + i * 2, pz = z + 4.2 + s * 1.1;
    add('marble', cyl(0.22, 0.26, 4.0, 10), px, 2.0, pz, 0xf0e2c4); solid(px, pz, 0.55, 0.55, 4.0);
  }
  add('stone', box(r0 * 1.8, 0.3, 2.8), x, 4.15, z + 4.2, 0xe4d6b8);
  for (const dx of [-4.4, 0, 4.4]) {
    add('stone', box(0.9, 1.1, 0.9), x + dx, 0.9, z + 5.2, 0xd4c4a0);
    add('marble', cyl(0.34, 0.28, 1.8, 10), x + dx, 2.3, z + 5.2, 0xeee2c8);
    add('marble', ball(0.24, 10), x + dx, 3.35, z + 5.2, 0xeee2c8);
    solid(x + dx, z + 5.2, 0.95, 0.95, 3.4);
  }
  mapShapes.big.push({ x, z: z + 2, w: r0 * 3.2, d: r0 * 2 + 6, c: '#d8c8a4' });
}

// broken walls, fallen drums and a half-standing arch: what is left of an older city
function ruinSite(x, z, r = 12) {
  ruins(x, z, r, 14, 5);
  if (fromRoad(x, z) > 5 && !Terrain.wet(x, z)) {
    add('stone', box(1.1, 4.4, 1.1), x - 2.6, 2.2, z, DUSK);
    add('stone', box(1.1, 3.0, 1.1), x + 2.6, 1.5, z, DUSK);
    add('stone', new THREE.TorusGeometry(1.8, 0.34, 6, 12, Math.PI), x, 4.4, z, DUSK);
    solid(x - 2.6, z, 1.3, 1.3, 4.4); solid(x + 2.6, z, 1.3, 1.3, 3.0);
    for (const [dx, dz] of [[-1, 2.4], [2.2, 2.8], [0.2, 3.6]]) { add('marble', cyl(0.5, 0.5, 1.1, 12), x + dx, 0.55, z + dz, 0xd8c8a4, dx); solid(x + dx, z + dz, 1.0, 1.0, ground(x + dx, z + dz) + 1.1); }
  }
  mapShapes.big.push({ x, z, w: r * 1.8, d: r * 1.8, c: '#b8a078' });
}

// tents of a desert camp around a fire pit
function tentsAt(x, z, n = 5, color = 0x3a2e26) {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + 0.4, px = x + Math.sin(a) * 6, pz = z + Math.cos(a) * 8, turn = a + 0.5;
    if (fromRoad(px, pz) < 4 || Terrain.wet(px, pz)) continue;
    const c = i % 3 === 0 ? 0xd8c9a0 : color;
    for (const s of [-1, 1]) add('cloth', box(2.9, 0.09, 4.2).rotateZ(-0.62 * s), px + Math.cos(turn) * 1.18 * s, 0.88, pz - Math.sin(turn) * 1.18 * s, c, turn);
    for (const s of [-2, 2]) add('wood', cyl(0.06, 0.07, 1.8, 6), px - Math.sin(turn) * s, 0.9, pz - Math.cos(turn) * s, 0x5a3a1c);
    add('cloth', box(3.9, 0.05, 4.3), px, 0.04, pz, i & 1 ? 0x8a2f22 : 0x6a4a3a, turn);
    solid(px, pz, 4, 4, 1.5);
  }
  add('stone', cyl(0.9, 1.1, 0.25, 10), x, 0.12, z, 0x5a544c);
  add('lamp', ball(0.32, 8), x, 0.3, z, 0xffa030);
  for (const a of [0, 2.1, 4.2]) add('wood', cyl(0.05, 0.06, 1.7, 6), x + Math.sin(a) * 0.75, 0.85, z + Math.cos(a) * 0.75, 0x4a3018);
  add('plain', ball(0.38, 10).scale(1, 0.85, 1), x, 1.2, z, 0x3a3a3e);
  solid(x, z, 1.9, 1.9, ground(x, z) + 0.9);
}

/* ---------- the great buildings of Jordan, Syria and Iraq ---------- */
// a Roman temple: a high podium, a flight of steps and a front row of columns under a broken pediment
function temple(x, z, way, opt = {}) {
  const w = opt.w || 15, d = opt.d || 22, ph = opt.h || 2.2, ch = opt.colH || 7.2, color = opt.color || 0xe6d8b8;
  const [nx, nz] = way, face = Math.atan2(nx, nz), P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  const G = (a, b, wd, hg, dp, c = color) => { const [px, pz] = P(a, b); block('stone', px, pz, wd, hg, dp, c, face); };
  const A = (geo, a, b, y, c = 0xeee2c8, kind = 'marble') => { const [px, pz] = P(a, b); add(kind, geo, px, y, pz, c, face); };
  G(0, 0, w + 3, ph, d + 3, color);
  A(box(w + 3.6, 0.4, d + 3.6), 0, 0, ph + 0.2, STONE2, 'stone');
  for (let k = 0; k < 5; k++) A(box(w * 0.62, 0.34, 0.8), 0, -(d / 2 + 3.4 - k * 0.65), ph + 0.25 - k * 0.44, 0xe2d4b4, 'stone');
  const cols = opt.cols || 6;
  for (let i = 0; i < cols; i++) {
    const a = -w / 2 + i * (w / (cols - 1)), broken = opt.broken && i % 3 === 1, tall = broken ? ch * 0.4 : ch;
    A(cyl(0.42, 0.5, tall, 10), a, -(d / 2 + 0.5), ph + tall / 2 + 0.4, 0xeee2c8);
    if (!broken) A(box(1.2, 0.36, 1.2), a, -(d / 2 + 0.5), ph + ch + 0.58, 0xe4d6b8);
    const [px, pz] = P(a, -(d / 2 + 0.5)); solid(px, pz, 0.9, 0.9, ph + tall);
  }
  for (const s of [-1, 1]) for (let i = 1; i < 4; i++) {
    const tall = opt.broken && (i + (s > 0 ? 1 : 0)) % 2 ? ch * 0.45 : ch;
    A(cyl(0.4, 0.48, tall, 10), s * (w / 2 + 0.4), -(d / 2 - i * d / 4), ph + tall / 2 + 0.4, 0xeee2c8);
    const [px, pz] = P(s * (w / 2 + 0.4), -(d / 2 - i * d / 4)); solid(px, pz, 0.85, 0.85, ph + tall);
  }
  // the surviving half of the entablature and pediment over the front, and the roofless cella
  A(box(w * 0.66, 1.1, 1.7), -w * 0.12, -(d / 2 + 0.5), ph + ch + 1.3, 0xe0d2b4, 'stone');
  A(new THREE.ConeGeometry(w * 0.34, 1.8, 4).rotateY(Math.PI / 4), -w * 0.12, -(d / 2 + 0.5), ph + ch + 2.7, 0xdccdae, 'stone');
  G(0, d / 2 - 1.4, w * 0.66, ch * 0.7, 1.3, color);
  for (const s of [-1, 1]) G(s * w * 0.33, 1.2, 1.3, ch * 0.7, d * 0.5, color);
  mapShapes.big.push({ x, z, w: w + 4, d: d + 6, c: '#d8c8a4', a: face });
}

// the oval colonnaded plaza of a Roman city, with a column monument in the middle
function ovalPlaza(x, z, r = 13) {
  add('paving', new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(r * 1.35, 1, r), x, 0.06, z, 0xd8c8a4);
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, px = x + Math.sin(a) * r * 1.3, pz = z + Math.cos(a) * r * 0.96;
    if (Terrain.wet(px, pz)) continue;
    const tall = i % 5 === 2 ? 2.2 : 5.2;
    add('marble', cyl(0.34, 0.42, tall, 10), px, tall / 2 + 0.05, pz, 0xe6d8bc);
    if (tall > 4) add('marble', box(1.4, 0.3, 1.0), px, tall + 0.2, pz, 0xe0d2b4, Math.atan2(px - x, pz - z));
    solid(px, pz, 0.7, 0.7, 3.2);
  }
  add('stone', box(3.6, 0.6, 3.6), x, 0.35, z, 0xd4c4a0);
  add('marble', cyl(0.7, 0.85, 2.2, 12), x, 1.75, z, 0xe8dcc0);
  add('marble', cyl(0.45, 0.55, 8.5, 12), x, 7.1, z, 0xeee2c8);
  add('marble', box(1.5, 0.5, 1.5), x, 11.5, z, 0xe4d6b8);
  solid(x, z, 2.2, 2.2, 6);
  mapShapes.big.push({ x, z, w: r * 2.8, d: r * 2.2, c: '#d8c8a4' });
}

// the spiral minaret of Samarra: five tiers winding up to a little pavilion
function spiralMinaret(x, z, h = 32, r0 = 7.5) {
  const tiers = 5, color = 0xd2b482;
  add('stone', box(r0 * 2.9, 2.2, r0 * 2.9), x, 1.1, z, 0xc8a878);
  for (let i = 0; i < tiers; i++) {
    const r = r0 * (1 - i / tiers * 0.72), th = (h - 2.2) / tiers;
    add('stone', cyl(r, r * 1.04, th, 16), x, 2.2 + th * (i + 0.5), z, i % 2 ? color : 0xcaa874);
    add('stone', new THREE.TorusGeometry(r * 1.03, 0.34, 6, 20).rotateX(Math.PI / 2), x, 2.2 + th * (i + 1), z, 0xb8966a);
  }
  add('stone', cyl(1.5, 1.7, 2.6, 12), x, h + 1.8, z, 0xd8bc8c);
  dome('lead', x, h + 3.1, z, 1.6, 0x8d97a0);
  solid(x, z, r0 * 2.4, r0 * 2.4, h * 0.6);
  mapShapes.big.push({ x, z, w: r0 * 2.6, d: r0 * 2.6, c: '#c9a878' });
}

// the great arch of Ctesiphon (Taq Kasra): two brick piers and a soaring arch with blind arcades
function taqArch(x, z, way, opt = {}) {
  const color = opt.color || 0xc89e6e, D = 12, H = 30, span = opt.span || 11, [nx, nz] = way, face = Math.atan2(nx, nz);
  const P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  const G = (a, b, w, h, d, c = color) => { const [px, pz] = P(a, b); block('stone', px, pz, w, h, d, c, face); };
  const A = (geo, a, b, y, c = color, kind = 'stone') => { const [px, pz] = P(a, b); add(kind, geo, px, y, pz, c, face); };
  for (const s of [-1, 1]) {
    G(s * (span + 5.2), 0, 9.5, H, D, color);
    for (const t of [-1, 1]) A(box(11.2, 2.2, 0.4), s * (span + 5.2), t * (D / 2 + 0.2), 11 + t * 4, 0xb89060);
  }
  A(box(span * 2 + 0.9, H - 21, D), 0, 0, 21 + (H - 21) / 2, color);
  { const [px, pz] = P(0, 0); solid(px, pz, span * 2 + 1, D, 21 + (H - 21) / 2); }
  A(new THREE.TorusGeometry(span, 2.0, 8, 22, Math.PI), 0, 0, 10, 0xb07e56);
  A(new THREE.TorusGeometry(span - 1.2, 0.6, 6, 22, Math.PI), 0, 0, 10.2, 0xd8b888);
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    const a = s * (span + 2.9 + c * 5.1);
    A(box(2.6, 4.2, 0.3), a, -(D / 2 + 0.06), 5 + r * 8.5, 0x3a2618, 'plain');
    A(new THREE.TorusGeometry(1.4, 0.26, 5, 12, Math.PI), a, -(D / 2 + 0.1), 7.1 + r * 8.5, 0xb89060);
  }
  mapShapes.big.push({ x, z, w: span * 2 + 22, d: D, c: '#c9a070', a: face });
}

// a great noria of Hama: a wooden wheel turning over a stone basin, lifting water to a trough
function noria(x, z, turn = 0) {
  const r = 4.4, cs = Math.cos(turn), sn = Math.sin(turn), hy = 4.6, wc = 0x7a5434;
  add('paving', box(16, 0.1, 12), x, 0.05, z, 0xc9b48a, turn);
  add('water', new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2).scale(5.6, 1, 3.8), x, 0.34, z, 0x3f7f86);
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; add('stone', box(1.6, 0.7, 0.7), x + Math.cos(a) * 5.8, 0.3, z + Math.sin(a) * 4.0, 0xb8a88a, -a); }
  add('wood', new THREE.TorusGeometry(r, 0.34, 6, 22), x, hy, z, wc, turn);
  add('wood', new THREE.TorusGeometry(r - 1.2, 0.2, 6, 18), x, hy, z, 0x8a6440, turn);
  add('wood', cyl(0.14, 0.14, r * 2, 6), x, hy, z, 0x6a4424, turn);
  add('wood', cyl(0.14, 0.14, r * 2, 6).rotateZ(Math.PI / 2), x, hy, z, 0x6a4424, turn);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    add('wood', box(0.26, 1.5, 1.0).rotateZ(a), x + Math.cos(a) * (r - 0.35) * cs, hy + Math.sin(a) * (r - 0.35), z - Math.cos(a) * (r - 0.35) * sn, 0x8a6440, turn);
  }
  for (const s of [-1, 1]) {
    const px = x - sn * s * 2.2, pz = z - cs * s * 2.2;
    add('stone', box(1.5, hy + 0.8, 1.5), px, (hy + 0.8) / 2, pz, 0xc4b08a, turn);
    solid(px, pz, 1.6, 1.6, hy + 0.8);
  }
  add('wood', cyl(0.32, 0.32, 5.6, 10).rotateX(Math.PI / 2), x, hy, z, 0x4a3018, turn);
  add('wood', box(7, 0.5, 1.5), x + cs * 5.4, hy - 0.6, z - sn * 5.4, 0x6a4424, turn + Math.PI / 2);
  mapShapes.big.push({ x, z, w: 13, d: 12, c: '#8a7a5a' });
}

// the Treasury of Petra (Al-Khazneh): a rose-red rock face carved into two orders of columns, a round pavilion and an urn
function khazneh(x, z, way) {
  const rock = 0xb8674f, rose = 0xc9805f, light = 0xdea184;
  const [nx, nz] = way, face = Math.atan2(nx, nz), P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  const G = (a, b, w, h, d, c = rock) => { const [px, pz] = P(a, b); block('stone', px, pz, w, h, d, c, face); };
  const A = (geo, a, b, y, c = light, kind = 'stone') => { const [px, pz] = P(a, b); add(kind, geo, px, y, pz, c, face); };
  G(0, 10, 36, 27, 16, rock);
  for (const s of [-1, 1]) G(s * 15.5, 4, 9, 23, 12, 0xa85c46);
  G(0, 1.8, 25, 21, 4, rose);
  for (const a of [-10, -6.2, -2.6, 2.6, 6.2, 10]) {
    A(cyl(0.55, 0.66, 8.4, 10), a, -0.9, 4.6); A(box(1.5, 0.42, 1.5), a, -0.9, 8.9, 0xd49678);
    const [px, pz] = P(a, -0.9); solid(px, pz, 1.1, 1.1, 9);
  }
  A(box(2.8, 4.8, 0.3), 0, -0.55, 2.4, 0x2e1a14, 'plain');
  A(box(4.2, 0.8, 0.7), 0, -0.8, 9.9, 0xd49678);
  A(cyl(2.9, 3.0, 8.6, 14), 0, -0.7, 13.6);
  A(new THREE.TorusGeometry(2.95, 0.26, 6, 16).rotateX(Math.PI / 2), 0, -0.7, 18.0, 0xd49678);
  { const [px, pz] = P(0, -0.7); dome('stone', px, 18.0, pz, 2.9, rose); add('stone', new THREE.ConeGeometry(0.95, 2.6, 8), px, 22.2, pz, light); solid(px, pz, 5.6, 5.6, 18); }
  for (const s of [-1, 1]) {
    for (const a of [5.2, 8.6]) A(cyl(0.42, 0.52, 7.0, 10), s * a, -0.7, 12.7);
    A(box(7.1, 0.7, 1.5), s * 6.9, -0.8, 16.5, 0xd49678);
    A(new THREE.ConeGeometry(3.6, 2.1, 4).rotateY(Math.PI / 4), s * 6.6, -0.8, 17.9, 0xd49678);
    A(box(6.2, 1.1, 1.2), s * 8.6, -0.8, 9.7, 0xc07a5c);
  }
  mapShapes.big.push({ x, z, w: 34, d: 12, c: '#b8674f', a: face });
}

// the bitumen wells of Hit: black pools ringed with stones, a derrick of poles and baskets of pitch
function bitumenPits(x, z) {
  const dark = 0x1e1a17;
  add('paving', new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2).scale(11, 1, 9), x, 0.04, z, 0x8a7a66);
  for (const [dx, dz, r] of [[-4, -2, 3.2], [3.5, 1.5, 4], [-1, 4.5, 2.4]]) {
    add('plain', new THREE.CircleGeometry(r, 16).rotateX(-Math.PI / 2), x + dx, 0.22, z + dz, dark);
    add('stone', new THREE.TorusGeometry(r, 0.28, 6, 18).rotateX(Math.PI / 2), x + dx, 0.22, z + dz, 0x9a8a74);
    solid(x + dx, z + dz, r * 1.7, r * 1.7, ground(x + dx, z + dz) + 0.5);
  }
  for (const s of [-1, 1]) { add('wood', cyl(0.14, 0.18, 7, 6), x + s * 1.4, 3.5, z + 7, 0x6a4424); solid(x + s * 1.4, z + 7, 0.4, 0.4, 7); }
  add('wood', box(3.6, 0.18, 0.18), x, 6.9, z + 7, 0x5a3a1c);
  add('wood', cyl(0.04, 0.04, 4.2, 6), x, 4.9, z + 7, 0x3a2a1a);
  add('plain', cyl(0.42, 0.34, 0.6, 10), x, 2.6, z + 7, 0x262220);
  for (const [dx, dz] of [[6.5, -5], [7.4, -3.6], [-7, 4.5]]) { add('cloth', ball(0.55, 10).scale(1, 0.8, 1), x + dx, 0.42, z + dz, 0x2a2622); add('lamp', ball(0.2, 6), x + dx, 0.86, z + dz, 0xffa030); solid(x + dx, z + dz, 1.1, 1.1, ground(x + dx, z + dz) + 0.8); }
  mapShapes.big.push({ x, z, w: 20, d: 18, c: '#2a2622' });
}

/* A shipyard at a harbour: slipways running down to the water, a hull on the stocks, a roofed shed of timber and
   a bench of tools, a pitch cauldron, a new mast and an anchor. Ships are bought and sold here. */
function shipyardYard(town, q, side = 1) {
  if (!q) return null;
  const ux = Math.sin(q.turn - Math.PI / 2), uz = Math.cos(q.turn - Math.PI / 2);   // seaward
  const vx = -uz * side, vz = ux * side;                                            // along the shore
  const root = q.root || [q.end[0] - ux * 15.5, q.end[1] - uz * 15.5];
  const at = (u, v) => [root[0] + ux * u + vx * v, root[1] + uz * u + vz * v];
  const yardA = Math.atan2(ux, uz);
  let site = null;
  const vOffsets = [15, 21, 27, 33, 39, 45, 51, 57, 63, -15, -21, -27, -33, -39, -45, -51, -57, -63];
  const yardDry = (px, pz) => !Terrain.wet(px, pz) && Terrain.sample(px, pz) > SEA.level + 0.35;
  for (const u of [-12, -16, -20, -24, -28, -32, -36, -40, -44, -48, -54, -60]) {
    for (const v of vOffsets) {
      const [px, pz] = at(u, v);
      let wetSite = false;
      for (const du of [-15, -7, 0, 7, 15]) for (const dv of [-12, -6, 0, 6, 12]) { const [qx, qz] = at(u + du, v + dv); if (!yardDry(qx, qz)) wetSite = true; }
      if (wetSite) continue;
      if (fromRoad(px, pz) < 9 || inHouse(px, pz, 4) || platformAt(px, pz)) continue;
      if (!clearOfRoads(px, pz, 34, 28, 0, 2.0)) continue;
      if (insideSolid(new THREE.Vector3(px, height(px, pz) + 0.8, pz), 4)) continue;
      site = [px, pz]; break;
    }
    if (site) break;
  }
  if (!site) return null;
  const [x, z] = site, was = lift;
  lift = footBase(x, z, 30, 24, 0, 0.2);
  noteStruct('shipyard', x, z, 30, 24, 0, lift);
  const a = Math.atan2(ux, uz), L = (u, v) => [x + ux * u + vx * v, z + uz * u + vz * v];
  // two timber slipways running down toward the water; a hull lies on the stocks of the second
  for (const s of [0, 1]) {
    const v0 = s ? 5.4 : -5.4, [bx, bz] = L(2.5, v0);
    if (!yardDry(bx, bz) || fromRoad(bx, bz) < 3) continue;
    for (const w of [-1.55, 1.55]) { const [lx, lz] = L(2.5, v0 + w); add('wood', box(0.55, 0.32, 10.5).rotateX(-0.13), lx, 0.75, lz, 0x6a4a2c, a); }
    for (const w of [-1.55, 1.55]) { const [lx, lz] = L(2.5, v0 + w); add('wood', box(0.2, 0.22, 10.8), lx, 1.35, lz, 0x5a3a1c, a); }
    if (s) {
      add('wood', box(0.36, 0.36, 8.8), bx, 2.1, bz, 0x5a3a1c, a);   // the keel
      for (let k = -3; k <= 3; k++) {
        const ph = 2.6 - Math.abs(k) * 0.3, [rx, rz] = L(2.5 + k * 1.15, v0);
        for (const sd of [-1, 1]) { const [qx, qz] = L(2.5 + k * 1.15, v0 + sd * (1.45 - Math.abs(k) * 0.1)); add('wood', cyl(0.08, 0.1, ph, 6), qx, 2.1 + ph / 2, qz, 0x7a5434, a); }
        add('wood', box(3.1 - Math.abs(k) * 0.24, 0.12, 0.18), rx, 2.15 + ph, rz, 0x8a6a42, a);
      }
      add('wood', box(3.4, 0.16, 9.0), bx, 2.36, bz, 0x8a6a42, a);   // the first strakes
      for (const sd of [-1, 1]) { const [qx, qz] = L(2.5, v0 + sd * 1.72); add('wood', box(0.16, 0.7, 9.0), qx, 2.75, qz, 0x7a5434, a); }
      add('wood', box(0.12, 5.6, 0.12), bx, 5.0, bz, 0x6a4a2c, a);   // the stem post
      add('cloth', box(0.9, 0.5, 0.05), bx + 0.45, 7.4, bz, 0x9b3224);
    }
    mapShapes.big.push({ x: bx, z: bz, w: 4.4, d: 11, a, c: '#8a6a42' });
  }
  // open shed: a roof of striped cloth on posts, timber stacked inside, and a workbench
  const [shx, shz] = L(-6.5, 0);
  if (fromRoad(shx, shz) > 3 && !Terrain.wet(shx, shz)) {
    const sy = footBase(shx, shz, 10, 8, 0, 0.1) - lift;
    for (const du of [-3.2, 3.2]) for (const dv of [-4.6, 4.6]) {
      const [px, pz] = L(-6.5 + du, dv);
      if (Terrain.wet(px, pz)) continue;
      add('wood', cyl(0.15, 0.19, 3.6, 8), px, sy + 1.8, pz, 0x6a4a2c);
      solid(px, pz, 0.45, 0.45, sy + 3.6);
    }
    add('wood', box(9.6, 0.2, 7.0), shx, sy + 3.7, shz, 0x7a5434, a);
    for (let i = 0; i < 4; i++) { const [cx, cz] = L(-6.5, -3.6 + i * 2.4); add('cloth', box(2.3, 0.07, 7.2), cx, sy + 3.84, cz, i & 1 ? 0xcdbf9a : 0xb07a4a, a); }
    for (let i = 0; i < 4; i++) add('wood', cyl(0.2, 0.2, 6.4, 8).rotateZ(Math.PI / 2), ...(() => { const [px, pz] = L(-6.2, -1.2); return [px, sy + 0.3 + i * 0.36, pz]; })(), 0x7a5434, a);
    const [bx, bz] = L(-8.6, 2.8);
    add('wood', box(2.8, 0.16, 1.1), bx, sy + 0.9, bz, 0x8a6a42, a);
    for (const s of [-1.1, 1.1]) add('wood', box(0.14, 0.85, 0.9), ...(() => { const [px, pz] = L(-8.6, 2.8 + s); return [px, sy + 0.42, pz]; })(), 0x6a4424, a);
    solid(bx, bz, 2.8, 1.2, sy + 1.0, a);
    for (const [du, col] of [[-0.7, 0x2e2a28], [0.1, 0x9aa0a8], [0.8, 0x6a4a2c]]) add('plain', box(0.5, 0.12, 0.3), ...(() => { const [px, pz] = L(-8.6 + du, 2.7); return [px, sy + 1.04, pz]; })(), col, a);
  }
  // a new mast, an anchor, and a cauldron of pitch over a fire
  const [mx, mz] = L(-1.6, -10.8);
  if (!Terrain.wet(mx, mz) && fromRoad(mx, mz) > 3) {
    add('wood', cyl(0.2, 0.27, 9, 8), mx, 4.5, mz, 0x6a4a2c);
    add('lead', box(4.6, 0.14, 0.14), mx + 0.2, 7.2, mz, 0x6a4a2c, a + 0.9);
    solid(mx, mz, 1.4, 1.4, 9);
    const ax = mx + 2.8, az = mz + 1.6;
    add('lead', cyl(0.09, 0.11, 2.6, 8), ax, 1.3, az, 0x2e2a28, 0.25);
    add('lead', new THREE.TorusGeometry(0.85, 0.1, 6, 14, Math.PI), ax, 1.9, az, 0x2e2a28, 0.5);
    add('stone', cyl(1.3, 1.5, 0.45, 10), mx - 2.6, 0.22, mz - 1.2, 0x6a625a);
    add('plain', cyl(0.95, 0.8, 0.9, 12), mx - 2.6, 0.85, mz - 1.2, 0x232124);
    add('lamp', ball(0.3, 8), mx - 2.6, 0.28, mz - 1.2 + 1.4, 0xffa030);
    solid(mx - 2.6, mz - 1.2, 2.9, 2.9, 1.4);
  }
  lift = was;
  const yard = { town, name: `${town} shipyard`, x, z, r: 18, q: q.name, a };
  SHIPYARDS.push(yard);
  LANDMARKS.push({ name: `${town} shipyard`, at: [x, z], r: 18, note: 'Shipwrights build boats on the slipways here. New ships are bought and sold at the yard.' });
  return yard;
}

/* The sacred sanctuary at Mecca: a great open court with arcades, minarets and a plain veiled house at its heart.
   Visitors walk the outer court and markets only; there is no entry to the house and no worship minigame. */
function meccanSanctuary(x, z, way) {
  const [nx, nz] = way, face = Math.atan2(nx, nz), W = 52, D = 40, H = 6.5;
  const P = (a, b) => [x + nz * a - nx * b, z - nx * a - nz * b];
  const wall = (a, b, w, d) => {
    const [px, pz] = P(a, b);
    block('stone', px, pz, w, H, d, 0xe8d8b4, face);
    merlons(px, pz, Math.max(w, d), w >= d ? face : Math.atan2(-nz, nx), H, Math.min(w, d), 0xd4bc90);
  };
  wall(0, D / 2, W, 1.6); wall(-W / 2, 0, 1.6, D); wall(W / 2, 0, 1.6, D);
  for (const s of [-1, 1]) wall(s * (W / 4 + 5), -D / 2, W / 2 - 10, 1.6);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const [px, pz] = P(s * W / 2, t * D / 2); add('stone', box(4.2, H + 1.8, 4.2), px, (H + 1.8) / 2, pz, 0xecdcb8, face); }
  add('paving', box(W - 3.2, 0.06, D - 3.2), x, 0.05, z, 0xe0d0ac, face);
  // arcades along the inner sides of the court
  for (const s of [-1, 1]) {
    const [ax, az] = P(s * (W / 2 - 8), 0);
    arcade(ax, az, D - 12, Math.atan2(-nz, nx), 4.4);
  }
  // the veiled house at the heart of the court, closed on every side: black kiswa with gold bands, door and spout
  const [kx, kz] = P(0, 5);
  block('stone', kx, kz, 8.4, 5.2, 8.4, 0x1a1a1e, face);
  add('stone', box(8.9, 0.35, 8.9), kx, 0.17, kz, 0x2a2a2e, face);                         // marble base course
  add('gold', box(8.9, 0.45, 8.9), kx, 5.05, kz, 0xc9a45c, face);                          // gold roof band
  add('gold', box(8.52, 0.58, 8.52), kx, 3.82, kz, 0xc9a45c, face);                        // kiswa calligraphy band
  add('plain', box(8.56, 0.12, 8.56), kx, 3.48, kz, 0xb8934a, face);
  add('gold', box(8.56, 0.14, 8.56), kx, 3.28, kz, 0xb8934a, face);
  for (const s of [-1, 1]) {   // gold corner medallions and draped folds of the veil
    add('gold', box(0.5, 0.72, 0.08), kx + s * 3.65, 3.82, kz + 4.22, 0xd8b566, face);
    add('gold', box(0.08, 0.72, 0.5), kx + s * 4.22, 3.82, kz + s * 3.65, 0xd8b566, face);
    add('cloth', box(0.16, 5.0, 0.1), kx + s * 2.1, 2.6, kz + 4.21, 0x26262a, face);
    add('cloth', box(0.16, 5.0, 0.1), kx + s * 4.21, 2.6, kz + s * 2.1, 0x26262a, face);
  }
  // the golden door on the front, with a stone threshold, and the gold spout on the roof edge
  add('gold', box(1.75, 2.9, 0.14), kx - 0.3, 2.35, kz + 4.23, 0xd0aa54, face);
  add('gold', box(1.95, 0.18, 0.2), kx - 0.3, 3.88, kz + 4.25, 0xe0bc66, face);
  add('plain', box(1.4, 2.6, 0.12), kx - 0.3, 2.3, kz + 4.28, 0x9a7a38, face);
  add('stone', box(2.4, 0.16, 0.6), kx - 0.3, 0.86, kz + 4.42, 0xd8c8a4, face);
  const [spx, spz] = [kx + 2.8, kz - 4.1];
  add('gold', box(0.36, 0.26, 1.3), spx, 4.78, spz, 0xd8b050, face);
  add('gold', box(0.5, 0.22, 0.5), spx, 4.9, spz - 0.5, 0xd8b050, face);
  solid(kx, kz, 9.6, 9.6, 5.4);
  // the low curved wall of the Hijr, and the gilded kiosk over the standing place of Ibrahim
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 1.7, ax = kx + Math.sin(a) * 6.9, az = kz - Math.cos(a) * 6.9 - 0.1;
    add('stone', box(0.9, 1.05, 0.42), ax, 0.55, az, 0xe8dcc0, -a);
    add('stone', box(0.94, 0.12, 0.52), ax, 1.12, az, 0xd8c8a4, -a);
  }
  { const [mx, mz] = P(2.2, -1.6);
    add('stone', box(2.3, 0.4, 2.3), mx, 0.22, mz, 0xe8dcc0, face);
    for (const s of [-1, 1]) for (const t of [-1, 1]) add('marble', cyl(0.1, 0.12, 1.9, 8), mx + s * 0.8 * Math.cos(face) - t * 0.8 * Math.sin(face), 1.35, mz - s * 0.8 * Math.sin(face) - t * 0.8 * Math.cos(face), 0xf0e2c4);
    add('gold', domeGeo(1.0, 12).scale(1, 1.0, 1), mx, 2.35, mz, 0xe0b84c);
    add('gold', ball(0.14, 8), mx, 3.4, mz, 0xe0c050);
    solid(mx, mz, 2.2, 2.2, 2.4);
  }
  if (HD) {   // Kiswa embroidery: rows of gold motifs and a hemline along the foot of the veil
    for (const [fx, fz, fa] of [[0, 4.23, 0], [0, -4.23, Math.PI], [4.23, 0, Math.PI / 2], [-4.23, 0, -Math.PI / 2]]) {
      for (let k = -3.4; k <= 3.4; k += 0.85) {
        add('gold', box(0.28, 0.3, 0.06), kx + (fa === 0 || fa === Math.PI ? k : fx * 0.99) + (fa === 0 || fa === Math.PI ? 0 : 0), 3.82, kz + (fa === 0 || fa === Math.PI ? fz : k), 0xd8b566, fa);
      }
      add('gold', box(8.3, 0.12, 0.07), kx + (fx ? fx * 0.99 : 0), 0.55, kz + (fz ? fz * 0.99 : 0), 0xb8934a, fa);
    }
  }
  // a stone minbar with five steps and a small gilded cap, to the right of the house
  {
    const [bx, bz] = P(7.4, 8.4);
    for (let k = 0; k < 5; k++) add('marble', box(1.5, 0.24 + k * 0.26, 0.9), bx, (0.24 + k * 0.26) / 2, bz - 1.5 + k * 0.55, 0xeadcc0, face);
    add('marble', box(1.7, 1.6, 1.2), bx, 0.8, bz + 1.05, 0xeadcc0, face);
    add('gold', box(0.5, 0.5, 0.5), bx, 1.85, bz + 1.05, 0xd8b050, face);
    add('gold', domeGeo(0.38, 10), bx, 2.15, bz + 1.05, 0xd8b050, face);
    solid(bx, bz + 0.6, 1.6, 2.6, 1.8);
  }
  // sabil, lamps, a row of arcades on the fourth side, and palm trees around the outer court
  const [sx, sz] = P(0, -D / 2 + 7);
  sabil(sx, sz, 1.8);
  { const [ax, az] = P(0, D / 2 - 3.2); arcade(ax, az, W * 0.55, face + Math.PI, 4.4); }
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const [mx, mz] = P(s * (W / 2 - 2), k * (D / 2 - 2));
    if (fromRoad(mx, mz) > 3) minaretAt(mx, mz, 19, 0xecdcb8, 0x6f9a90);
  }
  for (const a of [-16, -8, 0, 8, 16]) for (const b of [-15, 15]) {
    const [lx, lz] = P(a, b);
    add('wood', cyl(0.09, 0.11, 2.5, 6), lx, 1.25, lz, 0x5a3a1c);
    add('gold', cyl(0.13, 0.09, 0.16, 8), lx, 2.5, lz, 0xb08a3c);
    add('lamp', ball(0.16, 8), lx, 2.65, lz, 0xffd080);
    solid(lx, lz, 0.28, 0.28, 2.5);
  }
  mapShapes.big.push({ x, z, w: W + 2, d: D + 2, c: '#cdbd98', a: face });
}

/* ---------- the catalogue of landmarks, as town specs name them ---------- */
const M = {
  church: (name, note, dx, dz, way, opt = {}) => ({ name, note, dx, dz, r: 18, hw: (opt.w || 14) / 2 + 5, hd: (opt.d || 20) / 2 + 5, build: (x, z) => greatChurch(x, z, way, opt) }),
  mosque: (name, note, dx, dz, way, opt = {}) => ({ name, note, dx, dz, r: 18, hw: (opt.w || 15) / 2 + 6, hd: (opt.d || 19) / 2 + 9, build: (x, z) => greatMosque(x, z, way, opt) }),
  synagogue: (name, note, dx, dz, way, opt = {}) => ({ name, note, dx, dz, r: 16, hw: (opt.w || 12) / 2 + 4, hd: (opt.d || 17) / 2 + 4, build: (x, z) => greatSynagogue(x, z, way, opt) }),
  haram: (name, note, dx, dz, way) => ({ name, note, dx, dz, r: 24, hw: 20, hd: 17, build: (x, z) => haram(x, z, way) }),
  keep: (name, note, dx, dz, w = 9, h = 18, color = STONE2, flag = 0xb02a20) => ({ name, note, dx, dz, r: 12, hw: w / 2 + 2, hd: w / 2 + 2, build: (x, z) => keep(x, z, w, h, color, flag) }),
  fondaco: (name, note, dx, dz, way, color, accent) => ({ name, note, dx, dz, r: 16, hw: 9, hd: 11, build: (x, z) => fondaco(x, z, way, color, accent) }),
  serai: (name, note, dx, dz, way, color, accent) => ({ name, note, dx, dz, r: 20, hw: 15, hd: 13, build: (x, z) => serai(x, z, way, color, accent) }),
  soap: (name, note, dx, dz) => ({ name, note, dx, dz, r: 16, hw: 9, hd: 12, build: (x, z) => soapWorks(x, z) }),
  glass: (name, note, dx, dz) => ({ name, note, dx, dz, r: 15, hw: 8, hd: 10, build: (x, z) => glassWorks(x, z) }),
  pottery: (name, note, dx, dz) => ({ name, note, dx, dz, r: 15, hw: 9, hd: 10, build: (x, z) => potteryWorks(x, z) }),
  oil: (name, note, dx, dz) => ({ name, note, dx, dz, r: 14, hw: 9, hd: 9, build: (x, z) => oilPress(x, z) }),
  fish: (name, note, dx, dz, color) => ({ name, note, dx, dz, r: 12, hw: 7, hd: 5, build: (x, z) => fishMarket(x, z, color) }),
  bath: (name, note, dx, dz, spring = true) => ({ name, note, dx, dz, r: 16, hw: 9, hd: 12, build: (x, z) => bathHouse(x, z, spring) }),
  pigeons: (name, note, dx, dz, h = 8) => ({ name, note, dx, dz, r: 8, hw: 4, hd: 4, build: (x, z) => pigeonTower(x, z, h) }),
  tank: (name, note, dx, dz, w = 14, d = 8) => ({ name, note, dx, dz, r: Math.max(w, d) * 0.75, hw: w / 2 + 2, hd: d / 2 + 2, build: (x, z) => tank(x, z, w, d) }),
  pillars: (name, note, dx, dz, ax, az, bx, bz, n = 5) => ({ name, note, dx, dz, r: 14, hw: Math.max(6, Math.abs(bx - ax) / 2 + 3), hd: Math.max(6, Math.abs(bz - az) / 2 + 3), build: (x, z) => pillarStreet(x + ax, z + az, x + bx, z + bz, n) }),
  wellhouse: (name, note, dx, dz, opt = {}) => ({ name, note, dx, dz, r: 12, hw: 7, hd: 9, build: (x, z) => wellHouse(x, z, opt) }),
  tomb: (name, note, dx, dz, r = 2.6, color, accent) => ({ name, note, dx, dz, r: 8, hw: r + 3, hd: r + 3, build: (x, z) => tombDome(x, z, r, color, accent) }),
  theatre: (name, note, dx, dz, r0 = 7) => ({ name, note, dx, dz, r: 18, hw: r0 + 7, hd: r0 + 8, build: (x, z) => theatre(x, z, r0) }),
  ruins: (name, note, dx, dz, r = 12) => ({ name, note, dx, dz, r: r + 4, hw: r + 2, hd: r + 2, build: (x, z) => ruinSite(x, z, r) }),
  tents: (name, note, dx, dz, n = 5, color) => ({ name, note, dx, dz, r: 14, hw: 10, hd: 12, build: (x, z) => tentsAt(x, z, n, color) }),
  temple: (name, note, dx, dz, way, opt = {}) => ({ name, note, dx, dz, r: 20, hw: (opt.w || 15) / 2 + 5, hd: (opt.d || 22) / 2 + 7, build: (x, z) => temple(x, z, way, opt) }),
  oval: (name, note, dx, dz, r = 13) => ({ name, note, dx, dz, r: 18, hw: r * 1.45 + 3, hd: r + 4, build: (x, z) => ovalPlaza(x, z, r) }),
  spiral: (name, note, dx, dz, h = 32) => ({ name, note, dx, dz, r: 11, hw: 9, hd: 9, build: (x, z) => spiralMinaret(x, z, h) }),
  arch: (name, note, dx, dz, way, opt = {}) => ({ name, note, dx, dz, r: 20, hw: 22, hd: 10, build: (x, z) => taqArch(x, z, way, opt) }),
  noria: (name, note, dx, dz, turn = 0) => ({ name, note, dx, dz, r: 13, hw: 10, hd: 9, build: (x, z) => noria(x, z, turn) }),
  khazneh: (name, note, dx, dz, way) => ({ name, note, dx, dz, r: 21, hw: 18, hd: 14, build: (x, z) => khazneh(x, z, way) }),
  bitumen: (name, note, dx, dz) => ({ name, note, dx, dz, r: 15, hw: 11, hd: 11, build: (x, z) => bitumenPits(x, z) }),
  sanctuary: (name, note, dx, dz, way) => ({ name, note, dx, dz, r: 32, hw: 28, hd: 24, build: (x, z) => meccanSanctuary(x, z, way) }),
};

// __END__
