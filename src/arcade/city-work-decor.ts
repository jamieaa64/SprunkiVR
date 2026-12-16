import type { Group } from 'three'
import { bake, box, disk, ball, group, cone, vec } from './common'
import { roomBuilder, flower, type RoomKind } from './city-house-decor'

export type Workplace = Exclude<RoomKind, 'home'>
type Builder = ReturnType<typeof roomBuilder>
const cream = '#fff4d8',
  ink = '#2e314a',
  gold = '#ffbb38',
  cherry = '#e93b5c',
  mint = '#22b89c',
  blue = '#4562d5',
  wood = '#ac674c',
  pink = '#ff92b8'
const rainbow = [cherry, gold, mint, blue, pink]
const top = 0.91

// Keep the shared workspace clear for the team and cleanup runs. The same
// measurements support loose props on the counter and block the player.
export function workFloor(x: number, z: number, kind: Workplace, margin = 0) {
  if (z < -2.62 + margin && Math.abs(x) < 3.71 + margin) return top
  if (Math.abs(x) > 3.02 - margin && Math.abs(z) < 1.7 + margin) return top
  if (Math.abs(x) > 1.45 - margin && Math.abs(x) < 3.55 + margin && z > 3.02 - margin) return top
  if (kind === 'shop') return Math.hypot(x, z) < 1.98 ? 0.065 : 0.027
  return Math.abs(x) < 2.15 && Math.abs(z) < 1.7 ? 0.065 : 0
}

function counter(
  g: Group,
  x: number,
  z: number,
  width: number,
  depth: number,
  tint: string,
  trim: string,
) {
  const c = group(g, x, 0, z)
  box(c, tint, 0, 0.45, 0, width - 0.09, 0.81, depth - 0.09)
  box(c, trim, 0, 0.1, 0, width - 0.07, 0.12, depth - 0.07)
  box(c, trim, 0, top - 0.114, 0, width - 0.024, 0.067, depth - 0.024)
  box(c, cream, 0, top - 0.055, 0, width, 0.11, depth)
  const along = width > depth
  for (let i = -1; i <= 1; i++) {
    const panel = group(c, 0, 0.445, 0)
    panel.rotation.y = along ? (z < 0 ? 0 : Math.PI) : x > 0 ? -Math.PI / 2 : Math.PI / 2
    const w = Math.max(width, depth) / 3,
      d = Math.min(width, depth) / 2
    box(panel, trim, i * w, 0, d - 0.048, w - 0.125, 0.443, 0.025)
    box(panel, tint, i * w, 0, d - 0.036, w - 0.171, 0.392, 0.025)
    box(panel, gold, i * w, 0.08, d, 0.19, 0.044, 0.079)
  }
}

function skyline(g: Group, x: number, w: number) {
  const frame = group(g, x, 1.91, -3.846)
  box(frame, cream, 0, 0, 0, w + 0.18, 1.92, 0.12)
  box(frame, '#74c6fb', 0, 0, 0.072, w, 1.75, 0.051)
  if (x > 0) disk(frame, '#ffef9b', w * 0.26, 0.492, 0.111, 0.24, 0.024).rotation.x = Math.PI / 2
  else {
    for (const i of [-1, 0, 1])
      ball(frame, '#e3f4ff', w * 0.243 + i * 0.182, 0.36, 0.142, 0.205, i ? 0.083 : 0.132, 0.036)
  }
  for (const i of [-1, 0, 1])
    ball(frame, '#fffdfc', -w * 0.23 + i * 0.21, 0.46, 0.157, 0.226, i ? 0.094 : 0.166, 0.041)
  for (let i = 0; i < 7; i++) {
    const h = 0.32 + ((i * 5 + (x > 0 ? 2 : 0)) % 7) * 0.105
    const left = (w * (i - 3)) / 7
    box(frame, i % 2 ? '#7696d3' : '#6878c4', left, -0.874 + h / 2, 0.129, w / 7 - 0.022, h, 0.048)
    for (let j = 0; j < 3; j++)
      box(frame, '#b5edff', left, -0.96 + h - j * 0.094, 0.159, w * 0.083, 0.045, 0.02)
  }
  for (const s of [-1, 1]) box(frame, cream, w * 0.164 * s, 0, 0.199, 0.054, 1.79, 0.079)
  box(frame, cream, 0, 0.227, 0.204, w, 0.057, 0.093)
}

