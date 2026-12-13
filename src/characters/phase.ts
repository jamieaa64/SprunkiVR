import * as T from 'three'
import { joint } from '../cel'
import { Sculpt, porcelain, glow } from '../sculpt'
import { cast, black } from './catalog.mjs'

const ink = '#100d1c',
  deep = '#060413',
  bone = '#fff4dc',
  red = '#b01c31',
  iron = '#554661',
  gold = '#f0a731'
const skins = [
  '#e26218',
  '#c32533',
  '#898393',
  '#999cae',
  '#389244',
  '#6f6d7d',
  '#8b4a28',
  '#edb22c',
  '#94ad33',
  '#36bacf',
  '#ffcf23',
  '#8115b8',
  '#312839',
  '#edbb18',
  '#b39267',
  '#78647e',
  '#e7e3ef',
  '#e473ac',
  '#2622a0',
  deep,
]
const sides = [-1, 1]

// Sculpt in millimetres. Eyes and mouths stand off the curved face, so the
// eyelids, cheeks and sockets occlude one another when viewed from the side.
function eye(
  p: Sculpt,
  x: number,
  y: number,
  z: number,
  r: number,
  pupil: number,
  white = bone,
  height = 1,
) {
  // Adjacent bands meet at matching latitudes on one curved eye. The
  // previous three nested ellipsoids cut through one another at the rim.
  const radius = r + 6
  const rim = Math.asin(r / radius)
  // OWAKCX's enlarged pupil would otherwise leave a sub-pixel white halo.
  const iris = pupil >= 0.98 ? rim : Math.asin((r * pupil) / radius)
  const depth = 6 + r * 0.62
  function band(color: string, start: number, end: number) {
    const rows = Math.max(2, Math.ceil((end - start) * 5))
    const globe = new T.SphereGeometry(1, 24, rows, 0, Math.PI * 2, start, end - start)
    globe.rotateX(Math.PI / 2).scale(radius, radius * height, depth)
    p.solid(color, globe.translate(x, y, z))
  }
  band(ink, rim, Math.PI)
  if (iris < rim) band(white, iris, rim)
  if (pupil) {
    band(deep, 0, iris)
    const shineX = -r * pupil * 0.34
    const shineY = r * pupil * 0.4
    const surface = depth * Math.sqrt(1 - (shineX ** 2 + shineY ** 2) / radius ** 2)
    p.oval('#ffffff', x + shineX, y + shineY * height, z + surface, r * 0.088, r * 0.126, 6)
  }
}
function streak(p: Sculpt, x: number, y: number, z: number, len: number, c = red) {
  p.sweep(
    c,
    [
      [x, y, z, 11],
      [x + 3, y - len * 0.58, z - 6, 6],
      [x - 2, y - len, z - 18, 1.5],
    ],
    0.6,
  )
}
function teeth(p: Sculpt, y: number, count: number, w: number, h: number, z: number, sign: number) {
  for (let i = 0; i < count; i++) {
    const t = ((i - (count - 1) / 2) * 2) / count
    p.box(
      i % 3 === 1 ? '#e1d5cf' : bone,
      t * w,
      y + sign * t * t * 14,
      z - t * t * 25,
      (1.83 * w) / count,
      h,
      22,
      -sign * t * 0.24,
    )
  }
}
function screen(parent: T.Group) {
  // Only the CRT display carries a texture. Its case, controls, stand and
  // cable have geometry on all sides.
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 176
  const ctx = c.getContext('2d')!
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  const tube = new T.Mesh(new T.PlaneGeometry(270, 177), new T.MeshBasicMaterial({ map: texture }))
  tube.position.set(0, 7, 128)
  parent.add(tube)
  let last = -1
  return (time: number) => {
    const frame = time < 0 ? 0 : Math.floor((time * 140) / 120) % 8
    if (frame === last) return
    last = frame
    ctx.fillStyle = '#100b14'
    ctx.fillRect(0, 0, 256, 176)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#eee7df'
    if (frame === 0 || frame === 3 || frame === 6) {
      ctx.beginPath()
      ctx.moveTo(9, 86)
      ctx.quadraticCurveTo(128, -37, 247, 85)
      ctx.quadraticCurveTo(133, 214, 9, 86)
      ctx.fill()
      ctx.fillStyle = '#100819'
      ctx.beginPath()
      ctx.arc(frame === 0 ? 128 : frame === 3 ? 88 : 166, 88, 52, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'white'
      ctx.fillRect(frame === 0 ? 107 : frame === 3 ? 67 : 145, 49, 12, 24)
    } else {
      ctx.font = 'bold 45px monospace'
      ctx.fillText(['', 'something', 'is wrong', '', 'they', 'are all', '', 'RUN'][frame], 128, 100, 242)
    }
    ctx.fillStyle = '#72365060'
    for (let y = 0; y < 176; y += 7) ctx.fillRect(0, y, 256, 2)
    texture.needsUpdate = true
  }
}

// Brud's missing crescent is cut into the volume, including the back.
function bitten(p: Sculpt, color: string) {
  const g = new T.SphereGeometry(199, 48, 32)
  const v = g.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const u = x * 0.8 + y * 0.6,
      t = y * 0.8 - x * 0.6
    const edge = 23 + 0.0035 * t * t + 7 * Math.sin(t * 0.095) + 0.00075 * z * z
    if (u > edge) v.setXYZ(i, x - 0.8 * (u - edge), y - 0.6 * (u - edge), z)
  }
  g.computeVertexNormals()
  p.solid(color, g)
}

