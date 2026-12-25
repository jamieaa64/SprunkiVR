import * as T from 'three'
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
