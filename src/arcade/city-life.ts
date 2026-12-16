import * as T from 'three'
import { createHero, createCompanion } from '../characters'
import { bake, box, group, disk, vec } from './common'
import { attractions } from './districts.mjs'
import type { town } from './town.mjs'

const plaques = new Map<string, T.SpriteMaterial>()
export function plaqueMaterial(text: string) {
  let mat = plaques.get(text)
  if (!mat) {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 96
    const c = canvas.getContext('2d')!
    c.fillStyle = '#fffdef'
    c.strokeStyle = '#25304e'
    c.lineWidth = 8
    c.beginPath()
    c.roundRect(6, 6, 244, 84, 38)
    c.fill()
    c.stroke()
    c.font = '600 54px Fredoka,sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#263052'
    c.fillText(text, 128, 50, 214)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    mat = new T.SpriteMaterial({ map, depthWrite: false })
    plaques.set(text, mat)
  }
  return mat
}
export function sign(text: string) {
  const sprite = new T.Sprite(plaqueMaterial(text))
  sprite.scale.set(0.98, 0.37, 1)
  return sprite
}
export function occupancy(model: ReturnType<typeof town>, i: number) {
  const type = model.cells[i].type
  const count = (field: 'home' | 'job' | 'play') =>
    model.stats.roster.filter((w: { home: number; job: number; play: number }) => w[field] === i).length
  if (type === 'home') {
    const n = count('home')
    return '👤'.repeat(n) + '🛏'.repeat((model.stats.upgrades.has(i) ? 3 : 2) - n)
  }
  if (type === 'shop') return '💼 ' + count('job') + '/3'
  return '🎟 ' + count('play') + '/' + attractions[type as keyof typeof attractions].seats
}
export function guests(world: T.Group) {
  const e = createHero('E'),
    j = createHero('J'),
    pet = createCompanion()
  world.add(e.root, j.root, pet.root)
  // Walk along the seams between plots so new buildings never cover the trio.
  const path = (t: number, offset = 0) => {
    const d = ((t % 24) + 24) % 24
    const x = 3.5 + offset,
      z = 2.5 + offset
    if (d < 7) return vec(x * ((2 * d) / 7 - 1), 0.08, z)
    if (d < 12) return vec(x, 0.08, z * (1 - (2 * (d - 7)) / 5))
    if (d < 19) return vec(x * (1 - (2 * (d - 12)) / 7), 0.08, -z)
    return vec(-x, 0.08, z * ((2 * (d - 19)) / 5 - 1))
  }
  for (const rig of [e, j, pet]) rig.root.scale.setScalar(rig === pet ? 1.25 : 0.96)
  return (time: number) => {
    const t = time * 1.05
    const near = path(t).distanceTo(path(12 - t)) < 1.6
    for (const [actor, phase, dir, offset] of [
      [e, t, 1, 0.13],
      [j, 12 - t, -1, -0.13],
      [pet, t - 0.72, 1, 0.13],
    ] as const) {
      const p = path(phase, offset)
      actor.root.position.copy(p)
      const facing = path(phase + 0.22 * dir, offset).sub(path(phase - 0.22 * dir, offset))
      actor.root.rotation.y = Math.atan2(facing.x, facing.z)
    }
    for (const actor of [e, j]) actor.animate(time, Math.sin(time * 10), near, near)
    pet.animate(time, Math.sin(time * 14))
  }
}

export function carriage() {
  const g = new T.Group()
  box(g, '#24314e', 0, 0.15, 0, 0.54, 0.12, 0.82)
  box(g, '#2c9ddb', 0, 0.31, 0, 0.5, 0.24, 0.77)
  box(g, '#ffcb36', 0, 0.48, 0, 0.58, 0.11, 0.84)
  for (const side of [-1, 1])
    for (const z of [-0.24, 0, 0.24]) {
      box(g, '#cefaff', side * 0.254, 0.34, z, 0.02, 0.15, 0.17)
      if (z) disk(g, '#24314e', side * 0.274, 0.12, z, 0.115, 0.064).rotation.z = Math.PI / 2
    }
  return bake(g)
}
