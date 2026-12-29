import { pieces } from './pieces'
import * as T from 'three'
import { plaque } from './bakery-board'
import { bake, ball, box, disk, group, vec } from './common'
import { colours, sample } from './pizza-art'

const plum = '#462638',
  cream = '#fff1cf',
  mint = '#21ada4'
const counts = [4, 8, 16, 32]

function backdrop(root: T.Group, compact: boolean) {
  const g = group(root)
  const width = compact ? 3.5 : 5.96
  const depth = compact ? 6.3 : 3.94
  const center = compact ? 1 : 0.045
  // Wooden butcher block, checkerboard runners and bistro tiles.
  box(g, '#ebae66', 0, -0.17, center, width, 0.31, depth)
  box(g, '#af6331', 0, -0.31, center, width + 0.008, 0.045, depth + 0.008)
  for (let i = 0; i < 16; i++)
    box(
      g,
      i % 2 ? '#ffda91' : '#ffd084',
      0,
      -0.016,
      center + depth * ((i + 0.5) / 16 - 0.5),
      width,
      0.031,
      depth / 16 - 0.005,
    )
  for (const sign of [-1, 1]) {
    const x = (width / 2 - 0.15) * sign
    for (let i = 0; i < 35; i++)
      for (let j = 0; j < 2; j++) {
        box(
          g,
          ['#fff6de', '#ff897d', '#d73943'][j + (i % 2)],
          x + j * 0.08 * sign,
          0.002,
          center + depth * ((i + 0.5) / 35 - 0.5),
          0.08,
          0.006,
          depth / 35,
        )
      }
  }
  const wall = compact ? -3.8 : -3.48
  box(g, '#f3ac7b', 0, 1.68, wall, 24, 13, 0.12)
  for (let i = 0; i < 26; i++) {
    const x = (i - 12.5) * 0.53
    box(g, i % 2 ? '#eb4d4d' : cream, x, 2.34, wall + 0.07, 0.53, 2, 0.08)
    ball(g, i % 2 ? '#eb4d4d' : cream, x, 1.34, wall + 0.08, 0.265, 0.176, 0.104)
    for (let j = 0; j < 4; j++)
      box(
        g,
        (i + j) % 2 ? '#fec991' : '#ffdfab',
        x,
        j * 0.45 - 0.37,
        wall + 0.065,
        0.516,
        0.43,
        0.03,
      )
  }
  box(g, '#aff3e6', 0, -1.9, 0, 40, 0.1, 40)
  for (let i = 0; i < 24; i++) {
    box(g, '#81caba', i - 12, -1.839, 0, 0.974, 0.02, 36)
    box(g, '#70bfb0', 0, -1.82, i - 12, 36, 0.02, 0.024)
  }
  // Physical porcelain dish
  disk(g, plum, 0, 0.03, 0, 1.161, 0.06)
  disk(g, mint, 0, 0.064, 0, 1.16, 0.044)
  disk(g, cream, 0, 0.083, 0, 1.095, 0.034)
  for (let i = 0; i < 48; i++)
    ball(
      g,
      cream,
      1.127 * Math.cos((i * Math.PI) / 24),
      0.086,
      1.127 * Math.sin((i * Math.PI) / 24),
      0.016,
      0.006,
      0.016,
    )
  return bake(g)
}

function woodFire(root: T.Group) {
  const oven = group(root)
  const masonry = group(oven)
  ball(masonry, '#e34d38', 0, 0.17, 0, 0.86, 0.91, 0.7)
  box(masonry, '#9d3240', 0, 0.09, 0, 1.68, 0.23, 1.34)
  disk(masonry, '#953744', 0, 1.065, -0.13, 0.196, 0.48)
  disk(masonry, '#ea5b32', 0, 1.31, -0.13, 0.236, 0.11)
  for (let i = 0; i < 13; i++) {
    const a = (i * Math.PI) / 12
    box(
      masonry,
      i % 2 ? '#ff9655' : '#ffb86d',
      0.645 * Math.cos(a),
      0.192 + 0.66 * Math.sin(a),
      0.512,
      0.174,
      0.155,
      0.244,
    ).rotation.z = a
  }
  ball(masonry, plum, 0, 0.176, 0.608, 0.58, 0.6, 0.048)
  box(masonry, plum, 0, 0.134, 0.621, 1.154, 0.268, 0.074)
  box(masonry, '#683449', 0, 0.025, 0.697, 1.58, 0.11, 0.44)
  bake(masonry)
  const fire = group(oven, 0, 0.13, 0.693)
  for (let i = -3; i <= 3; i++) {
    const h = 0.27 - 0.042 * Math.abs(i)
    ball(fire, '#ff6231', i * 0.106, h * 0.69, 0, 0.13, h, 0.055)
    ball(fire, '#ffdb38', i * 0.106, h * 0.39, 0.046, 0.114, h * 0.7, 0.045)
  }
  bake(fire)
  return { oven, fire }
}

