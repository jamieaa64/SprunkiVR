import * as T from 'three'
import { bake, ball, box, cone, disk, group } from './common'

const cream = '#fff5d5'
const gold = '#ffbb28'
const coral = '#ff445f'
const ink = '#302647'
const tau = Math.PI * 2
const models = new Map<string, T.Group>()

function orbit(parent: T.Group, angle: number, radius: number) {
  const spoke = group(parent)
  spoke.rotation.y = angle
  return group(spoke, 0, 0, radius)
}

function carousel(base: T.Group, spin: T.Group) {
  box(base, '#ffcb93', 0, 0.025, 0, 0.965, 0.05, 0.965)
  disk(base, '#c62b58', 0, 0.089, 0, 0.464, 0.094)
  disk(spin, gold, 0, 0.15, 0, 0.455, 0.041)
  disk(spin, cream, 0, 0.176, 0, 0.432, 0.018)
  disk(spin, coral, 0, 0.414, 0, 0.061, 0.46)
  // A narrow striped canopy keeps the dinosaurs visible from above.
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const fabric = i % 2 ? coral : cream
    const left = new T.Vector3(0.32 * Math.sin(a), 0.628, 0.32 * Math.cos(a))
    const right = left.clone().applyAxisAngle(new T.Vector3(0, 1, 0), tau / 12)
    const wedge = new T.BufferGeometry().setFromPoints([left, right, new T.Vector3(0, 0.825, 0)])
    wedge.computeVertexNormals()
    spin.add(new T.Mesh(wedge, new T.MeshBasicMaterial({ color: fabric })))
    const edge = orbit(spin, a + tau / 24, 0.306)
    box(edge, fabric, 0, 0.603, 0, 0.166, 0.052, 0.018)
    box(edge, gold, 0, 0.578, 0.011, 0.043, 0.043, 0.016).rotation.z = Math.PI / 4
  }
  disk(spin, gold, 0, 0.631, 0, 0.321, 0.022)
  ball(spin, gold, 0, 0.825, 0, 0.051)
  for (const [i, paint] of ['#22caba', '#a768e9', '#ff9345', '#59b8ff'].entries()) {
    const ride = orbit(spin, (i * tau) / 4, 0.313)
    disk(ride, gold, 0, 0.401, 0, 0.013, 0.438)
    const dino = group(ride, 0, i % 2 ? 0.345 : 0.298, 0)
    ball(dino, paint, 0, 0, 0, 0.122, 0.075, 0.073)
    ball(dino, paint, 0.089, 0.07, 0, 0.046, 0.101, 0.048).rotation.z = -0.28
    ball(dino, paint, 0.118, 0.146, 0, 0.08, 0.061, 0.063)
    cone(dino, paint, -0.138, 0.019, 0, 0.05, 0.164).rotation.z = 1.21
    box(dino, '#be3164', -0.017, 0.057, 0, 0.102, 0.036, 0.121)
    for (const side of [-1, 1]) {
      box(dino, paint, side * 0.057, -0.066, 0, 0.045, 0.073, 0.086)
      box(dino, ink, 0.134, 0.163, side * 0.059, 0.021, 0.027, 0.012)
      cone(dino, gold, 0.096 + side * 0.022, 0.207, 0, 0.022, 0.048)
    }
  }
}

