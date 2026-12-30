# Host the website

For a solo site, run `npm ci` and `npm run build` and serve `dist/` over HTTPS. Open the site directly in Quest Browser for VR. Anyone visiting the site can download the shipped artwork and audio. Check [credits and distribution terms](../CREDITS.md) before publishing.

You can build the games from a clean checkout with Node.js 24.22.1 or later and npm. No Vercel account, environment file or project link is needed. The [developer dashboard](dashboard.md) runs only on a local development server.

| What you want | What to set up |
| --- | --- |
| Local development | `npm ci` and `npm run dev` |
| Public solo games | Static HTTPS hosting for `dist/` |
| PIN-protected solo games | [Node behind an HTTPS proxy](#host-without-vercel) or [Vercel](#set-up-a-vercel-project), plus Redis |
| Online rooms | [Cheetah and PurrRelay](#multiplayer) |
| A list of test builds | [A picker host](#publish-the-picker), a public GitHub repository and a protected deployment for each branch |

## Branch workflow

`main` holds the finished games. The public site runs the last successful production deployment from GitHub’s `main`. A local merge reaches players only after the push and deployment succeed.

1. Start a short-lived `codex/<feature>` branch from the latest verified `main`. Use short names like `codex/city-rail`. Check local work and GitHub before branching.
2. [Test the feature](#test-a-feature) on its own URL. Other branches stay available at the same time.
3. Bring in newer changes from `main`, resolve conflicts and retest. When the feature is approved for release, [publish it](#release-to-production), check production and [retire its branch](#clean-up-a-finished-branch).

## Set up a Vercel project

1. Import **your own repository** into a new Vercel project. Use the repository root, Vite preset, `npm ci`, `npm run build` and output directory `dist`. Keep [middleware.js](../middleware.js), `api/` and `server/` in the deployment. Set `main` as the production branch.
2. Add the production domain you own, or use the stable project hostname assigned by Vercel. Put its exact hostname in `SPRUNKI_PUBLIC_HOSTS` for **Production**. For example, use `games.example.org` or `your-project.vercel.app`. Redirect `www` to the public hostname or add it separately to the list.
3. For online play, [configure the relay](#multiplayer) before building. Choose the [environment variables](#configure-the-server) for the features you need. A public solo site on Vercel needs only the public hostname. Other hosts stay closed until their PIN settings are complete.
4. For protected previews, set the PIN, signing key and Redis connection for **Preview** across all trusted branches. Use a separate set for **Production** if you want the in-game Cheat tools and protected deployment aliases there. Keep Vercel’s Git system variables enabled. Review deployment protection if Vercel asks testers to sign in before the game’s PIN screen.
5. For the optional picker, publish `staging` from a tested commit and [assign a domain to that branch](https://vercel.com/docs/domains/working-with-domains/assign-domain-to-a-git-branch). Use the DNS records Vercel gives your project. Set the three picker variables on all Preview builds. For a private repository, use direct preview links instead.
6. [Redeploy after changing settings](https://vercel.com/docs/environment-variables). Test each hostname in a signed-out browser. Confirm production opens, protected assets return 401 and the picker asks for the PIN. Check the branch name and commit before sharing the link.

## Choose the right address

| Example | Purpose |
| --- | --- |
| `games.example.org` | Public games from `main` |
| `dev.games.example.org` | Sign in and choose a feature on the picker served by `staging` |
| Branch preview | Latest successful build of one feature. Bookmark this URL. |
| Deployment URL | One specific build for reproducing a problem |
| `local.games.example.org` | Optional redirect to a [private Quest server](quest.md#switching-between-local-builds) |

The picker lists published branches from [GitHub](https://docs.github.com/en/rest/branches/branches) except `main` and `staging`. The list refreshes on demand and can be about a minute behind. A branch stays disabled until its PIN endpoint reports the expected branch and commit. Selecting a game sends a single-use pass to that exact build. It expires in 45 seconds. Direct visits to a preview ask for the PIN the first time. Each hostname keeps its own saves and seven-day session. Signing out of the picker leaves other host sessions intact.

## Configure the server

Use the [environment template](../.env.example) as a checklist. Enter values in the hosting provider’s server settings. Leave unused optional variables unset. Keep secrets out of source files, browser bundles, logs and `VITE_*` variables. Only allow trusted code to run with Preview secrets. Review fork deployments first. Use separate production and preview credentials and Redis stores. All preview instances participating in the picker must share the preview store.

| Variable | Scope | Value |
| --- | --- | --- |
| `SPRUNKI_PUBLIC_HOSTS` | Production | Comma-separated exact public hostnames. Omit schemes, paths, ports and wildcards. Empty protects every game host. Vercel Preview and the picker always require the PIN. |
| `SPRUNKI_PREVIEW_PASSWORD` | Each environment using a PIN | Five digits for sign-in and the in-game Cheat tools. The website also accepts a four-digit PIN. |
| `SPRUNKI_PREVIEW_SIGNING_KEY` | Each environment using a PIN | Private random signing key of at least 32 characters. Generate a fresh key for each environment. |
| `REDIS_URL` | Each environment using a PIN | Redis connection URL for attempt limits and preview passes. Prefer `rediss://`. |
| `VITE_PURRNET_PROJECT` | Online play, Preview and Production separately | Public project key for [PurrNet’s hosted relay](#use-purrnets-hosted-relay). Included in the browser build. |
| `VITE_PURRNET_RELAY_URL` | Custom relay only | Public HTTPS directory for [your own relay](#use-your-own-relay). Included in the browser build. |
| `SPRUNKI_RELAY_ORIGINS` | Custom relay only, server and build | Additional HTTPS and WSS origins for the connection policy. |
| `SPRUNKI_PICKER_HOST` | Preview, optional | Exact picker hostname such as `dev.games.example.org`. Set it on both the picker and game previews. |
| `SPRUNKI_PREVIEW_REPO` | Preview, optional | Public GitHub repository in `owner/repo` format. |
| `SPRUNKI_PREVIEW_TEMPLATE` | Preview, optional | Take an actual branch alias and replace the normalised branch name with `{branch}`. For example, `project-git-codex-city-rail-team.vercel.app` becomes `project-git-{branch}-team.vercel.app`. Use a hostname without `https://` or a path. |
| `SPRUNKI_BRANCH` and `SPRUNKI_REVISION` | Other hosts with a picker | Inject the branch name and full 40-character Git SHA per build. On Vercel leave both unset to use [VERCEL_GIT_COMMIT_REF and VERCEL_GIT_COMMIT_SHA](https://vercel.com/docs/environment-variables/system-environment-variables). |
| `SPRUNKI_LOCAL_HOST` and `SPRUNKI_LOCAL_ORIGIN` | Production, optional | A dedicated redirect hostname and an HTTPS origin on a private IPv4 address, for example `https://10.0.0.8:4443`. The redirect reveals this address to visitors. Omit both to use the URL printed by `npm run quest`. |

Protected hosts serve a public `robots.txt` asking crawlers to skip every path. The PIN discourages casual access. Keep private data and secrets out of preview builds. Missing PIN or signing key returns 503 on protected hosts. Missing Redis prevents PIN sign-in. Both PIN forms share ten tries per minute per address. The in-game keypad grants no access to the picker or local dashboard.

## Host without Vercel

For protected solo play, use Node 24.22.1 or later and Redis. Run `npm ci` and `npm run build`. Set the environment variables above in the hosting service. For example, set `SPRUNKI_PUBLIC_HOSTS=games.example.org` to make only that hostname public. Omit the picker settings if you only need PIN-protected games.

Run `npm run serve:hosted` behind an HTTPS reverse proxy on the same machine. It listens on `127.0.0.1` at `PORT` (default 3000). Accept only your configured domains at the proxy. Replace the upstream Host header with the validated hostname and X-Real-IP with the client address. Pass every path through the server, disable proxy caching and keep `dist/` private. Verify the public page opens and a different host prompts for the PIN. Check that a direct asset request without a cookie gets 401.

For an existing Node application, call [siteAccess](../server/site-access.mjs) with a Fetch Request, server environment and trusted client IP before routing. Return any response immediately. The standalone server handles game files and the picker. For multiplayer, supply the same [relay settings](#multiplayer) at build time and when starting Node. Static hosting alone provides public files.

## Test a feature

Run the [local checks](development.md#verify) and `npm run test:hosts`. Check the trusted feature includes the shared guard. Push to its matching branch and wait for a ready deployment at that commit. Keep working on that branch. No domain change is needed.

Get both URLs from Vercel’s deployment details. [Generated aliases](https://vercel.com/docs/deployments/generated-urls) can be shortened. Open both signed out and verify the PIN prompt and protected assets. Share the branch URL with testers. If a card stays unavailable, check the deployment status, alias template and the revision and ref headers on a signed-out HEAD request to `/preview-unlock`. Old fixed deployments retain the code and settings they were built with.

## Publish the picker

Keep the domain named by `SPRUNKI_PICKER_HOST` connected to Preview on `staging`. Record the previous working deployment. Publish the tested feature branch first. For a requested shared dev update, also publish a revision containing the tested picker to `staging`. If histories diverge, create a forward-only snapshot from the tested tree with the previous staging tip as parent. Preserve existing history and leave the feature branch’s upstream intact. Never force-push.

Verify the GitHub staging commit, ready deployment and dev alias agree. Check the PIN before the list appears, open a branch from the picker and check that the public launcher and local redirect still work. Restore the previous working staging deployment if the picker fails.

## Release to production

Bring any newer `main` changes into the feature branch and repeat the affected tests. Merge the tested feature branch into `main`, fast-forwarding when possible. Keep staging snapshots out of production. Push `main` and verify the production commit, picker, audio and room approval on the public URL. Keep the last working deployment available for rollback. If a release breaks play, restore that deployment and reconcile `main` before the next push.

## Clean up a finished branch

Check `git worktree list`, `git status -sb` in each affected checkout and `git branch --merged main`. Verify the branch tip is also in GitHub’s `main`. A branch can show as merged while its checkout still has unsaved files, new work or a running server. Leave active work alone.

Confirm production follows `main`. If configured, check that the picker follows `staging` and the Quest bookmark redirects to the right private address. Retain both permanent branches. Check no domain depends directly on the feature before retiring it.

Once the feature is merged and both addresses are clear, close the unused clean worktree, delete the local branch with `git branch -d codex/<feature>` and remove the matching GitHub branch with `git push origin --delete codex/<feature>`. Replace the example name with the actual branch. If Git refuses a safe deletion, check which commits or files remain before proceeding.

## Multiplayer

Every web build includes [PurrNet Cheetah for Three.js](https://purrnet.dev/docs/cheetah/getting-started/your-first-game?engine=three-js). Each browser loads it when someone opens or joins a room. The website serves the game files. The site needs no room API, game database or persistent game process. Redis is only for PIN and preview access.

For two devices at home, follow [Play together on the same Wi-Fi](../README.md#play-together-on-the-same-wi-fi). That command starts a local relay for room setup. For internet play, choose one of the two options below. Both browsers connect to the selected relay directly. If it is unavailable, the game stays offline.

### Use PurrNet’s hosted relay

1. Create or select your own project in the [PurrNet dashboard](https://purrnet.dev/dashboard). On **API keys**, copy its **public** project key starting with `pk_pub_`. Never put a private key in a browser build.
2. Set `VITE_PURRNET_PROJECT` in the build environment. On Vercel choose the relevant Preview branch for testing and set Production separately when releasing. Leave the two custom relay variables unset.
3. Rebuild and redeploy. On two browsers running the same build, [create and join a room](playing.md#play-together). Reject the first request, then accept a second request. Open Sprunki Jump, move both players and pause. Both screens should show the same heart, rescue and note counts. End the room and check that both players can return to solo play.

### Use your own relay

Set `VITE_PURRNET_RELAY_URL` to the HTTPS origin of your compatible [PurrRelay](https://github.com/PurrNet/PurrRelay) directory, for example `https://directory.games.example.org`. This selects the directory instead of PurrNet’s default service. Leave the project key unset unless your deployment needs it. Set `SPRUNKI_RELAY_ORIGINS` to the exact additional connection origins it advertises, for example `https://eu.games.example.org,wss://eu.games.example.org:8000`. Use a comma-separated list without paths, credentials or wildcards. Rebuild and repeat the two-browser check. The build test checks configuration only. Operating a private relay requires separate verification.

[The connection policy](../server/relay-config.mjs) uses the same settings in Vercel middleware and the standalone server. On static hosting, serve WASM as `application/wasm` and allow WebAssembly compilation and the selected HTTPS and WSS destinations in your content security policy. With no relay configured a hosted production build supports solo play.

### Room privacy and saves

Rooms use player hosting so the owner can approve a guest. The relay provider can see connections and handles match traffic. Share the code privately. Check who is joining before accepting a request. The initial is a label anyone can choose. The game has no voice, video or text chat. Closing the host ends the room. Saves stay with their owners. Rail uses the host’s world and unlocks, and each player keeps their own career.

## Browser permissions

[The permissions policy](../vercel.json) allows same-origin WebXR tracking and fullscreen. It disables camera, microphone and geolocation access. The browser may still ask for local network access when you use the Wi-Fi server.

Vite preview, Vercel middleware and the Node server use [the relay configuration](../server/relay-config.mjs) to build the game’s content security policy. Scripts and audio load from the game’s origin. The policy allows WebAssembly for Cheetah, adds the selected relay destinations to `connect-src` and blocks embedding in a frame.