export function* counter(root: T.Group) {
  let big: T.Group | undefined, small: T.Group | undefined
  const { oven, fire } = woodFire(root)
  const speech = plaque(1.61, 0.385, '#fff2b5', 'Hello!')
  root.add(speech.mesh)
  const prep = group(root),
    slice = group(root)
  const controls: { node: T.Group; id: string; width: number; depth: number }[] = []
  function key(parent: T.Group, id: string, width = 0.467, depth = width) {
    const node = group(parent)
    node.name = id
    controls.push({ node, id, width, depth })
    return node
  }
  yield
  const bowls = yield* pieces(24, i => {
    const id = i < 4 ? 'sauce' + i : i < 6 ? 'cheese' + (i - 4) : 'topping' + (i - 6)
    const bowl = key(prep, id)
    disk(bowl, i < 4 ? '#d85545' : i < 6 ? '#e68020' : '#157882', 0, 0.047, 0, 0.221, 0.085)
    disk(bowl, cream, 0, 0.093, 0, 0.222, 0.048)
    disk(bowl, i < 4 ? colours[i] : '#ffdaac', 0, 0.118, 0, 0.184, 0.012)
    if (i < 4) {
      ball(bowl, colours[i], 0, 0.118, 0, 0.18, 0.048, 0.18)
      ball(bowl, '#fffbee', -0.083, 0.159, -0.01, 0.029, 0.008, 0.021)
    } else if (i < 6) {
      for (let j = 0; j < 7; j++) {
        const a = j * 2.39
        box(
          bowl,
          j % 3 ? colours[i] : '#ffd888',
          0.084 * Math.cos(a),
          0.137 + 0.008 * j,
          0.084 * Math.sin(a),
          0.061,
          0.032,
          0.151,
        ).rotation.y = a
      }
    } else {
      const item = sample(i - 6)
      item.position.y = 0.127
      item.scale.setScalar(1.21)
      bowl.add(item)
    }
    return bake(bowl)
  })
  function icon(
    parent: T.Group,
    id: string,
    text: string,
    w: number,
    colour: string,
    illustrated = false,
  ) {
    const g = key(parent, id, w, 0.42)
    const sign = plaque(w, 0.398, colour, text, illustrated)
    sign.mesh.rotation.x = -Math.PI / 2
    sign.mesh.position.y = 0.112
    g.add(sign.mesh)
    box(g, plum, 0, 0.051, 0, w - 0.17, 0.094, 0.347)
    return g
  }
  yield
  const back = icon(root, 'back', 'Back', 0.511, '#ffadb4', true)
  const undo = icon(prep, 'undo', 'Undo', 0.519, cream, true)
  yield
  const clear = icon(prep, 'clear', 'Clear', 0.5, cream, true)
  const bakeButton = icon(prep, 'oven', 'Oven', 0.943, '#59ebb0', true)
  const flame = group(bakeButton, 0.263, 0.118, 0)
  ball(flame, '#e74635', 0, 0.002, -0.019, 0.149, 0.015, 0.132)
  box(flame, '#e74635', 0, 0.002, 0.056, 0.295, 0.024, 0.098)
  ball(flame, plum, 0, 0.014, 0.006, 0.11, 0.015, 0.098)
  ball(flame, '#ff5929', 0, 0.022, 0, 0.092, 0.026, 0.102)
  ball(flame, '#ffdf37', 0, 0.042, 0.046, 0.051, 0.016, 0.052)
  bake(flame)
  yield
  const serve = icon(slice, 'serve', 'Serve', 0.816, '#64f1b3', true)
  const selectors = yield* pieces(counts.length, i => icon(slice, 'slices' + counts[i], String(counts[i]), 0.56, cream))
  const wheel = key(slice, 'wheel', 0.82, 0.76)
  yield
  const cutter = group(root)
  const steel = group(cutter)
  for (const [i, colour] of [plum, '#e9f9ff', '#9abbd4', plum, '#fac349'].entries())
    disk(
      steel,
      colour,
      0,
      0,
      0.006 * i,
      [0.21, 0.198, 0.151, 0.054, 0.036][i],
      0.027 + i * 0.004,
    ).rotation.x = Math.PI / 2
  box(steel, cream, -0.086, 0.104, 0.033, 0.117, 0.021, 0.008).rotation.z = 0.6
  bake(steel)
  box(cutter, plum, 0.236, 0.103, 0, 0.54, 0.079, 0.058).rotation.z = 0.45
  box(cutter, '#da3854', 0.425, 0.197, 0, 0.34, 0.144, 0.127).rotation.z = 0.45
  box(cutter, '#ff9379', 0.409, 0.231, 0.059, 0.243, 0.03, 0.024).rotation.z = 0.45
  let compact = false
  const selected = new T.Mesh(
    new T.TorusGeometry(0.227, 0.025, 6, 32),
    new T.MeshBasicMaterial({ color: '#ffed06' }),
  )
  selected.rotation.x = Math.PI / 2
  prep.add(selected)
  const star = group(slice)
  box(star, '#ffb418', 0, 0.04, 0, 0.587, 0.061, 0.44)
  let chosen = 8
  function select(id: string) {
    const bowl = bowls.find((b) => b.name === id)
    selected.visible = !!bowl
    if (bowl) selected.position.copy(bowl.position).setY(0.136)
  }
  function count(n: number) {
    chosen = n
    star.position.copy(selectors[counts.indexOf(n)].position)
  }
  function layout(phone: boolean) {
    compact = phone
    if (compact) small ??= backdrop(root, true)
    else big ??= backdrop(root, false)
    if (small) small.visible = compact
    if (big) big.visible = !compact
    bowls.forEach((b, i) => {
      const column = i % 3
      const bank = i < 12 ? -1 : 1
      b.position.set(
        compact ? ((i % 6) - 2.5) * 0.482 : 2.011 * bank + (column - 1) * 0.495,
        0,
        compact ? 1.559 + Math.floor(i / 6) * 0.462 : -0.875 + Math.floor((i % 12) / 3) * 0.538,
      )
    })
    ;[back, undo, clear, bakeButton].forEach((key, i) =>
      key.position.set(
        (compact ? [-1.066, -0.424, 0.194, 1.017] : [-1.89, -0.667, 0.313, 1.73])[i],
        0,
        compact ? 3.514 : 1.414,
      ),
    )
    selectors.forEach((g, i) =>
      g.position.set(compact ? (i - 1.5) * 0.698 : 1.78, 0, compact ? 1.673 : -0.766 + i * 0.476),
    )
    wheel.position.set(compact ? -0.17 : -1.94, 0, compact ? 2.514 : 0.01)
    serve.position.copy(bakeButton.position)
    oven.position.set(compact ? 0.771 : 1.17, 0, compact ? -2.53 : -2.022)
    oven.scale.setScalar(compact ? 0.843 : 1)
    speech.mesh.position.set(
      compact ? -0.164 : -0.014,
      compact ? 1.25 : 1.233,
      compact ? -2.87 : -1.7,
    )
    speech.mesh.scale.setScalar(compact ? 0.924 : 1)
    count(chosen)
  }
  const point = vec()
  const mouth = vec()
  function pick(ray: T.Ray) {
    if (ray.direction.y >= -0.02) return
    for (const { node, id, width, depth } of controls) {
      if (!node.parent?.visible || !node.visible) continue
      const t =
        (node.position.y + (node === wheel ? 0.244 : 0.141) - ray.origin.y) / ray.direction.y
      if (t < 0) continue
      ray.at(t, point)
      if (
        Math.abs(point.x - node.position.x) < width / 2 &&
        Math.abs(point.z - node.position.z) < depth / 2
      )
        return { id, t, node }
    }
    // A tap on the actual oven works in addition to the green arrow.
    if (prep.visible) {
      mouth.set(0, 0.53, 0.54).multiplyScalar(oven.scale.x).add(oven.position)
      if (ray.distanceSqToPoint(mouth) < (0.606 * oven.scale.x) ** 2)
        return { id: 'oven', node: oven, t: ray.origin.distanceTo(mouth) }
    }
  }
  let hover = ''
  function animate(dt: number, t: number) {
    fire.scale.y = 0.924 + 0.071 * Math.sin(t * 9)
    for (const { node, id } of controls) {
      node.position.y = T.MathUtils.damp(node.position.y, id === hover ? 0.067 : 0, 12, dt)
    }
  }
  return {
    pick,
    layout,
    count,
    select,
    animate,
    hover: (id: string) => (hover = id),
    oven,
    speech,
    prep,
    slice,
    wheel,
    cutter,
    steel,
    serve,
  }
}
