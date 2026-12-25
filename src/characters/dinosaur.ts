import * as T from 'three'
import { joint } from '../cel'
import { Sculpt } from '../sculpt'
import { anatomy } from './anatomy'
import { dinosaurs } from './dinosaurs.mjs'
export { meteorRig } from './meteor'

const ivory = '#fff4d4',
  ink = '#261834',
  sides = [-1, 1]

// Modelled like the meadow visitors, with one cel-shaded batch per moving joint.
// The tail and body turn in profile while the face looks towards the audience.
export function dinosaur(index: number, portrait = false, moonlit = false) {
  const entry = dinosaurs[index]
  const { name } = entry
  // Retain the silhouette and use the original hue as a tint in the moonlight.
  const color = moonlit
    ? '#' +
      new T.Color(entry.color)
        .multiplyScalar(0.32)
        .lerp(new T.Color(['#507c59', '#564972', '#456579'][index % 3]), 0.64)
        .getHexString()
    : entry.color
  const accent = moonlit ? ['#b0dd58', '#e6788e', '#fab952', '#87b7bc'][index % 4] : entry.accent
  const belly = moonlit ? '#ccca97' : entry.belly
  const is = (...kinds: string[]) => kinds.includes(name)
  const rex = is('Tyrannosaurus')
  const raptor = is('Velociraptor')
  const neck = is('Brachiosaurus', 'Diplodocus')
  const plates = is('Stegosaurus', 'Kentrosaurus')
  const frill = is('Triceratops', 'Styracosaurus')
  const armour = is('Ankylosaurus')
  const four = neck || plates || frill || armour
  const feathers = is('Velociraptor', 'Oviraptor', 'Therizinosaurus')
  const beak =
    is('Iguanodon', 'Oviraptor', 'Therizinosaurus', 'Parasaurolophus', 'Corythosaurus') || frill
  const teeth = is(
    'Velociraptor',
    'Tyrannosaurus',
    'Spinosaurus',
    'Allosaurus',
    'Carnotaurus',
    'Dilophosaurus',
  )
  const p = new Sculpt()
  const root = new T.Group()
  const figure = joint(root)
  const build = anatomy[name]
  const { hip, girth, depth, neckY: height, neckZ: forward, lean } = build
  const spino = is('Spinosaurus'),
    dippy = is('Diplodocus'),
    brachio = is('Brachiosaurus')
  const hornbill = is('Oviraptor', 'Therizinosaurus') || frill
  const duck = is('Parasaurolophus', 'Corythosaurus', 'Iguanodon')
  const kentro = is('Kentrosaurus')
  const bulky = armour || frill
  figure.scale.setScalar(0.001 * build.size)
  const side = index % 2 ? -1 : 1
  const turn = side * build.angle
  const back = four ? -48 : -35
  const body = joint(figure, 0, hip, back)
  const chest = armour ? 84 : four ? 111 : raptor ? 97 : spino ? 104 : 133
  p.orb(color, 0, 43, 0, girth, chest, depth)
  p.orb(belly, 0, 26 - chest * 0.18, depth * 0.29, girth * 0.83, chest * 0.82, depth * 0.77)
  if (moonlit) {
    // Open rib cage on both sides, so it reads from either side of a pad.
    for (const s of sides)
      p.oval('#2b2139', s * girth * 0.92, 42, 0, girth * 0.14, chest * 0.79, depth * 0.53)
    for (const s of sides)
      for (let j = 0; j < 4; j++) {
        const z = depth * (0.27 - 0.17 * j)
        const x = girth * Math.sqrt(1 - (z / depth) ** 2)
        p.sweep(ivory, [
          [s * x * 0.78, 43 + chest * 0.68, z, 6],
          [s * x * 1.08, 55, z, 12],
          [s * x * 1.06, 21, z, 10],
          [s * x * 0.91, 43 - chest * 0.56, z - 13, 4],
        ])
      }
  }
  // Taper a real neck into the shoulders, including the low grazers.
  const narrow = neck || is('Therizinosaurus')
  const throat = narrow ? 39 : plates ? 49 : bulky ? 80 : raptor ? 48 : 68
  const reach = dippy ? 0.59 : brachio ? 0.78 : 0.63
  p.sweep(
    color,
    [
      [0, 59, depth * 0.36, girth * 0.79],
      [0, height * 0.57, forward * reach, throat * 1.28],
      [0, height * 0.83, forward * (dippy ? 0.83 : 0.92), throat * 0.93],
      [0, height, forward, throat],
    ],
    1,
    14,
  )
  if (narrow) {
    p.sweep(
      belly,
      [
        [0, 40, depth * 0.85, 47],
        [0, height * 0.51, forward * reach + 43, 32],
        [0, height * 0.79, forward * (dippy ? 0.83 : 0.92) + 31, 24],
        [0, height - 8, forward + 30, 22],
      ],
      0.77,
      12,
    )
  }
  // Mottled flanks, neck spots and broken bands are imagined colours.
  for (const s of sides) {
    for (let k = -2; k <= 2; k++) {
      const z = k * depth * 0.3
      const x = girth * Math.sqrt(0.89 - (z / depth) ** 2)
      if (rex || is('Allosaurus', 'Carnotaurus') || duck)
        p.branch(
          accent,
          [s * x * 0.81, 43 + chest * (0.72 - 0.066 * k * k), z - 18],
          [s * x * 1.05, 25 + 12 * (k % 2), z + 9],
          21,
          2,
        )
      else p.oval(accent, s * x, 78, z, 11, 16 + ((k + 2) % 3) * 5, 19, s * 0.29)
    }
    if (neck)
      for (let j = 0; j < 5; j++) {
        const u = (j + 1) / 6
        p.oval(
          accent,
          s * (53 - u * 19),
          height * (0.49 + u * 0.48),
          forward * (reach + (1 - reach) * u),
          9,
          15,
          13,
        )
      }
  }
  if (spino) {
    // A single continuous sail with a high rear lobe and a lower shoulder.
    for (const trim of [false, true]) {
      const top = [32, 119, 192, 223, 215, 204, 185, 121, 38]
      p.form(
        trim ? '#ffd35b' : accent,
        top.map((v, i) => {
          const base = 66 + 56 * Math.sin((Math.PI * i) / 8)
          return [-229 + i * 44, trim ? 16 : 13, trim ? 13 : v * 0.57, 0, -base - v * (trim ? 1 : 0.44)]
        }),
        2.8,
        10,
      ).rotateX(Math.PI / 2)
    }
  }
  if (plates || dippy) {
    for (let j = 0; j < 7; j++) {
      const a = -1.1 + j * 0.36
      const h = (plates ? (kentro ? 144 : 165) : 37) * (1 - Math.abs(3 - j) * 0.14)
      const z = -Math.sin(a) * depth
      const y = 36 + (four ? 97 : 116) * Math.cos(a)
      if (kentro && j > 2) {
        for (const s of sides) p.branch(ivory, [s * 23, y, z], [s * 119, y + h, z - 80], 21, 1)
      } else {
        p.form(
          j % 2 ? accent : is('Stegosaurus') ? '#ffba37' : accent,
          [
            [0, 18, 28],
            [h * 0.65, 14, plates ? 49 : 18],
            [h, 4, 9],
          ],
          2,
          8,
        )
          .rotateX(-a * 0.69)
          .translate(plates ? (j % 2 ? 28 : -28) : 0, y, z)
      }
    }
  }
  if (kentro) for (const s of sides) p.branch(ivory, [s * 92, 67, 61], [s * 226, 146, -35], 24, 1)
  if (armour) {
    p.orb(accent, 0, 97, -17, 174, 85, 202)
    for (const s of sides)
      for (let k = -2; k <= 2; k++) {
        p.branch(ivory, [s * 138, 115, k * 49], [s * 192, 144, k * 59], 23, 1)
        p.oval('#d68338', s * 56, 165 - 8 * k * k, k * 51, 30, 28, 36)
      }
  }
  if (!four)
    for (const s of sides) {
      if (is('Carnotaurus')) {
        p.oval(color, s * 108, 55, 65, 18, 32, 21, s * 0.4)
        continue
      }
      const reach = rex ? 43 : is('Therizinosaurus') ? 116 : 96
      p.sweep(color, [
        [s * girth * 0.68, 93, 52, rex ? 27 : 36],
        [s * 132, 52, 69, 29],
        [s * 133, 73, 65 + reach, 21],
      ])
      p.oval(belly, s * 133, 72, 70 + reach, 25, 23, 26)
      if (raptor) {
        // Long swept flight feathers, with contrasting tips on the wrists.
        for (let j = 0; j < 4; j++) {
          const x = s * (196 + j * 13)
          p.branch(
            j % 2 ? belly : accent,
            [s * 130, 65, 113 + j * 14],
            [x, 47 - j * 14, -87 + j * 31],
            25,
            3,
          )
        }
      } else if (feathers)
        for (let j = 0; j < 3; j++)
          p.oval(accent, s * (131 + j * 12), 56 - j * 12, 67 + j * 17, 17, 26, 53, s * 0.24)
      if (is('Iguanodon')) p.branch(ivory, [s * 133, 78, 165], [s * 185, 171, 170], 23, 1)
      for (const k of rex ? [-1, 1] : [-1, 0, 1]) {
        const x = s * 133 + k * 16
        const long = is('Therizinosaurus')
        p.sweep(ivory, [
          [x, 76, 78 + reach, long ? 13 : 8],
          [x + k * 8, 68, (long ? 138 : 102) + reach, long ? 11 : 6],
          [x + k * 17, long ? -39 : 53, (long ? 211 : 112) + reach, 1],
        ])
      }
    }
  p.finish(body)

  const tail = joint(body, 0, 35, -depth * 0.68)
  const length = build.tail
  p.sweep(
    color,
    [
      [0, 0, 0, bulky ? 84 : 74],
      [-side * 5, 2, -85, 59],
      [-side * 30, 8, -length * 0.66, 34],
      [-side * 67, 22, -length * 0.89, 16],
      [-side * 75, 38, -length, 5],
    ],
    1,
    12,
  )
  if (armour) {
    p.orb(accent, -side * 68, 31, -length, 81, 52, 79)
    p.oval('#f2a449', -side * 68, 63, -length, 61, 29, 56)
  }
  if (dippy)
    p.sweep(accent, [
      [-side * 67, 22, -length * 0.89, 14],
      [-side * 66, 48, -length - 46, 10],
      [side * 25, 115, -length - 119, 3],
    ])
  if (spino) {
    p.form(
      color,
      [
        [-377, 5, 37, -side * 74, -35],
        [-304, 16, 74, -side * 51, -38],
        [-196, 27, 98, -side * 22, -38],
        [-92, 32, 72, -side * 6, -14],
        [0, 41, 48],
      ],
      2,
    ).rotateX(Math.PI / 2)
    p.sweep(accent, [
      [-side * 6, 83, -92, 11],
      [-side * 24, 131, -196, 15],
      [-side * 51, 109, -304, 10],
      [-side * 74, 69, -377, 4],
    ])
  }
  if (plates)
    for (const s of sides)
      for (const k of [0, 1])
        p.branch(
          ivory,
          [-side * 48 + s * 4, 17 + k * 7, -length + 93 - k * 47],
          [-side * 75 + s * 101, 92 + k * 38, -length + 64 - k * 55],
          16,
          1,
        )
  if (feathers)
    for (let k = -2; k <= 2; k++)
      p.oval(accent, -side * 69 + k * 20, 37, -length + 22, 19, 29, 81, -k * 0.36)
  p.finish(tail)
  const feet = sides.flatMap((s) =>
    (four ? [-1, 1] : [0]).map((end) => {
      const lift = brachio ? end * 28 : plates ? -end * 16 : 0
      const hipHeight = hip + lift
      const leg = joint(figure, s * girth * 0.63, hipHeight, end * depth * 0.59 + back)
      const calf = neck ? 45 : bulky ? 49 : raptor ? 25 : four ? 36 : 39
      const knee = four ? 6 : 44
      p.form(
        color,
        [
          [-hipHeight + 21, calf, calf * 1.06, 0, 2],
          [-hipHeight * 0.69, calf * 0.79, calf * 0.88, 0, four ? 0 : -29],
          [-hipHeight * 0.37, calf * 1.04, calf * 1.12, 0, knee],
          [10, calf * 1.21, calf * 1.29, 0, 4],
        ],
        2.3,
        12,
      )
      p.orb(color, 0, -18, 7, calf * 1.39, hipHeight * 0.41, calf * 1.61)
      p.orb(color, 0, -hipHeight + 27, 19, calf * 1.2, 27, four ? 56 : 74)
      for (const k of [-1, 0, 1]) {
        const x = k * calf * 0.55
        if (four) p.oval(ivory, x, -hipHeight + 16, 62 - Math.abs(k) * 6, 12, 13, 14)
        else {
          p.oval(color, x, -hipHeight + 19, 63, calf * 0.45, 18, 41)
          p.branch(
            ivory,
            [x, -hipHeight + 20, 88],
            [x * 1.27, -hipHeight + 7, 130 - Math.abs(k) * 16],
            12,
            1,
          )
        }
      }
      if (raptor)
        p.sweep(ink, [
          [-s * 28, -hip + 26, 74, 15],
          [-s * 36, -hip + 69, 93, 13],
          [-s * 31, -hip + 78, 116, 8],
          [-s * 24, -hip + 58, 134, 1],
        ])
      p.finish(leg)
      const { x, z } = leg.position
      leg.position.set(
        x * Math.cos(turn) + z * Math.sin(turn),
        hipHeight,
        z * Math.cos(turn) - x * Math.sin(turn),
      )
      return { leg, hipHeight, sign: s * (end || 1) }
    }),
  )

  const head = joint(body, 0, height, forward)
  head.scale.set(build.head * build.width, build.head * build.height, build.head)
  p.orb(color, 0, 21, 0, 147, 125, 121)
  const snout = build.nose,
    width = build.muzzle
  if (moonlit) {
    // Mismatched seams, patches and a crooked row of stitches over the brow.
    p.oval('#749966', -side * 49, 101, 78, 59, 34, 22, side * 0.45)
    p.sweep(ink, [
      [-side * 94, 99, 78, 4],
      [-side * 50, 91, 100, 5],
      [-side * 5, 109, 98, 4],
    ])
    for (let n = 0; n < 3; n++)
      p.oval(ivory, -side * (25 + 23 * n), 96, 104 - (n === 2 ? 8 : 0), 4, 12, 6, side * 0.35)
    for (const s of sides) {
      p.oval(ink, s * 118, -18, 85, 33, 5, 10, s * 0.35)
      for (let j = 0; j < 3; j++)
        p.oval('#e8d8a8', s * (97 + j * 17), -25 + j * 6, 98 - 8 * j, 4, 11, 5, -s * 0.2)
    }
  }
  const lip = moonlit ? '#b8ac7a' : beak || is('Pachycephalosaurus') ? '#ffbd5f' : color
  const snub = snout - 65
  // Loft the muzzle along the skull. Flat, flared duck bills, hooked beaks,
  // and the narrow tip and notch of a spinosaur are distinct even in profile.
  if (hornbill) {
    p.form(
      lip,
      [
        [69, 84, 53, 0, 9],
        [113, width, 38, 0, 14],
        [snout, 36, 32, 0, 25],
        [snout + 13, 6, 9, 0, 64],
      ],
      2.3,
    ).rotateX(Math.PI / 2)
  } else if (duck) {
    p.form(
      color,
      [
        [56, 98, 52, 0, 4],
        [snout - 58, 69, 36, 0, 15],
        [snout - 30, 61, 19, 0, 24],
      ],
      2.35,
    ).rotateX(Math.PI / 2)
    p.form(
      lip,
      [
        [snout - 70, 62, 20, 0, 33],
        [snout - 26, width, 21, 0, 34],
        [snout + 5, width * 0.91, 16, 0, 36],
        [snout + 20, width * 0.55, 7, 0, 35],
      ],
      2.7,
    ).rotateX(Math.PI / 2)
  } else if (spino) {
    p.form(
      color,
      [
        [44, 102, 66],
        [135, 67, 44, 0, 9],
        [201, 51, 33, 0, 14],
        [241, 45, 26, 0, 11],
        [279, 62, 37, 0, 21],
        [301, 42, 25, 0, 20],
      ],
      2.55,
    ).rotateX(Math.PI / 2)
  } else {
    p.form(
      lip,
      [
        [43, 117, 62, 0, 8],
        [snout * 0.72, width, 43, 0, 8],
        [snout - 4, width * 0.87, 37, 0, 16],
        [snout + 13, width * 0.58, 24, 0, 18],
      ],
      2.65,
      18,
    ).rotateX(Math.PI / 2)
  }
  for (const s of sides) {
    p.oval(
      ink,
      s * (hornbill ? 33 : spino ? 29 : 36),
      duck ? -14 : hornbill ? 5 : spino ? 14 : 21,
      snout - (hornbill ? 34 : 17),
      8,
      6,
      11,
    )
    if (spino)
      for (let j = 0; j < 5; j++)
        p.branch(
          ivory,
          [s * (52 - 5 * Math.sin(j)), -33, 138 + 29 * j],
          [s * 52, -74 + 8 * (j % 2), 144 + 29 * j],
          10,
          1,
        )
    p.oval(belly, s * 115, -15, 70, 28, 16, 20, s * 0.15)
    if (rex) {
      p.oval(accent, s * 79, 96, 65, 54, 17, 25, s * 0.32)
      for (let j = 0; j < 3; j++)
        p.branch(
          accent,
          [s * (65 + j * 29), 124 - 17 * j, 28],
          [s * (79 + j * 31), 78 - 32 * j, 52],
          19,
          3,
        )
    }
    if (raptor) {
      p.oval(accent, s * 112, 52, 67, 52, 31, 18, s * 0.31)
      for (let j = 0; j < 3; j++)
        p.branch(
          j === 1 ? belly : accent,
          [s * (33 + j * 25), 109 - j * 9, 5],
          [s * (44 + j * 55), 227 - j * 38, -177 - j * 27],
          35,
          4,
        )
    }
    if (teeth && !spino)
      for (const k of rex ? [0, 1, 2] : raptor ? [0] : [0, 1])
        p.branch(
          ivory,
          [s * (width - 34 - k * 24), -42, snout - 9 + k * 7],
          [s * (width - 39 - k * 24), (rex ? -90 : -72) + k * 9, snout - 13 + k * 6],
          rex ? 15 : 12,
          2,
        )
    if (is('Carnotaurus', 'Allosaurus'))
      p.branch(
        is('Carnotaurus') ? ivory : accent,
        [s * 93, 100, 13],
        [s * 153, is('Carnotaurus') ? 190 : 139, 41],
        36,
        3,
      )
    if (is('Dilophosaurus')) {
      p.orb(accent, s * 49, 136, 11, 24, 89, 131, -s * 0.28)
      p.orb(belly, s * 52, 151, 28, 25, 51, 87, -s * 0.28)
    }
    if (frill) {
      p.orb(accent, s * 82, 84, -67, 115, 142, 37, -s * 0.42)
      p.orb(color, s * 85, 79, -45, 91, 121, 31, -s * 0.42)
      for (let k = 0; k < 4; k++) {
        const a = 0.18 + k * 0.44
        const x = s * (61 + 126 * Math.sin(a)),
          y = 65 + 143 * Math.cos(a)
        const size = is('Styracosaurus') ? 117 : 13
        p.branch(ivory, [x, y, -71], [x + size * s * Math.sin(a), y + size * Math.cos(a), -83], 24, 2)
      }
      if (is('Triceratops')) p.branch(ivory, [s * 75, 100, 63], [s * 99, 202, 212], 30, 2, 12)
    }
    if (is('Velociraptor', 'Oviraptor', 'Therizinosaurus'))
      for (const k of [0, 1, 2])
        p.oval(
          k === 1 ? belly : accent,
          s * (119 + k * 8),
          53 - 32 * k,
          -14,
          61,
          17,
          41,
          s * (0.61 - k * 0.28),
        )
    if (armour) p.branch(ivory, [s * 110, 74, 0], [s * 178, 105, -45], 32, 2)
  }
  if (frill) p.branch(ivory, [0, 1, 126], [0, is('Styracosaurus') ? 134 : 66, 186], 25, 2)
  if (is('Parasaurolophus'))
    p.sweep(
      accent,
      [
        [0, 93, 61, 34],
        [0, 137, -31, 47],
        [-side * 71, 181, -134, 36],
        [-side * 163, 205, -211, 25],
      ],
      1,
      12,
    )
  if (is('Corythosaurus', 'Oviraptor')) {
    p.orb(
      accent,
      0,
      128,
      3,
      is('Oviraptor') ? 41 : 78,
      is('Oviraptor') ? 78 : 105,
      is('Oviraptor') ? 79 : 136,
    )
    p.orb(belly, 0, 155, 51, 31, 47, 53)
  }
  if (is('Pachycephalosaurus', 'Ankylosaurus')) {
    p.orb(accent, 0, 100, -7, 130, armour ? 63 : 107, 96)
    for (let j = -3; j <= 3; j++) p.oval(ivory, 44 * j, 111 - 3 * j * j, 86 - 7 * j * j, 22, 22, 24)
  }
  if (brachio) p.orb(color, 0, 115, 39, 79, 58, 74)
  if (is('Therizinosaurus'))
    for (let j = -1; j <= 1; j++) p.oval(accent, j * 43, 135, -42, 24, 52, 73, -j * 0.5)
  p.finish(head)
  const eyes = joint(head, 0, 53, 0)
  for (const s of sides) {
    const x = s * 79
    if (moonlit) {
      p.oval('#1b142a', x, -6, 94, 45, 54, 29)
      if (s === side) {
        p.oval('#fcf39a', x, -12, 113, 29, 32, 20)
        p.oval('#a63546', x - s * 4, -12, 130, 12, 18, 7)
        p.oval(ink, x - s * 4, -12, 136, 5, 12, 3)
      } else {
        for (const diagonal of sides) p.oval('#ffe1aa', x, 0, 122, 6, 27, 6, diagonal * 0.78)
      }
      continue
    }
    p.orb(ink, x, 0, 91, 34, 45, 21)
    p.oval('#6b4462', x, -16, 108, 21, 17, 6)
    p.oval('#ffffff', x - 9, 15, 110, 12, 14, 7)
    p.oval('#fff6d5', x + 10, -12, 114, 5, 5, 4)
    p.oval(ink, x, 47, 71, 27, 7, 14, s * (teeth ? 0.26 : -0.19))
  }
  p.finish(eyes)
  const jaw = joint(head, 0, -45, 42)
  p.orb(belly, 0, -25, (snout - 55) * 0.5, width - 7, duck ? 23 : 31, (snout - 45) * 0.5)
  if (spino || raptor || rex || duck)
    p.orb('#68263c', 0, -10, (snout - 52) * 0.5, width - 11, 17, (snout - 48) * 0.5)
  p.oval('#68263c', 0, -4, snub - 64, width - 11, 19, 74)
  p.oval('#68263c', 0, -6, snub - 32, width - 10, 21, 66)
  p.oval('#ff7177', 0, 2, snub - 8, width * 0.58, 14, 44)
  if (moonlit) {
    p.oval('#452a42', 0, -20, snout - 57, width - 5, 21, 55)
    for (let k = -2; k <= 2; k++) {
      if (k === (index % 5) - 2) continue
      const x = width * 0.31 * k
      p.branch(
        ivory,
        [x, -26, snout - 8 - 6 * k * k],
        [x + 4, -3 + 7 * (k % 2), snout - 3 - 6 * k * k],
        11,
        5,
      )
    }
  }
  p.finish(jaw)
  function animate(time: number, energy: number, xr = false, walker?: { talking: boolean }) {
    const t = time < 0 ? performance.now() / 1000 : time
    const beat = Math.sin((t * Math.PI) / 0.3 + index)
    const step = walker
      ? Math.sin(t * (bulky ? 6 : raptor ? 16 : 9))
      : raptor || is('Oviraptor')
        ? Math.sin(t * 21) * energy
        : beat * energy * (bulky ? 0.28 : 0.44)
    const sway = Math.sin(t * (2.2 + 0.19 * (index % 6)) + index)
    body.rotation.y = turn + 0.065 * sway
    body.position.y = hip + 10 * Math.abs(step) + energy * (four ? 12 : 22)
    body.rotation.x = lean + (neck ? 0.038 : bulky ? 0.075 : 0.098) * beat * energy
    body.rotation.z = (frill ? 0.057 : duck ? 0.091 : 0.022) * sway * energy
    // The pivot sits above the millimetre-scaled mesh. Its translation is in metres.
    figure.position.y =
      (raptor && !walker ? 0.059 * step ** 2 : 0) + (moonlit ? 0.018 + 0.015 * sway : 0)
    // On the pads curve long tails towards the back of the stage. Give them
    // room to sweep sideways again in the meadow and on the portrait sheet.
    tail.rotation.y =
      walker || portrait
        ? 0.045 * side + (armour || plates ? 0.37 : spino ? 0.32 : 0.17) * sway
        : -turn * (build.tail > 290 ? 0.74 : 0.53) + (armour || plates || spino ? 0.17 : 0.095) * sway
    tail.rotation.x = -lean + 0.07 * beat + energy * (plates ? 0.26 : bulky ? 0.09 : 0.16)
    head.rotation.set(
      (xr ? -0.13 : -0.29) -
        lean -
        energy * (rex ? 0.35 : frill ? 0.24 : duck ? 0.28 : spino ? -0.14 : 0.12) +
        (neck ? 0.15 : plates ? 0.09 : 0) * sway,
      -turn * (spino ? 0.29 : duck || neck ? 0.42 : frill ? 0.82 : 0.58) + 0.15 * sway,
      0.065 * sway + energy * beat * 0.1,
    )
    if (is('Pachycephalosaurus')) head.rotation.x += 0.27 * energy * beat
    if (is('Dilophosaurus', 'Oviraptor')) head.rotation.z += 0.23 * energy * sway
    if (is('Therizinosaurus')) body.rotation.z += 0.17 * energy * beat
    if (armour) tail.rotation.y += 0.12 * beat * energy
    jaw.rotation.x =
      0.018 + (walker?.talking ? 0.24 * (1 + beat) : energy * (rex ? 0.79 : 0.38 + 0.05 * (index % 5)))
    if (moonlit) {
      const lurch = Math.sin(t * 2.6 + index)
      head.rotation.z += side * (0.22 + 0.09 * lurch)
      jaw.rotation.x += 0.15 + 0.09 * lurch
      body.rotation.z += 0.07 * lurch
      body.rotation.x += 0.05 * (1 - lurch)
    }
    eyes.scale.y = Math.max(0.085, Math.min(1, Math.abs(((t + index * 0.72) % 3.6) - 1.3) * 13))
    for (const { leg, sign, hipHeight } of feet) {
      leg.rotation.y = body.rotation.y
      leg.rotation.x = step * sign * 0.39
      leg.position.y = hipHeight + Math.max(0, step * sign * 34)
    }
  }
  animate(0, 0)
  return { root, animate }
}

