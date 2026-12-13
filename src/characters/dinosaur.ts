import * as T from 'three'
import { joint } from '../cel'
import { Sculpt } from '../sculpt'
import { dinosaurs } from './dinosaurs.mjs'

const ivory = '#fff4d4',
  ink = '#261834',
  sides = [-1, 1]

// Modelled like the meadow visitors, with one cel-shaded batch per moving joint.
// The tail and body turn in profile while the face looks towards the audience.
export function dinosaur(index: number) {
  const { name, color, accent, belly } = dinosaurs[index]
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
  figure.scale.setScalar(rex ? 0.00125 : raptor ? 0.00087 : neck ? 0.00094 : 0.00106)
  const side = index % 2 ? -1 : 1
  const turn = side * (is('Spinosaurus') ? 0.96 : four ? 0.75 : raptor ? 0.85 : 0.45)
  const hip = four ? 169 : 206
  const body = joint(figure, 0, hip, four ? -45 : -18)
  const depth = four ? 177 : rex ? 142 : 119
  p.orb(color, 0, 45, 0, rex ? 139 : 122, four ? 112 : 143, depth)
  p.orb(belly, 0, 23, depth * 0.49, 98, four ? 88 : 119, depth * 0.63)
  for (const s of sides)
    for (let k = 0; k < 3; k++) {
      p.oval(accent, s * (112 - k * 8), 64 + 17 * k, (k - 1) * 42, 14, 24 - k * 3, 16, s * 0.32)
    }
  const height = neck
    ? is('Diplodocus')
      ? 354
      : 413
    : four
      ? plates
        ? 113
        : 146
      : is('Therizinosaurus')
        ? 273
        : 214
  const forward = four ? 174 : raptor ? 88 : 56
  if (neck || is('Therizinosaurus')) {
    p.sweep(
      color,
      [
        [0, 69, 38, 85],
        [0, 164, 122, 64],
        [0, height - 60, forward - 15, 48],
        [0, height, forward, 55],
      ],
      1,
      14,
    )
    p.sweep(
      belly,
      [
        [0, 86, depth * 0.9, 49],
        [0, 178, 183, 40],
        [0, height - 62, forward + 30, 35],
        [0, height, forward + 33, 31],
      ],
      0.62,
      12,
    )
  }
  if (plates || is('Spinosaurus', 'Iguanodon', 'Diplodocus')) {
    for (let j = 0; j < 7; j++) {
      const a = -1.1 + j * 0.36
      const h = (plates ? 117 : is('Spinosaurus') ? 183 : 51) * (1 - Math.abs(3 - j) * 0.14)
      const z = -Math.sin(a) * depth - (is('Spinosaurus') ? 75 : 0)
      const y = 36 + (four ? 97 : 116) * Math.cos(a)
      if (is('Kentrosaurus') && j > 2) {
        for (const s of sides) p.branch(ivory, [s * 23, y, z], [s * 97, y + h, z - 64], 21, 1)
      } else {
        p.form(
          j % 2 ? accent : is('Stegosaurus', 'Spinosaurus') ? '#ffba37' : accent,
          [
            [0, 18, 28],
            [h * 0.65, 14, plates ? 38 : 31],
            [h, 4, 9],
          ],
          2,
          8,
        )
          .rotateX(-a * 0.69)
          .translate(plates ? (j % 2 ? 20 : -20) : 0, y, z)
      }
    }
  }
  if (armour) {
    p.orb(accent, 0, 97, -17, 132, 87, 166)
    for (const s of sides)
      for (let k = -2; k <= 2; k++) {
        p.branch(ivory, [s * 95, 115, k * 49], [s * 155, 144, k * 59], 23, 1)
        p.oval('#d68338', s * 51, 165 - 8 * k * k, k * 51, 30, 28, 36)
      }
  }
  if (!four)
    for (const s of sides) {
      const reach = is('Tyrannosaurus', 'Carnotaurus') ? 49 : 96
      p.sweep(color, [
        [s * 88, 99, 40, 38],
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
      if (is('Iguanodon')) p.branch(ivory, [s * 133, 78, 162], [s * 151, 137, 161], 14, 1)
      for (const k of [-1, 1]) {
        const x = s * 133 + k * 11
        const long = is('Therizinosaurus')
        p.sweep(ivory, [
          [x, 76, 78 + reach, 10],
          [x, 72, 102 + reach, 7],
          [x, long ? 2 : 59, (long ? 153 : 109) + reach, 1],
        ])
      }
    }
  p.finish(body)

  const tail = joint(body, 0, 35, -depth * 0.68)
  const length = is('Diplodocus') || raptor ? 390 : four ? 287 : 265
  p.sweep(
    color,
    [
      [0, 0, 0, 74],
      [-side * 8, 5, -88, 57],
      [-side * 48, 35, -length * 0.69, 32],
      [-side * 105, 86, -length, 6],
    ],
    1,
    12,
  )
  if (armour) p.orb(accent, -side * 96, 70, -length, 64, 44, 66)
  if (plates)
    for (const s of sides)
      for (const k of [0, 1])
        p.branch(
          ivory,
          [-side * 64 + s * 4, 41 + k * 22, -length + 93 - k * 47],
          [-side * 75 + s * 78, 105 + k * 31, -length + 64 - k * 55],
          16,
          1,
        )
  if (feathers)
    for (let k = -1; k <= 1; k++)
      p.oval(accent, -side * 94 + k * 26, 81, -length + 24, 20, 32, 94, -k * 0.36)
  p.finish(tail)
  const feet = sides.flatMap((s) =>
    (four ? [-1, 1] : [0]).map((end) => {
      const leg = joint(figure, s * 80, hip, end * 101 + (four ? -42 : -36))
      p.form(
        color,
        [
          [-hip + 21, 44, 52, 0, 9],
          [-hip + 58, 39, 37],
          [-60, 46, 43, 0, 13],
          [4, 52, 54],
        ],
        2.45,
        12,
      )
      p.orb(color, 0, -15, 5, 54, 69, 61)
      p.orb(color, 0, -hip + 32, 26, 53, 32, 76)
      for (const k of [-1, 0, 1]) p.oval(ivory, k * 23, -hip + 20, 86 - Math.abs(k) * 8, 13, 14, 23)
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
        hip,
        z * Math.cos(turn) - x * Math.sin(turn),
      )
      return { leg, sign: s * (end || 1) }
    }),
  )

  const head = joint(body, 0, height, forward)
  head.scale.setScalar(neck ? 0.74 : plates ? 0.81 : frill ? 0.93 : rex ? 1.12 : raptor ? 0.89 : 1)
  p.orb(color, 0, 21, 0, 147, 125, 121)
  const snout = is('Spinosaurus') ? 224 : raptor ? 197 : rex ? 180 : beak ? 148 : 161
  const width = is('Spinosaurus', 'Oviraptor') ? 78 : raptor ? 71 : rex ? 130 : beak ? 93 : 114
  const lip = beak ? '#ffb946' : color
  const snub = snout - 65
  p.form(
    lip,
    [
      [-51, width - 9, 74, 0, snub],
      [-38, width, 80, 0, snub],
      [-5, width - 3, 76, 0, snub],
      [17, width * 0.68, 51, 0, snub - 5],
    ],
    2.65,
    18,
  )
  for (const s of sides) {
    p.oval(ink, s * 36, 8, snout - 16, 7, 6, 11)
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
    if (teeth)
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
        [s * 153, is('Carnotaurus') ? 181 : 133, 41],
        36,
        3,
      )
    if (is('Dilophosaurus')) p.orb(accent, s * 52, 131, 7, 22, 68, 110, -s * 0.31)
    if (frill) {
      p.orb(accent, s * 82, 84, -67, 115, 142, 37, -s * 0.42)
      p.orb(color, s * 85, 79, -45, 91, 121, 31, -s * 0.42)
      for (let k = 0; k < 4; k++) {
        const a = 0.18 + k * 0.44
        const x = s * (61 + 126 * Math.sin(a)),
          y = 65 + 143 * Math.cos(a)
        const size = is('Styracosaurus') ? 96 : 26
        p.branch(ivory, [x, y, -71], [x + size * s * Math.sin(a), y + size * Math.cos(a), -83], 24, 2)
      }
      if (is('Triceratops')) p.branch(ivory, [s * 75, 100, 63], [s * 106, 211, 137], 30, 2, 12)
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
    p.orb(accent, 0, 128, 3, is('Oviraptor') ? 45 : 86, 85, 94)
    p.orb(belly, 0, 155, 51, 31, 47, 53)
  }
  if (is('Pachycephalosaurus', 'Ankylosaurus')) {
    p.orb(accent, 0, 100, -7, 130, armour ? 63 : 107, 96)
    for (let j = -3; j <= 3; j++) p.oval(ivory, 44 * j, 111 - 3 * j * j, 86 - 7 * j * j, 22, 22, 24)
  }
  if (is('Therizinosaurus', 'Diplodocus', 'Brachiosaurus', 'Stegosaurus', 'Kentrosaurus')) {
    for (let j = -1; j <= 1; j++)
      p.oval(accent, j * 37, 132 - 12 * Math.abs(j), -30, 22, feathers ? 58 : 27, 49, -j * 0.5)
  }
  p.finish(head)
  const eyes = joint(head, 0, 53, 0)
  for (const s of sides) {
    const x = s * 79
    p.orb(ink, x, 0, 91, 34, 45, 21)
    p.oval('#6b4462', x, -16, 108, 21, 17, 6)
    p.oval('#ffffff', x - 9, 15, 110, 12, 14, 7)
    p.oval('#fff6d5', x + 10, -12, 114, 5, 5, 4)
    p.oval(ink, x, 47, 71, 27, 7, 14, s * (teeth ? 0.26 : -0.19))
  }
  p.finish(eyes)
  const jaw = joint(head, 0, -45, 42)
  p.orb(belly, 0, -24, snub - 44, width - 7, 35, 77)
  p.oval('#68263c', 0, -4, snub - 64, width - 11, 19, 74)
  p.oval('#68263c', 0, -6, snub - 32, width - 10, 21, 66)
  p.oval('#ff7177', 0, 2, snub - 8, width * 0.58, 14, 44)
  p.finish(jaw)
  function animate(time: number, energy: number, xr = false, walker?: { talking: boolean }) {
    const t = time < 0 ? performance.now() / 1000 : time
    const beat = Math.sin((t * Math.PI) / 0.3 + index)
    const step = walker ? Math.sin(t * 9) : raptor ? Math.sin(t * 21) * energy : beat * energy * 0.44
    const sway = Math.sin(t * (2.2 + 0.19 * (index % 6)) + index)
    body.rotation.y = turn + 0.065 * sway
    body.position.y = hip + 10 * Math.abs(step) + energy * (four ? 12 : 22)
    body.rotation.x = (raptor ? 0.32 : 0) + 0.057 * beat * energy
    figure.position.y = raptor && !walker ? 59 * step ** 2 : 0
    tail.rotation.y = 0.095 * side + 0.28 * sway
    tail.rotation.x = 0.15 * beat + energy * 0.32
    head.rotation.set(
      (xr ? -0.13 : -0.29) - (raptor ? 0.32 : 0) - energy * (rex ? 0.34 : 0.09 + 0.03 * (index % 4)),
      -turn * (is('Spinosaurus', 'Parasaurolophus') ? 0.48 : 0.75) + 0.13 * sway,
      0.065 * sway + energy * beat * 0.1,
    )
    jaw.rotation.x =
      0.018 + (walker?.talking ? 0.24 * (1 + beat) : energy * (rex ? 0.79 : 0.38 + 0.05 * (index % 5)))
    eyes.scale.y = Math.max(0.085, Math.min(1, Math.abs(((t + index * 0.72) % 3.6) - 1.3) * 13))
    for (const { leg, sign } of feet) {
      leg.rotation.y = body.rotation.y
      leg.rotation.x = step * sign * 0.39
      leg.position.y = hip + Math.max(0, step * sign * 34)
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
