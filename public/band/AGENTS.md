# Phase 1 bank

Slots 0–18 follow `cast` in [catalog.mjs](../../src/characters/catalog.mjs). For slot `i`, `i-a.svg` is ready, `i-b.svg` held and `i-c.svg` in use. Takes `i-0.wav` and `i-1.wav` alternate on 16-beat phrases at 200 BPM. Preserve the `available` marker.

The [importer](../../scripts/import-band.mjs) replaces files in both banks. Set `SCRATCH_DIR` only for an intentional import and review changed files against the source targets. Check [rights](../../CREDITS.md), [encode new recordings](../../docs/releases.md#updating-recordings) and test selecting, moving and removing a voice with `npm run test:browser` after the build.
