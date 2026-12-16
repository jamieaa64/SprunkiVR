# Development reference

## Game saves

[Profile storage](../src/social/saves.mjs) exposes one in-memory player to the games. Each setter writes only the section it changes. For example, completing a Hop run updates the distance without rewriting either music mix or the town.

| Web storage key for the first player | Contents |
| --- | --- |
| `sprunkivr_p0` | Format version, initial, mute, tray names, selected pack and card collection |
| `sprunkivr_p0_vanilla` | Stage and meadow placements |
| `sprunkivr_p0_dino` | Dinosaur placements and sound mode |
| `sprunkivr_p0_hop` | Best distance |
| `sprunkivr_p0_blaster` | Best score, XP, gold, friends, equipment and progression mode |
| `sprunkivr_p0_city` | Name display and a packed town or a reference to `sprunkivr.save.city.0` in local storage |
| `sprunkivr.bakery.2.0` | Up to three Bakery designs in local storage |

Slots use indices 0 to 2. The active slot and parental controls have separate cookies. Simon Says keeps optional missed words on the device, outside player progress. itch.io builds use local storage under `sprunkivr.itch.<target>.`.

The loader validates old combined profiles and writes game sections before replacing the original cookie with version 2. If a write fails, the next load retries missing sections and preserves newer independent saves. Large maps move to local storage after a verified write. If storage is full or blocked, the loader tries a complete City cookie. The first player also retains the original town backup.

Use a separate browser profile to compare old and new branches on the same host. Cookies span ports, while local storage belongs to one origin. Older builds cannot read the split game records.

When adding progress, define a section, validate it on load and call `persist` with its key. The reset routine enumerates the same sections. Run `node --test tests/profile-saves.test.mjs` to check migration and the combined cookie size. Run `npm run build` followed by `npm run test:settings` to check the upgrade and reset in Chrome.

## Reusing the cast

The [character guide](characters/README.md) links to 23 profiles with personalities, relationships, source links and ideas for future games. [The catalogue](../src/characters/catalog.mjs) supplies stable IDs, names, musical parts, relationships and file lookups. Import it directly in Node tests and build scripts. Games can import the same data and the model factories from [src/characters/index.ts](../src/characters/index.ts).

```ts
import { createSprunki, createHero, createCompanion, createFigure, iconURL, soundURL } from './characters'

const singer = createSprunki('pinki', 1)
const hero = createHero('E')
const rex = createCompanion()
scene.add(singer.root, hero.root, rex.root, createFigure('oren'))
// Each frame, pass time in seconds, then vocal energy or signed walking stride.
singer.animate(seconds, energy, inVR)
hero.animate(seconds, stride, focused, talking, worried)
rex.animate(seconds, stride)
```

Use a fresh rig for each animated actor. `createFigure` returns a lightweight, fixed pose that shares geometry across copies. Change its transform freely and treat the materials as shared. Use `iconURL('oren', 'a')` for a ready tile and `soundURL('oren', 0, true)` for the first night take. The other tile states are `b` for held and `c` for in use. Mr Black requires phase 2 for both model and sound.

The [shared gestures](../src/characters/actions/gestures.ts) drive waving, clapping, dancing and cheering in Simon Says, the meadow and the city. For a crowd, attach `crowdGestures(body, color, id)` to a fresh figure or a dedicated group. Pass the move name and progress from 0 to 1 to the returned function. Call it with no arguments to reset. Each figure keeps its own hands. Wide characters have extra clearance. Face-specific props such as the tongue still need a matching mouth on the model.

## Using the animations in another game

[createPerformer](../src/characters/actions/index.ts) adds Oren, Pinki or Simon to a Three.js group. Create the performer once, then call `sample` each frame with the clip name, seconds since the action began and the game clock in seconds.

```ts
import { createPerformer } from '../characters/actions'

const visitor = createPerformer(town, 'pinki')
visitor.anchor.position.set(2, 0, 1)

function update(now: number, startedAt: number) {
  return visitor.sample('balloon', now - startedAt, now)
}
```

