# Shared performances

Read [the authoring guide](../../../docs/animations.md). Reuse a clip for another game through `createPerformer`. Simple crowd reactions can use `crowdGestures` from `gestures.ts`. Check the actor’s face and hand layout before attaching a prop.

## Add or change a command

1. Search `catalog.json` for the word, synonyms and close matches. Add an exact synonym when the intended action already exists. Use `related` only for optional matching. Keep phrases unambiguous against the longest-first parser in `../../arcade/commands.mjs`.
2. Append new records. The zero-based array position is the permanent multiplayer ID. Supply `name`, `group`, `duration` in seconds (over zero, at most eight), `description`, `purpose`, `action`, `synonyms` and `related`. Group related moves by topic. The Quest gallery shows up to six moves per page. Make the action describe what is visible.
3. Build the pose in `actor.ts` or a focused helper. Start and finish at rest. Reset transforms, visibility and temporary props even if interrupted. Sample from elapsed seconds so scrubbing works. Keep event times in `clips.mjs` or the shared helper. Use `cues.ts` and optional callbacks in `index.ts`. Fire each cue once when time crosses its mark.
4. Keep the game clock, reactions, parser and networking outside the rig. Call `sample(name, elapsedSeconds, gameSeconds)` each frame and `stop()` on interruption. Check `social.mjs` for meadow greetings and City gestures. The dashboard reads usage from `../../targets.mjs`.
5. If `dev/animation-requests/pending.json` exists, read it before working on requests. Preserve each requested title exactly, including case, spacing and punctuation. Use a tested alias for a simpler spelling. Treat description and synonym suggestions as input to review. Re-read before committing and remove only requests fulfilled by the same tested change. Preserve concurrent additions. Leave `[]` when the queue is empty.

## Check the result

Run `node --test tests/simon.test.mjs` from the root. Cover exact, assisted and ambiguous phrases, two commands in sequence, the 120-character limit and the eight-move cap. Keep raw input off the network. Build and run `npm run test:simon` and `npm run test:dashboard`. Scrub all preview actors and interrupt the move in play on both playable characters. Test sound in the game. Run `npm run test:multiplayer` for shared actions. Regenerate Simon portraits only when their poses change.
