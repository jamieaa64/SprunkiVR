# Characters and resource packs

Start with [the pack guide](../../docs/character-packs.md) and [profiles](../../docs/characters/README.md). Check the existing model from both sides and in both phases in the [dashboard](../../docs/dashboard.md).

- `catalog.mjs` maps stable IDs to Scratch targets, relationships, tiles and sounds. `packs.mjs` defines pack order, cards and collection data. `resources.ts` creates the right rig or crowd figure for a pack. Keep Node-readable data free of DOM and renderer imports.
- Preserve the two 20-slot banks. The first 19 performers occupy indices 0–18. Index 19 is Mr Black or Meteor. Scratch numbers start at one. Never reorder for display. A new slot needs a migration for album masks, mixes, portraits, audio offsets and packet validation.
- For a [new pack](../../docs/character-packs.md#add-a-whole-pack), check `packId`, `../album.ts` and both branches of `resources.ts`. Update card data, music, portrait sheets, target selection, saves and network checks. Check games using `equipped` and games with a fixed pack. Keep the visitors in `friends.ts` outside collectible slots. Use only J and E for the human characters.
- Reuse a fresh animated rig per actor. Avoid changing shared materials on static figures. Preserve eye surfaces and phase-specific motion when editing `day.ts`, `phase.ts` or `eyes.ts`. For dinosaurs check anatomy, silhouette, spotting notes, both sounds and both phases. For performances see [actions](actions/AGENTS.md).
- Record sources in the profile and [credits](../../CREDITS.md). Keep reference SVGs in `dev/originals`. Review portrait and encoded audio changes separately. Run `npm test`, build, then `test:packs`, `test:dino` and `test:dashboard`. Run `test:motion` and `test:night` when changing faces or poses.
