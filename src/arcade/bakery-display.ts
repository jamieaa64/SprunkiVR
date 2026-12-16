import { counter } from './bakery-layout'
import * as T from 'three'
import { bake, ball, box, disk, group, vec, type Parts } from './common'
import { base, candy, sweets } from './bakery-art'
import { plaque } from './bakery-board'
import { pastry } from './bakery-icing'
import { cupcakePrice } from './town.mjs'
import type { residents } from './city-house-life'

const cream = '#fff5d9',
  cherry = '#f44868',
  mint = '#25bdaa',
  ink = '#373451',
  gold = '#ffbd32'

export function displayCase(stall: T.Group, slot: number) {
  const wood = group(stall, counter.x, 0, counter.z)
  box(wood, '#a9553e', 0, 0.33, 0, 2.4, 0.56, 0.57)
  for (let i = -7; i <= 7; i++) {
    const tint = i % 2 ? cherry : cream
    box(wood, tint, i * 0.159, 0.427, 0.3, 0.159, 0.374, 0.041)
    ball(wood, tint, i * 0.159, 0.244, 0.3, 0.08, 0.069, 0.024)
  }
  box(wood, '#6f3642', 0, 0.591, 0, 2.49, 0.084, 0.707)
  box(wood, '#ffcf86', 0, 0.651, 0, counter.width, 0.075, counter.depth)
  const candies = sweets.map((_, i) => candy(i))
  const stock = [0, 1, 2].map((i) => {
    const x = 1.25 + i * 0.62
    disk(wood, i === 0 ? gold : mint, x - counter.x, 0.708, 0, 0.282, 0.048)
    disk(wood, cream, x - counter.x, 0.731, 0, 0.241, 0.016)
    const tag = plaque(0.398, 0.197, cream, '$' + cupcakePrice).mesh
    tag.position.set(x, 0.481, -0.315)
    stall.add(tag)
    const item = group(stall, x, 0.714, counter.z)
    item.name = 'Shop cupcake ' + i
    item.userData.shape = -1
    item.scale.setScalar(0.245)
    item.add(base(-1))
    const swirls = group(item)
    for (let j = 0; j < 4; j++)
      ball(
        swirls,
        ['#ff69a4', '#9b5038', '#95eac8'][i],
        0,
        0.78 + j * 0.129,
        0,
        0.872 - j * 0.165,
        0.219,
        0.872 - j * 0.165,
      )
    bake(swirls)
    const fruit = candies[[1, 2, 4][i]].clone()
    fruit.position.y = 1.29
    fruit.scale.setScalar(1.74)
    item.add(fruit)
    return item
  })
  bake(wood)
  const prefix = __ITCH__ ? 'sprunkivr.itch.' + __GAME__ + '.' : ''
  const key = prefix + 'sprunkivr.bakery.2.' + slot
  const recipes: string[] = []
  // Rotate the three models on their plates. Only the oldest needs rebuilding.
  const specials: ReturnType<typeof pastry>[] = []
  function insert(data: string) {
    const i = Math.min(recipes.length, 2)
    const next = (specials[i] ??= pastry(new T.Group(), candies, true))
    if (!next.restore(data)) return false
    specials.splice(i, 1)
    specials.unshift(next)
    recipes.unshift(data)
    recipes.length = Math.min(3, recipes.length)
    for (let j = 0; j < recipes.length; j++) {
      // Prop biscuits up so the shape and decorations face the customer.
      const biscuit = specials[j].shape >= 0
      stock[j].userData.shape = specials[j].shape
      stock[j].rotation.x = biscuit ? 0.52 : 0
      stock[j].position.y = biscuit ? 0.84 : 0.714
      stock[j].clear()
      stock[j].add(specials[j].root)
    }
    return true
  }
  try {
    const raw = localStorage.getItem(key)
    if (raw && raw.length <= 470000) {
      const data = JSON.parse(raw)
      if (Array.isArray(data))
        for (const recipe of data.slice(0, 3).reverse())
          if (typeof recipe === 'string') insert(recipe)
    }
    if (!recipes.length) {
      const legacy = localStorage.getItem(prefix + 'sprunkivr.bakery.1.' + slot)
      if (legacy) insert(legacy)
    }
  } catch {
    /* Keep the house flavours if local storage is blocked. */
  }
  function display(data: string) {
    if (!insert(data)) return
    try {
      localStorage.setItem(key, JSON.stringify(recipes))
      localStorage.removeItem(prefix + 'sprunkivr.bakery.1.' + slot)
    } catch {
      /* The new recipes are still available for this visit. */
    }
  }
  return { stock, display, counter: wood.children[0] }
}

export function register(
  parent: T.Group,
  people: ReturnType<typeof residents>,
  sound: Parts['sound'],
) {
  const till = group(parent, 0.64, counter.height, counter.z)
  till.name = 'Cash register'
  const shell = group(till)
  box(shell, mint, 0, 0.15, 0, 0.57, 0.3, 0.51)
  box(shell, ink, 0, 0.09, 0.26, 0.526, 0.153, 0.02)
  box(shell, cream, 0, 0.401, -0.117, 0.55, 0.237, 0.25)
  box(shell, ink, 0, 0.409, 0.017, 0.475, 0.172, 0.027)
  for (let i = 0; i < 4; i++) {
    box(shell, [cherry, gold, cream, ink][i], -0.183 + i * 0.122, 0.324, 0.14, 0.098, 0.055, 0.13)
    box(shell, '#71ffb0', -0.137 + i * 0.092, 0.409, 0.037, 0.049, 0.078, 0.018)
  }
  bake(shell)
  const drawer = group(till)
  drawer.name = 'Cash drawer'
  box(drawer, ink, 0, 0.054, 0.06, 0.484, 0.05, 0.4)
  box(drawer, '#098080', 0, 0.091, 0.276, 0.494, 0.113, 0.046)
  box(drawer, gold, 0, 0.09, 0.319, 0.194, 0.045, 0.051)
  for (const x of [-0.151, 0, 0.151]) {
    disk(drawer, gold, x, 0.106, 0.159, 0.063, 0.043)
    box(drawer, '#59ed9d', x, 0.102, -0.011, 0.119, 0.04, 0.17)
  }
  bake(drawer)
  const bounds = new T.Box3().setFromCenterAndSize(
    vec(0.64, 0.949, counter.z),
    vec(0.63, 0.56, 0.57),
  )
  const approach = vec(0.64, 0, 0.36)
  let open = false,
    timer = 0
  function ring() {
    open = true
    timer = 0
    sound(1319, 1321, 0.34)
    sound(1976, 1974, 0.23)
  }
  function close() {
    open = false
    sound(208, 103, 0.106)
  }
  function update(dt: number) {
    if (open && (timer += dt) > 0.95) people.closeTill(approach, close)
    drawer.position.z = T.MathUtils.damp(drawer.position.z, open ? 0.394 : 0, 14, dt)
  }
  return {
    bounds,
    ring,
    update,
    reset() {
      open = false
      drawer.position.z = timer = 0
    },
  }
}
