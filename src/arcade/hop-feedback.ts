import * as T from 'three'
import { clamp, group, type hero, type Parts } from './common'

export const maxLives = 10
export const recoilTime = 1.54
// Keep the numeric cue values stable in board snapshots.
export enum Cue {
  None,
  KnockLeft,
  KnockRight,
  Lost,
  Heal,
  Flag,
  HealTwo,
  Fall,
  ShieldFall,
}

function isCheckpoint(cue: Cue) {
  return cue === Cue.Flag || cue === Cue.Heal || cue === Cue.HealTwo
}

const ink = '#252340'
function counter(parent: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 128
  const c = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const badge = new T.Sprite(new T.SpriteMaterial({ map: texture, depthWrite: false }))
  parent.add(badge)
  const heart = new Path2D('M54 39 C27 13 3 50 30 76 L54 98 L78 76 C105 50 81 13 54 39Z')
  function pill(x: number, w: number, fill: string) {
    c.beginPath()
    c.roundRect(x, 7, w, 112, 56)
    c.lineWidth = 10
    c.strokeStyle = ink
    c.fillStyle = fill
    c.fill()
    c.stroke()
  }
  let oldLives = -1,
    oldChange = 0
  return (lives: number, change: number, size: number, y: number, show: boolean) => {
    badge.visible = show
    if (!show) return
    if (oldLives !== lives || oldChange !== change) {
      oldLives = lives
      oldChange = change
      c.clearRect(0, 0, 384, 128)
      c.save()
      c.translate(change ? 0 : 78, 0)
      pill(7, 214, '#fffced')
      c.translate(20, 0)
      c.fillStyle = '#ff486b'
      c.fill(heart)
      c.lineWidth = 6
      c.lineJoin = 'round'
      c.stroke(heart)
      c.fillStyle = '#ffdbe0'
      c.beginPath()
      c.ellipse(36, 48, 5, 9, 0.62, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = ink
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.font = '700 80px Fredoka,sans-serif'
      c.fillText(String(lives), 137, 68, 99)
      if (change) {
        pill(218, 140, change > 0 ? '#86ffb3' : '#ff7a89')
        c.fillStyle = ink
        c.fillText(change > 0 ? '+' + change : '−1', 288, 68, 110)
      }
      c.restore()
      texture.needsUpdate = true
    }
    badge.scale.set(size * 3, size, 1)
    // Keep the reward in front of the overhead shelf beside the first flag.
    badge.position.set(0, y, 0.72)
  }
}

function spark(heart: boolean) {
  const shape = new T.Shape()
  if (heart) {
    shape.moveTo(0, -0.95)
    shape.bezierCurveTo(-2, 0.43, -0.65, 1.5, 0, 0.57)
    shape.bezierCurveTo(0.65, 1.5, 2, 0.43, 0, -0.95)
  } else {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        r = i % 2 ? 0.48 : 1
      if (!i) shape.moveTo(0, 1)
      else shape.lineTo(Math.sin(a) * r, Math.cos(a) * r)
    }
    shape.closePath()
  }
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 8,
  })
  geo.center()
  return new T.Mesh(geo, [
    new T.MeshBasicMaterial({ color: heart ? '#ff4e72' : '#ffe449' }),
    new T.MeshStandardMaterial({ color: heart ? '#a11558' : '#eb790d' }),
  ])
}
const star = spark(false),
  heart = spark(true)

