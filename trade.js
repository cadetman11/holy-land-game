'use strict';
/* The caravan and sea trade. Goods are bought by you and carried in the individual holds of your pack camels
   and your ship. Each carrier has its own room and its own load. Sell where goods are wanted, hire more pack
   camels up to six, or pay a caravan to carry goods to another market for you. Your pack camels and ship cost a
   little upkeep each day. */
const Trade = (() => {
  // what travels, what it is worth in an ordinary market, and the picture that goes with it
  const WARES = {
    wheat:   { name: 'Wheat', base: 5, kind: 'wheat', about: 'The bread of every table. The Nile, the Hauran and the river plains grow it.' },
    salt:    { name: 'Salt', base: 6, kind: 'salt', about: 'Cut from the Salt Sea and raked from the pans of the coast.' },
    dates:   { name: 'Dates', base: 7, kind: 'dates', about: 'Sweet fruit of the oases, the Jordan valley and the palms of Arabia and Iraq.' },
    fish:    { name: 'Dried fish', base: 9, kind: 'fish', about: 'Salted and dried for the road: Galilee, the Nile, the Red Sea and the gulf.' },
    carob:   { name: 'Carob', base: 10, kind: 'sack', about: 'Sweet pods of the Cypriot and Anatolian hills, dried and ground for cakes.' },
    oil:     { name: 'Olive oil', base: 11, kind: 'oil', about: 'Pressed in the hill towns for lamps, cooking and soap.' },
    pottery: { name: 'Pottery', base: 12, kind: 'pottery', about: 'Jars and bowls of Gaza, Upper Egypt and the workshops of Iraq.' },
    bitumen: { name: 'Bitumen', base: 13, kind: 'bitumen', about: 'Black pitch from the pits of Hit, used to caulk boats and seal jars.' },
    honey:   { name: 'Honey', base: 14, kind: 'honey', about: 'Wild honey of the Galilee hills, the gardens of Nablus and the hills of Taif.' },
    nuts:    { name: 'Nuts', base: 14, kind: 'nuts', about: 'Pistachios of Aleppo, Anatolia and the Damascus orchards.' },
    cotton:  { name: 'Cotton', base: 16, kind: 'linen', about: 'Soft white fibre of the Upper Nile and the Cilician plain.' },
    soap:    { name: 'Olive soap', base: 15, kind: 'soap', about: 'Olive oil and lye, cut in bars and stamped in Nablus, Damascus and Aleppo.' },
    sugar:   { name: 'Sugar', base: 17, kind: 'sugar', about: 'Cane sugar from the mills of the Euphrates, the Syrian gardens and the Nile.' },
    pistachios: { name: 'Pistachios', base: 18, kind: 'nuts', about: 'Green nuts of the Anatolian plateau, roasted and salted for the caravans.' },
    wine:    { name: 'Cypriot wine', base: 19, kind: 'drink', about: 'Sweet wine of the island hills and the southern Anatolian coast, shipped in jars.' },
    glass:   { name: 'Glass', base: 20, kind: 'glass', about: 'Blown from sand and ash at Hebron, Damascus and Baghdad.' },
    linen:   { name: 'Fine linen', base: 22, kind: 'linen', about: 'Flax of the Nile, spun and woven in Damietta and the Egyptian towns.' },
    rosewater: { name: 'Rose water', base: 24, kind: 'drink', about: 'Fragrant water distilled from the roses of Taif and the gardens of the Hejaz.' },
    rugs:    { name: 'Woven rugs', base: 26, kind: 'rugs', about: 'Carpets from the desert looms, the Anatolian plateau and the Syrian towns.' },
    coffee:  { name: 'Coffee', base: 27, kind: 'drink', about: 'Roasted beans of the Yemen hills, landed at Jeddah and drunk in every port.' },
    copper:  { name: 'Copper', base: 30, kind: 'copper', about: 'Ingots from the mines of the hills beyond the Jordan and the Anatolian mountains.' },
    spices:  { name: 'Spices', base: 34, kind: 'spices', about: 'Pepper, cloves and cinnamon, carried up the Red Sea and the gulf and sold on.' },
    silk:    { name: 'Syrian silk', base: 38, kind: 'silk', about: 'Silk and brocade of Damascus, Aleppo, Baghdad and the gulf ports.' },
    myrrh:   { name: 'Myrrh', base: 39, kind: 'incense', about: 'Fragrant resin of Arabia, burned in temples and rich houses.' },
    incense: { name: 'Frankincense', base: 40, kind: 'incense', about: 'From Arabia and the Horn, through Gaza, Petra, Mecca and the oasis of Palmyra.' },
    pearls:  { name: 'Pearls', base: 56, kind: 'ring', about: 'Dived from the warm shallows of the gulf and the Red Sea, prized from Cairo to Baghdad.' },
    porcelain: { name: 'Chinese porcelain', base: 85, kind: 'pottery', about: 'Blue-and-white vases carried from the far east to Baghdad and Basra. A rare good that shows your reach.' },
    amber:   { name: 'Baltic amber', base: 70, kind: 'glass', about: 'Warm golden amber from the northern seas, sold in Alexandria. A rare good and a status item.' },
    musk:    { name: 'Arabian musk', base: 90, kind: 'incense', about: 'A tiny flask of rare perfume from Arabia, sold in Petra and Mecca. A rare good and a status item.' },
  };
  const RARE = ['porcelain', 'amber', 'musk'];
  // for each town: what is made there (exports: cheap and plentiful) and what it lacks (imports: dear)
  const MARKETS = {
    'Jerusalem':  { makes: ['soap', 'pottery'], wants: ['wheat', 'spices', 'linen', 'glass', 'incense', 'silk', 'sugar', 'nuts', 'coffee', 'rosewater'] },
    'Jaffa':      { makes: ['oil', 'wheat'], wants: ['spices', 'linen', 'glass', 'incense', 'copper', 'silk', 'sugar', 'honey', 'coffee', 'pearls'] },
    'Acre':       { makes: ['sugar', 'oil', 'soap'], wants: ['spices', 'incense', 'linen', 'copper', 'dates', 'salt', 'silk', 'nuts', 'honey', 'coffee', 'pearls', 'wine'] },
    'Lydda':      { makes: ['oil', 'wheat'], wants: ['glass', 'salt', 'linen', 'soap', 'copper', 'spices', 'coffee'] },
    'Ramla':      { makes: ['oil', 'wheat', 'soap'], wants: ['linen', 'glass', 'spices', 'salt', 'silk', 'copper', 'coffee'] },
    'Bayt Jibrin': { makes: ['oil', 'wheat'], wants: ['glass', 'salt', 'soap', 'fish', 'linen', 'coffee'] },
    'Ascalon':    { makes: ['dates', 'wheat', 'pottery'], wants: ['oil', 'linen', 'copper', 'spices', 'silk', 'glass', 'wine', 'coffee'] },
    'Gaza':       { makes: ['incense', 'dates', 'pottery'], wants: ['soap', 'glass', 'wheat', 'linen', 'copper', 'silk', 'oil', 'wine', 'coffee'] },
    'Hebron':     { makes: ['glass', 'oil', 'dates'], wants: ['wheat', 'spices', 'linen', 'salt', 'soap', 'copper', 'silk', 'coffee'] },
    'Nablus':     { makes: ['soap', 'oil', 'honey'], wants: ['wheat', 'dates', 'salt', 'fish', 'glass', 'spices', 'pottery', 'nuts', 'coffee'] },
    'Nazareth':   { makes: ['oil', 'wheat', 'honey'], wants: ['soap', 'glass', 'fish', 'linen', 'pottery', 'salt', 'coffee'] },
    'Capernaum':  { makes: ['fish', 'wheat'], wants: ['oil', 'soap', 'glass', 'salt', 'pottery', 'coffee'] },
    'Nain':       { makes: ['oil', 'wheat'], wants: ['fish', 'soap', 'salt', 'glass', 'pottery', 'coffee'] },
    'Tiberias':   { makes: ['fish', 'wheat'], wants: ['spices', 'linen', 'soap', 'copper', 'oil', 'glass', 'coffee'] },
    'El Arish':   { makes: ['dates', 'salt'], wants: ['wheat', 'oil', 'pottery', 'soap', 'fish', 'coffee'] },
    'Pelusium':   { makes: ['salt', 'fish'], wants: ['oil', 'soap', 'glass', 'wheat', 'linen', 'pottery', 'spices', 'coffee'] },
    'Damietta':   { makes: ['linen', 'fish', 'wheat'], wants: ['spices', 'incense', 'glass', 'soap', 'silk', 'copper', 'coffee', 'wine'] },
    'Bilbeis':    { makes: ['wheat', 'dates'], wants: ['glass', 'soap', 'linen', 'spices', 'copper', 'silk', 'sugar', 'coffee'] },
    'Cairo':      { makes: ['linen', 'pottery', 'sugar'], wants: ['soap', 'oil', 'incense', 'spices', 'copper', 'glass', 'silk', 'bitumen', 'musk', 'porcelain', 'coffee', 'pearls', 'wine', 'rosewater'] },
    'Fustat':     { makes: ['glass', 'pottery', 'linen'], wants: ['oil', 'incense', 'soap', 'copper', 'spices', 'silk', 'sugar', 'nuts', 'coffee', 'pearls'] },
    'Giza':       { makes: ['wheat', 'dates'], wants: ['soap', 'salt', 'fish', 'oil', 'pottery', 'linen', 'honey', 'coffee'] },
    'Alexandria': { makes: ['spices', 'linen', 'amber'], wants: ['soap', 'oil', 'dates', 'wheat', 'copper', 'rugs', 'glass', 'silk', 'sugar', 'honey', 'porcelain', 'musk', 'coffee', 'pearls', 'wine', 'rosewater'] },
    'Kerak':      { makes: ['salt', 'copper', 'rugs'], wants: ['spices', 'linen', 'wheat', 'oil', 'glass', 'fish', 'silk', 'sugar', 'coffee'] },
    'Beersheba':  { makes: ['incense', 'dates', 'rugs'], wants: ['wheat', 'oil', 'pottery', 'soap', 'fish', 'glass', 'linen', 'coffee'] },
    'Gadara':     { makes: ['oil', 'wheat'], wants: ['spices', 'linen', 'glass', 'soap', 'silk', 'fish', 'sugar', 'coffee'] },
    'Jerash':     { makes: ['oil', 'pottery'], wants: ['spices', 'silk', 'glass', 'incense', 'copper', 'sugar', 'linen', 'bitumen', 'coffee'] },
    'Amman':      { makes: ['wheat', 'oil', 'rugs'], wants: ['silk', 'spices', 'linen', 'glass', 'copper', 'sugar', 'bitumen', 'coffee'] },
    'Madaba':     { makes: ['wheat', 'oil', 'pottery'], wants: ['silk', 'spices', 'linen', 'fish', 'glass', 'sugar', 'honey', 'coffee'] },
    'Petra':      { makes: ['incense', 'dates', 'rugs', 'musk'], wants: ['wheat', 'oil', 'silk', 'glass', 'linen', 'soap', 'copper', 'sugar', 'porcelain', 'amber', 'coffee', 'pearls', 'rosewater'] },
    'Ayla':       { makes: ['dates', 'fish', 'incense'], wants: ['wheat', 'oil', 'linen', 'glass', 'silk', 'soap', 'copper', 'sugar', 'bitumen', 'coffee', 'pearls', 'wine', 'cotton'] },
    'Qumran':     { makes: ['pottery', 'bitumen', 'salt'], wants: ['wheat', 'oil', 'fish', 'linen', 'glass', 'soap', 'coffee'] },
    "Jacob's Well": { makes: ['wheat', 'oil', 'honey'], wants: ['pottery', 'glass', 'soap', 'fish', 'spices', 'coffee'] },
    'Mount Tabor': { makes: ['oil', 'wheat', 'honey'], wants: ['fish', 'soap', 'glass', 'linen', 'pottery', 'coffee'] },
    'Mount Gerizim': { makes: ['oil', 'honey', 'wheat'], wants: ['soap', 'glass', 'fish', 'pottery', 'salt', 'coffee'] },
    'Mount Carmel': { makes: ['oil', 'wheat', 'honey'], wants: ['fish', 'glass', 'soap', 'salt', 'pottery', 'linen', 'coffee'] },
    'Mount Nebo': { makes: ['wheat', 'oil', 'dates'], wants: ['fish', 'glass', 'linen', 'pottery', 'soap', 'spices', 'coffee'] },
    'Herodium':   { makes: ['dates', 'wheat', 'pottery'], wants: ['oil', 'fish', 'soap', 'linen', 'glass', 'coffee'] },
    'Masada':     { makes: ['dates', 'bitumen', 'salt'], wants: ['wheat', 'oil', 'fish', 'pottery', 'soap', 'linen', 'glass', 'coffee'] },
    'The Pyramids': { makes: ['wheat', 'dates', 'linen'], wants: ['fish', 'oil', 'soap', 'pottery', 'glass', 'spices', 'coffee'] },
    'The Sphinx': { makes: ['dates', 'wheat', 'pottery'], wants: ['fish', 'oil', 'soap', 'linen', 'glass', 'coffee'] },
    'Mount Sinai': { makes: ['incense', 'rugs', 'dates'], wants: ['wheat', 'oil', 'fish', 'pottery', 'linen', 'soap', 'glass', 'coffee'] },
    'Bosra':      { makes: ['wheat', 'oil', 'rugs'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'bitumen', 'sugar', 'coffee'] },
    'Damascus':   { makes: ['silk', 'sugar', 'soap', 'glass', 'nuts'], wants: ['spices', 'incense', 'linen', 'copper', 'bitumen', 'wheat', 'dates', 'fish', 'coffee', 'pearls', 'wine', 'rosewater'] },
    'Homs':       { makes: ['wheat', 'sugar', 'oil'], wants: ['silk', 'spices', 'linen', 'glass', 'bitumen', 'copper', 'dates', 'soap', 'coffee'] },
    'Hama':       { makes: ['wheat', 'sugar', 'pottery'], wants: ['silk', 'spices', 'linen', 'oil', 'glass', 'bitumen', 'dates', 'copper', 'coffee'] },
    'Aleppo':     { makes: ['silk', 'soap', 'rugs', 'nuts'], wants: ['spices', 'linen', 'glass', 'incense', 'sugar', 'bitumen', 'copper', 'wheat', 'dates', 'coffee', 'pearls', 'pistachios'] },
    'Palmyra':    { makes: ['incense', 'dates', 'rugs'], wants: ['silk', 'spices', 'wheat', 'oil', 'glass', 'linen', 'copper', 'sugar', 'coffee', 'pearls'] },
    'Raqqa':      { makes: ['sugar', 'wheat'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'bitumen', 'dates', 'pottery', 'coffee'] },
    'Hit':        { makes: ['bitumen'], wants: ['wheat', 'oil', 'dates', 'linen', 'silk', 'soap', 'fish', 'sugar', 'pottery', 'coffee'] },
    'Anbar':      { makes: ['wheat', 'dates'], wants: ['silk', 'spices', 'linen', 'glass', 'sugar', 'soap', 'copper', 'pottery', 'bitumen', 'coffee'] },
    'Baghdad':    { makes: ['silk', 'glass', 'sugar', 'pottery', 'porcelain'], wants: ['spices', 'linen', 'incense', 'copper', 'bitumen', 'soap', 'dates', 'wheat', 'rugs', 'nuts', 'honey', 'amber', 'musk', 'coffee', 'pearls', 'wine', 'rosewater', 'myrrh'] },
    'Shobak':     { makes: ['dates', 'rugs', 'honey'], wants: ['wheat', 'oil', 'fish', 'glass', 'soap', 'linen', 'pottery', 'coffee', 'spices'] },
    'Machaerus':  { makes: ['dates', 'bitumen', 'salt'], wants: ['wheat', 'oil', 'fish', 'pottery', 'linen', 'soap', 'glass', 'coffee'] },
    'Qasr al-Hayr': { makes: ['dates', 'rugs', 'honey'], wants: ['wheat', 'oil', 'fish', 'pottery', 'linen', 'glass', 'soap', 'spices', 'coffee'] },
    'Samarra':    { makes: ['pottery', 'wheat'], wants: ['silk', 'spices', 'linen', 'bitumen', 'oil', 'dates', 'glass', 'sugar', 'copper', 'coffee'] },
    'Karbala':    { makes: ['dates', 'rugs'], wants: ['silk', 'spices', 'bitumen', 'linen', 'sugar', 'glass', 'wheat', 'honey', 'coffee'] },
    'Kufa':       { makes: ['wheat', 'dates', 'pottery'], wants: ['silk', 'spices', 'linen', 'bitumen', 'sugar', 'soap', 'copper', 'glass', 'coffee'] },
    'Najaf':      { makes: ['dates', 'rugs'], wants: ['silk', 'spices', 'bitumen', 'linen', 'sugar', 'glass', 'wheat', 'honey', 'coffee'] },
    'Babylon':    { makes: ['pottery', 'wheat', 'dates'], wants: ['silk', 'spices', 'linen', 'glass', 'bitumen', 'copper', 'sugar', 'coffee'] },
    'Medina':     { makes: ['dates', 'incense', 'pottery', 'rugs'], wants: ['wheat', 'oil', 'coffee', 'spices', 'linen', 'soap', 'glass', 'silk', 'sugar', 'pearls', 'cotton', 'rosewater', 'myrrh'] },
    'Khaybar':    { makes: ['dates', 'honey', 'pottery'], wants: ['wheat', 'oil', 'coffee', 'spices', 'linen', 'soap', 'glass', 'silk', 'cotton'] },
    'Tayma':      { makes: ['dates', 'pottery', 'honey'], wants: ['wheat', 'oil', 'coffee', 'spices', 'linen', 'soap', 'glass', 'silk', 'cotton'] },
    'Dumat al-Jandal': { makes: ['dates', 'rugs', 'wheat'], wants: ['coffee', 'spices', 'linen', 'soap', 'glass', 'oil', 'fish', 'pottery', 'cotton', 'incense'] },
    'Buraydah':   { makes: ['wheat', 'dates', 'pottery'], wants: ['coffee', 'spices', 'linen', 'soap', 'glass', 'oil', 'fish', 'silk', 'cotton', 'incense'] },
    'Hajr':       { makes: ['dates', 'wheat', 'pottery'], wants: ['coffee', 'spices', 'linen', 'soap', 'glass', 'oil', 'fish', 'silk', 'cotton', 'incense'] },
    'Hofuf':      { makes: ['dates', 'pearls', 'fish'], wants: ['wheat', 'linen', 'coffee', 'spices', 'soap', 'glass', 'copper', 'silk', 'pottery', 'oil'] },
    'Sanaa':      { makes: ['coffee', 'silk', 'incense', 'rugs'], wants: ['wheat', 'dates', 'linen', 'soap', 'glass', 'spices', 'pottery', 'oil', 'sugar', 'pearls'] },
    'Saada':      { makes: ['dates', 'wheat', 'pottery'], wants: ['coffee', 'spices', 'linen', 'soap', 'glass', 'oil', 'fish', 'sugar', 'cotton'] },
    'Najran':     { makes: ['dates', 'incense', 'rugs'], wants: ['wheat', 'oil', 'coffee', 'spices', 'linen', 'soap', 'glass', 'pottery', 'cotton', 'honey'] },
    'Zabid':      { makes: ['dates', 'cotton', 'pottery'], wants: ['coffee', 'spices', 'linen', 'soap', 'glass', 'silk', 'oil', 'wheat', 'honey'] },
    'Marib':      { makes: ['dates', 'incense', 'rugs'], wants: ['wheat', 'oil', 'coffee', 'spices', 'linen', 'soap', 'glass', 'pottery', 'honey'] },
    'Shibam':     { makes: ['dates', 'honey', 'pottery'], wants: ['wheat', 'oil', 'coffee', 'spices', 'linen', 'soap', 'glass', 'cotton', 'incense'] },
    'Nizwa':      { makes: ['dates', 'copper', 'pottery'], wants: ['wheat', 'linen', 'coffee', 'spices', 'soap', 'glass', 'silk', 'sugar', 'fish', 'oil'] },
    'Antioch':    { makes: ['silk', 'wine', 'oil', 'pottery'], wants: ['wheat', 'spices', 'linen', 'glass', 'coffee', 'sugar', 'incense', 'copper', 'pearls'] },
    'Edessa':     { makes: ['silk', 'cotton', 'pottery'], wants: ['wheat', 'oil', 'linen', 'glass', 'soap', 'copper', 'spices', 'dates', 'coffee'] },
    'Harran':     { makes: ['wheat', 'oil', 'rugs'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'dates', 'coffee', 'pottery'] },
    'Qaryatayn':  { makes: ['dates', 'rugs', 'honey'], wants: ['wheat', 'oil', 'coffee', 'spices', 'linen', 'soap', 'glass', 'pottery', 'cotton'] },
    'Mosul':      { makes: ['silk', 'cotton', 'pottery', 'soap'], wants: ['wheat', 'spices', 'linen', 'glass', 'sugar', 'copper', 'dates', 'coffee', 'bitumen', 'pearls'] },
    'Tikrit':     { makes: ['wheat', 'dates', 'pottery'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'coffee', 'oil', 'fish'] },
    'Wasit':      { makes: ['dates', 'wheat', 'pottery'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'coffee', 'sugar', 'oil', 'fish'] },
    'Ana':        { makes: ['dates', 'wheat', 'pottery'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'coffee', 'sugar', 'oil', 'fish'] },
    'Nisibis':    { makes: ['wheat', 'oil', 'rugs'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'dates', 'coffee', 'pottery'] },
    'Amida':      { makes: ['wheat', 'dates', 'pottery'], wants: ['silk', 'spices', 'linen', 'glass', 'soap', 'copper', 'coffee', 'sugar', 'oil', 'fish'] },
    'Tabriz':     { makes: ['silk', 'rugs', 'sugar', 'glass'], wants: ['wheat', 'spices', 'linen', 'coffee', 'soap', 'dates', 'copper', 'pearls', 'pistachios', 'porcelain'] },
    'Ganja':      { makes: ['silk', 'wine', 'rugs'], wants: ['wheat', 'spices', 'glass', 'soap', 'linen', 'coffee', 'sugar', 'copper', 'oil', 'dates'] },
    'Tbilisi':    { makes: ['silk', 'wine', 'copper'], wants: ['wheat', 'spices', 'glass', 'soap', 'linen', 'coffee', 'sugar', 'oil', 'dates', 'rugs'] },
    'Dvin':       { makes: ['wheat', 'wine', 'copper', 'rugs'], wants: ['silk', 'spices', 'glass', 'soap', 'linen', 'coffee', 'sugar', 'oil', 'dates', 'pistachios'] },
    'Hamadan':    { makes: ['wheat', 'rugs', 'pottery'], wants: ['silk', 'spices', 'glass', 'soap', 'linen', 'coffee', 'sugar', 'dates', 'copper', 'pistachios'] },
    'Isfahan':    { makes: ['silk', 'rugs', 'copper', 'pottery', 'glass'], wants: ['wheat', 'spices', 'linen', 'coffee', 'dates', 'soap', 'sugar', 'pearls', 'porcelain', 'pistachios'] },
    'Rayy':       { makes: ['silk', 'pottery', 'glass', 'rugs'], wants: ['wheat', 'spices', 'linen', 'coffee', 'dates', 'soap', 'sugar', 'copper', 'pistachios', 'oil'] },
    'Shiraz':     { makes: ['rosewater', 'wine', 'rugs', 'glass'], wants: ['wheat', 'spices', 'linen', 'coffee', 'soap', 'sugar', 'dates', 'copper', 'pearls', 'silk'] },
    'Yazd':       { makes: ['silk', 'pottery', 'rugs'], wants: ['wheat', 'spices', 'glass', 'linen', 'coffee', 'soap', 'sugar', 'dates', 'copper', 'pistachios'] },
    'Kerman':     { makes: ['pistachios', 'copper', 'pottery'], wants: ['silk', 'spices', 'glass', 'linen', 'coffee', 'soap', 'sugar', 'wheat', 'dates', 'oil'] },
    'Ahvaz':      { makes: ['sugar', 'wheat', 'dates'], wants: ['silk', 'spices', 'glass', 'linen', 'coffee', 'soap', 'copper', 'pottery', 'oil', 'pearls'] },
    'Nishapur':   { makes: ['silk', 'pottery', 'glass', 'pistachios'], wants: ['wheat', 'spices', 'linen', 'coffee', 'soap', 'sugar', 'dates', 'copper', 'pearls', 'porcelain'] },
    'Ankara':     { makes: ['wheat', 'rugs', 'pistachios', 'copper'], wants: ['silk', 'spices', 'glass', 'soap', 'linen', 'coffee', 'sugar', 'dates', 'oil', 'pearls'] },
    // Upper Egypt along the Nile
    'Beni Suef':  { makes: ['cotton', 'wheat', 'pottery'], wants: ['coffee', 'spices', 'soap', 'glass', 'oil', 'dates'] },
    'Minya':      { makes: ['cotton', 'sugar', 'wheat'], wants: ['coffee', 'spices', 'soap', 'glass', 'linen', 'fish'] },
    'Asyut':      { makes: ['wheat', 'cotton', 'pottery', 'linen'], wants: ['coffee', 'incense', 'spices', 'soap', 'glass', 'copper', 'silk'] },
    'Qus':        { makes: ['pottery', 'wheat', 'dates'], wants: ['fish', 'oil', 'soap', 'coffee', 'salt', 'spices'] },
    'Luxor':      { makes: ['wheat', 'cotton', 'pottery', 'linen'], wants: ['coffee', 'spices', 'incense', 'glass', 'silk', 'soap', 'copper', 'rosewater', 'pearls'] },
    'Aswan':      { makes: ['dates', 'cotton', 'pottery', 'incense'], wants: ['wheat', 'oil', 'linen', 'glass', 'silk', 'soap', 'coffee', 'spices', 'pearls'] },
    // The Hijaz, the Red Sea and Mecca
    'Tabuk':      { makes: ['dates', 'wheat'], wants: ['coffee', 'spices', 'linen', 'soap', 'oil', 'glass', 'fish', 'cotton', 'pistachios'] },
    'Yanbu':      { makes: ['fish', 'dates', 'pearls'], wants: ['wheat', 'linen', 'cotton', 'coffee', 'spices', 'glass', 'soap', 'silk', 'pottery', 'myrrh'] },
    'Jeddah':     { makes: ['pearls', 'coffee', 'myrrh', 'dates'], wants: ['wheat', 'linen', 'cotton', 'spices', 'glass', 'soap', 'silk', 'sugar', 'porcelain', 'amber', 'rosewater', 'incense'] },
    'Mecca':      { makes: ['incense', 'myrrh', 'rosewater', 'dates'], wants: ['wheat', 'linen', 'coffee', 'spices', 'soap', 'glass', 'silk', 'sugar', 'pearls', 'porcelain', 'amber', 'musk', 'cotton'] },
    'Taif':       { makes: ['rosewater', 'honey', 'dates'], wants: ['wheat', 'coffee', 'spices', 'linen', 'soap', 'glass', 'pottery', 'cotton', 'myrrh'] },
    // The Persian Gulf
    'Basra':      { makes: ['dates', 'silk', 'pearls', 'spices'], wants: ['wheat', 'linen', 'cotton', 'copper', 'glass', 'soap', 'coffee', 'pistachios', 'porcelain', 'amber', 'musk', 'wine', 'myrrh'] },
    'Ubulla':     { makes: ['fish', 'dates', 'pottery'], wants: ['wheat', 'oil', 'linen', 'soap', 'coffee', 'silk', 'glass', 'cotton', 'pearls'] },
    'Qatif':      { makes: ['pearls', 'dates', 'fish'], wants: ['wheat', 'linen', 'coffee', 'spices', 'soap', 'glass', 'copper', 'silk', 'pottery', 'oil'] },
    'Hormuz':     { makes: ['pearls', 'spices', 'silk'], wants: ['wheat', 'dates', 'linen', 'copper', 'glass', 'soap', 'coffee', 'wine', 'cotton', 'pistachios', 'porcelain', 'amber', 'myrrh'] },
    // Anatolia
    'Tarsus':     { makes: ['wheat', 'wine', 'linen', 'oil', 'cotton'], wants: ['coffee', 'spices', 'silk', 'glass', 'sugar', 'incense', 'soap', 'copper', 'pearls', 'myrrh'] },
    'Antalya':    { makes: ['wine', 'oil', 'carob'], wants: ['coffee', 'spices', 'silk', 'glass', 'sugar', 'incense', 'soap', 'linen', 'cotton', 'pearls', 'myrrh'] },
    'Alanya':     { makes: ['wine', 'carob', 'fish'], wants: ['wheat', 'coffee', 'spices', 'linen', 'soap', 'glass', 'oil', 'sugar', 'cotton', 'incense'] },
    'Konya':      { makes: ['wheat', 'pistachios', 'rugs', 'linen'], wants: ['coffee', 'spices', 'silk', 'glass', 'sugar', 'incense', 'soap', 'pearls', 'porcelain', 'wine'] },
    'Kayseri':    { makes: ['wheat', 'pistachios', 'copper', 'rugs'], wants: ['coffee', 'spices', 'silk', 'glass', 'soap', 'linen', 'incense', 'pearls', 'wine', 'sugar'] },
    'Sivas':      { makes: ['wheat', 'copper', 'rugs'], wants: ['coffee', 'spices', 'silk', 'glass', 'soap', 'wine', 'sugar', 'pistachios', 'cotton'] },
    'Erzurum':    { makes: ['wheat', 'copper', 'rugs'], wants: ['coffee', 'spices', 'silk', 'glass', 'soap', 'linen', 'sugar', 'dates', 'pistachios'] },
    'Malatya':    { makes: ['wheat', 'oil', 'cotton', 'rugs'], wants: ['coffee', 'spices', 'silk', 'glass', 'soap', 'linen', 'sugar', 'pistachios', 'incense'] },
    'Adana':      { makes: ['wheat', 'cotton', 'linen', 'oil'], wants: ['coffee', 'spices', 'silk', 'glass', 'soap', 'sugar', 'incense', 'copper', 'pearls'] },
    // Cyprus
    'Nicosia':    { makes: ['wine', 'carob', 'linen', 'copper'], wants: ['coffee', 'spices', 'silk', 'glass', 'sugar', 'incense', 'soap', 'pearls', 'myrrh', 'porcelain'] },
    'Famagusta':  { makes: ['wine', 'carob', 'cotton'], wants: ['coffee', 'spices', 'silk', 'glass', 'sugar', 'incense', 'soap', 'pearls', 'myrrh', 'pistachios'] },
    'Limassol':   { makes: ['wine', 'carob', 'dates'], wants: ['coffee', 'spices', 'silk', 'glass', 'sugar', 'soap', 'linen', 'incense', 'copper', 'pearls'] },
    'Paphos':     { makes: ['wine', 'carob', 'copper'], wants: ['coffee', 'spices', 'silk', 'glass', 'sugar', 'soap', 'linen', 'incense', 'pearls', 'pottery'] },
    // The Levant and Cilicia coast
    'Tyre':       { makes: ['glass', 'oil', 'wine'], wants: ['wheat', 'spices', 'linen', 'silk', 'coffee', 'incense', 'copper', 'sugar'] },
    'Beirut':     { makes: ['silk', 'soap', 'oil'], wants: ['spices', 'wheat', 'linen', 'glass', 'coffee', 'sugar', 'incense', 'copper'] },
    'Tripoli':    { makes: ['sugar', 'oil', 'soap'], wants: ['spices', 'linen', 'silk', 'coffee', 'glass', 'incense', 'wheat', 'copper'] },
    'Latakia':    { makes: ['silk', 'wine', 'oil'], wants: ['wheat', 'spices', 'linen', 'coffee', 'glass', 'sugar', 'incense', 'copper'] },
    'Samsun':     { makes: ['wheat', 'nuts', 'fish'], wants: ['coffee', 'spices', 'silk', 'glass', 'sugar', 'soap', 'linen', 'oil'] },
    'Trabzon':    { makes: ['silk', 'wine', 'nuts'], wants: ['wheat', 'coffee', 'spices', 'glass', 'sugar', 'soap', 'linen', 'incense'] },
    // The Red Sea, the Horn and the gulf
    'Al-Wajh':    { makes: ['fish', 'dates'], wants: ['wheat', 'oil', 'linen', 'soap', 'coffee', 'spices', 'glass', 'cotton'] },
    'Al-Luhayya': { makes: ['coffee', 'dates', 'fish'], wants: ['wheat', 'linen', 'soap', 'glass', 'spices', 'silk', 'pottery', 'oil'] },
    'Mocha':      { makes: ['coffee', 'dates', 'pottery'], wants: ['wheat', 'linen', 'soap', 'glass', 'spices', 'silk', 'sugar', 'oil'] },
    'Aden':       { makes: ['incense', 'coffee', 'fish', 'spices'], wants: ['wheat', 'linen', 'soap', 'glass', 'silk', 'sugar', 'oil', 'pottery', 'pearls'] },
    'Zafar':      { makes: ['incense', 'myrrh', 'dates'], wants: ['wheat', 'linen', 'soap', 'glass', 'spices', 'silk', 'copper', 'oil'] },
    'Sohar':      { makes: ['copper', 'dates', 'fish'], wants: ['wheat', 'linen', 'coffee', 'spices', 'soap', 'glass', 'silk', 'sugar'] },
    'Muscat':     { makes: ['pearls', 'incense', 'fish'], wants: ['wheat', 'dates', 'linen', 'coffee', 'spices', 'soap', 'glass', 'silk', 'pottery'] },
    'Siraf':      { makes: ['pearls', 'spices', 'silk'], wants: ['wheat', 'dates', 'linen', 'copper', 'glass', 'soap', 'coffee', 'cotton'] },
    'Qulzum':     { makes: ['fish', 'salt', 'dates'], wants: ['wheat', 'oil', 'pottery', 'soap', 'linen', 'spices', 'coffee'] },
    'El-Tur':     { makes: ['fish', 'dates', 'salt'], wants: ['wheat', 'oil', 'pottery', 'soap', 'linen', 'coffee', 'spices'] },
    'Qusayr':     { makes: ['fish', 'pottery', 'dates'], wants: ['wheat', 'oil', 'linen', 'soap', 'glass', 'coffee', 'spices'] },
    'Aydhab':     { makes: ['fish', 'salt', 'incense'], wants: ['wheat', 'oil', 'linen', 'soap', 'pottery', 'coffee', 'spices'] },
    'Zeila':      { makes: ['incense', 'myrrh', 'fish', 'salt'], wants: ['wheat', 'oil', 'linen', 'soap', 'glass', 'coffee', 'spices', 'sugar'] },
    // The Fayyum, Nubia, the Ethiopian highlands and Libya
    'Fayyum':     { makes: ['wheat', 'dates', 'pottery', 'linen'], wants: ['coffee', 'spices', 'soap', 'glass', 'oil', 'silk', 'copper', 'incense', 'sugar'] },
    'Dongola':    { makes: ['dates', 'wheat', 'pottery'], wants: ['coffee', 'spices', 'linen', 'soap', 'glass', 'oil', 'silk', 'incense', 'copper'] },
    'Soba':       { makes: ['wheat', 'cotton', 'pottery'], wants: ['coffee', 'spices', 'linen', 'soap', 'glass', 'incense', 'silk', 'copper', 'dates'] },
    'Aksum':      { makes: ['incense', 'myrrh', 'copper', 'pottery'], wants: ['wheat', 'oil', 'linen', 'soap', 'glass', 'spices', 'coffee', 'silk', 'dates', 'sugar'] },
    'Barqa':      { makes: ['dates', 'oil', 'rugs'], wants: ['wheat', 'coffee', 'spices', 'linen', 'glass', 'soap', 'silk', 'copper', 'sugar', 'incense'] },
  };
  const LOADS = { camel: 10, dromedary: 8 };
  const PACK_NAMES = ['Sandy', 'Rusty', 'Pearl', 'Dune', 'Amber', 'Lotus', 'Onyx', 'Saffron', 'Breeze', 'Juniper'];

  const day = () => Math.floor(Date.now() / 86400000);
  const holdUsed = h => Object.values(h || {}).reduce((n, c) => n + (c?.n || 0), 0);
  const packPrice = id => id === 'dromedary' ? 140 : 85;

  function resetTrade() {
    const s = Quests.store, t = s.trade = {};
    t.team = [{ id: 'camel', name: 'Sandy' }]; t.packs = [{}]; t.shipHold = {}; t.dispatches = []; t.news = [];
    t.migrated = true; t.lastDay = day(); t.upkeepDue = 0;
    s.cargo = {};
    Quests.save();
  }
  function ensureStarter() {
    const t = data();
    if (!t.team.length) { t.team.push({ id: 'camel', name: 'Sandy' }); t.packs.push({}); Quests.save(); }
  }
  function data() {
    const s = Quests.store;
    let t = s.trade;
    if (!t || typeof t !== 'object') t = s.trade = {};
    if (!Array.isArray(t.team)) t.team = [];
    if (!Array.isArray(t.packs)) t.packs = [];
    if (!t.migrated) {
      if (!t.team.length) t.team.push({ id: 'camel', name: 'Sandy' });
      while (t.packs.length < t.team.length) t.packs.push({});
      // old saves kept one shared cargo bag: move its goods into the first pack camel, then the ship
      if (s.cargo && Object.keys(s.cargo).length) {
        t.packs[0] ||= {}; t.shipHold ||= {};
        let room0 = Math.max(0, (LOADS[t.team[0].id] || 10) - holdUsed(t.packs[0]));
        for (const [k, v] of Object.entries(s.cargo)) {
          if (!v || !v.n || !WARES[k]) continue;
          let n = v.n, unit = (v.paid || 0) / n;
          if (room0 > 0) { const take = Math.min(n, room0); t.packs[0][k] = { n: take, paid: unit * take }; n -= take; room0 -= take; }
          if (n > 0) { t.shipHold[k] ||= { n: 0, paid: 0 }; t.shipHold[k].n += n; t.shipHold[k].paid += unit * n; }
        }
        s.cargo = {};
        t.migratedCargo = true;
      }
      t.migrated = true;
    }
    t.shipHold ||= {};
    if (!Array.isArray(t.dispatches)) t.dispatches = [];
    if (!Array.isArray(t.news)) t.news = [];
    while (t.packs.length < t.team.length) t.packs.push({});
    if (t.packs.length > t.team.length) t.packs.length = t.team.length;
        t.lastDay ||= day();
    t.upkeepDue ||= 0;
    if (t.camelAt === undefined) t.camelAt = '';
    if (t.camelFollow === undefined) t.camelFollow = true;
    return t;
  }

  // your pack camels walk with you overland; when you take ship they stay behind in the last town you were in
  const camelNear = (x, z) => {
    if (!Terrain.wet(x, z) && x > -190 && x < 100 && z > -210 && z < 105) return 'Jerusalem';
    let best = '', bd = 1e9;
    for (const t of TOWNS) { const r = (t.r || 40) + 14, d = Math.hypot(t.x - x, t.z - z); if (d <= r && d < bd) { bd = d; best = t.name; } }
    return best;
  };
  const camelTown = () => data().camelAt || '';
  const camelHere = town => { const t = data(); if (!town) return true; if (t.camelFollow !== false) return true; return t.camelAt === town; };
  function moveCaravan() {
    if (typeof Boats === 'undefined' || typeof player === 'undefined') return;
    const t = data();
    if (Boats.aboard || Boats.boarding) {
      // taking ship: your camels stay in the town where you last were on land
      if (t.camelFollow !== false) {
        if (!t.camelAt) {
          const p = player.model.root.position;
          t.camelAt = camelNear(p.x, p.z);
          if (!t.camelAt) { let best = '', bd = 1e9; for (const o of TOWNS) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; best = o.name; } } t.camelAt = best; }
        }
        t.camelFollow = false; Quests.save();
      }
      return;
    }
    const p = player.model.root.position, here = camelNear(p.x, p.z);
    if (t.camelFollow === false) {
      // on foot in the town where they wait: your camels join you again
      if (here && (!t.camelAt || t.camelAt === here)) { t.camelFollow = true; t.camelAt = here; Quests.save(); }
    } else if (here && t.camelAt !== here) { t.camelAt = here; Quests.save(); }
  }

  // what the player carries, across all carriers (a plain merged view for other systems)
  function cargo() {
    const t = data(), out = {};
    for (const h of [...t.packs, t.shipHold]) for (const [k, v] of Object.entries(h || {})) {
      if (!v || !v.n) continue;
      out[k] ||= { n: 0, paid: 0 }; out[k].n += v.n; out[k].paid += v.paid || 0;
    }
    return out;
  }
  const carried = () => { const t = data(); return [...t.packs, t.shipHold].reduce((n, h) => n + holdUsed(h), 0); };

  const hasQuay = town => typeof QUAYS !== 'undefined' && QUAYS.some(q => q.name === town);
  const shipHere = town => hasQuay(town) && typeof Boats !== 'undefined' && Boats.atPort && Boats.atPort(town);
  const shipCap = () => (typeof Boats !== 'undefined' && Boats.capacity) ? (Boats.capacity() || 0) : 0;
  const shipLabel = () => (typeof Boats !== 'undefined' && Boats.shipName) ? Boats.shipName() : 'Ship';
  const shipWhereText = () => (typeof Boats !== 'undefined' && Boats.where) ? Boats.where() : 'at another port';
  function holders(town) {
    const t = data(), list = [], camelsHere = camelHere(town);
    t.team.forEach((c, i) => list.push({
      key: 'p' + i, kind: 'pack', index: i, camel: c, label: `${c.name} (${c.id === 'dromedary' ? 'dromedary' : 'pack camel'})`,
      cap: LOADS[c.id] || 10, cargo: t.packs[i] || (t.packs[i] = {}), here: camelsHere, elsewhere: !camelsHere, place: t.camelAt || '',
    }));
    const cap = shipCap(), here = shipHere(town);
    list.push({ key: 'ship', kind: 'ship', label: `${shipLabel()} (ship hold)`, cap, cargo: t.shipHold, here, elsewhere: cap > 0 && !here });
    return list;
  }
  const accessible = town => holders(town).filter(h => h.here);
  function capacity(town) {
    const hs = holders(town), acc = hs.filter(h => h.here);
    const camel = hs.filter(h => h.kind === 'pack' && h.here).reduce((n, h) => n + h.cap, 0);
    const sh = hs.find(h => h.kind === 'ship');
    return { camel, ship: sh && sh.here ? sh.cap : 0, total: acc.reduce((n, h) => n + h.cap, 0), holders: hs, accessible: acc,
      used: hs.reduce((n, h) => n + holdUsed(h.cargo), 0), room: acc.reduce((n, h) => n + Math.max(0, h.cap - holdUsed(h.cargo)), 0), packs: hs.filter(h => h.kind === 'pack').length };
  }
  const heldOf = hs => {
    const out = {};
    for (const h of hs) for (const [k, v] of Object.entries(h.cargo || {})) {
      if (!v || !v.n) continue;
      out[k] ||= { n: 0, paid: 0 }; out[k].n += v.n; out[k].paid += v.paid || 0;
    }
    return out;
  };

  // the market moves a little each day, and each ware has its own drift in each town
  const record = () => { const s = Quests.store; s.market ||= {}; return s.market; };
  const shiftOf = (town, k) => { const r = record()[town + '|' + k]; return r && r.d === day() ? r.n : 0; };
  function shift(town, k, add) {
    const key = town + '|' + k, r = record(), cur = r[key] && r[key].d === day() ? r[key].n : 0;
    r[key] = { d: day(), n: clamp(cur + add, -0.3, 0.3) };
  }
  const lean = (town, k) => { const m = MARKETS[town]; return !m ? 1 : m.makes.includes(k) ? 0.58 : m.wants.includes(k) ? 1.55 : 1; };
  function basePrice(town, k) {
    let n = day();
    for (const c of town + k) n = (n * 31 + c.charCodeAt(0)) % 100003;
    const drift = 0.93 + (n % 15) * 0.01, ev = typeof Events !== 'undefined' && Events.marketTown === town ? 1.1 : 1;
    return Math.max(1, Math.round(WARES[k].base * lean(town, k) * drift * ev * (1 + shiftOf(town, k))));
  }
  function price(town, k) {
    const base = basePrice(town, k);
    return typeof Rep !== 'undefined' ? Rep.marketBuy(base) : base;   // reputation changes what a merchant asks
  }
  function fetches(town, k) {
    const ev = typeof Events !== 'undefined' && Events.marketTown === town ? 1.2 : 1;
    const base = Math.max(1, Math.floor(basePrice(town, k) * 0.86 * ev));
    return typeof Rep !== 'undefined' ? Rep.marketSell(base) : base;   // and what a merchant pays
  }
  const TOWN_NAMES = new Set(TOWNS.filter(t => !t.small).map(t => t.name));
  const bestDests = (k, from, n = 2) => Object.keys(MARKETS).filter(t => t !== from && TOWN_NAMES.has(t))
    .map(t => [t, fetches(t, k)]).sort((a, b) => b[1] - a[1]).slice(0, n);
  const best = (k, from, n = 2) => bestDests(k, from, n).map(([t]) => t).join(', ');

  // target carrier for buying: 'auto' fills pack camels first, then the ship, or pick one carrier
  let target = 'auto';
  const targetHolder = (town) => accessible(town).find(h => h.key === target);
  function maxBuy(town, k, holder = target) {
    const p = price(town, k), acc = accessible(town), fit = Math.floor(Quests.state.silver / p);
    if (holder === 'auto') return Math.max(0, Math.min(fit, acc.reduce((n, h) => n + Math.max(0, h.cap - holdUsed(h.cargo)), 0)));
    const h = acc.find(h => h.key === holder);
    return h ? Math.max(0, Math.min(fit, h.cap - holdUsed(h.cargo))) : 0;
  }
  function buy(town, k, n = 1, holder = target) {
    if (typeof Prayer !== 'undefined' && Prayer.closed) { say('The market is closed for prayer', 1.8); return 0; }
    const p = price(town, k), acc = accessible(town);
    if (!acc.length) { say('No pack camel or ship of yours is in this city', 2.2); return 0; }
    const pool = holder === 'auto' ? acc : acc.filter(h => h.key === holder);
    let got = 0;
    for (let i = 0; i < n; i++) {
      if (Quests.state.silver < p) break;
      const h = pool.find(h => holdUsed(h.cargo) < h.cap);
      if (!h) break;
      if (!Quests.spend(p)) break;
      const e = h.cargo[k] ||= { n: 0, paid: 0 };
      e.n++; e.paid += p; got++;
    }
    if (got) {
      shift(town, k, got * 0.014);
      const st = typeof Cosmetics !== 'undefined' ? Cosmetics.stats() : (Quests.store.stats ||= {});
      st.bought = (st.bought || 0) + got;
      if (RARE.includes(k)) { const c = Quests.store.cos ||= {}; c.rare ||= []; if (!c.rare.includes(k)) c.rare.push(k); }
      Quests.save(); Sound.buy();
      if (typeof floatText === 'function') floatText(`Bought ${WARES[k].name} × ${got}`, '#ffe2a0');
    }
    return got;
  }
  function sell(town, k, n = 1) {
    if (typeof Prayer !== 'undefined' && Prayer.closed) { say('The market is closed for prayer', 1.8); return 0; }
    const acc = accessible(town), p = fetches(town, k);
    if (!acc.length) { say('No pack camel or ship of yours is in this city', 2.2); return 0; }
    let sold = 0;
    while (sold < n) {
      const h = acc.find(h => h.cargo[k] && h.cargo[k].n > 0);
      if (!h) break;
      const e = h.cargo[k];
      e.paid -= e.paid / e.n;
      if (--e.n <= 0) delete h.cargo[k];
      Quests.earn(p); sold++;
    }
    if (sold) {
      shift(town, k, -sold * 0.014);
      const st = typeof Cosmetics !== 'undefined' ? Cosmetics.stats() : (Quests.store.stats ||= {});
      st.sold = (st.sold || 0) + sold; st.soldValue = (st.soldValue || 0) + sold * p;
      if (typeof Rep !== 'undefined' && Rep.onFairTrade) Rep.onFairTrade(sold, town);
      Quests.save(); Sound.coin();
      if (typeof floatText === 'function') floatText(`Sold ${WARES[k].name} × ${sold}  +${sold * p} silver`, '#ffd76a');
      if (typeof Tutorial !== 'undefined') Tutorial.onEvent('sold', { k, n: sold, p });
    }
    return sold;
  }

  // carriers: hire and dismiss pack camels
  function hirePack(town, id = 'camel') {
    const t = data();
    if (!camelHere(town)) { say(`Your pack camels are in ${t.camelAt || 'another town'}. Bring them here first`, 2.2); return false; }
    if (t.team.length >= 6) { say('Six pack camels are all one caravan can manage', 1.8); return false; }
    if (id !== 'camel' && id !== 'dromedary') return false;
    const cost = packPrice(id);
    if (!Quests.spend(cost)) { say(`You need ${cost} silver to buy a pack ${id === 'dromedary' ? 'dromedary' : 'camel'}`, 1.8); return false; }
    let name = PACK_NAMES.find(n => !t.team.some(c => c.name === n)) || `Camel ${t.team.length + 1}`;
    t.team.push({ id, name }); t.packs.push({});
    t.lastDay = day(); Quests.save(); Sound.buy();
    say(`${name} the pack ${id === 'dromedary' ? 'dromedary' : 'camel'} joins your caravan (${t.team.length} of 6)`, 2.2);
    if (typeof floatText === 'function') floatText(`${name} joins the caravan  -${cost} silver`, '#ffd76a');
    return true;
  }
  function dismissPack(town, index) {
    const t = data(), c = t.team[index];
    if (!c) return false;
    if (t.team.length <= 1) { say('You need at least one pack camel', 1.6); return false; }
    if (holdUsed(t.packs[index]) > 0) { say(`${c.name} is still carrying goods. Unload them first.`, 1.8); return false; }
    const back = Math.round(packPrice(c.id) * 0.45);
    t.team.splice(index, 1); t.packs.splice(index, 1);
    Quests.earn(back); Quests.save(); Sound.coin();
    say(`${c.name} is sold for ${back} silver`, 2);
    return true;
  }

  // moving goods to and from the shared camp chest
  function takeFromHolds(k, n) {
    const t = data(); let moved = 0;
    for (const h of [...t.packs, t.shipHold]) {
      const e = h[k];
      while (moved < n && e && e.n > 0) { e.paid -= e.paid / e.n; if (--e.n <= 0) delete h[k]; moved++; }
      if (moved >= n) break;
    }
    if (moved) Quests.save();
    return moved;
  }
  function putIntoCargo(k, n) {
    const t = data(), town = null; let moved = 0;
    const hs = holders(town).filter(h => h.kind === 'pack');
    for (let i = 0; i < n; i++) {
      const h = hs.find(h => holdUsed(h.cargo) < h.cap);
      if (!h) break;
      const e = h.cargo[k] ||= { n: 0, paid: 0 };
      e.n++; e.paid += WARES[k] ? WARES[k].base : 5; moved++;
    }
    if (moved) Quests.save();
    return moved;
  }

  /* ---------- paid caravans to other markets ---------- */
  const guardCount = () => { const o = Quests.store.cos?.owned || []; return (o.includes('st_guard') ? 1 : 0) + (o.includes('st_guard2') ? 1 : 0); };
  const townAt = name => TOWNS.find(t => t.name === name);
  function townDist(a, b) { const p = townAt(a), q = townAt(b); return p && q ? Math.hypot(p.x - q.x, p.z - q.z) : 1500; }
  const dispatchFee = (town, dest) => Math.max(10, Math.round(8 + townDist(town, dest) * 0.004));
  const dispatchTime = (town, dest) => clamp(Math.round(townDist(town, dest) / 90), 10, 120);
  const dispatchRisk = () => Math.max(0.04, 0.12 - guardCount() * 0.04);
  function dispatch(town, k, n, dest) {
    if (!WARES[k] || !MARKETS[dest] || dest === town || n <= 0) return false;
    const acc = accessible(town), have = heldOf(acc)[k]?.n || 0;
    n = Math.min(n, have);
    if (n <= 0) return false;
    const fee = dispatchFee(town, dest);
    if (!Quests.spend(fee)) { say(`The caravan asks ${fee} silver`, 1.8); return false; }
    const items = {}, t = data();
    let left = n;
    for (const h of acc) {
      const e = h.cargo[k]; if (!e || e.n <= 0 || left <= 0) continue;
      const take = Math.min(left, e.n), unit = (e.paid || 0) / e.n;
      items[k] ||= { n: 0, paid: 0 }; items[k].n += take; items[k].paid += unit * take;
      e.n -= take; e.paid -= unit * take; if (e.n <= 0) delete h.cargo[k];
      left -= take;
    }
    const secs = dispatchTime(town, dest), risk = dispatchRisk();
    t.dispatches.push({ town, dest, items, fee, risk, due: Date.now() + secs * 1000, guards: guardCount() });
    Quests.save(); Sound.accept();
    say(`A hired caravan leaves ${town} for ${dest} with ${n} loads (${secs}s, fee ${fee} silver)`, 2.6);
    if (typeof floatText === 'function') floatText(`Caravan to ${dest} departs  -${fee} silver`, '#ffe2a0');
    return true;
  }
  function finishDispatch(d) {
    const t = data(), robbed = Math.random() < d.risk;
    let silver = 0, kept = 0, lost = 0;
    for (const [k, it] of Object.entries(d.items || {})) {
      let n = it.n;
      if (robbed) { const keep = Math.floor(n / 2); lost += n - keep; n = keep; }
      if (n > 0) {
        kept += n; silver += n * fetches(d.dest, k); shift(d.dest, k, -n * 0.01);
      }
    }
    const fee = Math.round(silver * 0.06); silver = Math.max(0, silver - fee);
    if (silver > 0) Quests.earn(silver);
    if (kept > 0) {
      const st = typeof Cosmetics !== 'undefined' ? Cosmetics.stats() : (Quests.store.stats ||= {});
      st.sold = (st.sold || 0) + kept; st.soldValue = (st.soldValue || 0) + silver;
    }
    const msg = robbed
      ? `Caravan to ${d.dest} was robbed on the road: ${lost} loads lost${kept ? `, ${kept} sold for ${silver} silver` : ', nothing was left'}.`
      : `Caravan reached ${d.dest}: ${kept} loads sold for ${silver} silver (agent's fee ${fee}).`;
    t.news.push(msg);
    void msg;
  }
  function upkeep(t) {
    const today = day();
    if (today <= t.lastDay) return;
    t.lastDay = today;
    const shipId = typeof Boats !== 'undefined' ? Boats.shipId : 'skiff';
    const fee = (t.team.length * 2 + (shipId && shipId !== 'skiff' ? 4 : 0)) + (t.upkeepDue || 0);
    if (!fee) return;
    if (Quests.state.silver >= fee) { Quests.spend(fee); t.upkeepDue = 0; t.lastPaid = fee; t.news.push(`Carrier upkeep paid: ${fee} silver.`); }
    else { t.upkeepDue = fee; t.news.push(`Carrier upkeep of ${fee} silver is due; your crews wait for pay.`); }
    Quests.save();
  }
  let tickClock = 0;
  function update(dt) {
    moveCaravan();
    tickClock += dt || 0;
    if (tickClock < 0.5) return;
    tickClock = 0;
    const t = data();
    upkeep(t);
    let changed = false;
    for (let i = t.dispatches.length - 1; i >= 0; i--) {
      if (Date.now() >= t.dispatches[i].due) { finishDispatch(t.dispatches[i]); t.dispatches.splice(i, 1); changed = true; }
    }
    if (t.news.length) {
      const msg = t.news.shift(); changed = true;
      if (typeof say === 'function') say(msg, 3);
      if (typeof floatText === 'function') floatText(msg, '#ffe2a0');
    }
    if (changed) Quests.save();
  }

  /* ---------- the market screen ---------- */
  function el(tag, props, parent) {
    const node = Object.assign(document.createElement(tag), props);
    parent?.append(node);
    return node;
  }
  let filt = 'all', amt = '1', order = 'useful', dWare = null, dDest = null;
  function whyNot(town) {
    const cap = capacity(town);
    if (cap.camel || cap.ship) return '';
    const camelWhere = camelTown() || 'another town', ship = shipLabel().toLowerCase();
    if (hasQuay(town)) {
      return `You can’t trade in ${town} yet: your pack camels are in ${camelWhere}, and your ${ship} is not in this harbour (she is ${shipWhereText()}). Bring your camel overland to ${town}, or bring your ${ship} here — or pay the harbour master below to bring her here.`;
    }
    return `You can’t trade in ${town} yet: your pack camels are in ${camelWhere}. Bring your camel overland to ${town} to trade here. There is no harbour here for a ship.`;
  }
  const tabsList = [['all', 'All wares'], ['exports', 'Exports'], ['imports', 'Imports'], ['cargo', 'My carriers']];
  const orders = [['useful', 'Best for trading'], ['cheap', 'Cheapest to buy'], ['dear', 'Best to sell here'], ['az', 'Name A–Z']];
  const amounts = [['1', '1'], ['5', '5'], ['10', '10'], ['all', 'All']];

  function draw(town) {
    const t = data(), m = MARKETS[town], cap = capacity(town), used = carried(), roomNow = cap.room;
    if (target !== 'auto' && !cap.accessible.some(h => h.key === target)) target = 'auto';
    const acc = cap.accessible, accHeld = heldOf(acc), allHeld = heldOf(cap.holders);
    const oldList = $('talkBody').querySelector('ul.wareList'), keepScroll = oldList ? oldList.scrollTop : 0;
    const body = document.createDocumentFragment();
    // who and what this market is
    const head = el('div', { className: 'tradeHead' }, body);
    head.append(Images.el('market', 'pic'));
    const info = el('div', {}, head);
    el('b', { textContent: `${town} market` }, info);
    const chips = el('div', { className: 'chips' }, info);
    el('span', { className: 'chipLabel', textContent: 'Exports:' }, chips);
    if (m.makes.length) for (const k of m.makes) el('span', { className: 'chip exp', textContent: WARES[k].name, title: `Made here: ${WARES[k].name} is cheap to buy here` }, chips);
    else el('span', { className: 'chip none', textContent: 'Nothing made here' }, chips);
    el('span', { className: 'chipLabel', textContent: 'Imports:' }, chips);
    if (m.wants.length) for (const k of m.wants) el('span', { className: 'chip imp', textContent: WARES[k].name, title: `Wanted here: ${WARES[k].name} sells high here` }, chips);
    else el('span', { className: 'chip none', textContent: 'Nothing in demand' }, chips);
    // purse, cargo and carriers
    const bar = el('div', { className: 'tradeBar' }, body);
    const purse = el('span', {}, bar);
    purse.append('Purse: ');
    el('b', { className: 'purseNow', textContent: `${Quests.state.silver} silver` }, purse);
    const cw = el('div', { className: 'cargoWrap' }, bar);
    el('span', { textContent: `Cargo ${used}${cap.room + (cap.used - holdUsed(accHeld)) ? ` · room here ${roomNow}` : ''}` }, cw);
    const meter = el('div', { className: 'cargoBar', title: 'Room in your packs and holds' }, cw);
    el('i', { style: `width:${cap.total ? Math.round(100 * Math.min(1, (cap.total - roomNow) / cap.total)) : 0}%` }, meter);
    el('span', { className: 'muted', textContent: `· pack team ${cap.packs} / 6${cap.ship ? ` · ship hold ${cap.ship} loads here` : ''}` }, bar);
    const carrierLine = el('div', { className: 'tradeNote' }, body);
    for (const h of cap.holders) {
      const away = h.elsewhere
        ? (h.kind === 'ship' ? ` (${shipWhereText()})` : ` (in ${h.place || 'another town'})`)
        : '';
      el('span', { textContent: `${h.label}: ${holdUsed(h.cargo)} / ${h.cap}${away}` }, carrierLine);
      if (h.kind === 'pack' && h.here) {
        const x = el('button', { type: 'button', className: 'mini', textContent: 'Dismiss', title: 'Sell this pack camel back (only when its packs are empty)', style: 'margin-left:6px' }, carrierLine);
        x.onclick = () => { dismissPack(town, h.index); draw(town); };
      }
      carrierLine.append(document.createElement('br'));
    }
    // hire pack camels
    const hire = el('div', { className: 'tradeNote' }, body);
    el('span', { textContent: `Pack camels carry goods for you and travel with you overland. Each camel adds ${LOADS.camel} loads; a dromedary adds ${LOADS.dromedary}. Upkeep: 2 silver per pack camel each day. ` }, hire);
    if (!camelHere(town)) {
      el('span', { textContent: `Your pack camels are in ${camelTown() || 'another town'}. Bring them here overland to hire more camels.` }, hire);
    } else if (t.team.length < 6) {
      for (const [id, label] of [['camel', `Hire pack camel — ${packPrice('camel')} silver`], ['dromedary', `Hire dromedary — ${packPrice('dromedary')} silver`]]) {
        const b = el('button', { type: 'button', textContent: label, disabled: Quests.state.silver < packPrice(id), style: 'margin:4px 4px 0 0' }, hire);
        b.onclick = () => { hirePack(town, id); draw(town); };
      }
    } else el('span', { textContent: 'Your caravan is at its full team of six pack camels.' }, hire);
    const shipHolder = cap.holders.find(h => h.kind === 'ship');
    const quay = hasQuay(town), shipAway = !shipHere(town), shipWord = shipLabel().toLowerCase();
    if (quay && shipAway) {
      const box = el('div', { className: 'tradeNote' }, body);
      if (shipHolder && holdUsed(shipHolder.cargo) > 0) el('div', { textContent: `Your ship holds ${holdUsed(shipHolder.cargo)} loads, but your ${shipWord} is ${shipWhereText()} — she is not in this harbour.` }, box);
      const left = s => Math.max(0, Math.ceil((s.until - Date.now()) / 1000));
      const mySum = typeof Boats !== 'undefined' && Boats.summon ? Boats.summon : null;
      const myVoy = typeof Boats !== 'undefined' && Boats.voyage ? Boats.voyage : null;
      if (myVoy && myVoy.to === town) el('div', { textContent: `Your ${shipWord} is on the road to ${town}. She will be at the quay soon.` }, box);
      else if (mySum && mySum.to === town) el('div', { textContent: `Your ${shipWord} is on her way here. She will be at the quay in about ${left(mySum)}s.` }, box);
      else if (myVoy) el('div', { textContent: `Your ${shipWord} is on the road to ${myVoy.to}.` }, box);
      else if (mySum) el('div', { textContent: `Your ${shipWord} is on her way to ${mySum.to} (about ${left(mySum)}s).` }, box);
      else if (typeof Boats !== 'undefined' && Boats.callBoat) {
        const fee = Boats.callFee(town), secs = Boats.callWait(town);
        el('div', { textContent: `Your ${shipWord} is ${shipWhereText()}. Bring her here, or pay the harbour master to send for her: fee ${fee} silver, about ${secs}s. She berths in open water below the quay.` }, box);
        const b = el('button', { type: 'button', textContent: `Send for my ${shipWord} here — ${fee} silver`, disabled: Quests.state.silver < fee || Boats.aboard || Boats.boarding, style: 'margin-top:4px' }, box);
        if (Quests.state.silver < fee) b.title = 'Not enough silver';
        b.onclick = () => { const r = Boats.callBoat(town); if (r && !r.ok && r.why) say(r.why, 2.6); draw(town); };
      }
    } else if (!quay && shipHolder && holdUsed(shipHolder.cargo) > 0) {
      el('div', { className: 'tradeNote', textContent: `Your ship holds ${holdUsed(shipHolder.cargo)} loads, but there is no harbour at ${town}. Bring her to a port and trade there.` }, body);
    }
    if (quay && !shipAway) el('div', { className: 'tradeNote good', textContent: `Your ${shipWord} is in this harbour. Her hold is open for sea trade here.` }, body);
    if (!camelHere(town) && cap.ship) el('div', { className: 'tradeNote', textContent: `Your pack camels are in ${camelTown() || 'another town'}. You can trade here with your ship’s hold only; bring your camel overland to use your packs here.` }, body);
    const why = whyNot(town);
    if (why) el('div', { className: 'tradeNote', textContent: why }, body);
    if (cap.total) {
      const tgtBox = el('div', { className: 'tradeNote' }, body);
      tgtBox.append('Buy into: ');
      const tsel = el('select', { 'aria-label': 'Choose which carrier receives goods you buy' }, tgtBox);
      const auto = el('option', { value: 'auto', textContent: 'Auto (fill pack camels first, then ship)' }, tsel);
      if (target === 'auto') auto.selected = true;
      for (const h of acc) {
        const o = el('option', { value: h.key, textContent: `${h.label} — ${h.cap - holdUsed(h.cargo)} free` }, tsel);
        if (target === h.key) o.selected = true;
      }
      tsel.onchange = () => { target = tsel.value; draw(town); };
      el('span', { className: 'muted', textContent: target === 'auto' ? ' Goods are spread across carriers with room; each carrier keeps its own hold.' : ' All new goods go into this carrier while it has room.' }, tgtBox);
    }
    if (used) {
      let worth = 0, cost = 0;
      for (const [k, h] of Object.entries(accHeld)) { worth += fetches(town, k) * h.n; cost += h.paid; }
      const diff = worth - cost;
      if (Object.keys(accHeld).length) el('div', { className: 'tradeNote good', textContent: `Your cargo here: you paid ${Math.round(cost)} silver; it sells for ${worth} silver here (${diff >= 0 ? '+' : ''}${diff}).` }, body);
    }
    if (t.upkeepDue) el('div', { className: 'tradeNote', textContent: `Carrier upkeep of ${t.upkeepDue} silver is due. Your crews still work, but pay them when you can.` }, body);
    if (typeof Events !== 'undefined' && Events.marketTown === town) el('div', { className: 'tradeNote good', textContent: 'Market day! Buyers crowd the square and pay a fifth more today.' }, body);
    // ways to sort and filter
    const tools = el('div', { className: 'tradeTools' }, body);
    const tabs = el('div', { className: 'tabs' }, tools);
    for (const [id, label] of tabsList) el('button', { type: 'button', textContent: label, 'aria-pressed': String(filt === id), onclick: () => { filt = id; draw(town); } }, tabs);
    const orderLabel = el('label', {}, tools);
    orderLabel.append('Order ');
    const sel = el('select', { 'aria-label': 'Order of wares' }, orderLabel);
    for (const [id, label] of orders) { const o = el('option', { value: id, textContent: label }, sel); if (order === id) o.selected = true; }
    sel.onchange = () => { order = sel.value; draw(town); };
    const amtBox = el('div', { className: 'amt' }, tools);
    amtBox.append('Each press:');
    for (const [id, label] of amounts) el('button', { type: 'button', textContent: label, 'aria-pressed': String(amt === id), title: id === 'all' ? 'Buy or sell as many as you can' : `Trade ${label} at a time`, onclick: () => { amt = id; draw(town); } }, amtBox);

    // each carrier's own load on the carriers tab
    if (filt === 'cargo') {
      const box = el('div', { className: 'tradeNote' }, body);
      for (const h of cap.holders) {
        const entries = Object.entries(h.cargo || {}).filter(([, v]) => v && v.n > 0);
        const line = el('div', {}, box);
        el('b', { textContent: `${h.label}: ${holdUsed(h.cargo)} / ${h.cap} loads${h.elsewhere ? (h.kind === 'ship' ? ' — not in this harbour' : ` — in ${h.place || 'another town'}`) : ''}` }, line);
        if (!entries.length) el('span', { textContent: ' — empty' }, line);
        else for (const [k, v] of entries) el('span', { textContent: ` · ${WARES[k]?.name || k} × ${v.n}` }, line);
      }
    }

    // the wares
    const list = el('ul', { className: 'wareList' }, body);
    const keys = Object.keys(WARES).filter(k => filt === 'all' || (filt === 'exports' && m.makes.includes(k)) || (filt === 'imports' && m.wants.includes(k)) || (filt === 'cargo' && allHeld[k]));
    const buyP = k => price(town, k), sellP = k => fetches(town, k);
    const group = k => anyHeld(k) ? 0 : m.makes.includes(k) ? 1 : m.wants.includes(k) ? 2 : 3;
    const anyHeld = k => allHeld[k]?.n > 0;
    if (order === 'useful') keys.sort((a, b) => group(a) - group(b) || WARES[a].name.localeCompare(WARES[b].name));
    else if (order === 'cheap') keys.sort((a, b) => buyP(a) - buyP(b));
    else if (order === 'dear') keys.sort((a, b) => sellP(b) - sellP(a));
    else keys.sort((a, b) => WARES[a].name.localeCompare(WARES[b].name));
    if (!keys.length) el('li', { className: 'wareEmpty', textContent: filt === 'cargo' ? 'Your packs and holds are empty. Buy goods at their home towns and carry them to places that want them.' : 'Nothing of that sort here today.' }, list);
    for (const k of keys) {
      const w = WARES[k], bp = buyP(k), sp = sellP(k), have = accHeld[k], anywhere = allHeld[k], made = m.makes.includes(k), wanted = m.wants.includes(k);
      const li = el('li', { className: 'ware' + (have ? ' carrying' : '') }, list);
      li.append(Images.el(w.kind, 'pic'));
      const words = el('div', { className: 'wareInfo' }, li);
      const title = el('b', {}, words);
      el('span', { textContent: w.name }, title);
      if (made) el('span', { className: 'chip exp', textContent: 'Export', title: 'Made here — cheap and plentiful' }, title);
      if (wanted) el('span', { className: 'chip imp', textContent: 'Import', title: 'Wanted here — sells high' }, title);
      if (RARE.includes(k)) el('span', { className: 'chip imp', textContent: 'Rare', title: 'Rare good from a far town: it becomes a status item in your collection' }, title);
      if (have) el('span', { className: 'had', textContent: `×${have.n} in your carriers` }, title);
      else if (anywhere) el('span', { className: 'had', textContent: `×${anywhere.n} in your carriers elsewhere` }, title);
      el('span', { className: 'about', textContent: w.about }, words);
      const avg = have ? Math.round(have.paid / have.n) : 0, gain = have ? sp - avg : 0;
      const line = el('em', { className: 'neutral' }, words);
      line.append(`Buy ${bp} silver · Sell ${sp} silver here · `);
      const dests = bestDests(k, town, 1);
      if (!dests.length) line.append('No other market known.');
      else if (sp >= dests[0][1]) line.append('Best sale is here.');
      else line.append('Best sale: ', Object.assign(document.createElement('span'), { className: 'best', textContent: `${dests[0][0]} (${dests[0][1]} silver)` }));
      if (have) {
        const profit = el('em', { className: gain > 0 ? '' : gain < 0 ? 'loss' : 'neutral' }, words);
        profit.textContent = `You paid ${avg} a load · ${gain >= 0 ? '+' : ''}${gain} each if sold here`;
      }
      const acts = el('div', { className: 'wareActs' }, li);
      const maxB = maxBuy(town, k);
      const want = amt === 'all' ? maxB : Math.min(+amt, maxB);
      const buyLabel = amt === 'all' ? (maxB ? `Buy all (${maxB})` : 'Buy all') : (maxB > 0 ? `Buy ${want}` : `Buy ${amt}`);
      const bb = el('button', { type: 'button', textContent: buyLabel, disabled: maxB < 1 }, acts);
      bb.title = maxB < 1
        ? (!cap.total ? 'No accessible carrier at this market' : !roomNow ? 'No room in your carriers here' : !cap.room && target !== 'auto' ? 'That carrier is full' : Quests.state.silver < bp ? 'Not enough silver' : 'You cannot buy this here')
        : `Costs ${want * bp} silver · goes into ${target === 'auto' ? 'auto carriers' : (acc.find(h => h.key === target)?.label || 'carrier')}${want < +amt && amt !== 'all' ? ` — you can only buy ${want} now` : ''}`;
      bb.onclick = () => { buy(town, k, want); draw(town); };
      if (have) {
        const sq = amt === 'all' ? have.n : Math.min(+amt, have.n);
        const sb = el('button', { type: 'button', className: 'sell', textContent: amt === 'all' ? `Sell all (${have.n})` : `Sell ${sq}` }, acts);
        sb.title = `You get ${sq * sp} silver`;
        sb.onclick = () => { sell(town, k, sq); draw(town); };
      }
    }

    // paid caravans: send goods ahead to another market
    const sendable = Object.keys(accHeld).filter(k => accHeld[k].n > 0);
    const dbox = el('div', { className: 'tradeNote', style: 'margin-top:10px' }, body);
    el('b', { textContent: 'Hire a caravan to sell for you' }, dbox);
    if (!sendable.length) el('div', { textContent: 'Buy goods here first, then you can pay a caravan to carry them to another town and sell them on arrival.' }, dbox);
    else {
      if (!sendable.includes(dWare)) dWare = sendable[0];
      const row1 = el('div', { style: 'margin:5px 0' }, dbox);
      row1.append('Ware: ');
      const sw = el('select', {}, row1);
      for (const k of sendable) { const o = el('option', { value: k, textContent: `${WARES[k].name} × ${accHeld[k].n}` }, sw); if (k === dWare) o.selected = true; }
      sw.onchange = () => { dWare = sw.value; draw(town); };
      row1.append(' To: ');
      const dests = Object.keys(MARKETS).filter(n => n !== town && TOWN_NAMES.has(n)).sort((a, b) => fetches(b, dWare) - fetches(a, dWare));
      if (!dests.includes(dDest)) dDest = dests[0];
      const sd = el('select', {}, row1);
      for (const n of dests) { const o = el('option', { value: n, textContent: `${n} (${fetches(n, dWare)} silver each)` }, sd); if (n === dDest) o.selected = true; }
      sd.onchange = () => { dDest = sd.value; draw(town); };
      const sendN = amt === 'all' ? accHeld[dWare].n : Math.min(+amt, accHeld[dWare].n);
      const fee = dispatchFee(town, dDest || dests[0]), secs = dispatchTime(town, dDest || dests[0]), risk = dispatchRisk();
      const line2 = el('div', {}, dbox);
      el('span', { textContent: `Fee ${fee} silver · about ${secs}s on the road · ${Math.round(risk * 100)}% risk of robbers${guardCount() ? ` (reduced by ${guardCount()} hired guard${guardCount() > 1 ? 's' : ''})` : ' (hired guards reduce this risk)'}. On arrival the goods are sold at ${dDest} prices less a 6% agent's fee. Robbers take half the load.` }, line2);
      const sb = el('button', { type: 'button', textContent: `Send ${sendN} × ${WARES[dWare].name} to ${dDest} — ${fee} silver`, disabled: sendN < 1 || Quests.state.silver < fee, style: 'margin-top:5px' }, dbox);
      sb.onclick = () => { if (dispatch(town, dWare, sendN, dDest)) draw(town); };
    }
    if (t.dispatches.length) {
      const tr = el('div', { className: 'tradeNote' }, body);
      el('b', { textContent: 'Caravans on the road' }, tr);
      for (const d of t.dispatches) {
        const loads = Object.values(d.items || {}).reduce((n, v) => n + v.n, 0), left = Math.max(0, Math.round((d.due - Date.now()) / 1000));
        el('div', { textContent: `${loads} loads to ${d.dest} · arrives in ${left}s · fee ${d.fee} silver · risk ${Math.round(d.risk * 100)}%` }, tr);
      }
    }
    // optional reset for older saves or a fresh trading career
    const rb = el('button', { type: 'button', className: 'mini', textContent: 'Reset trade & carriers', title: 'Clear cargo, pack camels and caravans; keep your silver, story and clothes', style: 'margin-top:8px' }, body);
    rb.onclick = () => {
      Quests.show('Reset your trade?', 'This clears your pack camels, their cargo, your ship hold and any caravans on the road, and gives you one fresh pack camel. Your silver, story, gear, clothes and houses are kept.', [['Reset my trade', () => { resetTrade(); open(town); }], ['Keep my trade', () => open(town)]]);
      $('talk').classList.add('pack', 'trade');
    };
    $('talkText').textContent = '';
    $('talkBody').replaceChildren(body);
    const fresh = $('talkBody').querySelector('ul.wareList');
    if (fresh) fresh.scrollTop = keepScroll;
  }
  function open(town) {
    if (typeof Prayer !== 'undefined' && Prayer.closed) { say(`The market of ${town} is closed for prayer`, 2); return; }
    if (!MARKETS[town]) return;
    filt = 'all'; amt = '1'; order = 'useful'; target = 'auto'; dWare = null; dDest = null;
    Quests.show(`The market of ${town}`, '', [['Close']]);
    $('talk').classList.add('pack', 'trade');
    draw(town);
  }

  /* ---------- where the markets are ---------- */
  const SHRINE_MARKETS = new Set(['Qumran', "Jacob's Well", 'Mount Tabor', 'Mount Gerizim', 'Mount Carmel', 'Mount Nebo', 'Herodium', 'Masada', 'The Pyramids', 'The Sphinx', 'Mount Sinai', 'Shobak', 'Machaerus', 'Qasr al-Hayr', 'Babylon']);
  const marketSpot = t => {
    if (!t.small || t.name === 'Qumran') return { town: t.name, x: t.x, z: t.z };
    for (let r = 3; r <= 18; r += 1.5) for (let k = 0; k < 24; k++) {
      const a = k * Math.PI / 12, x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r;
      if (Terrain.wet(x, z) || inHouse(x, z, 0.5) || insideSolid(new THREE.Vector3(x, height(x, z) + 0.5, z), 0.6)) continue;
      if (typeof clearOfRoads === 'function' && !clearOfRoads(x, z, 0.8, 0.8, 0, 0.5)) continue;
      return { town: t.name, x, z };
    }
    return { town: t.name, x: t.x, z: t.z };
  };
  const spots = TOWNS.filter(t => MARKETS[t.name] && (!t.small || SHRINE_MARKETS.has(t.name))).map(marketSpot);
  // on David Street, a short walk before the Road Bandit, so the first market trip is not a fight
  spots.push({ town: 'Jerusalem', x: -64, z: 12.5 });
  // a pair of scales on a post marks each one
  for (const s of spots) {
    const g = new THREE.Group(), wood = { map: 'wood' };
    // beside the way, not in it
    const [x, z] = [[2.6, 2.6], [-2.6, 2.6], [2.6, -2.6], [-2.6, -2.6], [0, 2.8]].map(([a, b]) => [s.x + a, s.z + b])
      .find(([px, pz]) => !insideSolid(new THREE.Vector3(px, height(px, pz) + 0.5, pz), 0.4)) || [s.x, s.z];
    g.position.set(x, height(x, z), z);
    mesh(box(0.14, 2.3, 0.14), 0x5a3a1c, g, 0, 1.15, 0, wood);
    mesh(box(1.3, 0.09, 0.09), 0x5a3a1c, g, 0, 2.25, 0, wood);
    for (const side of [-0.58, 0.58]) {
      mesh(box(0.015, 0.55, 0.015), 0x3a2a1a, g, side, 1.95, 0);
      mesh(cyl(0.24, 0.16, 0.08, 10), 0xc9a45c, g, side, 1.65, 0, STEEL);
    }
    for (const [dx, c] of [[-0.5, 0xb59a6a], [0.1, 0x8a6a42], [0.55, 0xa8432f]]) mesh(ball(0.3, 6).scale(1, 0.75, 1), c, g, dx, 0.2, 0.45, { map: 'cloth' });
    scene.add(g);
    s.mark = g;
    solid(x, z, 0.3, 0.3, height(x, z) + 2.3);
  }
  spotSources.push(() => {
    const p = player.model.root.position;
    for (const s of spots) s.mark.visible = Math.hypot(s.x - p.x, s.z - p.z) < 160;
    const closed = typeof Prayer !== 'undefined' && Prayer.closed;
    const friday = typeof Prayer !== 'undefined' && Prayer.friday;
    return spots.map(s => ({ x: s.x, z: s.z, r: 4,
      label: closed ? `${s.town} market — closed for prayer` : friday ? `F: trade at the Friday market of ${s.town}` : `F: trade at the market of ${s.town}`,
      act: () => open(s.town) }));
  });

  return { open, carried, price, fetches, WARES, MARKETS, spots, capacity, buy, sell, best, maxBuy, cargo, RARE,
    update, holders, hirePack, dismissPack, dispatch, dispatchFee, dispatchTime, dispatchRisk, resetTrade, ensureStarter, camelHere, camelTown, camelAt: camelTown, whyNot,
    takeFromHolds, putIntoCargo, get target() { return target; }, setTarget: v => { target = v; } };
})();
