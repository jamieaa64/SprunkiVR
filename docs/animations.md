# Working with animations

Use **Dev tools → Animations** to search commands, exact synonyms, descriptions or optional close matches. Pick Oren, Pinki or Simon, pause and scrub to inspect the pose. Simon is available for preview. Players direct Oren or Pinki in Simon Says.

## Catalogue and language

The source of truth is `src/characters/actions/catalog.json`. Each record has a permanent numeric ID equal to its array position. Append new commands. Reordering existing records changes the meaning of saved references and multiplayer messages.

| Field | What to put there |
| --- | --- |
| name, group | Canonical command and category in the gallery |
| duration | Length in seconds, including the return to rest |
| description | Short searchable summary |
| purpose, action | What the player is asking for and what the actor does |
| synonyms | Distinct, exact phrases that trigger the same animation |
| related | Possible whole-phrase matches only when close matching is enabled |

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
4. The dashboard lists every command under Simon Says. Wave, clap, dance and cheer also share gesture code with Vanilla meadow visitors and City residents. Check `actions/social.mjs`, `actions/gestures.ts`, `src/stroll.mjs` and `src/arcade/town.mjs`. Only list another game in `dev/preview.js` and `dev/games.js` when it uses the movement. Similar actions with separate implementations do not count as shared clips.
5. Run `npm test`, `npm run build`, `npm run test:simon` and `npm run test:dashboard`. Check both performers, keyboard and touch, the VR gallery, interrupted playback, long synonyms and a two-move example. Run `npm run test:multiplayer` for changes to shared moves.
