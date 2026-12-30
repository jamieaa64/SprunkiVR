# Working with character packs

Open **Character packs** in [the local dashboard](dashboard.md). Choose Sprunkis Vanilla, Dinosaurs or OC Deluxe. J, E and T-rex have a separate **Visitors** page. Select a performer, drag the model or use the arrow keys to rotate it, then compare phases and listen to each take. The preview starts silently. Each character and phase has its own URL, for example `/__dev/#characters/sprunki/oren/2`.

## Compare OC Deluxe animations

Choose **Play with sound** to start the game’s two-phrase loop. **Pause** or drag the timeline to hold the picture and silence the recording. **Play with sound** resumes from there. **Still poses** resets to the resting pose. The separate audio buttons play individual takes.

With the reviewed project imported, ▶ marks performers with distinct Scratch frames in the selected phase. Both views follow the same audio clock. The Scratch view uses costume changes and waits from the project, independent of the 3D choreography. Try **Moch** or **Ballsy**. Some scripts refer to missing or identical costumes. For example, Semi Hemi has only a resting costume for each phase in this file. Use the timeline to check her 3D turns against the recording.

## Play a local Scratch project

In **Character packs**, select a 3D character and choose **Open .sb3**. Pick a trusted Scratch 3 file on your device. After it loads, press **⚑ Start** and use the project’s own controls. You can switch characters and phases while the project keeps running. On small screens the stage sits below the model.

The two players have independent clocks. The Scratch player’s **Mute** button silences Scratch while you play a 3D take. **Stop** stops the project scripts. **Close project** releases the file and restores the character comparison. Leaving the character and visitor pages also closes the project.

