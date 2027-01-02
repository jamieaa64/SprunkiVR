// Pacific fittings in Rail metres, with the cab at z=0 and the train trailing +Z.
// All coaches share their wood, cloth and ironwork geometry.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { V, tex, box, cyl, tor, PI, rng } from './rail-study.mjs'
import { saloonLight, grainNormal, windowLight } from './rail-finish.mjs'
import { spacing, pacificCoaches, seatLayout } from './rail-walk.mjs'

const sides = [-1, 1],
  brass = 0xdba754,
  gold = 0xf2c978,
  ebony = 0x211817,
  iron = 0x28292a,
  steel = 0x85827b
const walnut = 0x522815,
  teak = 0x955124,
  oak = 0xb9773f,
  cream = 0xffebbd,
  green = 0x244c3a
const face = [PI / 2, 0, 0],
  across = [0, 0, PI / 2]
export const saloonEnd = 4.28,
  tankEnd = 4.24
function fabrics(sky) {
  const r = rng(47)
  const wood = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = r() < 0.5 ? '#3e170d20' : '#592d190e'
      g.fillRect(w * r(), h * r(), 1 + r(), 9 + r() * 147)
    }
  })
  const cloth = tex(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#6f1824'
      g.fillRect(0, 0, w, h)
      for (let y = 0; y <= h; y += 32)
        for (let x = 0; x <= w; x += 32) {
          g.fillStyle = '#471523'
          g.beginPath()
          g.moveTo(x, y - 14)
          g.lineTo(x + 14, y)
          g.lineTo(x, y + 14)
          g.lineTo(x - 14, y)
          g.fill()
          for (let i = 0; i < 4; i++) {
            g.fillStyle = i % 2 ? '#cf9351' : '#bd5242'
            g.fillRect(x + Math.sin((i * PI) / 2) * 5 - 1.5, y + Math.cos((i * PI) / 2) * 5 - 1.5, 3, 3)
          }
        }
      for (let i = 0; i < w; i += 2) {
        g.fillStyle = '#fff1'
        g.fillRect(i, 0, 1, h)
      }
    },
    { rep: [2, 2] },
  )
  const rug = tex(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#67252a'
      g.fillRect(0, 0, w, h)
      for (const x of [10, 28, 228, 246]) {
        g.fillStyle = '#d9aa6b'
        g.fillRect(x - 2, 0, 4, h)
      }
      for (let i = 0; i < 8; i++)
        for (const x of [19, 237]) {
          g.fillStyle = '#f5bd77'
          g.fillRect(x - 3, i * 32, 6, 6)
        }
      g.translate(128, 128)
      g.rotate(PI / 4)
      for (const [size, c] of [
        [117, '#c9995f'],
        [108, '#4b1f23'],
        [88, '#244644'],
        [70, '#d9aa6b'],
        [61, '#822f32'],
        [24, '#e2a857'],
      ]) {
        g.fillStyle = c
        g.fillRect(-size / 2, -size / 2, size, size)
      }
    },
    { rep: [1, 16] },
  )
  const mat = (opts) => new T.MeshLambertMaterial({ vertexColors: true, ...opts })
  const lamps = { value: 1 },
    daylight = { value: 1 }
  const relief = grainNormal(wood)
  const varnish = new T.MeshStandardMaterial({
    vertexColors: true,
    map: wood,
    normalMap: relief,
    normalScale: new T.Vector2(0.39, 0.19),
    roughness: 0.53,
    roughnessMap: wood,
    envMap: sky,
    envMapIntensity: 0.17,
  })
  return {
    lamps,
    daylight,
    plain: mat({}),
    wood: saloonLight(varnish, lamps, daylight),
    cloth: saloonLight(mat({ map: cloth }), lamps, daylight),
    rug: saloonLight(mat({ map: rug }), lamps, daylight),
    coach: saloonLight(mat({}), lamps, daylight),
    brass: new T.MeshStandardMaterial({ color: 0xd9a957, roughness: 0.32, metalness: 0.82, envMap: sky }),
    light: new T.MeshBasicMaterial({ vertexColors: true }),
    glass: mat({ transparent: true, opacity: 0.24, depthWrite: false }),
  }
}

