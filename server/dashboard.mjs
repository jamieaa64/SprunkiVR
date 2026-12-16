import { benchmark } from './performance.mjs'
import { animationRequests } from './animation-requests.mjs'
import { createReadStream } from 'node:fs'
import { readFile, readdir, lstat } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { dashboardAddress } from '../src/social/transport.mjs'
import { history, markUploaded, releases, revision } from '../scripts/release-history.mjs'

const normalize = (ip) => ip?.replace(/^::ffff:/, '').replace(/^::1$/, '127.0.0.1')
async function documents() {
  return [
    'README.md',
    ...(await readdir('docs', { recursive: true }))
      .filter((name) => name.endsWith('.md') && basename(name) !== 'AGENTS.md')
      .sort()
      .map((name) => 'docs/' + name),
  ]
}

function dashboardClient(req) {
  const { localAddress: ip, localPort: port, remoteAddress } = req.socket
  const host = normalize(ip)
  const peer = normalize(remoteAddress)
  const origin = (req.socket.encrypted ? 'https://' : 'http://') + req.headers.host
  if (
    !dashboardAddress(host) ||
    !dashboardAddress(peer) ||
    req.headers.host !== host + ':' + port ||
    (req.headers.origin && req.headers.origin !== origin)
  )
    return
  const mac = host === peer
  return { origin, mac, loopback: mac && host === '127.0.0.1' }
}

// Only installed by Vite's development server. A private Wi-Fi client may
// browse. Only the loopback dashboard can download archives created in Terminal.
export const dashboard = {
  name: 'local-dashboard',
  apply: 'serve',
  configureServer(server) {
    const perf = benchmark()
    const requests = animationRequests(process.env.SPRUNKI_ANIMATION_REQUEST_DIR)
    server.middlewares.use('/dev', (req, res, next) => {
      if (dashboardClient(req)) return next()
      res.writeHead(403, { 'Cache-Control': 'no-store' })
      res.end('Local access only')
    })
    server.middlewares.use('/__dev', async (req, res) => {
      const send = (status, body, type = 'text/plain') => {
        res.writeHead(status, { 'Content-Type': type + '; charset=utf-8' })
        res.end(body)
      }
      const json = (data) => send(200, JSON.stringify(data), 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('X-Frame-Options', 'DENY')
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
      const client = dashboardClient(req)
      if (!client) return send(403, 'Local access only')
      const { origin, mac, loopback } = client
      try {
        const { pathname, searchParams } = new URL(req.url, origin)
        if (req.method === 'POST') {
          if (!mac || req.headers.origin !== origin || req.headers['x-sprunki'] !== 'dashboard')
            return send(403, 'Open the dashboard on the Mac to make changes')
          if (pathname === '/animation-requests') return await requests.save(req, send, json)
          if (pathname === '/performance') {
            if (perf.running) return send(409, 'A performance test is running')
            void perf.start()
            return json(await perf.status())
          }
          if (pathname === '/uploaded') {
            await markUploaded(searchParams.get('id'))
            return json(await history())
          }
        } else if (req.method === 'GET') {
          if (pathname === '/animation-requests') return json(await requests.load())
          if (pathname === '/') {
            const html = await readFile('dev/dashboard.html', 'utf8')
            return send(200, await server.transformIndexHtml('/__dev/', html), 'text/html')
          }
          if (pathname === '/performance') return json(await perf.status())
          if (pathname === '/history') return json(await history())
          if (pathname === '/state') {
            const pkg = JSON.parse(await readFile('package.json', 'utf8'))
            return json({
              mac,
              checkout: loopback ? process.cwd() : undefined,
              releases: loopback ? releases : undefined,
              source: await revision(),
              builds: await history(),
              docs: await documents(),
              version: pkg.version,
              dependencies: pkg.dependencies,
              devDependencies: pkg.devDependencies,
            })
          }
          if (pathname === '/doc') {
            const file = searchParams.get('file')
            if ((await documents()).includes(file)) return send(200, await readFile(file))
          }
          if (pathname === '/zip') {
            if (!loopback || req.headers['sec-fetch-site'] !== 'same-origin')
              return send(403, 'Download from the local dashboard on this Mac')
            const row = (await history()).find((item) => item.id === searchParams.get('id'))
            if (row) {
              const path = join(releases, row.file)
              const info = await lstat(path).catch(() => null)
              if (!info?.isFile() || info.size !== row.bytes)
                return send(404, 'Local ZIP unavailable')
              res.setHeader('Content-Type', 'application/zip')
              res.setHeader('Content-Disposition', 'attachment; filename="' + row.file + '"')
              createReadStream(path)
                .on('error', () => res.destroy())
                .pipe(res)
              return
            }
          }
        }
        send(404, 'Not found')
      } catch (error) {
        send(500, (error.stderr || error.message).slice(0, 1800))
      }
    })
  },
}
