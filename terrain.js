'use strict';
/* The lie of the whole land, from the sea to the hills of Moab. A grid of heights is worked out once as the
   game loads: the real shape of the country from SRTM heights (elevation.js), hills and wadis over it, then
   level ground for the towns, graded roads and the beds of the waters. Everywhere something already stood
   stays at height nought. The world is drawn at true scale from real geography: one degree of latitude is
   5000 paces, one degree of longitude 5000 * cos(30) paces, with Jerusalem at the old city centre (-45,-55). */
const BOUNDS = { x0: -93780, x1: 113460, z0: -73360, z1: 121040 };   // the edges of the land you can walk
// the window of the great parchment map: the Levant, Arabia, Egypt, Anatolia, Persia and the seas round them
const ATLAS = { x0: -94080, x1: 113760, z0: -73660, z1: 121340 };
const inX = v => Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, v)), inZ = v => Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, v));
// bridges of boats and the decks of ships: firm footing over water
const PLATFORMS = [];
const platformAt = (x, z) => {
  for (const p of PLATFORMS) {
    const dx = x - p.x, dz = z - p.z, c = Math.cos(p.a || 0), n = Math.sin(p.a || 0);
    if (Math.abs(dx * c - dz * n) < p.hx && Math.abs(dx * n + dz * c) < p.hz) return p;
  }
  return null;
};

// ground already in use round Jerusalem, one bit to each eight paces
const KEEP = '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';

