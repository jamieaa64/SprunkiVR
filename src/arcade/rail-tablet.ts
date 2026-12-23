import * as T from 'three'
import { clamp, vec } from './common'
import { stoppingGuide, type PanelArt } from './rail-panel'

// Share one face between the accessible screen controls and the tracked
// surface. Coordinates below are in the tablet's 160 by 224 design space.
export function drivingTablet(art: PanelArt, action: (key: string) => void,
  shift: (notch: number, initial: boolean) => void) {
  const root = document.createElement('section')
  root.id = 'rail-tablet'
  root.hidden = true
  root.setAttribute('aria-label', 'Driving controls')
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 672
  const c = canvas.getContext('2d')!
  c.scale(3, 3)
  root.append(canvas)
  const keys = ['horn', 'doors', 'lights', 'pilot']
  const buttons = keys.map((key, i) => {
    const button = document.createElement('button')
    button.id = 'rail-' + key
    button.style.top = (12 + i * 50) / 224 * 100 + '%'
    button.onclick = () => action(key)
    root.append(button)
    return button
  })
  const slider = document.createElement('div')
  slider.tabIndex = 0
  slider.setAttribute('role', 'slider')
  slider.setAttribute('aria-label', 'Driving lever')
  slider.setAttribute('aria-orientation', 'vertical')
  slider.setAttribute('aria-valuemin', '-2')
  slider.setAttribute('aria-valuemax', '3')
  root.append(slider)
  const value = (y: number) => clamp(3 - Math.floor((y - 12) * 6 / 200), -2, 3)
  function move(e: PointerEvent) {
    const rect = root.getBoundingClientRect()
    shift(value((e.clientY - rect.top) * 224 / rect.height), e.type === 'pointerdown')
  }
  slider.onpointerdown = e => {
    if (e.button || !e.isPrimary) return
    slider.setPointerCapture(e.pointerId)
    move(e)
  }
  slider.onpointermove = e => {
    if (slider.hasPointerCapture(e.pointerId)) move(e)
  }
  // Up/down and W/S already use the shared Rail keyboard bindings.
  slider.onkeydown = e => {
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      shift(e.key === 'Home' ? -2 : 3, true)
    }
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(new T.PlaneGeometry(0.4, 0.56),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false }))
  panel.renderOrder = 10
  panel.visible = false
  const ray = new T.Ray(), inverse = new T.Matrix4(), hit = vec()
  const plane = new T.Plane(vec(0, 0, 1))
  let last = ''
  function paint(notch: number, door: number, lights: boolean, auto: boolean, steam: boolean, warn: boolean, inspector: boolean, margin?: number) {
    const state = door === 1 ? 'open' : door === 0 ? 'shut' : 'doors'
    const id = [notch, state, lights, auto, steam, warn, inspector, margin].join('/')
    if (last === id) return
    last = id
    const rect = (x: number, y: number, w: number, h: number, r: number, colour: string) => {
      c.fillStyle = colour
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      c.fill()
    }
    c.clearRect(0, 0, 160, 224)
    rect(0, 0, 160, 224, 21, '#0c1d2e')
    rect(3, 3, 154, 216, 18, '#667a8b')
    rect(5, 5, 150, 212, 16, '#203347')
    const faces = ['horn', warn ? 'warning' : state, lights ? 'lights' : 'dark', auto ? 'pilot' : 'manual']
    const labels = [steam ? 'Whistle' : 'Horn', inspector ? 'Call inspector for doors' : warn ? 'Doors open · Close to depart' : 'Doors ' + (state === 'doors' ? 'moving' : state === 'open' ? 'open' : 'closed'),
      lights ? 'Lights on' : 'Lights off', auto ? 'Autopilot on' : 'Autopilot off']
    buttons.forEach((button, i) => {
      button.title = labels[i]
      button.setAttribute('aria-label', labels[i])
      c.drawImage(art.caps[faces[i]], 12, 16 + i * 50, 69, 41)
    })
    rect(95, 17, 13, 189, 6, '#526479')
    rect(97, 19, 9, 185, 4, '#081720')
    c.drawImage(art.scale, 109, 10, 51, 204)
    const y = 112 + (0.5 - notch) * 200 / 6
    rect(84, y - 10, 35, 22, 5, '#0a1829')
    rect(84, y - 9, 35, 17, 4, '#ffc052')
    for (const x of [95, 101, 107]) rect(x, y - 5, 2, 9, 1, '#975322')
    slider.setAttribute('aria-valuenow', String(notch))
    slider.setAttribute('aria-valuetext', ['Hard brake', 'Brake', 'Neutral', 'Go', 'Faster', 'Very fast'][notch + 2])
    if (margin !== undefined) stoppingGuide(c, margin, 80, 9, 122)
    texture.needsUpdate = true
  }
  return {
    root, panel, paint,
    hit(r: T.Ray, dragging: boolean) {
      ray.copy(r).applyMatrix4(inverse.copy(panel.matrix).invert())
      if (!ray.intersectPlane(plane, hit)) return ''
      const x = hit.x * 400 + 80, y = 112 - hit.y * 400
      if (dragging) return value(y)
      if (x < 0 || x > 160 || y < 0 || y > 224) return ''
      return x >= 82 ? value(y) : keys[clamp(Math.floor((y - 12) / 50), 0, 3)]
    },
  }
}
