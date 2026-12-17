import * as T from 'three'
import { ticker } from './mix.mjs'

// A single instrument face is used in both the browser and the headset.
export function makeTimer(scene: T.Scene) {
  const canvas = document.createElement('canvas')
  canvas.id = 'timer'
  canvas.width = 680
  canvas.height = 120
  canvas.setAttribute('role', 'timer')
  document.querySelector('nav')!.before(canvas)
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const display = new T.Mesh(
    new T.PlaneGeometry(1.24, 0.219),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false }),
  )
  display.position.set(0, 3.04, -2.67)
  scene.add(display)
  const ink = '#24314e'
  function rect(x: number, y: number, w: number, h: number, r: number, color: string) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  let last = ''
  return (
    seconds: number,
    running: boolean,
    xr: boolean,
    duration: number,
    name = '',
    clue = '',
    show = true,
  ) => {
    display.visible = xr && show
    canvas.hidden = xr || !show
    if (!show) return
    const { loop, left, beat } = ticker(seconds, duration)
    const key = [loop, left, beat, running, duration, name, clue].join('-')
    if (key === last) return
    last = key
    canvas.setAttribute(
      'aria-label',
      running
        ? 'Loop ' + loop + ', ' + left.toFixed(1) + ' seconds remaining'
        : 'Ready · ' + duration.toFixed(1) + ' second loops',
    )
    ctx.clearRect(0, 0, 680, 120)
    rect(0, 0, 680, 120, 60, ink)
    rect(6, 6, 668, 100, 52, '#fffdf5')
    ctx.font = '700 34px Fredoka,sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = ink
    ctx.fillText(running ? 'Loop ' + loop : 'Ready', 88, 57)
    ctx.fillText(left.toFixed(1) + 's', 596, 57)
    if (name) {
      ctx.fillText(name, 340, clue ? 39 : 57, 360)
      if (clue) {
        ctx.font = '600 28px Fredoka,sans-serif'
        ctx.fillStyle = '#285675'
        ctx.fillText(clue, 340, 78, 365)
      }
    } else
      for (let i = 0; i < 16; i++) {
        const active = running && i <= beat
        const h = running && i === beat ? 59 : i % 4 === 0 ? 45 : 36
        rect(
          162 + i * 22 + Math.floor(i / 4) * 7,
          56 - h / 2,
          16,
          h,
          8,
          active ? (i === beat ? '#fb8b23' : loop === 1 ? '#7853ec' : '#079b87') : '#c5ccdb',
        )
      }
    texture.needsUpdate = true
  }
}
