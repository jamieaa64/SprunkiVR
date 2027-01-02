import { hallFinish, coachFinish, coat } from './rail-surfaces'
import { crowdGestures } from '../characters/actions/gestures'
import { attention } from './rail-attention.mjs'
import * as T from 'three'
import { bake, ball, box, disk, group, vec, type Parts } from './common'
import { clock, labels, routes, schedule } from './rail-timetable.mjs'
import { arch, planter } from './rail-architecture'
import { hull, beam } from './rail-body'
import { gateX, hallLines } from './rail-hall.mjs'
import { sign } from './rail-central'

const teal = '#006866', ink = '#143451', ivory = '#fff1cd', gold = '#f8b745'
const colours = [teal, '#ba412a', '#7649ba', '#1464aa']

export function ticketHall(parent: T.Group, central: boolean, pack: Parts['pack']) {
  const root = group(parent), shell = group(root)
  const width = central ? 10.5 : 5.9, end = central ? 12.6 : 8.6
  const board = sign(root, '', 0, 3.45, 0.06, 6.45, ink, 0, 0.84)
  box(shell, '#ece1be', 0, -0.1, 4, width * 2, 0.2, 18)
  box(shell, '#b5e6f4', 0, 7.35, 5, width * 2, 0.18, 19)
  box(shell, '#79b8c8', 0, 4.1, -26, width * 2, 8.2, 0.22)
  for (const s of [-1, 1]) {
    box(shell, teal, 3.26 * s, 4.91, 0.02, 0.21, 4.56, 0.21)
    box(shell, gold, 3.26 * s, 4.91, 0.14, 0.044, 4.56, 0.052)
    for (let i = 0; i < 3; i++) {
      const x = s * (1.82 + i * 0.48)
      box(shell, gold, x, 5.4, 0.08, 0.39, 2.34, 0.11)
      box(shell, '#84cef1', x, 5.4, 0.15, 0.29, 2.19, 0.06)
      for (const y of [4.86, 5.92]) box(shell, teal, x, y, 0.19, 0.32, 0.036, 0.04)
    }
    for (const z of [2.76, end - 1.38]) planter(shell, s * (width - 0.4), 0.14, z)
    if (central) {
      const x = 5.27 * s
      for (let j = 0; j < 4; j++)
        box(shell, '#994529', x, 0.48, end - 0.92 + j * 0.15, 3.2, 0.08, 0.124)
      for (const y of [0.73, 0.94]) box(shell, '#ae623e', x, y, end - 0.4, 3.2, 0.17, 0.1)
      for (const dx of [-1.36, 0, 1.36]) box(shell, teal, x + dx, 0.48, end - 0.54, 0.086, 1.12, 0.1)
    }
  }
  box(shell, '#efd4a4', 0, 3.05, end, width * 2, 7, 0.18)
  sign(root, '←   Platforms   •   Shops   →', 0, 2.8, end - 0.16, 5.8, ink, Math.PI)
  sign(root, 'Return to train', 0, 1.55, end - 0.17, 3, teal, Math.PI, 0.6)
  for (let x = -Math.floor(width); x <= width; x++) {
    box(shell, '#d5c8ac', x, 0.002, 5, 0.025, 0.004, 16)
    box(shell, teal, x, 7.2, 4, 0.08, 0.16, 18)
  }
  for (let z = 0; z <= end; z++) {
    box(shell, '#d5c8ac', 0, 0.002, z, width * 2, 0.004, 0.025)
    if (z % 3) continue
    box(shell, teal, 0, 7.1, z, width * 2, 0.21, 0.18)
    for (const s of [-1, 1]) {
      box(shell, teal, s * (width - 0.25), 3.54, z, 0.31, 7.1, 0.34)
      box(shell, teal, s * (width - 1.64), 5.62, z, 0.23, 4.1, 0.24).rotation.z = s * 0.78
      const x = s * width * 0.46
      disk(shell, gold, x, 5.9, z, 0.04, 2.3)
      disk(shell, teal, x, 4.83, z, 0.45, 0.13)
      ball(shell, '#fff9bf', x, 4.75, z, 0.29, 0.25, 0.29)
    }
  }
  for (const s of [-1, 1]) {
    const side = group(shell, s * width, 0, 6)
    side.rotation.y = -s * Math.PI / 2
    box(side, '#b1dae2', 0, 3.6, 0, 18, 7.2, 0.18)
    box(side, teal, 0, 0.55, 0.09, 17, 1.1, 0.12)
    box(side, '#84432d', 0, 0.5, 0.9, 4, 1, 0.85)
    box(side, gold, 0, 1.02, 0.9, 4.08, 0.08, 0.95)
    for (const i of [-1, 0, 1]) {
      box(side, ink, i * 1.32, 1.66, 0.49, 1.26, 1.34, 0.12)
      box(side, '#8dd8e9', i * 1.32, 1.66, 0.56, 1.08, 1.17, 0.06)
      disk(side, gold, i * 1.32, 1.52, 0.64, 0.19, 0.08).rotation.x = Math.PI / 2
    }
    sign(root, s > 0 ? 'Tickets  •  Map' : 'Departures', s * (width - 0.8), 2.54, 6, 3.98, ink, side.rotation.y)
  }
  const radius = central ? 1.22 : 0.91
  box(shell, '#ae6448', 0, 3.6, -0.22, central ? 6.8 : width * 2, 7.2, 0.38)
  for (let i = -4; i <= 4; i++) box(shell, '#d99266', i * 0.75, 5.55, 0, 0.075, 3.29, 0.08)
  const dial = group(root, 0, 5.51, 0.24)
  for (const [i, colour] of [teal, gold, ivory].entries())
    disk(dial, colour, 0, 0, i * 0.07, 1.16 - i * 0.09, 0.12).rotation.x = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    box(dial, ink, Math.sin(a) * 0.84, Math.cos(a) * 0.84, 0.22, 0.048, 0.15, 0.035).rotation.z = -a
  }
  bake(dial)
  dial.scale.setScalar(radius)
  const minute = group(dial), hour = group(dial)
  box(minute, ink, 0, 0.32, 0.26, 0.061, 0.76, 0.04)
  box(hour, '#b03625', 0, 0.2, 0.31, 0.1, 0.55, 0.04)
  const gates = central ? gateX.map((x, i) => {
    const colour = colours[i]
    // The same timetable drives both the view down each platform and its board.
    const service = group(root, x, -0.31, -8.7)
    service.rotation.y = Math.PI
    const livery = ['#2e9177', '#ffae39', '#ab4dc3', '#27c6c1'][i]
    const nose = [0.24, 0.37, 0.14, 0.43][i]
    hull(service, ivory, [-3.52, 0.88, 0.26, 2.17, nose, i === 3 ? 0.74 : 0.1], [3.5, 0.96, 0.26, 2.21, nose])
    hull(service, '#142d4a', [-3.61, 0.89, 0.92, 1.92, 0.17, i === 3 ? 0.5 : 0.09], [3.51, 0.98, 0.92, 1.92, 0.13])
    box(service, livery, 0, 0.68, 0, 1.86, 0.57, 7.25)
    box(service, '#ffd35a', 0, 1.74, -3.56, 0.69, 0.096, 0.04)
    if (i < 3) box(service, livery, 0, 1.32, -3.64, i === 1 ? 0.37 : 0.059, 0.75, 0.052)
    for (const s of [-1, 1]) {
      disk(service, '#fffac4', s * 0.61, 0.67, -3.63, 0.103, 0.05).rotation.x = Math.PI / 2
      box(shell, '#86939b', x + s * 0.59, -0.19, -15, 0.11, 0.16, 22)
      box(shell, ink, x + s * 1.49, 0.64, -3.18, 0.12, 1.32, 1.7)
      box(shell, gold, x + s * 1.49, 1.32, -3.18, 0.16, 0.084, 1.7)
      box(shell, ivory, x + s * 1.42, -0.12, -14, 0.43, 0.24, 20)
      box(shell, gold, x + s * 1.22, 0, -14, 0.06, 0.038, 20)
    }
    coat(coachFinish('body'), bake(service))
    box(shell, '#4e606e', x, -0.34, -15, 3.2, 0.11, 22)
    box(shell, '#6e99ac', x, 4.86, -13, 3.36, 0.18, 25)
    for (const z of [-4.4, -8.5, -12.6, -16.7]) {
      arch(shell, teal, x, 3, z, 1.6, 1.72)
      for (const s of [-1, 1]) box(shell, teal, x + s * 1.57, 1.51, z, 0.12, 3.1, 0.12)
    }
    arch(shell, gold, x, 3.41, 0.61, 1.48, 1.76, 0.12)
    for (let j = 1; j < 8; j++) {
      const a = j * Math.PI / 8
      beam(shell, teal, [x, 3.41, 0.61], [x + Math.cos(a) * 1.48, 3.41 + Math.sin(a) * 1.75, 0.61], 0.064)
    }
    for (const s of [-1, 1]) {
      box(shell, '#b77655', x + s * 1.54, 3.54, -1.76, 0.33, 7.1, 4.35)
      box(shell, colour, x + s * 1.39, 1.53, 0.49, 0.17, 3.06, 0.22)
      box(shell, gold, x + s * 1.39, 1.48, 0.62, 0.052, 2.82, 0.033)
      box(shell, colour, x + s * 0.98, 0.018, 2.5, 0.12, 0.018, 13)
      for (let z = 1; z < 9; z += 2)
        box(shell, colour, x + s * 0.22, 0.018, z, 0.12, 0.019, 0.64).rotation.y = s * 0.84
      box(shell, teal, x + s * 1.1, 0.54, -2.68, 0.31, 1.08, 0.76)
      box(shell, '#47ff97', x + s * 1.1, 1.11, -2.55, 0.24, 0.063, 0.28)
    }
    sign(root, (i + 1) + '   ' + labels[i], x, 3, 0.62, 3.24, colour, 0, 0.64)
    const write = sign(root, '', x, 2.49, 0.64, 2.86, ink, 0, 0.38)
    sign(root, 'Platform ' + (i + 1), x, 2.62, -3.71, 2.36, colour, 0, 0.51)
    return { service, write, target: new T.Box3(vec(x - 1.44, 0, -4), vec(x + 1.44, 3.38, 0.65)) }
  }) : []
  // Recessed ticket windows, moulded pier bases and brass cornices.
  for (const side of [-1, 1]) {
    for (const y of [.16, 1.12, 3.84, 6.88]) {
      box(shell, teal, side * (width - .18), y, 6, .26, .14, 12.9)
      box(shell, gold, side * (width - .32), y + .06, 6, .038, .035, 12.9)
    }
    for (let z = 0; z <= end; z += 3) {
      for (const y of [.22, 3.67, 6.7]) {
        box(shell, teal, side * (width - .28), y, z, .51, .42, .51)
        box(shell, gold, side * (width - .28), y + .21, z, .54, .054, .54)
      }
      if (z + 3 > end) continue
      const x = side * (width - .13)
      box(shell, '#347585', x, 5.34, z + 1.5, .09, 2.48, 2.49)
      for (const dz of [.75,1.5,2.25]) {
        box(shell, '#a4e7ef', x - side * .06, 5.34, z + dz, .08, 2.24, .66)
        box(shell, ivory, x - side * .12, 5.72, z + dz, .055, .062, .72)
      }
    }
    if (central) {
      for (const x of [3.32,6.68,10.1]) for (const y of [.28, 2.19, 3.46, 5.24]) {
        box(shell, teal, side * x, y, .34, .48, .24, .54)
        box(shell, gold, side * x, y + .14, .34, .51, .05, .57)
      }
      for (const y of [5.52, 5.73, 6.95]) box(shell, teal, side * 6.86, y, .16, 6.93, .09, .23)
    }
  }
  hallFinish('hall', bake(shell))
  const walkers = Array.from({ length: central ? 6 : 2 }, (_, i) => {
    const node = group(root)
    const body = group(node)
    const id = (i + 2) % pack.bossIndex
    const figure = pack.figure(id)
    const bounds = new T.Box3().setFromObject(figure)
    const scale = (1.03 + (i % 3) * 0.12) / bounds.getSize(vec()).y
    figure.scale.multiplyScalar(scale)
    figure.position.y -= bounds.min.y * scale
    body.add(figure)
    const card = pack.cards[id]
    const gesture = crowdGestures(body, card.color, card.id)
    return { node, gesture, glance: attention(id), yaw: 0, beat: -1 }
  })
  const visitors = walkers.map(w => w.node)
  const leader = ['wave', 'dance', 'clap', 'jump']
  const follower = ['happy', 'clap', 'dance', 'jump']
  let last = -1
  const point = vec()
  return {
    root, visitors,
    title(name: string) { board(name) },
    pick(ray: T.Ray) {
      for (const [i, gate] of gates.entries())
        if (ray.intersectBox(gate.target, point)) return hallLines[i] + '0'
      if (ray.direction.z > 0) {
        // A tap on a distant dropped snack must not hit the wall behind it.
        ray.at((end - ray.origin.z) / ray.direction.z, point)
        if (Math.abs(point.x) < 1.8 && Math.abs(point.y - 1.55) < 0.6) return 'back'
      }
      if (Math.abs(ray.direction.x) > 0.01 &&
          Math.abs(ray.at((Math.sign(ray.direction.x) * width - ray.origin.x) / ray.direction.x, point).z - 6) < 2.25)
        return ray.direction.x > 0 ? 'stations' : 'departures'
    },
    update(now: number) {
      for (const [i, gate] of gates.entries()) {
        const state = schedule(routes[i], now)
        const away = Math.min(state.distance, routes[i].span - state.distance)
        gate.service.visible = away < 21
        gate.service.position.z = -8.7 - away
      }
      if (last !== Math.floor(now)) {
        last = Math.floor(now)
        const [h, m] = clock(now).split(':').map(Number)
        minute.rotation.z = -m * Math.PI / 30
        hour.rotation.z = -(h + m / 60) * Math.PI / 6
        gates.forEach(({ write }, i) => write(clock(schedule(routes[i], now).departure) + '  •  ' + routes[i].stations[1]))
      }
      walkers.forEach((w, i) => {
        const pair = i >> 1, side = i % 2 ? 1 : -1
        const t = (now + pair * 9) % 27
        const together = T.MathUtils.smoothstep(t, 5, 9) - T.MathUtils.smoothstep(t, 15, 19)
        const phase = now * 0.39 + 2.1 * i
        const x = pair ? gateX[i - 2] : side * 2.99
        const mid = pair ? (pair === 1 ? -6.74 : 6.74) : 0
        const z = 5.1 + Math.sin(phase) * (pair ? 4.54 : 2.14)
        w.node.position.set(T.MathUtils.lerp(x + Math.cos(phase) * 0.48, mid + side * 0.74, together),
          Math.abs(Math.sin(phase * 17)) * 0.058 * (1 - together), T.MathUtils.lerp(z, 5.72, together))
        w.node.rotation.y = together > 0.4 ? -side * Math.PI / 2 : Math.cos(phase) < 0 ? Math.PI : 0
        w.beat = t >= 9 && t < 15 ? (t - 9) / 1.5 : -1
      })
    },
    // Cleanup takes precedence. A partner who is still here can watch the player.
    social(dt: number, gaze: T.Ray, busy: (i: number) => boolean) {
      walkers.forEach((w, i) => {
        const { node, gesture, glance, beat } = w
        if (busy(i)) {
          w.yaw = node.rotation.y
          gesture()
          return
        }
        const looking = glance.watch(dt, gaze, node.position)
        const yaw = looking ? glance.yaw : node.rotation.y
        const turn = yaw - w.yaw
        w.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8))
        node.rotation.y = w.yaw
        node.rotation.x = glance.tilt
        if (looking) gesture(glance.wave ? 'wave' : '', glance.wave)
        else if (beat >= 0 && !busy(i ^ 1)) gesture((i % 2 ? follower : leader)[Math.floor(beat)], beat % 1)
        else gesture()
      })
    },
  }
}