`sample` returns false and restores the idle pose when the action ends. Call `stop()` to interrupt it. Pass an optional third argument to `createPerformer` for sound effects, water and voice cues. The [stage](../src/arcade/simon-stage.ts) shows how to share one audio setup across performers.

The [animation catalogue](../src/characters/actions/catalog.json) is the shared, machine-readable source for [clips](../src/characters/actions/clips.mjs), the gallery and the [command parser](../src/arcade/commands.mjs). Each record has a stable numeric `id`, canonical `name`, `group`, `duration` in seconds, short `description`, intended `purpose`, visible `action`, exact `synonyms` and optional-match phrases in `related`. Append new records at the end and set the ID to the zero-based array position to preserve existing multiplayer numbers. Choose a group by the action it describes. The gallery sorts groups and actions alphabetically and splits larger groups into Quest pages of up to six clips. Add poses in [actor.ts](../src/characters/actions/actor.ts). Run `node scripts/simon-portraits.mjs` after changing the menu poses. Run `node scripts/arcade-portraits.mjs` to refresh the Meadow Hop and Sprunki City covers when their models change.

## Runtime and browser permissions

[The runtime](../src/runtime.ts) owns the Three.js renderer and one animation loop. [Tracking](../src/tracking.ts) handles WebXR rays, hands, controllers and lost poses for every mode. Music stays on the Web Audio clock. Decoded loops are cached for up to ten performers, giving priority to anyone playing or waiting to join. The art and rigs remain local to the page.

`npm run test:render` counts WebGL submissions and triangles over ten stereo frames in the Quest 3 emulator. Compare the same stage line-up with the same build settings. This measures work submitted to the renderer. Check frame pacing, comfort and hand tracking on a physical Quest as well.

The animated eyes in Phase 1 use one curved surface per eye. Each pupil and lid is drawn on that surface so the colours stay together when the viewer moves. In Phase 2 the pupil, white and rim meet along shared edges. `npm run test:motion` checks both eye positions and six moving poses for every performer. It compares a 24-bit depth buffer with a 16-bit stress test to catch stripes caused by nearly overlapping surfaces. For a physical check, put Oren, Gray and Simon in the middle, let them sing and look slowly across the row. Repeat with Phase 2 enabled and Mr Black on a pad.

Phase 2 uses steady lighting and a stationary VR backdrop. `npm run test:night` checks that the backdrop stays still, compares the middle of all 20 animated faces with the scenery visible and hidden from two eye positions, and checks that J and E return to their usual expressions. To save a preview, set `ARCADE_PREVIEW` to an existing output directory.

## Static hosting and Vercel

The middleware recognises `staging.sprunkivr.org` and the earlier `dev.sprunkivr.org` hostname. DNS and hosting aliases are configured separately. The preview gate uses the server variables `SPRUNKI_PREVIEW_PASSWORD` and `SPRUNKI_PREVIEW_SIGNING_KEY`. Keep both out of client code and Git. The preview form accepts the configured four- or five-digit length. The in-game Cheat tools keypad uses five digits. Neither screen grants access to the development dashboard.

Configure the five-digit PIN for production and the selected preview branch. The preview also requires its own signing key of at least 32 characters. Preview sessions last seven days. The two PIN forms share a limit of ten attempts per minute per address. A preview of `codex/separate-build` without its required credentials returns HTTP 503. Check the [preview workflow](../AGENTS.md) before switching the shared domain.

The `local.sprunkivr.org` redirect in [vercel.json](../vercel.json) points at a private HTTPS address on port 4443. It only works on a network with the game server at that address. For other networks, use the address printed by the local server.

Deploy the repository root with the Vite preset, `npm run build` and output directory `dist`. The checkout includes all the icons and sounds, which are accessible to site visitors. Open the site's HTTPS address directly in Quest Browser for VR. Uploading `dist` alone supports solo games only.

