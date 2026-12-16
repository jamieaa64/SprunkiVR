# Games and activities

Follow [Add a game](../../docs/adding-a-game.md). Extend the `Mode` union in `common.ts` for a new mode, implement `Game` with the supplied `Parts` and add a guarded dynamic import in `index.ts`. Register the target in `../targets.mjs` and wire its picker and player choices. Keep styles with the lazy-loaded mode. A new tool inside an existing game rarely needs a new mode.

## Scene and controls

- Advance from `update` and provide `camera` for desktop and XR placement. Route buttons, keyboard, touch, controller rays and hands through shared actions. Keep icon labels accessible and handle a second touch, cancelled pointer and release outside the board.
- Stop sounds, timers, grabs and transient UI on exit. Return detached roots from `close` for cleanup. Test opening another game, switching profile and coming back. Keep shared geometry usable after the first scene closes.
- Keep simulation rules testable without WebGL. See `town.mjs`, `hop-course.mjs` and `blaster-rules.mjs`. Persist progress through the profile API. Validate multiplayer input through [social](../social/AGENTS.md). Keep solo targets playable without a server.

## Choose the right module

- City owns shops, purchases and residents. `bakery.ts` owns the shared decorating activity. Exercise both the shop and `bakery-game.ts` after changing it. Keep `pizza.ts` and the decorating counter lazy-loaded from City. Check `test:pizza` for the oven, slicing and serving.
- For Simon Says, keep typing and matching in the game and put reusable performances in [actions](../characters/actions/AGENTS.md). Send recognised IDs only.
- Keep a run's boosts separate from permanent Blaster progress. In Hop, check both the music radius and silent rescued followers. Test with both packs.

Run the corresponding `test:city`, `test:bakery`, `test:simon`, `test:blaster` or `test:rescue` npm script after the build. Use `test:touch` and `test:arcade` for shared input. Run `test:releases` for entry point or asset changes.
