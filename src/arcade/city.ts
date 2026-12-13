import * as T from 'three'
import { spring } from '../physics.mjs'
import { town, neighbors, index, col, row, rows, cols } from './town.mjs'
import {
  bake,
  ball,
  board,
  box,
  clamp,
  cone,
  disk,
  floor,
  group,
  pine,
  skies,
  vec,
  type Game,
  type Parts,
  type Button,
} from './common'
import { shadow } from '../meadow'

const key = 'sprunkivr.city.1'
const halfX = (cols - 1) / 2,
  halfZ = (rows - 1) / 2
const terrain = new Map<string, T.Group>()
const tools: Button[] = [
  ['home', 'Homes'],
  ['shop', 'Shops'],
  ['park', 'Park'],
  ['road', 'Road'],
  ['track', 'Rail'],
  ['train', 'Train'],
  ['car', 'Car'],
  ['ride', 'Ride'],
  ['erase', 'Erase'],
]
const colors: Record<string, string> = {
  home: '#66eff4',
  shop: '#ffc757',
  park: '#5af79f',
  track: '#fff7a5',
  road: '#dde5ec',
  erase: '#ff656e',
}
function tile(type: string, links: number, variant: number) {
  const id = [type, links, variant].join('-')
  const cached = terrain.get(id)
  if (cached) return cached.clone()
  const g = new T.Group()
  if (type === 'road' || type === 'track') {
    const rail = type === 'track'
    box(g, rail ? '#a58c82' : '#52657a', 0, 0.016, 0, 0.99, 0.03, 0.99)
    const corner = [3, 6, 12, 9].indexOf(links)
    if (rail && corner !== -1) {
      const bend = group(g)
      bend.rotation.y = (-corner * Math.PI) / 2
      for (let j = 0; j < 12; j++) {
        const a = ((j + 0.5) * Math.PI) / 24
        if (j % 3 === 1)
          box(
            bend,
            '#644144',
            0.5 - 0.5 * Math.sin(a),
            0.044,
            0.5 - 0.5 * Math.cos(a),
            0.1,
            0.052,
            0.73,
          ).rotation.y = a
        for (const d of [0.28, 0.72])
          box(
            bend,
            '#d9e5ef',
            0.5 - d * Math.sin(a),
            0.083,
            0.5 - d * Math.cos(a),
            d * 0.146,
            0.048,
            0.064,
          ).rotation.y = a
      }
      links = 0
    } else if (!links) links = 5
    for (let i = 0; i < 4; i++) {
      if (!(links & (1 << i))) continue
      const arm = group(g)
      arm.rotation.y = (-i * Math.PI) / 2
      if (rail) {
        for (const x of [0.13, 0.39]) box(arm, '#644144', x, 0.044, 0, 0.12, 0.052, 0.73)
        for (const s of [-1, 1]) box(arm, '#d9e5ef', 0.25, 0.083, s * 0.22, 0.505, 0.048, 0.064)
      } else {
        box(arm, '#fff3ad', 0.31, 0.037, 0, 0.24, 0.01, 0.055)
        for (const s of [-1, 1]) box(arm, '#c7d5dd', 0.25, 0.038, s * 0.44, 0.49, 0.015, 0.03)
      }
    }
  } else if (type === 'park') {
    box(g, '#65be55', 0, 0.016, 0, 0.97, 0.033, 0.97)
    pine(g, -0.19, 0, -0.19, 0.85)
    pine(g, 0.16, 0, 0.03, 0.56)
    for (let j = -2; j <= 2; j++) ball(g, j % 2 ? '#faf465' : '#ff7292', j * 0.15, 0.1, 0.31, 0.072)
  } else if (type === 'home' || type === 'shop') {
    const shop = type === 'shop'
    const tint = shop ? '#ff895b' : ['#44c8dd', '#ff7d9d', '#a489fa'][variant]
    const height = shop ? 0.63 : 0.49
    box(g, '#ffedcf', 0, 0.03, 0, 0.94, 0.06, 0.94)
    box(g, tint, 0, height / 2 + 0.05, 0, 0.75, height, 0.68)
    for (const s of [-1, 1]) {
      for (const z of [-0.14, 0.14]) box(g, '#335377', s * 0.38, 0.32, z, 0.02, 0.19, 0.16)
      box(g, '#fff2bd', s * 0.23, 0.31, 0.347, 0.21, 0.22, 0.038)
      box(g, '#235579', s * 0.23, 0.31, 0.367, 0.163, 0.17, 0.027)
      box(g, '#66c7de', s * 0.23, 0.348, 0.385, 0.148, 0.074, 0.012)
      box(g, '#335377', s * 0.19, 0.29, -0.347, 0.18, 0.18, 0.02)
    }
    box(g, '#613856', 0, 0.216, 0.357, 0.17, 0.34, 0.058)
    ball(g, '#ffd64e', 0.049, 0.21, 0.395, 0.022)
    if (shop) {
      for (let j = -3; j <= 3; j++)
        box(g, j % 2 ? '#ff3868' : '#fffadf', j * 0.123, 0.54, 0.393, 0.126, 0.11, 0.181).rotation.x =
          0.25
      box(g, '#633e72', 0, 0.71, 0, 0.848, 0.104, 0.78)
      box(g, '#ffc848', 0, 0.864, 0, 0.37, 0.22, 0.1)
      ball(g, '#fffdef', 0, 0.864, 0.058, 0.078)
    } else {
      cone(g, '#da4555', 0, 0.72, 0, 0.6, 0.38).rotation.y = Math.PI / 8
      box(g, '#823953', 0.23, 0.793, -0.13, 0.124, 0.32, 0.14)
    }
  }
  bake(g)
  terrain.set(id, g)
  return g.clone()
}

