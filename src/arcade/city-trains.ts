import * as T from 'three'
import { bake, ball, box, clamp, disk, group, pine } from './common'
import { cols, rows, type town } from './town.mjs'
import { engine, grade } from './railway.mjs'

const ink = '#202d49',
  glass = '#254766',
  shine = '#79ddec',
  rim = '#d7e3ed'

// Each design shares one baked engine and coach mesh across the whole town.
// The two sliding door leaves include both sides of the coach.
function rollingStock(style: string, lead: boolean) {
  const [, , paint, accent] = engine(style)
  const g = new T.Group()
  const toy = style === 'brick' || style === 'wood'
  const steam = style === 'steam' || style === 'wood'
  const tube = style === 'tube' || style === 'heritage'
  const mono = style === 'mono'
  const stripe = style === 'tube' ? '#173c86' : accent
  const roof = style === 'heritage' ? '#efe6d8' : toy ? accent : rim
  const red = '#e82c38'
  box(g, ink, 0, 0.146, 0, 0.5, 0.11, 0.83)
  box(g, ink, 0, 0.136, 0, 0.12, 0.054, 1)
  if (mono) {
    box(g, glass, 0, 0.088, 0, 0.29, 0.144, 0.78)
    box(g, accent, 0, 0.111, 0, 0.33, 0.035, 0.81)
  } else {
    for (const side of [-1, 1])
      for (const z of [-0.259, 0.259]) {
        const r = toy || steam ? 0.126 : 0.095
        disk(g, toy ? red : ink, side * 0.238, r, z, r, 0.077).rotation.z = Math.PI / 2
        disk(g, steam ? accent : rim, side * 0.281, r, z, r * 0.57, 0.017).rotation.z = Math.PI / 2
      }
  }
  if (lead && steam) {
    box(g, paint, 0, 0.388, -0.23, 0.565, 0.44, 0.378)
    box(g, toy ? '#378378' : ink, 0, 0.637, -0.224, 0.63, 0.081, 0.44)
    for (const side of [-1, 1]) {
      box(g, shine, side * 0.282, 0.461, -0.23, 0.02, 0.156, 0.205)
      box(g, ink, side * 0.296, 0.465, -0.23, 0.017, 0.168, 0.023)
      box(g, rim, side * 0.305, 0.103, 0, 0.028, 0.038, 0.54)
    }
    disk(g, toy ? '#edb474' : '#344054', 0, 0.351, 0.149, 0.197, 0.54).rotation.x = Math.PI / 2
    for (const z of [0.026, 0.205, 0.4])
      disk(g, accent, 0, 0.351, z, 0.204, 0.026).rotation.x = Math.PI / 2
    disk(g, ink, 0, 0.35, 0.426, 0.155, 0.025).rotation.x = Math.PI / 2
    disk(g, paint, 0, 0.35, 0.45, 0.081, 0.035).rotation.x = Math.PI / 2
    disk(g, ink, 0, 0.593, 0.265, 0.068, 0.207)
    disk(g, accent, 0, 0.7, 0.265, 0.105, 0.055)
    ball(g, accent, 0, 0.545, 0.044, 0.064)
    box(g, red, 0, 0.182, 0.414, 0.61, 0.09, 0.087)
  } else {
    const nose = lead && (mono || style === 'electric')
    const length = nose ? 0.704 : 0.88
    const centre = nose ? -0.084 : 0
    // Leave a real passage between the sliding doors. Passengers can
    // be seen through either side as the train waits at a platform.
    box(g, '#66718b', 0, 0.18, centre, 0.57, 0.042, length)
    box(g, paint, 0, 0.58, centre, 0.575, 0.045, length)
    for (const end of [-1, 1]) {
      const span = length / 2 + end * centre - 0.13
      const z = end * (0.13 + span / 2)
      box(g, paint, 0, 0.33, z, 0.568, 0.324, span)
      box(g, glass, 0, 0.468, z, 0.576, 0.181, span + 0.004)
      box(g, stripe, 0, 0.222, z, 0.581, 0.075, span + 0.01)
      for (const side of [-1, 1]) {
        box(g, shine, side * 0.289, 0.522, z, 0.014, 0.024, span - 0.04)
        box(g, ink, side * 0.297, 0.383, end * 0.13, 0.017, 0.422, 0.016)
        if (style === 'wood')
          for (let i = 0; i < 3; i++)
            box(g, '#8a4428', side * 0.289, 0.287 + i * 0.028, z, 0.012, 0.01, span)
      }
    }
    if (tube) {
      // A barrel roof, a central end door and a pair of curved shoulders.
      disk(g, roof, 0, 0.557, 0, 0.29, 0.875, 0.117).rotation.x = Math.PI / 2
      box(g, accent, 0, 0.393, 0.449, 0.557, 0.429, 0.026)
      box(g, glass, 0, 0.469, 0.466, 0.483, 0.187, 0.014)
      for (const x of [-0.084, 0.084]) box(g, paint, x, 0.403, 0.48, 0.02, 0.426, 0.018)
    } else {
      box(g, roof, 0, 0.615, centre, 0.604, 0.069, length + 0.036)
      box(g, paint, 0, 0.469, centre + length / 2, 0.026, 0.199, 0.028)
    }
    if (nose) {
      ball(g, paint, 0, 0.307, 0.282, 0.287, 0.139, 0.205)
      box(g, glass, 0, 0.463, 0.325, 0.51, 0.249, 0.062).rotation.x = -0.55
      box(g, shine, 0, 0.514, 0.33, 0.434, 0.025, 0.032).rotation.x = -0.55
    }
    if (lead && style === 'electric') {
      for (const s of [-1, 1]) {
        box(g, ink, s * 0.103, 0.693, -0.198, 0.023, 0.023, 0.254).rotation.x = -0.43
        box(g, ink, s * 0.103, 0.796, -0.198, 0.023, 0.023, 0.254).rotation.x = 0.43
      }
      box(g, ink, 0, 0.849, -0.316, 0.38, 0.024, 0.044)
    }
    if (style === 'brick')
      for (const x of [-0.157, 0.157])
        for (const z of [-0.3, -0.1, 0.1, 0.3]) disk(g, '#ffb127', x, 0.676, z, 0.075, 0.063)
    if (style === 'metro') {
      for (let i = -2; i <= 2; i++) box(g, ink, 0, 0.666, i * 0.091, 0.334, 0.04, 0.052)
      box(g, '#ffb126', 0, 0.577, 0.448, 0.241, 0.051, 0.023)
    }
    for (const side of [-1, 1]) {
      for (const z of [-0.39, -0.144, 0.144, nose ? 0.24 : 0.39])
        box(g, paint, side * 0.288, 0.467, z, 0.02, 0.202, 0.035)
    }
  }
  const doors = new T.Group()
  if (!lead || !steam)
    for (const side of [-1, 1]) {
      box(doors, accent, side * 0.31, 0.383, 0, 0.024, 0.412, 0.119)
      box(doors, glass, side * 0.325, 0.469, 0, 0.012, 0.153, 0.082)
      box(doors, rim, side * 0.325, 0.326, 0, 0.012, 0.019, 0.06)
    }
  return { shell: bake(g), door: bake(doors) }
}

