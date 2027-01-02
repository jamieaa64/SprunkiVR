import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createHero, type Hero } from '../characters'
import type { Star } from '../characters/actions'
import type { resources } from '../characters/resources'
import type { Band } from '../music'
import type { profiles } from '../social/saves.mjs'
import type { Link, Message } from '../social/link'
import { finish } from './idle-work'
import { shadow } from '../meadow'

export type Mode = 'vanilla' | 'dino' | 'blaster' | 'hop' | 'city' | 'rail' | 'chess' | 'bakery' | 'simon' | 'studio'
export type Player = Hero | Star
export type { Hero }
export type Button = [id: string, title: string, selected?: boolean]
export type Input = { x: number; z: number; jump: boolean; fire: boolean }
export type RoundResult = { won: boolean; summary: string; symbols?: string }
// Limit large corrections to the local model between renders. Confirmed
// physics never reads this pose. Discard it on a pause, respawn or warp.
export function movementLead() {
  const shown = new T.Vector3()
  let last = 0
  return (lead: T.Vector3, origin: T.Vector3, target?: T.Vector3, speed = 7) => {
    if (!target) {
      last = 0
      return lead.setScalar(0)
    }
    const now = performance.now()
    const dt = (now - last) / 1000
    const delta = lead.subVectors(target, shown)
    if (last && dt < 0.2 && delta.lengthSq() < 9) {
      const dy = T.MathUtils.clamp(delta.y, -18 * dt, 14 * dt)
      delta.setY(0).clampLength(0, speed * dt).setY(dy)
      shown.add(delta)
    } else shown.copy(target)
    last = now
    return lead.subVectors(shown, origin)
  }
}

export interface Game {
  world: T.Group
  predict?(seat: number, inputs: Pick<Input, 'x' | 'z' | 'jump'>[]): void
  // Finish the session and include any detached scenes in graphics cleanup.
  close?(): T.Object3D[]
  renderInset?(renderer: T.WebGLRenderer, scene: T.Scene): void
  sky: string
  sightDistance?: number
  title: string
  help: string
  readonly cityInput?: {
    target: (ray: T.Ray) => T.Object3D | T.Box3 | undefined
    viewer: (pose: T.Matrix4 | undefined) => void
    turn: (angle: number, pitch?: number) => void
    touchHold: (ray: T.Ray) => 'train' | 'building' | 'grab' | undefined
  }
  readonly railInput?: {
    target: (ray: T.Ray) => T.Object3D | undefined
    walking: boolean
    flying: boolean
    readonly menu: boolean
    look: (dx: number, dy: number) => void
    swipe: (dx: number, dy: number) => void
    focus: (camera?: T.PerspectiveCamera) => void
    key: (code: string, down: boolean) => void
    headset: (viewer: T.Matrix4, turn: number, roomViewer: T.Matrix4) => void
    cancel: () => void
    drag: boolean
  }
  readonly chessInput?: { cancel: () => void; key: (code: string) => void }
  readonly bakeryOpen?: boolean
  readonly station?: { leave: () => void; distance: (ray: T.Ray) => number | undefined }
  panel?: {
    point: (id: XRInputSource, ray: T.Ray, down: boolean) => void
    fingers: (id: XRInputSource, index: T.Vector3, thumb: T.Vector3) => void
    release: (id?: XRInputSource) => void
    distance: (ray: T.Ray) => number | undefined
    stop: () => void
  }
  controls: () => Button[]
  status: () => string
  hud?: (bar: HTMLElement) => string
  result?: () => RoundResult | undefined
  ledger?: () => string[]
  xpProgress?: () => number
  action: (key: string, seat?: number) => void
  point?: (ray: T.Ray, down: boolean, seat?: number) => void
  pan?: (dx: number, dy: number, x: number, y: number) => void
  release?: (seat?: number) => void
  pack?: () => number[]
  apply?: (frame: number[]) => void
  receive?: (m: Message) => void
  teamRank?: (xp: number) => void
  best?: () => number
  recast?: (pack: Parts['pack']) => void
  music?: (stop?: boolean) => void
  update: (dt: number, input: Input, guest?: Input) => void
  // The same virtual camera defines the desktop view and the XR table placement.
  camera: (
    aspect: number,
    xr: boolean,
    dt?: number,
  ) => { eye: T.Vector3; look: T.Vector3; fov: number; ride?: boolean; train?: boolean }
}
export const playSettings: Button[] = [
  ['output', 'Audio output'], ['vr', 'VR'], ['games', 'Back to games'],
]

export type Parts = {
  openSetting: (id: string) => void
  xr?: T.WebXRManager
  book: ReturnType<typeof profiles>
  room: Link
  pack: ReturnType<typeof resources>
  band: Band
  sound: (a: number, b?: number, seconds?: number) => void
}
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const clamp = T.MathUtils.clamp

