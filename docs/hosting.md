# Host the website

For a solo site, run `npm ci` and `npm run build` and serve `dist/` over HTTPS. Open the site directly in Quest Browser for VR. Anyone visiting the site can download the shipped artwork and audio. Check [credits and distribution terms](../CREDITS.md) before publishing.

The full site uses the repository root, Vercel’s Vite preset, `npm run build` and `dist`. Deploy the repository to include [middleware](../middleware.js), the room service and the relay. The [developer dashboard](dashboard.md) runs only on a local development server.

## Branch workflow

`main` holds the finished games. The public site runs the last successful production deployment from GitHub’s `main`. A local merge reaches players only after the push and deployment succeed.

1. **Start from main.** Compare the local and GitHub commits first. Check for unpublished work and coordinate with anyone using that checkout. Create one short-lived `codex/<feature>` branch for the work in progress. Keep unrelated features in separate worktrees.
2. **Test one feature at a time on the shared site.** Assign `dev.sprunkivr.org` to the branch under test using [the preview checklist](#switch-the-shared-preview). The address moves between branches. There is no permanent `dev` branch.
3. **Merge promptly when the feature is ready.** Bring in newer changes from `main`, settle conflicts and retest the combined build. Follow [the release steps](#release-to-production) and check the deployed commit before retiring the branch.
4. **Retire the branch.** Move `dev` to the next feature or a verified, PIN-protected deployment of `main` between features. Confirm the local headset bookmark still redirects. Then [clean up the finished branch](#clean-up-a-finished-branch) and start the next feature from the updated `main`.

## Choose the right address

| Address | Purpose |
| --- | --- |
| [sprunkivr.org](https://sprunkivr.org/) | Production, built from `main` |
| [dev.sprunkivr.org](https://dev.sprunkivr.org/) | Shared test site for one selected feature branch |
| [local.sprunkivr.org](https://local.sprunkivr.org/) | A [redirect](../vercel.json) to a specific private HTTPS server on port 4443. Elsewhere, use the address printed by `npm run quest`. |

The shared preview follows a Git branch assignment in Vercel. Switching features needs no DNS change. Keep the current preview available until the replacement passes its checks.

## Configure the server

Set the following variables in the intended environment before deploying. Keep them out of Git, build logs and `VITE_*` variables. Use separate Redis databases for production and previews. Give secrets only to trusted branches.

| Variable | Where it is used |
| --- | --- |
| `SPRUNKI_PREVIEW_PASSWORD` | Set a five-digit PIN for the in-game Cheat tools on production and the selected preview. The preview form also accepts a configured four-digit PIN, but the game keypad takes five digits. |
| `SPRUNKI_PREVIEW_SIGNING_KEY` | The preview needs a private key of at least 32 characters to sign seven-day sessions. |
| `REDIS_URL` | The multiplayer service and PIN attempt counter need Redis. Prefer `rediss://`. |

Both PIN forms share ten attempts per minute per address. The game keypad unlocks the Simon Says tools only. Neither PIN grants access to the local dashboard.

## Switch the shared preview

1. Start a `codex/<feature>` branch from the latest published `main` and keep related changes on that branch. Run the [local checks](development.md#verify) and `npm run test:hosts`. Record the current branch assignments for `dev` and `local` so you can restore them.
2. Check the environment scopes **before pushing**. [Preview access](../server/preview-access.mjs) always checks the `dev` and `staging` hostnames. On a generated Vercel preview URL, the check depends on the branch or the presence of a preview credential. A new branch without either credential can be public. A protected preview with missing credentials returns HTTP 503.
3. Push the feature branch and match the deployed commit to GitHub. If the environment changed after the build, redeploy. Open the generated URL in a signed-out browser and confirm it asks for the PIN.
4. Assign `dev.sprunkivr.org` to the tested branch. Check the PIN screen again, then sign in and open a game from the picker. Check that production still opens without the preview prompt. If a check fails, restore the previous assignment.

## Release to production

Bring any newer `main` changes into the feature branch and repeat the affected tests. Merge the tested revision into `main`, fast-forwarding when possible. Push `main` and verify the production commit, picker, audio and room approval on the public URL. Keep the last working deployment available for rollback. If a release breaks play, restore that deployment and reconcile `main` before the next push.

## Clean up a finished branch

Check `git worktree list`, `git status -sb` in each affected checkout and `git branch --merged main`. Verify the branch tip is also in GitHub’s `main`. A branch can show as merged while its checkout still has unsaved files, new work or a running server. Leave active work alone.

Check the Git branch assigned to each domain in Vercel. If `dev` still uses the finished branch, test its replacement signed out before switching. A production deployment used for `dev` must have the preview credentials and signing key in its own environment. Confirm the public address still opens without a PIN. If `local` uses the branch, verify the replacement sends the same redirect to the Quest server. Keep the old branch if either address still depends on it.

Once the feature is merged and both addresses are clear, close the unused clean worktree, delete the local branch with `git branch -d codex/<feature>` and remove the matching GitHub branch with `git push origin --delete codex/<feature>`. Replace the example name with the actual branch. If Git refuses a safe deletion, check which commits or files remain before proceeding.

## Multiplayer

For hosted multiplayer, enable Fluid compute and connect a Redis service supporting TCP, transactions and Pub/Sub, such as [Redis Cloud on Vercel](https://vercel.com/marketplace/redis). Without the store, hosted multiplayer is unavailable and solo games still run.

[Room approval](../api/room.js) checks the request origin, operation, allowed fields and 16,000-byte payload limit before contacting the invitation store. It issues two private, role-specific relay tickets. [The relay](../api/relay.js) uses same-origin secure WebSockets and Redis Pub/Sub so two Vercel instances can relay a game. Each player connects to the service, which keeps their network address private from the other player. The provider sees connections and the relay processes game data. Redis stores expiring invitations and tickets. Tickets last two hours. The relay publishes live packets without saving a game history.

[Vercel WebSockets](https://vercel.com/docs/functions/websockets) have a function time limit and incur compute and transfer usage. Redis usage can also cost money. Check the service limits before opening the game to a wider audience.

For home play, open the Mac server by private IPv4 address or its local hostname on trusted Wi-Fi. The [Vite plugin](../server/local.mjs) shares temporary invitation files between local servers for the same Mac user. Local and hosted codes are separate. Loopback, private IPv4 and the named host `local.sprunkivr.org` (on ports 4173, 4443 or 5173) use a direct WebRTC data channel, which can disclose network addresses to the other player. The Vercel sites always require the relay even on home Wi-Fi.

The host runs the shared simulation. The game has no voice, video or text chat. One letter is a label anyone can choose. Confirm who is joining before you accept. Both browsers and the hosted relay check the [game protocol](../src/social/protocol.mjs). They drop malformed data and close the connection after three invalid packets in ten seconds, or immediately for excessive traffic or oversized messages.

## Browser permissions

The local preview servers and Vercel use the headers in [vercel.json](../vercel.json). The [content security policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) restricts scripts, audio and connections to the same origin and disallows framing. The permissions policy permits [WebXR tracking](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/xr-spatial-tracking) and fullscreen on the same origin and disables camera, microphone and geolocation APIs. The Vite development server uses its own hot reload connection.
