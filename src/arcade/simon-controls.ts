import { dashboardAddress } from '../social/transport.mjs'
import { commandDetails, phrases } from './command-details'
import { releaseGraphics } from '../release-graphics'
import * as T from 'three'
import { commands, gallery as actions, galleryPages, groups, matchRoutine } from './commands.mjs'
import { floatingKeyboard, type Key } from './simon-keyboard'
import { spelling } from './simon-typing'
import { reviewPanel } from './simon-review'
import type { missedWords, sessionLog } from './missed.mjs'
import type { Star } from '../characters/actions'

export const names = { oren: 'Oren', pinki: 'Pinki' }
export const opposite = (star: Star): Star => (star === 'oren' ? 'pinki' : 'oren')

// Every input method submits through the same local command parser.
export function showControls(
  scene: T.Scene,
  misses: ReturnType<typeof missedWords>,
  session: ReturnType<typeof sessionLog>,
  submit: (text: string) => boolean,
  preview: (id: number | null, who: Star) => void,
  dismissError: () => void,
) {
  const panel = document.createElement('section')
  panel.id = 'says'
  panel.hidden = true
  panel.innerHTML = `
    <div class="says-brand">Simon <em>Says!</em></div>
    <form autocomplete="off">
      <div class="says-line">
        <label for="says-input">Simon says</label>
        <div class="says-entry">
          <input id="says-input" autocorrect="off" enterkeyhint="go" maxlength="120" autocapitalize="off" spellcheck="false">
          <span aria-hidden="true"></span>
        </div>
        <button id="says-clear" type="button">Clear</button>
        <button id="says-go">Go!</button>
      </div>
      <output aria-live="polite"></output>
    </form>
    <div class="says-dev-bar">
      <div class="says-options">
        <button id="says-keyboard" aria-controls="says-keys">Keyboard</button>
        <button id="says-examples" aria-expanded="false" aria-controls="says-ideas">Examples</button>
        <div id="says-ideas" hidden></div>
      </div>
      <button id="says-dev" aria-expanded="false" aria-controls="says-gallery" hidden>Cheats ▸</button>
      <button id="says-stop" hidden></button>
    </div>
    <span id="says-live" role="status"></span>
    <aside id="says-gallery" aria-label="Animation gallery">
      <h2><span class="says-heading"></span><button id="says-play" aria-label="Close Cheat tools and play Simon Says">Play ▸</button></h2>
      <div class="says-logs">
        <button id="says-record-misses" title="Save only unanswered words on this device until cleared"></button>
        <button id="says-missed">Misses</button>
        <button id="says-session">Session</button>
      </div>
      <div class="says-actors"><button id="says-aliases" aria-pressed="false">Show synonyms</button></div>
      <div class="says-find">
        <input id="says-search" type="search" placeholder="Search commands or groups" aria-label="Find an animation, group or synonym" autocomplete="off" autocorrect="off" spellcheck="false">
        <select id="says-jump" aria-label="Jump to command group"><option value="">Jump to…</option></select>
      </div>
      <div class="says-catalogue" tabindex="0" aria-label="All Simon Says commands and synonyms"></div>
      <strong></strong>
      <div class="says-details" tabindex="0"></div>
      <div class="says-transport"></div>
      <section class="says-history" hidden>
        <div class="says-tabs">
          <button id="says-tab-words">By word</button>
          <button id="says-tab-attempts">Failed attempts</button>
          <button id="says-tab-session">Session</button>
        </div>
        <div class="says-settings">
          <button id="says-record"></button><button id="says-assist"></button>
        </div>
        <ol></ol>
        <div class="says-history-note" role="status"></div>
        <div class="says-history-actions">
          <button id="says-back"></button><button id="says-erase"></button>
        </div>
      </section>
    </aside>`
  document.body.append(panel)
  const find = (s: string) => panel.querySelector<HTMLElement>(s)!
  const input = panel.querySelector('input')!
  const form = panel.querySelector('form')!
  function fitKeyboard() {
    const viewport = window.visualViewport
    if (!viewport) return
    if (panel.classList.contains('split-keys') && !form.hidden) {
      panel.style.bottom = ''
      panel.classList.remove('typing')
      return
    }
    const gap = innerHeight - viewport.height - viewport.offsetTop
    panel.style.bottom = Math.max(0, gap) + 'px'
    panel.classList.toggle('typing', viewport.height < innerHeight * 0.8)
  }
  const events = new AbortController()
  const { signal } = events
  window.visualViewport?.addEventListener('resize', fitKeyboard, { signal })
  window.visualViewport?.addEventListener('scroll', fitKeyboard, { signal })
  const message = find('output')
  const live = find('#says-live')
  const gallery = find('aside')
  const choices = find('.says-catalogue')
  const button = (where: HTMLElement, text: string, id: string, action: () => void) => {
    const el = document.createElement('button')
    el.type = 'button'
    el.id = 'says-' + id
    el.textContent = text
    el.onclick = action
    where.append(el)
    return el
  }
  const pressed = (el: HTMLElement, on: boolean) => el.setAttribute('aria-pressed', String(on))
  let star: Star = 'oren',
    dev = false,
    unlocked = false,
    current = actions[0].id,
    loop = true,
    page = 0,
    synonymPage = -1,
    immersive = false
  function go() {
    if (!input.value.trim()) return
    if (submit(input.value)) input.value = ''
    paint()
    if (!immersive && !document.body.classList.contains('deck-mode') && matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true })
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    go()
  }
  function edited() {
    message.textContent = ''
    dismissError()
    paint()
  }
  function clear() {
    input.value = ''
    edited()
    if (!immersive && input.inputMode !== 'none') input.focus({ preventScroll: true })
  }
  const typing = spelling(panel, input, edited, go, () => immersive, signal)
  const ideas = find('#says-ideas')
  const examples = find('#says-examples')
  const samples = ['Jump', 'Bunny', 'Pizza', 'Doctor', 'Wrap Presents']
  function tryExample(text: string) {
    input.value = text
    go()
  }
  for (const [i, text] of samples.entries())
    button(ideas, text, 'example-' + i, () => tryExample(text))
  examples.onclick = () => {
    ideas.hidden = !ideas.hidden
    examples.setAttribute('aria-expanded', String(!ideas.hidden))
  }
  let vrExamples = false
  const openDev = find('#says-dev')
  const play = find('#says-play')
  const stop = find('#says-stop')
  function stopRecording() {
    session.recording = session.recordingMisses = false
    stop.hidden = true
    paint()
  }
  stop.onclick = stopRecording
  find('#says-clear').onclick = clear
  input.oninput = edited
  input.onkeydown = (e) => e.stopPropagation()
  const actors = (['oren', 'pinki'] as const).map((id) =>
    button(find('.says-actors'), names[id], id, () => pick(current, id)),
  )
  const rows = groups.map((label) => {
    const group = document.createElement('section')
    const title = document.createElement('h3')
    title.textContent = label
    group.append(title)
    choices.append(group)
    return group
  })
  const buttons: HTMLButtonElement[] = []
  const aliases = find('#says-aliases')
  for (const cmd of actions) {
    const row = rows[groups.indexOf(cmd.group)]
    buttons[cmd.id] = button(row, cmd.name, 'cmd-' + cmd.id, () => pick(cmd.id))
    const terms = document.createElement('span')
    phrases(terms, cmd.aliases)
    buttons[cmd.id].after(terms)
  }
  aliases.onclick = () => {
    const on = choices.classList.toggle('with-synonyms')
    aliases.textContent = on ? 'Hide synonyms' : 'Show synonyms'
    pressed(aliases, on)
    choices.scrollTop = 0
  }
  const review = reviewPanel(gallery, misses, session, paint)
  const search = panel.querySelector<HTMLInputElement>('#says-search')!
  const searchNotice = document.createElement('div')
  searchNotice.setAttribute('role', 'status')
  choices.prepend(searchNotice)
  function filter() {
    const query = search.value.trim().toLowerCase()
    let first = -1
    let exact = -1
    for (const cmd of actions) {
      const terms = [cmd.name, cmd.group, ...cmd.aliases, ...cmd.related, cmd.description, cmd.purpose]
      const matches = terms.some((term) => term.toLowerCase().includes(query))
      buttons[cmd.id].hidden = !matches
      if (matches && first < 0) first = cmd.id
      if (cmd.name.toLowerCase() === query) exact = cmd.id
    }
    searchNotice.hidden = first !== -1
    if (first === -1) {
      // Audition a possible correction without enabling assistance in play.
      const suggestion = matchRoutine(query, true)
      if (suggestion.kind === 'close') {
        first = suggestion.moves[0]
        buttons[first].hidden = false
      }
      searchNotice.textContent =
        first < 0 ? 'No matching animation' : 'Closest match · ' + commands[first].name
    }
    for (const row of rows) row.hidden = !row.querySelector('button:not([hidden])')
    choices.scrollTop = 0
    if (exact >= 0 && exact !== current) pick(exact)
    else if (first >= 0 && buttons[current].hidden) pick(first)
  }
  const jump = panel.querySelector<HTMLSelectElement>('#says-jump')!
  groups.forEach((label, i) => jump.add(new Option(label, String(i))))
  jump.onchange = () => {
    const row = rows[Number(jump.value)]
    jump.value = ''
    search.value = ''
    filter()
    choices.scrollTop = row.offsetTop
  }
  search.oninput = filter
  search.onkeydown = (e) => e.stopPropagation()
  const bar = find('.says-transport')
  button(bar, 'Replay', 'replay', () => pick(current))
  const repeat = button(bar, 'Loop', 'loop', toggle)
  function toggle() {
    loop = !loop
    pressed(repeat, loop)
    if (loop) pick(current)
    else paint()
  }
  function pick(id: number, who = star) {
    current = id
    star = who
    const cmd = commands[current]
    page = galleryPages.findIndex((part) => part.entries.includes(cmd))
    actors.forEach((el, i) => pressed(el, i === (star === 'oren' ? 0 : 1)))
    buttons.forEach((el, i) => pressed(el, i === current))
    pressed(repeat, loop)
    find('strong').textContent = names[star] + '  •  ' + cmd.name + '  ·  ' + cmd.duration + 's'
    const details = find('.says-details')
    commandDetails(details, cmd)
    if (__LOCAL_DEV__ && dashboardAddress(location.hostname)) {
      const link = document.createElement('a')
      link.href = '/__dev/#animations/' + encodeURIComponent(cmd.name)
      link.textContent = 'Open in Dev tools ↗'
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      details.append(link)
    }
    details.scrollTop = 0
    preview(id, star)
    paint()
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1440
  canvas.height = 624
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const keys: Key[] = []
  const keyboard = floatingKeyboard(scene, map, keys)
  const ink = '#252048',
    white = '#fffaf0',
    yellow = '#ffe368',
    mint = '#72efd0'
  function pill(
    text: string,
    x: number,
    y: number,
    w: number,
    h: number,
    bg: string,
    click?: (() => void) | 'move',
    color = ink,
  ) {
    ctx.fillStyle = bg
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, Math.min(29, h / 3))
    ctx.fill()
    ctx.fillStyle = color
    ctx.font = '700 52px Fredoka,sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, x + w / 2, y + h / 2, w - 24)
    if (click) keys.push({ x, y, w, h, click })
  }
  function paint() {
    if (!immersive) return
    keys.length = 0
    ctx.clearRect(0, 0, 1440, 624)
    pill('', 0, 0, 1440, 624, ink)
    if (dev && review.view) {
      const log = review.view === 'session'
      pill('‹', 20, 20, 110, 90, white, () => review.turn(-1))
      pill('Misses', 145, 20, 270, 90, review.view === 'words' ? yellow : white, () =>
        review.show('words'),
      )
      pill('Attempts', 430, 20, 300, 90, review.view === 'attempts' ? yellow : white, () =>
        review.show('attempts'),
      )
      pill('Session', 745, 20, 285, 90, log ? yellow : white, () => review.show('session'))
      pill(review.page + 1 + ' / ' + review.pages, 1045, 20, 250, 90, mint)
      pill('›', 1310, 20, 110, 90, white, () => review.turn(1))
      if (log) {
        pill(
          session.recording ? 'Stop recording' : 'Start recording',
          20,
          124,
          690,
          83,
          mint,
          review.toggleRecording,
        )
        pill(
          'Close matches ' + (session.assist ? 'on' : 'off'),
          730,
          124,
          690,
          83,
          mint,
          review.toggleAssist,
        )
      } else
        pill(
          session.recordingMisses ? '● Stop recording misses' : 'Record misses on this device',
          20,
          124,
          1400,
          83,
          '#ffc3e8',
          review.toggleMisses,
        )
      if (!review.rows.length)
        pill(log ? 'No submissions yet' : 'No missed words yet.', 20, 228, 1400, 185, white)
      review.rows.forEach(([word, result], i) =>
        pill(word + ' ' + result, 20 + (i % 2) * 708, 220 + Math.floor(i / 2) * 75, 692, 65, white),
      )
      pill(review.confirming ? 'Cancel' : 'Animations', 20, 452, 650, 150, yellow, review.exit)
      if (review.rows.length)
        pill(
          review.confirming ? 'Yes, clear all' : 'Clear list',
          686,
          452,
          734,
          150,
          '#ffc3e8',
          review.erase,
        )
    } else if (dev && synonymPage >= 0) {
      const cmd = commands[current]
      const pages = Math.ceil(cmd.aliases.length / 6)
      const turn = (delta: number) => {
        synonymPage = (synonymPage + pages + delta) % pages
        paint()
      }
      pill('‹', 20, 20, 144, 100, white, () => turn(-1))
      pill(cmd.name + ' · Synonyms ' + (synonymPage + 1) + ' / ' + pages, 180, 20, 1080, 100, mint)
      pill('›', 1276, 20, 144, 100, white, () => turn(1))
      cmd.aliases
        .slice(synonymPage * 6, synonymPage * 6 + 6)
        .forEach((word, i) =>
          pill(
            word,
            20 + (i % 2) * 708,
            134 + Math.floor(i / 2) * 89,
            692,
            78,
            white,
            undefined,
            '#6335ab',
          ),
        )
      pill('Description', 20, 403, 355, 83, mint)
      pill(cmd.purpose, 389, 403, 1031, 83, white)
      pill('Animations', 20, 500, 1400, 104, yellow, () => {
        synonymPage = -1
        paint()
      })
    } else if (dev) {
      pill('‹', 20, 20, 144, 112, white, () => browse(-1))
      pill('Play', 180, 20, 195, 112, yellow, () => setGallery(false))
      pill(galleryPages[page].label, 390, 20, 530, 112, mint)
      pill('›', 936, 20, 144, 112, white, () => browse(1))
      pill(names[star] + '  ↻', 1096, 20, 324, 112, yellow, () => pick(current, opposite(star)))
      galleryPages[page].entries.forEach((c, i) =>
        pill(
          c.name,
          20 + (i % 3) * 471,
          148 + Math.floor(i / 3) * 151,
          456,
          135,
          c.id === current ? yellow : white,
          () => pick(c.id),
        ),
      )
      pill('Synonyms', 20, 452, 344, 150, white, () => {
        synonymPage = 0
        paint()
      })
      pill('Logs & session', 380, 452, 420, 150, '#ffc3e8', () => review.show('words'))
      pill('Replay', 816, 452, 294, 150, mint, () => pick(current))
      pill(loop ? 'Loop on' : 'Loop off', 1126, 452, 294, 150, loop ? yellow : white, toggle)
    } else {
      const feedback = !input.value && message.textContent
      const recording = session.recording || session.recordingMisses
      const field = 1040 - (recording ? 324 : 0) - (unlocked ? 190 : 0)
      pill(
        feedback || (input.value ? 'Simon says  •  ' + input.value.slice(-24) + '_' : ''),
        20,
        18,
        field,
        92,
        mint,
        'move',
      )
      if (!feedback && !input.value) {
        ctx.font = '700 35px Fredoka,sans-serif'
        ctx.fillText('Simon says', 20 + field / 2, 43)
        ctx.font = '600 28px Fredoka,sans-serif'
        ctx.fillText(input.placeholder, 20 + field / 2, 83, field - 28)
      }
      if (recording) pill('● Stop rec', field + 34, 18, 310, 92, '#ffc3e8', stopRecording)
      if (unlocked) pill('Cheats', 884, 18, 176, 92, yellow, () => setGallery(true))
      pill('✥  Move', 1074, 18, 346, 92, '#cec4ff', 'move')
      if (vrExamples) {
        samples.forEach((text, i) =>
          pill(text, 20 + (i % 3) * 470, 124 + Math.floor(i / 3) * 176, 458, 163, white, () => tryExample(text)))
      } else ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((row, j) => {
        // Each row starts half a key farther right, matching the touch pads.
        const offset = 20 + j * 70.5
        for (const [i, k] of [...row].entries())
          pill(k, offset + 141 * i, 124 + j * 119, 130, 108, white, () => type(k.toLowerCase()))
      })
      pill(vrExamples ? 'Keyboard' : 'Examples', vrExamples ? 960 : 1150, vrExamples ? 300 : 362,
        vrExamples ? 458 : 270, vrExamples ? 163 : 108, mint, () => { vrExamples = !vrExamples; paint() })
      pill('Clear', 20, 483, 318, 121, '#ffc3e8', clear)
      pill('Space', 354, 483, 366, 121, white, () => type(' '))
      pill('Delete', 736, 483, 268, 121, white, () => type(''))
      pill('Enter', 1020, 483, 400, 121, yellow, go)
    }
    map.needsUpdate = true
  }
  function browse(dir: number) {
    page = (page + galleryPages.length + dir) % galleryPages.length
    paint()
  }
  function type(k: string) {
    typing.insert(k)
  }
  function setGallery(on: boolean) {
    if (dev && !on) preview(null, star)
    if (on && !dev) loop = true
    dev = on
    vrExamples = false
    find('.says-options').hidden = dev
    synonymPage = -1
    input.blur()
    search.blur()
    message.textContent = live.textContent = ''
    gallery.hidden = !dev
    form.hidden = dev
    openDev.hidden = !unlocked || dev
    openDev.setAttribute('aria-expanded', String(dev))
    stop.hidden = dev || !(session.recording || session.recordingMisses)
    stop.textContent = (session.recording ? '● Recording' : '● Misses') + ' · Stop'
    typing.layout()
    fitKeyboard()
    if (dev) {
      search.value = ''
      filter()
      review.show()
      gallery.scrollTop = choices.scrollTop = 0
      pick(current)
      if (!immersive && matchMedia('(pointer:fine)').matches) play.focus({ preventScroll: true })
    } else {
      review.reset()
      panel.dataset.star = star
      input.placeholder = 'Type a word to tell ' + names[star] +
        ' what to do, like Jump, doctor, pizza, bunny or wrap presents'
      find('.says-entry span').textContent = input.placeholder
      if (!immersive && !document.body.classList.contains('deck-mode') && matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true })
    }
    paint()
  }
  openDev.onclick = () => setGallery(true)
  play.onclick = () => setGallery(false)
  return {
    start(who: Star, studio: boolean, available: boolean) {
      star = who
      unlocked = available || studio
      loop = true
      current = actions[0].id
      panel.hidden = false
      input.value = ''
      setGallery(studio)
    },
    get expanded() {
      return dev
    },
    announce(oren: string, pinki: string) {
      const parts = []
      if (oren) parts.push('Oren ' + oren)
      if (pinki) parts.push('Pinki ' + pinki)
      const text = parts.join(' • ')
      if (live.textContent !== text) live.textContent = text
    },
    feedback(line: string) {
      message.textContent = line
    },
    get splitKeys() {
      return !dev && panel.classList.contains('split-keys')
    },
    get repeating() {
      return dev && loop
    },
    stop() {
      dev = false
      keyboard.show(false)
      immersive = false
      panel.hidden = true
      review.reset()
      search.blur()
      input.value = ''
      input.blur()
      events.abort()
      panel.remove()
      releaseGraphics(scene, keyboard.board)
    },
    xr(on: boolean) {
      if (immersive === on) return
      keyboard.show(on)
      immersive = panel.hidden = on
      if (on) input.blur()
      paint()
    },
    point: keyboard.point,
    fingers: keyboard.fingers,
    release: keyboard.release,
    distance: keyboard.distance,
  }
}
