# Playing SprunkiVR

The launcher supports mouse, keyboard, touch and WebXR. The standalone itch.io builds run in single-player mode and store progress separately for each game.

## Players and local saves

Open **Players** between the two game tabs. Pick one of three slots, then choose **Change name**, one letter from A to Z and **Save name**. The alphabet works with touch, mouse, pinch and trigger. A physical keyboard works too.

Each slot remembers its chosen letter, solo stage and meadow placements, mute setting, selected packs, cards, foils, Blaster XP, best Blaster score, furthest Hop distance and town. A returning visitor starts at a fresh position on the meadow. Phase 2 and multiplayer permissions apply to all three profiles in this browser on this host. Meadow Hop can resume at a saved solo checkpoint.

Older profiles upgrade automatically. Vanilla, Dinosaur Jam, Meadow Hop, Blaster and City each have a separate cookie per player. The card album and selected packs stay with the player across games. Bakery stores designs separately for each player. Simon Says starts a fresh round each time.

Return using the same browser and full address, including the port. Large City maps and Bakery designs live in local storage at that address. If a map is unavailable, City blocks autosaving over it. There is no account or cloud sync.

The launcher sets first-party cookies for up to a year. Browsers send them with ordinary requests to the host. The invitation request omits cookies. With cookies blocked, profiles may be temporary. City can also recover the first slot from local storage. Clearing site data removes local saves.

## Play together

