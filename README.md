# Web San Andreas

**A browser-playable port and long-running implementation of San Andreas, powered by Three.js and Rapier.**

Created by [Teo Zeng](https://teozeng.dev/) · [GitHub](https://github.com/Sir-Teo)

[**Play the game**](https://sir-teo.github.io/web-gta/) · [World content](docs/static-world-content.md) · [Implementation status](docs/GAPS_CHECKLIST.md)

> [!WARNING]
> This is an independent, work-in-progress fan project. It is not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Native asset availability and redistribution rights are documented in [asset provenance](docs/ASSETS.md).

## What is included

- A streamed San Andreas world that begins in Grove Street
- Walking, sprinting, jumping, swimming, crouching and on-foot combat
- Native vehicles, ambient traffic, pedestrians and traffic lights
- Cars, bikes, boats, planes and helicopters, including the Hydra
- The original mission scripts and campaign systems under active development
- A full-map waypoint system, local browser saves and PWA installation
- Desktop, touch and gamepad controls
- Optional downloads for full offline play

The project uses original native world data and streamed archive chunks. A native Greenwood can be found near the starting area, while verified world placements provide vehicles and population across the map.

See [world content](docs/static-world-content.md) for packaging and streaming details, [weapons](docs/research/PLAYABLE_WEAPONS.md) for combat coverage, and [aircraft](docs/research/PLAYABLE_AIRCRAFT.md) for flight support.

## Play

Open the [live game](https://sir-teo.github.io/web-gta/) in a current desktop or mobile browser.

For the best experience:

- Use a desktop browser with WebGL 2 support.
- Vulkan is not required: the game uses WebGL 2, and the browser selects its available graphics backend.
- Keep at least 1 GB of free storage if you plan to download the full offline package.
- Allow the initial Grove Street package to finish loading before starting a new game.
- Use HTTPS or the local development server; browser modules and game assets may not work with `file://`.

## Controls

| Action | Desktop |
| --- | --- |
| Move | `W` `A` `S` `D` |
| Sprint / jump / crouch | `Shift` / `Space` / `C` |
| Aim / fire | Right mouse / left mouse or `Ctrl` |
| Cycle weapons | `Q` / `E` or mouse wheel |
| Reload or melee | `R` |
| Open arsenal | `` ` `` |
| Enter or exit a vehicle | `F` |
| Drive / steer / handbrake | `W` / `S`, `A` / `D`, `Space` |
| Horn | `H` or `Caps Lock` |
| Map / pause / camera | `M` / `Escape` / `V` or `Home` |
| Recruit or command crew | `G` / `H` while targeting |

Aircraft use `W`/`S` for throttle, arrow keys for pitch, `A`/`D` for bank and `Q`/`E` for rudder. Use `G` for retractable gear and `T` to switch the Hydra between hover and forward flight.

On touch devices, the left stick controls movement and dragging the right side controls the camera. Vehicle, aircraft, swimming and cutscene controls adapt automatically. Touch and mouse sensitivity can be adjusted from **Controls**.

## Saves and offline play

- Progress is autosaved in browser storage.
- Open **Save / Load** to create a browser save or export/import a JSON save file.
- On a phone, use the browser's **Add to Home Screen** action to install the PWA.
- Open **Controls → Storage** to download the full offline game package.

The optional offline download is roughly 900 MB. It can be paused and resumed, and the Storage screen shows how much data is retained. Without the full download, installed games cache content as it is played and can remain usable in areas already downloaded.

## Mods

Two kinds of mods are supported, and both stay on your device:

### Vehicle upgrade catalog (in game)

Press `Escape` to open the menu and choose **Mods**. The panel lists every upgrade allowed by the game data (`carmods.dat`), grouped under **All**, **Chassis Parts**, **Wheels**, **Dummy Parts**, or a single vehicle model — pick a category to filter the list. The panel is a catalog: to fit the parts, drive the vehicle to a mod shop in the world. Fitted upgrades and paintjobs are saved with the vehicle.

### Texture replacements (Content workshop)

Open the [Content workshop](assets.html) (also at `/assets.html` on the dev server):

1. Optional: use **Open a .txd or .img file** to inspect your own PC texture files. This previews them only; it does not change the game.
2. To replace a game texture, search the GTA Stuff catalog by texture name (for example `road` or `grass`), select a result, and press **Apply to matching game texture**. **Install Nature & Terrain pack** instead applies every catalog texture whose name matches nature keywords.
3. Reload the game page. Replacements load at startup and replace every game texture with the same name (case-insensitive).
4. Press **Remove all replacements** on the workshop page and reload to restore the original textures.

Replacement images are capped at 1024 px, are stored in browser storage (IndexedDB) on this device only, and are never uploaded. The [Models workshop](models.html) previews `.dff` model files the same local-only way.

PC script mods (`.asi`, CLEO and similar) from sites such as LibertyCity or Nexus Mods cannot run in the browser build — there is no ASI/CLEO loader — so use the catalog and workshop routes above.

## Development

### Requirements

- Node.js 20 or newer
- npm
- A browser with WebGL 2 support

### Run locally

```sh
npm install
npm run dev
```

The Vite server also exposes the asset and model workshops at [`/assets.html`](http://127.0.0.1:5173/assets.html) and [`/models.html`](http://127.0.0.1:5173/models.html).

### Build

```sh
npm run build
```

To produce the GitHub Pages deployment:

```sh
BASE_PATH=/web-gta/ npm run build
```

The static output is written to `dist/`.

## Verification

```sh
# Unit tests
npm test

# Browser tests
npm run test:browser

# Chromium startup with Vulkan disabled
npx playwright test tests/browser/vulkan-disabled.spec.ts

# GitHub Pages production smoke test
npm run test:production
```

Browser tests start an owned server on port `5189` by default. Additional environment variables:

| Variable | Purpose |
| --- | --- |
| `PW_PORT` | Use a different test server port |
| `PW_WORKERS=1` | Run browser tests serially |
| `PW_CHROMIUM_EXECUTABLE` | Use an alternate Chromium executable |

The production smoke test builds and verifies the game under `/web-gta/`. Test screenshots are stored in the ignored `artifacts/` directory.

## Technical documentation

- [World packaging and streaming](docs/static-world-content.md)
- [Asset provenance](docs/ASSETS.md)
- [Mission tools](docs/port/README.md)
- [Campaign status](docs/port/STATUS.md)
- [Remaining gameplay gaps](docs/GAPS_CHECKLIST.md)
- [Fidelity audit](docs/FIDELITY_AUDIT.md)
- [Playable weapons](docs/research/PLAYABLE_WEAPONS.md)
- [Playable aircraft](docs/research/PLAYABLE_AIRCRAFT.md)

## Contributing

Contributions are welcome when they include focused changes and relevant tests. Before submitting larger work, check the [open gaps checklist](docs/GAPS_CHECKLIST.md) and [campaign roadmap](docs/port/ROADMAP.md) to avoid duplicating an active implementation area.