function mug(g: Group, tint: string) {
  disk(g, tint, 0, 0.144, 0, 0.144, 0.285)
  disk(g, cream, 0, 0.283, 0, 0.145, 0.031)
  disk(g, '#71423d', 0, 0.3, 0, 0.118, 0.018)
  for (const y of [0.071, 0.219]) box(g, tint, 0.176, y, 0, 0.145, 0.04, 0.043)
  box(g, tint, 0.237, 0.145, 0, 0.04, 0.185, 0.043)
}
function loaf(g: Group) {
  ball(g, '#ce7035', 0, 0.132, 0, 0.338, 0.132, 0.172)
  ball(g, '#ffa843', 0, 0.191, 0, 0.327, 0.142, 0.17)
  for (let i = -1; i <= 1; i++)
    ball(g, '#ffe4a3', i * 0.142, 0.32 - 0.018 * i * i, 0, 0.026, 0.024, 0.104).rotation.y = 0.34
}
function cake(g: Group, tint: string) {
  disk(g, '#f89847', 0, 0.118, 0, 0.166, 0.231)
  disk(g, tint, 0, 0.132, 0, 0.17, 0.07)
  ball(g, tint, 0, 0.235, 0, 0.198, 0.094, 0.2)
  ball(g, cream, 0, 0.304, 0, 0.126, 0.087, 0.128)
  ball(g, cherry, 0, 0.398, 0, 0.068)
}
function oven({ g, fixture }: Builder) {
  box(g, cherry, 1.9, 1.376, -3.35, 1.44, 0.94, 0.754)
  box(g, ink, 1.9, 1.308, -2.942, 1.277, 0.577, 0.077)
  for (const s of [-1, 1])
    disk(g, cream, 1.9 + s * 0.47, 1.716, -2.903, 0.092, 0.1).rotation.x = Math.PI / 2
  box(g, gold, 1.9, 1.584, -2.824, 1.302, 0.077, 0.156)
  const hot = fixture('Oven', 1.9, 1.376, -3.35, 1.48, 0.955, 0.94, 7)
  box(hot, '#ff8348', 0, -0.081, 0.457, 1.168, 0.466, 0.034)
  const bread = group(hot, 0, -0.239, 0.503)
  loaf(bread)
  for (let i = -1; i <= 1; i++) box(hot, cream, i * 0.071, 0.352, 0.423, 0.036, 0.079, 0.036)
}
function bakery(builder: Builder) {
  const { g, item, fixture } = builder
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++)
      box(
        g,
        (x + z) % 2 ? '#ffd8b0' : cream,
        (x - 4.5) * 0.8,
        0.013,
        (z - 4.5) * 0.8,
        0.795,
        0.027,
        0.795,
      )
  for (const [i, tint] of [cherry, cream, '#ffac61'].entries())
    disk(g, tint, 0, 0.036 + i * 0.011, 0, 1.98 - i * 0.13, 0.014)
  // Scalloped bakery awning, with a giant frosted cupcake on the shop sign.
  for (let i = -7; i <= 7; i++) {
    const color = i % 2 ? cherry : cream
    const x = i * 0.52
    box(g, color, x, 3.11, -3.42, 0.518, 0.134, 1.159).rotation.x = 0.391
    box(g, color, x, 2.849, -2.912, 0.518, 0.214, 0.135)
    ball(g, color, x, 2.747, -2.911, 0.255, 0.144, 0.068)
  }
  for (const side of [-1, 1]) skyline(g, side * 2.355, 2.438)
  for (const [i, tint] of [wood, gold, cream].entries())
    disk(g, tint, 0, 2.064, -3.249 + i * 0.062, 0.764 - i * 0.067, 0.088).rotation.x = Math.PI / 2
  const cupcake = group(g, 0, 1.606, -3.041)
  cake(cupcake, pink)
  cupcake.scale.setScalar(1.945)
  // Cash register and its sliding coin tray.
  box(g, mint, -1.9, 1.131, -3.209, 0.936, 0.445, 0.702)
  box(g, ink, -1.9, 1.081, -2.85, 0.795, 0.161, 0.05)
  box(g, cream, -1.9, 1.421, -3.283, 0.914, 0.346, 0.334)
  box(g, ink, -1.9, 1.439, -3.093, 0.701, 0.192, 0.068)
  for (let i = 0; i < 5; i++) box(g, rainbow[i], -2.218 + i * 0.159, 1.372, -2.976, 0.123, 0.063, 0.119)
  const drawer = fixture('Till', -1.9, 1.224, -3.201, 1.025, 0.723, 0.832, 4)
  box(drawer, ink, 0, -0.164, 0.549, 0.786, 0.13, 0.432)
  for (let i = -1; i <= 1; i++) {
    disk(drawer, gold, i * 0.226, -0.094, 0.57, 0.091, 0.027)
    box(drawer, '#56fc9a', i * 0.139, 0.206, 0.152, 0.092, 0.087, 0.037)
  }
  oven(builder)
  item('Loaf', -2.983, top, -3.056, loaf)
  item('Croissant bag', -0.891, top, -3.29, (b) => {
    box(b, '#eeb269', 0, 0.274, 0, 0.458, 0.548, 0.324)
    box(b, wood, 0, 0.536, 0, 0.474, 0.079, 0.337)
    box(b, cream, 0, 0.276, 0.168, 0.316, 0.207, 0.024)
    ball(b, wood, 0, 0.276, 0.191, 0.109, 0.05, 0.022)
  })
  for (const i of [-1, 1]) item('Cupcake', i * 0.354, top, -2.964, (b) => cake(b, i < 0 ? pink : mint))
  item('Cocoa', 3.054, top, -3.014, (b) => mug(b, cherry))
  // Individually stocked pantry shelves and movable produce.
  for (const [shelf, y] of [top, 1.635, 2.363].entries()) {
    if (shelf) box(g, wood, -3.588, y - 0.05, 0, 0.679, 0.1, 3.195)
    for (let k = 0; k < 5; k++) {
      const z = (k - 2) * 0.603
      const tint = rainbow[(k + shelf) % 5]
      item(shelf === 0 ? 'Cupcake' : shelf === 1 ? 'Jam' : 'Flour', -3.5, y, z, (b) => {
        if (!shelf) return cake(b, tint)
        if (shelf === 1) {
          disk(b, tint, 0, 0.204, 0, 0.197, 0.402)
          disk(b, cream, 0, 0.198, 0, 0.201, 0.13)
          disk(b, gold, 0, 0.43, 0, 0.208, 0.053)
        } else {
          box(b, cream, 0, 0.248, 0, 0.298, 0.496, 0.387)
          box(b, tint, 0, 0.47, 0, 0.321, 0.063, 0.403)
          box(b, tint, 0, 0.18, 0, 0.311, 0.082, 0.394)
        }
      })
    }
  }
  const scale = group(g, 3.477, top, 0)
  disk(scale, cherry, 0, 0.195, 0, 0.294, 0.388)
  disk(scale, cream, -0.311, 0.233, 0, 0.191, 0.069).rotation.z = Math.PI / 2
  disk(scale, ink, 0, 0.416, 0, 0.397, 0.073)
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.59
    box(
      scale,
      ink,
      -0.349,
      0.233 + 0.159 * Math.cos(a),
      0.159 * Math.sin(a),
      0.019,
      0.037,
      0.014,
    ).rotation.x = a
  }
  disk(scale, ink, -0.349, 0.233, 0, 0.018, 0.032).rotation.z = Math.PI / 2
  const weigh = fixture('Scales', 3.477, 1.119, 0, 0.921, 0.572, 0.896, 4)
  box(weigh, ink, -0.359, 0.054, 0.021, 0.028, 0.142, 0.028).rotation.x = 0.49
  disk(weigh, gold, 0, 0.251, 0, 0.399, 0.024)
  for (let i = 0; i < 4; i++) {
    item('Apple', 3.483, top, [-1.282, -0.805, 0.805, 1.282][i], (b) => {
      ball(b, i % 2 ? cherry : '#8ed84a', 0, 0.172, 0, 0.183)
      disk(b, wood, 0, 0.36, 0, 0.025, 0.129)
      ball(b, mint, 0.064, 0.387, 0, 0.09, 0.03, 0.06)
    })
  }
}