// towns and places: where they are, and how wide a stretch of level ground they need
const SITES = {
  jaffa: [-2071, -1420, 75], lydda: [-1483, -910, 65], ascalon: [-2946, 495, 70], gaza: [-3306, 1325, 70],
  acre: [-638, -5795, 80], latrun: [-1084, -345, 50], hebron: [-565, 1185, 90], beersheba: [-1907, 2585, 55],
  nablus: [128, -2260, 75], nazareth: [301, -4655, 60], tiberias: [1297, -5130, 60], kerak: [2033, 2945, 70],
  nebo: [2120, -5, 45], rachel: [-132, 245, 22], jacob: [215, -2205, 22], engedi: [665, 1585, 40],
  qumran: [994, 145, 30], ramla: [-1561, -805, 58], baytjibrin: [-1431, 795, 46], capernaum: [1492, -5560, 40],
  nain: [518, -4305, 36], arish: [-6194, 3195, 55], pelusium: [-11606, 3645, 55], damietta: [-14701, 1761, 55],
  bilbeis: [-15850, 6745, 60], cairo: [-17174, 8740, 112], fustat: [-17203, 8820, 75], giza: [-17492, 8785, 45],
  alexandria: [-22995, 2845, 100], sinai: [-5436, 16145, 55], pyramids: [-17738, 8950, 160], gadara: [1947, -4405, 52],
  bosra: [5411, -3755, 64], jerash: [2856, -2555, 68], amman: [3029, -905, 72], madaba: [2423, 245, 58],
  shobak: [1297, 6195, 40], petra: [908, 7195, 62], ayla: [-998, 11195, 50], damascus: [4588, -8705, 118],
  homs: [6450, -14805, 64], hama: [6580, -16805, 60], aleppo: [8355, -22155, 92], palmyra: [13162, -13905, 70],
  raqqa: [16280, -20905, 64], hit: [32864, -9355, 66], anbar: [37021, -8255, 60], baghdad: [39532, -7705, 112],
  samarra: [37454, -12155, 76], ctesiphon: [40493, -6608, 46], karbala: [38103, -4255, 62], kufa: [39706, -1305, 66],
  najaf: [39359, -1105, 60], babylon: [39792, -3855, 40], qasrhayr: [16669, -16505, 34], machaerus: [2120, 1045, 30],
  aswan: [-10009, 38269, 72], luxor: [-11118, 30448, 76], qus: [-10636, 29285, 54], asyut: [-17617, 22982, 66],
  minya: [-19497, 18342, 62], benisuef: [-17924, 13395, 58], jeddah: [17059, 51395, 82], yanbu: [12209, 38395, 74],
  mecca: [19917, 51745, 92], taif: [22472, 52445, 72], tabuk: [5801, 16945, 68], basra: [54471, 6295, 88],
  ubulla: [54861, 5745, 72], qatif: [63954, 26245, 74], hormuz: [92039, 22766, 80], konya: [-11910, -30505, 82],
  antalya: [-19574, -25655, 82], alanya: [-14013, -23984, 68], kayseri: [1081, -34805, 78], sivas: [7749, -39905, 76],
  tarsus: [-1431, -25755, 78], nicosia: [-8099, -17005, 82], famagusta: [-5588, -16755, 72], limassol: [-9485, -14555, 72],
  paphos: [-12169, -15005, 68],
};
const HIGHWAYS = [
  [[-488, -40], [-1084, -345], [-1561, -805], [-1483, -910], [-2071, -1420]], // high road 1
  [[-638, -5795], [-770, -5390], [-998, -5305], [-1431, -3405], [-2071, -1420], [-2750, 440], [-2946, 495], [-3306, 1325], [-5390, 2970], [-6194, 3195], [-9680, 3630], [-11606, 3645]], // high road 2
  [[-40, 330], [-132, 245], [-565, 1185], [-1907, 2585]], // high road 3
  [[-565, 1185], [-1431, 795], [-3306, 1325]], // high road 4
  [[-12, -490], [128, -2260], [301, -4655], [1297, -5130]], // high road 5
  [[128, -2260], [215, -2205]], // high road 6
  [[301, -4655], [518, -4305]], // high road 7
  [[301, -4655], [-638, -5795]], // high road 8
  [[1297, -5130], [1430, -5610], [1492, -5560]], // high road 9
  [[440, 40], [994, 145], [951, -455], [1471, -355], [2120, -5], [2423, 245], [2120, 1045]], // high road 10
  [[994, 145], [665, 1585], [388, 3095], [-218, 5345], [-1214, 8595], [-998, 11195]], // high road 11
  [[-1907, 2585], [-1864, 6095], [-1344, 8845], [-998, 10845], [-998, 11195]], // high road 12
  [[2423, 245], [3029, -905], [2856, -2555], [1947, -4405], [5411, -3755], [4588, -8705]], // high road 13
  [[2423, 245], [2033, 2945], [1297, 6195], [908, 7195], [951, 9345], [301, 10595], [-998, 11195]], // high road 14
  [[4588, -8705], [6450, -14805], [6580, -16805], [8355, -22155]], // high road 15
  [[6450, -14805], [13162, -13905], [16669, -16505], [21952, -14155], [28447, -12155], [32864, -9355]], // high road 16
  [[8355, -22155], [16323, -20905], [16280, -20905], [21259, -17805], [24550, -14405], [27581, -12905], [31045, -11155], [32864, -9355]], // high road 17
  [[32864, -9355], [37021, -8255], [39532, -7705]], // high road 18
  [[39532, -7705], [37454, -12155]], // high road 19
  [[39532, -7705], [40493, -6608]], // high road 20
  [[39532, -7705], [38103, -4255], [39792, -3855], [39706, -1305], [39359, -1105]], // high road 21
  [[39359, -1105], [44469, 1345], [48799, 5095], [52479, 5595], [54471, 6295]], // high road 22
  [[54471, 6295], [54861, 5745]], // high road 23
  [[54471, 6295], [53129, 12345], [46461, 16695], [62222, 31845], [63954, 26245]], // high road 24
  [[54471, 6295], [58195, 2245], [64994, 5845], [74909, 10845], [82747, 20445], [92039, 22766]], // high road 25
  [[-17174, 8740], [-17203, 8820], [-17492, 8785]], // high road 26
  [[-17174, 8740], [-17924, 13395], [-19497, 18342], [-17617, 22982], [-10636, 29285], [-11118, 30448], [-10009, 38269]], // high road 27
  [[-17492, 8785], [-20483, 4845], [-22995, 2845]], // high road 28
  [[-14701, 1761], [-14960, 2420], [-15850, 6745], [-17174, 8740]], // high road 29
  [[-11606, 3645], [-13750, 3410], [-14960, 2310], [-14701, 1761]], // high road 30
  [[-6194, 3195], [-6194, 5845], [-6410, 9345], [-5328, 12345], [-5436, 16145]], // high road 31
  [[-998, 11195], [301, 10345], [5801, 16945]], // high road 32
  [[5801, 16945], [9828, 23845], [15890, 32345], [12209, 38395]], // high road 33
  [[12209, 38395], [13750, 39490], [15457, 41845], [17050, 47520], [17059, 51395]], // high road 34
  [[17059, 51395], [19917, 51745], [22472, 52445]], // high road 35
  [[8355, -22155], [4025, -22155], [4400, -25520], [4415, -26405], [388, -26155], [-1431, -25755]], // high road 36
  [[-1431, -25755], [-3410, -24860], [-5631, -23055], [-10230, -21670], [-10394, -21505], [-13860, -23980], [-14013, -23984], [-17270, -25410], [-19574, -25655]], // high road 37
  [[-19574, -25655], [-14854, -27155], [-11910, -30505]], // high road 38
  [[-11910, -30505], [1081, -34805], [7749, -39905]], // high road 39
  [[-1431, -25755], [-2643, -27405], [-998, -30155], [1081, -34805]], // high road 40
  [[-8099, -17005], [-5588, -16755]], // high road 41
  [[-8099, -17005], [-9485, -14555], [-12169, -15005]], // high road 42
  [[-8099, -17005], [-12169, -15005]], // high road 43
  [[-9485, -14555], [-12169, -15005]], // high road 44
  [[-2071, -1420], [-2123, -1420]], // harbour road
  [[-638, -5795], [-823, -5795]], // harbour road
  [[-22995, 2845], [-22995, 2557]], // harbour road
  [[12209, 38395], [12161, 38467]], // harbour road
  [[17059, 51395], [16929, 51408]], // harbour road
  [[63954, 26245], [64060, 26218]], // harbour road
  [[92039, 22766], [92120, 22941]], // harbour road
  [[-1431, -25755], [-1710, -25096]], // harbour road
  [[-19574, -25655], [-19413, -25363]], // harbour road
  [[-14013, -23984], [-14051, -23918]], // harbour road
  [[-5588, -16755], [-5488, -16765]], // harbour road
  [[-9485, -14555], [-9450, -14512]], // harbour road
  [[-12169, -15005], [-12269, -14967]], // harbour road
  [[-998, 11195], [-1132, 11195]], // harbour road
  [[-14701, 1761], [-14787, 1768]], // harbour road
  [[-17174, 8740], [-17299, 8746]], // harbour road
  [[-10009, 38269], [-10109, 38281]], // harbour road
  [[-11118, 30448], [-11245, 30474]], // harbour road
  [[-10636, 29285], [-10756, 29316]], // harbour road
  [[-17617, 22982], [-17433, 23036]], // harbour road
  [[-19497, 18342], [-19364, 18380]], // harbour road
  [[-17924, 13395], [-17790, 13363]], // harbour road
  [[54471, 6295], [54796, 6418]], // harbour road
  [[54861, 5745], [54451, 5742]], // harbour road
];
// the Nile: the river from the south, filling Lake Nasser, and parting below Cairo into the two mouths of the delta
const NILE = [[[-11866,80672],[-11692,79939],[-11743,79623],[-11607,79431],[-11663,78894],[-11649,78156],[-11604,77967],[-11356,77590],[-11037,77430],[-11002,77212],[-10833,77113],[-10776,76915],[-10611,76786],[-10552,76650],[-10389,76530],[-10253,76350],[-9679,76106],[-9360,76230],[-9109,76170],[-8452,75547],[-7961,75413],[-7505,75111],[-7065,75021],[-6957,74894],[-6499,74027],[-6446,73826],[-6474,73615],[-6619,73325],[-6597,73196],[-6415,72933],[-6398,72377],[-5967,71816],[-5881,71635],[-5751,71062],[-5502,70888],[-5404,70671],[-5433,70242],[-5374,69814],[-5440,68727],[-5640,67521],[-5773,67260],[-6118,67255],[-6230,67089],[-6406,66533],[-6633,66440],[-6691,66340],[-6621,65874],[-6627,65578],[-6748,65267],[-7219,65099],[-7263,64312],[-7147,63962],[-7159,63138],[-7226,62950],[-7346,62810],[-7818,62499],[-7846,62298],[-7963,62065],[-8014,61729],[-8140,61627],[-8427,61464],[-9408,61199],[-9586,61265],[-9789,61539],[-10097,61567],[-10223,61664],[-10537,62173],[-10637,62137],[-10867,62418],[-11030,62900],[-11144,63019],[-11303,63082],[-11713,63073],[-11785,63107],[-11823,63338],[-11989,63681],[-12183,63835],[-12328,64033],[-12497,64398],[-12601,64396],[-12713,64280],[-12804,64277],[-13157,64386],[-13829,64921],[-13840,65104],[-13711,65292],[-13699,65538],[-13787,65749],[-13939,65903],[-14125,65978],[-14335,65941],[-14512,66009],[-14838,66564],[-14948,67014],[-15271,67327],[-15375,67588],[-15612,67862],[-15880,68304],[-16028,68442],[-16367,68624],[-16552,68662],[-16910,68632],[-17421,68923],[-17822,68802],[-18127,68612],[-18485,68576],[-18638,68306],[-18781,68193],[-19152,68123],[-19318,67998],[-19616,67207],[-19555,66817],[-19605,66507],[-20107,65878],[-20227,65299],[-20417,64729],[-20520,64636],[-20547,64543],[-20627,63989],[-20536,63596],[-20522,62734],[-20600,62446],[-20532,61992],[-20676,61312],[-20923,60924],[-20923,60528],[-21041,60221],[-21065,59981],[-21317,59811],[-21336,59707],[-21297,59509],[-21193,59436],[-20895,59361],[-20657,59191],[-20314,59191],[-20200,59130],[-20106,58983],[-20033,58644],[-20151,58371],[-20213,57994],[-20107,57484],[-20278,57190],[-20383,57109],[-20686,57068],[-20908,57095],[-20967,57036],[-21097,56726],[-21217,56229],[-21354,55935],[-21323,55767],[-21046,55259],[-21041,55184],[-21183,54997],[-21138,54837],[-21027,54740],[-20874,54772],[-20299,54653],[-20193,54556],[-20147,53970],[-20059,53860],[-20033,53707],[-19621,53477],[-19555,53383],[-19708,52980],[-19646,52819],[-19145,52416],[-18986,52421],[-18726,52258],[-18437,51940],[-18346,51779],[-18483,51577],[-18405,51438],[-18083,51153],[-17926,50799],[-16803,49845],[-17452,47345],[-17669,44845],[-17019,42345],[-14854,40095],[-12256,38845],[-10091,38395],[-10180,38907],[-10209,38478],[-10151,38214],[-10209,37690],[-10062,37330],[-10060,36793],[-9986,36635],[-10094,36579],[-10187,36396],[-10164,36196],[-10003,35791],[-9944,35402],[-9973,34999],[-10241,34320],[-10153,33957],[-10168,33770],[-10276,33432],[-10367,33320],[-11320,32687],[-11565,32429],[-11604,32225],[-11590,31724],[-11832,31302],[-11897,31096],[-11875,30915],[-11723,30785],[-11410,30663],[-11034,29968],[-10746,29898],[-10678,29836],[-10656,29727],[-10833,29435],[-10820,29313],[-10685,29109],[-10585,28812],[-10685,28287],[-10820,28152],[-11177,27943],[-11280,27976],[-11365,28147],[-11521,28176],[-11597,28239],[-12108,28287],[-12366,28503],[-12585,28423],[-12727,28663],[-12837,28696],[-12914,28667],[-13005,28333],[-13270,28132],[-13416,27806],[-13481,27753],[-13726,27737],[-13808,27995],[-13918,27942],[-13933,27551],[-14144,27314],[-14453,27091],[-14519,26940],[-14749,26778],[-14806,26589],[-14818,26138],[-14897,26024],[-14959,26011],[-15134,26120],[-15270,26127],[-15295,26065],[-15225,25717],[-15276,25639],[-15457,25656],[-15566,25596],[-15597,25391],[-16052,24848],[-16233,24311],[-16791,23726],[-17003,23352],[-17031,23157],[-17107,23055],[-17459,22973],[-17555,22769],[-17609,22749],[-17822,22837],[-17837,22496],[-18165,22427],[-18340,22188],[-18464,22111],[-18431,21984],[-18846,21741],[-18973,21546],[-18904,21347],[-18963,20956],[-18754,20457],[-18813,20233],[-18813,19839],[-18915,19767],[-18993,19585],[-18971,18976],[-19022,18657],[-19350,18315],[-19417,18179],[-19435,17948],[-19373,17807],[-19453,17534],[-19439,17234],[-19318,16943],[-19111,16768],[-19032,16606],[-19098,16307],[-18992,15857],[-19022,15711],[-18719,15045],[-18708,14697],[-18579,14476],[-18273,14135],[-18089,13701],[-17808,13483],[-17628,13229],[-17362,12680],[-17400,12104],[-17332,11876],[-17394,11702],[-17261,11479],[-17184,11187],[-17105,11109],[-17147,10719],[-17003,10501],[-17104,10362],[-17155,10178],[-17033,9818],[-17068,9420],[-17184,9101],[-17342,8898],[-17362,8806],[-17292,8226]],[[-17279,8595],[-15504,3745],[-14854,1845],[-14767,1245]],[[-17279,8595],[-18535,4595],[-19834,2595],[-20830,1545]]];
const nileDist = (() => {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const way of NILE) for (const p of way) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  x0 -= 120; x1 += 120; z0 -= 120; z1 += 120;
  return (x, z) => {
    let best = 1e9;
    if (x < x0 || x > x1 || z < z0 || z > z1) return best;
    for (const way of NILE) for (let k = 1; k < way.length; k++) {
      const a = way[k - 1], b = way[k], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
    }
    return best;
  };
})();
/* The two great rivers of the east, the Tigris and the Euphrates, and the Shatt al-Arab below Basra.
   Their beds are cut below the plain and the water lies at RIVER_Y. */