const designs = new Map<string, ReturnType<typeof rollingStock>>()
export function trainCar(style: string, lead: boolean) {
  const key = style + lead
  if (!designs.has(key)) designs.set(key, rollingStock(style, lead))
  const { shell, door } = designs.get(key)!
  const body = shell.clone()
  const a = door.clone(),
    b = door.clone()
  body.add(a, b)
  const lights = headlamps.clone()
  if (lead) body.add(lights)
  const steam = lead && style === 'steam'
  const smoke = steam ? [0, 1, 2].map(() => ball(body, '#fffaf0', 0, 0, 0, 0.07)) : []
  let slide = 0.064
  return {
    body,
    update(open: boolean, lit: boolean, dt: number, time: number) {
      slide = T.MathUtils.damp(slide, open ? 0.192 : 0.064, 12, dt)
      a.position.z = slide
      b.position.z = -slide
      lights.visible = lit
      smoke.forEach((p, i) => {
        const t = (time * 1.5 + i / 3) % 1
        p.position.set(0, 0.74 + t * 0.34, 0.26 - t * t * 0.44)
        p.scale.setScalar(Math.sin(Math.PI * t) * 0.085)
      })
    },
  }
}
const headlamps = new T.Group()
for (const side of [-1, 1])
  box(headlamps, '#fff5a6', side * 0.19, 0.282, 0.466, 0.092, 0.063, 0.052)
bake(headlamps)
const lens = headlamps.children[0] as T.Mesh
lens.material = new T.MeshBasicMaterial({ color: '#fff9af' })

