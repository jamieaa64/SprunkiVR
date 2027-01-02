# SprunkiVR

[Play SprunkiVR](https://sprunkivr.org/) · [How to play](docs/playing.md) · [Quest setup](docs/quest.md) · [Developer guide](docs/development.md) · [Host your own copy](docs/hosting.md)

SprunkiVR is a collection of 3D browser games inspired by [Sprunki](https://nyankobflol.itch.io/). Play with a mouse, keyboard, touchscreen or Quest headset. The games run without an account.

To make a first mix, open **Regular Sprunki Games → Vanilla Phase 1** and drag a coloured tile onto a **+**. The first performer starts singing straight away. Add another and watch the timer. When it loops back to the start, the second voice joins in.

## Choose a game

| Game | What to try |
| --- | --- |
| [Vanilla Phase 1](docs/playing.md#vanilla-phase-1) | Mix up to seven voices. Drop a performer in the meadow to watch them meet the others. |
| [Dinosaur Jam](docs/playing.md#dinosaur-jam) | Build a band of dinosaurs. Switch between calls, instruments and a blend of both. |
| [OC Deluxe](docs/playing.md#oc-deluxe) | Pick from 44 performers on the web stage or mix them into solo arcade games. |
| [Simon Says](docs/playing.md#simon-says) | Type `wave then dance` to give a performer a short routine. |
| [Sprunki City](docs/playing.md#sprunki-city) | Build a railway, ride a train or visit a shop. Tap **Help wanted** to decorate a biscuit, ice a cupcake or make a pizza. |
| [Sprunki Jump](docs/playing.md#other-sprunki-games) | Rescue performers and lead them to the portal. Requires Phase 2. |
| [Sprunki Blaster](docs/playing.md#other-sprunki-games) | Survive five waves. In Progression, spend gold to turn opponents into friends. Requires Phase 2. |

## Playing with family and friends

**Phase 2 contains gore and scary sounds.** One Phase 2 switch covers every pack. It and multiplayer both start off. Open **Settings** and solve a short addition problem to change them. The switches apply to all three player profiles. Anyone who can solve the sum can change them.

Choose [Cards & packs → Game packs](docs/playing.md#my-cards-and-resource-packs) to pick a separate cast for City, Sprunki Jump and Blaster. New profiles start with all available packs on.

To [play together](docs/playing.md#play-together), share a private room code and approve the other player when they join. [PurrNet Cheetah](https://purrnet.dev/docs/cheetah) connects two players for Vanilla, Dinosaur Jam, Simon Says, Chess, Rail, Jump and Blaster. City and its bakery are solo activities.

Choose **Play together** to switch profiles or join a multiplayer room. The game saves progress in cookies and local storage. Return on the same device, browser and site to pick up where you left off. Clearing site data removes your saves.

## Run the game locally

With Node.js 24.22.1 or later and npm installed, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [the game picker](http://127.0.0.1:5173/). The checkout includes the artwork and recordings. Local play needs no hosting account, API keys or database. For local VR, follow the [Quest guide](docs/quest.md).

### Play together on the same Wi-Fi

Connect both devices to the same trusted Wi-Fi. On the computer hosting the game, install the dependencies with `npm ci` once and make sure OpenSSL is available. Leave `VITE_PURRNET_PROJECT` and `VITE_PURRNET_RELAY_URL` unset. From the repository root, run

```sh
npm run quest
```

Open the **same HTTPS link** printed in the terminal on both devices, including the host computer. It uses the computer’s Wi-Fi address and port `4443`. Check the [self-signed certificate](docs/quest.md#wi-fi), then [create or join a room](docs/playing.md#play-together).

The command builds the game and starts PurrNet’s local relay on the same port for room setup. Gameplay travels directly between browsers over WebRTC. Once built, you can play without internet access or port forwarding. For live editing, use `npm run local` instead.

## Host your own copy

Run `npm run build` and serve the contents of `dist/` at the root of any HTTPS site for public solo play. Try the build locally with `npm start`. You can use your own domain and hosting provider.

For a PIN-protected game, follow the [Node hosting guide](docs/hosting.md#host-without-vercel). For online play, [connect Cheetah to PurrNet or your own relay](docs/hosting.md#multiplayer) before building. To add a menu of feature previews, follow [Set up a Vercel project](docs/hosting.md#set-up-a-vercel-project). The [environment template](.env.example) lists the optional server settings. Never put secrets in the files you serve.

## Working on the game

The games share a Three.js renderer, Web Audio and WebXR controls. The [developer guide](docs/development.md) explains how the launcher loads each game and where to make a change. Use the [local dashboard](docs/dashboard.md) to preview a character or scrub through an animation.

- [Add a game](docs/adding-a-game.md) or [build a standalone game for itch.io](docs/releases.md).
- [Work with character packs](docs/character-packs.md) or [add a Simon Says move](docs/animations.md).
- [Test a change](docs/development.md#verify) or [deploy the website](docs/hosting.md).

## Credits and licences

SprunkiVR is an independent fan project based on **Sprunki** by [NyankoBfLol](https://nyankobflol.itch.io/). The original project also credits @craftyvision and @IncrediFedor1825.

The original SprunkiVR code uses [GPL v2 or later](LICENSE.txt). The contributors’ original 3D artwork and animation use [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Original Sprunki assets, fonts and libraries have separate terms. Check the [credits and licence details](CREDITS.md) before reusing or distributing them.
