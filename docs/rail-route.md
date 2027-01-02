# Rail route exchange

Draft 0.1 carries one active train journey in a track graph. Try the [sample](example.rail.json) using [Open route](playing.md#sprunki-rail). The [JSON Schema](rail-route.schema.json) describes the file. The [reader](../src/arcade/rail-route.mjs) checks references, geometry and journey continuity. Run `node --test tests/rail-route.test.mjs` for agreement checks and `node tests/rail-import.mjs` after building for the Chrome file chooser test.

## Writing a file

1. Set `format` to `rail-route` and `version` to the string `0.1`. Give the route a display name and a stable integer scenery seed.
2. Assign each node a unique ID. Its `at` is east, north, up in local metres. Choose any common origin. An optional `station` is a display name.
3. Give each track a unique ID and two node references, `from` and `to`. A shared node connects rails. A crossing in space alone does not. Measure length along the straight 3D segment. Split at changes of slope, direction or structure. A bridge or tunnel spans its entire segment.
4. Describe each side facing from the start of the track to its end. Recognised hints are `meadow`, `plain`, `woodland`, `cropland`, `city`, `hill`, `mountain`, `river` `open water` and `beach`. An unfamiliar hint gives ordinary countryside. These hints stay on the same side of the world on a return trip.
5. List track IDs in travel order under `journey.tracks`. Each track ends where the next begins. The train starts on the zero-based `index` at `fraction` of that track's length, measured from its start. Supply a moving flag, engine label, traction class and trailing car count. Viewers choose their own vehicles, physics and scenery.

In the example, the train starts 120 m from Meadow. The bridge begins 40 m ahead and is about 113 m long. The climb follows the bridge, with woods to the left. Pine Hill is 10 m above Meadow. Returning from Pine Hill takes the same path in reverse.

## Route builder

The [builder](../src/arcade/rail-atlas.mjs) adds an optional `atlas` catalogue. Each entry in `atlas.lines` contains a name, a train style and an ordered list of track IDs. The zero-based `atlas.active` selects the line copied to the ordinary `name` and `journey` fields. The catalogue allows up to 24 lines. Each must be continuous. The editor validates all lines after changing shared track. Readers that ignore the catalogue can still use the active journey.

The [standard network](../src/arcade/rail-standard.rail.json) supplies the editor, Career and Free Play. The shipped catalogue uses `service` for the stable line ID, `limit` in mph and `legMetres` for scheduled station spacing. Millbrook uses `variantOf` to share the Valley service. [Service loading](../src/arcade/rail-mainline.mjs) preserves the station indices used by saved games. Long Distance projects the graph onto the moving scenery, sampling curves and gradients every 60 track units with level approaches. The other six lines retain their own terrain and alignment. Editing a copy or opening a file leaves the scheduled network and progress intact.

Opening a single journey in the editor creates a one-line catalogue. Editing starts the train at the beginning and selects a Rail model and consist. Use **Open route** outside the editor to keep an exported train's starting position. First Spike exports a journey. Its company save and simulation are separate, and its exporter does not import these edited networks.

The optional `atlas.rivers` contains up to 16 waterways. Each holds 1–32 east/north pairs in metres on the shared map. A single point marks a river under construction. Channels are independent of track and require explicit bridge placement.

The optional `atlas.mode` stores Creative or Budget. Cost is £3 per metre of ground track, £8 for bridges or £12 for tunnels plus £20 per metre of elevation change, rounded up per section. Each station costs £750. Shared track and stations count once. Budget caps the network at £40,000. The builder keeps a temporary draft for the current player. Download JSON for a durable copy.

## Viewer limits

Sprunki Rail reads at most 1 MiB and 2,048 items per list. Each section must measure 30–2,000 m, with a rise or fall of at most 12% of its length. Split reversals into separate journeys. The file supplies data only. The viewer ignores extra fields and never loads an asset specified by a route.

Single-journey imports default to steam or electric with one or two coaches. The catalogue also supports the five-coach Flying Sprunkiman, city trains, monorail and coastal stock. A moving train starts under automatic control at 10 m/s. The track and wheels follow the same rounded corners. Distance, grades and the train's starting point use the original segment lengths. The scenery repeats from the same seed and position. A fixed window travels with the train. Platforms appear at both ends and every named stop. Auto pauses at intermediate stops. Players can change views, walk through the train, check tickets, take over driving and reverse. A passenger keeps their ticket stamp through a mid-run reversal. Returning from a terminus starts a new set of tickets. The doors operate, but players stay aboard. A run does not alter Career, City or the builder. It does not include timetables, other trains, branching decisions, ferry crossings or live synchronisation.

## Builder adapters

The experimental [First Spike](https://github.com/keiserjb/first-spike) exporter uses the selected train's current path or its next departure. One tile is 100 m horizontally, with the map row inverted. A height step is 1 m. This preserves ordinary percentage grades while compressing strategic map distances. Bridge heights follow their endpoints. The two neighbouring squares suggest scenery. A route contains station and train labels, so review those before sharing. The full company save stays in First Spike.

For direct handoff, set the [First Spike fork](https://github.com/jamieaa64/first-spike-sprunki-fork) build variable `VITE_RAIL_VIEWER` to the exact Rail origin. Set `VITE_RAIL_BUILDER` on the corresponding Rail preview branch to a comma-separated list of trusted builder origins. Use HTTPS origins without paths or trailing slashes. Loopback HTTP origins work for local development. Rebuild each affected site after changes. Leave these variables unset to use file exchange alone.

For local testing, keep `VITE_RAIL_BUILDER` set when starting the Rail dev or preview server as well as when building. Open Rail on `127.0.0.1` or `localhost` so the popup can stay connected to First Spike.

Choose a train with a route and select **Ride in Sprunki Rail**. The builder opens `/#rail-route` and retries a `rail-route-hello` greeting for up to three minutes so the player can enter the preview PIN. Each end checks both the window and the origin. After receiving `rail-route-ready`, the builder sends one `rail-route` message with a JSON string in `text`. The route stays out of the URL. If the popup is blocked or sign-in takes too long, choose **Export route** and open the file in Rail.

A future City writer can follow a chosen surface train through connected track cells, preserve bridge and tunnel markers, and derive scenery from neighbouring plots. Do that in a read-only adapter. Keep the existing City excursion and its save format separate.

## Why a small draft

[OSRD RailJSON](https://osrd.fr/en/docs/reference/apis/) describes railway infrastructure. [railML](https://www.railml.org/en/about-railml) uses XML for railway data exchange. [OpenTTD saves](https://github.com/OpenTTD/OpenTTD/blob/master/docs/savegame_format.md) encode simulation data in versioned chunks. [GeoJSON](https://datatracker.ietf.org/doc/html/rfc7946#section-4) assumes geographic coordinates. This experiment needs arbitrary game coordinates, a train position and scenery hints in a single small JSON file. It makes no compatibility claim with those formats. Agree the scale and vocabulary with a second writer before stabilising the format.
