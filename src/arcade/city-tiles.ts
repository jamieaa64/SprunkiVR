import * as T from 'three'
import { bake, box, ball, cone, disk, pine, group } from './common'
import { elevated, profile } from './railway.mjs'
import { structure } from './city-trains'
import { col, row, neighbors, cols, rows } from './town.mjs'

const terrain = new Map<string, T.Group>()
export function tile(type: string, links: number, gravel = true) {
  const id = [type, links, gravel].join('-')
  const cached = terrain.get(id)
  if (cached) return cached.clone()
  const g = new T.Group()
  if (type === 'road' || type === 'track') {
    const rail = type === 'track'
    if (gravel) box(g, rail ? '#a58c82' : '#52657a', 0, 0.016, 0, 0.99, 0.03, 0.99)
    const corner = [3, 6, 12, 9].indexOf(links)
    if (rail && corner !== -1) {
      const bend = group(g)
      bend.rotation.y = (-corner * Math.PI) / 2
      for (let j = 0; j < 12; j++) {
        const a = ((j + 0.5) * Math.PI) / 24
        if (j % 3 === 1)
          box(
            bend,
            '#644144',
            0.5 - 0.5 * Math.sin(a),
            0.044,
            0.5 - 0.5 * Math.cos(a),
            0.1,
            0.052,
            0.73,
          ).rotation.y = a
        for (const d of [0.28, 0.72])
          box(
            bend,
            '#d9e5ef',
            0.5 - d * Math.sin(a),
            0.083,
            0.5 - d * Math.cos(a),
            d * 0.146,
            0.048,
            0.064,
          ).rotation.y = a
      }
      links = 0
    } else if (!links) links = 5
    for (let i = 0; i < 4; i++) {
      if (!(links & (1 << i))) continue
      const arm = group(g)
      arm.rotation.y = (-i * Math.PI) / 2
      if (rail) {
        for (const x of [0.13, 0.39]) box(arm, '#644144', x, 0.044, 0, 0.12, 0.052, 0.73)
        for (const s of [-1, 1]) box(arm, '#d9e5ef', 0.25, 0.083, s * 0.22, 0.505, 0.048, 0.064)
      } else {
        box(arm, '#fff3ad', 0.31, 0.037, 0, 0.24, 0.01, 0.055)
        for (const s of [-1, 1]) box(arm, '#c7d5dd', 0.25, 0.038, s * 0.44, 0.49, 0.015, 0.03)
      }
    }
  } else if (type === 'park') {
    box(g, '#65be55', 0, 0.016, 0, 0.97, 0.033, 0.97)
    pine(g, -0.19, 0, -0.19, 0.85)
    pine(g, 0.16, 0, 0.03, 0.56)
    for (let j = -2; j <= 2; j++) ball(g, j % 2 ? '#faf465' : '#ff7292', j * 0.15, 0.1, 0.31, 0.072)
  } else if (type === 'station') {
    // The platform edge faces the same rail used by queueSpot in city-transit.
    const stop = group(g)
    stop.rotation.y = (-Math.max(0, links) * Math.PI) / 2
    box(stop, '#334364', 0, 0.038, 0, 0.99, 0.076, 0.98)
    box(stop, '#efe5d1', 0, 0.083, 0, 0.98, 0.02, 0.97)
    for (let k = -3; k <= 3; k++)
      box(stop, links < 0 ? '#ff6575' : '#ffb723', 0.421, 0.098, k * 0.136, 0.102, 0.018, 0.108)
    // Low bench, open shelter and a double-sided station clock.
    for (const z of [-0.36, 0.36]) {
      box(stop, '#24415f', -0.35, 0.41, z, 0.058, 0.64, 0.058)
      box(stop, '#1c918d', -0.35, 0.21, z, 0.09, 0.23, 0.09)
    }
    box(stop, '#e87945', -0.263, 0.218, 0, 0.185, 0.054, 0.7)
    box(stop, '#ffb452', -0.338, 0.324, 0, 0.049, 0.145, 0.68)
    for (const s of [-1, 1]) {
      const shade = group(stop, -0.258 + 0.113 * s, 0.745, 0)
      shade.rotation.z = -0.32 * s
      box(shade, '#16475b', 0, 0, 0, 0.272, 0.094, 0.994)
      box(shade, '#22c7ae', 0, 0.048, 0, 0.265, 0.072, 0.99)
      for (const z of [-0.36, -0.12, 0.12, 0.36])
        box(shade, '#11797b', 0, 0.083, z, 0.247, 0.025, 0.033)
    }
    const clock = group(stop, -0.2, 0.993, 0)
    clock.rotation.z = 0.28
    disk(clock, '#153954', 0, 0, 0, 0.205, 0.087).rotation.z = Math.PI / 2
    for (const s of [-1, 1]) {
      disk(clock, '#fffbd7', 0.049 * s, 0, 0, 0.168, 0.022).rotation.z = Math.PI / 2
      box(clock, '#253556', 0.064 * s, 0.055, 0, 0.022, 0.134, 0.028)
      box(clock, '#db4141', 0.067 * s, -0.018, -0.038, 0.023, 0.025, 0.102).rotation.x = -0.46
    }
  } else if (type === 'pizza') {
    box(g, '#fff1d3', 0, 0.03, 0, 0.96, 0.06, 0.97)
    box(g, '#ffc694', 0, 0.35, 0, 0.795, 0.599, 0.672)
    box(g, '#9b432f', 0, 0.115, 0, 0.823, 0.124, 0.697)
    for (const s of [-1, 1]) {
      box(g, '#156856', s * 0.24, 0.313, 0.353, 0.227, 0.247, 0.041)
      box(g, '#a6f4ff', s * 0.24, 0.313, 0.375, 0.177, 0.19, 0.027)
      box(g, '#fff9cc', s * 0.24, 0.313, 0.39, 0.021, 0.21, 0.021)
      for (const z of [-0.143, 0.143]) box(g, '#36516c', s * 0.402, 0.327, z, 0.022, 0.209, 0.178)
    }
    box(g, '#2c5a53', 0, 0.24, 0.359, 0.19, 0.37, 0.044)
    ball(g, '#ffca31', 0.056, 0.211, 0.393, 0.022)
    for (let j = 0; j < 9; j++) {
      const tint = ['#149165', '#fff8d9', '#f84443'][j % 3]
      box(g, tint, (j - 4) * 0.098, 0.511, 0.383, 0.099, 0.073, 0.199).rotation.x = 0.27
      ball(g, tint, (j - 4) * 0.098, 0.466, 0.461, 0.05, 0.055, 0.04)
    }
    box(g, '#9e3037', 0, 0.665, 0, 0.879, 0.078, 0.774)
    box(g, '#159578', 0, 0.705, 0, 0.841, 0.034, 0.721)
    const pie = group(g, 0, 0.979, 0.008)
    pie.rotation.x = 0.805
    disk(pie, '#b35a23', 0, 0, 0, 0.377, 0.083)
    disk(pie, '#ffae4c', 0, 0.05, 0, 0.371, 0.05)
    disk(pie, '#ffc', 0, 0.082, 0, 0.302, 0.024)
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3
      disk(pie, '#ee3621', 0.204 * Math.cos(a), 0.103, 0.204 * Math.sin(a), 0.073, 0.02)
      ball(
        pie,
        '#179b51',
        0.142 * Math.cos(a + 0.48),
        0.11,
        0.142 * Math.sin(a + 0.48),
        0.036,
        0.018,
        0.03,
      )
    }
    disk(pie, '#c92527', 0, 0.105, 0, 0.07, 0.022)
  } else if (type === 'office') {
    // A glass studio with a rooftop pencil marks the second Jobs interior.
    box(g, '#fff6d9', 0, 0.034, 0, 0.94, 0.068, 0.94)
    box(g, '#3d548c', 0, 0.443, 0, 0.75, 0.76, 0.69)
    for (const y of [0.315, 0.666]) {
      box(g, '#83e4fc', 0, y, 0, 0.766, 0.213, 0.705)
      for (const x of [-0.32, -0.12, 0.12, 0.32]) box(g, '#f0faff', x, y, 0, 0.037, 0.264, 0.726)
      for (const z of [-0.31, 0, 0.31]) box(g, '#f0faff', 0, y, z, 0.795, 0.264, 0.038)
    }
    box(g, '#6b5be2', 0, 0.843, 0, 0.853, 0.1, 0.795)
    box(g, '#fff6c5', 0, 0.258, 0.369, 0.266, 0.416, 0.056)
    box(g, '#394470', 0, 0.246, 0.4, 0.193, 0.35, 0.018)
    box(g, '#ffba52', 0, 0.49, 0.416, 0.4, 0.065, 0.156)
    const pencil = group(g, 0, 0.946, 0.04)
    pencil.rotation.z = -0.25
    box(pencil, '#ffb023', 0, 0, 0, 0.433, 0.123, 0.12)
    box(pencil, '#ff6781', -0.248, 0, 0, 0.082, 0.125, 0.122)
    cone(pencil, '#fff3c2', 0.273, 0, 0, 0.084, 0.123).rotation.z = -Math.PI / 2
    ball(pencil, '#293354', 0.317, 0, 0, 0.028)
  } else if (type === 'shop') {
    const height = 0.63,
      tint = '#ff895b'
    box(g, '#ffedcf', 0, 0.03, 0, 0.94, 0.06, 0.94)
    box(g, tint, 0, height / 2 + 0.05, 0, 0.75, height, 0.68)
    for (const s of [-1, 1]) {
      for (const z of [-0.14, 0.14]) box(g, '#335377', s * 0.38, 0.32, z, 0.02, 0.19, 0.16)
      box(g, '#fff2bd', s * 0.23, 0.31, 0.347, 0.21, 0.22, 0.038)
      box(g, '#235579', s * 0.23, 0.31, 0.367, 0.163, 0.17, 0.027)
      box(g, '#66c7de', s * 0.23, 0.348, 0.385, 0.148, 0.074, 0.012)
      box(g, '#335377', s * 0.19, 0.29, -0.347, 0.18, 0.18, 0.02)
    }
    box(g, '#613856', 0, 0.216, 0.357, 0.17, 0.34, 0.058)
    ball(g, '#ffd64e', 0.049, 0.21, 0.395, 0.022)
    for (let j = -3; j <= 3; j++)
      box(g, j % 2 ? '#ff3868' : '#fffadf', j * 0.123, 0.54, 0.393, 0.126, 0.11, 0.181).rotation.x = 0.25
    box(g, '#633e72', 0, 0.71, 0, 0.848, 0.104, 0.78)
    ball(g, '#ffbd56', 0, 0.865, 0, 0.284, 0.128, 0.15)
    for (const x of [-0.13, 0, 0.13])
      box(g, '#fff5c8', x, 0.932, 0.083, 0.039, 0.13, 0.066).rotation.z = -0.42
  }
  bake(g)
  terrain.set(id, g)
  return g.clone()
}

