import { gameAssets } from './scripts/game-assets.mjs'
import { defineConfig } from 'vite'
import { pathToFileURL } from 'node:url'
import { releaseBoundary } from './scripts/release-boundary.mjs'
import { roomPlugin } from './server/local.mjs'
import vercel from './vercel.json' with { type: 'json' }

// Apply production restrictions to local tablet/Quest builds as well.
// Development uses Vite's own style injection and HMR WebSocket.
const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]))
const allowedHosts = ['local.sprunkivr.org']

export default defineConfig(async ({ command, isPreview, mode }) => {
  const hosted = !!(process.env.VERCEL || process.env.VERCEL_ENV)
  if (hosted && command === 'serve' && !isPreview)
    throw Error('Development server disabled on Vercel')
  const local = !hosted && command === 'serve' && !isPreview && mode === 'development'
  // Keep the dashboard out of the config bundle too. A hosted checkout can
  // build without the dashboard server or its client files on disk.
  const tools = local && (await import(pathToFileURL('server/dashboard.mjs').href)).dashboard
  return {
    define: {
      __GAME__: JSON.stringify('all'),
      __ITCH__: false,
      __LOCAL_DEV__: local,
    },
    appType: 'mpa',
    plugins: [roomPlugin, tools, gameAssets(), releaseBoundary],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      allowedHosts,
      headers: { 'Permissions-Policy': headers['Permissions-Policy'] },
    },
    preview: { headers, allowedHosts },
    build: { target: 'es2022' },
  }
})
