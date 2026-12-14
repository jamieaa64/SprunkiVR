import * as T from 'three'
import { bake, ball, box, cone, disk, group } from '../../arcade/common'

const { sin, cos, PI } = Math
const { smoothstep: ease, lerp } = T.MathUtils
const gold = '#ffbe26',
  cream = '#fff7dc',
  red = '#f72750',
  blue = '#39caff'

const outline = new T.Shape()
for (let i = 0; i < 10; i++) {
  const angle = (i * PI) / 5,
    r = i % 2 ? 0.49 : 1
  if (!i) outline.moveTo(0, 1)
  else outline.lineTo(r * sin(angle), r * cos(angle))
}
outline.closePath()
const starShape = new T.ExtrudeGeometry(outline, {
  depth: 0.19,
  bevelSize: 0.058,
  bevelThickness: 0.066,
  bevelSegments: 1,
})
const starPaint = new T.MeshLambertMaterial({ color: gold, emissive: '#8c5200' })

export function star(parent: T.Group, x: number, y: number, z: number, r: number) {
  const mesh = new T.Mesh(starShape, starPaint)
  mesh.position.set(x, y, z)
  mesh.scale.setScalar(r)
  parent.add(mesh)
  return mesh
}

// The same positions drive the mitten and the decoration it is holding.
const ornaments = [
  { start: 0.145, x: 0.021, y: 0.244, z: 0.124, color: red },
  { start: 0.302, x: 0.207, y: 0.413, z: 0.207, color: blue },
  { start: 0.459, x: 0.111, y: 0.636, z: 0.12, color: gold },
  { start: 0.628, x: 0.181, y: 0.918, z: 0, color: gold },
]
function carry(point: T.Vector3, p: number, item: (typeof ornaments)[number]) {
  const t = ease(p - item.start, 0.018, 0.129)
  point.set(
    lerp(-0.11, item.x, t),
    lerp(0.202, item.y, t) + 0.09 * sin(PI * t),
    lerp(0.231, item.z, t) + 0.106 * sin(PI * t),
  )
}
export function treeHand(point: T.Vector3, p: number) {
  const item = ornaments.find((o) => p >= o.start && p < o.start + 0.155)
  if (!item) return 0
  carry(point, p, item)
  point.x -= 0.045
  point.z += 0.028
  const t = p - item.start
  return ease(t, 0, 0.023) - ease(t, 0.13, 0.155)
}

export function decorate(g: T.Group) {
  const tree = group(g, 0.181, 0, -0.022)
  const fir = group(tree)
  disk(fir, '#ae3246', 0, 0.063, 0, 0.119, 0.123)
  disk(fir, gold, 0, 0.112, 0, 0.131, 0.033)
  disk(fir, '#83402a', 0, 0.148, 0, 0.047, 0.081)
  const rows = [
    [0.164, 0.252, 0.423, '#08755b'],
    [0.358, 0.211, 0.389, '#07975c'],
    [0.549, 0.161, 0.342, '#18bb70'],
  ] as const
  const strands = rows.map(([base, r, h, color], row) => {
    cone(fir, color, 0, base + h / 2, 0, r, h)
    const strand = group(tree)
    const points = []
    for (let i = 0; i < 48; i++) {
      const a = (2 * PI * i) / 48,
        lift = 0.055 - 0.028 * cos(4 * a)
      const radius = r * (1 - lift / h) + 0.008
      const x = sin(a) * radius,
        y = base + lift,
        z = cos(a) * radius
      points.push(new T.Vector3(x, y, z))
      if (i % 6 === 3) {
        ball(strand, [gold, red, cream, blue][((i - 3) / 6) % 4], x, y, z, 0.025)
        ball(strand, cream, 1.05 * x, y + 0.009, 1.05 * z, 0.008)
      }
    }
    const wire = new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 48, 0.008, 5, true)
    strand.add(new T.Mesh(wire, starPaint))
    return { strand: bake(strand), base, start: ornaments[row].start + 0.111 }
  })
  bake(fir)
  const decorations = ornaments.map((item, i) => {
    const bauble = group(g)
    if (i === 3) {
      star(bauble, 0, 0, 0, 0.1)
      star(bauble, 0, 0, 0.023, 0.069).material = new T.MeshLambertMaterial({
        color: '#fff58b',
        emissive: '#e5b929',
      })
    } else {
      ball(bauble, item.color, 0, 0, 0, 0.05)
      ball(bauble, cream, -0.015, 0.018, 0.039, 0.011)
      disk(bauble, gold, 0, 0.047, 0, 0.015, 0.018)
      bake(bauble)
    }
    return { bauble, item }
  })
  const lights = Array.from({ length: 10 }, (_, i) => {
    const side = i % 2 ? 1 : -1
    const t = Math.floor(i / 2) / 5
    const light = group(tree, side * (0.265 - 0.182 * t), 0.228 + 0.814 * t, 0.099)
    for (const angle of [0, PI / 2]) ball(light, cream, 0, 0, 0, 0.009, 0.046, 0.013).rotation.z = angle
    return bake(light)
  })
  return (p: number) => {
    g.scale.setScalar(1 - ease(p, 0.92, 1))
    tree.scale.setScalar(ease(p, 0.016, 0.131) + 0.06 * sin(PI * ease(p, 0.106, 0.169)))
    for (const { strand, base, start } of strands) {
      const lift = ease(p, start, start + 0.052)
      strand.visible = lift > 0
      strand.scale.setScalar(lift)
      strand.position.y = base * (1 - lift)
    }
    for (const { bauble, item } of decorations) {
      bauble.visible = p > item.start
      if (!bauble.visible) continue
      carry(bauble.position, p, item)
      const t = p - item.start
      bauble.scale.setScalar(ease(t, 0, 0.028) + 0.19 * sin(PI * ease(t, 0.115, 0.165)))
    }
    lights.forEach((light, i) => {
      light.visible = p > 0.75
      light.scale.setScalar(ease(p, 0.75, 0.818) * (0.82 + 0.4 * sin(i * 2.4 + p * 51)))
      light.rotation.z = 0.23 * sin(p * 22 + i)
    })
  }
}

