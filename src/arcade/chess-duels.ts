import * as T from 'three'
import type { PieceSymbol } from 'chess.js'
import { bake, ball, box, clamp, cone, disk, group, type Parts } from './common'

const gold = '#ffbf29', ice = '#4deeff'
const ease = (t: number, start: number, end: number) => T.MathUtils.smoothstep(t, start, end)
const pulse = (t: number, start: number, end: number) =>
  Math.sin(Math.PI * clamp((t - start) / (end - start), 0, 1))

// In the duel's local frame the attacker starts on the left. Mirror the
// entire performance for the other direction, including the contact points.
export const gap = 0.69
function stance() {
  return { advance: 0, lift: 0, lean: 0, grow: 1, dodge: 0, rise: 0, tilt: 0, spin: 0 }
}
type Stance = ReturnType<typeof stance>
type Routine = {
  impact: number
  notes: number[][]
  play: (t: number, pose: Stance) => void
}

function halo(parent: T.Group, tint: string, radius: number, width: number) {
  const ring = new T.Mesh(new T.TorusGeometry(radius, width, 6, 40), new T.MeshBasicMaterial({ color: tint }))
  parent.add(ring)
  return ring
}

function sparks(parent: T.Group, colors: string[], count: number) {
  const pieces = Array.from({ length: count }, (_, i) => {
    const m = ball(parent, colors[i % colors.length], 0, 0, 0, 1)
    m.rotation.z = i * 2.4
    return m
  })
  return (t: number, x: number, y: number, size: number) => {
    pieces.forEach((m, i) => {
      const a = i * 2.4, d = size * t * (0.64 + 0.36 * Math.cos(i * 4))
      m.visible = t > 0 && t < 1
      m.position.set(x - Math.sin(a) * d, y + Math.cos(a) * d - size * 0.4 * t * t, 0.24 + Math.sin(i) * d * 0.4)
      const s = size * (1 - t)
      m.scale.set(s * 0.05, s * 0.18, s * 0.05)
    })
  }
}

function melee(stage: T.Group, knight: boolean): Routine {
  const weapons = [1, -1].map(dir => {
    const hilt = group(stage)
    if (knight) {
      disk(hilt, '#422955', 0, -0.025, 0, 0.036, 0.26)
      ball(hilt, gold, 0, -0.16, 0, 0.055)
      box(hilt, gold, 0, 0.09, 0, 0.36, 0.053, 0.07)
      for (const s of [-1, 1]) ball(hilt, gold, s * 0.18, 0.105, 0, 0.046)
      ball(hilt, dir > 0 ? ice : '#ff4674', 0, 0.09, 0.04, 0.054)
      box(hilt, '#9ebfe5', 0, 0.48, 0, 0.125, 0.72, 0.046)
      box(hilt, '#f0ffff', 0.028, 0.48, 0.024, 0.062, 0.72, 0.012)
      cone(hilt, '#dcf7ff', 0, 0.923, 0, 0.081, 0.17)
    } else {
      disk(hilt, '#8c4627', 0, 0.25, 0, 0.038, 0.75)
      disk(hilt, '#e5a95e', 0, 0.625, 0, 0.039, 0.018)
      disk(hilt, '#8c4627', -0.057, 0.435, 0, 0.023, 0.19).rotation.z = 0.74
      for (let i = 0; i < 3; i++) disk(hilt, '#edc283', 0, i * 0.04, 0, 0.041, 0.022)
    }
    ball(hilt, knight ? '#627495' : '#935126', 0, -0.015, 0, 0.071, 0.08, 0.067)
    return bake(hilt)
  })
  const clash = sparks(stage, knight ? ['#fff4a0', gold, '#fff'] : ['#ffe19b', '#b35c21'], 10)
  const impact = knight ? 1.62 : 0.91
  return {
    impact,
    notes: knight ? [[0.32, 1420, 740], [0.77, 1670, 930], [1.21, 260, 720], [impact, 1120, 135]]
      : [[0.26, 440, 250], [0.53, 380, 210], [impact, 510, 110]],
    play(t, p) {
      const beat = knight ? 0.32 : 0.26, reply = knight ? 0.77 : 0.53
      const first = pulse(t, 0, 2 * beat)
      const second = pulse(t, reply - beat * 0.75, reply + beat * 0.75)
      const draw = pulse(t, reply + 0.1, impact - 0.08)
      const swing = ease(t, impact - 0.24, impact + 0.04) - ease(t, impact + 0.1, impact + 0.47)
      const strike = pulse(t, impact - 0.27, impact + 0.27)
      p.advance = 0.13 * first - 0.08 * second - 0.18 * draw + (knight ? 0.33 : 0.46) * strike
      p.lift = knight ? 0.27 * pulse(t, 1.09, 1.68) : 0.105 * strike
      p.lean = 0.15 * first - 0.2 * second - 0.35 * draw + 0.36 * strike
      p.dodge = 0.08 * first - 0.16 * second
      p.tilt = 0.16 * first - 0.19 * second
      const y = knight ? 0.46 : 0.35
      const [a, b] = weapons
      a.position.set(-gap + 0.24 + p.advance, y + p.lift + draw * 0.18, 0.2)
      b.position.set(gap - 0.24 + p.dodge, y + 0.11 * second, 0.14)
      a.rotation.z = -0.1 - 0.72 * first - 1.08 * second + draw * 0.84 - swing * 1.69
      b.rotation.z = 0.12 + 0.73 * first + 0.99 * second - 0.82 * strike
      a.scale.setScalar(ease(t, 0, 0.15) * (1 - ease(t, impact + 0.15, impact + 0.43)))
      b.scale.setScalar(ease(t, 0, 0.15) * (1 - ease(t, impact - 0.07, impact + 0.12)))
      const counter = t >= reply
      clash((t - (counter ? reply : beat)) / 0.27, counter ? -0.12 : 0.1,
        y + (counter ? 0.22 : 0.39), knight ? 0.55 : 0.3)
    },
  }
}

