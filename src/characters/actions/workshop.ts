import * as T from 'three'
import { ball, bake, box, cone, disk, group, vec } from '../../arcade/common'
import { star } from './festive'
import { sparkles } from './showtime'
import {
  type Scenes,
  arc,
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
  stroke,
  tau,
  travel,
  violet,
} from './story'

function chalkboard(writing: boolean): Scenes[string] {
  return (g) => {
    const board = group(g, 0.296, 0.357, 0.155)
    for (const s of [-1, 1]) box(board, gold, 0.188 * s, -0.184, 0, 0.042, 0.34, 0.04)
    box(board, violet, 0, 0, 0, 0.56, 0.45, 0.057)
    box(board, '#1b4663', 0, 0, 0.03, 0.511, 0.396, 0.018)
    bake(board)
    const pen = group(g)
    cone(pen, cream, 0, 0.034, 0, 0.033, 0.07).rotation.z = Math.PI
    disk(pen, gold, 0, 0.15, 0, 0.033, 0.173)
    disk(pen, pink, 0, 0.244, 0, 0.034, 0.042)
    pen.rotation.set(1.3, 0, 0.55)
    bake(pen)
    const drawing = group(g, 0.296, 0.357, 0.212)
    const points = Array.from({ length: 11 }, (_, i) => {
      const r = i % 2 ? 0.078 : 0.172
      return [r * sin((i * tau) / 10), r * cos((i * tau) / 10)]
    })
    const segments = writing
      ? [
          [-0.156, 0.119, -0.156, -0.119],
          [-0.038, 0.119, -0.038, -0.119],
          [-0.156, 0, -0.038, 0],
          [0.044, 0.119, 0.162, 0.119],
          [0.103, 0.119, 0.103, -0.119],
          [0.044, -0.119, 0.162, -0.119],
        ]
      : points.slice(1).map((point, i) => [...points[i], ...point])
    const lines = segments.map(() => stroke(drawing, writing ? mint : gold, 0.023))
    const prize = star(g, 0, 0, 0, 0.16),
      right = vec()
    const sparkle = sparkles(g, 6)
    return (p, e) => {
      const t = travel(p, 0.135, 0.632) * segments.length,
        pop = ease(p, 0.64, 0.85)
      segments.forEach(([x, y, u, v], i) => {
        const lift = writing && i > 0 ? 0.31 : 0
        const f = travel(t, i + lift, i + 1),
          xx = x + (u - x) * f,
          yy = y + (v - y) * f
        lines[i](x, y, xx, yy, 0)
        if (i !== Math.min(Math.floor(t), segments.length - 1)) return
        pen.position.set(xx + 0.296, yy + 0.357 - 0.2 * pop, 0.22)
        if (t < i + lift) {
          const move = ease(t, i, i + lift),
            previous = segments[i - 1]
          pen.position.x += (previous[2] - x) * (1 - move)
          pen.position.y += (previous[3] - y) * (1 - move)
          pen.position.z += 0.052 * arc(move)
        }
      })
      right.copy(pen.position).addScaledVector(pen.up, 0.016)
      right.x -= 0.061
      right.z += 0.106
      pen.scale.setScalar(1 - pop)
      drawing.position.set(0.296 - 0.14 * pop, 0.357 + 0.597 * pop, 0.212 + 0.11 * pop)
      drawing.rotation.z = 0.14 * sin(pop * tau)
      drawing.visible = writing || pop < 0.03
      prize.visible = !writing && pop >= 0.03
      prize.position.copy(drawing.position)
      prize.rotation.z = tau * pop
      sparkle((p - 0.665) / 0.33, 0.21, 0.86, 0.2, 0.32)
      return {
        x: -0.213 * e,
        hy: 0.62 * e,
        hx: e * (0.41 - pen.position.y * 0.6 - 0.62 * pop),
        right,
        hz: 0.074 * sin(2 * t),
        mouth: pop > 0.28 ? 'grin' : 'line',
      }
    }
  }
}

