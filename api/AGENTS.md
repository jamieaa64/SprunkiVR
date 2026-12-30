# Hosted entry points

Check [middleware](../middleware.js) when changing routes. Keep the preview PIN, sign-in limits and one-time passes separate from multiplayer. Keep secrets and tickets out of logs, client assets and errors.

The browsers connect directly to [Cheetah’s relay](../docs/hosting.md#multiplayer). Keep room codes private and preserve host approval. Game traffic and saves stay out of the website API and Redis.

Run `npm test` and build, then `npm run test:hosts` and `npm run test:relay`. Use disposable local services. See [hosting](../docs/hosting.md) for the separate deployed checks.
