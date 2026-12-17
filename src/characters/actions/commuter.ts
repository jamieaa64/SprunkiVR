import * as T from 'three'
import { bake, ball, box, disk, group, vec } from '../../arcade/common'
import { type Scenes, arc, cos, cream, ease, gold, ink, pulse, sin, tau, travel } from './story'

const white = '#fafcf4',
  green = '#006452',
  lime = '#8eca37',
  yellow = '#ffd328'
const glass = '#17374b',
  steel = '#667286',
  dark = '#22243a'
const sides = [-1, 1]

function destination(train: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 112
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#101b28'
  ctx.fillRect(0, 0, 512, 112)
  ctx.font = 'bold 92px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffcb34'
  ctx.fillText('Brighton', 256, 82)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const display = new T.Mesh(new T.PlaneGeometry(0.346, 0.076), new T.MeshBasicMaterial({ map }))
  train.add(display)
  display.position.set(0.067, 0.819, 0.243)
}

// Side doorway, through-gangway cab and a separate open passenger window.
// Keep the window clear so a rider can look out from inside the carriage.
function commuter(parent: T.Group) {
  const train = group(parent)
  const body = group(train)
  box(body, dark, 0, 0.163, 0, 1.26, 0.116, 0.401)
  box(body, white, -0.016, 0.513, -0.214, 1.327, 0.648, 0.049)
  box(body, green, -0.019, 0.795, 0, 1.317, 0.145, 0.471)
  box(body, steel, -0.016, 0.881, 0, 1.264, 0.047, 0.412)
  box(body, '#a5b2be', -0.143, 0.918, 0, 0.52, 0.046, 0.258)
  for (let i = 0; i < 6; i++) box(body, steel, -0.341 + 0.074 * i, 0.942, 0, 0.036, 0.012, 0.211)
  // Two window pillars flank the entrance on the left.
  for (const [x, w] of [
    [-0.613, 0.137],
    [0.245, 0.778],
  ]) {
    box(body, white, x, 0.294, 0.211, w, 0.22, 0.053)
    box(body, green, x, 0.203, 0.244, w, 0.045, 0.012)
    box(body, green, x, 0.712, 0.217, w, 0.062, 0.048)
  }
  for (const x of [-0.556, -0.129, 0.299]) box(body, green, x, 0.557, 0.209, 0.041, 0.375, 0.062)
  box(body, glass, -0.618, 0.546, 0.208, 0.099, 0.314, 0.046)
  box(body, green, -0.666, 0.478, 0, 0.031, 0.581, 0.472)
  box(body, green, 0.474, 0.531, 0, 0.335, 0.677, 0.481)
  box(body, glass, 0.464, 0.581, 0.247, 0.251, 0.238, 0.019)
  box(body, '#69a5ad', 0.472, 0.603, 0.26, 0.035, 0.163, 0.008).rotation.z = -0.358
  ball(body, lime, 0.293, 0.307, 0.245, 0.083, 0.083, 0.009)
  ball(body, green, 0.293, 0.307, 0.252, 0.061, 0.061, 0.009)
  // Yellow cab face, dark rubber corridor surround and twin windscreens.
  box(body, yellow, 0.646, 0.497, 0, 0.067, 0.622, 0.455)
  box(body, dark, 0.694, 0.487, 0, 0.059, 0.631, 0.201)
  box(body, yellow, 0.726, 0.495, 0, 0.012, 0.547, 0.148)
  box(body, glass, 0.735, 0.584, 0, 0.013, 0.197, 0.108)
  box(body, dark, 0.724, 0.179, 0, 0.106, 0.074, 0.126)
  for (const s of sides) {
    box(body, glass, 0.686, 0.592, 0.161 * s, 0.023, 0.229, 0.108)
    box(body, dark, 0.688, 0.331, 0.163 * s, 0.026, 0.085, 0.119)
    ball(body, cream, 0.704, 0.332, 0.173 * s, 0.012, 0.028, 0.028)
    for (const x of [-0.49, -0.312, 0.326, 0.504]) {
      disk(body, dark, x, 0.112, 0.162 * s, 0.082, 0.061).rotation.x = Math.PI / 2
      disk(body, steel, x, 0.112, 0.196 * s, 0.049, 0.012).rotation.x = Math.PI / 2
    }
  }
  bake(body)
  destination(train)
  const doors = sides.map((s) => {
    const door = group(train)
    box(door, lime, 0, 0.468, 0, 0.193, 0.566, 0.034)
    box(door, glass, 0, 0.557, 0.019, 0.137, 0.255, 0.01)
    box(door, green, -s * 0.09, 0.468, 0.021, 0.009, 0.566, 0.009)
    ball(door, yellow, -s * 0.058, 0.36, 0.027, 0.018)
    return bake(door)
  })
  return {
    train,
    open: (amount: number) =>
      doors.forEach((d, i) => {
        d.position.set(-0.342 + sides[i] * (0.097 + 0.168 * amount), 0, 0.259)
      }),
  }
}

