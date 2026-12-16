# Cast profiles

Use [the index](README.md) and [Oren’s profile](oren.md) as examples. Keep filenames aligned with the IDs in [the catalogue](../../src/characters/catalog.mjs). Keep the headings `Personality`, `History and relationships`, `Idea for another mode` and `Sources`. Update the index and links between profiles together.

Distinguish community accounts from acting suggestions. Link a source for a relationship and check its direction against the catalogue. Mark disputed details as uncertain. Use only J and E and keep identifying details out of the profiles.

The dashboard looks up level-two headings by exact stable ID in [phases.md](phases.md) and [dinosaurs.md](dinosaurs.md). Preserve those headings. Put identifying features in [the spotting guide](../dinosaur-reference.md) and creative directions in the performance notes. In-game cards read `packs.mjs`. Check the card separately after editing a profile.

Run `node --test tests/characters.test.mjs tests/packs.test.mjs` from the root and inspect both phases and source links in the dashboard.