1. Open the top-right **Settings → Multiplayer** on each device where it is off. Solve the sum, turn on **Multiplayer**, then choose **Close**. Open the same hosted site on both devices. For [local testing](development.md#start-a-development-server), use the servers on one computer over trusted Wi-Fi. A Quest can use the HTTPS address and a tablet can use the HTTP address. For browsers that require HTTPS for multiplayer, use the Quest address on both.
2. Open **Players** on both devices. One player chooses **Create Server**. Share the eight-letter code privately with the other player. The game has no public server list. An unused code lasts up to five minutes.
3. The other player chooses **Join Server**, enters the code and presses **Request to join**. The host has 90 seconds to choose **Accept** or **Reject** while the code is valid. Check with your friend before accepting. An initial is just a label and anyone with the code can request to join. Accepting uses up the code. Rejecting lets another request come in.
4. The host picks **Choose game**. For Blaster, Hop and Rail the host chooses E or J. For Simon Says the host picks Oren or Pinki. The other player gets the remaining character. Each player must pass their own maths check to enable scary content. Either player can back out.
5. Choose **Games** to bring both players back to the menu. Open the middle tab showing your initials and choose **Leave server** to return to solo play. A reload ends the session. A brief relay interruption returns both players to the lobby on reconnection. If the connection is lost entirely, create a new code.

In **Vanilla** and **Dinosaur Jam** both players can move different characters at the same time, take a character from the other player's hand, drop and throw visitors, shuffle or clear the stage. The room starts from the host's mix. Each device plays the music locally, so there can be a slight timing difference. Leaving restores each player's solo mix.

In **Sprunki Blaster** both players can move and fire independently through the same waves. In **Meadow Hop** each camera follows its own runner and both runners must reach the unlocked portal. Stomping a Sprunki makes it follow the runner who landed on it. Both games share lives, score, pause and restart. Team records count towards each local profile. **Sprunki City** stays solo.

## Headphones and speakers

Use the speaker button to mute or unmute. To change devices, open **Settings → Audio output** on the game menu before entering VR. Tap **Choose device** if your browser offers it, or select an available output from the list. **Test sound** plays a short chime and respects Mute. The selection applies to all games in the tab until you reload or choose **System default**. The game never saves or shares device names or IDs.

Use HTTPS or localhost for the [browser’s output picker](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/selectAudioOutput). Desktop Firefox supports it. The game keeps microphone access blocked, so Chrome may only show **System default**. On Mac, choose your headphones in [System Settings → Sound → Output](https://support.apple.com/en-gb/guide/mac-help/mchlp2256/mac).

## Vanilla Phase 1

Choose **Regular Sprunki Games** and **Vanilla Phase 1**. The yellow grid button opens the picker again. In VR, use **Shuffle**, **Games**, **Clear** and **Mute** beside the timer. Returning to the game preserves your mix. Use `?game=vanilla` to skip the picker.

- Tap **Names** to show or hide the labels under the tiles in Vanilla and Dinosaur Jam. In VR, point at a character to see its name on the timer. This setting starts on and is saved per profile.
- Drag a coloured icon onto a plus sign, or tap the icon or its name. A grey tile means the performer is on stage or visiting the meadow. Tap the performer to return it.
- The first voice begins as soon as its sound is ready. A later voice waits for the next 4.8-second phrase. Watch the 16 ticks and countdown above the stage. A clock on the grey tile and a pulsing ring mark a queued voice. Remove a queued performer to cancel.
- Drag between occupied spots to swap. Drop a fresh icon on an occupied spot to replace it. A full stage holds seven voices. Shuffle selects up to seven, the curved arrow clears the row and the speaker toggles mute. Muting preserves timing. Emptying the stage resets the clock.
- Drop an icon or stage performer on the grass behind the stage to let them roam silently. A yellow circle previews the drop. Drag them back to a stage pad to play or tap them to return them to the tray. Shuffle leaves the meadow alone. Clear brings all icons home.
- Visitors chat with J and E and occasionally with each other. Drop **Oren and Simon** onto the grass together. The best friends meet near the front, jump for a high five and make a gold star appear between them. Oren and Pinki sometimes share a kiss. Other Sprunkis wave, clap, dance or cheer during chats. Dragging either participant interrupts the meeting.
- Drag J, E or the little T-rex along the far bank. Lift and flick to toss, or pause before letting go for a gentle landing. A throw can bounce off an edge or nudge another walker. Sprunkis can also slide and bounce when dropped onto the meadow. The dinosaur follows E. Their behaviour runs locally, stays silent and never occupies a music slot.
- On a tablet, try landscape and tap the four corners for full screen. Tap again to exit. Browsers without page full screen get a compact layout and may retain their toolbars.

## Dinosaur Jam

Choose **Regular Sprunki Games → Dinosaur Jam**. The nineteen dinosaurs have their own 3D models, calls, instruments and stage and meadow placements. Drop them on the seven pads or let them wander with E and J. Point at a tile or performer for its name and a spotting clue. On Quest, look at the timer. Use the [printable A4 sheet](dinosaur-jam.pdf) to tick off all 19. The [spotting guide](dinosaur-reference.md) has museum links and pairs to compare. To play with zombie dinosaurs, enable **Phase 2 gore** in Parental Controls, then drag **Meteor** onto a **+**. The sun sets, the dinosaurs shamble to a lower tune and the meadow fills with fossils. Watch for broken teeth, stitched skin and ribs poking through. Drag Meteor into the meadow to bring back daylight. Tapping Meteor back to its tray or clearing the mix keeps the current phase. Shuffle never adds Meteor.

Tap the green sound button or the sound selector beside Shuffle in VR to cycle through **Calls**, **Music** and **Blend**. Calls are imagined sounds made with synthesis, including roars, chirps, trills and low trumpeting. Music uses original percussion, bass and pentatonic melodies. The big green Tyrannosaurus growls in key between stomps. Look for the smaller orange Velociraptor with swept feathers on shaker. Blend plays both. The switch keeps the same beat and queued starts. The profile remembers your choice and your solo dinosaur lineup. In a room the lineup is shared and each player can choose their own sound.

The cast and musical parts are in [dinosaurs.mjs](../src/characters/dinosaurs.mjs). The audio renders on demand in a worker.

## OC Deluxe

Choose **Regular Sprunki Games → OC Deluxe** on the website. Pick up to seven of the 44 performers for the stage. You can also drag performers into the meadow. If a grown-up allows **Phase 2 gore**, place **Black?** on a pad to start Phase 2. Move Black? into the meadow to return to daylight.

## My cards and resource packs

Open **Other Sprunki Games → Cards & packs → Game packs**. Pick **Meadow Hop**, **Blaster** or **City**, then turn packs on or off. Each game starts with all available packs on. Keep at least one on. **Next cast** rotates the 19 regular slots for the selected game. Choose **Done**, then **Back** to play.

- Each player keeps their own selections. Older profiles keep an explicit selection as the starting point for each game. The album’s **All games** shortcut replaces all selections with just the displayed pack.
- City uses the selected packs in daylight, including in its shops. Changing residents keeps your town and upgrades.
- Meadow Hop and Blaster require Phase 2. Co-op uses the host’s Sprunkis, Dinosaurs or both, in a fixed order. Both devices need Phase 2 enabled.
- **Next cast** lets you meet all 44 regular OC Deluxe performers across different rounds. They earn Blaster XP and friendships. The printed card collection still covers the original two packs. OC Deluxe is available in solo play on the website. Co-op and the itch.io ZIPs use the original two packs.

- Put a performer on a music pad, meet a new resident in City or hit an opponent in Blaster to earn their numbered card.
- Rescue a zombie in Meadow Hop or clear one in Blaster to earn a foil. Playing Mr Black or Meteor earns their special foil. The two special cards and the **See Phase 2** button only appear with Phase 2 allowed.
- [Print all 40 cards](sprunkivr-cards.pdf) on five landscape A4 sheets. Cut them out or tick the boxes as you play. Each Sprunki card pairs a [community story](characters/README.md) with a Wikipedia fact about its sound. The dinosaur cards use [museum references](dinosaur-reference.md). In the PDF, tap a card for its source. Meteor is fictional.

[Pack data](../src/characters/packs.mjs) keeps the card text, sources and saved slots together. [The model factory](../src/characters/resources.ts) supplies animated performers and lightweight crowd figures. Keep existing slots in order so saves still match. After changing the rigs, run `node scripts/dino-portraits.mjs` with Chrome installed to regenerate both packs’ day and night WebP sheets and the Dinosaur Jam cover.

## Parental Controls

**Phase 2 gore** starts off. One switch covers all packs. **Multiplayer** also starts off. Open the top-right **Settings** cog to review the switches. Each change applies immediately to all three players in this browser and stays in a cookie for up to one year. If only some packs previously had permission, a grown-up needs to enable the shared switch. Turning off multiplayer disconnects an active session. Anyone who can solve the addition can change these settings.

**Settings → Clear all game cookies** asks for confirmation before deleting all three profiles, saved progress, local towns, bakery designs, missed words and permissions on this site. It also signs out of the preview when used there. To keep your progress, turn the individual switches off instead.

1. Open **Games → Regular Sprunki Games → Parental Controls**. Solve the addition using the keypad, number keys or a Quest controller or pinch. Enter both digits. **Back** cancels. Switch on **Phase 2 gore** and choose **Close** to allow scary images and sounds.
2. Choose **Vanilla Phase 1**. The stage is still in Phase 1. Drag the new **Mr Black** tile to a **+** to change the music and timer and transform the whole meadow. J and E look worried as they walk along a stone path beneath three watching eyes. Returning to Phase 1 restores their smiles. You can still drop performers there to roam silently. Shuffle never puts him on stage.
3. Drag **Mr Black** from the stage or tray into the meadow to return to Phase 1. He roams silently while the other performers keep their places. Drag him back onto a pad to start Phase 2 again. Returning him to the tray, clearing the stage and shuffling all keep the current phase. To hide his tile as well, turn off **Phase 2 gore** in **Parental Controls**.

Sprunki Blaster and Meadow Hop show **Phase 2 required** when the switch is off. Choose a locked game to see the warning and the sum. Turn on **Phase 2 gore**, then choose **Close**. The switch also controls the music stages and album previews. The prompt helps avoid accidental play. It does not restrict access to public asset URLs.

## Other Sprunki Games

Use the yellow grid or **Games** in VR to switch games. Pick E or J for Blaster and Meadow Hop. On Quest, point at the buttons and use the trigger or pinch.

Notes in Blaster start with one bounce off the rim. Meadow Hop has momentum, a small window to jump after a ledge, and springy landings. Buildings settle into place and vehicles lean into turns. The cab view stays level. [The motion code](../src/physics.mjs) runs locally with short steps for gravity and impacts. It never moves your tracked head or advances the music clock.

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
- **Meadow Hop** takes you through Meadow, Eclipse, Fossil Falls, Crystal Caverns, Sunset Skies, Neon Circuit and Robot Works. Each world has two 43 m acts. A fresh run shuffles the cast, terrain, high paths, notes and patrols. Performers start singing within 4.7 m and reach full volume when you’re beside them.
  - Use A/D or the arrow keys and Space, or the left stick and trigger. With hand tracking, hold Left or Right with one pinch and jump with the other.
  - Look for walkers, jumpers, sprinters and floating performers. Land on their heads to rescue them. Rescued friends stay silent as they follow you and jump the gaps. E’s little T-rex follows her too.
  - On the quiet island, pick up the red magnet and nearby notes will fly towards you. Follow the high path above the magnet for a blue shield. It saves one life on a hit or fall. The team shares both power-ups for the rest of the act.
  - Both **Meadow** acts have ground beneath every jump. Run up the hills and jump over the crates. If you land in a hollow, follow the arrow back up to the left, then try the crossing again. You keep your hearts.
  - Platforms have solid sides and undersides. To reach the high route, jump beside the first shelf from the red magnet and steer onto it after clearing the edge. In **Eclipse**, the moon bridges shrink just before they vanish. Cross them while they’re bright or jump the gap.
  - In **Fossil Falls**, run over dinosaur skeletons and jump from a blue geyser to clear the tall banks and reach the high bones. In Act 2 the river turns to lava. In **Crystal Caverns**, tap Jump again near the top of a jump to reach higher ledges. In **Sunset Skies**, tap Jump in midair to glide across wider gaps.
  - With Dinosaurs on, both **Fossil Falls** acts feature dinosaur patrols and Triceratops guards the first portal. With OC Deluxe on, **Sunset Skies** features OC patrols and an OC guardian. If you switch off the matching pack, the acts use your other choices.
  - In **Neon Circuit**, jump from the edge and press Jump again near the top while moving right. The dash carries you through the glowing arrows. In **Robot Works**, jump from the orange pistons to reach the next factory roof.
  - Each blue flag restores two hearts, up to a maximum of ten. The team gets this bonus once per flag. A fall or side hit returns you to your own last flag. Solo progress saves at flags, an unlocked portal, Friends Meadow and the start of the next act. Return with the same profile and choose **Continue** to keep the route, lives, rescues, notes and power-ups. **New run** clears the checkpoint and keeps your best distance. A room starts fresh and leaves the solo save alone.
  - Wait for your little friends to shatter the shield at the portal. Three helpers fly in if you arrived alone. In Act 1, bounce twice to free the trapped Phase 2 performer. They return to Phase 1 and follow you.
  - Mr Black guards every Act 2 portal. He changes his moves in each world. Bounce on him three times to drive him away. He never joins the party. There are 91 friends to rescue across the fourteen acts.
  - After each Act 2 you arrive through the left portal in **Friends Meadow**. All the little friends rescued so far meet up to chat, spin and jump together. Stay as long as you like. Release Right, then walk through the right portal to start the next world with your lives, rescues and notes. Both runners must reach it in co-op. After Robot Works, that portal finishes the 602 m run.

When you run out of lives in **Meadow Hop** or **Sprunki Blaster**, a heart appears with **Game over!** and your round's score. A star marks a win. Choose **Play again** to restart with the same character or **Games** to return to the picker. In a shared game, either player can make the choice for both.

## Simon Says

Choose **Other Sprunki Games → Simon Says** and pick Oren or Pinki. Spell an action and press Enter or **Go!**. **Clear** erases the current entry and retry prompt on every device.

- With a physical keyboard, start typing anywhere on the play screen. The first letter goes straight into the spelling box.
- On phones and tablets, type with the two thumb pads in the bottom corners. They stay visible in portrait and landscape. Use **Space** between words, **⌫** to delete a letter and **Go!** to play the command.
- On Quest, look down and tap keys with either index finger. Lift between letters. Pinch **Move** or the spelling field and drag the board to a comfortable position. With controllers, aim at the keyboard and hold either grip to move it. Use the trigger to type or drag **Move**. Reopening the game resets the keyboard position.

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
- All 50 [Clever Little Brains action verbs](https://cleverlittlebrains.com/50-essential-action-verbs-for-children/) have their own moves. Try **draw then catch**, **ask then answer**, **open then close** or **cry then grow**. **Hop** lands on a lily pad. **Hop twice** repeats it twice.
- Try **look**, **see** and **watch** in turn for binoculars, a butterfly and a bouncing ball. **Watch a video** still uses the tablet. **Hug** cuddles a cloud and **hug a teddy** brings out the bear.
- The game recognises 133 actions and their aliases. It reads up to 120 characters and plays up to eight moves in order. A new routine replaces the old one. If no word matches, the text stays in the box for another try.
- In multiplayer both characters share the stage. Each player directs their own performer. The game parses text locally and sends only the recognised move numbers to the other player. There is no free-text chat or external language service.
- Playing earns Simon’s card, then each performer’s card when they take a command. The show always uses the original trio, whatever pack is selected for the other games.

### Simon Says Cheat tools

Outside a room, open **Settings → Cheat tools**. If the tools are locked, the server checks the five-digit code. Return to the game picker and open **Cheat tools → Simon Says**. Turning Cheat tools off stops recording and clears the in-memory session. The public site starts with Cheat tools off on each reload. This switch leaves parental controls unchanged.

Spelling **sprunkidev** in **Players → Change name** opens the same PIN check, or the gallery if already enabled. Your saved initial stays the same. The original **↑ ↑ ↓ ↓ ← → ← → B A** still works from a game selection tab. On a tablet, tap the version number to reveal the buttons. On Quest move the left stick once per arrow, returning it to centre between moves, then press B and A on the right controller.

- The gallery lists every command. Choose **Show synonyms** for all accepted wording or **Jump to…** for a group. Pick Oren or Pinki, search for a group, animation or synonym and use **Loop** or **Replay**. Scroll the details to see longer lists. On Quest, use the arrows to browse up to six actions at a time. Larger groups have numbered pages. Choose **Synonyms** to see every phrase.
- Choose **Record misses** and press **Play** to record unanswered commands only. The switch starts off on each reload. Words that triggered an animation, including close matches, are excluded. On Quest, open **Logs & session** to switch on missed-word recording.
- For all commands, open **Session → Start recording**, then return to Simon Says via **Play**. On Quest use **Logs & session → Session**. Recording starts off. It captures only submitted local commands and their outcomes. A recording indicator in the game lets you stop at any time. The latest 200 eligible submissions stay in memory in this tab until cleared or reloaded. Stopping leaves them available to review.
- **Session → Close matches** turns on optional help for this tab until reload. The regular parser always runs first. If it finds nothing, the game checks related phrases such as *doze off* for *sleep* and unambiguous single edits or swapped letters such as *jupm* for *jump*. It skips short guesses and ties. A close match shows the action used and appears with ≈ in the recording. You can test a spelling in the gallery search without turning on help in play.
- **Misses → By word** shows counts for the latest 100 distinct recorded misses. **Failed attempts** shows the last 500 eligible misses, newest first, including repeats. Past recordings remain available after you stop or reload.
- **Clear list** asks before erasing either the session recording or both missed lists. The logs exclude common contact formats, markup and the unlock code. The missed lists store short phrases of up to five words and 48 characters, normalised to lower case. Avoid entering personal details.

Simon Says words stay on this device. The Cheat tools keypad sends the PIN to this site for verification. Missed lists are shared across profiles in this browser for this site. The HTTP tablet address, HTTPS headset address and hosted site each have separate lists. If browser storage is blocked, the missed lists last until reload.

## Sprunki Rail

Choose **Play as J** or **Play as E**. Use an exterior camera to see your own avatar.

**Two players.** [Join a room](#play-together) and have the host pick **Other Sprunki Games → Sprunki Rail**. The guest gets the other character. Find each other by the letter above your heads, or check the coach number under the hand icon. Use the hand to wave. You each control your own camera and can sit opposite one another.

For a normal departure, both players need to be aboard before closing the doors. Either player can take the empty cab. Leave it to swap drivers, or switch on **Auto** to ride together. When the cab is occupied, the driver controls Auto, the lights and the route. Step off together at Central to use the lift or stairs. Both players change lines together.

Choose **Free Play** or **Career** above the character buttons, then pick J or E. Free Play keeps your existing trains and money. Career has a separate save for each player.

**Career.** Start at Sprunki Central on the Valley Line with £0 and the Valley Local. Your first coach has a cab, four fare-paying seats and two gold seats for players. Open the doors, board, wait for boarding to finish, then close the doors and drive. You can also ride with Auto. Tap a passenger to see their destination. Some stay on for several stops.

Open the doors at the next station. When passengers get off, you earn £5 per stop they travelled. Each paying stop can earn an extra £10 for obeying speed limits, £10 for an accurate manual stop, £5 for smooth braking and £15 for a full train. Reopening the doors pays nothing extra. When you leave the game, your progress is saved and your next visit starts a new service at Central.

Choose **Map & depot → Train depot** to browse all nine trains. You can save straight for any train. Buying Echo (£700) or Lantern (£850) opens the Underground, Metro (£1,000) opens City Metro and Monorail (£1,250) opens Skyrail. Choose a locked line in **Stations** to see the matching trains. Selecting another train starts a fresh service. You stay in the depot to inspect it. Tap **Drive train** to enter the cab or × to return to the platform.

Choose **Map & depot → Workshop** or press T. Each train keeps its own upgrades. Prices are fixed for that train and level. For example, the first extra carriage costs £100 for the Valley Local and £130 for Echo. Select a part to see the price, then choose **Buy**. Add carriages for four more fare seats each. There is room for three vehicles including the engine. Steam and Wooden start with a separate locomotive and one passenger carriage. Extra weight slows acceleration and braking. Upgrade the motor, brakes and top speed to improve performance. **Luxury** previews new seating and lighting. Higher ratings attract more passengers. Once you own **Livery** or **Horn**, you can change colours or pitches for free on that train.

The room shows who is **Host** and who is **Guest**. In Rail, both players see the host’s wallet. Fares and bonuses go into it even when the guest drives. The host chooses the train and passenger packs and can spend money in the depot. In Career, only the host earns money and passenger credit or buys upgrades. Guests can take the controls, ride and inspect **Host’s workshop**. In Free Play, open **Host’s depot** to preview trains and colours and see what the host has unlocked. Leave the room and start Rail again to return to your own money and unlocks. Cheat tools are for solo play. The train keeps moving while either player looks at a menu in a room.

Start on the platform at Sprunki Central. Select the yellow door button or the red doors. Walk through the open doorway or tap the gap to step aboard. Do the same to step off. The yellow switch inside the doorway and the cab’s **Doors** switch close the train after boarding. The yellow line, platform ends, seats, windows and cab partition limit walking. When you step out through the doors, the train waits for you. All available coaches open onto the platform at every station. Walk down the aisle through the gangways even when the train is moving. Follow the signs to the cab in coach 01, the lounge in 02 and the lookout in 03.

**Departures.** Tap the blue board beside the front or rear door, or choose **Map & depot → Departures**. The railway clock starts at 08:00:00 each time you play. Platform 1 is yours. You decide when to leave. Platform 2 serves the other direction, with a 12-second stop for passengers to get off and board. Trains run every 60 seconds on the Valley Line, 42 on the Underground, 46 on City Metro and 50 on Skyrail. You can watch them from Orbit. The timetable keeps running while you read it.

**Passing trains.** Watch for Freight on the Valley Line, Night Mail on the Underground, City Express on City Metro and Sky Express on Skyrail. These services pass Platform 2 without stopping. At Central on the Valley Line, look for the warning at 08:00:36 and the freight train at 08:00:42. If you are waiting for a ride, you board the next stopping train automatically.

**Platform friends.** Look between the coach doors for pairs of visitors chatting, dancing and waving at passing trains. Tap one to greet the pair. These visitors stay on the platform and do not count towards your fares.

**Ride a scheduled train.** From a station platform, open **Departures → Ride · Platform 2**. Watch from Platform 2. You board when the doors open for boarding. Choose **Cancel ride** to return to the board. You start in a window seat. Use the camera icon or C to change views. Tap the aisle, press B or move to get up. Walk through the gangway to coach 02. Tap a gold cushion or press Space to sit. Both players can walk independently and each seat holds one player. Tap a passenger to see their destination. Select **Next stop** or tap the yellow switch inside the doors to request a stop. The doors must open before you get off. At a station choose **Get off** or stay aboard for the return journey.

**Your train.** Your service pauses while you ride. Choose **Route map → My platform** to go back. Getting off elsewhere sends your train to meet you on Auto. You earn no fares on Platform 2. In multiplayer, both players must be on the platform. The host chooses when to board and get off. Each player can change their own view.

**Connections.** Tap a passenger to see their stop. Free Play passengers get off at the next stop. Career passengers can ride several stops. Look for a through passenger at each interchange. The board shows their connecting service and final stop. Tap **Change** above a yellow terminal, walk into the striped entrance, or choose the connection beside **Ride**. Follow the coloured floor arrows between stations such as Museum and Music Square or Valley Park and Sky Gardens. The overhead board shows the next departure. Walk through the sliding doors, or choose **Follow arrows** for a guided walk. Move to take over, or choose **Back** to return. In multiplayer the host leads the crossing. Career requires a train for the connecting line. At the start of a game, watch the first Valley arrival at 08:00:06. One passenger changes at Central for the 08:00:25 Underground service to Museum. Follow them using **Stations** in Free Play. Passengers on other trains earn you no fares.

**Travel to a station.** Open **Map & depot** and tap a stop on the diagram, even while moving. To change lines, open **Stations** on the map or use a yellow station terminal. In a room you travel together. The host or the current driver can take both of you off a moving train.

When you leave by map, a driver takes over on Auto. Jump ahead on the same line to watch the train arrive. It will open the doors and wait. For a shortcut, choose **Map & depot → Back aboard** to return to the train in motion. In Free Play, switching lines lets the old service run to its next stop. In Career, the host can switch lines with an owned train. Unattended trains earn no money. All four lines share the same wallet and purchases.

**City Metro.** Ride the purple line from Sprunki Central through the tunnel to Music Square. Continue past Rainbow Towers, over the water to Harbour Bridge and on to the big wheel at Star Park. The train runs back to Central. Try the free Metro on this line. To use it on other lines, buy it in the depot.

**Skyrail.** At Sprunki Central, tap the blue Skyrail sign above the yellow terminal by coach 01 or use the blue lift across the platform. From anywhere else, choose **Map & depot → Stations → Skyrail**. The Monorail takes you through Neon Square and Sky Gardens, across the bridge to Crystal Lake and up to Cloud Tower. Look down through the glass floor in coach 02. You can drive the Monorail for free on Skyrail. Buy it in the depot to use it on other lines. Tap a line name on the lift doors to go straight to that platform at Central.

**Change trains at Sprunki Central.** Step off and follow the copper signs through the gates behind you. Step onto the stairs, tap the overhead sign or press U to follow the stairs automatically. **Turn back** takes you back to the platform. For a step-free transfer, select the lift doors in the hall or choose **Lift** on the line map. Use the green Valley Line signs to come back.

**Station shops.** Look for the striped awnings at Sprunki Central on all four lines, at Valley Park and at each line’s far end. Walk up and tap **Help wanted** or use **Map & depot → Station shops** from the platform. Decorate and serve cakes at Star Bakery or bake, slice and serve a pizza at Platform Pizza. Close the counter to return to the platform and watch a customer collect the order. Shifts leave your Rail balance and City stock alone. Solo journeys pause while you play. In a shared world the trains keep running.

**Drive in City.** In solo play, open **Map & depot → Drive in City** on a Central platform to visit the railway saved in your current City profile. Use **Points** to pick a fork, **Train** to switch between engines and **Back to Rail** to return. If you haven’t built a city yet, you can try the starter town. Two adjoining track tiles are enough for a loan train. The visit leaves your saved city unchanged.

**Underground.** Echo is ready to use free of charge. Board coach 03 and walk forward to drive from coach 01, or turn on Auto from any coach. The Cavern Line runs through Museum, Old Town and Deep End to Crystal Caverns and back. Watch for the fossil, houses, fish and crystals in the station walls.

**Valley Line.** Open **Map & depot** or tap the map inside the train to see the next stop in gold. The train calls at Sprunki Central, Valley Park, either Pine Hollow or Millbrook, Highbridge and Starfish Bay, then heads back. On the approach to the branch stop, choose **Pine Hollow** for the tunnel or **Millbrook** for the village. Watch the arrow beside the track turn as the rails move. Both branch signals stay red until the chosen route turns green. The points lock as you reach the fork. You can choose while riding on Auto too. In solo play the map pauses the journey until you close it.

- Choose a gold seat to sit. Steam and Wooden have an engine room in 01, so use 02 or 03 for passenger seats. Echo and Metro carry passengers behind the cab too. Walk close to hear each passenger’s part of the music. Tap a passenger to wave.
- Tap the robot above the horn on the dashboard to hand over to a driver. You can also use the red **Auto** button on the cab door. Watch for the cap in the puff of smoke. The driver handles departures, speed limits, stops and boarding. Tap the yellow switch beside the cab door to close or open it. Tap the driver to take over.
- Select **Drive** on the cab door to take over. After boarding, close the doors, then drag the gold lever or tap a row. It stays where you leave it. One, two or three up arrows set increasing speeds. The white dash lets you coast. One down arrow brakes gently and two brake hard. The route buttons appear at the bottom 150 metres before a fork. Tap **← Tunnel** or **Village →**, or choose a named stop. The selected route lights up until you reach the fork. Open the map to choose earlier. Slow down near the platform and choose **Auto Dock** if you stop a little early or late.
- Watch the three lights on the cab dial. Red means stop. Green means you can go. When you pass the amber signal, slow down for the 25 mph limit and the next platform. The red signal beyond the platform stays red until boarding finishes and you close the doors.
- Watch the cab dial for the speed limit, next stop and braking reminders. The lever moves as Auto drives. The door icon shows closed doors in red, moving doors in amber and open doors in green. Tap the bulb below it to switch the headlamps. Steam and Wooden have a whistle instead of a horn. Try the Orbit camera to see the driving wheels and rods moving together.
- Open the purple camera while seated or driving to select a view. Tap the scenery to return to your seat or cab. Drag the scenery to look around. Dragging right turns your view left, just like inside a City shop. Tap the aisle to get up. To leave the cab, tap the exit arrow beside the map or the windscreen. When driving, use the tablet in Window, Chase, Orbit, Aerial, Trackside and Platform views. It has the same lever, horn or whistle, doors, lights and Auto switch as the dashboard.
- On a keyboard use WASD or arrows to walk, Q/E to turn, F to use what you face and Space for the suggested action. Use G for the cab door, R for Auto, C for camera, B to stand or step off through open doors, X for doors, H for horn, L for the map, V for the fork, T for the depot, M for settings and W/S to move the lever one step at a time. Press N to coast.
- On touchscreens, hold the fixed stick at the bottom left to walk. Swipe elsewhere to look around while you move. Swipe right to turn right. Small corners mark nearby objects in view. Tap an object directly to use it. On a standard controller use the left stick to walk or nudge it once per lever step, right stick to look, A to select, B to go back and the shoulder buttons to browse actions. In VR use the left stick, right stick snap turns and point and select with the controller.
- Earn fares and bonuses for keeping to speed limits and stopping accurately. Choose **Map & depot → Train depot**. Choose All, Trains, Underground, Metro or Monorail. Browse with the arrows and pick a colour. Compare top speed, time to reach 25 mph and stopping distance from 25 mph. Steam needs more room to stop than Echo. Drag to turn the model. Locked trains and paints show separate prices. The padlock shows the combined price. Tap it or **Buy & use** to spend that amount from your Rail wallet. If you need more money the price flashes and a short chime plays. In Free Play, owned colours work on every train. After purchase, drag to inspect your train and tap **Drive train** to enter the cab. From Skyrail, choose **Drive on Valley Line** for a surface train. Use × to leave the depot.
- The cog opens lights, comfort and FPS settings, plus zoom in Orbit view. Turn **Announcements** off to silence the musical calls. Each stop has its own invented syllables. The boards and arrival messages show the written names. Listen for footsteps, the other train’s motor and different sounds at outdoor and underground stations. With Cheat tools unlocked, open the lightning bolt to see planned features, add £1,000 or unlock all trains and colours. **Reset everything** asks for confirmation and clears only this player’s Rail progress.

## Sprunki City

A new city starts with three Sprunkis, $135, a car and a train. The top bar shows the budget, the next tax payment and what the town needs. Each new arrival needs a bed, a job and somewhere to have fun near home. Try **Fun → Fountain** just to the right of the lower left house. Watch for yellow rings around the homes it will reach. That spot can attract a sixth resident and open the first land sale.

- **Click** is the default. Drag the ground to pan or drag a neighbour, E or J. Flick to toss them. Tap a car to ride. Hold a train to drive it. Hold a finished house, bakery, pizzeria or office until the circle fills to go inside. Release early or drag away to cancel. Right-click the map or tap a selected building tool again to return to Click.
- Double-click **Click** or tap its arrow for **Move** (pan only), **Grab**, **Use** (enter with one tap) or **Ride**. In VR, press A, X or the trigger twice on Click.
- **Quest** — Hold A (right) or X (left), the trigger or a hand pinch to pick up. A faint outline shows what you’re pointing at. Supported controllers give a short pulse when you aim at a new target. In rooms, objects fly to your hand. Point at the matching outline and release to tidy up.
- The left stick pans the map or walks in the direction you’re looking. Move the right stick sideways to rotate the map or turn 30° inside. Push it forward or back to zoom the map. Return to centre before changing direction or turning again.
- Open **Zones** for homes, jobs and parks. **Fun** and **Transit** have their own menus. Open the City settings cog for Names, Info and Reset view.
- **Homes** range from compact studios to cottages with separate kitchens, bathrooms and toilets. A nearby luxury attraction can add a bedroom wing.
- Inside, walk with WASD, the arrows or the stick. Drag the scene to look up, down or around, or choose **Turn**. Try the cooker, lights, TV, taps and bathroom fixtures. Pick up individual books, pillows, toys and kitchen items, then flick to throw. Find the smiling star on the little stand to the right of the rug. Shake it to scatter loose items. Grab an item and follow the arrow until its glowing outline comes into view. Release when it snaps into place. Each item you tidy earns the city $1 or $2, with a 5% chance of $3 and a longer fanfare. Residents also help but only your own tidy-ups pay. Residents cook, read, dance, watch TV, sleep and help tidy up. Tap the front door or choose **Leave house** to return to town.
- **Help wanted** at the back of the bakery brings you to the decorating counter. Pick a cupcake or biscuit. Drag a round, heart, star or flower cutter onto the treat and release, or tap the cutter and then the treat. The biscuit keeps the icing inside the outline and any toppings whose centres land inside. The curved arrow undoes the cut and brings back the scraps.
- Pick one of 12 icing pots and a piping width, then drag across the treat. Each stroke builds on the last. Choose a topping and tap to place it. In VR, look down at the counter and use the controller trigger to select, pipe or move a cutter. The curved arrow undoes a gesture, the bin clears the current shape and the X returns to the shop. The green arrow sends the treat jumping to the baker for a taste.
- **The bakery** starts with three house flavours. The gold plate displays the last three cupcakes or biscuits you sent, including their shapes, icing and toppings. Your profile remembers them on this device. Tap the register to ring it and watch a worker close the drawer. Visiting customers spend $2 each, which goes into the city budget.
- **Pick up a treat** for $2. Drag down on screen to eat. In VR, bring your hand near your mouth while holding the cupcake. The bite starts automatically. Release over a worker to share. Flick it across the room or leave it on a counter. You can grab it again for free. Leave it on the floor and a worker will put it in the bin. Hover over the star handle to see how to shake it.
- **Pizzeria**. In a new town, look just left of the lower-left house. To get one in an existing town, zone three consecutive empty plots in the same row with **Jobs**. Existing bakeries and offices keep their roles.
- Tap **Help wanted** in the pizzeria. Choose a sauce and cheese, then tap or drag toppings onto the dough. Tap the oven arrow. Once the worker bakes your pizza, choose 4, 8, 16 or 32 slices. Pick up the wheel and roll it onto the pizza. Tap the green arrow to serve it. Tap a slice to eat it or drag one to a worker to share.
- **Jobs** plots with a loaf on the roof are bakeries. Staff use the till, bake, weigh ingredients and restock shelves. The blue office with a pencil on its roof has designers who type, sketch, print and draw. Try the equipment and tidy scattered objects just as you would at home. Portraits feature the household or staff assigned to that address. Décor takes its colours from their cards. Look for personal belongings on the play mat, including Oren’s stereo, Raddy’s trophy and Clukr’s wind-up robot. An unoccupied building has a visiting helper.
- Scroll to tilt, scroll sideways or hold Shift while scrolling to turn, and use Ctrl with the wheel to zoom. Swipe two fingers sideways to rotate around the centre or vertically to tilt. A two-finger tap turns 45°. Pinch around the spot you want to zoom into or twist to rotate. Lift your fingers before changing gestures. On Quest, hold either grip and drag the table. Hold both grips and spread your hands to zoom in, bring them together to zoom out, twist to turn, or lift and lower them together to tilt. Release the grips before changing gestures. Open the camera button on the right for pan, turn, tilt and zoom buttons. Choose **Reset view** in City settings or tap the zoom number to face the original district at 1×.
- **Info** cycles through Hover, Off and On. Houses show a person for each assigned bed and a bed for each vacancy. Shops and attractions show how many places are taken. **Names** labels residents. Choose the packs for the 19 residents under **Cards & packs → Game packs → City**.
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
- E and J visit town with E’s little T-rex. Residents run, chat, jump and show their moods between trips to work, parks and home. Pick up a resident to see their favourite workplace, activity and friend. Residents visit friends, follow daily routines and react to the homes, jobs and attractions available in town.
- **Taxes** arrive every eight seconds. Each worker with a home pays $2, plus $1 for a local leisure spot and $1 for an upgraded home. If all income stops and you cannot afford the missing house or shop, the city gets a small grant to rebuild.
- **Land** highlights the next 13 × 11 district. Choose **Buy land** at six residents for $100 and again at twelve for $240. Further sales unlock at 14 through 19 residents. Eight purchases complete a 3 × 3 map with 1,287 plots. Build roads and tracks across the boundaries.
- Use **Click** or **Grab** to pick up a neighbour and drop them on a house with a free bed to move them in. Drop them on an empty car or engine to drive for 12 seconds, or onto a free carriage to ride as a passenger. Release gently elsewhere to put them down or flick to throw. On Quest, hold A, X, the trigger or a pinch, then let go.
- Drag E or J onto a free engine or carriage. Their initial appears above the roof. Drag the letter to lift them out, or use **Grab** on their part of the train. Otherwise they get off at the next station and explore that district.
- **Transit** has roads, rails, stations, cars and trains. New towns start with two stations. Build an $18 station beside a track served by a train. Watch neighbours queue, board and hop off at another stop. Drag to lay a route and put a vehicle on a matching tile. A train pulls two coaches as it travels. Choose **Ride** to pick a car or train on the map. Turn your head in VR, drag on the screen or use the left and right arrow keys to look around. **Leave ride** takes you back to building.

### Drive a train

1. Choose **Transit → Ride train**, then tap the engine or any carriage of the train you want. Tap **Ride train** again to cancel. With **Click**, hold the engine or a carriage until the circle fills. Keep your finger or pointer still as the train moves away. Release early or drag to cancel. A new town has a bridge on the right and a tunnel at the far side. Try **Chase** to fly behind the train, then **Side** to watch the wheels and **Cab** to drive again.
2. Choose **Controls → Trains** to change this train for free. Try Steam, Electric, Wooden, Bricks, Monorail, Tube, Old Tube or Metro. The design stays with that train when you reload. Choose **Drive** to return.
3. Use **Stop**, **Forward**, **Reverse** and **Horn**. Choose **Points** to request left, straight or right at the next fork. If that exit is missing, the train prefers straight ahead. **Auto** cancels the request.
4. **Controls → Doors** stops the train and opens the doors. Close them and choose a direction to set off. Stations handle their own doors while neighbours get on and off. **Lights** toggles the headlamps. **Leave ride** hands driving back to the town.

To build a line, drag **Transit → Rail** across empty land. Under **Rail works**, lay a **Bridge** ($9), **Tunnel** ($8) or monorail **Beam** ($7). Replacing existing rail costs $4 less. Drag **Rail** back over a special section to flatten it for free. Use at least three tiles for a raised span. All trains can use all track pieces. Tunnels are covered sections on the same grid. To make a junction, connect a branch to the side of a line. Choose **Transit → Train**, pick a design and tap a free rail to spend $24.

On Quest, start with **Slow** and **Comfort** enabled. Comfort shades the edges during turns. Outside views follow the train while keeping a steady compass direction. **Controls → FPS** shows the game frame count per second and the headset session rate when available. The game requests 90 Hz on supported sessions during train rides. Check the counter on a busy line as well as in the starter town.

Each profile saves edits, home choices, view preferences, money, land, construction progress and the tax timer. The town also saves every five seconds during play. Older towns keep the centre district and receive a full district for each previous land purchase. Slot 1 imports the original local storage town and keeps that copy up to date.
