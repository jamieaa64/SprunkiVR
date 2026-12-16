import * as T from 'three'
import { group, box, bake, ball, disk, vec } from './common'
import { star } from '../characters/actions/festive'
import { motion } from '../physics.mjs'
import { wings } from './city-house-wings'
import { floorPlan, type FloorPlan } from './city-house-plan'
import { shadow } from '../meadow'
const oak = '#ac6645',
  cream = '#fff5d9',
  honey = '#ffbc37'
function bed(g: T.Group, x: number, tint: string) {
  box(g, oak, x, 0.26, -2.4, 1.5, 0.5, 2.5)
  box(g, oak, x, 0.57, -3.68, 1.59, 1.14, 0.13)
  box(g, cream, x, 0.55, -2.4, 1.51, 0.16, 2.5)
  box(g, tint, x, 0.66, -2, 1.52, 0.14, 1.68)
  box(g, cream, x, 0.7, -2.68, 1.53, 0.09, 0.14)
  for (const s of [-1, 1]) {
    for (const z of [-3.68, -1.16]) {
      box(g, oak, x + s * 0.73, 0.4, z, 0.14, 0.8, 0.14)
      ball(g, honey, x + s * 0.73, 0.83, z, 0.09)
    }
    for (let k = 0; k < 3; k++)
      box(g, cream, x + s * 0.39, 0.735, -1.46 - k * 0.43, 0.18, 0.018, 0.18).rotation.y =
        Math.PI / 4
  }
  box(g, tint, x, 0.29, -1.135, 1.24, 0.34, 0.06)
  ball(g, honey, x, 0.3, -1.08, 0.055)
}

export type RoomKind = 'home' | 'shop' | 'office'

function shell(room: T.Group, walls: string[], plan: FloorPlan) {
  const g = group(room)
  g.name = 'Shell'
  const { width, rear } = plan
  if (plan.extension) wings(g, plan)
  box(g, oak, 0, -0.09, 0, 2 * width, 0.1, 8)
  if (rear) box(g, oak, 0, -0.09, -4 - rear / 2, 8, 0.1, rear)
  const boards = rear ? 23 : 16
  const board = (8 + rear) / boards
  for (let i = 0; i < boards; i++)
    box(
      g,
      rear ? (i % 2 ? '#d4916e' : '#da9e73') : i % 2 ? '#edbc83' : '#efc891',
      0,
      -0.054,
      4 - board * (i + 0.5),
      8,
      0.11,
      board - 0.005,
    )
  for (const s of [-1, 1]) {
    const z = s < 0 ? -4 - rear : 4,
      w = s < 0 ? 8 : width * 2
    box(g, walls[0] ?? '#95d8da', s * width, 1.75, 0, 0.1, 3.5, 8)
    box(g, walls[1] ?? '#afe7db', 0, 1.75, z, w, 3.5, 0.1)
    for (const y of [0.1, 3.41]) {
      box(g, cream, s * (width - 0.09), y, 0, 0.1, 0.19, 8)
      box(g, cream, 0, y, z - s * 0.09, w, 0.19, 0.1)
    }
  }
  box(g, oak, 0, 1.15, 3.91, 1.35, 2.3, 0.14)
  box(g, cream, 0, 1.19, 3.85, 1.55, 2.44, 0.12)
  box(g, '#238980', 0, 1.15, 3.76, 1.32, 2.3, 0.13)
  ball(g, honey, 0.44, 1, 3.65, 0.09)
  box(g, cream, 0, 3.54, -rear / 2, 8, 0.08, 8 + rear)
  disk(g, honey, 0, 3.44, 0, 0.5, 0.08)
  ball(g, '#fffde8', 0, 3.39, 0, 0.44, 0.14, 0.44)
  bake(g)
}

