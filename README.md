# SprunkiVR

SprunkiVR runs on desktop, tablet and Quest 3 using Three.js, WebXR and Web Audio. Solo games run from static files. Two-player games use private invites, a relay on hosted sites and direct play on the home server. The `v0.1` tag preserves the original 19-performer stage. Version 0.2 adds an optional Phase 2 setting and four more games, all in the same browser tab.

## Start on the Mac

Use Node 22.12 or later and npm. In the project directory, run `npm ci` once. The following commands start separate servers. Leave each one running while using its URL. Use Control-C in the corresponding terminal to stop it.

| Device | Command | Where to play |
| --- | --- | --- |
| Mac | `npm run dev` | [Local game](http://127.0.0.1:5173/) |
| Mac with simulated Quest hands | `npm run dev` | [Hand tracking](http://127.0.0.1:5173/?quest=hands) or [controllers](http://127.0.0.1:5173/?quest=controllers) |
| Live editing on trusted Wi-Fi | `npm run local` | [Local HTTPS](https://local.sprunkivr.org/) or the printed IP address |
| Tablet on Wi-Fi | `npm run tablet -- --host "$(ipconfig getifaddr en0)"` | The printed HTTP address on port 4173 |
| Quest on Wi-Fi | `npm run quest` | The printed HTTPS address on port 4443 |

`npm run local` serves the source with Vite live reload. `npm run quest` serves a production build on the same port. Run one at a time. Both commands generate a temporary self-signed certificate, so a browser warning is expected. See [Quest Wi-Fi](#wi-fi). The tablet and Quest preview commands build the game before starting.

On this Mac, `ipconfig getifaddr en0` prints the current Wi-Fi address. If another interface is in use, replace the tablet host argument with its private IPv4 address or use `npm run local -- <address>` or `npm run quest -- <address>`. Keep devices on the same trusted Wi-Fi, avoid guest isolation, and keep the Mac awake. Anyone who can reach the development server can access source files. Keep it off public networks and do not forward these ports on your router.

### Domain names

See [the branch and release workflow](AGENTS.md) when starting a feature, switching the shared preview or releasing to production.

- **sprunkivr.org** opens the regular game picker. **www** redirects there.
- **dev.sprunkivr.org** follows the feature branch currently selected for testing in Vercel. Enter the five-digit PIN to open the game picker. The last digit submits it automatically. Choose **Dev tools → Simon Says** to open the command gallery, or tap **Dev** while playing Simon Says solo. On Quest, open **Other Sprunki Games → Simon Says · Dev tools**. Recording, multiplayer and Phase 2 stay off by default. The server checks the PIN on this hostname and the branch’s generated preview URLs. A signed cookie remembers each browser for seven days. Set `SPRUNKI_PREVIEW_PASSWORD` (five digits) as a sensitive variable in both Production and the selected branch’s Preview environment. Set a random `SPRUNKI_PREVIEW_SIGNING_KEY` (at least 32 characters) for that Preview. Redeploy each environment after changes. Redis limits PIN submissions to ten per minute per address. Vercel deployment protection, if enabled, runs first. The game sends a noindex header to search engines.
- **local.sprunkivr.org** uses Vercel to send a temporary redirect to [the Mac on home Wi-Fi](https://192.168.0.250:4443/). Reserve that address on the router. The shortcut needs internet access and reveals the private address. It does not expose the Mac to the public internet. Run `npm run local` on the Mac. The IP address also works directly. The local HTTPS server and localhost on port 5173 start at the game picker with Dev tools collapsed. Use `?game=vanilla` to start directly in the mixer.

Each hostname has separate browser saves and missed words. On the public site, the server checks the PIN only when you enable Dev tools. For local PIN testing set the same server variable in the process running Vite.

## Play

### Players and local saves

Open **Players** between the two game tabs. Pick one of three slots, then choose **Change name**, one letter from A to Z and **Save name**. The alphabet works with touch, mouse, pinch and trigger. A physical keyboard works too.

Each slot remembers its chosen letter, solo stage and meadow placements, mute setting, selected pack, cards, foils, Blaster XP, best Blaster score, furthest Hop distance and town. A returning visitor starts at a fresh position on the meadow. Phase 2 and multiplayer permissions apply to all three profiles in this browser on this host. Arcade rounds start fresh after a reload.

The browser stores these as first-party cookies with a one-year lifetime. Clearing site data removes the saves. Use the same browser and address to come back to them. There is no account or cloud sync. Browsers send cookies with normal requests to that host. The invitation request omits cookies. If cookies are blocked, the game can still run with temporary profiles. City can also recover the first slot from local storage when that storage remains available.

### Play together

1. Open the top-right **Settings → Multiplayer** on each device where it is off. Solve the sum, turn on **Multiplayer**, then choose **Close**. Use the same hosted site, or use any two of the Mac servers above on the same trusted Wi-Fi. A Quest can use the HTTPS address and a tablet can use the HTTP address. For browsers that require HTTPS for multiplayer, use the Quest address on both.
2. Open **Players** on both devices. One player chooses **Create Server**. Share the eight-letter code privately with the other player. The game has no public server list. An unused code lasts up to five minutes.
3. The other player chooses **Join Server**, enters the code and presses **Request to join**. The host has 90 seconds to choose **Accept** or **Reject** while the code is valid. Check with your friend before accepting. An initial is just a label and anyone with the code can request to join. Accepting uses up the code. Rejecting lets another request come in.
4. The host picks **Choose game**. For Blaster and Hop the host chooses E or J. For Simon Says the host picks Oren or Pinki. The other player gets the remaining character. Each player must pass their own maths check to enable scary content. Either player can back out.
5. Choose **Games** to bring both players back to the menu. Open the middle tab showing your initials and choose **Leave server** to return to solo play. A reload ends the session. A brief relay interruption returns both players to the lobby on reconnection. If the connection is lost entirely, create a new code.

In **Vanilla** and **Dinosaur Jam** both players can move different characters at the same time, take a character from the other player's hand, drop and throw visitors, shuffle or clear the stage. The room starts from the host's mix. Each device plays the music locally, so there can be a slight timing difference. Leaving restores each player's solo mix.

In **Sprunki Blaster** both players can move and fire independently through the same waves. In **Meadow Hop** each camera follows its own runner and both runners must reach the unlocked portal. Stomping a Sprunki makes it follow the runner who landed on it. Both games share lives, score, pause and restart. Team records count towards each local profile. **Sprunki City** stays solo.

### Headphones and speakers

Use the speaker button to mute or unmute. To change devices, open **Settings → Audio output** on the game menu before entering VR. Tap **Choose device** if your browser offers it, or select an available output from the list. **Test sound** plays a short chime and respects Mute. The selection applies to all games in the tab until you reload or choose **System default**. The game never saves or shares device names or IDs.

Use HTTPS or localhost for the [browser’s output picker](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/selectAudioOutput). Desktop Firefox supports it. The game keeps microphone access blocked, so Chrome may only show **System default**. On Mac, choose your headphones in [System Settings → Sound → Output](https://support.apple.com/en-gb/guide/mac-help/mchlp2256/mac).

### Vanilla Phase 1

Choose **Regular Sprunki Games** and **Vanilla Phase 1**. The yellow grid button opens the picker again. In VR, use **Shuffle**, **Games**, **Clear** and **Mute** beside the timer. Returning to the game preserves your mix. Use `?game=vanilla` to skip the picker.

- Tap **Names** to show or hide the labels under the tiles in Vanilla and Dinosaur Jam. In VR, point at a character to see its name on the timer. This setting starts on and is saved per profile.
- Drag a coloured icon onto a plus sign, or tap the icon or its name. A grey tile means the performer is on stage or visiting the meadow. Tap the performer to return it.
- The first voice begins as soon as its sound is ready. A later voice waits for the next 4.8-second phrase. Watch the 16 ticks and countdown above the stage. A clock on the grey tile and a pulsing ring mark a queued voice. Remove a queued performer to cancel.
- Drag between occupied spots to swap. Drop a fresh icon on an occupied spot to replace it. A full stage holds seven voices. Shuffle selects up to seven, the curved arrow clears the row and the speaker toggles mute. Muting preserves timing. Emptying the stage resets the clock.
- Drop an icon or stage performer on the grass behind the stage to let them roam silently. A yellow circle previews the drop. Drag them back to a stage pad to play or tap them to return them to the tray. Shuffle leaves the meadow alone. Clear brings all icons home.
- Visitors chat with J and E and occasionally with each other. Drop **Oren and Simon** onto the grass together. The best friends meet near the front, jump for a high five and make a gold star appear between them. Oren and Pinki sometimes share a kiss. Other Sprunkis wave, clap, dance or cheer during chats. Dragging either participant interrupts the meeting.
- Drag J, E or the little T-rex along the far bank. Lift and flick to toss, or pause before letting go for a gentle landing. A throw can bounce off an edge or nudge another walker. Sprunkis can also slide and bounce when dropped onto the meadow. The dinosaur follows E. Their behaviour runs locally, stays silent and never occupies a music slot.
- On a tablet, try landscape and tap the four corners for full screen. Tap again to exit. Browsers without page full screen get a compact layout and may retain their toolbars.

### Dinosaur Jam

Choose **Regular Sprunki Games → Dinosaur Jam**. The nineteen dinosaurs have their own 3D models, calls, instruments and stage and meadow placements. Drop them on the seven pads or let them wander with E and J. Point at a tile or performer for its name and a spotting clue. On Quest, look at the timer. Use the [printable A4 sheet](docs/dinosaur-jam.pdf) to tick off all 19. The [spotting guide](docs/dinosaur-reference.md) has museum links and pairs to compare. To play with zombie dinosaurs, enable **Phase 2 gore** in Parental Controls, then drag **Meteor** onto a **+**. The sun sets, the dinosaurs shamble to a lower tune and the meadow fills with fossils. Watch for broken teeth, stitched skin and ribs poking through. Take Meteor off the stage or clear the mix to bring back daylight. Shuffle never adds Meteor.

Tap the green sound button or the sound selector beside Shuffle in VR to cycle through **Calls**, **Music** and **Blend**. Calls are imagined sounds made with synthesis, including roars, chirps, trills and low trumpeting. Music uses original percussion, bass and pentatonic melodies. The big green Tyrannosaurus growls in key between stomps. Look for the smaller orange Velociraptor with swept feathers on shaker. Blend plays both. The switch keeps the same beat and queued starts. The profile remembers your choice and your solo dinosaur lineup. In a room the lineup is shared and each player can choose their own sound.

The cast and musical parts are in [dinosaurs.mjs](src/characters/dinosaurs.mjs). The audio renders on demand in a worker.

### My cards and resource packs

Open **Games → My cards**. Pick **Sprunkis** or **Dinosaurs**, then **Use Dinosaurs in other games** or **Use Sprunkis in other games**. Either pack is playable from the start. The choice changes the cast of Blaster, Meadow Hop and City, keeping your town and upgrades. In two-player games the host picks the pack for the round. Each player keeps their own album.

- Put a performer on a music pad, meet a new resident in City or hit an opponent in Blaster to earn their numbered card.
- Rescue a zombie in Meadow Hop or clear one in Blaster to earn a foil. Playing Mr Black or Meteor earns their special foil. The two special cards and the **See Phase 2** button only appear with Phase 2 allowed.
- [Print all 40 cards](docs/sprunkivr-cards.pdf) on five landscape A4 sheets. Cut them out or tick the boxes as you play. Each Sprunki card pairs a [community story](docs/characters/README.md) with a Wikipedia fact about its sound. The dinosaur cards use [museum references](docs/dinosaur-reference.md). In the PDF, tap a card for its source. Meteor is fictional.

[Pack data](src/characters/packs.mjs) keeps the card text, sources and saved slots together. [The model factory](src/characters/resources.ts) supplies animated performers and lightweight crowd figures. Keep existing slots in order so saves still match. After changing the rigs, run `node scripts/dino-portraits.mjs` with Chrome installed to regenerate both packs’ day and night WebP sheets and the Dinosaur Jam cover.

### Parental Controls

**Phase 2 gore** and **Multiplayer** start off. The top-right **Settings** cog shows both switches. Each switch saves immediately for all three players in a browser cookie for up to one year. Turning off multiplayer disconnects an active session. Anyone who can solve the addition can change them.

**Settings → Clear all game cookies** asks for confirmation before deleting all three profiles, saved progress, local towns, bakery designs, missed words and permissions on this site. It also signs out of the preview when used there. To keep your progress, turn the individual switches off instead.

1. Open **Games → Regular Sprunki Games → Parental Controls**. Solve the addition using the keypad, number keys or a Quest controller or pinch. Enter both digits. **Back** cancels. Switch on **Phase 2 gore** and choose **Close** to allow scary images and sounds.
2. Choose **Vanilla Phase 1**. The stage is still in Phase 1. Drag the new **Mr Black** tile to a **+** to change the music and timer and transform the whole meadow. J and E look worried as they walk along a stone path beneath three watching eyes. Returning to Phase 1 restores their smiles. You can still drop performers there to roam silently. Shuffle never puts him on stage.
3. To return to Phase 1 and hide Mr Black, open **Parental Controls** again, turn off **Phase 2 gore** and choose **Close**. Clearing the stage alone keeps the current phase.

Sprunki Blaster and Meadow Hop show a **Phase 2 required** lock while the setting is off. Choose a locked game to see a warning and the sum. Turn on the highlighted switch and choose **Close** to continue. Turning on Phase 2 after solving the sum allows Phase 2 in both music games, Blaster, Meadow Hop and the album on this site. Each player in a room needs permission on their own device. The prompt helps avoid accidental play. It does not restrict access to public asset URLs.

### Other Sprunki Games

Use the yellow grid or **Games** in VR to switch games. Pick E or J for Blaster and Meadow Hop. On Quest, point at the buttons and use the trigger or pinch.

Notes in Blaster start with one bounce off the rim. Meadow Hop has momentum, a small window to jump after a ledge, and springy landings. Buildings settle into place and vehicles lean into turns. The cab view stays level. [The motion code](src/physics.mjs) runs locally with short steps for gravity and impacts. It never moves your tracked head or advances the music clock.

Touchscreen controls appear automatically. In **Meadow Hop**, hold **Left** or **Right** with your left thumb. Tap **Jump** or **Pause** with your right thumb. In **Blaster**, steer in any direction and tap or hold on the arena to aim. On a **City** train or car ride, move the stick sideways to look around. Let go to centre the stick.

- **Sprunki Blaster** has five waves of 6, 8, 10, 12 and 14 attackers. Move around the record arena with WASD, the left stick or **Move here**. Yellow pointers guide you to distant attackers. Choose **Auto fire** for automatic targeting or **Start wave** to aim with a tap or trigger. Space also targets the nearest attacker. Pause and choose **New run** to return to solo setup.
  - **Everything open** lends you all four weapons. Toggle portraits to choose the attackers, or **Clear all** and pick a single favourite. In co-op, all characters attack and either player can pick the shared weapon. No profile purchases are available in a room.
  - **Progression** starts with Plasma and one free friend (Fun Bot for Sprunkis). Only locked characters attack. Tap a portrait twice to spend gold and make a permanent friend. Each pack has a separate friend list. Once everyone is a friend, use Everything open to keep playing.
  - **Plasma** plays single notes, **Spread** plays a fan of three, **Rapid** plays faster half-strength notes and **Chopper** sweeps through a group at close range. Bigger enemies have more health, move more slowly and show a health bar.
  - The first group sings immediately. Watch the timer for new arrivals and transformed voices to join on the next 4.8-second loop. A character hit before its cue still gets a phrase while the round continues.
  - Pick up a blue (10 XP), green (25 XP) or purple (100 XP) orb and a gold coin from each cleared opponent. Move closer to collect early. Distant orbs fly to the nearest hero. The first level costs 100 XP, the next 150, then 225. Surplus XP rolls over.
  - Each level earns a skill point (SP) in Progression. Before picking a boost, tap a weapon twice to unlock and equip it. Spread and Rapid cost 1 SP each and Chopper costs 2. Unspent points reset each run. Weapons stay unlocked across packs and heroes on that profile.
  - At each level-up, choose one of two illustrated boosts. **Chord** adds a note or widens the sweep, **Tempo** speeds up attacks, **Jet boots** add 20% movement speed and **Heart** restores a life. Either player can pick for the team. Boosts reset on a new run.
  - Gold stays on each profile. Before a solo run or while paused, buy one extra heart per run for 10 gold. Multiplayer never spends gold.
  - Card rank is permanent across heroes and packs. Clearing Phase 1 earns 1 rank XP. An opponent has a 35% chance of returning as a faster zombie with full health. Clearing it earns 2 more rank XP and a foil. Earn faster notes at 5 rank XP, quicker movement at 15, an extra heart at 30 and a second bounce at 50. The host’s rank sets the team bonuses.
- **Meadow Hop** has four 43 m levels, Meadow, Eclipse, Crystal Caverns and Sunset Skies. Every run shuffles the full cast before any repeat. Gaps, heights, platform widths, note patterns, rest areas and patrol rhythms vary with the seed. The first patrol is audible from the starting ledge. Each enemy plays a synchronised loop that gets louder as your runner approaches and fades to silence at 11.6 m. Rescued friends follow silently. The host shares a seed so two players get the same route. Both start with ten shared lives. Jump on six roaming Phase 2 characters in each level to bring them back to Phase 1. They run after their rescuer and jump the gaps. E’s little T-rex follows her footsteps and jumps, including when you play together.
  - Use A/D or the arrow keys and Space, or the left stick and trigger. With hand tracking, hold Left or Right with one pinch and jump with the other.
  - A side hit makes the runner flinch. Each new blue flag restores one life up to ten, once per team. A fall or a hit returns you to your own last flag with your friends.
  - At the last island, your friends charge the top-hatted Mr Black. If nobody was rescued, three helpers join in. Once his mask and red markers appear, bounce on his head three times to open the portal. In the dinosaur pack, bounce on Meteor three times.
  - Both runners must reach the open portal. The friends fly through and the team carries its lives, rescues and notes forward. The fourth portal ends the 172 m run. **Play again** generates a fresh first level.

When you run out of lives in **Meadow Hop** or **Sprunki Blaster**, a heart appears with **Game over!** and your round's score. A star marks a win. Choose **Play again** to restart with the same character or **Games** to return to the picker. In a shared game, either player can make the choice for both.

### Simon Says

Choose **Other Sprunki Games → Simon Says** and pick Oren or Pinki. Spell an action and press Enter or **Go!**. **Clear** erases the current entry and retry prompt on every device.

- With a physical keyboard, start typing anywhere on the play screen. The first letter goes straight into the spelling box.
- Tablets and landscape phones have a split keyboard in the two bottom corners. Portrait phones use their normal keyboard.
- On Quest, tap keys with either index finger. Lift your finger between letters. Pinch **Move** and drag the board to a comfortable position, then let go. With controllers, you can also aim and pull the trigger, or hold the trigger on **Move** to drag. Reopening the game resets the keyboard position.

- Try **jump** for three jumps that get higher each time, or spell **jump once** or **jump twice** for an exact count. In **pop**, the performer swells up three times before bursting into coloured pieces and bouncing back together.
- Spell **poo** or **wee** for a private trip to the loo. The cubicle door closes before the flush, then the performer washes their hands. You can also spell **wash hands** or **brush teeth** on their own.
- Try **puppy**, **elephant**, **peekaboo**, **birthday**, **blow bubbles**, **football** or **hug a teddy**.
- Try **look** to scan the scene with binoculars, or **look left**, **look right**, **look up**, **look down** and **look behind**. Spell **speak** to get a “Hi! Hello!” in a toy voice. The greeting is synthesised on this device from a fixed set of sounds.
- Try **balloon then bubble** to pump up and release a balloon, then blow soap bubbles through a wand.
- Spell **die** for a cartoon tumble with X eyes and a tongue poking out. The performer grows wings and a halo, flies into the clouds and comes back.
- Spell **decorate** to put baubles and a star on a Christmas tree. Try **wrap presents** or **wrap gifts** to fold the paper and tie two bows.
- **Boo** makes the performer jump, cower and hide behind a starry blanket. **Peekaboo** still plays the hand game.
- Spell **angry**, **sad**, **happy** or **scared** for a different expression and movement. Try **scared then happy**.
- Spell **fight** to shadowbox with big red gloves, duck and celebrate. Try **pick nose** or **pick your nose** for a sneaky nose pick, a tissue and a good hand wash.
- **Punch** winds up one oversized glove for a single punch. Try **punch twice** for two. **Headbutt** or **head butt** bounces a beach ball off the performer’s forehead.
- **Butt** spins the performer round for a wiggle in starry shorts. **Tongue** makes a silly face with a three-beat “Nurr nurr nurrr!” in the toy voice. Try **wiggle your bum then stick your tongue out**.
- **Throw** tosses a striped ball from one hand to the other. **Give** offers you a present. Try **wrap presents then give me a present**.
- **Subscribe** plays a pretend video on a toy tablet. The performer taps the button and gives a thumbs-up in a shower of stars. Everything happens inside the game, with no account or real subscription.
- **Star** takes the performer for a ride on a smiling shooting star and brings them back to the stage.
- Spell **T-rex**, **T rex** or **trex** to put on a dinosaur costume. E’s little T-rex comes over, jumps at the roar and scampers away. **Dinosaur** and **dino** work too. **Roar** still plays the short solo roar.
- **Energetic** sends the performer racing around the stage three times before a dizzy tumble. Try **run around in circles** or **zoomies**.
- **Love** or **heart** makes a big red cartoon heart spring out of the performer's chest with each heartbeat. **Kiss** still blows a kiss.
- The game recognises 101 actions and their aliases. It reads up to 120 characters and plays up to eight moves in order. A new routine replaces the old one. If no word matches, the text stays in the box for another try.
- In multiplayer both characters share the stage. Each player directs their own performer. The game parses text locally and sends only the recognised move numbers to the other player. There is no free-text chat or external language service.
- Playing earns Simon’s card, then each performer’s card when they take a command. The show always uses the original trio, whatever pack is selected for the other games.

#### Simon Says Dev mode

Outside a room, choose **Settings → Dev tools** and enter the five-digit preview PIN. The server checks the code automatically. Return to the game picker and open **Dev tools → Simon Says**. Turning Dev tools off stops recording and clears the in-memory session. The public site starts with Dev tools off on each reload. This switch leaves parental controls unchanged.

Spelling **sprunkidev** in **Players → Change name** opens the same PIN check, or the gallery if already enabled. Your saved initial stays the same. The original **↑ ↑ ↓ ↓ ← → ← → B A** still works from a game selection tab. On a tablet, tap the version number to reveal the buttons. On Quest move the left stick once per arrow, returning it to centre between moves, then press B and A on the right controller.

- The gallery lists every command. Choose **Show synonyms** for all accepted wording or **Jump to…** for a group. Pick Oren or Pinki, search for an animation or synonym and use **Loop** or **Replay**. Scroll the details to see longer lists. On Quest, use the arrows to change groups and **Synonyms** to page through every phrase.
- Choose **Record misses** and press **Play** to record unanswered commands only. The switch starts off on each reload. Words that triggered an animation, including close matches, are excluded. On Quest, open **Logs & session** to switch on missed-word recording.
- For all commands, open **Session → Start recording**, then return to Simon Says via **Play**. On Quest use **Logs & session → Session**. Recording starts off. It captures only submitted local commands and their outcomes. A recording indicator in the game lets you stop at any time. The latest 200 eligible submissions stay in memory in this tab until cleared or reloaded. Stopping leaves them available to review.
- **Session → Close matches** turns on optional help for this tab until reload. The regular parser always runs first. If it finds nothing, the game checks related phrases such as *doze off* for *sleep* and unambiguous single edits or swapped letters such as *jupm* for *jump*. It skips short guesses and ties. A close match shows the action used and appears with ≈ in the recording. You can test a spelling in the gallery search without turning on help in play.
- **Misses → By word** shows counts for the latest 100 distinct recorded misses. **Failed attempts** shows the last 500 eligible misses, newest first, including repeats. Past recordings remain available after you stop or reload.
- **Clear list** asks before erasing either the session recording or both missed lists. The logs exclude common contact formats, markup and the unlock code. The missed lists store short phrases of up to five words and 48 characters, normalised to lower case. Avoid entering personal details.

Simon Says words stay on this device. The Dev tools keypad sends the PIN to this site for verification. Missed lists are shared across profiles in this browser for this site. The HTTP tablet address, HTTPS headset address and hosted site each have separate lists. If browser storage is blocked, the missed lists last until reload.

#### Using the animations in another game

[createPerformer](src/characters/actions/index.ts) adds Oren, Pinki or Simon to a Three.js group. Create the performer once, then call `sample` each frame with the clip name, seconds since the action began and the game clock in seconds.

```ts
import { createPerformer } from '../characters/actions'

const visitor = createPerformer(town, 'pinki')
visitor.anchor.position.set(2, 0, 1)

function update(now: number, startedAt: number) {
  return visitor.sample('balloon', now - startedAt, now)
}
```

`sample` returns false and restores the idle pose when the action ends. Call `stop()` to interrupt it. Pass an optional third argument to `createPerformer` for sound effects, water and voice cues. The [stage](src/arcade/simon-stage.ts) shows how to share one audio setup across performers.

The [animation catalogue](src/characters/actions/catalog.json) is the shared, machine-readable source for [clips](src/characters/actions/clips.mjs), the gallery and the [command parser](src/arcade/commands.mjs). Each record has a stable numeric `id`, canonical `name`, `group`, `duration` in seconds, short `description`, intended `purpose`, visible `action`, exact `synonyms` and optional-match phrases in `related`. Append new records at the end and set the ID to the zero-based array position to preserve existing multiplayer numbers. Use groups of up to six clips for Quest. Add poses in [actor.ts](src/characters/actions/actor.ts). Run `node scripts/simon-portraits.mjs` after changing the menu poses. Run `node scripts/arcade-portraits.mjs` to refresh the Meadow Hop and Sprunki City covers when their models change.

### Sprunki City

A new city starts with three Sprunkis, $135, a car and a train. The top bar shows the budget, the next tax payment and what the town needs. Each new arrival needs a bed, a job and somewhere to have fun near home. Try **Fun → Fountain** just to the right of the lower left house. Watch for yellow rings around the homes it will reach. That spot can attract a sixth resident and open the first land sale.

- **Click** is the default. Drag the ground to pan or drag a neighbour, E or J. Flick to toss them. Tap a vehicle to ride. Double-tap a finished house, bakery, pizzeria or office to enter. Right-click the map or tap a selected building tool again to return to Click.
- Double-click **Click** or tap its arrow for **Move** (pan only), **Grab**, **Use** (enter with one tap) or **Ride**. In VR, press the trigger twice on Click.
- Open **Zones** for homes, jobs and parks. **Fun** and **Transit** have their own menus. Open the City settings cog for Names, Info, Dinos and Reset view.
- **Homes** range from compact studios to cottages with separate kitchens, bathrooms and toilets. A nearby luxury attraction upgrades the house to a villa with a bedroom wing. Inside, walk with WASD, the arrows or the stick. Drag the scene to look up, down or around, or choose **Turn**. Try the cooker, lights, TV, taps and bathroom fixtures. Pick up individual books, pillows, toys and kitchen items, then flick to throw. Find the smiling star on the little stand to the right of the rug. Shake it to hear the rattle and scatter loose items. Listen for the clatter as they land and bounce off each other. Grab an item and follow the arrow until its glowing outline comes into view. Release when it snaps into place. Each item you tidy earns the city $1 or $2, with a 5% chance of $3 and a longer fanfare. Residents also help but only your own tidy-ups pay. Residents cook, read, dance, watch TV, sleep and help tidy up. Tap the front door or choose **Leave house** to return to town.
- **Help wanted** at the back of the bakery brings you to the decorating counter. Pick a cupcake or biscuit. Drag a round, heart, star or flower cutter onto the treat and release, or tap the cutter and then the treat. The biscuit keeps the icing inside the outline and any toppings whose centres land inside. The curved arrow undoes the cut and brings back the scraps.
- Pick one of 12 icing pots and a piping width, then drag across the treat. Each stroke builds on the last. Choose a topping and tap to place it. In VR, look down at the counter and use the controller trigger to select, pipe or move a cutter. The curved arrow undoes a gesture, the bin clears the current shape and the X returns to the shop. The green arrow sends the treat jumping to the baker for a taste.
- **The bakery** starts with three house flavours. Each cupcake or biscuit you send goes on the gold plate, moving older designs along. Your profile remembers your last three treats on this device, including the biscuit shapes, icing and toppings. Tap the register to ring it and watch a worker close the drawer. Visiting customers spend $2 each, which goes into the city budget.
- **Pick up a treat** for $2. Drag down towards yourself or pull your VR controller closer to eat. Release over a worker to share. Flick it across the room or leave it on a counter. You can grab it again for free. Leave it on the floor and a worker will put it in the bin. Hover over the star handle to see how to shake it.
- **Pizzeria**. In a new town, look just left of the lower-left house. In existing towns, zone three consecutive empty plots with **Jobs** in the same row to get a pizzeria. Existing bakeries and offices keep their original roles.
- Tap **Help wanted** in the pizzeria. Choose a sauce, cheese and toppings. Tap or drag to place them, then tap the oven arrow. After the worker bakes the pizza, choose 4, 8, 16 or 32, pick up the wheel and move it onto the pizza. The cutter divides the toppings too. Tap the green arrow to serve it on the table. Tap a slice to eat it or drag it to a worker to share.
- **Jobs** plots with a loaf on the roof are bakeries. Staff use the till, bake, weigh ingredients and restock shelves. The blue office with a pencil on its roof has designers who type, sketch, print and draw. Try the equipment and tidy scattered objects just as you would at home. Portraits feature the household or staff assigned to that address. Décor takes its colours from their cards. Look for personal belongings on the play mat, including Oren’s stereo, Raddy’s trophy and Clukr’s wind-up robot. An unoccupied building has a visiting helper.
- Scroll to tilt, scroll sideways or hold Shift while scrolling to turn, and use Ctrl with the wheel to zoom. Swipe two fingers sideways to rotate around the centre or vertically to tilt. A two-finger tap turns 45°. Pinch to zoom and twist to rotate. Hold both Quest grip buttons and move or twist the controllers together. Open the camera button on the right for pan, turn, tilt and zoom buttons. Choose **Reset view** in City settings or tap the zoom number to face the original district at 1×.
- **Info** cycles through Hover, Off and On. Houses show a person for each assigned bed and a bed for each vacancy. Shops and attractions show how many places are taken. **Names** labels residents. **Dinos** mixes Sprunkis and dinosaurs in the same 19 resident slots. Turn it off to use your selected card pack again.
- **Homes** cost $12 for two beds. **Jobs** builds a $16 bakery, pizzeria or office with three jobs. The plot decides which one. Drag across empty plots to zone several at once. Sprunkis in hard hats turn the coloured foundations into timber frames and then finished buildings. Only completed buildings count.
- **Fun** shows five attractions. The basic park is under **Zones**. The duck pond has swimming ducks, the carousel has little dinosaurs, and the observatory turns its telescope. Every attraction except the basic park gives nearby homes a third bed. Use **Erase** to clear a tile. Removing the last qualifying attraction in range also removes the upgrade.

| Attraction | Cost | Places | Range in tiles |
| --- | ---: | ---: | ---: |
| Park | $10 | 5 | 4 |
| Duck pond | $28 | 4 | 3 |
| Fountain | $54 | 5 | 4 |
| Carousel | $72 | 7 | 5 |
| Big wheel | $95 | 9 | 5 |
| Observatory | $135 | 12 | 6 |

- **Fun → Goals** has six one-time prizes worth $530 in total. Tap an unfinished goal for a clue or a yellow goal to collect its prize. Try building a duck pond next to the lower left house for the $20 Duck club prize. Completed buildings count toward goals. Each profile remembers which prizes you have collected.
- E and J visit town with E’s little T-rex. Residents run, chat, jump and show their moods between trips to work, parks and home. Pick up a resident to see their favourite workplace, activity and friend. Each character has fixed tastes and a daily routine. Their mood comes from the home, job and leisure places they can use now. They visit friends and react to the jobs and leisure activities available nearby.
- **Taxes** arrive every eight seconds. Each worker with a home pays $2, plus $1 for a local leisure spot and $1 for an upgraded home. If all income stops and you cannot afford the missing house or shop, the city gets a small grant to rebuild.
- **Land** highlights the next 13 × 11 district. Choose **Buy land** at six residents for $100 and again at twelve for $240. Further sales unlock at 14 through 19 residents. Eight purchases complete a 3 × 3 map with 1,287 plots. Build roads and tracks across the boundaries.
- Use **Click** or **Grab** to pick up a neighbour and drop them on a house with a free bed to move them in. Drop them on an empty car or engine to drive for 12 seconds, or onto a free carriage to ride as a passenger. Release gently elsewhere to put them down or flick to throw. On Quest, hold the trigger or pinch, then let go.
- **Transit** has roads, rails, stations, cars and trains. Build an $18 station beside a track served by a train. Watch neighbours queue, board and hop off at another stop. New towns start with two stations. Drag to lay a route and put a vehicle on a matching tile. A train pulls two coaches as it travels. Tap a vehicle in **Click** or choose **Ride** to pick a car or train. Turn your head in VR, drag on the screen or use the left and right arrow keys to look around. **Leave ride** takes you back to building.

Each profile saves edits, home choices, view preferences, money, land, construction progress and the tax timer. The town also saves every five seconds during play. Older towns keep the centre district and receive a full district for each previous land purchase. Slot 1 imports the original local storage town and keeps that copy up to date.

## Quest 3

### Wi-Fi

Open the HTTPS URL printed by `npm run quest` directly in Quest Browser and choose **Enter VR**. The tablet page also links to the HTTPS address when you press **Enter VR** over ordinary Wi-Fi HTTP. Start the Quest server first. The tablet server is optional.

[Meta’s local WebXR guide](https://developers.meta.com/vr/documentation/web/webxr-first-steps/) describes local certificates and USB forwarding. The Quest and live editing commands use OpenSSL to create a self-signed certificate for both the Mac’s private IP address and `local.sprunkivr.org`. A warning is expected. Check the exact address and the printed SHA-256 fingerprint where available. Only proceed for your own verified development server. The key stays out of the repository and build. The certificate expires after two days. Restart the server to generate a new one. If the headset blocks it, use USB or a trusted HTTPS host.

Once in VR, point at an icon, hold the trigger or pinch, aim at a stage spot and release. A quick tap adds or removes a performer. A little dot marks your aim. The game renders solid gloves with blue and orange cuffs. Hand tracking follows the joints, and controllers animate the pointing finger with the trigger. Use the headset’s session controls to leave VR.

### View controls

The initial elevated view adapts to your headset height. The left stick moves across and towards or away from the stage. The right stick orbits the stage and changes height. Click the left stick to recenter without resetting the music. On the Mac use WASD, the left and right arrows, Q/E for height and R to recenter.

### Mac emulator

Use one of the simulator links above with the development server and choose **Enter VR**. Move and drag the mouse to operate the right hand or trigger. Switch input modes with the top button. Use **Exit VR** or Escape to leave. The simulator uses [Meta IWER](https://github.com/meta-quest/immersive-web-emulation-runtime) and is excluded from production builds. It checks interaction logic and appearance. Fit, hand tracking, audio and frame rate still need a physical headset check.

### USB alternative

[Meta’s debugging guide](https://developers.meta.com/vr/documentation/web/browser-remote-debugging/) describes USB forwarding to the headset’s own localhost. Install [Android SDK Platform Tools](https://developer.android.com/tools/releases/platform-tools), enable developer mode, connect the headset with a USB data cable and approve USB debugging on the headset.

1. Start `npm run dev` on the Mac.
2. In another terminal, run `adb devices` and verify only the intended headset is connected and authorised.
3. Run `adb reverse tcp:5173 tcp:5173`.
4. Open [localhost on the headset](http://localhost:5173/) in Quest Browser and choose **Enter VR**.
5. When finished run `adb reverse --remove tcp:5173`.

## Reusing the cast

The [character guide](docs/characters/README.md) links to 23 profiles with personalities, relationships, source links and ideas for future games. [The catalogue](src/characters/catalog.mjs) supplies stable IDs, names, musical parts, relationships and file lookups. Import it directly in Node tests and build scripts. Games can import the same data and the model factories from [src/characters/index.ts](src/characters/index.ts).

```ts
import { createSprunki, createHero, createCompanion, createFigure, iconURL, soundURL } from './characters'

const singer = createSprunki('pinki', 1)
const hero = createHero('E')
const rex = createCompanion()
scene.add(singer.root, hero.root, rex.root, createFigure('oren'))
// Each frame, pass time in seconds, then vocal energy or signed walking stride.
singer.animate(seconds, energy, inVR)
hero.animate(seconds, stride, focused, talking, worried)
rex.animate(seconds, stride)
```

Use a fresh rig for each animated actor. `createFigure` returns a lightweight, fixed pose that shares geometry across copies. Change its transform freely and treat the materials as shared. Use `iconURL('oren', 'a')` for a ready tile and `soundURL('oren', 0, true)` for the first night take. The other tile states are `b` for held and `c` for in use. Mr Black requires phase 2 for both model and sound.

The [shared gestures](src/characters/actions/gestures.ts) drive waving, clapping, dancing and cheering in Simon Says, the meadow and the city. For a crowd, attach `crowdGestures(body, color, id)` to a fresh figure or a dedicated group. Pass the move name and progress from 0 to 1 to the returned function. Call it with no arguments to reset. Each figure keeps its own hands. Wide characters have extra clearance. Face-specific props such as the tongue still need a matching mouth on the model.

## Credits and licences

SprunkiVR is an independent fan game based on **Sprunki** by [NyankoBfLol](https://nyankobflol.itch.io/). We adapted the characters for 3D, animated them to the original sounds and built new games around them.

- SprunkiVR source code is free software under the [GNU GPL version 2 or later](LICENSE.txt).
- Our contributions to the 3D art and animation are available under [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Original Sprunki assets and third-party components retain their own terms. See [credits, sources and licence scope](CREDITS.md) before reusing them.

Choose **Credits & licences** on the game picker for the creator credit and licence notices.

## Assets and timing

The 19 Phase 1 performers in `src/characters/catalog.mjs` use the supplied **Sprunki** project by NyankoBfLol. The original project credits @craftyvision and @IncrediFedor1825 for additional modding resources. The icon and sound files retain their source artwork and audio. The 3D models, interaction code and meadow are part of SprunkiVR.

`public/band` includes three icon states and two phrases per performer, 57 SVGs and 38 WAVs in total. Names use the zero-based roster index. The `available` file signals that the bank is installed. Without that file the game falls back to three built-in synth parts. To refresh the files from an extraction, set `SCRATCH_DIR` to the directory containing `project.json` and run `node scripts/import-band.mjs`. The default is `../extracted`.

`public/phase2` includes Mr Black’s three icon states, three costume slots per performer and 40 audio files. The costume SVGs are visual references. Mr. Fun Computer also uses the screen area of his idle SVG on the 3D monitor when waiting in Phase 2. The stage, Blaster and Meadow Hop use articulated 3D models built in `src/characters/phase.ts`. They move to the beat and each voice’s recorded accents. The darker scenery in `src/nightscape.ts` replaces the stage, meadow and walking path, leaving the drop positions intact. Vanilla Phase 2 uses 16-beat phrases at 140 BPM, about 6.86 seconds per phrase. The import script refreshes both banks.

## Runtime and browser permissions

[The runtime](src/runtime.ts) owns the Three.js renderer and one animation loop. [Tracking](src/tracking.ts) handles WebXR rays, hands, controllers and lost poses for every mode. Music stays on the Web Audio clock. Decoded loops are cached for up to ten performers, giving priority to anyone playing or waiting to join. The art and rigs remain local to the page.

`npm run test:render` counts WebGL submissions and triangles over ten stereo frames in the Quest 3 emulator. Compare the same stage line-up with the same build settings. This measures work submitted to the renderer. Check frame pacing, comfort and hand tracking on a physical Quest as well.

The animated eyes in Phase 1 use one curved surface per eye. Each pupil and lid is drawn on that surface so the colours stay together when the viewer moves. In Phase 2 the pupil, white and rim meet along shared edges. `npm run test:motion` checks both eye positions and six moving poses for every performer. It compares a 24-bit depth buffer with a 16-bit stress test to catch stripes caused by nearly overlapping surfaces. For a physical check, put Oren, Gray and Simon in the middle, let them sing and look slowly across the row. Repeat with Phase 2 enabled and Mr Black on a pad.

Phase 2 uses steady lighting and a stationary VR backdrop. `npm run test:night` checks that the backdrop stays still, compares the middle of all 20 animated faces with the scenery visible and hidden from two eye positions, and checks that J and E return to their usual expressions. To save a preview, set `ARCADE_PREVIEW` to an existing output directory.

### Static hosting and Vercel

Deploy the repository root with the Vite preset, `npm run build` and output directory `dist`. The checkout includes all the icons and sounds, which are accessible to site visitors. Open the site's HTTPS address directly in Quest Browser for VR. Uploading `dist` alone supports solo games only.

The hosted game requires a relay. Before deploying multiplayer, enable Fluid compute and connect a Redis service supporting TCP, transactions and Pub/Sub, such as [Redis Cloud on Vercel](https://vercel.com/marketplace/redis). Configure the server-only `REDIS_URL` for the deployment, preferably a TLS connection (`rediss://`). Keep credentials out of source, browser settings and `VITE_*` variables. Use separate databases for previews and production. Redeploy after changing the environment. Without the store, hosted multiplayer is unavailable and solo games still run.

[Room approval](api/room.js) checks the request origin, operation, allowed fields and 16,000-byte payload limit before contacting the invitation store. It issues two private, role-specific relay tickets. [The relay](api/relay.js) uses same-origin secure WebSockets and Redis Pub/Sub so two Vercel instances can relay a game. Players connect to the service and do not exchange network addresses. The hosting provider sees connections and the relay processes game data. Redis stores expiring invitations and ticket records. Live game packets are published without saving a game history. Tickets expire after two hours. [Vercel WebSockets](https://vercel.com/docs/functions/websockets) have a function time limit and incur compute and transfer usage. Redis usage can also cost money. Check the service limits before opening the game to a wider audience.

For home play, open the Mac server by private IPv4 address or its local hostname on trusted Wi-Fi. The [Vite plugin](server/local.mjs) shares temporary invitation files between local servers for the same Mac user. Local and hosted codes are separate. Loopback, private IPv4 and `local.sprunkivr.org` on ports 4173, 4443 or 5173 use a direct WebRTC data channel, which can disclose network addresses to the other player. The Vercel sites always require the relay even on home Wi-Fi.

The host runs the shared simulation. The game has no voice, video or text chat. One letter is a label anyone can choose. Confirm who is joining before you accept. Both browsers and the hosted relay check the [game protocol](src/social/protocol.mjs). They drop malformed data and close the connection after three invalid packets in ten seconds, or immediately for excessive traffic or oversized messages.

The local preview servers and Vercel use the headers in [vercel.json](vercel.json). The [content security policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) restricts scripts, audio and connections to the same origin and disallows framing. The permissions policy permits [WebXR tracking](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/xr-spatial-tracking) and fullscreen on the same origin and disables camera, microphone and geolocation APIs. The Vite development server uses its own hot reload connection.

Phase 1 alternates two 16-beat phrases at 200 BPM. The game joins each pair into a 9.6-second buffer. Web Audio schedules each voice at the correct phrase offset and drives the display and movement. The 3D poses interpret the supplied costumes. Oren, Gray, Simon and the computer use timed sequences. Other rigs animate features such as the cymbal, bucket, flowers and visor from the recorded accents and beat.

## Verify

Run the following from the project directory with Google Chrome installed.

```sh
npm test
npm run build
npm run test:browser
npm run test:browser -- --standalone
npm run test:arcade
npm run test:round-end
npm run test:simon
npm run test:hosts
npm run test:settings
npm run test:audio
npm run test:city
npm run test:bakery
npm run test:pizza
npm run test:multiplayer
npm run test:render
npm run test:night
npm run test:motion
npm run test:dino
npm run test:packs
npm run test:rescue
```

`npm run test:city` also compares draw calls for the nine-district starter layout with the same layout after paving every spare plot. It checks that repeated road shapes share GPU submissions. This test measures a single camera view and leaves headset frame timing to a device check. To regenerate just the City cover from the shared models, run `node scripts/arcade-portraits.mjs --city-only`.

For a local relay check, run `npm run test:relay` after building, with Chrome, Docker and the `redis:7` image available. It starts a disposable localhost database and runs two browser clients against separate preview servers with WebRTC disabled.

The multiplayer test opens two isolated Chrome sessions and verifies cookie reloads and profile switching, rejection and approval, handoffs in both directions, both arcade games, cancelling a maths check and recovering the solo mix. A second session pairs a simulated Quest controller with an on-screen player. With both Wi-Fi servers running, run `SPRUNKI_TEST_LAN="$(ipconfig getifaddr en0)" npm run test:multiplayer` to use the Quest and tablet addresses on the Mac. This mode accepts the temporary certificate for the local test. Check the physical devices separately.

`npm run test:touch` checks movement with a second finger, cancellation, rotation and city rides. The browser tests use Playwright, the latest build and a separate local preview. They check the assets, clock, drag and drop, silent visitors, full screen, shuffle, mute and emulated trigger and pinch input. The arcade tests cover the maths prompt, Mr Black, all 20 voices, both heroes, game switching, city edits and first-person rides, including Quest controller interactions. Three.js can log a resize warning while leaving simulated VR. To check tablet touch, rotation and the Quest link with the Wi-Fi server running, use the following on the Mac.

```sh
node tests/tablet.mjs "http://$(ipconfig getifaddr en0):4173/"
```
