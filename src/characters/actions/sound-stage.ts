import { ball, bake, box, cone, disk, group, note, vec } from '../../arcade/common'
import { smilingStar, sparkles } from './showtime'
import {
  type Scenes,
  blue,
  cloud,
  cos,
  cream,
  ease,
  gold,
  grips,
  ink,
  mint,
  pink,
  pulse,
  rainbow,
  sin,
  tau,
  travel,
  violet,
} from './story'
import { melody } from './clips.mjs'

function question(answer: boolean): Scenes[string] {
  return (g) => {
    const mark = group(g)
    for (let i = 0; i <= 20; i++) {
      const a = -1.39 + i * 0.216
      ball(mark, violet, 0.081 * sin(a), 0.084 + 0.081 * cos(a), 0, 0.024)
    }
    box(mark, violet, 0.012, -0.026, 0, 0.046, 0.074, 0.045)
    ball(mark, violet, 0.012, -0.116, 0, 0.031)
    bake(mark)
    const friend = answer ? undefined : smilingStar(g)
    const bulb = group(g)
    ball(bulb, gold, 0, 0, 0, 0.137, 0.158, 0.12)
    ball(bulb, cream, -0.042, 0.051, 0.094, 0.041, 0.052, 0.021)
    for (let i = 0; i < 3; i++)
      disk(bulb, i === 1 ? blue : ink, 0, -0.139 - i * 0.034, 0, 0.065 - i * 0.006, 0.039)
    for (let i = -3; i <= 3; i++)
      ball(
        bulb,
        gold,
        0.206 * sin(i * 0.628),
        0.206 * cos(i * 0.628),
        0,
        0.016,
        0.049,
        0.018,
      ).rotation.z = -i * 0.628
    bake(bulb)
    const right = vec(),
      flash = answer ? sparkles(g, 7) : undefined
    return (p, e) => {
      const thought = ease(p, 0.038, 0.215),
        idea = answer ? ease(p, 0.394, 0.545) : 0,
        shrug = pulse(p, 0.31, 0.79)
      mark.position.set(0.32, 0.652 + 0.186 * thought + 0.13 * shrug, 0.121)
      mark.rotation.z = 0.228 * sin(2 * tau * p)
      mark.scale.setScalar(thought * (1 - idea))
      bulb.position.set(0.36, 0.842, 0.103)
      bulb.scale.setScalar(idea + 0.176 * pulse(idea, 0.5, 1))
      if (friend) {
        friend.position.set(0.414, 0.27 + 0.049 * sin(tau * 2 * p), 0.08)
        friend.rotation.z = -0.33 * shrug
      }
      flash?.((p - 0.48) / 0.479, 0.336, 0.826, 0.18, 0.341)
      right.set(0.086 + 0.227 * idea, 0.346 + 0.263 * idea, 0.244 - 0.114 * idea)
      return {
        right: answer ? right : undefined,
        hz: -0.271 * shrug,
        hy: 0.45 * e,
        hx: answer ? (0.28 - 0.58 * idea) * e : 0.253 * e - 0.42 * shrug,
        lift: 0.211 * shrug,
        spread: 0.1 * shrug,
        y: 0.099 * pulse(idea, 0, 1),
        mouth: idea > 0.6 ? 'grin' : 'round',
      }
    }
  }
}

