import * as T from 'three'
import { dayFigure, type Walker } from '../day'
import { musician } from '../catalog.mjs'
import { finale } from './finale'
import { rexAdventure } from './rex'
import { treeHand, wrappingHand } from './festive'
import { flight, giftHand, starTilt, throwHand } from './showtime'
import { tabletHand } from './tablet'
import { blanketHand, peek, happyBounce } from './reactions'
import { airPump, wandLift, blowing } from './air'
import { playthings } from './props'
import { bathroom } from './bathroom'
import { energeticDuration, loveDuration, rexDuration, washStart, washDuration } from './clips.mjs'
import { racePose } from './energetic'
import { heartbeat } from './love'
import { Gesture, mitten, wave } from './gestures'
import { tongueBeat, turnBack, wiggle } from './teasing'
import { mittenProps, bigPunch, punch, uppercut, victory } from './antics'
import { shadow } from '../../meadow'
import { group, disk, ball, box, bake, note, clamp } from '../../arcade/common'

export type Star = 'oren' | 'pinki'
const tau = 2 * Math.PI
const { sin, cos, abs, PI } = Math
const smooth = (v: number, a = 0, b = 1) => T.MathUtils.smoothstep(v, a, b)
const arc = (p: number) => 4 * p * (1 - p)
const shards = new T.IcosahedronGeometry(1, 0)
const confetti = new T.MeshLambertMaterial()
const palette = ['#ffc73c', '#ff5fa1', '#32e6de', '#fffdf1', '#9a68ff']
const matrix = new T.Object3D()

// Every fragment has a stable launch direction. Play its flight backwards
// into the same centre for the reassembly, without allocating per particle.
function burst(parent: T.Group, tint: string) {
  const count = 36,
    pieces = new T.InstancedMesh(shards, confetti, count)
  pieces.frustumCulled = false
  parent.add(pieces)
  for (let i = 0; i < count; i++) pieces.setColorAt(i, new T.Color(i % 3 ? tint : palette[i % 5]))
  return (p: number, magic: boolean) => {
    pieces.visible = p > 0 && p < 1
    if (!pieces.visible) return
    const t = Math.min(1, p < 0.58 ? p / 0.58 : (1 - p) / 0.42)
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        r = 0.26 + (0.49 * ((i * 29) % 37)) / 37
      const d = magic ? sin(Math.PI * t) * 0.33 : r * t
      matrix.position.set(
        cos(a) * d,
        magic ? 0.08 + 0.87 * t : Math.max(0.04, 0.39 + (sin(a) * r + 0.37) * t - 0.49 * t * t),
        sin(3 * a) * d * 0.43,
      )
      matrix.rotation.set(a + 7 * t, 3 * a - t * 4, 6 * t)
      const s = (0.028 + (i % 5) * 0.006) * (magic ? 0.72 : 1) * Math.min(1, t * 8)
      matrix.scale.set(s, s * 1.26, s * 0.8)
      matrix.updateMatrix()
      pieces.setMatrixAt(i, matrix.matrix)
    }
    pieces.instanceMatrix.needsUpdate = true
  }
}
function props(parent: T.Group) {
  const heart = group(parent)
  for (const s of [-1, 1])
    ball(heart, '#ff376f', s * 0.043, 0, 0, 0.055, 0.088, 0.042).rotation.z = -s * 0.78
  bake(heart)
  const cookie = group(parent)
  disk(cookie, '#f7b359', 0, 0, 0, 0.093, 0.033).rotation.x = Math.PI / 2
  for (let i = 0; i < 7; i++)
    ball(cookie, '#6b3829', cos(i * 2.4) * i * 0.012, sin(i * 2.4) * i * 0.012, 0.018, 0.013)
  bake(cookie)
  const basket = group(parent)
  ball(basket, '#f67822', 0, 0, 0, 0.115)
  for (const angle of [0, 1.57]) {
    const line = new T.Mesh(
      new T.TorusGeometry(0.113, 0.005, 6, 24),
      new T.MeshLambertMaterial({ color: '#542d41' }),
    )
    line.rotation.set(angle, 1.57 - angle, 0)
    basket.add(line)
  }
  bake(basket)
  const ice = new T.Mesh(
    new T.DodecahedronGeometry(0.48),
    new T.MeshPhongMaterial({
      color: '#86eaff',
      transparent: true,
      opacity: 0.39,
      flatShading: true,
      depthWrite: false,
    }),
  )
  parent.add(ice)
  const music = Array.from({ length: 4 }, (_, i) => note(parent, palette[i], 0, 0, 0, 1))
  const rain = group(parent)
  for (const i of [-1, 0, 1]) ball(rain, '#a2b7ef', i * 0.129, 0.99, 0, 0.15, i ? 0.081 : 0.13, 0.115)
  bake(rain)
  const drops = Array.from({ length: 12 }, () => ball(parent, '#2eb8ff', 0, 0, 0, 0.014, 0.036, 0.014))
  const sparks = Array.from({ length: 6 }, (_, i) => {
    const star = group(parent)
    for (const r of [0, Math.PI / 2])
      ball(star, palette[i % 5], 0, 0, 0, 0.017, 0.061, 0.025).rotation.z = r
    return bake(star)
  })
  const zzz = Array.from({ length: 3 }, () => {
    const z = group(parent)
    for (const j of [-1, 1]) box(z, '#533ec2', 0, j * 0.038, 0, 0.089, 0.018, 0.021)
    box(z, '#533ec2', 0, 0, 0, 0.018, 0.113, 0.021).rotation.z = -0.79
    return bake(z)
  })
  const balls = palette.slice(0, 3).map((colour) => ball(parent, colour, 0, 0, 0, 0.062))
  const rainbow = group(parent)
  for (const [i, color] of [
    '#ff3168',
    '#ff8133',
    '#ffe345',
    '#60eb8d',
    '#3cbfff',
    '#9158ff',
  ].entries()) {
    const arc = new T.Mesh(
      new T.TorusGeometry(0.59 - i * 0.048, 0.026, 8, 32, Math.PI),
      new T.MeshLambertMaterial({ color }),
    )
    rainbow.add(arc)
  }
  bake(rainbow)
  const all = [
    rainbow,
    ...balls,
    heart,
    cookie,
    basket,
    ice,
    ...music,
    rain,
    ...drops,
    ...sparks,
    ...zzz,
  ]
  // Some primitives store their dimensions in the scale of the mesh.
  // Always apply the animation relative to their original proportions.
  const sizeAtRest = new Map<T.Object3D, T.Vector3>(all.map((n) => [n, n.scale.clone()]))
  function show(n: T.Object3D, x: number, y: number, z: number, size: number) {
    n.visible = size > 0.004
    n.position.set(x, y, z)
    n.scale.copy(sizeAtRest.get(n)!).multiplyScalar(size)
  }
  return (cmd: string, p: number, e: number) => {
    for (const part of all) part.visible = false
    if (cmd === 'rainbow') show(rainbow, 0, 0.37, -0.19, e)
    if (cmd === 'juggle')
      balls.forEach((n, i) => {
        const f = (p * 2 + i / 3) % 1
        show(n, -0.31 * cos(f * tau), 0.26 + 0.68 * arc((f * 2) % 1), 0.29 + 0.06 * sin(f * tau), e)
      })
    if (cmd === 'rocket')
      balls.forEach((n, i) => {
        const f = (p * 7 + i / 3) % 1
        show(n, 0.038 * sin(f * tau), 0.51 * e * (1 - f), 0.04, 1.4 * e * (1 - f))
      })
    if (cmd === 'kiss') show(heart, 0.12 * e, 0.45 + 0.52 * p, 0.36, e * (0.6 + p))
    if (cmd === 'eat')
      show(cookie, 0.024, 0.34 + abs(sin(3 * Math.PI * p)) * 0.048, 0.253, e * (1 - 0.87 * p))
    if (cmd === 'bounce ball') show(basket, 0.344, 0.116 + arc((p * 4) % 1) * 0.31, 0.09, e)
    if (cmd === 'freeze') show(ice, 0, 0.418, 0, e)
    if (cmd === 'sing')
      music.forEach((n, i) => {
        const f = (p * 1.7 + i * 0.25) % 1
        show(n, (i % 2 ? 1 : -1) * (0.21 + 0.23 * f), 0.43 + f * 0.58, 0.17, e * sin(f * Math.PI) * 0.31)
      })
    if (cmd === 'sleep')
      zzz.forEach((n, i) => {
        const f = (p * 1.12 + i / 3) % 1
        show(n, 0.16 + 0.19 * f, 0.5 + 0.45 * f, 0, e * sin(f * Math.PI) * (1 + f))
      })
    if (cmd === 'rain') show(rain, 0, 0, 0, e)
    if (['rain', 'cry', 'swim', 'sneeze'].includes(cmd))
      drops.forEach((n, i) => {
        const f = (p * 3 + i * 0.397) % 1,
          s = i % 2 ? 1 : -1
        if (cmd === 'cry') show(n, s * (0.089 + f * 0.07), 0.46 - 0.4 * f, 0.241, e * sin(Math.PI * f))
        if (cmd === 'rain') show(n, 0.34 * sin(i * 4.17), 0.95 - f * 0.88, 0.14 * cos(i), e)
        if (cmd === 'swim') show(n, s * (0.18 + 0.18 * f), 0.1 + arc(f) * 0.18, 0.22, e)
        if (cmd === 'sneeze')
          show(
            n,
            s * f * 0.27,
            0.36 + (0.2 + sin(i) * 0.2) * f,
            0.23 + f * 0.23,
            p > 0.44 && p < 0.78 ? sin(Math.PI * f) : 0,
          )
      })
    if (['cheer', 'dizzy', 'dance', 'roar', 'clap', 'stomp'].includes(cmd))
      sparks.forEach((n, i) => {
        const a = (i * tau) / 6 + p * tau
        const low = cmd === 'stomp',
          ring = cmd === 'dizzy'
        show(
          n,
          cos(a) * (ring ? 0.31 : 0.42),
          low ? 0.09 + 0.09 * sin(a) : ring ? 0.87 + sin(a * 2) * 0.04 : 0.48 + sin(a) * 0.44,
          ring ? sin(a) * 0.25 : 0.12,
          e * (0.8 + 0.36 * sin(4 * a)),
        )
        n.rotation.z = a
      })
  }
}

