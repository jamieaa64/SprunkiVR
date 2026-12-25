# Local developer dashboard

Start `npm run dev` and open [the dashboard](http://127.0.0.1:5173/__dev/) on the same computer. You can also choose **Settings → Dev tools ↗** in the game. If you chose a different port, use that port in both tabs.

Check the branch and commit in the dashboard before comparing two versions. A downloaded ZIP shows **Source archive** because it has no Git history. Each development server reads from the checkout that started it. A second checkout can run alongside the first with `npm run dev -- --port 5188`.

## Follow a change from the game to its source

Suppose a balloon sits neatly in one performer’s hand but passes through another’s wrist.

1. Open **Games → Simon Says**. The game page lists the source file, cast and animations it uses.
2. In **Animations**, search for the command or a synonym. Pause the preview just before the prop appears. Switch performers and scrub across that moment. The preview is silent.
3. In **Character packs**, rotate the model and compare phases. Play a take separately to check the recording. **Visitors** lists characters outside the collectible packs.
4. Choose **Open game** and try the same move in play. Interrupt it with another command to check that the prop disappears and the sound stops.

The [animation guide](animations.md) explains how to change the pose or timing. Use the [character pack guide](character-packs.md) for shared models, cards and recordings.

## Find a test or build

| Tab | When to use it |
| --- | --- |
| Games | Find a game's entry point, the test command and the assets it uses. |
| Packages | Check which libraries the current checkout declares. |
| Docs | Read the repository README and contributor guides from this checkout. |
| Performance | Run a local Chrome benchmark and compare the results with an earlier run. |
| Builds | Copy the command for an itch.io package, download a completed ZIP or record a manual upload. |

Run the copied build command in a terminal. **Mark uploaded** updates a local record. Upload the file on itch.io separately. See [packaging and performance checks](releases.md) for output locations and measurements.

## Which tools are available?

| Where the game runs | What to expect |
| --- | --- |
| `npm run dev` on `127.0.0.1` | Full dashboard, including the ZIP commands and downloads. |
| `npm run local` on an allowed `192.168.0.*` address | Dashboard browsing on trusted Wi-Fi. Only the serving computer can make changes. ZIP commands and downloads require loopback. |
| `npm start`, `npm run quest`, a hosted site or an itch.io build | No developer dashboard or headset emulator. |

If the link is missing, check the command and the address bar. Open the dashboard at the literal address `127.0.0.1`. Its address check rejects `localhost`. A preview PIN unlocks the hosted game. The [in-game Cheat tools](playing.md#simon-says-cheat-tools) control the Simon Says gallery and local history. Neither grants access to files or build commands on the development computer.
