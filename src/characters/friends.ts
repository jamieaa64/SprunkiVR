import * as T from 'three'
import { joint, Piece, portrait } from '../cel'
import { expressions } from './expressions'

const ink = '#251b30',
  milk = '#fff9e7',
  gold = '#ffe568'
const lime = '#9edf25',
  fern = '#62b62a',
  pine = '#2c823d',
  orange = '#ff9022'
const lilac = '#b18aff',
  purple = '#8737d7',
  grape = '#522185'
const sides = [-1, 1]

function crest(p: Piece, x: number, y: number, z: number, size: number, angle = 0) {
  p.form(
    orange,
    [
      [0, size * 0.55, size * 0.82],
      [size * 0.46, size * 0.44, size * 0.58, 0, -size * 0.08],
      [size, size * 0.1, size * 0.13, 0, -size * 0.31],
    ],
    3,
    8,
  )
    .rotateX(angle)
    .translate(x, y, z)
}

// Simon Says fits the same hood and tail to the performers' costume.
export { hood as rexHood, tail as rexTail }

function hood(p: Piece) {
  // Green lining behind the hair, with a peaked muzzle over the fringe.
  p.form(
    pine,
    [
      [-143, 76, 57, 0, -53],
      [-103, 153, 101, 0, -56],
      [-23, 184, 139, 0, -57],
      [84, 185, 127, 0, -41],
      [143, 135, 106, 0, -20],
      [163, 75, 78],
    ],
    2.5,
    24,
  )
  p.form(
    fern,
    [
      [47, 178, 136, 0, -32],
      [88, 190, 163, 0, -16],
      [151, 157, 147, 0, -13],
      [179, 89, 96, 0, -9],
      [184, 37, 38],
    ],
    2.5,
    24,
  )
  p.form(
    '#468523',
    [
      [82, 137, 106, 0, 82],
      [104, 151, 122, 0, 81],
      [127, 148, 118, 0, 78],
    ],
    3,
  )
  p.form(
    lime,
    [
      [99, 150, 122, 0, 84],
      [113, 152, 126, 0, 84],
      [153, 133, 112, 0, 74],
      [166, 85, 94, 0, 64],
    ],
    3.1,
    24,
  )
  for (const side of sides) {
    p.oval('#416321', side * 39, 132, 204, 8, 12, 5, side * -0.18, side * 0.19)
    p.oval('#28462e', side * 153, 118, 95, 40, 32, 18, side * 0.23, side * 1.14)
    p.oval('#ffda29', side * 159, 118, 99, 34, 26, 14, side * 0.23, side * 1.14)
    p.oval(ink, side * 160, 120, 112, 21, 25, 15, 0, side * 1.14)
    p.oval(milk, side * 168, 132, 124, 7, 8, 7)
    for (const [x, y, z] of [
      [34, 101, 195],
      [96, 96, 183],
      [139, 88, 137],
    ]) {
      p.form(
        milk,
        [
          [-34, 5, 5],
          [-12, 16, 13],
          [7, 17, 14],
        ],
        3,
        10,
      )
        .rotateZ(-side * 0.13)
        .translate(side * x, y, z)
    }
    for (const [y, z, r] of [
      [25, -49, 12],
      [0, -73, 8],
      [-14, -44, 7],
    ]) {
      p.oval('#245a38', side * 182, y, z, 6, r, r)
    }
  }
  for (const [y, z, a] of [
    [159, 92, 0.08],
    [166, -16, -0.28],
    [126, -117, -0.66],
    [73, -156, -1.13],
    [7, -176, -1.56],
    [-65, -153, -2.1],
  ])
    crest(p, 0, y, z, 69, a)
}

