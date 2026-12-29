import * as T from 'three'
import type { Motion } from './story'
import { flourishes } from './flourishes'
import { trail } from './trail'
import { workshop } from './workshop'
import { friends } from './friends'
import { soundStage } from './sound-stage'
import { detectives } from './detectives'
import { parcels } from './parcels'
import { breakfast } from './breakfast'
import { snacks } from './snacks'
import { sweets } from './gummy'
import { underground } from './underground'
import { geology } from './geology'
import { danceSteps } from './dance-steps'
import { playTime } from './play-time'
import { macarena } from './macarena'
import { unicorn } from './unicorn'
import { movieNights } from './movie-night'
import { golfScene } from './golf'
import { railway } from './commuter'
import { engines } from './engines'
import { animalMasks, animals, wings } from './animals'
import { checkup, hats, professions, suits } from './professions'
import { shorts, tongue } from './teasing'
import { raceEffects, spiralEyes } from './energetic'
import { heartSpring, lovestruck } from './love'
import { givePresent, rideStar, tossBall } from './showtime'
import { subscribe } from './tablet'
import { beachBall, punchStars } from './antics'
import { balloon, bubbles } from './air'
import { decorate, wrapPresents } from './festive'
import { blanket, anger, sadness, joy, nerves } from './reactions'
import { group, bake, ball, box, disk, cone, clamp } from '../../arcade/common'

const { sin, cos, PI } = Math
const tau = 2 * PI
const smooth = T.MathUtils.smoothstep
const ink = '#292342',
  cream = '#fff8df',
  pink = '#ff6396',
  gold = '#ffc536',
  red = '#fa3549',
  sky = '#35cbff',
  mint = '#32e3bb',
  tan = '#d98842'
const sides = [-1, 1]
type Animate = (p: number, e: number) => void | Motion
type Build = (root: T.Group) => Animate | void

function hoop(g: T.Group, colour: string, x: number, y: number, z: number, r: number, width: number) {
  const mesh = new T.Mesh(
    new T.TorusGeometry(r, width, 6, 24),
    new T.MeshLambertMaterial({ color: colour }),
  )
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}

