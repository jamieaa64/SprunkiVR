import * as T from 'three'
import { bake, box, disk, group } from './common'
import { steamPowered } from './rail-engines.mjs'
import { cabAspect } from './rail-signalling.mjs'
import { aspects } from './rail-signals'
import { stoppingGuide } from './rail-panel'
import { glyph } from './rail-hud'
import { engine, careerFleet as fleet } from './rail-fleet.mjs'
import { metres, type service } from './valley.mjs'

// Both timetable services and imported journeys drive the same instruments.
export type CabReadout = Pick<ReturnType<typeof service>,
  'mph' | 'limit' | 'next' | 'automatic' | 'distance' | 'stage' | 'braking' | 'guide' | 'dock' | 'door'> & {
    line: { name: string; stations: string[]; span: number }
  }

const lampOrder = Object.keys(aspects)
const ink = '#102338', brass = '#ffbd55', cream = '#fff4d5'
const analogue = (id: string) => steamPowered(id) || id === 'heritage'

function surround(parent: T.Group, id: string) {
  const g = group(parent)
  const accent = engine(id)[3]
  const classic = analogue(id)
  const face = id === 'wood' ? '#934f32' : id === 'steam' ? '#3e302c' :
    id === 'heritage' ? '#6b2426' : id === 'mono' ? '#e0f8ff' : id === 'brick' ? '#2752b5' : '#32435a'
  const rim = classic ? brass : accent
  box(g, face, 0, 0.99, -3.619, 1.55, 0.595, 0.088)
  box(g, rim, 0, 1.28, -3.56, 1.53, 0.023, 0.03)
  box(g, rim, 0, 0.706, -3.56, 1.53, 0.029, 0.03)
  box(g, ink, 0, 0.998, -3.555, 0.49, 0.537, 0.06)
  for (const side of [-1, 1]) {
    const x = side * 0.727
    if (classic) {
      disk(g, rim, x, 1, -3.529, 0.029, 0.55)
      for (const y of [0.786, 1.197]) disk(g, '#d97932', x, y, -3.529, 0.044, 0.05)
      for (let i = 0; i < 6; i++)
        disk(g, rim, side * 0.256, 0.761 + i * 0.094, -3.54, 0.011, 0.016).rotation.x = Math.PI / 2
      if (id === 'wood') for (let i = 0; i < 8; i++)
        box(g, '#713d2d', side * 0.462, 0.777 + i * 0.064, -3.572, 0.39, 0.006, 0.008)
    } else if (id === 'brick') {
      for (let i = 0; i < 5; i++)
        disk(g, brass, x, 0.79 + i * 0.104, -3.546, 0.036, 0.087).rotation.x = Math.PI / 2
    } else {
      box(g, rim, x, 1, -3.55, 0.06, 0.544, 0.06)
      for (let i = 0; i < 7; i++)
        box(g, ink, x, 0.794 + i * 0.064, -3.51, 0.07, 0.021, 0.04)
      if (id === 'mono' || id === 'metro') {
        box(g, face, x, 0.93, -3.39, 0.108, 0.13, 0.44).rotation.x = 0.48
        box(g, accent, x, 0.981, -3.36, 0.068, 0.02, 0.39).rotation.x = 0.48
      }
    }
  }
  return bake(g)
}

