import { tread, capWidth } from './rail-dimensions.mjs'
import { margin } from './rail-sight.mjs'
import { clad } from './rail-facades'
import { platformFinish, trackFinish } from './rail-surfaces'
import { sectionAt, valleyTerrain } from './rail-landscape.mjs'
import { pieces, stages } from './pieces'
import * as T from 'three'
import { terrain, groundBatch } from './rail-terrain'
import { valleyHall, platformCanopy } from './rail-architecture'
import { group, bake, box, ball, pine, disk, cone } from './common'
import { branchX, fork, merge, span, stations, type service } from './valley.mjs'
import { bladeLength, junction } from './rail-points'
import { lineSignals } from './rail-signals'
import { rear } from './rail-walk.mjs'

const navy = '#243957'
function board(parent: T.Group, name: string, x: number, y: number, z: number, w: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 96
  const c = canvas.getContext('2d')!
  c.fillStyle = navy
  c.fillRect(0, 0, 512, 96)
  c.fillStyle = '#fffbed'
  c.font = 'bold 62px Fredoka, sans-serif'
  c.textAlign = 'center'
  c.fillText(name, 256, 68, 480)
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(new T.PlaneGeometry(w, w * 0.1875), new T.MeshBasicMaterial({ map }))
  parent.add(panel)
  panel.position.set(x, y, z)
  return panel
}

const roofs = ['#176299', '#169167', '#236454', '#c05239', '#644f99', '#0b8fbc']

function* platform(world: T.Group, name: string, id: number) {
  const station = group(world)
  const g = group(station)
  const length = 18 + rear
  box(g, '#82655e', 3.82, -.005, rear / 2, 5.26, .65, length - .04)
  box(g, '#efe0c0', 3.82, 0.36, rear / 2, 5.3, 0.08, length)
  for (const z of [-7, rear + 6.5]) {
    for (const s of [-1, 1]) {
      box(g, roofs[id], 5.7, 1.65, z + 1.1 * s, 0.14, 2.55, 0.14)
      box(g, navy, 5.2, 0.54, z + s * 0.76, 0.41, 0.32, 0.08)
    }
    box(g, '#ffbf3d', 5.7, 2.88, z, 2.4, 0.22, 3.74)
    box(g, roofs[id], 5.7, 3.05, z, 2.55, 0.13, 3.92)
    box(g, '#cb604b', 5.2, 0.72, z, 0.56, 0.09, 1.96)
    box(g, '#cb604b', 5.43, 0.91, z, 0.09, 0.4, 1.96)
  }
  // Keep the support behind the lettering on both rotated end boards.
  box(g, navy, 2.52, 1.34, -8.41, 0.09, 2, 0.1)
  board(station, name, 2.46, 2.31, -8.3, 2.48).rotation.y = -0.51
  box(g, navy, 3.39, 1.34, rear + 6.41, 0.09, 2, 0.1)
  board(station, name, 3.45, 2.31, rear + 6.3, 3.4).rotation.y = Math.PI * 0.83
  if (id === 0) {
    box(g, roofs[id], 6.52, 0.71, -5.4, 0.12, 0.74, 7.2)
    box(g, roofs[id], 6.52, 0.71, 14, 0.12, 0.74, 24.4)
  } else box(g, roofs[id], 6.52, 0.71, rear / 2, 0.12, 0.74, length)
  for (const z of id ? [4.3, 12.9] : [12.9]) {
    box(g, roofs[id], 6.52, 1.55, z, 0.12, 1.8, 0.11)
    board(station, name, 6.42, 2.21, z, 3).rotation.y = -Math.PI / 2
  }
  yield
  const roof = group(station)
  platformCanopy(roof, 'valley', id, roofs[id])
  valleyHall(g, roof, id, roofs[id])
  landmark(g, id)
  yield
  bake(g)
  bake(roof)
  platformFinish('valley', g, roof)
  return { station, roof }
}

