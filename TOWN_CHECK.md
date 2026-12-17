# Town check — all towns

Road to Jerusalem town audit. One line per town. `TOWNS` has 152 entries: 44 quay towns, plus Ascalon on the coast with no quay, plus shrines, castles and inland towns.

## Round 1 — coastal towns (done)

Round 1 checked the coast first: all 44 harbour and quay towns (including the Nile quay towns and Basra/Ubulla on the river), and Ascalon. Each was loaded fresh in HD, screenshotted by day (harbour and town view; night check at Jaffa), and probed for wet or low buildings, wall and tower feet, quay landing height, water at the berth, flooded centres and board spacing.

Rules fixed for all towns:

- Water detection (`Terrain.wet`) now treats shallow sea, lake, Nile and river water as wet, so no new building, wall, tree or prop is set in water.
- Coastal town pads are raised to stay above sea level.
- Houses, wall blocks and wall towers must have all four footprint corners dry.
- The jobs board is placed 8.8–14 m from the market scales, on dry ground clear of roads, buildings and the line between board and scales, and faces the scales.
- Quays meet the real shore: submerged landings get a longer walkway back to dry land; landings on high shores move seaward to the water edge. Nile and sea quays use sea level; Basra and Ubulla use the river level and get wooden steps.
- Ambient and town trees stay clear of piers, berths and platforms.
- Missing coastal markets and jobs boards were added for 19 quay towns: Tyre, Beirut, Tripoli, Latakia, Al-Wajh, Al-Luhayya, Mocha, Aden, Zafar, Sohar, Muscat, Siraf, Samsun, Trabzon, Qulzum, El-Tur, Qusayr, Aydhab, Zeila.
- Ship collision (`Boats.block`, missing since a refactor) restored; ships at river quays float at the river level.

### Coastal checklist

| # | Town | Culture | Quay | Market + jobs board | Visited | Notes |
|--:|------|---------|-----|---------------------|---------|-------|
| 1 | Jaffa | Coastal | sea | yes | round 1 | Removed houses and wall blocks that stood in shallow water; jobs board moved 8.8 m from scales; shipyard resited on dry sand; quay landing shortened back to dry shore. |
| 2 | Acre | Frankish | sea | yes | round 1 | Town pad raised above sea level (was flooding at centre); wall blocks, tower and houses clear of wet ground; layouts, quay and boards checked. |
| 3 | Ascalon | Coastal | none | yes | round 1 | Coastal town checked (no harbour quay in game); market board 8.8 m from scales; ground, walls and gates checked. |
| 4 | El Arish | Desert | sea | yes | round 1 | Quay landing moved back to dry shore; boards separated; ground and walls checked. |
| 5 | Damietta | Egyptian | river | yes | round 1 | Nile quay checked; boards separated; ground and walls checked. |
| 6 | Cairo | Fatimid | river | yes | round 1 | Nile quay checked; boards separated; ground and walls checked. |
| 7 | Alexandria | Alexandrian | sea | yes | round 1 | Quay landing moved back to dry shore; boards separated; ground and walls checked. |
| 8 | Ayla | Jordanian | sea | yes | round 1 | Quay landing moved back to dry shore; boards separated; ground and walls checked. |
| 9 | Beni Suef | Upper Egyptian | river | yes | round 1 | Nile quay checked; boards separated; ground and walls checked. |
| 10 | Minya | Upper Egyptian | river | yes | round 1 | Nile quay landing extended back to dry shore; boards separated; ground and walls checked. |
| 11 | Asyut | Upper Egyptian | river | yes | round 1 | Nile quay checked; boards separated; ground and walls checked. |
| 12 | Qus | Upper Egyptian | river | yes | round 1 | Nile quay checked; boards separated; ground and walls checked. |
| 13 | Luxor | Upper Egyptian | river | yes | round 1 | Nile quay checked; boards separated; ground and walls checked. |
| 14 | Aswan | Upper Egyptian | river | yes | round 1 | Nile quay checked; boards separated; ground and walls checked. |
| 15 | Yanbu | Hejazi | sea | yes | round 1 | Quay landing moved back to dry shore; boards separated; ground and walls checked. |
| 16 | Jeddah | Hejazi | sea | yes | round 1 | Quay landing moved back to dry shore; boards separated; ground and walls checked. |
| 17 | Basra | Gulfi | river | yes | round 1 | River quay rebuilt at river level (was buried below ground); wooden steps added from bank to deck; fleet and player boat float on the river; market board 8.8 m from scales. |
| 18 | Ubulla | Gulfi | river | yes | round 1 | River quay rebuilt at river level; wooden steps added; fleet and player boat float on the river; market board 8.8 m from scales. |
| 19 | Qatif | Gulfi | sea | yes | round 1 | Quay landing moved back to dry shore; boards separated; ground and walls checked. |
| 20 | Hormuz | Gulfi | sea | yes | round 1 | Quay landing moved back to the real shore (was about 160 m offshore); boards separated; ground and walls checked. |
| 21 | Tarsus | Anatolian | sea | yes | round 1 | Quay landing moved back to the real shore (was offshore in shallow water); boards separated; ground and walls checked. |
| 22 | Antalya | Anatolian | sea | yes | round 1 | Quay landing moved back to the real shore (was about 180 m out in the bay); boards separated; ground and walls checked. |
| 23 | Alanya | Anatolian | sea | yes | round 1 | Quay moved seaward from the hillside to the water edge; boards separated; ground and walls checked. |
| 24 | Famagusta | Cypriot | sea | yes | round 1 | Wet corner houses, wall block and tower removed near shore; quay and boards checked. |
| 25 | Limassol | Cypriot | sea | yes | round 1 | Quay landing moved back to dry shore; boards separated; ground and walls checked. |
| 26 | Paphos | Cypriot | sea | yes | round 1 | Quay landing moved back to dry shore; boards separated; ground and walls checked. |
| 27 | Al-Wajh | Hejazi | sea | yes | round 1 | Market scales and jobs board added; quay and ground checked. |
| 28 | Al-Luhayya | Hejazi | sea | yes | round 1 | Market scales and jobs board added; quay landing extended back to the real shore (long pier); checked. |
| 29 | Mocha | Hejazi | sea | yes | round 1 | Market scales and jobs board added; quay, ground, walls and boards checked. |
| 30 | Aden | Hejazi | sea | yes | round 1 | Market scales and jobs board added; quay, ground, walls and boards checked. |
| 31 | Zafar | Gulfi | sea | yes | round 1 | Market scales and jobs board added; quay moved seaward to the real water edge; checked. |
| 32 | Sohar | Gulfi | sea | yes | round 1 | Market scales and jobs board added; wet wall-corner blocks removed; quay and ground checked. |
| 33 | Muscat | Gulfi | sea | yes | round 1 | Market scales and jobs board added; quay, ground, walls and boards checked. |
| 34 | Tyre | Frankish | sea | yes | round 1 | Market scales and jobs board added; quay, ground, stalls and walls checked. |
| 35 | Beirut | Coastal | sea | yes | round 1 | Market scales and jobs board added; quay, ground, stalls and walls checked. |
| 36 | Tripoli | Frankish | sea | yes | round 1 | Market scales and jobs board added; quay landing moved back to dry shore; boards clear of stalls and walls. |
| 37 | Latakia | Coastal | sea | yes | round 1 | Market scales and jobs board added; quay, ground, stalls and walls checked. |
| 38 | Siraf | Gulfi | sea | yes | round 1 | Market scales and jobs board added; quay moved seaward to the real water edge; checked. |
| 39 | Samsun | Anatolian | sea | yes | round 1 | Market scales and jobs board added; quay, ground, walls and boards checked. |
| 40 | Trabzon | Anatolian | sea | yes | round 1 | Market scales and jobs board added; quay, ground, walls and boards checked. |
| 41 | Qulzum | Egyptian | sea | yes | round 1 | Market scales and jobs board added; quay and ground checked. |
| 42 | El-Tur | Desert | sea | yes | round 1 | Market scales and jobs board added; quay moved to the water edge; checked. |
| 43 | Qusayr | Egyptian | sea | yes | round 1 | Market scales and jobs board added; quay landing moved to dry shore; checked. |
| 44 | Aydhab | Upper Egyptian | sea | yes | round 1 | Market scales and jobs board added; quay landing moved to dry shore; town raised off the shore line; checked. |
| 45 | Zeila | Desert | sea | yes | round 1 | Market scales and jobs board added; quay landing moved to dry shore; checked. |

