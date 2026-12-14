'use strict';
/* Side roads: extra steps slotted into the three shared chapters of the story. Each road gets them,
   because the chapter itself is shared. Three more kinds of step:
     { ask: [[role, faith, x, z, name, line]...], goal }        question everyone
     { race: [[x, z]...], goal, say }                           reach each point before time runs out
     { hold: [x, z], secs, every, band: ['kind', n], goal }     stay and fight until help comes
   `at` is the place in the chapter; -1 means just before its last step. */
(() => {
  const talk = (who, at, goal, lines, choose) => ({ talk: who, at, goal, lines, choose });
  const fight = (at, goal, waves, boss) => ({ fight: at, goal, waves, boss });
  const take = (kind, spots, goal, say) => ({ take: kind, spots, goal, say });
  const ask = (goal, people) => ({ ask: people, goal });
  const race = (goal, points, say) => ({ race: points, goal, say });
  const hold = (at, goal, secs, every, band) => ({ hold: at, goal, secs, every, band });
  const escort = (who, goal, route, ambush) => ({ escort: who, goal, route, ambush });

  const EXTRA = [
    // The Fever: the water sellers
    { title: 'The Fever', at: -1, steps: [
      talk('miriam', [-28, 55], 'Miriam has a new worry', [
        'The root works, and still people fall sick. All of them on the eastern side.',
        'Find out where they draw their water. Do not frighten anyone with the word poison.']),
      ask('Ask the sick households where they drink', [
        ['woman', 'muslim', 18, 62, 'Umm Khalil', 'From the lower cistern, as my mother did. This week it tastes like an old coin.'],
        ['townsman', 'christian', 30, 20, 'Peter the mason', 'The lower cistern. Two men were cleaning it at night. I thought, how kind.'],
        ['scholar', 'jewish', 8, 84, 'Old Ezra', 'The cistern. And the men who cleaned it now sell clean water by the skin, at a very good price.']]),
      fight([24, 78], 'Drive off the water sellers', [['outlaw', 3], ['outlaw', 2], ['sergeant', 1]]),
      take('jar', [[16, 70], [36, 74], [30, 92], [10, 92]], 'Draw samples from around the cistern', 'Cloudy water'),
      race('The abbot is dying at the desert monastery: get the medicine there', [[60, -40], [124, -36], [240, 0], [338, 44], [330, 150], [300, 250], [262, 322]], 'The abbot swallows the draught and complains of the taste'),
      talk('monk', [262, 322], 'Sit with the abbot', [
        'I have been nursed by a Jewish physician\'s medicine, carried by a hired sword. My novices will not know what to make of it.',
        'Tell her we have a clean spring and more jars than monks.']),
      escort('cart', 'Bring the monks\' water to the city', [[275, 300], [300, 240], [325, 150], [338, 50], [240, 0], [124, -36], [70, -42]], { 2: ['raider', 3], 4: ['outlaw', 4] }),
    ] },

    // The Letters: witnesses to the seizure
    { title: 'The Letters', at: -1, steps: [
      talk('balian', [-30, -368], 'Balian wants proof', [
        'My lords will call your caravan master a liar. It is what they call anyone who is inconvenient.',
        'There were others on that road. Find them before Reynald\'s people do.']),
      ask('Find witnesses to the seizure', [
        ['merchant', 'muslim', 90, -350, 'A spice merchant', 'They took my bales, my boots, and my brother for ransom. The man giving orders wore a lord\'s colours.'],
        ['townsman', 'jewish', 20, -300, 'A dyer', 'I hid under indigo for half a day. I am still blue. I heard the name Garin twice.'],
        ['woman', 'christian', -60, -300, 'A cook', 'They let me go because I pray as they do. I have been ashamed of that ever since.']]),
      escort('refugees', 'Walk the witnesses to the city', [[-30, -300], [-18, -270], [-14, -220], [-14, -176], [-14, -130], [-14, -60], [-40, -4]], { 1: ['sergeant', 3], 3: ['raider', 4] }),
      hold([-44, -2], 'Hired blades come for the witnesses', 85, 22, ['sergeant', 2]),
      race('Take the sworn statements to the coast road rider', [[-110, 12], [-200, 12], [-300, 8], [-390, -30], [-460, -45]], 'The rider is gone before you catch your breath'),
    ] },

    // The Gates, terms: those who cannot pay
    { title: 'The Gates', branch: 'terms', at: -1, steps: [
      talk('anselm', [-44, -2], 'Anselm knows who is being left behind', [
        'Widows. Old men. The sick who cannot walk and have no one to pay for them.',
        'The hospital has a chest the war did not touch. Help me find the people before the gates close.']),
      ask('Find those who cannot pay', [
        ['woman', 'christian', -34, 88, 'Widow Agathe', 'Ten dinars. I have buried a husband and I have two hands. Pay for the girl beside me first.'],
        ['townsman', 'christian', -96, -100, 'A blind beggar', 'I have sat at this gate twenty years. It never occurred to me that I might be priced.'],
        ['woman', 'christian', 20, -116, 'A woman with an infant', 'One dinar for a child. I looked at him and laughed, and then I could not stop crying.']]),
      race('Carry their names to the counting table', [[20, -60], [-14, -20], [-44, 4], [-70, 20]], 'The clerk writes until his ink runs out'),
    ] },

    // The Gates, fight on: the ones still hiding
    { title: 'The Gates', branch: 'fight_on', at: -1, steps: [
      ask('Gather the ones still hiding', [
        ['woman', 'christian', -34, 88, 'Widow Agathe', 'I will not run. I will walk, and you will keep pace.'],
        ['scholar', 'jewish', 8, 84, 'Old Ezra', 'I have the physician\'s books. If I fall, take those and leave me.'],
        ['townsman', 'muslim', -40, 70, 'Nasir the water carrier', 'My own Sultan\'s men did not stop to ask me how I pray. Lead on.']]),
      hold([-60, 12], 'Hold David Street while they pass', 100, 22, ['sergeant', 3]),
    ] },
  ];

  // The shared chapters are one object in all three roads, so the same step list is added to once.
  const done = new Set();
  const add = (steps, extra) => {
    if (done.has(steps)) return;
    done.add(steps);
    const at = extra.at < 0 ? steps.length - 1 : extra.at;
    steps.splice(at, 0, ...extra.steps);
  };
  for (const road of Object.values(STORY_BY_FAITH)) for (const ch of road) {
    if (ch.branches) {
      for (const [branch, steps] of Object.entries(ch.branches)) {
        const extra = EXTRA.find(e => e.title === ch.title && e.branch === branch);
        if (extra) add(steps, extra);
      }
    } else {
      const extra = EXTRA.find(e => e.title === ch.title && !e.branch);
      if (extra) add(ch.steps, extra);
    }
  }
})();
