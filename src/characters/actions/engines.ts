import { bake, ball, box, cone, disk, group, vec } from '../../arcade/common'
import {
  type Scenes,
  arc,
  blue,
  cos,
  cream,
  ease,
  gold,
  ink,
  pink,
  pulse,
  ring,
  sin,
  tau,
  travel,
} from './story'

const red = '#d92131',
  iron = '#292d40',
  steel = '#8b98ba',
  white = '#f8f9ff'
const sides = [-1, 1]

export const engines: Scenes = {
  'Steam engine'(g) {
    const loco = group(g)
    const body = group(loco)
    box(body, iron, 0, 0.255, 0, 1.242, 0.094, 0.41)
    box(body, red, 0, 0.305, 0, 1.27, 0.058, 0.437)
    // Cab and the open side window.
    box(body, red, -0.373, 0.43, 0, 0.501, 0.227, 0.393)
    for (const s of sides) {
      box(body, red, -0.373 + s * 0.237, 0.688, 0, 0.04, 0.571, 0.392)
      box(body, gold, -0.373 + s * 0.208, 0.741, 0.197, 0.017, 0.434, 0.021)
    }
    box(body, iron, -0.373, 0.976, 0, 0.613, 0.066, 0.493)
    ball(body, red, -0.373, 1, 0, 0.302, 0.064, 0.248)
    box(body, gold, -0.373, 0.512, 0.202, 0.456, 0.021, 0.031)
    // Brass hoops around the boiler, a flared funnel and a whistle.
    disk(body, red, 0.213, 0.47, 0, 0.176, 0.688).rotation.z = Math.PI / 2
    disk(body, iron, 0.518, 0.47, 0, 0.184, 0.148).rotation.z = Math.PI / 2
    for (const x of [-0.063, 0.112, 0.299, 0.424, 0.582])
      disk(body, gold, x, 0.47, 0, 0.188, 0.026).rotation.z = Math.PI / 2
    ball(body, iron, 0.598, 0.471, 0, 0.051, 0.169, 0.17)
    ball(body, cream, 0.642, 0.479, 0, 0.027, 0.057, 0.057)
    disk(body, iron, 0.485, 0.722, 0, 0.065, 0.242)
    cone(body, iron, 0.485, 0.788, 0, 0.111, 0.133).rotation.x = Math.PI
    disk(body, gold, 0.485, 0.849, 0, 0.113, 0.026)
    disk(body, gold, 0.069, 0.684, 0, 0.046, 0.173)
    ball(body, gold, 0.069, 0.777, 0, 0.06)
    for (const s of sides)
      disk(body, iron, 0.641, 0.267, s * 0.141, 0.053, 0.069).rotation.z = Math.PI / 2
    bake(body)
    const wheels = sides.map((s) => {
      const hubs = [-0.446, -0.146, 0.154, 0.454].map((x) => {
        const rim = group(loco, x, 0.164, s * 0.211)
        disk(rim, iron, 0, 0, 0, 0.148, 0.067).rotation.x = Math.PI / 2
        ring(rim, red, 0.113, 0.018).position.z = s * 0.034
        for (let j = 0; j < 4; j++)
          box(rim, red, 0, 0, s * 0.034, 0.227, 0.018, 0.024).rotation.z = (j * tau) / 8
        ball(rim, gold, 0, 0, 0.047 * s, 0.041)
        return bake(rim)
      })
      const rod = group(loco)
      box(rod, steel, 0, 0, 0, 0.931, 0.038, 0.024)
      for (const h of hubs) ball(rod, cream, h.position.x, 0, 0.013 * s, 0.021)
      bake(rod)
      return { hubs, rod, s }
    })
    const cord = box(loco, gold, -0.206, 0.843, 0.204, 0.012, 1, 0.012)
    const hand = vec()
    const steam = Array.from({ length: 9 }, (_, i) => {
      const puff = group(loco)
      for (const s of [-1, 0, 1])
        ball(puff, i % 2 ? cream : white, s * 0.073, s === 0 ? 0.043 : 0, 0, 0.091)
      return bake(puff)
    })
    const track = group(g)
    for (const s of sides) box(track, steel, 0, 0.016, 0.199 * s, 1.42, 0.027, 0.023)
    bake(track)
    return (p, e) => {
      const t = travel(p, 0.225, 0.874),
        speed = arc(t)
      const angle = -0.36 - 0.122 * sin(tau * t)
      const spin = -tau * 4.5 * ease(t, 0, 1)
      const tug = pulse(p, 0.117, 0.28)
      const bob = 0.012 * speed * Math.abs(sin(spin))
      loco.rotation.y = track.rotation.y = angle
      loco.position.set(0.103 * (t - 0.5), bob, 0)
      wheels.forEach(({ hubs, rod, s }) => {
        for (const hub of hubs) hub.rotation.z = spin
        rod.position.set(0.068 * cos(spin), 0.164 + 0.068 * sin(spin), s * 0.29)
      })
      cord.scale.y = 0.156 + 0.154 * tug
      cord.position.y = 0.95 - 0.5 * cord.scale.y
      hand
        .set(-0.206, 0.95 - cord.scale.y, 0.225)
        .applyQuaternion(loco.quaternion)
        .add(loco.position)
      steam.forEach((puff, i) => {
        const f = travel(p, 0.187 + i * 0.068, 0.428 + i * 0.068)
        puff.visible = f > 0 && f < 1
        puff.scale.setScalar(0.764 * arc(f))
        puff.position.set(0.485 - 0.657 * f * f, 0.868 + 0.455 * f, 0.034 * sin(i + f * tau))
      })
      const size = 1 - 0.422 * e
      return {
        x: e * (loco.position.x - 0.401 * cos(angle) + 0.103 * sin(angle)),
        y: e * (0.427 + bob),
        z: e * (0.401 * sin(angle) + 0.103 * cos(angle)),
        sx: size,
        sy: size,
        right: hand,
        ry: 0.224 * e,
        hy: -0.227 * e,
        hz: 0.085 * sin(spin),
        mouth: tug > 0 ? 'round' : 'grin',
      }
    }
  },
  Monorail(g) {
    // A suspended skyline scrolls behind the single raised guide beam.
    const sky = Array.from({ length: 9 }, (_, i) => {
      const tower = group(g)
      const h = 0.16 + (i % 4) * 0.094
      box(tower, i % 2 ? '#7186bd' : '#515884', 0, h / 2, 0, 0.123, h, 0.091)
      box(tower, steel, 0, h, 0, 0.093, 0.044, 0.065)
      for (let j = 0; j < 2 + (i % 4); j++)
        for (const s of sides)
          box(
            tower,
            (i + j) % 3 ? gold : cream,
            s * 0.029,
            0.055 + j * 0.062,
            0.048,
            0.026,
            0.035,
            0.007,
          )
      return bake(tower)
    })
    const bridge = group(g)
    box(bridge, steel, 0, 0.344, 0, 1.516, 0.117, 0.161)
    box(bridge, ink, 0, 0.396, 0, 1.54, 0.045, 0.169)
    bake(bridge)
    const pillars = [0, 1, 2].map(() => {
      const pier = group(g)
      box(pier, steel, 0, 0.14, 0, 0.067, 0.288, 0.105)
      box(pier, ink, 0, 0.028, 0, 0.151, 0.055, 0.143)
      for (const s of sides)
        box(pier, steel, 0.053 * s, 0.226, 0, 0.046, 0.179, 0.088).rotation.z = -s * 0.67
      return bake(pier)
    })
    const pod = group(g)
    ball(pod, white, 0, 0, 0, 0.656, 0.144, 0.239)
    box(pod, white, -0.069, 0.043, 0, 0.843, 0.208, 0.429)
    ball(pod, white, 0.383, 0.043, 0, 0.321, 0.139, 0.221)
    ball(pod, blue, 0.327, 0.077, 0, 0.353, 0.028, 0.246)
    box(pod, pink, -0.091, 0.037, 0, 0.776, 0.046, 0.482)
    box(pod, ink, -0.118, -0.105, 0, 0.788, 0.089, 0.273)
    box(pod, ink, -0.128, 0.281, -0.157, 0.744, 0.316, 0.067)
    for (const s of sides) {
      box(pod, white, -0.124 + s * 0.213, 0.292, 0, 0.044, 0.427, 0.387)
      ball(pod, cream, 0.599, 0.037, s * 0.116, 0.069, 0.029, 0.048)
    }
    ball(pod, ink, 0.346, 0.254, 0, 0.289, 0.153, 0.197).rotation.z = -0.449
    ball(pod, '#2585bf', 0.338, 0.264, 0.054, 0.248, 0.117, 0.18).rotation.z = -0.449
    for (const s of sides)
      box(pod, white, 0.352 + s * 0.028, 0.287, 0.232, 0.013, 0.112, 0.007).rotation.z = -0.41
    ball(pod, ink, -0.469, 0.252, 0, 0.193, 0.168, 0.191)
    ball(pod, white, -0.137, 0.472, 0, 0.473, 0.064, 0.242)
    bake(pod)
    const wave = vec()
    return (p, e) => {
      const t = travel(p, 0.105, 0.892),
        glide = ease(t, 0, 1),
        speed = arc(t)
      sky.forEach((tower, i) => {
        const u = (i / 9 + 0.695 * glide) % 1
        tower.position.set(0.746 - 1.492 * u, 0, -0.507)
        tower.scale.y = 0.414 + 0.848 * arc(u)
      })
      pillars.forEach((pillar, i) => {
        const u = (i / 3 + 2 * glide) % 1
        pillar.position.x = 0.735 - 1.47 * u
        pillar.scale.x = ease(u, 0, 0.055) * (1 - ease(u, 0.945, 1))
      })
      const x = 0.094 * (glide - 0.5),
        y = 0.543 + 0.015 * sin(tau * 2 * t)
      pod.position.set(x, y, 0)
      pod.rotation.y = -0.19 * speed
      const size = 1 - 0.479 * e
      wave.set(x + 0.014 + 0.033 * sin(tau * 4 * t), y + 0.159 + 0.165 * speed, 0.218)
      return {
        x: (x - 0.124) * e,
        y: e * (y + 0.042),
        sx: size,
        sy: size,
        right: wave,
        hz: 0.16 * sin(tau * t),
        hx: 0.359 * pulse(p, 0.245, 0.627),
        mouth: 'grin',
      }
    }
  },
}
