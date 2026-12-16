import { bin as location } from './bakery-layout'
import * as T from 'three'
import { launch, motion, moving } from '../physics.mjs'
import { shadow } from '../meadow'
import { bake, box, disk, group, vec, type Parts } from './common'
import type { Item } from './city-house-decor'
import type { residents } from './city-house-life'

export function looseCupcakes(
  stall: T.Group,
  people: ReturnType<typeof residents>,
  floor: (p: T.Vector3) => number,
  bounce: (item: Item, dt: number) => void,
  sound: Parts['sound'],
) {
  const bin = group(stall, location.x, 0, location.z)
  bin.name = 'Bakery bin'
  disk(bin, '#106564', 0, 0.342, 0, 0.298, 0.635)
  disk(bin, '#22bfad', 0, 0.642, 0, 0.34, 0.09)
  disk(bin, '#25233e', 0, 0.69, 0, 0.288, 0.012)
  for (let i = -1; i <= 1; i++) box(bin, '#ffebba', i * 0.082, 0.327, 0.3, 0.05, 0.239, 0.04)
  box(bin, '#ffebba', 0, 0.492, 0.3, 0.316, 0.047, 0.041)
  box(bin, '#ffebba', 0, 0.526, 0.3, 0.118, 0.058, 0.039)
  bake(bin)
  const geometry = new T.BoxGeometry(0.49, 0.41, 0.49).translate(0, 0.205, 0)
  geometry.computeBoundingBox()
  const bounds = geometry.boundingBox!
  function makeItem() {
    const root = group(stall)
    root.name = 'Loose cupcake'
    const shade = shadow(stall, 0, 0, 0, 0.56, 0.53)
    const item: Item = {
      root,
      shade,
      origin: bin.position.clone(),
      center: bounds.getCenter(vec()),
      bounds,
      geometry,
      body: motion(),
      delay: 0,
      tidy: false,
    }
    return { item, binTime: -1, from: vec() }
  }
  const pool: ReturnType<typeof makeItem>[] = []
  function remove(item: Item) {
    people.cancel(item)
    item.root.visible = item.shade.visible = false
    const surface = item.root.getObjectByName('Piped icing')
    if (surface instanceof T.Mesh) surface.geometry.dispose()
    item.root.clear()
  }
  function drop(cake: T.Group, at: T.Vector3, v?: { vx: number; vy: number; vz: number }) {
    let slot =
      pool.find((p) => p.item.root === cake.parent) ?? pool.find((p) => !p.item.root.visible)
    if (!slot) {
      slot = makeItem()
      pool.push(slot)
    }
    slot.binTime = -1
    const { item } = slot
    if (cake.parent !== item.root) {
      const copy = cake.clone()
      // Replacing a plate must not change previously purchased cakes.
      const surface = copy.getObjectByName('Piped icing')
      if (surface instanceof T.Mesh) surface.geometry = surface.geometry.clone()
      copy.position.set(0, 0, 0)
      copy.rotation.set(0, 0, 0)
      copy.visible = true
      item.root.userData.shape = cake.userData.shape
      item.root.add(copy)
    }
    item.root.visible = true
    item.root.position.copy(at)
    item.root.rotation.y = 0
    item.delay = 2.1
    launch(item.body, at.y - floor(at), v && { vx: v.vx * 2, vy: v.vy + 2, vz: v.vz * 2 })
  }
  function discard(t: Item) {
    const slot = pool.find((p) => p.item === t)
    if (!slot) return false
    slot.from.copy(t.root.position)
    slot.binTime = 0
    t.shade.visible = false
    return true
  }
  function update(dt: number) {
    for (const slot of pool) {
      const { item } = slot
      const { root, shade, body } = item
      if (!root.visible) continue
      if (slot.binTime >= 0) {
        const u = Math.min(1, (slot.binTime += dt) / 0.62)
        root.position.lerpVectors(slot.from, bin.position, u)
        root.position.y += Math.sin(Math.PI * u) * 1.34 + 0.23 * u
        if (u === 1) {
          remove(item)
          sound(290, 126, 0.13)
        }
        continue
      }
      if (people.task() !== item) {
        if (moving(body)) bounce(item, dt)
        else if (floor(root.position) < 0.1 && (item.delay -= dt) <= 0 && !people.task())
          people.collect(item)
      }
      const p = root.position
      shade.position.set(p.x, floor(p) + 0.009, p.z)
      shade.visible = p.y < 1.64 && people.task() !== item
    }
  }
  return {
    drop,
    remove,
    discard,
    update,
    reset() {
      for (const { item } of pool) remove(item)
    },
    full: () => pool.length >= 6 && pool.every((p) => p.item.root.visible),
    available: () => pool.filter((p) => p.item.root.visible && p.binTime < 0).map((p) => p.item),
  }
}
