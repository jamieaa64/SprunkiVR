# Sprunki City review · 16 December 2026

This review covers City rendering, the town simulation, local saves, the arcade cover and the shared multiplayer invitation endpoint. City remains a solo game. I used local builds and isolated test sessions. I did not audit the live Vercel or Redis accounts.

## Rendering

The original renderer submitted a separate mesh for each road and rail square. [Route tiles](../src/arcade/city-tiles.ts) now group identical connected shapes into instanced meshes. Changing a plot updates its own connection and its four neighbours. The simulation now tracks unfinished construction in a set and skips household reassignment for transport edits.

| Same nine-district overview | Draw calls before | Draw calls after | Triangles in both runs |
| --- | ---: | ---: | ---: |
| Starting town | 124 | 88 | 89,422 |
| Every unused plot paved | 1,360 | 96 | 274,534 |

Run `node tests/city-cost.mjs` with Chrome installed to reproduce the current measurements. The fixture uses one 480 × 300 view and one simulation step. It checks draw counts independently of how fast the test computer draws a frame. The paved layout deliberately stresses roads. A town full of animated attractions has a different cost. Each new attraction currently uses two meshes before signs and shadows.

The production build still includes about 1 MB of JavaScript before compression. Measure launch time and dropped frames on Quest 3 before choosing how to split the game code. Check the overview, a close-up with Info on, visiting a house and riding a train in a populated town.

## Saves and trust boundaries

- A full first-slot backup could exceed the old 64 KiB read limit. [Profile loading](../src/social/saves.mjs) now validates a bounded backup and can recover it if a browser silently keeps an older cookie. The other slots still require writable cookies. Loading the profile menu no longer creates three town simulations.
- Save values come from the browser. Progress and prizes are suitable for personal use. Keep these values out of any future shared leaderboard unless a server verifies them.
- The former invitation service (since replaced by [Cheetah](hosting.md#multiplayer)) checked the exact origin, operation, allowed fields and message size in bytes before opening a store transaction. Hosted invitations accept only the relay format. This follows the [OWASP REST input validation guidance](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html#input-validation). The private approval tokens still authorise room actions.
- The create and join rate limiter lives in each server process. Multiple Vercel instances do not share that counter. Review provider-level rate limits and spending alerts before a wider public launch. No hosting or billing settings changed in this pass.

## Future railway work

Multiple trains can currently overlap. Plan collision handling for trains sharing a line, approaching a junction from different directions or waiting at a station. Account for the whole train, including the last carriage, when deciding whether the track is clear.

## Adding content

Keep existing [tile IDs](../src/arcade/town.mjs) and [prize order](../src/arcade/city-goals.mjs) stable. Prices, places and ranges live in [districts](../src/arcade/districts.mjs). Each new [attraction](../src/arcade/city-attractions.ts) shares geometry and has one independently animated group. The cover uses the in-game models. Regenerate it with `node scripts/arcade-portraits.mjs --city-only`.

The save format uses two base-36 characters per plot. Stations use the last standard type. Pizzerias use an uppercase prefix from A to C for their construction progress. Update both the encoder and decoder before adding another type. A seventh goal also requires updating the six-bit prize mask in the simulation and both save paths. Test old saves and a fully built town whenever either limit changes.
