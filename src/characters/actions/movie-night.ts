import type { Group } from 'three'
import { ball, bake, box, cone, disk, group, vec } from '../../arcade/common'
import { clips, popcornBites, rocketLaunch } from './clips.mjs'
import { star } from './festive'
import {
  type Scenes,
  arc,
  blue,
  cos,
  cream,
  ease,
  gold,
  grips,
  ink,
  PI,
  pulse,
  sin,
  tau,
  travel,
} from './story'

type Show = 'Watch TV' | 'go to the cinema' | 'Christmas TV'
const red = '#ed2948'
const seatX = -0.244

function seat(parent: Group, cinema: boolean, festive: boolean) {
  const g = group(parent, seatX, 0, 0)
  const cover = cinema ? '#c51745' : festive ? '#049773' : '#7052dc'
  const trim = cinema ? red : festive ? '#26cc88' : '#ac83ff'
  // The room is wider than the performer's usual podium.
  disk(g, gold, -seatX, -0.013, 0, 0.849, 0.029, 0.393)
  disk(g, cover, -seatX, 0.005, 0, 0.833, 0.009, 0.38)
  disk(g, ink, 0, 0.035, 0, 0.186, 0.07)
  box(g, cover, 0, 0.096, 0, 0.44, 0.096, 0.386)
  ball(g, trim, 0, 0.143, 0.01, 0.217, 0.045, 0.218)
  ball(g, cover, 0, 0.33, -0.157, 0.274, 0.332, 0.086)
  for (const s of [-1, 1]) {
    box(g, cover, s * 0.209, 0.179, 0, 0.078, 0.162, 0.39)
    ball(g, trim, s * 0.209, 0.256, 0, 0.059, 0.05, 0.215)
  }
  bake(g)
}

function christmasTree(parent: Group) {
  const g = group(parent, -0.665, 0, -0.15)
  disk(g, red, 0, 0.064, 0, 0.091, 0.13)
  for (let i = 0; i < 3; i++) {
    const y = 0.1 + i * 0.204,
      r = 0.184 - i * 0.03
    cone(g, ['#08543c', '#088348', '#14bb59'][i], 0, y + 0.186, 0, r, 0.372)
    for (let j = 0; j < 5; j++) {
      const a = (j - 2) * 0.62
      ball(
        g,
        [red, gold, cream, blue][(i + j) % 4],
        sin(a) * r * 0.82,
        y + 0.062,
        cos(a) * r * 0.82,
        0.023,
      )
    }
  }
  star(g, 0, 0.88, 0, 0.077)
  bake(g)
}

// Little moving sets sit just inside the bezel, so both eyes see the same
// programme without a video stream, texture uploads or a second renderer.
function television(parent: Group, festive: boolean) {
  const g = group(parent, 0.38, 0.47, 0.06)
  g.rotation.y = -0.29
  const frame = group(g)
  for (const s of [-1, 1]) {
    box(frame, ink, 0.232 * s, -0.351, 0, 0.046, 0.237, 0.09).rotation.z = s * 0.15
    box(frame, ink, 0.068 * s, 0.319, 0, 0.014, 0.245, 0.014).rotation.z = -s * 0.63
    ball(frame, gold, 0.14 * s, 0.418, 0, 0.024)
    ball(frame, ink, 0.28, s * 0.095, 0.087, 0.048, 0.048, 0.022)
    ball(frame, cream, 0.28, s * 0.095, 0.103, 0.031, 0.031, 0.013)
  }
  box(frame, festive ? red : '#fc8641', 0, 0, 0, 0.716, 0.469, 0.17)
  box(frame, ink, -0.057, 0, 0.09, 0.556, 0.393, 0.022)
  bake(frame)
  const screen = group(g, -0.057, 0, 0.106)
  box(screen, festive ? '#3158af' : '#60ddff', 0, 0, 0, 0.51, 0.348, 0.006)
  box(screen, festive ? cream : '#7dd946', 0, -0.139, 0.007, 0.51, 0.07, 0.006)
  const show = festive ? snowman(screen) : cartoon(screen)
  return (t: number) => {
    screen.scale.y = ease(t, 0.94, 1.14) - ease(t, 6.59, 6.84)
    screen.visible = screen.scale.y > 0
    show(t)
  }
}

function cartoon(screen: Group) {
  const hero = group(screen)
  star(hero, 0, 0, 0, 0.087)
  for (const s of [-1, 1]) {
    ball(hero, ink, s * 0.021, 0.008, 0.021, 0.008, 0.014, 0.006)
    ball(hero, '#ff8270', s * 0.032, -0.009, 0.021, 0.009)
  }
  ball(hero, ink, 0, -0.015, 0.021, 0.012, 0.008, 0.005)
  bake(hero)
  return (t: number) => {
    const a = ((t - 1.28) * PI) / 1.57
    hero.position.set(-0.15 * cos(a), -0.036 + 0.128 * Math.abs(sin(a)), 0.016)
    hero.rotation.z = 0.37 * sin(a)
  }
}