## Round 2 — inland towns (done)

Round 2 checked the first inland batch (16 towns) and fixed the known issues at Ctesiphon, Kufa and Tanta. Each town was loaded fresh in HD, screenshotted by day (town view and wider view), and probed for wet or low feet, floating structures, board spacing and water at the lakes and Dead Sea.

Rules fixed in round 2:

- The great sea water mesh now draws water only on the sea and the Nile. Inland hollows below sea level (Sea of Galilee, Dead Sea, low delta fields) stay dry. This flooded Tiberias, Capernaum, Qumran and the low edge at Tanta; all are dry now.
- Town landmark marks must now have all four footprint corners dry. This moved the Great Mosque of Kufa off the wet river edge.
- Ruin blocks and columns must have dry corners. This and a dry-ground search moved the Ctesiphon arch off the river: both piers are dry and clear of the road.
- Qumran now has a market, market scales and a jobs board. The board is 8.8 m from the scales, clear of roads, stalls and ruins, and faces the scales. There are now 87 market scales and 87 jobs boards.
- En Gedi palms stay clear of the pool.

### Inland checklist

| # | Town | Culture | Market + jobs board | Visited | Notes |
|--:|------|---------|---------------------|---------|-------|
| 1 | Lydda | Levantine | yes | round 2 | Checked: dry, feet on ground, jobs board 8.8 m from scales, landmarks and roads clear. |
| 2 | Ramla | Levantine | yes | round 2 | Checked: dry walled town, feet on ground, board 8.8 m from scales, landmarks and roads clear. |
| 3 | Bayt Jibrin | Levantine | yes | round 2 | Checked: dry, feet on ground, board 8.8 m from scales, ruins and press clear of roads. |
| 4 | Gaza | Desert | yes | round 2 | Checked: dry walled town, feet on ground, board 8.8 m from scales, mosque, shrine and khan clear. |
| 5 | Hebron | Levantine | yes | round 2 | Checked: dry walled town, feet on ground, board 8.8 m from scales, Haram and workshops clear. |
| 6 | Nablus | Samaritan | yes | round 2 | Checked: dry, feet on ground, board 8.8 m from scales, landmarks and roads clear. |
| 7 | Nazareth | Galilean | yes | round 2 | Checked: dry, feet on ground, board 8.8 m from scales, churches and well clear. |
| 8 | Tiberias | Basalt | yes | round 2 | Sea water mesh no longer floods the town; dry walled town, all feet on ground, board 8.8 m from scales; lake shore below the walls. |
| 9 | Capernaum | Galilean | yes | round 2 | Sea water mesh no longer floods the town; dry shore, feet on ground, board 8.8 m from scales; synagogue, church and fish market clear. |
| 10 | Nain | Galilean | yes | round 2 | Checked: dry, feet on ground, board 8.8 m from scales, landmarks and roads clear. |
| 11 | Toron des Chevaliers | — | no | round 2 | Checked: dry, castle walls and gate on ground, nothing floating or on the road. |
| 12 | Kerak | — | no | round 2 | Checked: dry, castle walls on ground, nothing floating or on the road. |
| 13 | Beersheba | — | no | round 2 | Checked: dry, wells and tents on ground, nothing floating or on the road. |
| 14 | En Gedi | — | no | round 2 | Palm removed from the pool; dry, pool rim on ground, palms stay clear of the water. |
| 15 | Qumran | — | yes | round 2 | Sea water mesh no longer floods the ruins; market scales and jobs board added 8.8 m apart, clear of roads and ruins and facing the scales; ruins dry and on ground. |
| 16 | Rachel's Tomb | — | no | round 2 | Checked: dry, tomb and dome on ground, nothing floating or on the road. |
| 17 | Ctesiphon | — | no | round 2 | Arch moved off the river to dry ground; both piers dry and 31–34 m from the road; ruin blocks and columns now need dry corners. |
| 18 | Kufa | Iraqi | yes | round 2 | Great Mosque mark moved to a dry plot (was on the wet river edge); town dry, feet on ground, board 8.8 m from scales. |
| 19 | Tanta | Egyptian | no | round 2 | Low edge no longer flooded by the sea mesh; town dry, feet on ground, nothing floating. |

## Round 3 — shrines, Judea, Egypt and Jordan (done)

Round 3 checked the next 16 places in list order. Each was loaded fresh in HD, screenshotted by day (town view and wider view), and probed for wet or low feet, floating structures, blocked roads, tree and pool conflicts, and board spacing. All 16 centres are dry; all structure footprints have 0 wet corners and 0 base-to-ground gaps.

Rules and fixes in round 3:

- The thin blue strips north of En Gedi were not distant water. They were the En Gedi spring waterfall strips. The pool had shifted 12 m away from the crag, so the fall dropped onto sand. The crag and fall now stand at the real pool rim and the spring pours into the pool.
- Markets, market scales and jobs boards were added to the 10 shrines that had none: Jacob's Well, Mount Tabor, Mount Gerizim, Mount Carmel, Mount Nebo, Herodium, Masada, The Pyramids, The Sphinx and Mount Sinai. On small shrines the market spot now searches clear ground near the centre. Each jobs board is 8.8 m from its scales, on dry ground clear of roads, ruins and the line between board and scales, and faces the scales.
- Scale produce bags now use 8-sided spheres (was 12) to trim triangles. There are now 97 markets, 97 market scales and 97 jobs boards.

### Round 3 checklist

