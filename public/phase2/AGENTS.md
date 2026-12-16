# Phase 2 bank

Keep the regular slots aligned with [Phase 1](../band/AGENTS.md). Slot 19 holds Mr Black, including the `19-a.svg` through `19-c.svg` tiles. Each slot has three numbered SVG references and two WAV takes. Voices follow 16 beats at 140 BPM.

Check [the importer](../../scripts/import-band.mjs) before replacing source files. Its sound offsets differ for the final slot. The build selects artwork explicitly, including `15-0.svg`. Avoid copying every reference frame into a release. Check [credits](../../CREDITS.md) and [encode changed takes](../../docs/releases.md#updating-recordings).

Verify Phase 2 stays opt-in. Build and run `npm run test:night`, `npm run test:motion` and `npm run test:arcade`. Check the boss recording separately in Meadow Hop.
