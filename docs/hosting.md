# Host the website

For a solo site, run `npm ci` and `npm run build` and serve `dist/` over HTTPS. Open the site directly in Quest Browser for VR. Anyone visiting the site can download the shipped artwork and audio. Check [credits and distribution terms](../CREDITS.md) before publishing.

The full site uses the repository root, Vercel’s Vite preset, `npm run build` and `dist`. Deploy the repository to include [middleware](../middleware.js), the room service and the relay. The [developer dashboard](dashboard.md) runs only on a local development server.

## Branch workflow

`main` holds the finished games. The public site runs the last successful production deployment from GitHub’s `main`. A local merge reaches players only after the push and deployment succeed.

1. **Start from main.** Compare the local and GitHub commits first. Check for unpublished work and coordinate with anyone using that checkout. Create one short-lived `codex/<feature>` branch for the work in progress. Keep unrelated features in separate worktrees.
2. **Test one feature at a time on the shared site.** Publish a tested revision to the permanent `staging` branch using [the preview checklist](#switch-the-shared-preview). Feature pushes alone leave the shared site unchanged.
3. **Merge promptly when the feature is ready.** Bring in newer changes from `main`, settle conflicts and retest the combined build. Follow [the release steps](#release-to-production) and check the deployed commit before retiring the branch.
4. **Retire the branch.** Keep `staging` and its domain in place. Confirm the local headset bookmark still redirects. Then [clean up the finished branch](#clean-up-a-finished-branch) and start the next feature from the updated `main`.

## Choose the right address

| Address | Purpose |
| --- | --- |
| [sprunkivr.org](https://sprunkivr.org/) | Production, built from `main` |
| [dev.sprunkivr.org](https://dev.sprunkivr.org/) | PIN-protected test site built from `staging` |
| [local.sprunkivr.org](https://local.sprunkivr.org/) | A [redirect](../vercel.json) to a specific private HTTPS server on port 4443. Elsewhere, use the address printed by `npm run quest`. |

Vercel connects the dev domain to the Preview environment for `staging`. Switching features needs no DNS or Vercel settings changes.

## Configure the server

Set the following variables in the intended environment before deploying. Keep them out of Git, build logs and `VITE_*` variables. Use separate Redis databases for production and previews. Give secrets only to trusted branches.

| Variable | Where it is used |
| --- | --- |
| `SPRUNKI_PREVIEW_PASSWORD` | Set a five-digit PIN for the in-game Cheat tools on production and the selected preview. The preview form also accepts a configured four-digit PIN, but the game keypad takes five digits. |
| `SPRUNKI_PREVIEW_SIGNING_KEY` | The preview needs a private key of at least 32 characters to sign seven-day sessions. |
| `REDIS_URL` | The multiplayer service and PIN attempt counter need Redis. Prefer `rediss://`. |

Both PIN forms share ten attempts per minute per address. The game keypad unlocks the Simon Says tools only. Neither PIN grants access to the local dashboard.

## Switch the shared preview

### One-time setup

Create `staging` from a tested commit that includes the [preview guard](../server/preview-access.mjs). Its generated URL returns HTTP 503 until both credentials exist. Scope the PIN and signing key to the `staging` branch in Preview and confirm `REDIS_URL` is available. Redeploy after setting variables. Check the generated URL asks for a PIN when signed out, then connect `dev.sprunkivr.org` to Preview → `staging`. Leave the production and local domains untouched.

### Publish a tested revision

Run the [local checks](development.md#verify) and `npm run test:hosts` from a clean feature checkout. Check the current GitHub staging commit and record its working Vercel deployment. Only publish trusted code because it receives the preview credentials. Other branches can have publicly accessible generated URLs.

For a normal update, run these commands in the feature checkout. They leave its upstream unchanged.

```sh
git fetch origin staging
git log -1 --oneline origin/staging
git push origin HEAD:refs/heads/staging
```

If the push would discard history, check who last updated staging before replacing the shared build. For a deliberate switch to a different feature, publish a new commit with the exact tested files and the previous staging commit as its parent. This keeps earlier previews in Git without combining unrelated features. Keep the original feature commit on its own branch.

```sh
candidate=$(git rev-parse HEAD) &&
snapshot=$(git commit-tree "${candidate}^{tree}" -p origin/staging -m "Stage tested revision $candidate") &&
git push origin "${snapshot}:refs/heads/staging"
```

Check that Vercel’s ready deployment matches the pushed staging commit and owns the dev domain. Open dev signed out to confirm the PIN prompt, then sign in and launch the game. Confirm production still opens without a PIN and the headset bookmark redirects. To roll back, redeploy the recorded working staging deployment and verify the alias again.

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