export const workshop: Scenes = {
  draw: chalkboard(false),
  write: chalkboard(true),
  paint(g) {
    const ends = [cloud(g).g, cloud(g).g],
      brush = group(g)
    box(brush, violet, 0, -0.141, 0, 0.051, 0.205, 0.047)
    box(brush, gold, 0, -0.054, 0, 0.125, 0.063, 0.058)
    box(brush, pink, 0, -0.012, 0, 0.116, 0.051, 0.049)
    bake(brush)
    // Reveal the six arcs by advancing their triangle ranges with the brush.
    const steps = 96
    const bands = rainbow.map((color, i) => {
      const r = 0.624 - 0.03 * i
      const arc = new T.RingGeometry(r - 0.031, r, steps, 1, 0, Math.PI)
      const mesh = new T.Mesh(arc, new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
      mesh.position.set(0, 0.421, -0.17)
      mesh.scale.x = -1
      g.add(mesh)
      return arc
    })
    const right = vec()
    return (p, e) => {
      const t = ease(p, 0.14, 0.72),
        a = Math.PI * t
      for (const band of bands) band.setDrawRange(0, 6 * Math.round(steps * t))
      ends.forEach((end, i) => {
        end.position.set(i ? 0.532 : -0.532, 0.417, -0.136)
        end.scale.setScalar(0.72 * ease(p, i ? 0.67 : 0, i ? 0.79 : 0.17))
      })
      brush.position.set(-0.55 * cos(a), 0.417 + 0.55 * sin(a), 0.142)
      brush.rotation.z = Math.PI / 2 - a
      right.set(-0.433 * cos(a), 0.417 + 0.433 * sin(a), 0.155)
      return {
        x: -0.129 * cos(a) * e,
        y: 0.068 * sin(a),
        hy: -0.59 * cos(a) * e,
        hx: -0.46 * sin(a),
        right,
        lift: 0.144 * e,
        spread: 0.089 * e,
        mouth: 'grin',
      }
    }
  },
  read(g) {
    const book = group(g, 0, 0.219, 0.276),
      hands = grips()
    for (const s of [-1, 1]) {
      const half = group(book)
      box(half, violet, s * 0.133, 0, 0, 0.275, 0.231, 0.032)
      box(half, cream, s * 0.13, 0, -0.023, 0.252, 0.21, 0.027)
      for (let i = 0; i < 3; i++)
        box(half, gold, s * 0.13, 0.054 - i * 0.046, 0.021, 0.142, 0.014, 0.009)
      half.rotation.y = -s * 0.31
    }
    bake(book)
    const page = group(book)
    box(page, cream, 0.12, 0, 0, 0.24, 0.203, 0.019)
    const castle = group(g)
    for (const s of [-1, 0, 1]) {
      const h = s ? 0.134 : 0.213
      box(castle, cream, 0.132 * s, h / 2, 0, 0.133, h, 0.102)
      cone(castle, pink, 0.132 * s, h + 0.06, 0, 0.098, 0.146)
      box(castle, violet, 0.132 * s, 0.048, 0.054, 0.041, 0.072, 0.012)
    }
    bake(castle)
    const magic = sparkles(g, 6)
    return (p, e) => {
      const turn = ease(p, 0.36, 0.54),
        rise = ease(p, 0.48, 0.77)
      const scan = sin(tau * p * 2) * (1 - turn)
      page.rotation.y = -0.32 + 3.78 * turn
      book.position.x = 0.316 * rise
      book.rotation.x = 0.29
      castle.position.set(book.position.x, 0.306, 0.263)
      castle.scale.setScalar(rise + 0.108 * pulse(p, 0.68, 0.82))
      magic((p - 0.56) / 0.43, 0.316, 0.54, 0.255, 0.296)
      hands.left.set(book.position.x - 0.238, 0.203, 0.369)
      hands.right.set(
        book.position.x + 0.238 - 0.235 * pulse(p, 0.32, 0.53),
        0.203 + 0.127 * pulse(p, 0.32, 0.53),
        0.369,
      )
      return {
        ...hands,
        x: -0.114 * rise * e,
        hx: (0.43 - 0.31 * rise) * e,
        hy: (0.286 * scan + 0.62 * rise) * e,
        mouth: rise > 0.27 ? 'round' : 'smile',
      }
    }
  },
  build(g) {
    const pieces = [blue, pink, gold, mint].map((color, i) => {
      const block = group(g)
      if (i === 3) cone(block, color, 0, 0.026, 0, 0.18, 0.182, 0.18).rotation.y = 0.4
      else {
        box(block, color, 0, 0, 0, 0.246, 0.165, 0.202)
        if (i === 2)
          for (const s of [-1, 1]) ball(block, ink, s * 0.052, 0, 0.106, 0.016, 0.032, 0.01)
        else star(block, 0, 0, 0.105, 0.052)
      }
      return bake(block)
    })
    const right = vec(),
      previous = vec(),
      offset = vec(-0.087, 0, 0.115)
    return (p, e) => {
      pieces.forEach((piece, i) => {
        const t = ease(p, 0.099 + i * 0.16, 0.211 + i * 0.16),
          lift = arc(t)
        piece.position.set(0.036 + 0.32 * t, 0.087 + 0.168 * i * t + 0.162 * lift, 0.29 - 0.19 * t)
        piece.scale.setScalar(ease(p, 0.03 + i * 0.16, 0.1 + i * 0.16))
        if (i === 3) {
          const tip = pulse(p, 0.742, 0.91)
          piece.position.y += 0.125 * tip
          piece.rotation.z = -0.46 * tip
        }
        if (i === Math.min(3, Math.max(0, Math.floor((p - 0.051) / 0.16)))) {
          right.set(piece.position.x - 0.087, piece.position.y, piece.position.z + 0.115)
          if (i > 0)
            right.lerp(
              previous.copy(pieces[i - 1].position).add(offset),
              1 - ease(p, 0.051 + i * 0.16, 0.099 + i * 0.16),
            )
        }
      })
      const done = ease(p, 0.696, 0.77)
      right.y -= 0.318 * done
      right.x -= 0.146 * done
      return {
        x: -0.135 * e,
        right,
        hy: 0.52 * e,
        hx: (0.44 - right.y) * e,
        hz: 0.24 * pulse(p, 0.76, 0.96),
        mouth: done ? 'grin' : 'line',
      }
    }
  },
  make(g) {
    const bowl = group(g, 0, 0.156, 0.323),
      spoon = group(g),
      cake = group(g),
      hands = grips()
    ball(bowl, blue, 0, -0.03, 0, 0.215, 0.122, 0.164)
    disk(bowl, cream, 0, 0.025, 0, 0.219, 0.038, 0.167)
    disk(bowl, '#a75739', 0, 0.046, 0, 0.19, 0.013, 0.144)
    bake(bowl)
    disk(spoon, gold, 0, 0.087, 0, 0.015, 0.23)
    ball(spoon, gold, 0, 0, 0, 0.041, 0.063, 0.024)
    bake(spoon)
    disk(cake, violet, 0, 0, 0, 0.13, 0.155)
    for (let i = 0; i < 10; i++)
      ball(cake, pink, 0.108 * cos((i * tau) / 10), 0.081, 0.108 * sin((i * tau) / 10), 0.055)
    ball(cake, cream, 0, 0.119, 0, 0.135, 0.081, 0.135)
    ball(cake, '#e32252', 0, 0.217, 0, 0.046)
    bake(cake)
    const sparks = sparkles(g, 8)
    return (p, e) => {
      const a = tau * 3 * ease(p, 0.059, 0.527),
        launch = travel(p, 0.51, 0.82)
      const out = ease(p, 0.428, 0.54)
      spoon.position.set(0.086 * cos(a) + 0.21 * out, 0.2 + 0.09 * out, 0.321 + 0.07 * sin(a))
      spoon.rotation.z = -0.36
      hands.right.copy(spoon.position)
      hands.right.x += 0.056
      hands.right.y += 0.148
      hands.left.set(-0.219, 0.151, 0.325)
      cake.position.set(0.373 * launch, 0.17 + 0.13 * launch + 0.714 * arc(launch), 0.29)
      cake.rotation.z = -tau * launch
      cake.scale.setScalar(ease(p, 0.503, 0.596))
      sparks((p - 0.526) / 0.395, 0, 0.27, 0.35, 0.432)
      return {
        ...hands,
        sy: 1 - 0.26 * arc(launch),
        hx: e * (0.345 - 0.65 * arc(launch)),
        hy: 0.58 * launch * e,
        hz: 0.066 * e * sin(a),
        mouth: launch > 0 && launch < 1 ? 'round' : 'grin',
      }
    }
  },
}
