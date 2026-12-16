import { createHash, randomUUID } from 'node:crypto'
import { readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const limit = 1024 * 1024
const version = (text) => createHash('sha256').update(text).digest('hex')

function valid(items) {
  if (!Array.isArray(items)) return false
  const titles = new Set()
  for (const item of items) {
    if (!item || Object.keys(item).length !== 4) return false
    const { title, group, synonyms, description } = item
    if (typeof title !== 'string' || !title.trim() || /[\r\n]/.test(title)) return false
    if (typeof group !== 'string' || typeof description !== 'string') return false
    if (!Array.isArray(synonyms) || synonyms.some((s) => typeof s !== 'string')) return false
    const key = title.trim().toLowerCase()
    if (titles.has(key)) return false
    titles.add(key)
  }
  return true
}

// All requests share a fixed file. User-entered titles never become paths.
export function animationRequests(folder = 'dev/animation-requests') {
  const file = join(folder, 'pending.json')
  let writing = false
  async function load() {
    const text = await readFile(file, 'utf8')
    const items = JSON.parse(text)
    if (!valid(items)) throw Error('Check the entries in dev/animation-requests/pending.json')
    return { items, version: version(text) }
  }

  async function save(req, send, json) {
    if (req.headers['content-type']?.split(';')[0] !== 'application/json')
      return send(415, 'Expected a JSON list')
    const chunks = []
    let bytes = 0
    for await (const chunk of req) {
      bytes += chunk.length
      if (bytes > limit) return send(413, 'The list is too large to save')
      chunks.push(chunk)
    }
    let data
    try {
      data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      return send(400, 'Invalid JSON')
    }
    if (!valid(data?.items)) return send(400, 'Check the animation fields and duplicate titles')
    // A tab opened before an AI completed a request must not put it back.
    if (writing) return send(409, 'Another save is in progress. Please try again.')
    writing = true
    const tmp = join(folder, randomUUID() + '.tmp')
    try {
      const text = JSON.stringify(data.items, null, 2) + '\n'
      await writeFile(tmp, text, { flag: 'wx' })
      if ((await load()).version !== data.version)
        return send(409, 'The saved list changed. Copy any new ideas before reloading the list.')
      await rename(tmp, file)
      return json({ items: data.items, version: version(text) })
    } finally {
      writing = false
      await unlink(tmp).catch(() => {})
    }
  }
  return { load, save }
}
