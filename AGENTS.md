# SprunkiVR

## New animation requests

When asked to work on pending animations, read [the saved list](dev/animation-requests/pending.json) in this checkout and follow [the animation guide](docs/animations.md).

- Preserve each requested title exactly, including its case, spacing and punctuation. Keep the title as the animation name. If the command parser needs a simpler spelling, add a matching alias and test it.
- Treat synonyms, group and description as suggestions. Fill in missing details and freely rewrite or expand these fields to fit the animation and the existing catalogue.
- Implement and test the animation before removing its request. Re-read the file before editing it, remove only the completed entry and include that change in the same commit as the implementation. Keep unfinished requests and any new edits. Leave `[]` when the list is empty.

## Branches and environments

Start each new feature on a fresh `codex/<feature>` branch from the latest `main`. Continue related changes on that feature branch. There is no permanent `dev` branch.

| Address | What it runs |
| --- | --- |
| [sprunkivr.org](https://sprunkivr.org) | Production from `main` |
| [dev.sprunkivr.org](https://dev.sprunkivr.org) | The one feature branch currently selected for testing on Quest, tablet and desktop |
| [local.sprunkivr.org](https://local.sprunkivr.org) | The shared Quest bookmark redirects to the Mac on HTTPS port 4443 for both `npm run quest` and `npm run local`. |

## Start and test a feature

1. Check `git status -sb`, `git worktree list` and the latest GitHub `main` commit. Other chats may have separate checkouts. Preserve their work. Create the branch from the verified main commit even if this checkout is still on the previous feature.
2. Run `npm run build`, `npm test` and the relevant browser tests from [package.json](package.json). Distinguish emulator checks from testing on a physical Quest.
3. Use plain `git add <paths> && git commit` with a descriptive subject and detailed bullets explaining what changed and why. For commands that require authentication, including pushes, give the user the exact terminal commands and let them run them. Never ask for passwords or put secrets in Git.
4. Keep the existing preview available until the new feature is ready for shared testing. A push can trigger a deployment, so check preview protection first.

## Switch the local Quest build

Keep every headset test on [local.sprunkivr.org](https://local.sprunkivr.org/) using port 4443. Prepare the selected checkout first. Identify the current listener and its working directory before stopping the previous SprunkiVR Quest server. Leave unrelated processes alone. Start the selected checkout on 4443 and verify the shortcut serves that build. Keep other worktree previews on loopback.

## Switch the shared preview

- In the SprunkiVR Vercel project, check the current branch assignments for both `dev` and `local`. Record the previous targets for rollback. Leave the production branch and Namecheap DNS alone.
- **Before deploying the new preview**, verify that its Preview environment includes `SPRUNKI_PREVIEW_PASSWORD`, `SPRUNKI_PREVIEW_SIGNING_KEY` and `REDIS_URL`. Check scopes without revealing values. The first two were originally scoped to `codex/city-world`. A domain change alone does not transfer those settings. Keep secrets restricted to trusted builds.
- Check [preview access](server/preview-access.mjs) and [its tests](tests/preview-access.test.mjs) for branch-specific assumptions. The original City branch has an explicit guard. Check how the new branch’s generated URL will be protected too.
- Have the user push the feature branch. Verify the intended commit on GitHub and Vercel. Redeploy if the environment settings changed after the build. Check that the generated preview URL asks for the PIN.
- Assign `dev.sprunkivr.org` to the feature’s Git branch in Vercel so subsequent pushes update that address. Verify the signed-out PIN screen, the launcher with Dev tools collapsed after sign-in, and the unchanged public launcher. Let the user enter the PIN. If the switch fails, restore the previous working preview.
- If `local.sprunkivr.org` points at a branch being retired, reassign it to a deployment with the [local redirect](vercel.json) and verify its destination before removing the old branch. The redirect should still lead to the Mac.

## Release and retire

Once the user is happy and asks to release, merge the tested feature into `main` in the main checkout. Fast-forward when possible. If main has advanced, merge it into the shared feature branch and retest before release. Avoid rewriting published history.

Have the user run `git push origin main`. Verify GitHub and the production deployment against the release commit. Keep the previous preview until the next feature takes over. Check both domain assignments and active worktrees before cleanup. Only delete branches or worktrees when the user requests it.
