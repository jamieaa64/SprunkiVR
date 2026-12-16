# Notices shipped with the game

Preserve the copyright and licence text in `three.txt` (MIT) and `fredoka.txt` (SIL Open Font License). Compare against the installed dependency when upgrading. Keep upstream wording intact.

For a new shipped dependency, check its licence, add any required notice, update [CREDITS.md](../../CREDITS.md) and include the file in [the asset rules](../../src/targets.mjs). Check the actual contents of `dist/licences/` and a standalone archive after `npm run build` and `npm run test:releases`. Keep code, art and third-party grants distinct.