// These pieces ride on the head so they follow the tilt of each animal.
const costumes: Record<string, Build> = {
  ...animalMasks,
  ...hats,
  energetic: spiralEyes,
  love: lovestruck,
  tongue,
  'pick nose'(g) {
    ball(g, '#ff8067', 0, -0.064, 0.188, 0.038, 0.029, 0.036)
    ball(g, '#ffd0ac', -0.011, -0.051, 0.217, 0.01, 0.006, 0.005)
    for (const s of sides) ball(g, '#882b3a', s * 0.015, -0.079, 0.211, 0.008, 0.006, 0.007)
  },
  angry: anger,
  sad: sadness,
  happy: joy,
  scared: nerves,
  look(g) {
    const glasses = group(g)
    box(glasses, ink, 0, 0.005, 0, 0.17, 0.036, 0.061)
    for (const s of sides) {
      const lens = group(glasses, 0.102 * s, 0, 0)
      for (const [color, z, r, h] of [
        [ink, 0, 0.094, 0.148],
        [gold, 0.059, 0.097, 0.025],
        [ink, 0.083, 0.103, 0.032],
        [sky, 0.102, 0.081, 0.012],
      ] as const) {
        disk(lens, color, 0, 0, z, r, h).rotation.x = PI / 2
      }
      ball(lens, '#306bc6', 0, 0, 0.105, 0.065, 0.065, 0.015)
      ball(lens, cream, -0.025, 0.029, 0.118, 0.023)
    }
    bake(glasses)
    return (_p, e) => {
      g.scale.setScalar(1)
      glasses.scale.setScalar(e)
      glasses.position.set(0, -0.194 * (1 - e), 0.286)
    }
  },
  cat(g) {
    for (const s of sides) {
      cone(g, ink, s * 0.153, 0.161, 0.04, 0.086, 0.178).rotation.z = -s * 0.27
      cone(g, pink, s * 0.155, 0.164, 0.078, 0.057, 0.104).rotation.z = -s * 0.27
      for (const i of [-1, 0, 1])
        box(g, ink, s * 0.169, -0.039 + i * 0.019, 0.176, 0.154, 0.007, 0.008).rotation.z = i * s * 0.18
    }
    ball(g, pink, 0, -0.02, 0.196, 0.025, 0.018, 0.012)
  },
  dog(g) {
    for (const s of sides) {
      ball(g, '#884327', s * 0.224, 0.006, 0.068, 0.073, 0.158, 0.06).rotation.z = s * 0.22
      ball(g, tan, s * 0.23, -0.026, 0.101, 0.042, 0.097, 0.041).rotation.z = s * 0.22
      ball(g, cream, s * 0.029, -0.049, 0.181, 0.045, 0.034, 0.039)
    }
    ball(g, ink, 0, -0.021, 0.214, 0.032, 0.022, 0.021)
    ball(g, pink, 0, -0.084, 0.189, 0.038, 0.056, 0.019)
  },
  bunny(g) {
    for (const s of sides) {
      ball(g, cream, s * 0.131, 0.216, 0.056, 0.062, 0.172, 0.048).rotation.z = -s * 0.32
      ball(g, '#ffa1be', s * 0.132, 0.224, 0.084, 0.042, 0.135, 0.028).rotation.z = -s * 0.32
      box(g, cream, s * 0.014, -0.077, 0.187, 0.024, 0.042, 0.019)
    }
    ball(g, pink, 0, -0.035, 0.19, 0.029, 0.019, 0.019)
  },
  elephant(g) {
    for (const s of sides) {
      ball(g, '#8297d3', s * 0.238, 0.017, 0.015, 0.157, 0.181, 0.058)
      ball(g, '#f1a6c0', s * 0.249, 0.02, 0.052, 0.113, 0.129, 0.035)
      cone(g, cream, s * 0.078, -0.072, 0.21, 0.026, 0.105).rotation.x = 2.26
    }
    bake(g)
    const trunk = group(g, 0, -0.025, 0.197)
    for (let i = 0; i < 10; i++)
      ball(trunk, '#8297d3', 0, -0.142 * sin(i * 0.269), i * 0.023, 0.05 - i * 0.0016)
    disk(trunk, ink, 0, -0.074, 0.222, 0.023, 0.009).rotation.x = 0.73
    bake(trunk)
    return (p, e) => {
      trunk.rotation.x = -e * (0.77 - 0.61 * cos(2 * tau * p))
      trunk.rotation.z = sin(tau * p) * 0.47 * e
    }
  },
  chicken(g) {
    for (const i of [-1, 0, 1])
      ball(g, red, 0, 0.187 + 0.019 * cos(i * PI), i * 0.064, 0.038, 0.065, 0.054)
    cone(g, gold, 0, -0.05, 0.22, 0.057, 0.104).rotation.x = 1.65
    ball(g, red, 0, -0.109, 0.176, 0.031, 0.048, 0.025)
  },
  monkey(g) {
    for (const s of sides) {
      ball(g, '#924e34', s * 0.224, 0.024, 0.057, 0.094, 0.101, 0.067)
      ball(g, '#ffba85', s * 0.232, 0.024, 0.101, 0.068, 0.074, 0.041)
    }
    ball(g, '#ffba85', 0, -0.07, 0.178, 0.094, 0.073, 0.039)
    for (const s of sides) ball(g, ink, s * 0.016, -0.036, 0.212, 0.01)
    hoop(g, ink, 0, -0.09, 0.217, 0.029, 0.009)
  },
}

function cake(g: T.Group) {
  const plate = group(g, 0, 0.141, 0.269)
  disk(plate, sky, 0, 0, 0, 0.216, 0.02)
  disk(plate, pink, 0, 0.074, 0, 0.184, 0.137)
  for (const h of [0.048, 0.128]) disk(plate, cream, 0, h, 0, 0.189, 0.031)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    ball(plate, cream, 0.176 * cos(a), 0.115, 0.176 * sin(a), 0.02, i % 2 ? 0.044 : 0.026, 0.02)
    ball(plate, red, 0.155 * cos(a), 0.153, 0.155 * sin(a), 0.019)
  }
  const fire = group(g, 0, 0.393, 0.285)
  for (const i of [-1, 0, 1]) {
    disk(plate, i ? mint : sky, i * 0.088, 0.196, 0.016, 0.014, 0.11)
    ball(fire, gold, i * 0.088, 0.031, 0, 0.023, 0.043, 0.022)
    ball(fire, cream, i * 0.088, 0.024, 0.015, 0.013, 0.026, 0.01)
  }
  bake(plate)
  bake(fire)
  return (p: number, e: number) => {
    plate.scale.setScalar(e)
    fire.visible = p < 0.64
    fire.position.y = 0.141 + 0.252 * e
    fire.scale.set(e, e * (1 + 0.16 * sin(p * 46)) * (1 - smooth(p, 0.58, 0.64)), e)
    fire.rotation.x = 0.86 * smooth(p, 0.5, 0.64)
  }
}

