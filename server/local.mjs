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
import { loadEnv } from 'vite'
import { endpoint } from './invitations.mjs'
import { devToolsAccess } from './preview-access.mjs'

function localDevTools(server) {
  // Read only the server-side name. Never expose this through import.meta.env.
  const env = loadEnv(server.config.mode, server.config.envDir, 'SPRUNKI_PREVIEW_PASSWORD')
  const attempts = new Map()
  function allowAttempt(key) {
    const now = Date.now()
    for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k)
    if (!attempts.has(key)) {
      if (attempts.size >= 1024) return false
      attempts.set(key, { count: 0, until: now + 60000 })
    }
    return ++attempts.get(key).count <= 10
  }
  server.middlewares.use('/api/dev-tools', async (req, res) => {
    try {
      const host = req.headers.host ?? req.headers[':authority']
      const url = (req.socket.encrypted ? 'https://' : 'http://') + host + '/api/dev-tools'
      const headers = new Headers()
      for (const key of ['origin', 'content-type', 'content-length'])
        if (req.headers[key]) headers.set(key, req.headers[key])
      const request = new Request(url, {
        method: req.method,
        headers,
        body: req.method === 'POST' ? req : null,
        duplex: 'half',
      })
      const reply = await devToolsAccess(request, env, req.socket.remoteAddress, allowAttempt)
      res.writeHead(reply.status, Object.fromEntries(reply.headers))
    } catch {
      res.writeHead(400, { 'Cache-Control': 'private, no-store' })
    }
    res.end()
  })
}

// Vite, tablet and Quest can run in separate processes on the same Mac.
// Only the invitation is shared. Keep its short-lived files outside dist.
function localRoom(server) {
  localDevTools(server)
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
