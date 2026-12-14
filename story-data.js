'use strict';
/* Three roads to the same city. The story you play depends on the faith you chose in the creator.

     christian: The Bell and the Wall
     muslim:    The Caravan and the Shield
     jewish:    The Road of the Physician

   Each road has its own five chapters and shares three with the other two: The Fever, The Letters
   and The Gates. So the three stories meet in the middle and at the end.

   The people are invented. The kings, lords and battles around them are real, and so is the city.
   Nobody in this story is wicked because of the faith they were born into: the harm comes from
   greed, fear and war, and the good is done by people of every faith.

   Steps:
     { talk: who, at, goal, lines: [...], choose?: { ask, options: [[label, peace, flag, reply]] } }
     { go: [x, z], goal, say }
     { fight: [x, z], goal, waves: [['kind', count], ...], boss?: 'name' }
     { take: kind, spots: [[x, z]...], goal, say }
     { ask: [[role, faith, x, z, name, line]...], goal }
     { race: [[x, z]...], goal, say }
     { hold: [x, z], secs, every, band: ['kind', n], goal }
     { escort: who, route: [[x, z]...], goal, ambush: { waypointNumber: ['kind', count] } }
*/

const CAST = {
  // the three communities
  salim:   { name: 'Salim the caravan master', role: 'merchant', faith: 'muslim' },
  miriam:  { name: 'Miriam the physician', role: 'woman', faith: 'jewish' },
  anselm:  { name: 'Brother Anselm', role: 'scholar', faith: 'christian' },
  imam:    { name: 'Shaykh Idris', role: 'scholar', faith: 'muslim' },
  rabbi:   { name: 'Rabbi Eleazar', role: 'scholar', faith: 'jewish' },
  widow:   { name: 'Widow Agathe', role: 'woman', faith: 'christian' },
  elder:   { name: 'The village elder', role: 'scholar', faith: 'jewish' },
  baker:   { name: 'Pierre the baker', role: 'merchant', faith: 'christian' },
  karim:   { name: 'Karim the porter', role: 'townsman', faith: 'muslim' },
  odo:     { name: 'Odo the baker', role: 'merchant', faith: 'christian' },
  hanna:   { name: 'Hanna the soap maker', role: 'merchant', faith: 'muslim' },
  eli:     { name: 'Eli the messenger', role: 'townsman', faith: 'jewish' },
  batya:   { name: 'Batya the weaver', role: 'woman', faith: 'jewish' },
  hodaya:  { name: 'Hodaya the scribe', role: 'scholar', faith: 'jewish' },
  mordechai: { name: 'Mordechai the teacher', role: 'scholar', faith: 'jewish' },
  prior:   { name: 'Prior Guillaume', role: 'scholar', faith: 'christian' },
  // the great and the powerful
  balian:  { name: 'Balian of Ibelin', role: 'templar', faith: 'christian' },
  king:    { name: 'King Baldwin', role: 'templar', faith: 'christian' },
  raymond: { name: 'Count Raymond of Tripoli', role: 'templar', faith: 'christian' },
  adil:    { name: 'al-Adil, brother of the Sultan', role: 'scholar', faith: 'muslim' },
  saladin: { name: 'Sultan Salah al-Din', role: 'scholar', faith: 'muslim' },
  castellan: { name: 'The castellan of Belmont', role: 'templar', faith: 'christian' },
  innkeep: { name: 'The innkeeper', role: 'merchant', faith: 'muslim' },
  monk:    { name: 'The abbot', role: 'scholar', faith: 'christian' },
};

/* ---------- the chapters all three roads share ---------- */

const SHARED_FEVER = { title: 'The Fever', year: 'Summer 1178', pay: 50,
  summary: 'You dug fever root at Ein Karem, drove out the raiders there, and carried the roots back to the city. Miriam treated the whole street that night.',
  intro: 'A fever walks the lower city. It does not ask anyone what they believe.',
  steps: [
    { talk: 'miriam', at: [-28, 55], goal: 'Find Miriam the physician on Tanners Street', lines: [
      'You are the one the caravans talk about. Good. I need a pair of hands that do not shake.',
      'My father taught me that the root which breaks this fever grows by the springs at Ein Karem. I cannot leave forty sick people to dig it.',
      'Take the western road. If the village is in trouble, they will not say so to a stranger. Ask anyway.'] },
    { go: [-372, 104], goal: 'Take the western road to Ein Karem', say: 'Terraces, water and the smell of smoke. Something is wrong here.' },
    { fight: [-398, 108], goal: 'Drive the raiders out of Ein Karem', waves: [['outlaw', 2], ['outlaw', 3], ['raider', 1]] },
    { talk: 'elder', at: [-402, 122], goal: 'Speak with the village elder', lines: [
      'They wanted our oil and they would have had our roofs as well.',
      'Fever root? Take what you need from the spring terraces. Take it and tell the physician we remember her father.'] },
    { take: 'herb', spots: [[-393, 133], [-414, 140], [-424, 100], [-380, 90], [-430, 122]], goal: 'Gather fever root by the springs', say: 'Fever root, still wet' },
    { talk: 'miriam', at: [-28, 55], goal: 'Carry the roots to Miriam', lines: [
      'This is enough for the whole street. Sit. You look worse than my patients.',
      'There is a Frankish widow among the sick, a Syrian potter, and a man who will not tell me his name. I will treat them in the order the fever wants, not the order their neighbours want.'],
      choose: { ask: 'A sergeant demands that the soldiers be treated before anyone else. Miriam looks to you.', options: [
        ['Stand beside Miriam: the sickest go first', 2, 'fair_healer', 'The sergeant measures your sword against his patience and goes to the back of the line.'],
        ['Let the soldiers go first. The city needs them', -1, 'soldiers_first', 'Miriam does as she is told. The potter\'s daughter is quiet for a long time.']] } },
  ] };

