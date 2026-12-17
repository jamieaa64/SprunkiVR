import * as T from 'three'
import { bake, ball, box, cone, disk, group } from '../../arcade/common'
import { clips, quakeFall, quakeLeap, quakeLevel, quakeSteps } from './clips.mjs'
import { type Scenes, arc, cos, cream, ease, gold, ink, pulse, sin, tau, travel } from './story'
import { sparkles } from './showtime'

// Keep the readout still even when the little landscape shakes violently.
// The canvas changes only when the number changes, including when scrubbing.
function instrument(parent: T.Group) {
  const body = group(parent, -0.497, 0.684, 0)
  box(body, ink, 0, 0, 0, 0.392, 0.47, 0.075)
  box(body, '#587697', 0, 0, 0.038, 0.366, 0.447, 0.02)
  bake(body)
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 400
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(new T.PlaneGeometry(0.343, 0.424), new T.MeshBasicMaterial({ map }))
  screen.position.z = 0.051
  body.add(screen)
  const colours = [
    '#55ffe7',
    '#50ffc2',
    '#82f879',
    '#c6fc5e',
    '#ffed42',
    '#ffba40',
    '#ff8e36',
    '#ff6753',
    '#ff4658',
  ]
  let last = 0
  return (level: number) => {
    if (level === last) return
    last = level
    ctx.fillStyle = '#101633'
    ctx.fillRect(0, 0, 320, 400)
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.font = 'bold 54px sans-serif'
    ctx.fillText('RICHTER', 160, 65)
    ctx.fillStyle = colours[level - 1]
    ctx.font = 'bold 242px sans-serif'
    ctx.fillText(String(level), 160, 256)
    ctx.strokeStyle = colours[level - 1]
    ctx.lineWidth = 7
    ctx.beginPath()
    for (let i = 0; i <= 48; i++) {
      const v = (level - 1) * 4.4 * sin(i * 2.24) * sin(i * 0.31)
      ctx.lineTo(18 + i * 5.9, 302 + v)
    }
    ctx.stroke()
    colours.forEach((colour, i) => {
      ctx.fillStyle = i < level ? colour : '#34405a'
      ctx.fillRect(18 + 32 * i, 352, 26, 30)
    })
    map.needsUpdate = true
  }
}

