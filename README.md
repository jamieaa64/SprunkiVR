# SprunkiVR

A local music stage for desktop, touch and Quest 3. It uses Meta’s Immersive Web SDK, Three.js and Web Audio. The Mac serves the game, and each browser plays its own mix.

## Start on the Mac

Use Node 22.12 or later and npm. In the project directory, run `npm ci` once. The following commands start separate servers. Leave each one running while using its URL. Use Control-C in the corresponding terminal to stop it.

| Device | Command | Where to play |
| --- | --- | --- |
| Mac | `npm run dev` | [Local game](http://127.0.0.1:5173/) |
| Mac with simulated Quest hands | `npm run dev` | [Hand tracking](http://127.0.0.1:5173/?quest=hands) or [controllers](http://127.0.0.1:5173/?quest=controllers) |
| Tablet on Wi-Fi | `npm run tablet -- --host "$(ipconfig getifaddr en0)"` | The printed HTTP address on port 4173 |
| Quest on Wi-Fi | `npm run quest` | The printed HTTPS address on port 4443 |

The two Wi-Fi commands build the game before starting. On this Mac, `ipconfig getifaddr en0` prints the current Wi-Fi address. If another interface is in use, replace the tablet host argument with its private IPv4 address and pass the same address to `npm run quest -- <address>`. Keep devices on the same trusted Wi-Fi, avoid guest isolation, and keep the Mac awake. Allow incoming connections for Node if macOS asks. Anyone who can reach these ports can play and fetch the selected assets. Keep them off public networks and do not forward them on your router.

## Play

- Drag a coloured icon onto a plus sign, or tap the icon or its name. A grey tile means the performer is on stage. Tap the performer to return it.
- The first voice begins as soon as its sound is ready. A later voice waits for the next 4.8-second phrase. Watch the 16 ticks and countdown above the stage. A clock on the grey tile and a pulsing ring mark a queued voice. Remove a queued performer to cancel.
- Drag between occupied spots to swap. Drop a fresh icon on an occupied spot to replace it. A full stage holds seven voices. Shuffle selects up to seven, the curved arrow clears the row and the speaker toggles mute. Muting preserves timing. Emptying the stage resets the clock.
- Drag J, E or the little T-rex along the far bank. They pause, wave, land and resume walking. The dinosaur follows E. Their behaviour runs locally, stays silent and never occupies a music slot.
- On a tablet, try landscape and tap the four corners next to the speaker for full screen. Tap again to exit. Browsers without page full screen get a compact layout and may retain their toolbars.

## Quest 3

### Wi-Fi

Open the HTTPS URL printed by `npm run quest` directly in Quest Browser and choose **Enter VR**. The tablet page also links to the HTTPS address when you press **Enter VR** over ordinary Wi-Fi HTTP. Start the Quest server first. The tablet server is optional.

[Meta’s local WebXR guide](https://developers.meta.com/vr/documentation/web/webxr-first-steps/) describes local certificates and USB forwarding. The Quest command uses OpenSSL to create a self-signed certificate for the Mac’s private IP address. A warning is expected. Check the exact address and the printed SHA-256 fingerprint where available. Only proceed for your own verified development server. The key stays out of the repository and build. The certificate expires after two days. Restart the server to generate a new one. If the headset blocks it, use USB or a trusted HTTPS host.

Once in VR, point at an icon, hold the trigger or pinch, aim at a stage spot and release. A quick tap adds or removes a performer. Tracked hands have white outlines and pointing rays. Controller mode uses the SDK’s Touch models. Use the headset’s session controls to leave VR.

### Mac emulator

Use one of the simulator links above with the development server and choose **Enter VR**. Move and drag the mouse to operate the right hand or trigger. Switch input modes with the top button. Use **Exit VR** or Escape to leave. The simulator uses [Meta IWER](https://github.com/meta-quest/immersive-web-emulator) and is excluded from production builds. It checks interaction logic and appearance. Fit, hand tracking, audio and frame rate still need a physical headset check.

### USB alternative

[Meta’s debugging guide](https://developers.meta.com/vr/documentation/web/browser-remote-debugging/) describes USB forwarding to the headset’s own localhost. Install [Android SDK Platform Tools](https://developer.android.com/tools/releases/platform-tools), enable developer mode, connect the headset with a USB data cable and approve USB debugging on the headset.

1. Start `npm run dev` on the Mac.
2. In another terminal, run `adb devices` and verify only the intended headset is connected and authorised.
3. Run `adb reverse tcp:5173 tcp:5173`.
4. Open [localhost on the headset](http://localhost:5173/) in Quest Browser and choose **Enter VR**.
5. When finished run `adb reverse --remove tcp:5173`.

## Phase 1 assets and timing

With the existing Scratch extraction in `../extracted`, the local servers serve the 19 Phase 1 performers listed in `src/cast.mjs`. To use another location, set `SCRATCH_DIR` to the directory holding `project.json` and its WAV and SVG files. The local middleware allows only two phrases and three icon states per performer, 38 WAVs and 57 SVGs in total. Slot 20 and the phase switch are excluded.

The help button identifies the active sound bank. The Git repository and static build omit the Scratch assets. Without the extraction, or when hosting just `dist/`, the stage uses three built-in synth parts and alternate performers.

The Scratch project alternates two 16-beat phrases at 200 BPM. The game joins each pair into a 9.6-second buffer. Web Audio schedules each voice at the correct phrase offset and drives the display and movement. The 3D poses interpret the supplied costumes. Oren, Gray, Simon and the computer use timed sequences. Other rigs animate features such as the cymbal, bucket, flowers and visor from the recorded accents and beat.

## Verify

Run the following from the project directory with Google Chrome installed.

```sh
npm test
npm run build
npm run test:browser
npm run test:browser -- --standalone
```

The browser tests use Playwright, the latest build and a separate local preview. They check the assets, clock, drag and drop, silent visitors, full screen, shuffle, mute and emulated trigger and pinch input. Three.js can log a resize warning while leaving simulated VR. To check tablet touch, rotation and the Quest link with the Wi-Fi server running, use the following on the Mac.

```sh
node tests/tablet.mjs "http://$(ipconfig getifaddr en0):4173/"
```
