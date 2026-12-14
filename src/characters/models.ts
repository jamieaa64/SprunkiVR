import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { shape, groupShapes } from '../shape'
import { dayComputer } from './computer'
import { attach, bow, cymbal, dragon, freckles, hood, spikes, vines } from './costumes'
import { Sculpt, porcelain } from '../sculpt'

const cone = new T.ConeGeometry(1, 1, 16)
const cylinder = new T.CylinderGeometry(1, 1, 1, 32)
const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.13)
const gold = '#ffc633',
  ink = '#151323',
  cyan = '#4df6ff'

// Each rig owns only the parts that move independently of its head.
export function costumeParts(body: T.Group, head: T.Group, n: number, color: string) {
  if (n === 16) return dayComputer(body, head)
  const crown = new T.Group()
  head.add(crown)
  const cylinderAt = (group: T.Group, c: string, y: number, r: number, h: number) =>
    shape(group, c, 0, y, 0, r, h, r, cylinder)
  if (n === 2) {
    attach(crown, (p) => {
      for (const s of [-1, 1]) {
        p.branch('#b30000', [s * 147, 93, -4], [s * 269, 218, -11], 59, 1, 14)
        p.branch('#b30000', [s * 92, 142, 79], [s * 128, 228, 46], 32, 1, 14)
      }
      p.branch('#b30000', [0, 166, 85], [0, 264, 39], 31, 1, 14)
    })
  } else if (n === 3) {
    crown.position.y = 0.154
    attach(crown, cymbal)
  } else if (n === 4 || n === 8) {
    const bot = n === 4
    const visor = new T.Group()
    head.add(visor)
    shape(visor, gold, 0, 0, 0.117, bot ? 0.415 : 0.455, bot ? 0.224 : 0.194, 0.175, box)
    shape(visor, ink, 0, 0, 0.15, bot ? 0.357 : 0.403, bot ? 0.193 : 0.158, 0.13, box)
    const light = bot ? null : shape(head, cyan, 0, 0, 0.218, 0.33, 0.14, 0.006, box)
    const eyes = new T.Group()
    head.add(eyes)
    if (bot) {
      for (const side of [-1, 1]) {
        shape(eyes, cyan, side * 0.067, 0, 0.22, 0.023, 0.069, 0.01)
        shape(visor, '#ffe9b3', side * 0.18, 0.174, 0, 0.011, 0.19, 0.011, cylinder)
        shape(visor, gold, side * 0.18, 0.257, 0, 0.056)
      }
      attach(body, (p) => {
        for (const i of [0, 1]) {
          const y = 139 + i * 58,
            r = 71 - i * 5
          p.form(
            gold,
            [
              [y, r - 2, r],
              [y + 8, r, r + 2],
              [y + 55, r - 3, r - 1],
              [y + 58, r - 6, r - 4],
            ],
            2,
            24,
          )
        }
        p.form('#8c6c1c', [
          [254, 60, 60],
          [269, 60, 60],
          [281, 59, 59],
        ])
      })
    } else {
      for (const s of [-1, 1]) shape(visor, gold, s * 0.226, 0, 0.117, 0.016)
    }
    groupShapes(eyes)
    const mouth = shape(
      head,
      ink,
      0,
      bot ? -0.121 : -0.131,
      0.149,
      bot ? 0.16 : 0.177,
      0.066,
      0.056,
      new RoundedBoxGeometry(1, 1, 1, 3, 0.44),
    )
    const grin = bot
      ? attach(head, (p) =>
          p.sweep(cyan, [
            [-30, -124, 180, 4],
            [0, -143, 181, 4],
            [30, -124, 180, 4],
          ]),
        )
      : null
    groupShapes(visor)
    return (t: number, a: number) => {
      eyes.scale.y = 1 - a * 0.38
      const pulse = t < 0 ? 0 : Math.abs(4 - (Math.floor(t / 0.15) % 8))
      if (light) {
        light.scale.x = 0.33 * (1 - 0.19 * pulse)
        light.visible = t >= 0
      }
      mouth.scale.y = 0.066 + a * 0.022
      if (grin) grin.scale.x = 0.001 * (1 + a * 0.55)
      head.position.y = 0.426 + a * 0.024
      head.rotation.z = t < 0 ? 0 : (bot ? 0.12 : -0.07) * Math.sin((t * Math.PI) / 0.3) * a
    }
  } else if (n === 5) {
    attach(crown, vines)
  } else if (n === 6) {
    attach(crown, freckles)
  } else if (n === 7) {
    crown.position.set(0.057, 0.129, 0)
    const bucket = new T.CylinderGeometry(0.118, 0.157, 0.316, 32)
    shape(crown, '#808080', 0, 0.087, 0, 1, 1, 1, bucket)
    cylinderAt(crown, '#333333', 0.245, 0.119, 0.008)
    cylinderAt(crown, '#666666', -0.071, 0.16, 0.014)
    crown.rotation.x = 0.18
  } else if (n === 9) {
    attach(crown, (p) => spikes(p, color))
  } else if (n === 10) {
    for (const side of [-1, 1]) {
      shape(crown, cyan, side * 0.164, 0.145, -0.015, 0.072, 0.072, 0.045)
      shape(crown, '#ccfcff', side * 0.164, 0.145, 0.011, 0.055, 0.055, 0.031)
    }
    attach(crown, (p) =>
      p.sweep(cyan, [
        [0, 163, 79, 13],
        [6, 214, 52, 10],
        [32, 242, 34, 1],
      ]),
    )
  } else if (n === 11 || n === 13) {
    if (n === 11) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        shape(
          crown,
          '#ff6f00',
          0.215 * Math.sin(a),
          0.215 * Math.cos(a),
          0,
          0.109,
          0.186,
          0.075,
          cone,
        ).rotation.z = -a
      }
    } else {
      shape(body, color, 0, 0.22, 0, 1, 1, 1, new T.CylinderGeometry(0.075, 0.109, 0.44, 30))
      shape(crown, '#00800b', 0, 0.058, 0, 0.228, 0.15, 0.19)
      shape(crown, '#00cc11', 0, 0.131, 0, 0.237, 0.179, 0.213)
      shape(crown, '#00ff15', 0, 0.194, 0.127, 0.145, 0.097, 0.102)
      head.position.y = 0.404
    }
    groupShapes(crown)
    const face = new T.Group()
    head.add(face)
    face.position.set(0, n === 11 ? 0.02 : -0.135, n === 11 ? 0.184 : 0.093)
    for (const side of [-1, 1])
      shape(face, ink, side * (n === 11 ? 0.084 : 0.037), 0.012, 0, n === 11 ? 0.032 : 0.024)
    const smile = shape(
      face,
      ink,
      0,
      n === 11 ? -0.054 : -0.015,
      0.008,
      n === 11 ? 0.09 : 0.023,
      0.055,
      0.024,
      new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    )
    return (t: number, a: number) => {
      const wave = t < 0 ? 0 : Math.sin((t * Math.PI) / 0.6)
      if (n === 11) {
        head.position.y = 0.394 + 0.05 * wave
        head.rotation.z = wave * 0.32
        crown.rotation.z = t < 0 ? 0 : t * 0.65
      } else crown.rotation.z = wave * 0.075
      smile.scale.y = (n === 11 ? 0.086 : 0.036) * (1 + a * 0.45)
    }
  } else if (n === 12) {
    attach(crown, (p) => dragon(p))
  } else if (n === 15) {
    cylinderAt(crown, '#804400', 0.114, 0.258, 0.022)
    cylinderAt(crown, '#804400', 0.166, 0.174, 0.126)
    shape(crown, '#804400', 0, 0.216, 0, 0.174, 0.075, 0.173)
    attach(crown, (p) => {
      for (const s of [-1, 1]) {
        p.sweep(
          '#b3946b',
          [
            [s * 151, 62, -23, 45],
            [s * 179, -48, -38, 42],
            [s * 151, -176, -38, 34],
            [s * 126, -264, -20, 1],
          ],
          1.6,
        )
        p.branch('#b3946b', [s * 165, 17, 0], [s * 211, -139, -21], 39, 1)
      }
    })
  } else if (n === 17) {
    attach(crown, (p) => {
      for (const s of [-1, 1]) {
        p.branch(color, [s * 115, 83, -12], [s * 233, 354, -12], 101, 1, 18)
        p.branch(color, [s * 157, -58, -25], [s * 279, -81, -21], 46, 1)
        p.branch(color, [s * 129, -103, -22], [s * 226, -151, -21], 44, 1)
        p.branch(ink, [s * 150, 0, 172], [s * 172, 11, 149], 3, 1)
      }
    })
  } else if (n === 18) {
    attach(crown, (p) => {
      for (const s of [-1, 1]) {
        p.orb(color, s * 137, 236, -8, 69, 174, 53, -s * 0.18)
        p.branch(ink, [s * 150, 0, 172], [s * 172, 11, 149], 3, 1)
      }
      bow(p, '#ff00dd', 190, 117)
    })
  } else if (n === 20) {
    // Meadow Hop's opening form. Keep the stage's phase-switch tile separate.
    cylinderAt(crown, '#12101c', 0.164, 0.228, 0.025)
    cylinderAt(crown, '#1a1824', 0.255, 0.138, 0.17)
    cylinderAt(crown, '#534863', 0.196, 0.142, 0.038)
    cylinderAt(crown, '#302a40', 0.34, 0.143, 0.012)
    for (const side of [-1, 1]) {
      shape(crown, '#fffbed', side * 0.079, 0.004, 0.17, 0.068, 0.077, 0.033)
      shape(crown, '#0b0815', side * 0.079 - 0.013, 0.003, 0.197, 0.035, 0.047, 0.014)
      shape(crown, '#fffbed', side * 0.079 - 0.024, 0.023, 0.21, 0.009)
      shape(body, '#ece7ff', side * 0.037, 0.238, 0.086, 0.048, 0.029, 0.02).rotation.z = side * 0.18
    }
    shape(crown, '#fffbed', 0, -0.097, 0.166, 0.044, 0.007, 0.006)
    shape(body, '#645478', 0, 0.238, 0.103, 0.02)
    groupShapes(body)
  } else if (n === 19) {
    const cape = new Sculpt()
    attach(crown, (p) => hood(p, cape))
    cape.finish(body, porcelain).scale.setScalar(0.001)
  }
  groupShapes(crown)
  return (t: number, a: number) => {
    const swing = t < 0 ? 0 : Math.sin((t * Math.PI) / 0.6)
    switch (n) {
      case 2:
        head.rotation.x += a * 0.31
        head.position.y -= a * 0.04
        break
      case 3:
        crown.position.y = 0.154 + 0.05 * a
        crown.rotation.z = a * 0.27 * Math.sign(swing)
        crown.rotation.x = a * 0.09
        break
      case 5:
        crown.rotation.z = swing * 0.14
        head.rotation.z = swing * 0.095
        break
      case 7:
        crown.rotation.z = -0.39 + a * 0.27
        head.rotation.y = swing * 0.15
        break
      case 9:
        head.rotation.z = a * 0.17 * Math.sign(swing)
        head.position.x = a * 0.015 * Math.sin(t * 45)
        break
      case 10:
        head.position.y += a * 0.041
        head.rotation.z = -swing * 0.14
        break
      case 12:
        head.rotation.y = swing * a * 0.38
        head.rotation.x -= a * 0.18
        break
      case 15:
        crown.rotation.z = swing * 0.085
        head.rotation.y = -a * 0.23
        break
      case 17:
        head.rotation.z = swing * 0.16
        head.position.y += a * 0.023
        break
      case 18:
        crown.rotation.z = swing * 0.17
        head.rotation.x -= a * 0.11
        break
      case 19:
        head.rotation.x += a * 0.16
        head.rotation.y = swing * 0.18
        break
    }
  }
}
