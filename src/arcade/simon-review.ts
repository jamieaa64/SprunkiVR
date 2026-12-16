import type { missedWords, sessionLog } from './missed.mjs'
import { commands } from './commands.mjs'

export type Review = 'words' | 'attempts' | 'session'
export function reviewPanel(
  gallery: HTMLElement,
  misses: ReturnType<typeof missedWords>,
  session: ReturnType<typeof sessionLog>,
  paint: () => void,
) {
  const get = (selector: string) => gallery.querySelector<HTMLElement>(selector)!
  const history = get('.says-history')
  const entries = get('ol')
  const note = get('.says-history-note')
  const back = get('#says-back')
  const clear = gallery.querySelector<HTMLButtonElement>('#says-erase')!
  const record = get('#says-record')
  const assist = get('#says-assist')
  const recordMisses = get('#says-record-misses')
  let view: Review | undefined
  let confirming = false
  let results: [string, string][] = []
  let page = 0
  const tabs = { words: 'By word', attempts: 'Failed attempts', session: 'Session' }
  function show(next?: Review) {
    view = next
    confirming = false
    page = 0
    const words = misses.list()
    get('#says-missed').textContent = 'Misses · ' + words.length
    recordMisses.textContent = session.recordingMisses ? '● Stop misses' : 'Record misses'
    recordMisses.setAttribute('aria-pressed', String(session.recordingMisses))
    get('#says-session').textContent = session.recording ? '● Recording' : 'Session'
    get('.says-heading').textContent = view ? 'On this device' : 'All ' + commands.length + ' commands'
    history.hidden = !view
    gallery.classList.toggle('reviewing', !!view)
    entries.replaceChildren()
    results = []
    if (view) {
      const logging = view === 'session'
      results = logging
        ? session.entries.slice()
        : view === 'attempts'
          ? misses.recent().map((word) => [word, ''])
          : words.map(([word, n]) => [word, '×' + n])
      entries.setAttribute('aria-label', tabs[view])
      for (const id of Object.keys(tabs))
        get('#says-tab-' + id).setAttribute('aria-pressed', String(id === view))
      get('.says-settings').hidden = !logging
      record.textContent = session.recording ? 'Stop recording' : 'Record all'
      record.setAttribute('aria-pressed', String(session.recording))
      assist.textContent = 'Close matches ' + (session.assist ? 'on' : 'off')
      assist.setAttribute('aria-pressed', String(session.assist))
      for (const [word, result] of results) {
        const row = document.createElement('li')
        row.append(word)
        if (result) {
          const badge = document.createElement('b')
          badge.textContent = result
          row.append(badge)
        }
        entries.append(row)
      }
      entries.scrollTop = 0
      back.textContent = 'All commands'
      clear.disabled = !results.length && (logging || !words.length)
      clear.textContent = 'Clear list'
      note.textContent = logging
        ? 'Last 200 local submissions until reload. ≈ means a close match.'
        : !results.length
          ? session.recordingMisses
            ? 'No missed words yet.'
            : 'Select Record misses to save failed attempts here.'
          : misses.temporary
            ? 'Saved until reload only.'
            : view === 'attempts'
              ? 'Last 500 missed attempts, newest first.'
              : 'Most frequent first · All local profiles'
    }
    paint()
  }
  function erase() {
    if (clear.disabled) return
    if (confirming) {
      if (view === 'session') session.clear()
      else misses.clear()
      show(view)
      return
    }
    confirming = true
    note.textContent =
      view === 'session'
        ? 'Clear recorded submissions?'
        : 'Clear both missed lists for all profiles here?'
    back.textContent = 'Cancel'
    clear.textContent = 'Yes, clear'
    paint()
  }
  function toggleMisses() {
    session.recordingMisses = !session.recordingMisses
    show(view)
  }
  function toggleRecording() {
    session.recording = !session.recording
    show('session')
  }
  function toggleAssist() {
    session.assist = !session.assist
    show('session')
  }
  const exit = () => show(confirming ? view : undefined)
  get('#says-missed').onclick = () => show('words')
  get('#says-session').onclick = () => show('session')
  for (const tab of Object.keys(tabs) as Review[]) get('#says-tab-' + tab).onclick = () => show(tab)
  back.onclick = exit
  clear.onclick = erase
  recordMisses.onclick = toggleMisses
  record.onclick = toggleRecording
  assist.onclick = toggleAssist
  return {
    show,
    exit,
    erase,
    toggleRecording,
    toggleMisses,
    toggleAssist,
    get view() {
      return view
    },
    get confirming() {
      return confirming
    },
    get pages() {
      return Math.max(1, Math.ceil(results.length / 6))
    },
    get page() {
      return page
    },
    get rows() {
      return results.slice(page * 6, page * 6 + 6)
    },
    turn(d: number) {
      page = (page + d + this.pages) % this.pages
      paint()
    },
    reset() {
      results = []
      entries.replaceChildren()
      view = undefined
    },
  }
}
