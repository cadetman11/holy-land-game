'use strict';
/* The side roads of the story: missions slotted into the chapters of story-data.js.
   Three more kinds of step:
     { ask: [[role, faith, x, z, name, line]...], goal }        question everyone
     { race: [[x, z]...], goal, say }                           reach each point before time runs out
     { hold: [x, z], secs, every, band: ['kind', n], goal }     stay and fight until help comes
*/
(() => {
  const talk = (who, at, goal, lines, choose) => ({ talk: who, at, goal, lines, choose });
  const fight = (at, goal, waves, boss) => ({ fight: at, goal, waves, boss });
  const take = (kind, spots, goal, say) => ({ take: kind, spots, goal, say });
  const go = (at, goal, say) => ({ go: at, goal, say });
  const ask = (goal, people) => ({ ask: people, goal });
  const race = (goal, points, say) => ({ race: points, goal, say });
  const hold = (at, goal, secs, every, band) => ({ hold: at, goal, secs, every, band });
  const escort = (who, goal, route, ambush) => ({ escort: who, goal, route, ambush });
  const END = 999;

  const MORE = [
    // The Caravan Road
    { at: END, steps: [
      talk('salim', [-58, 16], 'Salim is not finished with you', [
        'That badge troubles me. Somebody in this market knew which day we would arrive.',
        'Ask about. Gently. A man with a sword who asks loudly only learns what people think he wants to hear.']),
      ask('Ask around the market about the burnt tree badge', [
        ['merchant', 'christian', -36, -4, 'Hugh the chandler', 'A burnt tree? A man wearing it bought pitch from me. Much pitch. He did not say what for, and I did not care to ask.'],
        ['woman', 'jewish', -20, 34, 'Dina the weaver', 'They drink at night near the tanneries. They pay in old Egyptian gold, which is more than honest work pays.'],
        ['townsman', 'muslim', -40, 70, 'Nasir the water carrier', 'I carry to the caravanserai. A stable lad there counts the camels twice and then walks out beyond David\'s Gate.'],
      ]),
      go([-236, 46], 'Watch for the stable lad at the caravanserai', 'There he goes, south-west, not looking back.'),
      take('scroll', [[-262, 60], [-292, 82], [-322, 72], [-346, 46]], 'Follow the lad\'s trail and pick up what he drops', 'A tally of camels, loads and days'),
      fight([-360, 40], 'Break up the robbers\' camp', [['outlaw', 3], ['outlaw', 3], ['raider', 2]]),
      race('Ride to warn Salim before the others move', [[-320, 30], [-245, 18], [-175, 12], [-100, 12], [-58, 14]], 'You reach the caravan first'),
      hold([-222, 30], 'Hold the caravanserai through the night', 75, 22, ['outlaw', 2]),
      talk('salim', [-222, 28], 'Morning at the caravanserai', [
        'You have a talent for being where the trouble is. I mean that as praise, mostly.',
        'The stable lad is nine years old. Garin had his mother\'s cooking pot. That was the whole price.']),
    ] },

    // The Physician's Errand
    { at: END, steps: [
      talk('miriam', [-28, 55], 'Miriam has a new worry', [
        'The root works, and still people fall sick. All of them on the eastern side.',
        'Find out where they draw their water. Do not frighten anyone with the word poison.']),
      ask('Ask the sick households where they drink', [
        ['woman', 'muslim', 18, 62, 'Umm Khalil', 'From the lower cistern, as my mother did. This week it tastes like an old coin.'],
        ['townsman', 'christian', 30, 20, 'Peter the mason', 'The lower cistern. Two men were cleaning it at night. I thought, how kind.'],
        ['scholar', 'jewish', 8, 84, 'Old Ezra', 'The cistern. And the men who cleaned it now sell clean water by the skin, at a very good price.'],
      ]),
      fight([24, 78], 'Drive off the water sellers', [['outlaw', 3], ['outlaw', 2], ['sergeant', 1]]),
      take('jar', [[16, 70], [36, 74], [30, 92], [10, 92]], 'Draw samples from around the cistern', 'Cloudy water'),
      race('The abbot is dying at the desert monastery: get the medicine there', [[60, -40], [124, -36], [240, 0], [338, 44], [330, 150], [300, 250], [262, 322]], 'The abbot swallows the draught and complains of the taste'),
      talk('monk', [262, 322], 'Sit with the abbot', [
        'I have been nursed by a Jewish physician\'s medicine, carried by a hired sword. My novices will not know what to make of it.',
        'Tell her we have a clean spring and more jars than monks.']),
      escort('cart', 'Bring the monks\' water to the city', [[275, 300], [300, 240], [325, 150], [338, 50], [240, 0], [124, -36], [70, -42]], { 2: ['raider', 3], 4: ['outlaw', 4] }),
    ] },

    // The Leper King (before the king receives you)
    { at: 5, steps: [
      ask('Gather news of the battle from men coming home', [
        ['templar', 'christian', -150, 18, 'A wounded sergeant', 'Eighty of the Temple rode with us. We went through their centre before they had formed. I lost my horse and most of my hand.'],
        ['townsman', 'muslim', -128, 6, 'A baggage driver', 'I drove for the Sultan\'s cooks. When the line broke they left the pots on the fire. I walked a week to get here, and nobody has asked me my name until now.'],
        ['woman', 'christian', -110, 22, 'A sergeant\'s wife', 'The young king got down from his horse and lay on the ground before the Cross. With everyone watching. Then he got up and rode.'],
      ]),
      race('Carry the casualty roll to the hospital before the gates close', [[-150, 12], [-100, 12], [-58, 12], [-44, -2]], 'Anselm unrolls it with both hands'),
      take('herb', [[96, -96], [118, -62], [108, -18], [134, -84], [128, -40]], 'Gather healing herbs on the Mount of Olives', 'A bundle of sage and yarrow'),
      hold([-372, -214], 'Stragglers are raiding Belmont again: hold the gate', 80, 24, ['raider', 2]),
    ] },

    // The Night Road to Bethlehem
    { at: END, steps: [
      talk('widow', [-34, 330], 'Agathe cannot rest', [
        'If they took one child, they have taken others. The potter\'s neighbours speak of two boys from Ein Karem.',
        'I am old and I am angry, which is a useful thing to be. You have the legs. Ask.']),
      ask('Ask in Bethlehem and the villages about missing children', [
        ['merchant', 'muslim', -58, 318, 'The oil seller', 'Men bought bread for more mouths than they had. They went west, toward the terraces.'],
        ['scholar', 'jewish', -402, 122, 'The elder of Ein Karem', 'Two of ours. We paid once. They kept the money and the boys.'],
        ['woman', 'christian', -380, 92, 'A goatherd', 'Smoke at night above the old quarry, where nobody has cut stone since my grandmother.'],
      ]),
      take('sack', [[-398, 170], [-416, 200], [-398, 232], [-366, 254]], 'Follow the dropped supplies into the western hills', 'A torn bread sack'),
      fight([-340, 270], 'Storm the quarry camp', [['outlaw', 3], ['raider', 3], ['sergeant', 2]]),
      escort('pilgrims', 'Take the children home to Ein Karem', [[-340, 262], [-370, 240], [-400, 200], [-414, 160], [-402, 122]], { 2: ['raider', 3] }),
      hold([-402, 116], 'Garin\'s men want them back: hold the village', 90, 25, ['outlaw', 3]),
      talk('elder', [-402, 122], 'The elder brings bread and salt', [
        'We have no silver left. We have a long memory, which I am told is worth something.',
        'When you need a door opened on a bad night, this one will open.']),
    ] },

    // The Red Ascent
    { at: END, steps: [
      talk('innkeep', [338, 44], 'Stop at Bethany on the way home', [
        'A pilgrim went after his mule two nights ago, south into the wilderness. His friends wept and went on without him.',
        'Out there a man lasts three days if he is lucky and one if he is a fool.']),
      ask('Ask who last saw the lost pilgrim', [
        ['townsman', 'muslim', 310, 70, 'A shepherd', 'He asked me the way to the river while walking away from it.'],
        ['woman', 'christian', 360, 120, 'A woman at the well', 'He filled one skin. I told him two. Men do not hear the second number.'],
        ['scholar', 'jewish', 330, 180, 'A hermit', 'South, toward the monastery bells. I gave him dates and advice, and he took the dates.'],
      ]),
      race('Reach him before the sun does', [[340, 100], [330, 180], [320, 250], [300, 300]], 'You find him under a rock, muttering'),
      take('jar', [[284, 318], [248, 336], [236, 306]], 'Fetch water from the monastery cisterns', 'A cool jar'),
      talk('monk', [262, 322], 'Leave him with the abbot', [
        'He will live. He says an angel found him. I have looked at you carefully and I have doubts.',
        'But raiders followed your tracks, and I would rather they did not learn where our cisterns are.']),
      hold([266, 306], 'Hold the path to the cisterns', 90, 24, ['raider', 3]),
    ] },

    // The Raid on the Sea
    { at: END, steps: [
      talk('imam', [46, 30], 'Shaykh Idris asks a hard favour', [
        'The city is calm tonight because people are tired, not because they are satisfied.',
        'Those men were paid. Find the hand that paid them, so that no one has to guess. Guessing is how streets burn.']),
      ask('Trace the coin', [
        ['merchant', 'christian', -36, -4, 'Hugh the chandler', 'New gold, Frankish weight. A clerk has been changing silver into it at the money table.'],
        ['merchant', 'jewish', -20, -20, 'The money changer', 'A clerk of a lord from beyond the Jordan. I will not say the name in the street, and you know it already.'],
        ['townsman', 'muslim', -60, 46, 'A porter', 'I carried his chest to a house by Zion Gate. It was heavy going and light coming back.'],
      ]),
      race('The clerk is leaving: catch him at Zion Gate', [[-22, 10], [-26, 45], [-32, 72], [-30, 96]], 'He sits down in the road and clutches his satchel'),
      fight([-30, 112], 'His escort objects', [['sergeant', 3], ['raider', 3], ['captain', 1]]),
      take('scroll', [[-18, 122], [-48, 126], [-36, 140]], 'Gather the clerk\'s papers', 'An account of wages for riot'),
      talk('imam', [46, 30], 'Lay the papers before Shaykh Idris', [
        'So. Not a whole people. Not a whole faith. One greedy man with a clerk.',
        'I will read this aloud on Friday. My friend the priest will read it on Sunday, and the rabbi says he will read it twice.']),
    ] },

    // The Hungry Year
    { at: END, steps: [
      talk('raymond', [-72, 4], 'The grain must reach those who need it', [
        'Bread has a way of walking off between the granary and the hungry. I want it counted to the door.',
        'Carry the first loads yourself. If anyone helps themselves, help them to stop.']),
      take('sack', [[-30, 40], [-60, 60], [-20, 80]], 'Collect the loaves from the bakers', 'Still warm'),
      race('Deliver to the quarters while the bread is fresh', [[10, -120], [-14, -60], [30, 20], [8, 84], [-28, 55], [-100, 40]], 'Every door took its share'),
      fight([-96, 60], 'Men are robbing the bread queue', [['outlaw', 4], ['outlaw', 3]]),
      ask('Listen to the people in the queue', [
        ['woman', 'muslim', -84, 52, 'A mother of five', 'I came yesterday and the day before. Today is the first day there was any left when I reached the front.'],
        ['townsman', 'christian', -76, 64, 'A lame carpenter', 'My neighbour is too proud to stand here. Give me his as well and I will say it is mine to spare.'],
        ['scholar', 'jewish', -108, 66, 'A schoolmaster', 'The children are learning again. It is difficult to teach letters to an empty stomach.'],
      ]),
      escort('cart', 'Take a last load out to Bethany', [[-20, -40], [40, -42], [70, -42], [124, -36], [240, 0], [310, 34], [338, 44]], { 3: ['outlaw', 4], 5: ['raider', 3] }),
      talk('innkeep', [338, 44], 'Hand over the grain', [
        'Do you know what they are calling you here? The one with the bread.',
        'It is a better name than most people get. Try not to spoil it.']),
    ] },

    // The Broken Truce
    { at: END, steps: [
      talk('balian', [-30, -368], 'Balian wants proof', [
        'My lords will call your caravan master a liar. It is what they call anyone who is inconvenient.',
        'There were others on that road. Find them before Reynald\'s people do.']),
      ask('Find witnesses to the seizure', [
        ['merchant', 'muslim', 90, -350, 'A spice merchant', 'They took my bales, my boots, and my brother for ransom. The man giving orders wore a lord\'s colours.'],
        ['townsman', 'jewish', 20, -300, 'A dyer', 'I hid under indigo for half a day. I am still blue. I heard the name Garin twice.'],
        ['woman', 'christian', -60, -300, 'A cook', 'They let me go because I pray as they do. I have been ashamed of that ever since.'],
      ]),
      escort('refugees', 'Walk the witnesses to the city', [[-30, -300], [-18, -270], [-14, -220], [-14, -176], [-14, -130], [-14, -60], [-40, -4]], { 1: ['sergeant', 3], 3: ['raider', 4] }),
      hold([-44, -2], 'Hired blades come for the witnesses', 85, 22, ['sergeant', 2]),
      race('Take the sworn statements to the coast road rider', [[-110, 12], [-200, 12], [-300, 8], [-390, -30], [-460, -45]], 'The rider is gone before you catch your breath'),
    ] },

    // Between Two Camps
    { at: END, steps: [
      talk('adil', [246, -282], 'al-Adil has one more request', [
        'There is a man in our own camp who sells horses to both armies and news to anyone.',
        'I cannot touch him without starting a quarrel among my emirs. A foreigner could.']),
      ask('Question the camp followers quietly', [
        ['townsman', 'muslim', 226, -270, 'A farrier', 'His horses have Frankish shoes. I should know. I did not make them.'],
        ['merchant', 'jewish', 266, -268, 'A sutler', 'He buys wine, which is strange for a man who prays so loudly.'],
        ['woman', 'muslim', 250, -300, 'A washerwoman', 'There is a letter sewn in the lining of his saddle cloth. People never look at the washing.'],
      ]),
      race('He has bolted toward the lake: ride him down', [[280, -300], [330, -330], [360, -370], [345, -385]], 'His horse stumbles in the dry grass'),
      fight([345, -385], 'Garin\'s men have come to meet him', [['raider', 4], ['sergeant', 3], ['captain', 1]]),
      take('scroll', [[330, -398], [362, -396], [368, -366]], 'Recover the saddle letters', 'Names, sums and dates'),
      talk('adil', [246, -282], 'Return to al-Adil', [
        'This man has grown fat on the idea that we will never speak to each other.',
        'You have cost him dearly. Ride home. I hope we do not meet in the field, and I mean it.']),
    ] },

    // The Horns of Hattin (before the last ride home)
    { at: 5, steps: [
      take('jar', [[320, -420], [372, -416], [388, -372], [318, -356]], 'Gather what water is left on the field', 'A few mouthfuls'),
      ask('Find the living among the fallen', [
        ['templar', 'christian', 330, -402, 'A young knight', 'My father was beside me. Was. Give the water to the man behind me, he is worse.'],
        ['townsman', 'muslim', 372, -390, 'A boy who carried arrows', 'I want to go home to Damascus. Which way is it? Everything is smoke.'],
        ['townsman', 'christian', 352, -360, 'A foot soldier', 'We marched because the lords could not agree to look timid. Write that down somewhere.'],
      ]),
      hold([300, -390], 'Looters are coming for the wounded', 100, 25, ['raider', 3]),
      escort('refugees', 'Lead the survivors off the slopes', [[300, -390], [230, -382], [150, -376], [80, -384], [20, -386], [-30, -376]], { 1: ['raider', 3], 3: ['sergeant', 3], 4: ['outlaw', 4] }),
    ] },

    // The Road of the Fleeing
    { at: END, steps: [
      talk('miriam', [-28, 55], 'Jericho has not been warned', [
        'Salim\'s nephew says the innkeeper at Jericho is still serving supper as if nothing had happened.',
        'Someone has to tell them. You have become the someone.']),
      race('Ride to Jericho', [[60, -40], [124, -36], [240, 0], [338, 44], [418, -40], [428, 108]], 'The supper stops'),
      ask('Persuade the households to leave', [
        ['woman', 'muslim', 414, 92, 'A date farmer', 'If I leave the palms now there is no crop. If I stay there may be no me. Very well.'],
        ['townsman', 'christian', 440, 96, 'A ferryman', 'I have carried three armies over that river. I never thought I would be the one running.'],
        ['scholar', 'jewish', 432, 124, 'A scribe', 'Let me fetch the books. No, all of them. You have a camel.'],
      ]),
      escort('caravan', 'Bring Jericho up the Red Ascent', [[432, 100], [430, 60], [432, 20], [418, -40], [385, 0], [338, 44], [240, 0], [124, -36], [70, -42]], { 2: ['raider', 4], 4: ['sergeant', 3], 6: ['outlaw', 5] }),
      hold([66, -42], 'Hold Jehoshaphat Gate until the last camel is in', 95, 22, ['raider', 3]),
    ] },

    // The Siege (before Garin)
    { at: 3, steps: [
      talk('balian', [-70, 20], 'The city must be made ready', [
        'Water, iron and bread. A siege is mostly carrying things.',
        'Go to the quarters. Whoever can lift, let them lift.']),
      ask('Call on every quarter', [
        ['merchant', 'christian', -36, -4, 'Hugh the chandler', 'All my pitch. No charge. Do not tell my wife it was no charge.'],
        ['woman', 'jewish', -20, 34, 'Dina the weaver', 'We will sew sacks for the breach. Forty women, if you find us thread.'],
        ['scholar', 'muslim', 46, 30, 'Shaykh Idris', 'We did not choose this wall, but our children sleep behind it. We will carry water.'],
      ]),
      take('sack', [[-60, -100], [30, -130], [44, -96], [-70, -140], [20, -150]], 'Fill and carry sacks to the north wall', 'Sand for the breach'),
      hold([-14, -150], 'Stand watch while the breach is filled', 110, 26, ['sergeant', 2]),
    ] },

    // The Gates
    { terms: { at: 5, steps: [
        talk('anselm', [-44, -2], 'Anselm knows who is being left behind', [
          'Widows. Old men. The sick who cannot walk and have no one to pay for them.',
          'The hospital has a chest the war did not touch. Help me find the people before the gates close.']),
        ask('Find those who cannot pay', [
          ['woman', 'christian', -34, 88, 'Widow Agathe', 'Ten dinars. I have buried a husband and I have two hands. Pay for the girl beside me first.'],
          ['townsman', 'christian', -96, -100, 'A blind beggar', 'I have sat at this gate twenty years. It never occurred to me that I might be priced.'],
          ['woman', 'christian', 20, -116, 'A woman with an infant', 'One dinar for a child. I looked at him and laughed, and then I could not stop crying.'],
        ]),
        race('Carry their names to the counting table', [[20, -60], [-14, -20], [-44, 4], [-70, 20]], 'The clerk writes until his ink runs out'),
      ] },
      fight_on: { at: 4, steps: [
        ask('Gather the ones still hiding', [
          ['woman', 'christian', -34, 88, 'Widow Agathe', 'I will not run. I will walk, and you will keep pace.'],
          ['scholar', 'jewish', 8, 84, 'Old Ezra', 'I have the physician\'s books. If I fall, take those and leave me.'],
          ['townsman', 'muslim', -40, 70, 'Nasir the water carrier', 'My own Sultan\'s men did not stop to ask me how I pray. Lead on.'],
        ]),
        hold([-60, 12], 'Hold David Street while they pass', 100, 22, ['sergeant', 3]),
      ] },
    },
  ];

  MORE.forEach((more, i) => {
    const ch = STORY[i];
    if (ch.branches) for (const b in ch.branches) ch.branches[b].splice(more[b].at, 0, ...more[b].steps);
    else ch.steps.splice(more.at, 0, ...more.steps);
  });
})();
