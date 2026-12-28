import { glyph } from './rail-hud'

// The cursor predicts where the first door will stop with one notch of
// braking. Share its scale and colour cues between the cab and tablet.
export function stoppingGuide(c: CanvasRenderingContext2D, margin: number, x: number, y: number, width: number) {
  c.save()
  c.translate(x, y)
  c.scale(width / 324, width / 324)
  c.fillStyle = '#53718d'
  c.fillRect(-162, -5, 324, 10)
  c.fillStyle = '#61ffa2'
  c.fillRect(-11, -11, 22, 22)
  c.fillStyle = margin < -2 ? '#ff8e63' : '#fff7ce'
  c.fillRect(-5 - margin * 4.35, -17, 10, 34)
  c.restore()
}

const settings = ['fastBrake', 'brake', 'neutral', 'go', 'faster', 'fastest']
const colours = ['#ff9089', '#ffbd85', '#edf2f8', '#9ae3d1', '#81dfbf', '#6eeab4']

// Dark rocker caps share a recessed surround. Only the legend and the
// narrow indicator change colour, leaving the dashboard finish visible.
const inks: Record<string, string> = {
  horn: '#ffda87', open: '#79ebbc', doors: '#ffbc63', shut: '#ff9389',
  lights: '#fff1a3', dark: '#465466', pilot: '#79ebbc', manual: '#a5b4c4',
}

function rocker(key: string, warn = false) {
  const colour = warn ? '#ffffff' : inks[key]
  const face = document.createElement('canvas')
  face.width = 252
  face.height = 132
  const c = face.getContext('2d')!
  function cap(inset: number, fill: string | CanvasGradient) {
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(inset, inset, face.width - inset * 2, face.height - inset * 2, 20 - inset)
    c.fill()
  }
  cap(0, '#08121f')
  cap(6, warn ? '#ffada0' : '#637486')
  const finish = c.createLinearGradient(0, 9, 0, 123)
  finish.addColorStop(0, warn ? '#ff4436' : '#475a70')
  finish.addColorStop(0.8, warn ? '#d50d23' : '#26394d')
  finish.addColorStop(1, warn ? '#940d26' : '#152334')
  cap(9, finish)
  c.lineCap = c.lineJoin = 'round'
  c.lineWidth = 11
  c.strokeStyle = '#101f32'
  c.beginPath()
  c.moveTo(206, 43)
  c.lineTo(206, 89)
  c.stroke()
  c.lineWidth = 7
  c.strokeStyle = colour
  c.stroke()
  c.translate(68, 26)
  c.scale(3.35, 3.35)
  c.lineWidth = 2.2
  c.strokeStyle = key === 'dark' ? '#a5b4c4' : colour
  c.stroke(new Path2D(glyph[key === 'manual' ? 'pilot' : key]))
  return face
}

// Print the six markings together on the plate, alongside the moving grip.
export const step = 0.083
function leverScale() {
  const face = document.createElement('canvas')
  face.width = 160
  face.height = 510
  const c = face.getContext('2d')!
  c.lineCap = c.lineJoin = 'round'
  for (const [i, setting] of settings.entries()) {
    c.save()
    c.translate(0, face.height / 2 - (i - 2.5) * step * 1000)
    c.fillStyle = c.strokeStyle = colours[i]
    c.fillRect(4, -3, 42, 6)
    c.translate(56, -34)
    c.scale(68 / 24, 68 / 24)
    c.lineWidth = 2.6
    c.stroke(new Path2D(glyph[setting]))
    c.restore()
  }
  return face
}

// The cab and driving tablet use the same artwork for every switch state.
export function panelArt() {
  const caps = Object.fromEntries(Object.keys(inks).map(key => [key, rocker(key)]))
  caps.warning = rocker('open', true)
  return { caps, scale: leverScale() }
}
export type PanelArt = ReturnType<typeof panelArt>
