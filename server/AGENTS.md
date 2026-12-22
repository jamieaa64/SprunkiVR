# Server responsibilities

- `invitations.mjs` validates operations and payloads. Preserve the 16,000-byte limit, expiry, host approval and role separation. `redis.mjs` supplies hosted storage. `relay.mjs` checks tickets and game packets. Keep the browser and relay on the same [protocol](../src/social/protocol.mjs). Never persist live game traffic or log secrets.
- `local.mjs` supports private development and local invitations. Hosted play requires the relay. Keep local invitation files separate from hosted rooms.
- `preview-access.mjs` handles the preview session and the separate in-game Cheat tools check. Preserve origin and body checks, signed expiry and shared attempt limits. Test both custom and generated preview URLs. The Fetch adapter in `site-access.mjs` serves both Vercel and the portable Node server. Keep `preview-picker.mjs` behind the PIN. Check the expected host, branch and revision before issuing a single-use ticket. Test sign-in and switching origins with `test:hosts`. Check [environment scopes](../docs/hosting.md#configure-the-server) before a push. Never print values.
- `dashboard.mjs` and `performance.mjs` run locally under Vite. Check Host, socket addresses and origin before privileged actions. Use an explicit document list for reads. Keep agent instructions out of that list. Restrict writes to the serving computer and archive downloads to same-origin loopback. Keep local imports out of hosted builds.

Keep domain names, branch URL templates and network targets in server environment variables. Update [.env.example](../.env.example), [the deployment table](../docs/hosting.md#configure-the-server) and tests for an unrelated domain whenever these change. A public static build must work with no service credentials.

Run `npm test` and build. Use `test:hosts` for PIN changes, `test:dashboard` and `test:hosted-build` for local tooling, and `test:multiplayer` and `test:relay` for rooms. See [test setup](../tests/AGENTS.md).
