import * as T from 'three'
import { bake, ball, box, disk, group } from './common'

export const icing = [
  '#fff8df',
  '#ffe12e',
  '#ff9638',
  '#ed3946',
  '#ff85be',
  '#e22c93',
  '#9952f0',
  '#3d76ee',
  '#38dced',
  '#48d87c',
  '#8e462b',
  '#40213d',
]
export const shapes = ['Round', 'Heart', 'Star', 'Flower']
export const sweets = ['Sprinkles', 'Cherry', 'Chocolate', 'Heart', 'Star', 'Flower']

// A single outline drives the metal cutter, dough and frosting boundary.
// y in the outline points towards the back of the table.
function outline(n: number) {
  const p = new T.Shape()
  if (n === 0) p.absarc(0, 0, 0.945, 0, Math.PI * 2, false)
  else if (n === 1) {
    p.moveTo(0, -0.97)
    p.bezierCurveTo(-0.14, -0.83, -0.99, -0.24, -0.99, 0.32)
    p.bezierCurveTo(-0.99, 0.94, -0.32, 1.04, 0, 0.58)
    p.bezierCurveTo(0.32, 1.04, 0.99, 0.94, 0.99, 0.32)
    p.bezierCurveTo(0.99, -0.24, 0.14, -0.83, 0, -0.97)
  } else {
    const count = n === 2 ? 10 : 16
    const points = Array.from({ length: count }, (_, i) => {
      const a = (i * 2 * Math.PI) / count
      const r = i % 2 ? (n === 2 ? 0.57 : 0.76) : 1.1
      return new T.Vector2(Math.sin(a) * r, Math.cos(a) * r)
    })
    const blend = n === 2 ? 0.12 : 0.49
    points.forEach((v, i) => {
      const start = v.clone().lerp(points[(i + count - 1) % count], blend)
      const end = v.clone().lerp(points[(i + 1) % count], blend)
      if (!i) p.moveTo(start.x, start.y)
      else p.lineTo(start.x, start.y)
      p.quadraticCurveTo(v.x, v.y, end.x, end.y)
    })
  }
  p.closePath()
  return p
}
export const outlines = shapes.map((_, i) => outline(i))
function mould(g: T.Group, shape: T.Shape, colour: string, h: number, r: number) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth: h,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 3,
    curveSegments: 10,
  })
  geo.rotateX(-Math.PI / 2)
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: colour }))
  g.add(m)
  return m
}
// Only share immutable shapes. Each counter owns its transforms, paint and recipes.
// Clones still release their GPU resources on exit through releaseGraphics.
function template(build: (i: number) => T.Group) {
  const models = new Map<number, T.Group>()
  return (i: number) => {
    if (!models.has(i)) models.set(i, build(i))
    return models.get(i)!.clone()
  }
}
export const cutter = template(buildCutter)
export const candy = template(buildCandy)

function buildCutter(i: number) {
  const g = new T.Group()
  const points = outlines[i].getPoints(14)
  const ring = new T.Shape(points)
  ring.holes.push(new T.Path(points.map((p) => p.clone().multiplyScalar(0.932)).reverse()))
  mould(g, ring, '#91acbf', 0.19, 0.008)
  const rim = mould(g, ring, ['#17bab9', '#ff437c', '#ffae1f', '#a967f9'][i], 0.06, 0.029)
  rim.position.y = 0.18
  return bake(g)
}
export const cookieTop = 0.31
export const cakeEdge = 0.705
export function cakeHeight(x: number, z: number) {
  return cakeEdge + 0.135 * Math.max(0, 1 - (x * x + z * z) / (0.945 * 0.945))
}
export function base(shape: number) {
  const g = new T.Group()
  if (shape < 0) {
    const paper = new T.CylinderGeometry(0.907, 0.702, 0.53, 80, 1, true)
    const pos = paper.attributes.position
    const colors = []
    for (let i = 0; i < pos.count; i++) {
      const j = i % 81
      const k = j % 2 ? 0.965 : 1
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) + 0.369, pos.getZ(i) * k)
      colors.push(...new T.Color(j % 4 < 2 ? '#ff4980' : '#ffa1ac').toArray())
    }
    paper.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    paper.computeVertexNormals()
    g.add(new T.Mesh(paper, new T.MeshStandardMaterial({ vertexColors: true })))
    disk(g, '#c53062', 0, 0.117, 0, 0.71, 0.043)
    disk(g, '#ff6398', 0, 0.591, 0, 0.91, 0.048)
    // Rolled golden edge, with the centre filled by the deformable sponge.
    const rind = new T.LatheGeometry(
      [
        [0, 0.56],
        [0.87, 0.56],
        [0.95, 0.585],
        [0.986, 0.631],
        [0.99, 0.666],
        [0.974, 0.696],
        [0.947, 0.707],
        [0.91, 0.703],
        [0, 0.696],
      ].map(([x, y]) => new T.Vector2(x, y)),
      72,
    )
    g.add(new T.Mesh(rind, new T.MeshStandardMaterial({ color: '#ec903d' })))
  } else {
    mould(g, outlines[shape], '#c87336', 0.073, 0.033).position.y = 0.145
    mould(g, outlines[shape], '#ffbd58', 0.047, 0.038).position.y = cookieTop - 0.089
  }
  return bake(g)
}

// Shared, baked miniatures for the ingredient dishes and the finished treat.
function buildCandy(i: number) {
  const g = new T.Group()
  if (i === 0) {
    for (let n = 0; n < 10; n++) {
      const a = n * 2.4,
        r = 0.033 + 0.009 * n
      const stick = ball(
        g,
        icing[(n + 2) % 10],
        Math.sin(a) * r,
        0.02 + 0.005 * (n % 3),
        Math.cos(a) * r,
        0.016,
        0.018,
        0.046,
      )
      stick.rotation.y = a * 1.7
    }
  } else if (i === 1) {
    ball(g, '#cf1345', 0, 0.095, 0, 0.112, 0.109, 0.112)
    ball(g, '#ff3654', 0, 0.128, 0.012, 0.108, 0.095, 0.108)
    ball(g, '#fff2db', -0.039, 0.181, 0.086, 0.024)
    ball(g, '#774326', 0.026, 0.25, 0, 0.012, 0.082, 0.012).rotation.z = -0.4
    ball(g, '#6eb836', 0.08, 0.274, 0, 0.062, 0.023, 0.033).rotation.z = 0.35
  } else if (i === 2) {
    box(g, '#582939', 0, 0.029, 0, 0.205, 0.064, 0.244)
    for (const x of [-0.049, 0.049])
      for (const z of [-0.059, 0.059]) {
        box(g, '#975134', x, 0.071, z, 0.087, 0.046, 0.106)
        box(g, '#be7452', x, 0.096, z, 0.068, 0.007, 0.081)
      }
  } else {
    const body = mould(g, outlines[i - 2], ['#ff447d', '#ffcb20', '#fff3ef'][i - 3], 0.23, 0.105)
    body.scale.setScalar(0.126)
    body.position.y = 0.015
    if (i === 5) ball(g, '#ffbe19', 0, 0.062, 0, 0.057, 0.023, 0.057)
  }
  return bake(g)
}