| # | Town | Culture | Market + jobs board | Visited | Notes |
|--:|------|---------|---------------------|---------|-------|
| 1 | Jacob's Well | — | yes (added) | round 3 | Dry church and well; camels on ground; scales and jobs board added 8.8 m apart on dry ground clear of road, church and well; no trees in water. |
| 2 | Mount Tabor | — | yes (added) | round 3 | Dry hilltop church; scales and jobs board added 8.8 m apart clear of the path and trees. |
| 3 | Mount Gerizim | — | yes (added) | round 3 | Dry hilltop ruins; scales and jobs board added 8.8 m apart clear of ruins, columns and road. |
| 4 | Mount Carmel | — | yes (added) | round 3 | Dry church, road and trees; scales and jobs board added 8.8 m apart clear of road, church and trees. |
| 5 | Mount Nebo | — | yes (added) | round 3 | Dry church and mosaic floor; scales and jobs board added 8.8 m apart clear of road and church. |
| 6 | Herodium | — | yes (added) | round 3 | Dry hilltop palace; walls, towers and columns on ground; scales in the court and board by the wall, 8.8 m apart and clear of ruins and road. |
| 7 | Masada | — | yes (added) | round 3 | Dry ruins; walls and columns on ground; road clear; scales and jobs board added 8.8 m apart, both clear of the road and walls. |
| 8 | Pelusium | Egyptian | yes | round 3 | Dry walled town; church, ruins, market and pool on ground; jobs board 8.8 m from scales, clear of road and stalls; palms clear of the pool. |
| 9 | Bilbeis | Egyptian | yes | round 3 | Dry walled town; well, stalls and market on ground; jobs board 8.8 m from scales, clear of road and stalls; palms clear of pools. |
| 10 | Fustat | Egyptian | yes | round 3 | Dry market town; mosque, stalls and pool on ground; jobs board 8.8 m from scales, clear of road and stalls; trees clear of the pool. |
| 11 | Giza | Fellahin | yes | round 3 | Dry village square; mosque, well, pool and stalls on ground; jobs board 8.8 m from scales, clear of road and stalls; palms clear of the pool. |
| 12 | The Pyramids | — | yes (added) | round 3 | Dry desert site; pyramids and fallen blocks on ground; scales and jobs board added 8.8 m apart on clear sand. |
| 13 | The Sphinx | — | yes (added) | round 3 | Dry desert site; Sphinx on ground; road clear; scales and jobs board added 8.8 m apart clear of the Sphinx and road. |
| 14 | Mount Sinai | — | yes (added) | round 3 | Dry monastery; walls, church and well on ground; cypresses clear of the well pool; scales and jobs board added 8.8 m apart clear of wall, well and trees. |
| 15 | Gadara | Jordanian | yes | round 3 | Dry walled basalt town; theatre, colonnade and pool on ground; jobs board 8.8 m from scales, clear of road and stalls; trees clear of the pool. |
| 16 | Jerash | Jordanian | yes | round 3 | Dry Roman town; plaza, temples, theatre and colonnade on ground; jobs board 8.8 m from scales, clear of road and stalls; trees clear. |
| 17 | En Gedi (extra fix) | — | no | round 3 | Spring crag and waterfall moved to the real pool rim and now pour into the pool; the blue slivers are gone; pool rim dry, palms clear of the water. |

## Round 4 — Jordan, Syria and Iraq (done)

Round 4 checked the next 16 towns and castles in list order. Each was loaded fresh in HD, screenshotted by day (town view and wider view, plus close views of the castles, the Hama noria, the Hit bitumen pits and the Raqqa fort), and probed for wet or low feet, floating structures, blocked roads, board spacing and water conflicts. All 16 centres are dry; all structure footprints have 0 wet corners and 0 base-to-ground gaps.

Rules and fixes in round 4:

- Shobak, Machaerus and Qasr al-Hayr had no market. Each now has a market, market scales and a jobs board. The board is 8.8 m from the scales, on dry ground clear of roads, walls and ruins, and faces the scales.
- Qasr al-Hayr palms now skip the tank footprint, so no palm stands in the tank water.
- The 13 towns that already had markets were checked: every board is 8.8 m from its scales, both stand on dry ground off the road, and the board faces the scales. There are now 100 markets, 100 market scales and 100 jobs boards.

### Round 4 checklist

| # | Town | Culture | Market + jobs board | Visited | Notes |
|--:|------|---------|---------------------|---------|-------|
| 1 | Amman | Jordanian | yes | round 4 | Dry hill town; citadel, theatre, mosque, nymphaeum and temple ruins on ground; board 8.8 m from scales, clear of road and stalls; trees clear. |
| 2 | Madaba | Jordanian | yes | round 4 | Dry highland town; Church of the Map, shrine, wellhouse, oil press and mosaics on ground; board 8.8 m from scales, clear of road and stalls. |
| 3 | Petra | Nabataean | yes | round 4 | Dry rose-red city; Khazneh, theatre, tomb, colonnade and rock cistern on ground; board 8.8 m from scales, clear of road and stalls. |
| 4 | Shobak | — | yes (added) | round 4 | Castle walls, towers and gate on dry ground, nothing floating or on the road; market scales and jobs board added 8.8 m apart by the castle, clear of road and wall. |
| 5 | Machaerus | — | yes (added) | round 4 | Fort walls, towers and gate on dry ground, nothing floating or on the road; market scales and jobs board added 8.8 m apart by the wall, clear of road and wall. |
| 6 | Bosra | Hawrani | yes | round 4 | Dry basalt town; theatre, mosque, ruins, khan and monastery on ground; board 8.8 m from scales, clear of road and stalls. |
| 7 | Damascus | Syrian | yes | round 4 | Dry walled city; Umayyad Mosque, Straight Street, citadel, khan, chapel and bath on ground; board 8.8 m from scales; trees clear. |
| 8 | Homs | Syrian | yes | round 4 | Dry walled city; mosque, citadel, khan, bath and oil press on ground; board 8.8 m from scales, clear of road and stalls. |
| 9 | Hama | Syrian | yes | round 4 | Dry walled city; great noria sits in its pool with its base on ground; mosque, citadel, khan and spring house on ground; board 8.8 m from scales; no trees in the pool. |
| 10 | Aleppo | Syrian | yes | round 4 | Dry walled city; citadel, madrasa, Great Mosque, khan, bath and church on ground; board 8.8 m from scales, clear of road and stalls. |
| 11 | Palmyra | Palmyrene | yes | round 4 | Dry desert city; Temple of Bel, colonnade, theatre, tower tombs and tents on ground; board 8.8 m from scales; palms clear. |
| 12 | Raqqa | Mesopotamian | yes | round 4 | Dry walled town; fortress, mosque, khan, oil press and pigeon tower on ground; board 8.8 m from scales; palms clear of walls and roads. |
| 13 | Qasr al-Hayr | — | yes (added) | round 4 | Dry desert castle ruins; walls, columns and tank on ground; palms now skip the tank so none stand in the water; market scales and jobs board added 8.8 m apart, clear of ruins, tank and road. |
| 14 | Hit | Mesopotamian | yes | round 4 | Dry town; bitumen pits, mosque, khan and rain pool on ground; board 8.8 m from scales; palms clear of pools. |
| 15 | Anbar | Mesopotamian | yes | round 4 | Dry town; mosque, granary keep, khan and canal pool on ground; board 8.8 m from scales; palms clear of the pool. |
| 16 | Baghdad | Abbasid | yes | round 4 | Dry round walled city; mosques, palace, gate, madrasa, shrine and suq on ground; board 8.8 m from scales; palms and trees clear. |

## Round 5 — Hejaz, Iraq, Anatolia, Cyprus and Arabia (done)

Round 5 checked the next 16 places in list order. Each was loaded fresh in HD, screenshotted by day (town view and wider view), and probed for wet or low feet, floating structures, blocked roads, board spacing and water conflicts. All 16 centres are dry; all structure footprints have 0 wet corners and 0 base-to-ground gaps. Close views were also taken of the key buildings in the holy cities and the big inland centres: the Meccan sanctuary, the Prophet's Mosque at Medina, the shrines at Karbala and Najaf, the Samarra Great Mosque and spiral minaret, the Konya great mosque and green dome, the Kayseri citadel and church, the Sivas khan, the Nicosia cathedral, citadel and cistern, the Tabuk fort, the Babylon gate and the Taif springs.

Rules and fixes in round 5:

- Babylon, Medina, Khaybar, Tayma, Dumat al-Jandal and Buraydah had no market. Each now has a market, market scales and a jobs board. The board is 8.8 m from the scales, on dry ground clear of roads, buildings and stalls, and faces the scales. There are now 106 markets, 106 market scales and 106 jobs boards.
- Konya's green dome had its colours reversed (a cream dome with a teal banner). It now has a turquoise dome and a cream banner.
- The Taif spring basin showed dry because the basin water disc sat just below rising ground. Spring-house basin water now sits above the local ground, so the Taif basin shows water. The change also protects other spring basins on sloping ground.
- The 10 towns that already had markets were checked: every board is 8.8 m from its scales, both stand on dry ground off the road, and the board faces the scales.

