import * as T from 'three'
import { group, bake, ball, box } from '../../arcade/common'
import { sparkles, smilingStar } from './showtime'

const { sin, PI } = Math
const { smoothstep: ease } = T.MathUtils
const ink = '#231d49'
const tap = 0.51
const buttonY = -0.121

// A toy video. Only repaint the texture when the button changes. The moving
// star and playback bar sit just in front of the picture under the same bezel.
function video(tablet: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 336
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(new T.PlaneGeometry(0.512, 0.336), new T.MeshBasicMaterial({ map }))
  screen.position.z = 0.029
  tablet.add(screen)
  const movie = smilingStar(tablet)
  movie.scale.set(0.33, 0.33, 0.065)
  const progress = box(tablet, '#ff3958', 0, -0.061, 0.033, 1, 0.011, 0.003)
  let last: boolean | undefined
  return (p: number) => {
    const time = ease(p, 0.09, 0.9)
    movie.position.set(0.162 * sin(4 * PI * time), 0.031 + 0.051 * Math.abs(sin(8 * PI * time)), 0.035)
    movie.rotation.z = 0.38 * sin(p * 32)
    progress.scale.x = 0.5 * time
    progress.position.x = -0.25 * (1 - time)
    const subscribed = p >= tap
    if (subscribed === last) return
    last = subscribed
    ctx.fillStyle = '#61d8ff'
    ctx.fillRect(0, 0, 512, 336)
    for (const x of [72, 413]) {
      ctx.fillStyle = '#fffdf2'
      for (const i of [-1, 0, 1]) {
        ctx.beginPath()
        ctx.arc(x + 29 * i, 48, i ? 20 : 32, 0, PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = x === 72 ? '#28bc89' : '#98df5a'
      ctx.beginPath()
      ctx.ellipse(x, 241, 273, 94, 0, 0, PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = ink
    ctx.fillRect(0, 223, 512, 113)
    ctx.fillStyle = subscribed ? '#007f63' : '#e41841'
    ctx.beginPath()
    ctx.roundRect(24, 249, 464, 80, 35)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 58px Fredoka,sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(subscribed ? '✓ SUBSCRIBED' : 'SUBSCRIBE', 256, 291, 420)
    map.needsUpdate = true
  }
}

function thumbsUp(g: T.Group) {
  const fist = group(g)
  const white = '#fff9ed'
  ball(fist, white, 0, 0, 0, 0.078, 0.076, 0.066)
  ball(fist, white, -0.047, 0.082, 0, 0.032, 0.083, 0.035).rotation.z = 0.29
  for (const i of [-1, 0, 1]) ball(fist, white, 0.034, 0.039 * i, 0.036, 0.062, 0.023, 0.036)
  box(fist, '#235bdb', -0.008, -0.075, 0, 0.13, 0.053, 0.103)
  ball(fist, '#ffd43e', -0.041, -0.075, 0.052, 0.014)
  return bake(fist)
}

// Use the tablet's actual tilt and size for the two mitten contact points.
const rotation = new T.Euler()
const position = new T.Vector3()
const contact = new T.Vector3()
function tabletPose(p: number) {
  const turn = ease(p, 0.21, 0.38)
  const press = sin(PI * ease(p, 0.486, 0.534))
  position.set(-0.275, 0.267 + 0.029 * sin(PI * ease(p, 0.04, 0.23)), 0.258 - 0.021 * press)
  rotation.set(-0.13, 0.96 - 0.85 * turn, -0.09 * (1 - turn))
  return ease(p, 0, 0.155) - ease(p, 0.856, 1)
}

function thumbPosition(out: T.Vector3, p: number) {
  const lift = ease(p, 0.57, 0.677)
  out.set(0.404, 0.243 + 0.175 * lift + 0.026 * sin(PI * ease(p, 0.601, 0.745)), 0.28)
}

export function tabletHand(out: T.Vector3, p: number, side: number) {
  const size = tabletPose(p)
  if (side < 0) {
    out.set(-0.276, -0.07, 0.014).multiplyScalar(size).applyEuler(rotation).add(position)
    return size
  }
  const reach = ease(p, 0.362, 0.478) - ease(p, 0.531, 0.616)
  thumbPosition(out, p)
  out.lerp(
    contact
      .set(0, buttonY, 0.081 + 0.062 * (1 - reach))
      .applyEuler(rotation)
      .add(position),
    reach,
  )
  return ease(p, 0.31, 0.393) - ease(p, 0.848, 0.985)
}

export function subscribe(g: T.Group) {
  const tablet = group(g)
  const outline = new T.Shape()
  outline.moveTo(-0.25, 0.186)
  for (let i = 0; i < 4; i++) {
    const angle = ((i + 1) * PI) / 2
    outline.absarc(
      i < 2 ? -0.25 : 0.25,
      i === 1 || i === 2 ? -0.16 : 0.16,
      0.026,
      angle,
      angle + PI / 2,
      false,
    )
  }
  outline.closePath()
  const shell = new T.Mesh(
    new T.ExtrudeGeometry(outline, {
      depth: 0.036,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 1,
      curveSegments: 4,
    }),
    new T.MeshLambertMaterial({ color: ink }),
  )
  shell.position.z = -0.018
  tablet.add(shell)
  const play = video(tablet)
  const fist = thumbsUp(g)
  const spray = sparkles(g, 14)
  return (p: number) => {
    g.scale.setScalar(1)
    tablet.scale.setScalar(tabletPose(p))
    tablet.position.copy(position)
    tablet.rotation.copy(rotation)
    play(p)
    const raised = ease(p, 0.6, 0.681) - ease(p, 0.847, 0.919)
    thumbPosition(fist.position, p)
    fist.scale.setScalar(1.18 * raised)
    fist.visible = raised > 0
    fist.rotation.z = -0.18 + 0.09 * sin(31 * p)
    spray((p - 0.635) / 0.342, -0.241, 0.35, 0.376, 0.545)
  }
}