function bedroom(room: T.Group, rear: number) {
  const g = group(room)
  g.name = 'Bedroom'
  g.position.z = -rear
  for (const s of [-1, 1]) {
    const x = s * 2.58
    bed(g, x, s === 1 ? '#ec618c' : '#4572cb')
    box(g, cream, x, 2.02, -3.92, 2.08, 1.75, 0.12)
    box(g, '#71ccfa', x, 2.02, -3.84, 1.88, 1.56, 0.05)
    for (let j = -1; j <= 1; j++) {
      ball(g, '#fffef1', x - 0.26 + j * 0.22, 2.35, -3.8, 0.24, j ? 0.1 : 0.19, 0.028)
      ball(
        g,
        j ? '#60ba83' : '#65cc57',
        x + j * 0.45,
        1.38,
        -3.79 + j * 0.01,
        0.45,
        j ? 0.24 : 0.43,
        0.04,
      )
    }
    box(g, cream, x, 2, -3.72, 0.08, 1.68, 0.07)
    box(g, cream, x, 2, -3.72, 1.95, 0.08, 0.07)
    box(g, oak, x, 2.98, -3.68, 2.46, 0.07, 0.08)
    for (const side of [-1, 1]) {
      const edge = x + side * 1.01
      ball(g, '#f6854a', edge, 2.52, -3.63, 0.23, 0.58, 0.11)
      ball(g, '#ff9752', edge, 1.54, -3.64, 0.2, 0.54, 0.11)
      box(g, honey, edge, 2.02, -3.62, 0.36, 0.11, 0.18)
    }
  }
  disk(g, '#d63b70', 0, 0.016, rear, 1.96, 0.032)
  disk(g, '#ffda89', 0, 0.039, rear, 1.8, 0.018)
  disk(g, '#45beae', 0, 0.054, rear, 1.57, 0.02)
  bake(g)
  const third = group(room, 0, 0, -rear)
  third.name = 'Third bed'
  bed(third, 0, '#9b5cc7')
  bake(third)
  return third
}

const coral = '#fa585c',
  plum = '#463759',
  sky = '#65d2f1',
  mint = '#26ac98',
  blue = '#3363be'
const colours = [coral, honey, mint, blue, '#ce6be1']

// Movable meshes have their origin at the bottom. Cache their local bounds
// after baking so a player can pluck a specific book from a crowded shelf.
function movable(
  room: T.Group,
  name: string,
  x: number,
  y: number,
  z: number,
  draw: (g: T.Group) => void,
) {
  const root = group(room)
  root.name = name
  draw(root)
  bake(root)
  const geometry = (root.children[0] as T.Mesh).geometry
  geometry.computeBoundingBox()
  const bounds = geometry.boundingBox!.clone()
  const center = bounds.getCenter(vec())
  const size = bounds.getSize(vec())
  const shade = shadow(room, 0, 0, 0, size.x * 1.18, size.z * 1.18)
  const origin = vec(x, y, z)
  root.position.copy(origin)
  return { origin, root, shade, geometry, bounds, center, body: motion(), delay: 0, tidy: true }
}
export type Item = ReturnType<typeof movable>
export type Switch = {
  name: string
  bounds: T.Box3
  effect: T.Group
  seconds: number
  left: number
}

