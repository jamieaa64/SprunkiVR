import type { Group } from 'three'
import { bake, ball, box, cone, disk, group, vec } from '../../arcade/common'
import { chess, clips } from './clips.mjs'
import { star } from './festive'
import {
  type Scenes,
  arc,
  blue,
  cream,
  ease,
  gold,
  grips,
  ink,
  mint,
  PI,
  pink,
  pulse,
  ring,
  sin,
  cos,
  tau,
  travel,
} from './story'

const sides = [-1, 1]
function chessman(
  parent: Group,
  file: number,
  rank: number,
  kind: 'pawn' | 'king' | 'queen',
  white: boolean,
) {
  const piece = group(parent, (file - 4.5) * 0.085, 0.023, (4.5 - rank) * 0.085)
  const tint = white ? '#fff7d8' : '#352052'
  disk(piece, tint, 0, 0.011, 0, 0.036, 0.022)
  const height = kind === 'pawn' ? 0.069 : 0.121
  cone(piece, tint, 0, height / 2 + 0.01, 0, 0.031, height)
  disk(piece, tint, 0, height - 0.013, 0, 0.023, 0.016)
  if (kind === 'pawn') ball(piece, tint, 0, height + 0.003, 0, 0.022)
  else if (kind === 'king') {
    box(piece, gold, 0, height + 0.018, 0, 0.012, 0.049, 0.012)
    box(piece, gold, 0, height + 0.024, 0, 0.04, 0.012, 0.012)
  } else {
    for (let i = 0; i < 5; i++)
      cone(
        piece,
        gold,
        0.017 * sin((tau * i) / 5),
        height + 0.008,
        0.017 * cos((tau * i) / 5),
        0.011,
        0.034,
      )
    ball(piece, pink, 0, height + 0.022, 0, 0.012)
  }
  return bake(piece)
}

