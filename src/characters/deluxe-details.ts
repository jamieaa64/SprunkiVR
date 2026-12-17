import * as T from 'three'
import { shape } from '../shape'

// Static parts are merged into one mesh. Restore the winding on mirrored
// pieces before the transform is baked into the vertices.
function reverseFaces(geometry: T.BufferGeometry) {
  if (!geometry.index)
    geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i))
  const index = geometry.getIndex()!
  for (let i = 0; i < index.count; i += 3) {
    const first = index.getX(i)
    index.setX(i, index.getX(i + 1))
    index.setX(i + 1, first)
  }
}

// The back faces of a larger shell outline the silhouette from either eye.
function outline(parent: T.Group, geometry: T.BufferGeometry) {
  reverseFaces(geometry)
  shape(parent, '#85848b', 0, 0, 0, 1, 1, 1, geometry)
}

export function neonTrim(head: T.Group, body: T.Group) {
  outline(head, new T.SphereGeometry(222, 40, 26))
  outline(
    body,
    new T.LatheGeometry([new T.Vector2(94, 0), new T.Vector2(95, 6), new T.Vector2(58, 363)], 36),
  )
  for (const side of [-1, 1]) {
    const stripe = new T.LatheGeometry(
      [new T.Vector2(87, 0), new T.Vector2(58, 300)],
      8,
      side * 0.66 - 0.12,
      0.24,
    )
    shape(body, '#85848b', 0, 0, 0, 1, 1, 1, stripe)
  }
}

function relief(
  head: T.Group,
  color: string,
  profile: T.Shape,
  z: number,
  depth: number,
  side = 1,
) {
  const geo = new T.ExtrudeGeometry(profile, {
    depth,
    bevelSize: 2,
    bevelThickness: 2,
    bevelSegments: 2,
    curveSegments: 12,
  })
  if (side < 0) reverseFaces(geo)
  return shape(head, color, 0, 0, z, side, 1, 1, geo)
}

// Each row gives the height and angle of the cut around the stem. The torn
// edge hugs the taper all the way to the left silhouette.
export function scissorCut(body: T.Group) {
  const edge = [
    [88, -0.91],
    [95, -0.37],
    [115, -0.32],
    [132, -0.23],
    [140, 0.05],
    [146, -0.22],
    [157, -0.43],
    [173, -0.51],
    [192, -0.48],
    [205, -0.32],
    [210, -0.38],
    [219, -0.69],
    [234, -0.97],
    [272, -1.33],
  ]
  const band = new T.LatheGeometry(
    edge.map(([y]) => new T.Vector2((85 - ((y - 6) * 32) / 294) * 0.76 + 1, y)),
    16,
  )
  const p = band.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [, end] = edge[i % edge.length]
    const angle = T.MathUtils.lerp(-1.92, end, band.attributes.uv.getX(i))
    const r = Math.hypot(p.getX(i), p.getZ(i))
    p.setXYZ(i, r * Math.sin(angle), p.getY(i), r * Math.cos(angle))
  }
  band.computeVertexNormals()
  shape(body, '#ae0613', 0, 0, 0, 1, 1, 1, band)
}

export function scissorBlades(head: T.Group, night: boolean, joints: Record<string, T.Object3D>) {
  const silver = '#f0f0ed'
  const blade = new T.Shape()
  blade.moveTo(174, 67)
  blade.bezierCurveTo(157, 213, 192, 291, 280, 298)
  blade.lineTo(221, 63)
  blade.closePath()
  const lower = new T.Shape()
  lower.moveTo(192, 80)
  lower.lineTo(458, 41)
  lower.bezierCurveTo(408, -65, 289, -22, 194, 30)
  lower.closePath()
  for (const s of [-1, 1]) {
    const hinge = new T.Group()
    hinge.position.set(206 * s, 56, 0)
    joints[s < 0 ? 'left' : 'right'] = hinge
    head.add(hinge)
    // Bake the mirror here so the moving blade and frozen crowd version
    // share the same winding, even after the statue meshes are merged.
    const moving = relief(hinge, silver, blade, -15, 30, s)
    moving.geometry.scale(s, 1, 1)
    moving.scale.x = 1
    moving.position.sub(hinge.position)
    relief(head, silver, lower, 12, 17, s)
    if (night) {
      const point = new T.Shape()
      point.moveTo(392, 51)
      point.lineTo(458, 41)
      point.bezierCurveTo(440, 1, 408, -13, 378, -16)
      point.quadraticCurveTo(401, 10, 392, 51)
      relief(head, '#be0012', point, 30, 4, s)
    }
  }
  const tuft = new T.Shape()
  tuft.moveTo(-30, 145)
  tuft.bezierCurveTo(-93, 204, -11, 264, 65, 179)
  tuft.quadraticCurveTo(46, 187, 30, 157)
  tuft.lineTo(13, 174)
  tuft.quadraticCurveTo(1, 161, 2, 145)
  tuft.lineTo(-18, 174)
  tuft.quadraticCurveTo(-32, 165, -30, 145)
  relief(head, '#cdcecf', tuft, 55, 86)
}