function folder(g: Group, tint: string) {
  box(g, cream, 0, 0.309, 0, 0.347, 0.618, 0.18)
  for (const s of [-1, 1]) box(g, tint, 0, 0.31, s * 0.094, 0.358, 0.62, 0.024)
  box(g, tint, 0, 0.31, 0, 0.378, 0.61, 0.146)
  box(g, cream, 0, 0.403, 0, 0.39, 0.142, 0.106)
  disk(g, ink, 0.193, 0.13, 0, 0.044, 0.032).rotation.z = Math.PI / 2
}
function pencil(g: Group, tint: string) {
  disk(g, tint, 0, 0.321, 0, 0.043, 0.642)
  disk(g, '#d1e5f4', 0, 0.064, 0, 0.05, 0.056)
  disk(g, pink, 0, 0.024, 0, 0.044, 0.049)
  cone(g, '#f9c085', 0, 0.682, 0, 0.044, 0.106)
  cone(g, ink, 0, 0.731, 0, 0.014, 0.036)
}

function office({ g, item, fixture }: Builder) {
  for (const [i, tint] of [ink, mint, '#4c95d2'].entries())
    box(g, tint, 0, 0.009 + i * 0.022, 0, 4.3 - i * 0.18, 0.024, 3.4 - i * 0.18)
  for (const side of [-1, 1]) skyline(g, side * 1.77, 3.12)
  // A bold clock and a pair of schoolhouse pendants above the desks.
  const clock = group(g, 0, 2.645, -3.44)
  for (const [i, tint] of [ink, gold, cream].entries())
    disk(clock, tint, 0, 0, i * 0.053, 0.501 - i * 0.041, 0.089).rotation.x = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(
      clock,
      ink,
      0.347 * Math.sin(a),
      0.347 * Math.cos(a),
      0.163,
      0.023,
      i % 3 ? 0.055 : 0.084,
      0.03,
    ).rotation.z = -a
  }
  box(clock, ink, -0.084, 0.073, 0.192, 0.037, 0.251, 0.031).rotation.z = 0.861
  box(clock, ink, 0.102, 0.093, 0.195, 0.032, 0.312, 0.033).rotation.z = -0.836
  ball(clock, cherry, 0, 0, 0.218, 0.05)
  for (const s of [-1, 1]) {
    const x = 2.047 * s
    disk(g, ink, x, 3.14, -2.44, 0.022, 0.72)
    cone(g, gold, x, 2.777, -2.44, 0.369, 0.34)
    ball(g, cream, x, 2.599, -2.44, 0.214, 0.113, 0.214)
  }
  // Workstation, patterned keyboard, mouse and multicolour equaliser.
  disk(g, ink, -1.9, 0.964, -3.308, 0.339, 0.107)
  box(g, ink, -1.9, 1.22, -3.309, 0.175, 0.5, 0.134)
  box(g, ink, -1.9, 1.594, -3.3, 1.58, 0.934, 0.142)
  box(g, '#364b82', -1.9, 1.594, -3.22, 1.462, 0.805, 0.032)
  const screen = fixture('Computer', -1.9, 1.594, -3.3, 1.63, 0.977, 0.221, 10)
  box(screen, '#202540', 0, 0, 0.103, 1.461, 0.804, 0.033)
  for (let i = 0; i < 11; i++) {
    const h = 0.174 + 0.486 * Math.pow(Math.sin(i * 0.69 + 0.4), 2)
    box(screen, rainbow[i % 5], (i - 5) * 0.125, h / 2 - 0.33, 0.129, 0.084, h, 0.036)
  }
  item('Keyboard', -1.9, top, -2.847, (b) => {
    box(b, ink, 0, 0.05, 0, 0.969, 0.1, 0.307)
    for (let k = -4; k < 5; k++)
      for (let j = -1; j <= 1; j++)
        box(b, j === 1 ? mint : cream, k * 0.099, 0.113, j * 0.085, 0.08, 0.031, 0.065)
  })
  item('Mouse', -1.18, top, -2.876, (b) => {
    ball(b, blue, 0, 0.068, 0, 0.102, 0.068, 0.157)
    box(b, cream, 0, 0.13, -0.04, 0.021, 0.031, 0.09)
  })
  item('Mug', -2.977, top, -3.026, (b) => mug(b, gold))
  // Drafting desk with a hinged lamp and a removable stack of plans.
  const lamp = group(g, 1.9, top, -3.222)
  disk(lamp, blue, 0.264, 0.051, 0, 0.266, 0.102)
  box(lamp, ink, 0.366, 0.41, 0, 0.061, 0.779, 0.074).rotation.z = -0.39
  box(lamp, ink, 0.254, 0.844, 0, 0.061, 0.611, 0.074).rotation.z = 1.142
  cone(lamp, blue, 0, 0.835, 0, 0.305, 0.35)
  ball(lamp, gold, 0, 1.013, 0, 0.078)
  const light = fixture('Desk lamp', 1.9, 1.466, -3.222, 1.19, 1.161, 0.657, 9)
  ball(light, '#fffaa3', 0, 0.101, 0, 0.191, 0.142, 0.19)
  disk(light, '#ffeb8e', 0, -0.547, 0, 0.38, 0.012)
  item('Plans', 1.68, top, -2.929, (b) => {
    box(b, cream, 0, 0.05, 0, 1, 0.101, 0.58)
    for (let k = -2; k <= 2; k++)
      box(b, blue, k * 0.172, 0.104, 0, 0.105, 0.012, 0.193 + 0.075 * (k + 2))
  })
  item('Daisy', 3.026, top, -3.222, flower)
  item('Mug', -0.497, top, -3.019, (b) => mug(b, cherry))
  // Drawing board with bright pinned colour swatches.
  box(g, ink, -3.813, 1.971, 0, 0.197, 1.533, 2.884)
  box(g, cream, -3.699, 1.971, 0, 0.081, 1.408, 2.753)
  for (const k of [-1, 0, 1]) {
    const card = group(g, -3.623, 1.984, k * 0.817)
    card.rotation.x = k === 0 ? -0.083 : 0.066
    box(card, '#a3e9ee', 0, 0, 0, 0.058, 0.94, 0.68)
    disk(card, rainbow[k + 1], 0.043, 0.032, 0, 0.235, 0.034).rotation.z = Math.PI / 2
    ball(card, cherry, 0.055, 0.399, 0, 0.059)
  }
  for (let i = 0; i < 6; i++)
    item('Folder', -3.471, top, -1.334 + 0.236 * i, (b) => folder(b, rainbow[i % 5]))
  box(g, ink, -3.403, top + 0.062, 0.838, 0.33, 0.123, 1.144)
  for (let i = 0; i < 5; i++)
    item('Pencil', -3.403, top + 0.121, 0.424 + i * 0.207, (b) => pencil(b, rainbow[i]))
  // A visible printout with a drawing comes out of the printer on tap.
  box(g, blue, 3.483, 1.139, 0, 0.65, 0.456, 1.023)
  box(g, ink, 3.143, 1.09, 0, 0.048, 0.13, 0.839)
  box(g, cream, 3.709, 1.52, 0, 0.072, 0.544, 0.767)
  box(g, ink, 3.51, 1.38, 0, 0.526, 0.092, 1.043)
  ball(g, mint, 3.118, 1.257, 0.37, 0.041)
  const paper = fixture('Printer', 3.444, 1.264, 0, 0.82, 0.84, 1.102, 6)
  box(paper, cream, -0.693, -0.19, 0, 0.742, 0.031, 0.723)
  disk(paper, gold, -0.715, -0.167, 0, 0.223, 0.031)
  for (const i of [-1, 1]) disk(paper, ink, -0.648, -0.145, i * 0.086, 0.029, 0.026)
  for (let i = -2; i <= 2; i++) ball(paper, ink, -0.829 + i * i * 0.011, -0.143, i * 0.039, 0.023)
  for (const side of [-1, 1])
    item('Ink pot', 3.474, top, side * 1.136, (b) => {
      disk(b, ink, 0, 0.142, 0, 0.181, 0.283)
      disk(b, side === 1 ? mint : pink, 0, 0.123, 0, 0.185, 0.136)
      disk(b, ink, 0, 0.301, 0, 0.104, 0.084)
    })
}