const halfX = (cols - 1) / 2, halfZ = (rows - 1) / 2
// Use the heights at the two wheelsets for the body pitch. The camera
// follows the centre of the line and never inherits pitch or banking.
function onRails(model: ReturnType<typeof town>, body: T.Group, { x, z, dx, dz }: ReturnType<typeof model.travel>) {
  const front = model.heightAt(x + 0.26 * dx, z + 0.26 * dz)
  const back = model.heightAt(x - 0.26 * dx, z - 0.26 * dz)
  body.position.set(x - halfX, 0.105 + (front + back) * 0.5, z - halfZ)
  body.rotation.order = 'YXZ'
  body.rotation.x = Math.atan2(back - front, 0.52)
}

type Town = ReturnType<typeof town>
// City and visiting drivers follow the same curves, grades and coach history.
export function moveVehicle(model: Town, v: Town['units'][number], m: T.Group,
  coaches: T.Group[] | undefined, dt: number, comfort = false) {
  const position = model.travel(v)
  const { x, z, dx, dz } = position
  if (v.kind === 'track') onRails(model, m, position)
  else m.position.set(x - halfX, 0.044, z - halfZ)
  let turn = 0
  if (dx || dz) {
    const d = Math.atan2(dx, dz) - m.rotation.y
    turn = Math.atan2(Math.sin(d), Math.cos(d))
    const delta = turn * (1 - Math.exp(-dt * 6.5))
    m.rotation.y += comfort
      ? clamp(delta, -1.45 * dt, 1.45 * dt) : delta
  }
  // Bank the vehicle body only. Keep the rider's horizon level.
  m.rotation.z = T.MathUtils.damp(m.rotation.z, clamp(-turn * 0.14, -0.105, 0.105), 12, dt)
  coaches?.forEach((car, n) => {
    const at = v.history[n],
      to = n ? v.history[n - 1] : v.at
    car.visible = at !== undefined && at !== v.to
    if (!car.visible) return
    const sample = model.travel({ ...v, at, to })
    onRails(model, car, sample)
    car.rotation.y = Math.atan2(sample.dx, sample.dz)
  })
}

export function trainCab(world: T.Group) {
  const cab = group(world)
  box(cab, '#ffd036', 0, -0.287, 0.474, 1.13, 0.024, 0.112)
  for (const s of [-1, 1]) {
    box(cab, '#37435e', s * 0.437, 0.11, 0.41, 0.026, 0.74, 0.051)
    box(cab, '#f9ca46', s * 0.16, -0.235, 0.396, 0.17, 0.023, 0.06)
  }
  box(cab, '#33415f', 0, -0.33, 0.301, 1.08, 0.14, 0.385)
  box(cab, '#d53e51', 0, -0.32, 0.487, 1.1, 0.12, 0.21)
  box(cab, '#273a5a', 0, 0.48, 0.38, 1.07, 0.093, 0.29)
  bake(cab)
  const gauge = instruments(cab)
  cab.visible = false
  return { cab, gauge }
}

// Stable cab references give the player a level horizon even on a ramp.
// The speedometer and door and lamp repeaters follow the actual controls.
export function instruments(parent: T.Group) {
  const panel = group(parent, 0, -0.193, 0.412)
  const plate = group(panel)
  box(plate, ink, 0, -0.024, 0, 0.61, 0.138, 0.055)
  box(plate, '#465670', 0, -0.024, -0.03, 0.587, 0.12, 0.012)
  for (const x of [-0.221, 0.221]) {
    disk(plate, ink, x, -0.006, -0.041, 0.033, 0.015).rotation.x = Math.PI / 2
    for (let i = -1; i <= 1; i++) box(plate, rim, x + i * 0.016, -0.055, -0.04, 0.008, 0.017, 0.008)
  }
  disk(plate, ink, 0, 0, -0.044, 0.081, 0.022).rotation.x = Math.PI / 2
  disk(plate, '#fff6d8', 0, 0, -0.057, 0.069, 0.014).rotation.x = Math.PI / 2
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.52
    box(
      plate,
      i < -2 ? '#e13c47' : ink,
      Math.sin(a) * 0.056,
      Math.cos(a) * 0.056,
      -0.066,
      0.005,
      0.014,
      0.004,
    ).rotation.z = -a
  }
  bake(plate)
  const needle = group(panel, 0, 0, -0.071)
  box(needle, '#fb3724', 0, 0.023, 0, 0.006, 0.052, 0.006)
  disk(needle, ink, 0, 0, 0, 0.011, 0.009).rotation.x = Math.PI / 2
  bake(needle)
  const lamps = ball(panel, '#fff18e', 0.221, -0.006, -0.05, 0.024, 0.024, 0.01)
  const doors = ball(panel, '#ff8626', -0.221, -0.006, -0.05, 0.024, 0.024, 0.01)
  const trim = box(panel, '#ffffff', 0, 0.038, 0, 0.597, 0.012, 0.076)
  trim.material = trim.material.clone()
  return (style: string, speed: number, lights: boolean, open: boolean, dt: number) => {
    panel.visible = !!style
    if (!style) return
    lamps.visible = lights
    doors.visible = open
    trim.material.color.set(engine(style)[3])
    needle.rotation.z = T.MathUtils.damp(needle.rotation.z, speed * 3.7 - 2.05, 7, dt)
  }
}

