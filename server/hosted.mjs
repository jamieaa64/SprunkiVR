// Portable game server. Bind only to loopback behind a trusted HTTPS proxy
// which replaces Host and X-Real-IP. Never expose dist/ through a second route.
import { createServer } from 'node:http'
import { createReadStream, realpathSync } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import { extname, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import settings from '../vercel.json' with { type: 'json' }
import { relayConfig } from './relay-config.mjs'
import { siteAccess } from './site-access.mjs'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.js': 'text/javascript',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}
const headers = Object.fromEntries(
  settings.headers[0].headers.map(({ key, value }) => [key, value]),
)

export function hosted(env, connect) {
  const policy = relayConfig(env)
  const root = realpathSync('dist') + sep
  return createServer(async (req, res) => {
    const stop = (status) => {
      res.writeHead(status)
      res.end()
    }
    res.setHeader('Cache-Control', 'private, no-store')
    try {
      if (!/^[a-z0-9.-]+(:\d+)?$/i.test(req.headers.host) || !req.url.startsWith('/'))
        return stop(400)
      const url = new URL('https://' + req.headers.host + req.url)
      const reading = req.method === 'GET' || req.method === 'HEAD'
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        body: reading ? undefined : req,
        duplex: 'half',
      })
      const reply = await siteAccess(
        request,
        env,
        req.headers['x-real-ip'] || req.socket.remoteAddress,
        connect,
      )
      if (reply) {
        res.writeHead(reply.status, Object.fromEntries(reply.headers))
        res.end(Buffer.from(await reply.arrayBuffer()))
        return
      }
      if (!reading) return stop(405)
      const path = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)
      const file = await realpath(root + path)
      if (!file.startsWith(root) || !(await stat(file)).isFile()) return stop(404)
      res.writeHead(200, {
        ...headers,
        ...policy,
        'Content-Type': types[extname(file)] || 'application/octet-stream',
      })
      if (req.method === 'HEAD') return res.end()
      createReadStream(file)
        .on('error', () => res.destroy())
        .pipe(res)
    } catch (error) {
      stop(error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 400)
    }
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  hosted(process.env).listen(Number(process.env.PORT || 3000), '127.0.0.1')
