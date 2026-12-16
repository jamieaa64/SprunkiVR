# Building for itch.io

Use the checkout containing the code you want to build. In that directory run `npm ci` once, then `npm run dev`. To keep two versions open, run `npm run dev -- --port 5188` in the second checkout.

1. Open the printed address on the Mac, choose **Settings → Dev tools ↗** and check the branch and short commit. A build includes uncommitted edits if present. Commit the desired source first for a reproducible revision.
2. Open **Builds** and choose **All games** or one title. Enter a version such as `0.2.0-rc1` and choose **Copy command**. The version labels the archive and release record. It leaves the repository version unchanged.
3. Paste the command into Terminal on the Mac. It changes to the selected checkout, type-checks the project, prepares a production build, verifies the ZIP and prints its full path. From this checkout you can also run `npm run zip -- bakery 0.2.0-rc1` directly. Replace bakery with all, vanilla, dino, simon, blaster, hop or city as needed.
4. Open **Builds** at the 127.0.0.1 address printed by the dev server. History refreshes every few seconds while the page is visible. Choose **Download ZIP** on the completed entry, or use the original file from the displayed folder. On itch.io, create or edit your HTML game and upload that ZIP. Select the browser-playable file and preview the game in the embed. Keep the previous ZIP until you are happy with the replacement. See the [itch.io HTML5 guide](https://itch.io/docs/creators/html5).
5. After saving the upload, click **Mark uploaded** for that file. This records a manual confirmation on your Mac. No itch.io credentials or access tokens are used. A new version creates another row, even for a repeated version label.

The ZIPs and JSON records live together in `~/Library/Application Support/SprunkiVR/releases/` on macOS. They survive a rebase or worktree removal. Each JSON file has the full commit, branch, uncommitted flag, target, version, timestamp, compressed and expanded sizes, file count, SHA-256 and optional upload confirmation time. Back up this folder if you move Macs. Tests use disposable directories.

The dashboard has no ZIP creation endpoint. Copying a command does not run it. Downloads require a same-origin browser request to the loopback server on the Mac. The server looks up an existing archive by release ID and checks that the file is present, has the recorded size and is not a symbolic link. Trusted Wi-Fi clients can read the history but cannot retrieve archives. Keep releases outside this checkout. ZIPs are ignored by Git and the hosting upload filter, and a ZIP in the generated website fails the build.

## What each build includes

- The website uses `npm run build`. It keeps the existing launcher, PIN middleware on preview hosts and multiplayer support on hosts with a room server.
- All itch.io targets are static and single-player. They share profiles, parental controls, sound and WebXR. Saves use browser storage separated by target and profile. Blocking embedded storage can prevent saves. Check VR and persistence on the real embed before publishing.
- Vanilla and Dinosaur Jam use the shared music stage. Night scenery loads only for the selected mixer with Phase 2 enabled. Dinosaur Jam synthesises its music. Blaster uses day and night recordings for the 19 regular performers. Meadow Hop uses only night recordings, including the boss. Both games can also use synthesised dinosaur sounds.
- City loads the decorating counter on demand. The standalone Bakery opens the same decorating activity without the City economy, customers or till.
- Arcade code and styles load on first selection. The shared renderer, character rigs, save validation and stage remain in the main bundle. **Games** ends the current round. It releases the outgoing game scene, mixer models and decoded loops. Pause within Blaster or Hop to resume an unfinished round. Profile progress, saved towns, mixes, records and Simon’s tab history survive a trip to the picker.

## Production audio

The website, Quest preview, performance tests and itch.io ZIPs use the same MP3 recordings. The Vite development server plays the original WAVs in `public/band` and `public/phase2`. Both paths use the same phrase lengths. The launcher waits for a game to request its first voice before downloading music.

The `music` entry in [each target](../src/targets.mjs) selects day, night and boss recordings. The [asset builder](../scripts/game-assets.mjs) hashes each source WAV and looks up its MP3 in `audio/`. Identical takes share one file. Only the selected recordings and artwork are copied into the build. A missing source or encoded take fails the build.

### Updating recordings

1. Replace the source WAVs. For a new character, update the catalogue and its tests.
2. Run `npm run audio:encode` with FFmpeg and `libmp3lame` installed. This writes only missing copies at variable bitrate quality 2. Commit new MP3s alongside the source change. Remove an older MP3 only when no source still uses that hash.
3. Run `npm run build`, `npm run test:hosted-build` and `npm run test:releases`. Chrome decodes every distinct compressed take and checks channels, duration and waveform alignment against the original. Run `npm run test:browser` and `npm run test:arcade` to check playback in both phases.

Ordinary builds require no encoder or external download.

## Keeping the dashboard local

Only a Vite development server loads the dashboard plugin. Local preview and build commands disable the dashboard link and emulator at compile time. The link requires a literal address of `127.0.0.1` or `192.168.0.*`. The dashboard checks the server and client addresses, Host and Origin. Only the serving Mac can make changes. ZIP commands and downloads require `127.0.0.1`. Use trusted Wi-Fi only for LAN development.

The repository config selects `dist` for hosted output and excludes the dashboard sources through `.vercelignore`. Hosted middleware returns 404 for `/dev` and `/__dev` paths, even on staging. Vite rejects starting the development server when hosted environment flags are present. The normal build also works with those flags absent.

The release guard in `scripts/release-boundary.mjs` checks the bundle module list and generated files for local tools. A match fails the web build or ZIP packaging. Tests include deliberately contaminated temporary output. In-game Cheat tools remain separate. The private performance test instruments a disposable build on loopback and deletes it on completion.

Run `npm test`, `npm run build`, `npm run test:dashboard` and `npm run test:hosts` to check these boundaries locally. They do not log in or publish a deployment.

## Local performance checks

On the Mac, open **Dev tools → Performance → Run performance tests**. Keep this checkout unchanged while the test runs. It builds a disposable copy and launches local Chrome with a fresh profile, separate from your own saves. One performance run can be active per server. Avoid running CLI packaging at the same time when comparing timings. Wi-Fi viewers can read reports. The twenty most recent results appear in the selector, with the preceding run shown for comparison. The full JSON records stay under `performance/` in the releases folder.

The first sample measures navigation to two frames after the picker appears. Each of ten rounds visits Simon Says, City, its Bakery, Blaster, Meadow Hop, Vanilla and Dinosaur Jam, returning to the picker between games. Bakery timing includes the trip into the shop. The other launch times include character selection where relevant. The return column shows the median of rounds 2–10. Page timing entries give request counts and encoded body bytes between samples, including scripted actions. Worker-internal requests and HTTP headers are outside that total.

The test samples frame intervals and Three.js counters over seven frames at 1280 × 720 with a 0.5 device scale. Music counts unique decoded loop buffers in the cache and active voices as 32-bit samples. The picker heap is sampled after requesting garbage collection. The stage, shared assets and loaded code can stay resident. Look for growth across repeated rounds. These counts cannot measure total GPU or audio memory or establish performance on Quest. Repeat runs under similar load and check actual headset behaviour separately.

## Maintenance

The game list and public asset rules are in `src/targets.mjs`. Keep the literal import guards in `src/arcade/index.ts` and `src/main.ts` aligned with it. The release builder uses Vite with a relative base, copies only allowed assets and archives the contents with `index.html` at the root. It requires `zip` and `unzip`. The CLI runs the type checker first. All targets share the project's TypeScript check.

### Adding a game to the library

Register a build target in `src/targets.mjs` using a stable ID. The dashboard generates the shelf, sidebar, narrow-screen selector, detail page and ZIP choices from these entries. The picker uses the same names, subtitles and player choices. Game loading and picker placement still need wiring in the game itself.

- Give the target a name and its release assets. The first cover is the game artwork. The launcher includes the games’ covers automatically.
- Set `pack` to a fixed key from `src/characters/packs.mjs` or `equipped` to use the selected pack. The launcher collects the packs used by its games.
- Put the short description, gameplay notes, source path relative to `src/` and test script suffix in `guide`. Follow the existing `describe &&` pattern so these notes stay out of releases.
- Set `guide.visitors` for games with visiting characters. The picker’s `players` list identifies playable visitors. Set `guide.animations` to a shared move list or `catalogue` for all commands. Set `guide.parent` on an embedded game to link both pages.
- Run `npm test` to check the references. Run `npm run build` followed by `npm run test:dashboard` to check the generated navigation and release boundary. `npm run test:releases` exercises each standalone package locally.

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

The startup test measures five fresh Chrome contexts at 10 Mbps with 50 ms latency. It records the second animation frame after the picker becomes visible, checks JavaScript sizes and counts initial SVG and audio requests. The release test opens each extracted ZIP under a subdirectory. The dashboard test runs the CLI in an isolated release folder, downloads its ZIP and checks the local upload log. The hosted build test builds a temporary copy with the dashboard and ZIP scripts physically absent. None contacts itch.io.

After integrating upstream changes, rerun the release checks and the relevant game and multiplayer tests.
