# Sound credits

The small sound files in `sounds/` are real recordings, played quietly for coins, buying, jobs done and footsteps.
If a file cannot load, the game falls back to a soft made sound.

| File | Sound | Source | Author | License |
| --- | --- | --- | --- | --- |
| `coin.ogg` | Coin drop | OpenGameArt, "Coin Drop" | Vinrax | CC0 |
| `buy.ogg` | Cash register | Wikimedia Commons, "Cash register.ogg" | — | Public domain |
| `done.ogg` | Job done chime | OpenGameArt, "Well Done" | qubodup | CC0 |
| `step01.ogg`, `step02.ogg`, `step03.ogg` | Footsteps on sand and stone | OpenGameArt, "Footsteps" | — | CC0 |

All other sounds in the game are made in code (wind, sea, crowd murmur, horn, sword, animals).

## Libraries already in the project

- three.js (MIT) — `three.min.js`
- PeerJS (MIT) — `peerjs.min.js` — used for friend-code joining and party play.

## Map data

- Coastlines, rivers and lakes: **Natural Earth** 10m physical data (public domain) — warped to the game's world grid in `coastline.js` and `hydro.js`.
- Ground heights: **Mapzen / Tilezen elevation tiles** (`elevation-tiles-prod`, from SRTM and other public surveys), free to use with credit — https://registry.opendata.aws/terrain-tiles/ — reduced to the game's world grid in `elevation.js`.

## Fonts (bundled in `fonts/`)

- **EB Garamond** — SIL Open Font License 1.1 — licence in `fonts/OFL-EBGaramond.txt`
- **IM Fell English** and **IM Fell English SC** — SIL Open Font License 1.1 — licence in `fonts/OFL-IMFellEnglish.txt`

## Icons (in `icons/`)

The 93 small pictures are 3D renders made for this project with Three.js, in the game's own low-poly style. No outside art.

## Design lessons (no art, names or code copied)

- **Elden Ring**: a calm screen with only what matters now, strong light and mood, and menus that wait until you open them.
- **GTA V Online**: money is always on screen, jobs are short with a clear Safe / Bold / Reckless pay choice, and wealth can be shown on your character, mount and caravan.
- **Red Dead Redemption 2**: small living details — quiet real sounds, footsteps, day and night moods in towns, and a wardrobe you can turn and compare.