// Jevin charges the centre of the crook before discharging a forked bolt.
function bishop(stage: T.Group): Routine {
  const staff = group(stage, -gap + 0.24, 0.47, 0.18)
  disk(staff, gold, 0, -0.01, 0, 0.027, 0.87)
  for (let i = 0; i < 14; i++) {
    const a = i * 0.4
    ball(staff, gold, 0.136 - Math.cos(a) * 0.136, 0.41 + Math.sin(a) * 0.136, 0, 0.036)
  }
  bake(staff)
  const charge = group(staff, 0.136, 0.41, 0)
  ball(charge, ice, 0, 0, 0, 0.1)
  halo(charge, '#eeffff', 0.21, 0.014)
  const beam = group(stage)
  const bolts = Array.from({ length: 2 }, (_, j) => Array.from({ length: 9 }, () =>
    box(beam, j ? ice : '#fff', 0, 0, 0, 1)))
  return {
    impact: 1.12,
    notes: [[0, 230, 940], [0.73, 1140, 160], [1.12, 630, 123]],
    play(t, p) {
      const cast = ease(t, 0.48, 0.78) - ease(t, 1.22, 1.56)
      p.lean = -0.22 * pulse(t, 0, 0.68) + 0.28 * cast
      p.lift = 0.14 * pulse(t, 0, 1.4)
      staff.position.y = 0.47 + p.lift
      staff.rotation.z = -0.65 * cast
      staff.scale.setScalar(ease(t, 0, 0.12) * (1 - ease(t, 1.36, 1.65)))
      charge.scale.setScalar(pulse(t, 0, 1.32) * 1.35)
      charge.rotation.y = t * 8
      beam.visible = t >= 0.7 && t < 1.24
      p.tilt = p.rise = 0
      if (!beam.visible) return
      staff.updateMatrix()
      beam.position.copy(charge.position).applyMatrix4(staff.matrix)
      const reach = ease(t, 0.7, 0.88)
      p.tilt = Math.sin(66 * t) * 0.16 * reach
      p.rise = reach * 0.12
      bolts.forEach((bolt, j) => {
        let y = 0
        bolt.forEach((part, i) => {
          const u = (i + 1) / bolt.length
          const dx = (gap - beam.position.x) * reach / bolt.length
          const end = (0.6 - beam.position.y) * u + (i === 8 ? 0 : 0.105 * Math.sin(i * 16 + t * 47 + j * 3))
          part.position.set((i + 0.5) * dx, (end + y) / 2, j * 0.04)
          part.scale.set(Math.hypot(dx, end - y) + 0.015, j ? 0.045 : 0.028, 0.034)
          part.rotation.z = Math.atan2(end - y, dx)
          y = end
        })
      })
    },
  }
}