export function toy(g: T.Group, i: number) {
  const tint = ['#ff6844', '#f5c327', '#5989ed', '#e860bc', '#5ce8c5'][i]
  if (i % 2) {
    box(g, tint, 0, 0.24, 0, 0.48)
    for (const k of [-1, 1]) box(g, cream, 0, 0.24, 0.246, 0.065, 0.35, 0.015).rotation.z = k * 0.78
    disk(g, cream, 0, 0.484, 0, 0.14, 0.02)
  } else {
    ball(g, tint, 0, 0.258, 0, 0.265)
    disk(g, cream, 0, 0.26, 0, 0.267, 0.078)
    ball(g, '#fffdfa', -0.08, 0.395, 0.188, 0.05)
  }
}
function rattle(g: T.Group) {
  disk(g, '#ab48e4', 0, 0.24, 0, 0.066, 0.48)
  for (const y of [0.06, 0.17, 0.33]) disk(g, cream, 0, y, 0, 0.071, 0.041)
  ball(g, coral, 0, 0.063, 0, 0.102, 0.068, 0.102)
  // An enamel badge on the handle shows which way to shake the toy.
  const badge = group(g, 0, 0.185, 0.087)
  badge.rotation.x = -0.26
  badge.scale.setScalar(0.9)
  for (const s of [-1, 1]) {
    disk(badge, cream, s * 0.12, 0, 0, 0.108, 0.05).rotation.x = Math.PI / 2
    disk(badge, plum, s * 0.12, 0, 0.027, 0.09, 0.02).rotation.x = Math.PI / 2
    for (const x of [0.1, 0.157])
      for (const y of [-1, 1])
        box(badge, cream, s * x, y * 0.021, 0.047, 0.024, 0.068, 0.015).rotation.z = s * y * 0.73
  }
  box(badge, cream, 0, 0, 0, 0.24, 0.216, 0.049)
  box(badge, plum, 0, 0, 0.026, 0.24, 0.18, 0.02)
  star(badge, 0, 0, 0.043, 0.073)
  const face = group(g, 0, 0.62, 0)
  star(face, 0, 0, 0, 0.36)
  for (const s of [-1, 1]) {
    ball(face, plum, s * 0.082, 0.016, 0.094, 0.027, 0.04, 0.022)
    ball(face, coral, s * 0.124, -0.037, 0.096, 0.036, 0.019, 0.014)
  }
  for (let j = -2; j <= 2; j++) ball(face, plum, j * 0.019, -0.08 + j * j * 0.007, 0.094, 0.014)
}
export function flower(g: T.Group) {
  disk(g, '#e55f40', 0, 0.11, 0, 0.17, 0.22)
  disk(g, '#ff9362', 0, 0.22, 0, 0.2, 0.064)
  disk(g, mint, 0, 0.39, 0, 0.019, 0.31)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    ball(g, cream, Math.sin(a) * 0.111, 0.56 + Math.cos(a) * 0.111, 0, 0.083)
  }
  ball(g, honey, 0, 0.56, 0.052, 0.084)
  for (const s of [-1, 1])
    ball(g, '#7eba46', s * 0.082, 0.348, 0, 0.106, 0.041, 0.058).rotation.z = 0.54 * s
}

