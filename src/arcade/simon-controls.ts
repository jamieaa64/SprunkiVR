import * as T from 'three'
import { commands, groups, matchRoutine } from './commands.mjs'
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
  preview: (id: number, who: Star) => void,
  dismissError: () => void,
) {
  const panel = document.createElement('section')
  panel.id = 'says'
  panel.hidden = true
  panel.innerHTML = `
    <div class="says-brand">Simon <em>Says!</em></div>
    <form autocomplete="off">
      <div class="says-line">
        <label for="says-input"></label>
        <input id="says-input" placeholder="Spell a word" autocorrect="off" enterkeyhint="go" maxlength="120" autocapitalize="off" spellcheck="false">
        <button id="says-clear" type="button">Clear</button>
        <button id="says-go">Go!</button>
      </div>
      <output aria-live="polite"></output>
    </form>
    <button id="says-stop" hidden>● Recording · Stop</button>
    <span id="says-live" role="status"></span>
    <aside aria-label="Animation gallery">
      <h2>Dev mode <small></small><button id="says-session">Session</button></h2>
      <div class="says-actors"><button id="says-missed">Missed words</button></div>
      <input id="says-search" type="search" placeholder="Find an animation or synonym" aria-label="Find an animation or synonym" autocomplete="off" autocorrect="off" spellcheck="false">
      <div class="says-catalogue"></div>
      <strong></strong>
      <div class="says-details" tabindex="0"><p></p><p></p><p></p></div>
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
    const gap = innerHeight - viewport.height - viewport.offsetTop
    panel.style.bottom = Math.max(0, gap) + 'px'
    panel.classList.toggle('typing', viewport.height < innerHeight * 0.8)
  }
  window.visualViewport?.addEventListener('resize', fitKeyboard)
  window.visualViewport?.addEventListener('scroll', fitKeyboard)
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
    current = 0,
    loop = true,
    page = 0,
    synonymPage = -1,
    immersive = false
  function go() {
    if (!input.value.trim()) return
    if (submit(input.value)) input.value = ''
    paint()
    if (!immersive && matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true })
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
    if (!immersive) input.focus({ preventScroll: true })
  }
  const typing = spelling(panel, input, edited, go, () => immersive)
  const stop = find('#says-stop')
  function stopRecording() {
    session.recording = false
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
  const buttons = commands.map((c) =>
    button(rows[groups.indexOf(c.group)], c.name, 'cmd-' + c.id, () => pick(c.id)),
  )
  const review = reviewPanel(gallery, misses, session, paint)
  const search = panel.querySelector<HTMLInputElement>('#says-search')!
  const searchNotice = document.createElement('div')
  searchNotice.setAttribute('role', 'status')
  choices.prepend(searchNotice)
  function filter() {
    const query = search.value.trim().toLowerCase()
    let first = -1
    for (const cmd of commands) {
      const matches = [cmd.name, ...cmd.aliases, ...cmd.related, cmd.description, cmd.purpose].some(
        (term) => term.toLowerCase().includes(query),
      )
      buttons[cmd.id].hidden = !matches
      if (matches && first < 0) first = cmd.id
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
    if (first >= 0 && buttons[current].hidden) pick(first)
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
    page = groups.indexOf(cmd.group)
    actors.forEach((el, i) => pressed(el, i === (star === 'oren' ? 0 : 1)))
    buttons.forEach((el, i) => pressed(el, i === current))
    pressed(repeat, loop)
    find('strong').textContent = names[star] + '  •  ' + cmd.name + '  ·  ' + cmd.duration + 's'
    const details = find('.says-details')
    const [synonyms, action, nearby] = details.querySelectorAll('p')
    synonyms.textContent = 'Synonyms · ' + cmd.aliases.join(', ')
    action.textContent = cmd.purpose + '. ' + cmd.action
    nearby.textContent = 'Close matches only · ' + cmd.related.join(', ')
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
  ) {
    ctx.fillStyle = bg
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, Math.min(29, h / 3))
    ctx.fill()
    ctx.fillStyle = ink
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
      }
      if (!review.rows.length)
        pill(log ? 'No submissions yet' : 'No missed words yet.', 20, 228, 1400, 185, white)
      review.rows.forEach(([word, result], i) =>
        pill(
          word + ' ' + result,
          20 + (i % 2) * 708,
          (log ? 220 : 129) + Math.floor(i / 2) * (log ? 75 : 105),
          692,
          log ? 65 : 93,
          white,
        ),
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
      const pages = Math.ceil(cmd.aliases.length / 8)
      const turn = (delta: number) => {
        synonymPage = (synonymPage + pages + delta) % pages
        paint()
      }
      pill('‹', 20, 20, 144, 100, white, () => turn(-1))
      pill(cmd.name + ' · Synonyms ' + (synonymPage + 1) + ' / ' + pages, 180, 20, 1080, 100, mint)
      pill('›', 1276, 20, 144, 100, white, () => turn(1))
      cmd.aliases
        .slice(synonymPage * 8, synonymPage * 8 + 8)
        .forEach((word, i) =>
          pill(word, 20 + (i % 2) * 708, 134 + Math.floor(i / 2) * 89, 692, 78, white),
        )
      pill('Animations', 20, 500, 1400, 104, yellow, () => {
        synonymPage = -1
        paint()
      })
    } else if (dev) {
      pill('‹', 20, 20, 144, 112, white, () => browse(-1))
      pill('Dev mode  ·  ' + groups[page], 180, 20, 740, 112, mint)
      pill('›', 936, 20, 144, 112, white, () => browse(1))
      pill(names[star] + '  ↻', 1096, 20, 324, 112, yellow, () => pick(current, opposite(star)))
      commands
        .filter((c) => c.group === groups[page])
        .forEach((c, i) =>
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
      pill(
        feedback || names[star] + '  •  ' + input.value.slice(-24) + '_',
        20,
        18,
        session.recording ? 716 : 1040,
        92,
        mint,
      )
      if (session.recording) pill('● Stop rec', 750, 18, 310, 92, '#ffc3e8', stopRecording)
      pill('✥  Move', 1074, 18, 346, 92, '#cec4ff', 'move')
      ;['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((row, j) => {
        const offset = 20 + (10 - row.length) * 70.5
        for (const [i, k] of [...row].entries())
          pill(k, offset + 141 * i, 124 + j * 119, 130, 108, white, () => type(k.toLowerCase()))
      })
      pill('Clear', 20, 483, 318, 121, '#ffc3e8', clear)
      pill('Space', 354, 483, 366, 121, white, () => type(' '))
      pill('Delete', 736, 483, 268, 121, white, () => type(''))
      pill('Go!', 1020, 483, 400, 121, yellow, go)
    }
    map.needsUpdate = true
  }
  function browse(dir: number) {
    page = (page + groups.length + dir) % groups.length
    paint()
  }
  function type(k: string) {
    typing.insert(k)
  }
  return {
    start(who: Star, studio: boolean) {
      star = who
      dev = studio
      loop = true
      synonymPage = -1
      fitKeyboard()
      panel.hidden = false
      input.value = message.textContent = live.textContent = ''
      gallery.hidden = !dev
      form.hidden = dev
      panel.dataset.star = star
      find('label').textContent = names[star]
      typing.layout()
      stop.hidden = dev || !session.recording
      if (dev) {
        search.value = ''
        filter()
        review.show()
        choices.scrollTop = 0
        pick(0)
      } else if (matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true })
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
      keyboard.show(false)
      immersive = false
      panel.hidden = true
      review.reset()
      search.blur()
      input.value = ''
      input.blur()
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
