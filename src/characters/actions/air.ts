import * as T from 'three'
import { bake, ball, box, cone, disk, group, clamp } from '../../arcade/common'

const { sin, cos, PI } = Math
const ease = T.MathUtils.smoothstep
const ink = '#28224b',
  cream = '#fffbf4',
  coral = '#ff425e',
  gold = '#ffc22b'

function ring(g: T.Group, color: string, r: number, w: number) {
  const rim = new T.Mesh(new T.TorusGeometry(r, w, 6, 28), new T.MeshLambertMaterial({ color }))
  g.add(rim)
  return rim
}

const strokes = [0.116, 0.277, 0.438, 0.575]
export function airPump(p: number) {
  let amount = 0
  for (const t of strokes) amount += ease(p, t, t + 0.064) - ease(p, t + 0.071, t + 0.124)
  return amount
}

export function balloon(g: T.Group) {
  const pump = group(g)
  const base = group(pump)
  box(base, ink, 0.226, 0.024, 0.231, 0.191, 0.045, 0.14)
  disk(base, '#37caff', 0.226, 0.133, 0.231, 0.057, 0.203)
  for (const y of [0.063, 0.228]) disk(base, gold, 0.226, y, 0.231, 0.062, 0.024)
  const hose = new T.CatmullRomCurve3([
    new T.Vector3(0.273, 0.084, 0.231),
    new T.Vector3(0.412, 0.039, 0.221),
    new T.Vector3(0.467, 0.134, 0.147),
    new T.Vector3(0.407, 0.244, 0.111),
  ])
  base.add(new T.Mesh(new T.TubeGeometry(hose, 18, 0.015, 6), new T.MeshLambertMaterial({ color: ink })))
  disk(base, gold, 0.407, 0.254, 0.111, 0.032, 0.052)
  bake(base)
  const plunger = group(pump, 0.226, 0.412, 0.231)
  disk(plunger, '#97b8df', 0, -0.094, 0, 0.016, 0.192)
  disk(plunger, coral, 0, 0, 0, 0.026, 0.21).rotation.z = PI / 2
  bake(plunger)
  const bag = group(g)
  const skin = new T.Mesh(
    new T.SphereGeometry(1, 24, 16),
    new T.MeshPhongMaterial({ color: '#ff3c7c', shininess: 48 }),
  )
  skin.scale.set(0.188, 0.229, 0.188)
  skin.position.y = 0.24
  bag.add(skin)
  ball(bag, cream, -0.07, 0.334, 0.142, 0.022, 0.056, 0.019).rotation.z = -0.45
  ball(bag, cream, -0.094, 0.269, 0.161, 0.013)
  cone(bag, '#eb2462', 0, 0.018, 0, 0.036, 0.064)
  const trail = Array.from({ length: 5 }, () => ball(g, '#e5fbff', 0, 0, 0, 0.025))
  return (p: number) => {
    g.scale.setScalar(1)
    const show = ease(p, 0, 0.109)
    pump.scale.setScalar(show * (1 - ease(p, 0.68, 0.789)))
    plunger.position.y = 0.412 - 0.157 * airPump(p)
    let size = 0.161
    for (const t of strokes) size += 0.231 * ease(p, t, t + 0.074)
    const flight = clamp((p - 0.653) / 0.325, 0, 1)
    const lift = ease(flight, 0, 0.19)
    const scale = show * size * (1 - 0.75 * flight) * (1 - ease(flight, 0.89, 1))
    bag.position.set(
      0.407 * show - 0.388 * lift + 0.39 * lift * sin(4 * PI * flight + 0.92),
      0.268 * show + 1.084 * flight + 0.107 * lift * sin(5 * PI * flight),
      0.111 + 0.197 * lift,
    )
    bag.rotation.z = lift * (-0.91 * cos(4 * PI * flight + 0.92))
    bag.scale.set(scale, scale * (1 + 0.06 * sin(77 * p)), scale)
    trail.forEach((m, i) => {
      const t = (flight * 4 + i / 5) % 1
      m.visible = flight > 0 && flight < 1
      m.scale.setScalar(0.017 * (1 - t))
      m.position.copy(bag.position)
      m.position.x += 0.175 * t * sin(bag.rotation.z) + 0.034 * sin(23 * t)
      m.position.y -= 0.164 * t
    })
  }
}

export const wandLift = (p: number) =>
  ease(p, 0.076, 0.174) - ease(p, 0.386, 0.452) + ease(p, 0.5, 0.561) - ease(p, 0.744, 0.831)
export const blowing = (p: number) =>
  ease(p, 0.165, 0.217) - ease(p, 0.33, 0.39) + ease(p, 0.533, 0.586) - ease(p, 0.709, 0.754)

export function bubbles(g: T.Group) {
  const wand = group(g)
  ring(wand, gold, 0.052, 0.009)
  box(wand, coral, 0.073, -0.09, 0, 0.024, 0.155, 0.024).rotation.z = 0.68
  bake(wand)
  const pot = group(g, 0.14, 0, 0.274)
  disk(pot, '#3f77ee', 0, 0.082, 0, 0.074, 0.164)
  disk(pot, gold, 0, 0.161, 0, 0.079, 0.032)
  disk(pot, '#94f1fe', 0, 0.18, 0, 0.061, 0.007)
  for (const s of [-1, 1]) ball(pot, cream, 0.023 * s, 0.091 + 0.017 * s, 0.071, 0.019)
  bake(pot)
  const floaters = Array.from({ length: 6 }, (_, i) => {
    const bubble = group(g)
    const colour = ['#7df8ff', '#ff90c1', '#ac93ff'][i % 3]
    const gem = new T.Mesh(
      new T.SphereGeometry(0.084, 20, 14),
      new T.MeshPhongMaterial({
        color: colour,
        transparent: true,
        opacity: 0.41,
        depthWrite: false,
        shininess: 36,
      }),
    )
    bubble.add(gem)
    ring(bubble, colour, 0.083, 0.004)
    ball(bubble, cream, -0.034, 0.042, 0.061, 0.016)
    ball(bubble, cream, -0.052, 0.014, 0.061, 0.008)
    ball(bubble, '#fff6ad', 0.044, -0.044, 0.056, 0.018, 0.008, 0.009).rotation.z = 0.64
    return bubble
  })
  return (p: number, e: number) => {
    g.scale.setScalar(1)
    const raised = wandLift(p)
    wand.position.set(0.14 * (1 - raised), 0.279 + 0.129 * raised, 0.286)
    wand.scale.setScalar(e)
    pot.scale.setScalar(e)
    floaters.forEach((bubble, i) => {
      const end = [2.45, 2.82, 3.31, 4.62, 4.99, 5.48][i] / 5.8
      const f = (p - end + 0.235) / 0.235
      bubble.visible = f > 0 && f < 1
      if (!bubble.visible) return
      const lift = ease(f, 0.06, 1)
      const side = i % 2 ? 1 : -1
      bubble.position.set(
        side * (0.45 * lift + 0.038 * sin(7 * f)),
        0.411 + lift * (0.426 + 0.102 * (i % 3)),
        0.295 + 0.223 * ease(f, 0, 0.41),
      )
      const size = ease(f, 0, 0.236) * (0.73 + 0.26 * (i % 3) + 0.34 * ease(f, 0.89, 1))
      bubble.scale.setScalar(size)
    })
  }
}
