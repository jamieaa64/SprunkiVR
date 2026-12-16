# Working with character packs

Open **Dev tools → Character packs**. Choose Sprunkis Vanilla or Dinosaurs. J, E and T-rex have a separate **Visitors** page. Select a performer, drag the model or use the arrow keys to rotate it, then compare phases and listen to each take. The dashboard runs the game rig with a sample motion. Audio plays separately on request. Each character and phase has its own URL, for example `/__dev/#characters/sprunki/oren/2`.

## Where the data lives

| File under src/characters | Responsibility |
| --- | --- |
| catalog.mjs | Stable performer IDs, numbered Scratch targets, relationships, icon and audio paths |
| packs.mjs | Card text, musical part, fact, source, pack names and saved collection flags |
| resources.ts | Creates a moving performer or a static crowd figure from a pack and slot |
| day.ts, phase.ts | Sprunki daytime shapes, controls, night costumes and motions |
| dinosaurs.mjs, anatomy.ts, dinosaur.ts, meteor.ts | Dinosaur names, sound parameters, proportions, moonlit forms and Meteor |
| friends.ts | E, J and their small companion, separate from the two collectible packs |

The two packs have parallel banks of 20 slots. Indices 0–18 are regular performers. Slot 19 holds the phase switch. A Scratch number is one greater than the index. Use the stable ID for lookups and the saved index for existing album bits and mixes. A spelling change to a display name should never reorder a bank.

## Using a performer

From a game under `src/arcade`, use the same factory as the dashboard.

```ts
import { resources } from '../characters/resources'

const pack = resources('sprunki')
const oren = pack.cards.find(card => card.id === 'oren')!
const rig = pack.performer(oren.index, false)
world.add(rig.root)
rig.animate(seconds, energy, inVR)
```

Keep the rig while the game is active and call animate once per frame. For crowds use `pack.figure(i)` for regular slots. Return the world to the arcade on exit, including any detached roots through `Game.close`. The graphics cleanup protects resources shared with the live scene.

## Art, sound and phase changes

- The 19 daytime references in `dev/originals/<id>.svg` are the original idle costumes supplied with the Scratch project. Match the catalogue target to its idle costume in the extracted project.json. Copy only that SVG, keep its stable ID and inspect the source before adding it. These references belong exclusively to local Dev tools.
- `scripts/import-band.mjs` imports the ready, held and used tile icons, both recorded takes, and night artwork from the extracted source. It overwrites the checked-in files in public/band and public/phase2. Check the diff after an intentional reimport. The game uses the ready icon before dragging in either phase. Mr Black uses his night bank and has a separate daytime disguise in Meadow Hop.
- Dinosaur models originate in 3D. The ready tile uses the daytime portrait sheet. Phase 2 changes the model and generated sound. See `src/dino-audio.mjs` for call and music stems. Meteor keeps the same shape. Run `node scripts/dino-portraits.mjs` after intentional art changes and inspect the resulting sheets and cover.
- The in-game card reads story and fact from the pack. Keep acting notes in [the character profiles](characters/README.md) and [dinosaur performance notes](characters/dinosaurs.md). The dashboard reads these Markdown files. Future authors and AI tools should distinguish established relationships from suggestions for a new mode. The game does not read the notes.

## Adding content

1. Choose a permanent ID and add the catalogue entry, model and card data. Keep both phases addressable. For a visitor, follow the independent visitor factory and profile pattern instead of allocating an album bit.
2. Add a profile under `docs/characters` with Personality, History and relationships, Idea for another mode and Sources. Update the index. For dinosaurs add a heading matching the stable ID in dinosaurs.md. Use the stable ID as a heading in [the phase notes](characters/phases.md) to describe model changes.
3. For a new pack, add its key, display name, card order, model factory, icons and audio routing. Check pack selection, portrait generation, the allowed asset list in `src/targets.mjs`, saved profiles and multiplayer validation. Games with `pack: 'equipped'` automatically list every pack. For a fixed cast, set the pack key on the game in `src/targets.mjs`. The picker, game page and build tools share that file.
4. An extra slot requires a migration. Review 20-bit album masks, 5 × 4 portrait sheets, stage arrays, phase offsets in the audio worker, boss checks, wire validation and old profile fixtures before changing the count. Preserve the old index to ID mapping.
5. Check both phases, audio, tray selection, saves and the game’s return to the library. Run `npm test`, `npm run build`, `npm run test:dashboard`, `npm run test:packs`, `npm run test:dino` and `npm run test:releases` from this checkout.
