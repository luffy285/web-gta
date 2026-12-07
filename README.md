# San Andreas browser game

A single-player browser game. Start the campaign or continue from a saved checkpoint. [Play on GitHub Pages](https://sir-teo.github.io/web-gta/)

## Play

The same game is available from the dedicated [game page](https://sir-teo.github.io/web-gta/game.html).

If you open the downloaded `game.html` file directly, it redirects to the hosted game. Browsers block the game scripts and assets when they are opened from a `file://` URL.

The static content includes all 16,297 archive entries and 212 vehicle definitions. The vehicle audit resolves all 212 models, including four corrupt depot sources repaired at load (coordinate sanitize, box-collision fallback). A native Greenwood is drivable near the starting point. Fixed-model car spawns now load nearby from the original world records, with original models, paint, collision and handling. Seventeen native aircraft are flyable, including nine helicopters and the Hydra with switchable VTOL. A bounded civilian population walks native sidewalk links nearby. Ambient traffic drives the original road links under a port of CCarCtrl, braking for obstacles and traffic lights and stopping before unloaded road, with seated native drivers; the popcycle's budgets set ped and car density (36/44 device clamp), and the original script runs the story from its first mission. See [world content](docs/static-world-content.md).

| Action | Keyboard and mouse |
| --- | --- |
| Move, sprint, jump, crouch | WASD, Shift, Space, C |
| Aim, fire, cycle weapons | Right mouse, left mouse or Ctrl, Q/E or mouse wheel |
| Camera, map, pause | V or Home, M, Escape |
| Enter or exit a vehicle | F |
| Drive | W/S for pedals, A/D to steer, Space for handbrake, H or Caps Lock for horn |
| Recruit and command a crew | Aim at a Families member and press G or H. With a crew, G follows and H holds position. |

Weapons reload automatically. Use the map to set a waypoint. In flight, W/S changes throttle, Arrow Up/Down controls pitch, A/D banks, Q/E steers the rudder, and G toggles retractable gear. Use T to switch the Hydra's flight mode.

A new game starts CJ with the whole arsenal loaded and full body armour, and INTRO's closing weapon clear-out hands them back (the original starts him with nothing). **Backquote opens the arsenal**, with all 44 handheld weapon/equipment IDs unlocked, native models, HUD icons and use animations. Right mouse aims (with a gun it also drops CJ out of a sprint into the aimed walk); left mouse while aiming, or Ctrl, fires/uses the selected item. R reloads guns (with native reload animations for ten supported weapons) or swings the equipped melee weapon; Q and E or the mouse wheel cycle weapons. The arsenal includes an ammunition refill button. Firearms damage civilians and cars; rockets, grenades, remote satchels, fire and gas have distinct behaviors. Select the detonator to trigger placed satchels. Camera use downloads a PNG; night/thermal goggles toggle their view; use the parachute while airborne to slow descent. Ammo, effects and civilian/traffic movement pause with menus. Weapon tuning and aim correction are approximate browser implementations; dual wielding, stealth executions and the remaining reload animations remain unfinished. Confirmed hits improve weapon practice, reducing reload time and spread. A crime that raises the wanted level is reported over the police scanner (the crime's code, where, and what CJ is in or on, in the SCRIPT pack's scanner words, built as the iOS port's executable builds it), and an emergency vehicle's radio plays the emergency channel: the dispatcher between bursts of static, from the iOS port's AA pack. Wanted levels bring foot police, whose rounds go astray in proportion to their inaccuracy (street cops miss more often than SWAT, the FBI or the army); siren cars flash red and blue coronas from their light bars: at one star they club an unarmed suspect with the nightstick and bust him once he is knocked down. See [weapon implementation](docs/research/PLAYABLE_WEAPONS.md).

Open **M → Aircraft → Fly from Verdant Meadows** to start on the original airfield in the same world. W/S adjusts throttle, ↓/↑ raises/lowers the nose, A/D banks, Q/E steers the rudder, G toggles retractable gear, and Space brakes on the ground. F exits after landing and stopping. The flight HUD shows airspeed, height above ground, throttle and gear. Nearby supported planes also spawn at original IPL locations. Planes, helicopters and the Hydra's VTOL fly by a port of the iOS executable's CVehicle::FlyingControl with each model's flying handling. Space stabilizes hover, T switches Hydra flight mode, Ctrl fires mounted guns and B launches rockets on supported military aircraft. Collision and weapon damage can destroy aircraft. Helicopter searchlight pursuit, rotor-gated flight response and pilot seating run through the port; full-mission flight choreography remains unfinished. See [aircraft implementation](docs/research/PLAYABLE_AIRCRAFT.md).

Money, ammunition, the weapons held, weapon and driving skill, collected pickups, sprayed tags, stunt jumps, explored map squares and the last save point save locally; a game started after a save point was used skips the introduction and resumes there, and the menu then offers New Game (with the original's confirmation) to start over.

For full offline play, install the game from its HTTPS website, open **Controls → Storage**, and choose **Download full game for offline use**. This downloads about 900 MB of world, audio and game data into browser storage; progress can be cancelled and resumed, and the Storage line shows what is kept. Keep enough free space on the device. Without this download, the installed game still caches data as you play and works offline in places it has already downloaded.

See the [remaining gaps checklist](docs/GAPS_CHECKLIST.md) for implemented features and outstanding work.

## Playing on a phone or tablet

- Walk with the left stick and drag on the right to look. Tap the weapon icon to cycle forward or swipe left to cycle back.
- The controls change for driving, flying, swimming, shops, and cutscenes. Tap the radar to open the map.
- Use **Controls** to adjust the layout, steering and sensitivity. Use **Display** to adjust graphics, population, subtitles, and radar.
- Add `?touch=1` to force touch controls or `?touch=0` to hide them. Bluetooth gamepads and paired keyboards also work.
- On an iPhone, use **Share → Add to Home Screen** for a standalone window. Once installed and played online, the game can reopen offline and use its cached content.

## Development

```sh
npm install
npm run dev
```

Use `npm run build` for static hosting. GitHub Pages uses `BASE_PATH=/web-gta/`. The development server includes `assets.html`, `models.html`, and the gameplay test tools.

- [World packaging](docs/static-world-content.md) and [asset provenance](docs/ASSETS.md)
- [Mission tools](docs/port/README.md) and [campaign status](docs/port/STATUS.md)
- [Open gameplay gaps](docs/GAPS_CHECKLIST.md) and [fidelity evidence](docs/FIDELITY_AUDIT.md)

## Verification

```sh
npm test
npm run test:browser
npm run test:production
```

Browser tests use an owned development server on port 5189 by default. Set `PW_PORT` for a separate checkout, `PW_WORKERS=1` for serial runs, or `PW_CHROMIUM_EXECUTABLE` to use another Chromium installation. The production smoke test checks the built game under `/web-gta/`. Test screenshots go to the ignored `artifacts/` directory.
