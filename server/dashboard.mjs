import { benchmark } from './performance.mjs'
import { execFile } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { localAddress } from '../src/social/transport.mjs'
import { history, markUploaded, releases, revision, validTarget } from '../scripts/release.mjs'

const run = promisify(execFile)
const normalize = (ip) => ip?.replace(/^::ffff:/, '').replace(/^::1$/, '127.0.0.1')
async function documents() {
  return [
    'README.md',
    ...(await readdir('docs', { recursive: true }))
      .filter((name) => name.endsWith('.md'))
      .sort()
      .map((name) => 'docs/' + name),
  ]
}

// Only installed by Vite's development server. A private Wi-Fi client may
// browse. Starting builds and writing history require the Mac itself.
export const dashboard = {
  name: 'local-dashboard',
  apply: 'serve',
  configureServer(server) {
    let building = false
    const perf = benchmark()
    server.middlewares.use('/__dev', async (req, res) => {
      const { localAddress: ip, localPort: port, remoteAddress } = req.socket
      const host = normalize(ip)
      const peer = normalize(remoteAddress)
      const mac = peer === host
      const send = (status, body, type = 'text/plain') => {
        res.writeHead(status, { 'Content-Type': type + '; charset=utf-8' })
        res.end(body)
      }
      const json = (data) => send(200, JSON.stringify(data), 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('X-Frame-Options', 'DENY')
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
      const allowed = [host, ...(host === '127.0.0.1' ? ['localhost'] : ['local.sprunkivr.org'])]
      const origin = (req.socket.encrypted ? 'https://' : 'http://') + req.headers.host
      if (
        !localAddress(host) ||
        !localAddress(peer) ||
        !allowed.some((h) => req.headers.host === h + ':' + port) ||
        (req.headers.origin && req.headers.origin !== origin)
      )
        return send(403, 'Local access only')
      try {
        const { pathname, searchParams } = new URL(req.url, origin)
        if (req.method === 'POST') {
          if (!mac || req.headers.origin !== origin || req.headers['x-sprunki'] !== 'dashboard')
            return send(403, 'Open the dashboard on the Mac to make changes')
          if (pathname === '/performance') {
            if (building || perf.running) return send(409, 'A build or performance test is running')
            void perf.start()
            return json(await perf.status())
          }
          if (pathname === '/build') {
            const target = searchParams.get('target')
            const version = searchParams.get('version')
            if (!validTarget(target, version)) return send(400, 'Select a game and a valid version')
            if (building || perf.running) return send(409, 'A build or performance test is running')
            building = true
            try {
              await run(process.execPath, ['scripts/release.mjs', target, version], {
                timeout: 180000,
                env: { ...process.env, NODE_ENV: 'production' },
              })
            } finally {
              building = false
            }
            return json(await history())
          }
          if (pathname === '/uploaded') {
            await markUploaded(searchParams.get('id'))
            return json(await history())
          }
        } else if (req.method === 'GET') {
          if (pathname === '/') {
            const html = await readFile('dev/dashboard.html', 'utf8')
            return send(200, await server.transformIndexHtml('/__dev/', html), 'text/html')
          }
          if (pathname === '/performance') return json(await perf.status())
          if (pathname === '/state') {
            const pkg = JSON.parse(await readFile('package.json', 'utf8'))
            return json({
              mac,
              building,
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
          if (pathname === '/zip' && mac) {
            const row = (await history()).find((item) => item.id === searchParams.get('id'))
            if (row) {
              res.setHeader('Content-Type', 'application/zip')
              res.setHeader('Content-Disposition', 'attachment; filename="' + row.file + '"')
              createReadStream(join(releases, row.file))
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