const grips: Record<string, (target: T.Vector3, p: number, side: number) => number> = {
  decorate: (point, p, side) => (side === 1 ? treeHand(point, p) : 0),
  'wrap presents': wrappingHand,
  boo: blanketHand,
  throw: throwHand,
  give: giftHand,
  subscribe: tabletHand,
}

// Feet, mittens, face and body have separate pivots. The scene's world scale
// never changes, even when the performer turns a somersault or disappears.
export function puppet(parent: T.Group, id: Star | 'simon') {
  const tint = musician(id).color
  const anchor = group(parent),
    pivot = group(anchor),
    hips = group(pivot, 0, -0.4)
  const rig = dayFigure(id)
  hips.add(rig.root)
  rig.root.position.y = 0.065
  const limbs = [-1, 1].map((s) => {
    const hand = mitten(hips, tint, s)
    const shoe = group(hips)
    ball(shoe, '#33305b', 0, 0, 0, 0.074, 0.037, 0.102)
    ball(shoe, tint, 0, 0.019, 0.004, 0.073, 0.043, 0.1)
    ball(shoe, '#fffaf0', 0, 0.013, 0.055, 0.069, 0.038, 0.065)
    return { s, hand, shoe: bake(shoe), wear: mittenProps(hand, s) }
  })
  const shade = shadow(anchor, 0, 0.011, 0, 0.55, 0.28)
  const scatter = burst(anchor, tint)
  const objects = props(anchor)
  const gesture = new Gesture()
  const play = playthings(anchor, hips, rig.head)
  let rex: ReturnType<typeof rexAdventure> | undefined
  let angel: ReturnType<typeof finale> | undefined
  let bath: ReturnType<typeof bathroom> | undefined
  function pose(clock: number, cmd = '', p = 0, talking = false, look = 0) {
    // End the tissue gag with the full standalone hand-washing routine.
    if (cmd === 'pick nose') {
      const seconds = p * (washStart + washDuration)
      if (seconds >= washStart) {
        cmd = 'wash hands'
        p = (seconds - washStart) / washDuration
      } else p = seconds / washStart
    }
    const a = p * tau,
      e = smooth(p, 0, 0.14) * (1 - smooth(p, 0.81, 1))
    const b = sin(clock * 3.4 + anchor.position.x)
    const face: Walker = { talking, kiss: 0, eyesClosed: (clock + anchor.position.x + 4) % 3.76 < 0.105 }
    if (bath) bath.root.visible = false
    if (angel) angel.hide()
    if (rex && cmd !== 't-rex') rex.hide()
    let z = 0,
      concealed = false,
      wash = 0,
      scrub = 0,
      wipe = 0
    let x = 0,
      y = 0,
      sx = 1,
      sy = 1 + 0.012 * b,
      rx = 0,
      ry = look,
      rz = 0,
      hx = 0,
      hz = 0,
      hy = 0
    let lean = 0,
      lift = 0,
      spread = 0,
      step = 0,
      stride = 0,
      depth = 0,
      forward = 0,
      roll = 0,
      part = 0
    const strideWave = sin(5 * a)
    switch (cmd) {
      case 'throw': {
        const wind = sin(PI * smooth(p, 0.055, 0.292))
        const toss = sin(PI * smooth(p, 0.225, 0.414))
        const watch = sin(PI * smooth(p, 0.28, 0.763))
        const catchDip = sin(PI * smooth(p, 0.72, 0.875))
        const track = e * (1 - 2 * smooth(p, 0.321, 0.699))
        ry += 0.41 * wind + 0.16 * track
        hy = 0.45 * track
        hx = 0.275 * (wind + catchDip) - 0.68 * watch
        sy += 0.087 * toss - 0.125 * (wind + catchDip)
        x = 0.05 * (wind - catchDip)
        lift = 0.075 * watch
        face.mouth = watch > 0.29 ? 'round' : 'grin'
        break
      }
      case 'give': {
        const reach = smooth(p, 0, 0.145) - smooth(p, 0.215, 0.425)
        const offer = smooth(p, 0.466, 0.686) - smooth(p, 0.79, 0.974)
        ry += 0.8 * reach - look * offer
        hx = 0.264 * reach + 0.123 * sin(PI * offer)
        hz = -0.17 * offer
        lean = 0.211 * offer
        z = 0.091 * offer
        sy -= 0.108 * reach
        face.mood = 'happy'
        face.mouth = p > 0.487 ? 'grin' : 'smile'
        break
      }
      case 'subscribe': {
        const watching = smooth(p, 0, 0.182) - smooth(p, 0.525, 0.653)
        const cheer = smooth(p, 0.576, 0.678) - smooth(p, 0.833, 0.975)
        x = 0.138 * e
        hy = -0.44 * watching
        ry -= 0.255 * watching
        hx = 0.35 * watching
        hz = 0.115 * cheer
        y = 0.067 * sin(PI * smooth(p, 0.58, 0.731))
        sy -= 0.076 * sin(PI * smooth(p, 0.435, 0.568))
        face.mouth = cheer > 0.2 ? 'grin' : 'round'
        break
      }
      case 'star': {
        const aboard = smooth(p, 0.14, 0.28) - smooth(p, 0.84, 0.965)
        const jump = sin(PI * aboard)
        const size = flight(waveOffset, p)
        const bank = starTilt(p) * aboard
        sx = sy = size
        x = waveOffset.x * aboard - 0.4 * size * sin(bank)
        z = waveOffset.z * aboard
        y = (waveOffset.y + 0.1 * size) * aboard + 0.227 * jump
        sy -= 0.12 * sin(PI * smooth(p, 0.047, 0.153))
        rz = bank
        hy = -0.46 * (e - aboard)
        hx = 0.31 * (e - aboard) - 0.24 * aboard
        lift = 0.22 * aboard + 0.153 * jump
        spread = 0.081 * aboard
        roll = 0.4 * sin(4 * a) * aboard
        face.mouth = 'grin'
        break
      }
      case 'butt': {
        const turn = turnBack(p)
        const sway = wiggle(p)
        const hop = sin(PI * turn)
        const peek = smooth(p, 0.17, 0.32) - smooth(p, 0.72, 0.86)
        const bend = smooth(p, 0.225, 0.32) - smooth(p, 0.71, 0.79)
        const prep = sin(PI * smooth(p, 0, 0.105))
        y = 0.152 * hop
        sy -= 0.16 * prep + 0.04 * bend
        ry = look * (1 - turn) + 2.51 * turn + 0.17 * sway
        lean = 0.49 * bend
        depth = 0.105 * bend
        hy = -2.025 * peek - 0.13 * sway
        hz = 0.13 * peek - 0.08 * sway
        hx = -0.31 * bend
        lift = 0.163 * hop + 0.068 * bend
        spread = 0.063 * turn
        roll = 0.32 * sway
        step = hop
        stride = 0.066
        face.mouth = hop > 0.63 ? 'round' : 'grin'
        face.eyesClosed = prep > 0.5 || (p > 0.88 && p < 0.94)
        break
      }
      case 'tongue': {
        const beat = tongueBeat(p)
        const cheek = smooth(p, 0.075, 0.18) - smooth(p, 0.79, 0.89)
        const tease = sin(((p - 0.166) * PI) / 0.16) * cheek
        const giggle = sin(9 * a) * (smooth(p, 0.79, 0.84) - smooth(p, 0.93, 1))
        x = 0.055 * tease
        z = 0.054 * cheek + 0.103 * beat
        sy += 0.067 * beat - 0.061 * cheek + 0.055 * giggle
        ry = look * (1 - cheek)
        hx = -0.132 * beat
        hz = -0.24 * tease + 0.04 * giggle
        hy = 0.083 * tease
        lift = 0.249 * cheek + 0.044 * beat
        spread = 0.056 * cheek
        depth = 0.059 * cheek
        roll = 0.37 * tease
        face.eyesClosed = (p > 0.547 && p < 0.748) || giggle > 0.22
        face.mouth = 'grin'
        break
      }
      case 'punch': {
        const wind = smooth(p, 0.06, 0.36) - smooth(p, 0.39, 0.46)
        const hit = bigPunch(p)
        const recoil = sin(PI * smooth(p, 0.56, 0.81))
        x = -0.075 * wind + 0.063 * hit - 0.035 * recoil
        sy += -0.151 * wind + 0.039 * hit - 0.084 * recoil
        rz = 0.16 * wind - 0.108 * hit
        y = 0.071 * abs(sin(rz))
        ry = look * (1 - e) + 0.28 * wind - 0.091 * hit
        hy = 0.35 * e - 0.22 * wind
        lift = 0.105 * e
        spread = 0.083 * hit
        step = hit
        stride = 0.051
        if (wind > 0.33) face.mood = 'angry'
        face.eyesClosed = recoil > 0.83
        face.mouth = p < 0.42 ? 'line' : p < 0.68 ? 'round' : 'grin'
        break
      }
      case 'headbutt': {
        const crouch = smooth(p, 0.19, 0.374) - smooth(p, 0.385, 0.455)
        const bump = smooth(p, 0.382, 0.46) - smooth(p, 0.465, 0.59)
        const follow = sin(PI * clamp((p - 0.46) / 0.33, 0, 1))
        const landing = sin(PI * smooth(p, 0.49, 0.61))
        x = -0.076 * crouch + 0.093 * bump
        y = 0.041 * bump + 0.012 * crouch
        z = 0.046 * bump
        sy -= 0.184 * crouch + 0.102 * landing
        rz = 0.167 * crouch - 0.33 * bump
        ry = look * (1 - e) + 0.52 * e
        hy = 0.42 * e
        hx = -0.43 * crouch + 0.31 * bump - 0.72 * follow + 0.39 * smooth(p, 0.67, 0.795) * e
        lift = 0.105 * e + 0.108 * follow
        spread = 0.115 * e
        depth = -0.076 * bump
        face.eyesClosed = bump > 0.83
        face.mouth = p > 0.73 ? 'grin' : crouch > 0.35 ? 'line' : 'round'
        break
      }
      case 'fight': {
        const twist = punch(p, 1) - punch(p, -1)
        const crouch = smooth(p, 0.43, 0.53) - smooth(p, 0.56, 0.66)
        const hop = arc(clamp((p - 0.75) / 0.16, 0, 1))
        const bob = e * (1 - victory(p)) * sin(a * 5)
        x = 0.043 * bob - 0.083 * crouch
        y = 0.155 * hop
        sy += 0.043 * bob - 0.29 * crouch + 0.09 * uppercut(p)
        sx += 0.106 * crouch
        ry -= 0.29 * twist
        hy = 0.16 * twist
        rz = 0.12 * crouch - 0.06 * twist
        hx = 0.19 * crouch - 0.15 * uppercut(p)
        step = bob
        stride = 0.052
        face.eyesClosed = crouch > 0.88
        if (p > 0.1 && p < 0.69) face.mood = 'angry'
        face.mouth = p > 0.72 ? 'grin' : abs(twist) + uppercut(p) > 0.45 ? 'round' : 'line'
        break
      }
      case 'pick nose': {
        const glance = sin(tau * smooth(p, 0, 0.27))
        const surprise = smooth(p, 0.51, 0.565) - smooth(p, 0.61, 0.7)
        hy = 0.63 * glance + 0.31 * surprise
        hz = -0.11 * glance - 0.16 * surprise
        hx = 0.095 * e
        sy += 0.105 * surprise
        lift = 0.09 * surprise
        face.eyesClosed = p > 0.7 && p < 0.86
        if (surprise > 0.25) face.mood = 'scared'
        face.mouth = p > 0.86 ? 'smile' : p > 0.51 ? 'round' : 'line'
        break
      }
      case 'boo': {
        const leap = arc(clamp((p - 0.082) / 0.17, 0, 1))
        const startle = smooth(p, 0.047, 0.1) - smooth(p, 0.85, 0.94)
        const crouch = smooth(p, 0.224, 0.283) - smooth(p, 0.819, 0.94)
        const hiding = crouch * (1 - peek(p))
        const jumpy = sin(111 * p) * hiding
        sy +=
          leap * 0.132 - 0.221 * hiding - 0.106 * crouch - 0.151 * sin(Math.PI * smooth(p, 0.031, 0.082))
        sx -= 0.053 * hiding
        y = 0.439 * leap
        x = 0.015 * jumpy
        hz = 0.053 * jumpy + 0.105 * peek(p) * crouch
        hx = -0.13 * leap + 0.29 * hiding
        lift = 0.409 * leap + 0.245 * hiding
        spread = 0.097 * leap - 0.111 * hiding
        depth = 0.208 * hiding
        face.eyesClosed = p > 0.249 && p < 0.476
        if (startle > 0.12) face.mood = 'scared'
        face.mouth = startle > 0.3 ? 'round' : p > 0.84 ? 'grin' : 'smile'
        break
      }
      case 'angry': {
        const stomp = sin(3 * a)
        const pound = abs(stomp)
        if (e > 0.12) face.mood = 'angry'
        face.eyesClosed = false
        face.mouth = e > 0.12 ? 'frown' : 'smile'
        step = e * stomp
        stride = 0.131
        sy -= e * (0.14 - 0.105 * pound)
        sx += e * 0.07
        hx = 0.087 * e
        hz = -0.107 * step
        x = 0.011 * e * sin(15 * a)
        lift = e * 0.104 * (1 - pound)
        spread = e * (0.031 + 0.052 * pound)
        depth = 0.103 * e
        roll = step * 0.53
        break
      }
      case 'sad': {
        wipe = smooth(p, 0.528, 0.635) - smooth(p, 0.723, 0.811)
        if (e > 0.18) face.mood = 'sad'
        face.mouth = e > 0.18 ? 'frown' : 'smile'
        face.eyesClosed = wipe > 0.74
        sy -= e * 0.098
        hx = 0.179 * e + 0.05 * sin(4 * a) * e
        hz = -0.158 * e + 0.211 * wipe
        lift = -0.084 * e + 0.162 * wipe
        spread = -0.056 * e
        depth = 0.09 * e
        roll = 1.16 * wipe
        break
      }
      case 'happy': {
        const bounce = happyBounce(p)
        if (e > 0.12) face.mood = 'happy'
        face.mouth = 'grin'
        face.eyesClosed = bounce > 0.84
        hx = -0.097 * e
        hz = 0.178 * e * sin(2 * a)
        y = 0.147 * e * bounce
        sy += e * (0.198 * bounce - 0.151)
        rz = -0.123 * e * sin(2 * a)
        lift = e * (0.094 + 0.291 * bounce)
        spread = 0.107 * e
        step = e * sin(2 * a)
        stride = 0.047
        break
      }
      case 'scared': {
        const shiver = e * sin(19 * a)
        if (e > 0.12) face.mood = 'scared'
        face.eyesClosed = false
        face.mouth = e > 0.12 ? 'round' : 'smile'
        hy = e * (0.59 * sin(2 * a) + 0.038 * shiver)
        hz = 0.056 * shiver
        hx = -0.105 * e
        x = 0.018 * shiver
        sy += e * (-0.132 + 0.037 * cos(3 * a))
        lift = 0.102 * e + 0.014 * shiver
        spread = -0.126 * e
        depth = 0.149 * e
        roll = 0.104 * shiver
        break
      }
      case 'decorate': {
        const enter = smooth(p, 0, 0.13) - smooth(p, 0.9, 1)
        const reach = smooth(p, 0.652, 0.736) - smooth(p, 0.766, 0.83)
        const proud = smooth(p, 0.78, 0.83) - smooth(p, 0.903, 1)
        x = -0.202 * enter + 0.033 * reach
        y = 0.241 * reach + 0.068 * proud * abs(sin(7 * a))
        step = sin(8 * a) * (1 - e) * enter
        stride = 0.071
        hy = 0.54 * enter - 0.53 * proud
        hx = enter * (0.26 - 0.58 * smooth(p, 0.24, 0.72)) + 0.31 * proud
        sy += 0.087 * reach
        spread = 0.036 * enter + 0.071 * proud
        depth = 0.186 * enter * (1 - proud)
        lift = 0.301 * proud + 0.157 * reach
        face.mouth = proud > 0.16 ? 'grin' : reach > 0.05 ? 'round' : 'smile'
        break
      }
      case 'wrap presents': {
        const t = p / 0.435
        const u = t % 1
        const work = t < 2 ? smooth(u, 0, 0.15) - smooth(u, 0.69, 0.877) : 0
        const proud = smooth(p, 0.811, 0.87) - smooth(p, 0.936, 1)
        hx = 0.48 * work
        sy -= 0.114 * work
        hz = 0.12 * work * sin(u * tau * 2)
        hy = (t < 1 ? -1 : 1) * 0.39 * (e - work) * (1 - proud)
        lift = 0.314 * proud
        spread = 0.108 * proud
        y = 0.084 * proud
        face.mouth = work > 0.5 ? 'round' : 'grin'
        break
      }
      case 'die': {
        angel ??= finale(anchor, hips, rig.head)
        const pose = angel.play(p)
        sx = sy = pose.size
        x = pose.x
        y = pose.y
        z = pose.z
        rz = pose.tilt
        lift = 0.115 * pose.flying
        spread = 0.105 * pose.flying
        face.eyesClosed = pose.crossed
        face.mouth = pose.crossed ? 'line' : pose.flying > 0.2 ? 'grin' : 'smile'
        hx = -pose.flying * 0.19
        break
      }
      case 'speak': {
        const hello = smooth(p, 0.135, 0.22) - smooth(p, 0.35, 0.4)
        const chat = smooth(p, 0.455, 0.52) - smooth(p, 0.77, 0.84)
        const emphasis = hello + chat
        hz = 0.12 * hello - 0.12 * chat
        hx = -0.13 * emphasis + 0.059 * sin(5 * a) * emphasis
        sy += 0.061 * emphasis
        face.mouth = chat && p > 0.63 ? 'round' : emphasis > 0.12 ? 'grin' : 'smile'
        lift = 0.115 * emphasis
        roll = 0.92 * (hello - chat)
        spread = 0.127 * emphasis
        break
      }
      case 'look':
      case 'look up':
      case 'look down':
      case 'look right':
      case 'look left':
      case 'look behind': {
        const turn =
          cmd === 'look'
            ? smooth(p, 0.15, 0.31) - 2 * smooth(p, 0.43, 0.6) + smooth(p, 0.7, 0.83)
            : cmd === 'look left'
              ? -1
              : cmd === 'look right' || cmd === 'look behind'
                ? 1
                : 0
        ry += turn * e * (cmd === 'look behind' ? 2.13 : 0.32)
        hy = turn * e * 0.69
        hx = (cmd === 'look up' ? -0.65 : cmd === 'look down' ? 0.78 : -0.06) * e
        hz = -0.11 * turn * e
        if (cmd === 'look behind') {
          step = sin(3 * a) * e
          stride = 0.046
        }
        face.eyesClosed = false
        face.mouth = 'round'
        break
      }
      case 'poo':
      case 'wee':
      case 'wash hands': {
        bath ??= bathroom(anchor)
        const visit = bath.play(cmd, p)
        x = visit.x
        y = visit.y
        z = visit.z
        sx = sy = visit.size
        step = visit.step
        stride = 0.085
        ry = visit.turn + look * (1 - e)
        rz = step * (cmd === 'poo' ? 0.14 : 0.07)
        concealed = visit.hidden
        wash = visit.wash
        scrub = visit.scrub
        hx = 0.19 * wash
        lift = visit.clean * 0.32
        spread = visit.clean * 0.14
        face.mouth = visit.clean > 0 ? 'grin' : step ? 'round' : 'smile'
        break
      }
      case 'brush teeth':
        face.mouth = 'grin'
        hx = 0.025 * e
        break
      case 'fart':
      case 'burp': {
        const fart = cmd === 'fart'
        const f = arc(clamp((p - 0.21) / 0.35, 0, 1))
        y = f * (fart ? 0.174 : 0.034)
        ry += fart ? 0.64 * e : 0.31 * e
        hx = (fart ? 0.21 : -0.39) * f
        sy -= 0.13 * e * abs(sin(4 * a)) * (1 - smooth(p, 0.52, 0.68))
        lift = 0.16 * f
        if (p > 0.57) hx = 0.39 * sin(Math.PI * smooth(p, 0.57, 0.94))
        face.mouth = f > 0 ? 'round' : 'smile'
        break
      }
      case 'cat':
        hz = 0.28 * sin(a * 2) * e
        depth = 0.164 * e
        spread = -0.077 * e
        lift = 0.076 * e
        roll = 0.44 * e * sin(3 * a)
        face.eyesClosed = cos(a * 2) < 0
        break
      case 'dog':
        ry += 0.47 * sin(4 * a) * e
        hz = 0.21 * e * sin(a)
        sy -= 0.14 * e
        y = 0.081 * abs(sin(3 * a)) * e
        depth = 0.12 * e
        spread = -0.081 * e
        break
      case 'bunny':
        y = arc((p * 3) % 1) * 0.34 * e
        x = 0.166 * e * sin(a)
        sy -= 0.23 * e * (1 - y / 0.34)
        lift = 0.074 * e
        depth = 0.137 * e
        spread = -0.086 * e
        break
      case 'elephant':
        step = sin(a * 2) * e
        stride = 0.133
        hx = 0.11 * e * cos(a * 2)
        hz = step * 0.143
        spread = 0.063 * e
        break
      case 'chicken':
        step = sin(a * 3) * e
        stride = 0.066
        lift = e * (0.095 + sin(6 * a) * 0.086)
        spread = 0.127 * e
        hx = 0.36 * e * abs(sin(3 * a))
        ry += 0.49 * sin(a) * e
        break
      case 'monkey':
        x = 0.144 * e * sin(a * 2)
        rz = 0.18 * sin(a * 2) * e
        y = 0.119 * e * abs(sin(2 * a))
        roll = 1.14 * e * cos(a * 4)
        lift = 0.22 * e
        spread = 0.105 * e
        break
      case 'ice cream':
      case 'pizza':
      case 'drink':
        depth = e * 0.191
        spread = -0.096 * e
        lift = e * 0.029
        hx = cmd === 'drink' ? -0.087 * e : 0.12 * e * sin(a * 3)
        face.talking = cmd === 'pizza'
        face.mouth = 'round'
        break
      case 'birthday':
        depth = e * 0.19
        lift = -e * 0.069
        face.mouth = p > 0.65 ? 'grin' : 'round'
        hx = e * 0.21 * sin(Math.PI * smooth(p, 0.45, 0.67))
        break
      case 'bubbles': {
        const puff = blowing(p)
        face.mouth = puff > 0.1 ? 'round' : 'smile'
        sx += 0.036 * puff
        hx = -0.093 * puff - 0.32 * e * smooth(p, 0.7, 0.91)
        hy = 0.29 * e * smooth(p, 0.7, 0.91)
        break
      }
      case 'balloon': {
        const press = airPump(p)
        const follow = smooth(p, 0.625, 0.718) * e
        hy = 0.42 * e * (1 - follow) + follow * 0.56 * cos((p - 0.67) * 19)
        hx = 0.24 * e - 0.16 * press - follow * 0.74
        face.mouth = follow > 0.1 ? 'round' : press > 0.55 ? 'line' : 'grin'
        sy -= press * 0.135
        rz = -press * 0.085
        lift = 0.18 * follow
        spread = 0.084 * follow
        break
      }
      case 'peekaboo': {
        const hide =
          smooth(p, 0, 0.12) - smooth(p, 0.27, 0.34) + smooth(p, 0.45, 0.54) - smooth(p, 0.69, 0.76)
        lift = 0.271 * hide + 0.144 * (e - hide)
        depth = 0.157 * hide
        spread = -0.106 * hide + 0.128 * (e - hide)
        sy -= 0.182 * hide
        face.eyesClosed = hide > 0.83
        face.mouth = 'grin'
        y = 0.111 * e * (1 - hide) * abs(sin(2 * a))
        break
      }
      case 'football':
        step = sin(Math.PI * smooth(p, 0.15, 0.42))
        stride = 0.153
        rz = 0.17 * step
        hx = 0.17 * e * cos(2 * a)
        hy = 0.42 * e * sin(Math.PI * p)
        spread = 0.071 * e
        break
      case 'superhero':
        y = e * (0.239 - 0.108 * cos(a))
        x = -0.193 * sin(a) * e
        rz = -0.37 * e
        ry += 0.31 * e
        lift = 0.216 * e
        roll = 1.93 * e
        spread = 0.114 * e
        face.mouth = 'grin'
        break
      case 'train':
      case 'car':
        x = 0.154 * sin(a) * e
        ry += e * (0.49 * cos(a) + (cmd === 'car' ? 0.41 : 0.022))
        depth = e * 0.107
        lift = e * 0.049
        spread = -0.063 * e
        hz = sin(4 * a) * 0.078 * e
        face.mouth = cmd === 'train' ? 'round' : 'grin'
        break
      case 'teddy':
        lift = e * 0.017
        depth = e * 0.204
        spread = -0.105 * e
        hz = 0.27 * e * sin(a * 2)
        rz = 0.128 * e * sin(a * 2)
        face.eyesClosed = p > 0.21 && p < 0.78
        face.mouth = 'smile'
        break
      case 'energetic': {
        const t = p * energeticDuration
        const race = racePose(t)
        x = race.x
        y = race.y
        z = race.z
        rz = race.tilt
        ry = look * (1 - e) + race.angle
        lean = 0.26 * race.pace
        step = race.step
        stride = 0.134
        sy -= 0.105 * sin(PI * smooth(t, 0, 0.46))
        lift = 0.047 * race.pace + 0.118 * abs(race.wobble) + 0.035 * race.down
        spread = 0.116 * abs(race.wobble) - 0.076 * race.down
        roll = 0.64 * race.wobble
        hz = 0.23 * race.wobble - 0.078 * race.step
        hx = -0.17 * race.pace
        face.mouth = t > 4.04 && t < 7.22 ? 'round' : 'grin'
        break
      }
      case 'love': {
        const t = p * loveDuration
        const beat = heartbeat(t)
        const hug = smooth(t, 4.991, 5.329) - smooth(t, 5.84, 6.3)
        x = -0.115 * e - 0.069 * beat
        ry = look * (1 - e) + 0.785 * e
        hy = -0.535 * e + 0.22 * beat
        hz = 0.162 * e - 0.246 * beat
        hx = 0.224 * e - 0.474 * beat
        y = 0.058 * beat * beat
        sy += 0.076 * beat - 0.08 * hug
        rz = 0.146 * beat
        spread = -0.061 * e + 0.127 * beat - 0.065 * hug
        depth = 0.095 * e - 0.143 * beat
        lift = 0.126 * beat - 0.03 * hug
        face.mood = 'happy'
        face.eyesClosed = false
        face.mouth = beat > 0.39 ? 'round' : 'grin'
        break
      }
      case 'run':
      case 'walk':
      case 'skip': {
        const run = cmd === 'run',
          skip = cmd === 'skip'
        const w = run ? strideWave : sin(3 * a)
        step = e * w
        stride = run ? 0.175 : 0.118
        y = abs(step) * (skip ? 0.16 : run ? 0.061 : 0.022)
        x = sin(a) * e * (run ? 0.23 : 0.16)
        rx = (run ? 0.26 : 0.06) * e
        ry += 0.61 * e * cos(a)
        hz = w * 0.09 * e
        lift = skip ? 0.16 * e : 0.035 * e
        break
      }
      case 'jump':
      case 'jump once': {
        // Each hop has its own crouch, ballistic flight and landing. The
        // final jump gets the longest wind-up and the biggest reaction.
        const single = cmd === 'jump once'
        const t = p * (single ? 1.32 : 3.96)
        const [takeoff, land, height] = single
          ? [0.29, 1.01, 0.44]
          : t < 1.16
            ? [0.34, 0.93, 0.19]
            : t < 2.35
              ? [1.42, 2.11, 0.326]
              : [2.61, 3.52, 0.505]
        const flight = arc(clamp((t - takeoff) / (land - takeoff), 0, 1))
        const crouch = sin(Math.PI * clamp(1 + (t - takeoff) / 0.26, 0, 1))
        const impact = sin(Math.PI * clamp((t - land) / 0.23, 0, 1))
        const squash = (crouch + impact) * (0.113 + height * 0.21)
        y = flight * height
        sx = 1 + 0.79 * squash
        sy = 1 - squash + 0.06 * flight
        lift = flight * (height * 0.52 + 0.065)
        spread = flight * 0.096
        face.mouth = height > 0.4 && flight > 0.35 ? 'grin' : flight > 0 ? 'round' : 'smile'
        face.eyesClosed = crouch > 0.7 || impact > 0.7
        break
      }
      case 'bounce':
      case 'flip':
      case 'roll': {
        const t = clamp((p - 0.14) / 0.69, 0, 1)
        const flight = cmd === 'bounce' ? arc((t * 3) % 1) * (1 - 0.58 * t) : arc(t)
        const squash =
          0.26 * (sin(Math.PI * clamp(p / 0.16, 0, 1)) + sin(Math.PI * clamp((p - 0.82) / 0.18, 0, 1)))
        y = flight * (cmd === 'roll' ? 0.16 : cmd === 'bounce' ? 0.34 : 0.47)
        sy = 1 - squash + 0.055 * flight
        sx = 1 + squash * 0.65
        lift = flight * 0.24
        spread = flight * 0.07
        if (cmd === 'flip') rx = -tau * smooth(t)
        if (cmd === 'roll') {
          rz = tau * smooth(t)
          x = -0.2 * sin(a) * e
        }
        face.mouth = flight > 0.2 ? 'round' : 'grin'
        break
      }
      case 'slide':
        x = sin(a) * 0.31 * e
        rz = -0.31 * x
        spread = 0.077 * e
        ry = -0.4 * e
        break
      case 'spin':
        ry += 2 * tau * smooth(p)
        spread = 0.136 * e
        lift = 0.065 * e
        break
      case 'duck':
        sy = 1 - 0.53 * e
        sx = 1 + 0.23 * e
        hx = 0.3 * e
        face.eyesClosed = true
        break
      case 'stretch':
        sy = 1 + 0.34 * e
        sx = 1 - 0.2 * e
        lift = 0.51 * e
        spread = 0.096 * e
        break
      case 'bow':
        hx = 0.79 * e
        rx = 0.45 * e
        forward = 0.08 * e
        face.eyesClosed = true
        break
      case 'wave':
      case 'clap':
      case 'dance':
      case 'cheer':
        gesture.pose(cmd, p, e)
        ;({ x, y, rz, hz, lift, spread, depth, step, stride } = gesture)
        ry += gesture.ry
        if (cmd !== 'clap') face.mouth = 'grin'
        break
      case 'sing':
        face.talking = true
        hx = -0.17 * e
        hz = sin(a * 2) * e * 0.24
        spread = 0.077 * e
        lift = 0.04 * e
        sy += 0.063 * e * abs(strideWave)
        break
      case 'shake':
        rz = 0.21 * strideWave * e
        hz = -1.7 * rz
        spread = 0.065 * e
        break
      case 'robot':
        roll = Math.round(sin(a * 3)) * e
        ry += 0.49 * roll
        lift = 0.097 * e
        spread = 0.09 * e
        hz = -0.27 * roll
        face.mouth = 'line'
        break
      case 'laugh':
        face.eyesClosed = true
        face.mouth = 'grin'
        hx = -0.27 * e
        sy -= 0.13 * abs(sin(a * 6)) * e
        depth = 0.13 * e
        spread = -0.095 * e
        break
      case 'cry':
        face.eyesClosed = true
        face.mouth = 'round'
        hx = 0.12 * e
        lift = 0.18 * e
        spread = -0.061 * e
        depth = 0.136 * e
        sy -= 0.074 * e * abs(sin(3 * a))
        break
      case 'sleep':
        face.eyesClosed = true
        hz = 0.56 * e
        hx = 0.19 * e
        sy -= 0.27 * e
        lift = -0.13 * e
        break
      case 'sneeze':
        hx = e * (p < 0.43 ? -0.44 * abs(sin(2.95 * a)) : 0.55) * (1 - smooth(p, 0.46, 0.85))
        rx = 0.63 * hx
        sy -= 0.39 * Math.max(0, hx)
        face.mouth = 'round'
        face.eyesClosed = p > 0.39 && p < 0.71
        break
      case 'kiss':
        face.kiss = e
        spread = -0.113 * e
        depth = 0.18 * e
        lift = e * (0.11 + 0.057 * cos(a))
        break
      case 'pop': {
        const swell =
          0.25 * smooth(p, 0.04, 0.135) -
          0.19 * smooth(p, 0.135, 0.186) +
          0.38 * smooth(p, 0.2, 0.304) -
          0.265 * smooth(p, 0.304, 0.36) +
          0.51 * smooth(p, 0.37, 0.501)
        const tension = smooth(p, 0.486, 0.584)
        const inflate = 1 - smooth(p, 0.595, 0.625)
        const returnSize = smooth(p, 0.828, 0.89)
        const spring = sin(Math.PI * smooth(p, 0.88, 0.995))
        sx = inflate * (1 + swell) + returnSize + spring * 0.1
        sy = inflate * (1 + 0.69 * swell) + returnSize - spring * 0.14
        hz = inflate * tension * 0.063 * sin(34 * a)
        spread = inflate * swell * 0.108
        lift = inflate * swell * 0.166
        face.mouth = p < 0.83 ? 'round' : 'grin'
        face.eyesClosed = p > 0.511 && p < 0.89
        part = clamp((p - 0.6) / 0.29, 0, 1)
        break
      }
      case 'vanish': {
        part = (p - 0.18) / 0.64
        const size = 1 - 0.5 * e
        sx = sy = size * (1 - smooth(p, 0.17, 0.235) + smooth(p, 0.774, 0.86))
        ry += tau * smooth(p)
        face.mouth = 'round'
        break
      }
      case 'fly':
        lift = 0.195 * e
        spread = 0.143 * e
        y = (0.36 + 0.06 * cos(a * 2)) * e
        rz = -0.18 * e * sin(a)
        roll = e * strideWave
        break
      case 'shrink':
      case 'grow': {
        const change = smooth(p, 0.25, 0.44) - smooth(p, 0.75, 0.975)
        const windup = sin(Math.PI * smooth(p, 0, 0.265))
        const spring = sin(Math.PI * smooth(p, 0.45, 0.61))
        const direction = cmd === 'grow' ? 1 : -1
        sx = 1 + direction * (0.118 * windup + 0.055 * spring) + change * (direction > 0 ? 0.35 : -0.69)
        sy = sx - 0.29 * direction * windup
        lift = 0.129 * change
        spread = 0.082 * change
        face.mouth = change > 0 ? 'round' : 'smile'
        break
      }
      case 'freeze':
        sy = 1
        lift = 0.15 * e
        spread = 0.11 * e
        hz = -0.16 * e
        face.mouth = 'round'
        face.eyesClosed = false
        break
      case 'swim':
        y = 0.08 * e
        rz = 1.09 * e
        ry += 0.55 * e
        step = sin(a * 3) * e
        stride = 0.149
        roll = step
        spread = 0.07 * e
        break
      case 'float':
        y = (0.29 + 0.127 * sin(a * 2)) * e
        rz = 0.21 * e * sin(a)
        face.eyesClosed = true
        lift = -0.12 * e
        spread = 0.061 * e
        break
      case 'stomp':
        step = sin(a * 2) * e
        stride = 0.201
        rz = -0.17 * step
        sy -= 0.12 * abs(cos(a * 2)) * e
        face.mouth = 'line'
        break
      case 'dizzy':
        x = 0.077 * e * sin(3 * a)
        rz = 0.31 * e * cos(3 * a)
        hz = 0.22 * e * sin(a)
        face.eyesClosed = true
        face.mouth = 'round'
        break
      case 'nod':
        hx = 0.44 * sin(2 * a) * e
        break
      case 'stop':
        sy = 1
        hy = 0
        spread = 0.07 * e
        depth = 0.19 * e
        face.mouth = 'line'
        break
      case 'sit':
        sy -= 0.25 * e
        lift = -0.11 * e
        forward = 0.17 * e
        hx = 0.16 * e
        break
      case 'eat':
        face.talking = true
        depth = 0.165 * e
        lift = 0.089 * e
        spread = -0.123 * e
        hx = 0.23 * e * abs(sin(3 * Math.PI * p))
        break
      case 't-rex': {
        rex ??= rexAdventure(anchor, rig.root, rig.head, rig.headwear)
        const t = p * rexDuration
        const { change, watch, inhale, roar } = rex.play(t)
        const spin = sin(PI * change)
        const wave = smooth(t, 5.01, 5.42) - smooth(t, 6.05, 6.53)
        x = -0.166 * change + 0.015 * roar
        y = 0.127 * spin
        ry = look * (1 - change) + change * tau + 0.43 * watch
        hx = 0.37 * watch - 0.52 * inhale - 0.3 * roar
        hy = 0.41 * watch + 0.22 * wave
        hz = 0.147 * watch * (1 - roar) + 0.041 * sin(t * 28) * roar
        lean = 0.16 * roar - 0.095 * inhale
        sy += 0.124 * inhale + 0.031 * sin(t * 24) * roar
        sx += 0.105 * inhale
        lift = 0.143 * spin + 0.132 * roar + 0.082 * wave
        spread = -0.058 * change + 0.119 * spin + 0.066 * roar + 0.053 * wave
        depth = 0.108 * change
        roll = -0.79 * roar + (-0.82 + 0.26 * sin(t * 17)) * wave
        face.eyesClosed = roar > 0.51 || face.eyesClosed
        face.mouth = roar > 0.1 || inhale > 0.2 || wave > 0 ? 'round' : 'grin'
        break
      }
      case 'roar':
        face.mouth = 'round'
        hx = -0.41 * e
        sy += 0.088 * e * sin(a * 5)
        lift = 0.27 * e
        spread = 0.115 * e
        break
      case 'dab':
        hz = -0.56 * e
        hx = 0.32 * e
        face.eyesClosed = true
        break
      case 'rain':
        face.mouth = 'round'
        hx = -0.26 * e
        hy = 0.3 * e * sin(a)
        break
      case 'shrug':
        lift = 0.167 * e
        spread = 0.132 * e
        hz = 0.31 * e
        face.mouth = 'line'
        break
      case 'blink':
        face.eyesClosed = p > 0.23 && p < 0.65
        hx = e * 0.1
        break
      case 'fall': {
        const lean = smooth(p, 0.31, 0.47) * (1 - smooth(p, 0.73, 0.945))
        rz = lean * 1.53 - 0.22 * sin(Math.PI * smooth(p, 0, 0.35)) + 0.116 * sin(4 * a) * (1 - lean) * e
        x = -0.082 * lean
        y = -0.163 * lean
        face.eyesClosed = lean > 0.88
        face.mouth = 'round'
        break
      }
      case 'juggle':
        spread = 0.11 * e
        depth = 0.179 * e
        roll = sin(a * 6) * e * 0.37
        hy = 0.27 * e * cos(a * 2)
        hx = -0.13 * e
        break
      case 'rainbow':
        lift = e * 0.18
        spread = e * 0.12
        hz = e * 0.19
        face.mouth = 'grin'
        break
      case 'rocket':
        y = 0.51 * e
        lift = e * 0.54
        spread = e * 0.065
        x = e * 0.021 * sin(a * 9)
        face.mouth = 'round'
        break
      case 'bounce ball':
        break
    }
    const motion = play(cmd, p, e)
    if (motion) {
      ;({
        x = 0,
        y = 0,
        z = 0,
        sx = 1,
        sy = 1,
        rz = 0,
        hx = 0,
        hy = 0,
        hz = 0,
        step = 0,
        stride = 0,
        forward = 0,
        spread = 0,
        lift = 0,
        roll = 0,
      } = motion)
      ry = look * (1 - e) + (motion.ry ?? 0)
      face.mouth = motion.mouth ?? 'smile'
      face.mood = motion.mood
      face.eyesClosed = motion.eyesClosed ?? face.eyesClosed
    }
    scatter(part, cmd === 'vanish')
    objects(cmd, p, e)
    // Bend at the waist independently of the shoes and shorts.
    rig.root.rotation.x = lean
    rig.animate(clock, 0, true, face)
    rig.head.rotation.set(-0.105 + hx, hy, rig.head.rotation.z + hz + 0.028 * sin(2 * clock) * (1 - e))
    pivot.visible = sx > 0.01 && !concealed
    shade.visible = !concealed
    pivot.scale.set(sx, sy, sx)
    pivot.position.set(x, y + 0.4 * (part > 0 && part < 1 ? Math.max(1, sy) : sy), z)
    pivot.rotation.set(rx, ry, rz)
    shade.position.x = x
    shade.position.z = z
    shade.scale.set((0.55 * sx) / (1 + y), (0.28 * sx) / (1 + y), 1)
    for (const { s, hand, shoe, wear } of limbs) {
      hand.visible = shoe.visible = !motion?.coveredLimbs
      const swing = s * step
      const heel = Math.max(0, s * (motion?.heel ?? 0))
      const tilt = heel * 0.96
      // Pivot about the toe of the supporting shoe while the other sole slides flat.
      shoe.position.set(
        s * (0.071 + (motion?.stance ?? 0)),
        0.037 + Math.max(0, swing) * stride + 0.086 * sin(tilt),
        0.023 + swing * stride + forward + s * (motion?.slide ?? 0) + 0.086 * (1 - cos(tilt)),
      )
      shoe.rotation.x = tilt - swing * 0.43
      hand.position.set(
        s * (0.188 + spread),
        0.236 + lift + 0.012 * b * (1 - e) + 0.139 * roll * s,
        0.057 + depth - swing * stride,
      )
      // Convert the prop contact point into the moving character's local space.
      const target = s < 0 ? motion?.left : motion?.right
      if (target) waveOffset.copy(target)
      const grip = target ? e : (grips[cmd]?.(waveOffset, p, s) ?? 0)
      if (grip > 0) {
        waveOffset
          .sub(pivot.position)
          .applyQuaternion(unturn.copy(pivot.quaternion).invert())
          .divide(pivot.scale)
          .sub(hips.position)
        hand.position.lerp(waveOffset, grip)
      }
      if (wipe && s === 1) {
        hand.position.lerp(waveOffset.set(0.094 + 0.041 * sin(11 * a), 0.438, 0.242), wipe)
      }
      if (cmd === 'look') {
        waveOffset
          .set(s * 0.191, 0.006, 0.271)
          .multiply(rig.head.scale)
          .applyEuler(rig.head.rotation)
        waveOffset.y += 0.491
        hand.position.lerp(waveOffset, e)
      }
      if (cmd === 'wave' && s === 1) wave(hand.position, p, e)
      if (cmd === 'dab')
        hand.position.addScaledVector(waveOffset.set(s > 0 ? 0.15 : 0.28, s > 0 ? 0.41 : 0.28, 0.22), e)
      if (cmd === 'bounce ball' && s === 1)
        hand.position.addScaledVector(waveOffset.set(0.141, 0.01 + arc((p * 4) % 1) * 0.31, 0.035), e)
      if (cmd === 'brush teeth' && s === 1)
        hand.position.lerp(waveOffset.set(0.181 + 0.052 * sin(9 * a), 0.379, 0.236), e)
      if (cmd === 'bubbles' && s === 1) {
        const raised = wandLift(p)
        hand.position.lerp(waveOffset.set(0.235 - 0.14 * raised, 0.166 + 0.121 * raised, 0.272), e)
      }
      if (cmd === 'balloon' && s === 1)
        hand.position.lerp(
          waveOffset.set(0.226, 0.41 - 0.157 * airPump(p), 0.231),
          e * (1 - smooth(p, 0.612, 0.68)),
        )
      if (wash)
        hand.position.lerp(
          waveOffset.set(s * 0.036 + 0.028 * scrub, 0.284 + 0.019 * s * scrub, 0.254 + s * 0.027),
          wash,
        )
      hand.rotation.x = s < 0 ? motion?.leftPalm ?? 0 : motion?.rightPalm ?? 0
      hand.rotation.z = s * (0.54 + lift * 2) + swing
      wear(cmd, p, e)
    }
  }
  const waveOffset = new T.Vector3()
  const unturn = new T.Quaternion()
  return { anchor, pose }
}
