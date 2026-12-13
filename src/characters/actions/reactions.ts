import * as T from 'three'
import { bake, ball, box, group } from '../../arcade/common'
import { star } from './festive'

const { sin, cos, PI } = Math
const ease = T.MathUtils.smoothstep
const cream = '#fff9df',
  ink = '#221834'
const sides = [-1, 1]

// The same beats move the top seam, both hands and the actor peeking over it.
export function peek(p: number) {
  return ease(p, 0.54, 0.612) - ease(p, 0.652, 0.703) + ease(p, 0.75, 0.83)
}
function seam(p: number) {
  return (0.558 - 0.237 * peek(p)) * (ease(p, 0.359, 0.477) - ease(p, 0.814, 0.928))
}
function tremble(p: number) {
  return 0.011 * sin(97 * p) * (1 - peek(p))
}
export function blanketHand(point: T.Vector3, p: number, side: number) {
  point.set(0.227 * side + tremble(p), seam(p) + 0.005, 0.293)
  return ease(p, 0.329, 0.39) - ease(p, 0.849, 0.911)
}
export function blanket(g: T.Group) {
  // Sew the stripes along a curved surface so the blanket also wraps
  // around the performer when viewed from the side in a headset.
  const cloth = group(g)
  const fabric = new T.PlaneGeometry(1, 1, 36, 12)
  const points = fabric.attributes.position
  const ripple = (x: number) => 0.323 - 0.151 * x * x + 0.014 * cos(4 * PI * x)
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i) * 2,
      y = points.getY(i) + 0.5
    points.setXYZ(i, x * 0.35, y, ripple(x))
  }
  fabric.computeVertexNormals()
  cloth.add(new T.Mesh(fabric, new T.MeshLambertMaterial({ color: '#554bbf', side: T.DoubleSide })))
  const edging = group(cloth)
  for (let i = 0; i <= 20; i++) {
    const x = i / 10 - 1
    ball(edging, cream, 0.35 * x, 0.972, ripple(x), 0.033, 0.059, 0.033)
    ball(edging, '#80e4ff', 0.35 * x, 0.084, ripple(x), 0.03, 0.047, 0.019)
  }
  bake(edging)
  const motifs = group(cloth)
  for (const [n, y] of [
    [4, 0.36],
    [3, 0.71],
  ]) {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.49
      const patch = star(motifs, x * 0.35, y, ripple(x) + 0.014, 0.043)
      patch.scale.y *= 2
      patch.rotation.y = x * 0.69
      patch.rotation.z = x * 0.44
    }
  }
  bake(motifs)
  const shock = group(g)
  for (const s of sides) {
    box(shock, '#ffd026', 0.303 * s, 0.98, 0, 0.037, 0.171, 0.033).rotation.z = -s * 0.55
    ball(shock, cream, s * 0.239, 0.875, 0, 0.024)
  }
  bake(shock)
  return (p: number) => {
    g.scale.setScalar(1)
    const h = seam(p)
    cloth.visible = h > 0
    cloth.scale.set(ease(h, 0, 0.119), h, 1)
    cloth.position.x = tremble(p)
    shock.visible = p > 0.09 && p < 0.273
    shock.scale.setScalar(0.92 + 0.117 * sin(p * 45))
  }
}