const RIVER_Y = -1.0;
const RIVERS = [[[30944,-26468],[31034,-26241],[31273,-25983],[31427,-25931],[31511,-26020],[31496,-25764],[31568,-25747],[31546,-25592],[31629,-25471],[31516,-25464],[31496,-25412],[31542,-25372],[31629,-25403],[31764,-25338],[31837,-25288],[31896,-25135],[31965,-25102],[32148,-25099],[32212,-25154],[32302,-25153],[32549,-24925],[32696,-24857],[32559,-24792],[32578,-24713],[32776,-24787],[32905,-24728],[32965,-24618],[33042,-24708],[33176,-24686],[33113,-24512],[33234,-24473],[33229,-24388],[33152,-24332],[32912,-24370],[32874,-24168],[32760,-24131],[32578,-23916],[32566,-23682],[33364,-23608],[33557,-23505],[33508,-23322],[33646,-23201],[33855,-23110],[34180,-23144],[34150,-23056],[34389,-22799],[34449,-22594],[34389,-22594],[34531,-22347],[34955,-21862],[34919,-21761],[34936,-21563],[35099,-21320],[35099,-21123],[35141,-21055],[35069,-20748],[35188,-20676],[35206,-20558],[35079,-20419],[35010,-20471],[35010,-20127],[34901,-20101],[34892,-19832],[35040,-19699],[35023,-19626],[34860,-19581],[34688,-19378],[34800,-19185],[34685,-18926],[34838,-18513],[34810,-18213],[35040,-17967],[35223,-17880],[35249,-17817],[35189,-17750],[35217,-17694],[35161,-17557],[35473,-17482],[35456,-17387],[35327,-17322],[35308,-17267],[35363,-17160],[35781,-16709],[35982,-16600],[35959,-16496],[36172,-16308],[36123,-16139],[35993,-16006],[35904,-15819],[35978,-15742],[35979,-15564],[36076,-15439],[36144,-15102],[36396,-14992],[36416,-14873],[36497,-14854],[36570,-14719],[36524,-14612],[36647,-14473],[36647,-14286],[36720,-14139],[36745,-13923],[36977,-13804],[37029,-13019],[37228,-12587],[37206,-12333],[37413,-12077],[37518,-11819],[37664,-11684],[37921,-11562],[38818,-11435],[38985,-11316],[39145,-11389],[39235,-11363],[39610,-11162],[39827,-10973],[39912,-10832],[39896,-10556],[39748,-10333],[39660,-10073],[39669,-9982],[39817,-9778],[39642,-9305],[39371,-9222],[39386,-9026],[39310,-8906],[39321,-8560],[39482,-8381],[39466,-8149],[39575,-8019],[39664,-7783],[39600,-7707],[39617,-7629],[39716,-7576],[39913,-7601],[39958,-7458],[40092,-7320],[40081,-7021],[40256,-6944],[40357,-6836],[40469,-6520],[40624,-6541],[40711,-6351],[40856,-6236],[41171,-6271],[41126,-6026],[41197,-6014],[41335,-6088],[41500,-5942],[41608,-6016],[41723,-5841],[41944,-5771],[42170,-5535],[42483,-5657],[42564,-5629],[42582,-5545],[42450,-5475],[42420,-5388],[42752,-5087],[42897,-5127],[43077,-5041],[43461,-5026],[43513,-4915],[43411,-4622],[43629,-4601],[43753,-4395],[43944,-4396],[44149,-4023],[44229,-4006],[44305,-4078],[44519,-4131],[44596,-4039],[44556,-3906],[44582,-3827],[44659,-3820],[44834,-3932],[44925,-3845],[45022,-3847],[45164,-3975],[45327,-3935],[45489,-3743],[45729,-3812],[45807,-3666]],[[52843,3751],[52843,3430],[52786,3310],[52937,3099],[52816,2997],[52811,2940],[52874,2607],[52757,2227],[52848,2066],[52843,1969],[52590,1748],[52586,1482],[52419,1291],[52192,1187],[51985,798],[51805,638],[51758,368],[51613,288],[51510,-204],[51569,-375],[51547,-474],[51391,-634],[51066,-544],[51019,-471],[50815,-501],[50528,-898],[50370,-1465],[50228,-1552],[50051,-1531],[49956,-1676],[49749,-1799],[49630,-2212],[49759,-2441],[49695,-2746],[49879,-2946],[49548,-3509],[49386,-3617],[49039,-3676],[48719,-3802],[48144,-3796],[47985,-3906],[47646,-3981],[47528,-4072],[47335,-4359],[47085,-4428],[46863,-4352],[46767,-4266],[46481,-4206],[46310,-3911],[46204,-3934],[46044,-3881],[45904,-3717],[45798,-3710]],[[44325,2319],[44210,2351],[43469,2177],[43321,2212],[43171,1836],[42877,1705],[42502,1765],[42251,1628],[42022,1692],[41662,1389],[41504,1415],[41378,1526],[41258,1389],[40915,1218],[40632,844],[40354,740],[40114,549],[40027,323],[40157,15],[40085,-237],[40042,-833],[39908,-1164],[39698,-1420],[39654,-1597],[39520,-1745],[39461,-2174],[39508,-2528],[39418,-2634],[39221,-3206],[39283,-3387],[39253,-3488],[38937,-4006],[38927,-4193],[39227,-5153],[39069,-5552],[38904,-5598],[38849,-5783],[38733,-5827],[38746,-6086],[38660,-6317],[38573,-6309],[38394,-6559],[38453,-6559],[38416,-6602],[38128,-6801],[38276,-6866],[37925,-7003],[37784,-6934],[37698,-6998],[37570,-7216],[37445,-7180],[37488,-7116],[37450,-7064],[37371,-7069],[37295,-7180],[37266,-7458],[37176,-7483],[37144,-7415],[37044,-7673],[36940,-7657],[36910,-7899],[36853,-7913],[36792,-7828],[36540,-8096],[36435,-8138],[36419,-8051],[36275,-8033],[36230,-8142],[36096,-8159],[36048,-8272],[35926,-8180],[35786,-8175],[35724,-8231],[35752,-8309],[35725,-8272],[35567,-8295],[35534,-8407],[35441,-8377],[35368,-8443],[35308,-8411],[35188,-8514],[34977,-8400],[34789,-8401],[34375,-8750],[34158,-8840],[34064,-8821],[33928,-8624],[33691,-8818],[33349,-8804],[33326,-8896],[33156,-9046],[32994,-9334],[32785,-9473],[32613,-9678],[32549,-9644],[32398,-9746],[32550,-9888],[32549,-9985],[32431,-10109],[32428,-10190],[32601,-10422],[32489,-10534],[32102,-10663],[31984,-10637],[31908,-10438],[31836,-10395],[31636,-10455],[31568,-10637],[31722,-10784],[31720,-11012],[31568,-11152],[31452,-11391],[31245,-11217],[31152,-11240],[31065,-11512],[30920,-11596],[30976,-11735],[30991,-12111],[30731,-12226],[30670,-12378],[30721,-12441],[30950,-12525],[30976,-12760],[30663,-12930],[30553,-12795],[30562,-12592],[30515,-12511],[30404,-12523],[30373,-12729],[29939,-12551],[29877,-12642],[29856,-12817],[29445,-13101],[29224,-13411],[29256,-13448],[29174,-13513],[28945,-13490],[28869,-13558],[28629,-13528],[28362,-13763],[28315,-13614],[28072,-13437],[27974,-13424],[27560,-13551],[27510,-13504],[27533,-13380],[27267,-13275],[27208,-13343],[26996,-13266],[26936,-13296],[26880,-13411],[26912,-13448],[26821,-13517],[26732,-13454],[26853,-13275],[26782,-13271],[26632,-13386],[26584,-13309],[26471,-13389],[26269,-13439],[26230,-13411],[26230,-13275],[26142,-13237],[26020,-13411],[25953,-13401],[25754,-13275],[25931,-13135],[25681,-13026],[25441,-13002],[25010,-13309],[24951,-13297]],[[44309,2319],[44607,2406],[44595,2587],[44683,2792],[44757,2829],[44875,2776],[44974,2814],[45280,3034],[45363,2978],[45522,2963],[45728,3081],[45777,3033],[46031,3103],[46177,3202],[46616,3273],[46671,3216],[46809,3214],[47086,3486],[47725,3623],[48206,4018],[48483,4095],[48658,4336],[48849,4427],[48955,4424],[49078,4334],[49874,4036],[50749,4046],[51003,3948],[51475,4020],[52072,3993],[52252,4095],[52353,3962],[52840,3763],[52926,3770],[52993,4003]],[[52826,3745],[53345,4545],[54082,5345],[54688,6145],[55381,7245],[56160,8245],[57113,8945],[57676,9195]]];
const riverDist = (() => {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const way of RIVERS) for (const p of way) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  x0 -= 100; x1 += 100; z0 -= 100; z1 += 100;
  return (x, z) => {
    let best = 1e9;
    if (x < x0 || x > x1 || z < z0 || z > z1) return best;
    for (const way of RIVERS) for (let k = 1; k < way.length; k++) {
      const a = way[k - 1], b = way[k], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
    }
    return best;
  };
})();
/* The Jordan: one river from the south of the Sea of Galilee, south down the rift and into the Dead Sea.
   The water falls evenly from the level of the lake (-20) to the level of the salt sea (-27). */
