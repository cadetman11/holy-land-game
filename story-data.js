'use strict';
/* Road to 1187: the long story. The people you travel with are invented. The kings, lords and
   battles around them are real, though their words here are imagined and the distances are squeezed.

   Steps:
     { talk: who, at, goal, lines: [...], choose?: { ask, options: [[label, peace, flag, reply]] } }
     { go: [x, z], goal, say }
     { fight: [x, z], goal, waves: [['kind', count], ...], boss?: 'name' }
     { take: kind, spots: [[x, z]...], goal, say }
     { escort: who, route: [[x, z]...], goal, ambush: { waypointNumber: ['kind', count] } }
*/
const CAST = {
  salim:   { name: 'Salim the caravan master', role: 'merchant', faith: 'muslim' },
  miriam:  { name: 'Miriam the physician', role: 'woman', faith: 'jewish' },
  anselm:  { name: 'Brother Anselm', role: 'scholar', faith: 'christian' },
  balian:  { name: 'Balian of Ibelin', role: 'templar', faith: 'christian' },
  king:    { name: 'King Baldwin', role: 'templar', faith: 'christian' },
  raymond: { name: 'Count Raymond of Tripoli', role: 'templar', faith: 'christian' },
  adil:    { name: 'al-Adil, brother of the Sultan', role: 'scholar', faith: 'muslim' },
  saladin: { name: 'Sultan Salah al-Din', role: 'scholar', faith: 'muslim' },
  elder:   { name: 'The village elder', role: 'scholar', faith: 'jewish' },
  widow:   { name: 'Widow Agathe', role: 'woman', faith: 'christian' },
  imam:    { name: 'Shaykh Idris', role: 'scholar', faith: 'muslim' },
  castellan: { name: 'The castellan of Belmont', role: 'templar', faith: 'christian' },
  innkeep: { name: 'The innkeeper', role: 'merchant', faith: 'muslim' },
  monk:    { name: 'The abbot', role: 'scholar', faith: 'christian' },
};