function hairstyle(p: Piece, e: boolean) {
  const base = e ? '#a35121' : '#653023',
    mid = e ? '#d87724' : '#8e4323',
    light = e ? '#f9a734' : '#bc602b'
  p.form(
    base,
    [
      [-137, 68, 64, 0, -35],
      [-102, 132, 99, 0, -38],
      [-13, 163, 120, 0, -42],
      [79, 161, 148, 0, -17],
      [137, 127, 116, 0, -12],
      [154, 66, 69],
    ],
    2.35,
    24,
  )
  for (const s of sides) {
    p.sweep(mid, [
      [113 * s, 67, 79, 41],
      [151 * s, 0, 30, 31],
      [160 * s, -62, 13, 22],
      [183 * s, -85, 28, 1],
    ])
    p.sweep(base, [
      [124 * s, 12, 3, 37],
      [135 * s, -79, 1, 33],
      [160 * s, -121, 1, 2],
    ])
    p.sweep(
      mid,
      [
        [108 * s, 57, 94, 32],
        [129 * s, -4, 94, 21],
        [125 * s, -42, 97, 11],
        [s * (e ? 105 : 130), -57, 115, 1],
      ],
      0.82,
    )
    p.sweep(
      light,
      [
        [69 * s, 96, 101, 29],
        [116 * s, 62, 105, 34],
        [149 * s, 32, 82, 21],
        [178 * s, 41, 50, 1],
      ],
      0.84,
    )
  }
  if (e) {
    p.sweep(
      mid,
      [
        [-20, 119, 96, 39],
        [-64, 72, 122, 32],
        [-111, 38, 105, 20],
        [-156, 49, 86, 1],
      ],
      0.72,
    )
    p.sweep(
      light,
      [
        [-24, 127, 121, 38],
        [17, 77, 144, 35],
        [68, 44, 139, 19],
        [102, 44, 117, 1],
      ],
      0.76,
    )
    p.sweep(
      light,
      [
        [23, 132, 118, 28],
        [73, 85, 139, 31],
        [123, 64, 117, 20],
        [161, 78, 89, 1],
      ],
      0.83,
    )
    p.sweep(
      '#ffdf70',
      [
        [3, 70, 170, 2],
        [16, 72, 172, 7],
        [37, 74, 171, 1],
      ],
      0.42,
    )
  } else {
    for (const s of sides) {
      p.sweep(mid, [
        [78 * s, 130, -53, 39],
        [117 * s, 64, -89, 39],
        [150 * s, -2, -90, 19],
        [167 * s, -16, -84, 1],
      ])
      p.sweep(base, [
        [64 * s, 58, -120, 37],
        [88 * s, -23, -124, 31],
        [122 * s, -78, -110, 1],
      ])
    }
    p.form(
      mid,
      [
        [66, 163, 132],
        [125, 159, 144, 4],
        [166, 115, 111, 17],
        [184, 52, 70, 29],
        [186, 15, 25, 35],
      ],
      2.15,
      24,
    )
    p.sweep(mid, [
      [-38, 142, 25, 42],
      [21, 183, 23, 28],
      [71, 211, 18, 16],
      [98, 212, 9, 1],
    ])
    p.sweep(mid, [
      [65, 129, 56, 45],
      [121, 140, 45, 33],
      [170, 162, 5, 1],
    ])
    p.sweep(mid, [
      [-73, 90, 103, 37],
      [-126, 59, 99, 33],
      [-180, 20, 66, 1],
    ])
    p.sweep(mid, [
      [76, 127, 88, 48],
      [115, 88, 111, 37],
      [161, 54, 89, 1],
    ])
    p.sweep(
      light,
      [
        [4, 135, 95, 47],
        [49, 93, 129, 44],
        [90, 58, 138, 24],
        [116, 42, 116, 1],
      ],
      0.86,
    )
    p.sweep(
      mid,
      [
        [-52, 132, 88, 58],
        [-30, 88, 136, 43],
        [4, 47, 149, 25],
        [46, 22, 137, 1],
      ],
      0.85,
    )
    p.sweep(
      light,
      [
        [-53, 131, 102, 38],
        [-72, 83, 132, 35],
        [-97, 47, 130, 18],
        [-124, 33, 110, 1],
      ],
      0.8,
    )
    p.sweep(
      '#ef9c49',
      [
        [-51, 81, 165, 1],
        [-29, 86, 171, 6],
        [-14, 94, 167, 1],
      ],
      0.6,
    )
    p.sweep(
      '#ffb351',
      [
        [22, 83, 158, 1],
        [50, 86, 166, 7],
        [61, 91, 162, 2],
      ],
      0.6,
    )
  }
}

// The same two outfits and hairstyles appear on stage, in City and in
// arcade rounds. Reuse their mesh data while each rig owns its pose and face.
function costumePart(build: (p: Piece, e: boolean) => void) {
  const models = new Map<boolean, T.Mesh>()
  return (parent: T.Group, e: boolean) => {
    const model = models.get(e)
    if (model) {
      parent.add(model.clone())
      return
    }
    const p = new Piece()
    build(p, e)
    models.set(e, p.finish(parent).clone())
  }
}

