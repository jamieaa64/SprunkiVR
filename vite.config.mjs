import { createReadStream, existsSync, readFileSync } from 'node:fs'
import { gameAssets, ocBank } from './scripts/game-assets.mjs'
import { defineConfig, loadEnv } from 'vite'
import purr from '@purrnet/vite'
import { pathToFileURL } from 'node:url'
import { releaseBoundary } from './scripts/release-boundary.mjs'
import { devToolsPlugin } from './server/local.mjs'
import { relayConfig } from './server/relay-config.mjs'
import vercel from './vercel.json' with { type: 'json' }

// Apply production restrictions to local tablet/Quest builds as well.
// Development uses Vite's own style injection and HMR WebSocket.
const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]))

// First Spike sends the route through window.opener. Match the hosted site's
// popup behaviour on opted-in loopback servers before Purr sets its defaults.
function railPopup(server) {
  server.middlewares.use((req, res, next) => {
    if (/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host) &&
        ['/', '/index.html', '/preview-unlock'].includes(req.url.split('?')[0]))
      res.setHeader('Cross-Origin-Opener-Policy', 'unsafe-none')
    next()
  })
}

export default defineConfig(async ({ command, isPreview, mode }) => {
  const hosted = !!(process.env.VERCEL || process.env.VERCEL_ENV)
  if (hosted && command === 'serve' && !isPreview)
    throw Error('Development server disabled on Vercel')
  const policy = relayConfig(loadEnv(mode, process.cwd(), ['VITE_PURRNET_', 'SPRUNKI_RELAY_ORIGINS']), !hosted)
  const builder = command === 'serve' && loadEnv(mode, process.cwd(), 'VITE_RAIL_BUILDER').VITE_RAIL_BUILDER
  const local = !hosted && command === 'serve' && !isPreview && mode === 'development'
  // Keep the dashboard out of the config bundle too. A hosted checkout can
  // build without the dashboard server or its client files on disk.
  const pack = new URL('./.local-packs/oc-deluxe/pack.json', import.meta.url)
  const manifest = local && existsSync(pack) ? JSON.parse(readFileSync(pack, 'utf8')) : null
  const files = new Set(manifest?.flatMap((c) => [
    ...c.poses,
    ...(c.motion ?? []).flatMap((phase) => phase?.frames.map((frame) => frame.file) ?? []),
  ]))
  const assets = manifest && {
    name: 'review-pack-assets',
    configureServer(server) {
      server.middlewares.use('/.local-packs/oc-deluxe', (req, res, next) => {
        const { localAddress, localPort } = req.socket
        const address = localAddress?.replace(/^::ffff:/, '')
        const host = req.headers.host
        const origin = (req.socket.encrypted ? 'https://' : 'http://') + host
        const localHost = address === '127.0.0.1' && host === 'localhost:' + localPort
        if (
          !['GET', 'HEAD'].includes(req.method) ||
          (!localHost && host !== address + ':' + localPort) ||
          (req.headers.origin && req.headers.origin !== origin)
        ) {
          res.writeHead(403).end()
          return
        }
        const file = req.url.slice(1)
        if (!files.has(file) || !/^[0-9a-f]{32}\.(svg|png)$/.test(file)) return next()
        const type = { svg: 'image/svg+xml', png: 'image/png' }
        res.setHeader('Content-Type', type[file.split('.')[1]])
        res.setHeader(
          'Content-Security-Policy',
          "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
        )
        res.setHeader('X-Content-Type-Options', 'nosniff')
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
        const stream = createReadStream(new URL(file, pack))
        stream.on('error', next)
        res.on('close', () => stream.destroy())
        stream.pipe(res)
      })
    },
  }
  const tools = local && (await import(pathToFileURL('server/dashboard.mjs').href)).dashboard
  return {
    define: {
      __GAME__: JSON.stringify('all'),
      __ITCH__: false,
      __LOCAL_DEV__: local,
      'import.meta.env.SPRUNKI_FEATURE_PREVIEW': process.env.VERCEL_ENV === 'preview',
      ...(local ? { __OC_BANK__: JSON.stringify(ocBank()) } : {}),
      __OC_DELUXE__: JSON.stringify(
        manifest?.map(({ poses, takes, motion }) => ({ poses, takes, motion })) ?? null,
      ),
    },
    appType: 'mpa',
    plugins: [
      builder && { name: 'rail-popup', enforce: 'pre', configureServer: railPopup, configurePreviewServer: railPopup },
      purr({ maxPlayers: 2, tickRate: 60, prediction: 'rollback', hostMigration: false, authenticator: './src/social/approval.ts' }),
      devToolsPlugin, assets, tools, gameAssets(), releaseBoundary,
    ].filter(Boolean),
    server: {
      host: '127.0.0.1',
      port: 5173,
      // Preserve Vite's defaults and prevent direct access to local source files.
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem}',
          '**/.git/**',
          '**/*.sb3',
          '**/.local-packs/**',
          '**/.agent/**',
          '**/.playwright-cli/**',
        ],
      },
      strictPort: true,
      headers: { 'Permissions-Policy': headers['Permissions-Policy'] },
    },
    preview: { headers: { ...headers, ...policy } },
    build: { target: 'es2022' },
  }
})
