import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { groupShapes, mergedShapes, shape } from '../shape'
import { roiyBody, microwave } from './deluxe-devices'
import { bittenStripe, costumeGradient, neonTrim, nomStem, realHead, scissorBlades, scissorCut, semiLocks } from './deluxe-details'
import { eyes } from './eyes'
import { deluxeMotion } from './deluxe-motion'
import type { Walker } from './day'

// Body colours follow the costumes, not the tray (several icons are props).
// Dimensions are millimetres inside each model. The figure scale converts
// them to metres, with a smaller scale for duos and short performers.
const palette = [
  'aaa9a3',
  '008bff',
  'deb0ff',
  'c32429',
  'd660da',
  'bb8049',
  '007fff',
  '193354',
  '37dbfa',
  'e2efae',
  'ffcb00',
  'fc4444',
  '365959',
  '9ecfc4',
  'fff4c2',
  'dc44ff',
  '24c9fd',
  'efc44b',
  'fd4646',
  '16131f',
  '286600',
  '80fcd7',
  'd62c2c',
  'ea5252',
  'ffbf14',
  '6aff16',
  '50505a',
  'bdbfc5',
  'f3f2e6',
  '7931ff',
  '0bdefa',
  '56545b',
  '1847fa',
  '20efbd',
  '9ae6ff',
  'a4ffff',
  '301077',
  '00ddcc',
  'f8c508',
  '726cff',
  'bcdf76',
  'ffffff',
  'ffe1aa',
  '4fc3f8',
  '00a9dc',
]
const ink = '#171423',
  white = '#fffdf2',
  gold = '#ffc21a',
  red = '#ed2339',
  steel = '#adb8c6'
const sides = [-1, 1]
// Only allocate shared geometries when a local model is requested.
function templates() {
  const cylinder = new T.CylinderGeometry(1, 1, 2, 24)
  const cone = new T.ConeGeometry(1, 2, 20)
  const cube = new RoundedBoxGeometry(2, 2, 2, 2, 0.18)
  const torso = new T.LatheGeometry(
    [
      [0, 0],
      [82, 0],
      [85, 6],
      [53, 300],
      [48, 363],
      [0, 363],
    ].map(([x, y]) => new T.Vector2(x, y)),
    32,
  )
  return { cylinder, cone, cube, torso }
}
let shared: ReturnType<typeof templates> | undefined
const dim = (color: string) => '#' + new T.Color(color).multiplyScalar(0.41).getHexString()