const hair = costumePart((p, e) => {
  for (const s of sides) {
    p.oval('#ffb57b', s * 144, -54, 59, 27, 31, 22, s * -0.39, s * 0.43)
    p.oval('#e57953', s * 151, -53, 75, 14, 17, 8, s * -0.39, s * 0.53)
    p.oval('#ffa16c', s * 148, -60, 78, 10, 10, 7)
  }
  hairstyle(p, e)
  if (e) hood(p)
})
const outfit = costumePart((p, e) => {
  p.form('#fda470', [
    [334, 42, 39],
    [423, 49, 47],
  ])
  if (e) jacket(p)
  else hoodie(p)
})

function face(head: T.Group, e: boolean) {
  const express = portrait(
    head,
    [
      [-136, 19, 26, 0, 44],
      [-128, 63, 74, 0, 36],
      [-104, 107, 103, 0, 24],
      [-66, 137, 122, 0, 17],
      [-32, 145, 127, 0, 15],
      [30, 145, 132, 0, 10],
      [78, 133, 120, 0, 7],
      [111, 95, 97],
      [128, 47, 42],
    ],
    expressions(e),
  )
  hair(head, e)
  return (blink: boolean, speaking: boolean, worried: boolean) =>
    express(blink, speaking, worried ? expressions(e, true) : undefined)
}

function paw(p: Piece, x: number, y: number, z: number, scale = 1) {
  p.oval(gold, x, y, z, 14 * scale, 11 * scale, 4 * scale)
  for (const s of [-1, 0, 1])
    p.oval(
      gold,
      x + s * 12 * scale,
      y + (s ? 13 : 19) * scale,
      z,
      4.6 * scale,
      6 * scale,
      4 * scale,
      -s * 0.35,
    )
}

function jacket(p: Piece) {
  p.form(
    pine,
    [
      [196, 106, 69, 0, -10],
      [289, 83, 63, 0, -7],
      [356, 101, 59, 0, -4],
      [374, 66, 53],
    ],
    2.4,
  )
  // Overlapping pleats fan out from the neckline. Ripple the actual hem
  // so the stripes and scalloped edges still show from the back and sides.
  for (const [i, color] of ['#f689cf', '#bd85fa', '#85bcff', '#ff96dc'].entries()) {
    const y = 167 + i * 43,
      w = 145 - i * 19,
      d = 94 - i * 8
    const skirt = p.form(
      color,
      [
        [y, w, d, 0, 8],
        [y + 11, w - 3, d - 2, 0, 8],
        [y + 57, w - 32, d - 17, 0, 8],
      ],
      2,
      56,
    )
    const { position, color: paint } = skirt.attributes
    for (let v = 0; v < position.count; v++) {
      const a = ((v % 56) * Math.PI) / 28
      const r = v % 2 ? 0.925 : 1
      position.setXYZ(
        v,
        position.getX(v) * r,
        position.getY(v) + Math.abs(Math.sin(a)) * 11 + (v % 2) * 4,
        position.getZ(v) * r,
      )
      if (v < 56 || v % 4 === 0)
        new T.Color(color).lerp(new T.Color(milk), v < 56 ? 0.68 : 0.45).toArray(paint.array, v * 3)
    }
    skirt.computeVertexNormals()
  }
  p.oval('#9854ce', 0, 356, 7, 69, 20, 64)
  for (const [x, y, z] of [
    [23, 317, 77],
    [-34, 276, 81],
    [8, 230, 91],
    [-48, 186, 94],
  ]) {
    p.oval(milk, x, y, z, 2, 10, 3)
    p.oval(milk, x, y, z, 7, 2, 3)
  }
  for (const s of sides) {
    p.sweep(
      fern,
      [
        [s * 57, 343, 48, 21],
        [s * 67, 378, 30, 23],
        [s * 88, 406, 5, 16],
        [s * 111, 408, -35, 12],
      ],
      1.36,
    )
    p.form(
      '#439a30',
      [
        [193, 36, 37, s * 106, 33],
        [217, 37, 38, s * 102, 33],
        [292, 25, 31, s * 76, 31],
        [343, 26, 28, s * 68, 33],
        [368, 32, 28, s * 58, 27],
      ],
      3,
    )
    p.sweep('#def151', [
      [s * 77, 409, 22, 7],
      [s * 47, 368, 52, 6],
      [s * 51, 320, 66, 7],
      [s * 71, 261, 76, 7],
      [s * 91, 207, 79, 8],
    ])
    p.form(
      '#529e29',
      [
        [195, 34, 10],
        [247, 32, 10],
      ],
      5,
    )
      .rotateZ(s * 0.24)
      .translate(s * 151, 0, 78)
    paw(p, s * 99, 218, 89, 0.95)
  }
}