export function furnishWork(room: Group, kind: Workplace) {
  const shop = kind === 'shop'
  const builder = roomBuilder(
    room,
    vec(-1.07, 0.065, 1.14),
    shop ? ['#ffc2a5', '#ffd77c'] : ['#a5daee', '#5f92b8'],
  )
  const { g, item, items, switches, shaker } = builder
  g.name = 'Workplace'
  const tint = shop ? cherry : blue,
    trim = shop ? wood : ink
  counter(g, 0, -3.262, 7.42, 1.284, tint, trim)
  for (const side of [-1, 1]) {
    counter(g, side * 3.472, 0, 0.904, 3.4, tint, trim)
    counter(g, side * 2.5, 3.47, 2.1, 0.9, tint, trim)
    skylineAtDoor(g, side)
    item('Daisy', side * 3.08, top, 3.398, flower)
    item('Tea', side * 2.507, top, 3.38, (b) => mug(b, side === 1 ? gold : mint))
    item('Loaf', side * 1.932, top, 3.365, loaf)
  }
  if (shop) bakery(builder)
  else office(builder)
  for (const sw of switches) bake(sw.effect)
  bake(g)
  return { items, switches, shaker }
}
function skylineAtDoor(g: Group, side: number) {
  const back = group(g)
  back.rotation.y = Math.PI
  skyline(back, side * 2.5, 2.03)
}
