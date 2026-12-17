import * as T from 'three'
import { gear, powers } from './blaster-rules.mjs'
import type { Button, Parts } from './common'
import { portrait, paintPortrait } from './portraits'
type Cards = Parts['pack']['cards']

type Ctx = CanvasRenderingContext2D
const ink = '#221c48'
function category(id: string) {
  return id.startsWith('voice') || id === 'all' || id === 'friends'
    ? 'cast'
    : gear.some((g) => g.id === id)
      ? 'gear'
      : Object.hasOwn(powers, id)
        ? 'boost'
        : id === 'open' || id === 'progression'
          ? 'mode'
          : 'play'
}
// A single drawing at two resolutions for the touch cards and the Quest panel.
function icon(c: Ctx, id: string, cards: Cards) {
  if (id.startsWith('voice')) {
    paintPortrait(c, cards[Number(id.slice(5))], 0, 0, 100)
    return
  }
  c.lineJoin = c.lineCap = 'round'
  function shape(path: string, fill: string, w = 5, stroke = ink) {
    const p = new Path2D(path)
    c.fillStyle = fill
    c.fill(p)
    if (w) {
      c.lineWidth = w
      c.strokeStyle = stroke
      c.stroke(p)
    }
  }
  function line(path: string, stroke: string, w: number) {
    c.strokeStyle = stroke
    c.lineWidth = w
    c.stroke(new Path2D(path))
  }
  const yellow = '#ffde43',
    white = '#fffdec',
    cyan = '#52e1ff'
  if (id === 'boots') {
    line('M5 45H28 M12 58H22 M8 71H17', '#ff9141', 6)
    shape('M42 17H78L61 50Q94 52 94 75H22Z', '#985bea')
    shape('M21 71H94L90 83H17Z', cyan)
    shape('M10 19L56 35L38 60L29 48L18 43Z', white)
    line('M56 48L70 57 M49 57L58 63', yellow, 5)
  } else if (id === 'heart') {
    shape('M50 88Q6 58 6 33C6 9 37 4 50 25C63 4 94 9 94 33Q94 58 50 88Z', '#ff457b')
    line('M39 46H61 M50 35V57', white, 8)
  } else if (id === 'chord') {
    shape(
      'M27 63V24L81 10V63C81 83 48 84 48 68Q48 53 69 56V33L39 41V71C39 92 7 95 7 78Q7 63 27 63Z',
      cyan,
    )
  } else if (id === 'tempo') {
    shape('M49 6L83 6L59 39H86L24 94L40 54H12Z', yellow)
    line('M8 25H27 M10 37H20', '#ff7433', 6)
  } else if (id === 'chopper') {
    line('M17 83L85 15', ink, 20)
    line('M33 67L85 15', '#ff5cd8', 14)
    line('M33 67L85 15', white, 6)
    line('M16 57L43 84', ink, 14)
    line('M16 57L43 84', yellow, 6)
  } else {
    const style = gear.find((g) => g.id === id)
    if (!style) return
    const tint = style.color
    const count = id === 'spread' ? 3 : id === 'rapid' ? 2 : 1
    for (let k = 0; k < count; k++) {
      c.save()
      c.translate(56, 48)
      c.rotate(-0.4 + (k - (count - 1) / 2) * 0.48)
      line('M-3 0H29', ink, 17)
      line('M-3 0H28', tint, 9)
      c.restore()
    }
    shape('M21 53L43 51L34 89L11 84Z', '#7758cc')
    shape('M5 41L47 23L65 58L22 70Z', tint)
    line('M20 46L41 37', white, 7)
  }
}
export function blasterButton(el: HTMLButtonElement, id: string, cards: Cards) {
  const type = category(id)
  el.dataset.kind = type
  if (id === 'friends') el.disabled = true
  if (type === 'play' || type === 'mode' || id === 'all' || id === 'friends') return
  if (type === 'cast') {
    const name = document.createElement('span')
    const label = el.firstChild!
    name.textContent = label.textContent
    name.style.maxWidth = '100%'
    name.style.whiteSpace = 'normal'
    label.replaceWith(name)
  }
  const pic = document.createElement('canvas')
  pic.width = pic.height = 160
  pic.setAttribute('aria-hidden', 'true')
  const c = pic.getContext('2d')!
  c.scale(1.6, 1.6)
  const image = type === 'cast' ? portrait(cards[Number(id.slice(5))]) : undefined
  if (image && !image.complete)
    image.addEventListener('load', () => icon(c, id, cards), { once: true })
  else icon(c, id, cards)
  el.prepend(pic)
}

