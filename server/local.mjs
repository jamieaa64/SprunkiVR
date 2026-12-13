import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  statSync,
  unlinkSync,
  renameSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { endpoint } from './invitations.mjs'

// Vite, tablet and Quest can run in separate processes on the same Mac.
// Only the invitation is shared. Keep its short-lived files outside dist.
function localRoom(server) {
  const dir = join(tmpdir(), 'sprunkivr-rooms-' + (process.getuid?.() ?? 'local'))
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const store = {
    get(key) {
      try {
        return JSON.parse(readFileSync(join(dir, key), 'utf8'))
      } catch {
        return null
      }
    },
    set(key, value) {
      const tmp = join(dir, randomUUID())
      writeFileSync(tmp, JSON.stringify(value), { mode: 0o600, flag: 'wx' })
      renameSync(tmp, join(dir, key))
    },
    delete(key) {
      try {
        unlinkSync(join(dir, key))
      } catch {}
    },
  }
  function clean() {
    for (const key of readdirSync(dir)) {
      try {
        if ((store.get(key)?.expires ?? statSync(join(dir, key)).mtimeMs + 300000) < Date.now())
          store.delete(key)
      } catch {}
    }
  }
  clean()
  const timer = setInterval(clean, 30000).unref()
  server.httpServer?.once('close', () => clearInterval(timer))
  server.middlewares.use('/api/room', endpoint(store))
}
export const roomPlugin = {
  name: 'sprunkivr-rooms',
  configureServer: localRoom,
  configurePreviewServer: localRoom,
}