const SHARED_LETTERS = { title: 'The Letters', year: 'Spring 1187', pay: 100,
  summary: 'You carried Balian\'s letter past Garin\'s riders and through the desert monastery to the Sultan\'s camp. al-Adil read it and let you go with your manners.',
  intro: 'The Sultan has sworn to take Reynald\'s life with his own hand, and is gathering the largest army anyone can remember.',
  steps: [
    { talk: 'anselm', at: [-44, -2], goal: 'Brother Anselm has a dangerous letter', lines: [
      'Balian wishes the Sultan to know that not every man here approved of what was done to his caravans. It may buy mercy for someone, some day.',
      'A monk would be searched. A hired guard might be only a hired guard. Rest first at the desert monastery; the abbot knows a path.'] },
    { talk: 'monk', at: [262, 322], goal: 'Find the desert monastery, far to the south-east', lines: [
      'You are followed. Three riders since Bethany, very patient ones.',
      'We feed whoever knocks. We do not feed whoever breaks the door.'] },
    { fight: [266, 306], goal: 'Meet Garin\'s riders before they reach the monks', waves: [['raider', 3], ['sergeant', 3], ['captain', 1]] },
    { take: 'scroll', spots: [[286, 296], [248, 290]], goal: 'Recover the letters they dropped', say: 'A sealed letter. It is not one of yours.' },
    { talk: 'monk', at: [262, 322], goal: 'Show the abbot what you found', lines: [
      'This is written to Garin. He is to be paid for every week that no envoy passes between the armies.',
      'No name. A very good seal. Someone expects to grow rich from this war.'] },
    { talk: 'adil', at: [246, -282], goal: 'Carry the letters to the Sultan\'s camp in the north', lines: [
      'You walked into our camp with a sword on. That is either courage or a poor memory.',
      'I am the Sultan\'s brother. Give me your letters. Sit. Drink. A guest is safe here, even a tiresome one.',
      'My brother will read this. He will not turn back; too much blood has been promised. But he remembers who spoke to him politely.'],
      choose: { ask: '\"Your city\'s walls: are they as strong as they look? You would know.\"', options: [
        ['\"I carry letters, not secrets.\"', 2, 'kept_faith', 'al-Adil laughs and refills your cup. \"Good. A man who sells his own city would sell mine.\"'],
        ['Tell him the north wall is weak, and ask a price', -2, 'sold_secret', 'He pays. He does not offer you a second cup.']] } },
  ] };

const SHARED_GATES = { title: 'The Gates', year: 'October 1187', pay: 250,
  summary: 'The city changed hands. You were at the gate, and you did what you could for the people behind it.',
  intro: 'Whatever was decided on the wall must now be lived through.',
  branches: {
    terms: [
      { talk: 'adil', at: [-14, -215], goal: 'Go out under a flag to al-Adil', lines: [
        'My brother swore to take this city by the sword, as it was taken eighty eight years ago. You remember how that was done.',
        'He is not a man who likes to repeat other people\'s cruelties. Come and ask him.'] },
      { talk: 'saladin', at: [246, -282], goal: 'Stand before the Sultan', lines: [
        'I have read your letters and heard my brother. Ten dinars for a man, five for a woman, one for a child. They have forty days.',
        'Those who cannot pay are a great many. Bring me what the city can gather.'] },
      { take: 'sack', spots: [[-38, -14], [-72, 30], [-110, 52], [-14, -60], [20, -120], [-96, -112], [-30, 66], [30, -42]], goal: 'Gather ransom money from every quarter', say: 'Coins, rings, a wedding chain' },
      { talk: 'balian', at: [-70, 20], goal: 'Take the ransom to Balian', lines: [
        'It buys seven thousand. There are more than that.',
        'The Sultan\'s brother has asked for a thousand captives as his own reward, and set them free at the door. The Sultan could not let himself be outdone.'] },
      { escort: 'refugees', route: [[-60, 12], [-110, 12], [-170, 12], [-230, 12], [-300, 8], [-390, -30], [-460, -45]], goal: 'Lead those who are leaving safely to the coast road', ambush: { 4: ['outlaw', 4] } },
      { talk: 'miriam', at: [-28, 55], goal: 'Go home', lines: [
        'The Sultan says my people may live in this city again. My grandmother told me stories about these streets and never thought I would be allowed to keep a shop on one.',
        'Anselm stays a year to nurse the sick. Salim has opened a stall. It is not a good ending for everyone. It is one most of them are alive to see.'] },
    ],
    fight_on: [
      { fight: [-14, -172], goal: 'The north wall is breached', waves: [['sergeant', 4], ['sergeant', 4], ['captain', 2], ['sergeant', 5]] },
      { go: [-14, -40], goal: 'Fall back down the Cardo', say: 'Smoke behind you. The bells have stopped.' },
      { fight: [-14, -20], goal: 'Hold the market while the people flee', waves: [['sergeant', 4], ['captain', 2], ['sergeant', 4], ['champion', 1]], boss: 'The Sultan\'s champion' },
      { talk: 'anselm', at: [-44, -2], goal: 'Find Anselm', lines: [
        'You held long enough for some of them. Not for most.',
        'Balian has gone out after all. He will get worse terms now than he would have had a week ago, and there are fewer to be saved by them.'] },
      { escort: 'refugees', route: [[-60, 12], [-110, 12], [-170, 12], [-230, 12], [-300, 8], [-390, -30], [-460, -45]], goal: 'Bring the survivors to the coast road', ambush: { 2: ['raider', 4], 3: ['sergeant', 3], 5: ['outlaw', 5] } },
      { talk: 'salim', at: [-460, -45], goal: 'Salim is waiting at the end of the road', lines: [
        'I looked for you among the living and I was not hopeful.',
        'Some will sing about those walls. Ask them to sing quietly near the people who were standing behind them.'] },
    ],
  } };

/* ---------- the Christian road ---------- */

