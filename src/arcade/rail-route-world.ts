import { riverBands } from './rail-rivers.mjs'
import { breadth, railCentre, headWidth } from './rail-dimensions.mjs'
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

function platform(world: T.Group, route: Route) {
  const station = group(world)
  station.scale.x = breadth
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
  const write = sign(station, '', 4.48, 2.73, 0, 5)
  return (stop?: { at: number; name: string }) => {
    station.visible = !!stop
    if (!stop) return
    place(route, station, stop.at)
    write(stop.name)
  }
}

export function surroundings(world: T.Group, route: Route) {
  // No more than 15 stops can fit in a 440 m window at 30 m spacing.
  const stations = Array.from({ length: Math.min(route.stops.length, 15) }, () => platform(world, route))
  const mono = route.style === 'mono'
  // Refill a fixed window, independent of the number of tiles in the export.
  const material = new T.MeshLambertMaterial()
  function pool(geometry: T.BufferGeometry, count: number) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.frustumCulled = false
    world.add(mesh)
    return mesh
  }
  const blocks = pool(new T.BoxGeometry(), 6600)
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
  let water: number[][] = []
  const centreline = new Map<number, ReturnType<Route['sample']>>()
  function verge(at: number, side: number, landscape: string) {
    let state = Math.imul(at + 5001, 17431) ^ route.seed ^ (side * 59243)
    const random = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
    if (landscape === 'beach') {
      // Extend each strip past its neighbours on bends. Sine waves shape
      // the shoreline independently of the random detail on the beach.
      const edge = 18 + 3 * Math.sin(at / 32 + route.seed) + 1.2 * Math.sin(at / 11)
      part('#f4d691', side * (edge + 5) / 2, -.64, 0, edge - 5, .31, 13)
      part('#42b8c8', side * (edge + 49), -.67, 0, 99, .26, 15)
      part('#e2fff8', side * edge, -.5, 0, 1.4, .05, 12)
      if ((at / 10 + route.seed) % 41 === 0) {
        const x = side * 11
        for (let i = 0; i < 4; i++) part(i % 2 ? '#e35642' : '#fff5d5', x, .55 + i * 2, 0, 3 - i * .23, 2, 3 - i * .23)
        part('#2d435c', x, 7.6, 0, 3.4, .3, 3.4)
        part('#ffdf76', x, 8.5, 0, 1.8, 1.6, 1.8)
        part('#b83937', x, 10, 0, 1.9, 1.6, 1.9, peaks)
      } else if (random() < .24) {
        part(random() < .5 ? '#e96952' : '#599ac5', side * 8, .44, 0, 2.8, 2, 2.7)
        part('#f9f4dc', side * 8, 1.55, 0, 3.3, .22, 3.2)
        part('#fff5db', side * 6.58, .4, 0, .08, 1.85, .91)
      }
      return
    }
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
      if (water.some(([lo, hi]) => x > lo - 5 && x < hi + 5)) continue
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
  let previous = Infinity, wasOutside = false
  return (distance: number, outside: boolean) => {
    const centre = Math.floor(distance / 20) * 20
    if (centre === previous && wasOutside === outside) return
    wasOutside = outside
    const nearby = route.stops.filter(s => Math.abs(s.at - centre) <= 220)
    stations.forEach((show, i) => show(nearby[i]))
    previous = centre
    centreline.clear()
    for (let d = centre - 300; d <= centre + 300; d += 5) centreline.set(d, route.sample(d))
    blocks.count = peaks.count = 0
    for (let at = centre - 200; at <= centre + 200; at += 2) {
      const length = place(route, frame, at)
      const edge = route.sample(at).edge
      const structure = at > 0 && at < route.length ? edge.structure : undefined
      const bridge = structure === 'bridge'
      const track = at >= -80 && at <= route.length + 80
      const station = nearby.some(s => Math.abs(at - s.at) < 17)
      const tunnel = structure === 'tunnel' && !station
      if (track && mono) {
        part('#5a698b', 0, -.69, 0, .93, .97, length + .14)
        part('#eff7fc', 0, -.28, 0, 1.21, .16, length + .14)
        if (!(at % 20)) part('#9bafc0', 0, -4.3, 0, 1.4, 7, 1.4)
      } else if (track) {
        part(bridge ? '#485664' : '#928777', 0, -.57, 0, 4.4, .42, length + .28)
        for (const z of [-.5, .5]) part('#68493b', 0, -.34, z * length / 2, 2.35, .13, .22)
        for (const s of [-1, 1]) {
          part('#bfccd3', s * railCentre, -.24, 0, headWidth, .115, length + .14)
          if (bridge) {
            part('#b34a32', s * 2.06, .49, 0, .19, .2, length + .24)
            part('#8a3829', s * 2.06, 0, 0, .16, 1.1, .16)
          }
          if (tunnel) {
            part('#424659', s * 2.9, outside ? -.14 : 1.5, 0, .6, outside ? 1 : 5, length + .45)
            if (!outside) part(at % 12 ? '#939ab2' : '#fff1b0', s * 2.56, 2.45, 0, .12, .18, length)
          }
        }
        if (tunnel && !outside) part('#525568', 0, 4.1, 0, 6.4, .58, length + .45)
      }
      if (at % 10) continue
      if (mono) {
        frame.position.y -= 7
        frame.updateMatrix()
      }
      part(bridge ? '#4bafcf' : '#82b85d', 0, bridge ? -9 : -3.75, 0, 235, 6, 13)
      if (bridge) {
        part('#77767b', 0, -3.9, 0, 2.4, 6.5, 1.6)
        continue
      }
      // Clip the shared map waterways to each ground strip. East/north
      // increase along world X/-Z. Bridge decks already have deep water.
      water = riverBands(route.rivers, route.first.at[0] + frame.position.x, route.first.at[1] - frame.position.z,
        Math.cos(frame.rotation.y), Math.sin(frame.rotation.y))
      for (const [lo, hi] of water) {
        part('#e5ce91', (lo + hi) / 2, -.69, 0, hi - lo + 3, .14, 13)
        part('#46accc', (lo + hi) / 2, -.63, 0, hi - lo, .19, 13)
      }
      if (station || tunnel) continue
      verge(at, -1, edge.left)
      verge(at, 1, edge.right)
    }
    for (const mesh of [blocks, peaks]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