The development dashboard runs [TurboWarp Scaffolding](https://github.com/TurboWarp/scaffolding) in a sandbox. The file stays in the browser tab. The player works offline with built-in blocks and local media. Projects that need external extensions, cloud data or hardware may behave differently.

## Where the data lives

| File under src/characters | Responsibility |
| --- | --- |
| catalog.mjs | Stable performer IDs, numbered Scratch targets, relationships, icon and audio paths |
| packs.mjs | Card text, musical part, fact, source, pack names and saved collection flags |
| lineup.mjs | Per-player pack selection and the source pack and index of each game slot |
| resources.ts | Creates a moving performer or a static crowd figure from a pack and slot |
| day.ts, phase.ts | Sprunki daytime shapes, controls, night costumes and motions |
| dinosaurs.mjs, anatomy.ts, dinosaur.ts, meteor.ts | Dinosaur names, sound parameters, proportions, moonlit forms and Meteor |
| friends.ts | E, J and their small companion, separate from the two collectible packs |

The two packs have parallel banks of 20 slots. Indices 0–18 are regular performers. Slot 19 holds the phase switch. A Scratch number is one greater than the index. Use the stable ID for lookups and the saved index for existing album bits and mixes. A spelling change to a display name should never reorder a bank.

## Mixing packs

[Other Games](playing.md#my-cards-and-resource-packs) keeps 19 regular slots plus one boss. `gameCast` interleaves the enabled banks. The first eligible bank supplies the boss. Pass the game slot to `figure` and `performer`. Use the corresponding card’s `pack` and `index` for saved rewards, portraits and audio. The Phase 2 switch covers Sprunki Jump and Blaster. Jump always starts with the original cast in Meadow and Eclipse. With Dinosaurs enabled, Fossil Falls uses dinosaur patrols and later worlds use the chosen mix. Jump excludes OC Deluxe. Co-op shares only a validated built-in pack choice.

### OC Deluxe on the web

[OC Deluxe choreography](../src/characters/deluxe-motion.ts) uses the stage clock for both 16-beat phrases. The supplied project has a mix of animated costumes, stills and scripts referring to missing costumes. The 3D performances use the available poses and musical cues, with original movements for the gaps. Check both takes, then return the character to the meadow to check that moving parts reset.

A regular checkout includes the [playable bank](../src/characters/oc-bank.json), compressed recordings and tray icons. Run `npm run build` and `npm run test:oc` to exercise the compiled website, the two phases and mixed games. The dashboard’s **Character packs → OC Deluxe** view works with the same files.

For optional costume comparisons, run `python3 scripts/import-oc-deluxe.py "Sprunki oc ultimate deluxe.sb3"` with the local path to the reviewed project and restart the development server. The importer checks the archive revision without running Scratch code. Only the dashboard uses the reference costumes.

To regenerate the playable assets after importing, run `npm run oc:encode` with Chrome and FFmpeg installed. Review the updated bank, MP3s and WebP icons together. Keep the project archive and `.local-packs/` out of Git.

## Using a performer

The launcher calls `preparePacks(mask)` alongside the game import. This loads the dinosaur and OC Deluxe models only when the chosen cast uses them. Tools that create models directly must await `preparePacks` with the relevant [pack flags](../src/characters/lineup.mjs) first. Vanilla models are always ready. Regenerate the [OC Deluxe cover](../public/covers/oc-deluxe.webp) with `node scripts/arcade-portraits.mjs --oc-only` after changing its models.

From a game under `src/arcade`, use the same factory as the dashboard.

```ts
import { resources } from '../characters/resources'

const pack = resources('sprunki')
const oren = pack.cards.find(card => card.id === 'oren')!
const rig = pack.performer(oren.index, false)
world.add(rig.root)
rig.animate(seconds, energy, inVR)
```

Create the rig once and call `rig.animate` each frame. To compare the night model, change the second argument of `pack.performer` to `true`. For crowds use `pack.figure(i)` for regular slots. Return the world to the arcade on exit, including any detached roots through `Game.close`. The graphics cleanup protects resources shared with the live scene.

## Art, sound and phase changes

- The 19 daytime references in `dev/originals/<id>.svg` are the original idle costumes supplied with the Scratch project. Match the catalogue target to its idle costume in the extracted `project.json`. Copy only that SVG, keep its stable ID and inspect the source before adding it. These references belong exclusively to local Dev tools.
- `scripts/import-band.mjs` imports the ready, held and used tile icons, both recorded takes, and night artwork from the extracted source. It overwrites the checked-in files in `public/band` and `public/phase2`. Check the diff after an intentional reimport. The game uses the ready icon before dragging in either phase. In Sprunki Jump, Mr Black uses his Phase 2 model with the Sprunki pack. If only other packs are in play, he wears his top hat and uses the selected pack’s boss music.
- Dinosaur models originate in 3D. The ready tile uses the daytime portrait sheet. Phase 2 changes the model and generated sound. See `src/dino-audio.mjs` for call and music stems. Meteor keeps the same shape. Run `node scripts/dino-portraits.mjs` after intentional art changes and inspect the resulting sheets and cover.
- The in-game card reads story and fact from the pack. Keep acting notes in [the character profiles](characters/README.md) and [dinosaur performance notes](characters/dinosaurs.md). The dashboard reads these Markdown files. For example, Oren and Pinki are partners in the catalogue. A suggestion for how they might greet each other in a new game belongs in the profile. Changing that paragraph leaves the game untouched.

## Adding content

1. Choose a permanent ID and add the catalogue entry, model and card data. Check the [asset credits](../CREDITS.md) before importing artwork or sound. Keep both phases addressable. Visitors use their own factory and profile. They have no album slot.
2. Add a profile under `docs/characters` with Personality, History and relationships, Idea for another mode and Sources. Update the index. For dinosaurs add a heading matching the stable ID in [dinosaurs.md](characters/dinosaurs.md). Use the stable ID as a heading in [the phase notes](characters/phases.md) to describe model changes.
3. Check the model in the dashboard and in play. Compare both phases, listen to each take and try picking the character up from the tray.

### Add a whole pack

Register a stable flag in `lineup.mjs` and update the profile validator. Use the shared Phase 2 permission. Include the new pack by default in compatible games and respect each profile’s choices. Check its own source indices alongside the other packs in a mixed game.

1. Pick a permanent key. Add the pack name, card order, facts and sources to [packs.mjs](../src/characters/packs.mjs). Add an explicit model and crowd figure choice in [resources.ts](../src/characters/resources.ts). Connect the icons, recordings or synthesiser and portrait sheets.
2. Add the pack to [the album selector](../src/album.ts). Review `packId`, profile validation and the card and foil masks in `packs.mjs`. Equip the new pack, reload, then switch profiles and back. Check which pack is selected and which cards are unlocked.
3. Check [the target list](../src/targets.mjs). Use `equipped` for games that follow the player's selection and a specific key for a fixed cast. Check the allowed release assets and test multiplayer with both clients. Validate pack choices and slot numbers before using them.
4. Run `npm test`, `npm run build`, `npm run test:dashboard`, `npm run test:packs`, `npm run test:dino` and `npm run test:releases`. Return to the picker between games and check that the selected pack still appears.

### Change the slot count

A twenty-first slot needs a save migration. Check the 20-bit album masks, 5 × 4 portrait sheets, stage arrays, audio worker offsets, boss checks and multiplayer messages. Load a profile from before the change and confirm every saved index still points to the same character.
