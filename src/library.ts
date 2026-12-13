import * as T from 'three'
import { shape } from './meadow'
import type { performer } from './performer'

type Cast = ReturnType<typeof performer>[]

// Render the game's own meshes once. A cover never starts a voice, downloads
// artwork, or changes a placement in the live scene.
function cover(canvas: HTMLCanvasElement, renderer: T.WebGLRenderer, players: Cast) {
  const scene = new T.Scene()
  scene.background = new T.Color('#65c7ff')
  const camera = new T.OrthographicCamera(-1.19, 1.19, 0.93, -0.022, 0.01, 8)
  camera.position.z = 2
  const sun = new T.DirectionalLight('#fff4dc', 2.15)
  sun.position.set(-3, 6, 4)
  scene.add(sun, new T.HemisphereLight('#fffaff', '#ffedd7', 2.15))
  for (const s of [-1, 1]) {
    for (let j = -1; j <= 1; j++)
      shape(scene, 'white', s * 0.81 + j * 0.19, 0.778, -0.71, 0.186, j ? 0.077 : 0.118, 0.08)
    shape(scene, '#77d259', s * 0.79, -0.16, -0.89, 0.91, 0.69, 0.56)
    shape(scene, '#4fc255', s * 1.2, 0.31, -0.58, 0.26, 0.37, 0.31)
  }
  shape(scene, '#b5ed63', 0, -0.41, -0.65, 1.96, 0.67, 0.43)
  const indexes = players.length === 3 ? [1, 0, 2] : [5, 13, 0, 17, 4]
  indexes.forEach((i, j) => {
    const offset = j - (indexes.length - 1) / 2
    const body = players[i].portrait([0.2, 0.3, 0.07, 0.8, 0.35][j])
    body.position.set(offset * 0.436, -0.027 - 0.03 * Math.abs(offset), -Math.abs(offset) * 0.19 + 0.26)
    body.rotation.set(0, -0.135 * offset, offset * -0.085)
    body.scale.setScalar(1.16 - 0.061 * Math.abs(offset))
    scene.add(body)
  })
  renderer.render(scene, camera)
  canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height)
}

export function library(scene: T.Scene, renderer: T.WebGLRenderer, players: Cast, reset: () => void) {
  const byId = (id: string) => document.getElementById(id)!
  const thumbnail = byId('thumbnail') as HTMLCanvasElement
  cover(thumbnail, renderer, players)
  const section = byId('library')
  let other = false,
    open = new URLSearchParams(location.search).get('game') !== 'vanilla'
  const paint = document.createElement('canvas')
  paint.width = 1200
  paint.height = 900
  const ctx = paint.getContext('2d')!
  const texture = new T.CanvasTexture(paint)
  texture.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
  })
  const panel = new T.Mesh(new T.PlaneGeometry(1, 1), material)
  panel.renderOrder = 950
  scene.add(panel)
  const ink = '#24314e'
  function pill(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    bg: string,
    title = '',
    size = 44,
    fg = ink,
  ) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = bg
    ctx.fill()
    ctx.lineWidth = 10
    ctx.strokeStyle = ink
    ctx.stroke()
    ctx.font = '700 ' + size + 'px Fredoka,sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = fg
    ctx.fillText(title, x + w / 2, y + h / 2, w - 26)
  }
  function draw() {
    ctx.clearRect(0, 0, 1200, 900)
    if (open) {
      panel.position.set(0, 2.1, -1.48)
      panel.rotation.x = -0.32
      panel.scale.set(2.13, 1.598, 1)
      const tab = (alt: boolean, title: string) =>
        pill(
          alt ? 620 : 14,
          25,
          565,
          123,
          57,
          other === alt ? '#ffe266' : '#7256db',
          title,
          44,
          other === alt ? ink : 'white',
        )
      tab(false, byId('regular').innerText)
      tab(true, byId('other').innerText)
      pill(14, 185, 1172, 685, 62, '#fffdf3', other ? 'No other games yet' : '', 54)
      if (!other) {
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(41, 210, 1118, 454, 42)
        ctx.clip()
        ctx.drawImage(thumbnail, 41, 210, 1118, 454)
        ctx.restore()
        ctx.textAlign = 'left'
        ctx.fillText('Vanilla Phase 1', 91, 759)
        pill(856, 704, 267, 106, 52, '#ffe266', 'Play', 56)
      }
    } else {
      panel.position.set(-0.92, 3.04, -2.67)
      panel.rotation.x = 0
      panel.scale.set(0.46, 0.23, 1)
      ctx.save()
      ctx.scale(1, 1.5)
      pill(24, 30, 1152, 540, 240, '#ffe266', 'Games', 264)
      ctx.restore()
    }
    texture.needsUpdate = true
    panel.updateMatrixWorld()
  }
  function reflect() {
    document.body.classList.toggle('picking', open)
    section.hidden = !open || renderer.xr.isPresenting
    byId('regular').setAttribute('aria-pressed', String(!other))
    byId('other').setAttribute('aria-pressed', String(other))
    byId('vanilla').hidden = other
    byId('empty').hidden = !other
    panel.visible = renderer.xr.isPresenting
    draw()
  }
  function play() {
    open = false
    reflect()
  }
  function category(alt: boolean) {
    other = alt
    reflect()
  }
  function games() {
    reset()
    open = true
    category(false)
  }
  byId('regular').onclick = () => category(false)
  byId('other').onclick = () => category(true)
  byId('games').onclick = games
  byId('vanilla').onclick = play
  document.fonts.ready.then(draw)
  reflect()
  const ray = new T.Ray(),
    point = new T.Vector3(),
    inverse = new T.Matrix4()
  const local = new T.Plane(new T.Vector3(0, 0, 1), 0)
  function hit(r: T.Ray) {
    ray.copy(r).applyMatrix4(inverse.copy(panel.matrixWorld).invert())
    return !!ray.intersectPlane(local, point) && Math.abs(point.x) <= 0.5 && Math.abs(point.y) <= 0.5
  }
  function select(r: T.Ray) {
    if (!hit(r)) return open
    if (!open) games()
    else if (point.y > 0.312) category(point.x > 0)
    else if (!other && point.y < 0.3) play()
    return true
  }
  return {
    reflect,
    select,
    hit,
    get open() {
      return open
    },
    get depth() {
      return panel.position.z
    },
  }
}