### Round 5 checklist

| # | Town | Culture | Market + jobs board | Visited | Notes |
|--:|------|---------|---------------------|---------|-------|
| 1 | Samarra | Abbasid | yes | round 5 | Dry town; Great Mosque, turquoise dome and spiral minaret on ground; khan on ground; board 8.8 m from scales, clear of road and stalls. |
| 2 | Karbala | Iraqi | yes | round 5 | Dry holy city; Shrine of Husayn golden dome and courtyard mosque on ground; khan and pool on ground; board 8.8 m from scales; palms clear of pool. |
| 3 | Najaf | Iraqi | yes | round 5 | Dry holy city; Shrine of Ali golden dome and courtyard mosque on ground; khan and pool on ground; board 8.8 m from scales; palms clear of pool. |
| 4 | Babylon | — | yes (added) | round 5 | Dry ruin site; blue gate, processional way pillars and ruins on ground, road clear; market scales and jobs board added 8.8 m apart on clear ground. |
| 5 | Tabuk | Hejazi | yes | round 5 | Dry oasis town; fort, wellhouse and khan on ground; board 8.8 m from scales; palms clear of pool. |
| 6 | Mecca | Hejazi | yes | round 5 | Dry holy city; Sacred Sanctuary, veiled house, arcades, wellhouse and khan on ground; board 8.8 m from scales; palms clear. |
| 7 | Taif | Hejazi | yes | round 5 | Dry hill town; spring basin water now sits above rising ground so the basin shows water; wellhouse, khan and hill mosque on ground; board 8.8 m from scales. |
| 8 | Konya | Anatolian | yes | round 5 | Dry walled city; great mosque dome and minaret on ground; green dome now turquoise with cream banner; khan, baths and green dome on ground; board 8.8 m from scales. |
| 9 | Kayseri | Anatolian | yes | round 5 | Dry walled city; basalt citadel keep, stone church, khan and baths on ground; board 8.8 m from scales, clear of road and stalls. |
| 10 | Sivas | Anatolian | yes | round 5 | Dry walled town; silk-road khan, mosque, bath house and hill fort on ground; board 8.8 m from scales; trees clear. |
| 11 | Nicosia | Cypriot | yes | round 5 | Dry walled city; cathedral with rose window, citadel keep, khan and Venetian cistern on ground; board 8.8 m from scales; no trees in cistern water. |
| 12 | Medina | Hejazi | yes (added) | round 5 | Dry holy city; Prophet's Mosque turquoise dome and minaret on ground; khan, wellhouse and palm pool on ground; market scales and jobs board added 8.8 m apart; palms clear of pool. |
| 13 | Khaybar | Hejazi | yes (added) | round 5 | Dry oasis town; mosque, wellhouse and khan on ground; market scales and jobs board added 8.8 m apart; palms clear of water. |
| 14 | Tayma | Hejazi | yes (added) | round 5 | Dry oasis town; wellhouse, mosque and khan on ground; market scales and jobs board added 8.8 m apart; palms clear of pool. |
| 15 | Dumat al-Jandal | Desert | yes (added) | round 5 | Dry oasis town; fort, wellhouse, mosque and khan on ground; market scales and jobs board added 8.8 m apart; palms clear. |
| 16 | Buraydah | Desert | yes (added) | round 5 | Dry oasis town; wellhouse, mosque and khan on ground; market scales and jobs board added 8.8 m apart; palms clear. |

## Round 6 — inland, Hejaz, Syria and Iraq (done)

Round 6 checked the next 16 places in list order. Each was loaded fresh in HD, screenshotted by day (town view and wider view), and probed for wet or low feet, floating structures, blocked roads, board spacing and water conflicts. All 16 centres are dry; all structure footprints have 0 wet corners and 0 base-to-ground gaps. Close views were also taken of the key buildings: the Great Mosque, citadel and cisterns of Sanaa; the Hofuf mosque and pigeon towers; the Great Mosque, Church of St Peter and khan of Antioch; the Great Mosque, Church of the Holy Wisdom and sacred pool of Edessa; the Harran mosque, khan and pool; the mosques of Marib, Shibam, Nizwa and Zabid; the Great Mosque of al-Nuri, citadel and town pool of Mosul; and the Tikrit and Wasit pools.

Rules and fixes in round 6:

- Hajr, Hofuf, Sanaa, Saada, Najran, Zabid, Marib, Shibam, Nizwa, Antioch, Edessa, Harran, Qaryatayn, Mosul, Tikrit and Wasit had no market. Each now has a market, market scales and a jobs board. The board is 8.8 m from the scales, on dry ground clear of roads, buildings and stalls, and faces the scales. There are now 122 markets, 122 market scales and 122 jobs boards.
- Mark placement in the 16 round 6 towns now tries rings of positions around the town and uses the true building footprint for road clearance. This restored 18 landmark marks that were silently skipped before (including the khans at Hofuf, Shibam, Harran and Tikrit; the mosques at Saada, Najran, Qaryatayn and Wasit; and the missing Antioch and Edessa landmarks). A duplicate Khan of Nizwa entry was removed. Other towns keep the old placement rules so the HD budget stays inside its limits.
- Stone reservoir water now sits above the highest ground inside the basin, and the stone rim rises above the water on sloping ground. The Edessa sacred pool and the Harran, Mosul, Tikrit and Wasit town pools now show full water, and other stone pools are protected on slopes.
- The 16 towns that already had markets were checked in earlier rounds; the new markets and boards in round 6 are all 8.8 m apart, dry, clear of roads and buildings, and face the scales.

### Round 6 checklist

| # | Town | Culture | Market + jobs board | Visited | Notes |
|--:|------|---------|---------------------|---------|-------|
| 1 | Hajr | Desert | yes (added) | round 6 | Dry desert town; mosque, khan, wells and tents on ground; market scales and jobs board added 8.8 m apart; no trees in water. |
| 2 | Hofuf | Gulfi | yes (added) | round 6 | Dry oasis town; oasis mosque, pigeon towers and khan on ground (khan mark restored); market scales and board added 8.8 m apart; palms clear of well. |
| 3 | Sanaa | Hejazi | yes (added) | round 6 | Dry highland town; Great Mosque, citadel, khan and city cisterns on ground; cistern water full; market scales and board added 8.8 m apart. |
| 4 | Saada | Hejazi | yes (added) | round 6 | Dry hill town; mosque, khan and wells on ground (mosque mark restored); market scales and board added 8.8 m apart; palms clear. |
| 5 | Najran | Hejazi | yes (added) | round 6 | Dry oasis town; mosque, khan and wells on ground (mosque and khan marks restored); market scales and board added 8.8 m apart; palms clear. |
| 6 | Zabid | Hejazi | yes (added) | round 6 | Dry town; mosque, khan and wells on ground; market scales and board added 8.8 m apart; palms clear of pool. |
| 7 | Marib | Hejazi | yes (added) | round 6 | Dry desert town; mosque, khan and wells on ground (khan mark restored); market scales and board added 8.8 m apart, clear of road and stalls. |
| 8 | Shibam | Desert | yes (added) | round 6 | Dry desert town; mosque, khan, wells and tents on ground (khan mark restored); market scales and board added 8.8 m apart; palms clear. |
| 9 | Nizwa | Gulfi | yes (added) | round 6 | Dry oasis town; oasis mosque and khan on ground (mosque mark restored; duplicate khan entry removed); market scales and board added 8.8 m apart. |
| 10 | Antioch | Syrian | yes (added) | round 6 | Dry great city; Great Mosque, Church of St Peter, khan and baths on ground (all three landmark marks restored); market scales and board added 8.8 m apart, clear of road and stalls. |
| 11 | Edessa | Syrian | yes (added) | round 6 | Dry walled city; Great Mosque, Church of the Holy Wisdom, khan and sacred pool on ground (mosque and khan marks restored); pool water now above ground; market scales and board added 8.8 m apart. |
| 12 | Harran | Syrian | yes (added) | round 6 | Dry town; great mosque, khan and town pool on ground (khan mark restored); pool water now above ground; market scales and board added 8.8 m apart; palms clear of pool. |
| 13 | Qaryatayn | Desert | yes (added) | round 6 | Dry desert town; mosque, khan and wells on ground (mosque and khan marks restored); market scales and board added 8.8 m apart; palms clear. |
| 14 | Mosul | Abbasid | yes (added) | round 6 | Dry walled city; Great Mosque of al-Nuri, citadel, khan, baths and town pool on ground; pool water now above ground; market scales and board added 8.8 m apart, clear of road and stalls. |
| 15 | Tikrit | Mesopotamian | yes (added) | round 6 | Dry town; great mosque, khan, town pool and pigeon towers on ground (khan mark restored); pool water now above ground; market scales and board added 8.8 m apart. |
| 16 | Wasit | Iraqi | yes (added) | round 6 | Dry town; great mosque, khan, town pool and pigeon towers on ground (mosque and khan marks restored); pool water now above ground; market scales and board added 8.8 m apart. |

