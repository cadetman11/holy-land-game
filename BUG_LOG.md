# Bug log — overnight playtest

Test setup: the game was served at `http://127.0.0.1:8795/index.html` and played in headless Chrome through a small script driver.
The driver clicks real buttons, sends real key events and fills real dialogs. Long walks were shortened by moving the player near a marker, so travel time and feel were not judged by hand.
Audio decoding was checked directly; speakers were not listened to.

## Pass 1 — First minute, HUD, trade, tutorial

**Played:** Start screen → character creator (origin, faith, respectful note) → welcome → "Take my first job" → move, look, talk, buy, sell at the Jerusalem market → HUD, Esc menu, How to play, field guide.

**Fixed:**
- First job was a 940 m delivery. It is now the Jerusalem market, 140 m away (36 silver, 2 minutes).
- The first trade step could not start: the player had no mount and little silver. New players now get a free pack camel, 90 silver, and H to call the camel.
- "Take my first job" skipped the move step; it now starts at step 0 and the market steps stay active while talking to the trader.
- HUD: health and stamina bars had collapsed to zero width; they now have a fixed flexible size. Radar, dock and weapon panel are hidden unless needed.
- Market dialog slid in off-centre; centring now uses `translate`.
- Festival event banner covered the goal line and showed during the tutorial; it now waits for the tutorial (or near festival town) and sits lower.
- Esc now opens the menu when nothing else is open; J opens jobs outside duels.

**Open:** sound credits, bug log, field-guide wording.

## Pass 2 — Jobs, money, cosmetics, menus

**Played:** Esc menu, Jobs board, accepting and finishing a race, a desert delivery, a reckless escort ambush; buying a mount in the shop; wardrobe tabs, preview, turn, compare, equip, outfits, Esc close.

**Fixed:**
- Job pay showed `NaN` and corrupted the purse. Fixed offer pay maths and added guards to `Quests.earn`.
- Desert deliveries could be 9 km away. Destinations are now kept to a 450–2400 m band, with pay from that distance.
- Quick jobs picked far towns; they now use the nearest towns (a few minutes by camel).
- Two copies of `draw()` in `jobs.js`; one was hidden. Split into world draw and UI draw.
- Missing `}` in the injected jobs CSS.
- Wardrobe crashed when the local `box()` helper hid the geometry `box()`. Renamed the UI helper.
- Wardrobe preview camera hid the character; fixed the view offset so the character sits left of the panel.
- HUD stayed visible behind the creator and the wardrobe; hidden while open.
- Field guide and combat lesson still said "J slashes"; corrected to click in a duel, J for jobs.
- Wardrobe category tabs were cut off on the right; they now wrap to two rows.
- Locked-but-free starter-line items showed "0 silver"; now "Free".

**Open:** festival, social, friends, shared camp and save/reload not tested yet.

## Pass 3 — Festival, social, friends, save

**Played:** Festival panel and four games (camel race, treasure hunt, haggling, sword contest start), shared camp mark and panel, weekly and wealth boards, chat (Enter, send, tabs, Esc), emotes 5/6/7, Esc menu → Friends panel (code, copy, self-join guard), HUD, page reload.