// Place the main landmark across the tracks, visible through the windows
// on approach and from each of the three platform entrances.
function landmark(g: T.Group, id: number) {
  const tower = group(g, -10, -0.4, -10)
  const cream = '#fff4d5', red = '#e64342'
  if (id === 0) {
    box(tower, '#cc6c4c', 0, 5, 0, 3.8, 10, 3.8)
    for (const y of [2, 6, 9.9]) box(tower, cream, 0, y, 0, 4.1, 0.35, 4.1)
    cone(tower, '#286682', 0, 11.6, 0, 3.05, 3.4)
    for (const angle of [0, Math.PI / 2]) {
      const clock = group(tower, 0, 8, 0)
      clock.rotation.y = angle
      disk(clock, navy, 0, 0, 1.91, 1.46, 0.15).rotation.x = Math.PI / 2
      disk(clock, cream, 0, 0, 2, 1.32, 0.1).rotation.x = Math.PI / 2
      box(clock, navy, 0, 0.52, 2.09, 0.14, 1.1, 0.08)
      box(clock, navy, 0.4, 0, 2.09, 0.91, 0.14, 0.08)
    }
  } else if (id === 1) {
    for (let i = 0; i < 3; i++) {
      disk(tower, cream, 0, i * 1.22 + 0.38, 0, 3.3 - i, 0.48)
      disk(tower, '#48d5fa', 0, i * 1.22 + 0.63, 0, 3.15 - i, 0.15)
      disk(tower, '#8ae7ff', 0, i * 1.22 + 1, 0, 0.55 - i * 0.17, 1.38)
    }
    ball(tower, '#ffe042', 0, 4.08, 0, 0.56)
  } else if (id === 2) {
    for (let j = 0; j < 3; j++) pine(tower, -j * 2, 0, j * 6, 6 + j * 1.5)
    cottage(g, 10, 5, 2)
  } else if (id === 3) {
    disk(tower, cream, 0, 3.6, 0, 2.3, 7.2)
    cone(tower, red, 0, 8.1, 0, 2.77, 2)
    const sails = group(tower, 2.4, 5.4, 0)
    sails.rotation.x = 0.61
    for (const side of [-1, 1]) {
      box(sails, navy, 0, side * 2.49, 0, 0.2, 5, 0.2)
      box(sails, navy, 0, 0, side * 2.49, 0.2, 0.2, 5)
      box(sails, '#ffc14b', 0, side * 3.1, side * 0.6, 0.15, 3.69, 1.08)
      box(sails, '#ffc14b', 0, side * -0.6, side * 3.1, 0.15, 1.08, 3.69)
    }
    ball(sails, red, 0, 0, 0, 0.47)
  } else if (id === 4) {
    // Stone towers and a footbridge across both tracks.
    box(tower, '#847089', 9, 5.2, 0, 18, 0.82, 2.6)
    for (const x of [0, 18]) {
      box(tower, '#ad8483', x, 3.9, 0, 3.4, 7.8, 3.7)
      box(tower, cream, x, 7.55, 0, 3.8, 0.47, 4)
      cone(tower, navy, x, 8.87, 0, 2.85, 2.61)
    }
    for (const z of [-1.2, 1.2]) {
      box(tower, navy, 9, 6.54, z, 15, 0.14, 0.14)
      for (let i = 2; i <= 16; i++) box(tower, navy, i, 6, z, 0.13, 1.12, 0.13)
    }
  } else {
    for (let i = 0; i < 6; i++) disk(tower, i % 2 ? cream : red, 0, i * 1.45 + 0.69, 0, 2 - i * 0.16, 1.46)
    disk(tower, navy, 0, 8.8, 0, 1.96, 0.4)
    disk(tower, '#ffed68', 0, 9.96, 0, 1.09, 2)
    cone(tower, red, 0, 11.42, 0, 1.86, 1.36)
    for (let j = 0; j < 5; j++) {
      box(g, ['#e35254', '#2babbe', '#ffbf56'][j % 3], 15, 0.76, j * 3.35, 3, 2.32, 3)
      box(g, cream, 13.48, 0.61, j * 3.35, 0.11, 1.92, 1.21)
      box(g, navy, 15, 2.03, j * 3.35, 3.42, 0.24, 3.31)
    }
  }
}

function cottage(g: T.Group, x: number, z: number, i: number) {
  const h = i % 3 ? 2.55 : 4.7
  clad('brick', g, i % 2 ? '#e7966b' : '#fff0b4', x, h / 2 - 0.3, z, 3.6, h, 4.6)
  for (const s of [-1, 1]) {
    clad('tile', g, '#a14342', x, h + 0.11, z + 1.17 * s, 4.05, 0.23, 2.97).rotation.x = s * 0.47
    for (let y = 0.9; y < h; y += 2) {
      box(g, '#fff7df', x - 1.82 * Math.sign(x), y, z + 1.26 * s, 0.09, 1.2, 0.97)
      box(g, navy, x - 1.88 * Math.sign(x), y, z + 1.26 * s, 0.05, 0.98, 0.77)
    }
  }
  box(g, '#ad5649', x + 1, h + 0.75, z + 0.8, 0.56, 1.75, 0.56)
  box(g, '#257a80', x - 1.83 * Math.sign(x), 0.54, z, 0.12, 1.76, 0.74)
}