const JORDAN = [[1535,-4680],[1492,-3905],[1471,-3155],[1427,-2405],[1384,-1655],[1427,-905],[1384,-255],[1471,345],[1514,1095],[1471,1845],[1460,-30],[1460,120],[1420,260],[1370,380]];
const JORDAN_LEVEL = [-20, -27];
const JORDAN_SEG = (() => {
  let s = 0; const segs = [];
  for (let k = 0; k < JORDAN.length - 1; k++) {
    const [ax, az] = JORDAN[k], [bx, bz] = JORDAN[k + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    segs.push({ ax, az, dx, dz, len, len2: len * len, s0: s }); s += len;
  }
  return { segs, total: s };
})();
const JOR_BOX = (() => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of JORDAN) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } return [x0 - 90, x1 + 90, z0 - 90, z1 + 90]; })();
function jordanAt(x, z) {   // how far a place is from the river, and how far along it (0 at Galilee, 1 at the Dead Sea)
  if (x < JOR_BOX[0] || x > JOR_BOX[1] || z < JOR_BOX[2] || z > JOR_BOX[3]) return { d: 1e9, t: 0 };
  let best = 1e9, along = 0;
  for (const g of JORDAN_SEG.segs) {
    const t = Math.max(0, Math.min(1, ((x - g.ax) * g.dx + (z - g.az) * g.dz) / g.len2));
    const d = Math.hypot(x - g.ax - g.dx * t, z - g.az - g.dz * t);
    if (d < best) { best = d; along = (g.s0 + g.len * t) / JORDAN_SEG.total; }
  }
  return { d: best, t: along };
}
const jordanDist = (x, z) => jordanAt(x, z).d;
const jordanLevel = (x, z) => { const a = jordanAt(x, z); return JORDAN_LEVEL[0] + (JORDAN_LEVEL[1] - JORDAN_LEVEL[0]) * a.t; };
function jordanPoint(t) {   // a point on the river at fraction t, and the way it flows
  const s = Math.max(0, Math.min(1, t)) * JORDAN_SEG.total;
  let g = JORDAN_SEG.segs[JORDAN_SEG.segs.length - 1];
  for (const q of JORDAN_SEG.segs) if (s <= q.s0 + q.len) { g = q; break; }
  const u = Math.max(0, Math.min(1, (s - g.s0) / g.len));
  return [g.ax + g.dx * u, g.az + g.dz * u, g.dx / g.len, g.dz / g.len];
}
const REACHES = [JORDAN];
const FORDS = [[1392, -375]];
// still waters: centre, half width, half length, surface, bed
const LAKES = [{"name":"Dead Sea","x":1180,"z":1645,"rx":340,"rz":1650,"level":-27,"bed":-36},{"name":"Sea of Galilee","x":1600,"z":-5105,"rx":270,"rz":480,"level":-20,"bed":-30}];
/* The lie of the Middle East, as one set of coasts, taken from real Natural Earth outlines (coastline.js):
   the Great Sea from Libya to the Levant and round south Anatolia, the Black Sea with Crimea, the Caspian,
   Cyprus and Crete, the Red Sea with Suez and Aqaba round Sinai, the Persian Gulf and the Gulf of Oman,
   the Gulf of Aden and the Arabian Sea. `edge` is the Levant coast, `north` the north coast of Egypt and
   Sinai; `inland` is how far a place is from any sea, less than nought out on the water. */
