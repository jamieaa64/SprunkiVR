// Adapt the supplied King study to Rail's gauge and shared working cab.
// The driving axle is 1.5 m farther back than on the two Pacifics.
import * as T from 'three'
import { PI, TAU, lerp, clamp, tex, box, cyl, sph, tor } from './rail-study.mjs'
export const kingOffset = -1.5
export function kingEngine(mt, { Kit, axle, side, loft, shape, ext, arcp, bar, pipe, gilt, finish, GA, X, Z }) {
  const loco = new T.Group()
  loco.name = 'King Sprunki'
  loco.position.z = kingOffset
  const k = new Kit(),
    DR = 0.9905,
    CR = 0.3556,
    DZ = [2.438, 0, -2.515],
    BY = 2.724,
    RL = 2.95,
    CY = DR,
    XR = 1.32
  const drivers = DZ.map((z, i) =>
    axle(loco, DR, z, { spokes: 20, crank: CR, quarter: PI / 2, weight: i === 1 ? 0.6 : 0.4 }),
  )
  const bogie = new T.Group()
  loco.add(bogie)
  bogie.position.z = 5.2825
  const small = [axle(bogie, 0.457, 1.1685, { spokes: 10 }), axle(bogie, 0.457, -1.1685, { spokes: 10 })]
  // bogie: outside bearings on the leading axle, inside on the trailing one
  {
    const b = new Kit()
    for (const s of [1, -1]) {
      b.add(
        mt.frame,
        side(
          [
            [1.62, 0.34],
            [1.62, 0.6],
            [1.2, 0.74],
            [0.7, 0.66],
            [0.35, 0.6],
            [0.35, 0.34],
          ],
          s > 0 ? 1.21 : -1.25,
          0.04,
        ),
      )
      b.add(mt.black, box(0.16, 0.26, 0.26), [s * 1.27, 0.457, 1.1685])
      b.add(mt.steel, cyl(0.06, 0.06, 0.03, 16), [s * 1.36, 0.457, 1.1685], X)
      b.add(mt.frame, box(0.66, 0.14, 0.08), [s * 0.9, 0.5, 0.38])
      b.add(
        mt.frame,
        side(
          [
            [0.35, 0.36],
            [0.35, 0.62],
            [-1.5, 0.6],
            [-1.5, 0.38],
          ],
          s > 0 ? 0.56 : -0.6,
          0.04,
        ),
      )
      for (let j = 0; j < 5; j++) b.add(mt.iron, box(0.08, 0.022, 0.9 - j * 0.14), [s * 1.27, 0.84 - j * 0.024, 1.1685])
    }
    b.add(mt.frame, box(1.12, 0.16, 0.6), [0, 0.62, 0])
    b.build(bogie)
  }
  // frames and buffer beam
  for (const s of [1, -1])
    k.add(
      mt.frame,
      side(
        [
          [7.7, 0.8],
          [7.7, 1.25],
          [6.5, 1.42],
          [-3, 1.42],
          [-4.85, 1.3],
          [-4.85, 0.95],
          [-3.6, 0.9],
          [-3.2, 0.6],
          [3.5, 0.6],
          [4.3, 0.95],
          [6.4, 0.95],
        ],
        s > 0 ? 0.55 : -0.59,
        0.04,
      ),
    )
  for (const z of [3.6, 1.2, -1.2]) k.add(mt.frame, box(1.12, 0.5, 0.05), [0, 1.05, z])
  k.add(mt.red, box(2.5, 0.4, 0.05), [0, 1.06, 7.73])
  k.add(mt.black, box(2.56, 0.03, 0.08), [0, 1.275, 7.72])
  for (const s of [1, -1]) {
    k.add(mt.black, cyl(0.13, 0.17, 0.32, 20), [s * 0.876, 1.06, 7.9], Z)
    k.add(mt.steel, cyl(0.05, 0.05, 0.16, 14), [s * 0.876, 1.06, 8.07], Z)
    k.add(mt.steel, new T.SphereGeometry(0.9, 24, 6, 0, TAU, 0, 0.27), [s * 0.876, 1.06, 7.27], Z)
    k.add(mt.black, box(0.09, 0.42, 0.04), [s * GA, 0.5, 7.35])
    k.add(mt.white, box(0.15, 0.2, 0.15), [s * 0.876, 1.4, 7.66])
    k.add(mt.white, cyl(0.05, 0.07, 0.09, 12), [s * 0.876, 1.54, 7.66])
    k.add(mt.lamp, cyl(0.055, 0.055, 0.03, 18), [s * 0.876, 1.41, 7.745], Z)
    k.add(mt.black, tor(0.06, 0.008, 5, 14, PI), [s * 0.876, 1.57, 7.66])
  }
  k.add(
    mt.black,
    pipe(
      [
        [-0.35, 1.25, 7.72],
        [-0.35, 1.8, 7.78],
        [-0.33, 1.9, 7.86],
        [-0.31, 1.75, 7.92],
        [-0.3, 1.25, 7.9],
      ],
      0.032,
    ),
  )
  for (let i = 0; i < 4; i++)
    k.add(mt.steel, tor(0.05, 0.016, 6, 14), [0, 1.0 - i * 0.11, 7.92], [0, ((i % 2) * PI) / 2, 0], [1, 1.45, 1])
  k.add(mt.steel, box(0.07, 0.12, 0.24), [0, 1.06, 7.82])
  // running plate
  const top = [
    [7.75, 1.28],
    [6.95, 1.28],
    [6.72, 1.33],
    [6.55, 1.46],
    [6.38, 1.5],
    [-3.0, 1.5],
    [-3.2, 1.47],
    [-3.35, 1.4],
    [-4.9, 1.4],
  ]
  k.add(mt.black, side([...top, ...top.map((p) => [p[0], p[1] - 0.03]).reverse()], -1.32, 2.64))
  for (const s of [1, -1]) {
    k.add(
      mt.black,
      side(
        [...top.map((p) => [p[0], p[1] - 0.02]), ...top.map((p) => [p[0], p[1] - 0.14]).reverse()],
        s > 0 ? 1.28 : -1.31,
        0.03,
      ),
    )
    for (const y of [0.55, 0.95]) k.add(mt.black, box(0.2, 0.025, 0.32), [s * 1.22, y, -4.6])
    k.add(mt.black, box(0.02, 0.95, 0.34), [s * 1.13, 0.95, -4.6])
    for (const y of [0.62, 0.98]) k.add(mt.black, box(0.2, 0.025, 0.28), [s * 1.22, y, 7.3])
    k.add(mt.black, box(0.02, 0.8, 0.3), [s * 1.13, 0.95, 7.3])
  }
  // splashers with brass beading, name over the middle pair
  const SR = 1.1,
    sa = Math.acos((1.49 - DR) / SR)
  for (const z of DZ)
    for (const s of [1, -1]) {
      const m = tor(SR, 0.014, 6, 36, 2 * sa)
      m.rotateZ(PI / 2 - sa)
      m.rotateY(PI / 2)
      k.add(mt.body, side(arcp(z, DR, SR, PI / 2 - sa, PI / 2 + sa, 26), s > 0 ? 0.74 : -1.16, 0.42))
      k.add(mt.brass, m, [s * 1.16, DR, z])
      const l = tor(SR - 0.07, 0.005, 5, 36, 2 * sa - 0.16)
      l.rotateZ(PI / 2 - sa + 0.08)
      l.rotateY(PI / 2)
      k.add(mt.brass, l, [s * 1.162, DR, z])
    }
  for (const s of [1, -1]) {
    const a0 = 0.62,
      n = 28,
      pos = [],
      uv = [],
      ix = []
    for (let i = 0; i <= n; i++) {
      const a = lerp(-a0, a0, i / n)
      for (const [r, v] of [
        [SR + 0.015, 0],
        [SR + 0.17, 1],
      ]) {
        pos.push(0, DR + Math.cos(a) * r, -s * Math.sin(a) * r)
        uv.push(i / n, v)
      }
      if (i < n) {
        const q = i * 2
        ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(ix)
    g.computeVertexNormals()
    const p = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        map: tex(1024, 112, (c, w, h) => {
          c.fillStyle = '#eec46a'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#241328'
          c.fillRect(7, 7, w - 14, h - 14)
          gilt(c, 'KING SPRUNKI', w / 2, h / 2, 84, 7)
        }),
        roughness: 0.3,
        metalness: 0.4,
        side: T.DoubleSide,
      }),
    )
    p.position.x = s * 1.17
    p.castShadow = true
    loco.add(p)
    const bk = side(
      [...arcp(0, DR, SR + 0.17, PI / 2 - a0, PI / 2 + a0, 20), ...arcp(0, DR, SR + 0.0, PI / 2 + a0, PI / 2 - a0, 20)],
      s > 0 ? 1.13 : -1.16,
      0.03,
    )
    k.add(mt.brass, bk)
  }
  // smokebox and tapered boiler
  const lath = (mat, a) =>
      k.add(
        mat,
        new T.LatheGeometry(
          a.map((p) => new T.Vector2(p[1], p[0])),
          56,
        ),
        [0, BY, 0],
        [PI / 2, 0, 0],
      ),
    br = (z) => lerp(0.925, 0.86, clamp((z - 1.6) / 3.4, 0, 1))
  lath(mt.soot, [
    [5.0, 0.885],
    [6.84, 0.885],
    [6.87, 0.87],
  ])
  lath(mt.body, [
    [0.2, 0.925],
    [1.6, 0.925],
    [5.02, 0.86],
  ])
  lath(mt.soot, [
    [6.86, 0.885],
    [6.91, 0.87],
    [6.93, 0.76],
    [6.93, 0.66],
  ])
  lath(mt.soot, [
    [6.93, 0.69],
    [6.97, 0.67],
    [7.04, 0.5],
    [7.085, 0.26],
    [7.095, 0.001],
  ])
  for (const s of [0.2, -0.2]) k.add(mt.soot, box(1.0, 0.05, 0.03), [0.08, BY + s, 7.06])
  k.add(mt.soot, cyl(0.026, 0.026, 0.6, 8), [0.7, BY, 6.98])
  k.add(mt.steel, cyl(0.05, 0.05, 0.1, 14), [0, BY, 7.13], Z)
  k.add(mt.steel, box(0.035, 0.36, 0.025), [0.02, BY - 0.16, 7.18], [0, 0, 0.12])
  k.add(mt.steel, box(0.035, 0.36, 0.025), [-0.1, BY - 0.1, 7.21], [0, 0, -0.8])
  k.add(mt.black, box(0.03, 0.16, 0.03), [0, BY + 0.84, 6.9])
  for (const [r, z, n] of [
    [0.89, 6.78, 54],
    [0.89, 5.1, 54],
    [0.76, 6.94, 40],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      k.add(mt.soot, sph(0.012, 5, 4), [Math.cos(a) * r, BY + Math.sin(a) * r, z])
    }
  for (const z of [4.9, 3.7, 2.5, 1.3]) {
    const r = br(z)
    k.add(mt.black, cyl(r + 0.006, r + 0.006, 0.07, 56, true), [0, BY, z], Z)
    for (const d of [-0.042, 0.042]) k.add(mt.brass, cyl(r + 0.0055, r + 0.0055, 0.01, 56, true), [0, BY, z + d], Z)
  }
  k.add(
    mt.soot,
    ext(
      shape([
        [-0.56, 1.3],
        [0.56, 1.3],
        [0.6, 1.7],
        [0.76, 2.2],
        [0.4, 2.0],
        [0, 1.9],
        [-0.4, 2.0],
        [-0.76, 2.2],
        [-0.6, 1.7],
      ]),
      1.35,
    ),
    [0, 0, 5.25],
  )
  // Belpaire firebox
  const bp = (q = 0, ty = 3.655) => {
    const h = [
      [0.62, 1.45],
      [0.62, 1.9],
      [0.9, 2.14],
      [0.965, 2.6],
      [0.95, 3.35],
    ]
    for (let i = 0; i <= 8; i++) {
      const a = ((i / 8) * PI) / 2
      h.push([0.72 + Math.cos(a) * 0.22, ty - 0.22 + Math.sin(a) * 0.22])
    }
    const r = h.map((p) => [p[0] + q, p[1] > 3.4 ? p[1] + q : p[1]])
    return [...r, ...r.map((p) => [-p[0], p[1]]).reverse()]
  }
  k.add(
    mt.body,
    loft([
      { z: 0.3, p: bp(0) },
      { z: -1.5, p: bp(0) },
      { z: -3.24, p: bp(-0.01, 3.6) },
    ]),
  )
  k.add(mt.body, ext(shape(bp(-0.004)), 0.04), [0, 0, 0.27])
  for (const z of [0.24, -1.45, -2.95]) {
    const t = z < -2 ? 3.61 : 3.655
    k.add(
      mt.black,
      loft([
        { z: z + 0.035, p: bp(0.007, t) },
        { z: z - 0.035, p: bp(0.007, t) },
      ]),
    )
    for (const d of [0.042, -0.042])
      k.add(
        mt.brass,
        loft([
          { z: z + d + 0.005, p: bp(0.006, t) },
          { z: z + d - 0.005, p: bp(0.006, t) },
        ]),
      )
  }
  for (let i = 0; i < 7; i++)
    for (const s of [1, -1]) k.add(mt.brass, sph(0.024, 8, 6), [s * 0.945, 3.28, -0.1 - i * 0.42])
  // copper-capped chimney, brass safety-valve bonnet, twin whistles
  k.add(
    mt.soot,
    new T.LatheGeometry(
      [
        [0.38, -0.16],
        [0.3, -0.02],
        [0.245, 0.07],
        [0.225, 0.2],
        [0.222, 0.31],
      ].map((p) => new T.Vector2(...p)),
      40,
    ),
    [0, 3.6, 6.05],
  )
  k.add(
    mt.copper,
    new T.LatheGeometry(
      [
        [0.224, 0.3],
        [0.24, 0.315],
        [0.285, 0.35],
        [0.3, 0.39],
        [0.29, 0.42],
        [0.262, 0.43],
        [0.262, 0.465],
        [0.25, 0.48],
        [0.2, 0.48],
        [0.18, 0.2],
      ].map((p) => new T.Vector2(...p)),
      40,
    ),
    [0, 3.6, 6.05],
  )
  k.add(
    mt.brass,
    new T.LatheGeometry(
      [
        [0.33, -0.16],
        [0.235, -0.02],
        [0.185, 0.08],
        [0.165, 0.2],
        [0.175, 0.27],
        [0.2, 0.3],
        [0.195, 0.325],
        [0.14, 0.33],
        [0.12, 0.2],
      ].map((p) => new T.Vector2(...p)),
      36,
    ),
    [0, 3.64, 2.3],
  )
  for (const s of [1, -1]) k.add(mt.body, box(0.2, 0.16, 0.42), [s * 0.27, 3.58, 2.3], [0, 0, -s * 0.3])
  for (const x of [0.1, -0.1]) {
    k.add(mt.brass, cyl(0.022, 0.022, 0.14, 10), [x, 3.68, -2.9])
    k.add(mt.brass, cyl(0.045, 0.045, 0.09, 14), [x, 3.79, -2.9])
    k.add(mt.brass, sph(0.045, 12, 6), [x, 3.835, -2.9], [0, 0, 0], [1, 0.6, 1])
  }
  // handrails, outside steam pipes, lubricator, ejector pipe
  for (const s of [1, -1]) {
    k.add(mt.steel, bar([s * 0.84, 3.14, 6.7], [s * 0.9, 3.14, 0.4], 0.016))
    k.add(mt.steel, bar([s * 0.9, 3.14, 0.4], [s * 0.985, 3.12, -3.1], 0.016))
    for (const z of [6.3, 4.4, 2.6, 0.9])
      k.add(mt.steel, cyl(0.013, 0.02, 0.1, 8), [s * lerp(0.89, 0.84, z / 6.7) - s * 0.04, 3.13, z], X)
    k.add(
      mt.black,
      pipe(
        [
          [s * 0.7, 2.35, 5.35],
          [s * 0.98, 2.1, 5.2],
          [s * XR, 1.7, 4.8],
          [s * XR, 1.25, 4.5],
        ],
        0.11,
        14,
      ),
    )
    k.add(
      mt.copper,
      pipe(
        [
          [s * 0.95, 1.5, -2.7],
          [s * 1.06, 1.9, -1.6],
          [s * 1.0, 2.5, 0.2],
          [s * 0.94, 2.85, 2.2],
        ],
        0.022,
      ),
    )
  }
  k.add(mt.steel, tor(0.74, 0.014, 6, 40, 1.9), [0, BY, 7.03], [0, 0, PI / 2 - 0.95], [0.98, 0.98, 1])
  k.add(
    mt.copper,
    pipe(
      [
        [-0.96, 2.95, -3.1],
        [-0.96, 2.9, 0.2],
        [-0.88, 2.9, 5.4],
      ],
      0.03,
    ),
  )
  // inside cylinders: the box between the frames ahead of the smokebox
  k.add(
    mt.black,
    side(
      [
        [6.6, 1.3],
        [7.5, 1.3],
        [7.5, 1.52],
        [7.42, 1.62],
        [7.0, 1.7],
        [6.6, 1.72],
      ],
      -0.62,
      1.24,
    ),
  )
  for (const x of [0.33, -0.33]) {
    k.add(mt.black, cyl(0.25, 0.25, 0.06, 28), [x, 1.36, 7.52], Z)
    k.add(mt.steel, cyl(0.05, 0.07, 0.1, 14), [x, 1.36, 7.57], Z)
  }
  // outside cylinders, slide bars, brake gear
  for (const s of [1, -1]) {
    const x = s * XR
    k.add(mt.body, cyl(0.275, 0.275, 0.9, 34), [x, CY, 4.25], Z)
    for (const z of [3.79, 4.71]) k.add(mt.steel, cyl(0.255, 0.28, 0.05, 34), [x, CY, z], Z)
    k.add(mt.steel, cyl(0.11, 0.16, 0.07, 20), [x, CY, 4.76], Z)
    k.add(mt.body, box(0.4, 0.34, 0.84), [s * 1.24, 1.3, 4.25])
    k.add(mt.black, cyl(0.15, 0.15, 1.04, 24), [s * XR, 1.36, 4.25], Z)
    for (const z of [3.9, 4.6])
      for (const d of [-0.03, 0.03]) k.add(mt.brass, cyl(0.277, 0.277, 0.008, 34, true), [x, CY, z + d], Z)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      k.add(mt.steel, sph(0.016, 6, 5), [x + Math.cos(a) * 0.235, CY + Math.sin(a) * 0.235, 4.73])
    }
    for (const y of [CY + 0.19, CY - 0.19]) k.add(mt.steel, box(0.11, 0.05, 1.5), [x, y, 3.05])
    k.add(mt.frame, box(0.42, 0.62, 0.06), [s * 0.86, 1.05, 2.34])
    k.add(mt.steel, bar([s * XR, 1.36, 3.72], [s * XR, 1.36, 3.3], 0.022))
    k.add(mt.steel, box(0.04, 0.34, 0.06), [s * 1.29, 1.24, 3.3])
    for (const z of [3.95, 4.55])
      k.add(
        mt.copper,
        pipe(
          [
            [x, CY - 0.26, z],
            [x, 0.56, z + 0.1],
            [x, 0.5, 5.0],
          ],
          0.016,
          6,
        ),
      )
    for (const z of DZ) {
      k.add(
        mt.iron,
        side(arcp(z, DR, 1.065, 0.05, 0.5, 6).concat(arcp(z, DR, 1.005, 0.5, 0.05, 6)), s > 0 ? 0.93 : -1.02, 0.09),
      )
      k.add(mt.frame, box(0.05, 0.75, 0.07), [s * 0.96, 1.3, z + 1.0])
    }
  }
  k.add(mt.frame, box(1.1, 0.55, 2.6), [0, 1.15, -1.5])
  // splashers inside the cab over the trailing wheels
  for (const s of [1, -1])
    k.add(
      mt.cabin,
      side(arcp(DZ[2], DR, SR + 0.02, PI / 2 + 0.6, PI - 0.5, 12).concat([[-3.14, 1.45]]), s > 0 ? 0.69 : -1.16, 0.47),
    )
  // Close the round cab opening behind the squared firebox.
  k.add(mt.soot, cyl(0.97, 0.97, 0.06, 48), [0, 2.84, -3.12], Z)
  loco.add(finish(k))
  const gear = [1, -1].map((s, i) => {
    const g = new T.Group()
    loco.add(g)
    const coup = couplingRod(DZ),
      con = conRod(RL),
      cr = new Kit()
    cr.add(mt.steel, box(0.14, 0.33, 0.28))
    cr.add(mt.steel, cyl(0.055, 0.055, 0.18, 16), [0, 0, 0], X)
    cr.add(mt.steel, cyl(0.042, 0.042, 1.0, 14), [0, 0, 0.58], Z)
    const cross = cr.build()
    g.add(coup, con, cross)
    return { s, ph: (i * PI) / 2, coup, con, cross }
  })
  return {
    body: loco,
    motion(distance) {
      const th = distance / DR
      for (const a of small) a.rotation.x = distance / 0.457
      for (const d of drivers) d.rotation.x = th
      for (const o of gear) {
        const a = th + o.ph,
          py = Math.cos(a) * CR,
          pz = Math.sin(a) * CR
        o.coup.position.set(o.s * 1.18, DR + py, pz)
        const dy = -py,
          zc = pz + Math.sqrt(RL * RL - dy * dy)
        o.con.position.set(o.s * XR, DR + py, pz)
        o.con.rotation.x = -Math.atan2(dy, zc - pz)
        o.cross.position.set(o.s * XR, CY, zc)
      }
    },
  }
  function couplingRod(DZ) {
    const k = new Kit()
    for (let i = 0; i < DZ.length - 1; i++) {
      const a = DZ[i],
        b = DZ[i + 1],
        c = (a + b) / 2,
        l = a - b
      k.add(mt.steel, box(0.045, 0.105, l - 0.2), [0, 0, c])
      k.add(mt.iron, box(0.05, 0.045, l - 0.46), [0, 0, c])
    }
    for (const z of DZ) {
      k.add(mt.steel, cyl(0.115, 0.115, 0.07, 24), [0, 0, z], X)
      k.add(mt.brass, cyl(0.075, 0.075, 0.075, 20), [0, 0, z], X)
      k.add(mt.steel, cyl(0.05, 0.05, 0.1, 16), [0, 0, z], X)
    }
    return k.build()
  }
  function conRod(RL) {
    const k = new Kit()
    k.add(
      mt.steel,
      loft([
        {
          z: RL,
          p: [
            [0.025, -0.05],
            [0.025, 0.05],
            [-0.025, 0.05],
            [-0.025, -0.05],
          ],
        },
        {
          z: 0,
          p: [
            [0.03, -0.075],
            [0.03, 0.075],
            [-0.03, 0.075],
            [-0.03, -0.075],
          ],
        },
      ]),
    )
    k.add(mt.iron, box(0.066, 0.05, RL - 0.5), [0, 0, RL / 2])
    k.add(mt.steel, cyl(0.14, 0.14, 0.09, 24), [0, 0, 0], X)
    k.add(mt.brass, cyl(0.085, 0.085, 0.1, 20), [0, 0, 0], X)
    k.add(mt.steel, cyl(0.08, 0.08, 0.08, 20), [0, 0, RL], X)
    return k.build()
  }
}
