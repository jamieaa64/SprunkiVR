import * as T from 'three'
import { commands, groups } from './commands.mjs'
import type { Star } from './simon-actor'

export const names = { oren: 'Oren', pinki: 'Pinki' }
export const opposite = (star: Star): Star => (star === 'oren' ? 'pinki' : 'oren')

// A real form uses the tablet keyboard. Inside WebXR the identical submission
// path is driven by an in-world QWERTY keyboard and the existing pointer rays.
export function showControls(
  scene: T.Scene,
  submit: (text: string) => void,
  preview: (id: number, who: Star) => void,
) {
  const panel = document.createElement('section')
  panel.id = 'says'
  panel.hidden = true
  panel.innerHTML = `
    <div class="says-brand">Simon <em>Says!</em></div>
    <form autocomplete="off">
      <div class="says-ideas"></div>
      <div class="says-line">
        <label for="says-input"></label>
        <input id="says-input" placeholder="Try jump, then pop" enterkeyhint="go" maxlength="120" autocapitalize="off" spellcheck="false">
        <button id="says-go">Go!</button>
      </div>
      <output aria-live="polite"></output>
    </form>
    <span id="says-live" role="status"></span>
    <aside aria-label="Animation gallery">
      <h2>Dev mode <small></small></h2>
      <div class="says-actors"></div>
      <div class="says-catalogue"></div>
      <strong></strong><p></p>
      <div class="says-transport"></div>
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
    immersive = false
  function go(text: string) {
    if (!text.trim()) return
    input.value = ''
    submit(text)
    if (!immersive && matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true })
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    go(input.value)
  }
  input.oninput = () => {
    message.textContent = ''
    paint()
  }
  input.onkeydown = (e) => e.stopPropagation()
  for (const name of ['Run', 'Jump', 'Dance', 'Pop', 'Surprise me']) {
    button(find('.says-ideas'), name, name.split(' ')[0].toLowerCase(), () => go(name))
  }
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
  find('small').textContent = commands.length + ' commands'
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
    find('p').textContent = 'Also try ' + cmd.aliases.join(', ')
    preview(id, star)
    paint()
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1440
  canvas.height = 624
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const keyboard = new T.Mesh(
    new T.PlaneGeometry(2.28, 0.988),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false }),
  )
  keyboard.position.set(0, 1.35, -1.22)
  keyboard.rotation.x = -0.79
  keyboard.renderOrder = 930
  keyboard.visible = false
  scene.add(keyboard)
  type Key = { x: number; y: number; w: number; h: number; click: () => void }
  let keys: Key[] = []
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
    click?: () => void,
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
    keys = []
    ctx.clearRect(0, 0, 1440, 624)
    pill('', 0, 0, 1440, 624, ink)
    if (dev) {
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
      pill(
        commands[current].name + ' · ' + commands[current].aliases.slice(0, 2).join(', '),
        20,
        452,
        780,
        150,
        white,
      )
      pill('Replay', 816, 452, 294, 150, mint, () => pick(current))
      pill(loop ? 'Loop on' : 'Loop off', 1126, 452, 294, 150, loop ? yellow : white, toggle)
    } else {
      pill(names[star] + '  •  ' + (input.value.slice(-34) + '_'), 20, 18, 1400, 92, mint)
      ;['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((row, j) => {
        const offset = 20 + (10 - row.length) * 70.5
        for (const [i, k] of [...row].entries())
          pill(k, offset + 141 * i, 124 + j * 119, 130, 108, white, () => type(k.toLowerCase()))
      })
      pill('Surprise me', 20, 483, 318, 121, '#ffc3e8', () => go('surprise me'))
      pill('Space', 354, 483, 366, 121, white, () => type(' '))
      pill('Delete', 736, 483, 268, 121, white, () => type(''))
      pill('Go!', 1020, 483, 400, 121, yellow, () => go(input.value))
    }
    map.needsUpdate = true
  }
  function browse(dir: number) {
    page = (page + groups.length + dir) % groups.length
    paint()
  }
  function type(k: string) {
    input.value = k ? (input.value + k).slice(0, 120) : input.value.slice(0, -1)
    paint()
  }
  const raycast = new T.Raycaster()
  function keyAt(ray: T.Ray) {
    if (!keyboard.visible) return
    raycast.ray.copy(ray)
    const hit = raycast.intersectObject(keyboard, false)[0]
    if (!hit?.uv) return
    const u = hit.uv.x * 1440,
      v = (1 - hit.uv.y) * 624
    return {
      distance: hit.distance,
      button: keys.find((k) => u >= k.x && u < k.x + k.w && v >= k.y && v < k.y + k.h),
    }
  }
  return {
    start(who: Star, studio: boolean) {
      star = who
      dev = studio
      loop = true
      fitKeyboard()
      panel.hidden = false
      input.value = message.textContent = live.textContent = ''
      gallery.hidden = !dev
      form.hidden = dev
      panel.dataset.star = star
      find('label').textContent = names[star]
      if (dev) {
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
      paint()
    },
    get repeating() {
      return dev && loop
    },
    stop() {
      keyboard.visible = immersive = false
      panel.hidden = true
      input.value = ''
      input.blur()
    },
    xr(on: boolean) {
      if (immersive === on) return
      keyboard.visible = immersive = panel.hidden = on
      if (on) input.blur()
      paint()
    },
    press(ray: T.Ray) {
      keyAt(ray)?.button?.click()
    },
    distance(ray: T.Ray) {
      return keyAt(ray)?.distance
    },
  }
}
