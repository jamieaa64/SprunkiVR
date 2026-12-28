import * as T from 'three'
import type { Walker } from '../day'
import { ball, bake, box, group, vec } from '../../arcade/common'

export const ink = '#32234f',
  gold = '#ffbf25',
  cream = '#fff8df',
  pink = '#ff427b',
  mint = '#20d5ae',
  blue = '#28bafb',
  violet = '#8154df'
export const rainbow = [pink, '#ff793b', gold, mint, blue, violet]
export const { sin, cos, PI } = Math
export const tau = 2 * PI
export const ease = T.MathUtils.smoothstep
export const travel = (p: number, a: number, b: number) =>
  T.MathUtils.clamp((p - a) / (b - a), 0, 1)
export const arc = (t: number) => 4 * t * (1 - t)
export const pulse = (p: number, a: number, b: number) => sin(PI * travel(p, a, b))

// Each scene samples its props and the actor from the same normalised time.
// The two grip points are in stage space, even when the body turns or ducks.
export type Motion = {
  x?: number
  y?: number
  z?: number
  coveredLimbs?: boolean
  sx?: number
  sy?: number
  ry?: number
  rz?: number
  hx?: number
  hy?: number
  hz?: number
  step?: number
  stride?: number
  forward?: number
  stance?: number
  slide?: number
  heel?: number
  leftPalm?: number
  rightPalm?: number
  spread?: number
  lift?: number
  roll?: number
  left?: T.Vector3
  right?: T.Vector3
  mouth?: Walker['mouth']
  mood?: Walker['mood']
  eyesClosed?: boolean
}
export type Scenes = Record<string, (g: T.Group) => (p: number, e: number) => Motion>

export function cloud(parent: T.Group) {
  const g = group(parent)
  for (const s of [-1, 0, 1])
    ball(g, cream, s * 0.108, s ? 0 : 0.036, 0, 0.106, s ? 0.08 : 0.123, 0.082)
  for (const s of [-1, 1]) {
    ball(g, ink, s * 0.045, 0.03, 0.078, 0.011, 0.018, 0.009)
    ball(g, pink, s * 0.075, 0.002, 0.075, 0.02, 0.01, 0.008)
  }
  bake(g)
  const mouth = group(g, 0, 0, 0.083)
  for (let i = -3; i <= 3; i++) ball(mouth, ink, 0.009 * i, -0.016 + 0.0015 * i * i, 0, 0.006)
  bake(mouth)
  return { g, mouth }
}

export function bush(parent: T.Group, x: number, y: number, z: number) {
  const g = group(parent, x, y, z)
  for (const s of [-1, 0, 1]) {
    ball(g, '#138761', s * 0.15, 0.108, 0, 0.155, s ? 0.127 : 0.207, 0.11)
    ball(g, '#41d580', s * 0.15, 0.14, 0.03, 0.147, s ? 0.118 : 0.199, 0.096)
    ball(g, pink, s * 0.15, 0.145 + 0.056 * cos(5 * s), 0.127, 0.023)
    ball(g, cream, s * 0.15 - 0.006, 0.153 + 0.056 * cos(5 * s), 0.145, 0.007)
  }
  return bake(g)
}

// A unit stroke can extend from its start point without rebuilding geometry.
export function stroke(g: T.Group, colour: string, width: number) {
  const line = box(g, colour, 0, 0, 0, 1, width, width)
  return (x: number, y: number, endX: number, endY: number, z: number) => {
    const dx = endX - x,
      dy = endY - y
    line.position.set(x + dx / 2, y + dy / 2, z)
    line.rotation.z = Math.atan2(dy, dx)
    line.scale.x = Math.hypot(dx, dy)
    line.visible = line.scale.x > 0.0001
  }
}

export function ring(parent: T.Group, colour: string, r: number, w: number) {
  const hoop = new T.Mesh(
    new T.TorusGeometry(r, w, 7, 32),
    new T.MeshLambertMaterial({ color: colour }),
  )
  parent.add(hoop)
  return hoop
}

export function grips() {
  return { left: vec(), right: vec() }
}
