import * as T from 'three'
import { bake, ball, box, disk, group } from './common'

export type PizzaRecipe = {
  sauce: number
  cheese: number
  toppings: [number, number, number][]
  slices: number
  angle: number
}
export const sauces = ['Tomato', 'Pesto', 'Garlic', 'Chocolate']
export const cheeses = ['Mozzarella', 'Cheddar']
export const colours = ['#ec3020', '#3aa338', '#fff1ba', '#763529', '#fffbca', '#ffad13']
export const toppings = [
  'Pepperoni',
  'Green pepper',
  'Olives',
  'Mushroom',
  'Red onion',
  'Basil',
  'Ham',
  'Chilli',
  'Sweetcorn',
  'Tomato',
  'Fried egg',
  'Fish',
  'Pineapple',
  'Chocolate',
  'Kiwi',
  'Strawberry',
  'Blueberries',
  'Marshmallows',
]
const { sin, cos, PI } = Math
const tau = 2 * PI
const cream = '#fff2cb'
function ring(g: T.Group, c: string, r: number, tube: number, x = 0, z = 0) {
  const geo = new T.TorusGeometry(r, tube, 6, 20)
  const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c }))
  m.position.set(x, tube, z)
  m.rotation.x = PI / 2
  g.add(m)
  return m
}
// Trays, the worktop and cut wedges all share these ingredient models.
function ingredient(id: number) {
  const g = new T.Group()
  const dot = (x: number, z: number, r: number, tint: string, y = 0.031) =>
    disk(g, tint, x, y, z, r, 0.008)
  const green = '#31953b'
  switch (toppings[id]) {
    case 'Pepperoni':
      disk(g, '#952524', 0, 0.012, 0, 0.123, 0.024)
      disk(g, '#e6392c', 0, 0.024, 0, 0.116, 0.013)
      for (let i = 0; i < 7; i++)
        dot(
          0.07 * cos(i * 1.06),
          0.07 * sin(i * 1.06),
          0.012 + (i % 3) * 0.003,
          i % 2 ? '#a3161b' : '#ff9d6e',
          0.033,
        )
      dot(-0.02, 0.012, 0.016, '#ff9970', 0.033)
      break
    case 'Green pepper': {
      const m = ring(g, green, 0.092, 0.022)
      const pos = m.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i)
        const s = 1 + 0.17 * sin(3 * Math.atan2(y, x))
        pos.setXY(i, x * s, y * s)
      }
      m.geometry.computeVertexNormals()
      break
    }
    case 'Olives':
      ring(g, '#281931', 0.064, 0.027)
      ball(g, '#8e7485', -0.046, 0.05, -0.04, 0.021, 0.007, 0.013)
      break
    case 'Mushroom':
      box(g, '#ffe4b5', 0, 0.022, 0.042, 0.087, 0.04, 0.126)
      ball(g, '#834638', 0, 0.024, -0.018, 0.12, 0.022, 0.041)
      ball(g, '#deb07d', 0, 0.032, -0.057, 0.124, 0.035, 0.064)
      ball(g, cream, -0.044, 0.064, -0.062, 0.024, 0.007, 0.012)
      break
    case 'Red onion':
      ring(g, '#a94896', 0.107, 0.015)
      ring(g, '#efabdb', 0.078, 0.017)
      ring(g, '#ce62b9', 0.048, 0.011)
      break
    case 'Basil':
      for (const s of [-1, 1]) {
        ball(g, green, s * 0.052, 0.028, 0, 0.055, 0.024, 0.118).rotation.y = -s * 0.37
        box(g, '#a0d342', s * 0.05, 0.052, 0.01, 0.009, 0.007, 0.156).rotation.y = -s * 0.37
      }
      break
    case 'Ham':
      box(g, '#c7505b', 0, 0.014, 0, 0.189, 0.028, 0.15)
      box(g, '#ff9899', 0, 0.029, 0, 0.179, 0.012, 0.143)
      box(g, '#ffeada', 0.066, 0.037, 0, 0.017, 0.009, 0.144)
      break
    case 'Chilli':
      for (let i = 0; i < 5; i++)
        ball(
          g,
          '#e62a13',
          i * 0.047 - 0.09,
          0.026,
          0.046 * sin(i * 0.89),
          0.06 - i * 0.006,
          0.03,
          0.052 - i * 0.008,
        )
      box(g, green, -0.129, 0.03, -0.024, 0.06, 0.045, 0.031).rotation.y = -0.8
      break
    case 'Sweetcorn':
      for (let i = 0; i < 4; i++)
        ball(g, '#ffcf0a', 0.068 * cos(i * 1.57), 0.026, 0.063 * sin(i * 1.57), 0.045, 0.028, 0.043)
      break
    case 'Tomato':
      disk(g, '#e82b1a', 0, 0.014, 0, 0.121, 0.028)
      dot(0, 0, 0.105, '#ff8460')
      for (let i = 0; i < 3; i++) {
        dot(0.055 * cos((i * tau) / 3), 0.055 * sin((i * tau) / 3), 0.042, '#ec3925', 0.036)
        dot(0.06 * cos((i * tau) / 3), 0.06 * sin((i * tau) / 3), 0.012, cream, 0.042)
      }
      break
    case 'Fried egg':
      ball(g, '#fffdf0', 0, 0.018, 0, 0.117, 0.021, 0.124)
      ball(g, '#ffac04', -0.016, 0.04, -0.012, 0.063, 0.043, 0.063)
      ball(g, cream, -0.037, 0.08, -0.02, 0.014, 0.006, 0.011)
      break
    case 'Fish':
      ball(g, '#468ba7', -0.012, 0.032, 0, 0.109, 0.03, 0.056)
      for (const s of [-1, 1])
        box(g, '#6ad7d7', 0.105, 0.031, s * 0.02, 0.062, 0.03, 0.04).rotation.y = s * -0.59
      dot(-0.07, -0.01, 0.021, '#142843', 0.062)
      break
    case 'Pineapple':
      for (const x of [-0.048, 0.048]) {
        box(g, '#ffad12', x, 0.015, 0, 0.092, 0.03, 0.15)
        box(g, '#ffe922', x, 0.037, 0, 0.088, 0.022, 0.136)
      }
      break
    case 'Chocolate':
      box(g, '#55212a', 0, 0.014, 0, 0.181, 0.025, 0.163)
      for (let i = 0; i < 4; i++)
        box(
          g,
          '#874129',
          ((i % 2) - 0.5) * 0.085,
          0.04,
          (i < 2 ? -1 : 1) * 0.039,
          0.071,
          0.04,
          0.065,
        )
      break
    case 'Kiwi':
      disk(g, '#8c5528', 0, 0.018, 0, 0.114, 0.036)
      dot(0, 0, 0.107, '#97cb2e', 0.038)
      dot(0, 0, 0.037, cream, 0.044)
      for (let i = 0; i < 8; i++)
        box(
          g,
          '#4c2e21',
          0.061 * cos((i * PI) / 4),
          0.047,
          0.061 * sin((i * PI) / 4),
          0.019,
          0.009,
          0.011,
        ).rotation.y = (-i * PI) / 4
      break
    case 'Strawberry':
      ball(g, '#fa2f4e', 0, 0.042, 0, 0.092, 0.052, 0.116)
      for (let i = 0; i < 5; i++)
        dot(
          i % 2 ? -0.034 : 0.032,
          -0.064 + 0.031 * i,
          0.008,
          cream,
          0.09 - Math.abs(i - 2) * 0.004,
        )
      for (let i = -1; i < 2; i++)
        ball(g, green, i * 0.041, 0.068, -0.085, 0.026, 0.019, 0.05).rotation.y = i * 0.87
      break
    case 'Blueberries':
      for (let i = 0; i < 3; i++) {
        const x = 0.061 * cos((i * tau) / 3),
          z = 0.061 * sin((i * tau) / 3)
        ball(g, '#4d449b', x, 0.044, z, 0.059)
        dot(x, z, 0.021, '#2c2058', 0.1)
      }
      break
    default:
      for (let i = 0; i < 3; i++)
        disk(
          g,
          ['#ff95b8', '#88ecff', '#fff8e0'][i],
          0.061 * cos((i * tau) / 3),
          0.046,
          0.061 * sin((i * tau) / 3),
          0.057,
          0.088,
        )
  }
  return bake(g)
}
const samples = new Map<number, T.Group>()
export function sample(id: number) {
  if (!samples.has(id)) samples.set(id, ingredient(id))
  return samples.get(id)!.clone()
}
export const pieHeight = 0.119
export function crust(recipe: PizzaRecipe, toasted: boolean) {
  const g = new T.Group()
  const bread = toasted ? '#e2903a' : '#ffda9c'
  disk(g, bread, 0, 0.049, 0, 0.967, 0.098)
  const puff = ring(g, bread, 0.91, 0.092)
  puff.position.y = 0.097
  puff.scale.z = 0.89
  const pos = puff.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getY(i), pos.getX(i))
    const s = 1 + 0.012 * cos(9 * a) + 0.007 * sin(7 * a)
    pos.setXY(i, pos.getX(i) * s, pos.getY(i) * s)
  }
  for (let i = 0; i < 23; i++) {
    const a = (i * tau) / 23,
      r = 0.906 + 0.019 * Math.sin(i * 13)
    ball(
      g,
      toasted ? '#b96427' : '#eeb371',
      r * cos(a),
      0.172,
      r * sin(a),
      0.025 + 0.018 * (i % 3),
      0.01,
      0.019,
    ).rotation.y = -a + PI / 2
  }
  disk(g, recipe.sauce >= 0 ? colours[recipe.sauce] : bread, 0, 0.104, 0, 0.865, 0.017)
  const cheese = recipe.cheese >= 0
  if (cheese) disk(g, colours[recipe.cheese + 4], 0, 0.115, 0, 0.793, 0.014)
  for (let i = 0; i < 60; i++) {
    const a = i * 2.39996,
      r = 0.73 * Math.sqrt(i / 60),
      x = r * cos(a),
      z = r * sin(a)
    if (cheese && !toasted) {
      box(
        g,
        i % 2 ? colours[recipe.cheese + 4] : '#ffdb84',
        x,
        0.126,
        z,
        0.037,
        0.01,
        0.137,
      ).rotation.y = i
    } else if (cheese) {
      ball(g, i % 4 ? '#fdbd38' : '#ec8324', x, 0.122, z, 0.018 + 0.011 * (i % 5), 0.009, 0.041)
    } else if (recipe.sauce >= 0 && i % 2) {
      box(g, '#943919', x, 0.114, z, 0.016, 0.005, 0.052).rotation.y = i
    }
  }
  return bake(g)
}
export function topping([type, x, z]: PizzaRecipe['toppings'][number], i: number) {
  const g = sample(type)
  g.position.set(x, pieHeight + i * 0.0004, z)
  g.rotation.y = i * 2.394
  return g
}

