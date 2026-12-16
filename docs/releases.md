# Building for itch.io

Use the checkout containing the code you want to build. In that directory run `npm ci` once, then `npm run dev`. To keep two versions open, run `npm run dev -- --port 5188` in the second checkout.

1. Open the printed address on the Mac, choose **Dev tools ↗** and check the branch and short commit. A build includes uncommitted edits if present. Commit the desired source first for a reproducible revision.
2. Choose **All games** or one title. Enter a version such as `0.2.0-rc1` and click **Build ZIP**. The version labels the archive and release record. It leaves the repository version unchanged.
3. Choose **Download ZIP**. On itch.io, create or edit your HTML game and upload that ZIP. Select the browser-playable file and preview the game in the embed. Keep the previous ZIP until you are happy with the replacement. See the [itch.io HTML5 guide](https://itch.io/docs/creators/html5).
4. After saving the upload, click **Mark uploaded** for that file. This records a manual confirmation on your Mac. No itch.io credentials or access tokens are used. A new version creates another row, even for a repeated version label.

The ZIPs and JSON records live together in `~/Library/Application Support/SprunkiVR/releases/` on macOS. They survive a rebase or worktree removal. Each JSON file has the full commit, branch, uncommitted flag, target, version, timestamp, compressed and expanded sizes, file count, SHA-256 and optional upload confirmation time. Back up this folder if you move Macs. Tests use disposable directories.

## What each build includes

- The website uses `npm run build`. It keeps the existing launcher, PIN middleware on preview hosts and multiplayer support on hosts with a room server.
- All itch.io targets are static and single-player. They share profiles, parental controls, sound and WebXR. Saves use browser storage separated by target and profile. Blocking embedded storage can prevent saves. Check VR and persistence on the real embed before publishing.
- Vanilla and Dinosaur Jam use the shared music stage. Night scenery loads only for the selected mixer with Phase 2 enabled. Dinosaur Jam synthesises its music. Blaster and Meadow Hop use recorded music as well as the optional dinosaur bank.
- City loads the decorating counter on demand. The standalone Bakery opens the same decorating activity without the City economy, customers or till.
- Arcade code and styles load on first selection. The shared renderer, character rigs, save validation and stage remain in the main bundle. Returning to the menu stops gameplay and voices. Previously visited scenes are cached for resuming play.

## Maintenance

The game list and public asset rules are in `src/targets.mjs`. Keep the literal import guards in `src/arcade/index.ts` and `src/main.ts` aligned with it. The release builder uses Vite with a relative base, copies only allowed assets and archives the contents with `index.html` at the root. It requires `zip` and `unzip`. The dashboard runs the type checker first. All targets share the project's TypeScript check.

Run these checks from the same checkout. Run the build first and keep its output unchanged during browser tests.

```sh
npm test
npm run build
npm run test:startup
npm run test:dashboard
npm run test:releases
npm run test:hosts
```

The startup test measures five fresh Chrome contexts at 10 Mbps with 50 ms latency. It records the second animation frame after the picker becomes visible, checks JavaScript sizes and counts initial SVG and WAV requests. The release test opens each extracted ZIP under a subdirectory. The dashboard test creates and downloads a disposable ZIP and checks the local upload log. None contacts itch.io.

Before integration, commit local work and rebase the isolated feature branch onto the latest agreed City commit. Rerun the checks plus the game and multiplayer tests touched by upstream changes. Keep the existing domain and PIN settings until the staging switch is authorised.