// Keep Fun Bot's real head, lit visor and battlements exposed as stone plates
// lock around the tower. Both articulated fists land on the captured square.
function rook(stage: T.Group): Routine {
  const armour = group(stage)
  const slate = '#52577a', basalt = '#33364e', granite = '#898da8'
  const shell = group(armour)
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9
    const plate = group(shell)
    plate.rotation.y = a
    ball(plate, i % 2 ? slate : granite, 0, 0.45, 0.285, 0.139, 0.209, 0.117)
    box(plate, ice, 0, 0.46, 0.395, 0.104, 0.026, 0.015).rotation.z = i % 2 ? 0.4 : -0.4
    cone(plate, basalt, 0, 0.62, 0.32, 0.098, 0.19).rotation.x = 0.68
  }
  bake(shell)
  const arms = [-1, 1].map(s => {
    const shoulder = group(armour, 0, 0.46, 0.31 * s)
    ball(shoulder, slate, 0, 0, 0, 0.23, 0.22, 0.19)
    ball(shoulder, granite, 0, 0.105, 0, 0.215, 0.14, 0.19)
    ball(shoulder, ice, 0.04, 0.03, 0.174 * s, 0.094, 0.032, 0.025)
    bake(shoulder)
    const fist = group(armour)
    ball(fist, basalt, 0, 0, 0, 0.265, 0.26, 0.225)
    for (let i = -1; i <= 1; i++) {
      box(fist, i ? slate : granite, 0.17, -0.03, i * 0.135, 0.2, 0.29, 0.12).rotation.z = -0.12
      box(fist, ice, 0.178, 0.124, i * 0.135, 0.125, 0.024, 0.072)
    }
    ball(fist, slate, 0.02, -0.095, -0.183 * s, 0.135)
    bake(fist)
    const elbow = ball(armour, basalt, 0, 0, 0, 0.15)
    return { s, fist, elbow }
  })
  const chunks = sparks(stage, [slate, basalt, granite, ice], 22)
  return {
    impact: 1.23,
    notes: [[0, 88, 46], [0.29, 135, 64], [0.55, 108, 285], [1.23, 160, 32], [1.31, 92, 30]],
    play(t, p) {
      const change = ease(t, 0.06, 0.53) - ease(t, 1.49, 1.89)
      const up = ease(t, 0.44, 0.96) - ease(t, 1, 1.23)
      const smash = ease(t, 0.98, 1.23) - ease(t, 1.39, 1.71)
      p.grow = 1 + change * 0.38
      p.advance = 0.34 * smash - 0.09 * up
      p.lean = 0.16 * smash - 0.06 * up
      p.lift = 0.085 * up
      p.tilt = 0.26 * up
      armour.position.set(-gap + p.advance, p.lift, 0)
      armour.scale.setScalar(change)
      for (const { s, fist, elbow } of arms) {
        const x = 0.58 + (0.37 + 0.16 * s) * up + 0.45 * smash
        const y = 0.46 + (0.68 - 0.13 * s) * up - 0.18 * smash
        fist.position.set(x, y, s * (0.36 - smash * 0.13))
        fist.rotation.set(0, -0.82, up * 0.34 - smash * 1.12)
        elbow.position.set(x / 2, (y + 0.46) / 2, s * 0.33)
        elbow.scale.set(Math.hypot(x, y - 0.46) / 2, 0.145, 0.145)
        elbow.rotation.z = Math.atan2(y - 0.46, x)
      }
      chunks((t - 1.2) / 0.53, gap, 0.29, 0.92)
    },
  }
}