export function blasterBoard(scene: T.Scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 1000
  const c = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const face = new T.Mesh(
    new T.PlaneGeometry(2, 1.25),
    new T.MeshBasicMaterial({ map, depthTest: false, depthWrite: false, fog: false }),
  )
  face.visible = false
  face.position.set(0, 2.15, -1.58)
  face.rotation.x = -0.28
  face.renderOrder = 923
  scene.add(face)
  let rects: { x: number; y: number; w: number; h: number; id: string }[] = []
  function draw(actions: Button[], title: string, cards: Cards) {
    rects = []
    const current = rects
    const pictures = actions
      .filter(([id]) => id.startsWith('voice'))
      .map(([id]) => portrait(cards[Number(id.slice(5))]))
    const loading = [...new Set(pictures)].filter((image) => !image.complete)
    if (loading.length) {
      void Promise.allSettled(loading.map((img) => img.decode())).then(() => {
        if (current === rects && loading.every((img) => img.complete)) draw(actions, title, cards)
      })
    }
    function label(value: string, x: number, y: number, w: number, size: number, colour = ink) {
      c.fillStyle = colour
      c.font = '700 ' + size + 'px Fredoka,sans-serif'
      c.fillText(value, x, y, w - 10)
    }
    c.fillStyle = ink
    c.fillRect(0, 0, 1600, 1000)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    label(title, 800, 59, 1500, 65, '#fff7b6')
    function row(list: Button[], y: number, h: number) {
      const cell = 1540 / list.length
      list.forEach(([id, text, selected], i) => {
        const x = 38 + i * cell,
          w = cell - 16,
          mid = x + w / 2
        rects.push({ x, y, w, h, id })
        c.fillStyle = selected ? '#ffda54' : '#f2efff'
        c.beginPath()
        c.roundRect(x, y, w, h, 25)
        c.fill()
        const [top, sub] = text.split('\n')
        const side = sub && id !== 'friends' ? Math.min(h * 0.6, w * 0.78) : 0
        if (side) {
          c.save()
          c.translate(mid - side / 2, y + 4)
          c.scale(side / 100, side / 100)
          icon(c, id, cards)
          c.restore()
        }
        const size = Math.min(50, h * 0.19)
        label(top, mid, sub ? y + h * 0.7 : y + h / 2, w, sub ? size : 43)
        if (sub) label(sub, mid, y + h * 0.89, w, size * 0.82, '#593e9d')
      })
    }
    const by = (key: string) => actions.filter(([id]) => category(id) === key)
    if (by('boost').length) {
      row(by('boost'), 133, 424)
      row(by('gear'), 598, 360)
    } else {
      const cast = by('cast')
      if (cast.length) {
        row(by('mode'), 116, 96)
        row(cast.slice(0, 10), 230, 206)
        row(cast.slice(10), 451, 206)
      }
      row(by('gear'), cast.length ? 677 : 194, cast.length ? 166 : 416)
      row(by('play'), cast.length ? 865 : 690, cast.length ? 109 : 208)
    }
    map.needsUpdate = true
  }
  const ray = new T.Ray(),
    inverse = new T.Matrix4(),
    plane = new T.Plane(new T.Vector3(0, 0, 1), 0)
  function hit(r: T.Ray, local: T.Vector3) {
    ray.copy(r).applyMatrix4(inverse.copy(face.matrixWorld).invert())
    if (!ray.intersectPlane(plane, local)) return ''
    const x = 800 * (local.x + 1),
      y = 500 - 800 * local.y
    if (x < 0 || x > 1600 || y < 0 || y > 1000) return ''
    return rects.find((b) => x > b.x && y > b.y && x < b.x + b.w && y < b.y + b.h)?.id ?? '-'
  }
  return { face, draw, hit }
}