// Retain the route instancing used for ordinary tracks. Sculpt the same
// half-tile rail segments as the simulation and bake the whole span once.
export function structure(track: T.Group, kind: string, links: number, mask: number) {
  const g = new T.Group()
  if (kind === 'tunnel') {
    const wall = '#344266'
    box(g, wall, 0, 1.199, 0, 1, 0.132, 1)
    box(g, '#7bba51', 0, 1.29, 0, 1, 0.068, 1)
    pine(g, -0.18, 1.317, 0.06, 0.56)
    ball(g, '#8ccc5c', 0.215, 1.325, -0.11, 0.253, 0.129, 0.293)
    for (const x of [-0.449, 0.449])
      for (const z of [-0.449, 0.449]) box(g, '#546381', x, 0.584, z, 0.099, 1.16, 0.099)
    for (let i = 0; i < 4; i++) {
      const edge = group(g)
      edge.rotation.y = (-i * Math.PI) / 2
      if (!(links & (1 << i))) {
        box(edge, wall, 0.477, 0.58, 0, 0.046, 1.16, 0.804)
        for (let j = 0; j < 4; j++) {
          box(
            edge,
            j % 2 ? '#788aa5' : '#647997',
            0.504,
            0.56,
            j * 0.246 - 0.369,
            0.012,
            1.09,
            0.238,
          )
        }
        box(edge, '#b2c0ce', 0.502, 1.145, 0, 0.038, 0.068, 1)
        box(edge, '#546381', 0.509, 0.115, 0, 0.025, 0.216, 1)
        box(edge, '#526480', 0.506, 0.54, 0, 0.018, 0.034, 1)
        box(edge, '#e9cb78', 0.449, 0.414, 0, 0.016, 0.058, 0.812)
      } else {
        box(edge, '#b1bdd4', 0.462, 1.086, 0, 0.08, 0.106, 1)
        for (const s of [-1, 1]) {
          box(edge, '#b1bdd4', 0.462, 0.995, s * 0.366, 0.08, 0.106, 0.231).rotation.x = s * 0.76
          box(edge, '#ffc941', 0.472, 0.531, s * 0.432, 0.065, 0.196, 0.064)
        }
      }
    }
    box(g, '#fff9bf', 0, 1.117, 0, 0.187, 0.038, 0.6)
    g.add(track)
    return bake(g)
  }
  const deck = new T.Group()
  if (kind === 'bridge') {
    box(g, '#47bfde', 0, 0.013, 0, 1, 0.024, 1)
    box(g, '#a9fafa', -0.27, 0.029, 0.28, 0.24, 0.01, 0.04)
    deck.add(track)
  }
  const height = grade(mask, 0, 0)
  box(g, '#758299', 0, height / 2, 0, 0.25, height, 0.25)
  for (let i = 0; i < 4; i++) {
    if (!((links || 5) & (1 << i))) continue
    const arm = group(deck)
    arm.rotation.y = (-i * Math.PI) / 2
    if (kind === 'beam') {
      box(arm, '#cadbe7', 0.25, 0.01, 0, 0.5, 0.17, 0.236)
      box(arm, '#1b9dc7', 0.25, 0.034, 0, 0.5, 0.035, 0.25)
    } else {
      box(arm, '#4a5269', 0.25, -0.018, 0, 0.5, 0.078, 0.78)
      for (const s of [-1, 1]) {
        box(arm, '#cf383b', 0.248, 0.314, s * 0.445, 0.51, 0.051, 0.052)
        box(arm, '#cf383b', 0.25, 0.153, s * 0.445, 0.061, 0.341, 0.06)
        box(arm, '#ffe28c', 0.249, 0.352, s * 0.445, 0.056, 0.03, 0.055)
      }
    }
  }
  bake(deck)
  const geo = (deck.children[0] as T.Mesh).geometry
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, pos.getY(i) + grade(mask, pos.getX(i), pos.getZ(i)))
  geo.computeVertexNormals()
  g.add(deck)
  return bake(g)
}
