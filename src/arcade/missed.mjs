// Keep only short attempts, no profiles, room codes or timestamps. Save a
// bounded list, with the most recently attempted phrase first for eviction.
const key = 'sprunkivr.simon.missed.1'
const limit = 100
const trailLimit = 500
const valid = /^[a-z]+(?: [a-z]+){0,4}$/
function normalise(text) {
  const word = text
    .trim()
    .toLowerCase()
    .replace(/^simon says\s+/, '')
    .replace(/[.?!]+$/, '')
    .replace(/[-'’\s]+/g, ' ')
    .trim()
  return word.length <= 48 && valid.test(word) && !word.includes('sprunkidev') ? word : ''
}

export function missedWords(storage = () => localStorage) {
  /** @type {Map<string,number>} */
  let counts = new Map()
  /** @type {string[]} */
  let trail = []
  let temporary = false

  function load() {
    if (temporary) return
    try {
      const raw = storage().getItem(key)
      counts = new Map()
      trail = []
      if (!raw || raw.length > 40000) return
      const saved = JSON.parse(raw)
      // Older versions stored counts alone. Don't invent history for those.
      const rows = Array.isArray(saved) ? saved : saved?.counts
      if (Array.isArray(saved?.trail))
        trail = saved.trail
          .slice(0, trailLimit)
          .filter((word) => typeof word === 'string' && word.length <= 48 && valid.test(word))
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
      if (counts.size) storage().setItem(key, JSON.stringify({ counts: [...counts], trail }))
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
      trail.unshift(phrase)
      if (trail.length > trailLimit) trail.pop()
      const next = Math.min(999999, (counts.get(phrase) ?? 0) + 1)
      counts.delete(phrase)
      counts = new Map([[phrase, next], ...[...counts].slice(0, limit - 1)])
      save()
    },
    list() {
      load()
      return [...counts].sort((a, b) => b[1] - a[1])
    },
    recent() {
      load()
      return trail.slice()
    },
    clear() {
      trail = []
      counts.clear()
      save()
    },
    get temporary() {
      return temporary
    },
  }
}

// Deliberately in memory. Only submitted Simon commands from this tab, never
// key events, other players, Dev previews, profile input or room codes.
export function sessionLog() {
  /** @type {[string,string][]} */
  const entries = []
  return {
    recording: false,
    recordingMisses: false,
    assist: false,
    entries,
    add(text, kind, result) {
      if (!this.recording) return
      const value = text.trim()
      if (
        !/^[a-z][a-z ,!?'-]*(?: [1-8](?: times)?[a-z ,!?'-]*)?[.!?]*$/i.test(value) ||
        value.length > 120 ||
        /sprunkidev/i.test(value)
      )
        return
      entries.unshift([value, kind === 'miss' ? 'Miss' : (kind === 'close' ? '≈ ' : '') + result])
      if (entries.length > 200) entries.pop()
    },
    clear() {
      entries.length = 0
    },
  }
}
