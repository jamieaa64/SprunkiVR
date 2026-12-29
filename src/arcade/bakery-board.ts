import { pieces } from './pieces'
import * as T from 'three'
import { icon } from './bakery-icons'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { bake, ball, box, disk, group, vec } from './common'
import { candy, cutter, icing, shapes, sweets } from './bakery-art'

const cream = '#fff6de',
  ink = '#56223b',
  mint = '#22b9b3'
export function plaque(w: number, h: number, fill: string, text: string, illustrated = false) {
  const canvas = document.createElement('canvas')
  canvas.height = 160
  canvas.width = Math.round((160 * w) / h)
  const c = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.25 }),
  )
  function write(label: string, tint = fill, phase = 0) {
    const width = canvas.width
    c.clearRect(0, 0, width, 160)
    c.beginPath()
    c.roundRect(6, 6, width - 12, 148, 52)
    c.fillStyle = tint
    c.strokeStyle = ink
    c.lineWidth = 11
    c.fill()
    c.stroke()
    c.fillStyle = ink
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 96px Fredoka,sans-serif'
    if (illustrated) icon(c, label, phase)
    else if (label === 'Help wanted') {
      c.font = '700 72px Fredoka,sans-serif'
      c.fillText('Help', width / 2, 49, width - 40)
      c.fillStyle = '#d5345f'
      c.fillText('wanted', width / 2, 113, width - 40)
    } else c.fillText(label, width / 2, 82, width - 40)
    map.needsUpdate = true
  }
  write(text)
  return { mesh, write }
}
export function helpWanted(room: T.Group) {
  const { mesh } = plaque(2.29, 1.05, '#fff0bc', 'Help wanted')
  mesh.name = 'Help wanted sign'
  mesh.position.set(0, 2.04, -2.89)
  room.add(mesh)
  const g = group(room, 0, 2.67, -2.82)
  g.name = 'Bakery emblem'
  disk(g, '#ed4273', 0, 0, 0, 0.18, 0.18)
  for (let i = 0; i < 3; i++)
    ball(
      g,
      i % 2 ? '#ff83a4' : '#fff0b2',
      0,
      0.104 + i * 0.066,
      0,
      0.21 - 0.046 * i,
      0.073,
      0.18 - 0.04 * i,
    )
  ball(g, '#ff264f', 0, 0.299, 0, 0.057)
  bake(g)
}
function slab(
  g: T.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  colour: string,
) {
  const mesh = new T.Mesh(
    new RoundedBoxGeometry(w, h, d, 2, Math.min(0.084, h * 0.43)),
    new T.MeshStandardMaterial({ color: colour }),
  )
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}
function table(parent: T.Group, compact: boolean) {
  const g = group(parent)
  const width = compact ? 3.35 : 5.55,
    depth = compact ? 6.05 : 3.57,
    center = compact ? 0.38 : 0
  slab(g, width, 0.24, depth, 0, -0.16, center, '#bc603e')
  slab(g, width, 0.132, depth, 0, -0.076, center, '#ffbe74')
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      box(g, '#a4513a', x * (width / 2 - 0.29), -0.8, center + z * (depth / 2 - 0.27), 0.29, 1.19, 0.29)
  const nx = compact ? 12 : 20,
    nz = compact ? 20 : 12
  const dx = (width - 0.14) / nx,
    dz = (depth - 0.14) / nz
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      box(
        g,
        ['#fff1cf', '#ffd4ad', '#fdb493'][(i % 2) + (j % 2)],
        (i - (nx - 1) / 2) * dx,
        -0.01,
        center + (j - (nz - 1) / 2) * dz,
        dx,
        0.02,
        dz,
      )
    }
  // Colour-coded storage trays, with a lip around the bowls.
  function rack(x: number, z: number, w: number, d: number, tint: string) {
    slab(g, w, 0.094, d, x, 0.05, z, tint)
    slab(g, w - 0.052, 0.079, d - 0.055, x, 0.071, z, cream)
  }
  if (compact) {
    rack(0, 1.95, 2.71, 1.32, mint)
    rack(0.47, -1.89, 2.13, 0.63, '#e35371')
  } else {
    rack(-1.9, -0.07, 1.42, 2.44, mint)
    rack(1.9, -0.77, 1.42, 1.02, '#e35371')
    rack(1.9, 0.532, 1.42, 1.27, '#f79a3c')
  }
  return bake(g)
}
export function* counter(root: T.Group) {
  // Only build the second countertop if this session changes orientation.
  let wide: T.Group | undefined, tall: T.Group | undefined
  const plate = group(root)
  disk(plate, '#15778a', 0, 0.046, 0, 1.148, 0.085)
  disk(plate, mint, 0, 0.085, 0, 1.157, 0.049)
  disk(plate, cream, 0, 0.101, 0, 1.068, 0.016)
  disk(plate, '#e5bf99', 0, 0.11, 0, 0.909, 0.004)
  for (let i = 0; i < 48; i++) {
    const angle = (i * Math.PI) / 24
    ball(plate, cream, 1.107 * Math.sin(angle), 0.109, 1.107 * Math.cos(angle), 0.019, 0.01, 0.019)
  }
  bake(plate)
  yield
  const candies = yield* pieces(sweets.length, candy)
  const cutters = yield* pieces(shapes.length, cutter)
  const controls: { id: string; node: T.Group; w: number; d: number; h: number }[] = []
  function control(id: string, w: number, d: number, h: number) {
    const node = group(root)
    node.name = id
    controls.push({ id, node, w, d, h })
    return node
  }
  yield
  const pots = icing.map((colour, i) => {
    const g = control('colour' + i, 0.426, 0.422, 0.13)
    disk(g, '#954952', 0, 0.025, 0, 0.182, 0.046)
    disk(g, cream, 0, 0.077, 0, 0.193, 0.097)
    disk(g, colour, 0, 0.121, 0, 0.169, 0.022)
    ball(g, colour, 0, 0.126, 0, 0.17, 0.063, 0.17)
    ball(g, '#fff7df', -0.059, 0.178, 0.006, 0.034, 0.01, 0.018)
    return bake(g)
  })
  yield
  const servings = candies.map((sweet, i) => {
    const g = control('sweet' + i, 0.423, 0.429, 0.107)
    disk(g, '#df7282', 0, 0.028, 0, 0.18, 0.045)
    disk(g, '#ffebd8', 0, 0.051, 0, 0.18, 0.035)
    disk(g, '#ffc2b1', 0, 0.071, 0, 0.145, 0.011)
    const m = sweet.clone()
    m.position.y = 0.079
    m.scale.setScalar(1.06)
    g.add(m)
    return bake(g)
  })
  yield
  const tools = cutters.map((c, i) => {
    const g = control('cut' + i, 0.604, 0.585, 0.07)
    c.scale.setScalar(0.249)
    g.add(c)
    return g
  })
  yield
  const sizes = [0.05, 0.126].map((r, i) => {
    const g = control(i ? 'big' : 'small', 0.505, 0.38, 0.09)
    disk(g, '#a15a49', 0, 0.052, 0, 0.176, 0.067)
    disk(g, '#ffe4a5', 0, 0.09, 0, 0.167, 0.034)
    disk(g, ink, 0, 0.111, 0, r, 0.017)
    return bake(g)
  })
  yield
  const labels = ['Back', 'Cupcake', 'Biscuit', 'Undo', 'Clear', 'Send']
  const buttons = yield* pieces(labels.length, i => {
    const text = labels[i]
    const w = [0.63, 0.879, 0.785, 0.608, 0.608, 0.827][i]
    const node = control(text.toLowerCase(), w, 0.405, 0.127)
    const sign = plaque(w, 0.357, ['#ffa6aa', cream, cream, cream, cream, '#56eca3'][i], text, true)
    slab(node, w - 0.009, 0.106, 0.323, 0, 0.064, 0, ink)
    sign.mesh.rotation.x = -Math.PI / 2
    sign.mesh.position.y = 0.12
    node.add(sign.mesh)
    return { node, sign, text }
  })
  let hovering = '',
    phase = 0
  function hover(id: string) {
    if (id === hovering) return
    const old = buttons.find((b) => b.node.name === hovering)
    if (old) {
      old.sign.write(old.text)
      old.node.position.y = 0
    }
    hovering = id
    phase = 0
  }
  function animate(dt: number) {
    const active = buttons.find((b) => b.node.name === hovering)
    if (!active) return
    const frame = Math.floor(phase * 28)
    phase = (phase + dt * 0.87) % 1
    active.node.position.y = 0.045 + 0.025 * Math.sin(phase * Math.PI)
    if (frame !== Math.floor(phase * 28)) active.sign.write(active.text, '#ffe991', phase)
  }
  const ring = new T.Mesh(
    new T.TorusGeometry(0.2, 0.025, 8, 36),
    new T.MeshBasicMaterial({ color: '#ffda19' }),
  )
  ring.rotation.x = Math.PI / 2
  const sizeRing = ring.clone()
  root.add(ring, sizeRing)
  const speech = plaque(1.25, 0.35, '#fff195', 'Hello!')
  root.add(speech.mesh)
  yield
  const hand = group(root)
  hand.name = 'Held cutter'
  function layout(compact: boolean) {
    if (compact) tall ??= table(root, true)
    else wide ??= table(root, false)
    if (wide) wide.visible = !compact
    if (tall) tall.visible = compact
    pots.forEach((g, i) =>
      g.position.set(
        compact ? ((i % 6) - 2.5) * 0.436 : -1.9 + ((i % 3) - 1) * 0.442,
        0.113,
        compact ? 1.946 + 0.43 * Math.floor(i / 6) : -1.028 + 0.46 * Math.floor(i / 3),
      ),
    )
    servings.forEach((g, i) =>
      g.position.set(
        compact ? (i - 2.5) * 0.436 : 1.9 + ((i % 3) - 1) * 0.442,
        0.113,
        compact ? 1.51 : -1 + 0.454 * Math.floor(i / 3),
      ),
    )
    tools.forEach((g, i) =>
      g.position.set(
        compact ? 0.47 + (i - 1.5) * 0.518 : 1.9 + ((i % 2) - 0.5) * 0.647,
        0.112,
        compact ? -1.89 : 0.236 + 0.594 * Math.floor(i / 2),
      ),
    )
    sizes.forEach((g, i) =>
      g.position.set(
        compact ? 0.719 + i * 0.473 : -2.21 + i * 0.61,
        compact ? 0.004 : 0.113,
        compact ? -2.38 : 0.888,
      ),
    )
    buttons.forEach(({ node: g }, i) => {
      g.scale.setScalar(compact ? 0.95 : 1)
      if (compact)
        g.position.set(
          [-0.94, -0.92, -0.055, -0.29, 0.354, 1.078][i],
          0,
          i === 1 || i === 2 ? -2.38 : 2.9,
        )
      else g.position.set([-2.025, -1.209, -0.319, 0.461, 1.132, 1.916][i], 0, 1.42)
    })
    speech.mesh.position.set(compact ? 0.27 : 0.14, compact ? 1.12 : 1.162, compact ? -2.62 : -1.54)
  }
  function highlight(colour: number, sweet: number, large: boolean) {
    ring.position.copy((sweet < 0 ? pots[colour] : servings[sweet]).position)
    ring.position.y += sweet < 0 ? 0.127 : 0.079
    sizeRing.visible = sweet < 0
    sizeRing.position.copy(sizes[large ? 1 : 0].position)
    sizeRing.position.y += 0.101
  }
  // Rectangle footprints make the openings of hollow cutters grabbable too.
  const point = vec(),
    cherryCenter = vec()
  function pick(ray: T.Ray) {
    if (ray.direction.y >= 0) return
    // The cherry stands above the rim. Hitting the fruit itself should
    // select it even when viewed from a low angle in the headset.
    cherryCenter.copy(servings[1].position)
    cherryCenter.y += 0.225
    if (ray.distanceSqToPoint(cherryCenter) < 0.13 ** 2)
      return { id: 'sweet1', node: servings[1], t: ray.origin.distanceTo(cherryCenter) }
    for (const item of controls) {
      const { node, w, h, d } = item
      const t = (node.position.y + h - ray.origin.y) / ray.direction.y
      if (t <= 0) continue
      ray.at(t, point)
      if (
        Math.abs(point.x - node.position.x) <= w * 0.5 &&
        Math.abs(point.z - node.position.z) <= d * 0.5
      )
        return { id: item.id, node, t }
    }
  }
  function hold(i: number) {
    hand.clear()
    if (i >= 0) {
      const tool = cutters[i].clone()
      tool.scale.setScalar(1)
      hand.add(tool)
      hand.position.copy(tools[i].position)
      hand.position.y += 0.18
      hand.scale.setScalar(0.39)
    }
    tools.forEach((tool, j) => (tool.visible = i !== j))
    hand.visible = i >= 0
  }
  return { layout, highlight, pick, hold, hand, candies, speech, hover, animate }
}