// Nested ear surfaces use the same outline, with the pink inset slightly
// nearer the viewer. Both swing down in the night costume.
export function realHead(head: T.Group, night: boolean) {
  const ear = new T.Shape()
  if (night) {
    ear.moveTo(122, 91)
    ear.bezierCurveTo(184, 115, 253, 87, 341, -70)
    ear.bezierCurveTo(385, -157, 177, -162, 85, -131)
  } else {
    ear.moveTo(134, 193)
    ear.bezierCurveTo(250, 237, 334, 218, 316, 149)
    ear.bezierCurveTo(304, 80, 238, -15, 179, -22)
  }
  ear.closePath()
  for (const s of [-1, 1]) {
    for (const inset of [false, true]) {
      const loop = relief(
        head,
        inset ? '#ffe4fa' : '#58585c',
        ear,
        inset ? -25 : -76,
        inset ? 12 : 53,
      )
      const scale = inset ? 0.68 : 1
      const x = night ? 213 : 207
      const y = night ? -34 : 93
      loop.geometry.translate(-x, -y, 0)
      loop.position.set(s * x, y, inset ? -25 : -76)
      loop.scale.set(s * scale, scale, 1)
      if (s < 0) reverseFaces(loop.geometry)
    }
  }

  // A white centre panel runs down to the chin between two grey cheeks.
  for (const [start, end, color] of [
    [-Math.PI, -0.5, '#606064'],
    [-0.5, 0.5, '#fffefe'],
    [0.5, Math.PI, '#606064'],
  ] as const) {
    const panel = new T.SphereGeometry(204, 24, 22, Math.PI / 2 + start, end - start)
    shape(head, color, 0, 0, 0, 1, 1, 1, panel)
  }

  const brim = new T.SphereGeometry(210, 32, 7, 0.42, 2.39, 1.06, 0.47)
  brim.rotateZ(0.07)
  shape(head, '#00ce50', -6, 3, 0, 1, 1, 1, brim)
  for (const [start, end, color] of [
    [0, 1.13, '#ffda00'],
    [1.13, 2.07, '#ff8042'],
    [2.07, Math.PI, '#0097ff'],
    [Math.PI, 4.26, '#ffda00'],
    [4.26, 5.21, '#ff8042'],
    [5.21, Math.PI * 2, '#0097ff'],
  ] as const) {
    const panel = new T.SphereGeometry(1, 12, 12, start, end - start, 0, Math.PI / 2)
    shape(head, color, 0, 93, 0, 189, 187, 208, panel)
  }
}

export function semiLocks(head: T.Group, night: boolean) {
  // The centre lock arches away from the cheek before curling back in.
  const upper = new T.Shape()
  upper.moveTo(88, 134)
  upper.bezierCurveTo(186, 211, 255, 208, 319, 133)
  upper.bezierCurveTo(241, 175, 178, 163, 134, 101)
  upper.closePath()
  const middle = new T.Shape()
  middle.moveTo(155, 85)
  middle.bezierCurveTo(235, 177, 359, 96, 296, -86)
  middle.bezierCurveTo(272, 12, 216, 37, 162, 5)
  middle.closePath()
  const lower = new T.Shape()
  lower.moveTo(153, 16)
  if (night) {
    lower.bezierCurveTo(219, -5, 269, -71, 235, -191)
    lower.bezierCurveTo(230, -104, 194, -48, 143, -36)
  } else {
    lower.bezierCurveTo(222, -3, 258, -54, 228, -185)
    lower.bezierCurveTo(218, -108, 187, -55, 146, -38)
  }
  lower.closePath()
  for (const s of [-1, 1]) {
    for (const lock of [upper, middle, lower]) {
      // The spinning daytime locks sweep in front of the tapered neck.
      const mesh = relief(head, '#704ebb', lock, night ? -64 : 30, 62)
      if (night && s < 0) {
        mesh.rotation.z = Math.PI
        mesh.position.y = 42
        if (lock === lower) {
          mesh.rotation.z -= 0.23
          mesh.position.set(-16, 1, -64)
        }
      } else if (s < 0) {
        mesh.scale.x = -1
        reverseFaces(mesh.geometry)
      }
    }
  }
}