// A single shared readout for the screen and headset. The texture is only
// uploaded when a displayed value changes, with distance rounded on approach.
export function instruments(train: T.Group) {
  const pilot = new Path2D(glyph.pilot), manual = new Path2D(glyph.wave)
  const surrounds = fleet.map(([id]) => surround(train, id))
  const face = document.createElement('canvas')
  face.width = 384
  face.height = 448
  const c = face.getContext('2d')!
  const map = new T.CanvasTexture(face)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const screen = new T.Mesh(new T.PlaneGeometry(0.455, 0.52), new T.MeshBasicMaterial({ map }))
  screen.position.set(0, 1, -3.51)
  train.add(screen)
  const text = (value: string, x: number, y: number, size: number, colour: string, width: number) => {
    c.font = 'bold ' + size + 'px Fredoka, sans-serif'
    c.textAlign = 'center'
    c.fillStyle = colour
    c.fillText(value, x, y, width)
  }
  const arc = (r: number, from: number, to: number, colour: string, width: number) => {
    c.beginPath()
    c.arc(192, 151, r, from, to)
    c.strokeStyle = colour
    c.lineWidth = width
    c.stroke()
  }
  let last = '', style = '', line = ''
  return (id: string, trip: CabReadout, active: boolean) => {
    if (style !== id) {
      style = id
      for (let i = 0; i < fleet.length; i++) surrounds[i].visible = fleet[i][0] === id
    }
    // The dial is visible through the cab door during a change of line.
    if (!active && last && line === trip.line.name) return
    line = trip.line.name
    const { mph, limit, next, automatic, distance, stage, braking } = trip
    const { stations, span } = trip.line
    const remaining = (span - distance) * metres
    const step = remaining > 100 ? 10 : 1
    const metresLeft = Math.round(remaining / step) * step
    const aspect = cabAspect(trip)
    const margin = trip.guide
    const key = [id, trip.line.name, mph, limit, next, automatic, metresLeft, stage, !!trip.door, braking, aspect, margin].join('/')
    if (key === last) return
    last = key
    const classic = analogue(id)
    const accent = classic ? brass : id === 'tube' ? '#ffbf51' : id === 'metro' ? '#c8aeff' : '#73f3e4'
    const over = mph > limit
    const dial = classic ? cream : '#091d30'
    const type = classic ? ink : '#f9ffff'
    c.fillStyle = '#08182a'
    c.fillRect(0, 0, 384, 448)
    c.fillStyle = dial
    c.beginPath()
    c.roundRect(0, 0, 384, 286, classic ? 72 : 22)
    c.fill()
    const angle = (value: number) => Math.PI * (0.85 + 1.3 * value / 60)
    const pointer = angle(mph)
    const middle = 1.5 * Math.PI
    arc(132, angle(0), angle(60), classic ? '#ae9566' : '#30475d', 17)
    arc(132, angle(limit), angle(60), '#ff5952', 17)
    if (!classic) arc(132, angle(0), pointer, over ? '#ffb557' : accent, 17)
    for (let i = 0; i <= 60; i += 5) {
      const a = angle(i)
      arc(112, a - 0.013, a + 0.013, type, i % 10 ? 8 : 15)
    }
    c.save()
    c.translate(192, 151)
    c.rotate(pointer - middle)
    c.fillStyle = classic ? '#c52c26' : '#ffbf49'
    c.beginPath()
    c.moveTo(-11, -87)
    c.lineTo(0, -149)
    c.lineTo(11, -87)
    c.fill()
    c.restore()
    c.fillStyle = '#203448'
    c.beginPath()
    c.roundRect(7, 9, 40, 108, 18)
    c.fill()
    for (const [i, colour] of lampOrder.entries()) {
      c.fillStyle = colour === aspect ? aspects[aspect] : '#091827'
      c.beginPath()
      c.arc(27, 30 + i * 33, 13, 0, Math.PI * 2)
      c.fill()
    }
    text(String(mph), 192, 176, 108, over ? '#ed413e' : type, 177)
    text('mph', 192, 216, 39, type, 100)
    c.fillStyle = 'white'
    c.beginPath()
    c.arc(320, 225, 43, 0, 2 * Math.PI)
    c.fill()
    c.lineWidth = 10
    c.strokeStyle = '#f13940'
    c.stroke()
    text(String(limit), 320, 241, 48, ink, 62)
    c.save()
    c.translate(37, 215)
    c.scale(2.4, 2.4)
    c.strokeStyle = classic ? ink : accent
    c.lineWidth = 2
    c.lineCap = c.lineJoin = 'round'
    c.stroke(automatic ? pilot : manual)
    c.restore()
    text(stations[next], 192, margin === undefined ? 348 : 330, margin === undefined ? 55 : 44, '#fff8e4', 370)
    if (margin !== undefined) stoppingGuide(c, margin, 192, 355, 324)
    const notice = trip.dock ? 'Dock' : margin !== undefined && margin <= 2 && mph > 0 ? 'Brake' : braking === 'Stop' ? 'Brake' : braking ? '↓ ' + braking :
      stage === 'boarding' ? 'Boarding' : stage === 'leaving' ? 'Alighting' : stage === 'docking' ? 'Docking' :
        trip.door ? 'Doors open' : Math.abs(metresLeft) + ' m' + (metresLeft < 0 ? ' past' : '')
    text(notice, 192, 421, 56, braking ? '#ff9965' : accent, 358)
    map.needsUpdate = true
  }
}