The hosted game requires a relay. Before deploying multiplayer, enable Fluid compute and connect a Redis service supporting TCP, transactions and Pub/Sub, such as [Redis Cloud on Vercel](https://vercel.com/marketplace/redis). Configure the server-only `REDIS_URL` for the deployment, preferably a TLS connection (`rediss://`). Keep credentials out of source, browser settings and `VITE_*` variables. Use separate databases for previews and production. Redeploy after changing the environment. Without the store, hosted multiplayer is unavailable and solo games still run.

[Room approval](../api/room.js) checks the request origin, operation, allowed fields and 16,000-byte payload limit before contacting the invitation store. It issues two private, role-specific relay tickets. [The relay](../api/relay.js) uses same-origin secure WebSockets and Redis Pub/Sub so two Vercel instances can relay a game. Players connect to the service and do not exchange network addresses. The hosting provider sees connections and the relay processes game data. Redis stores expiring invitations and ticket records. Live game packets are published without saving a game history. Tickets expire after two hours. [Vercel WebSockets](https://vercel.com/docs/functions/websockets) have a function time limit and incur compute and transfer usage. Redis usage can also cost money. Check the service limits before opening the game to a wider audience.

For home play, open the Mac server by private IPv4 address or its local hostname on trusted Wi-Fi. The [Vite plugin](../server/local.mjs) shares temporary invitation files between local servers for the same Mac user. Local and hosted codes are separate. Loopback, private IPv4 and `local.sprunkivr.org` on ports 4173, 4443 or 5173 use a direct WebRTC data channel, which can disclose network addresses to the other player. The Vercel sites always require the relay even on home Wi-Fi.

The host runs the shared simulation. The game has no voice, video or text chat. One letter is a label anyone can choose. Confirm who is joining before you accept. Both browsers and the hosted relay check the [game protocol](../src/social/protocol.mjs). They drop malformed data and close the connection after three invalid packets in ten seconds, or immediately for excessive traffic or oversized messages.

The local preview servers and Vercel use the headers in [vercel.json](../vercel.json). The [content security policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) restricts scripts, audio and connections to the same origin and disallows framing. The permissions policy permits [WebXR tracking](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/xr-spatial-tracking) and fullscreen on the same origin and disables camera, microphone and geolocation APIs. The Vite development server uses its own hot reload connection.

## Verify

Run the following from the project directory with Google Chrome installed.

```sh
npm test
npm run build
npm run test:browser
npm run test:browser -- --standalone
npm run test:arcade
npm run test:round-end
npm run test:simon
npm run test:hosts
npm run test:settings
npm run test:audio
npm run test:city
npm run test:bakery
npm run test:multiplayer
npm run test:render
npm run test:night
npm run test:motion
npm run test:dino
npm run test:packs
npm run test:rescue
```

`npm run test:city` also compares draw calls for the nine-district starter layout with the same layout after paving every spare plot. It checks that repeated road shapes share GPU submissions. This test measures a single camera view and leaves headset frame timing to a device check. To regenerate just the City cover from the shared models, run `node scripts/arcade-portraits.mjs --city-only`.

For a local relay check, run `npm run test:relay` after building, with Chrome, Docker and the `redis:7` image available. It starts a disposable localhost database and runs two browser clients against separate preview servers with WebRTC disabled.

The multiplayer test opens two isolated Chrome sessions and verifies cookie reloads and profile switching, rejection and approval, handoffs in both directions, both arcade games, cancelling a maths check and recovering the solo mix. A second session pairs a simulated Quest controller with an on-screen player. With both Wi-Fi servers running, run `SPRUNKI_TEST_LAN="$(ipconfig getifaddr en0)" npm run test:multiplayer` to use the Quest and tablet addresses on the Mac. This mode accepts the temporary certificate for the local test. Check the physical devices separately.

`npm run test:touch` checks movement with a second finger, cancellation, rotation and city rides. The browser tests use Playwright, the latest build and a separate local preview. They check the assets, clock, drag and drop, silent visitors, full screen, shuffle, mute and emulated trigger and pinch input. The arcade tests cover the maths prompt, Mr Black, all 20 voices, both heroes, game switching, city edits and first-person rides, including Quest controller interactions. Three.js can log a resize warning while leaving simulated VR. To check tablet touch, rotation and the Quest link with the Wi-Fi server running, use the following on the Mac.

```sh
node tests/tablet.mjs "http://$(ipconfig getifaddr en0):4173/"
```
