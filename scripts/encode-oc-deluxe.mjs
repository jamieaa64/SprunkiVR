// Maintainer-only conversion of the already verified local import. The game
// and the web build never need the Scratch archive, original artwork or FFmpeg.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { encodeTrack } from './encode-track.mjs'

const root = '.local-packs/oc-deluxe/'
const source = JSON.parse(readFileSync(root + 'pack.json', 'utf8'))
if (source.length !== 45) throw Error('Import the reviewed OC Deluxe project first')
const bank = []
const recordings = new Set()
function asset(file, ext) {
  if (!/^[0-9a-f]{32}\.(wav|svg)$/.test(file) || !file.endsWith(ext)) throw Error('Invalid asset')
  const bytes = readFileSync(root + file)
  if (createHash('md5').update(bytes).digest('hex') !== file.slice(0, 32))
    throw Error('Changed asset ' + file)
  return bytes
}
mkdirSync('public/oc-deluxe', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.route('**/*', (route) => route.abort())
  for (const { number, name, part, color, icon, tracks } of source) {
    if (number !== bank.length + 1 || Boolean(icon) !== (number !== 20))
      throw Error('Unexpected slot')
    if (icon) {
      const svg = asset(icon, '.svg')
      const bitmap = await page.evaluate(
        async (url) => {
          const img = new Image()
          img.src = url
          await img.decode()
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 256
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, 256, 256)
          return canvas.toDataURL('image/webp', 0.97).split(',')[1]
        },
        'data:image/svg+xml;base64,' + svg.toString('base64'),
      )
      writeFileSync('public/oc-deluxe/' + number + '.webp', Buffer.from(bitmap, 'base64'))
    }
    const hashes = tracks.map((phase) =>
      phase.map((file) => {
        const hash = createHash('sha256').update(asset(file, '.wav')).digest('hex')
        encodeTrack(root + file, 'audio/' + hash + '.mp3')
        recordings.add(hash)
        return hash
      }),
    )
    bank.push({ number, name, part, color, tracks: hashes })
  }
} finally {
  await browser.close()
}
writeFileSync('src/characters/oc-bank.json', JSON.stringify(bank, null, 2) + '\n')
console.log(bank.length, 'slots and', recordings.size, 'unique tracks')
