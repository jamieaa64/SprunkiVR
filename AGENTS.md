# SprunkiVR

## New animation requests

When asked to work on pending animations, read [the saved list](dev/animation-requests/pending.json) in this checkout and follow [the animation guide](docs/animations.md).

- Preserve each requested title exactly, including its case, spacing and punctuation. Keep the title as the animation name. If the command parser needs a simpler spelling, add a matching alias and test it.
- Treat synonyms, group and description as suggestions. Fill in missing details and freely rewrite or expand these fields to fit the animation and the existing catalogue.
- Implement and test the animation before removing its request. Re-read the file before editing it, remove only the completed entry and include that change in the same commit as the implementation. Keep unfinished requests and any new edits. Leave `[]` when the list is empty.

## Branches and environments

Follow [the branch workflow](docs/hosting.md#branch-workflow). Keep finished work on `main`, the production branch. Start each feature on a short `codex/<feature>` branch from the latest verified `main`. Use lower-case words separated by hyphens. Check that the feature contains the current preview guard and picker protocol before publishing. Give every feature its own [tested preview link](#share-a-feature-preview). Keep the configured picker domain attached to `staging`. Release from the approved feature branch into `main`. Never merge `staging` into a feature or production.

**Include the links in the final reply.** After each release, remind the user where to play and where to choose test builds. Link the verified production site and, when configured, the picker. For feature work include the verified branch URL and short commit too. If a build is local, give its actual local URL and say which deployment is unchanged.

These are the bookmarks for the upstream project only. On a fork or a different hosting account, discover the installation’s own URLs before configuring, testing or reporting them.

| Upstream address | What it runs |
| --- | --- |
| [sprunkivr.org](https://sprunkivr.org) | Production from `main` |
| [dev.sprunkivr.org](https://dev.sprunkivr.org) | PIN-protected list of deployed feature branches, served from `staging` |
| [local.sprunkivr.org](https://local.sprunkivr.org) | A redirect to the Mac on HTTPS port 4443 for either `npm run quest` or `npm run local` |

Check `git status -sb`, `git worktree list` and the latest GitHub `main` commit before branching. Local `main` may contain unpublished changes. Leave other chats’ checkouts, uncommitted work and servers intact. If the active checkout is busy, create a separate worktree at the verified commit. Run commands from the intended repository root and check the branch before committing.

## Set up a new installation

1. Identify the repository owner, target project, public hostname and requested features. Never link a fork to the upstream Vercel team, domains, Redis store or private network. Keep machine and account configuration out of Git.
2. Local builds and public static hosting need no environment variables. For Vercel use [the installation steps](docs/hosting.md#set-up-a-vercel-project), [scope table](docs/hosting.md#configure-the-server) and [.env.example](.env.example). Verify Production `SPRUNKI_PUBLIC_HOSTS` against the actual hostname. Do not add generated preview aliases to the public list.
3. For each environment using the PIN, check the presence and scope of `SPRUNKI_PREVIEW_PASSWORD`, `SPRUNKI_PREVIEW_SIGNING_KEY` and `REDIS_URL`. Have the owner enter secrets in the hosting provider. Never print, request or commit their values.
4. For a picker on a public GitHub repo, set `SPRUNKI_PICKER_HOST`, `SPRUNKI_PREVIEW_REPO` and `SPRUNKI_PREVIEW_TEMPLATE` across Preview. Derive the template from a verified alias in this installation. Check the Git revision and branch metadata. Only configure `SPRUNKI_LOCAL_HOST` and `SPRUNKI_LOCAL_ORIGIN` if the owner requests a private network redirect.
5. Redeploy affected builds and verify public access, signed-out PIN prompts, asset protection and branch selection. Report any unverified steps. For other providers follow [the Node instructions](docs/hosting.md#host-without-vercel).

## When the user says “merge”

Treat “merge” as a request to integrate the work. The user may be describing the outcome without choosing a Git command. Respect an explicitly requested strategy. Otherwise choose the method yourself. Ask about the intended destination only if the context leaves it unclear. A request to merge alone does not authorise deploying, rewriting shared history or deleting a branch.

Before acting, check the source and destination, local and GitHub tips, ancestry and whether anyone else or another checkout uses the work. Briefly tell the user which way the changes will flow, which method you chose, why it fits and whether commit IDs will change. For example, “I’ll fast-forward main to the tested feature commit because main has no newer changes. The commit ID you tested stays the same.”

- **Already integrated.** If the destination contains the source commit, skip the integration step and report that it is up to date.
- **Fast-forward when possible.** If the destination is an ancestor of the source, use `git merge --ff-only` in the destination checkout. This moves the branch to the existing commit without creating a merge commit.
- **Diverged feature and main.** Update the feature first. Rebase the feature onto the latest verified `main` only when its commits are private, unpublished and unused elsewhere. Rebasing replays those commits with new IDs. If the work has been published, shared, deployed to staging or is in use elsewhere, merge `main` into the feature to preserve existing IDs. If unsure whether the work is private, prefer the merge.
- **Finish the integration.** After a rebase or merge, resolve any conflicts and retest the combined feature revision. If the requested destination is `main`, recheck both tips and fast-forward `main` to that exact commit. If `main` moved again, reassess before proceeding.
- **When staging is the destination.** Follow [the picker deployment steps](docs/hosting.md#publish-the-picker). Verify that the candidate contains the picker. Never rebase `main` or `staging`, or merge staging history back into a feature or `main`.

Afterwards, report the resulting branch and commit, what was tested and what remains local.

## Find the right owner

Read the instructions along the path to each file you edit. Use [the developer guide](docs/development.md) for the code map and [the play guide](docs/playing.md) for player-visible behaviour. Keep automation instructions in `AGENTS.md` and human guides in `docs/`.

| Change | Start here |
| --- | --- |
| Launcher, WebXR, music or build targets | [src](src/AGENTS.md) |
| New game, City activity or input | [arcade](src/arcade/AGENTS.md) and [adding a game](docs/adding-a-game.md) |
| Pack, model, recording or move | [characters](src/characters/AGENTS.md), [actions](src/characters/actions/AGENTS.md), [art](public/AGENTS.md) and [audio](audio/AGENTS.md) |
| Profiles or multiplayer | [social](src/social/AGENTS.md), [API](api/AGENTS.md) and [server](server/AGENTS.md) |
| Local dashboard or packaging | [dev](dev/AGENTS.md), [scripts](scripts/AGENTS.md) and [release checks](docs/releases.md#verification) |
| Player help, reference material or tests | [docs](docs/AGENTS.md) and [tests](tests/AGENTS.md) |

## Game controls and prompts

- Prefer objects in the world, gestures and recognisable pictures over persistent written instructions. A Sprunki asking for a sandwich should show a sandwich symbol. Use the same picture on the matching action.
- Keep the play area clear. Show controls only when useful, give icons accessible names and retain short text where a symbol would be ambiguous. Check small screens, keyboard, touch, gamepad and VR.

## Preserve the shared contracts

- Keep the launcher and standalone games in the same source tree. Register content once and check both entrances. Keep local dashboard code and the emulator out of web and itch.io builds.
- Keep save keys, pack slots, action IDs and network meanings stable. Validate old saves before rewriting them. Test switching profiles and returning to the picker.
- Preserve the adult check for Phase 2 and multiplayer. Keep typed commands and missed words on the device. Use only the public initials J and E. Keep personal details out of assets, examples, screenshots and commits.
- Read [CREDITS.md](CREDITS.md) before importing or shipping material. Original code is GPL-2.0-or-later. Contributors’ original 3D art and animation use CC BY-SA 2.0. Track upstream rights separately. Record sources and changes, keep applicable notices and provide matching source with releases. Flag unclear redistribution rights.

## Test and commit

Use `npm ci` in a fresh checkout. Run `npm test`, `npm run build` and the [relevant browser checks](tests/AGENTS.md). Report the commands run and distinguish Chrome, emulated VR and physical headset checks. Inspect the staged diff. Use plain `git add <paths> && git commit` with a descriptive subject and detailed bullets explaining the request, approach, reasons and verification. Never request a password or store a secret in the repository.

## Switch the local Quest build

Prepare the selected checkout first. Identify the current listener on 4443 and its working directory. Stop only the previous SprunkiVR Quest server when switching. Start the chosen checkout on 4443 and verify the shared bookmark serves it. Use loopback and separate ports for other worktrees. See [Quest setup](docs/quest.md).

## Share a feature preview

Follow [the hosting guide](docs/hosting.md#test-a-feature). Every published branch gets its own URL. Nobody needs to switch the shared domain to test a different feature.

1. Verify the clean checkout, commit and destination. Check Preview variable scopes without reading values. Use the contributor’s Git permissions. Publish only reviewed, tested code to its matching feature branch. Keep development there.
2. Match GitHub and Vercel to the tested commit. Get the actual branch alias and fixed deployment URL from Vercel. Check both signed out, including a protected asset. If either opens publicly, flag it and resolve the exposure before sharing it as a protected preview.
3. **Always give the user a clickable branch URL for testing** alongside the short commit ID and the configured picker link. Label the fixed build separately if useful. If deployment is blocked, explain why. Never guess a URL or report a local build as live.
4. For a requested dev publication, also update `staging` according to the [picker checklist](docs/hosting.md#publish-the-picker). Preserve the dev domain, local redirect, picker and rollback history. Keep the public release separate.

## Release and retire

Only release when requested. Follow the integration strategy above to fast-forward `main` to the tested feature revision in its checkout. Verify the GitHub and production commits and smoke-test the public site. For itch.io, use the [ZIP workflow](docs/releases.md). Upload confirmation is a local record.

Use the [cleanup checklist](docs/hosting.md#clean-up-a-finished-branch). Retain `staging` and its domain when retiring a feature. Keep the previous working preview available for rollback.

Check local and GitHub ancestry, open pull requests, branch assignments, running servers and every affected worktree, including untracked files. Never discard another chat’s changes. Retire completed branches and unused worktrees when requested. Use safe deletion. Report what remains and why.