function vehicle(rail: boolean) {
  const g = new T.Group()
  box(g, '#222843', 0, 0.165, 0, 0.55, 0.14, 0.79)
  const tint = rail ? '#fe414e' : '#ffb622'
  box(g, tint, 0, 0.285, 0, 0.54, 0.2, 0.79)
  box(g, '#a0eeff', 0, 0.451, -0.09, 0.47, 0.22, 0.45)
  box(g, rail ? '#373458' : '#ffbe24', 0, 0.587, -0.09, 0.57, 0.085, 0.566)
  for (const s of [-1, 1]) {
    box(g, tint, s * 0.234, 0.46, 0.13, 0.04, 0.25, 0.05)
    ball(g, '#fff6ac', s * 0.17, 0.291, 0.39, 0.064)
    for (const z of [-0.23, 0.23]) {
      disk(g, '#302b4b', s * 0.27, 0.16, z, 0.134, 0.089).rotation.z = Math.PI / 2
      disk(g, '#ceddea', s * 0.318, 0.16, z, 0.062, 0.013).rotation.z = Math.PI / 2
    }
  }
  if (rail) {
    disk(g, '#452e54', 0, 0.462, 0.267, 0.074, 0.162)
    disk(g, '#ffb535', 0, 0.546, 0.267, 0.105, 0.065)
    box(g, '#ffaf49', 0, 0.145, 0.417, 0.65, 0.103, 0.097)
  }
  return bake(g)
}

