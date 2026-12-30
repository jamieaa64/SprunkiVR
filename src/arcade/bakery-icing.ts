import { finish } from './idle-work'
import * as T from 'three'
import { clamp, group, vec } from './common'
import { base, cakeHeight, cookieTop, icing, outlines } from './bakery-art'

// Work in counter units. Each cell remembers its depth and the colour on top.
// Only one mesh is drawn, regardless of how many times the player pipes over it.
const n = 163,
  mid = (n - 1) / 2,
  step = 1.08 / mid
const palette = icing.map((c) => new T.Color(c))
const sponge = new T.Color('#ffce77'),
  crust = new T.Color('#e89540')
const count = n * n
type Layer = {
  shape: number
  depth: Float32Array
  colour: Uint8Array
  toppings: { item: T.Object3D; y: number }[]
}
export type Brush = { colour: number; radius: number; topping: number }

// All counters and displays sample the same four immutable silhouettes.
const edgeMasks = new Map<number, Float32Array>()
function mask(shape: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const c = canvas.getContext('2d')!
  c.translate(n / 2, n / 2)
  c.scale(1 / step, -1 / step)
  c.beginPath()
  for (const p of outlines[Math.max(0, shape)].getPoints(12)) c.lineTo(p.x, p.y)
  c.closePath()
  c.fill()
  const data = c.getImageData(0, 0, n, n).data
  const edge = new Float32Array(count)
  // Fade the last few millimetres into the crust to round the icing lip.
  for (let i = 0; i < count; i++) {
    if (data[4 * i + 3] < 128) continue
    edge[i] = 1
    for (let d = 1; d <= 3; d++) {
      if ([i - d, i + d, i - d * n, i + d * n].some((j) => data[4 * j + 3] < 128)) {
        edge[i] = (d - 1) / 3
        break
      }
    }
  }
  return edge
}
export function pastry(...args: Parameters<typeof buildPastry>) {
  return finish(buildPastry(...args))
}