export const playTime: Scenes = {
  'play chess'(root) {
    const board = group(root, 0, 0.16, 0.35)
    board.scale.setScalar(0.8)
    board.rotation.x = 0.48
    const base = group(board)
    box(base, '#794127', 0, -0.016, 0, 0.746, 0.044, 0.746)
    box(base, gold, 0, 0.006, 0, 0.715, 0.016, 0.715)
    for (let x = 0; x < 8; x++)
      for (let y = 0; y < 8; y++)
        box(
          base,
          (x + y) % 2 ? '#66449a' : cream,
          (x - 3.5) * 0.085,
          0.016,
          (y - 3.5) * 0.085,
          0.085,
          0.009,
          0.085,
        )
    // White king f6 protects g7. Qg6-g7 traps the black king on h8.
    chessman(base, 6, 6, 'king', true)
    for (const file of [1, 2, 4]) {
      chessman(base, file, 2, 'pawn', true)
      chessman(base, file, 7, 'pawn', false)
    }
    bake(base)
    const queen = chessman(board, 7, 6, 'queen', true)
    const king = chessman(board, 8, 8, 'king', false)
    const target = ring(board, mint, 0.037, 0.006)
    target.position.set(0.2125, 0.024, -0.2125)
    target.rotation.x = PI / 2
    const crown = group(root, 0, 0.87, 0)
    disk(crown, gold, 0, 0, 0, 0.14, 0.046)
    for (let i = -2; i <= 2; i++) {
      cone(crown, gold, 0.056 * i, 0.068, 0, 0.036, 0.125 - 0.021 * Math.abs(i))
      ball(crown, pink, 0.056 * i, 0.128 - 0.011 * Math.abs(i), 0, 0.016)
    }
    bake(crown)
    const hands = grips(),
      rest = vec()
    const duration = clips.get('play chess')!.duration
    return (p, e) => {
      const t = p * duration
      const lift = pulse(t, chess.pick, chess.place)
      const move = ease(t, chess.pick + 0.3, chess.place - 0.3)
      const grip = ease(t, 1.63, chess.pick) - ease(t, chess.place, chess.place + 0.51)
      queen.position.set(0.2125, 0.023 + lift * 0.149, -0.1275 - 0.085 * move)
      const topple = ease(t, chess.topple, chess.topple + 0.48)
      king.rotation.z = 1.45 * topple
      king.position.y = 0.023 + 0.026 * topple
      target.visible = t > 1.4 && t < chess.place
      const cheer = ease(t, 5.25, 5.85)
      crown.scale.setScalar(cheer + 0.12 * pulse(t, 5.58, 6.12))
      hands.left.set(-0.2 - 0.12 * cheer, 0.367 + cheer * 0.264, 0.246)
      hands.right
        .set(0, 0.133, 0)
        .add(queen.position)
        .multiply(board.scale)
        .applyQuaternion(board.quaternion)
        .add(board.position)
        .lerp(rest.set(0.26, 0.27 + cheer * 0.44, 0.174), 1 - grip)
      return {
        ...hands,
        x: -0.088 * e * (1 - cheer),
        hx: 0.464 * e * (1 - cheer),
        hy: 0.42 * grip,
        hz: 0.16 * pulse(t, 0.48, 1.9),
        mouth: cheer > 0.3 ? 'grin' : lift > 0.3 ? 'round' : 'line',
        mood: cheer > 0.5 ? 'happy' : undefined,
      }
    }
  },
  play(root) {
    const robot = group(root)
    const shell = group(robot)
    box(shell, blue, 0, 0.115, 0, 0.134, 0.122, 0.122)
    box(shell, ink, 0, 0.232, 0, 0.216, 0.147, 0.153)
    box(shell, '#165274', 0, 0.232, 0.078, 0.185, 0.114, 0.015)
    disk(shell, gold, 0, 0.337, 0, 0.009, 0.065)
    ball(shell, pink, 0, 0.371, 0, 0.024)
    star(shell, 0, 0.116, 0.064, 0.044)
    for (const s of sides) {
      ball(shell, gold, 0.108 * s, 0.23, 0, 0.024, 0.044, 0.049)
      ball(shell, mint, 0.041 * s, 0.239, 0.094, 0.018, 0.028, 0.01)
      box(shell, blue, 0.087 * s, 0.113, 0, 0.037, 0.093, 0.059).rotation.z = s * 0.33
      ball(shell, pink, s * 0.107, 0.072, 0, 0.027)
    }
    box(shell, cream, 0, 0.202, 0.094, 0.048, 0.008, 0.008)
    bake(shell)
    const key = group(robot, -0.156, 0.173, 0)
    disk(key, gold, 0.039, 0, 0, 0.01, 0.091).rotation.z = PI / 2
    for (const s of sides) ring(key, gold, 0.031, 0.009).position.y = s * 0.033
    bake(key)
    const feet = sides.map((s) => box(robot, ink, 0.041 * s, 0.026, 0.018, 0.069, 0.052, 0.117))
    const hands = grips(),
      rest = vec()
    const duration = clips.get('play')!.duration
    return (p, e) => {
      const t = p * duration
      const turn = tau * 2 * ease(t, 1, 2.46)
      const walk = travel(t, 2.52, 4.62)
      const leap = travel(t, 4.66, 5.49)
      const stride = sin(tau * 4 * walk)
      const hug = ease(t, 4.76, 5.46)
      robot.position.set(
        (0.3 - 0.256 * walk) * (1 - leap),
        0.025 * Math.abs(stride) + 0.371 * arc(leap) + 0.13 * leap,
        0.1 + 0.166 * walk,
      )
      robot.rotation.set(0, -0.67 * pulse(t, 2.37, 4.74), stride * 0.075 + tau * ease(leap, 0, 1))
      feet.forEach((foot, i) => (foot.position.z = 0.02 + (i ? 1 : -1) * stride * 0.054))
      key.rotation.z = turn - walk * tau * 3
      const wind = ease(t, 0.65, 1) - ease(t, 2.49, 2.81)
      hands.right
        .set(-0.156 - 0.036 * sin(turn), 0.173 + 0.036 * cos(turn), 0.043)
        .add(robot.position)
        .lerp(rest.set(0.193 - hug * 0.08, 0.28 + 0.202 * arc(leap), 0.13 + 0.231 * hug), 1 - wind)
      hands.left.set(-0.347 + 0.224 * hug, 0.27 + 0.21 * arc(leap), 0.13 + 0.231 * hug)
      return {
        ...hands,
        x: -0.153 * (1 - hug) * e,
        hy: 0.56 * (1 - walk) * e,
        hx: 0.39 * e - 0.55 * arc(leap),
        hz: hug * 0.14 * e,
        mouth: leap > 0 && leap < 1 ? 'round' : 'grin',
        eyesClosed: hug > 0.95 && t < 6.26,
        mood: 'happy',
      }
    }
  },
}
