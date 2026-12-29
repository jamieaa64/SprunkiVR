# Saves, rooms and shared play

## Persistence

Use `saves.mjs` for per-profile progress. Preserve three slots, one-letter labels and device-wide parental controls. Follow the [storage table](../../docs/development.md#game-saves). Validate old and malformed data, write and verify a replacement before retiring the old copy, and persist only the changed section. Keep large towns within the storage fallback rules. Check reset, blocked storage, all three full profiles and the target-specific itch.io keys. Derive temporary mood and animation state at runtime.

## Multiplayer

- Keep the host in charge of room approval, game selection and the shared save. Use Cheetah in `session.ts` and `match.ts` for tick inputs and commands. `lobby.ts` handles room actions, `link.ts` the connection and `protocol.mjs` the allowed messages. Validate roles, bounds, finite numbers, pack slots and known action IDs. Reject extra fields and preserve packet limits and disconnect rules.
- Keep server codes private and require host approval. Never send typed words, missed commands, local histories or free-form labels. A one-letter label cannot establish identity.
- Keep `localAddress` and `dashboardAddress` distinct in `transport.mjs`. Hosted clients must use the relay. Never fall back to a direct peer connection on relay failure. Match changes with [server checks](../../server/AGENTS.md).
- Run `node --test tests/profile-saves.test.mjs tests/protocol.test.mjs tests/social.test.mjs`, build and run `npm run test:settings` and `npm run test:multiplayer` for affected paths. Use `npm run test:relay` with port 5280 available for transport changes. Verify solo recovery after rejection or disconnection.
