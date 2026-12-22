import * as T from 'three'
import { group, bake, box, ball, pine } from './common'
import { trainCar } from './city-trains'
import { branchX, fork, merge, span, stations } from './valley.mjs'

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
  map.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(new T.PlaneGeometry(w, w * 0.1875), new T.MeshBasicMaterial({ map }))
  parent.add(panel)
  panel.position.set(x, y, z)
  return panel
}

function platform(world: T.Group, name: string) {
  const station = group(world)
  const g = group(station)
  box(g, '#82655e', 3.82, 0.01, 0, 5.3, 0.68, 18)
  box(g, '#efe0c0', 3.82, 0.36, 0, 5.3, 0.08, 18)
  box(g, '#ffb809', 1.44, 0.405, 0, 0.11, 0.012, 18)
  for (let i = -8; i <= 8; i++) {
    box(g, '#fffcee', 1.23, 0.41, i, 0.1, 0.021, 0.82)
    box(g, '#cebda9', 4, 0.401, i, 4.9, 0.006, 0.018)
  }
  // Keep the approach to the doorway clear for the platform camera.
  for (const z of [5, 8]) {
    box(g, '#15838a', 5.7, 1.65, z, 0.14, 2.55, 0.14)
    box(g, '#fffded', 5.7, 2.71, z, 1.39, 0.1, 0.15)
    box(g, '#ffbf3d', 5.7, 2.88, z, 2.4, 0.22, 3.1)
    box(g, '#136368', 5.7, 3.05, z, 2.55, 0.13, 3.1)
  }
  for (const z of [-7, 6.5]) {
    box(g, '#cb604b', 5.2, 0.72, z, 0.56, 0.09, 1.96)
    box(g, '#cb604b', 5.43, 0.91, z, 0.09, 0.4, 1.96)
    for (const s of [-1, 1]) box(g, navy, 5.2, 0.54, z + s * 0.76, 0.41, 0.32, 0.08)
  }
  box(g, navy, 2.46, 1.34, -8.3, 0.09, 2, 0.1)
  board(station, name, 2.46, 2.31, -8.3, 2.48).rotation.y = -0.51
  box(g, navy, 3.45, 1.34, 6.3, 0.09, 2, 0.1)
  board(station, name, 3.45, 2.31, 6.3, 3.4).rotation.y = Math.PI * 0.83
  bake(g)
  return station
}

function cottage(g: T.Group, x: number, z: number, i: number) {
  const h = i % 3 ? 2.55 : 4.7
  box(g, i % 2 ? '#e7966b' : '#fff0b4', x, h / 2 - 0.3, z, 3.6, h, 4.6)
  for (const s of [-1, 1]) {
    box(g, '#a14342', x, h + 0.11, z + 1.17 * s, 4.05, 0.23, 2.97).rotation.x = s * 0.47
    for (let y = 0.9; y < h; y += 2) {
      box(g, '#fff7df', x - 1.82 * Math.sign(x), y, z + 1.26 * s, 0.09, 1.2, 0.97)
      box(g, navy, x - 1.88 * Math.sign(x), y, z + 1.26 * s, 0.05, 0.98, 0.77)
    }
  }
  box(g, '#ad5649', x + 1, h + 0.75, z + 0.8, 0.56, 1.75, 0.56)
  box(g, '#257a80', x - 1.83 * Math.sign(x), 0.54, z, 0.12, 1.76, 0.74)
}

function track(g: T.Group, start: number, offset: number, route: number) {
  for (let i = 0; i < 20; i += 2) {
    const a = branchX(start + i, route), b = branchX(start + i + 2, route)
    const part = group(g, offset + (a + b) / 2, 0, -i - 1)
    part.rotation.y = -Math.atan2(b - a, 2)
    const length = Math.hypot(2, b - a) + 0.02
    box(part, '#8e8391', 0, -0.34, 0, 2.34, 0.19, length)
    for (const s of [-1, 1]) {
      box(part, '#77574c', 0, -0.224, s * 0.5, 1.73, 0.08, 0.21)
      box(part, '#404456', s * 0.54, -0.17, 0, 0.093, 0.096, length)
      box(part, '#d0dbe4', s * 0.54, -0.113, 0, 0.11, 0.027, length)
    }
  }
}

