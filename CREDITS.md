# SprunkiVR credits and licences

SprunkiVR is an independent fan game based on **Sprunki** by [NyankoBfLol](https://nyankobflol.itch.io/). No endorsement by the original creators is implied.

## Original work and adaptations

- **Sprunki** was created by [NyankoBfLol](https://nyankobflol.itch.io/), who [welcomes credited fan mods and sprite edits](https://itch.io/post/17257201).
- **So Far So Good** created the music game that inspired Sprunki. At their request, refer to So Far So Good by company name and omit the product name in credits and licensing notes.
- **Additional modding resources** credited in Sprunki to @craftyvision and @IncrediFedor1825.
- **SprunkiVR contributors** adapted the character designs into articulated 3D models, created new performances and environments, and wrote the game and interaction code.

## OC Deluxe

The supplied **Sprunki oc ultimate deluxe** Scratch project credits @MarioSwitcherMan and names playernameleafy2 as the creator of Sprunki OC Real. The web game adapts the characters into 3D, converts 44 tray icons to WebP and encodes the playable sounds as MP3s. It reuses the SprunkiVR Mr Black tile for the phase switch. The project archive, original recordings and reference costumes stay outside the repository and game builds.

## Rail models

The Flying Sprunkiman adapts JavaScript from the contributor’s original HTML study made with Claude, *LNER Class A3 4472*. The locomotive, valve motion, tender, fire shader, shovelling keyframes, teak coach construction, sky and procedural plants and textures are adapted in `rail-pacific.mjs`, `rail-country.mjs` and `rail-study.mjs`. The game uses its own train simulation, cast, interactive doors, walking, camera controls, sound and scenery layout. We changed the gauge and proportions, added a passage through the tender, fitted Sprunki crew and replaced the name, lettering and number with fictional markings. The cab controls, connecting gear, materials and furnished interiors include original Rail work in `rail-pacific.mjs`, `rail-finish.mjs` and `rail-teak.mjs`.

Blue Skimmer adapts the streamlined casing from `trains.js` in the contributor’s original AI-generated `train-kit.zip`. We reshaped the side panels for Rail’s wider gauge, added model-space lining, working twin exhausts and fictional S318 markings, and fitted it to the shared Pacific mechanism, cab and tender. See `rail-skimmer.mjs` and `rail-pacific.mjs`.

King Sprunki adapts the same contributor’s AI-generated King study from `train-kit.zip`. We fitted the four-wheel bogie, six driving wheels and quartered rods to Rail’s gauge, aligned the firebox with the working cab and added a purple and gold finish, curved nameplates and matching upholstery. See `rail-king.mjs` and `rail-teak.mjs`.

Sunbeam, Hudson Star and Borough Red draw on British commuter trains and New York subway rolling stock.

## Rail sound effects

The [rail recording credits](public/licences/rail.txt) list the CC0 and public-domain mechanical recordings and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) recordings by Work With Sounds and PascalHD. These include the [steam whistle](https://commons.wikimedia.org/wiki/File:WWS_SteamWhistle.ogg) by Work With Sounds, recorded by Konrad Gutkowski and Julian Blaschke. We trimmed, layered and retuned the whistle for Steam, Wooden, Flying Sprunkiman and Blue Skimmer. The game synthesises its own warning notes and mixes the recordings with speed-dependent sound effects.

## Project history

The Sprunki project archive was downloaded from a listing on wolf-hal.itch.io on 1 December 2025. This identifies the download location only. The costumes, icons and sounds were organised for Sprunki Blaster that day. SprunkiVR later used the same material. The [import script](scripts/import-band.mjs) selects and renames files from the extracted project. The [asset notes](docs/development.md#assets-and-timing) describe how the game uses them.

[IrfantheRobloxDeveloper’s downloadable Sprunki project](https://irfanismalay.itch.io/sprunki-reborn-downloadable-sb3) is a related edition for people exploring the Scratch project. Its listing has not been verified as the exact revision used here.

## Reusing the artwork and sound

The SprunkiVR contributors license their original contributions to the 3D artwork and animation under [Creative Commons Attribution-ShareAlike 2.0 Generic](https://creativecommons.org/licenses/by-sa/2.0/) ([legal terms](https://creativecommons.org/licenses/by-sa/2.0/legalcode.en)). Credit the work and its creators, link the licence, identify your changes and share adaptations under terms permitted by that licence. For example, when adapting this artwork, include a credit like the following and fill in your changes.

> Based on Sprunki by [NyankoBfLol](https://nyankobflol.itch.io/). So Far So Good created the music game that inspired Sprunki. Original 3D art and animation by SprunkiVR contributors under [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Changes by [your name] include [describe changes].

This grant covers only the rights we hold in our contributions. Underlying designs, third-party resources and original files in [public/band](public/band), [public/phase2](public/phase2) and the OC Deluxe source project retain their respective rights. The same distinction applies to portraits, covers and cards incorporating those designs. Preserve applicable upstream credits and notices.

Scratch’s [previous terms, section 4.3](https://scratch.mit.edu/discuss/post/5065312/), described CC BY-SA 2.0 for shared projects. The [terms dated 22 January 2026](https://mitscratch.freshdesk.com/en/support/solutions/articles/4000219182-scratch-terms-of-service) describe a different user licence in section 8.2. A valid earlier licence continues under [its terms](https://creativecommons.org/faq/). The date of extraction alone cannot establish which version was shared on Scratch or the rights in each recording and image. We have not verified a blanket CC grant for all source assets. Check the original terms or obtain permission before redistributing them.

## Code

SprunkiVR is free software. You can redistribute and modify the original SprunkiVR code under the terms of the GNU General Public License as published by the Free Software Foundation, either version 2 of the License, or (at your option) any later version.

SprunkiVR is distributed in the hope that it will be useful, but **without any warranty**, including the implied warranties of merchantability or fitness for a particular purpose. See the [GNU General Public License](LICENSE.txt) for details.

The code licence applies to SprunkiVR’s own program source, including the code that builds and animates models. The artistic contributions depicted by the game are covered separately above. Third-party libraries and fonts retain their licences.

To rebuild a release, check out its revision and run `npm ci` followed by `npm run build`. When distributing compiled code under GPL v2, follow [section 3](LICENSE.txt). One option is to offer a matching source archive alongside the build, including build scripts and configuration. Verify that players can retrieve it without signing in.

## Browser dependencies

| Component | Licence and copyright |
| --- | --- |
| [PurrNet Cheetah](https://github.com/PurrNet/Cheetah) and its Three.js binding | [MIT](public/licences/cheetah.txt), Romer Intelligence |
| [Three.js](https://threejs.org/) via super-three | [MIT](public/licences/three.txt), Three.js authors |
| [Fredoka](https://github.com/hafontia/Fredoka-One) via Fontsource | [SIL Open Font License 1.1](public/licences/fredoka.txt), The Fredoka Project Authors |
| [js-chess-engine](https://github.com/josefjadrny/js-chess-engine) | [MIT](public/licences/js-chess-engine.txt), Josef Jadrny |
| [chess.js](https://github.com/jhlywa/chess.js) | [BSD-2-Clause](public/licences/chess.txt), Jeff Hlywa |

The browser build includes these notices. Headsets use the browser’s WebXR API via Three.js.

### Development and testing

[Meta IWER](https://github.com/meta-quest/immersive-web-emulation-runtime) emulates a headset during local development and tests. The production build excludes it. If distributing copies or substantial portions of IWER, include its [MIT copyright and permission notice](https://github.com/meta-quest/immersive-web-emulation-runtime/blob/main/LICENSE) from `node_modules/iwer/LICENSE`. Check the notices for bundled dependencies too, including gl-matrix and webxr-layers-polyfill. The [lockfile](package-lock.json) records dependency versions and licences.