const STORY = [
  { title: 'The Caravan Road', year: 'Spring 1177', pay: 40,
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

  { title: 'The Physician\'s Errand', year: 'Summer 1177', pay: 50,
    intro: 'A fever walks the lower city. It does not ask anyone what they believe.',
    steps: [
      { talk: 'miriam', at: [-28, 55], goal: 'Find Miriam the physician on Tanners Street', lines: [
        'Salim says you are hard to kill. I need someone like that for an afternoon.',
        'My father taught me that the root which breaks this fever grows by the springs at Ein Karem. I cannot leave forty sick people to dig it.'] },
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
    ] },

  { title: 'The Leper King', year: 'November 1177', pay: 70,
    intro: 'Saladin has crossed from Egypt with an army. King Baldwin is sixteen years old, and leprosy has already taken the feeling from his hands.',
    steps: [
      { talk: 'anselm', at: [-44, -2], goal: 'Meet Brother Anselm by the Holy Sepulchre', lines: [
        'I tend the king\'s hospital. Today I tend his letters too, since every rider is already gone.',
        'He means to ride out with a few hundred knights against many thousands. God help us, some of us think he will do it.',
        'The castellan of Belmont must send every man who can sit a horse. Take this to him.'] },
      { talk: 'castellan', at: [-372, -214], goal: 'Ride to Belmont Castle', lines: [
        'So the boy rides. Then we ride.',
        'But outlaws have smelled an empty garrison. If they take the hill behind us we will have no home to come back to. Hold the approach until my men are mustered.'] },
      { fight: [-366, -196], goal: 'Hold the approach to Belmont', waves: [['outlaw', 3], ['outlaw', 3], ['raider', 2], ['raider', 2]] },
      { talk: 'castellan', at: [-372, -214], goal: 'Report to the castellan', lines: [
        'Held. Good.',
        'News from the coast: the king has broken the Sultan at Montgisard. Nobody can explain it. The priests say a miracle, the sergeants say Saladin let his army scatter to forage.',
        'Carry this word back to the city.'] },
      { escort: 'pilgrims', route: [[-366, -190], [-340, -90], [-300, 8], [-245, 12], [-195, 12], [-150, 12]], goal: 'Lead the castle\'s servants safely to Jerusalem', ambush: { 2: ['raider', 3] } },
      { talk: 'king', at: [-70, 20], goal: 'The king waits below the Tower of David', lines: [
        'You held Belmont. I am told you did it for silver. I will not insult you by pretending otherwise.',
        'I will not live long. Everyone at my court is already deciding what to do when I am dead. If you can keep one road in this kingdom honest until then, you will have done more than they will.'],
        choose: { ask: '"A captured officer of the Sultan\'s army is in the tower. My barons want him hanged. What does a plain guard say?"', options: [
          ['"Ransom him. A live man can be bargained for."', 2, 'ransomed_officer', 'The king considers this a long while. "So my father would have said."'],
          ['"He is your prisoner. Do as you judge."', 0, 'silent_officer', '"A careful answer. You will do well at court."'],
          ['"Hang him where the army can hear of it."', -2, 'hanged_officer', '"They will hear of it," the king says. He does not sound pleased.']] } },
    ] },

  { title: 'The Night Road to Bethlehem', year: 'Winter 1180', pay: 60,
    intro: 'Three quiet years. A truce has been sworn, and the pilgrims have come back in their thousands.',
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

  { title: 'The Red Ascent', year: 'Spring 1181', pay: 70,
    intro: 'The road down to the Jordan drops through red rock, hot and empty. Pilgrims call it the ascent of blood.',
    steps: [
      { talk: 'salim', at: [92, -38], goal: 'Meet Salim outside Jehoshaphat Gate', lines: [
        'I have a double load: oil for Jericho, and a party who wish to bathe in the river. One fee for both. I am becoming generous in my old age.',
        'Over the hill, past Bethany, then down. If there is a throat on this road, it is at the Red Ascent.'] },
      { escort: 'caravan', route: [[100, -40], [124, -36], [174, -16], [240, 0], [310, 34], [350, 30]], goal: 'Cross the Mount of Olives to Bethany', ambush: { 3: ['outlaw', 3] } },
      { talk: 'innkeep', at: [338, 44], goal: 'Ask for news at Bethany', lines: [
        'Riders went down ahead of you this morning. Not traders. They carried no goods at all.'] },
      { fight: [418, -36], goal: 'Scout the Red Ascent and clear the ambush', waves: [['raider', 2], ['raider', 3], ['sergeant', 1]] },
      { escort: 'caravan', route: [[350, 30], [385, 0], [418, -40], [432, 20], [430, 60], [430, 98]], goal: 'Lead Salim down to Jericho', ambush: { 2: ['raider', 2] } },
      { take: 'jar', spots: [[455, 30], [462, 52], [458, 75]], goal: 'Fill water jars at the Jordan for the road home', say: 'River water, brown and cold' },
      { talk: 'salim', at: [428, 108], goal: 'Rest with Salim at Jericho', lines: [
        'My father told me that every side in this country is sure the other side began it.',
        'He also told me to count the camels before arguing. Come. The argument can wait.'] },
    ] },

  { title: 'The Raid on the Sea', year: 'Winter 1183', pay: 80,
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
        'Garin wants war. In peace he is a thief. In war he is a captain.'],
        choose: { ask: 'The families cannot stay here tonight. Where do you take them?', options: [
          ['To your own friends, whatever the neighbours say', 2, 'sheltered', 'Salim opens his storeroom. Anselm brings bread. Nobody asks who is paying.'],
          ['To the watch, to be held for their safety', 0, 'watched', 'A cell is safer than a lane, though not by much.'],
          ['Out of the city. This is not your quarrel', -2, 'expelled', 'They leave at dusk with what they can carry. You do not watch them go.']] } },
      { escort: 'pilgrims', route: [[10, -112], [-14, -112], [-14, -60], [-14, -10], [-14, 40], [-28, 52]], goal: 'Walk the families across the city', ambush: { 2: ['outlaw', 3], 4: ['raider', 3] } },
    ] },

  { title: 'The Hungry Year', year: 'Autumn 1185', pay: 90,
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
        'All of it. I had wagered on half.'],
        choose: { ask: '"The crown can store this grain for the garrison, or it can go to the quarters today. You brought it. Speak."', options: [
          ['"Give it to the hungry, every quarter alike."', 2, 'shared_grain', 'For a week strangers press bread on you and refuse to be paid.'],
          ['"Half to the people, half to the walls."', 1, 'split_grain', '"A soldier and a mother would both grumble. It is probably right."'],
          ['"Store it. A city that cannot hold is no city."', -1, 'stored_grain', 'The granary doors are barred. The queues outside them lengthen.']] } },
    ] },

  { title: 'The Broken Truce', year: 'Winter 1187', pay: 100,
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
        'Your caravan master tells an ugly story.'],
        choose: { ask: '"If I repeat it at court, a great lord is shamed and will hate you for it. Will you swear to what you saw?"', options: [
          ['Swear to it, whatever it costs', 2, 'testified', '"Then it will be said aloud at least once."'],
          ['Say you saw outlaws and nothing more', -1, 'silent_truce', 'Salim turns his face to the wall.']] } },
    ] },

  { title: 'Between Two Camps', year: 'Spring 1187', pay: 100,
    intro: 'The Sultan has sworn to take Reynald\'s life with his own hand, and is gathering the largest army anyone can remember.',
    steps: [
      { talk: 'anselm', at: [-44, -2], goal: 'Brother Anselm has a dangerous letter', lines: [
        'Balian wishes the Sultan to know that not every man here approved. It may buy mercy for someone, some day.',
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
        choose: { ask: '"Your city\'s walls: are they as strong as they look? You would know."', options: [
          ['"I carry letters, not secrets."', 2, 'kept_faith', 'al-Adil laughs and refills your cup. "Good. A man who sells his own city would sell mine."'],
          ['Tell him the north wall is weak, and ask a price', -2, 'sold_secret', 'He pays. He does not offer you a second cup.']] } },
    ] },

  { title: 'The Horns of Hattin', year: '4 July 1187', pay: 120,
    intro: 'King Guy has marched the whole strength of the kingdom across dry hills in high summer to relieve Tiberias. There is no water between here and there.',
    steps: [
      { talk: 'anselm', at: [-44, -376], goal: 'Meet Anselm at the northern inn with the water train', lines: [
        'The army marched past yesterday. Already they are dying of thirst.',
        'Every skin of water you can get to them is a life. Never mind whose side of the argument they were on.'] },
      { take: 'jar', spots: [[-30, -398], [-56, -392], [-14, -372], [-62, -372], [-42, -406]], goal: 'Load the water', say: 'A full jar, heavy as a child' },
      { escort: 'cart', route: [[-20, -385], [30, -387], [100, -390], [180, -385], [250, -382], [300, -388]], goal: 'Drive the water toward the army', ambush: { 2: ['raider', 4], 4: ['sergeant', 3] } },
      { fight: [345, -385], goal: 'Break through the burning grass to Anselm', waves: [['sergeant', 3], ['sergeant', 3], ['captain', 1], ['sergeant', 4]] },
      { talk: 'anselm', at: [352, -398], goal: 'Find Anselm on the slope', lines: [
        'It is over. The king is taken. The Cross is taken. The lords who wanted this war are in chains, and the men who did not are dead beside them.',
        'Lord Reynald will not see evening; the Sultan has kept that oath. Go. There is nothing left to guard here. Jerusalem has no army at all.'],
        choose: { ask: 'A soldier of the Sultan lies wounded among your own, asking for water. You have one skin left.', options: [
          ['Give it to him', 2, 'water_enemy', 'He drinks, and says a blessing in words you may or may not share.'],
          ['Keep it for your own people', 0, 'water_kept', 'Anselm says nothing. He takes the skin and gives half of it to the man anyway.']] } },
      { go: [-40, -380], goal: 'Get Anselm back to the inn', say: 'Riders everywhere. The road south is still open, for now.' },
    ] },

  { title: 'The Road of the Fleeing', year: 'August 1187', pay: 120,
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

  { title: 'The Siege', year: 'September 1187', pay: 150,
    intro: 'The Sultan\'s banners stand on the Mount of Olives. Balian, who came only to fetch his family, has stayed to command a city with two knights in it.',
    steps: [
      { talk: 'balian', at: [-70, 20], goal: 'Balian summons you to the Tower of David', lines: [
        'I have knighted every boy over sixteen who can stand up straight. It has not made them soldiers.',
        'The attacks begin at the north wall. Hold St Stephen\'s Gate with whoever will stand with you.'] },
      { fight: [-14, -172], goal: 'Hold St Stephen\'s Gate', waves: [['sergeant', 3], ['sergeant', 4], ['raider', 4], ['captain', 1], ['sergeant', 4]] },
      { go: [66, -42], goal: 'Run to Jehoshaphat Gate', say: 'The gate bar is off. Someone has opened it from inside.' },
      { fight: [60, -42], goal: 'Stop Garin\'s looters', waves: [['outlaw', 4], ['raider', 4], ['captain', 1]] },
      { fight: [-34, 2], goal: 'Garin has gone for the treasuries', waves: [['raider', 3], ['champion', 1]], boss: 'Garin of Ash' },
      { talk: 'balian', at: [-14, -112], goal: 'Balian is at the north wall', lines: [
        'So the burnt tree is cut down. It does not move the army outside.',
        'The wall is mined. In two days, perhaps three, it falls. I can go out and ask for terms, or we can make him pay for every street.'],
        choose: { ask: '"You have walked among all these people longer than I have. What would you have me do?"', options: [
          ['"Seek terms. They would rather live."', 0, 'terms', '"Then pray he remembers your manners. I certainly have none left."'],
          ['"Hold the walls to the last."', 0, 'fight_on', '"God forgive us both," says Balian, and sends for more stones.']] } },
    ] },

  { title: 'The Gates', year: 'October 1187', pay: 250,
    intro: 'Whatever was decided on the wall must now be lived through.',
    // the last chapter depends on the choice made at the end of the siege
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
    } },
];
