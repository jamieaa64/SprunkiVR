import * as T from 'three'
import { box, vec } from './common'

// Cross sections run from the leading end towards the tail. The offset
// sweeps the upper edge back from the sill for a raked windscreen.
type Section = [z: number, halfWidth: number, bottom: number, top: number, bevel?: number, offset?: number]
export type Body = {
  shell: T.Group
  paint: T.Group
  glass: T.Group
  lights: T.Group
  lead: boolean
  last: boolean
}
export const ink = '#17273c', steel = '#526983', gold = '#ffb933', snow = '#f7fbf8'
export const pane = '#163b5a', ice = '#8cefff', lamp = '#fff9b0'
export const sides = [-1, 1]

// Join matching rings into an outward-facing surface. Exterior
// glass uses the same profiles, so the inside view stays unobstructed.
function sweep(g: T.Group, colour: string, rings: number[][][], caps: 'both' | 'front' | 'open') {
  const n = rings[0].length
  const vertices = rings.flat(2)
  const faces: number[] = []
  const end = n * (rings.length - 1)
  for (let j = 1; j < n - 1; j++) {
    if (caps !== 'open') faces.push(0, j + 1, j)
    if (caps === 'both') faces.push(end, end + j, end + j + 1)
  }
  for (let i = 0; i < end; i++) {
    const j = i % n === n - 1 ? i + 1 - n : i + 1
    faces.push(i, j, j + n, i, j + n, i + n)
  }
  const indexed = new T.BufferGeometry()
  indexed.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  indexed.setIndex(faces)
  const geo = indexed.toNonIndexed()
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ color: colour }))
  g.add(mesh)
  return mesh
}

export function hull(g: T.Group, colour: string, ...sections: Section[]) {
  return profile(g, colour, 'both', ...sections)
}

export function glazing(g: T.Group, colour: string, ...sections: Section[]) {
  return profile(g, colour, 'open', ...sections)
}

export function windscreen(g: T.Group, colour: string, ...sections: Section[]) {
  return profile(g, colour, 'front', ...sections)
}

function profile(g: T.Group, colour: string, caps: 'both' | 'front' | 'open', ...sections: Section[]) {
  return sweep(g, colour, sections.map(([z, w, y, h, edge = 0.06, rake = 0]) => {
    const e = Math.min(edge, (h - y) * 0.48, w * 0.8)
    const dz = rake * e / (h - y)
    return [
      [-w + e, y, z], [w - e, y, z], [w, y + e, z + dz], [w, h - e, z + rake - dz],
      [w - e, h, z + rake], [-w + e, h, z + rake], [-w, h - e, z + rake - dz], [-w, y + e, z + dz],
    ]
  }), caps)
}

export function vault(g: T.Group, colour: string, from: number, to: number, w: number, base: number, rise: number, open = false) {
  return sweep(g, colour, [from, to].map(z => Array.from({ length: 13 }, (_, i) => {
    const a = i * Math.PI / 12
    return [w * Math.cos(a), base + rise * Math.sin(a), z]
  })), open ? 'open' : 'both')
}

// A single outward-facing pane keeps the route bright from inside.
export function windowPane(g: T.Group, colour: string, x: number, y: number, z: number, width: number, height: number) {
  const mesh = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshLambertMaterial({ color: colour }))
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}

export function beam(g: T.Group, colour: string, a: number[], b: number[], width: number, depth = width) {
  const d = vec(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const strut = box(g, colour, a[0] + d.x / 2, a[1] + d.y / 2, a[2] + d.z / 2, width, d.length(), depth)
  strut.quaternion.setFromUnitVectors(vec(0, 1, 0), d.normalize())
  return strut
}

// The aperture stays aligned with the station. Individual shells supply
// their own window bays, pillars and roof profiles on either side.
export function sill(b: Body, colour: string, low: number, high: number, width = 1, from = -4, to = 4) {
  for (const side of sides) {
    for (const [start, end] of [[from, -0.66], [0.66, to]]) {
      box(b.shell, colour, side * (width - 0.053), (low + high) / 2, (start + end) / 2, 0.106, high - low, end - start)
    }
  }
}
export function stripe(g: T.Group, colour: string, width: number, y: number, h: number, from = -4, to = 4) {
  for (const side of sides) for (const [a, b] of [[from, -0.66], [0.66, to]])
    box(g, colour, side * width, y, (a + b) / 2, 0.034, h, b - a - 0.012)
}

export function lampPair(b: Body, x: number, y: number, z: number, width: number, height: number, tilt = 0) {
  for (const s of sides) {
    box(b.shell, ink, x * s, y, z, width + 0.074, height + 0.067, 0.067).rotation.z = s * tilt
    box(b.lights, lamp, x * s, y, z - 0.039, width, height, 0.023).rotation.z = s * tilt
  }
}
