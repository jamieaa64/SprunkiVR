// Keep only short attempts, no profiles, room codes or timestamps. Save a
// bounded list, with the most recently attempted phrase first for eviction.
const key = 'sprunkivr.simon.missed.1'
const limit = 100
const valid = /^[a-z]+(?: [a-z]+){0,4}$/
function normalise(text) {
  const word = text
    .trim()
    .toLowerCase()
    .replace(/^simon says\s+/, '')
    .replace(/[.?!]+$/, '')
    .replace(/\s+/g, ' ')
  return word.length <= 48 && valid.test(word) ? word : ''
}

export function missedWords(storage = () => localStorage) {
  /** @type {Map<string,number>} */
  let counts = new Map()
  let temporary = false

  function load() {
    if (temporary) return
    try {
      const raw = storage().getItem(key)
      counts = new Map()
      if (!raw || raw.length > 12000) return
      const rows = JSON.parse(raw)
      if (!Array.isArray(rows)) return
      for (const row of rows.slice(0, limit)) {
        if (!Array.isArray(row)) continue
        const [word, count] = row
        if (
          typeof word === 'string' &&
          word.length <= 48 &&
          valid.test(word) &&
          Number.isSafeInteger(count) &&
          count > 0
        )
          counts.set(word, count)
      }
    } catch {
      // A corrupt entry can be replaced. Blocked storage is handled on write.
    }
  }
  function save() {
    try {
      if (counts.size) storage().setItem(key, JSON.stringify([...counts]))
      else storage().removeItem(key)
      temporary = false
    } catch {
      temporary = true
    }
  }
  return {
    add(text) {
      const phrase = normalise(text)
      if (!phrase) return
      load()
      const next = Math.min(999999, (counts.get(phrase) ?? 0) + 1)
      counts.delete(phrase)
      counts = new Map([[phrase, next], ...[...counts].slice(0, limit - 1)])
      save()
    },
    list() {
      load()
      return [...counts].sort((a, b) => b[1] - a[1])
    },
    clear() {
      counts.clear()
      save()
    },
    get temporary() {
      return temporary
    },
  }
}
