# Builds, generators and local servers

Run scripts from the repository root. Check [the release guide](../docs/releases.md) before changing packaging.

- `game-assets.mjs` selects files from `src/targets.mjs` and maps WAV hashes to checked-in MP3s. A normal build must work without FFmpeg or an extracted Scratch project. `import-band.mjs` overwrites source banks. Use it only for a deliberate import. See [audio](../audio/AGENTS.md) and [cover generation](../public/covers/AGENTS.md).
- `release.mjs` builds a relative-base game with `index.html` at the ZIP root. Keep the asset selection, licence notices and `release-boundary.mjs` checks for web and standalone builds. Test a hosted checkout with the dashboard and local ZIP tools removed.
- `release-history.mjs` records revision, dirty state, version, target, digest and upload confirmation outside the checkout. Use a temporary `SPRUNKI_RELEASE_DIR` for tests. Never mark a real build uploaded during a test. Keep manual publication separate from ZIP creation.
- Keep `performance.mjs` instrumentation in disposable builds. `quest.mjs` uses the shared HTTPS port. Follow [the local switching rules](../AGENTS.md#switch-the-local-quest-build) before changing listeners. Keep certificate keys out of the checkout.

Run `npm test`, `npm run build`, `npm run test:hosted-build` and `npm run test:releases`. Add `test:dashboard` for history changes and `test:startup` and `test:performance` for bundle or benchmark changes.
