import * as T from 'three'
import { bake, ball, box, disk, group } from '../../arcade/common'
import { type Scenes, arc, cream, ease, gold, grips, ink, ring, sin, tau, travel } from './story'

const red = '#e51c35',
  navy = '#17378a',
  ice = '#aeecff',
  white = '#f7fbff'

function station(parent: T.Group) {
  const sign = group(parent, 0, 1.147, -0.47)
  ring(sign, red, 0.134, 0.033)
  box(sign, navy, 0, 0, 0.038, 0.526, 0.102, 0.023)
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 90
  const ctx = canvas.getContext('2d')!
  ctx.font = 'bold 61px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = white
  ctx.fillText('UNDERGROUND', 256, 67, 478)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const name = new T.Mesh(
    new T.PlaneGeometry(0.51, 0.09),
    new T.MeshBasicMaterial({ map, transparent: true }),
  )
  name.position.z = 0.052
  sign.add(name)
  return sign
}

export const underground: Scenes = {
  Tube(g) {
    const sign = station(g)
    const train = group(g)
    const body = group(train)
    box(body, navy, 0, 0.099, 0, 1.36, 0.115, 0.58)
    box(body, white, 0, 0.247, -0.248, 1.35, 0.364, 0.079)
    box(body, '#1675b8', 0, 0.222, -0.163, 1.31, 0.119, 0.144)
    box(body, white, 0, 0.887, 0, 1.36, 0.079, 0.504)
    ball(body, '#aac2db', 0, 0.911, 0, 0.682, 0.071, 0.254)
    for (const s of [-1, 1]) {
      box(body, white, s * 0.65, 0.503, 0, 0.061, 0.774, 0.525)
      box(body, white, s * 0.494, 0.201, 0.253, 0.37, 0.177, 0.068)
      box(body, red, s * 0.494, 0.157, 0.29, 0.372, 0.034, 0.012)
      box(body, ink, s * 0.49, 0.574, -0.248, 0.32, 0.391, 0.041)
      box(body, ice, s * 0.49, 0.574, -0.218, 0.279, 0.339, 0.026)
      disk(body, gold, s * 0.294, 0.531, 0.131, 0.014, 0.671)
      disk(body, ink, s * 0.483, 0.076, 0.148, 0.079, 0.144).rotation.x = Math.PI / 2
      disk(body, '#76809e', s * 0.483, 0.076, 0.224, 0.041, 0.015).rotation.x = Math.PI / 2
      ring(body, red, 0.043, 0.011).position.set(s * 0.48, 0.234, 0.298)
      box(body, navy, s * 0.48, 0.234, 0.313, 0.146, 0.021, 0.012)
    }
    bake(body)
    const glass = new T.MeshLambertMaterial({
      color: ice,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })
    const pane = new T.BoxGeometry(0.313, 0.538, 0.008)
    const doors = [-1, 1].map((s) => {
      const door = group(train)
      box(door, red, 0, 0.222, 0, 0.322, 0.218, 0.057)
      box(door, red, 0, 0.823, 0, 0.322, 0.058, 0.057)
      box(door, red, 0.141 * s, 0.568, 0, 0.04, 0.496, 0.057)
      box(door, cream, s * 0.091, 0.677, 0.01, 0.011, 0.142, 0.008).rotation.z = -0.29
      box(door, cream, s * 0.066, 0.702, 0.01, 0.007, 0.081, 0.008).rotation.z = -0.29
      box(door, ink, -s * 0.153, 0.221, 0.028, 0.009, 0.217, 0.01)
      bake(door)
      const window = new T.Mesh(pane, glass)
      window.position.y = 0.563
      door.add(window)
      return { s, door }
    })
    const hands = grips()
    return (p, e) => {
      const open =
        ease(p, 0.145, 0.237) - ease(p, 0.4, 0.49) + ease(p, 0.681, 0.743) - ease(p, 0.834, 0.91)
      const board = ease(p, 0.237, 0.39) - ease(p, 0.746, 0.842)
      const ride = travel(p, 0.492, 0.686)
      const x = 0.107 * sin(ride * tau)
      const bounce = 0.012 * arc(ride) * sin(ride * tau * 5)
      sign.position.x = 0.37 - 0.74 * ease(p, 0.489, 0.692)
      train.position.set(x, bounce, -0.151)
      for (const { s, door } of doors) door.position.set(s * (0.161 + 0.318 * open), 0, 0.301)
      const wave = arc(ride)
      hands.right.set(
        x + 0.203 + 0.065 * wave * sin(ride * tau * 3),
        0.234 + 0.148 * board + 0.256 * wave,
        0.4 - 0.317 * board,
      )
      hands.left.set(x - 0.21 - 0.08 * board, 0.26 + 0.273 * board, 0.4 - 0.395 * board)
      return {
        ...hands,
        x,
        z: e * (0.43 - 0.533 * board),
        sx: 1 - 0.222 * board,
        sy: 1 - 0.222 * board,
        y: bounce + 0.143 * board + 0.059 * arc(board),
        step: sin(board * tau),
        stride: 0.062,
        hy: -0.55 * arc(board),
        hz: 0.111 * sin(tau * ride),
        mouth: 'grin',
      }
    }
  },
}