export function city({ actor, sound }: Parts): Game {
  let saved
  try {
    const raw = localStorage.getItem(key)
    if (raw && raw.length <= 65536) saved = JSON.parse(raw)
  } catch {}
  const model = town(saved),
    world = new T.Group(),
    land = group(world)
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(model.save()))
    } catch {
      info('Save unavailable on this browser')
    }
  }
  const plots = model.cells.map((_, i) => group(world, col(i) - halfX, 0, row(i) - halfZ))
  const settling = plots.map(() => spring(18, 8))
  const vehicles = new Map<(typeof model.units)[number], T.Group>()
  const residents = model.workers.map((w, i) => {
    const body = actor(i)
    const root = group(world)
    body.scale.setScalar(0.79)
    root.add(body)
    shadow(root, 0, 0.018, 0, 0.35, 0.27)
    const hat = group(root)
    disk(hat, '#ffc320', 0, 0.507, 0, 0.158, 0.04)
    ball(hat, '#ffba1d', 0, 0.531, 0, 0.14, 0.099, 0.14)
    bake(hat)
    return { root, w, hat }
  })
  const marker = group(world)
  for (const s of [-1, 1]) {
    box(marker, '#fffead', s * 0.5, 0.127, 0, 0.045, 0.058, 1)
    box(marker, '#fffead', 0, 0.127, s * 0.5, 1, 0.058, 0.045)
  }
  marker.visible = false
  box(land, '#4a9878', 0, -0.5, 0, cols + 0.22, 0.81, rows + 0.22)
  box(land, '#9bdb59', 0, -0.109, 0, cols + 0.27, 0.19, rows + 0.27)
  model.cells.forEach((_, i) => {
    const x = col(i) - halfX,
      z = row(i) - halfZ
    box(land, i % 2 ? '#a4e26a' : '#afe572', x, -0.036, z, 0.965, 0.072, 0.965)
    if (Math.abs(x) === halfX || Math.abs(z) === halfZ) {
      if (i % 3 === 0) pine(land, x, 0, z, 0.71)
      else ball(land, '#54bc69', x, 0.04, z, 0.19, 0.18, 0.19)
    }
  })
  // Trees on the rim are only scenery outside the buildable grid.
  land.children.forEach((m) => {
    if (m.position.y > 0) {
      if (Math.abs(m.position.x) === halfX) m.position.x *= 1.145
      if (Math.abs(m.position.z) === halfZ) m.position.z *= 1.17
    }
  })
  box(land, '#78c447', 0, -0.287, 0, cols + 2.86, 0.53, rows + 2.84)
  box(land, '#4fccea', 0, -0.68, 0, 68, 0.41, 68)
  bake(land)
  skies(world)
  function redraw(i: number) {
    if (i < 0) return
    const { type, progress } = model.cells[i]
    const cell = plots[i]
    cell.clear()
    settling[i].reset()
    cell.rotation.z = 0
    if (!type) return
    const route = type === 'track' || type === 'road'
    const links = route
      ? neighbors(i).reduce((mask, j, k) => (model.cells[j]?.type === type ? mask | (1 << k) : mask), 0)
      : 0
    cell.add(tile(type, links, type === 'home' ? i % 3 : 0))
    if (!route) {
      shadow(cell, 0.11, 0.012, 0.08, 1.38, 1.25)
      cell.scale.y = 0.18 + 0.82 * progress
    } else cell.scale.y = 1
  }
  plots.forEach((_, i) => redraw(i))
  function sync() {
    for (const [v, m] of vehicles)
      if (!model.units.includes(v)) {
        world.remove(m)
        vehicles.delete(v)
      }
    for (const v of model.units)
      if (!vehicles.has(v)) {
        const m = vehicle(v.kind === 'track')
        shadow(m, 0, 0.004, 0.027, 0.9, 1.2)
        vehicles.set(v, m)
        world.add(m)
        m.rotation.y = Math.PI / 2
      }
  }
  sync()
  let tool = 'home',
    drag = -1,
    time = 0,
    notice = 0,
    message = '',
    nextSave = 5
  let onboard: (typeof model.units)[number] | undefined
  let lookAround = 0
  const cab = group(world)
  const dashboard = ['#ffce27', '#2ac2d3'].map((color) => new T.MeshStandardMaterial({ color }))
  const dash = box(cab, '#ffd036', 0, -0.287, 0.474, 1.13, 0.024, 0.112)
  for (const s of [-1, 1]) {
    box(cab, '#37435e', s * 0.437, 0.11, 0.41, 0.026, 0.74, 0.051)
    box(cab, '#f9ca46', s * 0.16, -0.235, 0.396, 0.17, 0.023, 0.06)
  }
  box(cab, '#33415f', 0, -0.33, 0.301, 1.08, 0.14, 0.385)
  box(cab, '#d53e51', 0, -0.32, 0.487, 1.1, 0.12, 0.21)
  box(cab, '#273a5a', 0, 0.48, 0.38, 1.07, 0.093, 0.29)
  bake(cab)
  cab.visible = false
  function info(text: string) {
    notice = 2.5
    message = text
  }
  function edit(i: number) {
    if (model.paint(i, tool)) {
      redraw(i)
      neighbors(i).forEach(redraw)
      sync()
      if (tool !== 'erase') settling[i].kick(4.2)
      sound(tool === 'erase' ? 180 : 400, 610, 0.087)
      save()
    } else if (tool === 'train' || tool === 'car')
      info('Choose an empty ' + (tool === 'train' ? 'rail' : 'road') + ' tile • 12 vehicles max')
    else if (tool !== 'erase' && model.cells[i].type !== tool) info('Erase the old tile first')
  }
  function ride(v: (typeof model.units)[number]) {
    onboard = v
    marker.visible = false
    lookAround = 0
    drag = -1
    cab.visible = true
    dash.material = dashboard[v.kind === 'road' ? 0 : 1]
    sound(240, 510, 0.37)
  }
  return {
    world,
    sky: '#77d9ff',
    title: 'Sprunki City',
    help: 'Pick Homes, Shops or Park, then paint plots. Builders move in automatically. Drag roads and rails to link tiles, then add a car or train. Select Ride and tap a vehicle. Drag to look around or turn your head in VR. Tap Leave ride to return. Your town saves on this browser.',
    controls: () =>
      onboard
        ? [['exit', 'Leave ride', true]]
        : tool === 'ride'
          ? [
              ['rideTrain', 'Ride train'],
              ['rideCar', 'Ride car'],
              ['build', 'Back to build'],
            ]
          : tools.map(([id, name]): Button => [id, name, id === tool]),
    status: () =>
      onboard
        ? (onboard.kind === 'track' ? 'Train ride' : 'Car ride') + '   •   Look around'
        : notice > 0
          ? message
          : model.people +
            ' Sprunkis   •   ' +
            (tool === 'ride'
              ? 'Tap a train or car'
              : tool === 'car'
                ? 'Choose a road'
                : tool === 'train'
                  ? 'Choose a rail'
                  : tool === 'erase'
                    ? 'Tap to erase'
                    : 'Drag to build'),
    action(k) {
      if (k === 'rideTrain' || k === 'rideCar') {
        const v = model.units.find((v) => v.kind === (k === 'rideTrain' ? 'track' : 'road'))
        if (v) ride(v)
        else info(k === 'rideTrain' ? 'Add a train first' : 'Add a car first')
        return
      }
      if (k === 'exit' || k === 'build') {
        onboard = undefined
        cab.visible = false
        tool = 'home'
      } else tool = k
      marker.children.forEach((m) => {
        ;(m as T.Mesh).material = highlight(colors[tool] ?? '#fffcdc')
      })
      notice = 0
      drag = -1
    },
    point(ray, down) {
      if (onboard) return
      const hit = ray.intersectPlane(floor, vec())
      if (!hit) return
      const x = Math.round(hit.x) + halfX,
        z = Math.round(hit.z) + halfZ
      const i = index(x, z)
      marker.visible = i >= 0
      if (i < 0) {
        drag = -1
        return
      }
      marker.position.set(x - halfX, 0, z - halfZ)
      if (tool === 'ride' && down) {
        let best = 0.82,
          pick
        for (const [v, m] of vehicles) {
          const d = ray.distanceToPoint(m.position.clone().add(vec(0, 0.28, 0)))
          if (d < best) {
            best = d
            pick = v
          }
        }
        if (pick) ride(pick)
        else info('Tap a moving car or train')
        return
      }
      if (down) {
        edit(i)
        drag = ['car', 'train', 'ride'].includes(tool) ? -1 : i
      } else if (drag >= 0 && i !== drag) {
        // Fill skipped squares even when a controller moves faster than the frame rate.
        while (drag !== i) {
          const dx = x - col(drag),
            dz = z - row(drag)
          drag += Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : cols * Math.sign(dz)
          edit(drag)
        }
      }
    },
    pan(dx) {
      if (onboard) lookAround = clamp(lookAround + dx * Math.PI, -2.5, 2.5)
    },
    release() {
      drag = -1
    },
    camera(aspect) {
      if (!onboard) return board(aspect, 7.27, 7.14, 0.935, 34)
      const m = vehicles.get(onboard)!
      const eye = m.position.clone().add(vec(0, 0.52, 0))
      const yaw = m.rotation.y + lookAround
      const look = eye.clone().add(vec(Math.sin(yaw), -0.065, Math.cos(yaw)))
      return { eye, look, fov: 78, ride: true }
    },
    update(dt, input) {
      notice -= dt
      time += dt
      nextSave -= dt
      const done = model.step(dt)
      if (done.length) {
        for (const i of done) settling[i].kick(5.8)
        sound(530, 960, 0.24)
        save()
      }
      if (nextSave < 0) {
        nextSave = 5
        save()
      }
      model.cells.forEach(({ type, progress }, i) => {
        if (!type) return
        const g = plots[i]
        const stretch = settling[i].step(dt)
        if (type === 'home' || type === 'shop' || type === 'park') {
          g.scale.y = (0.18 + 0.82 * progress) * (1 + stretch)
          g.rotation.z = progress > 0 && progress < 1 ? 0.037 * Math.sin(time * 17) : 0
        } else g.scale.y = 1 + stretch * 2
      })
      residents.forEach(({ root, hat, w }, i) => {
        root.visible = i < model.people
        if (!root.visible) return
        const x = w.x - halfX,
          z = w.z - halfZ
        const cell = model.cells[index(Math.round(w.x), Math.round(w.z))]
        const base = cell?.type === 'track' ? 0.11 : 0.056
        root.position.set(x, base + (w.walking ? 0.045 * Math.abs(Math.sin(time * 8 + i)) : 0), z)
        hat.visible = w.work
        root.rotation.x = onboard ? 0 : -0.59
        root.rotation.z =
          w.work && !w.walking ? 0.29 * Math.sin(time * 9) : 0.088 * Math.cos(time * 5 + i)
        root.rotation.y = 0.54 * Math.sin(time * 1.5 + i)
      })
      for (const v of model.units) {
        const m = vehicles.get(v)!
        const { x, z, dx, dz } = model.travel(v)
        m.position.set(x - halfX, v.kind === 'track' ? 0.105 : 0.044, z - halfZ)
        let turn = 0
        if (dx || dz) {
          const d = Math.atan2(dx, dz) - m.rotation.y
          turn = Math.atan2(Math.sin(d), Math.cos(d))
          m.rotation.y += turn * (1 - Math.exp(-dt * 6.5))
        }
        // Bank the vehicle body only. Keep the rider's horizon level.
        m.rotation.z = T.MathUtils.damp(m.rotation.z, clamp(-turn * 0.14, -0.105, 0.105), 12, dt)
        m.visible = v !== onboard
        if (onboard === v) {
          lookAround = clamp(lookAround - input.x * dt * 1.76, -2.5, 2.5)
          cab.position.copy(m.position).y += 0.52
          cab.rotation.y = m.rotation.y
        }
      }
    },
  }
}
const markers = new Map<string, T.MeshBasicMaterial>()
function highlight(color: string) {
  if (!markers.has(color)) markers.set(color, new T.MeshBasicMaterial({ color }))
  return markers.get(color)!
}
