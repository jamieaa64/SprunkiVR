# Working with animations

Open **Animations** in [the local dashboard](dashboard.md). Browse by group or search by command, synonym, description or close match. Pick a performer and drag the timeline to inspect a pose. The preview includes Simon. In the game, players direct Oren or Pinki.

## New Animations

On the Mac, open **Animations → New Animations** and type directly into the list. Only the title is required. Tab through synonyms (separated by commas), group and description. Choose an existing group or type a new one. Press Enter or click **+ Add row** to keep going. Shift+Enter adds a line inside a description. Use **×** to remove a row and **Undo remove** to restore it.

**Save** (⌘S or Ctrl+S) skips empty rows and writes [pending.json](../dev/animation-requests/pending.json) in this Git checkout. You can review and commit that file like any other change. Saving does not commit, push or start an AI job. Other Wi-Fi devices can read the list. Use **Reload** to see changes made outside the dashboard.

When you ask an AI to implement requests, it keeps the exact title and can rewrite or expand the other fields. It removes each request from the list once the animation is implemented and tested. Finished animations appear in the main catalogue.

## Catalogue and language

The gallery and parser both read [catalog.json](../src/characters/actions/catalog.json). Each record has a permanent numeric ID equal to its array position. Append new commands. Reordering existing records changes the meaning of saved references and multiplayer messages.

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

For example, “sprint then wave” runs the same two moves as “run then wave”. “Hurry” is a close match for run. It requires the optional assist. The [clip list](../src/characters/actions/clips.mjs) exposes synonyms as aliases. Both galleries use [the same formatter](../src/arcade/command-details.ts) to highlight them.

The parser in `src/arcade/commands.mjs` tries longer phrases first. It accepts at most eight moves from the first 120 characters. Avoid assigning the same phrase to two actions. Check that multiword synonyms do not change existing routines. Typed text, misses and recording history stay local. Multiplayer sends recognised IDs.

## Reuse an existing animation

Suppose a visitor should wave when a customer enters a shop. In an arcade module with a Three.js group called `world`, create the actor once.

```ts
import { createPerformer } from '../characters/actions'

const actor = createPerformer(world, 'pinki')
actor.anchor.position.set(0, 0, 0)

function wave(gameSeconds: number, enteredAt: number) {
  return actor.sample('wave', gameSeconds - enteredAt, gameSeconds)
}
```

Call `wave` every frame with both times in seconds. Keep `enteredAt` fixed for the whole wave. When `sample` returns `false` the actor is back at rest. Call `actor.stop()` if the customer leaves early. The game owns the root group and the clock. The optional audio callbacks in `actions/index.ts` are independent of the silent dashboard preview.

## Add a move

1. Try the phrase in the gallery first. If it means the same thing as an existing move, add a synonym. For a new performance, append a record with the next ID and a duration of up to eight seconds. Group related moves by topic. The Quest gallery shows up to six moves per page. Add a parser example in [the Simon tests](../tests/simon.test.mjs).
2. Add the pose in `src/characters/actions/actor.ts` or a focused helper in that directory. Start and finish at rest. Reset temporary props on interruption. Share event times between the pose and audio. For example, `roarAt` in [clips.mjs](../src/characters/actions/clips.mjs) sets the moment the dinosaur roars.
3. Put note sequences in [cues.ts](../src/characters/actions/cues.ts). Trigger special sounds through optional callbacks in [index.ts](../src/characters/actions/index.ts). Simon Says reactions live in `src/arcade/simon.ts`.
4. The game page and the catalogue’s **Used in** links read the same animation selection from `src/targets.mjs`. Simon Says uses the whole catalogue. The Vanilla meadow uses `greetings` and City uses `cityGestures` from `src/characters/actions/social.mjs`. Change the shared movement list or the game’s selection there. Similar actions with separate implementations do not count as shared clips.
5. Run `npm test`, `npm run build`, `npm run test:simon` and `npm run test:dashboard`. Check both performers, keyboard and touch, the VR gallery, interrupted playback, long synonyms and a two-move example. Run `npm run test:multiplayer` for changes to shared moves.
