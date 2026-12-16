# Working with animations

Use **Dev tools → Animations** to browse by group or search group names, commands, exact synonyms, descriptions or optional close matches. Pick Oren, Pinki or Simon, pause and scrub to inspect the pose. Simon is available for preview. Players direct Oren or Pinki in Simon Says.

## New Animations

On the Mac, open **Animations → New Animations** and type directly into the list. Only the title is required. Tab through synonyms (separated by commas), group and description. Choose an existing group or type a new one. Press Enter or click **+ Add row** to keep going. Shift+Enter adds a line inside a description. Use **×** to remove a row and **Undo remove** to restore it.

**Save** (⌘S or Ctrl+S) skips empty rows and writes [pending.json](../dev/animation-requests/pending.json) in this Git checkout. You can review and commit that file like any other change. Saving does not commit, push or start an AI job. Other Wi-Fi devices can read the list. Use **Reload** to see changes made outside the dashboard.

When you ask an AI to implement requests, it keeps the exact title and can rewrite or expand the other fields. It removes each request from the list once the animation is implemented and tested. Finished animations appear in the main catalogue.

## Catalogue and language

The source of truth is `src/characters/actions/catalog.json`. Each record has a permanent numeric ID equal to its array position. Append new commands. Reordering existing records changes the meaning of saved references and multiplayer messages.

| Field | What to put there |
| --- | --- |
| name | Canonical command |
| group | Topic used in the gallery and the New Animations suggestions |
| duration | Length in seconds, including the return to rest |
| description | Short searchable summary |
| purpose, action | What the player is asking for and what the actor does |
| synonyms | Distinct, exact phrases that trigger the same animation |
| related | Possible whole-phrase matches only when close matching is enabled |

Choose the existing group where someone would look for the action. For example, **bounce** belongs in **Movement** and **bounce ball** belongs in **Sports**. Add a group only for a distinct topic. The gallery sorts groups and their actions alphabetically. Quest automatically gives larger groups more pages.

For example, “sprint then wave” runs the same two moves as “run then wave”. “Hurry” is a close match for run. It requires the optional assist. Keep punctuation outside the highlighted phrases. `clips.mjs` exposes synonyms as aliases and `src/arcade/command-details.ts` formats them in both galleries.

The parser in `src/arcade/commands.mjs` tries longer phrases first. It accepts at most eight moves from the first 120 characters. Avoid assigning the same phrase to two actions. Check that multiword synonyms do not change existing routines. Typed text, misses and recording history stay local. Multiplayer sends recognised IDs.

## Reuse an existing animation

From a module in `src/arcade` with a Three.js group named world, create the actor once.

```ts
import { createPerformer } from '../characters/actions'

const actor = createPerformer(world, 'pinki')
actor.anchor.position.set(0, 0, 0)
actor.sample('wave', elapsedSeconds, gameSeconds)
```

Update sample on each frame. Restart elapsed time at zero for each move. Call `actor.stop()` on interruption or exit to stop cues. The game owns the root group and the clock. The optional audio callbacks in `actions/index.ts` are independent of the silent dashboard preview.

## Add a move

1. Append the catalogue record. Check the exact and assisted parser tests in `tests/simon.test.mjs`.
2. Add the pose in `src/characters/actions/actor.ts` or a focused helper in that directory. Start and finish at rest. Reset temporary props on interruption. Define shared event times in clips.mjs so audio and poses agree.
3. Add any sound cue in `actions/index.ts`, with optional callbacks for the game. Simon Says reactions live in `src/arcade/simon.ts`.
4. The game page and the catalogue’s **Used in** links read the same animation selection from `src/targets.mjs`. Simon Says uses the whole catalogue. The Vanilla meadow uses `greetings` and City uses `cityGestures` from `src/characters/actions/social.mjs`. Change the shared movement list or the game’s selection there. Similar actions with separate implementations do not count as shared clips.
5. Run `npm test`, `npm run build`, `npm run test:simon` and `npm run test:dashboard`. Check both performers, keyboard and touch, the VR gallery, interrupted playback, long synonyms and a two-move example. Run `npm run test:multiplayer` for changes to shared moves.
