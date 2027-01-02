import * as T from 'three'
import type { driveRoute, readRoute } from './rail-route.mjs'
import { box } from './common'
import './rail-route-map.css'

const width = 480, height = 270
type Route = ReturnType<typeof readRoute>

// Draw the terrain once. The exported corridor only describes the two sides
// of the track, so leave the rest as grass rather than inventing towns.
function chart(route: Route) {
  const base = document.createElement('canvas')
  base.width = width
  base.height = height
  const c = base.getContext('2d')!
  const nodes = [route.first]
  for (const edge of route.path) nodes.push(edge.b)
  const east = nodes.map(n => n.at[0]), north = nodes.map(n => n.at[1])
  const x0 = Math.min(...east), x1 = Math.max(...east)
  const y0 = Math.min(...north), y1 = Math.max(...north)
  const scale = Math.min((width - 94) / (x1 - x0 || 1), (height - 98) / (y1 - y0 || 1))
  const x = (v: number) => Math.round(width / 2 + (v - (x0 + x1) / 2) * scale)
  const y = (v: number) => Math.round(height / 2 - (v - (y0 + y1) / 2) * scale)
  let seed = route.seed | 0
  const rand = (n: number) => Math.floor(((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 * n)
  function rect(tint: string, a: number, b: number, w: number, h: number) {
    c.fillStyle = tint
    c.fillRect(Math.round(a), Math.round(b), w, h)
  }
  for (let a = 0; a < width; a += 24) for (let b = 0; b < height; b += 24) {
    rect(['#9ab75c', '#a4bc64', '#9eb95d'][rand(3)], a, b, 24, 24)
    for (let i = 0; i < 4; i++) rect('#88a34d', a + rand(24), b + rand(24), 3, 2)
  }
  function landmark(kind: string, a: number, b: number) {
    if (kind === 'cropland') {
      rect('#c99943', a - 10, b - 9, 21, 18)
      for (let i = 0; i < 5; i++) rect('#f1cf68', a - 9 + i * 4, b - 8, 2, 15)
    } else if (kind === 'city') {
      for (const dx of [-7, 1, 8]) {
        const h = 8 + rand(10)
        rect('#604d3a', a + dx - 4, b - h, 9, h)
        rect('#f7dfa4', a + dx - 3, b - h + 2, 6, h - 3)
        rect('#b64c32', a + dx - 4, b - h, 8, 3)
        rect('#413c3a', a + dx - 2, b - h + 5, 2, 3)
      }
    } else if (kind === 'mountain' || kind === 'hill') {
      for (let i = 0; i < 12; i++) {
        rect('#776957', a - i, b + i * 2 - 16, i * 2 + 2, 2)
        rect(i < 4 ? '#fff6da' : '#d8b780', a - i, b + i * 2 - 16, i + 2, 2)
      }
    } else if (kind === 'woodland') {
      for (const dx of [-7, 6, 0]) {
        const foot = b + rand(10)
        rect('#634627', a + dx, foot - 7, 3, 8)
        for (let j = 0; j < 4; j++) {
          rect('#22563c', a + dx - j * 2, foot - 15 + j * 3, 3 + j * 4, 4)
          rect('#4f8840', a + dx - j * 2, foot - 15 + j * 3, 2 + j * 2, 3)
        }
      }
    } else if (kind === 'river' || kind === 'open water' || kind === 'beach') {
      rect('#479cca', a - 12, b - 12, 24, 24)
      rect('#8ad3dc', a - 7, b - 3, 9, 2)
    }
  }
  function stroke(colour: string, w: number, dash: number[] = []) {
    c.strokeStyle = colour
    c.lineWidth = w
    c.setLineDash(dash)
    c.stroke()
  }
  for (const channel of route.rivers) {
    c.beginPath()
    for (const [east, north] of channel) c.lineTo(x(east), y(north))
    stroke('#479cca', 5)
  }
  for (const t of route.path) {
    const a = x((t.a.at[0] + t.b.at[0]) / 2), b = y((t.a.at[1] + t.b.at[1]) / 2)
    for (const side of [-1, 1]) landmark(side < 0 ? t.left : t.right, a + side * t.dy * 26, b + side * t.dx * 26)
    if (t.structure === 'bridge') {
      c.beginPath()
      c.moveTo(a - t.dy * 29, b - t.dx * 29)
      c.lineTo(a + t.dy * 29, b + t.dx * 29)
      stroke('#367992', 25)
      stroke('#4faad6', 20)
      stroke('#95dfeb', 3, [8, 14])
    }
  }
  c.lineJoin = 'round'
  c.beginPath()
  for (const n of nodes) c.lineTo(x(n.at[0]), y(n.at[1]))
  stroke('#443127', 15, [3, 4])
  stroke('#29282a', 10)
  stroke('#f4e1b7', 6)
  stroke('#453d38', 3)
  for (const t of route.path) if (t.structure === 'tunnel') {
    c.beginPath()
    c.moveTo(x(t.a.at[0]), y(t.a.at[1]))
    c.lineTo(x(t.b.at[0]), y(t.b.at[1]))
    stroke('#514741', 17, [5, 3])
  }
  for (const n of nodes) if (n.station || n === route.first || n === route.final) {
    const a = x(n.at[0]), b = y(n.at[1])
    rect('#322a22', a - 10, b - 10, 20, 20)
    rect('#ffe282', a - 7, b - 7, 14, 14)
    rect('#bc4f30', a - 4, b - 4, 8, 8)
    if (n !== route.first && n !== route.final) continue
    const label = n.station ?? (n === route.first ? 'Origin' : 'Terminus')
    c.font = 'bold 19px monospace'
    const w = Math.min(190, c.measureText(label).width + 16)
    const left = Math.max(6, Math.min(width - w - 6, a - w / 2))
    const top = b < height / 2 || (b === height / 2 && n === route.first) ? b - 43 : b + 15
    rect('#243b35', left, top, w, 26)
    c.fillStyle = '#fff3ca'
    c.fillText(label, left + 8, top + 19, w - 16)
  }
  return { base, x, y }
}

export function routeMap(route: Route, train: T.Group[]) {
  const { base, x, y } = chart(route)
  const button = document.createElement('button')
  button.id = 'route-map'
  button.type = 'button'
  button.setAttribute('aria-label', 'Route map')
  button.setAttribute('aria-expanded', 'false')
  button.title = 'Expand route map (L)'
  const face = document.createElement('canvas')
  face.width = width
  face.height = height
  button.append(face)
  document.getElementById('game-bar')!.append(button)
  const c = face.getContext('2d')!
  const map = new T.CanvasTexture(face)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearFilter
  map.generateMipmaps = false
  const material = new T.MeshBasicMaterial({ map })
  function mount(car: T.Group, w: number, a: number, b: number, z: number, angle = 0) {
    const h = w * height / width
    const panel = new T.Mesh(new T.PlaneGeometry(w, h), material)
    panel.position.set(a, b, z)
    panel.rotation.y = angle
    car.add(panel)
    box(panel, '#142632', 0, 0, -.014, w + .028, h + .028, .022)
  }
  if (route.style !== 'pacific') mount(train[0], .396, -.4, 1.435, -3.48)
  for (const car of train.slice(1)) mount(car, 1.12, -.915, 1.47, 0, Math.PI / 2)
  function inside(value: boolean) {
    button.classList.toggle('mounted', value)
    toggle(false)
  }
  function toggle(expand = button.getAttribute('aria-expanded') !== 'true') {
    button.setAttribute('aria-expanded', String(expand))
    button.title = expand ? 'Shrink route map (L)' : 'Expand route map (L)'
  }
  // On touch, the click following a 3D panel tap can land on the map
  // we just opened. Only toggle for gestures that began on the button.
  let pressed = false
  button.onpointerdown = () => { pressed = true }
  button.onpointercancel = () => { pressed = false }
  button.onclick = event => {
    if (pressed || !event.detail) toggle()
    pressed = false
  }
  let last = ''
  function paint(trip: ReturnType<typeof driveRoute>) {
    const { edge } = route.sample(trip.distance)
    const offset = trip.distance - edge.start
    const a = x(edge.a.at[0] + offset * edge.dx), b = y(edge.a.at[1] + offset * edge.dy)
    const key = [a, b, trip.direction, edge.id].join('/')
    if (key === last) return
    last = key
    c.drawImage(base, 0, 0)
    c.save()
    c.translate(a, b)
    c.rotate(Math.atan2(-edge.dy * trip.direction, edge.dx * trip.direction))
    c.beginPath()
    c.moveTo(16, 0)
    c.lineTo(-10, -11)
    c.lineTo(-6, 0)
    c.lineTo(-10, 11)
    c.closePath()
    c.setLineDash([])
    c.lineWidth = 8
    c.strokeStyle = '#241d1b'
    c.stroke()
    c.lineWidth = 4
    c.strokeStyle = '#fff3c1'
    c.stroke()
    c.fillStyle = '#eb3b24'
    c.fill()
    c.restore()
    map.needsUpdate = true
    button.setAttribute('aria-label', 'Route map · ' + Math.round(100 * (trip.direction > 0 ? trip.distance / route.length : 1 - trip.distance / route.length)) + '% to ' + trip.destination())
  }
  return { toggle, inside, paint, close: () => button.remove() }
}