export function deluxeRig(number: number, night: boolean) {
  const { cylinder, cone, cube, torso } = (shared ??= templates())
  const root = new T.Group()
  const actors: ((t: number, energy: number, xr: boolean, walker?: Walker) => void)[] = []
  function build(n: number, side = 0) {
    const figure = new T.Group()
    root.add(figure)
    figure.position.x = side * 0.114
    const small = [19, 25, 32, 34, 37, 38].includes(n)
    figure.scale.setScalar(side ? 0.00074 : small ? 0.00089 : 0.001)
    const face = new T.Group()
    figure.add(face)
    face.name = 'oc-' + n + '-head'
    const black = '#06030c',
      rust = '#841326',
      light = '#e8e4da'
    const color = side > 0 ? '#eaff00' : n === 27 ? '#363636' : '#' + palette[n - 1]
    const skin =
      night && n === 26
        ? '#030306'
        : night &&
            ![
              3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25, 27, 28, 29, 30,
              31, 32, 33, 34, 35, 36, 38, 41, 42, 43, 44,
            ].includes(n)
          ? dim(color)
          : color
    const stem =
      n === 33
        ? '#0b1898'
        : night && n === 45
          ? rust
          : n === 17 && night
            ? '#0663ce'
            : [1, 2, 24, 29, 32].includes(n)
              ? '#727178'
              : n === 10
                ? '#e0edb3'
                : skin
    const base = shape(figure, stem, 0, 0, 0, 1, 1, 1, torso)
    if (n === 31) {
      const half = new T.LatheGeometry(torso.parameters.points, 16, 0, Math.PI)
      base.geometry = half
      base.rotation.y = Math.PI
      shape(figure, night ? '#dd51be' : '#ff52ce', 0, 0, 0, 1, 1, 1, half)
    }
    if (n === 23 && night)
      base.geometry = costumeGradient(nomStem(), 0, 360, '#811313', '#450d0d')
    if (n === 33)
      base.geometry = costumeGradient(torso.clone(), 0, 363, night ? '#000000' : '#00042d', night ? '#000953' : '#0015a8')
    if (n === 25) base.scale.y = 0.83
    if (n === 28 || n === 34) base.scale.x = base.scale.z = 0.76
    if (n === 39 || n === 4) base.visible = false
    if (n === 5) {
      // Stop at the underside of Lily's oven so the neck cannot enter the opening.
      base.scale.y = night ? 0.37 : 0.65
      base.position.y = night ? 95 : 0
    }
    const head = new T.Group()
    head.scale.setScalar(n === 5 ? 1 : 0.8)
    face.add(head)
    const ball = (c: string, x: number, y: number, z: number, w: number, h = w, d = w) =>
      shape(head, c, x, y, z, w, h, d)
    const box = (
      c: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      roll = 0,
    ) => {
      const m = shape(head, c, x, y, z, w, h, d, cube)
      m.rotation.z = roll
      return m
    }
    const disc = (c: string, x: number, y: number, z: number, r: number, h: number) =>
      shape(head, c, x, y, z, r, h, r, cylinder)
    const tip = (c: string, x: number, y: number, z: number, r: number, h: number, roll = 0) => {
      const m = shape(head, c, x, y, z, r, h, r, cone)
      m.rotation.z = roll
      return m
    }
    const line = (c: string, r: number, ...points: number[][]) => {
      const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
      return shape(
        head,
        c,
        0,
        0,
        0,
        1,
        1,
        1,
        new T.TubeGeometry(path, Math.max(3, points.length * 3), r, 8, false),
      )
    }
    const ring = (c: string, x: number, y: number, z: number, r: number, width: number) =>
      shape(head, c, x, y, z, 1, 1, 1, new T.TorusGeometry(r, width, 10, 40))
    const bow = (c: string, x: number, y: number, z: number) => {
      for (const s of sides) ball(c, x + s * 45, y, z, 42, 48, 24).rotation.z = s * 0.35
      ball(c, x, y, z + 10, 24)
    }
    const crown = (c: string) => {
      disc(c, 0, 151, 0, 172, 13)
      disc(c, 0, 235, 0, 114, 84)
      disc(night ? red : '#575663', 0, 180, 0, 116, 19)
    }
    const ear = (s: number, c: string) => {
      tip(c, s * 139, 143, -22, 97, 119, -s * 0.52)
      tip(dim(c), s * 148, 155, 20, 60, 75, -s * 0.52)
    }
    const fin = (s: number, c: string, y = 0) => {
      for (let j = -1; j <= 1; j++)
        ball(c, s * (216 - 10 * Math.abs(j)), y + j * 67, -20, 117, 44, 34).rotation.z =
          s * (0.16 + j * 0.34)
    }

    // Chunky cut edges and asymmetric silhouettes need their own outline.
    const cut = (c: string, z: number, thickness: number, points: number[][]) => {
      const outline = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
      const geom = new T.ExtrudeGeometry(outline, {
        depth: thickness,
        bevelThickness: 4,
        bevelSize: 3,
        bevelSegments: 2,
      })
      return shape(head, c, 0, 0, z - thickness / 2, 1, 1, 1, geom)
    }
    // Curved upper or lower lids with a straight cut across the pupil.
    const halfEye = (
      c: string,
      x: number,
      y: number,
      z: number,
      r: number,
      h: number,
      top: boolean,
      tilt = 0,
    ) => {
      const arc = new T.Shape()
      arc.absellipse(0, 0, r, h, 0, Math.PI, false, 0)
      arc.closePath()
      const geo = new T.ExtrudeGeometry(arc, {
        depth: 9,
        bevelSize: 1,
        bevelThickness: 2,
        bevelSegments: 2,
      })
      const m = shape(head, c, x, y, z, 1, 1, 1, geo)
      m.rotation.z = tilt + (top ? 0 : Math.PI)
      return m
    }
    const eye = (s: number, c: string, pupil: string, r = 23) => {
      ball(black, s * 82, 1, 163, 77, 80, 41)
      ball(c, s * 82, 2, 169, 73, 74, 43)
      if (r) ball(pupil, s * 81, 2, 210, r, r * 1.09, 10)
    }
    const streak = (x: number, y: number, z: number, length: number, c = rust) => {
      line(c, 7, [x, y, z], [x + 5, y - 0.4 * length, z - 6], [x - 3, y - length, z - 20])
      ball(c, x - 3, y - length, z - 20, 10, 16, 10)
    }
    const teeth = (x: number, y: number, z: number, curve: number, width = 1) => {
      for (let j = -3; j <= 3; j++) {
        const dy = curve * (j * j - 4)
        box(light, x + j * 17 * width, y + dy, z - j * j * 1.7, 7 * width, 12, 6, j * 0.035 * curve)
      }
    }
    const lid = (s: number, c: string, tilt = 0) => {
      ball(c, 82 * s, 39, 187, 77, 47, 31).rotation.z = tilt
      box(black, s * 82, 0, 214, 69, 4, 4, tilt)
    }
    const shade = (mesh: T.Mesh, size: number) => {
      const colors = mesh.geometry.getAttribute('color')
      const pos = mesh.geometry.getAttribute('position')
      if (!colors) return
      for (let j = 0; j < pos.count; j++) {
        const y = pos.getY(j)
        const fade = 1 - 0.98 * T.MathUtils.smoothstep(y, -size * 0.42, size * 0.95)
        colors.setXYZ(j, colors.getX(j) * fade, colors.getY(j) * fade, colors.getZ(j) * fade)
      }
    }
    // Reparent only the pieces just built. Their local origin becomes the
    // axle, hinge or attachment point, so the other shapes can stay batched.
    const joints: Record<string, T.Object3D> = {}
    const reels: T.Group[] = []
    let neon: T.MeshStandardMaterial | undefined
    function pivot(start: number, x = 0, y = 0, z = 0, parent = head) {
      const joint = new T.Group()
      joint.position.set(x, y, z)
      for (const piece of parent.children.slice(start)) {
        piece.position.sub(joint.position)
        joint.add(piece)
      }
      groupShapes(joint)
      parent.add(joint)
      return joint
    }
    const devices = [1, 2, 4, 5, 17, 24, 32, 39, 45]
    const panel = devices.includes(n)
    const custom =
      panel ||
      [8, 11, 16, 18, 20, 26, 27, 30, 35, 37].includes(n) ||
      (!night && [10, 31, 34].includes(n)) ||
      (night &&
        [
          3, 6, 7, 9, 10, 12, 13, 14, 15, 19, 21, 22, 23, 25, 28, 29, 31, 33, 34, 36, 38, 40, 42,
          43, 44,
        ].includes(n))
    if (!panel && n !== 29 && !(night && [21, 30].includes(n))) {
      if (n === 23) {
        // Nom's four cream stripes twist around the same surface as the
        // red sections. The poles sit at the nose and the back of the head.
        for (let i = 0; i < 4; i++) {
          const start = i * Math.PI / 2
          for (const [color, from, to, segments] of [
            [ink, -0.25, -0.22, 1],
            ['#fed09d', -0.22, 0.22, 6],
            [ink, 0.22, 0.25, 1],
            [skin, 0.25, Math.PI / 2 - 0.25, 12],
          ] as const) {
            const stripe = new T.SphereGeometry(
              1, segments, 28, start + from, to - from, 0, night ? Math.PI / 2 : Math.PI,
            )
            stripe.rotateX(Math.PI / 2)
            const p = stripe.attributes.position
            for (let j = 0; j < p.count; j++) {
              const x = p.getX(j), y = p.getY(j)
              const angle = -0.04 - 0.22 * p.getZ(j) ** 2
              const c = Math.cos(angle), s = Math.sin(angle)
              p.setXY(j, x * c - y * s, x * s + y * c)
            }
            stripe.setAttribute('normal', p.clone())
            if (night) {
              stripe.scale(210, 199, 204)
              shape(head, color, 0, 0, 0, 1, 1, 1, bittenStripe(stripe, color !== skin))
            } else shape(head, color, 0, 0, 0, 210, 199, 204, stripe)
          }
        }
        joints.stripes = pivot(0)
      } else if (n === 33) {
        const dome = costumeGradient(new T.SphereGeometry(1, 32, 24), -1, 1,
          night ? '#000363' : '#0007ff', night ? '#00a3a4' : '#00feff')
        shape(head, skin, 0, 0, 0, 210, 199, 204, dome)
      } else if (n === 10) {
        ball('#deedb4', 0, 0, 0, 207, 207, 140)
      } else if (n === 16) {
        for (const s of sides)
          shape(
            head,
            s === side ? skin : black,
            0,
            0,
            0,
            204,
            204,
            204,
            new T.SphereGeometry(1, 24, 20, s < 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI),
          )
      } else if (n === 31) {
        for (const s of sides)
          shape(
            head,
            s < 0 ? skin : night ? '#dd51be' : '#ff52ce',
            0,
            0,
            0,
            204,
            204,
            204,
            new T.SphereGeometry(1, 20, 16, s < 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI),
          )
      } else if (night && n === 22) {
        // Open rim around Moch's missing face. The ears stay behind the opening.
        const shell = new T.SphereGeometry(204, 40, 24, 0, Math.PI * 2, 0.78, Math.PI - 1.56)
        shell.rotateX(Math.PI / 2)
        shape(head, skin, 0, 0, 0, 1, 1, 1, shell)
        const rim = new T.TorusGeometry(143, 9, 8, 40)
        for (let i = 0; i < rim.attributes.position.count; i++) {
          const p = rim.attributes.position
          const a = Math.atan2(p.getY(i), p.getX(i))
          const scale = 1 - 0.09 * Math.cos(a * 7)
          p.setXYZ(i, p.getX(i) * scale, p.getY(i) * scale, p.getZ(i))
        }
        shape(head, '#330e19', 0, 0, 145, 1, 1, 1, rim)
        base.scale.y = 0.77
      } else ball(skin, 0, 0, 0, 204)
    }
    const first = head.children.length
    switch (n) {
      case 1: // Casi, three reels and a pull knob
        box(night ? '#514b52' : '#b9b6b1', 0, 0, 0, 202, 185, 116)
        for (let i = -1; i <= 1; i++) {
          box(night ? '#630919' : white, i * 121, 0, 115, 55, 154, 9)
          for (let j = -1; j <= 1; j++) {
            const x = i * 121,
              y = j * 100
            const start = head.children.length
            if (j === 0)
              for (const s of sides) box(night ? '#ff5741' : ink, x, y, 129, 4, 38, 5, s * 0.78)
            else if (j === 1 && i === 0) tip(ink, x, y, 129, 32, 28, Math.PI)
            else if ((i === -1 && j === 1) || (i === 1 && j === -1)) {
              ring(ink, x, y, 128, 30, 4)
              ball(ink, x, y, 128, 23, 23, 5)
            } else {
              line(
                ink,
                4,
                [x + 19, y + 20, 131],
                [x - 13, y + 22, 131],
                [x - 20, y + 8, 131],
                [x + 20, y - 12, 131],
                [x + 10, y - 23, 131],
                [x - 19, y - 24, 131],
              )
              box(ink, x, y, 133, 3, 36, 5)
            }
            reels.push(pivot(start, x, y))
          }
        }
        disc(ink, 0, 225, 0, 7, 49)
        ball('#06eae7', 0, 280, 0, 29)
        joints.knob = pivot(head.children.length - 2, 0, 180)
        shape(figure, '#504e52', 0, 225, 58, 41, 45, 10, cube)
        shape(figure, night ? '#087881' : '#12dadf', 0, 225, 69, 30)
        break
      case 2:
        if (night) {
          // Clock hangs off the right of the neck. Keep the costume's lean
          // on the housing so the animated nod still pivots at the neck.
          head.position.set(88, -34, 0)
          head.rotation.z = -0.49
          ball('#005c9b', 0, 0, -26, 217, 210, 89)
          disc(skin, 0, 0, 18, 209, 44).rotation.x = Math.PI / 2
          ring(skin, 0, 0, 63, 192, 17)
          disc(black, 0, 0, 64, 177, 5).rotation.x = Math.PI / 2

          // The broken hands cross at different depths on the dial.
          const bar = new T.BoxGeometry(2, 2, 2)
          const strokes = new T.Group()
          const tangle = (z: number, points: number[][]) => {
            for (let i = 1; i < points.length; i++) {
              const [x, y] = points[i - 1]
              const [u, v] = points[i]
              const length = Math.hypot(u - x, v - y)
              const stroke = shape(strokes, '#ffffff', (x + u) / 2, (y + v) / 2, z, length / 2 + 5, 8, 3, bar)
              stroke.rotation.z = Math.atan2(v - y, u - x)
            }
          }
          tangle(73, [
            [-96, 127], [-127, 80], [-65, 34], [-98, -9], [-54, -8], [-82, -61], [-22, -40],
            [-10, 79], [20, 43], [28, 141], [-50, 118], [-12, 82], [44, 82], [26, 53],
          ])
          tangle(75, [
            [53, 72], [114, 71], [87, 23], [18, -37], [5, 16], [82, -29], [37, -65],
            [-5, -42], [-4, -87], [-42, -72],
          ])
          tangle(81, [
            [-38, -79], [-44, -131], [-155, -36], [-108, -67], [-123, 37], [118, -48],
            [106, 2], [158, 62], [77, 133], [55, -100], [10, -113], [125, -89],
          ])
          // The silver fades downwards across the tilted dial.
          const silver = mergedShapes(strokes.children as T.Mesh[], 'local')
          const { position, color } = silver.geometry.attributes
          const up = new T.Vector3(0, 1, 0).applyQuaternion(head.quaternion.clone().invert())
          for (let i = 0; i < position.count; i++) {
            const height = position.getX(i) * up.x + position.getY(i) * up.y
            const value = 0.02 + 1.65 * T.MathUtils.smoothstep(height, -115, 164)
            color.setXYZ(i, value, value, value)
          }
          head.add(silver)
          joints.tangle = pivot(head.children.length - 1)
          break
        }
        ball(skin, 0, 0, 0, 212, 212, 104)
        ball(ink, 0, 0, 65, 185, 185, 53)
        for (const len of [88, 139]) {
          const hand = box(white, 0, 0, 124, 8, len / 2, 5)
          hand.geometry = cube.clone().translate(0, 1, 0)
          joints[len === 88 ? 'hour' : 'minute'] = pivot(head.children.length - 1)
          if (len === 139) joints.minute.rotation.z = -1.64
        }
        ball(white, 0, 0, 130, 54, 54, 14)
        break
      case 3:
        if (night) {
          ring(white, 63, 96, 227, 218, 7).rotation.set(0.18, 1.37, -0.06)
          joints.halo = pivot(first, 63, 96, 227)
          for (const s of sides) {
            eye(s, white, ink, 51)
            halfEye('#4f3555', s * 82, 2, 226, 73, 74, true, 0.29)
          }
          line(ink, 4, [-71, -121, 161], [-30, -112, 174], [43, -130, 160], [72, -121, 160])
        } else {
          ring(white, -80, 168, 29, 160, 10).rotation.set(1.25, -0.49, 0)
          joints.halo = pivot(first, -80, 168, 29)
          ball('#e1b0fa', 116, 42, 160, 113, 176, 67).rotation.z = 0.34
          for (const s of sides) ball('#eb97ce', s * 116, -65, 156, 29, 11, 9)
        }
        for (const s of sides)
          cut(skin, -26, 80, [
            [s * 28, -137],
            [s * 151, -63],
            [s * 194, -128],
            [s * 151, -132],
            [s * 179, -170],
            [s * 71, -219],
          ])
        break
      case 4: {
        roiyBody(figure, night)
        box('#5f5f5f', 0, 0, 0, 182, 161, 90)
        box('#020104', 0, 5, 91, 158, 133, 6)
        if (night) {
          box(white, -59, 20, 100, 27, 57, 4)
          box(white, -59, -24, 100, 49, 23, 4)
          joints.digit = pivot(head.children.length - 2, -59)
          for (const [x, y, r, angle] of [
            [-125, 103, 6, 0.45],
            [-102, 115, 7, 0.45],
            [47, 78, 18, -0.92],
            [82, 32, 18, -0.92],
            [67, -44, 14, 0.87],
            [33, -82, 14, 0.87],
            [-117, -93, 12, -0.37],
            [-73, -110, 13, -0.37],
          ]) {
            ball('#797479', x, y, 99, r, r * 0.57, 4).rotation.z = angle
            ball(black, x + 1, y, 102, r * 0.58, r * 0.56, 4)
          }
        } else for (const s of sides) {
          box('#00ff01', s * 66, 0, 101, 21, 55, 4)
          joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - 1)
        }
        break
      }
      case 17:
      case 45: {
        const edge = n === 17 && night ? stem : n === 45 && night ? red : skin
        if (n === 17 && night) head.scale.setScalar(0.74)
        if (n === 45 && night) head.scale.y = 0.64
        box(edge, 0, 0, 0, 207, 187, 124)
        box(n === 17 ? edge : '#090919', 0, 0, 122, 180, 161, 10)
        const glow = n === 17 ? ink : white
        if (night) {
          if (n === 17) {
            // Two intact fins and two different broken ends. The lower right
            // fin bends inwards above the detached-looking black pixels.
            for (const s of sides)
              cut(edge, -45, 70, [
                [s * 146, s * 139], [s * 240, s * 323],
                [s * 321, s * 226], [s * 181, s * 126],
              ])
            cut(edge, -45, 70, [
              [-156, 161], [-230, 232], [-247, 238], [-258, 286],
              [-323, 259], [-318, 218], [-265, 175], [-227, 174], [-180, 133],
            ])
            cut(edge, -45, 70, [
              [155, -153], [222, -234], [209, -272], [196, -311],
              [262, -336], [311, -277], [322, -227], [193, -135],
            ])
            for (const [x, y, w, h] of [
              [-300, 231, 25, 29], [-273, 205, 16, 16], [-265, 187, 8, 13],
              [211, -319, 36, 22], [208, -292, 7, 22], [252, -322, 19, 19],
              [270, -305, 26, 21], [240, -247, 6, 11],
            ]) box(black, x, y, -9, w, h, 39)

            for (const s of sides) box(black, 94, 10, 140, 8, 79, 7, s * 0.79)
            for (const [x, y, w, h] of [
              [76, -65, 7, 44], [105, -55, 7, 49], [115, -46, 10, 7],
              [-175, -76, 6, 19], [-154, -92, 22, 5],
            ]) box(black, x, y, 139, w, h, 6)
            for (const [x, y, w, h] of [
              [-85, 56, 43, 14], [-85, 12, 54, 31], [-97, -16, 57, 18],
              [-112, -45, 30, 12], [-148, -8, 12, 18],
              [0, -139, 66, 15], [0, -117, 52, 10], [0, -98, 38, 10],
            ]) box('#ffffff', x, y, 139, w, h, 6)
          } else {
            for (const s of sides) {
              ring(red, s * 81, 1, 139, 69, 5)
              box(red, 81 * s, 0, 138, 62, 3, 4)
            }
            joints.screen = pivot(head.children.length - 4)
            line(red, 4, [-98, -86, 138], [5, -110, 138], [91, -86, 138])
            line(red, 4, [-146, -158, 140], [0, 0, 140], [144, 158, 140])
          }
          break
        }
        if (n === 45) {
          // The streak runs behind Zane's eyes. The grin turns down into
          // a narrow point on the right, with a short line inside it.
          const cyan = '#00e5f4'
          line(cyan, 3, [-172, -151, 135], [0, 0, 135], [172, 151, 135])
          box(cyan, 0, 0, 139, 39, 37, 5)
          box('#002942', 0, 0, 145, 32, 30, 3)
          box(skin, 0, 0, 149, 25, 24, 3)
          for (const s of sides) halfEye(white, 93 * s, 13, 143, 63, 65, false, s * 0.32)
          joints.screen = pivot(head.children.length - 2, 0, 13)
          line(white, 4, [-56, -90, 140], [7, -102, 140], [75, -100, 140], [139, -88, 140])
          line(white, 4, [38, -102, 140], [71, -121, 140], [118, -133, 140], [139, -88, 140])
          line(white, 3, [104, -114, 140], [117, -115, 140], [128, -114, 140])
        } else {
          for (const s of sides) {
            box(glow, s * 76, 10, 137, 18, 62, 8)
            joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - 1, 0, 10)
            for (const j of sides) box(edge, s * 176, j * 169, -35, 72, 57, 52, s * j * 0.4)
          }
          line(glow, 9, [-81, -63, 137], [-45, -100, 137], [45, -100, 137], [81, -63, 137])
        }
        break
      }
      case 5:
        microwave(head, figure, night, joints)
        break
      case 6:
        line(ink, 6, [-180, 65, 71], [-203, 0, 55], [-182, -63, 68])
        ball(gold, 207, -21, 16, 41)
        joints.knob = pivot(head.children.length - 1, 180, -21)
        for (let i = -2; i < 3; i++) box(white, -196, i * 24, 64, 10, 6, 8)
        break
      case 7:
        disc('#142ece', 0, 192, 0, 189, 117)
        box('#2946ff', 0, 85, 82, 204, 15, 147)
        line('#42424f', 20, [-168, -359, 77], [-43, -265, -95], [173, -80, -72], [210, 13, 0])
        ball('#383546', -182, -362, 79, 32)
        joints.arm = pivot(head.children.length - 2, 210, 13)
        break
      case 8:
        for (const s of sides) {
          eye(s, night ? black : white, black, 0)
          box(night ? rust : ink, s * 82, 0, 217, night ? 19 : 18, night ? 19 : 18, 5, 0.785)
          joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - 1, s * 82, 0, 214)
          if (!night) halfEye('#2c5995', s * 82, 17, 201, 73, 60, true, -s * 0.06)
        }
        if (night) {
          box('#343643', 5, -256, 107, 334, 18, 20, 0.25)
          ball('#0e192b', 296, -179, 116, 63)
        } else {
          // Taper the grin around the cheek, with the teeth following its slope.
          cut(black, 148, 17, [
            [-98, -89],
            [-78, -100],
            [12, -174],
            [-35, -173],
            [-72, -161],
            [-98, -139],
          ])
          for (let j = 0; j < 5; j++) {
            const h = [12, 19, 17, 12, 6][j]
            box(white, -89 + 18 * j, -114 - 14 * j, 161, 8, h, 4, -0.66)
          }
        }
        line('#35435a', 23, [-196, 11, 0], [-144, 187, 0], [0, 244, 0], [144, 187, 0], [196, 11, 0])
        for (const s of sides) ball(black, s * 196, 0, 0, 70, 123, 92)
        if (night) line(black, 4, [-74, -113, 160], [-34, -104, 178], [72, -104, 161])
        break
      case 9:
        line(white, 20, [-38, 150, 0], [-8, 324, 0], [100, 299, 0])
        for (let i = 0; i < 4; i++) disc('#ff80dc', -31 + i * 6, 213 + i * 32, 0, 21, 7)
        for (let i = 0; i < 2; i++)
          disc('#ff80dc', 30 + 51 * i, 325 - 16 * i, 0, 21, 8).rotation.z = 1.29
        joints.straw = pivot(first, -38, 150)
        for (const s of sides) {
          if (night) {
            // The two eyes on each fin rest on its broad front surface.
            cut(skin, -46, 94, [
              [s * 104, 130], [s * 328, -6], [s * 251, -77], [s * 251, -300],
              [s * 319, -358], [s * 248, -355], [s * 286, -415], [s * 61, -415],
            ])
            continue
          }
          cut(skin, -89, 78, [
            [s * 136, 101],
            [s * 300, -12],
            [s * 219, -39],
            [s * 230, -218],
            [s * 264, -281],
            [s * 211, -270],
            [s * 249, -331],
            [s * 54, -309],
          ])
          for (let i = 0; i < 2; i++)
            box('#15bdeb', s * (151 + i * 32), -94 - i * 84, 49, 26, 26, 25, 0.35)
        }
        break
      case 10: {
        // Hat Man's white face sits inside a green rim, with the hat behind it.

        ball(white, night ? 14 : 0, -3, 52, night ? 193 : 180, 187, 130)
        if (night) {
          ball(black, -40, -21, 163, 72, 65, 40)
          ball(white, -87, 13, 180, 73, 69, 33)
          halfEye('#808064', -87, 14, 207, 73, 69, true, 0.14)
          ball(black, -89, -2, 214, 10)
          halfEye(black, 112, -52, 181, 65, 72, true, -0.09)
          line(black, 3, [-97, 87, 166], [-61, 102, 183], [-27, 104, 177])
          line(black, 3, [69, 87, 166], [89, 69, 178], [121, 61, 164])
          halfEye(black, 24, -160, 167, 71, 72, true, -0.06)
          ball(black, 24, -157, 167, 70, 13, 13)
          for (const [x, y, z, l] of [
            [-126, -41, 196, 40],
            [-107, -52, 189, 23],
            [144, -48, 183, 98],
            [165, -51, 174, 62],
            [34, -156, 148, 132],
            [-12, -154, 152, 64],
          ]) {
            line(black, 3, [x, y, z], [x + 2, y - l * 0.45, z - 3], [x, y - l, z - 12])
          }
          // The grey stem reappears behind the far cheek.
          line('#6a6a69', 10, [-66, -232, 196], [-5, -163, 188], [57, -98, 160])
          line('#6a6a69', 10, [145, -86, 0], [230, -37, 0], [314, 18, 0])
        } else {
          for (const s of sides) {
            halfEye(black, 94 * s, -20, 181, 74, 85, true)
            line(ink, 3, [s * 40, 98, 166], [s * 71, 105, 167], [s * 101, 96, 155])
          }
          line(
            black,
            4,
            [-65, -85, 187],
            [-44, -119, 173],
            [0, -131, 169],
            [44, -119, 173],
            [65, -85, 187],
          )
        }
        const rotor = new T.Group()
        joints.hat = rotor
        rotor.position.set(-123, 116, -91)
        rotor.rotation.z = 0.63
        head.add(rotor)
        // Curve the floppy brim up on both sides, away from the eyes.
        const brim = new T.CylinderGeometry(333, 342, 76, 48, 3)
        const bp = brim.attributes.position
        for (let j = 0; j < bp.count; j++) {
          const x = bp.getX(j) / 342
          bp.setY(j, bp.getY(j) + 38 * x * x + 17 * Math.sin(x * 5))
        }
        brim.computeVertexNormals()
        shape(rotor, '#fff0ab', 0, 0, 0, 1, 1, 0.66, brim)
        shape(rotor, '#fff4bc', 0, 115, -6, 214, 172, 180)
        for (const s of sides)
          shape(rotor, '#be0715', -209, 68 + s * 19, 43, 38, 23, 24).rotation.z = -s * 0.4
        for (const s of sides)
          shape(rotor, '#fff0ab', s * 249, 43, 71, 38, 52, 38, cone).rotation.z = -s * 0.68
        groupShapes(rotor)
        if (night) for (const m of rotor.children) if (m instanceof T.Mesh) shade(m, 194)
        break
      }
      case 11:
        crown(ink)
        joints.hat = pivot(first, 0, 151)
        for (const s of sides) {
          if (night) {
            ball(black, s * 83, 0, 168, 77, 77, 43)
            ball('#ff2525', s * 83, -13, 179, 58, 56, 39)
            line(black, 4, [s * 35, 96, 162], [s * 78, 109, 156], [s * 123, 94, 134])
            continue
          }
          ball(ink, s * 83, 0, 166, 77, 71, 41)
          ball(night ? '#9d1637' : red, s * 83, -13, 188, 69, 49, 30)
          ball(skin, s * 83, 39, 173, 75, 39, 44)
        }
        break
      case 12:
      case 44: {
        const c = n === 12 ? '#ff2b32' : '#267dd3'
        ball(c, 0, 142, -17, 195, 105, 185)
        ball(c, n === 12 ? 80 : 0, 107, 135, n === 12 ? 208 : 190, 15, 145)
        joints.peak = pivot(head.children.length - 1, 0, 107, 135)
        if (n === 12) {
          for (const s of sides)
            line('#aa1320', 4, [s * 17, 249, 0], [s * 80, 204, 118], [s * 89, 124, 164])
        } else {
          disc('#16589a', 0, 134, 0, 193, 22)
          for (const s of sides) {
            ball(skin, s * 48, 112, 152, 61, 36, 22).rotation.z = -s * 0.44
            tip(skin, s * 180, -132, -54, 55, 87, -s * 1.15)
            if (night) ring('#477799', s * 82, 0, 196, 74, 5)
          }
          ball(gold, 0, 168, 178, 41, 42, 13)
          box(white, 0, 168, 195, 6, 26, 4)
          box(white, 0, 173, 195, 18, 5, 4)
          for (const s of sides) ball(skin, s * 57, 99, 174, 66, 31, 21).rotation.z = -s * 0.32
        }
        if (n === 12) ball(red, 0, 246, 0, 21)
        if (n === 44) {
          bow('#1369ad', 0, -198, 108)
          for (const s of sides) ball(skin, s * 145, -127, -66, 75, 128, 48).rotation.z = -s * 0.37
        }
        break
      }
      case 13:
        for (const s of sides) {
          line(
            '#423528',
            25,
            [s * 92, 129, 0],
            [s * 219, 182, 0],
            [s * 243, 245, 0],
            [s * 205, 309, 0],
          )
          line('#423528', 14, [s * 153, 152, 0], [s * 129, 230, 0])
          cut(skin, -1, 52, [
            [s * 153, -41],
            [s * 225, -106],
            [s * 168, -100],
            [s * 192, -146],
            [s * 76, -119],
          ])
          if (night)
            for (const j of sides)
              ball('#517760', s * (209 + 43 * j), j > 0 ? 183 : 292, 32, 12, 34, 12).rotation.z =
                s * 0.82
        }
        ball('#5a422f', 228, 100, 0, 43, 66, 40)
        joints.cone = pivot(head.children.length - 1, 228, 166)
        line(
          '#172927',
          6,
          [-54, 165, 107],
          [-9, 193, 76],
          [-21, 133, 151],
          [24, 171, 105],
          [21, 126, 154],
        )
        for (const s of sides) {
          disc(skin, 0, -184, 0, 105, 32).rotation.z = 0.12 * s
          ball('#668046', s * 217, 258, 5, 23, 50, 17).rotation.z = -s * 0.5
          if (!night)
            for (let j = -1; j < 2; j++) box('#30281e', 228, 106 + 24 * j, 32, 31, 4, 5, s * 0.62)
        }
        break
      case 14:
        for (const s of sides)
          cut(skin, -32, 84, [
            [s * 72, 134],
            [s * 203, 337],
            [s * 191, 26],
          ])
        if (night) {
          ball('#66191f', 15, 1, 94, 193, 198, 117)
          ball('#2b0e16', 71, -23, 142, 129, 151, 88)
          // The surviving eye peeks below the pinned note.
          ball(white, -83, -5, 173, 76, 77, 55)
          ball(black, -83, 19, 179, 75, 67, 49)
          ball(black, -80, -4, 212, 55, 55, 27)
          box('#bcbabd', -141, 18, 234, 52, 69, 5, -0.53)
          box(gold, -120, 76, 244, 11, 13, 4, -0.53)
          ball('#66191f', -113, 94, 241, 18, 17, 12)
          const note = new T.Group()
          note.position.set(-141, 18, 241)
          note.rotation.z = Math.PI - 0.53
          head.add(note)
          for (const [x, y, w, h] of [
            [-36, 2, 1.6, 13],
            [-25, -3, 1.5, 8],
            [-31, 4, 5, 1.6],
            [-16, -2, 1.5, 7],
            [-10, 5, 6, 1.5],
            [-10, -2, 6, 1.5],
            [-5, 2, 1.5, 3],
            [-10, -9, 6, 1.5],
            [4, 2, 1.5, 13],
            [14, -6, 1.5, 12],
            [20, 4, 6, 1.5],
            [20, -8, 6, 1.5],
            [26, -2, 1.5, 6],
          ])
            shape(note, black, x, y, 0, w, h, 1, cube)
          groupShapes(note)
          joints.note = pivot(head.children.length - 4, -120, 76, 234)
          for (const s of sides) {
            ball('#73312c', s * 165, 223, 17, 26, 62, 14).rotation.z = -s * 0.32
            shape(figure, '#733a38', s * 41, 153 + 89 * s, 47 - 11 * s, 24, 61, 14).rotation.z =
              0.18 * s
          }
          break
        }
        box(white, -100, 0, 213, 95, 89, 6, 0.27)
        ball(gold, -100, 76, 227, 14)
        joints.note = pivot(head.children.length - 2, -100, 76, 220)
        box(white, 78, 153, 87, 73, 52, 6, -0.5)
        break
      case 15:
        tip('#bb8549', 126, 203, -25, 65, 92, -0.54)
        ball(skin, 78, 162, 64, 92)
        joints.scoop = pivot(first, 78, 162, 64)
        break
      case 16:
        if (side < 0)
          for (const s of sides) {
            cut(skin, -26, 75, [
              [s * 103, 139],
              [s * 219, 351],
              [s * 217, 236],
              [s * 332, 280],
              [s * 269, 170],
              [s * 344, 128],
              [s * 181, 104],
            ])
            ball('#ebebf5', s * 167, 127, 0, 27, 67, 80).rotation.z = -s * 0.64
          }
        else
          for (const s of sides) {
            ball(black, s * 136, -146, -29, 76, 42, 61).rotation.z = s * 0.3
            for (let j = 0; j < 3; j++) {
              ball(skin, s * (140 + j * 46), -213 + j * 11, -47, 32, 85, 41).rotation.z =
                s * (j === 2 ? 1.17 : 0.2 * (j - 1))
            }
          }
        if (night) {
          if (side < 0) {
            halfEye(black, -99, -16, 198, 73, 88, true)
            ball(black, -99, -13, 200, 72, 11, 8)
            line(black, 3, [-68, 100, 173], [-43, 87, 184], [-24, 67, 193])
            line(black, 3, [-102, -28, 176], [-119, -38, 175], [-116, -55, 171])
          } else {
            ball(black, 98, 18, 182, 78, 62, 38).rotation.z = -0.24
            line(black, 3, [47, 113, 164], [94, 90, 162], [137, 81, 143])
          }
          // The same arch is inverted for Bodua's grimace.
          const x = -side * 5
          cut(black, 181, 30, [
            [x - 110, -109 - side * 68],
            [x - 72, -93 - side * 22],
            [x, -83],
            [x + 66, -94 - side * 21],
            [x + 83, -98 - side * 44],
            [x + 108, -110 - side * 57],
            [x + 80, -144 - side * 10],
            [x + 34, -169],
            [x - 31, -165],
            [x - 76, -149 - side * 12],
          ])
          for (let j = -3; j <= 3; j++) {
            const bend = side * (1 - (j * j) / 9)
            for (const row of sides) {
              const y = -113 + row * 24 + bend * 15
              ball(
                '#f9f7f6',
                x + j * 17,
                y,
                205 - 0.42 * j * j,
                10,
                16 - Math.abs(j),
                11,
              ).rotation.z = -side * j * 0.11
            }
          }
        } else {
          ball(white, side * 87, 1, 167, 70, 70, 42)
          ball(ink, side * 66, 0, 201, 44, 47, 14)
          ball(white, side * 61, 6, 216, 22, 24, 8)
          if (side > 0) halfEye(black, 87, 1, 219, 71, 69, true, -0.19)
          halfEye(black, 0, side < 0 ? -104 : -158, 149, 79, 74, side > 0)
        }
        break
      case 18:
      case 35: {
        for (const s of sides) {
          if (n === 18) {
            cut('#ffce59', 0, 55, [
              [s * 127, 49],
              [s * 281, 151],
              [s * 303, 34],
              [s * 299, -70],
              [s * 257, -127],
              [s * 137, -55],
            ])
            for (const j of sides) box('#ef813d', s * 241, j * 39, 34, 55, 4, 4, j * s * 0.32)
            joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - 3, s * 137)
            if (night) continue
          }
          ball(white, s * 76, 2, 185, 69, 77, 27)
          ball(ink, s * 76, 1, n === 18 ? 224 : 207, 51, 54, 18)
        }
        if (n === 18) {
          box('#c68c1c', 0, 0, 170, 178, 91, 48)
          box(night ? '#3038ad' : '#666275', 0, 0, 214, 164, 77, 10)
          if (night) {
            box('#07053b', 0, 36, 226, 157, 39, 6)
            line('#262c6c', 4, [32, 73, 235], [6, 19, 235], [49, 31, 235], [20, -56, 235])
            streak(19, -72, 214, 94, '#2334b9')
          } else for (const s of sides) ring(white, s * 78, 0, 226, 63, 7)
          line(gold, 7, [0, 185, 0], [-14, 285, 0], [-89, 286, 0])
          ball(white, -97, 276, 0, 43)
          const float = new T.Group()
          figure.add(float)
          float.position.y = night ? 182 : 212
          const rubber = night ? '#938728' : '#ffe737'
          shape(float, rubber, 0, 0, 0, 1, 1, 1, new T.TorusGeometry(111, 36, 12, 32)).rotation.x =
            1.52
          shape(float, rubber, 110, 52, 59, 44)
          shape(float, ink, 117, 61, 98, 8)
          shape(float, '#ed7b18', 151, 48, 71, 20, 8, 12)
          shape(float, rubber, -3, 0, 107, 113, 35, 30)
          groupShapes(float)
          joints.float = float
        } else {
          box('#75f976', 0, 58, 219, 244, 60, 12)
          box(white, 160, 22, 235, 66, 97, 22)
          box(steel, 160, 22, 261, 53, 79, 8)
          box('#d8d8d8', 160, 61, 270, 52, 39, 4)
          joints.scan = pivot(head.children.length - 1, 160, 61)
          disc(ink, -155, 145, 5, 7, 92)
          ball('#75f976', -155, 242, 5, 44)
          joints.aerial = pivot(head.children.length - 2, -155, 92)
        }
        break
      }
      case 19:
        line(red, 59, [-245, 62, 0], [-139, 162, 0], [0, 190, 0], [139, 162, 0], [245, 62, 0])
        for (const s of sides) box(red, s * 201, 81, 20, 69, 63, 92, s * 0.78)
        joints.receiver = pivot(first, 0, 146)
        for (let j = 0; j < 9; j++)
          ring(night ? ink : steel, -222, -79 + j * 23, 0, 38, 5).rotation.x = 1.08
        if (night) {
          ball(black, -75, 1, 177, 72, 77, 36)
          ring(rust, -74, 5, 210, 46, 8)
          ball('#e62423', -74, 9, 216, 23, 18, 9)
          for (let j = 0; j < 7; j++)
            box(black, -59 + 19 * j, -113 + (j % 2) * 7, 175, 12, 4, 4, j % 2 ? -0.55 : 0.55)
          for (let j = 0; j < 4; j++) ring(steel, -202 + j * 31, -16, 169, 23, 4).rotation.y = 0.86
          for (let j = -1; j <= 1; j++)
            line(
              j ? rust : steel,
              5,
              [-84 + j * 27, 12, 215],
              [-62 + j * 35, -45, 218],
              [-92 + j * 43, -102, 190],
            )
          ball('#433740', 88, 0, 179, 88, 90, 40)
          ring(steel, 88, 0, 218, 29, 5)
          for (let j = 0; j < 9; j++)
            ring(steel, 88 + 60 * Math.sin(0.698 * j), 60 * Math.cos(0.698 * j), 211, 11, 4)
          joints.dial = pivot(head.children.length - 10, 88)
          shape(figure, black, 0, 204, 59, 45, 40, 23, cube)
          for (const s of sides)
            shape(figure, rust, s * 39, 214, 68, 6, 43, 8, cube).rotation.z = s * 0.42
          for (const s of sides) shape(figure, rust, s * 19, 137, 69, 6, 58, 6, cylinder)
        } else {
          const dial = new T.Group()
          figure.add(dial)
          dial.position.set(0, 216, 62)
          shape(dial, steel, 0, 0, 0, 47, 47, 9)
          shape(dial, white, 0, 0, 7, 23, 23, 5)
          for (let i = 0; i < 8; i++)
            shape(dial, white, 36 * Math.sin(i * 0.785), 36 * Math.cos(i * 0.785), 8, 7)
          groupShapes(dial)
          joints.dial = dial
        }
        break
      case 20:
        disc(black, 0, 150, 0, 259, 17)
        disc(black, 0, 231, 0, 152, 90)
        disc('#68616b', 0, 182, 0, 154, 17)
        for (const s of sides) {
          tip(ink, s * 194, 1, 0, 87, 125, -s * 1.57)
          tip(white, s * 92, -133, 134, 13, 33, Math.PI)
          ball('#bac3c6', s * 78, 6, 172, 65, 72, 30)
          cut('#95131a', 208, 6, [
            [s * 78, 60],
            [s * 104, 7],
            [s * 78, -49],
            [s * 52, 7],
          ])
          ball(black, s * 78, 7, 215, 9, 19, 5)
        }
        line(
          steel,
          3,
          [-142, -68, 145],
          [-83, -132, 143],
          [0, -153, 145],
          [83, -132, 143],
          [142, -68, 145],
        )
        cut('#777078', 82, 13, [
          [0, -200],
          [-21, -302],
          [0, -334],
          [21, -302],
        ])
        line(ink, 15, [38, -364, 0], [171, -395, 0], [152, -324, 0], [287, -365, 0])
        tip(ink, 287, -365, 0, 42, 62, -1.9)
        joints.tail = pivot(head.children.length - 2, 38, -364)
        break
      case 21:
      case 41:
        for (const s of sides) {
          if (n === 41) {
            ball(skin, s * 140, -86, -87, 87, 258, 55).rotation.z = -s * 0.31
            ball(skin, s * 55, 240, 0, 51, 103, 27).rotation.z = -s * 0.8
            line('#67842f', 4, [0, 188, 24], [s * 82, 265, 24])
            joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - 2, 0, 188)
          }
        }
        if (n === 21) {
          if (night) {
            line('#161127', 41, [0, -154, 0], [9, -56, 0], [53, 51, 3])
            ball('#2a1917', 55, 74, 0, 121, 136, 121).rotation.z = -0.45
            ball('#cd3b1d', 51, 85, 88, 92, 113, 41)
            line(
              '#17152a',
              16,
              [-80, -41, 61],
              [-185, -142, 57],
              [-201, -218, 43],
              [-252, -300, 25],
            )

            ball('#ff9767', 40, 97, 120, 60, 75, 19)
            joints.bud = pivot(head.children.length - 1, 40, 97, 120)
            cut('#212825', 40, 62, [
              [16, 131],
              [-136, 58],
              [-237, 43],
              [-147, 23],
              [-195, -76],
              [-139, -106],
              [-211, -276],
              [-54, -129],
              [-11, -11],
            ])
          } else {
            ball('#67c015', -106, 92, 168, 69, 180, 31).rotation.z = -0.75
            line(white, 4, [-212, -24, 193], [-110, 92, 200], [4, 218, 193])
            joints.leaf = pivot(head.children.length - 2, 4, 218, 193)
          }
        } else {
          for (let k = 0; k < 6; k++)
            ball(white, 22 * Math.cos(k * 1.047), -205 + 22 * Math.sin(k * 1.047), 104, 13)
          ball(gold, 0, -205, 115, 13)
        }
        break
      case 22:
      case 30:
        if (night && n === 30) {
          ball(skin, -137, 137, -24, 135, 122, 80)
          ball(black, -120, 120, -5, 83, 87, 84)
          cut(skin, 0, 130, [
            [-189, 98],
            [36, 174],
            [-13, 104],
            [41, 47],
            [-11, 0],
            [7, -108],
            [149, -112],
            [61, -198],
            [-132, -147],
          ])
          ball(black, -63, 2, 82, 107, 110, 51)
          ball(white, -40, 2, 134, 17, 57, 8)
          joints.display = pivot(head.children.length - 1, 0, 2)
          box(black, -117, -4, 57, 49, 101, 16)
          for (const s of sides) ball(steel, -169, s * 25, 3, 41, 43, 42)
          box('#6b4237', 68, -300, 72, 104, 19, 23, 0.48)
          streak(-22, -298, 87, 94)
          break
        }
        for (const s of sides) {
          const earX = n === 22 && night ? 181 : 146
          ball(skin, s * earX, 107, -51, 129, 129, 73)
          ball(n === 30 ? white : '#6fdcbd', s * (earX + 11), 109, -7, 83, 89, 51)
          if (n === 22) ring('#448e83', s * (night ? 193 : 158), 122, 9, 81, 6)
          joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - (n === 22 ? 3 : 2), s * earX, 107)
          if (n === 22) ball(skin, s * 154, -94, -6, 67, 41, 39)
        }
        if (n === 30) {
          box(black, 0, 0, 160, 187, 111, 52)
          for (const s of sides) ball(white, 185 * s, 0, 108, 44, 44, 28)
          for (const s of sides) ball(white, s * 68, 3, 214, 23, 69, 12)
          joints.display = pivot(head.children.length - 2, 0, 3)
        } else {
          disc('#824036', 0, -205, 0, 91, 22)
          ball('#f8b7c0', 0, -221, 97, 35)
          for (const s of sides) {
            for (let i = 0; i < 3; i++)
              ball(skin, s * (174 + i * 6), -58 - i * 31, 19, 54 - i * 6, 28, 49)
            if (night) {
              for (let j = -1; j <= 1; j++)
                tip(
                  j === 0 ? '#19322f' : skin,
                  s * (152 - Math.abs(j) * 32),
                  j * 95,
                  127,
                  23,
                  31,
                  s * 1.57,
                )
              if (s < 0)
                line(ink, 5, [-42, -197, 100], [-94, -319, 96], [-77, -399, 88], [-104, -472, 70])
            }
          }
          for (let j = -1; j < 2; j++) ball(skin, j * 49, 155, 116, 35, 69, 29).rotation.z = 0.58
        }
        break
      case 23:
        if (night) {
          ball('#a3a3a3', 89, 0, 178, 77, 76, 40)
          ball(black, 85, 0, 216, 23, 23, 8)
          joints.pupil = pivot(head.children.length - 1, 85)
          line(black, 3, [58, 108, 163], [91, 109, 149], [122, 91, 137])
          line(black, 4, [-40, -132, 154], [0, -119, 168], [40, -132, 154])
          break
        }
        for (const s of sides)
          line(ink, 3, [s * 55, 117, 160], [s * 87, 116, 148], [s * 122, 96, 135])
        break
      case 24:
        shape(
          head,
          skin,
          0,
          0,
          0,
          205,
          170,
          163,
          new T.CylinderGeometry(0.8, 1, 2, 4, 1, false, Math.PI / 4),
        ).scale.multiplyScalar(1.29)
        box('#616169', 0, -218, 0, 158, 25, 124)
        for (const s of sides) {
          ball(white, s * 79, 0, 164, 64, 68, 31)
          ball(night ? rust : ink, s * 79, 0, 192, night ? 12 : 24)
          joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - 1, s * 79)
          if (night) ring(red, s * 79, 0, 197, 27, 5)
        }
        halfEye(red, 86, 0, 205, 65, 45, false)
        for (const s of sides) {
          line(ink, 3, [s * 29, 95, 158], [s * 76, 115, 158], [s * 120, 94, 158])
          if (night) line('#861421', 4, [s * 40, -54, 199], [s * 95, -72, 194], [s * 148, -51, 179])
        }
        for (const j of sides)
          ball('#ffcdc0', -144, 112 + j * 44, 143, 10, 23, 7).rotation.z = -0.32
        cut(night ? black : white, 173, 14, [
          [-64, -129],
          [-35, -85],
          [19, -84],
          [54, -122],
          [0, -111],
        ])
        box(ink, 0, -102, 184, 4, 18, 4)
        break
      case 25: {
        base.scale.x = base.scale.z = 1.36
        if (night) {
          for (const s of sides) {
            eye(s, black, rust, 0)
            ring('#a24640', s * 82, 0, 206, 69, 12)
            line(steel, 3, [s * 233, -173, 0], [s * 190, -251, 0], [s * 120, -343, 0])
            box(steel, s * 233, 159, 1, 3, 293, 3)
          }
          box(steel, 0, 310, 0, 3, 151, 3)
        }
        ball('#e6ac4a', -32, 130, 55, 166, 72, 148).rotation.z = -0.18
        // Keep the stack on the body when the palm and weights sway.
        shape(figure, '#765121', 0, 196, 0, 1, 1, 1, new T.TorusGeometry(80, 7, 8, 32)).rotation.x = 1.57
        for (let j = 0; j < 5; j++)
          shape(figure, ['#d68021', '#7bb02e', '#6a3212', gold, '#ffcf70'][j], 0, 71 + 29 * j, 0, 126, 17, 126, cylinder)
        const rotor = new T.Group()
        joints.rotor = rotor
        head.add(rotor)
        for (const s of sides) {
          shape(rotor, gold, s * 233, -80, 0, 11, 95, 11, cylinder)
          for (const a of sides)
            shape(rotor, a > 0 ? '#b6dd02' : gold, s * 233, -80 + a * 94, 0, 43)
        }
        groupShapes(rotor)
        line('#95522d', 27, [31, 159, 0], [76, 232, 0], [112, 258, 0])
        for (let i = -1; i < 3; i++)
          ball('#99cb17', 112 + i * 41, 267, 0, 37, 88, 33).rotation.z = i * 0.94
        break
      }
      case 26:
        for (const s of sides) {
          line(skin, 14, [s * 91, 159, 0], [s * 142, 304, 0], [s * 217, 209, 0])
          ball(skin, s * 217, 209, 0, 31)
          joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - 2, s * 91, 159)
          for (let i = 0; i < 3; i++)
            tip(skin, s * (186 - 39 * i), -66 - 55 * i, 0, 63, 93, -s * (1.22 + i * 0.62))
        }
        if (!night)
          for (const s of sides) tip(gold, 0, -260 + s * 20, 88, 24, 48, s === 1 ? 0 : Math.PI)
        else ring(white, 0, 0, -12, 206, 5)
        break
      case 27: {
        const bodyStart = figure.children.length
        neonTrim(head, figure)
        const trim = '#8b8a90'
        // Straight segments and sharp elbows keep the wires angular.
        const wires = [
          [[-142, 161], [-220, 218], [-237, 168], [-298, 189], [-310, 143]],
          [[45, 192], [78, 326], [160, 339], [131, 265], [224, 286], [227, 327]],
        ]
        // Bend the eye trim around the dome so it stays attached in profile.
        const onDome = (mesh: T.Mesh) => {
          const p = mesh.geometry.attributes.position
          for (let i = 0; i < p.count; i++) {
            const x = p.getX(i) + mesh.position.x
            const y = p.getY(i)
            p.setZ(i, p.getZ(i) + Math.sqrt(206 ** 2 - x * x - y * y))
          }
          mesh.geometry.computeVertexNormals()
        }
        ring(trim, 0, 0, 48, 205, 9)
        for (const s of sides) {
          wires.push(
            [[s * 173, -75], [s * 267, -28], [s * 332, -70], [s * 367, -35]],
            [[s * 171, -94], [s * 274, -144], [s * 231, -182], [s * 311, -170]],
          )
          onDome(ring(trim, s * 94, 0, 0, 73, 11))
          line(trim, 11, [s * 65, 96, 170], [s * 99, 118, 136], [s * 139, 104, 113])
          if (!night) line(trim, 11, [s * 170, 0, 118], [s * 100, 0, 181], [s * 17, 0, 206])
        }
        for (const wire of wires) {
          for (let i = 1; i < wire.length; i++) {
            const [x, y] = wire[i - 1]
            const [u, v] = wire[i]
            box(trim, (x + u) / 2, (y + v) / 2, 0, Math.hypot(u - x, v - y) / 2 + 6, 11, 11,
              Math.atan2(v - y, u - x))
          }
        }
        line(trim, 10, [-37, -122, 163], [0, night ? -99 : -142, night ? 183 : 152], [37, -122, 163])
        // Only the trim changes colour. Never tint a shared stage material.
        if (!night) {
          neon = new T.MeshStandardMaterial({ vertexColors: true })
          for (const section of [pivot(first), pivot(bodyStart, 0, 0, 0, figure)]) {
            const mesh = section.children[0] as T.Mesh
            mesh.material = neon
          }
        }
        break
      }
      case 28:
        scissorBlades(head, night, joints)
        for (const s of sides) {
          for (const j of [0, 1]) ring('#80b8f7', s * (195 - 91 * j), -92 - 98 * j, -24, 57, 11)
          ball('#37343b', s * 206, 56, 38, 10)
          for (const j of [0, 1])
            tip(black, s * (143 + j * 14), 58 - 15 * j, 185, 8, 23, -s * 0.44)
        }
        break
      case 29:
        realHead(head, night)
        disc('#842acf', 0, 299, 0, 24, 43)
        for (const s of sides) box('#c30000', s * 53, 328, 0, 39, 28, 14, s * 0.12)
        box('#ad18f7', 0, 311, 0, 26, 32, 23)
        joints.propeller = pivot(head.children.length - 3, 0, 311)
        cut('#f4d1ea', 186, 9, [
          [-27, -88], [27, -88], [0, -106],
        ])
        for (const s of sides) {
          tip(white, s * 154, -131, -17, 42, 78, s * 2.44)
          tip(white, s * 119, -162, -16, 32, 65, s * 2.75)
        }
        break
      case 31:
        // Give the tips clearance as they pass the front of the neck.
        if (!night) face.position.z = 40
        semiLocks(head, night)
        for (const s of sides) {
          if (night) ball('#020106', s * 88, 0, 187, 79, 80, 40)
          else {
            eye(s, white, black, 52)
            halfEye(s < 0 ? '#00a9a7' : '#bd3481', s * 82, -5, 211, 74, 68, false)
          }
        }
        if (night) line(ink, 3, [-122, 121, 114], [-86, 109, 153], [-51, 107, 170])
        for (const j of [0, 1])
          tip(black, 159 - 11 * j, -30 - 26 * j, 179, 8, 19, 0.65 + Math.PI)
        break
      case 32:
        box('#45434a', 0, 0, 0, 143, 269, 105)
        box('#e5ac38', 0, 0, 100, 121, 247, 13)
        for (let i = 0; i < 3; i++) {
          const y = 159 - i * 159
          ring(ink, 0, y, 116, 69, 12)
          const lamp = ball([red, gold, '#58da44'][i], 0, y, 127, 62, 62, 23)
          lamp.material = lamp.material.clone()
          joints[['stop', 'slow', 'go'][i]] = pivot(head.children.length - 1, 0, y, 127)
          for (const s of sides)
            cut(night ? '#93411b' : '#ee9835', -8, 76, [
              [s * 120, y + 51],
              [s * 292, y + 51],
              [s * 238, y - 51],
              [s * 122, y - 51],
            ])
          halfEye(ink, 0, y, 157, 59, 53, i !== 2, i === 0 ? -0.24 : 0)
          if (night)
            line(ink, 6, [-31, y + 31, 163], [7, y - 12, 163], [-8, y - 14, 163], [17, y - 62, 163])
        }
        if (night) {
          for (const s of sides) box('#75511c', s * 48, 177, 186, 17, 121, 9, s * 0.99)
          line(ink, 11, [-112, 247, 114], [-58, 254, 156], [0, 194, 181], [105, 234, 146])
          box(black, 0, 260, 77, 127, 16, 44)
        }
        break
      case 33:
        if (night) {
          eye(-1, '#a81121', black, 29)
          ball('#edacb0', 90, 0, 178, 77, 77, 40)
          ball('#367a8b', 46, 0, 210, 24, 24, 11)
          joints.lens = pivot(head.children.length - 1, 46, 0, 210)
          for (let k = -1; k < 2; k++) streak(-83 + 32 * k, -58, 192, 105 + 56 * (k + 1))
          halfEye(black, 56, -140, 168, 45, 47, true, -0.29)
          line(light, 6, [20, -126, 184], [45, -108, 186], [74, -106, 184])
          for (const x of [32, 59, 77]) streak(x, -136, 176, x === 59 ? 92 : 61)
          shape(figure, black, -63, 185, 59, 69, 65, 53)
          shape(figure, '#790c1f', -63, 181, 92, 60, 57, 39)
          shape(figure, black, -63, 163, 122, 47, 45, 16)
        } else {
          ball(white, 86, 3, 176, 82, 81, 42)
          ball('#68e4fb', 86, 3, 211, 54, 55, 17)
          joints.lens = pivot(head.children.length - 1, 86, 3, 211)
        }
        break
      case 34:
        for (const s of sides) {
          const wing = cut(night ? '#118452' : '#1af2b2', -48, 59, [
            [s * 118, 152],
            [s * 191, 259],
            [s * 330, 247],
            [s * 431, 291],
            [s * 385, 191],
            [s * 409, 195],
            [s * 341, 126],
            [s * 371, 126],
            [s * 268, 62],
            [s * 133, 67],
          ])
          if (night) wing.rotation.z = -s * 0.14
          for (let j = 0; j < 3; j++)
            ball(
              night ? '#158752' : '#14ecae',
              s * (269 + j * 40),
              115 + j * 40,
              -40,
              70,
              29,
              29,
            ).rotation.z = s * 0.28
          joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - 4, s * 155, 102)
          ball('#fb4852', s * 170, 88, -13, 68)
          ball(gold, s * 112, 163, 94, 78, 34, 59).rotation.z = -s * 0.73
          ring('#bb7312', s * 116, 170, 154, 14, 4)
          eye(s, '#ffede7', black, 0)
          ball('#87ef68', s * 68, 3, 208, 21, 54, 12)
          ball(night ? rust : white, s * 68, 1, 219, 6, 13, 6)
          ball('#009377', s * 29, 97, 185, 19, 10, 6).rotation.z = -s * 0.27
        }
        break
      case 36:
      case 43:
        for (const s of sides) {
          ear(s, skin)
          if (n === 43)
            cut('#bf8b50', 24, 30, [
              [s * 89, 165],
              [s * 219, 220],
              [s * 192, 66],
            ])
          joints[s < 0 ? 'left' : 'right'] = pivot(head.children.length - (n === 43 ? 3 : 2), s * 126, 116)
          if (n === 43) {
            cut(skin, 0, 65, [
              [s * 93, -64],
              [s * 166, -22],
              [s * 210, -102],
              [s * 170, -96],
              [s * 191, -138],
              [s * 129, -157],
            ])
            for (let j = 0; j < 3; j++)
              box('#996d51', s * (101 + 13 * j), -82, 155 - j * 8, 3, 13, 4, -s * 0.49)
          }
          if (n === 36) {
            tip(skin, s * 219, -21, 0, 56, 82, -s * 1.59)
            tip(white, s * 21, -149, 171, 15, 36, Math.PI)
            ball('#ddfeff', s * 21, -112, 170, 14, 9, 7)
            if (night) ball('#a3edf6', s * 164, 156, 46, 22, 25, 18)
          }
        }
        break
      case 37:
        for (const s of sides)
          for (const j of sides) {
            box('#6e30ec', s * 203, j * 122, 0, 103, 51, 32, s * j * 0.5)
            if (j < 0) ring(white, s * 245, j * 146, 35, 26, 5)
            for (const k of sides)
              box(white, s * (182 + 14 * k), j * (110 + 8 * k), 33, 3, 48, 3, j * s * 0.5)
          }
        for (const s of sides)
          for (const j of sides) box(white, s * 245, 145, 36, 4, 42, 4, j * 0.67)
        joints.paddles = pivot(first)
        break
      case 38:
        for (const s of sides) {
          cut(skin, 0, 50, [
            [s * 117, 72],
            [s * 297, 153],
            [s * 309, -119],
            [s * 141, -40],
          ])
          for (const j of sides) box(ink, s * 246, j * 35, 37, 42, 4, 3, j * s * 0.3)
        }
        const pirateHat = new T.Group()
        head.add(pirateHat)
        pirateHat.rotation.z = 0.31
        shape(pirateHat, black, 0, 146, 0, 225, 21, 188, cylinder)
        shape(pirateHat, black, 0, 224, 0, 143, 80, 138, cylinder)
        shape(pirateHat, gold, 0, 252, 135, 36, 31, 9)
        for (const s of sides)
          shape(pirateHat, gold, 0, 194, 142, 54, 5, 5, cube).rotation.z = s * 0.35
        groupShapes(pirateHat)
        joints.hat = pirateHat
        ball(ink, -79, 5, 185, 82, 81, 34)
        line(ink, 9, [-166, 35, 162], [-16, 87, 196], [153, 135, 126])
        break
      case 39: {
        const poles = new T.Group()
        face.add(poles)
        for (const s of sides) {
          shape(poles, gold, s * 99, night ? 68 : 14, 0, 17, night ? 188 : 246, 17, cube)
          if (!night) {
            ball(white, s * 125, -187, 66, 49)
            ball(ink, s * 125, -187, 108, 22)
          }
        }
        for (const s of sides) box(red, s * 221, -310, -3, 32, 28, 20)
        if (night) {
          cut('#d04133', 0, 96, [
            [-204, -393],
            [-206, -207],
            [-69, -193],
            [-19, -240],
            [46, -199],
            [75, -259],
            [143, -206],
            [207, -280],
            [177, -402],
          ])
          ball('#a9161a', -20, -250, 42, 59, 64, 22)
          head.rotation.z = 0.9
          head.position.x = -196
          head.position.y = -21
        } else box(white, 0, -311, 0, 205, 91, 51)
        const green = night ? '#637023' : '#14ba36'
        for (const x of [-142, 34, 112]) box(green, x, -310, 57, 8, 58, 7)
        for (const y of [-365, -310, -255]) box(green, -117, y, 57, 28, 7, 7)
        for (const s of sides) box(green, -36, -310, 57, 7, 61, 7, s * 0.5)
        box(green, 112, -255, 57, 43, 7, 7)
        joints.sign = head
        break
      }
      case 40:
        for (const s of sides) tip(skin, s * 168, -115, 0, 74, 109, s * 0.91)
        if (!night)
          cut(white, 118, 84, [
            [-185, -51],
            [-102, -89],
            [0, -107],
            [102, -89],
            [185, -51],
            [153, -126],
            [92, -177],
            [0, -203],
            [-92, -177],
            [-153, -126],
          ])
        else ball(black, 0, -114, 134, 173, 74, 56)
        if (night) {
          for (const s of sides) eye(s, light, black, 24)
          line(light, 6, [-130, -94, 184], [-68, -112, 201], [70, -112, 201], [132, -91, 184])
          ball('#bc625b', 0, -145, 184, 72, 13, 8)
          cut(white, 93, 18, [
            [-138, -125],
            [-59, -201],
            [86, -285],
            [110, -399],
            [72, -332],
            [-55, -304],
          ])
        }
        break
      case 42:
        // A pentagon on each vertex of a rotated icosahedron.
        for (const s of sides)
          for (let j = 0; j < 6; j++) {
            const angle = ((2 * j + (s > 0 ? 1 : 0)) * Math.PI) / 5
            const axis =
              j === 5
                ? new T.Vector3(0, s, 0)
                : new T.Vector3(2 * Math.sin(angle), s, 2 * Math.cos(angle)).normalize()
            const center = axis.clone().multiplyScalar(196)
            const patch = shape(
              head,
              ink,
              center.x,
              center.y,
              center.z,
              1,
              1,
              1,
              new T.CylinderGeometry(67, 67, 22, 5),
            )
            patch.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis)
          }
        ball(red, 58, -139, 153, 38, 37, 21)
        joints.tongue = pivot(head.children.length - 1, 58, -115)
        break
    }

    // Solid features share one mesh, with separate joints for moving details.
    if (n === 26 && !night)
      for (const s of sides) {
        ball(ink, s * 84, 1, 174, 75, 75, 38)
        ball(white, s * 84 - 31, 27, 207, 20, 33, 8).rotation.z = 0.48
        ball(white, s * 84 + 18, -25, 209, 9)
      }
    if (n === 37)
      for (const s of sides) {
        ball('#812ffd', s * 71, 0, 191, 26, night ? 24 : 42, 12)
        if (night) box(black, s * 71, 20, 205, 29, 15, 4)
        tip('#793cff', s * 32, -107, 177, 9, 11, Math.PI)
        ball('#481abd', s * 48, 138, 143, 19, 13, 9)
      }

    // Details in the two costumes don't always line up. Build the damaged parts
    // on the head pivot so their silhouettes remain visible from either eye.
    if (night) {
      switch (n) {
        case 1:
          for (let j = 0; j < 4; j++)
            line(
              '#545264',
              5,
              [-109, -163, 71],
              [-151, -203, 87],
              [-218 + 43 * j, -292 + j * 11, 63],
            )
          break
        case 6:
          for (const s of sides) {
            const x = s * 87
            ball('#bdbdbd', x, 0, 186, 75, 76, 33)
            // Dorn looks down and out, further towards the knob on the right.
            const pupil = ring(white, s < 0 ? -108 : 118, -20, 0, 33, 4.5)
            const p = pupil.geometry.attributes.position
            for (let i = 0; i < p.count; i++) {
              const u = (p.getX(i) + pupil.position.x - x) / 75
              const v = (p.getY(i) + pupil.position.y) / 76
              p.setZ(i, p.getZ(i) + 188 + 33 * Math.sqrt(Math.max(0, 1 - u * u - v * v)))
            }
            pupil.geometry.computeVertexNormals()
            const panelPoint = (dx: number, y: number) => [
              x + dx, y, Math.sqrt(205 ** 2 - (x + dx) ** 2 - y ** 2),
            ]
            for (const j of sides) {
              const top = j > 0 ? 94 : 105
              line(
                '#492915', 3,
                panelPoint(-37, j * 60), panelPoint(-37, j * top),
                panelPoint(0, j * (top + 4)), panelPoint(37, j * top), panelPoint(37, j * 60),
              )
            }
          }
          line(
            black,
            5,
            [-56, 173, 100],
            [31, 123, 168],
            [-12, 98, 190],
            [20, 72, 202],
            [-11, 14, 211],
          )
          ball(black, 0, -125, 162, 38, 40, 23)
          break
        case 7:
          eye(-1, '#7e8b94', black, 42)
          for (const j of [-1, 1]) {
            box(ink, -119 + j * 10, -97, 144, 2, 29, 3, 0.23)
            box(ink, -119, -97 + j * 9, 146, 32, 2, 3, 0.23)
          }
          lid(-1, skin, -0.2)
          eye(1, '#8f0e1a', '#bd2235', 43)
          break
        case 9: {
          const lens = new T.SphereGeometry(1, 16, 16).rotateZ(Math.PI / 2)
          const p = lens.attributes.position
          for (let i = 0; i < p.count; i++) {
            const taper = Math.sqrt(Math.max(0, 1 - p.getX(i) ** 2))
            p.setXYZ(i, p.getX(i), p.getY(i) * taper, p.getZ(i) * taper)
          }
          lens.computeVertexNormals()
          ball('#b6b4b4', -86, -6, 171, 75, 76, 44)
          ball(black, -82, 3, 182, 69, 69, 42)
          ball(black, 86, 0, 172, 76, 76, 43)
          ring('#494951', 77, -3, 216, 9, 1.5)
          for (const a of [-2.9, -2.15, -1.83, -1.35, -0.51, -0.37, 0.6, 1.17, 2.01]) {
            const spike = tip(black, 86 + 74 * Math.cos(a), 74 * Math.sin(a), 177, 6, 17)
            spike.rotation.z = a - Math.PI / 2
          }
          for (const s of sides) {
            for (const row of [0, 1]) {
              // Each almond tapers to two corners. The lower pair points down and out.
              const x = s * (150 + row * 9)
              const y = -202 - row * 105
              const eyelet = shape(head, '#000000', x, y, 6, 72, 29, 18, lens)
              eyelet.rotation.z = s * (row ? -0.47 : 0.54)
              ring(white, x, y, 25, 12, 2.5)
              streak(s * (214 + row * 58), -410, 4, row ? 23 : 38, skin)
            }
          }
          break
        }
        case 12:
          eye(-1, '#bd8a83', black, 0)
          eye(1, '#958987', black, 14)
          ball(black, 28, -132, 164, 103, 53, 23).rotation.z = -0.19
          teeth(20, -124, 190, 0, 1.28)
          teeth(20, -150, 185, 1.6, 1.05)
          ball(black, 95, 0, 216, 15, 34, 7).rotation.z = -0.19
          break
        case 13:
          // One half-lidded red eye, one open socket under a broken antler.
          halfEye('#ff766b', -83, -5, 181, 72, 71, false, 0.16)
          halfEye(black, -83, -5, 195, 51, 50, false, 0.16)
          ball(black, 87, 0, 163, 76, 77, 42)
          cut('#473b2b', 209, 24, [
            [-25, 211],
            [-14, 210],
            [35, 109],
            [98, 46],
            [142, -36],
            [114, -70],
            [66, -72],
            [59, -47],
            [64, 6],
            [26, 77],
          ])
          cut('#243632', 216, 9, [
            [58, 1],
            [24, -1],
            [4, -19],
            [56, -14],
          ])
          for (const x of [39, 58, 99, 119]) tip(rust, x, -66, 179, 8, x === 99 ? 34 : 14, Math.PI)
          halfEye(black, -5, -159, 142, 62, 34, true)
          tip(rust, -41, -166, 147, 10, 16, Math.PI)
          break

        case 15:
          for (const s of sides) {
            const x = s * 86
            halfEye('#ff6165', x, 9, 184, 74, 82, false, -s * 0.13)
            halfEye(black, x, 8, 197, 54, 49, false, -s * 0.13)
            halfEye('#d93d44', x, 8, 201, 49, 44, false, -s * 0.13)
            halfEye(skin, x, 9, 190, 74, 67, true, -s * 0.13)
            ball(skin, x - s * 32, 21, 209, 16, s > 0 ? 38 : 23, 10)
            ball(skin, s * 118, -155, 39, 13, 32, 21)
            ball(skin, s * 92, -170, 51, 9, 27, 18)
            for (let j = 0; j < 2; j++) ball('#811d25', x + j * 20, -75, 183, 4, 13 + j * 4, 5)
            shape(figure, '#fff3bc', s * 42, 103 + s * 43, 54, 12, 18, 7)
          }
          ball(black, 0, -145, 147, 49, 22, 18)
          ball(skin, 12, -169, 155, 22, 40, 16)
          ball(black, 12, -155, 168, 12, 22, 8)
          joints.drop = pivot(head.children.length - 2, 12, -145)
          ball(skin, -29, -129, 166, 8, 9, 7)
          for (let j = 0; j < 3; j++)
            ball('#dc465b', -102 + j * 32, 147 + j * 11, 100, 36, 23, 32).rotation.z = 0.35
          break

        case 28:
          for (const s of sides) {
            eye(s, '#919398', black, 53)
            line(black, 5, [s * 150, 38, 174], [s * 132, 56, 191], [s * 107, 63, 194])
          }
          const cheek = new T.SphereGeometry(206, 16, 10, 1.73, 1.68, 2.26, 0.74)
          const edge = cheek.attributes.position
          for (let i = 0; i < edge.count; i++) {
            const t = cheek.attributes.uv.getX(i)
            const angle = (0.08 * Math.cos(t * 11) + 0.05) * cheek.attributes.uv.getY(i)
            const v = new T.Vector3().fromBufferAttribute(edge, i)
            v.applyAxisAngle(new T.Vector3(1, 0, 0), angle)
            edge.setXYZ(i, v.x, v.y, v.z)
          }
          cheek.rotateZ(-0.08)
          shape(head, '#b60414', 0, 0, 0, 1, 1, 1, cheek)
          scissorCut(figure)
          break
        case 29:
          for (const s of sides) {
            ball('#b8baba', s * 93, 0, 189, 83, 83, 39)
            ball('#030206', s * 93, 0, 209, 65, 65, 28)
          }
          break
        case 36:
          for (const s of sides) {
            eye(s, black, black, 0)
            ring('#acaeab', s * 82, 0, 201, 69, 8)
          }
          ring(red, -81, 0, 210, 44, 5)
          break
        case 38:
          eye(1, light, ink, 0)
          ball('#cb827b', 0, -83, 148, 199, 115, 63)
          for (const s of sides) box(black, 0, -80, 211, 162, 5, 5, 0.36 * s)
          break
        case 42:
        case 43:
          for (const s of sides) {
            eye(s, n === 42 ? light : '#aea0a0', black, n === 42 ? 27 : 48)
            lid(
              s,
              n === 42 ? '#a6a0a1' : s === 1 ? '#891d33' : skin,
              n === 42 ? s * 0.49 : -s * 0.14,
            )
            streak(s * 111, -70, 184, 79)
          }
          if (n === 42) {
            ball('#961728', 0, 145, 135, 53, 55, 24)
            halfEye(black, 18, -141, 155, 62, 41, true, -0.17)
            base.scale.y = 0.7
            shape(figure, rust, 38, 213, 44, 26, 39, 11)
            streak(0, 152, 170, 143)
          } else {
            box(rust, 123, 183, 69, 53, 21, 12, -0.54)
            ball('#872831', 70, 21, 98, 118, 156, 77)
            for (const s of sides) {
              tip('#6b3433', s * 160, 198, 58, 18, 47, -s * 0.57)
              ball(rust, s * 127, -83, 137, 32, 14, 23)
            }
            line(
              '#e9b685',
              3,
              [20, 193, 74],
              [-2, 164, 134],
              [17, 130, 163],
              [-13, 109, 183],
              [12, 72, 197],
            )
            for (const s of sides) streak(s * 32, -199, 78, 135)
          }
          break
        case 44:
          for (const s of sides) eye(s, black, black, 0)
          line(black, 18, [-112, -72, 163], [0, -147, 148], [112, -72, 163])
          break
      }
    } else {
      if ([3, 6, 7, 13, 15, 19, 21, 22, 28, 33, 41, 43].includes(n))
        for (const s of sides)
          line(dim(skin), 5, [s * 32, 96, 164], [s * 78, 112, 155], [s * 126, 88, 138])
      if (n === 22 || n === 28)
        for (const s of sides)
          line(ink, 4, [s * 138, 35, 183], [s * 157, 53, 162], [s * 169, 67, 143])
    }
    groupShapes(head)
    if (night && ![5, 20, 23, 26, 27, 31, 33, 45].includes(n)) {
      for (const mesh of head.children)
        if (mesh instanceof T.Mesh) shade(mesh, n === 39 ? 165 : 225)
    }
    // The vertex-colour material also matters when the body is a single mesh.
    const gradientBody = n === 33 || (n === 23 && night)
    if (gradientBody || (night && base.visible && ![20, 26, 27, 31].includes(n))) {
      const shaded = mergedShapes([base], 'local')
      if (!gradientBody) shade(shaded, n === 5 ? 298 : 335)
      figure.remove(base)
      figure.add(shaded)
    }
    if (base.visible) groupShapes(figure)
    const expression = new T.Group()
    expression.scale.setScalar(1000)
    if (n === 23 && !night) expression.scale.set(1070, 1030, 1040)
    if (n === 29 && !night) expression.scale.set(1100, 1100, 1110)
    head.add(expression)
    const pair = custom ? null : eyes(expression, 3, n === 33 ? '#0085ff' : skin)
    const smile =
      !panel &&
      ![8, 10, 16, 27, 40].includes(n) &&
      !(night && [3, 6, 9, 12, 13, 14, 15, 19, 20, 21, 22, 23, 26, 30, 33, 38, 39, 44].includes(n))
    const frown = (night && n !== 28) || [9, 22].includes(n)
    const neutral = !night && [6, 13, 15, 19, 21, 26, 38].includes(n)
    const lip = n === 37 ? '#812ffd' : n === 20 ? '#beb5ca' : ink
    function mouthShape() {
      if (!smile) return null
      if (n === 33) return line(ink, 4, [-99, -117, 136], [-72, -132, 139], [-39, -130, 154], [-21, -117, 166])
      if (n === 23 || n === 28) return line(ink, 3.5, [-43, -118, 164], [0, -132, 158], [43, -118, 164])
      if (n === 29)
        return night
          ? line(ink, 3, [6, -148, 148], [15, -126, 167], [30, -142, 148])
          : line(ink, 3, [-36, -131, 158], [-16, -136, 158], [0, -125, 166], [20, -136, 158], [38, -125, 161])
      if (n === 31)
        return line(ink, 3, [43, -129, 157], [84, night ? -124 : -134, night ? 145 : 134], [124, night ? -143 : -116, night ? 87 : 120])
      return line(
        lip, 5,
        [-44, frown ? -120 : -104, frown ? 161 : 173],
        [0, neutral ? -104 : frown ? -105 : -124, frown ? 179 : 174],
        [44, frown ? -120 : -104, frown ? 161 : 173],
      )
    }
    const mouth = mouthShape()
    let sideways: T.Mesh | undefined
    if (n === 33 && !night) {
      // Follow the same curved surface as the blue gradient.
      sideways = cut(ink, 0, 9, [[-83, -88], [-83, -154], [-6, -125]])
      const p = sideways.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const z = 204 * Math.sqrt(1 - (p.getX(i) / 210) ** 2 - (p.getY(i) / 199) ** 2)
        p.setZ(i, p.getZ(i) + z)
      }
      sideways.geometry.computeVertexNormals()
    }
    const vowel = smile ? ball(lip, 0, -112, 170, 38, 11, 13) : null
    if (vowel && n === 31) {
      vowel.position.set(84, -125, 144)
      vowel.rotation.y = 0.49
      vowel.scale.x = 31
    }
    if (vowel && n === 29) vowel.position.set(0, -132, 161)
    if (vowel && n === 33) vowel.position.set(-60, -118, 158)
    // Semi Hemi has a smile on each half. Only the one currently at
    // the bottom opens, so both sides can share the same singing mesh.
    const upperLip = n === 31 && !night && mouth ? mouth.clone() : null
    const singer = upperLip ? new T.Group() : null
    if (upperLip && singer && vowel) {
      upperLip.rotation.z = Math.PI
      upperLip.name = 'cyan-smile'
      mouth!.name = 'pink-smile'
      singer.name = 'singing-mouth'
      vowel.position.set(82, -130, 139)
      vowel.rotation.set(0.75, 0.41, 0)
      singer.add(vowel)
      head.add(upperLip, singer)
    }
    const perform = deluxeMotion(n, night, side, face, joints, reels, neon)
    actors.push((time, energy, xr, walker) => {
      const pose = perform(time, energy, xr, walker)
      pair?.pose(pose.lid, pose.squint, night)
      if (upperLip && singer && mouth) {
        const inverted = Math.cos(face.rotation.z) < 0
        singer.rotation.z = inverted ? Math.PI : 0
        upperLip.visible = !inverted || pose.open <= 0.05
        mouth.visible = inverted || pose.open <= 0.05
      } else if (mouth) mouth.visible = !pose.sideways && pose.open <= 0.05
      if (sideways) sideways.visible = pose.sideways
      if (vowel) {
        vowel.visible = pose.open > 0.05
        vowel.scale.x = (singer ? 22 : n === 31 ? 31 : 38) * pose.width
        vowel.scale.y = singer ? 12 + 17 * pose.open : 7 + 32 * pose.open
      }
    })
  }
  if (number === 16) {
    build(number, -1)
    build(number, 1)
  } else build(number)
  return {
    root,
    animate(time: number, energy: number, xr = false, walker?: Walker) {
      for (const perform of actors) perform(time, energy, xr, walker)
    },
  }
}