function snowman(screen: Group) {
  const snow = group(screen)
  for (let i = 0; i < 20; i++)
    ball(snow, cream, sin(2.4 * i) * 0.222, ((i * 7) % 20) * 0.013 - 0.106, 0.013, 0.008)
  bake(snow)
  const friend = group(screen, 0, -0.099, 0.031)
  ball(friend, cream, 0, 0.061, 0, 0.078, 0.068, 0.017)
  ball(friend, cream, 0, 0.156, 0, 0.056, 0.056, 0.018)
  box(friend, red, 0, 0.106, 0.018, 0.116, 0.022, 0.01)
  box(friend, ink, 0, 0.204, 0.01, 0.126, 0.016, 0.016)
  box(friend, ink, 0, 0.224, 0.01, 0.074, 0.04, 0.016)
  for (const s of [-1, 1]) {
    ball(friend, ink, s * 0.019, 0.165, 0.018, 0.008)
    box(friend, '#782e20', s * 0.096, 0.09, 0, 0.088, 0.013, 0.01).rotation.z = s * 0.66
  }
  ball(friend, '#ff8016', 0.011, 0.142, 0.019, 0.025, 0.009, 0.009)
  bake(friend)
  return (t: number) => {
    friend.rotation.z = sin((t * PI) / 0.64) * 0.32
    snow.position.set(0.013 * sin(t * 3), -0.044 * ((t * 1.4) % 1), 0)
  }
}

function cinema(parent: Group) {
  const g = group(parent, 0.4, 0.58, -0.049)
  g.scale.setScalar(0.87)
  g.rotation.y = -0.195
  const frame = group(g)
  box(frame, ink, 0, 0, 0, 0.94, 0.645, 0.072)
  box(frame, '#201955', 0, 0, 0.04, 0.87, 0.523, 0.009)
  for (const s of [-1, 1]) {
    box(frame, ink, 0.367 * s, -0.49, 0, 0.05, 0.344, 0.055)
    for (let i = -6; i <= 6; i++) ball(frame, gold, i * 0.067, s * 0.294, 0.042, 0.014)
  }
  for (let i = 0; i < 24; i++)
    ball(frame, cream, sin(i * 2.4) * 0.384, cos(i * 1.7) * 0.214, 0.048, i % 3 ? 0.005 : 0.009)
  ball(frame, '#cf75fb', 0.178, 0.088, 0.067, 0.103, 0.103, 0.023)
  ball(frame, gold, 0.178, 0.088, 0.091, 0.146, 0.013, 0.009).rotation.z = 0.26
  bake(frame)
  const curtains = [-1, 1].map((s) => {
    const cloth = group(g, s * 0.452, 0, 0.167)
    for (let i = 0; i < 7; i++)
      ball(cloth, i % 2 ? '#ae1537' : red, -s * (i + 0.5) * 0.065, 0, 0, 0.052, 0.297, 0.034)
    return bake(cloth)
  })
  const rocket = group(g)
  ball(rocket, cream, 0, 0, 0, 0.112, 0.054, 0.026)
  cone(rocket, red, 0.093, 0, 0, 0.045, 0.092).rotation.z = -PI / 2
  ball(rocket, blue, 0.024, 0, 0.026, 0.031, 0.031, 0.012)
  for (const s of [-1, 1])
    ball(rocket, red, -0.071, 0.044 * s, 0, 0.05, 0.018, 0.012).rotation.z = -s * 0.47
  bake(rocket)
  const flame = ball(rocket, gold, -0.132, 0, 0, 0.042, 0.024, 0.012)
  return (t: number) => {
    const open = ease(t, 0.78, 1.75) - ease(t, 6.2, 6.97)
    for (const cloth of curtains) cloth.scale.x = 1 - open * 0.85
    const launch = ease(t, rocketLaunch, 5.45)
    rocket.position.set(-0.192 + 0.398 * launch, -0.095 + 0.049 * sin(t * 3) + 0.114 * launch, 0.11)
    rocket.rotation.z = 0.22 + 0.27 * sin(t * 2)
    flame.scale.x = 0.039 + 0.011 * sin(35 * t)
  }
}

function popcorn(parent: Group, theatre: boolean) {
  const tub = group(parent)
  disk(tub, cream, 0, 0, 0, 0.105, 0.172)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    box(tub, red, sin(a) * 0.104, 0, cos(a) * 0.104, 0.034, 0.17, 0.008).rotation.y = a
  }
  for (const y of [-0.083, 0.083]) disk(tub, gold, 0, y, 0, 0.113, 0.014)
  star(tub, 0, 0, 0.113, 0.048)
  bake(tub)
  const heap = group(tub)
  for (let i = 0; i < 28; i++) {
    const r = 0.017 * Math.sqrt(i)
    ball(
      heap,
      i % 3 ? '#fff1a1' : '#ffcd44',
      sin(i * 2.4) * r,
      0.119 - 0.36 * r,
      cos(i * 2.4) * r,
      0.024,
    )
  }
  bake(heap)
  const bite = group(parent)
  for (const s of [-1, 1]) ball(bite, cream, 0.014 * s, 0, 0, 0.023)
  ball(bite, gold, 0, 0.016, 0, 0.026)
  bake(bite)
  const spill = Array.from({ length: theatre ? 5 : 0 }, (_, i) =>
    ball(parent, i % 2 ? cream : gold, 0, 0, 0, 0.021),
  )
  return { tub, heap, bite, spill }
}

