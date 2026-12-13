import * as T from 'three'
import { joint } from '../cel'
import { Sculpt } from '../sculpt'

// A little visitor with a stone face and a tail that curls away from the next pad.
export function meteorRig() {
  const root = new T.Group()
  const rock = joint(root, 0, 0.26)
  rock.scale.setScalar(0.001)
  const p = new Sculpt(),
    ink = '#221932'
  const tail = joint(rock)
  for (const s of [-1, 0, 1]) {
    const w = s === 0 ? 155 : 85
    p.sweep(s === 0 ? '#ff6451' : '#ff9045', [
      [92 * s, 60, -40, w],
      [60 + 90 * s, 182, -68, w * 0.74],
      [122 + 110 * s, 300 - 65 * Math.abs(s), -135, w * 0.39],
      [150 + 122 * s, 397 - 110 * Math.abs(s), -190, 2],
    ])
  }
  p.sweep('#ffed7c', [
    [0, 96, 50, 115],
    [70, 196, 12, 66],
    [122, 320, -45, 1],
  ])
  for (let j = 0; j < 3; j++) p.oval('#ffe276', -108 + j * 84, 251 + 33 * j, -25, 12, 27, 14, -0.39)
  p.finish(tail)
  p.solid('#594165', new T.DodecahedronGeometry(194, 1))
  for (const s of [-1, 1]) {
    p.oval('#ff9973', s * 100, -28, 157, 28, 14, 12)
    p.oval('#422746', s * 138, 64, 102, 29, 18, 22)
    p.oval('#ffcb6b', s * 64, 80, 157, 32, 9, 14, s * 0.23)
    p.oval('#8c6d96', s * 115, -108, 99, 19, 13, 15)
    p.oval('#8c6d96', s * 66, 136, 110, 20, 16, 14)
  }
  p.finish(rock)
  const eyes = joint(rock, 0, 14)
  for (const s of [-1, 1]) {
    p.oval(ink, s * 62, 0, 176, 32, 44, 23)
    p.oval('#fff39a', s * 62, 2, 191, 23, 34, 16)
    p.oval(ink, s * 62, -3, 203, 12, 23, 7)
    p.oval('#ffffff', s * 62 - 6, 10, 210, 6, 7, 3)
  }
  p.finish(eyes)
  const mouth = joint(rock, 0, -49, 178)
  p.oval(ink, 0, 0, 0, 33, 17, 10)
  p.oval('#ff8877', 0, -8, 7, 20, 8, 5)
  p.finish(mouth)
  return {
    root,
    animate(time: number, energy: number, xr = false) {
      const t = time < 0 ? performance.now() / 1000 : time
      rock.rotation.set(xr ? -0.18 : -0.3, 0.22 * Math.sin(2 * t), 0.09 * Math.cos(t * 3))
      rock.position.y = 0.26 + 0.026 * Math.sin(3 * t) + energy * 0.046
      eyes.scale.y = Math.min(1, Math.max(0.08, Math.abs((t % 3) - 1.5) * 13))
      mouth.scale.y = 0.45 + energy * 1.95
      tail.rotation.z = 0.085 * Math.sin(t * 6) - energy * 0.15
      tail.scale.y = 0.9 + 0.19 * energy
    },
  }
}
