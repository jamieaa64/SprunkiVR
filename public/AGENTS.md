# Art and recording sources

Vite serves these files in development. Production uses [the asset builder](../scripts/game-assets.mjs) and [target rules](../src/targets.mjs). For a new asset, decide which games need it and check the compiled site and individual ZIPs. Keep internal notes, reference art and raw source archives out of the release allowlist.

Preserve the 5 × 4 slot order in portrait sheets. Compare daytime and night variants at tray size. Follow the [pack guide](../docs/character-packs.md) for new characters, [covers](covers/AGENTS.md) for generated artwork and [licences](licences/AGENTS.md) for notices. Check source credits and rights before adding a file. Original recordings have their own provenance.

Rebuild and run `npm run test:hosted-build` and `npm run test:releases`. Verify the intended target loads each file under a subdirectory without fetching unused banks.