function movieNight(name: Show): Scenes[string] {
  const theatre = name === 'go to the cinema'
  const festive = name === 'Christmas TV'
  const duration = clips.get(name)!.duration
  return (root) => {
    seat(root, theatre, festive)
    if (festive) christmasTree(root)
    const show = theatre ? cinema(root) : television(root, festive)
    const { tub, heap, bite, spill } = popcorn(root, theatre)
    const hands = grips()
    const mouth = vec(),
      scoop = vec(),
      rest = vec()
    return (p, e) => {
      const t = p * duration
      show(t)
      const surprise = theatre ? arc(travel(t, rocketLaunch, rocketLaunch + 0.63)) : 0
      const sway = festive ? sin((t * PI) / 0.64) : 0
      const jump = 0.121 * surprise
      tub.position.set(seatX - 0.073, 0.304 + jump, 0.278)
      tub.rotation.z = 0.058 * sway + 0.28 * surprise
      hands.left.copy(tub.position)
      hands.left.x -= 0.104
      hands.left.z += 0.037
      spill.forEach((piece, i) => {
        const u = travel(t, rocketLaunch + i * 0.042, rocketLaunch + 0.72 + i * 0.04)
        piece.visible = u > 0 && u < 1
        piece.position.set(
          tub.position.x + (i - 2) * 0.171 * u,
          0.41 + arc(u) * (0.32 + 0.04 * i) - 0.29 * u,
          0.35,
        )
      })

      // Reach into the tub twice, then toss the final handful and catch it.
      const index = popcornBites.findIndex((at) => t < at + 0.53)
      const dt = index < 0 ? 1 : t - popcornBites[index]
      const toss = index === popcornBites.length - 1
      const reach = ease(dt, -0.94, -0.62)
      const lift = ease(dt, -0.57, toss ? -0.41 : -0.02)
      const release = ease(dt, toss ? -0.41 : 0.04, 0.47)
      const flight = toss ? arc(travel(dt, -0.41, 0)) : 0
      const chew = pulse(dt, 0, 0.45)
      const catchIt = pulse(dt, -0.48, 0.13)
      const down = popcornBites.reduce((count, at) => count + ease(t, at - 0.58, at - 0.36), 0)
      heap.position.y = -down * 0.009
      scoop.set(tub.position.x + 0.052, 0.41 + heap.position.y, 0.33)
      mouth.set(seatX + 0.105, 0.524 + (toss ? 0.044 : 0), 0.21)
      hands.right.copy(scoop).lerp(mouth, lift)
      hands.right.y -= (toss ? 0.062 : 0.039) * lift
      hands.right.lerp(rest.set(seatX + 0.216, 0.31 + jump, 0.183), 1 - reach + release)
      bite.visible = dt >= -0.58 && dt < 0.035
      bite.position.copy(scoop).lerp(mouth, toss ? ease(dt, -0.58, 0) : lift)
      bite.position.y += 0.046 * (1 - lift) + 0.291 * flight
      bite.position.x += 0.143 * flight
      bite.position.z += 0.058 * flight
      bite.scale.setScalar(1 - ease(dt, -0.048, 0.035))
      const seated = ease(t, 0, 0.86) - ease(t, 6.78, duration)
      const watch = e * (1 - 0.77 * reach * (1 - release))
      return {
        ...hands,
        x: seatX * seated,
        y: 0.157 * seated + jump,
        sy: 1 - 0.14 * seated,
        forward: 0.149 * seated,
        ry: 0.32 * seated,
        hy: 0.53 * watch + 0.09 * e,
        hx:
          watch * (theatre ? -0.15 : 0.16) +
          0.29 * pulse(dt, -0.93, -0.34) +
          0.064 * chew * sin(dt * 36) -
          (toss ? 0.35 : 0.08) * catchIt -
          0.26 * surprise,
        hz: 0.09 * sway * e,
        mouth:
          surprise > 0.1 || catchIt > 0.24
            ? 'round'
            : chew > 0.12 && sin(dt * 36) > 0
              ? 'line'
              : 'grin',
        eyesClosed: chew > 0.5,
        mood: t > popcornBites[2] ? 'happy' : undefined,
      }
    }
  }
}

export const movieNights: Scenes = {
  'Watch TV': movieNight('Watch TV'),
  'go to the cinema': movieNight('go to the cinema'),
  'Christmas TV': movieNight('Christmas TV'),
}