// Paint in the costume's vertical direction before merging the mesh.
// Interpolate in sRGB so the middle of Blue's face stays deep blue.
export function costumeGradient(
  geo: T.BufferGeometry,
  lo: number,
  hi: number,
  bottom: string,
  top: string,
) {
  const a = new T.Color(bottom).convertLinearToSRGB()
  const b = new T.Color(top).convertLinearToSRGB()
  const c = new T.Color()
  const p = geo.attributes.position
  const rgb = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const t = T.MathUtils.clamp((p.getY(i) - lo) / (hi - lo), 0, 1)
    c.lerpColors(a, b, t)
      .convertSRGBToLinear()
      .toArray(rgb, i * 3)
  }
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
  return geo
}

// Keep the same pinwheel on both sides of Nom. Cut each stripe at the
// scalloped edge, then join the front and back along the exposed interior.
export function bittenStripe(geo: T.BufferGeometry, cream: boolean) {
  const { position } = geo.attributes
  const index = geo.getIndex()!
  const vertices: number[] = []
  const normals: number[] = []
  const colors: number[] = []
  const faces: number[] = []
  const rim = new T.Color('#460c0c')
  const low = new T.Color(cream ? '#976f4b' : '#911916')
  const high = new T.Color(cream ? '#583919' : '#450d0d')
  const paint = new T.Color()
  // Signed distances keep the inside of each bite round at the join.
  const distance = (x: number, y: number) =>
    Math.min(
      Math.hypot(x + 216, y - 35) - 82,
      Math.hypot(x + 89, y - 66) - 82,
      Math.hypot(x + 16, y - 155) - 82,
      Math.max(x + 86, 60 - y),
    )
  const point = (i: number) => new T.Vector3().fromBufferAttribute(position, i)
  const add = (v: T.Vector3, n: T.Vector3, color: T.Color) => {
    normals.push(n.x, n.y, n.z)
    colors.push(color.r, color.g, color.b)
    vertices.push(v.x, v.y, v.z)
    return vertices.length / 3 - 1
  }
  const skin = (v: T.Vector3) => {
    const n = v
      .clone()
      .divide(new T.Vector3(210 ** 2, 199 ** 2, 204 ** 2))
      .normalize()
    paint.lerpColors(low, high, (v.y + 199) / 398)
    if (!cream && v.z > 0) {
      const socket = Math.hypot(v.x + 88, v.y)
      paint.multiplyScalar(0.2 + 0.8 * T.MathUtils.smoothstep(socket, 28, 83))
    }
    const front = add(v, n, paint)
    add(new T.Vector3(v.x, v.y, -v.z), new T.Vector3(n.x, n.y, -n.z), paint)
    return front
  }
  const points = Array.from({ length: position.count }, (_, i) => point(i))
  const d = points.map((v) => distance(v.x, v.y))
  const ids = points.map((v, i) => (d[i] >= 0 ? skin(v) : -1))
  for (let i = 0; i < index.count; i += 3) {
    const polygon: number[] = []
    const edge: T.Vector3[] = []
    for (let j = 0; j < 3; j++) {
      const a = index.getX(i + j),
        b = index.getX(i + ((j + 1) % 3))
      if (ids[a] >= 0) polygon.push(ids[a])
      if ((ids[a] === -1) === (ids[b] === -1)) continue
      const hit = points[a].clone().lerp(points[b], d[a] / (d[a] - d[b]))
      polygon.push(skin(hit))
      edge[ids[a] < 0 ? 0 : 1] = hit
    }
    // Mirror the exact same triangles so the cut meets both sides cleanly.
    for (let j = 2; j < polygon.length; j++) {
      faces.push(polygon[0], polygon[j - 1], polygon[j])
      faces.push(polygon[0] + 1, polygon[j] + 1, polygon[j - 1] + 1)
    }
    if (edge.length === 2) {
      const [a, b] = edge
      const n = new T.Vector3(a.y - b.y, b.x - a.x, 0).normalize()
      const back = (v: T.Vector3) => new T.Vector3(v.x, v.y, -v.z)
      const k = add(a, n, rim)
      add(b, n, rim)
      add(back(b), n, rim)
      add(back(a), n, rim)
      faces.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  }
  const result = new T.BufferGeometry()
  result.setIndex(faces)
  result.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  result.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  result.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return result
}

// The two smaller bites in the stem stop below the remaining eye.
export function nomStem() {
  const rows = Array.from({ length: 49 }, (_, i) => {
    const y = i * 7.5
    return new T.Vector2(85 - 0.104 * y, y)
  })
  rows.unshift(new T.Vector2(0, 0))
  rows.push(new T.Vector2(0, 360))
  const geo = new T.LatheGeometry(rows, 32)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    for (const [cx, cy] of [
      [84, 180],
      [80, 247],
    ]) {
      const d = 68 ** 2 - (y - cy) ** 2
      if (d > 0) p.setX(i, Math.min(p.getX(i), cx - Math.sqrt(d)))
    }
  }
  geo.computeVertexNormals()
  return geo
}