const CHRISTIAN = [
  { title: 'The Pilgrims\' Road', year: 'Spring 1177', pay: 40,
    summary: 'You cleared the Jaffa road, gathered what the robbers dropped, and brought Agathe and her pilgrims into the city.',
    intro: 'You came to Jerusalem with a sword for hire and no name worth the gatekeeper\'s time. Brother Anselm has work for you before you have found a bed.',
    steps: [
      { talk: 'anselm', at: [-44, -2], goal: 'Speak with Brother Anselm at the Holy Sepulchre', lines: [
        'You look like a man who can walk a road without being told twice. Good. I have pilgrims who cannot.',
        'A party from Jaffa was set upon at the second milestone. The robbers took their food, their boots and one woman\'s ring.',
        'Bring them in before dark. The hospital has twelve beds and no patience left.'], },
      { go: [-152, 20], goal: 'Take the Jaffa road west from David\'s Gate', say: 'A broken cart. A trail of flour. Someone dragging a heavy thing.' },
      { fight: [-262, 20], goal: 'Drive the robbers from the road', waves: [['outlaw', 2], ['outlaw', 3]] },
      { take: 'sack', spots: [[-270, 14], [-300, 2], [-318, 17]], goal: 'Gather what the robbers dropped', say: 'Bread, blankets, a boot with no partner' },
      { talk: 'widow', at: [-205, 12], goal: 'Find Widow Agathe with the pilgrims', lines: [
        'You are not the watch. The watch said they would come tomorrow.',
        'My husband walked this road every year of his life. He is in the cart. Do not look at me like that.',
        'Take my ring. It is what I have.'], choose: { ask: 'Agathe holds out a gold ring. It is the only thing of value she has left.', options: [
          ['Refuse the ring and see them home', 2, 'refused_ring', 'She puts it away without a word. Later a boy presses bread into your hand and runs off.'],
          ['Take half its worth', 0, 'half_ring', 'She pays without complaint. The pilgrims eat well that night and speak little.'],
          ['Take the ring', -2, 'took_ring', 'The ring is heavy. Agathe does not look at you again.']] } },
      { escort: 'pilgrims', route: [[-205, 12], [-175, 12], [-130, 12], [-95, 12], [-60, 12]], goal: 'Bring the pilgrims to David Street', ambush: { 1: ['outlaw', 3], 3: ['raider', 1] } },
    ] },

  { title: 'The Leper King', year: 'November 1177', pay: 70,
    summary: 'You held the road to Belmont and carried its news back to the city. The king\'s army broke the Sultan at Montgisard, and Baldwin spoke with you below the Tower of David.',
    intro: 'Saladin has crossed from Egypt with an army. King Baldwin is sixteen years old, and leprosy has already taken the feeling from his hands.',
    steps: [
      { talk: 'anselm', at: [-44, -2], goal: 'Meet Brother Anselm by the Holy Sepulchre', lines: [
        'I tend the king\'s hospital. Today I tend his letters too, since every rider is already gone.',
        'He means to ride out with a few hundred knights against many thousands. God help us, some of us think he will do it.',
        'The castellan of Belmont must send every man who can sit a horse. Take this to him.'] },
      { talk: 'castellan', at: [-372, -214], goal: 'Ride to Belmont Castle', lines: [
        'So the boy rides. Then we ride.',
        'But outlaws have smelled an empty garrison. If they take the hill behind us we will have no home to come back to. Hold the approach until my men are mustered.'] },
      { fight: [-366, -196], goal: 'Hold the approach to Belmont', waves: [['outlaw', 3], ['outlaw', 3], ['raider', 2]] },
      { talk: 'castellan', at: [-372, -214], goal: 'Report to the castellan', lines: [
        'Held. Good.',
        'News from the coast: the king has broken the Sultan at Montgisard. Nobody can explain it. The priests say a miracle, the sergeants say Saladin let his army scatter to forage.',
        'Carry this word back to the city.'] },
      { escort: 'pilgrims', route: [[-366, -190], [-340, -90], [-300, 8], [-245, 12], [-195, 12], [-150, 12]], goal: 'Lead the castle\'s servants safely to Jerusalem', ambush: { 2: ['raider', 3] } },
      { talk: 'king', at: [-70, 20], goal: 'The king waits below the Tower of David', lines: [
        'You held Belmont. I am told you did it for silver. I will not insult you by pretending otherwise.',
        'I will not live long. Everyone at my court is already deciding what to do when I am dead. If you can keep one road in this kingdom honest until then, you will have done more than they will.'], choose: { ask: '\"A captured officer of the Sultan\'s army is in the tower. My barons want him hanged. What does a plain guard say?\"', options: [
          ['\"Ransom him. A live man can be bargained for.\"', 2, 'ransomed_officer', 'The king considers this a long while. \"So my father would have said.\"'],
          ['\"He is your prisoner. Do as you judge.\"', 0, 'silent_officer', '\"A careful answer. You will do well at court.\"'],
          ['\"Hang him where the army can hear of it.\"', -2, 'hanged_officer', '\"They will hear of it,\" the king says. He does not sound pleased.']] } },
    ] },

  SHARED_FEVER,

  { title: 'The Baker\'s Yard', year: 'Winter 1180', pay: 60,
    summary: 'A lamp in Odo\'s yard burned his flour, and a crowd took Karim the porter for it. You found out what the neighbours saw and chose what the street would hear.',
    intro: 'A fire in a baker\'s yard, and a crowd that wants someone to blame for it.',
    steps: [
      { talk: 'widow', at: [-34, 88], goal: 'Agathe is shouting by Zion Gate', lines: [
        'They have taken Karim. The porter. He carried flour for my husband for twenty years.',
        'A lamp fell in Odo\'s yard and the flour went up. That is all anyone knows.',
        'They mean to beat a confession out of him. Go.'] },
      { fight: [-30, 100], goal: 'Stop the men holding Karim', waves: [['outlaw', 2], ['outlaw', 3]] },
      { talk: 'karim', at: [8, 84], goal: 'Karim is shaking in the alley', lines: [
        'I stacked the sacks. I lit nothing. I do not even smoke.',
        'Odo owes me nine days. Ask him why his lamp was lying on the floor with the flour.'] },
      { ask: [
        ['townsman', 'christian', -10, 92, 'A candle seller', 'The lamp was knocked over, not dropped. Odo was shouting at his boy before the flour caught.'],
        ['woman', 'muslim', 20, 80, 'A neighbour', 'Karim carried my daughter out through the smoke. I will say that in front of anyone.'],
        ['merchant', 'christian', -52, 96, 'Odo\'s apprentice', 'The master leaves the lamp by the flour every week. He will not say so now.']], goal: 'Ask the neighbours what they saw' },
      { talk: 'odo', at: [-52, 108], goal: 'Odo the baker is in his ruined yard', lines: [
        'Nine days\' pay? He can have it when the shop opens again.',
        'If I say the lamp was mine, the guild will say I burned my own flour. Do you know what that costs?'], choose: { ask: 'Odo will lie to the crowd. Karim waits in the lane.', options: [
          ['Make Odo tell the truth in the street', 2, 'truth_told', 'Odo speaks badly and everyone hears it. Karim is not touched again.'],
          ['Quietly pay Karim his nine days and say nothing', 1, 'quiet_pay', 'The crowd drifts away. Karim thanks you and does not meet your eye.'],
          ['Let the crowd have its scapegoat', -2, 'scapegoat', 'Karim leaves the city that night. Agathe does not ask you to her door again.']] } },
      { talk: 'widow', at: [-34, 88], goal: 'Tell Agathe how it ended', lines: [
        'Odo will not look at me in the street. Good.',
        'My husband used to say a city is only as good as what it does when it is frightened.'] },
    ] },

  { title: 'The Hospital at Night', year: 'Spring 1183', pay: 80,
    summary: 'You cut the last herb on the Mount of Olives and brought it down through the soldiers camped below. One jar was left, and two men needed it.',
    intro: 'Fifty men came back from a skirmish near the Jordan. The hospital has two jars of the good syrup.',
    steps: [
      { talk: 'anselm', at: [-44, -2], goal: 'Anselm meets you on the steps of the hospital', lines: [
        'I have two jars of the good syrup and a hundred men who need it.',
        'The last of the herb grows on the Mount of Olives. The same men who fought are camped below it, and they do not know whose medicine they are stealing.',
        'Bring me the herb before dawn. I will not ask you to like any of them.'] },
      { take: 'herb', spots: [[96, -96], [118, -62], [108, -18], [134, -84]], goal: 'Gather the last of the herb on the Mount of Olives', say: 'Stems in your fist, sharp and green' },
      { fight: [110, -60], goal: 'Clear the soldiers who followed you', waves: [['raider', 3], ['sergeant', 1]] },
      { escort: 'cart', route: [[124, -36], [70, -42], [-14, -40], [-44, -2]], goal: 'Get the medicine to the hospital', ambush: { 1: ['raider', 3] } },
      { talk: 'anselm', at: [-44, -2], goal: 'Hand over the herb', lines: [
        'Half of these men pray one way and half the other. The fever does not care.',
        'There is one jar left. A sergeant with a broken leg, and a boy of the Sultan\'s army with a gut wound.'],
        choose: { ask: 'One jar. Two men. Anselm will do as you say.', options: [
          ['The boy. The sergeant has a bed and bread', 2, 'boy_treated', 'The boy lives. The sergeant curses you for a week and then forgets.'],
          ['The sergeant. He is one of ours', -1, 'sergeant_treated', 'The boy dies before dawn. Anselm closes his eyes and prays in a language you do not know.'],
          ['Make Anselm choose. It is his hospital', 0, 'anselm_chose', 'He gives it to the one who has no one. He does not tell you which man that was.']] } },
      { talk: 'anselm', at: [-44, -2], goal: 'Morning at the hospital', lines: [
        'You will not be remembered for this. That is the nature of a hospital.',
        'One of the men asked who brought the medicine. I told him a hired sword. He said he would pray for you in his own way, and I said that would do.'] },
    ] },

  { title: 'The Night Road to Bethlehem', year: 'December 1186', pay: 60,
    summary: 'You walked Agathe\'s pilgrims to Bethlehem, found the potter\'s girl taken on the road, and brought her back.',
    intro: 'A truce has been sworn, and the pilgrims have come back in their thousands.',
    steps: [
      { talk: 'widow', at: [-34, 88], goal: 'Widow Agathe waits by Zion Gate', lines: [
        'My husband walked to Bethlehem every winter of his life. This year I carry him, what is left of him, and these good people will not let me go alone.',
        'They say the road is safe under the truce. Robbers do not sign truces.'] },
      { escort: 'pilgrims', route: [[-30, 96], [-33, 120], [-38, 160], [-30, 214], [-36, 260], [-40, 300], [-40, 326]], goal: 'Bring the pilgrims to Bethlehem', ambush: { 2: ['outlaw', 3], 4: ['raider', 2], 5: ['outlaw', 2] } },
      { talk: 'widow', at: [-34, 330], goal: 'Speak with Agathe at Bethlehem', lines: [
        'We are here. All but one.',
        'The little girl who walked with the potter is not with us. She was beside me at the second bend.'] },
      { go: [-30, 220], goal: 'Search back along the road', say: 'A child\'s footprints leave the road, and larger ones follow.' },
      { fight: [-8, 224], goal: 'Get the child back', waves: [['outlaw', 2], ['raider', 2]] },
      { talk: 'widow', at: [-34, 330], goal: 'Bring the good news to Bethlehem', lines: [
        'God keep you. She says the man with the burnt tree on his shield told the others not to hurt her, only to ask what her family would pay.',
        'He is building something. Men like that do not take children for one night\'s supper.'] },
    ] },

  SHARED_LETTERS,
  SHARED_GATES,
];

