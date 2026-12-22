# SprunkiVR

## New animation requests

When asked to work on pending animations, read [the saved list](dev/animation-requests/pending.json) in this checkout and follow [the animation guide](docs/animations.md).

- Preserve each requested title exactly, including its case, spacing and punctuation. Keep the title as the animation name. If the command parser needs a simpler spelling, add a matching alias and test it.
- Treat synonyms, group and description as suggestions. Fill in missing details and freely rewrite or expand these fields to fit the animation and the existing catalogue.
- Implement and test the animation before removing its request. Re-read the file before editing it, remove only the completed entry and include that change in the same commit as the implementation. Keep unfinished requests and any new edits. Leave `[]` when the list is empty.

## Branches and environments

Follow [the branch workflow](docs/hosting.md#branch-workflow). Keep finished work on `main`, the production branch. Use a fresh `codex/<feature>` branch from the latest `main` only while developing and testing that feature. Keep the permanent `staging` branch connected to `dev.sprunkivr.org`. Publish the tested feature revision there only when requested. Release from the approved feature branch into `main`. Never merge `staging` into a feature or production.

| Address | What it runs |
| --- | --- |
| [sprunkivr.org](https://sprunkivr.org) | Production from `main` |
| [dev.sprunkivr.org](https://dev.sprunkivr.org) | PIN-protected preview from `staging` on Quest, tablet and desktop |
| [local.sprunkivr.org](https://local.sprunkivr.org) | A redirect to the Mac on HTTPS port 4443 for either `npm run quest` or `npm run local` |

Check `git status -sb`, `git worktree list` and the latest GitHub `main` commit before branching. Local `main` may contain unpublished changes. Leave other chats’ checkouts, uncommitted work and servers intact. If the active checkout is busy, create a separate worktree at the verified commit. Run commands from the intended repository root and check the branch before committing.

## When the user says “merge”

Treat “merge” as a request to integrate the work. The user may be describing the outcome without choosing a Git command. Respect an explicitly requested strategy. Otherwise choose the method yourself. Ask about the intended destination only if the context leaves it unclear. A request to merge alone does not authorise deploying, force-pushing or deleting a branch.

Before acting, check the source and destination, local and GitHub tips, ancestry and whether anyone else or another checkout uses the work. Briefly tell the user which way the changes will flow, which method you chose, why it fits and whether commit IDs will change. For example, “I’ll fast-forward main to the tested feature commit because main has no newer changes. The commit ID you tested stays the same.”

- **Already integrated.** If the destination contains the source commit, skip the integration step and report that it is up to date.
- **Fast-forward when possible.** If the destination is an ancestor of the source, use `git merge --ff-only` in the destination checkout. This moves the branch to the existing commit without creating a merge commit.
- **Diverged feature and main.** Update the feature first. Rebase the feature onto the latest verified `main` only when its commits are private, unpublished and unused elsewhere. Rebasing replays those commits with new IDs. If the work has been pushed, shared, deployed to staging or is in use elsewhere, merge `main` into the feature to preserve existing IDs. If unsure whether the work is private, prefer the merge.
- **Finish the integration.** After a rebase or merge, resolve any conflicts and retest the combined feature revision. If the requested destination is `main`, recheck both tips and fast-forward `main` to that exact commit. If `main` moved again, reassess before proceeding.
- **When staging is the destination.** Fast-forward to the tested feature commit when possible. If histories diverge, follow [the shared preview checklist](#switch-the-shared-preview) for a forward-only snapshot. Never rebase `main` or `staging`, or merge staging history back into a feature or `main`.

Afterwards, report the resulting branch and commit, what was tested and what remains local. Give the user the exact push command for any requested publication.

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

## Preserve the shared contracts

- Keep the launcher and standalone games in the same source tree. Register content once and check both entrances. Keep local dashboard code and the emulator out of web and itch.io builds.
- Keep save keys, pack slots, action IDs and network meanings stable. Validate old saves before rewriting them. Test switching profiles and returning to the picker.
- Preserve the adult check for Phase 2 and multiplayer. Keep typed commands and missed words on the device. Use only the public initials J and E. Keep personal details out of assets, examples, screenshots and commits.
- Read [CREDITS.md](CREDITS.md) before importing or shipping material. Original code is GPL-2.0-or-later. Contributors’ original 3D art and animation use CC BY-SA 2.0. Track upstream rights separately. Record sources and changes, keep applicable notices and provide matching source with releases. Flag unclear redistribution rights.

## Test and commit

Use `npm ci` in a fresh checkout. Run `npm test`, `npm run build` and the [relevant browser checks](tests/AGENTS.md). Report the commands run and distinguish Chrome, emulated VR and physical headset checks. Inspect the staged diff. Use plain `git add <paths> && git commit` with a descriptive subject and detailed bullets explaining the request, approach, reasons and verification. Give the user exact commands for pushes and other authenticated operations. Never request a password or store a secret in the repository.

## Switch the local Quest build

Prepare the selected checkout first. Identify the current listener on 4443 and its working directory. Stop only the previous SprunkiVR Quest server when switching. Start the chosen checkout on 4443 and verify the shared bookmark serves it. Use loopback and separate ports for other worktrees. See [Quest setup](docs/quest.md).

## Switch the shared preview

Follow [the hosting checklist](docs/hosting.md#switch-the-shared-preview). Keep the dev domain and Preview secrets assigned to `staging` when switching features. Leave DNS, production and the local headset redirect alone.

1. Check the clean feature checkout, tested commit and current GitHub `staging` tip. Record the working deployment for rollback. Verify Preview variable scopes without printing values.
2. Give the user the exact push command for the tested revision. Leave the feature branch’s upstream intact. If histories diverge, prepare a forward-only snapshot as described in the guide. Never force-push over another tester’s work.
3. Match the GitHub `staging` commit, ready Vercel deployment and dev alias. Verify the PIN prompt signed out and let the user sign in. Confirm production still opens publicly and the local headset bookmark still redirects.

## Release and retire

Only release when requested. Follow the integration strategy above to fast-forward `main` to the tested feature revision in its checkout. Have the user run `git push origin main`. Verify the GitHub and production commits and smoke-test the public site. For itch.io, use the [ZIP workflow](docs/releases.md). Upload confirmation is a local record.

Use the [cleanup checklist](docs/hosting.md#clean-up-a-finished-branch). Retain `staging` and its domain when retiring a feature. Keep the previous working preview available for rollback.

Check local and GitHub ancestry, open pull requests, branch assignments, running servers and every affected worktree, including untracked files. Never discard another chat’s changes. Retire completed branches and unused worktrees when requested. Use safe deletion and give the user the exact authenticated commands. Report what remains and why.