export function* buildPastry(parent: T.Group, candies: T.Group[], miniature = false) {
  const root = group(parent),
    pieces = group(root),
    tray = group(root)
  root.name = 'My treat'
  tray.name = 'Toppings'
  const cases = new Map<number, T.Group>()
  const geom = new T.PlaneGeometry(step * (n - 1), step * (n - 1), n - 1, n - 1).rotateX(
    -Math.PI / 2,
  )
  const pos = geom.attributes.position
  const rgb = new Uint8Array(count * 3)
  const colours = new T.BufferAttribute(rgb, 3, true)
  const indices = geom.index!
  geom.setAttribute('color', colours)
  const surface = new T.Mesh(
    geom,
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 26, specular: 0x393032 }),
  )
  surface.name = 'Piped icing'
  surface.frustumCulled = false
  root.add(surface)
  let shape = -1,
    edge: Float32Array,
    depth: Float32Array
  const heights = new Float32Array(count)
  const undo: Layer[] = []
  let stroke: Layer | undefined,
    last: T.Vector3 | undefined,
    dirty = false
  const ix = (p: number) => clamp(Math.round(p / step) + mid, 0, n - 1)
  function refresh() {
    for (let i = 0; i < count; i++) pos.setY(i, heights[i] + depth[i])
    dirty = true
  }
  function* setBase(next: number) {
    shape = next
    pieces.clear()
    if (!cases.has(shape)) cases.set(shape, base(shape))
    pieces.add(cases.get(shape)!)
    yield
    const key = Math.max(0, shape)
    if (!edgeMasks.has(key)) edgeMasks.set(key, mask(key))
    edge = edgeMasks.get(key)!
    depth = new Float32Array(count)
    const tint = new T.Color()
    for (let i = 0; i < count; i++) {
      if (i % 8192 === 0) yield
      const x = pos.getX(i),
        z = pos.getZ(i)
      heights[i] = shape < 0 ? cakeHeight(x, z) : cookieTop
      const grain = Math.sin(i * 283.3) * Math.cos(i * 15.1)
      const brown = shape < 0 ? T.MathUtils.smoothstep(x * x + z * z, 0.48, 0.88) : 1 - edge[i]
      tint
        .copy(sponge)
        .lerp(crust, 0.62 * brown)
        .multiplyScalar(grain > 0.97 ? 0.73 : 0.979 + 0.02 * grain)
      colours.setXYZ(i, tint.r, tint.g, tint.b)
      // Beneath the edge of the stamped biscuit, hide the unused grid.
      if (!edge[i]) heights[i] -= 0.018
    }
    yield
    // Shop miniatures sample the same recipe at half resolution on each axis.
    const triangles = []
    const stride = miniature ? 2 : 1
    for (let row = 0; row < n - 1; row += stride)
      for (let col = 0; col < n - 1; col += stride) {
        const a = row * n + col,
          b = a + n * stride,
          c = a + stride,
          d = b + stride
        if (edge[a] || edge[b] || edge[c]) triangles.push(a, b, c)
        if (edge[b] || edge[d] || edge[c]) triangles.push(b, d, c)
      }
    indices.set(triangles)
    indices.needsUpdate = true
    geom.setDrawRange(0, triangles.length)
  }
  function reset(next = shape) {
    stop()
    undo.length = 0
    tray.clear()
    finish(setBase(next))
    refresh()
    flush()
  }
  function remember(): Layer {
    const layer = {
      shape,
      depth: depth.slice(),
      colour: rgb.slice(),
      toppings: tray.children.map((item) => ({ item, y: item.position.y })),
    }
    undo.push(layer)
    if (undo.length > 48) undo.shift()
    return layer
  }
  function reshape(next: number) {
    stop()
    if (next === shape) return
    const before = remember()
    const oldEdge = edge
    finish(setBase(next))
    // All treats share counter coordinates. Keep the overlap without stretching
    // the pattern. Only taper icing where the new edge is closer than the old one.
    for (let i = 0; i < count; i++) {
      if (!edge[i] || !oldEdge[i] || !before.depth[i]) continue
      depth[i] = before.depth[i] * Math.min(1, edge[i] / oldEdge[i])
      const k = 3 * i
      rgb[k] = before.colour[k]
      rgb[k + 1] = before.colour[k + 1]
      rgb[k + 2] = before.colour[k + 2]
    }
    for (const { item } of before.toppings) {
      const { x, z } = item.position
      const y = height(x, z)
      if (y < 0) tray.remove(item)
      else item.position.y = y
    }
    refresh()
    flush()
  }
  function flush() {
    if (!dirty) return
    pos.needsUpdate = colours.needsUpdate = true
    // The index buffer is reused across cutters. Compute only the visible
    // grid normals, using central differences on the raised surface.
    const normals = geom.attributes.normal
    for (let i = n; i < count - n; i++) {
      if (!edge[i]) continue
      const dx = pos.getY(i - 1) - pos.getY(i + 1),
        dz = pos.getY(i - n) - pos.getY(i + n)
      const inv = 1 / Math.sqrt(dx * dx + dz * dz + 4 * step * step)
      normals.setXYZ(i, dx * inv, 2 * step * inv, dz * inv)
    }
    normals.needsUpdate = true
    dirty = false
  }
  function stop() {
    stroke = last = undefined
  }
  function revert() {
    stop()
    const prev = undo.pop()
    if (!prev) return
    if (prev.shape !== shape) finish(setBase(prev.shape))
    depth = prev.depth
    rgb.set(prev.colour)
    tray.clear()
    for (const { item, y } of prev.toppings) {
      item.position.y = y
      tray.add(item)
    }
    refresh()
  }
  function height(x: number, z: number, before = false) {
    const i = ix(z) * n + ix(x)
    if (!edge[i]) return -1
    return heights[i] + (before && stroke ? stroke.depth : depth)[i]
  }
  const p = vec()
  // Trace the raised surface, not a flat plane. Freeze the active stroke's
  // contact height to avoid feeding its own height back into the pointer.
  function hit(ray: T.Ray) {
    if (ray.direction.y >= -0.025) return
    const top = shape < 0 ? 1.34 : 0.81
    const floor = shape < 0 ? 0.68 : 0.28
    const end = (floor - ray.origin.y) / ray.direction.y
    const start = Math.max(0, (top - ray.origin.y) / ray.direction.y)
    const stride = Math.max(step, (end - start) / 140)
    for (let t = start; t <= end; t += stride) {
      ray.at(t, p)
      if (p.y <= height(p.x, p.z, true)) {
        let lo = t - stride,
          hi = t
        for (let j = 0; j < 5; j++) {
          const m = (lo + hi) / 2
          ray.at(m, p)
          if (p.y <= height(p.x, p.z, true)) hi = m
          else lo = m
        }
        return ray.at(hi, p)
      }
    }
  }
  function paint(x: number, z: number, brush: Brush) {
    const y = height(x, z)
    const { topping, radius: r } = brush
    if (y < 0) {
      last = undefined
      return false
    }
    const ax = last?.x ?? x,
      az = last?.z ?? z,
      dx = x - ax,
      dz = z - az
    const len2 = dx * dx + dz * dz
    if (last && len2 < (topping < 0 ? 0.005 : topping === 0 ? 0.16 : 0.235) ** 2) return false
    if (topping >= 0 && tray.children.length >= 96) return false
    if (!stroke) stroke = remember()
    last = vec(x, y, z)
    if (topping >= 0) {
      const m = candies[topping].clone()
      m.userData.sweet = topping
      m.position.copy(last)
      m.rotation.y = 0.33 * Math.sin(tray.children.length * 5.1)
      tray.add(m)
      return true
    }
    // Distance to the whole line segment produces a seamless round ribbon
    // even for sparse pointer events. A stroke can cross itself without piling up.
    const tint = palette[brush.colour]
    const left = ix(Math.min(ax, x) - r),
      right = ix(Math.max(ax, x) + r)
    const back = ix(Math.min(az, z) - r),
      front = ix(Math.max(az, z) + r)
    for (let row = back; row <= front; row++)
      for (let col = left; col <= right; col++) {
        const i = row * n + col
        if (!edge[i]) continue
        const u = pos.getX(i) - ax,
          v = pos.getZ(i) - az
        const f = len2 ? clamp((u * dx + v * dz) / len2, 0, 1) : 0
        const d2 = ((u - f * dx) ** 2 + (v - f * dz) ** 2) / (r * r)
        if (d2 >= 1) continue
        const prior = stroke.depth[i]
        const profile = Math.pow(1 - d2, 1.18)
        const lift = r * 0.61 * (1 - prior / 0.46) * edge[i] * profile
        if (prior + lift <= depth[i]) continue
        depth[i] = prior + lift
        pos.setY(i, heights[i] + depth[i])
        // Blend over a narrow band at the edge instead of exposing the triangles
        // of the grid on the sides of a stroke. Take the colour underneath once.
        const a = T.MathUtils.smoothstep((1 - Math.sqrt(d2)) * r, 0, step * 1.86)
        const shade = 255 * a * (0.76 + 0.24 * profile)
        const k = i * 3
        rgb[k] = Math.round(stroke.colour[k] * (1 - a) + tint.r * shade)
        rgb[k + 1] = Math.round(stroke.colour[k + 1] * (1 - a) + tint.g * shade)
        rgb[k + 2] = Math.round(stroke.colour[k + 2] * (1 - a) + tint.b * shade)
      }
    dirty = true
    return true
  }
  // A bounded four-byte sample per grid vertex captures the finished surface,
  // independent of the number of strokes. Keep this local, outside save cookies.
  function recipe() {
    const pixels = new Uint8Array(count * 4)
    for (let i = 0; i < count; i++) {
      pixels[i * 4] = Math.round((depth[i] * 255) / 0.46)
      pixels[i * 4 + 1] = rgb[i * 3]
      pixels[i * 4 + 2] = rgb[i * 3 + 1]
      pixels[i * 4 + 3] = rgb[i * 3 + 2]
    }
    let binary = ''
    for (let i = 0; i < pixels.length; i += 8192)
      binary += String.fromCharCode(...pixels.subarray(i, i + 8192))
    return JSON.stringify([
      btoa(binary),
      tray.children.map((m) => [m.userData.sweet, ...m.position.toArray()]),
      // Leave the original two-field cupcake recipe unchanged.
      ...(shape < 0 ? [] : [shape]),
    ])
  }
  function restore(recipe: string) {
    if (recipe.length > 155000) return false
    try {
      const [data, toppings, savedShape = -1] = JSON.parse(recipe)
      if (!Number.isInteger(savedShape) || savedShape < -1 || savedShape >= outlines.length)
        return false
      if (typeof data !== 'string' || !Array.isArray(toppings) || toppings.length > 96) return false
      const pixels = atob(data)
      if (pixels.length !== count * 4) return false
      const biscuit = savedShape >= 0
      for (const m of toppings) {
        if (!Array.isArray(m) || m.length !== 4 || !m.every(Number.isFinite)) return false
        const [id, x, y, z] = m
        if (!Number.isInteger(id) || !candies[id] || Math.hypot(x, z) > (biscuit ? 1.1 : 1))
          return false
        if (y < (biscuit ? cookieTop - 0.001 : 0.65) || y > (biscuit ? cookieTop + 0.47 : 1.34))
          return false
      }
      reset(savedShape)
      for (let i = 0; i < count; i++) {
        depth[i] = (pixels.charCodeAt(i * 4) * 0.46) / 255
        rgb[i * 3] = pixels.charCodeAt(i * 4 + 1)
        rgb[i * 3 + 1] = pixels.charCodeAt(i * 4 + 2)
        rgb[i * 3 + 2] = pixels.charCodeAt(i * 4 + 3)
      }
      for (const [id, x, y, z] of toppings) {
        const m = candies[id].clone()
        m.userData.sweet = id
        m.position.set(x, y, z)
        m.rotation.y = 0.33 * Math.sin(tray.children.length * 5.1)
        tray.add(m)
      }
      refresh()
      flush()
      return true
    } catch {
      return false
    }
  }
  yield
  yield* setBase(shape)
  yield
  refresh()
  flush()
  return {
    recipe,
    restore,
    root,
    hit,
    paint,
    reset,
    reshape,
    flush,
    stop,
    revert,
    height,
    breakLine() {
      last = undefined
    },
    get shape() {
      return shape
    },
    get decorated() {
      return !!tray.children.length || depth.some((d) => d > 0)
    },
  }
}
