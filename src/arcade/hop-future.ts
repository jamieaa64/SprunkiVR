import * as T from 'three'
import { bake, box, disk, group } from './common'
import type { course } from './hop-course.mjs'

const cyan = '#49ffff',
  pink = '#ff3dca',
  steel = '#344665',
  orange = '#ff812f'

// Flat strips keep the sunset's gaps transparent against the sky.
function sunset(parent: T.Group) {
  const sky = group(parent, 3.8, 3.62, -13)
  const halo = new T.RingGeometry(0, 10, 64, 32)
  const positions = halo.getAttribute('position')
  const colors = []
  for (let i = 0; i < positions.count; i++) {
    const r = Math.hypot(positions.getX(i), positions.getY(i))
    const gain = Math.max(0, 1 - r / 10) ** 3
    colors.push(gain * 0.82, gain * 0.025, gain * 0.49)
  }
  halo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const haze = new T.Mesh(
    halo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const tint = new T.Color(),
    gold = new T.Color('#ffce55')
  for (let i = 0; i < 50; i++) {
    const y = (i - 24.5) / 25
    if (i < 23 && i % 4 === 0) continue
    tint.set(pink).lerp(gold, (y + 1) / 2)
    box(sky, '#' + tint.getHexString(), 0, 3 * y, 0, 6 * Math.sqrt(1 - y * y), 0.12, 0.08)
  }
  for (let i = 0; i < 98; i++) {
    const x = Math.sin(i * 13.4) * 23
    const y = Math.cos(i * 8.53) * 6 + 2
    box(sky, i % 3 ? cyan : pink, x, y, -0.3, 0.047, i % 5 ? 0.048 : 0.18, 0.04)
  }
  bake(sky)
  haze.position.z = -0.2
  sky.add(haze)
  return sky
}

function circuit(land: T.Group, act: number) {
  const glow = act === 1 ? pink : cyan
  // Wire peaks and a vanishing grid behind the suspended track.
  box(land, '#221243', 20, -1.93, -8, 80, 0.16, 15)
  for (let i = 0; i < 60; i++) box(land, '#9938da', i * 1.3 - 17, -1.83, -8, 0.038, 0.03, 15)
  for (let i = 0; i < 13; i++) box(land, '#6544d6', 20, -1.81, -1 - i * 1.2, 80, 0.02, 0.04)
  for (let i = 0; i < 15; i++) {
    const x = i * 5.5 - 17
    const h = 3.7 + Math.cos(4.6 * i + act) * 1.65
    const peak = group(land, x, -1.8, -9.3 + (i % 2))
    for (let j = 0; j < 6; j++) {
      const t = j / 6
      box(peak, '#823de1', 0, h * t, 0, 7 * (1 - t), 0.038, 0.034)
    }
    for (let j = -3; j <= 3; j++) {
      const dx = (3.5 * j) / 3
      box(
        peak,
        Math.abs(j) === 3 ? glow : '#8438c9',
        dx / 2,
        h / 2,
        0,
        0.038,
        Math.hypot(dx, h),
        0.04,
      ).rotation.z = Math.atan2(dx, h)
    }
  }
}

function skyline(land: T.Group, act: number) {
  for (let i = 0; i < 25; i++) {
    const h = 5.5 + 3.35 * Math.sin(i * 7.94 + act)
    const tower = group(land, i * 3.1 - 16, h, -11 + (i % 3))
    const light = act === 1 ? '#c2f7ff' : '#ffdc89'
    const shade = i % 2 ? '#6987a0' : '#516587'
    box(tower, shade, 0, -7, 0, 2.96, 14, 1.8)
    box(tower, steel, -0.36, 0.37, 0, 1.67, 0.74, 1.25)
    box(tower, shade, -0.69, 1.19, 0, 0.11, 1.1, 0.11)
    box(tower, '#ff5534', -0.69, 1.77, 0, 0.17, 0.2, 0.17)
    box(tower, steel, 1.16, -6, 0.91, 0.37, 12, 0.18)
    for (let j = 0; j < 11; j++) {
      box(tower, j % 4 === 1 ? steel : light, -0.18, -0.4 - j * 0.67, 0.91, 1.87, 0.19, 0.06)
    }
  }
  for (const y of [0.26, 0.61, 0.96])
    disk(land, y === 0.61 ? orange : steel, 20, y, -5.7, 0.145, 74).rotation.z = Math.PI / 2
  for (let i = 0; i < 15; i++) {
    const x = i * 4.5 - 10
    box(land, steel, x, -2.32, -5.7, 0.57, 7.25, 0.68)
    box(land, '#d5e1ec', x, 0.6, -5.7, 0.32, 1.15, 0.77)
  }
}

function assemblyArm(parent: T.Group, x: number) {
  const pivot = group(parent, x, 1.28, -5.6)
  const link = (node: T.Group, length: number) => {
    box(node, orange, 0, length / 2, 0, 0.53, length, 0.51)
    box(node, '#ffc450', 0, length / 2, 0.26, 0.24, length - 0.54, 0.05)
    disk(node, steel, 0, 0, 0, 0.49, 0.73).rotation.x = Math.PI / 2
    disk(node, '#dcebf3', 0, 0, 0.39, 0.29, 0.1).rotation.x = Math.PI / 2
    disk(node, '#26799a', 0, 0, 0.46, 0.155, 0.06).rotation.x = Math.PI / 2
    bake(node)
    return group(node, 0, length, 0)
  }
  const elbow = link(pivot, 2.9)
  const claw = link(elbow, 2.25)
  box(claw, steel, 0, 0, 0, 1.02, 0.43, 0.7)
  box(claw, cyan, 0, 0, 0.36, 0.6, 0.11, 0.04)
  for (const side of [-1, 1]) {
    box(claw, steel, side * 0.44, -0.44, 0, 0.16, 0.82, 0.25).rotation.z = side * 0.19
    box(claw, orange, side * 0.41, -0.95, 0, 0.18, 0.43, 0.29).rotation.z = -side * 0.71
  }
  bake(claw)
  return (t: number) => {
    pivot.rotation.z = 0.34 + 0.44 * Math.sin(t * 0.91 + x)
    elbow.rotation.z = -1.64 + 0.45 * Math.cos(t * 0.91 + x)
    claw.rotation.z = -elbow.rotation.z - pivot.rotation.z
  }
}

export function futureStage(world: T.Group) {
  const moving = group(world)
  let sun: T.Group | undefined
  const motions: ((t: number) => void)[] = []
  return {
    build(land: T.Group, biome: number, act: number, links: ReturnType<typeof course>['links']) {
      moving.traverse((m) => {
        if (!(m instanceof T.Mesh)) return
        m.geometry.dispose()
        if (m.material instanceof T.MeshBasicMaterial) m.material.dispose()
      })
      moving.clear()
      sun = undefined
      motions.length = 0
      if (biome === 5) {
        circuit(land, act)
        sun = sunset(moving)
        for (const { kind, x, end, floor } of links) {
          if (kind !== 'dash') continue
          const arrows = group(moving, (x + end) / 2, floor + 1.34, -0.57)
          for (let i = -1; i <= 1; i++)
            for (const side of [-1, 1])
              box(arrows, i ? cyan : pink, i * 0.4, side * 0.15, 0, 0.45, 0.11, 0.1).rotation.z =
                -side * 0.79
          bake(arrows)
          motions.push((t) => {
            arrows.position.x = (x + end) / 2 + 0.24 * Math.sin(4 * t)
          })
        }
      }
      if (biome === 6) {
        skyline(land, act)
        for (let i = 0; i < 6; i++) motions.push(assemblyArm(moving, -1 + i * 9))
      }
    },
    scroll(x: number) {
      if (sun) sun.position.x = x + 3.8
    },
    pose(t: number) {
      for (const motion of motions) motion(t)
    },
  }
}

export function rooftop(g: T.Group, w: number, neon: boolean, act: number) {
  if (neon) {
    const edge = act === 1 ? cyan : pink
    box(g, '#332261', 0, -0.16, 0, w, 0.32, 1.6)
    box(g, '#180f3d', 0, -0.47, 0, w - 0.24, 0.32, 1.25)
    for (const side of [-1, 1]) {
      box(g, edge, 0, -0.052, side * 0.81, w, 0.104, 0.075)
      box(g, pink, 0, -0.4, side * 0.64, w - 0.22, 0.052, 0.055)
      box(g, edge, side * (w / 2 - 0.031), -0.175, 0, 0.076, 0.33, 1.63)
    }
    for (let x = 0.43; x < w - 0.15; x += 0.43)
      box(g, '#9750ec', x - w / 2, -0.008, 0, 0.025, 0.024, 1.55)
    return
  }
  box(g, steel, 0, -3.2, 0, w - 0.13, 6.35, 1.43)
  box(g, '#cde3e9', 0, -0.09, 0, w, 0.18, 1.78)
  box(g, '#ffb12c', 0, -0.305, 0, w, 0.25, 1.72)
  for (let x = 0.2; x < w - 0.16; x += 0.39)
    box(g, '#282e47', x - w / 2, -0.305, 0.866, 0.18, 0.262, 0.017).rotation.z = -0.48
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.28)
    disk(g, '#99b3ce', x, -3.28, 0.74, 0.13, 5.65)
    for (let j = 1; j < 5; j++) disk(g, orange, x, -j, 0.74, 0.18, 0.17)
  }
  for (let j = 0; j < 4; j++) {
    box(g, '#1a2944', 0, -1 - j * 1.25, 0.731, w - 1.06, 0.81, 0.055)
    for (let k = 0; k < 3; k++)
      box(
        g,
        k === 0 ? cyan : '#557595',
        0,
        -0.8 - j * 1.25 - k * 0.2,
        0.768,
        w - 1.36,
        0.099,
        0.035,
      )
  }
}