export function track(g: T.Group, start: number, offset: number, route: number, forked = false) {
  // Straight sections share continuous rails and ballast. Keep each
  // sleeper, and only subdivide the rails where they follow a curve.
  if (start === 0 && !forked) {
    box(g, '#8e8391', offset, -0.34, -10, 2.34, 0.19, 20.02)
    for (let i = 0; i < 20; i++) box(g, '#77574c', offset, -0.224, -i - 0.5, 1.73, 0.08, 0.21)
    for (const s of [-1, 1]) {
      box(g, '#404456', offset + s * tread, -0.17, -10, capWidth * .8, 0.096, 20.02)
      box(g, '#d0dbe4', offset + s * tread, -0.113, -10, capWidth, 0.027, 20.02)
    }
    return
  }
  for (let i = 0; i < 20; i += 2) {
    const a = branchX(start + i, route), b = branchX(start + i + 2, route)
    const part = group(g, offset + (a + b) / 2, 0, -i - 1)
    part.rotation.y = -Math.atan2(b - a, 2)
    const length = Math.hypot(2, b - a) + 0.02
    const moving = forked && (start + i < fork + bladeLength || start + i >= merge - bladeLength)
    // One bed across both sets of blades avoids coplanar sleepers at the tips.
    if (!moving || route < 0) {
      const bed = moving ? group(g, 0, 0, -i - 1) : part
      const spread = moving ? Math.abs(a + b) : 0
      box(bed, '#8e8391', 0, -0.34, 0, 2.34 + spread, 0.19, length)
      for (const s of [-1, 1]) box(bed, '#77574c', 0, -0.224, s * 0.5, 1.73 + spread, 0.08, 0.21)
    }
    for (const s of [-1, 1]) {
      if (moving && s === -route) continue
      box(part, '#404456', s * tread, -0.17, 0, capWidth * .8, 0.096, length)
      box(part, '#d0dbe4', s * tread, -0.113, 0, capWidth, 0.027, length)
    }
  }
}

function bridge(g: T.Group, stone: boolean) {
  const paint = stone ? '#bd8570' : '#217897'
  box(g, paint, -1.5, -0.72, -10, 6.6, 0.74, 20)
  // Each span has a curved arch and a half pier at either end.
  const shape = new T.Shape()
  shape.moveTo(0, -1)
  shape.lineTo(20, -1)
  shape.lineTo(20, -10.2)
  shape.lineTo(19, -10.2)
  shape.lineTo(19, -8)
  shape.bezierCurveTo(19, 0.8, 1, 0.8, 1, -8)
  shape.lineTo(1, -10.2)
  shape.lineTo(0, -10.2)
  shape.closePath()
  const arch = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: 6.1, bevelEnabled: false }),
    new T.MeshLambertMaterial({ color: paint }))
  arch.rotation.y = Math.PI / 2
  arch.position.x = -4.55
  g.add(arch)
  for (const s of [-1, 1]) {
    const x = -1.5 + s * 3.12
    box(g, navy, x, 0.46, -10, 0.11, 0.11, 20)
    for (let j = 0; j < 10; j++) box(g, navy, x, 0.02, -2 * j, 0.15, 0.96, 0.18)
    if (!stone) {
      box(g, paint, x, 4.9, -10, 0.25, 0.25, 20)
      for (let i = 0; i < 4; i++)
        box(g, paint, x, 2.2, -2.5 - i * 5, 0.23, 0.27, 7.42).rotation.x = i % 2 ? 0.82 : -0.82
    }
  }
  if (!stone) box(g, paint, -1.5, 4.9, -10, 6.32, 0.25, 0.24)
}