export function railwayFittings(Kit, train, engine, sky) {
  const materials = fabrics(sky)
  function pieces(room = false) {
    const k = new Kit()
    function add(c, geo, position, rotation, mat = 'plain') {
      if (mat === 'plain' && c === brass) mat = 'brass'
      else if (mat === 'plain' && room) mat = 'coach'
      k.add(materials[mat], geo, position, rotation, 1, c)
    }
    function block(c, x, y, z, w, h, d, mat, rot) {
      add(c, box(w, h, d), [x, y, z], rot, mat)
    }
    function round(c, x, y, z, w, h, d, r, mat) {
      add(c, new RoundedBoxGeometry(w, h, d, 1, r), [x, y, z], undefined, mat)
    }
    function rod(c, a, b, r, n = 8) {
      const start = V(...a),
        end = V(...b),
        dir = end.clone().sub(start)
      const geo = cyl(r, r, dir.length(), n)
      geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()))
      add(c, geo, start.lerp(end, 0.5).toArray())
    }
    function panel(x, y, z, w, h) {
      block(walnut, x, y, z, w, h, 0.047, 'wood')
      block(teak, x, y, z, w - 0.054, h - 0.07, 0.057, 'wood')
      block(walnut, x, y, z, w - 0.09, h - 0.12, 0.061, 'wood')
      block(0x83421c, x, y, z, w - 0.115, h - 0.147, 0.066, 'wood')
    }
    return { add, block, round, rod, panel, build: () => k.build() }
  }
  // Fixed headstocks, retracted buffer stocks, the flexible vacuum and steam
  // pipes, and an interlocking pair of drop-head knuckles below the gangway.
  function connection(detailed) {
    const { add, block, round, rod, build } = pieces()
    for (const e of sides) {
      const z = e * 0.5
      block(iron, 0, 0.256, z, 1.99, 0.219, 0.09)
      block(0x454341, 0, 0.372, z, 2.03, 0.038, 0.14)
      for (const s of sides) {
        const x = s * 0.732
        block(0x373735, x, 0.231, e * 0.446, 0.254, 0.22, 0.059)
        add(iron, cyl(0.093, 0.093, 0.216, 16), [x, 0.222, e * 0.342], face)
        add(steel, cyl(0.065, 0.065, 0.11, 16), [x, 0.222, e * 0.195], face)
        add(0x29282a, cyl(0.137, 0.137, 0.057, 20), [x, 0.222, e * 0.123], face)
        if (detailed) {
          add(0x626054, cyl(0.125, 0.125, 0.009, 20), [x, 0.222, e * 0.092], face)
          for (const h of sides)
            for (const d of sides)
              add(steel, cyl(0.013, 0.013, 0.023, 6), [x + d * 0.097, 0.23 + h * 0.081, e * 0.409], face)
          for (let j = 0; j < 4; j++)
            add(0x484747, cyl(0.096, 0.096, 0.015, 14), [x, 0.222, e * (0.257 + j * 0.042)], face)
        }
      }
      block(iron, 0, 0.213, e * 0.32, 0.168, 0.13, 0.39)
      const jaw = detailed ? round : block
      jaw(0x645f56, e * 0.041, 0.213, e * 0.107, 0.18, 0.148, 0.17, detailed ? 0.023 : undefined)
      jaw(0x504a42, e * 0.095, 0.212, -e * 0.023, 0.089, 0.142, 0.139, detailed ? 0.024 : undefined)
      jaw(0xaa916b, e * 0.054, 0.21, -e * 0.084, 0.088, 0.144, 0.036, detailed ? 0.013 : undefined)
      if (detailed) {
        // Forged pivot boss with hinge ears, locking pin and retaining clip.
        add(0x766e63, cyl(0.064, 0.064, 0.125, 12), [e * 0.097, 0.211, e * 0.043])
        for (const s of sides) {
          add(0x857667, cyl(0.068, 0.068, 0.026, 12), [e * 0.097, 0.21 + s * 0.062, e * 0.043])
          add(0x34302c, cyl(0.034, 0.034, 0.018, 10), [e * 0.097, 0.21 + s * 0.078, e * 0.043])
          block(0x918677, e * 0.115, 0.21 + s * 0.045, e * 0.121, 0.05, 0.015, 0.117)
        }
        add(steel, cyl(0.023, 0.023, 0.194, 8), [e * 0.097, 0.21, e * 0.043])
        rod(0xb7945a, [e * 0.064, 0.122, e * 0.043], [e * 0.132, 0.122, e * 0.043], 0.005)
        for (const d of sides) block(0x897760, d * 0.085, 0.21, e * 0.276, 0.016, 0.042, 0.15)
        for (const side of sides) {
          const x = side * 0.362
          block(iron, x, 0.208, e * 0.427, 0.116, 0.137, 0.107)
          add(brass, cyl(0.033, 0.033, 0.15, 8), [x, 0.203, e * 0.365], face)
          block(side > 0 ? 0xb63724 : 0xe6c678, x, 0.267, e * 0.323, 0.129, 0.023, 0.024)
          const path = new T.CubicBezierCurve3(
            V(x, 0.196, e * 0.36),
            V(x, 0.19, e * 0.22),
            V(x * 0.83, -0.086, e * 0.21),
            V(x * 0.8, -0.086, 0),
          )
          add(0x191615, new T.TubeGeometry(path, 14, 0.028, 8, false), [0, 0, 0])
          for (let j = 1; j < 13; j++)
            rod(0x343233, path.getPoint(j / 14).toArray(), path.getPoint(j / 14 + 0.026).toArray(), 0.032)
          add(0x91663c, cyl(0.042, 0.042, 0.077, 10), [x * 0.8, -0.086, e * 0.04], face)
        }
        for (let j = 0; j < 5; j++)
          add(0x867c68, tor(0.027, 0.006, 5, 9), [0.208, 0.288 - j * 0.042, e * 0.392], [0, j % 2 ? 1.1 : 0, 0])
      }
    }
    // Two overlapping steel fall plates, open to daylight above the coupler.
    for (const side of sides) {
      block(steel, 0, .41 + .008 * side, side * .24, .89, .034, .62)
      const x = side * .43
      for (const end of sides) rod(iron, [x, .41, end * .46], [x, 1.14, end * .46], .023)
      for (const y of [.72, 1.14]) rod(brass, [x, y, -.52], [x, y, .52], .021)
    }
    if (detailed) for (let j = -5; j <= 5; j++) {
      block(iron, 0, .44, j * .09, .815, .012, .018)
      for (const side of sides) add(brass, cyl(.012, .012, .012, 6), [side * .38, .449, j * .09])
    }
    return build()
  }

  // Anchor the unit-length connection to the actual end planes. A sheared
  // basis keeps the passage and drawgear centred as adjacent coaches turn.
  const plates = connection(false),
    closePlates = connection(true)
  const inverse = new T.Matrix4(),
    point = V()
  const joints = train.slice(1).map((next, i) => {
    const car = train[i],
      mount = new T.Group()
    const far = plates.clone(),
      near = closePlates.clone()
    mount.add(near, far)
    car.add(mount)
    mount.matrixAutoUpdate = false
    return (active, close) => {
      mount.visible = active
      if (!active) return
      near.visible = close
      far.visible = !close
      const start = i ? saloonEnd : tankEnd
      inverse.copy(car.matrix).invert()
      point.set(0, 0, -saloonEnd).applyMatrix4(next.matrix).applyMatrix4(inverse)
      const dz = point.z - start
      mount.matrix.set(1, 0, point.x, point.x / 2, 0, 1, point.y, point.y / 2, 0, 0, dz, start + dz / 2, 0, 0, 0, 1)
      mount.matrixWorldNeedsUpdate = true
    }
  })

  // The engine and tender are permanently coupled. Keep a clear view of
  // the pinned drawbar, flexible water feeds and fall plate from track level.
  function footplate() {
    const { add, block, rod, build } = pieces()
    for (const z of [-0.94, 0.22]) {
      block(iron, 0, 0.36, z, 1.85, 0.26, 0.193)
      for (const s of sides) {
        block(0x373330, s * 0.623, 0.377, z, 0.286, 0.27, 0.31)
        for (const x of [-0.078, 0.078])
          add(steel, cyl(0.025, 0.025, 0.04, 6), [s * 0.623 + x, 0.374, z + (z > 0 ? -0.162 : 0.162)], face)
      }
      add(steel, cyl(0.112, 0.112, 0.32, 16), [0, 0.34, z])
    }
    {
      block(0x534d45, 0, 0.333, -0.36, 0.212, 0.113, 1.25)
      for (const s of sides) {
        add(iron, cyl(0.087, 0.087, 0.925, 14), [s * 0.62, 0.381, -0.36], face)
        for (let i = 0; i < 13; i++)
          add(0x58514a, cyl(0.101, 0.101, 0.029, 12), [s * 0.62, 0.381, -0.72 + i * 0.061], face)
        const hose = new T.CubicBezierCurve3(
          V(s * 0.799, 0.39, -0.91),
          V(s * 0.864, -0.15, -0.86),
          V(s * 0.864, -0.15, 0.21),
          V(s * 0.799, 0.4, 0.23),
        )
        add(0x1b1916, new T.TubeGeometry(hose, 18, 0.041, 9, false), [0, 0, 0])
        for (const t of [0.07, 0.88])
          rod(0xb88349, hose.getPoint(t).toArray(), hose.getPoint(t + 0.051).toArray(), 0.052)
      }
    }
    block(iron, 0, 0.588, -0.149, 1.97, 0.158, 1.77)
    block(0x675044, 0, 0.682, -0.14, 1.92, 0.052, 1.715, 'wood')
    for (let i = -6; i <= 6; i++) block(0x35271e, i * 0.149, 0.711, -0.14, 0.007, 0.01, 1.71)
    block(0x5c554b, 0, 0.719, -0.275, 1.95, 0.03, 0.536)
    for (let i = -6; i <= 6; i++) block(0x8c8376, 0, 0.74, -0.275 + 0.037 * i, 1.934, 0.011, 0.012)
    for (const s of sides) {
      // Narrow open cab entry with steps, polished grab rails and roof overhang.
      for (const z of [-0.673, 0.603]) {
        block(green, s * 0.998, 1.427, z, 0.061, 1.637, 0.098)
        rod(brass, [s * 1.051, 0.818, z], [s * 1.051, 1.782, z], 0.018)
        for (const y of [0.826, 1.765]) rod(steel, [s * 0.98, y, z], [s * 1.075, y, z], 0.024)
      }
      block(0x183828, s * 0.993, 2.13, -0.12, 0.083, 0.102, 1.73)
      for (const y of [0.22, 0.424, 0.622]) {
        block(iron, s * 1.037, y, -0.011, 0.189, 0.038, 0.69)
        for (let i = -1; i <= 1; i++) block(steel, s * (1.051 + 0.043 * i), y + 0.023, -0.011, 0.012, 0.012, 0.644)
      }
      for (const z of [-0.298, 0.298]) block(iron, s * 0.973, 0.446, z, 0.055, 0.473, 0.042)
      // Barrel roof over the fall plate, with rain gutters, wood lining and
      // transverse ribs. The forward section overlaps the cab spectacle plate.
      block(iron, s * 1.071, 2.046, -0.661, 0.046, 0.092, 2.97)
      rod(steel, [s * 1.078, 2.101, -2.133], [s * 1.078, 2.101, 0.822], 0.022)
      for (let i = 0; i < 8; i++) {
        const x = (i + 0.5) * 0.135 * s,
          y = 2.397 - 0.265 * x * x,
          rot = [0, 0, -Math.atan(0.53 * x)]
        const width = 0.135 * Math.hypot(1, 0.53 * x)
        block(iron, x, y, -0.66, width + 0.009, 0.054, 2.964, 'plain', rot)
        block(0x70452a, x, y - 0.045, -0.66, width - 0.002, 0.036, 2.933, 'wood', rot)
        for (const z of [-2.079, -1.57, -0.785, 0.038, 0.777]) {
          block(0x303028, x, y - 0.084, z, width + 0.012, 0.046, 0.057, 'plain', rot)
          if (i % 2 === 0) block(brass, x, y - 0.111, z, 0.014, 0.014, 0.014)
        }
      }
    }

    // Right-hand passage beside a sealed bunker. Coal lands on the steel
    // shelf opposite the shovel. Bulkheads keep it out of the walking path.
    block(0x394235, -0.425, 1.324, 1.97, 1.114, 1.248, 2.77)
    block(0x343e31, 0.963, 1.324, 2.394, 0.155, 1.248, 3.6)
    block(0x393b30, 0, 1.84, 2.39, 1.98, 0.179, 3.64)
    block(0x41352d, 0, 0.713, 2.39, 1.96, 0.068, 3.67, 'wood')
    for (const x of [0.13, 0.88]) {
      block(0x6e775c, x, 1.236, 2.032, 0.043, 1.06, 2.91)
      const edge = x < 0.5 ? 1 : -1
      rod(brass, [x + edge * 0.056, 1.162, 0.685], [x + edge * 0.056, 1.162, 3.432], 0.018)
      for (let i = 0; i < 6; i++) {
        const z = 0.687 + i * 0.544
        block(0x515b46, x + edge * 0.023, 1.238, z, 0.032, 1.055, 0.037)
        rod(steel, [x, 1.162, z], [x + edge * 0.056, 1.162, z], 0.011)
        for (const y of [0.838, 1.368, 1.682])
          add(0xa19a83, cyl(0.013, 0.013, 0.012, 7), [x + edge * 0.044, y, z], across)
      }
    }
    for (let j = 0; j < 3; j++) {
      const z = 0.86 + j * 1.114
      block(iron, 0.49, 1.741, z, 0.179, 0.046, 0.272)
      block(0xffd689, 0.49, 1.71, z, 0.137, 0.027, 0.22, 'light')
      for (const n of [-1, 0, 1]) block(steel, 0.49, 1.691, z + n * 0.065, 0.151, 0.01, 0.008)
    }
    for (let i = 0; i < 31; i++) block(0x645e4c, 0.5, 0.75, 0.725 + 0.104 * i, 0.73, 0.011, 0.022)
    block(0x42483a, -0.5, 1.272, 0.58, 1.202, 1.22, 0.068)
    for (const x of [-0.907, -0.673, -0.464, -0.255, -0.018]) {
      block(iron, x, 1.315, 0.536, 0.044, 1.142, 0.04)
      for (let i = 0; i < 8; i++) add(steel, cyl(0.011, 0.011, 0.019, 7), [x, 0.808 + i * 0.14, 0.507], face)
    }
    block(iron, -0.319, 1.162, 0.484, 0.759, 0.51, 0.111)
    block(0x090908, -0.319, 1.122, 0.419, 0.639, 0.35, 0.032)
    block(0x645c50, -0.319, 0.951, 0.161, 0.75, 0.057, 0.68)
    for (const x of [-0.685, 0.049]) block(iron, x, 1.016, 0.163, 0.037, 0.17, 0.681)
    for (const x of [-0.742, -0.12]) {
      block(0x203428, x, 1.601, 0.487, 0.505, 0.29, 0.08)
      block(0x405446, x, 1.599, 0.432, 0.455, 0.24, 0.035)
      rod(brass, [x - 0.084, 1.599, 0.392], [x + 0.084, 1.599, 0.392], 0.015)
    }
    // The rear of the corridor opens out behind the coal space.
    block(0x394235, -0.754, 1.324, 3.777, 0.55, 1.248, 0.85)
    block(0x394235, 0.754, 1.324, 4.14, 0.55, 1.248, 0.167)
    block(0x545e49, 0, 0.552, 4.169, 1.96, 0.218, 0.221)
    for (let i = 0; i < 3; i++) block(0x605b52, 0, 0.686 - i * 0.105, 3.758 + i * 0.183, 0.889, 0.117, 0.192)
    for (const s of sides) {
      block(0x22372b, s * 0.763, 1.302, 4.21, 0.539, 1.291, 0.081)
      block(0x26382e, s * 1.008, 1.299, 4.143, 0.06, 1.241, 0.274)
      for (let i = 0; i < 9; i++) add(steel, cyl(0.009, 0.009, 0.011, 7), [s * 1.042, 0.848 + i * 0.12, 4.118], across)
    }
    return build()
  }
  const platform = footplate()
  engine.add(platform)

  // Each physical cushion is also a camera anchor and a clickable seat.
  function saloon(kind) {
    const privateBays = kind === 2
    const first = kind === 1
    const { add, block, round, rod, panel, build } = pieces(true)
    // Moulded ceiling ribs below the existing curved roof.
    for (let j = -6; j <= 6; j++) {
      const a = j * 0.199
      const x = Math.sin(a) * 1.037,
        y = 2.003 + 0.264 * Math.cos(a)
      const rot = [0, 0, -Math.atan(0.255 * Math.tan(a))]
      block(0xffefd2, x, y, 0, 0.21 * Math.hypot(Math.cos(a), 0.255 * Math.sin(a)) + 0.012, 0.022, 8.49, 'plain', rot)
      for (const z of [-3.61, -1.22, 1.22, 3.61])
        block(
          0xb48656,
          x,
          y - 0.021,
          z,
          0.216 * Math.hypot(Math.cos(a), 0.255 * Math.sin(a)) + 0.012,
          0.034,
          0.037,
          'plain',
          rot,
        )
    }
    for (const s of sides) {
      block(iron, s * 0.983, 0.292, 0, 0.075, 0.201, 8.526)
      block(steel, s * 0.976, 0.345, 0, 0.09, 0.014, 8.554)
      for (const z of [-3.68, 0, 3.68]) {
        block(ebony, s * 1.038, 0.192, z, 0.177, 0.04, 1.092)
        for (const end of sides) block(iron, s * 1.01, 0.273, z + end * 0.391, 0.041, 0.16, 0.035)
      }
    }
    block(0x442619, 0, 0.377, 0, 2.061, 0.109, 8.57, 'wood')
    if (!privateBays) block(0xffffff, 0, .435, 0, .641, .009, 8.48, 'rug')
    else for (const e of sides) {
      // Two six-seat compartments alongside a glazed corridor, with a
      // clear transverse vestibule at the centre boarding doors.
      const z = e * 2.265
      block(0xffffff, .64, .435, z, .51, .009, 2.53, 'rug')
      block(0x25454b, -.32, .435, z, 1.27, .009, 2.43)
      for (const side of sides) {
        const end = z + side * 1.22, mid = z + side * .81
        block(walnut, -.32, 1.23, end, 1.31, 1.59, .062, 'wood')
        panel(-.32, 1.22, end + side * .038, 1.18, 1.37)
        block(teak, .34, .744, mid, .05, .61, .81, 'wood')
        block(0xb4dfdf, .34, 1.43, mid, .01, .75, .81, 'glass')
        for (const dz of [.405, .805, 1.217]) block(walnut, .34, 1.44, z + side * dz, .06, .86, .042, 'wood')
        for (const y of [.99, 1.81]) block(brass, .34, y, mid, .063, .04, .81)
      }
      block(teak, .34, 1.93, z, .06, .24, 2.47, 'wood')
      block(brass, .34, .444, z, .083, .017, .81)
    }
    for (const { x, z } of seatLayout('pacific', false, kind)) {
        const width = first && x > 0 ? 1.55 : privateBays ? 1.24 : 1
        const cloth = first ? 'cloth' : 'plain'
        const colour = first ? 0xffffff : privateBays ? 0x24655f : 0x284969
      const back = Math.abs(z) > 2 ? Math.sign(z) : -Math.sign(z)
      const bz = z + back * 0.301
      block(ebony, x, 0.509, z, .298 * width, 0.156, 0.474)
      block(teak, x, 0.567, z, .319 * width, 0.061, 0.566, 'wood')
      round(colour, x, 0.633, z, .312 * width, 0.121, 0.528, 0.046, cloth)
      round(walnut, x, 1.009, bz, .325 * width, 0.939, 0.136, 0.057, 'wood')
      panel(x, 1.029, bz + back * 0.059, .288 * width, 0.728)
      round(colour, x, 1.049, bz - back * 0.081, .303 * width, 0.773, 0.147, 0.06, cloth)
      round(0xfff4d9, x, 1.399, bz - back * 0.14, .231 * width, 0.183, 0.062, 0.024)
      round(cream, x, 1.461, bz, .218 * width, 0.045, 0.228, 0.021)
      for (const a of sides) {
        const ax = x + a * .149 * width
        block(walnut, ax, 0.735, z, .023, .202, 0.528, 'wood')
        round(0xb66d2a, ax, 0.839, z, .03, .061, 0.593, 0.026, 'wood')
        add(brass, cyl(0.026, 0.026, 0.022, 10), [ax, 0.781, z - back * 0.273], face)
      }
      if (z === -1.59) block(gold, x, 0.682, z + 0.23, .26 * width, .014, 0.045)
    }
    for (const s of sides) {
      const x = s * .661
      // Polished side tables and pleated lamps leave a clear aisle.
      for (const e of sides) {
        const z = e * 2.265
        if (!privateBays) {
          rod(brass, [x, 0.449, z], [x, 0.913, z], 0.026)
          add(ebony, cyl(0.122, 0.139, 0.042, 14), [x, 0.456, z])
          round(walnut, x, 0.901, z, 0.632, 0.073, 0.442, 0.022, 'wood')
          block(brass, x, 0.929, z, 0.602, 0.009, 0.416)
          block(oak, x, 0.94, z, 0.58, 0.014, 0.396, 'wood')
          const lamp = s * 0.861
          add(brass, cyl(0.044, 0.081, 0.033, 16), [lamp, 0.97, z])
          rod(brass, [lamp, 0.971, z], [lamp, 1.24, z], 0.014)
          add(0xffdf92, cyl(0.066, 0.105, 0.147, 16), [lamp, 1.258, z], undefined, 'light')
          for (const y of [1.183, 1.33]) add(brass, tor(y > 1.3 ? 0.067 : 0.105, 0.006, 4, 16), [lamp, y, z], face)
          for (let i = 0; i < 10; i++) {
            const a = (i * PI) / 5
            rod(
              0xdda14a,
              [lamp + 0.105 * Math.cos(a), 1.187, z + 0.105 * Math.sin(a)],
              [lamp + 0.067 * Math.cos(a), 1.33, z + 0.067 * Math.sin(a)],
              0.003,
              4,
            )
          }
          if (first) {
            // Linen place mats and tied-back velvet drapes.
            block(cream, x, .951, z, .32, .009, .37)
            for (const end of sides) for (let j = 0; j < 5; j++) {
              const pos = z + end * (1.06 + j * .04)
              block(j % 2 ? 0x7d2030 : 0x9a3542, s * .91, 1.34, pos, .053, .55, .041)
              block(gold, s * .88, 1.29, pos, .019, .056, .041)
            }
          }
        }
        // Window ledges and brass luggage nets follow each bank of seats.
        block(0x67381f, s * 0.972, 0.832, z, 0.103, 0.411, 3.112, 'wood')
        block(oak, s * 0.94, 1.048, z, 0.159, 0.041, 3.085, 'wood')
        block(gold, s * 0.878, 1.028, z, 0.026, 0.019, 3.082)
        block(teak, s * 0.98, 1.817, z, 0.111, 0.471, 3.015, 'wood')
        for (const y of [1.611, 1.955]) block(oak, s * 0.913, y, z, 0.128, 0.058, 3.122, 'wood')
        if (privateBays && s > 0) continue
        for (let j = 0; j < 5; j++)
          rod(
            j === 0 ? brass : walnut,
            [s * (0.584 + 0.075 * j), 1.727, z - 1.479],
            [s * (0.584 + 0.075 * j), 1.727, z + 1.479],
            j === 0 ? 0.019 : 0.009,
          )
        for (let j = -2; j <= 2; j++) {
          const at = z + j * 0.718
          rod(brass, [s * 0.581, 1.727, at], [s * 0.935, 1.727, at], 0.013)
          rod(brass, [s * 0.581, 1.727, at], [s * 0.963, 1.951, at], 0.012)
        }
      }
      block(0x552d19, s * 0.953, 2.022, 0, 0.15, 0.073, 8.452, 'wood')
      block(gold, s * 0.859, 2.035, 0, 0.024, 0.017, 8.463)
    }
    for (const z of [-3.62, -2.265, -0.95, 0.95, 2.265, 3.62]) {
      add(walnut, cyl(0.184, 0.161, 0.043, 20), [0, 2.262, z])
      add(brass, cyl(0.144, 0.144, 0.058, 20), [0, 2.218, z])
      add(0xffedb6, cyl(0.13, 0.093, 0.079, 20), [0, 2.162, z], undefined, 'light')
      add(brass, cyl(0.033, 0.027, 0.028, 12), [0, 2.114, z])
    }
    for (const e of sides) {
      const z = e * 4.222
      for (const s of sides) {
        block(0x623719, s * 0.715, 1.202, z, 0.639, 1.615, 0.111, 'wood')
        for (const y of [0.777, 1.565]) panel(s * 0.716, y, z - e * 0.065, 0.516, 0.738)
        block(oak, s * 0.394, 1.206, z - e * 0.072, 0.069, 1.592, 0.086, 'wood')
        rod(brass, [s * 0.441, 0.842, z - e * 0.16], [s * 0.441, 1.457, z - e * 0.16], 0.017)
        for (const y of [0.842, 1.457]) rod(brass, [s * 0.441, y, z - e * 0.16], [s * 0.441, y, z - e * 0.096], 0.014)
        // Slender matching pillars beside the working entrance doors.
        block(teak, s * 0.965, 1.24, e * 0.714, 0.157, 1.648, 0.145, 'wood')
        rod(brass, [s * 0.858, 0.737, e * 0.714], [s * 0.858, 1.744, e * 0.714], 0.015)
      }
      block(teak, 0, 1.988, z, 2.062, 0.268, 0.12, 'wood')
      block(0x683618, 0, 2.14, z, 1.73, 0.147, 0.118, 'wood')
      block(teak, 0, 2.227, z, 1.11, 0.111, 0.121, 'wood')
      block(brass, 0, 1.88, z - e * 0.083, 0.823, 0.022, 0.05)
      block(brass, 0, 0.443, z, 0.821, 0.011, 0.144)
    }
    return build()
  }
  // Beyond the next carriage only the silhouette, window furniture and
  // lamps are resolved. Keep that view cheap when the whole train is on screen.
  function distantSaloon() {
    const { block, build } = pieces()
    block(iron, 0, 0.302, 0, 2.05, 0.208, 8.554)
    block(cream, 0, 2.096, 0, 1.98, 0.044, 8.49)
    for (const s of sides) {
      const x = s * 0.661
      for (const e of sides) {
        block(walnut, s * 0.72, 1.19, e * 4.222, 0.634, 1.618, 0.11)
        for (const z of [1.29, 3.24]) {
          block(0x602122, x, 0.945, e * z, 0.65, 1.06, 0.21)
          block(cream, x, 1.42, e * z, 0.44, 0.112, 0.228)
        }
        block(oak, x, 0.9, e * 2.265, 0.646, 0.077, 0.442)
        block(0xffdf92, s * 0.861, 1.258, e * 2.265, 0.159, 0.147, 0.166, 'light')
        block(teak, s * 0.98, 1.817, e * 2.265, 0.11, 0.47, 3.01)
      }
    }
    return build()
  }
  const rooms = new Map(), distant = distantSaloon()
  function interior(kind) {
    if (!rooms.has(kind)) {
      const room = saloon(kind)
      room.add(windowLight(materials.daylight))
      rooms.set(kind, room)
    }
    return rooms.get(kind).clone()
  }

  // Brass handles on both faces of the glazed teak leaves.
  const door = pieces()
  door.panel(0, 0.786, 0, 0.397, 0.686)
  door.block(teak, 0, 1.781, 0, 0.399, 0.146, 0.064, 'wood')
  for (const e of sides) {
    door.block(teak, e * 0.172, 1.409, 0, 0.055, 0.638, 0.068, 'wood')
    door.block(brass, e * 0.142, 1.415, 0, 0.009, 0.594, 0.03)
  }
  door.block(0xa5d0ba, 0, 1.414, 0, 0.288, 0.589, 0.013, 'glass')
  door.block(brass, 0, 1.412, 0, 0.295, 0.014, 0.016)
  for (const side of sides) door.rod(brass, [0.127, 0.91, side * 0.05], [0.127, 1.173, side * 0.05], 0.014)
  const leaf = door.build()
  const tail = pieces()
  tail.block(iron, 0, .31, .54, 1.91, .17, 1.1)
  for (let i = 0; i < 10; i++) tail.block(i % 2 ? teak : oak, 0, .413, .055 + i * .108, 1.86, .042, .104, 'wood')
  for (let i = -7; i <= 7; i++) {
    const x = i * .126
    tail.block(cream, x, 2.21 - .21 * x * x, .54, .139, .063, 1.14, 'plain', [0, 0, -Math.atan(.42 * x)])
    tail.rod(iron, [x, .42, 1.04], [x, 1.09, 1.04], .014)
  }
  for (const y of [.49, .81, 1.1]) {
    const metal = y === 1.1 ? brass : iron
    tail.rod(metal, [-.9, y, 1.04], [.9, y, 1.04], .026)
    for (const s of sides) tail.rod(metal, [s * .9, y, 0], [s * .9, y, 1.04], .026)
  }
  for (const s of sides) {
    for (let i = 1; i <= 6; i++) tail.rod(iron, [s * .9, .44, i * .15], [s * .9, 1.1, i * .15], .014)
    tail.rod(iron, [s * .9, .42, 1.04], [s * .9, 2.07, 1.04], .032)
    for (const y of [.55, 1.1, 1.91]) tail.add(brass, cyl(.048, .048, .074, 12), [s * .9, y, 1.04])
    tail.add(iron, cyl(.079, .079, .218, 12), [s * .733, .235, 1.17], face)
    tail.add(steel, cyl(.137, .137, .038, 16), [s * .733, .235, 1.29], face)
    tail.block(iron, s * .753, .833, 1.09, .18, .22, .14)
    tail.add(0xff3520, cyl(.066, .066, .044, 14), [s * .753, .833, 1.17], face, 'light')
  }
  const last = tail.build()
  function plaques(coach, index) {
    const map = tex(512, 80, (g, w, h) => {
      g.fillStyle = index === 1 ? '#60152b' : index === 2 ? '#144643' : '#152e47'
      g.fillRect(0, 0, w, h)
      g.strokeStyle = '#e3b14e'
      g.lineWidth = 3
      g.strokeRect(5, 5, w - 10, h - 10)
      g.textAlign = 'center'
      g.fillStyle = '#fff2c1'
      g.font = 'bold 46px Georgia, serif'
      g.fillText(pacificCoaches[index].toUpperCase(), w / 2, 55, w - 38)
    })
    const sign = new T.Mesh(new T.PlaneGeometry(1.19, .186), new T.MeshBasicMaterial({ map }))
    for (const end of sides) {
      const inside = sign.clone()
      inside.position.set(0, 2.047, end * 4.14)
      inside.rotation.y = end > 0 ? PI : 0
      const outside = sign.clone()
      outside.position.set(end * 1.046, .76, 2.26)
      outside.rotation.y = end * PI / 2
      coach.add(inside, outside)
    }
  }
  const coaches = train.slice(1).map((parent, i) => {
    const coach = new T.Group(),
      room = interior(Math.min(i + 1, 3)),
      outline = distant.clone(),
      back = last.clone()
    coach.add(room, outline, back)
    plaques(coach, i + 1)
    back.position.z = 4.256
    const doors = sides.flatMap(end => sides.map(side => {
      const hinge = new T.Group(), panel = leaf.clone()
      hinge.position.set(side * .397, 0, end * 4.135)
      panel.rotation.y = side < 0 ? 0 : PI
      panel.position.x = -side * .198
      hinge.add(panel)
      coach.add(hinge)
      return { hinge, side, end }
    }))
    const partitions = i === 1 ? sides.flatMap(end => sides.map(side => {
      const panel = leaf.clone()
      panel.rotation.y = side * PI / 2
      panel.position.x = .405
      coach.add(panel)
      return { panel, side, end }
    })) : []
    parent.add(coach)
    return { coach, doors, partitions, back, room, outline }
  })
  let swing = 0
  return (active, count, walkZ, focus, preview, lights, otherZ, travel, balcony, dt) => {
    const tailZ = (count - 1) * spacing + 4.16
    const nearTail = Math.min(Math.abs(walkZ - tailZ), Math.abs(otherZ - tailZ))
    const target = balcony && nearTail < 3 ? 1 : 0
    swing += T.MathUtils.clamp(target - swing, -dt * 3, dt * 3)
    // A fast step, rejoin or suspended frame must never put a leaf through a rider.
    if (balcony && nearTail < .67) swing = 1
    // Breaks in the passing tree line move through the beam at train speed.
    materials.daylight.value = 0.84 + 0.16 * Math.sin(travel * 0.62) + 0.08 * Math.sin(travel * 1.74)
    materials.lamps.value = lights ? 1 : 0
    materials.light.color.setScalar(lights ? 1 : 0.29)
    for (const [i, update] of joints.entries()) {
      const near = Math.abs(focus - i) <= 1
      update(active && !preview && i + 1 < count, near)
      const { coach, doors, partitions, back, room, outline } = coaches[i]
      coach.visible = active
      if (!active) continue
      room.visible = preview || Math.abs(focus - i - 1) <= 1
      outline.visible = !room.visible
      back.visible = i + 2 === count
      const centre = (i + 1) * spacing
      const distance = z => Math.min(Math.abs(walkZ - z), Math.abs(otherZ - z))
      for (const { hinge, side, end } of doors) {
        hinge.visible = room.visible || (back.visible && end > 0)
        const rear = back.visible && end > 0
        const open = rear ? swing : 1 - T.MathUtils.smoothstep(distance(centre + end * 4.16), 1.04, 2.64)
        hinge.rotation.y = -end * side * open * 1.51
      }
      for (const { panel, side, end } of partitions) {
        panel.visible = room.visible
        const approach = 1 - T.MathUtils.smoothstep(distance(centre + end * 2.265), .36, 1.18)
        const open = end > 0 ? Math.max(approach, train[i + 1].userData.platformDoor ?? 0) : approach
        panel.position.z = end * 2.265 + side * (.2 + open * .41)
      }
    }
  }
}