## Round 7 — inland, Persia, Anatolia and the Caucasus (done)

Round 7 checked the next 16 places in list order. Each was loaded fresh in HD, screenshotted by day, and probed for wet or low feet, floating structures, blocked roads, board spacing and water conflicts. All 16 centres are dry; all structure footprints have 0 wet corners and 0 base-to-ground gaps. Close views were taken of the key buildings: the Great Mosque, citadel, khan and pool of Tabriz; the Jameh Mosque, great bazaar khan and city pool of Isfahan; the Great Mosque, poet's tomb and garden pool of Shiraz; the Great Mosque, scholar's tomb and caravanserai pool of Nishapur; the Great Mosque, khan and pool of Amida; the mosques of Rayy, Hamadan, Yazd, Kerman and Ankara; and the town pool of every round 7 town that has one.

Rules and fixes in round 7:

- Ana, Nisibis, Amida, Tabriz, Ganja, Tbilisi, Dvin, Hamadan, Isfahan, Rayy, Shiraz, Yazd, Kerman, Ahvaz, Nishapur and Ankara had no market. Each now has a market, market scales and a jobs board. The board is 8.8 m from the scales, on dry ground clear of roads, buildings and stalls, and faces the scales. There are now 138 markets, 138 market scales and 138 jobs boards.
- Mark placement in the 16 round 7 towns now uses the same ring search, true building footprint and a dense fallback ring scan for a mark that cannot fit on the first rings. This restored 8 landmark marks that were skipped before: the mosque and khan of Ana, the khan of Nisibis, the mosque of Tbilisi, the mosque of Dvin, the mosque of Shiraz, the mosque of Yazd and the mosque of Ahvaz. Other towns keep the old placement rules.
- To keep the HD budget under its limits after the new landmarks, dome finial knobs use 6 segments instead of 14, and market scale bags and pans use 6 and 10 sides. The change is hard to see and removed about 370k static triangles.
- Garden flowerbeds now keep clear of pools and large landmarks. A flowerbed with small shrubs in the Shiraz garden pool was removed, and the same rule keeps beds and shrubs out of the other round 7 pools.
- The 16 towns that already had markets were checked in earlier rounds; the new markets and boards in round 7 are all 8.8 m apart, dry, clear of roads and buildings, and face the scales. All pools show full water, and no trees or palms stand in a pool.

### Round 7 checklist

| # | Town | Culture | Market + jobs board | Visited | Notes |
|--:|------|---------|--------------------|---------|-------|
| 1 | Ana | Mesopotamian | yes (added) | round 7 | Dry town; great mosque, khan, pool and pigeon towers on ground (mosque and khan marks restored); market scales and board added 8.8 m apart; pool water full, no trees in water. |
| 2 | Nisibis | Syrian | yes (added) | round 7 | Dry town; great mosque, khan and pool on ground (khan mark restored); market scales and board added 8.8 m apart; pool water full, no trees in water. |
| 3 | Amida | Mesopotamian | yes (added) | round 7 | Dry walled city; great mosque, khan, pool and pigeon towers on ground; market scales and board added 8.8 m apart; pool water full; close views clean. |
| 4 | Tabriz | Abbasid | yes (added) | round 7 | Dry walled great city; Great Mosque, citadel, khan, baths and pool on ground; market scales and board added 8.8 m apart; pool water full; close views clean. |
| 5 | Ganja | Abbasid | yes (added) | round 7 | Dry town; great mosque, khan, pool and pigeon towers on ground; market scales and board added 8.8 m apart; pool water full. |
| 6 | Tbilisi | Abbasid | yes (added) | round 7 | Dry hill town; great mosque, khan, pool and pigeon towers on ground (mosque mark restored); market scales and board added 8.8 m apart; pool water full. |
| 7 | Dvin | Abbasid | yes (added) | round 7 | Dry town; great mosque, khan, pool and pigeon towers on ground (mosque mark restored); market scales and board added 8.8 m apart; pool water full. |
| 8 | Hamadan | Abbasid | yes (added) | round 7 | Dry town; great mosque, khan, pool and pigeon towers on ground; market scales and board added 8.8 m apart; pool water full. |
| 9 | Isfahan | Abbasid | yes (added) | round 7 | Dry walled great city; Jameh Mosque, great bazaar khan, city pool and pigeon towers on ground; market scales and board added 8.8 m apart; pool water full; close views clean. |
| 10 | Rayy | Abbasid | yes (added) | round 7 | Dry town; great mosque, khan, pool and pigeon towers on ground; market scales and board added 8.8 m apart; pool water full. |
| 11 | Shiraz | Abbasid | yes (added) | round 7 | Dry great city; Great Mosque, Khan of the roses, poet's tomb and garden pool on ground (mosque mark restored); market scales and board added 8.8 m apart; pool water full, trees out of pool. |
| 12 | Yazd | Abbasid | yes (added) | round 7 | Dry town; great mosque, khan, pool and pigeon towers on ground (mosque mark restored); market scales and board added 8.8 m apart; pool water full. |
| 13 | Kerman | Abbasid | yes (added) | round 7 | Dry town; great mosque, khan, pool and pigeon towers on ground; market scales and board added 8.8 m apart; pool water full. |
| 14 | Ahvaz | Abbasid | yes (added) | round 7 | Dry town; great mosque, khan, pool and pigeon towers on ground (mosque mark restored); market scales and board added 8.8 m apart; pool water full. |
| 15 | Nishapur | Abbasid | yes (added) | round 7 | Dry great city; Great Mosque, Khan of Khorasan, scholar's tomb and caravanserai pool on ground; market scales and board added 8.8 m apart; pool water full, trees out of pool. |
| 16 | Ankara | Anatolian | yes (added) | round 7 | Dry highland town; town mosque, khan and town baths on ground; market scales and board added 8.8 m apart; no pool; no trees in water. |

## Round 8 — final inland batch (done)

Round 8 checked the last 8 places in list order. Each was loaded fresh in HD, screenshotted by day, and probed for wet or low feet, floating structures, blocked roads, board spacing and water conflicts. All 8 centres are dry; all structure footprints have 0 wet corners and 0 base-to-ground gaps. Close views were taken of the key buildings: the mosques and khans of all 8 towns; the town baths of Erzurum, Malatya and Adana; the pigeon towers and cisterns of Fayyum, Dongola, Soba and Aksum; and the wells and tents of Barqa.

Rules and fixes in round 8:

