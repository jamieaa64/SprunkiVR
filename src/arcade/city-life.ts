import * as T from 'three'
import { bake, box, disk } from './common'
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
  if (type === 'station')
    return model.platformSide(i) < 0 ? 'No rail' : '🚂 ' + model.queueSize(i) + '/2'
  if (type === 'shop' || type === 'pizza') return '💼 ' + count('job') + '/3'
  return '🎟 ' + count('play') + '/' + attractions[type as keyof typeof attractions].seats
}
export function carriage() {
  const g = new T.Group()
  box(g, '#24314e', 0, 0.15, 0, 0.54, 0.12, 0.82)
  box(g, '#2c9ddb', 0, 0.31, 0, 0.5, 0.24, 0.77)
  // Open the roof around the seat so a passenger can sit inside the carriage.
  box(g, '#24314e', 0, 0.435, 0, 0.49, 0.016, 0.71)
  for (const s of [-1, 1]) {
    box(g, '#ffcb36', s * 0.26, 0.46, 0, 0.058, 0.079, 0.84)
    box(g, '#ffc545', 0, 0.46, s * 0.333, 0.49, 0.079, 0.176)
    box(g, '#ff655a', 0, 0.487, s * 0.262, 0.426, 0.072, 0.067)
  }
  for (const side of [-1, 1])
    for (const z of [-0.24, 0, 0.24]) {
      box(g, '#cefaff', side * 0.254, 0.34, z, 0.02, 0.15, 0.17)
      if (z) disk(g, '#24314e', side * 0.274, 0.12, z, 0.115, 0.064).rotation.z = Math.PI / 2
    }
  return bake(g)
}
