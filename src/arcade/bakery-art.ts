// Local pastry coordinates are shared by the cutter, icing mask and hit test.
export const icing = [
  '#fff8df',
  '#ffe12e',
  '#ff9638',
  '#ed3946',
  '#ff85be',
  '#e22c93',
  '#9952f0',
  '#3d76ee',
  '#38dced',
  '#48d87c',
  '#8e462b',
  '#40213d',
]
export const shapes = ['Round', 'Heart', 'Star', 'Flower']
export const sweets = ['Sprinkles', 'Cherry', 'Chocolate', 'Heart', 'Star', 'Flower']
export type Brush = { colour: number; size: number; topping: number }
export type Point = { x: number; y: number }
export const ink = '#50243b',
  cream = '#fff7df',
  pink = '#dc365f'
export type Pen = CanvasRenderingContext2D
export function dot(c: Pen, x: number, y: number, r: number, fill: string, h = r) {
  c.beginPath()
  c.ellipse(x, y, r, h, 0, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
}
export function tile(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke = ink,
  width = 4,
) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (width) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke()
  }
}
export function label(
  c: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  max: number,
  color = ink,
) {
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '700 ' + size + 'px Fredoka,sans-serif'
  c.fillText(text, x, y, max)
}
function cutter(n: number) {
  const p = new Path2D()
  if (n === 1) {
    p.moveTo(0, 255)
    p.bezierCurveTo(-38, 220, -270, 80, -270, -81)
    p.bezierCurveTo(-270, -244, -86, -282, 0, -155)
    p.bezierCurveTo(86, -282, 270, -244, 270, -81)
    p.bezierCurveTo(270, 80, 38, 220, 0, 255)
  } else if (n === 2 || n === 3) {
    const points = n === 2 ? 10 : 16
    for (let i = 0; i < points; i++) {
      const a = (i * Math.PI * 2) / points
      const r = i % 2 ? (n === 2 ? 161 : 203) : n === 2 ? 307 : 310
      const next = ((i + 1) * Math.PI * 2) / points
      const r2 = i % 2 ? (n === 2 ? 307 : 310) : n === 2 ? 161 : 203
      const x = Math.sin(a) * r,
        y = -Math.cos(a) * r
      const u = Math.sin(next) * r2,
        v = -Math.cos(next) * r2
      const k = n === 2 ? 0.15 : 0.5
      if (i === 0) p.moveTo(x * (1 - k) - u * k, y * (1 - k) + v * k)
      p.quadraticCurveTo(x, y, x * (1 - k) + u * k, y * (1 - k) + v * k)
      p.lineTo(x * k + u * (1 - k), y * k + v * (1 - k))
    }
  } else p.ellipse(0, 0, 252, n < 0 ? 194 : 252, 0, 0, Math.PI * 2)
  p.closePath()
  return p
}
const paths = [-1, 0, 1, 2, 3].map(cutter)
export function pastry(c: Pen, n: number) {
  c.save()
  const path = paths[n + 1]
  c.lineJoin = 'round'
  if (n === -1) {
    // Folded paper case with a fluted lip below the cake.
    c.fillStyle = '#b92554'
    c.strokeStyle = ink
    c.lineWidth = 9
    const sleeve = new Path2D('M-249 0L-178 276Q0 351 178 276L249 0Z')
    c.fill(sleeve)
    c.stroke(sleeve)
    for (let i = -7; i <= 7; i++) {
      const x = i / 7
      c.strokeStyle = i % 2 ? '#ff84aa' : '#fa466a'
      c.lineWidth = 20
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(224 * x, 32)
      c.lineTo(158 * x, 299 - 28 * x * x)
      c.stroke()
    }
  }
  c.strokeStyle = '#783719'
  c.lineWidth = 19
  c.save()
  c.translate(0, n < 0 ? 24 : 14)
  c.stroke(path)
  c.fillStyle = '#bb6226'
  c.fill(path)
  c.restore()
  c.strokeStyle = '#de8536'
  c.lineWidth = 15
  c.stroke(path)
  const gold = c.createLinearGradient(-60, -225, 60, 244)
  gold.addColorStop(0, '#fff0ac')
  gold.addColorStop(0.6, '#ffc671')
  gold.addColorStop(1, '#efa043')
  c.fillStyle = gold
  c.fill(path)
  c.clip(path)
  c.strokeStyle = '#ffe5a2'
  c.lineWidth = 11
  c.stroke(path)
  for (let i = 1; i < 185; i++) {
    const x = 272 * Math.sin(52.61 * i),
      y = 264 * Math.sin(i * 4.03)
    dot(c, x, y, 2 + (i % 4), '#ac55242b')
    dot(c, x - 1, y + 3, 1 + (i % 3), '#fffbd550')
  }
  c.restore()
}
export function topping(c: Pen, i: number, x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  c.scale(size / 32, size / 32)
  if (i === 0) {
    for (let j = 0; j < 9; j++) {
      c.rotate(2.4)
      tile(c, j * 3, -8, 7, 18, 3.5, icing[(j + 3) % 10], '#52203455', 1.5)
    }
  } else if (i === 1) {
    c.strokeStyle = '#693625'
    c.lineWidth = 5
    c.beginPath()
    c.moveTo(0, 2)
    c.quadraticCurveTo(-5, -21, 14, -32)
    c.stroke()
    dot(c, 11, -21, 13, '#4fa544', 6)
    dot(c, 0, 8, 24, '#ab123b')
    dot(c, -2, 5, 21, '#ff3147')
    dot(c, -10, -2, 6, '#ffdad8')
  } else if (i === 2) {
    c.rotate(-0.32)
    tile(c, -25, -25, 50, 52, 8, '#7b3e2a', '#4e2025', 5)
    for (const x of [-20, 2])
      for (const y of [-21, 1]) {
        tile(c, x, y, 18, 18, 4, '#b96842', '#4e2025', 2)
        tile(c, x + 2, y + 2, 13, 3, 1, '#ffd59f', ink, 0)
      }
  } else {
    c.scale(0.1, 0.1)
    const shape = paths[i - 1]
    c.lineWidth = 36
    c.strokeStyle = ['#bb235f', '#c57125', '#c394e2'][i - 3]
    c.stroke(shape)
    c.fillStyle = ['#ff72af', '#ffde27', '#fffaf3'][i - 3]
    c.fill(shape)
    if (i === 5) dot(c, 0, 0, 90, '#ffbd15')
    else dot(c, -85, -89, 36, '#fff9e0', 23)
  }
  c.restore()
}