export function roomBuilder(
  room: T.Group,
  walls: string[] = [],
  rattleSide: -1 | 1 = 1,
  plan = floorPlan('studio'),
  rattleOffset = 2.48,
) {
  shell(room, walls, plan)
  const g = group(room)
  const items: Item[] = [],
    switches: Switch[] = []
  function item(name: string, x: number, y: number, z: number, draw: (g: T.Group) => void) {
    const obj = movable(room, name, x, y, z, draw)
    items.push(obj)
    return obj
  }
  function fixture(
    name: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    seconds: number,
  ) {
    const effect = group(room, x, y, z)
    effect.name = name
    const bounds = new T.Box3().setFromCenterAndSize(effect.position, vec(w, h, d))
    switches.push({ name, effect, bounds, seconds, left: 0 })
    return effect
  }
  // Keep the rattle just beyond the play mat and clear of the residents' paths.
  const x = rattleSide * rattleOffset,
    z = 0.72
  const shaker = item('Star rattle', x, 0.09, z, (parent) => {
    const toy = group(parent)
    toy.scale.setScalar(0.85)
    toy.rotation.y = Math.atan2(-x, 3.15 - z)
    rattle(toy)
  })
  disk(g, plum, x, 0.043, z, 0.3, 0.085)
  disk(g, honey, x, 0.077, z, 0.245, 0.026)
  fixture('Door', 0, 1.16, 3.74, 1.35, 2.31, 0.16, 0)
  return { g, item, fixture, items, switches, shaker }
}
// Swap the play mat's outer toys with the occupants. All of these are
// ordinary movable items, so they get the same throw, outline and cleanup.
function favourites(item: ReturnType<typeof roomBuilder>['item'], x: number) {
  const make = (name: string, build: (g: T.Group) => void) => item(name, x, 0.065, 0.06, build)
  const collection = {
    music: make('Stereo', (g) => {
      box(g, '#ff8b35', 0, 0.185, 0, 0.54, 0.36, 0.23)
      for (const s of [-1, 1]) {
        disk(g, plum, s * 0.137, 0.154, 0.122, 0.103, 0.04).rotation.x = Math.PI / 2
        disk(g, '#fbdf86', s * 0.137, 0.154, 0.148, 0.044, 0.02).rotation.x = Math.PI / 2
        box(g, plum, s * 0.14, 0.41, 0, 0.044, 0.127, 0.044)
      }
      box(g, plum, 0, 0.475, 0, 0.32, 0.045, 0.044)
      box(g, cream, 0, 0.298, 0.12, 0.35, 0.041, 0.02)
    }),
    sport: make('Trophy', (g) => {
      disk(g, plum, 0, 0.043, 0, 0.16, 0.084)
      disk(g, honey, 0, 0.175, 0, 0.052, 0.2)
      ball(g, honey, 0, 0.33, 0, 0.174, 0.16, 0.174)
      disk(g, '#fff1a6', 0, 0.417, 0, 0.185, 0.044)
      for (const s of [-1, 1])
        disk(g, honey, s * 0.166, 0.33, 0, 0.09, 0.04).rotation.x = Math.PI / 2
    }),
    inventor: make('Wind-up robot', (g) => {
      box(g, blue, 0, 0.15, 0, 0.3, 0.28, 0.226)
      box(g, sky, 0, 0.375, 0, 0.43, 0.225, 0.255)
      for (const s of [-1, 1]) {
        ball(g, plum, s * 0.102, 0.38, 0.13, 0.039)
        ball(g, coral, s * 0.19, 0.199, 0, 0.075)
      }
      disk(g, cream, 0, 0.536, 0, 0.014, 0.111)
      ball(g, honey, 0, 0.612, 0, 0.05)
    }),
    garden: make('Sunflower', flower),
    cuddly: make('Teddy', (g) => {
      ball(g, oak, 0, 0.167, 0, 0.172, 0.19, 0.127)
      ball(g, oak, 0, 0.389, 0, 0.21, 0.18, 0.146)
      for (const s of [-1, 1]) {
        ball(g, oak, s * 0.165, 0.519, 0, 0.084)
        ball(g, plum, s * 0.078, 0.414, 0.143, 0.025)
        ball(g, oak, s * 0.159, 0.09, 0.092, 0.092)
      }
      ball(g, cream, 0, 0.347, 0.127, 0.102, 0.069, 0.04)
      ball(g, plum, 0, 0.363, 0.167, 0.025)
    }),
    dino: make('Spotted egg', (g) => {
      ball(g, '#eeffb1', 0, 0.25, 0, 0.204, 0.259, 0.2)
      for (let i = 0; i < 6; i++)
        ball(
          g,
          mint,
          0.176 * Math.sin(i * 1.047),
          0.242 + (i % 2 ? 0.065 : -0.07),
          0.176 * Math.cos(i * 1.047),
          0.053,
        )
    }),
  }
  return (person?: T.Group) => {
    const id = person?.userData.card?.id
    const favourite =
      person?.userData.pack === 'dino'
        ? 'dino'
        : ['clukr', 'garnold', 'fun-bot', 'computer'].includes(id)
          ? 'inventor'
          : ['sky', 'pinki', 'wenda', 'gray'].includes(id)
            ? 'cuddly'
            : ['vineria', 'mr-tree', 'brud'].includes(id)
              ? 'garden'
              : ['raddy', 'tunner'].includes(id)
                ? 'sport'
                : 'music'
    for (const t of Object.values(collection)) t.root.visible = t === collection[favourite] && !!id
  }
}

