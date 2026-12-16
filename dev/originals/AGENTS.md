# Local reference art

Keep one idle reference SVG per regular daytime performer. Match the Scratch target in [the catalogue](../../src/characters/catalog.mjs) to the idle costume in the extracted `project.json` and use the stable ID as the filename. Check the source and inspect the SVG for scripts and external references. Record attribution in [CREDITS.md](../../CREDITS.md).

These images support model comparison in the local dashboard. Keep them out of `public/`, game imports and releases. Compare the pose and colours in **Character packs** and run `npm run test:dashboard` and `npm run test:hosted-build`.