function hoodie(p: Piece) {
  p.form(
    grape,
    [
      [200, 106, 70],
      [236, 109, 72],
    ],
    2.6,
  )
  p.form(
    purple,
    [
      [215, 103, 72],
      [232, 118, 79],
      [282, 100, 76],
      [337, 106, 74],
      [363, 85, 56],
      [376, 56, 48],
    ],
    2.45,
    24,
  )
  p.form('#7025b3', [
    [266, 88, 58, 0, -25],
    [326, 133, 96, 0, -47],
    [378, 130, 92, 0, -48],
    [404, 112, 76, 0, -49],
  ])
  p.form('#a151f3', [
    [352, 100, 67, 0, -8],
    [390, 124, 87, 0, -30],
    [407, 100, 81, 0, -36],
  ])
  for (const s of sides) {
    p.sweep('#dfbfff', [
      [s * 37, 365, 52, 4],
      [s * 44, 342, 72, 4],
      [s * 53, 313, 78, 4],
    ])
    p.oval(gold, s * 53, 312, 78, 5, 7, 5)
    p.oval('#235289', s * 32, 280, 76, 30, 31, 7)
    p.oval('#12deff', s * 32, 283, 80, 28, 28, 7)
    p.oval(gold, s * 32, 284, 86, 16, 16, 5)
    p.oval('#285182', s * 32, 286, 89, 9, 10, 5)
  }
}

function tail(root: T.Group, y: number, z: number, size: number) {
  const g = joint(root, 0, y, z)
  const p = new Piece()
  p.form(fern, [
    [0, 56, 61],
    [66, 49, 52, 0, -10],
    [128, 36, 38, 0, -6],
    [185, 20, 21, 0, 15],
    [222, 2, 3, 0, 46],
  ]).rotateX(-Math.PI / 2)
  p.form('#ffd563', [
    [0, 47, 32, 0, -33],
    [62, 44, 30, 0, -35],
    [129, 32, 17, 0, -28],
    [189, 14, 10, 0, 5],
    [217, 2, 3, 0, 38],
  ]).rotateX(-Math.PI / 2)
  for (const [height, back, r] of [
    [43, 45, 41],
    [30, 101, 34],
    [33, 154, 24],
  ])
    crest(p, 0, height, -back, r, -0.23)
  p.finish(g)
  g.scale.setScalar(size)
  return g
}

function leg(root: T.Group, side: number, e: boolean) {
  const g = joint(root, side * 55, 215, 0)
  g.name = side < 0 ? 'Left leg' : 'Right leg'
  const p = new Piece(),
    fabric = e ? '#ff63af' : '#383351'
  p.form(
    fabric,
    [
      [61, 36, 38],
      [101, 37, 39],
      [120, 41, 41, 0, 6],
      [145, 40, 43],
      [195, 49, 53],
      [223, 51, 48],
    ],
    2.4,
  )
  p.form(
    e ? '#e44894' : '#28233e',
    [
      [79, 37, 40],
      [93, 39, 41],
    ],
    2.4,
  )
  p.form(
    milk,
    [
      [0, 48, 70, 0, 16],
      [6, 50, 74, 0, 16],
      [20, 50, 74, 0, 16],
    ],
    3.25,
  )
  p.form(
    e ? lilac : '#d6e6ff',
    [
      [19, 50, 74, 0, 16],
      [37, 49, 72, 0, 16],
      [51, 46, 64, 0, 12],
      [68, 42, 46],
      [82, 42, 45],
    ],
    3.2,
  )
  p.form(
    e ? '#e8a3fa' : '#7962bc',
    [
      [71, 42, 45],
      [86, 45, 47],
    ],
    2.8,
  )
  p.form(
    milk,
    [
      [55, 45, 51, 0, 6],
      [68, 46, 46, 0, 3],
    ],
    2.8,
  )
  if (e) paw(p, side * 31, 34, 81, 0.47)
  else p.oval(milk, 0, 33, 72, 44, 19, 20)
  p.finish(g).position.y = -215
  g.rotation.y = side * 0.115
  return g
}