/* ---------- the Muslim road ---------- */

const MUSLIM = [
  { title: 'The Caravan Road', year: 'Spring 1177', pay: 40,
    summary: 'You found Salim\'s lost bales, cleared the robbers from the western road, and brought his caravan into the city. He gave you Garin\'s tin badge.',
    intro: 'You came to Jerusalem guarding a stranger\'s goods for a stranger\'s coin. That was before the road, and before the people you met on it.',
    steps: [
      { talk: 'salim', at: [-152, 20], goal: 'Speak with Salim inside David\'s Gate', lines: [
        'You are the guard who walked in with the Aleppo caravan? Good. Mine lost theirs to a fever and I have no time to be particular.',
        'My camels wait at the caravanserai beyond the gate. Robbers have been working the last mile. A man called Garin leads them. He served three lords and robbed all three.',
        'Some of my bales never arrived. Find them on the road first. A merchant who cannot count his goods cannot pay his guard.'] },
      { take: 'sack', spots: [[-262, 14], [-296, 0], [-318, 17], [-345, -8]], goal: 'Recover the lost bales on the western road', say: 'A bale, slit open and tied up again' },
      { fight: [-360, -16], goal: 'Deal with the robbers watching the road', waves: [['outlaw', 2], ['outlaw', 2]] },
      { talk: 'salim', at: [-222, 28], goal: 'Meet Salim at the caravanserai', lines: [
        'You bring bales and you bring your own head. I like both.',
        'Walk with us into the city. Stay close to the lead camel. If they come again, they will come where the road narrows.'] },
      { escort: 'caravan', route: [[-232, 36], [-232, 14], [-205, 12], [-175, 12], [-130, 12], [-95, 12], [-60, 12]], goal: 'Bring the caravan to David Street', ambush: { 2: ['outlaw', 3], 4: ['raider', 1] } },
      { talk: 'salim', at: [-58, 16], goal: 'Settle up with Salim', lines: [
        'One of them dropped this. A tin badge in the shape of a burnt tree. Garin\'s mark.',
        'He does not care whom we pray to. He cares who is carrying silver. Remember that when people tell you which of us to fear.'],
        choose: { ask: 'A wounded robber lies by the gate. He is hardly more than a boy. What do you do?', options: [
          ['Bind his wound and let him go', 2, 'spared_boy', 'He stares at you as though you have spoken a foreign language, then limps away.'],
          ['Hand him to the city watch', 0, 'jailed_boy', 'The watch drag him off. Salim shrugs. That is the law.'],
          ['Make an example of him', -2, 'killed_boy', 'It is quickly done. Salim does not speak to you again until evening.']] } },
    ] },

  { title: 'The Friday Crowd', year: 'Spring 1178', pay: 60,
    summary: 'A dyer was killed by the wall and a baker was nearly beaten for it. You stood between the crowd and the shop, found out what happened, and gave the street an answer.',
    intro: 'A dyer was killed by the wall in the night. By morning his brother has a name for who did it, and a crowd to go with it.',
    steps: [
      { talk: 'imam', at: [46, 30], goal: 'Shaykh Idris waits in the courtyard of al-Aqsa', lines: [
        'The dead man\'s brother is telling everyone that a Frankish baker did it. He believes it. That does not make it true.',
        'The baker has a shop, no guard, and a boy of eleven hiding under his counter.',
        'I cannot stand in the street and shout down my own people. You can walk beside them.'] },
      { ask: [
        ['merchant', 'muslim', -36, 20, 'Yusuf the dyer', 'My brother is dead. Am I to be told to be patient by a man with a sword?'],
        ['merchant', 'christian', -20, 30, 'Hugh the chandler', 'The baker has been at his shop all week. I sold him flour the morning of the killing.'],
        ['woman', 'jewish', 24, 44, 'Dina the weaver', 'I saw the man they want. It was not the baker. Good boots, and he walked fast.']], goal: 'Ask in the market before the crowd grows' },
      { go: [-70, 26], goal: 'Walk to the baker\'s shop before the crowd', say: 'Thirty men. Stones in their hands. A shutter closing.' },
      { fight: [-70, 26], goal: 'Stand between the crowd and the shop', waves: [['outlaw', 3], ['outlaw', 3]] },
      { talk: 'baker', at: [-70, 34], goal: 'Pierre the baker comes out of his door', lines: [
        'I did not leave this street. My boy can tell you. He is eleven and he is under the counter.',
        'The man they want. He came to buy bread and said a debt was owed to the dyers. I gave him bread. I did not ask his name.'] },
      { talk: 'imam', at: [46, 30], goal: 'Take what you found to Shaykh Idris', lines: [
        'So a man lies dead, another man is nearly beaten for it, and the one who did it is counting his boots.',
        'The baker will hear the truth from a Muslim mouth in a Muslim place. Then he may live here in peace.'], choose: { ask: 'The crowd wants a name. What name do you give it?', options: [
          ['The truth: the killing came from a private debt', 2, 'truth_named', 'The crowd loses its taste for stones. Two men walk the baker home.'],
          ['Say nothing and let the elders of both quarters handle it', 0, 'quiet_elders', 'It takes a week. Nobody dies. The baker sells his shop and leaves.'],
          ['Give them a name, any name, to calm them', -2, 'false_name', 'A pedlar is beaten by the gate. He had nothing to do with it.']] } },
    ] },

  SHARED_FEVER,

  { title: 'The Raid on the Sea', year: 'Winter 1180', pay: 80,
    summary: 'Pilgrims were killed at sea and the anger fell on the wrong people. You held the lane in Bezetha and moved three families across the city.',
    intro: 'Reynald of Chatillon, lord beyond the Jordan, has put ships on the Red Sea and fallen upon pilgrims bound for Mecca. The truce is ashes.',
    steps: [
      { talk: 'imam', at: [46, 30], goal: 'Shaykh Idris asks for you near al-Aqsa', lines: [
        'You have heard. Men and women travelling to the holy places, killed on the water.',
        'There are families in this city whose kin were among them, and there are hot heads who think a Muslim on the street is now fair game. Or a Christian, depending on the street.',
        'Three families are hiding in the northern quarter. They should not have to hide.'] },
      { go: [10, -120], goal: 'Go to the families in Bezetha', say: 'Shuttered windows. A crowd is already gathering at the end of the lane.' },
      { fight: [16, -112], goal: 'Break up the armed men at the door', waves: [['outlaw', 3], ['outlaw', 3], ['sergeant', 1]] },
      { talk: 'miriam', at: [8, -116], goal: 'Miriam has come to help', lines: [
        'The ones with swords were not neighbours. They were paid. I saw a burnt tree on one of their bags.',
        'Garin wants war. In peace he is a thief. In war he is a captain.'], choose: { ask: 'The families cannot stay here tonight. Where do you take them?', options: [
          ['To your own friends, whatever the neighbours say', 2, 'sheltered', 'Salim opens his storeroom. Anselm brings bread. Nobody asks who is paying.'],
          ['To the watch, to be held for their safety', 0, 'watched', 'A cell is safer than a lane, though not by much.'],
          ['Out of the city. This is not your quarrel', -2, 'expelled', 'They leave at dusk with what they can carry. You do not watch them go.']] } },
      { escort: 'pilgrims', route: [[10, -112], [-14, -112], [-14, -60], [-14, -10], [-14, 40], [-28, 52]], goal: 'Walk the families across the city', ambush: { 2: ['outlaw', 3], 4: ['raider', 3] } },
    ] },

  { title: 'The Hungry Year', year: 'Autumn 1185', pay: 90,
    summary: 'You defended the grain at the northern inn, brought it down the Damascus road, and told Count Raymond how it should be shared.',
    intro: 'The rains failed. King Baldwin is dead and a child wears the crown. Count Raymond rules for him and has bought a four year truce with the price of bread in mind.',
    steps: [
      { talk: 'raymond', at: [-72, 4], goal: 'Count Raymond sends for you', lines: [
        'The truce holds, which means grain can come from Damascus. What it does not mean is that the grain arrives.',
        'Forty camel loads wait at the northern inn. If they are taken, this city eats its donkeys by midwinter.'] },
      { talk: 'innkeep', at: [-44, -376], goal: 'Ride north to the inn', lines: [
        'The drivers will not move. Two nights running somebody has come for the sacks.',
        'And they will come a third, I think, about now.'] },
      { fight: [-36, -366], goal: 'Defend the grain at the inn', waves: [['outlaw', 3], ['raider', 3], ['outlaw', 4], ['sergeant', 2]] },
      { take: 'sack', spots: [[-60, -400], [-20, -398], [-66, -350], [-4, -360]], goal: 'Gather the scattered sacks', say: 'A sack of Hauran wheat' },
      { escort: 'caravan', route: [[-20, -380], [-22, -320], [-18, -280], [-14, -250], [-14, -196], [-14, -150], [-14, -112]], goal: 'Bring the grain down the Damascus road', ambush: { 1: ['raider', 3], 3: ['sergeant', 2], 4: ['outlaw', 3] } },
      { talk: 'raymond', at: [-72, 4], goal: 'Report to the count', lines: [
        'All of it. I had wagered on half.'], choose: { ask: '\"The crown can store this grain for the garrison, or it can go to the quarters today. You brought it. Speak.\"', options: [
          ['\"Give it to the hungry, every quarter alike.\"', 2, 'shared_grain', 'For a week strangers press bread on you and refuse to be paid.'],
          ['\"Half to the people, half to the walls.\"', 1, 'split_grain', '\"A soldier and a mother would both grumble. It is probably right.\"'],
          ['\"Store it. A city that cannot hold is no city.\"', -1, 'stored_grain', 'The granary doors are barred. The queues outside them lengthen.']] } },
    ] },

  SHARED_LETTERS,

  { title: 'The Broken Truce', year: 'Summer 1187', pay: 100,
    summary: 'Salim\'s caravan was seized and he was carried off wounded. You brought his people in, and Balian heard what you saw.',
    intro: 'Reynald has seized a great caravan out of Egypt and refuses the king\'s own order to give it back. Salim was with it.',
    steps: [
      { talk: 'miriam', at: [-28, 55], goal: 'Miriam has urgent news', lines: [
        'A camel boy reached my door half dead. The caravan was taken. Salim broke away north with the wounded.',
        'Lord Reynald\'s men are not the only ones hunting them. Please. Go now.'] },
      { go: [150, -372], goal: 'Search the Galilee road for Salim', say: 'Ahead, the ring of steel on steel.' },
      { fight: [168, -378], goal: 'Save Salim\'s people', waves: [['sergeant', 2], ['raider', 4], ['sergeant', 3]] },
      { talk: 'salim', at: [178, -382], goal: 'Kneel beside Salim', lines: [
        'You took your time.',
        'Listen. When they struck us, a lord\'s men held the road and Garin\'s men went through the bags. They had agreed it beforehand.',
        'My arm is finished for carrying. Not my tongue. The king should hear this, and so should the Sultan.'] },
      { escort: 'refugees', route: [[160, -378], [90, -384], [30, -386], [-20, -384], [-30, -376]], goal: 'Get the wounded to the northern inn', ambush: { 1: ['raider', 3], 3: ['sergeant', 2] } },
      { talk: 'balian', at: [-30, -368], goal: 'Balian of Ibelin has halted at the inn', lines: [
        'I am riding to make peace between my own lords, who seem to like that less than making war on their neighbours.',
        'Your caravan master tells an ugly story.'], choose: { ask: '\"If I repeat it at court, a great lord is shamed and will hate you for it. Will you swear to what you saw?\"', options: [
          ['Swear to it, whatever it costs', 2, 'testified', '\"Then it will be said aloud at least once.\"'],
          ['Say you saw outlaws and nothing more', -1, 'silent_truce', 'Salim turns his face to the wall.']] } },
    ] },

  SHARED_GATES,
];

