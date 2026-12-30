import * as T from 'three'
import { bake, box, group, vec } from './common'
import { sign } from './rail-central'
import type { readRoute } from './rail-route.mjs'

type Route = ReturnType<typeof readRoute>

// All positions, including the camera and bogies, follow the same rounded line.
// A local -Z axis points along the outward journey.
export function place(route: Route, frame: T.Object3D, distance: number, direction = 1, half = 1) {
  const a = route.sample(distance - half), b = route.sample(distance + half)
  const x = (b.x - a.x) * direction, z = (b.z - a.z) * direction
  frame.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  frame.rotation.set(Math.atan2((b.y - a.y) * direction, Math.hypot(x, z)), Math.atan2(-x, -z), 0, 'YXZ')
  frame.updateMatrix()
  return Math.hypot(x, b.y - a.y, z)
}

function platform(world: T.Group, route: Route, at: number, name: string) {
  const station = group(world)
  place(route, station, at)
  const deck = group(station)
  box(deck, '#827673', 3.4, -.1, 0, 4.3, 1, 26)
  box(deck, '#fff2ab', 1.54, .42, 0, .28, .06, 26)
  for (const z of [-7, 0, 7]) {
    box(deck, '#27546b', 4.7, 2, z, .23, 3.4, .23)
    box(deck, '#27546b', 3.45, 3.38, z, 4.3, .15, .18)
    box(deck, '#ffe9a8', 2.8, 3.23, z, .4, .14, 1.3)
  }
  box(deck, '#b44331', 3.6, 3.65, 0, 5, .4, 18)
  box(deck, '#ffd880', 6.6, 1.66, 0, 3.2, 4, 13)
  for (const z of [-4, -2, 2, 4]) box(deck, '#326077', 4.96, 1.54, z, .1, 1.25, 1.3)
  box(deck, '#584236', 4.93, 1.5, 0, .12, 2.3, 1.28)
  bake(deck)
  sign(station, name, 4.48, 2.73, 0, 5)
}