function lightStick(g: T.Group, side: number) {
  const h = joint(g, 0, -91, 7)
  const p = new Piece(),
    color = side < 0 ? '#ff3180' : '#08e7ff'
  p.form(ink, [
    [-58, 12, 12],
    [-47, 18, 18],
    [38, 14, 14],
    [51, 21, 21],
    [65, 16, 16],
  ])
  p.form(color, [
    [-46, 18, 18],
    [-35, 18, 18],
  ])
  p.form(milk, [
    [44, 22, 22],
    [54, 22, 22],
  ])
  p.finish(h)
  const glow = new T.Mesh(new T.CapsuleGeometry(14, 242, 3, 10), new T.MeshBasicMaterial({ color }))
  glow.position.y = 192
  h.add(glow)
  const aim = new T.Euler()
  const aimRotation = new T.Quaternion()
  return (upper: T.Group, elbow: T.Group, angle: number) => {
    // Counter-rotate the wrist so a raised light stays clear of the hair.
    h.quaternion.setFromEuler(aim.set(0.26, 0, -side * angle))
    h.quaternion.premultiply(aimRotation.copy(upper.quaternion).multiply(elbow.quaternion).invert())
  }
}

function arm(root: T.Group, s: number, e: boolean, lightSticks: boolean) {
  const upper = joint(root, 90 * s, 333, 0)
  const elbow = joint(upper, 0, -76, 0)
  const p = new Piece()
  p.form(
    e ? pine : purple,
    [
      [-98, 26, 27],
      [-76, 39, 41],
      [-31, 39, 42],
      [1, 35, 39],
      [21, 22, 24],
      [26, 8, 8],
    ],
    2.3,
  )
  p.finish(upper)
  p.form(
    e ? '#469934' : purple,
    [
      [-59, 34, 34],
      [-41, 42, 43],
      [0, 37, 39],
      [21, 22, 26],
      [30, 9, 12],
    ],
    2.35,
  )
  p.form(e ? pine : grape, [
    [-66, 32, 34],
    [-50, 36, 37],
  ])
  if (e) for (const x of [-19, 0, 19]) p.oval('#ffde82', x, -42, x ? 32 : 41, 5, 10, 4)
  p.form(
    '#ffbb81',
    [
      [-118, 13, 13],
      [-113, 27, 24],
      [-84, 32, 31],
      [-63, 24, 25],
      [-54, 21, 22],
    ],
    2.6,
  )
  for (const x of [-16, 0, 16]) p.oval('#ffc28b', x, -94, x ? 19 : 23, 10, 18, 10)
  p.oval('#ffc18b', -s * 21, -87, 14, 15, 20, 15, -s * 0.4)
  p.finish(elbow)
  const stick = e || !lightSticks ? null : lightStick(elbow, s)
  return { upper, elbow, stick }
}

export function visitor(root: T.Group, e: boolean, lightSticks = true) {
  const body = joint(root)
  body.scale.setScalar(0.001)
  const head = joint(body, 0, e ? 536 : 554, 8)
  const express = face(head, e)
  outfit(body, e)
  const train = e ? tail(body, 215, -68, 1) : null
  const limbs = sides.map((s) => ({ s, foot: leg(body, s, e), ...arm(body, s, e, lightSticks) }))
  let greeting = 0,
    previous = 0
  return (time: number, step: number, wave: boolean, talk: boolean, worried = false, flinch = 0, seated = false) => {
    greeting = T.MathUtils.damp(
      greeting,
      Number(wave) * (worried ? 0.32 : 1),
      14,
      Math.max(0, time - previous),
    )
    previous = time
    express(
      flinch > 0.56 || (time + (e ? 2 : 0)) % 4.1 < 0.135,
      talk && Math.sin(time * 19) > 0,
      worried,
    )
    head.rotation.x =
      (worried ? -0.045 : -0.165) -
      0.25 * flinch +
      0.022 * Math.sin(time * 3) +
      (talk ? 0.038 * Math.sin(time * 10) : 0)
    head.rotation.z = 0.052 * step + greeting * 0.065 + (worried ? (e ? -0.085 : 0.064) : 0)
    if (train) train.rotation.y = step * 0.23 + Math.sin(time * 3) * 0.13
    for (const { s, foot, upper, elbow, stick } of limbs) {
      const lift = Math.max(flinch, e || s === 1 ? greeting : 0)
      const swing = Math.sin(time * 8 + s)
      foot.rotation.x = seated ? -1.23 : s * step * 0.49 - (s === 1 ? 0.76 : -0.42) * flinch
      foot.rotation.z = s * 0.073
      upper.rotation.x = -s * step * 0.35 - 0.1
      upper.rotation.z =
        s * T.MathUtils.lerp(worried ? 0.26 : e ? 0.48 : 0.64, 1.27 + 0.17 * swing, lift)
      elbow.rotation.x = T.MathUtils.lerp(e ? -0.84 : -0.47, -0.56, lift)
      elbow.rotation.z = s * T.MathUtils.lerp(0.07, 1.05 + 0.24 * swing, lift)
      stick?.(
        upper,
        elbow,
        T.MathUtils.lerp(0.51 + 0.19 * step * s, 0.34 + 0.23 * Math.sin(time * 8), lift),
      )
    }
  }
}

