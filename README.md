# SprunkiVR

A browser music stage for Quest 3 and desktop. The first prototype has seven places and three 3D performers. It runs on the Mac using Vite, Meta’s Immersive Web SDK, Three.js and Web Audio. There is no native application to install on the headset.

## Play on the Mac

Use Node 22.12 or later and npm. From this repository, run the following on the first checkout.

```sh
npm ci
npm run dev
```

Open [the meadow](http://127.0.0.1:5173/) in Chrome. On later runs just use `npm run dev`.

- Drag a square icon to a plus sign and release to bring the 3D performer to life. A grey tile marks a voice already on stage. Tap the performer to restore the coloured icon. Tapping an icon or name also works.
- Drag between occupied spots to swap. Dropping a new performer on an occupied spot sends the old one home.
- Shuffle puts all three on stage. The curved arrow clears the row. Muting leaves the music clock running.
- The help button shows the active sound bank. Sound starts on the first user interaction.

## Local Phase 1 sounds and icons

The Mac setup uses the existing Scratch extraction alongside this repository. Vite reads `../extracted/project.json` and serves the first two sound entries for each of the following sprites by their original asset filenames.

| Performer | Part | Scratch sounds |
| --- | --- | --- |
| Oren | Kick | kick, kick2 |
| Gray | Bass | bass1, bass2 |
| Simon | Melody | square1, square2 |

If the extraction lives elsewhere, set `SCRATCH_DIR` to the directory containing `project.json` and its WAV and SVG files before starting Vite. The local middleware serves six selected WAVs and nine icon SVGs. It maps the ready, held and in-use costumes from the Scratch Icons sprite (01, 06 and 14) onto bevelled 3D tiles. Keep the server private whenever the original assets are enabled.

The Scratch Stage sets Phase 1 to 200 beats per minute. Its loop controller alternates two 16-beat phrases, each 4.8 seconds long. The game joins them into a 9.6-second cycle, trims excess decay, and starts all three tracks on one audio clock. Adding a character brings up its volume at the current position in the loop. The same clock drives the 3D movement.

### Animation

`src/choreography.mjs` maps elapsed audio time to Phase 1 costume numbers. The sequences follow the Scratch blocks with transitions aligned to the recorded notes. `src/face.ts` translates the costume artwork into 3D poses.

- Oren lifts his head in anticipation, dips and rounds his mouth on each kick.
- Gray shakes in pairs of poses, rests in the bass gap, raises his ears on low notes and squints in the second phrase.
- Simon alternates open and half-closed eyes, a smile, a triangular grin and a closed-eye singing pose across two melody lines.

The poses are 3D interpretations. The remaining roster and Phase 2 are outside this prototype.

The Git repository and static build exclude the Scratch project, WAVs and SVGs. A fresh checkout without the extraction uses three built-in synth parts and alternate performers. Copying just `dist/` to a web host also uses that fallback.

## Test on Quest 3 from the Mac

The [WebXR session requirements](https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API/Startup_and_shutdown) call for a secure context. A plain HTTP address on the Mac’s Wi-Fi network will generally fail. The local option is [USB reverse port forwarding](https://developer.android.com/develop/ui/views/layout/webapps/access-local-server). It keeps the server on the Mac and makes the page available on the headset’s own localhost.

1. Start the game with `npm run dev`. Enable developer mode on the headset, connect a USB data cable and approve USB debugging on the headset. The Mac needs Android SDK Platform Tools (`adb`).
2. In a second terminal run the following with only the intended headset connected. Check that the device is listed as authorised before forwarding.

   ```sh
   adb devices
   adb reverse tcp:5173 tcp:5173
   ```

3. Open **http://localhost:5173/** in the Quest browser. Choose **Enter VR** and allow the session.
4. Point a controller at a square icon. Hold the trigger, aim at a stage spot and release. A quick trigger tap adds or removes a performer. Use the headset’s session controls to leave VR.
5. When finished, remove the forwarding rule with `adb reverse --remove tcp:5173`.

The physical headset and USB connection still need testing. A private HTTPS URL via a Coder workspace is a possible later Wi-Fi option. No Coder configuration is required for local play.

## Verify

```sh
npm test
npm run build
npm run test:browser
npm run test:browser -- --standalone
```

The browser tests use installed Google Chrome, Playwright and Meta’s IWER emulator. They start and stop a separate local preview of the last build. They check desktop controls, synchronized non-silent buffers, entering emulated Quest 3 VR, trigger placement, removal and exit. The standalone run deliberately disables the local sound bank. The emulator can log a Three.js resize warning on session transition. Test controller comfort, audio quality and frame rate on the physical headset before wider use.

To play the built version locally, run `npm start` after building and open [the local preview](http://127.0.0.1:4173/).