export function nightFigure(index: number) {
  const n = index + 1,
    color = skins[index]
  const root = new T.Group()
  root.name = 'Phase 2 · ' + (cast[index] ?? black).name
  const model = joint(root)
  model.scale.setScalar(0.001)
  const head = joint(model, 0, 425, 0)
  const body = new Sculpt(),
    face = new Sculpt()
  const motions: ((t: number, a: number, beat: number) => void)[] = []
  function moving(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    draw: (p: Sculpt) => void,
    lit = false,
  ) {
    const g = joint(parent, x, y, z),
      p = new Sculpt()
    draw(p)
    p.finish(g, lit ? glow : porcelain)
    return g
  }
  function mouth(w = 30, h = 14, x = 0, y = -92, z = 174, gain = 1.6) {
    const m = moving(head, x, y, z, (p) => p.orb(deep, 0, 0, -5, w, h, 22))
    motions.push((_, a) => {
      m.scale.y = 1 + a * gain
    })
  }
  if (![2, 11, 16].includes(n)) {
    const cracked = n === 7
    body.form(
      n === 9 ? '#6a122f' : color,
      [
        [0, 110, 105],
        [12, 119, 114],
        [62, 112, 107],
        [151, 98, 94, cracked ? 14 : 0],
        [174, 94, 89, cracked ? 31 : 0],
        [211, 90, 87],
        [279, 82, 80],
        [340, 82, 79],
      ],
      2,
      26,
    )
    if (n === 7) {
      for (let i = 0; i < 3; i++) body.oval('#dcc9c7', -68 + i * 5, 139 + i * 18, 49, 19, 10, 18)
    }
  }
  if (n === 7) bitten(face, color)
  else if (n === 3) {
    face.form(
      color,
      [
        [-190, 45, 42],
        [-166, 102, 98],
        [-120, 158, 150],
        [-53, 192, 179],
        [26, 200, 184],
        [42, 198, 182],
      ],
      2,
      26,
    )
    face.orb('#671429', 0, 43, 0, 194, 9, 179)
  } else if (n !== 13 && n !== 16) face.orb(color, 0, 0, 0, 200, 195, 188)

  switch (n) {
    case 1: {
      // Oren. The heart beats independently of the headphone band.
      face.solid(iron, new T.TorusGeometry(212, 15, 9, 36, Math.PI))
      body.orb('#471630', 0, 193, 76, 84, 102, 38)
      for (const s of sides) {
        face.orb('#5a3041', 209 * s, 3, 0, 39, 98, 99)
        face.orb('#ca5b18', 239 * s, 3, 0, 22, 73, 70)
        face.branch(color, [s * 112, 128, 0], [s * 211, 232, 0], 14)
        face.orb('#dd7025', s * 211, 232, 0, 46)
        eye(face, s * 82, 8, 162, 69, 0.86, '#edc6c3')
        for (let j = 0; j < 3; j++) {
          streak(face, s * (52 + 26 * j), -37, 178 - j * 5, j === 1 ? 93 : 56)
          body.sweep('#cfbdab', [
            [s * 56, 248 - j * 44, 72, 10],
            [s * 92, 243 - j * 43, 48, 9],
            [s * 137, 264 - j * 45, 31, 3],
          ])
        }
      }
      const heart = moving(model, 0, 194, 114, (p) => {
        for (const s of sides) p.orb('#e73350', s * 21, 0, 0, 30, 44, 26, -s * 0.56)
        p.oval('#ff9278', -23, 18, 24, 9, 13, 6)
      })
      motions.push((_, a, b) => heart.scale.setScalar(0.9 + 0.23 * b + 0.2 * a))
      mouth(22, 10, 0, -101, 167, 2.7)
      break
    }
    case 2: {
      // Raddy swings below a short tether.
      body.form('#86152f', [
        [54, 73, 67],
        [99, 84, 78],
        [298, 65, 65],
      ])
      for (let j = -2; j <= 2; j++)
        body.branch('#86152f', [j * 30, 87, 0], [j * 36, 25 + 12 * Math.cos(3 * j), 0], 27, 1)
      face.branch('#5e3334', [0, 150, -5], [0, 444, -5], 10)
      for (let j = 0; j < 3; j++)
        face.branch('#8e1735', [-145 + j * 53, 88 + j * 29, 0], [-241 + j * 68, 218 + j * 27, 0], 51, 2)
      face.orb('#a49a9b', 76, 10, 21, 121, 168, 160)
      eye(face, -84, 14, 169, 64, 0.79)
      eye(face, 85, 7, 168, 71, 0, deep)
      for (const x of [60, 100, 131]) streak(face, x, -28, 186, 72)
      teeth(face, -93, 6, 61, 30, 166, 1)
      const jaw = moving(head, 17, -115, 145, (p) => {
        p.orb('#b4adb0', 26, -7, -11, 80, 26, 32)
        teeth(p, 5, 6, 64, 21, 19, 1)
      })
      motions.push((t, a) => {
        jaw.position.y = -115 - 29 * a
        model.rotation.z = 0.085 * Math.sin(t * 2.4)
      })
      break
    }
    case 3: {
      const disc = moving(head, 0, 103, 0, (p) => {
        p.orb('#93939e', 0, 0, 0, 263, 28, 239)
        p.orb('#bbb8be', 0, 15, 0, 215, 20, 198)
        p.branch(iron, [0, 2, 0], [0, 175, 0], 16, 8)
        p.oval('#d3c8b9', 0, 174, 0, 38, 13, 15)
      })
      for (const s of sides) {
        eye(face, 78 * s, -27, 162, 63, 0.83, '#efc1bb')
        streak(face, 104 * s, -57, 171, 77)
        streak(face, 135 * s, -30, 134, 86)
      }
      motions.push((t, a, b) => {
        disc.position.y = 65 + a * 103
        disc.rotation.x = 0.03 + b * 0.109
        disc.rotation.z = 0.15 * Math.sin(t * 15) * a
      })
      mouth(49, 15, 0, -124, 145)
      teeth(face, -136, 4, 36, 10, 159, 1)
      break
    }
    case 4:
    case 8: {
      face.form(
        n === 4 ? gold : '#ae730e',
        [
          [-105, 204, 91, 0, 107],
          [-83, 228, 105, 0, 107],
          [78, 228, 105, 0, 107],
          [101, 203, 91, 0, 107],
        ],
        5,
        28,
      )
      face.form(
        deep,
        [
          [-79, 189, 54, 0, 172],
          [-62, 207, 60, 0, 172],
          [62, 207, 60, 0, 172],
          [79, 189, 54, 0, 172],
        ],
        6,
        26,
      )
      if (n === 4) {
        for (const s of sides) {
          face.branch('#bf8626', [s * 176, 68, 0], [s * 180, 270, 0], 12)
          face.orb(gold, 180 * s, 270, 0, 48)
        }
        body.form('#bf8626', [
          [127, 109, 104],
          [159, 107, 103],
          [209, 102, 99],
          [260, 94, 94],
        ])
        const display = moving(
          head,
          0,
          0,
          235,
          (p) => {
            for (const s of sides) p.orb('#63f8ff', s * 83, 0, 0, 22, 58, 8)
          },
          true,
        )
        motions.push((t, a, b) => {
          display.scale.y = 0.72 + 0.35 * b + 0.22 * a
          display.position.x = 14 * Math.sin(t * 5)
        })
        mouth(64, 12, 0, -128, 147)
        face.oval('#46dce6', 0, -135, 161, 27, 6, 5)
      } else {
        eye(face, -92, 4, 235, 61, 0.89, '#e3a1a4')
        for (let j = 0; j < 3; j++) streak(body, -50 + j * 46, 266, 92, 109 + j * 21)
        face.orb('#341931', 0, -124, 150, 91, 40, 25)
        teeth(face, -125, 6, 73, 28, 178, 1)
        const light = moving(head, 76, 0, 237, (p) => p.oval('#c45261', 0, 0, 0, 62, 8, 6), true)
        motions.push((t, a) => {
          light.scale.y = 0.95 + a * 1.8
          light.position.y = Math.sin(t * 6) * 28
        })
      }
      break
    }
    case 5: {
      for (let j = 0; j < 15; j++) {
        const a = (j * 2 * Math.PI) / 15
        const x = Math.sin(a),
          z = Math.cos(a)
        if (z > 0.62) continue
        face.sweep(j % 2 ? '#294131' : '#615020', [
          [x * 40, 170, z * 40, 32],
          [x * 196, 60, z * 177, 53],
          [x * 221, -65, z * 183, 38],
          [x * 195, -223 + (j % 4) * 31, z * 183, 5],
        ])
      }
      for (const s of sides) {
        const stalk = moving(head, s * 81, 7, 139, (p) => {
          p.sweep('#216431', [
            [0, 0, 0, 59],
            [s * 16, 97, 15, 36],
            [s * 55, 198, 4, 25],
          ])
          eye(p, s * 55, 225, 6, 69, 0.85, '#d3a69c')
        })
        motions.push((t, a) => {
          stalk.rotation.z = s * (0.13 + 0.17 * Math.sin(t * 3 + s))
          stalk.scale.y = 0.95 + 0.26 * a + 0.15 * s
        })
        for (let j = 0; j < 3; j++) streak(face, s * (60 + j * 32), -4, 185 - 13 * j, 75 + 25 * j)
      }
      mouth(59, 55, 0, -85, 165, 0.55)
      break
    }
    case 6: {
      for (const s of sides) {
        face.branch('#514e60', [s * 120, 65, -6], [s * 273, 157, -13], 83, 1)
        face.branch('#41394a', [s * 147, 100, 44], [s * 241, 146, 18], 34, 1)
        eye(face, s * 83, 7, 163, 71, 0.39, '#d6d1c7', 0.94)
        face.sweep(ink, [
          [s * 22, 86, 155, 4],
          [s * 75, 114, 140, 7],
          [s * 128, 108, 99, 2],
        ])
      }
      mouth(45, 5, 0, -99, 168, 6)
      break
    }
    case 7:
      eye(face, -76, 0, 168, 74, 0.73)
      for (let j = 0; j < 3; j++) streak(face, 81 + 31 * j, -93 - j * 7, 138 - 29 * j, 62 - 13 * j)
      mouth(39, 7, -11, -128, 142, 4)
      break
    case 9: {
      body.form('#839b28', [
        [181, 98, 95],
        [195, 103, 97],
        [289, 89, 84],
      ])
      for (let j = -2; j <= 2; j++) {
        const a = j * 0.53
        face.branch(
          '#819729',
          [Math.sin(a) * 140, Math.cos(a) * 131, 0],
          [Math.sin(a) * 269 + 38, Math.cos(a) * 285 + 30, 0],
          80,
          1,
        )
      }
      eye(face, -83, 4, 162, 74, 0.99)
      eye(face, 82, 4, 162, 71, 0.38)
      face.orb('#401125', 0, -116, 129, 157, 60, 61)
      teeth(face, -79, 12, 141, 30, 190, -1)
      const jaw = moving(head, 0, -132, 149, (p) => {
        p.orb('#5b142a', 0, -6, -12, 144, 29, 46)
        teeth(p, 2, 11, 122, 28, 40, 1)
      })
      motions.push((_, a) => {
        jaw.position.y = -125 - 41 * a
      })
      break
    }
    case 10: {
      for (const s of sides) {
        face.orb(color, s * 156, 149, -20, 68, 72, 37)
        face.orb('#392638', s * 156, 149, 11, 48, 49, 19)
        face.branch('#9b99a6', [s * 70, 12, 89], [s * 255, 226, 61], 12)
        streak(face, s * 82, -28, 184, 112)
        streak(body, 38 * s, 272, 83, 146)
      }
      eye(face, -87, 7, 165, 62, 0.87, '#dd5157')
      face.orb('#87162c', 82, 5, 171, 67, 69, 35)
      face.branch('#aa97a1', [62, 5, 192], [302, 123, 212], 11)
      eye(face, 206, 73, 210, 54, 0.88, '#c48682')
      face.branch('#87879b', [-127, 71, 96], [-310, -103, 135], 11)
      mouth(28, 40, 0, -99, 166)
      break
    }
    case 11: {
      const rays = moving(head, 0, 0, -5, (p) => {
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          p.branch(
            '#e47714',
            [156 * Math.sin(a), 156 * Math.cos(a), 0],
            [297 * Math.sin(a), 297 * Math.cos(a), 0],
            81,
            1,
            5,
          )
        }
      })
      const lens = moving(head, 0, 0, 156, (p) => {
        p.orb(ink, 0, 0, 0, 188, 123, 62)
        p.orb(bone, 0, 0, 7, 179, 109, 66)
        p.orb(deep, 0, 0, 45, 102, 107, 51)
        p.orb('#fff9ef', -34, 45, 88, 10, 21, 7)
        p.oval('#fff9ef', 6, 50, 94, 6, 12, 4)
      })
      motions.push((t, a) => {
        rays.rotation.z = t * 0.51
        lens.scale.y = 0.88 + 0.19 * a - 0.79 * Math.max(0, Math.cos(t * 1.9 + 1)) ** 54
      })
      break
    }
    case 12:
      for (const s of sides) {
        face.sweep('#501577', [
          [s * 86, 117, 4, 46],
          [s * 105, 247, 0, 30],
          [s * 123, 363, -32, 1],
        ])
        face.sweep(
          '#611789',
          [
            [s * 175, 36, 0, 30],
            [s * 234, 47, -12, 37],
            [s * 245, -84, -26, 18],
            [s * 245, -134, -14, 2],
          ],
          1.8,
        )
        eye(face, 85 * s, 5, 166, 70, 0.93, '#e2c9e7')
      }
      mouth(68, 9, 0, -100, 162, 4.5)
      break
    case 13: {
      body.form(
        '#292032',
        [
          [0, 126, 111],
          [83, 104, 96],
          [333, 83, 82],
          [395, 109, 99],
        ],
        2,
        14,
      )
      face.orb('#575160', 0, 57, -45, 277, 216, 204)
      face.orb('#88808e', -42, 77, 3, 224, 184, 193)
      face.orb('#7d7583', 143, 44, -14, 125, 143, 167)
      body.box('#eee6ce', 0, 181, 102, 138, 171, 9, -0.05)
      body.box('#322132', 0, 172, 109, 93, 89, 6)
      body.orb('#e2cebc', 0, 178, 111, 24, 28, 8)
      for (const s of sides) body.oval(ink, s * 10, 181, 119, 5, 7, 2)
      for (let i = 0; i < 4; i++) body.box('#624760', 0, 154 - i * 14, 115, 48 + i * 7, 5, 3)
      const canvas = document.createElement('canvas')
      canvas.width = 256
      canvas.height = 64
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#211521'
      ctx.font = 'bold 55px serif'
      ctx.fillText('MISSING', 2, 52, 251)
      const map = new T.CanvasTexture(canvas)
      const poster = new T.Mesh(
        new T.PlaneGeometry(122, 31),
        new T.MeshBasicMaterial({ map, alphaTest: 0.5 }),
      )
      poster.position.set(0, 240, 113)
      model.add(poster)
      break
    }
    case 14: {
      for (const s of sides) {
        face.branch(color, [s * 158, 47, 0], [s * 169, 239, 0], 14)
        face.orb('#f8c01a', s * 169, 240, 0, 49)
        face.branch(color, [s * 161, -3, 0], [s * 273, 2, 0], 55, 1)
        face.branch('#c88916', [s * 19, 174, 0], [s * 21 + 42, 227, 11], 29, 1)
      }
      // The grin and lower teeth follow a jaw pivot near the cheeks.
      face.form(
        deep,
        [
          [-176, 72, 52, 0, 119],
          [-95, 123, 75, 0, 117],
          [-47, 157, 90, 0, 104],
          [-6, 174, 85, 0, 95],
        ],
        2.4,
        28,
      )
      face.orb(deep, 0, -63, 124, 167, 87, 87)
      for (const s of sides) face.orb(color, s * 76, 37, 127, 118, 61, 66, s * 0.29)
      teeth(face, -41, 8, 132, 54, 211, 1)
      const jaw = moving(head, 0, -42, 48, (p) => {
        p.form('#aa6412', [
          [-221, 51, 39, 0, 65],
          [-158, 95, 71, 0, 73],
          [-36, 139, 69, 0, 63],
        ])
        p.form(deep, [
          [-199, 52, 34, 0, 112],
          [-125, 103, 64, 0, 105],
          [0, 156, 72, 0, 84],
        ])
        teeth(p, -163, 5, 72, 39, 153, 1)
      })
      motions.push((t, a) => {
        jaw.rotation.x = 0.12 + a * 0.23
        jaw.position.y = 36 - a * 80
        head.rotation.z += Math.sin(t * 5) * 0.28
      })
      break
    }
    case 15:
      for (const s of sides) {
        face.sweep(
          '#95714f',
          [
            [s * 143, 98, -8, 44],
            [s * 192, -39, -28, 39],
            [s * 142, -249, -43, 1],
          ],
          1.75,
        )
        eye(face, 80 * s, 6, 168, 67, 0.77)
        face.orb(color, 80 * s, 68, 191, 83, 47, 49, -0.14 * s)
      }
      face.form(
        '#74411e',
        [
          [130, 207, 195],
          [160, 193, 165],
          [272, 161, 159],
          [290, 125, 119],
        ],
        2.65,
        28,
      )
      face.orb('#653419', 0, 142, 0, 282, 18, 239)
      face.form('#362134', [
        [152, 197, 174],
        [188, 191, 170],
      ])
      face.orb('#c19d6b', 1, 171, 175, 27, 27, 13)
      streak(face, 0, 139, 155, 75)
      mouth(39, 8, 0, -109, 161, 3.5)
      break
    case 16: {
      body.box('#64392c', 0, 265, 0, 435, 49, 252)
      for (const s of sides) body.box('#442735', 178 * s, 124, 0, 41, 248, 165)
      body.sweep(ink, [
        [0, 258, 27, 10],
        [19, 179, 0, 10],
        [-12, 71, 12, 9],
        [0, 3, 46, 8],
      ])
      body.box('#63586f', 0, 306, 0, 205, 32, 170)
      body.box('#4c4058', 0, 335, -4, 87, 83, 96)
      face.form(
        '#685f72',
        [
          [-121, 139, 94],
          [-91, 164, 116],
          [91, 164, 116],
          [126, 140, 94],
        ],
        5,
        28,
      )
      face.box(deep, 0, 5, 116, 277, 188, 12)
      for (let i = 0; i < 6; i++) face.box(ink, 0, 60 - i * 16, -116, 160, 6, 6)
      for (const s of sides) face.oval(s > 0 ? red : bone, 115 * s, -98, 111, 6, 5, 5)
      const refresh = screen(head)
      motions.push((t) => refresh(t))
      break
    }
    case 17: {
      for (const s of sides) {
        face.branch(color, [s * 125, 97, 0], [s * 254, 272, 0], 103, 1, 15)
        face.branch('#ae8fa1', [s * 144, 136, 50], [s * 227, 237, 20], 44, 1)
        for (const y of [-111, -32]) face.branch(color, [s * 151, y, 0], [s * 265, y - 38, -15], 44, 1)
        eye(face, 75 * s, 0, 177, 64, 0, '#fff7f4')
        face.orb('#b1a1b4', s * 76, 0, 217, 22, 50, 8)
        face.orb('#fffefd', s * 72, 0, 221, 17, 45, 8)
      }
      for (let j = 0; j < 3; j++)
        body.sweep('#b4223b', [
          [-88, 202 - j * 33, 41, 10],
          [-60, 191 - j * 33, 87, 8],
          [2, 179 - j * 33, 102, 1],
        ])
      face.sweep(ink, [
        [-154, -53, 114, 3],
        [-90, -111, 141, 9],
        [0, -130, 142, 10],
        [94, -105, 139, 8],
        [155, -42, 118, 4],
      ])
      mouth(26, 7, 0, -120, 151, 3.5)
      streak(face, 109, -88, 139, 44)
      break
    }
    case 18: {
      for (const s of sides) {
        face.orb('#c05793', s * 115, 229, -14, 59, 181, 47, -s * 0.13)
        face.orb('#7f2a5a', s * 115, 232, 18, 29, 137, 23, -s * 0.13)
        face.oval('#b71373', s * 54, 173, 102, 58, 35, 26, s * 0.38)
        face.orb('#9b1835', s * 76, 8, 141, 115, 114, 73)
        eye(face, 85 * s, 13, 196, 68, 0.33, '#ffd4cb')
      }
      face.orb('#f969bd', 0, 171, 111, 25)
      face.orb('#591130', 0, -96, 137, 133, 58, 55, 0.23)
      for (let j = 0; j < 6; j++)
        face.box(
          bone,
          (j - 2.5) * 32,
          -123 + (j % 2) * 36 + j * 4,
          189 - Math.abs(j - 2.5) * 8,
          18,
          23,
          19,
          j * 0.83,
        )
      motions.push((t, a) => {
        head.rotation.z += 0.19 + 0.12 * a * Math.sin(t * 20)
      })
      break
    }
    case 19: {
      body.form('#141256', [
        [185, 115, 101],
        [346, 97, 93],
      ])
      face.orb('#131154', 0, 24, -40, 250, 254, 238)
      face.solid('#111135', new T.TorusGeometry(201, 36, 12, 44).translate(0, 0, 57))
      for (const s of sides) {
        eye(face, 78 * s, -21, 168, 67, 0.71, '#bfbdcd')
        face.orb(color, s * 78, 32, 187, 81, 52, 44)
      }
      mouth(45, 7, 0, -119, 149, 4.4)
      break
    }
    case 20: {
      // Mr Black's mask wraps around his temples, cut away over the dark jaw.
      face.orb('#fffaf7', 0, 31, 60, 189, 151, 146)
      face.orb(deep, 0, -135, 96, 146, 49, 72)
      for (const s of sides) {
        face.orb('#fff8ed', s * 96, -60, 118, 63, 33, 40, s * 0.24)
        face.orb(deep, s * 72, -3, 174, 70, 31, 31, s * 0.15)
        face.orb(deep, s * 12, -68, 176, 10, 14, 14, s * 0.43)
        face.sweep(ink, [
          [s * 101, 19, 174, 5],
          [s * 139, 44, 154, 3],
          [s * 127, 68, 148, 2],
          [s * 159, 92, 109, 1],
        ])
        face.sweep('#e7e3da', [
          [s * 6, -85, 156, 10],
          [s * 61, -83, 147, 10],
          [s * 102, -59, 146, 8],
        ])
      }
      break
    }
  }
  if (n !== 11) body.finish(model, porcelain)
  face.finish(head, porcelain)
  // The independent joints follow the 140 BPM grid and this voice's own envelope.
  function animate(seconds: number, energy: number, pitch = -0.31, talking = false) {
    const t = Math.max(0, seconds),
      a = talking ? 0.22 : energy
    const phase = (t * Math.PI * 2 * 140) / 60
    const b = Math.pow(0.5 + 0.5 * Math.cos(phase), 4)
    const pulse = a * (0.44 + 0.56 * b)
    head.position.y = 425 + (n === 11 ? 54 : 0) + (n === 2 ? -47 : 0) + pulse * (n === 1 ? 34 : 20)
    head.rotation.set(
      pitch + Math.sin(phase + index) * a * 0.07,
      Math.sin(phase * 0.25 + index) * a * 0.16,
      (n === 20 ? -0.11 : 0) + Math.sin(phase * 0.5 + index) * a * 0.13,
    )
    if (n === 20) {
      head.rotation.y = Math.sin(t * 1.4) * 0.23
      head.position.y += Math.sin(t * 3) * 10
    }
    if (n === 11) head.position.y += Math.sin(t * 4.5) * 21
    if (n === 6) head.position.x = -Math.sin(phase * 0.5) * a * 20
    if (n === 9) head.rotation.z += a * Math.sin(phase * 3) * 0.22
    if (n === 12) head.position.y += Math.sin(phase * 0.5) * a * 28
    if (n === 16) head.position.y = 440
    for (const move of motions) move(t, a, b)
  }
  return { root, animate }
}
