# Picker artwork

Start with the rigs and framing in the portrait scripts. Generate from the repository root with Chrome installed. Review the resulting images at picker and thumbnail sizes. Check the crop, transparency, recognisable props and framing on a narrow screen.

| What changed | Command |
| --- | --- |
| Arcade artwork | `node scripts/arcade-portraits.mjs` or add `--city-only` for City |
| Both packs’ portrait sheets and the dinosaur cover | `node scripts/dino-portraits.mjs` |
| Simon Says poses | `node scripts/simon-portraits.mjs`, then repeat with `--check` |

Keep filename case and the ordering of `covers` in [targets.mjs](../../src/targets.mjs). The first image represents the game. Keep visitor initials and original credits. Build and run `npm run test:dashboard` and `npm run test:releases` to check the picker and packaged files.