// Each gesture is one layer. Flatten the oldest layers into a buffer so a long
// session never needs an unbounded stack of textures or a mesh per sprinkle.
export function icingPad() {
  const surface = document.createElement('canvas'),
    base = document.createElement('canvas')
  const side = 680
  for (const canvas of [surface, base]) canvas.width = canvas.height = side
  const c = surface.getContext('2d')!,
    old = base.getContext('2d')!
  type Layer = Brush & { marks: Point[] }
  const layers: Layer[] = []
  let shape = -1,
    current: Layer | undefined,
    last: Point | undefined,
    flattened = false
  const inside = (x: number, y: number) => c.isPointInPath(paths[shape + 1], x, y)
  function draw(ctx: Pen, layer: Layer, from = 0) {
    const { marks, colour, topping: i, size } = layer
    ctx.save()
    ctx.translate(side / 2, side / 2)
    ctx.clip(paths[shape + 1])
    if (i < 0) {
      const r = size
      // A round piping nozzle with a darker lower edge and a glossy ridge.
      const gradient = ctx.createRadialGradient(-r * 0.28, -r * 0.39, 0, 0, 0, r)
      gradient.addColorStop(0, '#ffffffa6')
      gradient.addColorStop(0.37, '#ffffff12')
      gradient.addColorStop(0.7, '#561c4608')
      gradient.addColorStop(1, '#57183582')
      for (let n = from; n < marks.length; n++) {
        const { x, y } = marks[n]
        ctx.save()
        ctx.translate(x, y)
        dot(ctx, 0, 0, r, icing[colour])
        ctx.fillStyle = gradient
        ctx.fill()
        ctx.restore()
      }
    } else
      for (let n = from; n < marks.length; n++)
        topping(ctx, i, marks[n].x, marks[n].y, i === 0 ? 38 : 32)
    ctx.restore()
  }
  function refresh() {
    c.clearRect(0, 0, side, side)
    c.save()
    c.translate(side / 2, side / 2)
    pastry(c, shape)
    c.restore()
    c.drawImage(base, 0, 0)
    for (const l of layers) draw(c, l)
  }
  function reset(next = shape) {
    shape = next
    current = last = undefined
    layers.length = 0
    flattened = false
    old.clearRect(0, 0, side, side)
    refresh()
  }
  function paint(x: number, y: number, brush?: Brush) {
    if (brush) {
      last = current = undefined
      if (!inside(x, y)) return false
      if (layers.length >= 48) {
        draw(old, layers.shift()!)
        flattened = true
      }
      current = { ...brush, marks: [] }
      layers.push(current)
    }
    if (!current) return false
    if (!inside(x, y)) {
      last = undefined
      return false
    }
    const { marks, size, topping } = current
    const start = marks.length
    if (start >= 2048) return false
    const gap = topping < 0 ? size * 0.31 : topping === 0 ? 44 : 64
    const distance = last ? Math.hypot(x - last.x, y - last.y) : 0
    if (last && distance < gap) return false
    const steps = Math.min(2048 - start, Math.max(1, Math.floor(distance / gap)))
    for (let i = 1; i <= steps; i++) {
      const u = last ? last.x + ((x - last.x) * i) / steps : x
      const v = last ? last.y + ((y - last.y) * i) / steps : y
      if (inside(u, v)) marks.push({ x: u, y: v })
    }
    last = marks.at(-1)
    draw(c, current, start)
    return true
  }
  reset()
  return {
    surface,
    paint,
    reset,
    get shape() {
      return shape
    },
    get decorated() {
      return flattened || !!layers.length
    },
    stop() {
      current = last = undefined
    },
    undo() {
      current = last = undefined
      layers.pop()
      refresh()
    },
  }
}