function tunnel(g: T.Group) {
  for (const x of [-15.7, -5.1]) box(g, '#574f66', x, 1.61, -10, 1.1, 4.5, 20)
  box(g, '#393249', -10.4, 4.3, -10, 11.74, 1.06, 20)
  ball(g, '#63a768', -10, 8.5, -10, 10, 4.5, 15)
  for (let j = 0; j < 4; j++) {
    box(g, '#fff1a3', -10, 3.72, -5 * j, 1.12, 0.12, 0.35)
    for (const x of [-15.05, -5.75])
      box(g, '#9c8695', x, 1.63, -5 * j, 0.24, 4, 0.42)
  }
}

// Short, shared scenery tiles keep distant towns and bridges out of the draw list.
function landscape(kind: number, variant: number) {
  const g = new T.Group(), ground = new T.Group()
  if (kind === 6 || kind === 7) {
    bridge(g, kind === 7)
    return terrain(g, ground, { x: 0, y: -10.035, z: -10, width: 426 })
  }
  if (kind === 0) {
    // Leave the stairwell beside Central clear of the terrain below ground.
    box(ground, '#86cb69', -101.75, -5.7, -10, 216.5, 10.6, 20)
    box(ground, '#86cb69', 110.25, -5.7, -10, 199.5, 10.6, 20)
    box(g, '#526a79', 8.5, -10.8, -10, 4, 0.5, 20)
  } else box(ground, variant ? '#86cb69' : '#a8d968', 0, -5.7, -10, 420, 10.6, 20)
  for (const side of [-1, 1]) {
    const edge = kind === 8 ? 20 : 12
    if (kind === 0 || kind === 3 || (kind === 8 && side > 0)) {
      for (let i = 0; i < 3; i++) cottage(g, side * (edge + 2), -3 - i * 6.6, i + variant)
      box(g, '#408557', side * (edge - 0.4), 0.05, -10, 0.57, 0.93, 19.4)
      if (kind === 0) {
        const height = 7 + variant * 3 + side
        clad('masonry', g, '#7991b8', side * 25, height / 2, -9, 10, height, 13)
      }
    } else if (kind === 1) {
      box(g, variant === 2 ? '#eba745' : '#c1d340', side * 19, -0.31, -10, 12, 0.29, 19)
      for (let j = 0; j < 5; j++) {
        box(g, '#935945', side * 11, 0.16, -4 * j, 0.14, 1.12, 0.14)
        ball(g, j % 2 ? '#ffda52' : '#fb788f', side * 10.5, -0.09, -4 * j, 0.31)
      }
      box(g, '#ba7955', side * 11, 0.42, -10, 0.14, 0.16, 20)
      if (variant === 2) disk(g, '#ffe47a', side * 17, 0.72, -8, 1.1, 1.76).rotation.x = Math.PI / 2
    }
    for (let j = 0; j < (kind === 2 ? 11 : 4); j++) {
      const seed = variant * 13 + j * 7 + side
      const x = side * (edge + (kind === 2 ? 3 : 9) + 4 * Math.sin(seed))
      pine(g, x, -0.41, -j * 4.7 % 20, (kind === 2 ? 5.8 : 3.2) + Math.cos(seed))
    }
    ball(g, side > 0 ? '#5baf82' : '#63ac90', side * 42, -2, -10, 17, 10 + 4 * Math.cos(variant), 17)
    ball(g, '#fffbf2', side * 29, 16 + side * variant * 2, -8, 7, 1.5, 3)
  }
  return terrain(g, ground)
}

