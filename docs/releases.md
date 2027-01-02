# Building for itch.io

For the public website, follow the [hosting guide](hosting.md). For itch.io, build a single-player ZIP from the same checkout. Choose `all` for the launcher or `vanilla`, `dino`, `simon`, `blaster`, `hop`, `city` or `bakery` for a single game.

## Build a ZIP

Install Node.js 24.22.1 or later, npm, `zip` and `unzip`. Run `npm ci` in a fresh checkout. Check `git status -sb` before packaging. The build includes uncommitted changes, so use a clean commit for a release. A source archive can build a ZIP, but its record shows **Source archive** and has no Git revision or change tracking.

To package just the decorating counter, run

```sh
npm run zip -- bakery 0.2.0-rc1
```

The command checks TypeScript, builds the game, verifies the ZIP and prints the path. The version labels this archive and leaves `package.json` unchanged. Each run creates a separate record, even if the version matches an earlier build.

For a guided build, start `npm run dev` on `127.0.0.1` and open [the dashboard](dashboard.md). In **Builds**, check the branch and commit, select a target, enter a version and choose **Copy command**. Run the command in a terminal. The page refreshes while it is open. When the build finishes, choose **Download ZIP** or use the file at the printed path.

## Publish and keep a rollback copy

1. Check [credits and licences](../CREDITS.md), including the source assets. Keep notices with the build and make the matching source, scripts and configuration available to players. Check that the source link works when signed out.
2. In the [itch.io HTML5 game editor](https://itch.io/docs/creators/html5), upload the ZIP and select it as the browser-playable file. Preview it in the embed. Try sound, save and reload, then check VR on the devices you plan to support. Keep the previous ZIP until the replacement works.
3. After saving the upload on itch.io, choose **Mark uploaded** for that file in **Builds**. This records a local confirmation. The dashboard has no itch.io credentials.

## Find a previous build

The default release folder is `~/Library/Application Support/SprunkiVR/releases/` on macOS or `~/.local/share/SprunkiVR/releases/` elsewhere. Set `SPRUNKI_RELEASE_DIR` to override it for the server and CLI. Keep it outside the checkout so it survives worktree removal.

Each ZIP has a JSON record with the commit, branch, uncommitted flag, target, version, timestamp, sizes, file count, SHA-256 and optional upload time. Back up both files together. The dashboard checks the release ID and size and rejects symbolic links. Wi-Fi clients can read the history. Downloads require a same-origin request on loopback. A ZIP in the generated website fails the build.

## What each build includes

- The website uses `npm run build`. The launcher uses the deployed middleware for preview access and a room server for multiplayer.
- Every itch.io target runs solo and includes the profile picker, parental controls, sound and WebXR. Each game and profile has its own saves. A browser that blocks storage in embedded pages can prevent saves.
- Vanilla and Dinosaur Jam use the shared music stage. Night scenery loads only for the selected mixer with Phase 2 enabled. Dinosaur Jam synthesises its music. Blaster and Sprunki Jump use day and night recordings for the 19 regular performers. Both games use synthesised dinosaur music regardless of the Dinosaur Jam sound setting. Jump also includes Rail’s wheel and track joint recordings for the flying Metro.
- City loads the bakery and pizzeria counters on demand. The pizzeria is part of City. The standalone Bakery opens the same decorating activity without the City economy, customers or till.
- Arcade code and styles load on first selection. The shared renderer, character rigs, save validation and stage remain in the main bundle. **Games** ends the current round. It releases the outgoing game scene, mixer models and decoded loops. Pause within Blaster or Sprunki Jump to resume an unfinished round. Profile progress, saved towns, mixes, records and Simon’s tab history survive a trip to the picker.

## Production audio

The website, Quest preview, performance tests and itch.io ZIPs share the built-in MP3 recordings. The website and its previews also include [OC Deluxe](character-packs.md#oc-deluxe-on-the-web), which uses compressed audio even during development. The ZIPs retain their existing game selection. The Vite development server plays the original WAVs in `public/band` and `public/phase2`. Both paths use the same phrase lengths. The launcher waits for a game to request its first voice before downloading music.

The `music` entry in [each target](../src/targets.mjs) selects day, night and boss recordings. The [asset builder](../scripts/game-assets.mjs) hashes each source WAV and looks up its MP3 in `audio/`. Identical takes share one file. Only the selected recordings and artwork are copied into the build. A missing source or encoded take fails the build.

### Updating recordings

1. Replace the source WAVs. For a new character, update the catalogue and its tests.
2. Run `npm run audio:encode` with FFmpeg and `libmp3lame` installed. This writes only missing copies at variable bitrate quality 2. Commit new MP3s alongside the source change. Remove an older MP3 only when no source still uses that hash.
3. Run `npm run build`, `npm run test:hosted-build` and `npm run test:releases`. Chrome decodes every distinct compressed take and checks channels, duration and waveform alignment against the original. Run `npm run test:browser` and `npm run test:arcade` to check playback in both phases.

Ordinary builds require no encoder or external download.

## Keeping the dashboard local

The [dashboard guide](dashboard.md#which-tools-are-available) lists the addresses and commands that enable local tools. Hosted middleware returns 404 for `/dev` and `/__dev`. The [.vercelignore](../.vercelignore) file excludes the dashboard sources. The Vite development server refuses to start with hosted environment flags.

The [release check](../scripts/release-boundary.mjs) inspects bundled modules and generated files for local tools. A match fails the site build or ZIP. The performance test instruments a disposable loopback build and removes it afterwards.

## Local performance checks

On the computer running Vite, open **Dev tools → Performance → Run performance tests**. The test builds a temporary copy and opens Chrome with a fresh profile. Leave the checkout unchanged and wait until the test finishes before packaging another game.

Each server runs one test at a time. The selector shows the last twenty reports and compares the selected run with the preceding one. Wi-Fi viewers can read reports. The complete JSON records live under `performance/` in the releases folder.

The first sample measures navigation to two frames after the picker appears. Each of ten rounds visits Simon Says, City, its Bakery, Blaster, Sprunki Jump, Rail, Chess, Vanilla and Dinosaur Jam, returning to the picker between games. Bakery timing includes the trip into the shop. The other launch times include character selection where relevant. The return column shows the median of rounds 2–10. Page timing entries give request counts and encoded body bytes between samples, including scripted actions. Worker-internal requests and HTTP headers are outside that total.

**Frame timing** separates game entry from a 30-frame sample during play at 1280 × 720 with a 0.5 device scale. Compare the longest callback gap across visits with the median frame interval. Entry begins just before selection and ends two frames after the game appears. Chrome estimates missed refreshes by comparing each gap with the median of 21 idle picker intervals, rounding to the nearest refresh and counting any extra intervals. Totals cover all visits. A dash means an older report did not record that measure. These estimates cannot identify compositor drops or predict headset frame rates.

**Mid-game transitions** runs after the ten rounds, keeping the earlier samples comparable. Rail visits Museum, Rainbow Towers, Cloud Tower and Sprunki Central twice in the same Free Play session. Sprunki Jump loads a temporary Neon Circuit checkpoint twice, walks through the portal to meet 78 rescued friends and crosses Friends Meadow to Robot Works. Each pass starts from the same checkpoint in a new visit to Sprunki Jump.

The peak covers the whole move from station selection or walking right through two frames after arrival. The arrival column narrows that to the last four intervals, or all intervals for a quicker switch. Misses are estimates across both passes. A high peak with a low arrival value points to a pause earlier in the move. Older reports omit this table.

**Back at the picker** shows JavaScript heap, buffer storage and listener counts alongside graphics and audio resources. Buffer storage includes memory used by array buffers and external strings. Music counts unique decoded loop buffers in the cache and active voices as 32-bit samples. The picker heap is sampled after requesting garbage collection. The stage, shared assets and loaded code can stay resident. Look for growth across repeated rounds. These counts cannot measure total GPU or audio memory or establish performance on Quest. Repeat runs under similar load and check actual headset behaviour separately.

## Maintenance

The [builder](../scripts/release.mjs) puts `index.html` at the root of the archive and uses relative URLs so it can run under a subdirectory. If a game works locally but the ZIP has a missing image, compare [the target’s assets](../src/targets.mjs) with the paths in the extracted archive. If the ZIP includes another game’s code, check the import guards in `src/arcade/index.ts` and `src/main.ts`.

### Adding a game to the library

Follow [Add a game](adding-a-game.md) to register an entry point, choose the right assets and test the game inside and outside the launcher.

### Verification

Run these checks from the same checkout. Run the build first and keep its output unchanged during browser tests.

```sh
npm test
npm run build
npm run test:startup
npm run test:dashboard
npm run test:performance
npm run test:releases
npm run test:hosts
npm run test:hosted-build
```

The launcher has two project budgets in [the startup test](../tests/startup.mjs). Initial JavaScript must stay below 950,000 bytes raw and 315,000 bytes gzipped. Check which files the picker actually requests and defer optional game or character code first. If useful shared code still needs more space, explicitly recommend a budget increase before changing a limit. Include the measured sizes, the current and proposed limits, and the effect on cold startup. Keep the limits in place until the change is agreed.

The startup test measures five fresh Chrome contexts at 10 Mbps with 50 ms latency. It records the second animation frame after the picker becomes visible, checks JavaScript sizes and counts initial SVG and audio requests. The release test opens each extracted ZIP under a subdirectory. The dashboard test runs the CLI in an isolated release folder, downloads its ZIP and checks the local upload log. The hosted build test builds a temporary copy with the dashboard and ZIP scripts physically absent. None contacts itch.io.

After integrating upstream changes, rerun the release checks and the relevant game and multiplayer tests.
