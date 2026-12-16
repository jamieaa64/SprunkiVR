# SprunkiVR

SprunkiVR is a browser game collection built with Three.js, Web Audio and WebXR. Players arrange a band, direct performers in Simon Says, build a town and explore arcade games on desktop, tablet or Quest. The launcher loads each arcade game on first use. The same code also produces standalone HTML5 games for itch.io.

[Play guide](docs/playing.md) · [Quest setup](docs/quest.md) · [Developer reference](docs/development.md) · [Releases](docs/releases.md) · [Credits](CREDITS.md)

## Branches and environments

Production follows `main`. The shared preview at `dev.sprunkivr.org` follows the feature branch selected for testing. The `local.sprunkivr.org` shortcut redirects to a development machine on the local network. The [branch and release workflow](AGENTS.md) covers preview protection, switching branches and rollback.

## Local development

The project requires Node.js 22.12 or later and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open [the game picker](http://127.0.0.1:5173/). Vite uses port 5173 by default. A second checkout can run on a different port with `npm run dev -- --port 5188`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server with live reload on 127.0.0.1 |
| `npm run local` | HTTPS development server on a private Wi-Fi address, port 4443 |
| `npm run build` | Type-check the project and generate the website in `dist/` |
| `npm start` | Preview an existing build on 127.0.0.1, port 4173 |
| `npm run quest` | Build and serve the production game over HTTPS on port 4443 |
| `npm run tablet -- --host <private-ip>` | Build and serve an HTTP preview on port 4173 |

The HTTPS commands use OpenSSL and a temporary certificate. Both default to the private IPv4 address on `en0`. To select a different interface, pass its address after `--`. See [Quest setup](docs/quest.md) for Wi-Fi, USB forwarding and browser emulation.

## Settings and saves

The gear on the game picker opens **Settings**. Audio output, Phase 2 and multiplayer are managed there. Phase 2 contains gore. Phase 2 and multiplayer start disabled and require an adult check. Changes apply immediately to all three profiles in the browser.

The web launcher keeps game saves separate for each player. Shared cards and preferences stay in the profile. Large towns and Bakery designs use local storage. [Save formats and migration](docs/development.md#game-saves) describes how older profiles upgrade. Standalone builds keep saves separate by game. **Clear all game cookies** asks for confirmation before removing local progress. There is no account or cloud sync.

**Cheat tools** opens the in-game Simon Says gallery and recording controls. The [play guide](docs/playing.md#simon-says-cheat-tools) covers access, recording and local history.

## Developer dashboard

On the development server, **Settings → Dev tools ↗** opens the [dashboard](http://127.0.0.1:5173/__dev/) in a separate tab. It requires a literal IP address of `127.0.0.1` or `192.168.0.*`. The dashboard and WebXR emulator are excluded from production builds, including staging and itch.io packages.

The dashboard lists games, character packs, visitors, animations, packages, documentation and build history. The game picker, dashboard and ZIP builder share [the target definitions](src/targets.mjs). A new target supplies its name, assets, cast and guide in one place. See [Adding a game](docs/releases.md#adding-a-game-to-the-library).

| Area | Source and documentation |
| --- | --- |
| Launcher and Settings | [Game picker](src/library.ts), [settings](src/launcher-settings.ts), [profiles](src/social/saves.mjs) |
| Games and loading | [Main scene](src/main.ts), [arcade modules](src/arcade/index.ts), [performance checks](docs/releases.md#local-performance-checks) |
| Characters | [Pack guide](docs/character-packs.md), [profiles](docs/characters/README.md), [phase changes](docs/characters/phases.md) |
| Animation | [Authoring guide](docs/animations.md), [command catalogue](src/characters/actions/catalog.json) |
| Multiplayer | [Invites and controls](docs/playing.md#play-together), [local and hosted transport](docs/development.md#static-hosting-and-vercel) |

## Builds and releases

The website build serves solo play from static files. Hosted multiplayer also requires the room service, relay and Redis. The [development reference](docs/development.md) describes the server configuration.

The ZIP builder requires `zip` and `unzip`. Install FFmpeg with `libmp3lame` for [smaller music downloads](docs/releases.md#audio-in-zips). Without it, ZIPs include the selected WAV recordings. Run a command from the repository root to package the launcher or a single game.

```sh
npm run zip -- all 0.2.0
npm run zip -- bakery 0.2.0
```

Each archive contains `index.html` at its root. **Dev tools → Builds** provides the command and lists completed archives. Commands and downloads are available only through `127.0.0.1`. Uploads to itch.io and upload confirmations are manual. See the [release guide](docs/releases.md) for output locations, version records and verification.

## Tests

```sh
npm test
npm run build
npm run test:settings
npm run test:dashboard
npm run test:releases
```

Browser tests use Playwright with Google Chrome. The [test reference](docs/development.md#verify) lists game, multiplayer and rendering checks. [Release checks](docs/releases.md#verification) cover startup, ZIP contents and dashboard isolation.

## Assets and timing

The music banks in `public/band/` and `public/phase2/` use zero-based character slots. Phase 1 alternates two 16-beat phrases at 200 BPM. Phase 2 uses 16-beat phrases at 140 BPM. Web Audio schedules each voice and synchronises the performers. Dinosaur Jam synthesises its calls and instruments.

To rebuild the banks from an extracted source project, set `SCRATCH_DIR` to the directory containing `project.json` and run `node scripts/import-band.mjs`. The importer replaces the generated icons and recordings. The [character asset guide](docs/character-packs.md#art-sound-and-phase-changes) describes the source art, rigs and portrait sheets.

## Credits and licences

SprunkiVR is an independent fan game based on **Sprunki** by [NyankoBfLol](https://nyankobflol.itch.io/). The original project credits @craftyvision and @IncrediFedor1825 for additional modding resources.

The original SprunkiVR code is licensed under [GPL v2 or later](LICENSE.txt). The contributors’ original 3D art and animation are licensed under [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Original Sprunki assets and third-party components retain their own terms. See [Credits and licences](CREDITS.md) for sources, attribution and licence scope.
