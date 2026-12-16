import * as T from 'three'
import {
  cream,
  dot,
  icing,
  ink,
  label,
  pastry,
  pink,
  shapes,
  sweets,
  tile,
  topping,
  type Brush,
  type Pen,
} from './bakery-art'

export function helpWanted(room: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 352
  const c = canvas.getContext('2d')!
  tile(c, 9, 9, 750, 334, 60, '#f99f44', ink, 15)
  tile(c, 23, 24, 722, 288, 49, cream, pink, 14)
  c.save()
  c.translate(142, 139)
  c.scale(0.37, 0.37)
  pastry(c, -1)
  for (let j = 0; j < 4; j++)
    dot(c, 0, 27 - j * 49, 207 - 42 * j, j % 2 ? '#ff7698' : '#ef416b', 80 - j * 8)
  topping(c, 1, 0, -189, 68)
  c.restore()
  label(c, 'Help', 476, 100, 140, 400)
  label(c, 'wanted', 490, 226, 146, 466, pink)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const card = new T.Mesh(
    new T.PlaneGeometry(2.29, 1.05),
    new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.35 }),
  )
  card.name = 'Help wanted sign'
  card.position.set(0, 2.04, -2.89)
  room.add(card)
}

export const wide = {
  w: 1320,
  h: 800,
  plateX: 566,
  plateY: 348,
  r: 309,
  workerX: 142,
  workerY: 286,
  workerSize: 163,
}
export const tall = {
  w: 720,
  h: 1260,
  plateX: 360,
  plateY: 482,
  r: 253,
  workerX: 110,
  workerY: 208,
  workerSize: 110,
}
export type Layout = typeof wide
type Hit = { id: string; x: number; y: number; w: number; h: number }
export function counterArt(
  c: Pen,
  layout: Layout,
  shape: number,
  brush: Brush,
  reply: string,
  sent: number,
) {
  const portrait = layout === tall
  const { w, h, plateX: x, plateY: y, r, workerX, workerY } = layout
  c.clearRect(0, 0, w, h)
  const hits: Hit[] = []
  c.save()
  tile(c, 5, 5, w - 10, h - 10, 43, '#ffeab7', ink, 9)
  c.clip()
  c.fillStyle = '#ff947636'
  for (let j = 0; j < w; j += 72) c.fillRect(j, 0, 36, h)
  for (let j = 0; j < h; j += 72) c.fillRect(0, j, w, 36)
  c.restore()
  function button(id: string, x: number, y: number, w: number, h: number, on = false, fill = cream) {
    hits.push({ id, x, y, w, h })
    tile(c, x, y + 4, w, h, 19, ink, ink, 4)
    tile(c, x, y, w, h, 19, on ? '#ffd740' : fill, ink, on ? 6 : 4)
  }
  function card(x: number, y: number, w: number, h: number) {
    tile(c, x, y, w, h, 28, '#fff9ea', '#b75d51', 4)
  }
  // Ceramic platter with a piped rim.
  dot(c, x, y + 10, r + 6, '#a64b5060')
  dot(c, x, y, r + 3, '#487586')
  dot(c, x, y, r, '#45c6b8')
  dot(c, x, y - 2, r - 13, '#fffdf3')
  dot(c, x, y, r - 34, '#ffedda')
  for (let i = 0; i < 56; i++)
    dot(
      c,
      x + (r - 23) * Math.cos((i * Math.PI) / 28),
      y + (r - 23) * Math.sin((i * Math.PI) / 28),
      3,
      '#faa486',
    )

  if (!portrait) card(23, 22, 238, 285)
  dot(c, workerX, workerY, portrait ? 71 : 78, '#a9613836', 12)
  tile(
    c,
    workerX - (portrait ? 90 : 105),
    portrait ? 18 : 35,
    portrait ? 180 : 210,
    51,
    25,
    '#ffe873',
    ink,
    4,
  )
  label(c, reply, workerX, portrait ? 43 : 60, portrait ? 27 : 30, portrait ? 164 : 194)
  for (let i = 0; i < 2; i++) {
    const bx = portrait ? 222 + i * 242 : 32,
      by = portrait ? 25 : 327 + i * 99
    const bw = portrait ? 225 : 222,
      bh = portrait ? 79 : 82
    button(i ? 'biscuit' : 'cupcake', bx, by, bw, bh, i ? shape >= 0 : shape < 0)
    c.save()
    c.translate(bx + 43, by + bh / 2 - (i ? 0 : 6))
    c.scale(0.117, 0.117)
    pastry(c, i ? 0 : -1)
    c.restore()
    label(c, i ? 'Biscuit' : 'Cupcake', bx + 144, by + bh / 2, 31, 141)
  }
  shapes.forEach((name, i) => {
    const bx = portrait ? 224 + i * 119 : 34 + (i % 2) * 117,
      by = portrait ? 124 : 525 + Math.floor(i / 2) * 81
    button(name, bx, by, 101, portrait ? 71 : 64, i === shape)
    c.save()
    c.translate(bx + 51, by + 34)
    c.scale(0.109, 0.109)
    pastry(c, i)
    c.restore()
  })
  const rail = portrait ? 755 : 686
  const actions = ['back', 'undo', 'small', 'big', 'clear']
  const columns = portrait ? [24, 182, 318, 429, 540, 696] : [30, 266, 442, 578, 714, 872]
  actions.forEach((id, i) => {
    const bx = columns[i],
      bw = columns[i + 1] - bx - 10
    const on =
      brush.topping === -1 && (id === 'small' ? brush.size === 12 : id === 'big' && brush.size === 32)
    button(id, bx, rail, bw, 74, on, id === 'back' ? '#ffc2bf' : cream)
    if (id === 'small' || id === 'big') {
      dot(c, bx + bw / 2, rail + 37, id === 'small' ? 13 : 27, ink)
      dot(c, bx + bw / 2, rail + 37, id === 'small' ? 9 : 23, icing[brush.colour])
    } else label(c, ['‹ Back', 'Undo', '', '', 'Clear'][i], bx + bw / 2, rail + 37, 32, bw - 9)
  })
  const right = portrait ? 24 : 891
  const span = portrait ? 672 : 402
  if (!portrait) card(right, 25, span, 632)
  if (!portrait) label(c, 'Icing', 1092, 68, 42, 330, pink)
  const across = portrait ? 6 : 4
  const between = portrait ? 111 : 94
  icing.forEach((colour, i) => {
    const bx = right + (portrait ? 7 : 21) + (i % across) * between,
      by = (portrait ? 853 : 111) + Math.floor(i / across) * (portrait ? 95 : 91)
    const picked = brush.topping === -1 && brush.colour === i
    const mx = bx + (portrait ? 50 : 39),
      my = by + 37
    hits.push({ id: 'colour' + i, x: bx, y: by - 3, w: between - 5, h: 84 })
    if (picked) dot(c, mx, my, 44, ink)
    dot(c, mx, my, 39, picked ? '#ffdb44' : '#bf876d')
    dot(c, mx, my, 35, colour)
    dot(c, mx - 12, my - 16, 11, '#ffffffa0', 6)
    if (picked) {
      c.beginPath()
      c.moveTo(mx - 16, my)
      c.lineTo(mx - 3, my + 14)
      c.lineTo(mx + 18, my - 13)
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.strokeStyle = cream
      c.lineWidth = 15
      c.stroke()
      c.strokeStyle = ink
      c.lineWidth = 7
      c.stroke()
    }
  })
  if (!portrait) label(c, 'Toppings', 1092, 412, 40, 352, pink)
  sweets.forEach((name, i) => {
    const bx = right + (portrait ? 1 : 19) + (i % (portrait ? 6 : 3)) * (portrait ? 113 : 125),
      by = portrait ? 1051 : 455 + Math.floor(i / 3) * 93
    button('sweet' + i, bx, by, portrait ? 101 : 112, 76, brush.topping === i)
    topping(c, i, bx + (portrait ? 51 : 56), by + 36, 34)
  })
  const sendY = portrait ? 1150 : 681
  button('send', right, sendY, span, 84, false, '#56e7a9')
  label(c, sent ? 'Sent!  ★' : 'Send  ➜', right + span / 2, sendY + 42, 44, span - 35)
  return hits
}
