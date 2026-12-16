import { ball, bake, group, vec } from '../../arcade/common'
import { star } from './festive'
import { smilingStar, sparkles } from './showtime'
import {
  type Scenes,
  blue,
  cloud,
  ease,
  gold,
  grips,
  pink,
  pulse,
  sin,
  stroke,
  tau,
  travel,
} from './story'

export const friends: Scenes = {
  hug(g) {
    const friend = cloud(g).g,
      hands = grips()
    const hearts = Array.from({ length: 5 }, () => {
      const heart = group(g)
      for (const s of [-1, 1])
        ball(heart, pink, s * 0.025, 0, 0, 0.035, 0.058, 0.025).rotation.z = -s * 0.72
      return bake(heart)
    })
    return (p, e) => {
      const snuggle = ease(p, 0.145, 0.419) - ease(p, 0.74, 0.97)
      const squeeze = pulse(p, 0.36, 0.55) + pulse(p, 0.55, 0.74)
      friend.position.set(0.412 * (1 - snuggle), 0.209 + 0.133 * (1 - snuggle), 0.28)
      friend.scale.set(0.89 - 0.16 * squeeze, 0.88 + 0.12 * squeeze, 0.85)
      hands.left.set(-0.258 + 0.178 * snuggle, 0.203, 0.17 + 0.2 * snuggle)
      hands.right.set(friend.position.x + 0.156 - 0.076 * snuggle, friend.position.y, 0.369)
      hearts.forEach((h, i) => {
        const t = travel(p, 0.365 + i * 0.068, 0.71 + i * 0.068)
        h.position.set((i % 2 ? 1 : -1) * (0.14 + 0.246 * t), 0.27 + 0.65 * t, 0.33 - 0.18 * t)
        h.scale.setScalar(sin(Math.PI * t))
        h.rotation.z = 0.4 * sin(t * tau)
      })
      return {
        ...hands,
        hx: 0.184 * snuggle,
        hy: 0.6 * (e - snuggle),
        hz: 0.223 * snuggle,
        sy: 1 - 0.093 * squeeze,
        eyesClosed: snuggle > 0.86,
        mouth: 'smile',
      }
    }
  },
  help(g) {
    const friend = smilingStar(g),
      right = vec(),
      sparks = sparkles(g, 6)
    return (p, e) => {
      const reach = ease(p, 0.06, 0.25) - ease(p, 0.31, 0.58),
        lift = ease(p, 0.272, 0.59)
      const bounce = pulse(p, 0.604, 0.816)
      friend.position.set(
        0.392 - 0.065 * lift,
        0.15 + 0.189 * sin(Math.PI * lift) + 0.184 * bounce,
        0.164,
      )
      friend.rotation.z = Math.PI * (1 - lift) + 0.14 * pulse(p, 0.12, 0.273)
      right.copy(friend.position)
      right.x -= 0.132
      right.y += 0.05 + 0.248 * bounce
      sparks((p - 0.58) / 0.39, 0.32, 0.26, 0.19, 0.31)
      return {
        right,
        x: 0.085 * reach,
        y: 0.174 * bounce,
        hy: 0.53 * e,
        hx: 0.41 * e - 0.27 * lift * e,
        sy: 1 - 0.25 * reach,
        rz: -0.19 * reach,
        lift: 0.321 * bounce,
        mouth: lift > 0.69 ? 'grin' : 'round',
      }
    }
  },
  share(g) {
    const friend = cloud(g),
      hands = grips()
    const halves = [-1, 1].map((s) => {
      const biscuit = group(g)
      // Round outer edge and a straight centre seam.
      for (let i = -6; i <= 6; i++) {
        const halfWidth = Math.sqrt(0.139 ** 2 - (i * 0.021) ** 2)
        ball(biscuit, '#ed9d39', s * halfWidth * 0.5, i * 0.021, 0, halfWidth * 0.54, 0.023, 0.028)
      }
      for (let i = 0; i < 5; i++)
        ball(biscuit, '#71362d', s * (0.058 + 0.03 * sin(i * 3.6)), (i - 2) * 0.043, 0.027, 0.014)
      return bake(biscuit)
    })
    return (p, e) => {
      const snap = ease(p, 0.247, 0.352),
        offer = ease(p, 0.39, 0.674)
      const chew = pulse(p, 0.68, 0.77) + pulse(p, 0.77, 0.86)
      const x = -0.158 * e
      friend.g.position.set(0.39, 0.319 + 0.032 * chew, 0.107)
      friend.mouth.rotation.z = Math.PI * (1 - offer)
      halves.forEach((half, i) => {
        const s = i ? 1 : -1
        half.position.set(
          x + s * 0.092 * snap + (i ? 0.382 : 0.151) * offer,
          0.271 + 0.114 * offer + 0.046 * chew,
          0.323,
        )
        half.rotation.z = -s * 0.38 * snap
        half.scale.setScalar(1 - 0.7 * ease(p, 0.68, 0.854))
        const hand = i ? hands.right : hands.left
        hand.copy(half.position)
        hand.x += s * 0.115
        hand.y -= 0.079
      })
      return {
        ...hands,
        x,
        hy: 0.44 * e * offer,
        hx: 0.205 * e - 0.092 * chew,
        sy: 1 - 0.06 * chew,
        mouth: chew > 0.3 ? 'round' : 'grin',
      }
    }
  },
  take(g) {
    const friend = cloud(g).g,
      medal = star(g, 0, 0, 0, 0.09),
      right = vec(),
      flash = sparkles(g, 7)
    return (p, e) => {
      const reach = ease(p, 0.03, 0.23),
        pluck = ease(p, 0.26, 0.41)
      const pin = ease(p, 0.41, 0.668),
        release = ease(p, 0.685, 0.841)
      friend.position.set(0.412, 0.262 - 0.042 * pulse(p, 0.26, 0.41), 0.105)
      medal.position.set(
        0.412 * (1 - pin),
        0.453 + 0.215 * pluck - 0.442 * pin,
        0.136 + 0.124 * pluck - 0.147 * pin,
      )
      medal.rotation.z = tau * pin
      right.set(
        0.188 + 0.224 * reach - 0.412 * pin + 0.23 * release,
        medal.position.y - 0.068 + 0.13 * release,
        0.216 + 0.093 * pluck - 0.124 * pin,
      )
      flash((p - 0.66) / 0.34, 0, 0.221, 0.136, 0.32)
      return {
        right,
        hy: 0.64 * e * (1 - pin),
        hx: e * (0.28 * pin - 0.22 * pluck),
        hz: 0.18 * release * e,
        lift: 0.085 * release * e,
        mouth: pin ? 'grin' : 'round',
      }
    }
  },
  smile(g) {
    const friend = cloud(g),
      sun = group(g),
      flash = sparkles(g, 6)
    ball(sun, gold, 0, 0, 0, 0.119)
    for (let i = 0; i < 10; i++) {
      const ray = group(sun)
      ray.rotation.z = (i * tau) / 10
      ball(ray, gold, 0, 0.161, 0, 0.014, 0.035, 0.021)
    }
    bake(sun)
    return (p, e) => {
      const grin = ease(p, 0.18, 0.34),
        copy = ease(p, 0.408, 0.596),
        rise = ease(p, 0.51, 0.773)
      friend.g.position.set(0.405, 0.382 + 0.072 * copy, 0.04)
      friend.mouth.rotation.z = Math.PI * (1 - copy)
      sun.position.set(0.431, 0.385 + 0.28 * rise, -0.08)
      sun.scale.setScalar(rise)
      sun.rotation.z = p * 3
      flash((p - 0.23) / 0.44, -0.076, 0.397, 0.28, 0.282)
      return {
        x: -0.086 * e,
        hz: 0.18 * grin * e,
        hy: 0.45 * e,
        hx: -0.185 * rise * e,
        lift: 0.144 * grin * e,
        mouth: grin > 0.55 ? 'grin' : 'line',
        mood: grin > 0.55 ? 'happy' : undefined,
      }
    }
  },
  frown(g) {
    const storm = group(g),
      hands = grips()
    for (const s of [-1, 0, 1])
      ball(storm, '#66558c', s * 0.105, 0, 0, 0.131, s ? 0.072 : 0.121, 0.104)
    bake(storm)
    const bolt = group(g)
    stroke(bolt, gold, 0.035)(0, 0, -0.081, -0.113, 0)
    stroke(bolt, gold, 0.035)(-0.091, -0.11, 0.047, -0.095, 0)
    stroke(bolt, gold, 0.035)(0.036, -0.09, -0.065, -0.25, 0)
    bake(bolt)
    const drops = Array.from({ length: 6 }, () => ball(g, blue, 0, 0, 0, 0.012, 0.029, 0.012))
    return (p, e) => {
      const fold = ease(p, 0.11, 0.37),
        rumble = pulse(p, 0.433, 0.548) + pulse(p, 0.568, 0.71)
      storm.position.set(0.134 + 0.018 * rumble * sin(70 * p), 1.098, 0.17)
      storm.scale.setScalar(fold)
      bolt.position.set(0.264, 1.058, 0.21)
      bolt.scale.setScalar(rumble)
      drops.forEach((d, i) => {
        const t = (p * 4 + i * 0.41) % 1
        d.visible = p > 0.33 && p < 0.88
        d.position.set(-0.023 + i * 0.058, 1.035 - 0.344 * t, 0.257)
      })
      hands.left.set(-0.205 + 0.269 * fold, 0.245, 0.245)
      hands.right.set(0.205 - 0.269 * fold, 0.196, 0.216)
      return {
        ...hands,
        hz: -0.16 * e,
        sy: 1 - 0.082 * rumble,
        hx: 0.224 * e - 0.38 * rumble,
        mood: 'angry',
        mouth: 'frown',
        eyesClosed: rumble > 0.84,
      }
    }
  },
}
