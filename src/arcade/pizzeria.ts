import * as T from 'three'
import { group, box, ball, disk, bake, vec, type Parts } from './common'
import { roomBuilder } from './city-house-decor'
import type { residents } from './city-house-life'
import { pizzaSlices, type PizzaRecipe } from './pizza-art'
import { plaque } from './bakery-board'

const red = '#da4038',
  white = '#fff4d9',
  oak = '#a95632',
  teal = '#157166'
const plate = vec(1.4, 0.78, 0.46)
const booths = [-1.32, 2.11]
const radius = 0.79

export function pizzaFloor(x: number, z: number, margin = 0) {
  if (z < -2.62 + margin) return 0.92
  if (Math.hypot(x - plate.x, z - plate.z) < 0.93 + margin) return plate.y
  if (x < -2.07 + margin) {
    for (const center of booths) {
      const d = Math.abs(z - center)
      if (d < 0.48 + margin) return 0.74
      if (d < 1.24 + margin) return 0.41
    }
  }
  return 0.03
}

export function furnishPizza(room: T.Group) {
  const { g, item, fixture, items, switches, shaker } = roomBuilder(
    room,
    ['#ffe19e', '#fff0cb'],
    -1,
    undefined,
    1.53,
  )
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++)
      box(
        g,
        (x + z) % 2 ? '#f8e9c9' : '#9ccec0',
        0.8 * x - 3.6,
        0.011,
        0.8 * z - 3.6,
        0.796,
        0.028,
        0.796,
      )
  box(g, teal, 0, 0.45, -3.3, 7.9, 0.9, 1.29)
  box(g, oak, 0, 0.86, -3.3, 7.98, 0.12, 1.36)
  for (let i = -7; i <= 7; i++) {
    const c = [red, white, teal, white][(i + 8) % 4]
    box(g, c, i * 0.52, 3.16, -3.36, 0.518, 0.14, 1.26).rotation.x = 0.4
    ball(g, c, i * 0.52, 2.87, -2.8, 0.26, 0.23, 0.08)
  }
  const { mesh } = plaque(2.29, 1.05, '#fff0bc', 'Help wanted')
  mesh.name = 'Help wanted sign'
  mesh.position.set(0, 2.04, -2.89)
  room.add(mesh)
  fixture('Help wanted', 0, 2.04, -2.89, 2.29, 1.05, 0.1, 0)
  // The brick arch surrounds a coal bed that glows when tapped.
  box(g, '#80352a', 2.34, 1.59, -3.46, 1.94, 1.33, 0.8)
  box(g, '#401d27', 2.34, 1.35, -3.02, 1.37, 0.85, 0.12)
  ball(g, '#401d27', 2.34, 1.63, -3.02, 0.68, 0.47, 0.065)
  for (let i = 0; i <= 10; i++) {
    const a = (i * Math.PI) / 10
    box(
      g,
      i % 2 ? '#e78248' : '#cd5a39',
      2.34 + 0.82 * Math.cos(a),
      1.6 + 0.67 * Math.sin(a),
      -2.96,
      0.33,
      0.212,
      0.22,
    ).rotation.z = a
  }
  const flames = fixture('Pizza oven', 2.34, 1.54, -2.86, 1.92, 1.22, 0.25, 4)
  for (let i = -3; i <= 3; i++) {
    ball(g, '#ff6924', 2.34 + i * 0.165, 1.084, -2.92, 0.144, 0.15 + 0.052 * Math.cos(i * 3), 0.08)
    ball(g, '#ffca35', 2.34 + i * 0.165, 1.02, -2.86, 0.118, 0.106 + 0.051 * Math.sin(i * 3), 0.062)
    ball(flames, '#ffde44', i * 0.165, -0.28, 0, 0.11, 0.27 + 0.12 * Math.cos(i * 4), 0.05)
  }
  bake(flames)
  for (let i = 0; i < 4; i++) {
    item('Tomato', -2.87 + i * 0.37, 0.92, -2.98, (b) => {
      ball(b, red, 0, 0.135, 0, 0.155, 0.136, 0.15)
      for (let j = 0; j < 3; j++)
        ball(b, teal, 0, 0.27, 0, 0.11, 0.027, 0.031).rotation.y = j * 1.05
    })
  }
  item('Rolling pin', -0.65, 0.92, -3.04, (b) => {
    disk(b, oak, 0, 0.09, 0, 0.04, 0.96).rotation.z = Math.PI / 2
    disk(b, '#f3bc74', 0, 0.09, 0, 0.089, 0.61).rotation.z = Math.PI / 2
  })
  for (const z of booths) {
    box(g, oak, -3, 0.36, z, 0.21, 0.72, 0.24)
    box(g, white, -3, 0.68, z, 1.85, 0.12, 0.96)
    for (const s of [-1, 1]) {
      box(g, red, -3, 0.23, z + s * 0.93, 1.8, 0.36, 0.61)
      box(g, red, -3, 0.64, z + s * 1.22, 1.82, 0.68, 0.13)
      box(g, white, -3, 0.85, z + s * 1.22, 1.825, 0.065, 0.14)
      item(s === 1 ? 'Tomato sauce' : 'Basil oil', -3.57, 0.74, z + s * 0.22, (b) => {
        disk(b, s === 1 ? red : teal, 0, 0.152, 0, 0.09, 0.303)
        disk(b, white, 0, 0.15, 0, 0.093, 0.116)
        disk(b, '#ffb937', 0, 0.34, 0, 0.047, 0.102)
      })
      item('Dinner plate', -2.61, 0.74, z + s * 0.231, (b) => {
        disk(b, teal, 0, 0.022, 0, 0.21, 0.044)
        disk(b, white, 0, 0.044, 0, 0.177, 0.013)
      })
    }
    disk(g, oak, -2.95, 3, z, 0.024, 1.12)
    ball(g, red, -2.95, 2.44, z, 0.35, 0.24, 0.35)
    ball(g, '#ffdb62', -2.95, 2.32, z, 0.18)
  }
  const { x, y, z } = plate
  disk(g, teal, x, 0.08, z, 0.57, 0.14)
  disk(g, oak, x, 0.36, z, 0.22, 0.65)
  disk(g, oak, x, y - 0.103, z, 0.93, 0.14)
  disk(g, white, x, y - 0.025, z, 0.879, 0.05)
  bake(g)
  return { items, switches, shaker }
}