export function furnish(room: T.Group, plan: FloorPlan) {
  const parts = roomBuilder(room, [], 1, plan)
  const { items, switches, shaker } = parts
  const { rear, extension } = plan
  const third = bedroom(room, rear)
  // Stage furniture, switches and individual movable objects in the same local
  // frame, baking the fixed pieces but keeping grab bounds in room space.
  let g = parts.g
  function area(x = 0, z = 0, turn = false) {
    g = group(parts.g, x, 0, z)
    if (turn) g.rotation.y = Math.PI
  }
  function at(x: number, y: number, z: number) {
    return vec(x, y, z).applyQuaternion(g.quaternion).add(g.position)
  }
  function item(name: string, x: number, y: number, z: number, draw: (g: T.Group) => void) {
    const p = at(x, y, z)
    return parts.item(name, p.x, p.y, p.z, draw)
  }
  function fixture(
    name: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    seconds: number,
  ) {
    const p = at(x, y, z)
    const effect = parts.fixture(name, p.x, p.y, p.z, w, h, d, seconds)
    effect.rotation.y = g.rotation.y
    return effect
  }
  const pillows = [-2.58, 2.58, 0].map((x) =>
    item('Pillow', x, 0.634, -3.23 - rear, (g) => {
      ball(g, cream, 0, 0.15, 0, 0.59, 0.15, 0.32)
      ball(g, '#f9debc', 0, 0.16, 0, 0.602, 0.037, 0.324)
    }),
  )
  const leftToy = favourites(item, -1.57),
    rightToy = favourites(item, 1.57)
  const setToys = (figures: T.Group[]) => {
    leftToy(figures[0])
    rightToy(figures[1])
  }
  for (let i = 1; i < 4; i++)
    item(
      i % 2 ? 'Block' : 'Ball',
      (i - 2) * 0.69,
      0.065,
      i === 2 ? 0.99 : (i % 2) * 0.69 - 0.36,
      (g) => toy(g, i),
    )

  // Reading nook. The coloured spines have individual bands and page blocks.
  for (const y of [1.21, 2.08]) {
    box(g, oak, 3.71, y, 0.08, 0.47, 0.1, 2.08)
    for (const z of [-0.8, 0.95]) box(g, oak, 3.804, y - 0.157, z, 0.217, 0.24, 0.066)
    for (let i = 0; i < 6; i++) {
      const h = 0.39 + ((i * 7 + Number(y > 2)) % 5) * 0.06
      const tint = colours[(i + Number(y > 2) * 3) % colours.length]
      item('Book', 3.69, y + 0.05, -0.758 + i * 0.225, (b) => {
        box(b, cream, 0, h / 2, 0, 0.29, h - 0.034, 0.159)
        box(b, tint, -0.158, h / 2, 0, 0.046, h, 0.205)
        for (const s of [-1, 1]) {
          box(b, tint, 0, h / 2, s * 0.091, 0.335, h, 0.023)
          box(b, cream, -0.184, h / 2 + s * (h / 2 - 0.09), 0, 0.014, 0.032, 0.176)
        }
        box(b, honey, -0.184, h / 2, 0, 0.016, 0.079, 0.079).rotation.x = 0.785
      })
    }
  }
  item('Daisy', 3.665, 1.26, 0.808, (b) => {
    const pot = group(b)
    pot.rotation.y = -Math.PI / 2
    flower(pot)
  })
  item('Piggy bank', 3.67, 2.13, 0.8, (b) => {
    ball(b, '#fe86a6', 0, 0.19, 0, 0.18, 0.184, 0.228)
    ball(b, '#fb547e', -0.17, 0.15, 0, 0.066, 0.059, 0.102)
    for (const s of [-1, 1]) {
      ball(b, plum, -0.16, 0.223, s * 0.067, 0.016)
      ball(b, '#fe86a6', -0.04, 0.34, s * 0.127, 0.046, 0.09, 0.06)
    }
    box(b, plum, 0, 0.373, 0, 0.127, 0.016, 0.029)
  })

  area(-extension)
  if (extension) {
    item('Fruit bowl', -2.29, 0.83, -2.64, (b) => {
      disk(b, mint, 0, 0.09, 0, 0.26, 0.18)
      for (const i of [-1, 0, 1]) ball(b, colours[i + 1], i * 0.13, 0.226, i ? 0 : -0.12, 0.13)
    })
  }
  // Kitchen with a tiled backsplash, wash basin, oven, hob and refrigerator.
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 3; j++)
      box(
        g,
        (i + j) % 2 ? cream : '#ffd28f',
        -3.9,
        1.12 + j * 0.299,
        -0.82 + i * 0.299,
        0.06,
        0.289,
        0.289,
      )
  box(g, mint, -3.5, 0.464, 0.01, 0.835, 0.915, 2.04)
  box(g, cream, -3.5, 0.945, 0.01, 0.912, 0.09, 2.12)
  box(g, '#25506b', -3.067, 0.47, -0.483, 0.06, 0.61, 0.78)
  box(g, '#668096', -3.03, 0.46, -0.48, 0.044, 0.42, 0.59)
  box(g, cream, -2.99, 0.761, -0.483, 0.055, 0.057, 0.72)
  for (const z of [0.295, 0.756]) {
    box(g, '#5fd3b4', -3.071, 0.48, z, 0.039, 0.763, 0.44)
    ball(g, honey, -3.021, 0.724, z, 0.057)
  }
  const stove = fixture('Cooker', -3.5, 0.658, -0.489, 0.96, 1.26, 1.018, 6)
  for (const x of [-3.72, -3.31])
    for (const z of [-0.719, -0.264]) {
      disk(g, plum, x, 1, z, 0.16, 0.023)
      disk(stove, coral, x + 3.5, 0.369, z + 0.489, 0.135, 0.038)
    }
  box(stove, honey, 0.505, -0.209, 0, 0.032, 0.384, 0.563)
  item('Frying pan', -3.39, 1.043, -0.464, (b) => {
    disk(b, plum, 0, 0.037, 0, 0.227, 0.075)
    box(b, plum, 0.301, 0.063, 0, 0.328, 0.067, 0.088)
    ball(b, cream, 0, 0.08, 0, 0.163, 0.019, 0.126)
    ball(b, honey, 0, 0.094, 0, 0.076, 0.043, 0.067)
  })
  box(g, blue, -3.47, 0.998, 0.482, 0.573, 0.031, 0.72)
  box(g, sky, -3.47, 1.015, 0.481, 0.511, 0.024, 0.661)
  disk(g, '#bbcbe4', -3.837, 1.171, 0.475, 0.036, 0.36)
  box(g, '#bbcbe4', -3.685, 1.347, 0.475, 0.361, 0.067, 0.076)
  const tap = fixture('Kitchen tap', -3.51, 1.172, 0.485, 0.84, 0.512, 0.804, 4)
  disk(tap, '#85f7ff', 0, 0.002, 0, 0.027, 0.34)

  const fridge = fixture('Fridge', -3.5, 1.036, 1.545, 0.952, 2.1, 0.956, 6)
  box(g, cream, -3.51, 1.034, 1.545, 0.88, 2.063, 0.957)
  box(g, sky, -3.056, 1.707, 1.545, 0.056, 0.569, 0.858)
  box(g, sky, -3.056, 0.741, 1.545, 0.056, 1.293, 0.858)
  for (const y of [1.116, 1.569]) box(g, cream, -3.004, y, 1.816, 0.07, 0.305, 0.061)
  for (let i = 0; i < 3; i++)
    box(
      g,
      colours[i],
      -3.004,
      1.56 + 0.128 * i,
      1.44 + 0.146 * (i % 2),
      0.062,
      0.121,
      0.132,
    ).rotation.x = i * 0.62
  box(fridge, '#36749d', 0.53, -0.294, 0, 0.09, 1.304, 0.876)
  for (const y of [-0.73, -0.356, 0.013]) {
    box(fridge, cream, 0.591, y, 0, 0.194, 0.046, 0.841)
    for (let i = 0; i < 3; i++)
      disk(fridge, colours[i], 0.59, y + 0.158, i * 0.23 - 0.23, 0.084, 0.247)
  }
  box(fridge, sky, 0.893, -0.294, -0.414, 0.782, 1.293, 0.056)
  box(g, oak, -3.717, 1.96, 0.013, 0.425, 0.107, 1.981)
  for (let i = 0; i < 3; i++)
    item('Cup', -3.648, 2.016, -0.63 + i * 0.46, (b) => {
      disk(b, colours[i], 0, 0.142, 0, 0.136, 0.284)
      disk(b, cream, 0, 0.286, 0, 0.132, 0.013)
      disk(b, plum, 0, 0.296, 0, 0.1, 0.012)
      ball(b, colours[i], 0.013, 0.147, 0.132, 0.046, 0.087, 0.089)
    })
  item('Pear', -3.612, 2.016, 0.763, (b) => {
    ball(b, '#acc644', 0, 0.129, 0, 0.143)
    ball(b, '#acc644', 0, 0.256, 0, 0.083, 0.125, 0.088)
    disk(b, oak, 0, 0.395, 0, 0.02, 0.115)
  })

  area()
  // Sofa, side table, bedside light and television by the entrance.
  box(g, '#663676', -3.298, 0.276, 2.99, 1.076, 0.445, 1.766)
  box(g, '#a75ac2', -3.78, 0.626, 2.99, 0.284, 1.156, 1.766)
  for (const s of [-1, 1]) {
    box(g, '#af6ecc', -3.253, 0.508, 2.99 + s * 0.35, 0.93, 0.223, 0.681)
    box(g, '#8544aa', -3.26, 0.519, 2.99 + s * 0.793, 0.962, 0.63, 0.157)
    item('Cushion', -3.431, 0.619, 2.99 + s * 0.354, (b) => {
      ball(b, s > 0 ? honey : coral, 0, 0.289, 0, 0.147, 0.283, 0.291)
      ball(b, cream, 0.147, 0.29, 0, 0.043)
    })
  }
  disk(g, oak, -2.054, 0.359, 2.436, 0.079, 0.655)
  disk(g, oak, -2.054, 0.07, 2.436, 0.327, 0.081)
  disk(g, '#ffc176', -2.054, 0.698, 2.436, 0.517, 0.088)
  item('Apple', -2.292, 0.745, 2.451, (b) => {
    ball(b, coral, 0, 0.146, 0, 0.154)
    disk(b, oak, 0, 0.303, 0, 0.018, 0.091)
    ball(b, mint, 0, 0.354, 0.059, 0.041, 0.031, 0.072)
  })
  item('Plate', -1.887, 0.743, 2.441, (b) => {
    disk(b, blue, 0, 0.028, 0, 0.232, 0.055)
    disk(b, cream, 0, 0.054, 0, 0.205, 0.019)
  })
  box(g, plum, -1.907, 1.586, 3.802, 1.756, 1.064, 0.151)
  box(g, '#284869', -1.907, 1.586, 3.717, 1.611, 0.901, 0.026)
  const tv = fixture('TV', -1.907, 1.586, 3.713, 1.758, 1.061, 0.181, Infinity)
  box(tv, sky, 0, 0, -0.042, 1.611, 0.901, 0.026)
  for (const s of [-1, 1]) ball(tv, mint, s * 0.39, -0.313, -0.095, 0.409, 0.127, 0.03)
  star(tv, 0, 0.026, -0.128, 0.362)
  area(0, -rear)
  const lamp = fixture('Lamp', -1.249, 1.004, -3.28, 0.565, 0.678, 0.556, Infinity)
  disk(g, oak, -1.249, 0.315, -3.28, 0.335, 0.619)
  disk(g, honey, -1.249, 0.876, -3.28, 0.047, 0.512)
  disk(g, '#ffc060', -1.249, 1.189, -3.28, 0.266, 0.314)
  disk(lamp, '#fffbd1', 0, 0.185, 0, 0.273, 0.326)

  // A tiled washroom with a flushing toilet, sink and shower bath.
  area()
  if (!extension)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++)
        box(
          g,
          (i + j) % 2 ? '#8dddde' : '#eff8f6',
          1.196 + i * 0.493,
          0.008,
          1.186 + j * 0.493,
          0.484,
          0.019,
          0.484,
        )
  if (extension) area(8, 0, true)
  box(g, '#428ab6', 1.318, 0.406, 3.51, 0.72, 0.81, 0.718)
  box(g, cream, 1.318, 0.882, 3.506, 0.804, 0.162, 0.809)
  disk(g, sky, 1.32, 0.975, 3.492, 0.264, 0.026)
  disk(g, '#879fc2', 1.32, 1.135, 3.77, 0.034, 0.384)
  box(g, '#879fc2', 1.32, 1.312, 3.615, 0.062, 0.068, 0.341)
  const basin = fixture('Basin', 1.32, 1.139, 3.466, 0.803, 0.52, 0.807, 4)
  disk(basin, '#96fdff', 0, 0, 0, 0.025, 0.32)
  disk(g, cream, 1.36, 1.99, 3.839, 0.514, 0.065).rotation.x = Math.PI / 2
  disk(g, '#a3dbef', 1.36, 1.99, 3.796, 0.458, 0.037).rotation.x = Math.PI / 2
  box(g, cream, 1.36, 2, 3.77, 0.057, 0.623, 0.027).rotation.z = -0.71
  item('Soap', 1.631, 0.966, 3.27, (b) => ball(b, '#ff87ca', 0, 0.044, 0, 0.065, 0.044, 0.107))
  box(g, cream, 2.281, 0.629, 3.717, 0.688, 1.195, 0.31)
  box(g, sky, 2.281, 1.226, 3.717, 0.14, 0.05, 0.134)
  ball(g, cream, 2.281, 0.341, 3.174, 0.396, 0.347, 0.462)
  disk(g, cream, 2.281, 0.669, 3.174, 0.386, 0.104)
  disk(g, '#579cbf', 2.281, 0.725, 3.174, 0.301, 0.027)
  const flush = fixture('Toilet', 2.281, 0.778, 3.19, 0.803, 1.21, 1.214, 2.3)
  for (let j = 0; j < 5; j++)
    ball(flush, '#dffeff', 0.179 * Math.sin(j * 1.26), j * 0.013, 0.179 * Math.cos(j * 1.26), 0.098)
  area(extension)
  box(g, cream, 3.391, 0.321, 2.649, 1.07, 0.63, 2.326)
  box(g, sky, 3.391, 0.634, 2.649, 0.904, 0.062, 2.145)
  disk(g, '#a2a8bb', 3.844, 1.43, 2.06, 0.048, 1.71)
  box(g, '#a2a8bb', 3.623, 2.29, 2.06, 0.51, 0.086, 0.078)
  disk(g, cream, 3.403, 2.238, 2.06, 0.18, 0.08)
  const shower = fixture('Shower', 3.398, 1.445, 2.062, 0.999, 1.964, 1.201, 5)
  for (let i = 0; i < 7; i++)
    disk(shower, '#94fbff', 0.12 * Math.sin(i * 0.897), 0, 0.12 * Math.cos(i * 0.897), 0.015, 1.541)
  item('Rubber duck', 3.366, 0.67, 2.762, (b) => {
    ball(b, honey, 0, 0.128, 0, 0.157, 0.125, 0.216)
    ball(b, '#ffdc51', -0.09, 0.291, 0, 0.135)
    ball(b, '#f67035', -0.213, 0.267, 0, 0.077, 0.036, 0.084)
    for (const s of [-1, 1]) ball(b, plum, -0.145, 0.314, s * 0.116, 0.019)
  })
  for (const sw of switches) bake(sw.effect)
  bake(parts.g)
  return { items, setToys, third, extraPillow: pillows[2], shaker, switches }
}