// The whole headland is measured from the lighthouse station. Use the
// same tide and wave vertices through both viaducts and around the point.
const tide = -4.8
const bayWater = { x: 0, y: tide, z: -10, width: 426 }
const shoreline = (s: number) => -31 - 7 * Math.sin(s / 28) - 4 * Math.cos(s / 15)
function headland(start: number) {
  const g = new T.Group(), geometry = new T.BufferGeometry()
  const positions: number[] = [], colours: number[] = [], indices: number[] = []
  const beach: [number, number] = [shoreline(start), shoreline(start + 20)]
  const tint = new T.Color()
  for (let d = 0; d <= 20; d += 2) {
    const s = start + d
    const edge = T.MathUtils.lerp(beach[0], beach[1], d / 20)
    const end = Math.min(s + 220, 120 - s)
    const first = positions.length / 3
    function strip(x: number, y: number, colour: string, taper = 18) {
      const h = taper ? T.MathUtils.lerp(tide - 1, y, T.MathUtils.smoothstep(end, 0, taper)) : y
      positions.push(x, h, -d)
      tint.set(colour).toArray(colours, colours.length)
    }
    strip(edge - 8, tide - 2, '#bf995e')
    strip(edge, tide, '#d4aa76')
    strip(edge + 2, tide + .52, '#efd39b')
    strip((edge - 12) / 2, -2.2, '#ffe7b3')
    strip(-14, -.78 + .16 * Math.sin(s / 4), '#f8d491')
    strip(-12, -.4, '#b6c875')
    strip(-7, -.4, '#84b762')
    strip(-4.8, -.4, '#91bf67', 0)
    strip(1.8, -.4, '#91bf67', 0)
    strip(5, -.4, '#a2c566')
    strip(21, -.4, '#89be70')
    strip(34, 1.7 + Math.sin(s / 12), '#71ae62', 30)
    strip(60, 5 + 3 * Math.cos(s / 18), '#62a876', 46)
    strip(115, 9 + 4 * Math.sin(s / 28), '#649e7b', 66)
    strip(210, 2, '#72ab89', 85)
    if (d) {
      const width = positions.length / 3 - first
      for (let a = first - width; a < first - 1; a++)
        indices.push(a, a + 1, a + width, a + 1, a + width + 1, a + width)
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry))
  const seed = start / 20
  if (start === -220 || start === 100) {
    box(g, '#897c73', -1.5, -2.9, start < 0 ? -1 : -19, 6.6, 4.98, 2)
  } else {
    if (start >= -80 && start <= 60) {
      box(g, '#c9b590', 11, -.39, -10, 2.4, .04, 20)
      if (start !== -20) {
        const z = -10 + 5 * Math.sin(seed * 5)
        cottage(g, 17, z, seed + 4)
        box(g, '#d8bd8e', 13.7, -.39, z, 3, .04, 1.3)
        box(g, '#548746', 16, .04, z - 3.6, 7.5, .9, .7)
      }
    }
    for (let i = 0; i < 5; i++) {
      const n = seed * 7 + i
      const x = 23 + 3 * Math.cos(n * 8) + 2 * Math.sin(seed * 5)
      pine(g, x, -.42, -2 - i * 3.6 + 1.5 * Math.sin(n * 6), 4.3 + 2 * Math.sin(n))
      if (Math.sin(n * 4) < -.1) continue
      const size = .4 + .25 * Math.cos(n)
      for (let j = -1; j <= 1; j++)
        ball(g, j ? '#a1b462' : '#799846', -12 + Math.cos(n * 3) + .42 * j, -.54,
          -2 - i * 3.6 + j * .7, size * 1.4, size * (j ? .8 : 1.3), size)
    }
  }
  if (Math.cos(seed * 1.9) < .3) {
    for (let i = 0; i < 9; i++) {
      const size = .65 + .41 * Math.cos(i + seed)
      ball(g, i % 2 ? '#847974' : '#9c9381', shoreline(start + 10) + 2 * Math.sin(i * 4),
        tide + .1, -5 - i * 1.2, size * 1.65, size, size * 1.4)
    }
  }
  if ([-180, -60, -20, 60].includes(start)) {
    const boat = group(g, -56 + 13 * Math.sin(seed * 2), tide, -10)
    boat.userData.boat = true
    boat.rotation.y = Math.sin(seed)
    ball(boat, '#a0382a', 0, .1, 0, 1.4, .85, 3.7)
    ball(boat, '#f9edd1', 0, .54, 0, 1.32, .55, 3.5)
    box(boat, navy, 0, 3.28, 0, .16, 5.44, .16)
    cone(boat, '#fff9d8', 0, 3.5, 1.1, .26, 4.8, 1.28)
    cone(boat, '#f6bb51', 0, 3, -.92, .22, 3.6, 1.05)
  }
  return terrain(g, new T.Group(), { ...bayWater, beach })
}

