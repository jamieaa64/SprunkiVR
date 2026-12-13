import { defineConfig } from 'vite'
import { roomPlugin } from './server/local.mjs'
import vercel from './vercel.json'

// Apply production restrictions to local tablet/Quest builds as well.
// Development uses Vite's own style injection and HMR WebSocket.
const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]))

export default defineConfig({
  appType: 'mpa',
  plugins: [roomPlugin],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { headers },
  build: { target: 'es2022' },
})