// Leave the middle of the meadow free for throws, walks and conversations.
export function dinosaurGarden(bank: T.Group) {
  const garden = joint(bank)
  garden.scale.setScalar(0.001)
  const p = new Sculpt()
  for (const side of sides) {
    const x = side * 2520
    p.sweep('#956048', [
      [x, -100, -1180, 145],
      [x + side * 90, 490, -1200, 104],
      [x, 1220, -1250, 92],
    ])
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4,
        dx = Math.sin(a),
        dz = Math.cos(a)
      p.oval(
        j % 2 ? '#21af7b' : '#319366',
        x + dx * 397,
        1210 + (j % 2) * 93,
        -1250 + dz * 397,
        587,
        86,
        173,
        -0.29,
        -a + Math.PI / 2,
      )
    }
    for (let j = 0; j < 7; j++) {
      const cx = x + side * (j * 138 - 390)
      for (let k = -2; k <= 2; k++) {
        p.oval(
          k % 2 ? '#37b977' : '#18866a',
          cx + k * 73,
          68,
          -1260 + 42 * (j % 3),
          69,
          154 + j * 18,
          49,
          -k * 0.57,
        )
      }
    }
    for (let j = 0; j < 3; j++) {
      const cx = side * (1880 + j * 150),
        y = j === 1 ? 112 : 72
      p.oval('#ffedb9', cx, y, -1165, 89, 125, 84, 0.2 * (j - 1))
      for (const k of [-1, 1]) p.oval('#f39051', cx + 34 * k, y + 32 * k, -1096, 22, 25, 13)
    }
  }
  p.finish(garden)
  return garden
}