function speech(g: T.Group) {
  // Only fixed greetings are drawn. The player's input never becomes dialogue.
  const cards = ['Hi!', 'Hello!'].map((text) => {
    const canvas = document.createElement('canvas')
    canvas.width = 448
    canvas.height = 204
    const ctx = canvas.getContext('2d')!
    for (const inset of [0, 11]) {
      ctx.fillStyle = inset ? '#fffdf0' : ink
      ctx.beginPath()
      ctx.roundRect(4 + inset, 4 + inset, 440 - inset * 2, 153 - inset * 2, 65)
      ctx.moveTo(155 + inset * 2, 142 - inset)
      ctx.lineTo(190, 198 - inset * 2)
      ctx.lineTo(246 - inset * 2, 142 - inset)
      ctx.fill()
    }
    ctx.font = '700 100px Fredoka, sans-serif'
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 224, 85)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
    g.add(sprite)
    return sprite
  })
  return (p: number) => {
    g.scale.setScalar(1)
    cards.forEach((card, i) => {
      const t = i ? (p - 0.449) / 0.482 : (p - 0.118) / 0.307
      card.visible = t > 0 && t < 1
      if (!card.visible) return
      const size = (i ? 0.613 : 0.437) * smooth(t, 0, 0.14) * (1 - smooth(t, 0.84, 1))
      card.scale.set(size, (size * 204) / 448, 1)
      card.position.set(i ? 0.031 : -0.018, 1.04 + 0.024 * sin(t * PI), 0.078)
    })
  }
}

function vehicle(g: T.Group, train: boolean) {
  const body = group(g)
  const paint = train ? mint : red
  box(body, ink, 0, 0.11, 0.023, 0.53, 0.06, 0.455)
  box(body, paint, 0, 0.177, 0.165, 0.52, 0.133, 0.21)
  box(body, gold, 0, 0.112, 0.268, 0.53, 0.029, 0.042)
  if (train) {
    disk(body, sky, 0, 0.205, 0.219, 0.116, 0.186).rotation.x = PI / 2
    disk(body, ink, 0, 0.205, 0.315, 0.102, 0.018).rotation.x = PI / 2
    disk(body, red, 0, 0.323, 0.232, 0.036, 0.143)
    disk(body, ink, 0, 0.382, 0.232, 0.052, 0.036)
    ball(body, gold, 0, 0.205, 0.331, 0.054)
  } else {
    box(body, ink, 0, 0.182, 0.272, 0.15, 0.042, 0.012)
    hoop(body, ink, 0, 0.259, 0.16, 0.108, 0.014)
  }
  for (const s of sides) {
    box(body, paint, s * 0.234, 0.185, -0.045, 0.054, 0.143, 0.307)
    ball(body, cream, s * 0.182, 0.18, 0.272, 0.042, 0.042, 0.022)
    for (const z of [-0.123, 0.146]) {
      disk(body, ink, 0.261 * s, 0.084, z, 0.082, 0.066).rotation.z = PI / 2
      disk(body, cream, 0.298 * s, 0.084, z, 0.047, 0.012).rotation.z = PI / 2
    }
  }
  bake(body)
  const puffs = Array.from({ length: 4 }, () => ball(g, cream, 0, 0, 0, 0.043))
  return (p: number, e: number) => {
    body.position.y = 0.011 * Math.abs(sin(8 * tau * p))
    puffs.forEach((puff, i) => {
      const f = (p * 2.3 + i / 4) % 1
      puff.position.set(
        train ? -0.44 * f : -0.32 - 0.23 * f,
        train ? 0.41 + f * 0.54 : 0.08 + f * 0.14,
        train ? 0.254 : 0,
      )
      puff.scale.setScalar((train ? 0.063 : 0.046) * e * sin(PI * f))
    })
  }
}