export function anger(g: T.Group) {
  const mark = group(g, 0.19, 0.204, 0.145)
  for (const s of sides)
    for (const d of sides) {
      const corner = group(mark, s * 0.031, d * 0.031, 0)
      box(corner, '#e0192f', 0, d * 0.017, 0, 0.021, 0.053, 0.018)
      box(corner, '#e0192f', s * 0.017, 0, 0, 0.053, 0.021, 0.018)
    }
  bake(mark)
  const clouds = sides.map((s) => {
    const cloud = group(g)
    for (let i = 0; i < 5; i++)
      ball(cloud, cream, 0.038 * cos(i * 1.27), 0.032 * sin(i * 1.27), 0, 0.045)
    ball(cloud, cream, -s * 0.088, -0.043, 0, 0.03)
    ball(cloud, cream, -s * 0.126, -0.072, 0, 0.017)
    return { s, cloud: bake(cloud) }
  })
  return (p: number, e: number) => {
    g.scale.setScalar(1)
    mark.rotation.z = 0.22 * sin(29 * p)
    mark.scale.setScalar(e * (1 + 0.2 * sin(32 * p)))
    for (const { s, cloud } of clouds) {
      const t = ((p + 0.02) * 3) % 1
      cloud.position.set(s * (0.291 + t * 0.173), 0.061 + 0.214 * t, 0)
      cloud.scale.setScalar(e * sin(PI * t))
    }
  }
}

export function sadness(g: T.Group) {
  const drops = sides.map((s) => {
    const drop = group(g)
    ball(drop, '#1fb6ff', 0, 0, 0, 0.026, 0.041, 0.019)
    ball(drop, cream, -0.008, 0.011, 0.017, 0.008)
    return { s, drop: bake(drop) }
  })
  return (p: number, e: number) => {
    g.scale.setScalar(1)
    for (const { s, drop } of drops) {
      const f = (p * 2.72 + (s < 0 ? 0 : 0.43)) % 1
      drop.position.set(s * (0.1 + 0.02 * f), -0.049 - 0.201 * f * f, 0.193)
      drop.scale.setScalar(e * sin(PI * f) * (1 - ease(p, 0.62, 0.728)))
    }
  }
}

export const happyBounce = (p: number) => Math.abs(sin(4 * PI * p))

export function joy(g: T.Group) {
  const smiles = group(g)
  for (const s of sides) {
    const curve = new T.QuadraticBezierCurve3(
      new T.Vector3(-0.044, 0, -0.004),
      new T.Vector3(0, 0.047, 0.016),
      new T.Vector3(0.044, 0, -0.004),
    )
    const lid = new T.Mesh(
      new T.TubeGeometry(curve, 10, 0.008, 6),
      new T.MeshLambertMaterial({ color: ink }),
    )
    lid.position.set(s * 0.1, -0.007, 0.205)
    lid.rotation.y = s * 0.385
    smiles.add(lid)
  }
  bake(smiles)
  const hearts = sides.map((s) => {
    const heart = group(g)
    for (const d of sides)
      ball(heart, '#ff325d', d * 0.03, 0, 0, 0.04, 0.067, 0.03).rotation.z = -d * 0.7
    return { s, heart: bake(heart) }
  })
  const cheeks = group(g)
  for (const s of sides)
    ball(cheeks, '#ff6276', s * 0.127, -0.063, 0.146, 0.039, 0.018, 0.016).rotation.y = s * 0.63
  bake(cheeks)
  return (p: number, e: number) => {
    g.scale.setScalar(1)
    cheeks.visible = e > 0.32
    smiles.visible = happyBounce(p) > 0.84
    for (const { s, heart } of hearts) {
      const f = (p * 2.2 + (s > 0 ? 0 : 0.36)) % 1
      heart.position.set(s * (0.288 + 0.064 * sin(PI * f)), 0.021 + 0.36 * f, 0)
      heart.rotation.z = -s * 0.24
      heart.scale.setScalar(e * sin(PI * f))
    }
  }
}

export function nerves(g: T.Group) {
  const drops = [0, 1, 2].map(() => ball(g, '#27cfff', 0, 0, 0, 0.022))
  return (p: number, e: number) => {
    g.scale.setScalar(1)
    drops.forEach((drop, i) => {
      const t = (p * 2.6 + i / 3) % 1
      const size = e * 0.022 * sin(t * PI)
      drop.position.set(0.19 + 0.133 * t, 0.129 + 0.085 * sin(PI * t) - 0.19 * t, 0.132)
      drop.scale.set(size, 1.77 * size, size)
      drop.rotation.z = 1.17 * (1 - t)
    })
  }
}