export function carBody() {
  const g = new T.Group()
  box(g, '#222843', 0, 0.165, 0, 0.55, 0.14, 0.79)
  const tint = '#ffb622'
  box(g, tint, 0, 0.285, 0, 0.54, 0.2, 0.79)
  box(g, '#a0eeff', 0, 0.451, -0.09, 0.47, 0.22, 0.45)
  box(g, '#ffbe24', 0, 0.587, -0.09, 0.57, 0.085, 0.566)
  for (const s of [-1, 1]) {
    box(g, tint, s * 0.234, 0.46, 0.13, 0.04, 0.25, 0.05)
    ball(g, '#fff6ac', s * 0.17, 0.291, 0.39, 0.064)
    for (const z of [-0.23, 0.23]) {
      disk(g, '#302b4b', s * 0.27, 0.16, z, 0.134, 0.089).rotation.z = Math.PI / 2
      disk(g, '#ceddea', s * 0.318, 0.16, z, 0.062, 0.013).rotation.z = Math.PI / 2
    }
  }
  return bake(g)
}

// One draw per connection pattern, independent of the length of a road.
// Each bucket holds packed plot IDs so a removal needs at most one matrix copy.
export function routeTiles(world: T.Group, cells: { type: string; rail?: string }[]) {
  type Bucket = { mesh: T.InstancedMesh; ids: number[] }
  const batches = new Map<string, Bucket>()
  const entries = new Map<number, { bucket: Bucket; slot: number }>()
  const matrix = new T.Matrix4()
  function update(bucket: Bucket) {
    const { mesh, ids } = bucket
    mesh.count = ids.length
    mesh.visible = !!mesh.count
    mesh.instanceMatrix.needsUpdate = true
    mesh.boundingSphere = null
  }
  return (i: number) => {
    const old = entries.get(i)
    if (old) {
      const { bucket, slot } = old
      const last = bucket.ids.pop()!
      if (last !== i) {
        bucket.ids[slot] = last
        entries.get(last)!.slot = slot
        bucket.mesh.getMatrixAt(bucket.ids.length, matrix)
        bucket.mesh.setMatrixAt(slot, matrix)
      }
      entries.delete(i)
      update(bucket)
    }
    const type = cells[i].type
    if (type !== 'road' && type !== 'track') return
    const links = neighbors(i).reduce(
      (mask, j, k) => (cells[j]?.type === type ? mask | (1 << k) : mask),
      0,
    )
    const kind = cells[i].rail
    const mask = elevated(cells[i]) ? profile(cells, neighbors(i)) : 0
    const key = kind ? [kind, links, mask].join('-') : type + links
    let bucket = batches.get(key)
    if (!bucket) {
      const track = tile(type, links, kind !== 'bridge')
      const sample = (kind ? structure(track, kind, links, mask) : track).children[0] as T.Mesh
      const mesh = new T.InstancedMesh(sample.geometry, sample.material, cells.length)
      mesh.name = key
      world.add(mesh)
      bucket = { mesh, ids: [] }
      batches.set(key, bucket)
    }
    const slot = bucket.ids.length
    entries.set(i, { bucket, slot })
    bucket.ids.push(i)
    bucket.mesh.setMatrixAt(
      slot,
      matrix.makeTranslation(col(i) - (cols - 1) / 2, 0, row(i) - (rows - 1) / 2),
    )
    update(bucket)
  }
}