// Bake in short sections so the renderer can cull everything beyond the next bend.
export function valley(world: T.Group) {
  const platforms = stations.map(name => platform(world, name))
  const sections: { start: number; g: T.Group }[] = []
  for (let start = -80; start < span + 80; start += 20) {
    const g = group(world)
    const n = (start + span) % span
    const bridge = n >= 120 && n < 180
    track(g, n, 0, -1)
    track(g, n, -3, -1)
    if (n >= fork && n < merge) track(g, n, 0, 1)
    box(g, bridge ? '#46cce6' : n % 60 ? '#86cb69' : '#a8d968', 0,
      bridge ? -4.3 : -0.66, -10, 160, 0.53, 20)
    if (bridge) {
      box(g, '#756782', -1.5, -0.72, -10, 6.6, 0.68, 20)
      box(g, '#826b71', -1.5, -2.4, -10, 6.1, 4, 1.6)
      for (const x of [-4.6, 1.6]) {
        box(g, navy, x, 0.46, -10, 0.11, 0.11, 20)
        for (let j = 0; j < 10; j++)
          box(g, '#36567c', x, 0.02, -2 * j, 0.15, 0.96, 0.18)
      }
      for (let i = 0; i < 7; i++) box(g, '#c5ffff', i * 6 - 15, -4, -i * 2, 2.6, 0.04, 0.14)
    } else {
      for (const s of [-1, 1]) {
        const edge = n >= fork && n < merge ? 20 : 9
        if (n < 80 || n >= 520 || (s > 0 && edge === 20)) {
          for (let i = 0; i < 3; i++) cottage(g, s * (edge + 1), -3 - 6.5 * i, i + n / 20)
          box(g, '#408557', s * (edge - 1.5), 0.05, -10, 0.57, 0.93, 19.4)
        }
        for (let j = 0; j < 6; j++) {
          const seed = n * 0.83 + j * 7 + s
          const x = s * (edge + 7 + 4 * Math.sin(seed))
          pine(g, x, -0.41, -j * 3.4, 2.8 + Math.cos(seed))
        }
        ball(g, s > 0 ? '#5baf82' : '#63ac90', s * 41, -2, -10, 17, 10 + 4 * Math.cos(n), 17)
        ball(g, '#fffbf2', s * 29, 15 + Math.sin(n) * 5, -8, 7, 1.5, 3)
      }
    }
    if (n >= 280 && n < 340) {
      for (const x of [-15.3, -5.4]) box(g, '#574f66', x, 1.61, -10, 1.1, 4.5, 20)
      box(g, '#393249', -10.35, 4, -10, 11, 1.06, 20)
      ball(g, '#63a768', -10, 4.41, -10, 7, 4, 14)
      for (let j = 0; j < 4; j++) {
        box(g, '#fff1a3', -10, 3.44, -5 * j, 1.12, 0.12, 0.35)
        box(g, '#9c8695', -6.03, 1.63, -5 * j, 0.24, 4, 0.42)
      }
    }
    if (n === 80 || n === 500 || n === 200) {
      box(g, navy, 1.74, 0.85, -2, 0.1, 2.38, 0.1)
      box(g, navy, 1.74, 1.98, -2, 0.46, 0.82, 0.19)
      ball(g, '#4fff96', 1.74, 1.83, -1.89, 0.15)
      ball(g, '#852e4d', 1.74, 2.14, -1.89, 0.15)
    }
    sections.push({ start, g: bake(g) })
  }
  const traffic = [true, false, false].map(lead => {
    const car = trainCar('steam', lead)
    world.add(car.body)
    car.body.scale.setScalar(3)
    return car
  })
  return (dt: number, time: number, distance: number, leg: number) => {
    platforms[leg % 2].position.z = distance
    platforms[1 - leg % 2].position.z = distance - span
    for (const { start, g } of sections) {
      g.position.z = distance - start
      g.visible = Math.abs(g.position.z - 10) < 99
    }
    traffic.forEach((car, i) => {
      const s = (span + 65 - (time * 8) % (span + 130)) + 3 * i
      car.body.position.set(branchX(s, -1) - 3, -0.12, distance - s)
      car.body.rotation.y = Math.atan2(branchX(s - 1, -1) - branchX(s + 1, -1), 2)
      car.update(false, true, dt, time)
    })
  }
}
