import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { cast } from './src/cast.mjs'

// Serve just the selected stems and icon states. Never expose the parent tree or copy
// Scratch assets into a distributable build.
function localBand(server) {
  const folder = resolve(process.env.SCRATCH_DIR || '../extracted')
  const file = resolve(folder, 'project.json')
  const tracks = new Map()
  const icons = new Map()
  if (existsSync(file)) {
    const { targets } = JSON.parse(readFileSync(file, 'utf8'))
    const costumes = targets.find((t) => t.name === 'Icons')?.costumes ?? []
    for (const [index, role] of cast.entries()) {
      const number = String(role.number).padStart(2, '0')
      for (const variant of ['a', 'b', 'c']) {
        const svg = costumes.find((c) => c.name === number + '-' + variant)?.md5ext
        if (/^[0-9a-f]{32}\.svg$/.test(svg) && existsSync(resolve(folder, svg))) {
          icons.set(index + '-' + variant + '.svg', resolve(folder, svg))
        }
      }
      const target = targets.find((t) => t.name === role.target)
      for (const phrase of [0, 1]) {
        const wav = target?.sounds[phrase]?.md5ext
        if (/^[0-9a-f]{32}\.wav$/.test(wav) && existsSync(resolve(folder, wav))) {
          tracks.set(index + '-' + phrase + '.wav', resolve(folder, wav))
        }
      }
    }
  }
  const ready = tracks.size === cast.length * 2 && icons.size === cast.length * 3
  console.log(ready ? 'Phase 1 · using local Scratch sounds' : 'Using built-in synths')
  server.middlewares.use('/band', (req, res) => {
    const key = req.url.slice(1)
    res.setHeader('Cache-Control', 'no-store')
    if (key === 'available') {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(ready))
    } else if (ready && icons.has(key)) {
      res.setHeader('Content-Type', 'image/svg+xml')
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox")
      res.end(readFileSync(icons.get(key)))
    } else if (ready && tracks.has(key)) {
      res.setHeader('Content-Type', 'audio/wav')
      res.end(readFileSync(tracks.get(key)))
    } else {
      res.statusCode = 404
      res.end()
    }
  })
}

export default defineConfig({
  plugins: [{ name: 'local-band', configureServer: localBand, configurePreviewServer: localBand }],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  build: { target: 'es2022' },
})