const wave = (x, z) => Math.sin(x * 0.0024 + z * 0.0029 + 0.7) * 0.34 + Math.sin(x * 0.0061 - z * 0.0053 + 2.1) * 0.24
  + Math.sin(x * 0.0145 + z * 0.0107 + 1.3) * 0.21 + Math.sin(x * 0.033 - z * 0.025 + 0.4) * 0.12
  + Math.sin(x * 0.079 + z * 0.061 + 2.5) * 0.06 + Math.sin(x * 0.19 - z * 0.16) * 0.03;
// closed islands for their own hills and colours: signed distance to a polygon (negative inside), skipped outside its box
function polygon(pts) {
  const seg = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1];
    seg.push([a[0], a[1], b[0], b[1], dx, dz, 1 / Math.hypot(dx, dz)]);
    x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]);
  }
  return { seg, x0, x1, z0, z1 };
}
function polyDist(p, x, z, pad = 40) {
  if (x < p.x0 - pad || x > p.x1 + pad || z < p.z0 - pad || z > p.z1 + pad) return 1e9;
  let inside = false, best = 1e18;
  for (const [ax, az, bx, bz, dx, dz, inv] of p.seg) {
    if ((az > z) !== (bz > z) && x < ax + dx * (z - az) / dz) inside = !inside;
    let t = ((x - ax) * dx + (z - az) * dz) * inv * inv;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ddx = x - ax - dx * t, ddz = z - az - dz * t, d = ddx * ddx + ddz * ddz;
    if (d < best) best = d;
  }
  best = Math.sqrt(best);
  return inside ? -best : best;
}
// signed distance to an island: positive inside, a shallow shelf outside, and no effect far away
function islandField(p, x, z, pad, amp) {
  if (x < p.x0 - pad || x > p.x1 + pad || z < p.z0 - pad || z > p.z1 + pad) return -1e9;
  const d = polyDist(p, x, z, pad);
  if (d >= pad) return -1e9;
  if (d > 0) return -d;
  return -d + wave(x * 1.6 + 30, z * 1.6 - 10) * amp;
}
const ISLE = { cyprus: polygon(COASTLINE.islands.cyprus), crete: polygon(COASTLINE.islands.crete), crimea: polygon(COASTLINE.islands.crimea) };
const SEA = {
  level: -15, bed: -24,
  edge: z => COASTLINE.edge(z),
  north: x => COASTLINE.north(x),
  cyprus: (x, z) => islandField(ISLE.cyprus, x, z, 1100, 9),
  crete: (x, z) => islandField(ISLE.crete, x, z, 1000, 8),
  crimea: (x, z) => islandField(ISLE.crimea, x, z, 900, 6),
  islets: (x, z) => COASTLINE.islets(x, z),
  // signed distance to the sea: negative in water, positive on land (paces)
  inland(x, z) { return COASTLINE.inland(x, z); },
};

