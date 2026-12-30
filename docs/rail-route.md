# Rail route exchange

Draft 0.1 carries a single surface train run. Try the [sample](example.rail.json) using [Open route](playing.md#sprunki-rail). The [JSON Schema](rail-route.schema.json) describes the file. The [reader](../src/arcade/rail-route.mjs) checks references, geometry and journey continuity. Run `node --test tests/rail-route.test.mjs` for agreement checks and `node tests/rail-import.mjs` after building for the Chrome file chooser test.

## Writing a file

1. Set `format` to `rail-route` and `version` to the string `0.1`. Give the route a display name and a stable integer scenery seed.
2. Assign each node a unique ID. Its `at` is east, north, up in local metres. Choose any common origin. An optional `station` is a display name.
3. Give each track a unique ID and two node references, `from` and `to`. A shared node connects rails. A crossing in space alone does not. Measure length along the straight 3D segment. Split at changes of slope, direction or structure. A bridge or tunnel spans its entire segment.
4. Describe each side facing from the start of the track to its end. Recognised hints are `meadow`, `plain`, `woodland`, `cropland`, `city`, `hill`, `mountain`, `river` and `open water`. An unfamiliar hint gives ordinary countryside. These hints stay on the same side of the world on a return trip.
5. List track IDs in travel order under `journey.tracks`. Each track ends where the next begins. The train starts on the zero-based `index` at `fraction` of that track's length, measured from its start. Supply a moving flag, engine label, traction class and trailing car count. Viewers choose their own vehicles, physics and scenery.

In the example, the train starts 120 m from Meadow. The bridge begins 40 m ahead and is about 113 m long. The climb follows the bridge, with woods to the left. Pine Hill is 10 m above Meadow. Returning from Pine Hill takes the same path in reverse.

## Viewer limits

Sprunki Rail reads at most 1 MiB and 2,048 items per list. Each section must measure 30–2,000 m, with a rise or fall of at most 12% of its length. Split reversals into separate journeys. The file supplies data only. The viewer ignores extra fields and never loads an asset specified by a route.

The train uses a steam or electric model with one or two coaches. A moving train starts under automatic control at 10 m/s. The track and wheels follow the same rounded corners. Distance, grades and the train's starting point use the original segment lengths. The scenery repeats from the same seed and position. A fixed window travels with the train. Only the two ends get platforms. Players can change views, walk through the train, check tickets, take over driving and reverse. A passenger keeps their ticket stamp through a mid-run reversal. Returning from a terminus starts a new set of tickets. The doors operate, but players stay aboard. A run does not alter Career, City or the builder. It does not include timetables, other trains, branching decisions, ferry crossings or live synchronisation.

## Builder adapters

The experimental [First Spike](https://github.com/keiserjb/first-spike) exporter uses the selected train's current path or its next departure. One tile is 100 m horizontally, with the map row inverted. A height step is 1 m. This preserves ordinary percentage grades while compressing strategic map distances. Bridge heights follow their endpoints. The two neighbouring squares suggest scenery. A route contains station and train labels, so review those before sharing. The full company save stays in First Spike.

For direct handoff, set the [First Spike fork](https://github.com/jamieaa64/first-spike-sprunki-fork) build variable `VITE_RAIL_VIEWER` to the exact Rail origin. Set `VITE_RAIL_BUILDER` on the corresponding Rail preview branch to a comma-separated list of trusted builder origins. Use HTTPS origins without paths or trailing slashes. Loopback HTTP origins work for local development. Rebuild each affected site after changes. Leave these variables unset to use file exchange alone.

For local testing, keep `VITE_RAIL_BUILDER` set when starting the Rail dev or preview server as well as when building. Open Rail on `127.0.0.1` or `localhost` so the popup can stay connected to First Spike.

Choose a train with a route and select **Ride in Sprunki Rail**. The builder opens `/#rail-route` and retries a `rail-route-hello` greeting for up to three minutes so the player can enter the preview PIN. Each end checks both the window and the origin. After receiving `rail-route-ready`, the builder sends one `rail-route` message with a JSON string in `text`. The route stays out of the URL. If the popup is blocked or sign-in takes too long, choose **Export route** and open the file in Rail.

A future City writer can follow a chosen surface train through connected track cells, preserve bridge and tunnel markers, and derive scenery from neighbouring plots. Do that in a read-only adapter. Keep the existing City excursion and its save format separate.

## Why a small draft

[OSRD RailJSON](https://osrd.fr/en/docs/reference/apis/) describes railway infrastructure. [railML](https://www.railml.org/en/about-railml) uses XML for railway data exchange. [OpenTTD saves](https://github.com/OpenTTD/OpenTTD/blob/master/docs/savegame_format.md) encode simulation data in versioned chunks. [GeoJSON](https://datatracker.ietf.org/doc/html/rfc7946#section-4) assumes geographic coordinates. This experiment needs arbitrary game coordinates, a train position and scenery hints in a single small JSON file. It makes no compatibility claim with those formats. Agree the scale and vocabulary with a second writer before stabilising the format.