function sleepers(g: T.Group) {
  const bed = group(g)
  for (const s of sides) box(bed, steel, 0, 0.036, s * 0.161, 1.531, 0.025, 0.042)
  bake(bed)
  const ties = Array.from({ length: 10 }, () => box(g, '#725253', 0, 0.013, 0, 0.078, 0.024, 0.483))
  return (t: number) =>
    ties.forEach((tie, i) => {
      tie.position.x = 0.712 - 1.424 * ((i / 10 + t) % 1)
    })
}

export const railway: Scenes = {
  'Passenger train'(g) {
    const { train, open } = commuter(g)
    const track = group(g)
    const advance = sleepers(track)
    const shrubs = Array.from({ length: 5 }, (_, i) => {
      const tree = group(g)
      disk(tree, '#62383a', 0, 0.32, 0, 0.035, 0.64)
      ball(tree, i % 2 ? lime : '#379368', 0, 0.786, 0, 0.166, 0.318, 0.127)
      return bake(tree)
    })
    const seat = vec()
    const hand = vec()
    return (p, e) => {
      const board = ease(p, 0.19, 0.328) - ease(p, 0.763, 0.868)
      const findSeat = ease(p, 0.325, 0.413) - ease(p, 0.685, 0.761)
      const turn = ease(p, 0.382, 0.521) - ease(p, 0.612, 0.748)
      const trip = travel(p, 0.376, 0.726)
      const speed = arc(trip)
      const angle = -0.15 - 0.541 * turn
      const bob = 0.009 * sin(trip * tau * 6) * speed
      train.position.set(-0.036, bob, -0.147)
      train.rotation.y = angle
      track.position.set(-0.036, 0, -0.147)
      track.rotation.y = angle
      advance(2 * ease(trip, 0, 1))
      open(
        ease(p, 0.086, 0.173) -
          ease(p, 0.333, 0.41) +
          ease(p, 0.679, 0.755) -
          ease(p, 0.837, 0.958),
      )
      shrubs.forEach((tree, i) => {
        const f = (i / 5 + ease(trip, 0, 1)) % 1
        tree.position.set(0.659 - 1.318 * f, 0, -0.664)
        tree.scale.setScalar(
          (1 - (1 - speed) ** 3) * ease(arc(f), 0, 0.32) * (1.02 + 0.135 * (i % 2)),
        )
      })
      // Keep the face in the window as the yellow cab turns towards the viewer.
      seat.set(
        -0.342 + 0.411 * findSeat - 0.123 * turn,
        0.185 * board + 0.046 * findSeat + 0.063 * arc(board),
        0.601 - 0.518 * board,
      )
      seat.applyQuaternion(train.quaternion).add(train.position)
      const size = 1 - 0.273 * e - 0.174 * board
      const wave = arc(trip)
      hand.set(0.166 + 0.036 * wave * sin(tau * trip * 5), 0.234 + 0.137 * wave, 0.143)
      hand.applyQuaternion(train.quaternion).add(seat)
      return {
        x: seat.x * e,
        y: seat.y * e,
        z: seat.z * e,
        sx: size,
        sy: size,
        step: sin(board * tau),
        stride: 0.106,
        right: hand,
        ry: angle * findSeat,
        hy: -angle * findSeat,
        hz: 0.107 * wave,
        mouth: 'grin',
      }
    }
  },
  Late(g) {
    const { train, open } = commuter(g)
    const track = group(g, 0, 0, -0.335)
    sleepers(track)(0)
    track.rotation.y = 0.186
    const clock = group(g, -0.507, 0.998, -0.308)
    box(clock, ink, 0, -0.495, -0.038, 0.058, 0.996, 0.061)
    for (const [i, c] of [ink, cream].entries())
      disk(clock, c, 0, 0, i * 0.026, 0.186 - i * 0.022, 0.041).rotation.x = Math.PI / 2
    for (let i = 0; i < 12; i++)
      ball(clock, ink, 0.137 * sin((i * tau) / 12), 0.137 * cos((i * tau) / 12), 0.049, 0.009)
    bake(clock)
    const minute = group(clock)
    box(minute, '#f63843', 0, 0.054, 0.061, 0.014, 0.121, 0.012)
    box(clock, ink, 0.043, 0, 0.059, 0.097, 0.019, 0.014)
    ball(clock, ink, 0, 0, 0.065, 0.019)
    const platform = group(g)
    box(platform, steel, 0, 0.023, 0.193, 1.48, 0.049, 0.399)
    box(platform, yellow, 0, 0.051, 0.052, 1.48, 0.011, 0.034)
    bake(platform)
    const bag = group(g)
    box(bag, '#cf4229', 0, -0.132, 0, 0.234, 0.181, 0.098)
    for (const s of sides) {
      box(bag, gold, 0.071 * s, -0.132, 0, 0.025, 0.192, 0.106)
      box(bag, ink, 0.043 * s, -0.029, 0, 0.018, 0.071, 0.02)
    }
    box(bag, ink, 0, 0, 0, 0.097, 0.021, 0.021)
    box(bag, cream, 0.006, -0.114, 0.056, 0.076, 0.044, 0.012).rotation.z = 0.27
    bake(bag)
    const right = vec()
    return (p, e) => {
      const run = travel(p, 0.203, 0.697),
        rush = pulse(p, 0.186, 0.724)
      const gone = travel(p, 0.316, 0.66),
        depart = gone * gone
      const stride = sin(tau * run * 6) * rush
      const slump = ease(p, 0.69, 0.795) * e
      const size = 1 - 0.23 * e
      const x = e * (-0.396 + 0.773 * run),
        y = e * 0.051 + 0.079 * Math.abs(stride)
      const z = 0.276 * e
      open(1 - ease(p, 0.225, 0.331))
      train.scale.setScalar(0.78 * (1 - depart))
      train.rotation.y = 0.186 + 0.36 * depart
      train.position.set(0.076 + 0.699 * depart, 0.019, -0.343 - 0.326 * depart)
      train.visible = gone < 1
      minute.rotation.z = 0.82 - 0.968 * ease(p, 0.02, 0.29)
      bag.position.set(
        x - 0.142 - 0.056 * rush,
        y + 0.254 + 0.035 * stride - 0.029 * slump,
        z + 0.108,
      )
      bag.rotation.z = -0.65 * rush + 0.235 * stride
      right.set(
        x + 0.137 + 0.111 * rush,
        y + 0.25 + 0.217 * rush + 0.075 * stride - 0.086 * slump,
        z + 0.034,
      )
      return {
        x,
        y,
        z,
        sx: size,
        sy: size - 0.121 * slump,
        left: bag.position,
        right,
        rz: -0.257 * rush - 0.127 * slump,
        ry: 0.71 * rush,
        step: stride,
        stride: 0.18,
        hx: -0.555 * pulse(p, 0.026, 0.213) + 0.445 * slump,
        hy: 0.211 * rush,
        mouth: p < 0.662 ? 'round' : 'frown',
        mood: p < 0.662 ? 'scared' : 'sad',
      }
    }
  },
}