function bear(g: T.Group) {
  const brown = '#b56a39'
  for (const s of sides) {
    ball(g, brown, s * 0.079, 0.148, 0, 0.048)
    ball(g, tan, s * 0.081, 0.148, 0.028, 0.03)
    ball(g, brown, s * 0.083, 0.005, 0, 0.042, 0.067, 0.044).rotation.z = 0.75 * s
    ball(g, brown, s * 0.063, -0.083, 0.023, 0.053)
    ball(g, ink, s * 0.039, 0.104, 0.078, 0.013)
  }
  ball(g, brown, 0, 0, 0, 0.082, 0.096, 0.071)
  ball(g, cream, 0, -0.009, 0.044, 0.055, 0.068, 0.031)
  ball(g, brown, 0, 0.09, 0, 0.102, 0.089, 0.086)
  ball(g, cream, 0, 0.063, 0.077, 0.047, 0.033, 0.023)
  ball(g, ink, 0, 0.072, 0.101, 0.021, 0.014, 0.01)
  disk(g, red, 0, 0.031, 0, 0.083, 0.027)
}

const { fly, ...stageEffects } = flourishes
const toys: Record<string, Build> = {
  ...breakfast,
  ...snacks,
  ...sweets,
  ...underground,
  ...geology,
  ...railway,
  ...golfScene,
  ...movieNights,
  ...danceSteps,
  ...playTime,
  Macarena: macarena,
  unicorn,
  ...engines,
  ...animals,
  ...professions,
  Doctor: checkup(bear),
  ...stageEffects,
  ...trail,
  ...workshop,
  ...friends,
  ...soundStage,
  ...detectives,
  ...parcels,
  energetic: raceEffects,
  throw: tossBall,
  give: givePresent,
  subscribe,
  star: rideStar,
  punch: punchStars,
  headbutt: beachBall,
  decorate,
  'wrap presents': wrapPresents,
  boo: blanket,
  birthday: cake,
  bubbles,
  'brush teeth'(g) {
    box(g, sky, 0.113, 0, 0, 0.264, 0.023, 0.023)
    box(g, cream, 0, 0.018, 0, 0.087, 0.027, 0.028)
    for (let i = 0; i < 6; i++)
      ball(g, i % 2 ? cream : mint, 0.027 * cos(i * 2), 0.028 + 0.018 * sin(i * 2), 0.021, 0.019)
    bake(g)
    return (p) => g.position.set(0.052 * sin(9 * tau * p), 0.396, 0.208)
  },
  'ice cream'(g) {
    cone(g, tan, 0, -0.042, 0, 0.068, 0.181).rotation.z = PI
    disk(g, gold, 0, 0.034, 0, 0.071, 0.03)
    ball(g, pink, 0, 0.077, 0, 0.075)
    ball(g, cream, 0, 0.134, 0, 0.054)
    ball(g, red, 0, 0.188, 0, 0.019)
    bake(g)
    return (p) => g.position.set(-0.05, 0.249 + 0.032 * cos(3 * tau * p), 0.27)
  },
  pizza(g) {
    const wedge = new T.Shape()
    wedge.moveTo(-0.133, -0.068)
    wedge.lineTo(0, 0.127)
    wedge.lineTo(0.133, -0.068)
    const slice = new T.Mesh(
      new T.ExtrudeGeometry(wedge, { depth: 0.022, bevelEnabled: false }),
      new T.MeshLambertMaterial({ color: gold }),
    )
    g.add(slice)
    disk(g, tan, 0, -0.064, 0.01, 0.026, 0.27).rotation.z = PI / 2
    for (const i of [-1, 0, 1])
      disk(g, red, i * 0.059, i ? -0.02 : 0.044, 0.024, 0.023, 0.009).rotation.x = PI / 2
    bake(g)
    return (p, e) => {
      g.position.set(0, 0.272 - 0.034 * cos(3 * tau * p), 0.259)
      g.scale.setScalar(e * (1 - 0.31 * smooth(p, 0.17, 0.26) - 0.32 * smooth(p, 0.5, 0.59)))
    }
  },
  drink(g) {
    disk(g, sky, 0, 0, 0, 0.073, 0.156)
    disk(g, cream, 0, 0.079, 0, 0.081, 0.024)
    box(g, red, 0, 0.126, -0.021, 0.014, 0.105, 0.014).rotation.x = -0.38
    disk(g, gold, 0, 0, 0.071, 0.045, 0.011).rotation.x = PI / 2
    g.position.set(0, 0.236, 0.252)
  },
  balloon,
  speak: speech,
  football(g) {
    ball(g, cream, 0, 0, 0, 0.102)
    for (const i of sides)
      for (const angle of [0, PI / 2, PI]) {
        const patch = group(g)
        patch.rotation.set(angle, i * 0.72 * angle, 0)
        ball(patch, ink, 0, 0.094 * i, 0, 0.035, 0.013, 0.035)
      }
    bake(g)
    return (p, e) => {
      const f = clamp((p - 0.28) / 0.69, 0, 1)
      const bounce = f < 0.56 ? f / 0.56 : (f - 0.56) / 0.44
      g.position.set(
        0.111 + 0.378 * sin(PI * f),
        0.103 + 4 * bounce * (1 - bounce) * (f < 0.56 ? 0.64 : 0.29),
        0.236 + 0.11 * e * sin(PI * f),
      )
      g.rotation.set(-12 * f, 0, 7 * f)
    }
  },
}