export const soundStage: Scenes = {
  ask: question(false),
  answer: question(true),
  talk(g) {
    const friend = cloud(g).g
    const bubbles = [-1, 1].map((s) => {
      const bubble = group(g)
      ball(bubble, cream, 0, 0, 0, 0.184, 0.111, 0.049)
      cone(bubble, cream, -s * 0.041, -0.093, 0, 0.047, 0.134).rotation.z = Math.PI - s * 0.41
      for (let j = -1; j <= 1; j++) ball(bubble, s > 0 ? pink : violet, j * 0.071, 0, 0.047, 0.02)
      return bake(bubble)
    })
    return (p, e) => {
      const turn = travel(p, 0.041, 0.929) * 4,
        me = Math.floor(turn) % 2 === 0
      const size = Math.min(1, 3 * sin(Math.PI * (turn % 1))),
        chat = Math.abs(sin(3 * Math.PI * turn))
      bubbles.forEach((b, i) => {
        b.position.set(i ? 0.414 : -0.376, i ? 0.721 : 0.948, 0.126)
        b.scale.setScalar(i === Number(!me) ? size : 0)
      })
      friend.position.set(0.422, 0.358 + (me ? 0 : 0.081 * chat), 0.05)
      return {
        x: -0.134 * e,
        hy: 0.62 * e,
        hz: (me ? 0.088 * chat : -0.164) * e,
        hx: me ? 0 : 0.14 * chat * e,
        lift: me ? (0.094 + 0.1 * chat) * e : 0,
        roll: 0.6 * chat * e,
        mouth: me && chat > 0.42 ? 'round' : 'smile',
      }
    }
  },
  listen(g) {
    const shell = group(g, 0.474, 0.396, 0.1),
      right = vec()
    for (let i = -3; i <= 3; i++) {
      const rib = group(shell)
      rib.rotation.z = i * 0.337
      ball(rib, i % 2 ? pink : '#ff9f90', 0, 0.076, 0, 0.039, 0.113, 0.047)
    }
    ball(shell, cream, 0, 0.009, 0.054, 0.044)
    bake(shell)
    const notes = [violet, blue, mint].map((c) => note(g, c, 0, 0, 0, 1))
    return (p) => {
      const listening = ease(p, 0.091, 0.3) - ease(p, 0.774, 0.979)
      notes.forEach((n, i) => {
        const t = travel(p, 0.138 + i * 0.186, 0.5 + i * 0.186)
        n.position.set(0.487 - 0.239 * t, 0.579 + 0.137 * sin(Math.PI * t), 0.18)
        n.scale.setScalar(0.202 * sin(Math.PI * t))
      })
      right.set(0.248, 0.476, 0.113)
      return {
        right,
        rz: -0.124 * listening,
        hz: -0.228 * listening,
        hy: -0.308 * listening,
        hx: 0.141 * listening * sin(((p - 0.5) * tau) / 0.186),
        eyesClosed: listening > 0.95,
        mouth: 'smile',
      }
    }
  },
  'play music'(g) {
    const bars = rainbow.map((colour, i) => {
      const bar = group(g, (i - 2.5) * 0.119, 0.183, 0.322)
      box(bar, colour, 0, 0, 0, 0.108, 0.072, 0.32 - 0.026 * i)
      for (const s of [-1, 1]) ball(bar, ink, 0, 0.037, s * (0.122 - 0.013 * i), 0.011)
      bar.rotation.x = 0.34
      return bake(bar)
    })
    const hands = grips()
    const mallets = [-1, 1].map((s) => {
      const mallet = group(g)
      box(mallet, cream, 0, 0.071, 0, 0.022, 0.166, 0.023)
      ball(mallet, s < 0 ? violet : pink, 0, 0, 0, 0.044)
      return bake(mallet)
    })
    const notes = melody.map(({ bar }) => note(g, rainbow[bar], 0, 0, 0, 1))
    return (p, e) => {
      bars.forEach((b) => (b.position.y = 0.183))
      let sway = 0
      for (const [i, { bar: index, at }] of melody.entries()) {
        const t = travel(p, at, at + 0.219)
        const bar = bars[index]
        bar.position.y += 0.042 * sin(t * tau) * sin(t * Math.PI)
        const n = notes[i]
        n.position.set(bar.position.x + (index < 3 ? -1 : 1) * 0.211 * t, 0.25 + 0.48 * t, 0.353)
        n.scale.setScalar(0.24 * sin(Math.PI * t))
        sway += (index - 2.5) * pulse(p, at - 0.091, at + 0.091)
      }
      mallets.forEach((mallet, side) => {
        let x = side ? 0.18 : -0.18,
          hit = 0
        for (const { bar: index, at } of melody) {
          if (Number(index >= 3) !== side) continue
          x += (bars[index].position.x - x) * ease(p, at - 0.144, at - 0.023)
          hit += pulse(p, at - 0.072, at + 0.072)
        }
        mallet.position.set(x, 0.377 - 0.116 * hit, 0.321)
        mallet.rotation.z = side ? -0.614 : 0.614
        const hand = side ? hands.right : hands.left
        hand.set(x + (side ? 0.075 : -0.075), mallet.position.y + 0.098, 0.316)
      })
      return { ...hands, hx: 0.32 * e, hy: 0.146 * sway, hz: -0.052 * sway, mouth: 'grin' }
    }
  },
}
