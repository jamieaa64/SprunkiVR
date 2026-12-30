# Quest 3

## Wi-Fi

To play online, open [SprunkiVR](https://sprunkivr.org/) directly in Quest Browser and choose **Enter VR**.

To try a local build, connect the computer and headset to the same trusted network. After [installing the dependencies](development.md#start-a-development-server), run `npm run quest`. Open the HTTPS address it prints in Quest Browser. For live edits use `npm run local` instead. If you start from the tablet’s HTTP page, **Enter VR** links to the HTTPS server. That server must already be running.

[Meta’s local WebXR guide](https://developers.meta.com/vr/documentation/web/webxr-first-steps/) describes local certificates and USB forwarding. The Quest and live editing commands use OpenSSL to create a self-signed certificate for the computer’s private IPv4 address. A warning is expected. Check the exact address and the printed SHA-256 fingerprint where available. Only proceed for your own verified development server. The key stays out of the repository and build. The certificate expires after two days. Restart the server to generate a new one. If the headset blocks it, use USB or a trusted HTTPS host.

For [two players](playing.md#play-together) on trusted Wi-Fi, leave both relay variables unset and open the same printed HTTPS address on both devices. The game and Cheetah room setup share port 4443. The browsers then exchange game traffic directly over WebRTC, which can reveal their network addresses to one another. No router port forwarding is needed. Guest Wi-Fi with device isolation may block play. The optional bookmark below needs internet access for the redirect. Use the printed address directly for offline testing after the build.

On the Mac, look for **Open on this computer and every device on the same Wi-Fi** in the terminal. Bookmark the full link. If your Wi-Fi address changes, use the new link on every device. If the game opens but joining stalls, check that both devices can talk to each other and resolve `.local` names. Allow local network access if prompted. Try disconnecting a VPN that blocks local traffic.

Once in VR, point at an icon, hold the trigger or pinch, aim at a stage spot and release. A quick tap adds or removes a performer. A little dot marks your aim. The game renders solid gloves with blue and orange cuffs. Hand tracking follows the joints, and controllers animate the pointing finger with the trigger. Use the headset’s session controls to leave VR.

### Switching between local builds

Bookmark the printed HTTPS address. For a permanent shortcut, point a separate hostname at your hosted project and configure [the optional redirect](hosting.md#configure-the-server) with `SPRUNKI_LOCAL_HOST` and `SPRUNKI_LOCAL_ORIGIN`. Set the origin to your own HTTPS address on port 4443. This bookmark only works on your network. Both Quest commands need the same port and stop if it is busy.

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