function pond(base: T.Group, spin: T.Group) {
  box(base, '#87d660', 0, 0.023, 0, 0.965, 0.046, 0.965)
  disk(base, '#f6da88', 0, 0.054, 0, 0.475, 0.041)
  disk(base, '#41cdef', 0, 0.069, 0, 0.439, 0.024)
  disk(base, '#209fcf', 0, 0.081, 0, 0.322, 0.008)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (0.302 + 0.044 * i)
      const z = s * (0.398 - 0.05 * i)
      const h = 0.24 + (i % 3) * 0.063
      box(base, '#248657', x, h / 2, z, 0.017, h, 0.017)
      box(base, '#92473d', x, h, z, 0.042, 0.118, 0.042)
      cone(base, '#52ab50', x - s * 0.044, 0.091, z, 0.056, 0.24).rotation.z = s * 0.36
    }
    ball(base, '#8097a7', s * 0.354, 0.067, -s * 0.378, 0.087, 0.068, 0.083)
    disk(base, '#53bb5a', s * 0.06, 0.091, s * 0.03, 0.085, 0.015)
  }
  for (let i = 0; i < 6; i++) {
    const petal = orbit(base, (i * tau) / 6, 0.048)
    ball(petal, '#ff77ac', 0, 0.134, 0, 0.032, 0.018, 0.052).rotation.x = -0.54
  }
  ball(base, gold, 0, 0.147, 0, 0.042)
  for (let i = 0; i < 3; i++) {
    const duck = orbit(spin, 0.58 - i * 1.02, 0.287)
    duck.position.y = 0.087
    duck.scale.setScalar(i ? 0.72 : 1)
    const tint = i ? '#ffe13c' : cream
    ball(duck, tint, 0, 0.04, 0, 0.128, 0.078, 0.087)
    ball(duck, tint, 0.068, 0.149, 0, 0.079)
    box(duck, '#ff792a', 0.151, 0.136, 0, 0.077, 0.03, 0.075)
    for (const side of [-1, 1]) {
      box(duck, ink, 0.099, 0.171, side * 0.068, 0.021, 0.024, 0.012)
      ball(duck, i ? gold : '#ffdf87', -0.036, 0.057, side * 0.073, 0.068, 0.036, 0.025)
      box(duck, '#c3f9ff', -0.095, 0.004, side * 0.105, 0.128, 0.007, 0.017).rotation.y = side * 0.41
    }
  }
}

function observatory(base: T.Group, spin: T.Group) {
  const violet = '#5852c4'
  box(base, '#8c90d8', 0, 0.032, 0, 0.965, 0.064, 0.965)
  disk(base, ink, 0, 0.092, 0, 0.409, 0.076)
  disk(base, cream, 0, 0.29, 0, 0.365, 0.336)
  box(base, violet, 0, 0.24, 0.348, 0.171, 0.24, 0.068)
  box(base, gold, 0, 0.103, 0.407, 0.219, 0.061, 0.112)
  for (let k = 1; k < 10; k++) {
    const window = orbit(base, (k * tau) / 10, 0.357)
    box(window, ink, 0, 0.322, 0, 0.139, 0.143, 0.033)
    box(window, '#50cefc', 0, 0.322, 0.016, 0.101, 0.105, 0.02)
  }
  disk(base, violet, 0, 0.47, 0, 0.405, 0.073)
  disk(base, gold, 0, 0.511, 0, 0.404, 0.022)
  ball(spin, '#3832a4', 0, 0.52, 0, 0.368, 0.366, 0.368)
  const outline = new T.Shape(
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * tau) / 10
      const r = i % 2 ? 0.039 : 0.081
      return new T.Vector2(r * Math.sin(a), r * Math.cos(a))
    }),
  )
  const badge = new T.Mesh(
    new T.ExtrudeGeometry(outline, { depth: 0.031, bevelEnabled: false }),
    new T.MeshBasicMaterial({ color: gold }),
  )
  badge.position.z = 0.346
  for (let i = 1; i < 8; i++) {
    const star = orbit(spin, (i * tau) / 8, 0)
    star.position.y = 0.52
    star.rotation.order = 'YXZ'
    star.rotation.x = i % 2 ? -0.74 : -0.35
    star.add(badge.clone())
  }
  const scope = group(spin, 0, 0.697, 0)
  scope.rotation.x = Math.PI / 2 - 0.94
  disk(scope, ink, 0, 0.298, 0, 0.116, 0.484)
  disk(scope, '#9184ff', 0, 0.45, 0, 0.129, 0.186)
  disk(scope, gold, 0, 0.562, 0, 0.156, 0.069)
  disk(scope, '#2266a9', 0, 0.6, 0, 0.121, 0.018)
  ball(scope, '#97f5ff', 0.037, 0.615, 0.025, 0.061, 0.012, 0.042)
}

// Two shared meshes per plot. Each clone has an independent local rotation.
export function cityAttraction(type: string): T.Group {
  const cached = models.get(type)
  if (cached) return cached.clone()
  const base = new T.Group()
  const spin = new T.Group()
  if (type === 'carousel') carousel(base, spin)
  else if (type === 'pond') pond(base, spin)
  else if (type === 'observatory') observatory(base, spin)
  else throw new RangeError('Unknown city attraction: ' + type)
  spin.name = 'spin'
  bake(base).add(bake(spin))
  models.set(type, base)
  return base.clone()
}
