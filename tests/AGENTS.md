# Verification

Run commands from the checkout under test. Start with the smallest failing example. Keep deterministic rules and validation in `*.test.mjs` for `npm test`. Use the existing Chrome scripts for WebGL, browser permissions, touch and simulated WebXR. Check [package.json](../package.json) for the command that runs a group of scripts.

Run `npm run build` before tests of the compiled site. Keep `dist/` stable until the suite finishes. Use isolated browser contexts, temporary release folders and loopback servers. Avoid clearing a real profile or occupying the shared Quest server. Close servers, contexts and temporary stores on failure as well as success.

| Risk | Evidence to include |
| --- | --- |
| Saves and settings | Old, invalid and full three-slot profiles, denied storage, reload and reset. Run `npm run test:settings`. |
| Gameplay and input | The game's own script, switching away and back, cancellation and second touch. See [the test table](../docs/development.md#verify). |
| Poses and rendering | Both phases and eyes, interrupted gestures and repeated visits. Compare identical views. Report renderer counts separately from physical frame timing. |
| Rooms | Rejection, acceptance, invalid input, disconnect and recovery. Run `npm run test:multiplayer`. Run `npm run test:relay` separately. Both start a loopback service on port 5280. |
| Dashboard and hosting | Test allowed and denied reads and writes. Run `npm run test:dashboard`, `npm run test:hosts` and `npm run test:hosted-build`. |
| Packaging | Run `npm run test:releases`. Check assets, notices, single-game isolation and loading below a URL prefix. |

Report the checkout, commands, failures and skipped prerequisites. A simulated Quest session checks input and rendering logic. Reserve headset claims for tests on a physical device.