const Terrain = (() => {
  const CELL = 64, MINX = -94080, MINZ = -73660, NX = 3249, NZ = 3048, H = new Float32Array(NX * NZ);
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const value = (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
  };
  // rolling hills with smaller folds on them
  const rolls = (x, z) => value(x / 210, z / 210) * 0.62 + value(x / 90 + 31, z / 90 + 7) * 0.28 + value(x / 34 + 5, z / 34 + 53) * 0.1;
  // dry valleys cut where the noise crosses nought
  const wadi = (x, z) => Math.max(0, 1 - Math.abs(value(x / 160 + 77, z / 260 + 19) + value(x / 60, z / 60 + 3) * 0.18) * 7);
  // the side gullies that run down into them
  const gully = (x, z) => Math.max(0, 1 - Math.abs(value(x / 52 + 13, z / 74 + 29) + value(x / 23 + 2, z / 23) * 0.15) * 6);
  // sharp crests with broad hollows between, as rain leaves bare hills (nought to one, about a half on the whole)
  const fold = v => (1 - Math.abs(v)) * (1 - Math.abs(v));
  const crest = (x, z) => fold(value(x / 175 + 3, z / 175 + 41)) * 0.68 + fold(value(x / 68 + 9, z / 68 + 4)) * 0.32;
  // ---------- the real ground: measured heights from the SRTM / Tilezen grid ----------
  // One pace of height is 25 metres (0.04 paces per metre), so the highest real peaks stand about
  // as tall as the old hand-drawn ones did, and the lowlands stay low and walkable.
  const METRE = 0.04, BASE = SEA.level + 1.5;
  const ELEV = typeof ELEVATION !== 'undefined' ? ELEVATION : null;
  const realMetres = (x, z) => ELEV ? ELEV.at(x, z) : 0;
  // The lie of the land: real ground shape, with the game's small texture laid on top
  // (rolling folds, shallow gullies, dry wadi cuts and the dune seas of Arabia and Libya).
  function ground(x, z, d) {
    const m = Math.max(0, realMetres(x, z));
    const base = BASE + m * METRE, rise = base - BASE;
    const rugged = smooth(2, 46, rise);            // nought on the low ground, one on the high ranges
    const open = smooth(18, 150, d);               // the shore stays smooth and gentle
    const wx = x + value(x / 260 + 11, z / 260 + 3) * 55, wz = z + value(x / 260 + 47, z / 260 + 91) * 55;
    const hills = rolls(wx, wz);
    const amp = (2.8 + 7.4 * rugged) * (0.35 + 0.65 * open);
    let y = base + hills * amp * 0.85 + Math.max(0, hills) * amp * 0.3 + (crest(wx, wz) - 0.52) * amp * 0.85;
    // wadis and side gullies cut the dry ground; the flat plain of lower Iraq stays smoother
    const dry = 0.5 + 0.5 * smooth(300, 1900, m);
    const plain = smooth(26000, 34000, x) * (1 - smooth(56000, 62000, x)) * smooth(-22000, -15000, z) * (1 - smooth(6000, 10000, z));
    y -= (wadi(wx, wz) * (1.7 + 3.4 * dry) + gully(wx, wz) * (0.5 + 1.5 * dry)) * (1 - 0.55 * rugged) * (0.4 + 0.6 * open) * (1 - plain * 0.72);
    // low dunes behind the Levant and Sinai beaches
    const shore = smooth(-7000, -4500, x) * (1 - smooth(-800, -300, x)) * smooth(20, 60, d) * (1 - smooth(130, 220, d));
    y += shore * Math.abs(value(x / 25, z / 70)) * 1.8;
    // dunes of the western desert west of the Nile
    y += smooth(-24000, -32000, x) * smooth(9000, 14000, z) * (1.5 + fold(value((x + z * 0.35) / 42, z / 170)) * 7);
    // the long sharp dunes of the Nafud and the tall dunes of the Rub al Khali
    const nafud = smooth(16000, 20000, x) * (1 - smooth(38000, 42000, x)) * smooth(7000, 10000, z) * (1 - smooth(24000, 28000, z));
    y += nafud * (1.5 + fold(value((x + z * 0.45) / 58, z / 240)) * 12);
    const rub = smooth(43000, 48000, x) * (1 - smooth(90000, 96000, x)) * smooth(46000, 52000, z) * (1 - smooth(70000, 76000, z));
    y += rub * (2.5 + fold(value((x + z * 0.3) / 82, z / 360)) * 18);
    return y;
  }

  // how far each point is from ground already in use
  function spare() {
    const far = new Float32Array(NX * NZ).fill(1e6), abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const take = (x0, z0, x1, z1) => {
      // the Mount of Olives, east of the walls, keeps the real shape of the ground instead of a flat pad
      if (x0 > 106 && x1 < 360 && z0 > -260 && z1 < 240) return;
      for (let j = Math.max(0, Math.round((z0 - MINZ) / CELL)); j <= Math.min(NZ - 1, Math.round((z1 - MINZ) / CELL)); j++)
        for (let i = Math.max(0, Math.round((x0 - MINX) / CELL)); i <= Math.min(NX - 1, Math.round((x1 - MINX) / CELL)); i++) far[j * NX + i] = 0;
    };
    for (let n = 0; n < KEEP.length; n++) {
      const v = abc.indexOf(KEEP[n]);
      for (let k = 0; k < 6; k++) {
        if (!(v >> k & 1)) continue;
        const c = n * 6 + k, x = -504 + (c % 126) * 8, z = -504 + Math.floor(c / 126) * 8;
        take(x, z, x + 8, z + 8);
      }
    }
    take(-190, -220, 100, 110);   // the city itself
    const sweep = step => {
      const fromX = step > 0 ? 0 : NX - 1, fromZ = step > 0 ? 0 : NZ - 1;
      for (let j = fromZ; j >= 0 && j < NZ; j += step) for (let i = fromX; i >= 0 && i < NX; i += step) {
        const c = j * NX + i, back = i - step >= 0 && i - step < NX, ahead = i + step >= 0 && i + step < NX;
        let d = far[c];
        if (back) d = Math.min(d, far[c - step] + CELL);
        if (j - step >= 0 && j - step < NZ) {
          d = Math.min(d, far[c - step * NX] + CELL);
          if (back) d = Math.min(d, far[c - step * NX - step] + CELL * 1.414);
          if (ahead) d = Math.min(d, far[c - step * NX + step] + CELL * 1.414);
        }
        far[c] = d;
      }
    };
    sweep(1);
    sweep(-1);
    return far;
  }

  // visit every grid point within a distance of a line
  function along(a, b, reach, fn) {
    const lo = (v, min) => Math.max(0, Math.ceil((v - min) / CELL)), hi = (v, min, n) => Math.min(n - 1, Math.floor((v - min) / CELL));
    const dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz || 1;
    for (let j = lo(Math.min(a[1], b[1]) - reach, MINZ); j <= hi(Math.max(a[1], b[1]) + reach, MINZ, NZ); j++) {
      for (let i = lo(Math.min(a[0], b[0]) - reach, MINX); i <= hi(Math.max(a[0], b[0]) + reach, MINX, NX); i++) {
        const x = MINX + i * CELL, z = MINZ + j * CELL;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2));
        const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
        if (d < reach) fn(j * NX + i, d, t);
      }
    }
  }

  function build() {
    const far = spare();
    for (let j = 0; j < NZ; j++) {
      const z = MINZ + j * CELL;
      for (let i = 0; i < NX; i++) {
        const x = MINX + i * CELL, c = j * NX + i, m = smooth(6, 90, far[c]);
        if (!m) continue;
        const d = SEA.inland(x, z);
        if (d < -60) { H[c] = SEA.bed; continue; }   // open water
        H[c] = ground(x, z, d) * m;
        if (d < 90) H[c] = mix(Math.min(H[c], SEA.level + 1.2 + d * 0.03), H[c], smooth(20, 90, d));
        if (d < 0) H[c] = mix(SEA.bed, SEA.level + 0.4, smooth(-60, 0, d));
      }
    }
    // the Aegean islets too small for the main coast grid rise from the sea with their own hills
    {
      const ix0 = -57300, ix1 = -24800, iz0 = -48700, iz1 = -13600;
      for (let j = Math.max(0, Math.floor((iz0 - MINZ) / CELL)); j <= Math.min(NZ - 1, Math.ceil((iz1 - MINZ) / CELL)); j++) {
        for (let i = Math.max(0, Math.floor((ix0 - MINX) / CELL)); i <= Math.min(NX - 1, Math.ceil((ix1 - MINX) / CELL)); i++) {
          const x = MINX + i * CELL, z = MINZ + j * CELL, c = j * NX + i;
          if (SEA.inland(x, z) > 0) continue;
          const d = SEA.islets(x, z);
          if (d <= 0) continue;
          const g = Math.max(ground(x, z, d), SEA.level + 0.9);
          H[c] = mix(SEA.level + 0.9, g, smooth(0, 26, d));
        }
      }
    }
    for (const l of LAKES) {
      for (let j = Math.floor((l.z - l.rz * 1.5 - MINZ) / CELL); j <= (l.z + l.rz * 1.5 - MINZ) / CELL; j++) {
        for (let i = Math.floor((l.x - l.rx * 1.5 - MINX) / CELL); i <= (l.x + l.rx * 1.5 - MINX) / CELL; i++) {
          if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
          const x = MINX + i * CELL, z = MINZ + j * CELL, c = j * NX + i;
          const d = Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz) + value(x / 70, z / 70) * 0.07;
          // the land round a lake stands above its surface, even down in the rift
          const dry = mix(Math.max(H[c], l.level + 0.6), H[c], smooth(1.22, 1.45, d));
          const shaped = d < 1 ? mix(l.bed, l.level + 0.5, smooth(0.7, 1, d)) : mix(l.level + 0.5, dry, smooth(1, 1.16, d));
          if (far[c] > 20) H[c] = shaped;
        }
      }
    }
    // the real plain of Iraq lies low, so keep the dry banks of the rivers above their water line
    for (const way of RIVERS) for (let k = 0; k < way.length - 1; k++) {
      along(way[k], way[k + 1], 180, (c, d) => {
        const ci = c % NX, cj = (c - ci) / NX, x = MINX + ci * CELL, z = MINZ + cj * CELL;
        if (SEA.inland(x, z) < 14) return;
        H[c] = Math.max(H[c], mix(RIVER_Y + 2.8, H[c], smooth(55, 180, d)));
      });
    }
    // level ground for the towns, each at the height the country has there
    const PAD = [];
    for (const [x, z, r] of Object.values(SITES)) {
      const y = sample(x, z), padR = r + 64, reach = padR + 80;
      PAD.push([x, z, r, padR, reach, y]);
      along([x, z], [x, z], reach, (c, d) => {
        const ci = c % NX, cj = (c - ci) / NX;
        if (SEA.inland(MINX + ci * CELL, MINZ + cj * CELL) < 0) return;   // never raise the sea bed: the 3D shore stays on the drawn coast
        H[c] = mix(y, H[c], smooth(padR, reach, d));
      });
    }
    // the beds of the eastern rivers: cut below the plain, with low banks falling away
    for (const way of RIVERS) for (let k = 0; k < way.length - 1; k++) {
      along(way[k], way[k + 1], 65, (c, d) => { H[c] = Math.min(H[c], mix(-6.5, H[c], smooth(36, 55, d))); });
    }
    // the Nile runs level with the sea, so a ship can go up it from either mouth
    for (const way of NILE) for (let k = 0; k < way.length - 1; k++) {
      along(way[k], way[k + 1], 100, (c, d) => {
        H[c] = Math.min(H[c], mix(SEA.level + 1.6, H[c], smooth(46, 100, d)));
        H[c] = Math.min(H[c], mix(SEA.bed + 2, H[c], smooth(22, 40, d)));
      });
    }
    // wadis cut deep into the tablelands east of the rift
    const WADIS = [
      { way: [[1600, 1495], [2120, 1395], [2726, 1295], [3419, 1095]], depth: 15, reach: 200 },
      { way: [[1557, 2845], [2466, 2945], [3549, 3245], [4848, 3845]], depth: 12, reach: 180 },
      { way: [[1471, -1655], [2683, -1555], [3766, -1505], [4848, -1405]], depth: 10, reach: 150 },
      { way: [[1535, -4655], [2466, -4605], [3549, -4555], [4632, -4505]], depth: 10, reach: 150 },
      { way: [[821, 7195], [215, 7445], [-478, 7945]], depth: 9, reach: 110 },
      { way: [[1471, -555], [2466, -605], [3549, -655]], depth: 8, reach: 120 },
    ];
    for (const wd of WADIS) for (let k = 0; k < wd.way.length - 1; k++) {
      along(wd.way[k], wd.way[k + 1], wd.reach, (c, d) => { if (far[c] > 4) H[c] -= wd.depth * smooth(wd.reach, wd.reach * 0.22, d); });
    }
    // the bed of the Jordan, cut below the stream, with low banks standing above the water, and shallow gravel fords where the roads cross
    {
      const z0 = JOR_BOX[2], z1 = JOR_BOX[3], x0 = JOR_BOX[0], x1 = JOR_BOX[1];
      for (let j = Math.max(0, Math.ceil((z0 - MINZ) / CELL)); j <= Math.min(NZ - 1, Math.floor((z1 - MINZ) / CELL)); j++) {
        for (let i = Math.max(0, Math.ceil((x0 - MINX) / CELL)); i <= Math.min(NX - 1, Math.floor((x1 - MINX) / CELL)); i++) {
          const x = MINX + i * CELL, z = MINZ + j * CELL, c = j * NX + i;
          if (far[c] <= 4) continue;
          const d = jordanDist(x, z);
          if (d > 64) continue;
          const s = jordanLevel(x, z), ford = FORDS.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 18);
          H[c] = mix(ford ? s - 0.25 : s - 1.4, Math.max(H[c], s + 2.5), smooth(6, 24, d));
        }
      }
    }
    // roads are graded: an even climb, with banks falling away on each side
    const bridgeMask = new Uint8Array(NX * NZ);
    for (const way of HIGHWAYS) {
      const points = [], rdAt = [], ndAt = [];
      for (let k = 0; k < way.length - 1; k++) {
        const [a, b] = [way[k], way[k + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20);
        for (let s = 0; s < n; s++) points.push([a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n]);
      }
      points.push(way[way.length - 1]);
      let minRd = 1e9, minNd = 1e9;
      for (const p of points) { const rd = riverDist(p[0], p[1]), nd = nileDist(p[0], p[1]); rdAt.push(rd); ndAt.push(nd); minRd = Math.min(minRd, rd); minNd = Math.min(minNd, nd); }
      const crosses = minRd < 45 || minNd < 50;
      const lift = [], onWater = [], bridgeAt = [];
      for (let i = 0; i < points.length; i++) {
        const rd = rdAt[i], nd = ndAt[i];
        const cross = crosses && (rd < 80 || nd < 85);
        onWater.push(cross);
        let bridge = -1e9;
        if (cross) bridge = rd < 80 ? RIVER_Y + 1.0 : SEA.level + 1.2;
        bridgeAt.push(bridge);
        lift.push(Math.max(sample(points[i][0], points[i][1]), bridge));
      }
      for (let pass = 0; pass < 4; pass++) for (let k = 1; k < lift.length - 1; k++) lift[k] = (lift[k - 1] + lift[k] * 2 + lift[k + 1]) / 4;
      for (let k = 0; k < lift.length; k++) if (bridgeAt[k] > -1e8) lift[k] = Math.max(lift[k], bridgeAt[k]);
      for (let k = 0; k < points.length - 1; k++) {
        const protect = onWater[k] || onWater[k + 1];
        along(points[k], points[k + 1], 145, (c, d, t) => {
          if (far[c] <= 4) return;
          if (!protect && bridgeMask[c]) return;   // keep a protected causeway where another road crosses water
          H[c] = mix(mix(lift[k], lift[k + 1], t), H[c], smooth(96, 140, d));
          if (protect && d < 64) bridgeMask[c] = 1;
        });
      }
    }
    // cut the river and Nile beds again round the quays and banks, but keep the road causeways where they cross
    for (const way of RIVERS) for (let k = 0; k < way.length - 1; k++) {
      along(way[k], way[k + 1], 65, (c, d) => { if (!bridgeMask[c]) H[c] = Math.min(H[c], mix(-6.5, H[c], smooth(36, 55, d))); });
    }
    for (const way of NILE) for (let k = 0; k < way.length - 1; k++) {
      along(way[k], way[k + 1], 100, (c, d) => {
        if (bridgeMask[c]) return;
        H[c] = Math.min(H[c], mix(SEA.level + 1.6, H[c], smooth(46, 100, d)));
        H[c] = Math.min(H[c], mix(SEA.bed + 2, H[c], smooth(22, 40, d)));
      });
    }
    // put the open sea back where shore road work raised the water, so quays stand in deep water again
    for (let j = 0; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        const c = j * NX + i, x = MINX + i * CELL, z = MINZ + j * CELL, d = SEA.inland(x, z);
        if (d >= 0 || far[c] <= 4) continue;
        H[c] = d < -60 ? SEA.bed : mix(SEA.bed, SEA.level + 0.4, smooth(-60, 0, d));
      }
    }
    // if road or river work still tilted a town ring, level its dry ground again without touching shore or waterside
    for (const [x, z, r, padR, reach, y] of PAD) {
      let lo = 1e9, hi = -1e9;
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2, v = sample(x + Math.cos(a) * r * 0.7, z + Math.sin(a) * r * 0.7);
        lo = Math.min(lo, v); hi = Math.max(hi, v);
      }
      if (hi - lo <= 5.8) continue;
      const fR = padR + 30;
      along([x, z], [x, z], fR, (c, d) => {
        if (far[c] <= 4) return;
        const ci = c % NX, cj = (c - ci) / NX, gx = MINX + ci * CELL, gz = MINZ + cj * CELL;
        if (SEA.inland(gx, gz) < 55 || riverDist(gx, gz) < 80 || nileDist(gx, gz) < 92) return;
        H[c] = mix(y, H[c], smooth(padR, fR, d));
      });
    }
  }

  function sample(x, z) {
    const u = Math.max(0, Math.min(NX - 1.001, (x - MINX) / CELL)), v = Math.max(0, Math.min(NZ - 1.001, (z - MINZ) / CELL));
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, c = j * NX + i;
    return mix(mix(H[c], H[c + 1], fu), mix(H[c + NX], H[c + NX + 1], fu), fv);
  }
  const inLake = (l, x, z) => Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz) < 1.14;   // as far as its water is drawn
  // is there water over your head here?
  function wet(x, z) {
    if (platformAt(x, z)) return false;
    // the sea, the gulfs, the Red Sea, the Persian Gulf and the Nile
    if ((SEA.inland(x, z) < 0 || nileDist(x, z) < 48) && sample(x, z) < SEA.level - 0.6) return true;
    // the Tigris, the Euphrates and the Shatt al-Arab
    if (sample(x, z) < RIVER_Y - 0.7 && riverDist(x, z) < 36) return true;
    return LAKES.some(l => inLake(l, x, z) && sample(x, z) < l.level - 0.6);
  }
  build();
  return { sample, ground: (x, z) => ground(x, z, SEA.inland(x, z)), wet, inLake, noise: value, hash, smooth, mix, nileDist, riverDist, RIVER_Y, jordanDist, jordanLevel, jordanPoint };
})();