type Staff = ReturnType<typeof residents>
export function pizzaTable(
  room: T.Group,
  staff: Staff,
  sound: Parts['sound'],
  crunch: () => void,
  say: (s: string) => void,
) {
  const tray = group(room, plate.x, plate.y, plate.z)
  tray.name = 'Pizza platter'
  const plane = new T.Plane(vec(0, 1, 0), -plate.y - 0.09)
  const hit = vec(),
    start = vec(),
    target = vec(),
    direction = vec(),
    eye = vec(),
    face = vec()
  let slices: T.Group[] = [],
    selected: T.Group | undefined,
    guest: Staff['family'][number] | undefined
  let elapsed = -1,
    bites = 0
  function reset() {
    if (selected) {
      selected.position.copy(selected.userData.center)
      selected.scale.setScalar(1)
    }
    guest?.taste(eye, 0, -1)
    guest = selected = undefined
    elapsed = -1
    bites = 0
  }
  // Interiors reuse one set of meshes. Keep only the recipe and which slices
  // are gone per shop, so changing streets doesn't move a player's lunch.
  const orders = new Map<number, { recipe: PizzaRecipe; eaten: Set<number> }>()
  let address = -1
  function open(next: number) {
    reset()
    if (next === address) return
    address = next
    draw()
  }
  function serve(recipe: PizzaRecipe) {
    orders.set(address, { recipe, eaten: new Set() })
    draw()
    say(recipe.slices + ' slices to share!')
  }
  function draw() {
    reset()
    for (const slice of slices) {
      const mesh = slice.children[0] as T.Mesh<T.BufferGeometry, T.Material>
      mesh.geometry.dispose()
      if (slice === slices[0]) mesh.material.dispose()
    }
    tray.clear()
    const order = orders.get(address)
    slices = order ? pizzaSlices(order.recipe, radius) : []
    for (const [i, slice] of slices.entries()) {
      slice.visible = !order?.eaten.has(i)
      slice.position.multiplyScalar(1.11)
      slice.userData.center = slice.position.clone()
    }
    if (slices.length) tray.add(...slices)
  }
  function targetAt(ray: T.Ray) {
    if (!ray.intersectPlane(plane, hit) || hit.sub(plate).length() > radius + 0.065) return
    // Eaten slices still occupy their sectors, so aiming at a gap selects nothing.
    let best = Infinity
    let nearest: T.Group | undefined
    for (const slice of slices) {
      const distance = slice.position.distanceToSquared(hit)
      if (distance < best) {
        best = distance
        nearest = slice
      }
    }
    return nearest?.visible ? nearest : undefined
  }
  function point(ray: T.Ray, down: boolean) {
    if (elapsed >= 0) return true
    if (!selected) {
      if (!down) return false
      selected = targetAt(ray)
      if (!selected) return false
      direction.copy(ray.direction)
      sound(520, 910, 0.115)
    }
    guest = undefined
    if (direction.angleTo(ray.direction) > 0.045) {
      let best = 0.52
      for (const person of staff.family) {
        if (!person.root.visible) continue
        target.copy(person.root.position)
        target.y += 0.61
        const d = ray.distanceToPoint(target)
        if (d < best) {
          best = d
          guest = person
        }
      }
    }
    ray.at(guest ? 1.68 : 1.27, selected.position).sub(plate)
    selected.position.y -= 0.12
    selected.scale.setScalar(0.63)
    return true
  }
  function release() {
    if (!selected) return false
    if (elapsed < 0) {
      elapsed = 0
      start.copy(selected.position)
    }
    return true
  }
  let tracked = false
  function viewer(pose?: T.Matrix4) {
    tracked = !!pose
    if (pose) {
      eye.setFromMatrixPosition(pose)
      face.set(0, 0, -1).transformDirection(pose)
    }
  }
  function update(dt: number, head: T.Vector3, facing: T.Vector3) {
    if (!tracked) {
      eye.copy(head)
      face.copy(facing)
    }
    if (!selected || elapsed < 0) return
    elapsed += dt
    const t = Math.min(1, elapsed / 0.43)
    const chew = Math.max(0, Math.sin((elapsed - 0.4) * Math.PI * 6))
    if (guest) {
      guest.taste(eye, elapsed, chew)
      const p = guest.root.position,
        a = guest.root.rotation.y
      target.set(p.x + 0.46 * Math.sin(a), p.y + 0.47 + 0.09 * chew, p.z + 0.46 * Math.cos(a))
    } else {
      target.copy(eye).addScaledVector(face, 0.65 - 0.09 * chew)
      target.y -= 0.2
    }
    selected.position.lerpVectors(start, target.sub(plate), t)
    selected.position.y += 0.16 * Math.sin(t * Math.PI)
    if (elapsed > 0.44 + bites * 0.335 && bites < 3) {
      bites++
      crunch()
    }
    selected.scale.setScalar(0.63 - 0.24 * t - 0.124 * bites)
    if (elapsed > 1.25) {
      orders.get(address)?.eaten.add(slices.indexOf(selected))
      selected.visible = false
      // Restore its original centre so a tap in the gap cannot steal the next slice.
      selected.position.copy(selected.userData.center)
      say(guest ? 'Thank you!' : 'Yum!')
      reset()
    }
  }
  return {
    open,
    serve,
    viewer,
    target: targetAt,
    point,
    release,
    update,
    get active() {
      return !!selected
    },
    status: () =>
      selected
        ? elapsed >= 0
          ? 'Munch!'
          : guest
            ? 'Release to share!'
            : 'Release to eat · Drag to a friend'
        : '',
  }
}