function king(stage: T.Group): Routine {
  const cane = group(stage, -gap + 0.23, 0.43, 0.22)
  disk(cane, '#873334', 0, 0, 0, 0.032, 0.65)
  for (const y of [-0.31, 0.31]) disk(cane, gold, 0, y, 0, 0.066, 0.066)
  bake(cane)
  const orb = group(stage)
  ball(orb, '#3a97ed', 0, 0, 0, 0.141)
  ball(orb, '#e4ffff', -0.04, 0.077, 0.1, 0.038)
  halo(orb, gold, 0.153, 0.017).rotation.x = 1.34
  return {
    impact: 1.24,
    notes: [[0.18, 330, 988], [0.64, 988, 1244], [1.19, 240, 64], [1.52, 820, 520]],
    play(t, p) {
      // Toss the orb past the rival. When they turn to watch it, hook the base.
      const toss = ease(t, 0.17, 0.94) - ease(t, 1.25, 1.78)
      const watch = ease(t, 0.51, 1.02)
      const sweep = ease(t, 0.98, 1.23) - ease(t, 1.31, 1.61)
      const size = ease(t, 0, 0.14) * (1 - ease(t, 1.74, 1.93))
      p.spin = watch * 2.02
      p.tilt = watch * 0.2
      p.advance = sweep * 0.44
      p.lean = sweep * 0.36
      orb.position.set(-gap + 0.23 + 1.52 * toss, 0.86 + 0.46 * Math.sin(toss * 2.71), 0.22)
      orb.rotation.z = t * 5
      orb.scale.setScalar(size)
      cane.position.x = -gap + 0.23 + p.advance
      cane.position.y = 0.43 - sweep * 0.13
      cane.rotation.z = -sweep * 1.89
      cane.scale.set(size, size * (1 + sweep * 0.97), size)
    },
  }
}

function queen(stage: T.Group): Routine {
  const spells = group(stage)
  const rings = ['#ff66c3', '#ffd9fa', '#b280ff'].map(color => halo(spells, color, 0.46, 0.019))
  const gems = Array.from({ length: 12 }, (_, i) => {
    const gem = group(spells)
    for (const s of [-1, 1])
      cone(gem, s > 0 ? '#fff6c1' : '#ff52c2', 0, s * 0.056, 0, 0.068, 0.113).rotation.x = s > 0 ? 0 : Math.PI
    return bake(gem)
  })
  return {
    impact: 1.39,
    notes: [[0, 440, 660], [0.21, 554, 830], [0.43, 660, 990], [0.68, 880, 1320], [1.39, 1760, 330]],
    play(t, p) {
      const cast = ease(t, 0.16, 0.88)
      const fade = 1 - ease(t, 1.42, 1.97)
      p.lift = 0.31 * pulse(t, 0, 1.85)
      p.lean = -0.3 * pulse(t, 0, 0.72) + 0.23 * pulse(t, 0.54, 1.39)
      p.rise = 0.54 * ease(t, 0.79, 1.4)
      p.spin = Math.PI * 2 * ease(t, 0.71, 1.46)
      spells.position.set(-gap + 2 * gap * cast, 0.46 + p.rise + 0.54 * Math.sin(cast * Math.PI), 0)
      spells.scale.setScalar(ease(t, 0, 0.26) * fade)
      rings.forEach((ring, i) => {
        ring.rotation.set(1.32 + 0.26 * Math.cos(i + t * 6), 0.27 * Math.sin(t * 8 + i), 0)
        ring.position.y = (i - 1) * 0.28
      })
      gems.forEach((gem, i) => {
        const a = t * 6 + i * Math.PI / 6
        gem.position.set(0.55 * Math.cos(a), 0.41 * Math.sin(a * 2 + t * 3), 0.55 * Math.sin(a))
        gem.rotation.y = a
      })
    },
  }
}

export function duels(world: T.Group, sound: Parts['sound']) {
  const build = { n: (g: T.Group) => melee(g, true), p: (g: T.Group) => melee(g, false), b: bishop, r: rook, k: king, q: queen }
  const cache = new Map<PieceSymbol, { stage: T.Group; routine: Routine }>()
  return (type: PieceSymbol, target: T.Vector3, yaw: number, side: number) => {
    let entry = cache.get(type)
    if (!entry) {
      const stage = group(world)
      stage.name = 'duel-' + type
      entry = { stage, routine: build[type](stage) }
      cache.set(type, entry)
    }
    const { stage, routine } = entry
    stage.position.copy(target).y = 0.83
    stage.rotation.y = yaw
    stage.scale.x = side
    stage.visible = false
    let cue = 0
    const pose = stance()
    return {
      impact: routine.impact,
      step(t: number) {
        stage.visible = t >= 0 && t < routine.impact + 0.73
        while (cue < routine.notes.length && t >= routine.notes[cue][0]) {
          const [, start, end] = routine.notes[cue++]
          sound(start, end, 0.14)
        }
        routine.play(t, pose)
        return pose
      },
    }
  }
}