export function surroundings(world: T.Group, route: Route) {
  platform(world, route, 0, route.first.station ?? 'Origin')
  platform(world, route, route.length, route.final.station ?? 'Terminus')
  // Refill a fixed window, independent of the number of tiles in the export.
  const material = new T.MeshLambertMaterial()
  function pool(geometry: T.BufferGeometry, count: number) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.frustumCulled = false
    world.add(mesh)
    return mesh
  }
  const blocks = pool(new T.BoxGeometry(), 5000)
  const peaks = pool(new T.ConeGeometry(1, 1, 8), 1800)
  const frame = new T.Object3D(), local = new T.Object3D(), colour = new T.Color()
  const matrix = new T.Matrix4()
  function part(tint: string, x: number, y: number, z: number, w: number, h: number, d: number, mesh = blocks) {
    local.position.set(x, y, z)
    local.scale.set(w, h, d)
    local.updateMatrix()
    mesh.setMatrixAt(mesh.count, matrix.multiplyMatrices(frame.matrix, local.matrix))
    mesh.setColorAt(mesh.count++, colour.set(tint))
  }
  const point = vec()
  const centreline = new Map<number, ReturnType<Route['sample']>>()
  function verge(at: number, side: number, landscape: string) {
    let state = Math.imul(at + 5001, 17431) ^ route.seed ^ (side * 59243)
    const random = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
    const city = landscape === 'city', mountain = landscape === 'mountain'
    const hills = mountain || landscape === 'hill'
    const count = landscape === 'woodland' ? 10 : city ? 2 : 3
    const crops = landscape === 'cropland'
    if (crops) {
      for (let i = 0; i < 6; i++) part(i % 2 ? '#e7b855' : '#dba24f', side * (9 + i * 2), -.45, 0, 2, .32, 9.9)
    }
    if (['river', 'open water'].includes(landscape)) {
      part('#51b9d5', side * 27, -.53, 0, 45, .5, 11)
      return
    }
    for (let i = 0; i < count; i++) {
      const x = side * (city ? 13 + i * 12 : hills ? 39 + random() * 25 : (crops ? 23 : 6) + random() * 30)
      const z = (random() - .5) * 9
      point.set(x, 0, z).applyMatrix4(frame.matrix)
      // Keep the inside of sharp bends and both platforms clear.
      const margin = hills ? 24 : city ? 9 : 5
      let clear = true
      for (let j = -100; j <= 100; j += 5) {
        const p = centreline.get(at + j)!
        if (Math.hypot(p.x - point.x, p.z - point.z) < margin) { clear = false; break }
      }
      if (!clear) continue
      if (city) {
        const height = 4 + Math.floor(random() * 5) * 2.6
        const tint = ['#e98a62', '#ffd586', '#f4e5cc', '#649ca9'][Math.floor(random() * 4)]
        part(tint, x, height / 2 - 1, 0, 7, height + 1, 7)
        part('#506276', x, height - .36, 0, 7.45, .43, 7.45)
        for (let floor = 1; floor < height - 1; floor += 2.6)
          for (const offset of [-2, 0, 2]) part('#355475', x - side * 3.52, floor, offset, .1, 1.3, 1.2)
      } else if (hills) {
        const h = (mountain ? 32 : 12) + random() * 15
        part(mountain ? '#7a8685' : '#66a66a', x, h / 2 - 4, z, 20, h, 20, peaks)
        if (mountain) part('#f3f9ff', x, h * .86 - 4, z, 5.8, h * .29, 5.8, peaks)
      } else {
        const h = 2.4 + random() * 4
        part('#73503b', x, .65, z, .42, 3.4, .42)
        part(random() < .5 ? '#26715d' : '#418351', x, h * .57, z, h * .34, h, h * .34, peaks)
        part('#569855', x, h * .88, z, h * .25, h * .74, h * .25, peaks)
      }
    }
  }
  let previous = Infinity
  return (distance: number) => {
    const centre = Math.floor(distance / 20) * 20
    if (centre === previous) return
    previous = centre
    centreline.clear()
    for (let d = centre - 300; d <= centre + 300; d += 5) centreline.set(d, route.sample(d))
    blocks.count = peaks.count = 0
    for (let at = centre - 200; at <= centre + 200; at += 2) {
      const length = place(route, frame, at)
      const edge = route.sample(at).edge
      const structure = at > 0 && at < route.length ? edge.structure : undefined
      const bridge = structure === 'bridge'
      const track = at >= -30 && at <= route.length + 30
      if (track) {
        part(bridge ? '#485664' : '#928777', 0, -.57, 0, 3.8, .42, length + .28)
        for (const z of [-.5, .5]) part('#68493b', 0, -.34, z * length / 2, 2.35, .13, .22)
        for (const s of [-1, 1]) {
          part('#bfccd3', s * .76, -.24, 0, .125, .115, length + .14)
          if (bridge) {
            part('#b34a32', s * 1.8, .49, 0, .19, .2, length + .24)
            part('#8a3829', s * 1.8, 0, 0, .16, 1.1, .16)
          }
          if (structure === 'tunnel') part('#636375', s * 2.6, 1.5, 0, .72, 5, length + .45)
        }
        if (structure === 'tunnel') part('#525568', 0, 3.83, 0, 6.1, .62, length + .45)
      }
      if (at % 10) continue
      part(bridge ? '#4bafcf' : '#82b85d', 0, bridge ? -9 : -3.75, 0, 235, 6, 13)
      if (bridge) {
        part('#77767b', 0, -3.9, 0, 2.4, 6.5, 1.6)
        continue
      }
      if (Math.abs(at) < 20 || Math.abs(at - route.length) < 20) continue
      verge(at, -1, edge.left)
      verge(at, 1, edge.right)
    }
    for (const mesh of [blocks, peaks]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