// Bisect every crossing triangle in the cooked model, including the peppers,
// chocolate, etc. A topping along a cut stays partly on each slice. Source
// meshes have per-face colours, so only position and normal need interpolating.
type Vertex = number[]
type Triangle = [Vertex, Vertex, Vertex]
function bisect(triangles: Triangle[], angle: number) {
  const left: Triangle[] = [],
    right: Triangle[] = []
  const dx = -sin(angle),
    dz = cos(angle)
  const side = (v: Vertex) => v[0] * dx + v[2] * dz
  function edge(a: Vertex, b: Vertex) {
    const f = side(a) / (side(a) - side(b))
    return a.map((v, i) => v + (b[i] - v) * f)
  }
  for (const tri of triangles) {
    const a = side(tri[0]) >= 0,
      b = side(tri[1]) >= 0,
      c = side(tri[2]) >= 0
    if (a === b && b === c) {
      ;(a ? left : right).push(tri)
      continue
    }
    const i = a === b ? 2 : a === c ? 1 : 0
    const p = tri[i],
      q = tri[(i + 1) % 3],
      r = tri[(i + 2) % 3]
    const u = edge(p, q),
      v = edge(p, r)
    const one = side(p) >= 0 ? left : right
    one.push([p, u, v])
    ;(one === left ? right : left).push([u, q, r], [u, r, v])
  }
  return [left, right]
}

