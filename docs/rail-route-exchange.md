# Driving a railway built in another game

**Proposal for Sprunki Rail.** A player lays track in a separate, locally running PHP railway management game. They choose **Explore route**, pick a train and find themselves on the platform at a station they built. At the junction they recognise the choice they made on the map. One track follows the river across a bridge. The other climbs through woodland. Closing the viewer takes them back to the builder. Driving the route has no effect on its clock, cash or trains.

The goal is an open JSON format that any game can write or read. The first proof should work with a file, a simple map viewer and Sprunki Rail. This page records the original design sketch. See the [implemented format](rail-route.md) for the current schema, route builder and First Spike adapter.

## What travels between games

| Owner | Responsibility |
| --- | --- |
| Railway builder | Choose the part of the network to share, convert its map scale and export a snapshot. Keep the simulation, accounts and saved game private. |
| Route file | Describe where tracks run, how they connect, where trains stop and which landscape features matter. Use stable IDs and ordinary numbers and text. |
| Each viewer | Choose its own vehicles, passengers, art, camera, sound, controls and physics. A flat map and a WebXR cab should agree on what a driver encounters. |

Keep **track** separate from **journey**. Track is a graph of places connected by sections of rail. A journey picks a starting place and direction through that graph. A future timetable could describe many journeys over the same track without copying it. The first version needs only a starting position and the freedom to choose a branch.

## A small route to agree on first

Imagine building **Brook Junction**. Export it and close the builder. A second program should be able to draw the fork, find both destinations and place the bridge using this file alone.

```json
{
  "format": "rail-route",
  "version": "0.1",
  "name": "Brook Junction",
  "seed": 73,
  "nodes": [
    { "id": "a", "at": [0, 0, 0], "station": "Meadow" },
    { "id": "j", "at": [0, 400, 0] },
    { "id": "b", "at": [-300, 800, 0], "station": "Riverbank" },
    { "id": "c", "at": [300, 800, 10], "station": "Pine Hill" }
  ],
  "tracks": [
    { "id": "approach", "from": "a", "to": "j", "limitKmh": 60 },
    { "id": "river", "from": "j", "to": "b", "limitKmh": 40,
      "landscape": "riverside",
      "features": [{ "kind": "bridge", "startM": 150, "endM": 230 }] },
    { "id": "hill", "from": "j", "to": "c", "limitKmh": 50,
      "landscape": "woodland" }
  ],
  "start": { "node": "a", "track": "approach" }
}
```

- **Position.** Coordinates are local metres in east, north, up order. The origin is arbitrary. A tile game converts tile centres and heights once at export. No real location is needed.
- **Connectivity.** Each track runs between two node IDs. Only shared nodes connect tracks. Two lines crossing on a map can pass above and below each other. Tracks allow travel in either direction. The start points away from the named node along the named track.
- **Distance.** Join the endpoints through any optional intermediate `via` coordinates in order. Measure offsets in metres along this 3D polyline, starting at the node named by `from`. Keep those distances authoritative if a viewer rounds bends for display. Speed limits apply to the whole section. Split a track at a limit change.
- **Stops.** A station name marks a stopping point. Viewers supply platforms and stopping guides. For the first drive, offer the connected exits ahead at a fork and allow reversal at a terminus.
- **Scenery.** A bridge occupies a fixed interval on a track. Woodland describes the surroundings. Record exact positions for landmarks a player expects to recognise. Let each viewer choose the individual trees.

**Agreement test.** From Meadow, the junction is 400 m ahead. Going left reaches Riverbank after another 500 m, with an 80 m bridge starting 150 m past the fork. Coming back from Riverbank, the same bridge starts 270 m into the return leg. Going right instead reaches Pine Hill 10 m higher. Both viewers should report these facts even if one draws a line and the other renders a valley.

## How Sprunki Rail could build the world

1. **Read and check the file before creating a scene.** Validate its structure, then resolve references and check geometry. Reject missing endpoints, zero-length sections, an impossible start and features beyond the track. Report the offending ID and reason. Bound file size, counts and coordinate ranges before allocating models. Treat labels as plain text. A route cannot run scripts, fetch assets or refer to local files.
2. **Build a temporary railway.** Compute distances, gradients, outgoing tracks and reachable stations. Use the existing [City excursion](../src/arcade/rail-excursion.mjs) as a precedent for visiting a world without writing to its save. Keep imported drives in a separate Free Play session with no Career payouts, unlocks or changes to City.
3. **Place track and fixed features first.** Reserve clearance for trains, platforms, tunnels and bridges. Use the same route distances for the cab, junction arrows, speed display, doors and stop guide. The [built-in lines](../src/arcade/valley.mjs) use regular station spacing. An importer must support unequal lengths and more than one fork without inventing extra stops.
4. **Generate surroundings in sections.** Choose terrain, buildings, trees and ambient sound from the metadata. For example, place water and banks below the river bridge and thin the trees near the hill platform. Derive decoration from the route seed, track ID and section number so travelling back or loading in a different order keeps the same view within a viewer version. Different viewers may use different art.
5. **Prepare the view ahead.** Reuse [terrain detail levels](../src/arcade/rail-terrain.ts), prepare both exits before a choice and release distant scenery once the last carriage clears it. Keep free head movement in VR. Check frame times while approaching points and leaving tunnels on a physical Quest 3 against the 90 Hz target. Emulation can check controls and placement.

## Stages and proof of success

| Stage | Deliverable | Ready when |
| --- | --- | --- |
| 1. Agree on the route | Compare a small export from the PHP game's map with Brook Junction. Agree on tile scale, slopes, curves, station positions and legal turns with its maintainer. | Both sides can explain every conversion and any information lost. |
| 2. Prove portability | Publish a draft JSON Schema, a short written specification and shared valid and invalid examples. Build a PHP exporter and an independent 2D reader. | The reader passes the agreement test without SprunkiVR, Three.js, a running PHP server or access to the original save. |
| 3. Drive one file | Offer **Open route** in Rail Free Play. Start on the platform, board, drive both branches, reverse and exit. | The map and cab agree. Reopening restores the landmarks. A bad file leaves the current game usable. Existing lines and saves still work. |
| 4. Make it one click | Let **Explore route** open a chosen viewer with a snapshot. Decide the exact handoff after checking how the local PHP app runs. | A fresh export opens the right route. Cancelling, closing or losing the viewer preserves the builder session. File import still works independently. |
| 5. Open the format to others | Publish the specification, examples and compatibility checks under explicit reuse terms in a neutral location. Invite a second implementation to test them. | Another developer can implement a reader from the public material and pass the same checks. |

For stage 4, start with **Export route → Open route** as the reliable fallback. A browser-based builder could pass the snapshot directly to a chosen viewer after a ready signal, checking the exact origin and window at both ends. A native launcher could open a registered local viewer with a file. A hosted viewer must never assume it can read an arbitrary desktop path. Keep route contents out of URLs and require a separate choice before uploading anything. No shared account or permanent server should be needed for file exchange.

## Keeping it open

Start with a versioned draft. Give each released version a stable schema and examples. Readers should explain unsupported versions or required track features before starting a drive. Unknown decorative hints can fall back to plain scenery. Keep optional game-specific data in named extensions and preserve unfamiliar extensions when editing and exporting a route again. The core must make sense without them.

After the first round trip, consider explicit switch movements, directional tracks, signals, platform sides, services and interchange stops. Test each addition with a route that needs it. Shared multiplayer visits to a host's City railway remain a separate Rail task. Live synchronisation of two simulations, freight jobs and writing financial results back to the builder are outside this proposal.