**Fixed:**
- Festival panel opened empty: a second `draw()` (world draw) hid the panel draw. Renamed to `drawPanel`.
- Festival `TOWN()` fallback for Jerusalem used the wrong place; it now uses the Jerusalem market spot.
- Camel race did not mount the player when the starter camel was left far away. The race now brings the mount beside you (or lends one) and mounts it.
- Wardrobe camera and HUD verified again.
- Save/reload: silver, owned items and tutorial skip survive. (Slow boot after reload was the test driver's headless timing, not a game bug.)

**Open:** real two-device friend join, party and co-op pay split cannot be run in one browser here.

## Pass 4 — Timed events, lessons, guide, travel

**Played:** Time-shifted rare goods auction (bid won and added to collection), great caravan guard event (banner, four raiders spawned), sword contest start and Escape, optional lessons start and skip, field guide tabs, travel to Lydda (recorded in visited towns).

**Fixed:**
- No new bugs in timed events or lessons. Retested race auto-mount after the last edit (see Pass 5).

**Open:** auction bid worked with 90 silver (85 silver vase, 5 left); other lots need more silver as designed.

## Pass 5 — Final regression (stop pass)

**Played:** Fresh start → creator → enter → Jobs (J), Wardrobe (B, open and Esc), Menu (Esc), HUD, six sound files fetched and decoded, plus a focused return to every recent fix: wardrobe tabs, festival panel, race start/auto-mount/finish, reload persistence.

**Result:** No new small bugs found. All JS files pass a syntax build; no page errors in the final run.

## Pass 6 — Real keys and mouse: the first minute by hand

**Played:** Fresh start with real mouse clicks and real key presses (W, Shift+W, mouse drag, X auto-walk, F, Escape, market Buy/Sell buttons). Ran the start screen → creator → welcome → first job → walk → market → buy → sell → tutorial finish.

**Fixed:**
- Jerusalem market sat on the same spot as the Road Bandit, so walking to the first job started a forced duel and blocked the F prompt. Moved the Jerusalem market scales to a clear spot on David Street at (-64, 12.5), 20 m before the bandit, and kept the starter job at 120 m.
- Auto-walk stopped 9 m from the scales and the first job ended 19 m away, leaving no F prompt. The starter parcel now completes within 4.2 m of the scales, so auto-walk, the gold marker, the F prompt and the parcel payout line up.
- Market trade was blocked on the tutorial trip because the free camel stayed at the start gate. Walking near a market with your mount more than 30 m behind now calls it automatically.
- Pressing Escape with a dialog open closed it and opened the main menu in the same press. Closing a dialog now stops that key press.
- Opening any dialog (even the menu) counted as "talk to the market" in the tutorial. Only the market counter counts now.
- Tutorial buy/sell steps showed the F key while the real buttons are Buy and Sell; hints now say Click and match the market wording.
- Added a blank favicon to stop a 404 error on every load.

**Open:** Pass 7 next (mount, travel, jobs board, race gates).

## Pass 7 — Mount, map, jobs board and a real race

**Played:** Real keys and mouse: H to mount and dismount the camel, Shift+W to gallop, J for the jobs board, Drop this job, accept the Race to Ramla on Safe, M map open and close, X auto-walk through the race gates to the finish.

**Fixed:**
- Race jobs ended after 47 s near gate 1: the finish check used 26 m while a gate only counted inside 20 m, so passing 20–26 m from gate 1 paid the whole race. A race now ends only at the finish line after all three gates. Tested: 23 m from gate 1 does not finish; gates go 1, 2, 3, then the finish pays 93 silver.
- X auto-walk went to the town centre and missed the race gates. The job waypoint now follows the next gate and then the finish, so X brings you gate by gate (press X again at each stop).
- Job board payout and time after dropping the starter job are clear and enabled; verified all 4 cards and risk buttons.

**Open:** Pass 8 next (combat, shops, wardrobe by hand).

## Pass 8 — Combat and the wardrobe by hand

**Played:** Real mouse clicks and keys: walked into the Road Bandit duel, clicked to slash until he fell, checked the duel HUD and reward. Then B wardrobe, Headwear tab, picked a free item, Compare view, Take, locked item, saved an outfit, closed with B and Esc.

**Fixed:**
- Compare view put the two looks in a line along the camera, so the new look hid behind the current one. They now stand side by side along the screen, with the Now and item labels over the right figures.
- The item name and category ran together in the detail card (“Damascus turbanHeadwear”). The name and line now sit on separate lines.
- B opened the wardrobe but did not close it. B now toggles it, like Esc.

**Checked:** Road Bandit duel starts, dock and weapon panel show, clicks slash, foe HP drops 70 → 0, +20 silver, no player damage. Wardrobe blocks W while open, free item Take equips it, locked items show the unlock text and a disabled button, outfit save works.

**Open:** Pass 9 next (shops, houses, travel and the map).

## Pass 9 — Shops, houses, map and travel

**Played:** Real keys and mouse: bought the Golden-maned stallion from Shimon (520 silver), mounted with H and galloped; opened the map with M, clicked a waypoint, closed it and pressed X to walk there; bought the Cottage off David Street for 200 silver, went inside and opened the furnish menu.

**Checked:** Dealer stock and prices, purse after purchase, new mount worn and gallop speed (26 m in 1.2 s), map click adds a waypoint, X walks to it, house door prompt, buy, Go inside and furniture list.

**Fixed:** No new bugs in this pass. The hidden outside prompt keeps its old text while inside the house, but it is not shown; left as is.

**Open:** Pass 10 next (boats, weapons, food, festival herald).

## Pass 10 — Boat, bow and food

**Played:** Real keys and mouse: boarded the skiff at Jaffa, sailed with W, went ashore with F; bought the Horn bow from Karim, switched with Z, held the mouse to draw and loosed an arrow; bought bread from Maryam and ate it with R.

**Fixed:**
- Boarding a boat removed the current job waypoint and said “You have reached Job: Jerusalem market” from 1.8 km away. The sailing arrival check treated a two-point route as if its start was the destination. It now needs a real route end, so the waypoint stays and the sailing instructions show.

**Checked:** Boat board, sail, ashore; bow shows 30 arrows, draw reaches full, release spends one arrow and puts one in flight; bread heals 25 HP and is used up.

**Open:** Pass 11 next (festival herald and games by hand).

## Pass 11 — Festival by hand

**Played:** Real keys and mouse at the Baghdad festival: talked to the herald with F, read the four game cards and the live event card, played the treasure hunt (walked to the glow, F to dig), played the haggling game with three offers, started the sword contest.

**Fixed:**
- Escape during a festival game cleared the game but also opened the main menu, which paused the fight and left duel mode on. Escape now only cancels the game; the menu stays closed and duel mode clears.

**Checked:** Herald panel and all game buttons; treasure +55 silver, title and Jewel of the Festival blade; haggling +60 silver, title and gold dye; sword contest starts with one foe and the duel HUD.

**Open:** Pass 12 next (timed events, social, friends, save).

## Pass 12 — Timed events, friends, chat and camp

**Played:** Real clicks and keys: read the live event banner and opened the festival panel from it; joined the rare goods auction and bid 85 silver for Chinese porcelain; guarded the great caravan and met four raiders; opened Friends with O, copied the friend code, tried a bad join code; sent two chat lines with the Send button and with Enter; opened the weekly boards from the menu; marked a camp, rested by the fire; reloaded the page and checked the save.

**Fixed:**
- Enter in the chat box opened the chat again instead of sending the line. The global Enter shortcut now stays out of the way while chat is open.

**Checked:** Auction and caravan banners and F spots; porcelain in the rare collection; friend code and Copy; chat All tab and local echo; boards show richest players, fastest route and your purse; camp rest; reload keeps silver, titles and owned clothes.

**Note:** The banner said Jerusalem while the site was Baghdad only because the test moved the computer clock; the site and banner agree in normal play.

**Open:** Pass 13 next (lessons and creator).

## Pass 13 — Lessons and creator

**Played:** Opened all five lessons from Menu, then Lessons, started each one and left it with Escape. Made a new character: picked Baghdad, Jewish, Iraqi heritage, read the origin note, named him Yusuf and entered the world.

**Fixed:**
- Escape during a lesson left the lesson card on screen and opened the menu behind it. Escape now skips the lesson and leaves the menu closed.

**Checked:** All five lesson cards start with the right first step; creator origin, faith, heritage, body and clothes chips update the preview and note; entering the world keeps the chosen look and starts with 90 silver and 14 owned clothes.

**Open:** Pass 14 next (combat death and house furniture).

## Pass 14 — House, furniture and death

**Played:** Bought the cottage off David Street for 200 silver, went inside, furnished it with a low table, turned the table with F, left the house and reloaded. Then let the Road Bandit drop the player to 0 HP, read the death screen and clicked Fight again.

**Checked:** Doorstep buy and Go inside; P furnishing menu; buying a table deducts 40 silver and places it in the room; F on the table offers Turn it and Put it away; the turned table and the 150 silver remain after reload; death shows “You have fallen” with Fight again, and that button respawns the player at the city gate with full HP and running again.

**Note:** The cottage menu buttons live in `#talkButtons`, not `#talkBody`; the first test looked in the wrong place.

**Open:** Pass 15 next (festival death, jobs, stables and chest).

## Pass 15 — Stables, chest, sleep and festival death

**Played:** Bought the golden-maned stallion from Shimon for 520, mounted with H, stabled it at the cottage, rode it back out; bought a horn bow from Karim, stored it in the house chest and took it back; slept in the bed; died in the festival sword contest and clicked Fight again.

**Fixed:**
- “Ride out the …” at the house closed the doorstep window, so you had to press F again before you could go inside or see the yard. The doorstep menu now reopens after the mount is saddled.

**Checked:** Stallion buy, H mount, stable and ride out; cottage buy and Go inside; chest Store Horn bow and Take Horn bow; bed heals and sets the home; festival death clears the contest, shows the death screen and Fight again respawns with full HP.

**Open:** Pass 16 next (jobs: escort, cargo, desert delivery, drop, timer fail).

## Pass 16 — Escort, cargo and desert delivery

**Played:** Finished the starter parcel, then took three Safe jobs from the board with real clicks: escorted a merchant to Lydda, ran cargo to Hebron and made a desert delivery to Petra. Walked each one into its destination and read the pay.

**Checked:** Starter parcel pays 36; escort pays 79 with a merchant and camel follower; cargo pays 84 with the loaded camel; desert delivery pays 193 and pays on reaching Petra, 1.9 km away; the job clears and the silver lands in the purse each time.

**Note:** The test fast-travels to the destination; real road walking with the follower is already covered by the Race and starter passes. The board buttons sit inside a scrolling window, so the test scrolls before clicking.

**Open:** Pass 17 next (job timer fail and Bold ambush).

## Pass 17 — Bold ambush and job timeout

**Played:** Took a Bold cargo job to Hebron (pay 139, 287 s limit) and walked it far enough to trigger the ambush: one Road Bandit appeared 11.7 m ahead and duel mode started. Then let a later Safe cargo job run out of time.

**Checked:** Bold pays more and has one ambush; the bandit spawns with 60 HP and engaged; when the clock runs out the job clears with “Job failed: out of time” and no pay. J does not open the board during a fight, so the test could not abandon the job mid-duel; abandon was already checked on the board in Pass 7.

**Open:** Pass 18 next (weapons, armour, blocking and parry).

## Pass 18 — Gear, block, parry and a real fight

**Played:** Bought a Mail shirt (80), a Braced shield (45) at Vartan and a Curved sabre (110) at Karim. Fought the Road Bandit in the open: held K as the blow landed, then made real mouse clicks until he fell.

**Checked:** All three pieces are worn at once and the purse drops by 235; blocking at the right moment gives “Parry!” and staggers the bandit with no HP loss; sixteen real clicks drop the 70 HP bandit, pay +20 silver and end duel mode.

**Note:** The first purchase test passed a regex where the page expected a string and failed to run; rerun with a plain name passed.

**Open:** Pass 19 next (map, guide and menus).

## Pass 19 — Map, guide, how-to, journal and menu

**Played:** Opened the great map with M and clicked it to set a waypoint, closed it, marked the current spot with C, opened the field guide with /, searched for “festival”, opened How to play and the story journal with Y, and opened the main menu with Escape.

**Checked:** Map click adds a waypoint, C adds “your mark”, the guide has 13 tabs and the search finds the festival entry, Escape closes the guide and journal without opening the menu, How to play lists its four groups, journal shows “The Bell and the Wall”, and the menu lists all nine entries including Field guide.

**Open:** Pass 20 next (wardrobe collection, buying, compare and outfits).

## Pass 20 — Wardrobe buying and outfits

**Played:** Opened the wardrobe with B, went to Headwear, picked the Jerusalem gold turban (90), bought and equipped it, saved Outfit 1, changed to a bare head, then wore Outfit 1 again.

**Checked:** The purse drops from 590 to 500 (the 90 is taken), the turban shows “Worn now” and hangs on the character; Save 1 stores the whole look; switching to Bare head changes the look; Wear 1 puts the turban back; B closes the wardrobe.

**Open:** Pass 21 next (sound, rays, camera and settings).

## Pass 21 — Sound, ray tracing and camera settings

**Played:** Opened the menu and clicked Sound off and on, clicked Ray tracing, and dragged the camera speed slider to 1.6.

**Fixed:**
- The menu showed a Ray tracing button that did nothing in the browser build, where ray tracing is not available. The button is now hidden unless ray tracing is available; the HD build keeps it.

**Checked:** Sound toggles to “Sound: off”, saves to `holy-land-audio`, and turns back on; camera speed saves 1.6 and applies; the dead Ray tracing button is gone from the browser menu.

**Open:** Pass 22 next (market buy and sell).

## Pass 22 — Market buy, sell and capacity

**Played:** Opened the Jerusalem market with F, chose 5, bought 5 pottery and sold them; chose 10, filled the camel with 10 pottery, then chose All and sold all 10.

**Checked:** Buying 5 pottery costs 35 (126 → 91) and selling them brings 30 (→ 121); buying 10 fills the camel to 10 of 10 and disables other Buy buttons; Sell all (10) empties the camel and brings 60 (→ 116). The amount buttons 1, 5, 10 and All switch the Buy and Sell labels.

**Open:** Pass 23 next (reload and Continue, Change character).

## Pass 23 — Reload, Continue and Change character

**Played:** Earned 30 silver, saved, reloaded and waited for the loading screen to finish. Clicked Enter the World, walked forward with W. Reloaded again, clicked Change, picked Muslim, typed Sami and entered the world.

**Checked:** The start screen shows Enter the World and Change; Continue keeps 120 silver and the same start spot; W moves the player; Change opens the creator with the current look; the new name and faith save and the game starts with the 120 silver still there.

**Note:** The first reload test read the page at 12 s, before the last scripts had loaded; waiting for the loading screen removes that false alarm.

**Open:** Pass 24 next (festival camel race and sword contest win).

## Pass 24 — Festival camel race and sword contest win

**Played:** Started the camel race at the Baghdad herald: the festival camel was saddled, W started the clock, then rode through all five gates and back to the start. Then played the sword contest to the end: three fighters, each beaten with real clicks, healing 35 HP between rounds.

**Checked:** Race counts five gates in order, starts timing on movement and wins with +90 silver, the Camel Race Champion title and festival camel paint; the race ends only at the start. Sword contest runs all three rounds, the final win pays +90, gives the Festival Champion title and unlocks the festival clothes; game state clears and duel mode ends.

**Open:** Pass 25 next (caravan guard event to the end, story).

## Pass 25 — Caravan guard event to the end

**Played:** Moved the clock to a caravan event, took the guard post with F, then killed all four raiders with real clicks.

**Checked:** Four raiders spawn around the caravan, each kill lowers the guard count, the last one pays +95 silver and gives the Caravan Guardian title; the guard state clears and the event ends cleanly.

**Open:** Pass 26 next (story opening).

## Pass 26 — Story opening

**Played:** Walked to the S marker and pressed F to begin The Bell and the Wall; clicked Continue, walked to Brother Anselm and pressed F; clicked through his three pages of talk, then read the new goal.

**Checked:** The chapter card opens with Continue, Brother Anselm appears at the Holy Sepulchre with an F prompt, his dialogue pages advance to Farewell, the story starts on the character's faith, the goal moves from “Speak with Brother Anselm” to “Drive the robbers from the road” and the marker moves to the Jaffa road; Y shows the journal with Set it aside, Start over and Close.

**Open:** Pass 27 next (story first fight or side systems).

## Pass 27 — Shipyard, Felucca and sailing

**Played:** Visited the Jaffa shipyard, bought a Felucca for 220 silver, closed the yard, went to the quay and boarded with F, raised the sail with W, then went ashore with F.

**Checked:** The yard lists all ships with silver-gated Buy buttons and part exchange; the Felucca replaces the skiff, leaves 170 silver, and shows a 12-load hold and 110 trade-in; boarding works, W raises speed to 4.56, F lands at Jaffa and clears the ship state. The job waypoint stays on the map while aboard.

**Open:** Pass 28 next (death at home, selling a house).

## Pass 28 — Death at home and selling a house

**Played:** Bought the cottage, slept in its bed, left, fell in a fight, clicked Fight again. Then went back to the cottage door and sold the house.

**Checked:** Sleeping sets the cottage as home; after death, Fight again respawns 1.3 m from the cottage door with full HP, not at the city gate. Selling the house asks “Yes, sell it”, pays 140 silver (70% of 200) and clears the house list.

**Open:** Pass 29 next (wardrobe status, titles, rare goods).

## Pass 29 — Show off tab and rare goods

**Played:** Opened Show off with porcelain in the collection, Baltic amber and Arabian musk not owned, and two festival titles earned.

**Fixed:**
- Rare goods you did not own showed “Free” and looked unlocked, but had no button. Unowned rare goods now show as locked with “Win it at the festival auction”; owned ones still show Owned and In your collection.

**Checked:** Guard and fine-house items show their silver price or requirement; Porcelain shows Owned and the collection note; Amber and Musk show the locked auction text; title data is saved on festival wins and shown on the boards and camp.

**Open:** Pass 30 next (greetings, emotes and townsfolk talk).

## Pass 30 — Emotes and chat tabs

**Played:** Pressed 5, 6 and 7 in the world; opened chat with Enter and switched to the Nearby tab.

**Checked:** 5, 6 and 7 play wave, cheer and point with “Caravan Guard waves”, “cheers!” and “points the way”; the NearBy tab selects, shows the empty note, and keeps the chat input ready. Solo greetings 1 to 4 only send to a party, so they wait for a two-browser test.

**Open:** Pass 31 next (market day and the town crier).

## Pass 31 — Story fight waves

**Played:** After Brother Anselm's talk, walked to the fight marker on the Jaffa road and beat the robbers with real clicks. The market-day crier was not live at this hour, so the story fight was tested instead.

**Checked:** The fight starts two waves: two Outlaws, then three after a short pause; the goal shows “wave 1 of 2” and “wave 2 of 2”; clearing both advances to “Gather what the robbers dropped (0 of 3)” and moves the marker to the first sack.

**Open:** Pass 32 next (sacks, Widow Agathe and the pilgrim escort).

## Pass 32 — Story chapter 1 to the end

**Played:** Picked up the three robber sacks, talked to Widow Agathe, read her three pages, chose “Refuse the ring and see them home”, then stayed with the pilgrims along the road to David Street.

**Checked:** Each sack pickup updates “(1 of 3), (2 of 3)” and moves the marker; Widow Agathe offers the three ring choices; refusing sets the `refused_ring` flag; the escort marker walks the pilgrims west; reaching David Street completes chapter 1, pays +40 silver and opens the next chapter, The Leper King, at the Holy Sepulchre.

**Open:** Pass 33 next (name and title on boards, chat and camp).

## Pass 33 — Market day and the town crier

**Played:** Walked into the market-day town (Bilbeis), found the crier with the F prompt, heard the call, then opened the town market.

**Checked:** The market-day stalls appear when you come near the town; the crier says “It is market day at Bilbeis!” and explains the fifth-more price; the market shows the gold “Market day!” note. The town for market day changes every 8 minutes.

**Open:** Pass 34 next (pirate ship boarding and deck fight).

## Pass 34 — Pirates of the Great Sea

**Played:** Boarded the boat at Jaffa, called a pirate sail with the hail, brought the ships side by side, pressed F to leap aboard and fought the three pirates on the deck with real clicks.

**Checked:** The pirate ship and three crew spawn; the F prompt “board the pirate ship” appears within 17 m; lashing puts three pirates on deck (54 HP each) and takes you off the helm; beating all three waits two seconds, clears the boarding, returns you to your boat, sinks the pirate ship and pays +70 silver (90 → 160).

**Open:** Pass 35 next (friend join and party in a second browser).

## Pass 35 — Friend join and party in two browsers

**Played:** Two separate headless Chrome windows, each with its own save: the host opened Friends, the guest entered the host's friend code with the name GuestB and pressed “Join world”, then both talked in party chat, the host sent stats, and the guest left the party.

**Checked:** Join by friend code works both ways; host becomes leader and guest becomes guest; the guest gets the host's errand in the party panel; party chat works from host to guest and guest to host; the guest can leave through “Leave the party”, and both return to solo; no console errors remain. Guest movement showing on the host was seen in the first two-window run.

**Fixed:**
- `net.js`: `fromLeader(msg)` used `id` without receiving it, so every chat or stat message from the host threw `ReferenceError: id is not defined` in the guest window. It now receives `id` from the caller.
- `net.js`: host stats were stored on the host's player entry, which the guest's `Net.stats()` skipped, so the guest saw an empty stats list. Host stats are now also stored in `hostStats`.

**Open:** Pass 36 next (co-op enemies, shared job and pay split in two windows).

## Pass 36 — Co-op enemies, shared job and pay split

**Played:** Host and guest in two headless Chrome windows. The host spawned a Road Bandit between them and set it to 8 HP; the guest saw it as a puppet, stood beside a puppet and attacked with real mouse clicks. The host then took the starter parcel job (given by the welcome skip) and walked to the Jerusalem market while the guest watched.

**Checked:** The guest sees the host's Road Bandit as party puppets with names, HP and positions; the guest's swings lower the puppet's HP (70 → 57) and send the hit to the host; when the test bandit falls, both windows gain +30 silver; the guest sees the host's job title and the same goal text in the HUD; when the host finishes the 36-silver parcel job, both receive +18 silver (120 → 138), the guest gets “+18 silver, your share”, the guest's goal line clears, and the host's “Job done” line appears in the guest window.

**Open:** Pass 37 next (camp storage and shared camp actions in two windows).

## Pass 37 — Shared camp chest in two windows

**Played:** Host and guest joined, went to the shared camp and opened it with F. The host bought two pottery at the Jerusalem market, opened the camp and stored one. The guest opened the camp and took one from the chest.

**Checked:** Buying pottery takes 14 silver and adds two to the host's packs; “Store 1” moves one pottery from the host's packs to the camp chest and the party sees the new chest count; the guest's camp panel shows “Pottery × 1” with “Take 1”; the guest takes it into their own packs and the host's chest becomes empty on both screens.

**Open:** Pass 38 next (house visiting and friendly duel in two windows).

## Pass 38 — House visit in two windows

**Played:** Host and guest joined. Host took test silver, walked to the Cottage off David Street, pressed F, bought it for 200 with real clicks, went inside, and bought a Low table with P while the guest was visiting.

**Checked:** The buy menu takes 200 silver (390 → 190) and reopens with “Go inside”, “Stable your riding camel” and “Sell for 140”; the host enters room `david`; the guest gets the “is at home. Visit?” prompt and enters with Enter; the host's new Low table (40 silver) appears in the shared house data; the guest stays in the room when the host furnishes it; when the host leaves, the guest is moved out of the house too.

**Open:** Pass 39 next (friendly duel in two windows).

## Pass 39 — Friendly duel in two windows

**Played:** Host and guest stood two metres apart. Guest pressed G to challenge, host pressed G to accept. Guest moved next to the host and swung with a real mouse click; then pressed G to end the duel.

**Checked:** Both windows show the G challenge prompt; guest's G sends “You challenge Caravan Guard” and host gets “G: accept the duel with Caravan Guard”; host's G starts the duel in both windows with the foe name and “Duel with Caravan Guard”; the guest's real click lands for 16 damage on the host (100 → 84); ending with G clears the duel in both windows and restores the host to 100 HP. A later G press from the host starts a new challenge, which is normal.

**Open:** Pass 40 next (single-window status items: banner, paint, saddle, guards).

## Pass 40 — Status items: hired guard, banner, paint, saddle

**Played:** With test silver in one window, opened the wardrobe with B, bought and equipped Caravan guard (160), Royal purple banner (200), Saffron caravan paint (60) and Crimson saddle cloth (50), walked 12 m, then reloaded and entered the world again.

**Checked:** Each buy takes the right silver (700 → 630 → 430 → 370 → 320) and marks the item owned or “Worn now”; the hired guard appears beside the player and follows 10 m behind after a 12 m walk; the look now carries the royal banner colours, saffron paint and crimson saddle; after a reload the owned items, equips, silver and hired guard all come back.

**Open:** Pass 41 next (story chapter 2: The Leper King).

## Pass 41 — Story chapter 2: The Leper King

**Played:** Used a test character set to chapter 2 and played all six steps: Brother Anselm's letter, the castellan at Belmont, the three-wave fight, the castellan's report, the pilgrim escort from Belmont to Jerusalem, and King Baldwin's question.

**Checked:** Chapter card and goal text show correctly; the fight runs three waves (three Outlaws, three Outlaws, two Raiders) and shows “wave 1 of 3” to “wave 3 of 3”; the escort walks the road, the ambush at the third marker spawns three Raiders and shows “(ambush!)”, and the escort continues after they fall; King Baldwin's three answers work, choosing ransom sets `ransomed_officer`, adds 2 peace and gives his reply; the chapter pays +70 silver (90 → 160) and opens chapter 3, The Fever, at Tanners Street. The starter job timed out during the long story test, which is normal.

**Open:** Pass 42 next (story chapter 3: The Fever).

## Pass 42 — Story chapter 3, first half: The Fever

**Played:** Set a test character to chapter 3 and played from Miriam on Tanners Street to Ein Karem: talked to Miriam, took the western road, fought three waves of raiders, talked to the village elder and gathered five fever roots.

**Checked:** Chapter card and goal text show; the road trigger at Ein Karem fires; the fight runs three waves (two Outlaws, three Outlaws, one Raider) and ends cleanly; the elder opens the herb step; each root pickup updates “(1 of 5)” to “(5 of 5)” and moves the marker; after the fifth root the chapter moves on to a new step, “Miriam has a new worry”.

**Open:** Pass 43 next (story chapter 3 extras: ask, fight, jars, race, cart escort).

## Pass 43 — Story chapter 3 extras: ask, race, escort and choice

**Played:** Started at “Miriam has a new worry” and played the extra shared steps: questioned the three sick households with F, fought the water sellers, drew four jar samples at the cistern, ran the seven-point race to the desert monastery, talked with the abbot, escorted the water cart back to Jerusalem, and answered Miriam's choice.

**Checked:** The ask step shows “F: question …” for each neighbour, each page prints their line and the goal counts 1 of 3 to 3 of 3; the fight runs three waves (three Outlaws, two Outlaws, one Sergeant); each sample updates “(1 of 4)” to “(4 of 4)”; the race starts at the first marker with “Ride!” and 113 seconds, each marker updates the gate count from 1 of 7 to 7 of 7, and the last gate gives the abbot message; the abbot talk opens the cart escort; the escort marker walks the route back west into the city; Miriam's two choices work, “Stand beside Miriam” sets `fair_healer`, adds 2 peace, gives her reply, pays +50 silver (90 → 140) and opens The Baker's Yard.

**Open:** Pass 44 next (story chapter 4: The Baker's Yard).

## Pass 44 — Story chapter 4: The Baker's Yard

**Played:** Set a test character to chapter 4 and played all six steps: Widow Agathe's plea, the two-wave fight to stop Karim's captors, Karim's account, the three neighbours' questions, Odo the baker's choice, and the report back to Agathe.

**Checked:** The chapter card opens; the fight runs two waves (two Outlaws, three Outlaws); Karim's talk opens the ask step; the three questions show “F: question …”, print each neighbour's line, and count 1 of 3 to 3 of 3; Odo's three choices show, “Make Odo tell the truth in the street” sets `truth_told`, adds 2 peace, gives his reply, and unlocks the last talk; Agathe's last talk completes the chapter, pays +60 silver (90 → 150) and opens The Hospital at Night.

**Open:** Pass 45 next (story chapter 5: The Hospital at Night).

## Pass 45 — Story chapter 5: The Hospital at Night

**Played:** Set a test character to chapter 5 and played all six steps: Anselm's talk, four herbs on the Mount of Olives, the fight with the soldiers, the cart escort to the hospital, Anselm's one-jar choice, and the morning talk.

**Checked:** The herb pickups count 1 of 4 to 4 of 4; the fight runs two waves (three Raiders, one Sergeant); the escort marker walks the cart to the hospital and the ambush clears; Anselm's three choices show, choosing the boy sets `boy_treated`, adds 2 peace and gives his reply; the morning talk completes the chapter, pays +80 silver (90 → 170) and opens The Night Road to Bethlehem.

**Open:** Pass 46 next (story chapter 6: The Night Road to Bethlehem).

## Pass 46 — Story chapter 6: The Night Road to Bethlehem

**Played:** Set a test character to chapter 6 and played all six steps: Agathe's talk at Zion Gate, the pilgrim escort to Bethlehem with its ambushes, Agathe at Bethlehem, the search back along the road, the fight to get the child back, and the good news at Bethlehem.

**Checked:** The pilgrim escort walks the full road to Bethlehem and shows “(ambush!)” when the ambushers hold it; the road trigger starts the search and the fight runs two waves (two Outlaws, two Raiders); the last talk completes the chapter, pays +60 silver (90 → 150) and opens The Letters.

**Open:** Pass 47 next (story chapter 7: The Letters, first half).

## Pass 47 — Story chapter 7, first half: The Letters

**Played:** Set a test character to chapter 7 and played the first five steps: Anselm's letter, the abbot at the desert monastery, the three-wave fight with Garin's riders, the two dropped letters, and the abbot's second talk.

**Checked:** The chapter card and goals show; the fight runs three waves (three Raiders, three Sergeants, one Captain) and ends cleanly; each letter pickup updates “(1 of 2)” and “(2 of 2)” and moves the marker; the abbot's second talk moves the story to the extra shared step “Balian wants proof”, which starts the rest of the chapter.

**Open:** Pass 48 next (story chapter 7 extras: witnesses, refugees, hold and race).

## Pass 48 — Story chapter 7 extras: witnesses, hold and race

**Played:** From “Balian wants proof”, talked to Balian, questioned the three witnesses, escorted them to the city, held the steps of the Holy Sepulchre for 85 seconds against pairs of Sergeants, ran the five-point race to the coast road, and answered al-Adil.

**Checked:** The three witness questions work and count 1 of 3 to 3 of 3; the refugee escort walks into the city; the hold shows the countdown (85 → 0 seconds), spawns Sergeants in pairs, shows “(finish them)” at zero and advances only after they fall; the race counts gates 1 of 5 to 5 of 5 with “75 seconds” on the clock; al-Adil's two choices work, “I carry letters, not secrets” sets `kept_faith`, adds 2 peace, gives his reply, pays +100 silver (90 → 190) and opens The Gates.

**Open:** Pass 49 next (story chapter 8: The Gates, terms branch and ending).

## Pass 49 — Story chapter 8: The Gates, terms branch and ending

**Played:** Set a test character to chapter 8 with no `fight_on` flag and played the whole `terms` branch: al-Adil, the Sultan, eight ransom sacks across the city, Balian, the refugee escort to the coast road, Anselm's extra step, the three people who cannot pay, the four-point race to the counting table, and Miriam's last talk.

**Checked:** Each of the eight sacks updates “(1 of 8)” to “(8 of 8)”; the escort walks the full road to the coast; Anselm's extra ask step shows the three neighbours and counts 1 of 3 to 3 of 3; the race counts gates 1 of 4 to 4 of 4 with “36 seconds” on the clock; Miriam's last talk completes the game, pays +250 silver, sets the ending “The Open Gates”, shows the recap and thanks you, and turns the story off. Note: the `fight_on` branch of this chapter is not reachable in normal play because no earlier step sets that flag. Pass 50 will test it with the flag set and check whether a choice should set it.

**Open:** Pass 50 next (The Gates `fight_on` branch).

## Pass 50 — Story chapter 8: The Gates, `fight_on` branch, first half

**Played:** Set a test character to chapter 8 with the `fight_on` flag on, since normal play never sets it. Fought four waves at the north wall, fell back down the Cardo, fought four waves at the market with the Sultan's champion in the last wave, and talked to Anselm.

**Checked:** The wall fight runs four waves and advances to “Fall back down the Cardo”; the fallback trigger starts the market fight; the market fight runs four waves with the champion last, then advances; Anselm's two pages show and open the next step, “Bring the survivors to the coast road”; the `fight_on` flag stays on. The unreachable flag is noted for a fix after the branch test.

**Open:** Pass 51 next (The Gates `fight_on` branch: escort, ask, hold and ending).

## Pass 51 — Story chapter 8: The Gates, `fight_on` branch ending

**Played:** With the `fight_on` flag set, escorted the survivors to the coast road, questioned the three people still hiding, held David Street for 100 seconds against Sergeants, and talked to Salim at the end of the road.

**Checked:** The refugee escort shows “(ambush!)” and clears its ambushes; the three questions (Agathe, Old Ezra, Nasir) count 1 of 3 to 3 of 3; the hold shows 100 seconds counting down, spawns three Sergeants about every 22 seconds, and ends after the last of them falls; Salim's two pages lead to the ending “The Burning Walls”, pay +250 silver and turn the story off. With high peace the ending shows the “pulled you out of the rubble” line.

**Open:** Pass 52 next (make the chapter 8 branch reachable with a real choice).

## Pass 52 — Chapter 8 branch choice

**Played:** Opened chapter 8 fresh with no branch flag, clicked “Stand on the walls” with a real click, went to the north wall and saw the fight start. Then opened chapter 8 fresh again, clicked “Go out under a flag”, and saw the terms branch goal. Reopened the chapter card after choosing.

**Checked:** Before the choice the chapter card shows two buttons, “Go out under a flag” and “Stand on the walls”, with a line that explains the choice; “Stand on the walls” sets `fight_on` and `gates_chosen`, redraws the card with Continue, and the north wall fight starts with four Sergeants; “Go out under a flag” sets `fight_on` false and `gates_chosen`, and the first goal is “Go out under a flag to al-Adil”; reopening the card shows only Continue and keeps the chosen branch.

**Fixed:** `story.js`: the `fight_on` branch and The Burning Walls ending had no way to be chosen in normal play because no step ever set that flag. The chapter 8 card now offers the choice and saves `gates_chosen`.

**Open:** Pass 53 next (single-window reload and save checks around the new choice, then other systems).

## Pass 53 — Host leaves the party and the guest joins again

**Played:** Host and guest joined in two windows. Host opened Friends with O and pressed “Leave the party”. Guest then opened Friends with O and pressed “Join again”. Finally the guest left through “Leave the party”.

**Checked:** The host leaving ends the party in both windows; each becomes solo, the host sees “You left the party” and the guest sees the “has left, so the party is over” message and gets their own hunt and starter job back; the guest's “Join again” button shows the saved name and joins the host with one click; the guest leaving returns both windows to solo. No console errors.

**Open:** Pass 54 next (the three city bounty fights and the city-safe reward).

## Pass 54 — City bounty chain and saving it

**Played:** Fought all three city swordsmen in order with real clicks after lowering each to 1 HP: Road Bandit, Desert Raider and the Knight of the Black Tower. Reloaded after the first kill and again after the city-safe panel.

**Checked:** Rewards pay +20, +35 and +60 (90 → 110 → 145 → 205); the next swordsman waits at the right place and the messages name them; the last kill shows the “The city is safe” panel with “Keep exploring”, which returns to play; after a reload the completed state stays true with no bounty foe back.

**Fixed:** `battle.js`: the city bounty chain was never saved, so every reload or death reset it to the Road Bandit, and finishing it was forgotten. The hunt now saves its target index as soon as a foe falls and saves the done state on the last kill. Loading and restarting after death both resume from the saved target.

**Open:** Pass 55 next (bow shot and arrow hit).

## Pass 55 — Bow, arrows and quiver

**Played:** Took the bow with Z, stood 15 m from the Road Bandit, faced him, held the left mouse button for a full draw and let go. Lowered him to 5 HP and shot again. Then left the fight and pressed Z again.

**Checked:** Z puts the bow in hand and says “Bow ready · 30 arrows · hold click to draw”; holding the button draws to full (draw 1.00); letting go looses the arrow (arrows 30 → 29) and it hits the Road Bandit for 28 damage (70 → 42); a second shot kills him for +20 silver and saves hunt progress to the Desert Raider; the quiver refills to 30 when nobody is pressing you; Z swaps back to the sword.

**Open:** Pass 56 next (death and respawn keep bounty progress).

## Pass 56 — Death and respawn keep bounty progress

**Played:** Killed the Road Bandit, waited for the Desert Raider, stood in front of him with 1 HP and let him strike. Pressed “Fight again” with a real click.

**Checked:** The Desert Raider's blow kills the player; after 1.6 s the panel shows “You have fallen”, the bed or gate text, “Fight again” and “Change character”; clicking “Fight again” puts the player back at the city gate with 100 HP, keeps the 110 silver, keeps the hunt at the Desert Raider (not the Road Bandit) and respawns the Desert Raider, so the saved-hunt fix also holds after death.

**Open:** Pass 57 next (wardrobe compare, trial and outfits).

## Pass 57 — Wardrobe compare, locked trial and outfits

**Played:** Opened the wardrobe with B, toggled Compare, Spin and Turn, picked locked Emir's kaftan to try it on, saved the current look as Outfit 1, bought Saffron caravan paint, saved Outfit 2, wore each outfit, pressed Natural look, wore Outfit 2 again, then reloaded.

**Checked:** Compare toggles off and on (true → false → true); Spin toggles on and off; Turn runs without error; the locked kaftan shows “Locked — Earn 900 coins” with a disabled Locked button but still shows the compare labels “Now” and “Emir's kaftan”; Save 1 and Save 2 store the two looks, the outfit bar changes to “Wear 1” and “Wear 2”; Wear 1 removes the paint, Wear 2 brings it back; Natural look clears all equips and Wear 2 restores them; after a reload both outfits, the worn look and silver (730) are kept.

**Open:** Pass 58 next (jobs board: race and escort jobs).

## Pass 58 — Jobs board: race and escort jobs

**Played:** Opened the jobs board with J; it showed the starter parcel as current with all 12 risk buttons disabled. Dropped the starter job with a real click, took “Race to Ramla” on Bold, rode through the three gates and the finish, then took “Escort a merchant to Lydda” on Bold, triggered the ambush, cut down the bandit with real clicks and reached Lydda.

**Checked:** Dropping the starter job clears it and shows the four offers (escort, cargo, race, delivery) with Safe, Bold and Reckless pay; taking a race closes the board, sets 153 silver pay, 294 s limit and three checkpoints; each gate advances the stage and moves the waypoint to the next gate, then “Finish: Ramla”; finishing pays 153 (90 → 243), records the best time 2.5 s in `best` and in profile race records, clears the beacon and the job waypoint and bumps jobs done to 1; the Bold escort triggers one Road Bandit ambush at 36 % of the road, the goal changes to “fight off the bandits!”, killing him clears the ambush, reaching Lydda pays 68 (243 → 311), jobs done 2 and profile race/job stats update.

**Fixed:** `jobs.js`: the race card said Bold and Reckless bring “1 ambush” and “2 ambushes” when the code never ambushes a race, and the race description promised that a faster time pays more when it only records the best time. Race cards now say “No ambush” and the description says the best time is kept. `shop.js`: arriving at a town with the mount left far behind made the automatic horse/camel whistle replace the “Job done: … +N silver” message on the same frame. The auto-whistle now keeps quiet when a message is already showing; the whistle sound still plays and the job message stays (checked on both the race and escort finishes).

**Open:** Pass 59 next (cargo and desert delivery, Reckless ambush, dropping a job and reload).

## Pass 59 — Cargo, desert delivery, dropping a job and reload

**Played:** Dropped the starter parcel, took “Cargo run to Hebron” on Reckless, walked out of the gate, moved to 32 % of the road and met the ambush. Opened the pause menu with Esc, used its “Jobs board” button and dropped the job with “Drop this job”. Then took Cargo on Safe, reloaded, let it time out, took “Desert delivery to Gaza” on Bold, reloaded and let it time out.

**Checked:** Reckless cargo pays 218 (84 base) with a 249 s limit; its first ambush brings three bandits (Road Bandit 106, Second Bandit 71, Bandit Captain 71 — 18 % tougher) and the goal changes to “fight off the bandits!”; J is Slash during a fight, so the board is reached through Esc → Jobs board, which shows “Current job: Cargo run to Hebron (Reckless)”, all 12 risk buttons disabled and the Drop button; dropping mid-fight clears the job, the three ambushers, the follower camel, the beacon and the job waypoint, re-enables all offers, says “Job dropped” and leaves the board open. Cargo Safe survives a reload with 328 s left; timing out clears the job, follower, beacon, waypoint and save and says “Job failed: out of time”. Delivery Bold pays 300 with 450 s limit, survives a reload with its goal, beacon and waypoint, and times out the same way.

**Fixed:** `jobs.js`: the cargo camel and escort pair followed 3 m behind the player, right between the camera and the player, and in a fight the duel camera sat inside the camel (screenshot showed its legs filling both sides of the screen). Followers now walk 5.4 m behind and 2.5 m to the side (camel) or 4.6 m behind and 2.4 m to the left (escort pair) and stop within 0.9 m of that spot; the ambush camera view is clear, and while walking the camel stays behind the camera. Also `jobs.js`, `main.js`, `game.js`: an active cargo or escort job stayed saved across a reload, but its camel or merchant did not come back, so the job ran with no follower. A new `Jobs.restore()` rebuilds the follower on boot and on every start or respawn; after a reload the Cargo Safe camel is back and walks to its spot behind the player.

**Open:** Pass 60 next (talking to the stable dealer, buying and riding a horse, lance and H dismount).

## Pass 60 — Horse dealer, buying a horse, riding and dismounting

**Played:** Earned 400 silver, stood beside Shimon the horse dealer and talked with F. Bought the Arabian horse with a real click, pressed Z while mounted, rode east with Shift + W, dismounted with H, mounted again with H, then reloaded and pressed H at the gate.

**Checked:** The dealer lists all six mounts; a new traveller already owns the starter Riding camel (shown as Owned), and every new traveller gets that pack camel from the start. Buying the Arabian horse takes 110 silver (490 → 380), marks it owned and in use, places it beside the dealer and shows “Owned”; H mounts it (body raised 0.55, not a camel); Z without a lance keeps the sword and says “Buy a lance from the swordsmith to charge from the saddle”; Shift + W rides 24 m in 1.6 s; H dismounts beside the horse (distance 1.1 m) and H again remounts; after a reload the horse and 416 silver (including the +36 starter parcel finished on the ride) are kept, the horse waits 3 m from the gate and H mounts it.

**Open:** Pass 61 next (swordsmith, Cavalry lance, mounted Z swap and lance charge).

## Pass 61 — Swordsmith, Cavalry lance and lance charge

**Played:** Bought the Cavalry lance from Karim the swordsmith with a real click, left the shop, whistled the starter camel with H, mounted it and pressed Z. Then teleported to the road facing the Road Bandit and galloped at him with Shift + W. Finally dismounted with H and pressed Z again.

**Checked:** The lance costs 60 (390 → 330) and is owned and in use; mounted Z choices are sword and lance; Z puts the lance in hand and says “Lance  Gallop at them”; galloping into the Road Bandit hits for 31.2 damage (70 → 38.8), staggers him and throws him forward; dismounting and pressing Z swaps to bow on foot.

**Fixed:** `shop.js`: after whistling the camel in a crowded market it set off, hit a market stall 8 m from the player and stayed there for good, so H could not mount it (checked at 0.3 s, 1.0 s and 2.5 s). The mount now watches whether the call is making progress; if it has not come closer for 0.6 s, it is placed free of solids beside the player. Retest at the same spot: the camel is beside the player (2.4 m) by 1.0 s, H mounts it and the lance charge works; mounting also clears the call state.

**Open:** Pass 62 next (camel vs horse on sand and hills, and stabling or swapping mounts).

## Pass 62 — Muslim road, chapter 1: The Caravan Road

**Played:** Made a Muslim character through the real creator (faith chip, name Sami, Enter) and skipped the welcome. Walked to the story marker at David's Gate, pressed F, read the chapter card, talked to Salim at the gate, found the four bales on the western road, fought the two waves of robbers, talked to Salim at the caravanserai, walked the caravan into the city through both ambushes, and settled up with Salim, choosing “Bind his wound and let him go”.

**Checked:** The creator sets faith muslim, origin Jerusalem and the starter camel; the marker prompt reads “F: begin the story, The Caravan and the Shield”; the card shows “The Caravan Road — Spring 1177”, “Chapter 1 of 8” and the intro; closing it leaves Salim at the gate and F opens his three pages ending in Farewell; the four bales advance the goal from “Recover the lost bales (0 of 4)” to “Deal with the robbers watching the road”; the fight brings two waves of two Outlaws (4 kills) and moves on to “Meet Salim at the caravanserai”; his two pages start the escort; the caravan sets off when the player is close and says “Stay close to them”; the first ambush brings three Outlaws and the second one Raider; both are beaten with real clicks; reaching David Street advances to “Settle up with Salim”; his three-line step ends with the choice, “Bind his wound and let him go” sets `spared_boy` and peace 2 and replies with the boy limping away; the chapter card says “Chapter 1 done  +40 silver” with the recap and “Chapter 2 of 8”; Continue opens chapter 2 “The Friday Crowd — Spring 1178” with Shaykh Idris at al-Aqsa; story state is c 1, s 0, peace 2; silver 166 (90 + 40 story + 36 starter parcel finished in the city); no console errors.

**Open:** Pass 63 next (Jewish road, chapter 1: The Lost Letter).

## Pass 63 — Jewish road, chapter 1: The Lost Letter

**Played:** Made a Jewish character through the real creator (faith chip, name Yosef, Enter) and skipped the welcome. Started the story at Tanners Street with F, read the card, talked to Miriam, followed the Jaffa road, beat the two waves, picked up the three letters, freed Eli in talk, then brought the letters to Rabbi Eleazar and chose “Give it to the widow unread and say nothing”.

**Checked:** The creator sets faith jewish, origin Jerusalem and the starter camel; the marker prompt reads “F: begin the story, The Road of the Physician”; the card shows “The Lost Letter — Spring 1177”, “Chapter 1 of 8” and its intro; Miriam's three pages end in Farewell and set the go step to the Jaffa road; reaching the gate says “A donkey with no owner. A satchel in the ditch.” and starts the fight; four foes in two waves (2 Outlaws, 2 Raiders) are beaten with real clicks and the goal moves to “Pick up the letters they scattered”; three letters auto-pick up with “Letters in three hands, one of them very old” and advance to Eli; Eli's prompt opens his two pages and Farewell sends the player to the rabbi; the rabbi's three pages lead to the choice with three real buttons; “Give it to the widow unread and say nothing” sets `kept_secret`, peace 2 and the reply about what a community does not say; the chapter card says “Chapter 1 done  +40 silver” and “The Water of Ein Karem — Winter 1177” with “Chapter 2 of 8” and the recap; Continue opens chapter 2 with the village elder; silver 130 (90 + 40), story state c 1, s 0, peace 2; no console errors.

**Open:** Pass 64 next (field guide, how-to, lessons and journal).

## Pass 64 — Egypt: Giza race, Great Pyramid, sand dig, Nilometer and snake charmer

**Played:** Mounted the starter camel with H, teleported to the Giza start and pressed F to race the six red gates on camelback. Climbed the Great Pyramid with F, tried to walk off the top with W, climbed down with F, tried the race on foot, dug in the sand twice, read the Nilometer, and tossed the snake charmer a coin.

**Checked:** The Giza prompt reads “F: race round the pyramids” on a mount and “F: the race (mount first)” on foot (F then says “Come back on a horse or a camel”); starting the race says “Ride through each gate of red flags. Go!”; gates 1–5 each show “Gate N of 6 · T s”; gate 6 ends the race with “The race at Giza — Your time: 3.3 seconds. Your first ride round the pyramids. The village pays you 60 silver…”; silver rises 90 → 150, `raceBest` is 3.3 and `raceDay` is saved. The pyramid F prompt climbs to the capstone at y 31.3 (camera y 36.7) with “The top of the Great Pyramid” and “F: climb down”; W moves only to the 1.2 m ledge edge and the player stays up; F climbs down to [-4244, 2700] and the climb prompt returns (screenshot shows the full view over Cairo and the river). Digging says “Sand, and more sand” or pays coins, saves the day, and a second dig says “You have turned this sand over enough for one day”; the Nilometer opens its dated flood reading; the snake charmer takes 1 silver (150 → 149), says “The basket stirs” and the cobra rises (visible); no console errors.

**Open:** Pass 65 next (hidden tomb under the Great Pyramid).

## Pass 65 — The hidden tomb under the Great Pyramid

**Played:** Stood at the loose stone on the north face, pressed F to push it, read the tomb card, closed it with “Look around”, walked down the passage with W, went to the burial chamber, pressed F at the gold, closed the hoard dialog, walked back to the doorway and walked out with S. Reloaded and tried the stone again.

**Checked:** The door prompt reads “F: push the loose stone”; F enters “The hidden tomb” and shows its card with “Look around”; the passage and chamber render (torches, painted walls, two heaps of gold, a skeleton and the coffin); at the chamber the prompt reads “F: take the gold”; F adds 1500 silver (90 → 1590), sets `tomb`, hides the hoard and shows “The king’s hoard” with the 1500 silver text; no gold prompt appears after looting; walking out with S returns to the pyramid face; after a reload the 1590 silver and `tomb` state are kept; the door can still be entered and the hoard stays empty.

**Fixed:** `jobs.js`: with an active job, going inside any interior (the tomb, the Holy Sepulchre, Belmont and so on, whose floors are built far from the map) made the goal line show a nonsense distance such as “(17528 m)”. Inside an interior the goal line now says “(leave the building first)”; outside it still shows the real distance (checked in the tomb: 115 s left, leave the building first; back outside 4973 m to the Jerusalem market).

**Open:** Pass 66 next (fishing from the Egypt piers and swimming).

## Pass 66 — Fishing and swimming

**Played:** Stood on the first Egypt pier and cast with F, let the game run to a bite, pressed F to strike, pulled the line early once, and let another bite run out. Then found deep water near the last pier, swam with Shift + W, came back to the pier and jumped with Space.

**Checked:** The pier prompt reads “F: cast a line” and changes to “F: pull in the line” after casting; a bite says “A bite! Press F” and the prompt becomes “F: strike!”; F then says “A fine fish!  (1 carried)”, puts one perch in the pack (0 → 1) and returns the prompt to “F: cast a line”; pulling at once says “You draw in an empty line” and keeps the fish; letting the bite pass says “It got away” and leaves “F: pull in the line”. In deep water the player treads with head and shoulders above the surface (y −16.47, sea −15.05; screenshot shows the swimmer and the ship at anchor); holding Shift + W swims 6.5–7 m with the crawl stroke (screenshot shows the body flat on the water); stepping back on the pier restores the sword and shield and standing on the ground; Space jumps to rise 0.87 and lands back at 0. No game console errors.

**Open:** Pass 67 next (side errand from a far-town giver, start to finish).

## Pass 67 — Far-town errands: Madder on the hill and The flock at dusk

**Played:** Went to Hebron, talked to Rivka the dyer with F and accepted “Madder on the hill” (60 silver) with a real click. Dug the four madder roots on the hill, came back and pressed Farewell. Then talked to Salim the shepherd, accepted “The flock at dusk” (65 silver), found the three lambs south of town and led them back to Salim and pressed Farewell.

**Checked:** The talk prompt reads “F: talk to Rivka the dyer”; her offer shows the offer text and “Accept (60 silver)” / “Not now”; accepting sets quest `dye`, stage 0, clears the dialog and says “Madder on the hill”; each root auto-picks up with “You dug up a root.” and the fourth advances to stage 1; Rivka's return page says “Good deep colour in these. Thank you.” and Farewell adds 60 silver (90 → 150), marks `dye` done and says “Madder on the hill: done  +60 silver”. Salim's offer works the same way; each lamb says “A lamb follows you”; after the third the stage moves to 1; at Salim the prompt is “F: talk to Salim the shepherd”, his page says “Every one. Sit, drink something; you have walked far for another man's sheep.” and Farewell adds 65 silver (150 → 215), marks `strays` done and says “The flock at dusk: done  +65 silver”. No console errors.

**Note for Lincoln:** while a timed job is active, the HUD goal line shows the job (timer and metres) and not the active story or errand text; the gold markers still lead to the errand people and items. This looks deliberate so the timed job is not lost, but it means a new player who keeps the starter parcel job while accepting an errand sees only the job on the goal line until the job ends.

**Open:** Pass 68 next (a fight errand: The oil road at Nablus).

## Pass 68 — Fight errand: The oil road at Nablus

**Played:** Talked to Umm Khalid the soapmaker in Nablus with F, accepted “The oil road” (110 silver) with a real click, rode to the road north of the two mountains, beat the three Oil Thieves with real clicks and returned to her.

**Checked:** Prompt “F: talk to Umm Khalid the soapmaker”; offer text and “Accept (110 silver)” / “Not now”; accepting sets quest `soap`, stage 0 and says “The oil road”; the road ambush spawns Oil Thief (60 HP), Second Thief (60 HP) and Thief Captain (90 HP) tagged as quest foes; all three fall to real clicks and the last kill advances to stage 1 (“Return to Umm Khalid at Nablus”); her return page says “The oil will come… it is yours.” and Farewell adds 110 silver (90 → 200), marks `soap` done and says “The oil road: done  +110 silver”. No console errors. (The probe meant to drop the starter job first missed the Drop button scope, so the job stayed active; the HUD goal therefore showed the job as noted in Pass 67.)

**Open:** Pass 69 next (two-window co-op check with the new job follower code).

**Still open (need your choice or more than one machine):**
- Multiplayer friend join by code, party of 4, co-op job pay split and live seeing other players' looks/caravans are coded but not tested between two real browsers/devices here.
- The account server / online friend list needs your sign-in; without it the game uses direct friend codes.
- Job payouts and race lengths are tuned for a few-minute trip by camel; tune them if you want shorter or longer jobs.
- Push to GitHub was not done.

## Pass 69 — Black screen in the Caravan Games app (crash while loading)

**Reported:** "the screen goes all black after i start it up" and "it goes black mid loading screen" in the Caravan Games desktop app.

**Found:** The window went black because the game's renderer process crashed, not because a frame was drawn black. Crash reports in `~/Library/Logs/DiagnosticReports` showed Electron Helper (Renderer) ending with `EXC_BREAKPOINT` about 6 s after each launch. A test of the downloaded copy in the same Electron version showed the real reason: `V8 javascript OOM` while `country.js` built the HD world. `add()` copied every small part into plain JS number arrays as unindexed vertices; the HD world reached 527,000 parts and 39.1 million vertices, about 3.4 GB of numbers, over the renderer's 4 GB heap limit. The loading screen stopped on "Building the towns and harbours" (the label stays while `country.js` runs) and the window turned black.

**Fixed (`world.js`):** `add()` now writes vertex data into compact Float32/Uint32 chunks and keeps the original indexed geometry; `finishGeometry()` joins a patch into one indexed `BufferGeometry` per material. This removes the boxed number arrays that caused the heap OOM. HD-only decoration counts were also trimmed so the downloaded game loads in a sensible time: open-country grass 30,000 → 4,000 points with 2 blades, olive leaves 34 → 12 per clump and sprigs 22 → 8, palm dates and leaflets fewer, house wall stones 9 → 5 and vine leaves 70 → 28. None of the seeded layout or the web build changed. Earlier (`rays.js`, already on `main`): ray tracing starts off and disables itself if a ray frame is black or fails.

**Checked:** Loaded the game locally in a copy of the Caravan Games Electron app with `?hd` (the same HD path the app uses). It passed the loading screen with no renderer crash, no console errors and 0 non-runnable shaders; the menu rendered over the city (canvas 2560×1536, 1,289 draw calls, 2.9 M triangles, 0 bad shaders), and the screenshot showed stone walls, paving and the camel behind the menu. Final renderer memory was 1.3 GB. The plain web build was also loaded and rendered the same menu correctly. The real Caravan Games window on your desktop was not viewed here; please open the app again and choose Play to confirm.

## Pass 70 — River Jordan, mini map, eastern land, roads, banners, models, collisions, text

**Reported:** "the river jordan looks weird. add the mini map back at the bottom. make the eastern part of the map more realisitic to geography. the banners look stupid, get rid of them. make the map route follow roads. redo roads. improve all models to look as realisitc as you can make them. make sure collisions are turned on. make sure that the things that need to be capilized are capitalized and that everything uses proper grammar."

**Found and fixed:**
- Mini map: the new-look style sheet had `#radar { display: none !important; }`, which hid the radar for good. Removed it; the radar is back at the bottom left (310 × 205), the place label and the chat panel sit above it, and the tutorial moves beside it (above it on small screens).
- River Jordan: the old river was a flat plane with one straight stretch, and its water sat up to 3.4 m above the valley floor in the north. Now one smooth ribbon runs from the Sea of Galilee to the Dead Sea (level −20 → −27, 23–32 m wide) with bends; the rift floor falls with the river, the bed is cut 1.4 m below the water, and the banks stand at least 2.5 m above it. The two fords are 0.3 m deep (the road to Kerak crosses at the southern one). Reeds and palms moved to the new banks; the map draws the river from the same line; river walls block crossing except at the fords. The river uses a matte teal `river` material, not the mirror-like silver `water` material.
- Eastern geography: Gilead, Moab, Edom and Hauran stand higher; wadi canyons (Mujib, al-Hasa, Zarqa, Yarmouk, Musa, Nimrin) cut the tableland; Jabal al-Druze rises above the Hauran; 3D ground colours show a green trough along the Jordan, stony uplands and red Edom; the map has its own colours for highland, Edom, desert waste and the green valley band.
- Banners: removed every outdoor pole banner and pennant (town banners, holy site banners, citadel flag, keep, fondaco tower, serai gate, shipyard). Kept the wardrobe banner cosmetics, the banner on your own house roof, the shared camp banner, festival bunting and interior wall hangings.
- Routes: the route grid now includes every highway and road piece, every road keeps at least one row of cells, road steps cost 1 against 2.6 for open ground, and the straightening pass never leaves the road between two road points. Test route Jerusalem → Kerak (3,029 m, 156 points): mean 0.3 m off the road centre, crosses the Jordan only at the ford.
- Roads: every road is one smooth ribbon (Catmull-Rom resampled about every 6 m, mitred edges, slight tint per road layer); each piece is added to ROADS for routes and town plots.
- Models: HD part segment counts ×1.55, subtle per-vertex grain shading on all built pieces, a low goat-hair tent with poles and flaps, richer sheep.
- Collisions: pushOut does up to three passes. Checked the Dome platform and a house: a point put inside is pushed out, insideSolid is true inside and false outside, and the player is not inside a solid at start. River walls skip the fords and are not drawn as buildings on the map.
- Text: capital letters and full stops in shop descriptions, the guide, the creator ("None"), radar messages, job names and goals, pack notes, market chips and notes, "The camp is broken. +N silver." and the quiver message.

**Checked:** Local HD build in a copy of the Caravan Games app (`?hd`), no console errors; renderer about 1 GB. Terrain test: 0 of 46 river samples above water, bed 1.4 m deep, fords 0.3 m deep. Screenshots: menu, character creator, welcome, game start with the mini map, the map with the river and a road-following route to Kerak, River Jordan and the Kerak ford from both banks, the Kerak highway, Kerak hill, Mount Nebo. Solids 21,034, road pieces 7,787, river solids 277.

**Note for Lincoln:** the real Caravan Games window on your desktop was not viewed here; open the app again and choose Play to see the changes.

## Pass 71 — Complete UI redo: hand-drawn manuscript look

**Reported:** "completely redo the UI. it looks to AI-y." Answers given: hand-drawn manuscript style; every screen; HUD stays in the same places; bundle free fonts; icons as "3d renders that would match the game".

**Changed:**
- Style sheet: the old inline style block in `index.html` (brown/gold, then navy/gold "new look" with rounded cards, gradients, glows and soft shadows) is gone. A new `ui.css` holds one theme: parchment sheets with paper grain, dark ink rules, rubric-red headings and dividers, flat colours, no gradients, no rounded cards, no glow. All text is dark ink on parchment; small text is larger where gold-on-brown was hard to read.
- Fonts: EB Garamond (body) and IM Fell English + IM Fell English SC (titles) are bundled in `fonts/` with their OFL licence files. Credits added to `CREDITS.md`.
- Icons: 93 3D icons rendered with Three.js in the game's low-poly style (78 item/place kinds, 17 action, weapon and menu icons, 6 wardrobe category icons) are in `icons/`. `images.js` now returns these PNGs; the action bar, weapons panel, Esc menu, jobs board, lessons and wardrobe use them. Old SVG outline icons and canvas-drawn tiles are gone.
- Screens themed: loading, main menu, account, controls, character creator, welcome, first-steps card, Esc menu, jobs board, lessons, how to play, guide, pack, shop, market, talk, festival, boards, camp, friends, chat, wardrobe, map controls, event banner, toasts, GPS bar, prompt and place labels. The HUD stays in its old places (health and purse top left, goal below, radar bottom left, menu top right, weapons top right, duel bar bottom centre, map side panel left).
- Map: canvas colours moved to faded parchment-map tones, labels in IM Fell English, route and pins in rubric red. The event banner, GPS bar, HUD and chat are hidden while the big map is open. The board, camp, festival and jobs windows no longer inject dark styles.

**Checked:** Node syntax check on all JS. Electron probe on a copy of the Caravan Games app at 1440×900 and 900×640: no console errors; no broken icons (20 UI images checked loaded at 256 px, all 93 files in `icons/`); fonts loaded for IM Fell English, IM Fell English SC and EB Garamond, body and title fonts resolve to them; screenshots viewed for loading, main menu, creator, welcome, HUD, Esc menu, jobs, lessons, how to play, guide, wardrobe, boards, festival, camp, market, pack, talk, friends, duel action bar, weapons panel, tutorial card, big map (Jerusalem, Jordan valley, whole kingdom) and chat; goal panel computed style shows the rubric left rule (5 px, rgb(142,42,27)) and parchment background.

**Note for Lincoln:** the real Caravan Games window on your desktop was not viewed here; open the app again (or reload the page) to see the new look.

## Pass 72 — Map pass 1: real rivers, lakes and an atlas palette

**Goal:** make the whole map look like a real physical atlas of the Middle East, keeping scale, bounds, town positions and journey lengths unchanged.

**Changed:**
- Added `hydro.js`: Natural Earth 10m rivers and lakes projected into the game's map space with the same warp used for `coastline.js`. It carries the Nile (with delta mouths), Tigris, Euphrates, Jordan, Orontes, Kura, Aras and Karkheh, and lakes Van, Urmia, Dead Sea, Galilee, Assad, Tharthar and Habbaniyah. The Nile south of Aswan and the delta branches are drawn from the game's own river line where the world data stops.
- Rewrote the map's land palette and relief in `carto.js`: blue atlas sea with a pale shelf, green along the Nile, delta, Levant, Jordan, Cyprus, river banks and oases, sand and dune ripples for the Syrian desert, Nafud and Rub al Khali, red rock for Sinai and Edom, and shaded mountain ranges (Hijaz, Zagros, Elburz, Caucasus, Ararat, Taurus, Lebanon, Judea, Sinai, Yemen, Hajar) with lighter rock and snow caps. Real lake outlines and rivers are now drawn over the terrain.
- At the widest view the map stops drawing house roofs, town walls and minor roads, keeping only the great roads, so the atlas is not covered in game clutter.
- Expanded the map labels in `radar.js`: all seven great seas, spaced-capital land names (Anatolia, Levant, Egypt, Arabia, Mesopotamia, Persia), mountain ranges, deserts, rivers and lakes. Added a faint latitude/longitude graticule from the same map projection, town dots, and plain atlas labels.

**Rendered and compared:** Captured the whole map (1440×900) and compared it with the geography of the region. The coastline, seas, Nile delta, Tigris/Euphrates, Persian Gulf and Arabian peninsula read correctly. Issues found and queued for pass 2:
- The east edge cuts off at x = 11000 with a straight seam and smeared land because `height()` returns 0 there for indoor rooms.
- Quest offer icons and all 22 "great" town labels crowd the Levant; Jerusalem has no main label.
- Relief shadows are too dark and the lowland embossing too noisy; the Levant green is too flat; snow is too faint.
- The Nile still loops west below Aswan; the graticule labels float inside the map and in the margins.
- Region names such as Arabia and the deserts are being dropped by label collisions.

**Open:** Pass 2: fix the east seam, thin the labels and icons, soften relief, brighten snow, tidy the Nile and graticule.

## Pass 73 — Map pass 2 and 3: clean labels, real rivers on the ground, correct ranges

**Rendered and compared (pass 2):** Captured the whole map again and put it beside a Natural Earth I shaded-relief reference map of the same region. The east seam was gone; the map read as a clean atlas. Remaining faults listed from that comparison:
- The quest offer icons were gone but all 22 "great" town labels still crowded the Levant, and the player arrow covered the word Jerusalem.
- Tigris and Euphrates were built from broken Natural Earth pieces and ran as straight crossing lines with a loop near Basra.
- Zagros ran diagonally across the Persian Gulf instead of along its eastern side; Alborz sat in the wrong place; Lake Urmia had drifted into the Caspian.
- The east of Persia was blank, and Syria was missing its desert label because of a one-pixel collision with Amman.
- Snow and lowland relief still looked either too flat or too wrinkled.

**Fixed (pass 2 and 3):**
- Labels: at the widest view only twelve great cities are named (Jerusalem, Cairo, Alexandria, Damascus, Aleppo, Baghdad, Basra, Mecca, Amman, Konya, Tarsus, Acre). Jerusalem has a red dot and its name sits clear of your arrow. Quest offer seals are hidden until the map is zoomed in. Town dots for all ordinary towns are now drawn as small plain marks. The 22 city names at closer zoom are unchanged.
- Rivers: the Nile is the real mapped course north of Aswan, with a clean southern reach and three delta mouths; the Tigris and Euphrates now follow the game's own meandering river beds (the same ones built in 3D) from upper Syria to Basra; the Orontes runs through Homs, Hama and Antioch; the Jordan keeps its real pieces; broken Karkheh, Ceyhan, Kura and Aras lines were removed.
- Relief: Zagros now runs north-west to south-east along the eastern side of the Persian Gulf; added Kopet Dag, Hindu Kush, Sulaiman/Kirthar and Makran so the east edge is real country, not blank; Lake Urmia was moved west of the Caspian beside Lake Van. Snow caps are brighter, lowland shading is calmer, and the Syrian desert edge is broken up by noise.
- Cartography: added Khorasan, Mount Ararat, Kopet Dag, Hindu Kush, Sulaiman Mountains, Cyprus and Crete; graticule degree labels now sit only at the top and right edges of the view; rivers have their own blue italic labels.
- Colour: the Nile delta and Levant greens are less flat, the sea is a lighter atlas blue, and coastlines and lake outlines are crisp.

**Checked:** Rendered 1440×900 overview after each pass with no console errors, no tile seams, no overlapping labels or icons. Still open for pass 4: soften the smooth "sausage" look of the highest ranges, add a neat map border, check the corner radar at close zoom, and make a final side-by-side pass.

## Pass 74 — Map pass 4: rugged ranges, atlas frame and sea shading

**Rendered and compared:** Put the rendered overview beside the Natural Earth I reference again. Issues found:
- The highest ranges looked like smooth white "sausages" with rounded ends; snow covered too much of each ridge.
- The map had no frame, so the parchment margins and degree labels looked accidental.
- Hajar Mountains was hidden by the Gulf of Oman label.

**Fixed:**
- Each range now varies in width and height along its course with two scales of noise, so crests and snow lines are broken and rugged. Added parallel folds (western Zagros, northern Taurus, High Caucasus, northern Hindu Kush) to make broad belts instead of single ridges. Snow is patchier and sits only on the crests; rock is stronger below it.
- Added a double-rule neatline around the map bounds in `radar.js`, with the compass rose sitting on the top-right corner and degree labels in the margins. Softened the shallow-water shelf and added a faint bathymetric wash to the sea.
- Moved Hajar Mountains and the Gulf of Oman label so both show. Moved Syrian Desert label clear of Amman. A negative-noise error that briefly blacked out the ranges was found and fixed before commit (`Math.pow` on signed noise).

**Checked:** 1440×900 overview render, zero near-black pixels, no console errors, all requested region names visible (Anatolia, Levant, Egypt, Arabia, Mesopotamia, Persia), all seven seas, all named mountain ranges and sand seas readable. Began the mid-zoom check: Levant at 0.30 px/pace shows towns, roads, Sea of Galilee and the Jordan cleanly; fixing lake/river labels at mid zoom next.

**Open:** Pass 5: keep river and lake labels at middle zooms, check close zoom and the corner radar, final side-by-side and final commit.

## Pass 75 — Map pass 5: labels through the zooms and final atlas check

**Rendered and compared:** Rendered the middle zoom over Galilee (0.30 px/pace), the close zoom over Jerusalem (1.35 px/pace), the corner radar and the full overview, and set the final overview beside the Natural Earth I reference one last time.
- At middle zoom the Sea of Galilee and the Jordan river had no names; lake and river names were only shown on the whole map.
- At close zoom the town's point icons covered several landmark names in Jerusalem, and the labels sat too low against the icons.
- Everything else matched the reference: the outline of Anatolia, the Levant, Sinai, the Nile and its fan, the Red Sea and its two gulfs, the Persian Gulf, the Arabian Sea, the Caspian and the Black Sea, with the Taurus, Zagros, Alborz, Caucasus and Hindu Kush in their real positions.

**Fixed:**
- `GEO_LABELS` now has three display modes: whole map only, middle views only, and both. The deserts, Cyprus, Crete, the Nile, Euphrates, Tigris, Jordan, Dead Sea, Sea of Galilee, Lake Van and Lake Urmia now stay named at middle zoom. Long names still use collision boxes, so nothing overlaps.
- At close zoom the label placer reserves the space of every map point icon and quest seal before placing names, and landmark names sit 19 px above their point. Marked towns, roads, fields and the walled city of Jerusalem remain legible; labels that cannot fit are dropped instead of being covered.

**Checked:** All three zooms rendered at 1440×900 without script errors, no near-black pixels, no overlapping labels. Corner radar captured at 306×201: compass, player arrow, walls, streets and "David's Gate" all legible. Final overview has every requested land, sea, river, lake, desert and range labelled, with the neatline, degree labels, scale bar and compass rose. Game returned to play mode (`mapOpen = 0`) with the route cleared.

## Pass 76 — Map pass 6: the real Nile reach, Lake Nasser and full degree margin

**Rendered and compared:** Set the overview beside the Natural Earth reference and compared the Egyptian Nile. The reference shows the river swinging south-west from Aswan toward Dongola; our Nile ran almost straight down to the bottom edge, about two degrees of longitude too far east. Lake Nasser was missing altogether. On the top margin only every other longitude label showed.

**Fixed:**
- Replaced the schematic reach south of Aswan with the real south-west course (Aswan to the 20°N edge), and added Lake Nasser as a proper lake polygon with its long drowned valley and the Wadi Allaqi arm on the east bank. The river now enters the lake at Aswan and leaves it at Wadi Halfa; the blue line is not drawn through the lake.
- The base water strip, green valley and pale riverbank in `carto.js` now follow the mapped Nile between Cairo and Aswan (`nileDistAt`) and stop at Aswan, so no old straight green band or ghost river remains beside Lake Nasser. The mid-zoom render over Aswan confirms the green valley ending at Aswan and the blue reservoir sitting in bare desert.
- NUBIA moved west of the reservoir, and a "Lake Nasser" label shows in the middle views.
- Longitude labels now meet the top frame by interpolation and fall back to each line's top point, so 15°E, 20°E, 25°E, 30°E, 35°E, 40°E, 45°E and 50°E all sit evenly in the top margin above the neatline. Latitude labels on the right frame use the same interpolation (20°N to 40°N).

**Checked:** 1440×900 overview and 0.30 px/pace mid zoom over Aswan/Lake Nasser rendered with no console errors and no near-black pixels. Labels do not overlap (Luxor, Aswan, Lake Nasser, Upper Egypt, Nubia). No change to bounds, scale, towns or journey lengths. Corner radar and close zoom were verified in the previous pass.

## Pass 77 — Map pass 7: natural meanders and river labels on their channels

**Rendered and compared:** Captured middle zoom over Mesopotamia (0.30 px/pace) and the north Levant. Against the reference, two faults stood out:
- At middle zoom the Euphrates and Tigris ran as long straight blue channels with hard rounded corners, like canals. The Nile delta branches had the same look.
- The "Orontes" label sat over the Lebanon hills about 290 px west of its river; "Tigris" sat ~200 px east of the Tigris over the Zagros foothills. A first move put "Tigris" one pixel into the MESOPOTAMIA label at overview, so it was moved again.

**Fixed:**
- Resampled the Euphrates, Tigris and three Nile delta branches at 15–18 world units and bent them with three tapered sine waves (wavelengths 300/132/58 world units, total bow about 27 world units; 16 on the delta). Endpoints stay fixed, so mouths and sources are unchanged; the meanders are far wider than a river line at overview and read as gentle winding bends at middle zoom. Bounds, scale, towns and roads are untouched.
- "Orontes" now sits on its channel at the Hama bend, "Tigris" on the upper Tigris clear of the MESOPOTAMIA label, and "Euphrates" is centred on its river.

**Checked:** Overview 1440×900 (all nine top-margin longitude marks 15°E–50°E, Tigris and Euphrates labels both visible on their rivers, no overlaps) and middle zoom over Mesopotamia (Raqqa, Samarra, Baghdad, Fallujah, Hit, Anbar, Lake Tharthar, Lake Assad, Orontes, Hama, Aleppo and Palmyra all clean and readable). Tile draws stayed fast (8 frames / 54 tiles in 3.1 s). No console errors.

## Pass 78 — Realism pass: Horn of Africa and the Persian Gulf

**Compared with the reference:** Set the full map beside Natural Earth at the same region. The two worst coast-shape faults were:
- The Gulf of Aden had no Horn of Africa. The south shore left the frame at an angle, so the gulf looked like open sea.
- The Persian Gulf was too narrow and straight, and the Qatar peninsula was missing.

**Fixed (shared coast in `terrain.js`, so the 3D shore and minimap still use the same edge):**
- Added a Horn of Africa land cape at the south of the Gulf of Aden. Its coast runs from the African shore east to a cape at (6680, 8140), then turns south and leaves the bottom frame. The gulf is now a real gulf between Yemen and the Horn, opening into the Arabian Sea through a defined mouth. Moved the "GULF OF ADEN" label into the middle of the water and added a middle-zoom "Horn of Africa" label.
- Widened the central Persian Gulf mostly on the Iranian side (west shore by Qatif kept almost unchanged), and rebuilt Qatar as a land thumb pushing north into the gulf from the Arabian shore. `whereAt` now names the sea east of the cape as the Arabian Sea.

**Checked:** Overview render at 1440×900 shows the enclosed Gulf of Aden with the cape and its label inside the water, and a wider Persian Gulf with the Qatar thumb. No dark pixels or script errors. Ground-level 3D shore checks follow in the next step.

## Pass 79 — Realism pass: lighter sand seas, quieter snow and softer shelf glow

**Compared with the reference:** The reference deserts are pale cream and gold, with sand seas lighter than the surrounding rock. Our deserts were a flat yellow-brown and the coastal halo was a broad bright blue glow; snow covered too much of the mid ranges.

**Fixed (map paint only, `carto.js`):**
- Sand seas are lighter and warmer (DESERT, DESERT2, WASTE, SAND raised; dune ripples slightly stronger), while plains and uplands keep their tone. Paper grain is finer and calmer.
- Snow now starts higher on the crests (122–158 instead of 108–144) and is softer, so the Caucasus, Zagros and Hindu Kush read as rock with only thin snow caps.
- The shallow shelf is narrower (44 units instead of 92) and less bright, so coasts read as an atlas outline rather than a glow.

**Checked:** Overview 1440×900 render. Desert contrast, darker rock ridges and quieter shore all visible; no script errors. Next: 3D shore checks along the Levant, Red Sea and Persian Gulf, and checks for towns, roads and quays.

## Pass 80 — Coast checks, Qatif quay fix, road fix and preview for the morning

**Checked in the 3D world at ground level** (captured from the live renderer):
- Levant: stood on Jaffa beach by the harbour. Sand slopes cleanly into the sea, ships float at the right depth, no gaps or floating shore.
- Red Sea: stood on the east shore south of Jeddah at (-1135, 4400). Beach, turquoise shallows and deep water meet in one clean line.
- Persian Gulf: stood near Qatif at (7900, 1500) and again on the new Qatar land. Sand flat meets the water cleanly; no stretched or broken shore. The minimap and the 3D shore use the same `SEA.inland` edge, so they line up.

**Object checks and fixes:**
- All towns are on land (`SEA.inland > 0` for every town).
- All sea-quay ends and berths are in water. The wider Persian Gulf first left the Qatif berth dry (`SEA.inland 0`, not wet). Restored the west shore near Qatif by shifting the GULF points at z 1130–1560 west by 45–60 units. Qatif berth is now at -63 and wet; Basra, Ubulla, Hormuz, Jaffa, Acre, Jeddah, Yanbu and Ayla berths are all wet. Nile river quays are unaffected.
- The Levant coast road between Acre and Jaffa ran up to 38 units into the sea where the coast bulges east near z -1100. Moved that road inland through new points at z -1200, -1050, -850 and -600. Re-checked every road segment: the only remaining slight negatives are the short harbour approach at Hormuz (about -10), which is meant to reach the quay.
- Map relief is paint only; 3D terrain and mountains were not changed, so no new mountain can block a road.

**Preview:** Saved the full 1440×900 minimap render as `minimap-preview.jpg` in the game folder.

## Pass 81 — Gameplay item 1: collision on everything

**Added solids to missing props and hazards:**
- `life.js`: crates, barrels, jars, sacks, baskets, campfires, quay mooring posts, shipyard timber stack.
- `world.js`: country boulders, door awnings, door water jars and benches, street stall poles, two jars by house doors inside rooms.
- `landmarks.js`: barrels, crates, jars and sacks in landmark yards, pigeon towers, well-house jars, theatre statue bases, ruin column drums, camp fire pits, fish-market baskets, glassworks, pottery vats and jars, oil-press baskets and jars, bitumen pools and baskets.
- `towns.js`: docked ship hulls, quay piles/posts/lamps/breakwater blocks/lantern towers, shop awning posts, bazaar stall posts.
- `country.js`: khan crates, camp firewood piles.
- `festival.js`: bunting poles, arch posts, stalls, stage.
- `story.js`: escort cart and camel push the player away when moving.
- `net.js`: other players push the local player out of their space.
- `boats.js`/`game.js`: own ship hull blocks a swimmer (`Boats.block` in `keepApart`).

**Combat and arrows:**
- `battle.js`: blade checks a solid wall in front with close sampling (0.12 units) so thin walls are not skipped; sparks and clang on hit. Enemy blows and lance charges use finer `clearBetween` sampling (0.12 units) so attacks do not cross walls.
- `arms.js`: arrow collision is tested closely along each step (0.14 units, up to 120 samples) and the arrow stops and sticks at the first solid or ground point. It no longer tunnels through thin walls.

**Checked in the browser (Chromium tab, live game):**
- Walked into a house wall: stopped exactly at wall face + player radius; not inside solid.
- Walked into a palm tree at (-95, 19): stopped at z 19.61, outside the trunk.
- Walked through 15 house doorways near Jerusalem: 15 of 15 entered the house; doors and interiors are not blocked by the new solids. Across all 2,596 house shells, only 3 door centre lines touch any solid (all pre-existing neighbour wall/prop overlaps).
- Sword swing at a wall: produced 8 spark particles and a clang; grace to wall works.
- Arrow fired at a wall from 3 m: stopped on the wall face at z -172.87 and stuck; `Arms.flying` stayed active. An earlier shot that stuck outside the wall line was blocked by another solid in its path.
- All 24 quays: pier centre lines clear; no quay-end or berth issue. Town centres and shell door checks unaffected except noted.
- Page loaded with no console errors; screenshot at Jerusalem start normal, HUD and minimap intact.

**Not changed:** map terrain, coast, scale, town positions, roads, journey lengths.

## Pass 82 — Gameplay item 2: wanted level

**Added `justice.js` (loaded before the tutorial and main loop, registered in `index.html`):**
- Wanted stars 0 to 5 with a clear label in the HUD under the player bars: `Wanted · N / 5 · phrase` and five star glyphs (rubric red when lit, dim when not). Label phrases: Clean·no bounty, Disturbance, Guards searching, Guards hunting, Soldiers called, Full manhunt.
- Crimes raise the level: `pickpocket` (+1, ready for item 3), `brawl` (+1), `vandal` (+1), `guard` (+1), `kill` (+2, ready for item 3). A short message shows the new level and reason; the HUD box bumps and turns red.
- Town guards and soldiers: from 2 stars, one guard spawns near the player; 3 stars two guards; 4 stars two guards and a soldier; 5 stars two guards and two soldiers. They use the existing fighter AI (`Battle.spawn`, tag `justice`): they chase, block, strike and call the player out. If a guard falls, the level rises again. Dropping below 2 stars or clearing the bounty removes them.
- Decay: after 7 quiet seconds without a guard within 30 m (or while inside a house), a timer runs; each star falls after `10 + 4 × stars` seconds. Guards left more than 44 m behind are dropped. A message says when the level falls or clears.
- Fine and bribe: a guard captain stands in every real town (67 towns including Jerusalem, plus 134 clay jars near markets). Press F at a captain for a prompt saying the fine and bribe cost. The captain offers "Pay fine" (`12 × stars`) or "Pay bribe" (`22 × stars`); either clears all stars and removes guards; not enough silver shows what is needed.
- Breaking things: clay jars near town markets are solid; a sword swing at a jar breaks it (shards, sound, optional message) and raises 1 star. A sword swing at a captain or townsperson starts a brawl and raises 1 star (2.5 s cooldown between brawl raises).
- `startGame()` calls `Justice.reset()`: clears stars, guards, timers and restores broken jars.
- `battle.js`: `playerStrikes()` checks `Justice.trySmash` and `Justice.swingAtTown` when no enemy was hit, before the wall spark check.

**Checked in the browser (Chromium tab, live game):**
- On load: 67 captains (one per real town; list matches all non-small `TOWNS` + Jerusalem), 134 jars, five star spans, label `Wanted · 0 / 5 · Clean · no bounty`.
- `crime('pickpocket')` → 1 star, label `Wanted · 1 / 5 · Disturbance`, message `Wanted 1 of 5 — Pickpocket seen`.
- `crime('brawl')` twice → 2 stars, one town guard spawned, `duel` true, foe name `Town guard`; after 6 s of stepping the guard closed to 1.7 m and struck the player (HP 100 → 84).
- 4 stars → guards list `Town guard, Town soldier, Town guard`; 5 stars → 4 guards including 2 `Town soldier`.
- Teleported far away and called `Justice.update()`: stars fell 2 → 1 → 0, guards removed, message `Wanted cleared — the trail has gone cold`.
- Sword swing at a jar: jar broke (mesh removed, solid removed), wanted 1, message `Wanted 1 of 5 — Breaking town property`; `pay('fine')` spent 12 silver and cleared stars.
- Sword swing facing a captain: wanted 1, `Brawling in town`; captain prompt appeared and F opened the dialog with `Pay fine (12 silver)` and `Pay bribe (22 silver)` buttons. At Acre, a guard spawned 11 m away, prompt showed `F: Captain of Acre — fine 24 or bribe 44 silver`, clicking Pay fine spent 24 and cleared the wanted level; the talk panel closed.
- Screenshot at Jerusalem gate with 3 stars: HUD shows three red stars, two dim stars, label `Wanted · 3 / 5 · Guards hunting`; a town guard walks toward the player; no overlap with goal text or player bars. No console errors.

**Notes for later items:** `crime('kill')` and `crime('pickpocket')` are ready for the civilian system in item 3; reputation hooks (item 4) can listen to `crime` and `pay`.

## Pass 83 — Gameplay item 3: civilians can be killed and pickpocketed

**Added `civilians.js` (loaded straight after `justice.js`):**
- **Killable civilians:** a sword swing (`Battle.playerStrikes`) that does not hit an enemy first checks `Civilians.tryHit(player)`. Ordinary townspersons in `folk` fall on one sword hit: a red burst plays, a short message shows, and `Justice.crime('kill', ..., 2)` raises the wanted level by 2 stars (which brings guards at 2+). Quest people, guard captains and town guards (`templar`) are protected from killing; a swing at them only starts a brawl as before.
- **Falling and replacement:** `crowd.js` skips AI and animation for dead folk, tips the body over (`rotation.x = -1.45`) over 0.55 s and lays it on the ground. `Civilians.update` removes the corpse after 14 s and puts a new person of the same role, faith, culture, route or standing place into town after 18–30 s (`replaced` flag on the new body). `addWalker`/`addStander` now keep the culture on each person so replacements look right.
- **Pickpocket:** `Civilians` adds a `spotSources` prompt for any pickable person within 0.55–2.2 m (not protected, not a child, not a `templar`, player on foot and outside). Prompt reads `F: pickpocket` when beside or behind, and `F: pickpocket (in front — risky)` when in front. Pressing F (or tapping the prompt) calls `attempt`.
- **Steal and notice chance:** base notice chance 0.26 from behind and still; +0.42 when the player stands in front; +0.40 when the player is moving faster than 6.2 m/s (sprint/gallop), +0.16 over 3.4 m/s; capped 0.05–0.95. If noticed: the person turns to face the player, no coins are taken, message says pickpocket seen, and `Justice.crime('pickpocket', 'Pickpocket seen', 1)` raises the wanted level. If not noticed: 2–7 silver is added to the purse (`Quests.earn`) with message `Pickpocketed N silver — nobody noticed`. Each person has a 1.4 s cooldown after a quiet steal and 8–10 s after being caught.
- `startGame()` calls `Civilians.reset()`: clears corpses, pending replacements and timers. `game.js` calls `Civilians.update(dt)` after `updateCrowd` each frame.
- `tests`: the pickpocket notice chance uses the real player speed tracked each frame; the front/speed bonuses are active even though the prompt warns when in front.

**Checked in the browser (fresh origin at 127.0.0.1:8797, Chromium tab, live game):**
- On load: 3,569 folk, 2,873 pickable, 316 protected (quest people, captains, templars). `updateCrowd` has the dead branch; `Civilians.eligibleSpot` allows all sides with front warning.
- Sword swing at a townsperson: dead = true, wanted 0 → 2, message `Wanted 2 of 5 — A townsperson is dead`. After 12 steps the body lies at `rotation.x = -1.45`. After setting `deadT = 20` and updating, corpse removed from `folk` (3,569 → 3,568); after 40 s update one replacement appeared and count returned to 3,569 with 1 `replaced`.
- Behind a stander at 1.25 m: prompt display `block`, text `F: pickpocket`, frontness -1. Forced quiet roll: silver +7, wanted 0, message `Pickpocketed 7 silver — nobody noticed`. Forced caught roll: silver unchanged, wanted 1, message `Wanted 1 of 5 — Pickpocket seen`.
- Same roll 0.4: behind passed unseen (wanted 0); in front the prompt showed `F: pickpocket (in front — risky)` and the attempt was caught (wanted 1) — front chance is higher.
- Sprint test from behind: moved at 9.0 m/s to 1.85 m behind the target with roll 0.5, picked and was caught (wanted 1) — moving fast raises the chance.
- Screenshot with the tutorial still open on the fresh origin confirmed the `F: pickpocket` prompt at the bottom; console logs empty.

**Notes:** protected or quest folk still respond to a brawl swing through item 2's rule; item 4 can attach honor/fear to the same `Justice` events and pickpocket calls.

## Pass 84 — Gameplay item 4: reputation the world reacts to

**Added `reputation.js` (loaded between `festival.js` and `justice.js`):**
- **Honor and fear** are saved in `Quests.store.rep = { honor, fear }` (0–100 each). Honor rises from fair market trades (first sale in a 12 s window: +1, or +2 for 5+ loads in one sale), completed errands (+5), jobs (+4), story chapters (+5) and festival wins (+4). Fear rises from crime through `Justice.raise` → `Rep.onCrime`: pickpocket seen +2, brawling +1, breaking property +1, killing a townsperson +4, attacking/killing a guard +4. An unseen pickpocket adds +1 fear through `Civilians.attempt`.
- **Tied to the wanted level**: every crime sets a fear floor of wanted × 4 (1 star = 4 fear … 5 stars = 20 fear), so the stars themselves make the player feared. Paying a fine or bribe clears the stars but the fear already earned stays.
- **Titles**: honor tiers are Honest Trader (10), Friend of the People (25), Beloved of the Towns (50); fear tiers are Shady Figure (10), Dreaded Rogue (22), Terror of the Roads (40). The stronger tier wins (fear on a tie); a festival title from `Cosmetics.title()` is shown when there is no reputation title yet, and joined with the reputation title when the words fit. The title shows in the reputation panel and beside the name in the top-left HUD (`Caravan Guard · Friend of the People`); a new reputation title floats `Title earned: ...`.
- **Reputation panel**: new `#reputation` box under the wanted stars (`Reputation · Honor N · Fear N · title`) with `honored`/`feared` border colours. `Rep.draw()` keeps the panel and the HUD name in step each frame.
- **Merchant prices**: `Trade` buy/sell prices and `Shop` gear prices now pass through `Rep.marketBuy`/`marketSell`/`shopPrice` (pack resale uses `marketSell` too). Honor 40 gives about 10% off buying and +10% on selling; fear 30 adds 12% to buy prices and takes 9% off sales. The buy/sell functions use the same adjusted numbers, so display and charge always match. Market screen best-destination prices use the adjusted sell price.
- **Feared player: guard follows and searches**: from fear 18 (`FEARED_AT`) and while in or near a town with wanted below 2 and the player outside/on foot, `Rep.update` keeps one `Town guard` (`Battle.spawn` tag `repWatch`, aggro 0, speed 4.7) walking to a clear spot beside and behind the player; it faces the player through Battle's turn logic. Every 28 s when within 5.4 m the guard stops the player with a message and searches the pack. The guard is removed when the player enters a building/boat/map, leaves town, reaches 2+ wanted stars (hostile guards take over), dies, or starts a new game. Killing the watcher counts as attacking a town guard (+1 wanted and +4 fear).
- **Citizens greet or avoid**: `Rep.aura()` gives an attitude to `crowd.js`. With honor 20+ and fear under 18, plain townsfolk within 4.2 m slow and turn to face the player, standers within 5.5 m turn to face, and every 14 s a nearby townsperson speaks a short greeting line. With fear 18+, plain townsfolk within 6.5 m turn and hurry away at 3.4 m/s, and every 18 s a nearby person remarks that people step out of the player's way. Quest people, captains and town guards stay at their posts.

**Hooked in existing files**: `justice.js` (`raise` → `Rep.onCrime`), `civilians.js` (quiet steal → `Rep.addFear(1)`), `trade.js` (base price split, buy/sell multipliers, sale → `Rep.onFairTrade`), `shop.js` (displayed and charged prices), `pack.js` (resale worth), `quests.js` (`advance` → `onHelp('errand')`), `jobs.js` (`complete` → `onHelp('job')`), `story.js` (`advance` → `onHelp('story')`), `festival.js` (`win` and haggling win → +4 honor), `crowd.js` (attitude movement/greeting), `game.js` (`Rep.reset` in `startGame`, `Rep.update` in `step`, `Rep.draw` in the frame draw), `index.html` (panel markup and script tag), `ui.css` (panel styles).

**Checked in the browser (fresh origin at 127.0.0.1:8798, Chromium tab):**
- Panel starts `Reputation Honor 0 Fear 0 Traveller`; no console errors.
- Prices at Jerusalem (wheat 8 buy / 6 sell neutral): honor 40 → 7 / 6; fear 30 → 9 / 5. Glass (29 / 24 neutral): honor 40 → 26 / 26; fear 30 → 32 / 21. Shop horse (110): neutral 110, honor 40 → 99, fear 30 → 123. Sell multiplier check at 55: honor 40 → 60, fear 30 → 50.
- Titles: honor 40 `Friend of the People`; honor 55 `Beloved of the Towns`; fear 30 `Dreaded Rogue`; fear 45 `Terror of the Roads`. Panel class `honored` with honor 40, `feared` with fear 30. HUD name showed `Caravan Guard · Friend of the People`. A real trade (buy 1 glass, sell 1) gave +1 honor; `onHelp` calls added +5 errand, +4 job, +4 festival.
- Wanted tie: killing a townsperson → wanted 2, fear 8; then seen pickpocket → wanted 3, fear 12. `Justice.reset()` cleared wanted to 0 while fear stayed 12.
- Unseen pickpocket (forced safe roll): +7 silver, fear 0 → 1, wanted 0, message `Pickpocketed 7 silver — nobody noticed`.
- Feared watcher at a Jerusalem street: spawned with tag `repWatch`, aggro 0, speed 4.7; placed 9 m away it followed to 3.1 m over 3 s of `step(0.05)`. Search message shown when next to the guard: `A town guard stops you and searches your pack for stolen goods — nothing found`. Cleared at wanted 2 and on reset.
- Citizens: honor 26 → attitude `greet`, greeting message `A merchant smiles: "Honoured one — fair roads to you!"`, nearby stander turned to face the player (angle difference 0 at 1.8 m). Fear 25 → attitude `avoid`, message `People step out of your way — they know your face`, nearby stander moved from 1.8 m to 3.5 m away in 0.5 s.
- Screenshot with honor 26: name line `Caravan Guard · Friend of the People`, wanted row clean, reputation box fitting between the wanted row and the goal box with no overlap. (Fresh-origin welcome card was still over the middle of the screen in the screenshot; not an error.)

## Pass 85 — Gameplay item 5: prayer times, day clock, Friday market and Ramadan nights

**Added `prayer.js` (loaded after `festival.js`):**
- **Five prayers**: Fajr 04:45–06:15, Dhuhr 11:30–13:00, Asr 15:00–16:30, Maghrib 18:30–20:00, Isha 21:15–22:45 (each window is 1.5 game hours = 30 real seconds on the 8-minute day). The module keeps the active prayer, notices each change as `Daylight.hour` moves, and ends the prayer when the window closes.
- **Time on screen**: new `#prayerHud` panel at the top right (left of the menu button) shows the 24-hour game clock, the game weekday and a short note: `Dhuhr prayer` while a prayer is active, `Friday market` on Friday, `Ramadan night` on Ramadan nights, otherwise `Next Asr 15:00`. Classes `praying`, `friday` and `ramadan` colour the border. The game week is seven 8-minute days; the offset is set so this build opens on Thursday and Friday comes next (Friday appears every 56 real minutes on the shared clock).
- **Call to prayer**: when a prayer starts and the player is within 170 m of a mosque (the 52 mosques from `mapShapes.pray` plus Al-Aqsa in Jerusalem, 53 in all), `Sound.prayer()` plays a quiet synthetic reed-flute phrase of seven soft notes with echo (oscillators only, no recorded or generated voice) and the message `The call to prayer rises from the mosques — <name>` shows. When it ends near a mosque: `The prayer is over — the shops open again`.
- **Mosques and worshippers**: each prayer clears old assignments and picks up to 8 ordinary townsfolk within 65 m of the nearest mosque (within 150 m of the player), skipping protected people, guards and the dead. Each is sent to a clear dry spot outside the mosque door (found around the door side with solid/wet/house checks). In `crowd.js`, `praySpot` walkers go to their spot at 2.9 m/s, stand facing the mosque (`prayLook`), and return to their normal route or home when the prayer ends (`praySpot`/`prayLook` deleted). During the prayer other walkers stop (`want` zero) so town life pauses briefly; ordinary business resumes when it ends. Stuck-route reversing and home relocation are skipped for worshippers.
- **Shops and markets close**: `Prayer.closed` is true during a prayer. Market trade prompts read `<town> market — closed for prayer`; shopkeeper prompts read `F: <name> — shop closed for prayer`. `Trade.open/buy/sell` and `Shop.open/buy` refuse with `... is closed for prayer`, so even an open dialog cannot trade during the prayer. When the prayer ends the normal prompts return (and Friday markets read `F: trade at the Friday market of <town>`).
- **Friday market day**: on Friday, when the player is within 125 m of a trade market (`Trade.spots`), 4 extra merchant standers appear around the scales (clear dry spots) and 6 extra walkers (townsmen, women, merchants, a child) walk short routes near the market, 10 extra people in all. A message announces `Friday market day: the square is full of traders and people` (with a 24 s cooldown). They are removed when the player leaves, the day changes or a new game starts.
- **Ramadan nights**: `Prayer.ramadan` uses the real `islamic-umalqura` Hijri month (today month 7, Rajab, so not Ramadan now) with a tabular fallback; `ramadanNight` is true from 18:30 to 04:45. On Ramadan nights near a market, the same 125 m rule spawns 3 extra merchant standers, 7 extra walkers and a ring of 6 string-post lanterns (glowing spheres) around the market; the message `Ramadan nights: the lamps stay lit and the market is busy` shows. `Prayer.override({ friday, ramadan })` is a test hook for forcing the calendar states; `Prayer.reset()` clears worshippers, extra folk and lanterns and is called from `startGame`. `Prayer.update(dt)` runs from `step` after `Daylight.update`.

**Hooked files**: `sound.js` (`voices.prayer`), `crowd.js` (worshipper walking, standing and pause during prayer), `trade.js` (closed guards on open/buy/sell, closed/Friday prompt labels), `shop.js` (closed guard on open/buy), `quests.js` (closed shopkeeper prompt), `game.js` (`Prayer.reset` in `startGame`, `Prayer.update` in `step`), `index.html` (`#prayerHud` markup and script tag), `ui.css` (HUD styles and small-screen rule).

**Checked in the browser (fresh origin at 127.0.0.1:8800, Chromium tab):**
- On load: 53 mosques (Al-Aqsa added at 50,39 for Jerusalem), initial HUD showed `13:11 / Thursday / Next Asr 15:00`, later `20:25 / Thursday / Next Isha 21:15`. No console errors.
- Before Dhuhr (held 11:24): HUD `11:24 Thursday Next Dhuhr 11:30`, not active. At 11:33 near Al-Aqsa: `active=true`, `current=Dhuhr`, `closed=true`, message `The call to prayer rises from the mosques — Dhuhr`, HUD `11:33 / Thursday / Dhuhr prayer`, class `praying`, `Sound.prayer` is a function, 8 worshippers assigned. A worshipper walked from 1.88 m to 0.43 m from its mosque spot in 3 s of crowd updates; a non-worshipper walker not in prayer moved 0.00 m. `Trade.open('Jerusalem')` said `The market of Jerusalem is closed for prayer`; `Trade.buy` returned 0 with no silver spent; the swordsmith prompt read `F: Karim the swordsmith — shop closed for prayer`; `Shop.open('smith')` refused and did not open the dialog. At 13:06: inactive, closed false, 0 worshippers, `praySpot` cleared, message `The prayer is over — the shops open again`, HUD `Next Asr 15:00`. All five windows were stepped in turn and each reported its name while active and inactive after its end.
- Friday (forced with a Friday `Date.now` and `Prayer.override`): day name `Friday`, HUD `10:00 / Friday / Friday market`, class `friday`, 10 extra folk added (folk count +10), market label `F: trade at the Friday market of Jerusalem`, message shown; turning Friday off cleared the 10 extra folk and restored the count. Later the real game clock itself rolled over to Friday and reported `day=Friday`, `friday=true`.
- Ramadan night (forced at 20:30 with Friday off): `ramadan=true`, `ramadanNight=true`, HUD `20:30 / Friday / Ramadan night`, class `ramadan`, 10 extra folk, 1 lantern group added, market label normal, turning it off removed all extra folk and lanterns. Real date check: Hijri month 7, not Ramadan.
- Closed-market prompt checked again during Dhuhr: `Jerusalem market — closed for prayer`, HUD `12:00 / Friday / Dhuhr prayer`.
- Screenshot at Al-Aqsa during Asr: top-right HUD shows `15:03 · Friday · Asr prayer`, on-screen message `The call to prayer rises from the mosques — Asr`, worshippers gathered outside the mosque; the fresh-origin welcome card was also on screen (not an error). **The prayer cue was not listened to** because the browser tab was hidden (audio suspended); only its existence and error-free call were checked.

**Notes**: the shops close for 30 real seconds per prayer (the length of a prayer window on the 8-minute day) rather than a full real minute, so the five daily prayers do not overlap one another or keep the markets shut for most of the day.

## Pass 86 — Gameplay item 6: dramatic landscape

**Changed `terrain.js` (heights only; scale, bounds, town positions, journey lengths, coast and `carto.js`/`radar.js`/`minimap-preview.jpg` untouched):**
- Added `chain(x, z, pts, w, h)`, a steep-sided jagged ridge builder used for the real mountain belts.
- **Hijaz** along the Red Sea coast: two parallel chains on the real range line, peaking near 94 m (probe at -1000,3150 was 17 m at Pass 85).
- **Zagros**: two long parallel folds along western Persia, peaking over 108–121 m (was 32 m).
- **Mount Lebanon and Anti-Lebanon**: two chains between the coast and Damascus, reaching about 112 m (was 28 m); Damascus sits on its flattened site.
- **Judean hills**: taller central spine (15 instead of 9), higher hill relief around the holy city, plus extra ridge and valley cuts outside the protected city ground.
- **Sinai**: two granite chains on the Sinai peaks, raising the range around Mount Sinai from below sea level to about 57 m, on top of the existing southern peaks.
- **Mount Ararat**: a tall isolated massif in the Armenian highlands at 5200,-5400, reaching 164 m (was 23 m).
- **Taurus and Armenian highlands**: chains along the Taurus wall and Anti-Taurus line in Anatolia.
- **Dead Sea rift and eastern tablelands**: Gilead, Moab, Edom and Hauran raised (plateau 36 m, heights up to about 80 m around Moab/Edom), steeper wadi cuts and a steeper rift wall remain.
- **Dunes**: Nafud dunes (up to about 14 m extra) and tall sharp Rub al Khali dunes (up to 24 m extra, probes about 41–50 m).
- **Nile valley**: low desert shoulders beside the floodplain and higher Eastern Desert hills toward the Red Sea.
- **Rocky mesas**: flat-topped stepped mesas in the dry south and east, with rocky cliffs along the rift and wadi cuts.
- Existing safeguards kept: the coast height clamp still runs first, lakes and rivers are carved after, every SITES town is levelled at its own height, graded roads blend in after, and wadis still cut the eastern tablelands.

**Changed `land.js`:**
- High ground above 30 m blends toward bare rock (50% by 78 m) and caps above 88 m blend toward pale snow (82% by 132 m). This makes the new peaks visibly rocky and snowy from a distance without changing level towns (highest town is Tabuk at 72.8 m).

**Checked in the browser:**
- Same full terrain audit run on the new build and on a clean copy of the Pass 85 terrain in a second tab: results are identical for all towns, roads and quays. 81 SITES towns: all dry; Qatif shows the same pre-existing 1.3 m centre gradient as before (unchanged). 58 HIGHWAYS checked every 8 m: 32 wet samples at the same two river/coast crossings as before (road 23 near Babylon, road 26 near 9080,2532 — unchanged from baseline, not introduced here), max slope 1.15 unchanged. 24 QUAYS: all ends dry and all berths wet; the same 4 quays (Alexandria, Jeddah, Basra, Hormuz) have the same pre-existing short wet line between town centre and quay edge as before (unchanged from baseline).
- Maximum terrain probe heights now: Hijaz 93.8 at (-1000,3150); Zagros 108.0 at (8500,-1200) and 121.5 at (9200,1550); Mount Lebanon 111.7 at (1920,-2800); Mount Ararat 164.3 at (5200,-5400); Sinai 57.0 at (-2410,2820); Moab 79.6 at (1300,400); Rub al Khali 41.1 at (1500,6500); Nafud 29.5 at (300,3800). Town site heights range -16.1 to 72.8 m.
- Visual check by rendering the real 3D scene from six viewpoints (Zagros foothills, Ararat massif, Hijaz, Lebanon, Sinai and Moab cliffs): tall rocky ridges dominate the horizon; Ararat, Zagros and Lebanon show pale snow caps; Sinai shows red-orange granite; the Rub al Khali/Hijaz views show long dunes and ridges.
- Full in-game map opened with `mapOpen=1; drawMaps()`: the 2,562×1,440 map canvas rendered for the whole region with all labels, town markers, rivers, coast and relief with no errors, and a capture was checked. No changes were made to the map paint files.

**Result:** dramatic relief is in the same world at the same scale, coast, roads and towns; all town/road/quay results match the baseline, so nothing was blocked or drowned.

## Pass 87 — Gameplay item 7: enterable buildings and break-in

**Enterable buildings**
- Every walk-in building now has a real shell in the same world: doorway, walls, floor, roof and furniture. `Doors` now builds one door for each of the 2,624 shells (up from 2,587 at Pass 85); there is no loading and no teleport for these buildings.
- Converted seven stone landmark compounds from solid blocks to real `cell()` rooms with doors and interiors in `landmarks.js`: Genoese/Venetian **fondaca**, **soap works**, **glass works**, **pottery works**, **bath houses** (with indoor pool and benches), and **spring houses** (with indoor basin). `cell()` in `towns.js` gained an optional material `kind` so these rooms keep their stone walls and are registered as shells.
- Opened the **serai** main gate: the gatehouse is now two side piers and a lintel over a 3.4 m opening, and the blocking panel was removed, so you walk through the gate into the courtyard and arcades. The courtyard well and arcade solids remain.
- The old flat door panel/black rectangle on converted landmarks was removed; the new hinged door leaf and opening come from `cell()`/`Doors`.
- **Left out (no sensible inside):** city walls and gates; keeps, fort towers, minarets and pigeon towers (solid towers/walls only); water tanks, cisterns, wells and pools; open fish markets; ruins, theatres, pillar streets, tents, norias and bitumen pits; rock-cut tombs and the Khazneh; the veiled house in the Meccan sanctuary (open court only by design). All ordinary houses, shops, apartments, halls and the converted landmark compounds are enterable.

**Locked doors and break-in (`doors.js` rewritten)**
- Ordinary house shells (`s.sides.length > 0`, 1,958 doors) lock at night (game hour >= 19.5 or < 5.5) unless the house is owned by the player (`Homes.mine`). Daytime doors stand open.
- Locked doors show a closed wooden leaf and add a solid blocker so the player cannot walk through. Walk up to the door and a spot prompt appears: **“F: break into this locked house”**.
- Forcing a locked door opens it, keeps it forced for the night, and raises the wanted level by 1 (`breakin`) with a shouted warning. Entering a non-owned house at night or after forcing stays clear for 1 second, then the householder shouts, calls the guards and shoves the player out to a clear outside spot; that adds +1 wanted (`trespass`) and re-locks the door.
- Inside any non-owned house, a prompt offers **“F: take something from this house”**. Taking gives +6 silver once per game day, raises wanted +1 (`theft`), sounds the alarm, and after 0.35 s the householder shoves the player out and calls the guards (+1 `trespass`).
- The player's own house is exempt from night locks and shove-out. `Doors.reset()` clears all locks, blockers, forced flags, alarms and loot marks; it is called from `startGame()`.

**Checked in the browser (fresh origin, loaded game):**
- `shells.length` = 2,624 and `Doors.list.length` = 2,624; 1,958 home doors and 666 open/workshop doors. Daytime: 0 locked home doors, 0 blockers. Stone-material shells remain (1,004).
- Night (`Daylight.hold(22)`): nearest home door locks (`locked: true`, solid blocker present); prompt label reads exactly `F: break into this locked house`.
- Forcing the door: wanted +1, `forced: true`, door unlocked, blocker removed. Entering and waiting >1 s: shoved outside (`inHouse` false after the second update), wanted +1 more, door re-locked with blocker. Position returned to outside the door.
- Daytime inside the same house: prompt reads `F: take something from this house`; taking gave +6 silver, wanted +2 total after the alarm shoved the player out; door stayed unlocked in daylight.
- Ownership exemption tested with a sale-house door: with ownership set, at night `locked: false`, no blocker, `owned: true`. `Doors.reset()` left 0 locked, 0 blockers, 0 forced.
- Prompt source scan across all systems completed without errors. No JS syntax errors in `doors.js`, `towns.js`, `landmarks.js`, `game.js`.

## Pass 88 — Gameplay item 8: smarter camels and followers

**New `companions.js` (loaded before `shop.js`)**
- Camera corridor: every companion tracks its distance from the camera-to-player line. `spot()` chooses a place beside and a little behind the player that is out of that corridor, clear of doors (1.7 m), buildings, water, homes and other crowd camels. It keeps the previous spot as a preference so a companion does not flip across the camera line when the player turns.
- `step()` steers in 14 directions around solids, rocks, trees, stalls, walls, water, doors and other camels; if it is near or inside the camera line it first walks outward, away from the camera. It never moves into a point inside `insideSolid` or the camera corridor.
- `inFight()` detects `Battle` fighters near the player or an active duel.

**Pack camel, escort merchant and job followers (`jobs.js`)**
- Followers now hold a side/behind offset (person 2.4/2.2; cargo camel 3.2/2.2) and use `Companion.step`, with speed boost when catching up (up to 13.5 m/s) and a clear catch-up spot if left more than 150 m behind. They steer around buildings, rocks, trees, market stalls and other camels instead of walking straight through them.
- Doorways: while the player is inside a house, followers move to and wait at a parked spot outside that is clear of doors and the camera line.
- Fight: when a fight or ambush starts, the camel and merchant back away to a 5.4 m side / 3.0 m rear spot, out of blade reach and out of the camera.
- Reload bug: `restore()` already runs at `startGame`; added a lazy `makeFollower(a)` in `Jobs.update` whenever an active escort or cargo job has no follower, so a job never runs without its camel. Verified by accepting a cargo job, saving, reloading the page and finding the active job "Cargo run to Ramla" with `Jobs.follower.kind === 'camel'` at the start point.

**Riding camel and horse (`shop.js`)**
- Dismounting and `reset()` put the mount beside the player using the camera-safe, door-safe spot.
- Calling (`H` / `Shop.toggle`) now uses `Companion.step` and runs around obstacles instead of sliding straight or warping sideways; it comes from 22 m in 1.55 s, stops at the rider's side and waits there. Very far mounts (>140 m) catch up at a clear side spot.
- In a fight a nearby camel or horse steps away to the 5.4/3.0 side spot and stays clear of the camera and blades.

**Checked in the browser with the rebuilt game:**
- Pack camel walking a full circle in open ground: 0 frames inside a solid, 0 door hits, minimum distance from camera line 2.53 m, max 3.7 m from the player, end distance 3.5 m. (Earlier test on a walled circle was mismatched; open-ground test is clean.)
- Pack camel during a forced fight/duel: minimum lateral offset 3.0 m, max 4.5 m away, minimum camera-line distance 3.05 m — it backs out of camera and blade reach.
- Steering around a real house: starting 8.2 m from a target behind the house with the straight path blocked by walls, `Companion.step` reached the target (distance 0) without ever entering a solid.
- Riding camel called from 22 m: arrived at 1.55 s, stopped 2.58 m away, minimum camera-line distance 2.54 m, 0 solid hits, not near a door. Fight: max distance 4.9 m, minimum camera-line distance 3.0 m.
- Reload restore observed after a full page reload while the cargo job was active.

## Pass 89 — Gameplay item 9: the polish list

**Enemy brains (`battle.js`)**
- **Circle:** waiting enemies now keep circling the defender at a 3.1 m ring (55% speed) and flip direction at random; hurt enemies hold a wider 2.85 m ring.
- **Block:** shield users raise guard against an incoming swing with the old `guard` chance; a hurt fighter guards more often and from further away (2.9 m, ×1.35 chance, capped 0.9).
- **Back off when hurt:** any blow that takes an enemy below half health sets a retreat timer. While retreating they walk away from their target (up to 6.2 m), keep their shield toward the foe, and guard incoming swings. Below 28% health the retreat lasts longer.
- **Shout for help:** the first time an enemy drops below half health (and at most every 12 s) they shout. Nearby idle enemies of the same band within 34 m join the fight with `engaged = true` and a short attack delay. The HUD message reads e.g. “Test Bandit shouts for help!”.

**Multiplayer smoothness (`net.js`)**
- Remote players use faster interpolation (12/s position, 16/s turn) while keeping the 8 m snap guard; name tags over heads already existed and stay.
- Guests now try to rejoin once when the leader's link drops (1.6 s delay, “X dropped out — trying to reconnect…”); PeerJS disconnected transport still auto-reconnects.

**Horizon and sky (`world.js`, `daylight.js`)**
- Fog pushed back from 50–470 to 55–540 (HD 75–720), so the land runs farther before it fades into the horizon haze; land tiles already build out to `fog.far + 40`.
- Sun path was already clock-driven (east to west); the moon now travels across the night (sunset to sunrise arc) instead of sitting fixed.
- Stars slowly wheel with the clock: new `starTurn` sky uniform rotates the star field through 2π per day (same shader used for environment reflections).
- Verified probe vectors at 8, 12, 17, 19, 22, 2 and 5.5 h: sun/moon vector moves continuously through the night (19 h x 0.80 → 22 h x 0.39 → 2 h x -0.37 → 5.5 h x -0.83); `starTurn` runs 2.09 → 3.14 → 4.97 → 5.76 → 1.44 rad and star strength 0/0.06/0.89/1/0.62.

**Camera bob (`game.js`)**
- While mounted on a horse or camel and moving, the camera gets a gentle vertical bob (0.055 m) and small side sway (0.025 m), scaled by mount speed, faster on a horse than a camel. Aim is set before the bob, so the horizon breathes without swinging the view.

**Wind (`polish.js`, `land.js`, `world.js` cloth)**
- New `Polishing` module `Polish` updates every frame: 170 drifting sand particles blow along `Wind.now()` direction and swirl, stronger in gusts; cloth material gets a vertex wind wave so banners, awnings and tent cloth ripple; plant sway clock (`breeze`) now speeds up with wind force; crowd robes already flutter with `cloth.js`.
- Sand ripples: a tiled ripple decal sits under the player only on sand ground (`Sound.ground === 'sand'`), aligned with the wind. Verified visible at Rub al Khali (1500,6500) and Nafud (300,3800), hidden on earth/stone.
- Mud: dark mud patches placed beside each built spring house (17 found, 7.5×5.5 stone shells); checked count 17.
- Footprints: pooled 44 fading prints, placed every 0.52 m behind the player, left/right alternating, fading over 7 s; 44 visible after a short walk in the check.
- Ground cobbles/paving were already textured in `world.js` (`cobble` map) and stay.

**Crowd variety (`crowd.js`)**
- Added `elder` townsfolk (shorter stride scale 0.92, longer robe, faith headwear) in both the HD and light person builders; 28 elders present in the city check; elders also walk the country roads.
- Rich merchants wear brighter dyed robes and trim; poorer townsfolk, women and pilgrims wear muted earth colours.
- Short speech bubbles over nearby townsfolk (new canvas sprite pool in `polish.js`, 10 short phrases like “Peace be upon you”, “Fresh water here!”), shown every few seconds and fading in 3 s; 2 bubble sprites were live in the check.

**Money feedback (`quests.js`, `ui.css`)**
- The purse now counts up and down instead of jumping: exponential count at 5.5/s with a minimum step of 1, and green/red flash classes (`coinUp` / `coinDown`). Checked: starting 140 → after +40 read 144, then 163, then 180; after spending 25 read 178, then counted down to 155.

**Gamepad (`gamepad.js`, `index.html`)**
- Polls the first connected gamepad every 16 ms. Left stick / D-pad walk (`KeyW/S/A/D`), right stick turns the camera, LB/LT hold block (`K`), RB/RT hold run (`Shift`), A interacts (`F`), X attacks (`J`), B dodges/jumps (`Space`), Y mounts (`H`), Back opens the map (`M`), Start opens the menu (`Escape`). Shows short connect/disconnect messages. Browser emulation check: stick up set `KeyW`, A fired `KeyF`, X fired `KeyJ`, stick release cleared `KeyW`. Added a help-table row.

**No errors in browser console** on the rebuilt fresh origin; all new scripts loaded (`polish.js`, `gamepad.js`).

## Pass 90 — Gameplay item 10A: player requests

**What was added (`net.js`, `index.html`, `ui.css`)**
- New **Ask a player** panel (`R`, or the **Ask a player (R)** button in the friends panel). It lists party members and sends: trade, duel, share errand or story, come to me, visit my home. It also has a **Join party by friend code** section.
- **Requests between players:** each request has a random id; directed messages (`req`, `reqres`, `reqTimeout`) are relayed through the party leader like duels. The receiver sees a top-centre prompt: “<Name> wants to trade with you”, with Accept (Enter) and Decline (Backspace) buttons and a live countdown. Only one incoming request is held at a time; a second one gets a “busy” decline.
- **Accepts:** trade shows an agreed note; duel starts the existing friendly duel; errand/story sends the current goal and marker, the receiver gets a town-crier note and a GPS waypoint; come-to-me drops a GPS waypoint at the sender; visit-my-home makes the receiver share their room only when they are inside their own home (otherwise the sender is told they are not home) and the sender calls `Homes.visit(share)`.
- **Auto-cancel:** incoming and outgoing requests time out after 20–21 seconds. Both sides show a small timeout message, the prompt closes, and the other side is told through `reqTimeout`.
- **Join-party ask:** a friend with a code connects to the host over PeerJS with `metadata.ask` and their name. The host sees the same kind of prompt (“<Name> asks to join your party”) and gets 20 seconds to accept or decline. Accept sends `joinYes`, then the normal `join` flow connects; decline sends `joinNo` and the requester sees declined, closed, full or no-answer.

**Tested with two real browser tabs over the live PeerJS broker**
- Guest used `Net.askJoin` with the host's friend code; host prompt showed “Caravan Guard asks to join your party” with 20 s timer. Host accepted; host became leader with 1 link, guest became guest and saw “Caravan Guard is with you”.
- Host sent trade; guest prompt showed “Caravan Guard wants to trade with you”. Guest accepted; host saw “Caravan Guard agreed to trade with you”.
- Host sent duel; guest prompt showed the duel ask. Guest declined; host saw “Caravan Guard declined”.
- Host sent come-to-me; both timers counted down (checked manually with `Net.update(0.033)` because background tabs pause animation frames). After 20 s, guest showed “Caravan Guard's request timed out” and prompt hid; host showed “Your request to Caravan Guard timed out” and outgoing request cleared.
- Ask panel listed the party member in its target select; `net.js` syntax check passed and no console errors appeared.

## Pass 91 — Gameplay item 10B: chat

**What was added (`social.js`, `net.js`, `ui.css`)**
- **Chat tabs:** All, Party, Direct, Nearby. A **Send to** selector in the chat form lists Everyone and each party member. Sending with a player selected sends a direct message to that id only; the log marks it “(direct)”, the toast also shows direct, and a Direct tab filters those messages. Party and nearby channels are kept; nearby messages use the `local` tab through the leader.
- **Talk bubbles over heads:** chat text now sets the sender's overhead words for about 3 seconds. A separate `bubble` message carries quick-chat text to the party (or to one target for a direct message). When muted or blocked, the bubble and typing note for that player are hidden.
- **Typing indicator:** typing in the chat input sends `typing { on }` (refreshed every 1.4 s while typing, stopped after 2.2 s idle, on send, or on chat close). The leader relays it and updates its own peer state. The chat header shows “<Name> is typing…” or “<Name1>, <Name2> are typing…”.
- **Mute and block:** names are stored in `localStorage` (`holy-land-muted`, `holy-land-blocked`). Mute hides that player's chat, bubbles and typing notes in this client's views. Block also hides them and makes this client auto-decline requests and join-party asks from that name. Each chat row shows Mute/Block buttons; the chat footer lists every muted and blocked name with Unmute/Unblock buttons.
- **Quick chat:** six buttons in the chat panel send Greet (“Peace be upon you”), Help (“Help me here!”), Wait (“Wait for me”), Follow (“Follow me”), Thanks (“Thank you!”) and Look out (“Look out!”). Each sends chat plus an overhead bubble and a local floating line.
- **Chat helpers:** `Net.members()` returns party ids and names for the selectors; `Net.state.players` now also reports `words` and `typing` for debugging.

**Tested with two live browser tabs (PeerJS broker, fresh origin on port 8811)**
- Guest asked to join by code; host accepted; party links = 1.
- Guest opened chat, Send to listed “Caravan Guard”; guest sent a direct message “Secret hello”; host log showed one direct message, host player `words` became “Secret hello”.
- Guest typing produced host `typing: true` and header “Caravan Guard is typing…” (checked while the guest repeated `Net.typing(true)`).
- Host sent “Party hello” and quick line “Look out!”; guest log got both as party messages, bubble `words` became “Look out!”, and guest tabs were All/Party/Direct/Nearby with six quick buttons.
- Guest muted host: host's next message “After mute” was not added to guest log. Guest un-muted and blocked host: host's come-to-me request was auto-declined and cleared from host's outgoing list (host saw “busy with another request”).
- Guest sent “Nearby talk” with Nearby tab selected; host received it as `local` with overhead bubble.
- `net.js` and `social.js` syntax checks passed; no console errors on the new build.

## Pass 92 — Gameplay item 10C: party, handover and friend list

**What was added (`net.js`, `index.html`, `ui.css`)**
- **Leader handover:** `leaveParty` on a leader with guests sends `becomeHost` to the oldest guest (`links` insertion order) and `handover` with the new leader's name and peer id to the other guests before the old links close. Links now close after 140 ms so those messages can leave.
- The promoted guest runs `leaveParty` on their old guest state (own errands reset, visitors leave), becomes `role = 'leader'`, and shows “You now lead the party (OldName left)” in the message line and a Town crier chat note. Other guests see “OldName left the party. NewName now leads — rejoining NewName…”, get the same persistent Town crier note, and after 700 ms reconnect to the new leader's peer id with the normal friend-code join. A `handed` flag stops their old-host link close from starting the usual old-leader reconnect.
- **Open party setting:** new checkbox **Friends may ask to join my open party** in the friends panel, saved as `holy-land-open-party` (`1` open by default, `0` closed). The host's join-ask handler rejects asks with `joinNo { why: 'closed' }` when it is off, and says “Your party is open/closed…” when toggled. A new **Ask to join open party** button uses the pasted friend code and name (same `Net.askJoin` handshake as 10A).
- **Friend list:** the account roster rows already showed online/away/with friends/in your party and Add friend/Unfriend + Invite; each row now also has a **Block/Unblock** button backed by `Social.toggleBlock`. Blocked rows show state `blocked` and hide the Invite button. The list key includes block flags and the open-party setting so rows redraw when they change.
- **Request reasons:** blocked requests now return `why: 'blocked'` and the sender sees “… cannot receive your request”; join-ask blocked/closed/busy reasons are mapped to clear messages.
- `Net.state` now includes `host` (the current host id) for checks.

**Tested with live browser tabs (PeerJS broker)**
- Three fresh tabs on port 8812: host + two guests joined through join asks (links 2 on host; each guest links 1 with two players visible). Open-party checkbox was unchecked on the host and saved `0`; guest ask got “Host's party is closed to asks”. It was checked again and saved `1`; guest asked again and host accepted, links became 2.
- Host left the party. After about 6 s, guest 1 was `role: leader, links: 1` (empty host) and guest 2 was `role: guest, host: <guest 1 peer id>, links: 1`; the party stayed together. Both saw the usual joined message after reconnecting.
- Fresh build on port 8813, two tabs: after host left, guest showed message “You now lead the party (Caravan Guard left)” and Town crier note “Caravan Guard left the party. You now lead the party.”, with `role: leader`. `net.js` syntax check passed.
- Not tested live: signed-in account roster rows (add/remove friend, online states and row Block button) because the local account server at port 8797 is not running the studio API on this machine; the row logic was reviewed and syntax-checked only.

## Pass 93 — Gameplay item 10D: multiplayer notes

- Added `MP_NOTES.md` in the project root with three honest lists: what works now, what can be added without a server change, and what needs a server change. It names the client files involved (`net.js`, `social.js`, `account.js`, `homes.js`, `battle.js`, `jobs.js`, `companions.js`, `game.js`, `index.html`, `ui.css`) and records that the account server itself is not in this repository and is called at localhost port 8797 / the render URL in `account.js`.
- Covered current PeerJS star parties (up to 4), account-server roster/invites/friends, 10A requests, 10B chat and mute/block, 10C handover and open-party asks. Server-change list covers public shared worlds, server-side friend/block/presence, seamless host migration without reconnects, TURN/relays and larger parties, secure trading/property, offline messages, moderation and server-persisted account data.

## Pass 94 — Fresh-reload playtest of gameplay items 1–9 and fixes

**Played on a fresh origin (`http://127.0.0.1:8814`), then fixes verified on a second fresh origin (`http://127.0.0.1:8815`)**
- **Boot and first job:** clicked Create your character, Enter the World and Take my first job, skipped the tour. Starter job active: “Deliver the parcel to the Jerusalem market”; 90 silver, 0 wanted, Traveller. Walking with W crossed David's Gate (place banner changed) and moved 7.2 m in 30 frames.
- **Collision:** sprinting into a house wall stopped at about [-104.2, -4.2]; the same held at a doorway approach and inside the entered house. Walking east from the street through the grocer's doorway reached the room centre ([-75, 2.9], room 7 × 6 m) without clipping.
- **HUD, time and prayer:** wanted label read “Wanted · 0 / 5 · Clean · no bounty”; the reputation panel showed Honor 0 / Fear 8 / Traveller at night, then Fear 10 / 12 and the title changed to “Shady Figure”; after finishing the starter job Honor reached 4 and the job cleared. Clock read 21:31 Tuesday / Isha, then 10:30 Wednesday / Next Dhuhr 11:30. Holding 12:00: HUD note “Dhuhr prayer”, `Prayer.active` and `Prayer.closed` true, message “The call to prayer rises from the mosques — Dhuhr”; at the Jerusalem market the prompt read “Jerusalem market — closed for prayer” and F said “The market of Jerusalem is closed for prayer”. At 13:30 the message read “The prayer is over — the shops open again”. Isha also fired in real time on the fresh tab and its call-to-prayer message appeared. On the fresh tab near the market, stepping from 10:00 (HUD note “Friday market”) into Dhuhr assigned 8 townsfolk to prayer spots by the Al-Aqsa door; their distance to the door fell from 1.4/4.3/6.6 m to 0.4/0.4/2.2 m in 30 frames (2 arrived), while a nearby walker not heading to prayer moved 0.00 m.
- **Pickpocket and civilian kill:** behind a civilian at [-139.36, 12.5] the prompt read “F: pickpocket”; two quiet steals added +7 and +2 silver and Fear +1 each with “Pickpocketed 7 silver — nobody noticed”. A caught pickpocket raised wanted 1 with “Wanted 1 of 5 — Pickpocket seen”. A sword click on a townsperson raised wanted 2, Fear 8, label “Wanted · 2 / 5 · Guards searching”, spawned a town guard at 2.9 m and the guard struck HP 100 → 47.8. Paying the fine through the captain's real button (24 silver) cleared wanted to 0, removed the guards and showed “Fine paid (24 silver) — wanted cleared”. Decay away from guards also worked: with wanted 2 after theft and the player far out in the desert, 45 one-second `Justice.update` ticks lowered it to 1 at 24 s (“Wanted lowered to 1 of 5 — the trail grows cold”) and to 0 at 38 s (“Wanted cleared — the trail has gone cold”), with the HUD stars following and 0 guards left.
- **Houses and shops:** in daytime walked from the street into a house at [-101, 1.5]; prompt “F: take something from this house”; F gave +6 silver, wanted 1 and “You slip a few coins…”; 0.35 s later the householder shouted and shoved the player out to [-105.1, 1.5] with wanted 2. At night (21.5 / 23.0) home doors locked, prompt “F: break into this locked house”, F forced the door (unlocked, forced) and raised wanted 1; walking in and waiting 1 s produced the shove-out, wanted +1, door re-locked. Walked into Yusuf the grocer's shop and pressed F: dialogue opened with “Your pack and selling” and “Leave”; choosing pack/selling opened the pack and selling panel inside the dialogue. No loading screen or teleport for either building.
- **Followers and camels:** the starter pack camel followed through town, parked clear of the house door while inside (about 5 m from the player and out of the camera line), came around the building when the player was blocked, and after the camel ride on sand caught up from 39 m to 18 m in 2 s (camera distance 28 m → 10 m). Pressing H called the riding camel from 1065 m away, and pressing H beside it mounted it; riding on sand moved 59.4 m in 2 s at sprint, with the camera pulled back to 12.4 m and the follower catching up; dismounting set the camel 2.97 m beside the player. On the fresh tab, calling from 203 m away put the camel 3.07 m from the player and the next H mounted it; W moved it 3.71 m in 5 frames. In town, dismounting at the Jerusalem market and calling from David's Gate (110 m away) walked the camel along the street to 2.67 m from the player, and the next H mounted it. After finishing the starter job the pack camel follower was cleared, and arriving at the market completed the job with “Job done: Deliver the parcel to the Jerusalem market  +36 silver” and Honor 4.
- **Landscape:** rendered the real scene to a JPEG and inspected it: Jerusalem at 10:30 shows the paved street, stone houses, market stalls, townsfolk, Dome of the Rock and blue sky; the Rub al Khali at 10:30 shows tall golden dunes, sand ripples, drifting sand specks, the rider on camelback and the pack camel, with a normal sky. (The hidden test tab ticks with manual `step(0.05)`, which does not run `frame()`'s sky, ridge and `Land.update` calls; after calling those for the screenshot the scene matched the visible game. No game-code change was needed.)
- **No console errors** were captured on either playtest tab.

**Bug found and fixed — a called mount stopped out of reach (`shop.js`)**
- When H called a mount, `Shop.update` passed the mount's old far position as `prev` to `Companion.spot`. The candidate list was sorted by closeness to that old position, so from the west/side it picked the 5.53 m fallback spot instead of a 3.07 m spot beside the player. The mount halted there, outside the 3.2 m mount range; pressing H again set `coming` and whistled, but the same spot was chosen, `dtSpot` stayed near zero, and the camel never moved, so the player could not mount. With the pack camel also present the two camels stood on the same spot.
- Fix: the two recall spots in `Shop.update` (normal approach/arrival and the blocked alternate side) now call `Companion.spot` without the stale `prev` position, so the camel takes the nearest free side spot (measured 3.07 m away) and the next H mounts it. Dismount, follower parking and the fight back-off still use their earlier spot logic.

**Bug found and fixed — break-in shouts were overwritten (`doors.js`)**
- `Doors.force` and `Doors.steal` called `say()` before `Justice.crime`, and `shoveOut` also called `say()` before `Justice.crime`. `Justice.crime` → `raise` immediately replaced the message with “Wanted N of 5 — …”, so the player never saw “You force the locked door — a voice inside shouts…”, the theft line or the householder's shout; only the wanted text and float label appeared.
- Fix: call `Justice.crime` first in `force`, `steal` and `shoveOut`, then `say()` the shout/steal line. The wanted HUD still updates on the same tick. Verified on the fresh tab: forcing shows “You force the locked door — a voice inside shouts “Thief! Guards!”” with wanted 1; taking shows the slip line with wanted 1 and +6 silver; shove-out shows “The householder wakes, shouts “Get out! Guards!” and shoves you out” (or the Thief variant) with wanted 2, and the player lands outside.

**Not fixed / not tested**
- Nothing broken was left unfixed from items 1–9 on this playtest.
- Not live-tested here: the account-server parts of item 10 (signed-in friend roster rows, add/remove friend, presence) because the studio account API is not running on this machine; this is already recorded in Passes 92–93 and `MP_NOTES.md`. Friday-market and Ramadan overrides were covered by Pass 86/87 checks, not repeated on the fresh tabs; the live clock crossed Isha naturally and Dhuhr was checked by holding 12:00.

## Pass 95 — Two-window co-op check (items 1–5) and fixes

**Played with two browser windows on `http://127.0.0.1:8816/index.html`: normal tab Amin (host) and incognito tab Layla (guest); fixes then rechecked on a fresh origin `http://127.0.0.1:8817`**
- **1. Join and movement:** Layla asked to join Amin's open party with the friend code and name. Amin's prompt read “Layla asks to join your party · 20s”. Decline sent “Amin declined your request to join”; a second ask accepted via the real Accept button and both became linked (`role: leader` Amin, `role: guest` Layla, links 1 each), each seeing “is with you”, the party HUD and the other's name tag over their head (host screenshot at David's Gate showed Layla's name tag at her position above the archway). Sampled movement in small steps showed both seeing each other move in about 0.1–0.2 m frame increments with no snaps or rubber-banding.
- **2. Requests:** Every request was sent through the Ask panel (`R` / `#askOpen`) and checked with the real prompt and buttons. Prompt text named the sender and action: “Layla wants to trade with you”, “Amin challenges you to a friendly duel”, “Amin wants to share their errand or story with you”, “Layla asks you to come to them”, “Amin asks to visit your home” and “Layla asks to join your party”, each with “From … · 20s”. Decline worked for every kind (“You declined …” / “… declined”). Accept worked for trade (“Trade agreed with …” / “… agreed to trade with you”), duel (duel state on both sides, foe HUD, ended with G as “You end the duel” / “The duel is over”), share errand (Town crier log “Amin shared: Job: Deliver the cargo to Jerusalem market …”, GPS marker “Shared by Amin”), come to me (GPS “To Layla”, “Waypoint set to Layla” / “Amin is coming to you”) and join party. Visit-home accept without an owned home gave the intended lines “Be inside your own home to invite visitors” / “Layla is not inside their home”; the accept-with-home path was checked with an owned apartment in Pass 96 below. A trade request and a join ask left unanswered cancelled themselves after about 20 s via the timers: prompts hid, receiver saw “…'s request timed out”, sender saw “Your request to … timed out”, and the join ask sender now sees “Amin did not answer — the ask timed out” after the wording fix below.
- **3. Chat, bubbles, typing, mute, block, quick lines:** Enter opened the chat panel with All/Party/Direct/Nearby tabs, Send-to list, six quick buttons and Emotes. A direct message from Layla to Amin arrived only as a direct row on Amin with the sender name; quick lines Greet, Wait, Thanks and Look out arrived as Party messages and as words over Layla's head; typing in Layla's input showed “Layla is typing…” on Amin (89 of 99 sampled steps true) and cleared after sending. Muting Layla from her chat row hid her rows, showed “Layla is muted” and removed the Unmute control in the footer; unmuting restored rows and messages. Blocking showed “Layla is blocked”, hid her rows and auto-declined her come request with “Amin cannot receive your request” and no prompt on Amin; Unblock/Unmute restored rows, chat and requests. Both local lists saved per browser tab (`holy-land-muted`, `holy-land-blocked`).
- **4. Leader window close and rejoin:** On the fixed build, Amin (leader) fired `pagehide` (the close/reload handler); after the message round-trip Layla was `role: leader`, `links: 0`, host empty, with message “You now lead the party (Amin left)”, Town crier note “Amin left the party. You now lead the party.” and room line “Party: Layla…”. Amin then reloaded, re-entered as Amin, asked Layla with her code and accepted her prompt “Amin asks to join your party”; both showed links 1 and the party line again. In a second check Layla was leader and reloading her tab gave Amin the same handover messages and role leader (“You now lead the party (Layla left)”, Town crier note, room “Party: Amin…”).
- **5. Running together in town and desert:** Drove both tabs together for about 70 s each (a manual 0.05 s step every 100 ms with W held, turning at set X bounds; town from [-178, 12.5] east along David Street, desert from [1200, 6500] east on sand). Town: 710 samples on each client, local max step 0.24 m, remote changes 708/710 and 709/710, max remote step 1.3 m once (start catch-up) and 0.4 m on the other, no >6 m jumps, no remote stale gap over 2 s, 0 samples inside a solid. Desert: 733 samples each, local max step 0.24 m, remote changes 728/733 and 732/733, max remote step 0.3–0.4 m, 0 jumps, 0 stale gaps, 0 samples inside a solid. In town both then walked west into the wall line at z=-4.2 and stopped at x=-115.03 with 0 samples inside a solid.

**Bugs found and fixed (`net.js`)**
- **Mute/block leaked overhead chat words.** `Social.receiveChat` hid muted or blocked chat rows, and bubble/typing handlers checked the silence list, but chat handlers set the remote player's overhead `words` unconditionally (leader branch and guest-to-guest path checked only `isBlocked`, and the fromLeader chat path also checked only `isBlocked`). So muting Layla hid her rows but her quick chat still appeared over her head on Amin. Fix: all three chat receive paths now use the shared `silenced(name)` check (mute or block) for both `Social.receiveChat` and `words`; direct messages and relayed chat obey mute too. Verified live: with Layla muted, her Wait quick line, direct message and typing did not change Amin's rows, overhead words or typing line; after unmute, Look out appeared in chat and over her head. With Layla blocked, her Thank you quick line did not change Amin's words or rows.
- **Closing the leader's window did not hand over the party.** `pagehide` only called `peer?.destroy()`; no `becomeHost`/`handover` was sent, so the guest sat on the dead link or the party ended. Fix: `pageLeave` on `pagehide` now calls `leaveParty()` first for a leader with guests (which sends `becomeHost` to the oldest guest and `handover` to the rest), then destroys the peer after 300 ms so the messages can flush. The becomeHost promotion code is now one `promote(old)` helper with null guards, and if a two-player leader link closes with no message at all, the sole remaining guest promotes themselves after a 500 ms grace, showing the same “You now lead the party (… left)” line and Town crier note. Verified with `pagehide` dispatch and real tab reloads: handover messages, role changes and messages matched, and the reloaded former leader rejoined with the friend code.
- **Join-ask timeout said “declined”.** The host sends `joinNo { why: 'timeout' }` when a join ask expires, but the guest mapped every unknown reason to “X declined your request to join”. Fix: map `timeout` to “X did not answer — the ask timed out”. Verified live: after the host timer ran out, the host saw “Layla's request timed out” and the prompt closed, and Layla saw the new timeout line instead of “declined”.

**Not live-tested / still needs the account server**
- Signed-in friend roster, add/remove friend, presence and account invitations were not live-tested because the studio account API at port 8797 is not running on this machine; see `MP_NOTES.md`.
- Visit-home accept with an owned home was verified in Pass 96 below; the refusal path without a home was verified here.
- In a 3–4 player party, a leader browser crash that loses the `pagehide` messages can still end the party; seamless state-preserving host migration needs a server. See `MP_NOTES.md`.

## Pass 96 — Money-side fresh playthrough, visit-home accept, and wealth fix

**Played on a fresh character in a normal tab on `http://127.0.0.1:8818/index.html` (Tariq), with an incognito tab on the same origin as Layla for the home visit**
- **Start and first job:** new Tariq started with 90 silver and the starter Riding camel. Clicked “Take my first job” (140 m to the Jerusalem market, 36 silver, 116 s limit), skipped the tour, pressed H to mount the camel, and rode Shift+W to the market. Arrival completed “Deliver the parcel to the Jerusalem market  +36 silver”; silver 90 → 126, HUD purse counted up 116 → 126, Honor reached 4.
- **Horse and courier unlock:** at Shimon the horse dealer [-80, 17.5] the real shop UI showed the Arabian horse at 109 silver (110 base with the Honor 4 1% discount). Clicked Buy: silver 126 → 17, message “You bought: Arabian horse”, the horse became active, the Riding camel stayed owned and the HUD purse animated down. Pack (I) showed “118 silver” later and, on “Horses and camels”, both “Riding camel … Use” and “Arabian horse … In use”. Jobs (J) after the purchase showed courier unlocked: “Courier run to Acre”, 2232 m, Safe 341 silver / 1 ambush / 8 min.
- **Long courier run:** clicked the real Safe button for “Courier run to Acre”. Rode with X auto-GPS; two bandits ambushed on the road and the result was “You got away” with HP 100. Arrival at 242 s (limit 480) completed “Job done: Courier run to Acre  +341 silver”; silver 17 → 358, jobsDone 2.
- **Wardrobe and home:** Wardrobe (B) showed “358 silver”; bought “Saffron gold dye” for 40 with the real Buy button: silver 358 → 318, wardrobe header “318 silver”, detail changed to “Worn now”, and `Cosmetics.outfitValue()` rose 0 → 24. Rode to Apartment 1 in Acre (step [-1730.7, -1493]); prompt read “F: apartment 1 in acre, for sale”, the F menu read “For sale: 200 silver … You carry 318 silver”. Clicked “Buy for 200”: silver 318 → 118, message “The apartment is yours”, home owned, and the menu changed to “Go inside”, “Stable your arabian horse” and “Sell for 140” (70% of 200). Entered the home; `Homes.inside.id` became `apt-acre-1`, player stood in the interior at [12000, 0, 12001.7], and `Homes.share()` returned `{ id: 'apt-acre-1', items: [], chest: [] }`.
- **Visit-home accept with an owned home (Pass 95 item 2 follow-up):** Layla (fresh incognito tab, 90 silver, starter camel) asked to join Tariq's open party with his friend code while Tariq was inside his apartment. Tariq's prompt read “Layla asks to join your party · 20s”; Accept gave “You welcomed Layla — they are joining your party”, then “Layla is with you” on Tariq and “Tariq is with you” on Layla. Layla pressed R, selected Tariq in the Ask panel and clicked “Visit my home”: Layla saw “You asked Tariq to visit your home”; Tariq's prompt read “Layla asks to visit your home · From Layla · 20s”. Accept gave “You invited Layla to visit your home” on Tariq, and Layla saw “Visiting Tariq's home” with `Homes.inside.id` = `apt-acre-1` at the interior origin.

**Bug found and fixed — wealth ignored mounts and bought homes (`social.js`)**
- `Social.netWorth()` added silver, `Cosmetics.outfitValue()`, cosmetic fine houses and rare goods, and cargo, but not owned mounts in `Quests.owned` or homes bought through `homes.js`. Before the fix, Tariq with 358 silver, the 40-silver dye, owned camel and horse showed worth 342 (missing 120 mount value), and after buying the 200-silver apartment showed 142 (missing the home too). The board label also listed only “purse, clothes, houses, rare goods, cargo”.
- Fix: `netWorth()` now adds owned mounts at 60% of `GOODS[k].price` (matching `outfitValue`; includes mounts stabled in an owned home), and owned homes at 70% of `paid` (matching the home Sell price; includes stabled mounts). The board label is now “Your worth (purse, clothes, mounts, houses, rare goods, cargo)”. Only this hunk (and the label) of `social.js` was staged; the pre-existing camp-op edit in the same file was left unstaged.
- Verified after reloading Tariq on the new build: `Social.netWorth()` = 402 (118 purse + 24 dye + 54 camel + 66 horse + 140 home), and the real Esc → “Wealth and weekly boards” panel read “Your purse: 118 silver · Your worth (purse, clothes, mounts, houses, rare goods, cargo): 402 silver · Weekly rank: #5”, with the Tariq row “Tariq 402 silver”.
- **Prices checked:** starter job 36 displayed/paid; Arabian horse 109 displayed/paid; courier Safe 341 displayed/paid; dye 40 displayed/paid; apartment 200 displayed/paid with Sell 140; HUD and wardrobe purses matched. No dead end, softlock or wrong price remained in this run.

**Not fixed / not tested**
- Signed-in account-server features were not live-tested here (studio API at port 8797 is not running); see `MP_NOTES.md`.
- Follow-up: the 0.56 s route probe in this pass was masked by the starter job's city waypoint; a first cross-country route later froze for 31 s. Fixed in Pass 97 below.

## Pass 97 — First long route froze on the land water scan (`gps.js`)

**Found:** accepting a long delivery or courier job after the starter job had been dropped called `GPS.update` → `search(LAND, …)`. `build(LAND)` ran `Terrain.wet` on every cell of the 3125 × 2275 grid (7.1 million cells, each scanning 27 platforms and coastline tests before any route search began). The first cross-country route measured 31.3–31.4 s of main-thread time on fresh tabs; later routes were fast because the grid was cached.

**Fix (`gps.js`):** the land grid still has the same 8 m cells, roads, shells and solids, but water is now tested lazily only for cells a route looks at (`checkWet`). A cached `known` byte array remembers tested cells; dry cells are rejected cheaply with one `Terrain.sample` height check before the sea, river and lake tests (and `platformAt` is called only when water is actually found). `nearestOpen`, A* neighbour checks, corner checks, `clearLine` and `onRoad` all call `checkWet` before reading the grid. City and water sheets are unchanged.

**Checked on a fresh origin (`http://127.0.0.1:8820`):** `build(LAND)` took 23 ms; the first route (Jerusalem → Petra, 2320 m path, 137 points, sampled every 2 m) used about 30 ms in `use` + 2 ms in A* for 2777 expanded cells, and the first step including all other systems took about 1.8–2.1 s instead of 31 s. A second long route (Jerusalem → Acre, 3120 m) took 7 ms in A* (11,457 expanded cells) and 163 ms for the whole step. Both routes sampled with `Terrain.wet` every 2 m along every segment had 0 wet points; endpoints and 137-point paths were unchanged. The temporary profiling counters used during measurement were removed before commit.

## Pass 98 — Real Middle East coast, seas and relief on the atlas map

**Changed (`coastline.js`, `terrain.js`, `towns.js`, `index.html`; commit `71b35fb`):** replaced the old hand-drawn seas with Natural Earth 10m coastlines warped into the game grid: angular Arabia, a long straight Red Sea that widens to the south, the wide Gulf of Aden and pointed Horn, the Qatar thumb and Musandam hook at Hormuz, bigger Mediterranean, Black Sea and Caspian, and Cyprus, Crete and Aegean islets. Sea quays and highways moved to the new shores; the 3D sea and land follow the same shore grid. The map frame, bounds, scale and journey lengths are unchanged.
**Changed (`carto.js`, `radar.js`; step 2):** rebuilt the atlas relief and dry lands on the new geography (Hijaz and Asir, Lebanon and Judea, Sinai, Zagros, Alborz, Taurus and Pontic ranges, Caucasus, Hajar, Yemen, Ethiopian highlands, Hindu Kush, Kopet Dag and Sulaiman), moved the sand seas (Syrian desert, Nafud, Rub al Khali, Libyan and Nubian deserts), made the Nile delta, Nile valley, Turkey and the north greener, and moved sea, land, mountain and desert labels off the new water and onto the new land.
**Checked:** Bun builds of the changed files pass; 0 wet town sites; all 14 fixed quays root on land and end in water, and the Jaffa and Acre auto quays also have a dry root and wet end; 0 of 58 highways hit water; relief range points and moved labels checked on land/water; `minimap-preview.jpg` re-rendered from the full map canvas at 1440×900.
**Not changed:** the atlas palette and 3D terrain height chains; the 3D shore uses the new coast, but the separate 3D mountain profiles were not re-sculpted to the new range lines.

## Pass 99 — Real SRTM/Tilezen elevation and the new atlas frame

**Changed (`elevation.js`, `index.html`, `terrain.js`, `world.js`, `land.js`, `carto.js`, `radar.js`, `CREDITS.md`):** resampled SRTM/Tilezen elevation onto a 60-pace grid (441×361, 25 m per unit, 0.04 paces per metre, base -13.5) and added `elevation.js` with Tilezen/SRTM credit in `CREDITS.md`. `terrain.js` now builds land height, roughness, gullies, wadis, dunes, river banks and road causeways from the real grid, keeping towns, roads, river beds, platforms and bounds; the Mount of Olives gets its real hill. 3D terrain, horizon ridges and the minimap hill shading and mountain labels all sample the same grid. The atlas window is now `ATLAS` (-6800..13600, -10300..9800) centred on the Levant, Arabia and Persia, with clipped graticule lines and labels, a green Nile delta fan, stronger sea-depth shading, and the scale bar and compass beside the neatline.
**Checked:** Bun builds pass; coast/town check has 0 wet towns, 16 quays pass, 1 of 58 highways hits water (pre-existing Nile crossing HW9), city flat 0.00–0.01, road max grade 1.02; `minimap-preview.jpg` re-rendered at 1440×900.
**Not changed:** world scale, journey lengths, town positions; the RGB terrarium source was truncated south of about 30.5°N, so the south half of the grid uses the grayscale SRTM source.