export function* valley(world: T.Group) {
  const platforms = yield* stages(stations.length, i => platform(world, stations[i], i))
  const bay = yield* pieces(17, i => headland(i * 20 - 220))
  const tiles = yield* pieces(9, kind =>
    kind === 5 ? bay : Array.from({ length: kind === 6 || kind === 7 ? 1 : 3 }, (_, v) => landscape(kind, v)))
  const floor = groundBatch(world, 2 * ((span + 2 * margin) / 20), span)
  const sections: { variant: number; start: number; g: T.Group; split: T.Group | null; scenery: T.Group }[] = []
  // Beyond the individual sleepers, keep the beds and the fork visible in
  // a single draw. Refill only as a section crosses the detail boundary.
  const distant = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial({ color: '#715f5a' }),
    3 * (span + 2 * margin) / 20)
  distant.frustumCulled = false
  world.add(distant)
  const bed = new T.Matrix4()
  const straight = new T.Group()
  track(straight, 0, 0, -1)
  track(straight, 0, -3, -1)
  bake(straight)
  trackFinish('track', straight)
  // Keep forward and rear batches separate for camera culling.
  const rail = straight.children[0] as T.Mesh
  const tracks = [0, 1].map(() => new T.InstancedMesh(rail.geometry, rail.material, 10))
  world.add(...tracks)
  for (let start = -margin; start < span + margin; start += 20) {
    const g = group(world)
    const split = start >= fork && start < merge ? group(g) : null
    if (split) {
      track(split, start, 0, -1, true)
      track(split, start, -3, -1)
      track(split, start, 0, 1, true)
      if (start >= 280 && start < 340) {
        const bore = group(g)
        tunnel(bore)
        bake(bore)
        trackFinish('track', bore)
        bore.name = 'Branch tunnel'
      }
      bake(split)
      trackFinish('track', split)
    }
    const variant = ((start + span) / 20) % 3
    const scenery = group(g)
    if (sections.length % 5 === 0) yield
    sections.push({ variant, start, g, split, scenery })
  }
  const signals = lineSignals(world, span, 1.74, 13)
  const points = junction(world)
  let previous = -1
  return (trip: ReturnType<typeof service>, cutaway: boolean, dt: number, time: number, low: boolean) => {
    const { distance, station, next, split } = trip
    for (let i = 0; i < platforms.length; i++) {
      const { station: stop, roof } = platforms[i]
      roof.visible = !cutaway
      stop.position.z = distance - (i === station ? 0 : span)
      stop.visible = (i === station || i === next) && Math.abs(stop.position.z) < (low ? 290 : 356)
    }
    const changed = floor.begin(distance, station, next, low, time, split)
    const slice = Math.floor(distance / 20)
    const refresh = changed || slice !== previous
    previous = slice
    distant.position.z = distance
    if (refresh) distant.count = 0
    for (const track of tracks) {
      track.position.z = distance
      if (refresh) track.count = 0
    }
    for (const { variant, start, g, split: branch, scenery } of sections) {
      g.position.z = distance - start
      // Only exterior cameras can pull back beyond the rear coach.
      const reach = (low ? 220 : 340) + (cutaway ? 96 : 36)
      g.visible = Math.abs(g.position.z - 10) < reach
      if (!refresh) continue
      const forked = !!branch && split
      const close = Math.abs(slice - start / 20) <= (low || !cutaway ? 5 : 7)
      if (close && !forked) {
        const track = tracks[start < slice * 20 ? 0 : 1]
        track.setMatrixAt(track.count++, bed.makeTranslation(0, 0, -start))
      }
      if (branch) branch.visible = close && forked
      if (!close) {
        for (let route = -1; route <= (forked ? 1 : 0); route++) {
          const a = forked ? branchX(start, route) : 0
          const b = forked ? branchX(start + 20, route) : 0
          bed.set(2.34, 0, a - b, (a + b) / 2 - (route === 0 ? 3 : 0),
            0, .23, 0, -.29, 0, 0, 20, -start - 10, 0, 0, 0, 1)
          distant.setMatrixAt(distant.count++, bed)
        }
      }
      if (!changed) continue
      const bore = g.getObjectByName('Branch tunnel')
      if (bore) bore.visible = forked
      const section = sectionAt(trip, start)
      const kind = valleyTerrain(section)
      const index = kind === 5 ? (section.local - (section.split ? 0 : span) + 220) / 20 : variant % tiles[kind].length
      const tile = tiles[kind][index]
      const crossing = section.sector === 4 && (kind === 6 || kind === 7)
      floor.put(crossing ? { ...tile, water: bayWater } : tile, scenery, start)
    }
    if (refresh) {
      distant.instanceMatrix.needsUpdate = true
      for (const track of tracks) {
        track.instanceMatrix.needsUpdate = true
        track.computeBoundingSphere()
      }
    }
    floor.end()
    signals(trip)
    points(trip, dt)
  }
}