// The companion shares the costume's palette, crest and swept tail.
export function littleRex(root: T.Group) {
  const body = joint(root)
  body.scale.setScalar(0.001)
  const p = new Piece()
  const head = joint(body, 0, 239, 2)
  p.form(
    fern,
    [
      [-46, 74, 79, 0, -18],
      [-3, 95, 93, 0, -11],
      [69, 91, 90, 0, -7],
      [100, 65, 65],
      [106, 36, 33],
    ],
    2.75,
  )
  p.form(
    lime,
    [
      [0, 88, 81, 0, 68],
      [29, 91, 83, 0, 69],
      [64, 79, 73, 0, 68],
      [80, 57, 61, 0, 62],
    ],
    2.8,
  )
  p.form(
    '#632230',
    [
      [-48, 71, 46, 0, 42],
      [-8, 81, 82, 0, 62],
      [3, 83, 85, 0, 63],
    ],
    2.5,
  )
  for (const s of sides) {
    p.oval('#407227', s * 32, 38, 147, 7, 11, 5, 0, s * 0.21)
    p.sweep(
      ink,
      [
        [s * 53, 64, 129, 4],
        [s * 72, 83, 99, 7],
        [s * 89, 65, 65, 5],
      ],
      1.45,
    )
    p.oval('#ff955a', s * 91, 20, 79, 5, 9, 16, 0, s * 0.27)
    for (const x of [22, 65])
      p.form(
        milk,
        [
          [-20, 3, 4],
          [-2, 10, 8],
          [4, 11, 8],
        ],
        3,
        8,
      ).translate(s * x, 0, x === 22 ? 142 : 132)
  }
  crest(p, 0, 98, 8, 35)
  crest(p, 0, 84, -63, 33, -0.77)
  crest(p, 0, 32, -99, 29, -1.48)
  p.finish(head)
  const jaw = joint(head, 0, -21, 8)
  p.form(
    '#ffd875',
    [
      [-54, 54, 54, 0, 60],
      [-47, 73, 74, 0, 60],
      [-22, 79, 77, 0, 60],
    ],
    2.8,
  )
  p.oval('#f04156', 0, -19, 86, 53, 14, 42)
  for (const s of sides) {
    p.form(
      milk,
      [
        [0, 10, 8],
        [17, 3, 3],
      ],
      2,
      8,
    ).translate(s * 51, -23, 117)
    p.oval('#ffdc76', s * 65, -9, 16, 18, 38, 29, -s * 0.25)
  }
  p.finish(jaw)
  p.form(fern, [
    [51, 54, 59],
    [88, 77, 82],
    [151, 71, 73],
    [217, 54, 57, 0, 15],
  ])
  p.oval('#ffdb76', 0, 124, 41, 58, 77, 47)
  for (const s of sides) {
    p.sweep(fern, [
      [s * 58, 145, 33, 21],
      [s * 82, 121, 58, 20],
      [s * 87, 153, 106, 15],
    ])
    p.oval('#ffe07b', s * 87, 155, 106, 16, 16, 14)
  }
  p.finish(body)
  const train = tail(body, 94, -48, 0.71)
  const feet = sides.map((s) => {
    const g = joint(body, 57 * s, 91, 0)
    p.form(
      '#499d32',
      [
        [-89, 37, 52, 0, 11],
        [-63, 38, 54, 0, 11],
        [-53, 28, 31],
        [0, 33, 31],
      ],
      2.9,
    )
    p.oval(fern, 0, -2, 1, 43, 50, 45)
    for (const x of [-14, 14]) p.oval(milk, x, -78, 58, 12, 12, 15)
    p.finish(g)
    return g
  })
  return (time: number, step: number) => {
    feet[0].rotation.x = step * 0.58
    feet[1].rotation.x = -step * 0.58
    train.rotation.y = 0.26 * Math.sin(time * 6)
    jaw.rotation.x = 0.065 + 0.09 * Math.sin(time * 6)
    head.rotation.x = -0.22 + 0.06 * Math.cos(time * 6)
    head.rotation.z = step * 0.09
  }
}