// Four pieces of paper hinge up from a flat sheet around the box. Each
// has a second hinge at the rim so the flap can fold across the lid.
const half = 0.124,
  height = 0.172
function parcel(g: T.Group, colour: string, ribbon: string, side: number) {
  const root = group(g)
  const carton = group(root)
  box(carton, '#d5915c', 0, height / 2, 0, 0.241, height - 0.005, 0.241)
  box(carton, '#ffe3b0', 0, height - 0.002, 0, 0.056, 0.003, 0.243)
  bake(carton)
  const flaps = [0, 1, 2, 3].map((i) => {
    const a = (i * PI) / 2
    const edge = group(root, half * sin(a), 0, half * cos(a))
    edge.rotation.y = a
    const wall = group(edge)
    const panel = group(wall)
    box(panel, colour, 0, 0, height / 2, 2 * half, 0.005, height)
    for (const s of [-1, 1])
      for (const t of [0.047, 0.125]) {
        ball(panel, cream, 0.072 * s, -0.003, t, 0.013, 0.004, 0.013)
      }
    bake(panel)
    const lid = group(wall, 0, 0, height)
    box(lid, colour, 0, 0, half / 2, 2 * half, 0.005, half)
    return { wall, lid, delay: [0.26, 0.1, 0.21, 0.04][i], layer: i % 2 ? 0 : 0.007 }
  })
  const tie = group(root)
  for (const s of [-1, 1]) {
    box(tie, ribbon, 0, 0.09, s * 0.13, 0.046, 0.18, 0.008)
    box(tie, ribbon, s * 0.13, 0.09, 0, 0.008, 0.18, 0.046)
  }
  box(tie, ribbon, 0, 0.185, 0, 0.046, 0.008, 0.266)
  box(tie, ribbon, 0, 0.183, 0, 0.266, 0.008, 0.046)
  bake(tie)
  const bow = group(root, 0, 0.192, 0)
  for (const s of [-1, 1]) {
    const loop = new T.Mesh(
      new T.TorusGeometry(0.04, 0.014, 7, 20),
      new T.MeshLambertMaterial({ color: ribbon }),
    )
    loop.scale.set(1.28, 0.72, 1)
    loop.rotation.z = s * 0.53
    loop.position.set(0.052 * s, 0.033, 0)
    bow.add(loop)
    box(bow, ribbon, s * 0.048, 0.009, 0.036, 0.102, 0.009, 0.031).rotation.y = -s * 0.6
  }
  ball(bow, ribbon, 0, 0.018, 0.016, 0.033)
  bake(bow)
  return (t: number) => {
    root.visible = t > 0
    if (!root.visible) return
    const slide = ease(t, 0.746, 0.96)
    const toss = sin(PI * slide)
    root.position.set(side * 0.283 * slide, 0.012 + 0.134 * toss, 0.255 - 0.278 * slide)
    root.rotation.y = -side * 0.26 * slide
    root.scale.setScalar(ease(t, 0, 0.113) * (1 - 0.19 * slide))
    for (const { wall, lid, delay, layer } of flaps) {
      wall.rotation.x = (-PI / 2) * ease(t - delay, 0.094, 0.233)
      lid.rotation.x = (-PI / 2) * ease(t - delay, 0.236, 0.334)
      lid.position.z = height + layer * ease(t - delay, 0.19, 0.236)
    }
    tie.visible = t > 0.59
    tie.scale.y = ease(t, 0.59, 0.666)
    bow.visible = t > 0.657
    bow.scale.setScalar(ease(t, 0.657, 0.728) + 0.2 * sin(PI * ease(t, 0.702, 0.768)))
  }
}

// Freeze a finished parcel with its origin between the two mittens.
export function wrappedGift(g: T.Group) {
  const gift = group(g)
  parcel(gift, red, gold, 0)(0.74)
  bake(gift).position.set(0, -0.1, -0.255)
}

export function wrapPresents(g: T.Group) {
  const first = parcel(g, red, gold, -1),
    second = parcel(g, '#086ecb', '#58ffc7', 1)
  return (p: number) => {
    g.scale.setScalar(1 - ease(p, 0.925, 1))
    first(p / 0.435)
    second((p - 0.435) / 0.435)
  }
}

export function wrappingHand(point: T.Vector3, p: number, side: number) {
  const t = p / 0.435
  if (t > 2) return 0
  const u = t % 1
  const fold = ease(u, side < 0 ? 0.14 : 0.2, side < 0 ? 0.37 : 0.43)
  const tie = ease(u, 0.415, 0.608)
  point.set(
    side * (0.258 - 0.153 * fold - 0.071 * tie),
    0.086 + 0.146 * fold + 0.059 * sin(fold * PI) + 0.022 * tie * sin(u * 62),
    0.24 + 0.091 * sin(tie * PI),
  )
  return ease(u, 0, 0.138) - ease(u, 0.727, 0.896)
}
