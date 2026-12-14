import * as T from 'three'
import { Sculpt, porcelain } from '../sculpt'

// Shared landmarks from the Scratch costumes, in millimetres about the eye line.
// Attach each set as one solid so strands and trim do not add per-frame draws.
export function attach(parent: T.Group, draw: (part: Sculpt) => void) {
  const part = new Sculpt()
  draw(part)
  const mesh = part.finish(parent, porcelain)
  mesh.scale.setScalar(0.001)
  return mesh
}

const sides = [-1, 1]

export function freckles(p: Sculpt) {
  for (const s of sides) {
    for (const [x, y] of [
      [142, -83],
      [112, -95],
      [132, -108],
    ]) {
      const z = 192 * Math.sqrt(1 - (x / 204) ** 2 - (y / 192) ** 2)
      p.oval('#181523', s * x, y, z, 3.6, 3.6, 4)
    }
  }
}

export function cymbal(p: Sculpt, night = false) {
  const rim = night ? '#606368' : '#babebf'
  const stem = night ? '#47484a' : '#a1a5a6'
  // The two bright wedges share edges with the silver, even when tilted.
  const profile = [
    [0, -13],
    [258, -10],
    [298, 0],
    [289, 7],
    [43, 30],
    [0, 32],
  ].map(([x, y]) => new T.Vector2(x, y))
  for (const turn of [0, Math.PI]) {
    const a = turn - 0.61
    const width = 0.59
    for (const [start, arc] of [
      [a, width],
      [a + width, Math.PI - width],
    ]) {
      const geo = new T.LatheGeometry(profile, Math.ceil(arc * 9), start, arc)
      p.solid(arc === width && !night ? '#f8fbff' : rim, geo.rotateX(0.19))
    }
  }
  const tip = night ? 277 : 147
  p.branch(stem, [0, 14, 0], [0, tip + 12, 0], 20, 12)
  for (const s of sides)
    p.sweep(rim, [
      [0, tip, 0, 10],
      [s * 24, tip - 1, 0, 9],
      [s * 52, tip - 22, 0, 1],
    ])
}

export function spikes(p: Sculpt, tint: string) {
  // OWAKCX has five deliberately uneven tufts sweeping to the right.
  for (const [x, y, tx, ty, r] of [
    [-118, 64, -219, 176, 87],
    [-75, 105, -74, 271, 96],
    [0, 129, 87, 357, 121],
    [92, 106, 200, 253, 101],
    [146, 32, 249, 89, 87],
  ]) {
    p.branch(tint, [x, y, -6], [tx, ty, -12], r, 1, 13)
  }
}

export function dragon(p: Sculpt, night = false) {
  const purple = night ? '#460365' : '#7d00b3'
  for (const s of sides) {
    p.sweep(
      purple,
      [
        [s * 80, 122, 68, 31],
        [s * 88, 159, 67, 33],
        [s * 118, 363, 21, 1],
      ],
      1.1,
      12,
    )
    p.form(purple, [
      [-110, 2, 5, s * 244, -18],
      [-65, 37, 44, s * 217, -12],
      [13, 46, 59, s * 202, -6],
      [77, 31, 43, s * 207, -9],
      [124, 2, 4, s * 223, -19],
    ])
  }
}

export function bow(p: Sculpt, tint: string, y: number, z: number) {
  for (const s of sides) {
    for (const t of sides) p.oval(tint, s * 53, y + t * 12, z, 34, 22, 23, s * t * 0.41)
  }
  p.orb(tint, 0, y, z + 15, 25)
}

export function hood(face: Sculpt, body: Sculpt, night = false) {
  const cloth = night ? '#0a0b48' : '#060080'
  face.orb(cloth, 0, 22, -73, 241, 254, 215)
  // Recessed black rim frames the blue face, including below the chin.
  face.solid('#06051a', new T.TorusGeometry(196, 20, 10, 48).scale(1, 1.02, 1.74).translate(0, 4, 76))
  face.solid(cloth, new T.TorusGeometry(218, 19, 10, 48).scale(1, 1.06, 1.72).translate(0, 18, 6))
  const cape = new T.CylinderGeometry(66, 78, 152, 32, 4)
  const pos = cape.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const point = Math.max(0, 1 - Math.abs(pos.getX(i)) / 78)
    pos.setY(i, pos.getY(i) + 216 + (point * 28 * (76 - pos.getY(i))) / 152)
  }
  cape.computeVertexNormals()
  body.solid(cloth, night ? cape.scale(1.4, 1, 1.4) : cape)
}

export function vines(p: Sculpt) {
  for (let j = 2; j <= 12; j++) {
    const a = (j * Math.PI) / 7
    const x = Math.sin(a),
      z = Math.cos(a)
    p.sweep(j % 2 ? '#006609' : '#00800b', [
      [65 * x, 172, 66 * z, 26],
      [193 * x, 58, 177 * z, 32],
      [202 * x, -85, 181 * z, 26],
      [183 * x, -234 + (j % 4) * 31, 155 * z, 15],
      [181 * x, -252 + (j % 4) * 31, 154 * z, 2],
    ])
  }
  // A crooked sprout, side locks, then the strands crossing the forehead.
  p.sweep('#004d05', [
    [76, 170, -39, 35],
    [129, 259, -44, 24],
    [101, 340, -53, 13],
    [115, 399, -57, 1],
  ])
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const x = s * (251 - 30 * j)
      p.sweep(['#00b30f', '#00ff15', '#00e613'][j], [
        [s * 19, 191, 26 + j * 25, 18],
        [s * 130, 159, 101 + j * 15, 28],
        [x * 0.87, 88, 53 + j * 43, 24],
        [x, 5 - j * 29, 55 + j * 44, 17],
        [x + 4, -10 - j * 29, 55 + j * 44, 1],
      ])
    }
  }
  p.sweep('#00cc11', [
    [12, 205, 50, 21],
    [-33, 157, 127, 27],
    [-98, 86, 184, 24],
    [-118, -21, 213, 19],
    [-116, -40, 215, 1],
  ])
  p.sweep('#00e613', [
    [14, 200, 58, 14],
    [18, 153, 128, 18],
    [15, 77, 186, 12],
    [12, 60, 187, 1],
  ])
  for (const [x, y, z, r] of [
    [-188, 99, 187, 22],
    [-98, 157, 182, 31],
    [-216, 36, 148, 14],
    [168, 125, 176, 17],
  ]) {
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3
      p.oval('#ff80ee', x + Math.cos(a) * r, y + Math.sin(a) * r, z, r * 0.59, r * 0.59, r * 0.5)
    }
    p.orb('#ffe900', x, y, z + 6, r * 0.55)
  }
}
