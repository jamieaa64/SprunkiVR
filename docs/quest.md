# Quest 3

## Wi-Fi

Open the HTTPS URL printed by `npm run quest` directly in Quest Browser and choose **Enter VR**. The tablet page also links to the HTTPS address when you press **Enter VR** over ordinary Wi-Fi HTTP. Start the Quest server first. The tablet server is optional.

[Meta’s local WebXR guide](https://developers.meta.com/vr/documentation/web/webxr-first-steps/) describes local certificates and USB forwarding. The Quest and live editing commands use OpenSSL to create a self-signed certificate for both the Mac’s private IP address and `local.sprunkivr.org`. A warning is expected. Check the exact address and the printed SHA-256 fingerprint where available. Only proceed for your own verified development server. The key stays out of the repository and build. The certificate expires after two days. Restart the server to generate a new one. If the headset blocks it, use USB or a trusted HTTPS host.

Once in VR, point at an icon, hold the trigger or pinch, aim at a stage spot and release. A quick tap adds or removes a performer. A little dot marks your aim. The game renders solid gloves with blue and orange cuffs. Hand tracking follows the joints, and controllers animate the pointing finger with the trigger. Use the headset’s session controls to leave VR.

### One bookmark for all test builds

On the home Wi-Fi, bookmark [local.sprunkivr.org](https://local.sprunkivr.org/) in Quest Browser. The shortcut redirects to [the Mac on port 4443](https://192.168.0.250:4443/). Both `npm run quest` and `npm run local` reserve this port. The server exits if the port is occupied.

To switch checkouts, prepare and test the next build first. Stop the previous Quest server, then run `npm run quest` in the selected checkout and reopen the bookmark. For live development use `npm run local` instead. Other checkouts can keep running on loopback with `npm run dev`.

Use a fresh private browsing session when comparing incompatible save formats. Builds on the same address share browser storage.

## View controls

The initial elevated view adapts to your headset height. The left stick moves across and towards or away from the stage. The right stick orbits the stage and changes height. Click the left stick to recenter without resetting the music. On the Mac use WASD, the left and right arrows, Q/E for height and R to recenter.

## Mac emulator

Run `npm run dev` and open [the controller simulator](http://127.0.0.1:5173/?quest=controllers) or [the hand simulator](http://127.0.0.1:5173/?quest=hands). Choose **Enter VR**. Move and drag the mouse to operate the right hand or trigger. Switch input modes with the top button. Use **Exit VR** or Escape to leave. The simulator uses [Meta IWER](https://github.com/meta-quest/immersive-web-emulation-runtime) and is excluded from production builds. It checks interaction logic and appearance. Fit, hand tracking, audio and frame rate still need a physical headset check.

## USB alternative

[Meta’s debugging guide](https://developers.meta.com/vr/documentation/web/browser-remote-debugging/) describes USB forwarding to the headset’s own localhost. Install [Android SDK Platform Tools](https://developer.android.com/tools/releases/platform-tools), enable developer mode, connect the headset with a USB data cable and approve USB debugging on the headset.

1. Start `npm run dev` on the Mac.
2. In another terminal, run `adb devices` and verify only the intended headset is connected and authorised.
3. Run `adb reverse tcp:5173 tcp:5173`.
4. Open [localhost on the headset](http://localhost:5173/) in Quest Browser and choose **Enter VR**.
5. When finished run `adb reverse --remove tcp:5173`.