// Grab the scenery. Measure the angle between the old and new screen rays,
// so dragging back retraces the turn at every aspect ratio and field of view.
export function dragLook(dx: number, dy: number, x: number, y: number, aspect: number, fov: number) {
  const height = 2 * Math.tan(T.MathUtils.degToRad(fov / 2))
  const width = height * aspect
  x -= 0.5
  y -= 0.5
  return {
    yaw: Math.atan(x * width) - Math.atan((x + dx) * width),
    pitch: Math.atan((y + dy) * height) - Math.atan(y * height),
  }
}

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
const boxGeo = new T.BoxGeometry()
const ballGeo = new T.IcosahedronGeometry(1, 1)
const diskGeo = new T.CylinderGeometry(1, 1, 1, 24)
const coneGeo = new T.ConeGeometry(1, 1, 8)
const materials = new Map<string, T.MeshStandardMaterial>()
function primitive(geo: T.BufferGeometry) {
  return (
    parent: T.Object3D,
    tint: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) => {
    if (!materials.has(tint))
      materials.set(tint, new T.MeshStandardMaterial({ color: tint, roughness: 0.82 }))
    const mesh = new T.Mesh(geo, materials.get(tint)!)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }
}
export const box = primitive(boxGeo),
  ball = primitive(ballGeo),
  disk = primitive(diskGeo),
  smallDisk = primitive(new T.CylinderGeometry(1, 1, 1, 12)),
  cone = primitive(coneGeo)
const flat = new T.MeshLambertMaterial({ vertexColors: true })
// Collapse static scenery, and share tile geometries between all identical plots.
export function bake(g: T.Group) {
  return finish(bakeSteps(g))
}

export function* bakeSteps(g: T.Group) {
  const pieces: T.BufferGeometry[] = []
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert()
  const meshes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = []
  g.traverse(m => { if (m instanceof T.Mesh) meshes.push(m) })
  for (const m of meshes) {
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    geo.deleteAttribute('uv')
    if (!geo.attributes.color) {
      const colors = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) m.material.color.toArray(colors, i)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    }
    pieces.push(geo)
    if (pieces.length % 64 === 0) yield
  }
  if (pieces.length) {
    g.clear()
    g.add(new T.Mesh(mergeGeometries(pieces), flat))
  }
  return g
}
export function pine(g: T.Group, x: number, y: number, z: number, size = 1) {
  box(g, '#8f553d', x, y + 0.26 * size, z, 0.13 * size, 0.5 * size, 0.13 * size)
  cone(g, '#138878', x, y + 0.63 * size, z, 0.44 * size, 0.85 * size)
  cone(g, '#44c884', x, y + 0.96 * size, z, 0.34 * size, 0.8 * size)
}
export function skies(world: T.Group) {
  const g = group(world)
  for (let i = 0; i < 24; i++) {
    const x = Math.sin(i * 2.4),
      z = Math.cos(i * 2.4)
    ball(g, i % 2 ? '#69d6c9' : '#70bbcc', x * 21, -2, z * 21, 5, 3.5 + (i % 5) * 1.2, 5)
    if (i % 2 === 0)
      for (const j of [-1, 0, 1])
        ball(g, '#fffaf1', x * 18 + j * 1.15, 6 + (i % 4), z * 18, 1.42, j ? 0.59 : 1.1, 1)
  }
  bake(g)
}
export function hero(world: T.Group, who: Hero, lightSticks = true) {
  const root = group(world)
  const { root: model, animate } = createHero(who, lightSticks)
  root.add(model)
  const shade = shadow(world, 0, 0.02, 0, 0.63, 0.4)
  return {
    root,
    shade,
    model,
    pose(time: number, step: number, wave = false, worried = false, flinch = 0) {
      animate(time, step, wave, false, worried, flinch)
      model.position.y = 0.026 * Math.abs(step)
      shade.position.x = root.position.x
      shade.position.z = root.position.z
    },
  }
}
export function note(g: T.Group, color: string, x: number, y: number, z: number, size: number) {
  const n = group(g, x, y, z)
  ball(n, color, -0.07, 0, 0, 0.16, 0.116, 0.095)
  box(n, color, 0.052, 0.19, 0, 0.074, 0.41, 0.07)
  box(n, color, 0.135, 0.34, 0, 0.21, 0.084, 0.07).rotation.z = -0.27
  n.rotation.z = -0.13
  n.scale.setScalar(size)
  return bake(n)
}
export const floor = new T.Plane(vec(0, 1, 0), 0)
export function board(aspect: number, width: number, depth: number, pitch: number, fov = 42) {
  const v = (fov * Math.PI) / 360
  const dist = Math.max(
    width / (Math.tan(v) * aspect) + depth * Math.cos(pitch),
    (depth * Math.sin(pitch)) / Math.tan(v) + depth * Math.cos(pitch),
  )
  return { eye: vec(0, dist * Math.sin(pitch), dist * Math.cos(pitch)), look: vec(), fov }
}
