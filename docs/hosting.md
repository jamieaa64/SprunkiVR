# Host the website

For a solo site, run `npm ci` and `npm run build` and serve `dist/` over HTTPS. Open the site directly in Quest Browser for VR. Anyone visiting the site can download the shipped artwork and audio. Check [credits and distribution terms](../CREDITS.md) before publishing.

The full site uses the repository root, Vercel’s Vite preset, `npm run build` and `dist`. Deploy the repository to include [middleware](../middleware.js), the room service and the relay. The [developer dashboard](dashboard.md) runs only on a local development server.

## Branch workflow

`main` holds the finished games. The public site runs the last successful production deployment from GitHub’s `main`. A local merge reaches players only after the push and deployment succeed.

1. Start a short-lived `codex/<feature>` branch from the latest verified `main`. Use short names like `codex/city-rail`. Check local work and GitHub before branching.
2. [Test the feature](#test-a-feature) on its own URL. Other branches stay available at the same time.
3. Bring in newer changes from `main`, resolve conflicts and retest. When the feature is approved for release, [publish it](#release-to-production), check production and [retire its branch](#clean-up-a-finished-branch).

## Choose the right address

| Address | Purpose |
| --- | --- |
| [sprunkivr.org](https://sprunkivr.org/) | Public games from `main`. The `www` address redirects here. |
| [dev.sprunkivr.org](https://dev.sprunkivr.org/) | Sign in with the PIN and choose a feature. The picker runs on `staging`. |
| Branch preview | The latest successful build of one feature. Bookmark this URL. |
| Deployment URL | One specific build for reproducing a problem. |
| [local.sprunkivr.org](https://local.sprunkivr.org/) | A [redirect](../vercel.json) to the private Quest server on port 4443. Elsewhere use the address printed by `npm run quest`. |

The picker lists published branches from [GitHub](https://docs.github.com/en/rest/branches/branches) except `main` and `staging`. The list refreshes on demand and can be about a minute behind. A branch stays disabled until its PIN endpoint reports the expected branch and commit. Selecting a game sends a single-use pass to that exact build. It expires in 45 seconds. Direct visits to a preview ask for the PIN the first time. Each hostname keeps its own saves and seven-day session. Signing out of the picker leaves other host sessions intact.

## Configure the server

Use server environment variables. Keep secrets out of source files, browser bundles, logs and `VITE_*` variables. Only allow trusted code to run with Preview secrets. Review fork deployments first. Use separate production and preview credentials and Redis stores. All preview instances participating in the picker must share the preview store.

| Variable | Purpose |
| --- | --- |
| `SPRUNKI_PUBLIC_HOSTS` | Comma-separated exact public hostnames, without scheme, paths or wildcards. Empty means every game host needs the PIN. Vercel Preview deployments and the picker always require it. |
| `SPRUNKI_PREVIEW_PASSWORD` | Five-digit PIN for sign-in and the in-game Cheat tools. The website also accepts a configured four-digit PIN. |
| `SPRUNKI_PREVIEW_SIGNING_KEY` | Private random signing key of at least 32 characters. |
| `REDIS_URL` | Redis for the shared PIN attempt limit, picker and hosted rooms. Prefer `rediss://`. |
| `SPRUNKI_PICKER_HOST` | Exact hostname serving the optional picker. Set it on the hub and the game previews. |
| `SPRUNKI_PREVIEW_REPO` | Public GitHub repository in `owner/repo` format for the picker. |
| `SPRUNKI_PREVIEW_TEMPLATE` | Trusted HTTPS hostname pattern, such as `{branch}.preview.example.org`. A branch like `codex/city-rail` becomes `codex-city-rail`. |
| `SPRUNKI_BRANCH` and `SPRUNKI_REVISION` | Branch and full Git SHA on each game deployment. Vercel supplies these via its [system variables](https://vercel.com/docs/environment-variables/system-environment-variables). |

Protected hosts serve a public `robots.txt` asking crawlers to skip every path. The PIN discourages casual access. Keep private data and secrets out of preview builds.

The [Vercel adapter](../middleware.js) supplies the project’s non-secret defaults. Set the PIN, signing key and Redis connection for Production and for Preview. Use the Preview environment scope across branches. Missing PIN or signing key leaves protected sites closed. Both PIN forms share ten tries per minute per address. The in-game keypad grants no access to the picker or local dashboard.

## Host without Vercel

For protected solo play, use Node 22.13 or later and Redis. Run `npm ci` and `npm run build`. Set the environment variables above in the hosting service. For example, set `SPRUNKI_PUBLIC_HOSTS=games.example.org` to make only that hostname public. Omit the picker settings if you only need PIN-protected games.

Run `npm run serve:hosted` behind an HTTPS reverse proxy on the same machine. It listens on `127.0.0.1` at `PORT` (default 3000). Accept only your configured domains at the proxy. Replace the upstream Host header with the validated hostname and X-Real-IP with the client address. Pass every path through the server, disable proxy caching and keep `dist/` private. Verify the public page opens and a different host prompts for the PIN. Check that a direct asset request without a cookie gets 401.

For an existing Node application, call [siteAccess](../server/site-access.mjs) with a Fetch Request, server environment and trusted client IP before routing. Return any response immediately. The standalone server handles solo play and the picker. Multiplayer also needs the room and WebSocket services below. Static hosting alone provides public files.

## Test a feature

Run the [local checks](development.md#verify) and `npm run test:hosts`. Check the trusted feature includes the shared guard. Push to its matching branch and wait for a ready deployment at that commit. Keep working on that branch. No domain change is needed.

Get both URLs from Vercel’s deployment details. [Generated aliases](https://vercel.com/docs/deployments/generated-urls) can be shortened. Open both signed out and verify the PIN prompt and protected assets. Share the branch URL with testers. If a card stays unavailable, check the deployment status, alias template and the revision and ref headers on a signed-out HEAD request to `/preview-unlock`. Old fixed deployments retain the code and settings they were built with.

## Publish the picker

Keep `dev.sprunkivr.org` connected to Preview on `staging`. Record the previous working deployment. Publish the tested feature branch first. For a requested shared dev update, also publish a revision containing the tested picker to `staging`. If histories diverge, create a forward-only snapshot from the tested tree with the previous staging tip as parent. Preserve existing history and leave the feature branch’s upstream intact. Never force-push.

Verify the GitHub staging commit, ready deployment and dev alias agree. Check the PIN before the list appears, open a branch from the picker and check that the public launcher and local redirect still work. Restore the previous working staging deployment if the picker fails.

## Release to production

Bring any newer `main` changes into the feature branch and repeat the affected tests. Merge the tested feature branch into `main`, fast-forwarding when possible. Keep staging snapshots out of production. Push `main` and verify the production commit, picker, audio and room approval on the public URL. Keep the last working deployment available for rollback. If a release breaks play, restore that deployment and reconcile `main` before the next push.

## Clean up a finished branch

Check `git worktree list`, `git status -sb` in each affected checkout and `git branch --merged main`. Verify the branch tip is also in GitHub’s `main`. A branch can show as merged while its checkout still has unsaved files, new work or a running server. Leave active work alone.

Confirm `dev` follows `staging`, production still follows `main` and `local` redirects to the Quest server. Retain both permanent branches. Check no domain depends directly on the feature before retiring it.

Once the feature is merged and both addresses are clear, close the unused clean worktree, delete the local branch with `git branch -d codex/<feature>` and remove the matching GitHub branch with `git push origin --delete codex/<feature>`. Replace the example name with the actual branch. If Git refuses a safe deletion, check which commits or files remain before proceeding.

## Multiplayer

For hosted multiplayer, enable Fluid compute and connect a Redis service supporting TCP, transactions and Pub/Sub, such as [Redis Cloud on Vercel](https://vercel.com/marketplace/redis). Without the store, hosted multiplayer is unavailable and solo games still run.

[Room approval](../api/room.js) checks the request origin, operation, allowed fields and 16,000-byte payload limit before contacting the invitation store. It issues two private, role-specific relay tickets. [The relay](../api/relay.js) uses same-origin secure WebSockets and Redis Pub/Sub so two Vercel instances can relay a game. Each player connects to the service, which keeps their network address private from the other player. The provider sees connections and the relay processes game data. Redis stores expiring invitations and tickets. Tickets last two hours. The relay publishes live packets without saving a game history.

[Vercel WebSockets](https://vercel.com/docs/functions/websockets) have a function time limit and incur compute and transfer usage. Redis usage can also cost money. Check the service limits before opening the game to a wider audience.

For home play, open the Mac server by private IPv4 address or its local hostname on trusted Wi-Fi. The [Vite plugin](../server/local.mjs) shares temporary invitation files between local servers for the same Mac user. Local and hosted codes are separate. Loopback, private IPv4 and the named host `local.sprunkivr.org` (on ports 4173, 4443 or 5173) use a direct WebRTC data channel, which can disclose network addresses to the other player. The Vercel sites always require the relay even on home Wi-Fi.

The host runs the shared simulation. The game has no voice, video or text chat. One letter is a label anyone can choose. Confirm who is joining before you accept. Both browsers and the hosted relay check the [game protocol](../src/social/protocol.mjs). They drop malformed data and close the connection after three invalid packets in ten seconds, or immediately for excessive traffic or oversized messages.

## Browser permissions

The local preview servers and Vercel use the headers in [vercel.json](../vercel.json). The [content security policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) restricts scripts, audio and connections to the same origin and disallows framing. The permissions policy permits [WebXR tracking](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/xr-spatial-tracking) and fullscreen on the same origin and disables camera, microphone and geolocation APIs. The Vite development server uses its own hot reload connection.
