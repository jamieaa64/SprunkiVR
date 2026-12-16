import { defineConfig } from 'vite'
import { dashboard } from './server/dashboard.mjs'
import { roomPlugin } from './server/local.mjs'
import vercel from './vercel.json'

// Apply production restrictions to local tablet/Quest builds as well.
// Development uses Vite's own style injection and HMR WebSocket.
const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]))
const allowedHosts = ['local.sprunkivr.org']

export default defineConfig({
  define: { __GAME__: JSON.stringify('all'), __ITCH__: false },
  appType: 'mpa',
  plugins: [roomPlugin, dashboard],
  server: {
    watch: { ignored: ['**/.releases/**'] },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.releases/**'] },
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    allowedHosts,
    headers: { 'Permissions-Policy': headers['Permissions-Policy'] },
  },
  preview: { headers, allowedHosts },
  build: { target: 'es2022' },
})