- Erzurum, Malatya, Adana, Fayyum, Dongola, Soba, Barqa and Aksum had no market. Each now has a market, market scales and a jobs board. The board is 8.8 m from the scales, on dry ground clear of roads, buildings and stalls, and faces the scales. There are now 146 markets, 146 market scales and 146 jobs boards.
- Mark placement in the 8 round 8 towns uses the same ring search, true building footprint and dense fallback ring scan as round 7, with a tighter fine ring that reaches the town edge when no spot fits inside. This restored 7 landmark marks that were skipped before: the khan of Adana, the mosque of Fayyum, the mosque of Dongola, the mosque and khan of Soba, and the mosque and khan of Aksum. The Khan of Soba stands at the town edge, clear of roads and houses. Other towns keep the earlier placement rules.
- A full sweep over every place after the round 8 edits found 11,051 structure footprints checked, 0 wet corners, 0 base-to-ground gaps, 0 bad boards and 0 bad shop spots; the smallest board-to-scale distance is 8.8 m.
- All 8 cisterns and well pools show full water. No trees, palms or garden beds stand in the water.

### Round 8 checklist

| # | Town | Culture | Market + jobs board | Visited | Notes |
|--:|------|---------|--------------------|---------|-------|
| 1 | Erzurum | Anatolian | yes (added) | round 8 | Dry highland town; town mosque, khan and town baths on ground; market scales and board added 8.8 m apart; bath steam and pool clear, no trees in water. |
| 2 | Malatya | Anatolian | yes (added) | round 8 | Dry highland town; town mosque, khan and town baths on ground; market scales and board added 8.8 m apart; bath spring pool clean, no trees in water. |
| 3 | Adana | Anatolian | yes (added) | round 8 | Dry town; town mosque, khan and town baths on ground (khan mark restored); market scales and board added 8.8 m apart; close views clean. |
| 4 | Fayyum | Egyptian | yes (added) | round 8 | Dry oasis town; town mosque, khan, pigeon towers and cistern on ground (mosque mark restored); market scales and board added 8.8 m apart; cistern water full, no trees in water. |
| 5 | Dongola | Upper Egyptian | yes (added) | round 8 | Dry Nile town; town mosque, khan, pigeon towers and cistern on ground (mosque mark restored); market scales and board added 8.8 m apart; cistern water full, no trees in water. |
| 6 | Soba | Upper Egyptian | yes (added) | round 8 | Dry Nile town; town mosque, khan, pigeon towers and cistern on ground (mosque and khan marks restored; khan at town edge); market scales and board added 8.8 m apart; cistern water full, no trees in water. |
| 7 | Barqa | Desert | yes (added) | round 8 | Dry desert town; desert mosque, khan, wells and tents on ground; market scales and board added 8.8 m apart; well basin water full, no trees in water. |
| 8 | Aksum | Upper Egyptian | yes (added) | round 8 | Dry highland town; town mosque, khan, pigeon towers and cistern on ground (mosque and khan marks restored); market scales and board added 8.8 m apart; cistern water full, no trees in water. |

## Round 9 — cleanup and dusk/night look (done)

Round 9 did a short cleanup pass after the full sweep:

- Fixed the sand patches over the square edge in Dvin, Isfahan and Rayy. The town ground discs now use finer rings and a little more height between layers, so the paving follows the ground and no lower layer or bare terrain shows through. Fresh day views of all three towns show clean paving across the square.
- Fixed the wind-blown sand motes. They now draw as soft round specks instead of small pale squares.
- Looked at 9 towns at dusk (hour 18.25) and night (hour 22.5) in fresh HD loads: Jerusalem, Damascus, Cairo, Petra, Mecca, Baghdad, Isfahan, Tbilisi and Aksum. All 9 show lit windows and lamps, warm light pools, full pools or wells where present, and no floating or misplaced structures. No road is blocked.
- Fixed one small text fault seen at dusk: town speech bubbles now say "Cool night air" in the evening and at night instead of "Lovely morning".
- Re-ran the full sweep after these edits: 152 places, 11,051 structure footprints, 0 wet corners, 0 gaps, 0 bad boards and 0 bad shop spots; 146 markets, 146 scales and 146 jobs boards; smallest board distance 8.8 m.

## Every town in the game

Status: **done (round 1)** = coastal town checked in round 1. **done (round 2)** = inland town checked and fixed in round 2. **done (round 3)** = shrine, Judea, Egypt or Jordan place checked and fixed in round 3. **done (round 4)** = Jordan, Syria or Iraq town checked and fixed in round 4. **done (round 5)** = Hejaz, Iraq, Anatolia, Cyprus or Arabia town checked and fixed in round 5. **done (round 6)** = inland, Hejaz, Syria or Iraq town checked and fixed in round 6. **done (round 7)** = inland, Persia, Anatolia or Caucasus town checked and fixed in round 7. **done (round 8)** = final inland town checked and fixed in round 8.

