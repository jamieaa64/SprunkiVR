import type { Group } from 'three'
import { ball, bake, box, disk, group } from '../../arcade/common'
import { star } from './festive'
import { smilingStar, sparkles } from './showtime'
import {
  type Scenes,
  blue,
  cream,
  ease,
  gold,
  grips,
  ink,
  mint,
  pink,
  pulse,
  sin,
  stroke,
  violet,
} from './story'

function parcel(parent: Group) {
  const g = group(parent)
  box(g, violet, 0, 0.154, 0, 0.326, 0.279, 0.246)
  box(g, pink, 0, 0.251, 0, 0.337, 0.052, 0.253)
  box(g, gold, 0, 0.154, 0, 0.063, 0.281, 0.254)
  star(g, 0, 0.151, 0.13, 0.068)
  return bake(g)
}

function chest(closing: boolean): Scenes[string] {
  return (g) => {
    const chest = group(g, 0.252, 0, 0.169)
    for (const s of [-1, 1]) {
      box(chest, blue, s * 0.194, 0.129, 0, 0.024, 0.238, 0.292)
      box(chest, violet, 0, 0.129, s * 0.147, 0.411, 0.238, 0.024)
      box(chest, gold, s * 0.161, 0.129, 0.162, 0.032, 0.24, 0.018)
    }
    box(chest, gold, 0, 0.197, 0.163, 0.079, 0.081, 0.021)
    box(chest, ink, 0, 0.198, 0.177, 0.022, 0.041, 0.012)
    bake(chest)
    const lid = group(chest, 0, 0.251, -0.157)
    box(lid, blue, 0, 0.046, 0.158, 0.426, 0.084, 0.335)
    box(lid, gold, 0, 0.003, 0.16, 0.436, 0.024, 0.336)
    box(lid, ink, 0, -0.012, 0.16, 0.387, 0.012, 0.287)
    bake(lid)
    const prize = smilingStar(chest),
      flash = sparkles(chest, 8),
      hands = grips()
    return (p, e) => {
      const shut =
        ease(p, 0.179, 0.435) - 0.464 * pulse(p, 0.437, 0.672) + 0.14 * pulse(p, 0.696, 0.802)
      const open = closing ? 1 - shut : ease(p, 0.203, 0.492)
      const a = -1.72 * open
      lid.rotation.x = a
      const spring = closing ? open : ease(p, 0.36, 0.642) + 0.26 * pulse(p, 0.544, 0.789)
      prize.position.y = 0.104 + 0.483 * spring
      prize.scale.setScalar(0.568 + 0.385 * spring)
      prize.rotation.z = 0.272 * sin(p * 16) * spring
      flash((p - (closing ? 0.655 : 0.41)) / 0.344, 0, closing ? 0.265 : 0.584, 0.142, 0.346)
      hands.right.set(
        0.166,
        0.251 - 0.32 * Math.sin(a) + 0.106 * Math.cos(a),
        0.012 + 0.32 * Math.cos(a) + 0.106 * Math.sin(a),
      )
      hands.left.set(0.031, 0.149, 0.282)
      return {
        ...hands,
        x: -0.176 * e,
        hy: 0.582 * e,
        hx: (0.382 - 0.56 * spring) * e,
        sy: 1 - (closing ? 0.194 : 0.129) * (1 - open) * e,
        mouth: closing && shut > 0.94 ? 'line' : spring > 0.52 ? 'grin' : 'round',
      }
    }
  }
}

export const parcels: Scenes = {
  open: chest(false),
  close: chest(true),
  push(g) {
    const box = parcel(g),
      hands = grips()
    return (p, e) => {
      const effort = pulse(p, 0.104, 0.31) + pulse(p, 0.31, 0.535),
        shove = ease(p, 0.422, 0.75)
      const spring = pulse(p, 0.519, 0.778)
      const x = 0.133 + 0.398 * shove
      box.position.set(x, 0.176 * spring, 0.17)
      box.rotation.z = -0.417 * spring
      box.scale.x = 1 - 0.18 * effort
      for (const s of [-1, 1]) {
        const hand = s < 0 ? hands.left : hands.right
        hand.set(x - 0.197 - 0.162 * shove, 0.155 + s * 0.057 + 0.079 * spring, 0.192 - 0.09 * s)
      }
      return {
        ...hands,
        x: (-0.273 + 0.125 * shove) * e,
        ry: 0.798 * e,
        rz: -0.265 * effort + 0.12 * spring,
        sy: 1 - 0.173 * effort,
        step: 0.48 * sin(3 * Math.PI * p) * effort,
        stride: 0.086,
        hx: 0.188 * e,
        mouth: spring ? 'round' : 'line',
        eyesClosed: effort > 0.72,
      }
    }
  },
  pull(g) {
    const cart = parcel(g),
      hands = grips()
    for (const s of [-1, 1]) {
      disk(cart, ink, s * 0.106, 0, 0.1, 0.049, 0.039).rotation.x = Math.PI / 2
      disk(cart, mint, s * 0.106, 0, 0.124, 0.026, 0.01).rotation.x = Math.PI / 2
    }
    const rope = stroke(g, cream, 0.029)
    ball(cart, gold, -0.158, 0.125, 0.083, 0.031)
    return (p, e) => {
      const tug = pulse(p, 0.142, 0.354) + pulse(p, 0.39, 0.618),
        roll = ease(p, 0.504, 0.74),
        tip = pulse(p, 0.608, 0.837)
      cart.position.set(0.511 - 0.366 * roll, 0.055, 0.169)
      const x = 0.021 - 0.164 * tug - 0.096 * roll
      hands.right.set(x, 0.24 - 0.11 * tip, 0.242)
      hands.left.set(x - 0.089, 0.225 - 0.11 * tip, 0.258)
      rope(x - 0.09, hands.left.y, cart.position.x - 0.16, 0.18, 0.25)
      return {
        ...hands,
        x: (-0.191 - 0.06 * tug - 0.112 * roll) * e,
        ry: 0.558 * e,
        rz: 0.28 * tug + 0.672 * tip,
        y: 0.101 * tip,
        step: 0.871 * tip,
        stride: 0.166,
        sy: 1 - 0.129 * tug,
        mouth: tip > 0.2 ? 'round' : 'line',
        eyesClosed: tug > 0.69,
      }
    }
  },
}
