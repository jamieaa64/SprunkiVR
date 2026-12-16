# Local dashboard

Run `npm run dev` and open [the dashboard](http://127.0.0.1:5173/__dev/). Check the branch and short commit. See [the dashboard guide](../docs/dashboard.md) for the difference between the local tools and the in-game gallery.

- Keep the shelf, game details, narrow selector and build choices tied to `src/targets.mjs`. Maintain `guide.source`, `guide.test`, `guide.parent`, `guide.visitors` and `guide.animations` when their meaning changes. Reuse the game rigs and command catalogue. Preserve deep links, pause and scrubbing. Preview poses silently and play recordings only on request.
- Keep document requests on the [server allowlist](../server/dashboard.mjs). Render file text as text. Never expose arbitrary paths, secrets, shell execution or a publishing endpoint. Keep writes on the serving computer and ZIP downloads on loopback. A release command is copied for a person to run.
- Keep the dashboard behind the development flag and Vite plugin. Leave `dev/` out of deployed builds. Verify the phone layout and desktop layout, then run `npm run test:dashboard`, `npm run test:hosts` and `npm run test:hosted-build` after building.