export function pizzaSlices(recipe: PizzaRecipe, radius: number) {
  const base = crust(recipe, true)
  const crustMesh = base.children[0] as T.Mesh<T.BufferGeometry>
  recipe.toppings.forEach((t, i) => base.add(topping(t, i)))
  bake(base)
  crustMesh.geometry.dispose()
  const geo = (base.children[0] as T.Mesh<T.BufferGeometry>).geometry
  const { position, normal, color } = geo.attributes
  const tris: Triangle[] = []
  function vertex(i: number) {
    return [
      position.getX(i),
      position.getY(i),
      position.getZ(i),
      normal.getX(i),
      normal.getY(i),
      normal.getZ(i),
      color.getX(i),
      color.getY(i),
      color.getZ(i),
    ]
  }
  for (let i = 0; i < position.count; i += 3) tris.push([vertex(i), vertex(i + 1), vertex(i + 2)])
  geo.dispose()
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const pieces: T.Group[] = []
  const crumb = new T.Color('#ffcd78')
  const n = [4, 8, 16, 32].includes(recipe.slices) ? recipe.slices : 8
  function split(triangles: Triangle[], a: number, width: number, count: number) {
    if (count > 1) {
      const mid = a + width / 2
      const [high, low] = bisect(triangles, mid)
      split(low, a, width / 2, count / 2)
      split(high, mid, width / 2, count / 2)
      return
    }
    for (const edge of [a, a + width]) {
      const p = (r: number, h: number) => [
        cos(edge) * r,
        h,
        sin(edge) * r,
        -sin(edge),
        0,
        cos(edge),
        crumb.r,
        crumb.g,
        crumb.b,
      ]
      const start = p(0, 0),
        top = p(0, 0.111),
        end = p(0.958, 0),
        rim = p(0.958, 0.142),
        inner = p(0.813, 0.111)
      triangles.push(
        [start, end, inner],
        [inner, end, rim],
        [inner, top, start],
        [rim, p(0.9, 0.169), inner],
      )
    }
    const group = new T.Group()
    group.name = 'Pizza slice ' + (pieces.length + 1)
    group.position.set(radius * 0.6 * cos(a + width / 2), 0, radius * 0.6 * sin(a + width / 2))
    const mesh = new T.BufferGeometry()
    const pos: number[] = [],
      norm: number[] = [],
      colors: number[] = []
    for (const tri of triangles)
      for (const v of tri) {
        pos.push(v[0] * radius - group.position.x, v[1] * radius, v[2] * radius - group.position.z)
        norm.push(v[3], v[4], v[5])
        colors.push(v[6], v[7], v[8])
      }
    mesh.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    mesh.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
    mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    group.add(new T.Mesh(mesh, mat))
    pieces.push(group)
  }
  split(tris, recipe.angle, tau, n)
  return pieces
}