// Both banks share the same broken edge in the x/z plane, so the edges
// interlock again when the performer springs out of the fissure.
function bank(parent: T.Group, side: number) {
  const g = group(parent)
  const edge = new T.Shape()
  edge.moveTo(0, -0.351)
  for (let i = 1; i <= 8; i++)
    edge.lineTo(i === 8 ? 0 : 0.047 * sin(i * 2.26), -0.351 + (0.702 * i) / 8)
  edge.lineTo(0.406 * side, 0.351)
  edge.lineTo(0.51 * side, 0.218)
  edge.lineTo(0.51 * side, -0.228)
  edge.lineTo(0.392 * side, -0.351)
  edge.closePath()
  function layer(y: number, depth: number, color: string) {
    const mesh = new T.Mesh(
      new T.ExtrudeGeometry(edge, { depth, bevelEnabled: false }),
      new T.MeshLambertMaterial({ color }),
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = y
    g.add(mesh)
  }
  layer(0, 0.108, '#8e492d')
  layer(0.105, 0.043, '#72bd44')
  for (let i = 0; i < 5; i++)
    ball(
      g,
      '#ce8254',
      side * (0.063 + 0.073 * i),
      0.054 + 0.019 * sin(i * 4),
      0.344,
      0.029,
      0.016,
      0.012,
    )
  if (side > 0) {
    disk(g, '#794729', 0.374, 0.239, -0.136, 0.031, 0.196)
    for (let i = 0; i < 3; i++)
      cone(
        g,
        i === 0 ? '#176c52' : '#27ae60',
        0.374,
        0.344 + 0.087 * i,
        -0.136,
        0.114 - 0.022 * i,
        0.188,
      )
  }
  return bake(g)
}

export const geology: Scenes = {
  Earthquake(g) {
    const draw = instrument(g)
    const banks = [bank(g, -1), bank(g, 1)]
    const chasm = box(g, '#251634', 0, 0.049, 0, 0.61, 0.022, 0.688)
    const rubble = Array.from({ length: 10 }, (_, i) =>
      ball(g, i % 2 ? '#a36339' : '#df9661', 0, 0, 0, 0.021 + (i % 3) * 0.009),
    )
    const question = group(g, 0.278, 0.801, 0.092)
    for (let i = 0; i <= 16; i++) {
      const a = -0.46 + i * 0.219
      ball(question, ink, 0.064 * cos(a), 0.051 + 0.062 * sin(a), 0, 0.019)
    }
    box(question, ink, 0.036, 0.014, 0, 0.036, 0.088, 0.036).rotation.z = -0.81
    ball(question, ink, 0, -0.081, 0, 0.023)
    bake(question)
    const duration = clips.get('Earthquake')!.duration
    const sparks = sparkles(g, 9)
    return (p) => {
      const t = duration * p,
        level = quakeLevel(t)
      draw(level)
      const appear = ease(t, 0, 0.21) - ease(t, 7.65, 8)
      g.scale.setScalar(appear)
      question.visible = t < 1
      question.scale.setScalar(ease(t, 0.19, 0.32) - ease(t, 0.84, 1))
      const ninth = quakeSteps[8]
      const split = ease(t, ninth, quakeFall + 0.12) - ease(t, quakeLeap + 0.25, quakeLeap + 0.63)
      const drop = ease(t, quakeFall, quakeFall + 0.4) - ease(t, quakeLeap, quakeLeap + 0.274)
      const leap = arc(travel(t, quakeLeap + 0.052, 7.534))
      const land = pulse(t, 7.49, 7.705)
      const strength = ((level - 1) / 8) ** 1.38 * (1 - ease(t, 5.98, 6.38))
      const shake = strength * (sin(43 * t) + 0.54 * sin(64 * t))
      banks.forEach((b, i) => {
        const s = i ? 1 : -1
        b.position.x = 0.016 * shake + s * (0.245 * split + 0.023 * strength)
        b.position.y = 0.029 * strength * sin(t * 37 + s) + 0.039 * split
        b.rotation.z = s * 0.075 * split + 0.045 * shake
      })
      chasm.visible = level > 1 && t < 7.3
      chasm.scale.x = 0.14 + 0.47 * split
      rubble.forEach((pebble, i) => {
        const side = i % 2 ? 1 : -1
        const jump = arc((t * 3 + i * 0.21) % 1)
        pebble.position.set(
          side * (0.26 + (i % 5) * 0.05 + 0.245 * split),
          0.155 + (0.064 + 0.221 * jump) * strength + 0.135 * split * jump,
          0.228 * cos(i * 4),
        )
      })
      sparks((t - quakeLeap - 0.12) / 0.83, 0, 0.428, 0.222, 0.408)
      const size = 1 - drop
      return {
        x: 0.074 * shake,
        y: 0.148 * appear + 0.105 * strength * Math.abs(sin(t * 22)) - 0.223 * drop + 0.437 * leap,
        sx: size * (1 + 0.147 * land),
        sy: size * (1 - 0.11 * strength - 0.24 * land),
        rz: 0.245 * shake + 0.212 * leap,
        hz: -0.199 * pulse(t, 0.133, 1) + 0.13 * shake,
        hx: 0.39 * pulse(t, 5.54, 6.13) - 0.254 * leap,
        hy: -0.32 * pulse(t, 0.32, 2.42),
        lift: strength * 0.329 + 0.391 * leap,
        spread: strength * 0.146 + 0.093 * leap,
        roll: 0.78 * shake,
        mouth: t > quakeLeap ? 'grin' : level > 3 ? 'round' : 'line',
        mood: t > quakeLeap ? 'happy' : level > 4 ? 'scared' : undefined,
      }
    }
  },
  Volcano(g) {
    const peak = group(g)
    const profile = [
      [0.55, 0],
      [0.42, 0.099],
      [0.256, 0.294],
      [0.177, 0.426],
      [0.119, 0.433],
      [0.104, 0.331],
      [0, 0.322],
    ]
    peak.add(
      new T.Mesh(
        new T.LatheGeometry(
          profile.map(([x, y]) => new T.Vector2(x, y)),
          13,
        ),
        new T.MeshLambertMaterial({ color: '#67415a', flatShading: true }),
      ),
    )
    for (let i = 0; i < 13; i++) {
      const a = (tau * i) / 13
      ball(peak, '#9d5b46', 0.374 * cos(a), 0.103, 0.374 * sin(a), 0.115, 0.159, 0.105).rotation.z =
        -0.59 * cos(a)
    }
    disk(peak, '#ff4721', 0, 0.424, 0, 0.168, 0.028)
    disk(peak, gold, 0, 0.44, 0, 0.145, 0.013)
    bake(peak)
    const flows = Array.from({ length: 7 }, (_, i) => {
      const flow = group(peak)
      for (let j = 0; j < 11; j++) {
        const y = 0.036 * j,
          r = 0.165 + 0.57 * y + 0.756 * y * y
        const a = ((i + 0.5) * tau) / 7 + 0.061 * sin(1.5 * j + i)
        ball(flow, '#f43c13', r * cos(a), -y, r * sin(a), 0.046)
        ball(flow, '#ffac15', (r + 0.028) * cos(a), -y, (r + 0.028) * sin(a), 0.026)
      }
      flow.position.y = 0.426
      return bake(flow)
    })
    const rock = group(g)
    ball(rock, '#3f3049', 0, 0, 0, 0.194, 0.073, 0.168)
    ball(rock, '#856278', -0.039, 0.037, 0, 0.142, 0.048, 0.126)
    bake(rock)
    const plume = Array.from({ length: 19 }, (_, i) =>
      ball(g, [gold, '#ff5a1a', '#ff3020'][i % 3], 0, 0, 0, 1),
    )
    const smoke = Array.from({ length: 7 }, () => ball(g, '#ffefdf', 0, 0, 0, 1))
    return (p) => {
      const rise = ease(p, 0.062, 0.38) - ease(p, 0.615, 0.9)
      const launch = arc(travel(p, 0.405, 0.821))
      const size = 1 - 0.29 * rise - 0.16 * launch
      const rumble = pulse(p, 0.129, 0.41)
      const x = 0.023 * rumble * sin(p * 193) + 0.117 * launch * sin(tau * p * 2)
      const height = 0.451 * rise + 0.329 * launch
      peak.scale.set(1, rise, 1)
      peak.visible = rise > 0
      flows.forEach((flow, i) =>
        flow.scale.setScalar(ease(p, 0.235 + 0.018 * i, 0.421 + 0.019 * i)),
      )
      rock.position.set(x, height, 0)
      rock.rotation.z = 0.168 * launch * sin(p * tau * 2)
      rock.scale.setScalar(rise + launch * 0.39)
      plume.forEach((drop, i) => {
        const t = travel(p, 0.367 + (i % 7) * 0.028, 0.731 + (i % 5) * 0.044)
        const a = 2.4 * i,
          r = 0.096 + 0.561 * t
        drop.position.set(
          r * cos(a),
          0.435 * rise * (1 - t) + (0.474 + 0.089 * (i % 5)) * arc(t),
          r * sin(a),
        )
        drop.scale.setScalar((0.036 + 0.008 * (i % 3)) * arc(t))
        drop.visible = t > 0 && t < 1
      })
      smoke.forEach((cloud, i) => {
        const t = travel(p, 0.199 + 0.035 * i, 0.55 + 0.049 * i)
        cloud.position.set((i % 2 ? 1 : -1) * (0.11 + 0.445 * t), 0.35 * rise + 0.561 * t, -0.156)
        cloud.scale.setScalar(0.124 * arc(t))
        cloud.visible = t > 0 && t < 1
      })
      return {
        x,
        y: height + 0.077 * rise,
        sx: size,
        sy: size,
        rz: rock.rotation.z,
        hx: 0.311 * rumble - 0.161 * launch,
        lift: 0.49 * launch,
        spread: 0.113 * launch,
        mouth: p < 0.6 ? 'round' : 'grin',
        mood: p > 0.61 ? 'happy' : undefined,
      }
    }
  },
}
