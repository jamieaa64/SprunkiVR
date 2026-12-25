import * as T from 'three'
import type { PieceSymbol } from 'chess.js'
import { bake, ball, box, cone, disk, group } from './common'

const gold = '#ffc531', steel = '#abc6d9', shadow = '#394768'
export function crown(parent: T.Object3D, king: boolean) {
  const hat = group(parent, 0, king ? 0.637 : 0.6, 0.07)
  disk(hat, gold, 0, 0, 0, 0.134, 0.075)
  for (let i = 0; i < 6; i++) {
    const x = Math.sin(i * Math.PI / 3) * 0.109, z = Math.cos(i * Math.PI / 3) * 0.109
    cone(hat, gold, x, 0.062, z, 0.068, 0.13)
    ball(hat, king ? '#e73a52' : '#70fcff', x, 0.13, z, 0.025)
  }
  if (king) {
    box(hat, gold, 0, 0.14, 0, 0.04, 0.19, 0.04)
    box(hat, gold, 0, 0.18, 0, 0.125, 0.04, 0.04)
  }
  return bake(hat)
}

// Mount hats on the articulated head so they follow yawns and glances.
export function costume(body: T.Group, head: T.Group, role: PieceSymbol, white: boolean) {
  const cloth = white ? '#cf314d' : '#5628a9'
  const enamel = white ? '#fff1bf' : '#7566c9'
  const outfit = group(body)
  const hat = group(head)
  const weapon = group(body)
  if (role === 'k' || role === 'q') {
    if (role === 'k') {
      weapon.position.set(0.204, 0.166, 0.082)
      disk(weapon, '#732e32', 0, 0.014, 0, 0.019, 0.32)
      disk(weapon, gold, 0, 0.176, 0, 0.048, 0.035)
      ball(weapon, '#4dd9ff', 0, 0.241, 0, 0.069)
      ball(weapon, '#fff', 0.026, 0.27, 0.055, 0.014)
    }
    const royal = crown(hat, role === 'k')
    royal.position.y -= 0.426
    ball(outfit, cloth, 0, 0.16, -0.09, 0.19, 0.17, 0.072)
    disk(outfit, gold, 0, 0.241, 0, 0.125, 0.04)
    ball(outfit, cloth, 0, 0.23, 0.125, 0.039)
    for (const side of [-1, 1]) {
      ball(outfit, '#fff8d5', 0.109 * side, 0.235, 0, 0.065, 0.052, 0.087)
      box(outfit, gold, 0.145 * side, 0.14, -0.04, 0.026, 0.24, 0.032).rotation.z = side * 0.3
    }
  } else if (role === 'n') {
    // Open visor with a swept plume, pauldrons, kite shield and sword.
    ball(hat, steel, 0, 0.113, -0.015, 0.199, 0.136, 0.189)
    disk(hat, shadow, 0, 0.104, 0, 0.203, 0.041)
    disk(hat, gold, 0, 0.129, 0, 0.204, 0.018)
    for (const s of [-1, 1]) {
      ball(hat, steel, 0.173 * s, 0.021, 0, 0.045, 0.14, 0.116)
      ball(hat, gold, 0.206 * s, 0.065, 0.026, 0.025)
      ball(outfit, steel, 0.109 * s, 0.235, 0, 0.086, 0.067, 0.1)
    }
    for (let i = 0; i < 6; i++)
      ball(hat, cloth, 0, 0.26 + 0.06 * Math.sin(i * 0.76), 0.05 - i * 0.053, 0.046, 0.094, 0.058)
    ball(outfit, steel, 0, 0.14, 0, 0.107, 0.148, 0.1)
    const shield = group(outfit, -0.158, 0.151, 0.125)
    shield.rotation.y = -0.39
    for (const [color, z, size] of [[gold, 0, 1], [cloth, 0.013, 0.8]] as const) {
      const layer = group(shield, 0, 0, z)
      layer.scale.setScalar(size)
      box(layer, color, 0, 0.043, 0, 0.196, 0.137, 0.027)
      cone(layer, color, 0, -0.079, 0, 0.139, 0.117, 0.02).rotation.set(Math.PI, Math.PI / 4, 0)
    }
    box(shield, gold, 0, 0, 0.034, 0.025, 0.137, 0.012)
    box(shield, gold, 0, 0.025, 0.034, 0.102, 0.025, 0.012)
    const blade = weapon
    blade.position.set(0.212, 0.182, 0.109)
    blade.rotation.z = -0.26
    disk(blade, shadow, 0, -0.04, 0, 0.021, 0.124)
    box(blade, gold, 0, 0.031, 0, 0.146, 0.027, 0.035)
    box(blade, '#deefff', 0, 0.173, 0, 0.055, 0.26, 0.025)
    cone(blade, '#deefff', 0, 0.335, 0, 0.03, 0.07)
  } else if (role === 'r') {
    for (let i = 0; i < 3; i++) {
      disk(outfit, enamel, 0, 0.05 + i * 0.085, 0, 0.166 - i * 0.011, 0.086)
      disk(outfit, shadow, 0, 0.09 + i * 0.085, 0, 0.168 - i * 0.011, 0.013)
    }
    disk(hat, shadow, 0, 0.19, 0, 0.215, 0.057)
    disk(hat, enamel, 0, 0.232, 0, 0.217, 0.063)
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4
      box(hat, enamel, Math.sin(a) * 0.175, 0.29, Math.cos(a) * 0.175, 0.09, 0.09, 0.076).rotation.y = a
    }
  } else if (role === 'b') {
    cone(hat, enamel, 0, 0.244, 0, 0.185, 0.36)
    disk(hat, gold, 0, 0.158, 0, 0.167, 0.045)
    ball(hat, gold, 0, 0.42, 0, 0.04)
    for (const s of [-1, 1])
      box(hat, shadow, 0, 0.299, 0.066 * s, 0.026, 0.165, 0.023).rotation.set(-s * 0.48, 0, -0.4)
    weapon.position.set(0.227, 0.248, 0.06)
    disk(weapon, gold, 0, 0, 0, 0.016, 0.48)
    for (let i = 0; i < 11; i++) {
      const a = i * 0.49
      ball(weapon, gold, 0.047 - 0.047 * Math.cos(a), 0.235 + 0.048 * Math.sin(a), 0, 0.019)
    }
  } else {
    disk(outfit, cloth, 0, 0.248, 0, 0.102, 0.056)
    disk(outfit, gold, 0, 0.215, 0, 0.096, 0.018)
  }
  if (role !== 'p') {
    hat.scale.setScalar(1 / head.scale.x)
    bake(hat)
  }
  bake(outfit)
  return bake(weapon)
}