/* ---------- the Jewish road ---------- */

const JEWISH = [
  { title: 'The Lost Letter', year: 'Spring 1177', pay: 40,
    summary: 'You found Eli tied to a tree on the Jaffa road and brought the Fustat letters home. The rabbi then trusted you with a letter that could harm a widow.',
    intro: 'A messenger from Fustat should have been here three days ago. The community has begun to count the days out loud.',
    steps: [
      { talk: 'miriam', at: [-28, 55], goal: 'Miriam is waiting on Tanners Street', lines: [
        'Eli carried letters from Egypt. One is a widow\'s claim to her husband\'s house, and another is a contract for a shipment of flax.',
        'Without them two families cannot move, and one of them is sleeping in my stair.',
        'The road from Jaffa is not long. It is only long when nobody comes back.'] },
      { go: [-152, 20], goal: 'Follow the Jaffa road west from David\'s Gate', say: 'A donkey with no owner. A satchel in the ditch.' },
      { fight: [-300, 6], goal: 'Two men are arguing over a bag', waves: [['outlaw', 2], ['raider', 2]] },
      { take: 'scroll', spots: [[-286, 0], [-318, 16], [-340, -8]], goal: 'Pick up the letters they scattered', say: 'Letters in three hands, one of them very old' },
      { talk: 'eli', at: [-360, -8], goal: 'Eli is tied to a tree a little way off', lines: [
        'They took my donkey and my boots and left me the rope. Kind of them.',
        'The letters. Did you get the letters? The old one is from a widow I never met. She paid me with bread and a blessing.'] },
      { talk: 'rabbi', at: [-14, 60], goal: 'Bring the letters to Rabbi Eleazar', lines: [
        'You brought back what was lost. Now I will ask you something harder.',
        'One letter was opened on the road. It is the widow\'s claim, and the family named in it is powerful enough to make her life difficult.',
        'Whatever we do now, she will hear of it before the week is out.'], choose: { ask: 'The rabbi holds the open letter. What should be done with it?', options: [
          ['Give it to the widow unread and say nothing', 2, 'kept_secret', 'The rabbi nods slowly. \"A community is held together by what it does not say.\"'],
          ['Return it to the elders, as the law says', 0, 'gave_elders', 'It is settled in a closed room. It takes a year, and she is tired, but she keeps the house.'],
          ['Read it aloud at the synagogue', -2, 'read_aloud', 'The room goes quiet. Her brother does not speak to her again.']] } },
    ] },

  { title: 'The Water of Ein Karem', year: 'Winter 1177', pay: 60,
    summary: 'A new wall took Ein Karem\'s water. You brought the village and the monastery to the same table, and kept a landlord\'s men off the spring.',
    intro: 'Ein Karem has water all year. This winter the monastery upstream has a new wall across the channel.',
    steps: [
      { talk: 'elder', at: [-402, 122], goal: 'Speak with the village elder', lines: [
        'Our terraces are dying and the monks have turned the spring into their garden.',
        'We wrote to them. They wrote back in Latin. Nobody here reads Latin.',
        'My son wants to take men up there with tools. I want to be buried before that happens.'] },
      { go: [-372, 104], goal: 'Walk up to the monastery spring', say: 'A new stone wall. A channel that runs one way now.' },
      { talk: 'prior', at: [-372, 96], goal: 'Find Prior Guillaume at the spring', lines: [
        'The wall keeps the water off our kitchen, our orchard and our sick. It is not a weapon.',
        'We built it in the spring. Nobody told us anyone was thirsty. That is our fault, and I am ashamed of it.',
        'Two of my monks are down with the fever and I have no one to send to talk to the village.'] },
      { ask: [
        ['woman', 'jewish', -402, 138, 'Batya the weaver', 'Two hours of water a day would keep the terraces. We are not asking for their garden.'],
        ['townsman', 'christian', -390, 108, 'A monk at the gate', 'The prior has been up three nights with the fever. He will not say no to anyone who asks properly.'],
        ['scholar', 'jewish', -410, 112, 'Hodaya the scribe', 'I can write the agreement in Latin and in Hebrew. I have the ink. What I do not have is two men who will sit down.']], goal: 'Ask what the village needs' },
      { fight: [-410, 104], goal: 'A landlord\'s hired men have come for the spring', waves: [['outlaw', 3], ['raider', 2]] },
      { talk: 'prior', at: [-372, 96], goal: 'The prior comes down with the keys', lines: [
        'Those men were not ours. They came up from the road and asked whose spring this was.',
        'Put the two hours into writing. My orchard can live with less. I am not sure my pride can, but I will manage.'], choose: { ask: 'The prior offers to share the water. The village waits below.', options: [
          ['Two hours a day for the village, written and signed', 2, 'water_shared', 'The scribe writes it twice. Both men sign badly and are pleased with themselves.'],
          ['Ask the monks to give the spring back entirely', -1, 'water_taken', 'The monks agree, and their orchard dies, and the village learns who did that.'],
          ['Leave it to the courts', 0, 'water_courts', 'It takes two years. The terraces are dead by the second spring.']] } },
    ] },

  SHARED_FEVER,

  { title: 'The Hidden School', year: 'Autumn 1179', pay: 70,
    summary: 'A crowd came for a school in a cellar. You held the lane and the street until it was quiet, and Mordechai asked what the school was worth.',
    intro: 'Twenty children learn their letters in a cellar on Tanners Street. One neighbour has begun to talk.',
    steps: [
      { talk: 'mordechai', at: [-20, 74], goal: 'Mordechai the teacher needs you', lines: [
        'A boy told his mother, his mother told a neighbour, and the neighbour told the street.',
        'They say a school is a meeting, and a meeting is a plot. There is no plot. There are twelve-year-olds arguing about grammar.',
        'If they come, I will go out and talk to them. Keep the children inside. Do not draw your sword in that doorway.'] },
      { ask: [
        ['woman', 'muslim', -40, 80, 'A neighbour', 'I have no quarrel with the school. I told my brother-in-law to be quiet about it and he did not.'],
        ['merchant', 'christian', -12, 88, 'A shopkeeper', 'If a crowd comes, it comes from outside the street. My window is worth more than their argument.'],
        ['townsman', 'jewish', 4, 66, 'A father', 'Take them out of the city for a month. I can find a cart.']], goal: 'Ask the street what it intends' },
      { go: [-28, 84], goal: 'The crowd is at the end of the lane', say: 'Thirty people. Some are from this street. Most are not.' },
      { fight: [-24, 90], goal: 'Hold the lane outside the school', waves: [['outlaw', 3], ['outlaw', 2]] },
      { hold: [-20, 74], secs: 60, every: 20, band: ['outlaw', 2], goal: 'No one leaves until the street is quiet' },
      { talk: 'mordechai', at: [-20, 74], goal: 'Mordechai is still standing', lines: [
        'You did not draw in the doorway. I noticed.',
        'Now we must decide what the school is worth.'], choose: { ask: 'What happens to the school?', options: [
          ['Teach in the open. Let them see it is only children', 2, 'school_open', 'The first day, three neighbours bring bread. The second day, five.'],
          ['Move it to the countryside until the trouble passes', 0, 'school_moved', 'The children lose a season of letters and gain a season of goats.'],
          ['Close it. It is not worth the risk', -2, 'school_closed', 'The cellar is swept and locked. Mordechai does not teach again that year.']] } },
    ] },

  { title: 'The Feast of Booths', year: 'Autumn 1181', pay: 80,
    summary: 'A lamp set the courtyard alight during the feast. You saved the scrolls, carried water from the well, and chose where the community would keep the feast.',
    intro: 'The community builds its booths on the roofs and in the courtyards. The city smells of palm and citrus.',
    steps: [
      { talk: 'batya', at: [-20, 34], goal: 'Batya the weaver is calling for help', lines: [
        'We have built the booths, and the roof is full of children, and someone has knocked over a lamp in the straw.',
        'The fire is in the courtyard behind the synagogue. The scrolls are inside.',
        'The well is on the other side. Two buckets at a time, that is all we have.'] },
      { go: [-60, 60], goal: 'Run to the courtyard behind the synagogue', say: 'Smoke, and the sound of a roof giving way.' },
      { take: 'jar', spots: [[-52, 52], [-68, 56], [-44, 68], [-72, 44]], goal: 'Fill jars at the well', say: 'A full jar, and the roof is still burning' },
      { fight: [-60, 60], goal: 'Looters are pulling at the fallen beams', waves: [['outlaw', 3], ['outlaw', 2]] },
      { talk: 'batya', at: [-60, 60], goal: 'Batya has the scrolls in her arms', lines: [
        'The scrolls are out. The roof is not.',
        'A Christian neighbour has offered his cistern, and a merchant has offered a cart. We have never taken either before.'] },
      { talk: 'rabbi', at: [-14, 60], goal: 'Rabbi Eleazar counts what is left', lines: [
        'Three families have no roof and the feast begins at sunset.',
        'Tell me what you have arranged, and I will say it is arranged.'], choose: { ask: 'Where does the community keep the feast?', options: [
          ['Take the neighbour\'s water and thank him aloud in the street', 2, 'neighbour_helped', 'He is embarrassed by the thanks and stays to help until dark.'],
          ['Take the cart and keep the feast outside the city', 0, 'feast_left', 'The feast is kept in a stranger\'s barn. The children think it is an adventure.'],
          ['Save the scrolls only. The rest can wait', -1, 'scrolls_only', 'The scrolls survive. Three families lose their houses and say nothing to you.']] } },
    ] },

  { title: 'The Road of the Fleeing', year: 'Summer 1187', pay: 120,
    summary: 'You brought Belmont and Ein Karem into the city, with Bethlehem\'s stores. By nightfall Miriam\'s stair was full.',
    intro: 'Town after town has opened its gates. Everyone who did not wish to stay, and many who had no choice, is walking to Jerusalem.',
    steps: [
      { talk: 'castellan', at: [-372, -214], goal: 'Belmont is being abandoned. Go there', lines: [
        'I have eight men and two hundred mouths. The city is the only wall left.',
        'Garin knows exactly what people carry when they leave home for good.'] },
      { escort: 'refugees', route: [[-366, -190], [-340, -90], [-300, 8], [-245, 12], [-195, 12], [-160, 12]], goal: 'Bring the Belmont people to the city', ambush: { 1: ['outlaw', 4], 2: ['raider', 4], 3: ['sergeant', 2] } },
      { talk: 'elder', at: [-402, 122], goal: 'Ein Karem must be warned', lines: [
        'Leave? These terraces were my grandfather\'s grandfather\'s.',
        'Very well. But you walk at the pace of our oldest.'] },
      { escort: 'pilgrims', route: [[-390, 112], [-340, 70], [-290, 30], [-240, 14], [-195, 12], [-160, 12]], goal: 'Bring the village to the city', ambush: { 2: ['raider', 3], 3: ['sergeant', 2] } },
      { take: 'sack', spots: [[-40, 346], [-18, 334], [-62, 336], [-44, 362]], goal: 'Fetch Bethlehem\'s winter stores before they are lost', say: 'Flour and oil' },
      { talk: 'miriam', at: [-28, 55], goal: 'Carry the stores to Miriam', lines: [
        'There are people sleeping in the churches, the mosque courts, the porches, my own stair.',
        'I have stopped asking where they came from. I ask whether they are bleeding.'] },
    ] },

  SHARED_LETTERS,
  SHARED_GATES,
];

/* The story you play, by the faith you chose when you made your character. */
const STORY_BY_FAITH = { christian: CHRISTIAN, muslim: MUSLIM, jewish: JEWISH };

const STORY_NAMES = {
  christian: 'The Bell and the Wall',
  muslim: 'The Caravan and the Shield',
  jewish: 'The Road of the Physician',
};