export function lifeFeedback(world: T.Group, player: ReturnType<typeof hero>, sound: Parts['sound']) {
  const fx = group(world)
  fx.visible = false
  const showCount = counter(fx)
  // A short gold burst marks the actual point of contact as the runner recoils.
  const burst = group(fx)
  const outline = new T.Shape()
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9
    const radius = i % 2 ? 0.52 : 1
    if (!i) outline.moveTo(1, 0)
    else outline.lineTo(radius * Math.cos(a), radius * Math.sin(a))
  }
  const shape = new T.ShapeGeometry(outline)
  for (const [i, color] of ['#f67429', '#ffe15a', '#fffce9'].entries()) {
    const spike = new T.Mesh(shape, new T.MeshBasicMaterial({ color }))
    spike.scale.setScalar([1, 0.81, 0.46][i])
    spike.position.z = i * 0.015
    burst.add(spike)
  }
  const sparks = Array.from({ length: 5 }, () => star.clone())
  fx.add(...sparks)
  let cue = Cue.None,
    at = 0
  function react(next: Cue, start: number) {
    if (next !== Cue.None && (start !== at || cue === Cue.None)) {
      if (isCheckpoint(next)) sound(480, 1380, 0.4)
      else sound(300, 80, 0.31)
    }
    cue = next
    at = start
  }
  function knocked() {
    return cue === Cue.KnockLeft || cue === Cue.KnockRight || cue === Cue.Fall || cue === Cue.ShieldFall
  }
  function pose(
    time: number,
    lives: number,
    stride: number,
    wave: boolean,
    finished: boolean,
    showLives: boolean,
    offset: T.Vector3,
    glider: boolean,
  ) {
    const age = time - at
    const hurt = knocked()
    const gain = isCheckpoint(cue)
    const recent = cue !== Cue.None && age < 1.65
    const sad = !finished && lives < maxLives / 2 && !(gain && recent)
    const flinch = hurt ? Math.max(0, 1 - age / 0.5) : 0
    const dir = cue === Cue.KnockLeft ? -1 : 1
    const progress = hurt ? clamp(age / recoilTime, 0, 1) : 0
    const jump = Math.min(1, progress / 0.27)
    const lift = 4 * jump * (1 - jump)
    const dx = hurt ? dir * 0.42 * jump * (1 - T.MathUtils.smoothstep(progress, 0.26, 0.55)) : 0
    const dy = lift * 0.48
    player.pose(time, hurt ? 0 : stride, wave || (gain && age < 0.65), sad, flinch)
    // Recoil moves the rig, never the collision body or the viewer's camera.
    const { model, root, shade } = player
    model.position.x = dx / root.scale.x
    model.position.y += dy / root.scale.y
    model.rotation.z = -dir * 1.35 * jump * (1 - T.MathUtils.smoothstep(progress, 0.31, 0.65))
    model.rotation.x = sad ? 0.05 + 0.09 * (1 - lives / maxLives) : 0
    shade.position.x += dx
    fx.visible = !finished && (recent || lives < maxLives)
    if (!fx.visible) return
    fx.position.copy(root.position).add(offset)
    fx.position.x += dx
    fx.position.y += dy
    burst.visible = hurt && age < 0.28
    if (burst.visible) {
      burst.position.set(-dir * 0.23 - dx, 0.47 - dy, 0.42)
      burst.scale.setScalar(0.35 * Math.sin(Math.PI * Math.sqrt(age / 0.28)))
      burst.rotation.z = dir * age * 2
    }
    const change = cue === Cue.HealTwo ? 2 : cue === Cue.Heal ? 1 : cue === Cue.Flag || cue === Cue.ShieldFall ? 0 : -1
    const pop = recent ? Math.sin(Math.PI * Math.min(1, age / 0.35)) : 0
    showCount(
      lives,
      recent ? change : 0,
      recent ? 0.54 + 0.1 * pop : 0.39,
      (recent ? 1.73 + 0.08 * pop : 1.43) + (glider ? 0.52 : 0),
      showLives,
    )
    for (const [i, s] of sparks.entries()) {
      const t = (age - 0.045 * i) / 0.77
      s.visible = recent && t >= 0 && t < 1
      if (!s.visible) continue
      const icon = gain && i % 2 === 0 ? heart : star
      s.geometry = icon.geometry
      s.material = icon.material
      const side = i === 0 || i === 3 ? -1 : 1
      const x = side * (0.42 + (0.44 + 0.19 * (i % 3)) * t)
      const y = 0.28 + (i % 3) * 0.26 + (gain ? 1.3 * t : 2.4 * t - 2.5 * t * t)
      s.position.set(x, y, 0.3 + 0.12 * Math.sin(6 * t + i))
      s.rotation.set(
        0.14,
        0.42 * Math.sin(7 * t + i),
        icon === heart ? 0.31 * Math.sin(5 * t + i) : side * (t * 3 + i),
      )
      s.scale.setScalar((0.105 + 0.035 * (i % 3)) * Math.sin(Math.PI * Math.sqrt(t)))
    }
  }
  return {
    react,
    hide() { fx.visible = false },
    knocked,
    pose,
    get cue() {
      return cue
    },
    get at() {
      return at
    },
  }
}
