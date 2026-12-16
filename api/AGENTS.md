# Hosted entry points

Keep `room.js` as the adapter between [invitations](../server/invitations.mjs) and Redis transactions. `relay.js` attaches the [WebSocket relay](../server/relay.mjs) to an HTTP server and returns 426 to ordinary requests. Keep validation in the shared server modules so tests and deployment exercise the same code.

Check [middleware](../middleware.js) when changing routes. Preserve same-origin checks, private room codes, explicit host approval and separate host and guest tickets. Keep secrets and tickets out of logs, client assets and errors. A missing store must leave solo play usable and hosted multiplayer unavailable.

Run `npm test` and build, then `npm run test:hosts` and `npm run test:relay`. Use disposable local services. See [hosting](../docs/hosting.md) for the separate deployed checks.
