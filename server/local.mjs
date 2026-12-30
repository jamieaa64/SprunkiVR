import { loadEnv } from 'vite'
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

export const devToolsPlugin = {
  name: 'sprunkivr-dev-tools',
  configureServer: localDevTools,
  configurePreviewServer: localDevTools,
}