| # | Town | Culture | Type | x | z | r | Status |
|--:|------|---------|------|---|---|---|--------|
| 1 | Jaffa | Coastal | quay, market | -2071 | -1420 | 75 | done (round 1) |
| 2 | Acre | Frankish | quay, market | -638 | -5795 | 80 | done (round 1) |
| 3 | Lydda | Levantine | inland, market | -1483 | -910 | 65 | done (round 2) |
| 4 | Ramla | Levantine | inland, market | -1561 | -805 | 58 | done (round 2) |
| 5 | Bayt Jibrin | Levantine | inland, market | -1431 | 795 | 46 | done (round 2) |
| 6 | Ascalon | Coastal | coast, no quay, market | -2946 | 495 | 70 | done (round 1) |
| 7 | Gaza | Desert | inland, market | -3306 | 1325 | 70 | done (round 2) |
| 8 | Hebron | Levantine | inland, market | -565 | 1185 | 90 | done (round 2) |
| 9 | Nablus | Samaritan | inland, market | 128 | -2260 | 75 | done (round 2) |
| 10 | Nazareth | Galilean | inland, market | 301 | -4655 | 60 | done (round 2) |
| 11 | Tiberias | Basalt | inland, market | 1297 | -5130 | 60 | done (round 2) |
| 12 | Capernaum | Galilean | inland, market | 1492 | -5560 | 40 | done (round 2) |
| 13 | Nain | Galilean | inland, market | 518 | -4305 | 36 | done (round 2) |
| 14 | Toron des Chevaliers | — | small/shrine, inland | -1084 | -345 | 40 | done (round 2) |
| 15 | Kerak | — | small/shrine, inland | 2033 | 2945 | 40 | done (round 2) |
| 16 | Beersheba | — | small/shrine, inland | -1907 | 2585 | 40 | done (round 2) |
| 17 | En Gedi | — | small/shrine, inland | 665 | 1585 | 30 | done (round 2) |
| 18 | Qumran | — | small/shrine, inland, market | 994 | 145 | 24 | done (round 2) |
| 19 | Rachel's Tomb | — | small/shrine, inland | -132 | 245 | 16 | done (round 2) |
| 20 | Jacob's Well | — | small/shrine, inland, market | 201 | -2205 | 16 | done (round 3) |
| 21 | Mount Tabor | — | small/shrine, inland, market | 793 | -4589 | 20 | done (round 3) |
| 22 | Mount Gerizim | — | small/shrine, inland, market | 215 | -2155 | 30 | done (round 3) |
| 23 | Mount Carmel | — | small/shrine, inland, market | -1100 | -4820 | 40 | done (round 3) |
| 24 | Mount Nebo | — | small/shrine, inland, market | 2120 | -5 | 30 | done (round 3) |
| 25 | Herodium | — | small/shrine, inland, market | 46 | 515 | 24 | done (round 3) |
| 26 | Masada | — | small/shrine, inland, market | 535 | 2270 | 55 | done (round 3) |
| 27 | El Arish | Desert | quay, market | -6194 | 3195 | 55 | done (round 1) |
| 28 | Pelusium | Egyptian | inland, market | -11606 | 3645 | 55 | done (round 3) |
| 29 | Damietta | Egyptian | quay, market | -14701 | 1761 | 55 | done (round 1) |
| 30 | Bilbeis | Egyptian | inland, market | -15850 | 6745 | 60 | done (round 3) |
| 31 | Cairo | Fatimid | quay, market | -17174 | 8740 | 112 | done (round 1) |
| 32 | Fustat | Egyptian | inland, market | -17203 | 8820 | 75 | done (round 3) |
| 33 | Giza | Fellahin | inland, market | -17492 | 8785 | 45 | done (round 3) |
| 34 | Alexandria | Alexandrian | quay, market | -22995 | 2845 | 100 | done (round 1) |
| 35 | The Pyramids | — | small/shrine, inland, market | -17738 | 8950 | 130 | done (round 3) |
| 36 | The Sphinx | — | small/shrine, inland, market | -17608 | 8980 | 26 | done (round 3) |
| 37 | Mount Sinai | — | small/shrine, inland, market | -5436 | 16145 | 45 | done (round 3) |
| 38 | Gadara | Jordanian | inland, market | 1947 | -4405 | 52 | done (round 3) |
| 39 | Jerash | Jordanian | inland, market | 2856 | -2555 | 68 | done (round 3) |
| 40 | Amman | Jordanian | inland, market | 3029 | -905 | 72 | done (round 4) |
| 41 | Madaba | Jordanian | inland, market | 2423 | 245 | 58 | done (round 4) |
| 42 | Petra | Nabataean | inland, market | 908 | 7195 | 62 | done (round 4) |
| 43 | Ayla | Jordanian | quay, market | -998 | 11195 | 50 | done (round 1) |
| 44 | Shobak | — | small/shrine, inland, market | 1297 | 6195 | 40 | done (round 4) |
| 45 | Machaerus | — | small/shrine, inland, market | 2120 | 1045 | 34 | done (round 4) |
| 46 | Bosra | Hawrani | inland, market | 5411 | -3755 | 64 | done (round 4) |
| 47 | Damascus | Syrian | inland, market | 4588 | -8705 | 118 | done (round 4) |
| 48 | Homs | Syrian | inland, market | 6450 | -14805 | 64 | done (round 4) |
| 49 | Hama | Syrian | inland, market | 6580 | -16805 | 60 | done (round 4) |
| 50 | Aleppo | Syrian | inland, market | 8355 | -22155 | 92 | done (round 4) |
| 51 | Palmyra | Palmyrene | inland, market | 13162 | -13905 | 70 | done (round 4) |
| 52 | Raqqa | Mesopotamian | inland, market | 16280 | -20905 | 64 | done (round 4) |
| 53 | Qasr al-Hayr | — | small/shrine, inland, market | 16669 | -16505 | 34 | done (round 4) |
| 54 | Hit | Mesopotamian | inland, market | 32864 | -9355 | 66 | done (round 4) |
| 55 | Anbar | Mesopotamian | inland, market | 37021 | -8255 | 60 | done (round 4) |
| 56 | Baghdad | Abbasid | inland, market | 39532 | -7705 | 112 | done (round 4) |
| 57 | Samarra | Abbasid | inland, market | 37454 | -12155 | 76 | done (round 5) |
| 58 | Ctesiphon | — | small/shrine, inland | 40493 | -6608 | 46 | done (round 2) |
| 59 | Karbala | Iraqi | inland, market | 38103 | -4255 | 62 | done (round 5) |
| 60 | Kufa | Iraqi | inland, market | 39706 | -1305 | 66 | done (round 2) |
| 61 | Najaf | Iraqi | inland, market | 39359 | -1105 | 60 | done (round 5) |
| 62 | Babylon | — | small/shrine, inland, market | 39792 | -3855 | 44 | done (round 5) |
| 63 | Beni Suef | Upper Egyptian | quay, market | -17924 | 13395 | 58 | done (round 1) |
| 64 | Minya | Upper Egyptian | quay, market | -19497 | 18342 | 62 | done (round 1) |
| 65 | Asyut | Upper Egyptian | quay, market | -17617 | 22982 | 66 | done (round 1) |
| 66 | Qus | Upper Egyptian | quay, market | -10636 | 29285 | 54 | done (round 1) |
| 67 | Luxor | Upper Egyptian | quay, market | -11118 | 30448 | 76 | done (round 1) |
| 68 | Aswan | Upper Egyptian | quay, market | -10009 | 38269 | 72 | done (round 1) |
| 69 | Tabuk | Hejazi | inland, market | 5801 | 16945 | 68 | done (round 5) |
| 70 | Yanbu | Hejazi | quay, market | 12209 | 38395 | 74 | done (round 1) |
| 71 | Jeddah | Hejazi | quay, market | 17059 | 51395 | 82 | done (round 1) |
| 72 | Mecca | Hejazi | inland, market | 19917 | 51745 | 92 | done (round 5) |
| 73 | Taif | Hejazi | inland, market | 22472 | 52445 | 72 | done (round 5) |
| 74 | Basra | Gulfi | quay, market | 54471 | 6295 | 88 | done (round 1) |
| 75 | Ubulla | Gulfi | quay, market | 54861 | 5745 | 72 | done (round 1) |
| 76 | Qatif | Gulfi | quay, market | 63954 | 26245 | 74 | done (round 1) |
| 77 | Hormuz | Gulfi | quay, market | 92039 | 22766 | 80 | done (round 1) |
| 78 | Tarsus | Anatolian | quay, market | -1431 | -25755 | 78 | done (round 1) |
| 79 | Antalya | Anatolian | quay, market | -19574 | -25655 | 82 | done (round 1) |
| 80 | Alanya | Anatolian | quay, market | -14013 | -23984 | 68 | done (round 1) |
| 81 | Konya | Anatolian | inland, market | -11910 | -30505 | 82 | done (round 5) |
| 82 | Kayseri | Anatolian | inland, market | 1081 | -34805 | 78 | done (round 5) |
| 83 | Sivas | Anatolian | inland, market | 7749 | -39905 | 76 | done (round 5) |
| 84 | Nicosia | Cypriot | inland, market | -8099 | -17005 | 82 | done (round 5) |
| 85 | Famagusta | Cypriot | quay, market | -5588 | -16755 | 72 | done (round 1) |
| 86 | Limassol | Cypriot | quay, market | -9485 | -14555 | 72 | done (round 1) |
| 87 | Paphos | Cypriot | quay, market | -12169 | -15005 | 68 | done (round 1) |
| 88 | Medina | Hejazi | inland, market | 18964 | 36495 | 88 | done (round 5) |
| 89 | Khaybar | Hejazi | inland, market | 18531 | 30345 | 54 | done (round 5) |
| 90 | Tayma | Hejazi | inland, market | 14331 | 20695 | 56 | done (round 5) |
| 91 | Dumat al-Jandal | Desert | inland, market | 20090 | 9795 | 54 | done (round 5) |
| 92 | Buraydah | Desert | inland, market | 37844 | 27045 | 54 | done (round 5) |
| 93 | Hajr | Desert | inland, market | 49751 | 35695 | 76 | done (round 6) |
| 94 | Hofuf | Gulfi | inland, market | 62222 | 31945 | 70 | done (round 6) |
| 95 | Al-Wajh | Hejazi | quay, market | 5281 | 27645 | 54 | done (round 1) |
| 96 | Al-Luhayya | Hejazi | quay, market | 33297 | 80345 | 54 | done (round 1) |
| 97 | Sanaa | Hejazi | inland, market | 38883 | 82095 | 90 | done (round 6) |
| 98 | Saada | Hejazi | inland, market | 36934 | 74145 | 54 | done (round 6) |
| 99 | Najran | Hejazi | inland, market | 38536 | 70995 | 54 | done (round 6) |
| 100 | Zabid | Hejazi | inland, market | 35029 | 87845 | 60 | done (round 6) |
| 101 | Mocha | Hejazi | quay, market | 35029 | 92245 | 54 | done (round 1) |
| 102 | Aden | Hejazi | quay, market | 42405 | 94876 | 84 | done (round 1) |
| 103 | Marib | Hejazi | inland, market | 43733 | 81495 | 54 | done (round 6) |
| 104 | Shibam | Desert | inland, market | 58109 | 79195 | 54 | done (round 6) |
| 105 | Zafar | Gulfi | quay, market | 81665 | 73685 | 56 | done (round 1) |
| 106 | Sohar | Gulfi | quay, market | 93140 | 37107 | 66 | done (round 1) |
| 107 | Muscat | Gulfi | quay, market | 100934 | 40795 | 88 | done (round 1) |
| 108 | Nizwa | Gulfi | inland, market | 96560 | 44195 | 58 | done (round 6) |
| 109 | Tyre | Frankish | quay, market | -89 | -7493 | 76 | done (round 1) |
| 110 | Beirut | Coastal | quay, market | 1167 | -10605 | 56 | done (round 1) |
| 111 | Tripoli | Frankish | quay, market | 2640 | -13355 | 72 | done (round 1) |
| 112 | Latakia | Coastal | quay, market | 2394 | -18751 | 54 | done (round 1) |
| 113 | Antioch | Syrian | inland, market | 4025 | -22155 | 86 | done (round 6) |
| 114 | Edessa | Syrian | inland, market | 15414 | -26955 | 76 | done (round 6) |
| 115 | Harran | Syrian | inland, market | 16453 | -25455 | 54 | done (round 6) |
| 116 | Qaryatayn | Desert | inland, market | 8442 | -12305 | 54 | done (round 6) |
| 117 | Mosul | Abbasid | inland, market | 34206 | -22855 | 86 | done (round 6) |
| 118 | Tikrit | Mesopotamian | inland, market | 36588 | -14155 | 54 | done (round 6) |
| 119 | Wasit | Iraqi | inland, market | 45873 | -3633 | 58 | done (round 6) |
| 120 | Ana | Mesopotamian | inland, market | 29313 | -13505 | 54 | done (round 7) |
| 121 | Nisibis | Syrian | inland, market | 25936 | -26505 | 62 | done (round 7) |
| 122 | Amida | Mesopotamian | inland, market | 21649 | -30705 | 74 | done (round 7) |
| 123 | Tabriz | Abbasid | inland, market | 47890 | -31555 | 84 | done (round 7) |
| 124 | Ganja | Abbasid | inland, market | 48193 | -44555 | 64 | done (round 7) |
| 125 | Tbilisi | Abbasid | inland, market | 41394 | -49755 | 66 | done (round 7) |
| 126 | Dvin | Abbasid | inland, market | 40485 | -41155 | 66 | done (round 7) |
| 127 | Hamadan | Abbasid | inland, market | 57502 | -15155 | 68 | done (round 7) |
| 128 | Isfahan | Abbasid | inland, market | 71186 | -4405 | 94 | done (round 7) |
| 129 | Rayy | Abbasid | inland, market | 70146 | -19105 | 76 | done (round 7) |
| 130 | Shiraz | Abbasid | inland, market | 74910 | 10795 | 84 | done (round 7) |
| 131 | Yazd | Abbasid | inland, market | 82877 | -655 | 62 | done (round 7) |
| 132 | Kerman | Abbasid | inland, market | 94612 | 7445 | 68 | done (round 7) |
| 133 | Siraf | Gulfi | quay, market | 73403 | 20212 | 54 | done (round 1) |
| 134 | Ahvaz | Abbasid | inland, market | 58195 | 2245 | 66 | done (round 7) |
| 135 | Nishapur | Abbasid | inland, market | 102059 | -22205 | 84 | done (round 7) |
| 136 | Ankara | Anatolian | inland, market | -10307 | -40805 | 70 | done (round 7) |
| 137 | Samsun | Anatolian | quay, market | 4761 | -47605 | 54 | done (round 1) |
| 138 | Trabzon | Anatolian | quay, market | 19441 | -46155 | 62 | done (round 1) |
| 139 | Erzurum | Anatolian | inland, market | 26152 | -40705 | 70 | done (round 8) |
| 140 | Malatya | Anatolian | inland, market | 13335 | -32905 | 66 | done (round 8) |
| 141 | Adana | Anatolian | inland, market | 388 | -26155 | 62 | done (round 8) |
| 142 | Tanta | Egyptian | inland | -18347 | 4899 | 54 | done (round 2) |
| 143 | Fayyum | Egyptian | inland, market | -19011 | 12295 | 56 | done (round 8) |
| 144 | Qulzum | Egyptian | quay, market | -11606 | 8995 | 54 | done (round 1) |
| 145 | El-Tur | Desert | quay, market | -6973 | 17645 | 54 | done (round 1) |
| 146 | Qusayr | Egyptian | quay, market | -4130 | 28372 | 54 | done (round 1) |
| 147 | Aydhab | Upper Egyptian | quay, market | 5557 | 47296 | 54 | done (round 1) |
| 148 | Dongola | Upper Egyptian | inland, market | -20570 | 67745 | 56 | done (round 8) |
| 149 | Soba | Upper Egyptian | inland, market | -10957 | 80845 | 54 | done (round 8) |
| 150 | Barqa | Desert | inland, market | -62356 | -3655 | 56 | done (round 8) |
| 151 | Aksum | Upper Egyptian | inland, market | 15110 | 88195 | 54 | done (round 8) |
| 152 | Zeila | Desert | quay, market | 35637 | 102137 | 54 | done (round 1) |

