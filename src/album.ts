import { cardStatus, packs, packNames, level, ranks } from './characters/packs.mjs'
import { castOffset, gamePacks, packFlags, selectedPacks } from './characters/lineup.mjs'
import type { Pack, CastPack } from './characters/resources'
import type { profiles } from './social/saves.mjs'

export const castNames = { ...packNames, 'oc-deluxe': 'OC Deluxe' }
export const castKeys = Object.keys(packFlags) as CastPack[]

type Target = {
  pressed?: boolean
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  action: () => void
}
const ink = '#252445',
  cream = '#fffaf0',
  gold = '#ffdf55',
  mint = '#73edcd'
const blanks = ['#fff0bf', '#e1f9ff', '#ede3ff', '#ffe2ea', '#daf7dc']
const pad = (n: number) => String(n).padStart(2, '0')

// Render once per selection. The very same surface and button coordinates
// are used for the headset, mouse, touch and keyboard.
export function albumView(book: ReturnType<typeof profiles>, change: () => void, back: () => void) {
  const sheet = document.createElement('canvas')
  sheet.width = 1200
  sheet.height = 744
  const stacked = document.createElement('canvas')
  stacked.width = 728
  stacked.height = 1130
  const narrow = matchMedia('(max-aspect-ratio:4/5)')
  const c = sheet.getContext('2d')!
  const images = new Map<string, HTMLImageElement>()
  const targets: Target[] = []
  let key: Pack = 'sprunki',
    index = 0,
    foil = false
  const panel = document.createElement('div')
  panel.id = 'card-album'
  panel.hidden = true
  document.querySelector('#choices')!.before(panel)
  narrow.addEventListener('change', () => {
    if (!panel.hidden) change()
  })
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    bg: string | CanvasGradient,
    line = 0,
  ) {
    c.fillStyle = bg
    c.strokeStyle = ink
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
    if (line) {
      c.lineWidth = line
      c.stroke()
    }
  }
  function label(
    text: string,
    x: number,
    y: number,
    w: number,
    size: number,
    color = ink,
    weight = 700,
  ) {
    c.font = weight + ' ' + size + 'px Fredoka,sans-serif'
    c.fillStyle = color
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillText(text, x, y, w)
  }
  function copy(text: string, y: number, size: number, lines: number) {
    let rows: string[] = []
    do {
      c.font = '600 ' + size + 'px Fredoka,sans-serif'
      rows = ['']
      for (const word of text.split(' ')) {
        const last = rows.length - 1
        const next = (rows[last] + ' ' + word).trim()
        if (c.measureText(next).width > 399) rows.push(word)
        else rows[last] = next
      }
      if (rows.length <= lines) break
      size--
    } while (size > 18)
    rows.forEach((line, i) =>
      label(line, 245, y + (i - (rows.length - 1) / 2) * (size + 3), 405, size, ink, 600),
    )
  }
  function portrait(i: number, x: number, y: number, s: number, dark = false) {
    const path =
      './' + (key === 'dino' ? 'dinosaurs' : 'sprunkis') + (dark ? '-night' : '') + '.webp'
    let img = images.get(path)
    if (!img) {
      img = new Image()
      images.set(path, img)
      img.onload = () => change()
      img.src = path
    }
    if (img.naturalWidth)
      c.drawImage(img, (i % 5) * 256, Math.floor(i / 5) * 256, 256, 256, x, y, s, s)
  }
  function button(
    id: string,
    text: string,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    action: () => void,
    size = 31,
  ) {
    box(x, y + 4, w, h, 22, ink)
    box(x, y, w, h, 22, color, 4)
    label(text, x + w / 2, y + h / 2 + 2, w - 24, size)
    targets.push({ id, label: text, x, y, w, h, action })
  }
  function pick(n: number) {
    index = n
    foil = false
    change()
  }
  const games =
    __GAME__ === 'all'
      ? [
          ['hop', 'Sprunki Jump'],
          ['blaster', 'Blaster'],
          ['city', 'City'],
          ['rail', 'Rail'],
        ]
      : [[__GAME__, 'Choose your cast']]
  let game = games[0][0]
  let mixing = false
  let lastPack = false
  function paint(permissions: number, available: number, shared: boolean) {
    const allowed = !!(permissions & packFlags[key])
    const saved = book.current.album,
      pack = packs[key]
    const count = allowed ? 20 : 19
    if (index >= count) index = 0
    const grade = (i: number) => cardStatus(saved, key, i)
    const owns = pack.slice(0, count).filter((card) => grade(card.index)).length
    const card = pack[index]
    const rare = allowed && grade(index) === 2
    const canFlip = allowed && !!grade(index) && (index !== 19 || key === 'sprunki')
    const dark = canFlip && foil
    const mask = selectedPacks(saved, available, game)
    const offset = castOffset(saved, game)
    const active = games.every(([id]) => selectedPacks(saved, available, id) === packFlags[key])
    targets.length = 0
    c.clearRect(0, 0, 1200, 744)
    box(7, 6, 1186, 728, 46, ink)
    box(17, 15, 1166, 709, 39, '#544396')
    const edge = c.createLinearGradient(20, 0, 460, 716)
    const edges = rare
      ? ['#ffeb7d', '#88ffe1', '#ffe7ff', '#ac92ff', '#ffde61']
      : grade(index)
        ? [gold, '#ffaf44', gold]
        : ['#c7c6ec', '#a1bce9']
    edges.forEach((s, i) => edge.addColorStop(i / (edges.length - 1), s))
    box(22, 18, 446, 704, 36, edge, 6)
    box(35, 30, 420, 680, 25, cream, 3)
    const grad = c.createLinearGradient(0, 42, 0, 314)
    grad.addColorStop(0, dark ? '#29203f' : card.color)
    grad.addColorStop(1, dark ? '#873756' : blanks[index % 5])
    box(45, 41, 400, 259, 18, grad)
    c.save()
    c.translate(245, 173)
    for (let j = 0; j < 12; j++) {
      c.rotate(Math.PI / 6)
      c.fillStyle = '#ffffff33'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(111, -13)
      c.lineTo(111, 13)
      c.fill()
    }
    c.restore()
    box(62, 268, 366, 13, 7, '#3d2d572b')
    portrait(index, 123, 46, 244, dark)
    box(54, 52, 85, 40, 18, ink)
    label((key === 'dino' ? 'D' : 'S') + pad(index + 1), 96, 73, 70, 25, cream)
    if (grade(index)) {
      box(337, 52, 99, 40, 18, rare ? '#6537aa' : ink)
      label(rare ? '✦ FOIL' : '✓ GOT IT', 386, 73, 86, 22, cream)
    }
    label(card.name, 245, 338, 391, 45)
    box(77, 370, 336, 43, 21, ink)
    label(card.part, 245, 393, 315, 27, cream)
    copy(card.story, 478, 26, 4)
    box(49, 542, 392, 86, 21, blanks[index % 5])
    copy(card.fact, 586, 25, 2)
    if (canFlip)
      button(
        'card-flip',
        dark ? '↶  Phase 1' : '↷  See Phase 2',
        65,
        640,
        360,
        52,
        mint,
        () => {
          foil = !foil
          change()
        },
        28,
      )
    else
      label(
        rare ? '✦ Special foil' : grade(index) ? '★  Collected' : 'Play to collect',
        245,
        666,
        360,
        29,
        rare ? '#6e379b' : ink,
      )
    if (mixing) {
      label('Game packs', 825, 64, 650, 43, cream)
      const width = 678 / games.length
      games.forEach(([id, title], i) => {
        button(
          'packs-' + id,
          title,
          493 + i * width,
          105,
          width - 14,
          68,
          game === id ? gold : cream,
          () => {
            game = id
            lastPack = false
            change()
          },
        )
        targets[targets.length - 1].pressed = game === id
      })
      const keys = castKeys.filter((k) => gamePacks(available, game) & packFlags[k])
      keys.forEach((k, i) => {
        const flag = packFlags[k]
        const on = !!(mask & flag)
        button(
          'mix-' + k,
          castNames[k] + (on ? '   ✓  On' : '   ·  Off'),
          493,
          194 + i * 94,
          664,
          84,
          on ? mint : cream,
          () => {
            lastPack = mask === flag
            if (!lastPack)
              book.setLineup((mask ^ flag) | (selectedPacks(saved, 7, game) & ~available), 0, game)
            change()
          },
        )
        targets[targets.length - 1].pressed = on
      })
      label(
        lastPack
          ? 'Keep at least one pack on.'
          : game === 'hop'
            ? 'Originals first. Dinosaurs can join from world 3.'
            : shared
              ? 'Co-op uses the host’s Sprunkis and dinosaurs.'
              : 'Choose the packs for this game.',
        825,
        502,
        656,
        25,
        gold,
      )
      const rotate = !shared && !!(mask & 4 || mask === 3)
      if (rotate) {
        button('next-cast', 'Next cast  ›', 493, 548, 313, 76, gold, () => {
          lastPack = false
          book.setLineup(
            mask,
            (offset + Math.floor(19 / keys.filter((k) => mask & packFlags[k]).length)) %
              (mask & 4 ? 44 : 19),
            game,
          )
          change()
        })
        label('Cast starts at #' + (offset + (offset >= 19 ? 2 : 1)), 980, 586, 314, 27, cream)
      }
      button('mix-done', 'Done', 493, 649, 664, 55, cream, () => {
        mixing = false
        change()
      })
    } else {
      for (const [i, k] of (['sprunki', 'dino'] as const).entries()) {
        button(
          'pack-' + k,
          packNames[k],
          489 + i * 245,
          30,
          230,
          67,
          key === k ? gold : cream,
          () => {
            key = k
            pick(0)
          },
          35,
        )
      }
      button('album-back', 'Back', 980, 30, 180, 67, cream, back)
      label(owns + ' / ' + count + ' collected', 660, 135, 335, 30, cream)
      const rank = level(saved.xp),
        next = ranks[rank]
      label(
        'Blaster rank ' + rank + ' · ' + saved.xp + (next ? ' / ' + next.at : '') + ' XP',
        995,
        135,
        347,
        28,
        mint,
      )
      for (const [i, entry] of pack.entries()) {
        const x = 492 + (i % 5) * 136,
          y = 163 + Math.floor(i / 5) * 103
        if (i === 19 && !allowed) {
          box(x, y, 124, 93, 18, '#3f317c')
          label('Phase 2', x + 62, y + 46, 112, 25, '#d6cfff')
          continue
        }
        box(x - 3, y - 3, 130, 99, 19, i === index ? gold : ink)
        box(x + 2, y + 2, 120, 89, 15, grade(i) ? blanks[i % 5] : '#c4bee2')
        if (i === index) box(x + 2, y + 2, 120, 89, 14, '#fff7ce')
        c.globalAlpha = grade(i) || i === index ? 1 : 0.61
        portrait(i, x + 30, y + 4, 64)
        c.globalAlpha = 1
        label(entry.name, x + 62, y + 78, 113, 20)
        if (grade(i)) {
          box(x + 89, y + 5, 28, 28, 13, grade(i) === 2 ? '#9e4ee9' : '#235c62')
          label(grade(i) === 2 ? '✦' : '✓', x + 103, y + 20, 24, 21, cream)
        }
        targets.push({
          id: 'card-' + i,
          label: entry.name,
          x,
          y,
          w: 124,
          h: 93,
          action: () => pick(i),
        })
      }
      label('Play a voice to collect it. Beat a zombie for a foil.', 827, 594, 657, 26, cream, 600)
      button(
        'equip-pack',
        (active ? '✓  ' : '') + packNames[key] + ' only · All games',
        493,
        628,
        328,
        69,
        active ? mint : gold,
        () => {
          book.equip(key)
          change()
        },
        33,
      )
      button('mix-packs', 'Game packs  ›', 839, 628, 318, 69, active ? gold : mint, () => {
        lastPack = false
        mixing = true
        change()
      })
    }
    const focus = document.activeElement?.id
    // The card sits above the grid on a phone. The VR panel keeps the
    // original landscape texture and hit targets regardless of mirroring.
    const mobile = narrow.matches
    const surface = mobile ? stacked : sheet
    if (mobile) {
      const m = stacked.getContext('2d')!
      m.clearRect(0, 0, 728, 1130)
      m.fillStyle = ink
      m.beginPath()
      m.roundRect(0, 0, 728, 1128, 33)
      m.fill()
      m.fillStyle = cream
      m.beginPath()
      m.roundRect(9, 9, 710, 390, 24)
      m.fill()
      m.drawImage(sheet, 44, 40, 402, 375, 18, 42, 336, 313)
      m.drawImage(sheet, 45, 418, 400, 284, 354, 69, 360, 256)
      m.drawImage(sheet, 472, 0, 728, 733, 0, 390, 728, 733)
    }
    panel.replaceChildren(surface)
    surface.setAttribute('role', 'img')
    surface.setAttribute(
      'aria-label',
      [card.name, card.part, card.story, card.fact, owns + ' collected'].join('. '),
    )
    for (const entry of targets) {
      const target = !mobile
        ? entry
        : entry.id === 'card-flip'
          ? { ...entry, x: 362, y: 257, w: 344, h: 75 }
          : { ...entry, x: entry.x - 472, y: entry.y + 390 }
      const b = document.createElement('button')
      b.id = target.id
      if (target.pressed !== undefined) b.setAttribute('aria-pressed', String(target.pressed))
      b.textContent = target.label
      b.onclick = target.action
      b.setAttribute('aria-label', target.label)
      const percent = (v: number, size: number) => (100 * v) / size + '%'
      Object.assign(b.style, {
        left: percent(target.x, surface.width),
        top: percent(target.y, surface.height),
        width: percent(target.w, surface.width),
        height: percent(target.h, surface.height),
      })
      panel.append(b)
      if (b.id === focus) b.focus({ preventScroll: true })
    }
  }
  return {
    sheet,
    panel,
    targets,
    paint,
    open() {
      mixing = false
      game = games[0][0]
      key = book.current.album.pack === 'dino' ? 'dino' : 'sprunki'
      index = 0
      foil = false
    },
  }
}
