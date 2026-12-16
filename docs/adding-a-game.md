# Add a game

Start with the smallest playable version. It should open from the picker, respond to input and return to the picker cleanly. Add long-term progress and multiplayer once that loop works.

For a worked example, follow Bakery. The [decorating counter](../src/arcade/bakery.ts) owns the pastry and tools. [City](../src/arcade/city.ts) opens it from a shop and handles purchases. The [standalone game](../src/arcade/bakery-game.ts) opens the same counter without creating a town. A change to the icing belongs in the shared counter. A change to the price belongs in City.

## Decide where players enter

A game needs a stable target ID if it has its own package. An activity that only appears inside an existing game can use its parent's entry point.

1. Add a target to [src/targets.mjs](../src/targets.mjs). Pick a short permanent key. The dashboard and package builder use it to identify the game. Set a display name, cover names, any player choices and the character pack. Use `equipped` when the player's album selection should apply.
2. List the music banks and tiles the game needs. Check `recordings` and `includesAsset` in the same file. A file that works under Vite can still be missing from a ZIP.
3. Fill in the local `guide` using the existing `describe &&` expression. The source path starts under `src/` and the test name is the part after `test:` in `package.json`. Set `parent` for an embedded activity. List only shared animations the game actually calls.
4. For a launcher entry, check [the picker](../src/library.ts), [the main scene](../src/main.ts) and [the arcade loader](../src/arcade/index.ts). Add the game to its picker category and connect that choice to the loader. Keep the literal `__GAME__` checks around dynamic imports so a single-game ZIP can omit the other games.

## Build the scene

For an arcade game, add its key to the `Mode` type and follow the [Game and Parts types](../src/arcade/common.ts). Vanilla and Dinosaur Jam use the music stage in `src/main.ts` instead.

- Create the world once. Use the supplied pack, profile, sound and music objects. Keep rules that can run without a canvas in a separate module, as [the town simulation](../src/arcade/town.mjs) does.
- Advance the simulation from `update`. Return the view from `camera`. The renderer and animation loop belong to the shared runtime.
- Give each action a stable ID. Route touch, mouse and headset input to the same rule. Test releasing a drag outside the board, losing tracking and reopening the picker during a round.
- End active sounds and release held objects on exit. Return detached scene roots from `close` so the shared graphics cleanup can find them. Leave geometry and materials still used by other scenes intact.

## Save progress only when needed

Separate what the player earned or placed from what can be rebuilt. A town needs its plots and balance. A running animation can start at rest. Follow [the save format](development.md#game-saves) for validation, profile switching and reset.

For a shared game, define the host's decisions and the inputs a guest can send before changing [the protocol](../src/social/protocol.mjs). Test with two clients. Standalone packages must work without a room service.

## Check both entry points

Run `npm test` and `npm run build`, then the game's browser test and `npm run test:dashboard`. Play another game before opening the new one again. Listen for leftover audio and check that one gesture triggers one action.

If the game has a package, run `npm run test:releases`. Open the extracted ZIP through an HTTP server under a subdirectory. Check the first frame, audio, save and restart. The [release guide](releases.md) covers uploading and recording the version.