// These props move with the body. The stage props above move independently.
const outfits: Record<string, Build> = {
  ...wings,
  ...suits,
  fly,
  love: heartSpring,
  butt: shorts,
  train: (g) => vehicle(g, true),
  car: (g) => vehicle(g, false),
  superhero(g) {
    for (const s of sides)
      ball(g, red, s * 0.132, -0.043, -0.092, 0.165, 0.238, 0.035).rotation.z = s * 0.41
    disk(g, red, 0, 0, 0, 0.125, 0.052)
    ball(g, gold, 0, -0.036, 0.104, 0.047, 0.048, 0.024)
    g.position.y = 0.279
    bake(g)
    return (p) => {
      g.rotation.x = 0.86 + 0.17 * sin(p * tau * 3)
    }
  },
  teddy(g) {
    bear(g)
    g.position.set(0, 0.231, 0.209)
  },
  fart(g) {
    for (let i = 0; i < 6; i++)
      ball(g, i % 2 ? '#fff3aa' : cream, 0.068 * cos(i), 0.051 * sin(i), 0, 0.065)
    bake(g)
    return (p) => {
      const f = clamp((p - 0.2) / 0.44, 0, 1)
      g.position.set(-0.105 - f * 0.31, 0.101 + 0.14 * f, -0.134)
      g.scale.setScalar(sin(PI * f))
    }
  },
  burp(g) {
    for (let i = 0; i < 3; i++) hoop(g, gold, 0.044 * i, 0.043 * i, 0, 0.045 - 0.01 * i, 0.007)
    bake(g)
    return (p) => {
      const f = clamp((p - 0.28) / 0.34, 0, 1)
      g.position.set(f * 0.27, 0.425 + f * 0.29, 0.275)
      g.scale.setScalar(sin(PI * f))
    }
  },
}

// Build each action once. Switch all its attachments together, including
// combinations like a chest prop and a matching facial expression.
export function playthings(stage: T.Group, hips: T.Group, head: T.Group) {
  type Item = { root: T.Group; animate: Animate | void }
  const slots = [
    [costumes, head],
    [outfits, hips],
    [toys, stage],
  ] as const
  const items = new Map<string, Item[]>()
  let last = ''
  let active: Item[] = []
  return (cmd: string, p: number, e: number) => {
    if (last !== cmd) {
      for (const item of active) item.root.visible = false
      active = items.get(cmd) ?? []
      if (!items.has(cmd)) {
        for (const [builders, parent] of slots) {
          const make = builders[cmd]
          if (!make) continue
          const root = group(parent)
          const animate = make(root)
          if (!animate) bake(root)
          active.push({ root, animate })
        }
        items.set(cmd, active)
      }
      last = cmd
    }
    let motion: Motion | undefined
    for (const item of active) {
      item.root.visible = e > 0
      item.root.scale.setScalar(e)
      const pose = item.animate?.(p, e)
      if (pose) motion = pose
    }
    return motion
  }
}