## Full sweep — all places done

Done: 45 coastal towns (round 1), 19 inland towns (round 2), 16 shrines, Judea, Egypt and Jordan places (round 3), 16 Jordan, Syria and Iraq towns (round 4), 16 Hejaz, Iraq, Anatolia, Cyprus and Arabia places (round 5), 16 inland, Hejaz, Syria and Iraq places (round 6), 16 inland, Persia, Anatolia and Caucasus towns (round 7) and 8 final inland towns (round 8). Total: 152 places done, 0 queued.

Final totals from the global sweep:

- 152 places swept; 11,051 structure footprints checked.
- 0 wet corners; 0 base-to-ground gaps.
- 146 markets, 146 market scales and 146 jobs boards; smallest board-to-scale distance 8.8 m; 0 bad boards and 0 bad shop spots.
- All checked pools and cisterns show full water; no trees or palms stand in pools or on piers.

Open issues from the probes:

- None from the full sweep.
- The cosmetic notes from round 7 and round 8 are fixed in round 9: the sand patches on the square edge in Dvin, Isfahan and Rayy, and the square sand motes. A few day shots include a foreground roof corner; this is camera framing, not a world fault.

## Budget note (HD, fresh load, end of round 9)

Jerusalem: 14,770,510 scene triangles, 718 draw calls, 1566 MB heap after GC. Damascus: 14,449,963 triangles, 908 calls, 1592 MB after GC. Cairo: 14,477,453 triangles, 867 calls, 1590 MB after GC. All three are under 15M triangles and under 1600 MB after GC. Markets, market scales and jobs boards: 146 each.