// The same footprints stop walkers and support dropped belongings.
export function floor(x: number, z: number, third: boolean, margin = 0, plan?: FloorPlan) {
  const extension = plan?.extension ?? 0
  const kitchenX = x + extension
  if (kitchenX < -3.043 + margin && z >= -1.04 - margin && z < 1.06 + margin) return 1.045
  if (kitchenX < -3.03 + margin && z >= 1.06 - margin && z < 2.07 + margin) return 2.07
  if (extension && x < -4) {
    if (Math.hypot(x + 5.69, z + 2.64) < 0.84 + margin) return 0.83
    if (Math.hypot(Math.abs(x + 5.69) - 1.14, z + 2.64) < 0.27 + margin) return 0.516
    return 0.022
  }
  if (extension && x > 4) {
    if (z < 0) {
      if (x > 6.24 - margin && z < -3.083 + margin) return 0.97
      if (x > 5.31 - margin && x < 6.13 + margin && z < -2.69 + margin) return 0.736
    } else {
      if (x > 6.22 - margin && z > 1.46 - margin) return 0.668
      if (z > 3.59 - margin && x < 7.1 + margin) return 2.77
    }
    return 0.055
  }
  const bedZ = z + (plan?.rear ?? 0)
  if (bedZ < -1.1 + margin && (Math.abs(x) > 1.8 - margin || (third && Math.abs(x) < 0.8 + margin)))
    return 0.75
  if (Math.hypot(x + 1.249, bedZ + 3.28) < 0.335 + margin) return 1.38
  if (x < -2.73 + margin && z >= 2.07 - margin) return 0.628
  if (Math.hypot(x + 2.054, z - 2.436) < 0.517 + margin) return 0.747
  if (!extension) {
    if (x > 0.905 - margin && z > 3.083 - margin && x < 1.76 + margin) return 0.97
    if (x > 1.87 - margin && x < 2.69 + margin && z > 2.693 - margin) return 0.736
    if (x > 2.824 - margin && z > 1.46 - margin) return 0.668
  }
  return x * x + z * z < 3.85 ? 0.065 : 0
}
