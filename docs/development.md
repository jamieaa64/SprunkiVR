# Developer guide

SprunkiVR has one launcher and a set of games that can also run on their own. The web build loads arcade games when a player chooses them. A standalone build includes the selected game, the shared code it uses and its assets. Both builds come from this checkout.

Before starting a feature, read [the branch workflow](hosting.md#branch-workflow). It covers shared testing, merging into `main` and retiring finished branches.

## Start a development server

Install Node.js 24.22.1 or later and npm. From the repository root, run

```sh
npm ci
npm run dev
```

The Cheetah Vite plugin downloads its matching compiler on first use and generates the match module under `src/game/`. Keep these generated files out of Git. Run `npm run build` for a production build and type check. Set `PURR_TOOLCHAINS` to a writable cache directory if the default cache is unavailable.

Open [the picker](http://127.0.0.1:5173/) and [the dashboard](http://127.0.0.1:5173/__dev/) in separate tabs. Use the port Vite prints if 5173 is busy. Try changing a display name in [the game list](../src/targets.mjs). Check the picker and the matching dashboard page, then undo the edit. Leave the game ID alone. Saved data and release tools use it.

| To try | Command |
| --- | --- |
| A second checkout | `npm run dev -- --port 5188` |
| Live edits on trusted Wi-Fi | `npm run local` |
| The compiled site on this computer | `npm run build` then `npm start` on port 4173 |
| Two devices on Wi-Fi, including Quest | `npm run quest` on HTTPS port 4443 |
| A tablet on the same network | `npm run tablet -- --host <private-ip>` on HTTP port 4173 |

The HTTPS commands use OpenSSL. They look for a private IPv4 address on `en0` by default. Pass an address after `--` to choose another interface. See [Quest setup](quest.md) for certificates, USB and the emulator.

## Cheetah multiplayer

Start with [two players on the same Wi-Fi](../README.md#play-together-on-the-same-wi-fi) or [set up an internet relay](hosting.md#multiplayer). Choose the relay before building. A public project key or custom relay URL takes precedence even on a private address. Leave both unset to test offline.

- [Vite](../vite.config.mjs) compiles the [Cheetah match](../src/social/match.ts) for two players at 60 ticks per second. Keep the Cheetah, Three.js binding and PurrNet Vite plugin versions together when upgrading. See [Cheetah for Three.js](https://purrnet.dev/docs/cheetah/getting-started/your-first-game?engine=three-js).
- [Transport selection](../src/social/transport.mjs) tells the [lobby connection](../src/social/link.ts) which rooms are available. [Session setup](../src/social/session.ts) loads the simulation on demand and connects to that relay. Use the same build on both devices.
- Send continuous controls through `RunInput`. Use [validated messages](../src/social/protocol.mjs) for discrete game events and host decisions such as Rail purchases. Apply rewards and saves on confirmed ticks so a rollback cannot apply them twice.

## Where to make a change

| Task | Start here |
| --- | --- |
| Add a game or split out an activity | [Follow Bakery from the shop to a standalone game](adding-a-game.md). The [target list](../src/targets.mjs) selects the assets. The [picker](../src/library.ts) and [arcade loader](../src/arcade/index.ts) open the game. |
| Plan route exchange with other railway games | Read the [open route format proposal](rail-route-exchange.md) for the example journey, scenery rules and compatibility checks. |
| Change the band or music | [The stage](../src/main.ts) handles placements. [Music](../src/music.ts) schedules the voices. See [assets and timing](#assets-and-timing). |
| Edit a model or card | Compare both phases in [the dashboard](dashboard.md) and follow the [pack guide](character-packs.md). |
| Give a performer a new move | [The animation guide](animations.md) covers the command, pose, sound and reuse in other games. |
| Change a setting or save | Start with [the settings panel](../src/launcher-settings.ts) and [profile storage](../src/social/saves.mjs). |
| Add a shared action | Check [the message format](../src/social/protocol.mjs) and [how players connect](hosting.md#multiplayer). |
| Ship a build | Follow [website hosting](hosting.md) or [itch.io packaging](releases.md). |

## Assets and timing

The checkout includes the art and music. Phase 1 alternates two 16-beat phrases at 200 BPM. Each lasts 4.8 seconds. Phase 2 uses 16 beats at 140 BPM. Start the first voice immediately and schedule later arrivals against the same Web Audio clock. Dinosaur Jam generates its calls and instruments in [the synthesiser](../src/dino-audio.mjs).

During development the stage reads WAVs from `public/band` and `public/phase2`. Compiled builds use [MP3s matched to those WAVs](releases.md#production-audio). If a new take works in development but fails during packaging, check its encoded copy and the target's music selection.

Only run `node scripts/import-band.mjs` when replacing the source banks. Set `SCRATCH_DIR` to the extracted folder containing `project.json` first. **The importer overwrites tracked icons and recordings.** Review the diff and [asset credits](../CREDITS.md) before committing.

## Game saves

Games read the active player from [profile storage](../src/social/saves.mjs). A save writes only the section that changed. For example, completing a Sprunki Jump run updates the distance without rewriting either music mix or the town.

| Storage key for the first player | Contents |
| --- | --- |
| `sprunkivr_p0` | Format version, initial, mute, tray names, selected pack and card collection |
| `sprunkivr_p0_vanilla` | Stage and meadow placements |
| `sprunkivr_p0_dino` | Dinosaur placements and sound mode |
| `sprunkivr_p0_hop` | Best distance and optional solo checkpoint with the course seed, act, flag, lives, score, rescues and power-ups. Version 2 adds a rescue mask per completed act and a Friends Meadow flag. Version 1 only counted earlier rescues, so it restores guardians first and fills patrol slots in order. Both use the current permitted lineup. |
| `sprunkivr_p0_blaster` | Best score, XP, gold, friends, equipment and progression mode |
| `sprunkivr_p0_rail` | Rail Free Play balance, trains and colours |
| `sprunkivr_p0_railGoal` | Optional private Rail savings goal with train ID, part and target level |
| `sprunkivr_p0_career` | Rail Career wallet, passengers delivered, active train and each owned train’s upgrades, livery and horn |
| `sprunkivr_p0_city` | Name display and a packed town or a reference to `sprunkivr.save.city.0` in local storage |
| `sprunkivr.bakery.2.0` | Up to three Bakery designs in local storage |

Slots use indices 0 to 2. The active slot and parental controls have separate cookies. Simon Says keeps optional missed words on the device, outside player progress. itch.io builds use local storage under `sprunkivr.itch.<target>.`.

The loader validates old combined profiles and writes game sections before replacing the original cookie with version 2. If a write fails, the next load retries missing sections and preserves newer independent saves. Large maps move to local storage after a verified write. If storage is full or blocked, the loader tries a complete City cookie. The first player also retains the original town backup.

Use a separate browser profile to compare old and new branches on the same host. Cookies span ports, while local storage belongs to one origin. Older builds cannot read the split game records.

When adding progress, define a section, validate it on load and call `persist` with its key. The reset routine enumerates the same sections. Run `node --test tests/profile-saves.test.mjs` to check migration and the combined cookie size. Run `npm run build` followed by `npm run test:settings` to check the upgrade and reset in Chrome.

## Reusing the cast

The [character guide](characters/README.md) links to 23 profiles with personalities, relationships and ideas for other games. Node tests and build scripts can read [the catalogue](../src/characters/catalog.mjs) directly. For a scene in `src/`, import the [model factories](../src/characters/index.ts), create each actor once and call its `animate` method each frame.

```ts
import { createSprunki, createHero, createCompanion, createFigure } from './characters'

const singer = createSprunki('pinki', 1)
const hero = createHero('E')
const rex = createCompanion()
scene.add(singer.root, hero.root, rex.root, createFigure('oren'))
// Each frame, pass time in seconds, then vocal energy or signed walking stride.
singer.animate(seconds, energy, inVR)
hero.animate(seconds, stride, focused, talking, worried)
rex.animate(seconds, stride)
```

Use a fresh rig for each animated actor. `createFigure` returns a lightweight, fixed pose that shares geometry across copies. Change its transform freely and treat the materials as shared. Use `iconURL('oren', 'a')` for a ready tile and `soundURL('oren', 0, true)` for the first night take. The other tile states are `b` for held and `c` for in use. On the music stage, Mr Black requires Phase 2 for both model and sound.

The [shared gestures](../src/characters/actions/gestures.ts) drive waving, clapping, dancing and cheering in Simon Says, the meadow and the city. For a crowd, attach `crowdGestures(body, color, id)` to a fresh figure or a dedicated group. Pass the move name and progress from 0 to 1 to the returned function. Call it with no arguments to reset. Each figure keeps its own hands. Wide characters have extra clearance. Face-specific props such as the tongue still need a matching mouth on the model.

For a longer routine with props and sound, [create a performer and sample a clip](animations.md#reuse-an-existing-animation).

## Runtime and browser permissions

See [browser permissions](hosting.md#browser-permissions) for the hosted headers. Check [sound output](playing.md#headphones-and-speakers) before changing device selection.

[The runtime](../src/runtime.ts) owns the Three.js renderer and one animation loop. [Tracking](../src/tracking.ts) handles WebXR rays, hands, controllers and lost poses for every mode. Music stays on the Web Audio clock. Decoded loops are cached for up to ten performers, giving priority to anyone playing or waiting to join. The art and rigs remain local to the page.

`npm run test:render` counts WebGL submissions and triangles over ten stereo frames in the Quest 3 emulator. Compare the same stage line-up with the same build settings. This measures work submitted to the renderer. Check frame pacing, comfort and hand tracking on a physical Quest as well.

The animated eyes in Phase 1 use one curved surface per eye. Each pupil and lid is drawn on that surface so the colours stay together when the viewer moves. In Phase 2 the pupil, white and rim meet along shared edges. `npm run test:motion` checks both eye positions and six moving poses for every performer. It compares a 24-bit depth buffer with a 16-bit stress test to catch stripes caused by nearly overlapping surfaces. For a physical check, put Oren, Gray and Simon in the middle, let them sing and look slowly across the row. Repeat with Phase 2 enabled and Mr Black on a pad.

Phase 2 uses steady lighting and a stationary VR backdrop. `npm run test:night` checks that the backdrop stays still, compares the middle of all 20 animated faces with the scenery visible and hidden from two eye positions, and checks that J and E return to their usual expressions. To save a preview, set `ARCADE_PREVIEW` to an existing output directory.

## Static hosting and Vercel

For solo play, serve `dist/` over HTTPS. The [hosting guide](hosting.md) explains what runs on the server, how to test feature branches and how to release or roll back.

## Verify

Run `npm test` for the Node tests and `npm run build` for TypeScript and the compiled site. Install Google Chrome for the browser checks. Rebuild after source changes and keep `dist/` unchanged while a test is running.

| What changed | Commands |
| --- | --- |
| Picker, drag and drop, timing or simulated hands | `npm run test:browser` and `npm run test:browser -- --standalone` |
| Profiles, settings or sound output | `npm run test:settings` and `npm run test:audio` |
| Standard gamepads and mouse look | `npm run test:gamepad` runs Chrome with simulated standard gamepad input, then the Steam Deck WASD and mouse layout with touch enabled and no gamepad devices. Check button labels, stick drift, audio and reconnect on the actual laptop as well. |
| Touch controls or switching games | `npm run test:touch`, `npm run test:arcade` and `npm run test:round-end` |
| Cast or choreography | `npm run test:packs`, `npm run test:dino` and `npm run test:simon` |
| Arcade rules or interiors | Choose `npm run test:blaster`, `npm run test:rescue`, `npm run test:city`, `npm run test:bakery` or `npm run test:pizza` |
| Rendering or comfort | `npm run test:render`, `npm run test:motion` and `npm run test:night`, then try a headset |
| Rooms and input from two players | `npm run test:multiplayer` and `npm run test:relay` |
| Dashboard, startup or packaging | [Release checks](releases.md#verification) |

The City test compares draw calls before and after paving the nine-district map from one viewpoint. Use [the performance report](releases.md#local-performance-checks) to check repeated visits to a game.

After building, run `node tests/rail-editor.mjs` to check Budget, editing, file round trips and four services in Chrome. Run `node tests/rail-import.mjs` to check plain [route files](rail-route.md). The [shared dimensions](../src/arcade/rail-dimensions.mjs) define the gauge between the inside faces of conventional rail heads. The original worlds keep their walking, seat and network coordinates under a wider parent. Route files use metres directly and widen vehicles in their local frames. A new locomotive needs to align its wheel treads with these shared dimensions.

Run `npm run test:rail` for Rail controls, station visits, career and simulated WebXR. Use `npm run test:rail-render` to compare matching Chrome views across stops, platform approaches and tunnel cutaways. It builds an isolated copy with a fixed passenger list and clock. Compare draw calls and triangle counts at the same resolution. First-visit timings are diagnostic and vary by machine.

Run `npm run test:city:quest` for two complete stereo train rides in the Quest 3 emulator. It checks both eye viewports, all three views, controller and pinch input, turn shading and station stops on the starter loop and in a nine-district city with twelve trains. Set `ARCADE_PREVIEW` to an output directory to save stereo screenshots. The log shows median draws per eye and triangles across both eyes. The measured FPS comes from the host browser. Check the 90 Hz target and ride comfort on a physical Quest.

Build with the [relay variables](hosting.md#multiplayer) unset for the default two-browser tests. Close any loopback signalling service using port 5280. Run the two tests one at a time. They start Cheetah’s temporary loopback signalling service and use Chrome. The multiplayer test checks approval, handoffs, arcade play, Rail saves and a simulated controller. For a live smoke test, run `node tests/relay.mjs --public`. It contacts PurrNet’s shared development relay with two test players and disables direct browser connections.

With both relay variables unset, `npm run dev` on localhost uses PurrNet’s shared development relay. To test a compiled build with two browsers on one computer, run `npm start` after building and `npx purr-relay` in a second terminal on a trusted network. This uses port 5280 for signalling. The Wi-Fi commands already include the local relay on port 4443. Both local methods connect browsers directly and can expose their network addresses to each other.

If a live room drops, compare the message on each device. The lobby shows the disconnect reason and, when available, the last ping, a recent frame gap of at least 250 ms and whether the page was hidden or the device reported being offline. A frame gap can come from a suspended tab. It does not measure network latency. The diagnostic omits the room code and raw transport messages.

The host approves one guest. City and Bakery stay solo. Check the following behaviours in a room.

- In Vanilla and Dino, take and release characters from both sides. Guests advance walks and throws locally between host corrections at about 8 Hz. Held characters use the hand position.
- In Sprunki Jump and Blaster, both browsers advance their boards from the same starting conditions and confirmed inputs at 60 Hz. Cheetah rolls back the recent inputs. Each browser redraws its own runner from the last confirmed position with up to 72 predicted steps and smooths large corrections on the local model. Jump previews moving patrols and rebounds against temporary copies, and tracks the visible runner with the camera each frame. Rescue ownership, hits, rewards, sounds and saves use confirmed ticks.
- In Rail, switch drivers and engage Auto while moving. The guest sends movement, heading and throttle. Between host updates at up to 12 Hz, the guest train coasts for up to 150 ms. Only the host settles fares, purchases and unlocks. Check the guest's own wallet after leaving.
- In Simon Says, each routine starts on the same confirmed command for both players. Only recognised action numbers travel. In Chess, both animations finish before the next clock starts. The host includes the moving side’s elapsed milliseconds with each legal move.

Run `npm run test:cheetah` to check the compiled match, input expiry and repeatability. A held control gets a new sequence number every frame. After 12 ticks (200 ms) without a new sample, both simulations release movement, jump, fire and Rail power.

Run `npm run test:relay -- --recovery` separately on loopback. It uses the same two browsers to leave and rejoin rooms across the multiplayer games. In Rail it suspends the guest, interrupts traffic in both directions and checks the guest stops on the host’s screen. It then checks that input resumes and that closing the host returns the guest to the lobby. After the room closes, the host creates a new code and approves the guest again.

For a longer Sprunki Jump comparison, build the previous version of the game in a separate checkout. Run these commands from this checkout, one at a time, with port 5280 free.

```sh
SPRUNKI_BASELINE_ROOT=/absolute/path/to/previous/checkout node tests/relay.mjs --stress
node tests/relay.mjs --stress
```

Each run uses two disposable Chrome profiles. It alternates movement for 30 seconds on loopback and repeats with 60 ms and then 190 ms of added send delay, up to 30 ms of jitter and occasional stalls. Compare abrupt guest movement, frame callbacks, renderer task time, outgoing payload bytes and time until both players see Pause take effect. These measurements exclude network headers, GPU time and real Wi-Fi conditions.

To test [local rooms](quest.md) over Wi-Fi, leave the relay variables unset and start `npm run quest`. In a second terminal, use the Mac's private IPv4 address. Both players use the same HTTPS server on port 4443. The relay check blocks external web requests and verifies local signalling.

```sh
SPRUNKI_TEST_LAN="$(ipconfig getifaddr en0)" npm run test:relay
SPRUNKI_TEST_LAN="$(ipconfig getifaddr en0)" npm run test:multiplayer
```

To check the separate HTTP tablet site, start the tablet server and run `node tests/tablet.mjs "http://$(ipconfig getifaddr en0):4173/"`.

These tests drive a browser on the Mac. Check touch gestures on a tablet and tracking on a headset before reporting device results.
