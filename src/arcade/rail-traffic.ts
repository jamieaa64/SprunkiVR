import * as T from 'three'
import { bake, box, group, vec, type Parts } from './common'
import { branchX, skyX, skyrailLine, type service } from './valley.mjs'
import { rear, spacing } from './rail-walk.mjs'
import { carriage } from './rail-car'
import { callingAt, clamp01, connection, dwell, schedule } from './rail-timetable.mjs'
import type { Transfer } from './rail-board'

type Trip = ReturnType<typeof service>
const styles = [['electric', 'express'], ['tube', 'heritage'], ['metro', 'metro'], ['mono', 'mono']]
const colours = [['#0d876b', '#2d75da'], ['#ffa024', '#a42337'], ['#ad40c0', '#ffc655'], ['#19beba', '#e96243']]

function visitor(pack: Parts['pack'], id: number) {
  const body = pack.figure(id)
  const bounds = new T.Box3().setFromObject(body)
  const size = bounds.getSize(vec())
  const scale = Math.min(0.95 / size.y, 0.86 / size.x, 0.73 / size.z)
  body.scale.multiplyScalar(scale)
  body.position.y -= bounds.min.y * scale
  return body
}

// The train faces back along the line. Its opening doors face the far platform.
// Walk across the threshold, turn along the aisle and sit by a window.
function walk(root: T.Group, progress: number, time: number, side: number) {
  const t = clamp01(progress)
  const sit = T.MathUtils.smoothstep(t, 0.74, 1)
  const stride = t > 0 && t < 1 ? Math.sin(time * 13) : 0
  root.position.set(1.82 * clamp01(1 - t * 2) + side * 0.54 * sit,
    0.4 + 0.27 * sit + 0.046 * Math.abs(stride), -side * clamp01(1 - t * 6) + 1.59 * T.MathUtils.smoothstep(t, 0.47, 0.87))
  root.rotation.y = t < 0.5 ? -1.57 : -side * sit * 1.47
  root.rotation.z = stride * 0.055
}

export function traffic(world: T.Group, pack: Parts['pack']) {
  const platform = group(world)
  box(platform, '#41546b', 0, 0, rear / 2, 1.33, 0.71, 32)
  box(platform, '#f3e3c9', 0, 0.36, rear / 2, 1.33, 0.08, 32)
  box(platform, '#ffb832', 0.46, 0.41, rear / 2, 0.12, 0.018, 32)
  for (let i = -6; i < 25; i++) box(platform, '#fffdf2', 0.61, 0.41, i, 0.078, 0.021, 0.77)
  bake(platform)
  const other = platform.clone()
  world.add(other)
  const platforms = [platform, other]
  // At most two services intersect the visible section. Reuse their vehicles
  // even as the player crosses a station or fast-travels to another line.
  const trains = [0, 1].map(() => [0, 1].map(i => {
    const root = group(world)
    return { root, draw: carriage(root, i) }
  }))
  const commuters = [2, 7, 11, 15].map(id => {
    const root = group(world)
    root.add(visitor(pack, id))
    if (id === 11) root.add(visitor(pack, 8))
    return root
  })
  const changing = group(world)
  const figures = new Map<number, T.Group>()
  let card = -1
  return (trip: Trip, time: number, transfers: Transfer[]) => {
    const { line, distance, leg } = trip
    const { phase, cycle, distance: progress, index, doors } = schedule(line, time)
    const sky = line === skyrailLine, gap = sky ? 3.8 : 3
    const track = (s: number) => (sky ? skyX(s) : trip.split ? branchX(s, -1) : 0) - gap
    for (const [i, p] of platforms.entries()) {
      p.position.set(-gap - 1.85, 0, distance - i * line.span)
      p.visible = Math.abs(p.position.z) < 214
    }
    for (const cars of trains) for (const car of cars) car.root.visible = false
    const { z, opposite, station } = callingAt(trip)
    const approach = phase > dwell && progress > line.span / 2
    const serviceAtStop = Number(distance > line.span / 2) + Number(approach)
    let nearest = Infinity
    for (let k = 0; k <= 2; k++) {
      const front = distance + rear + progress - k * line.span
      if (front < -212 || front > 226) continue
      nearest = Math.min(nearest, Math.abs(front - rear * 0.75))
      const variant = (cycle + leg + k + 2) % 2
      for (const [i, car] of trains[variant].entries()) {
        const local = front - spacing * i, s = distance - local
        car.root.visible = true
        car.root.position.set(track(s), 0, local)
        car.root.rotation.y = Math.PI - Math.atan2(track(s + 1) - track(s - 1), 2)
        car.draw(doors, true, colours[index][variant], styles[index][variant], false, line.stations[opposite], 2)
      }
    }

    const nearby = Math.abs(z) < 80
    const cars = trains[(cycle + leg + serviceAtStop + 2) % 2]
    for (const [i, rider] of commuters.entries()) {
      if (i === 2) {
        rider.children[0].visible = index === 0
        rider.children[1].visible = index !== 0
      }
      const boarding = i < 2
      const coach = i % 2
      const elapsed = phase - coach * 0.55
      const moving = boarding ? clamp01((elapsed - 5.1) / 3.6) : 1 - clamp01((elapsed - 1) / 3.2)
      const waiting = approach || (boarding && moving === 0)
      const riding = boarding ? !approach && moving > 0 : approach || moving > 0
      const parent = riding ? cars[coach].root : world
      if (rider.parent !== parent) parent.add(rider)
      rider.visible = nearby && (boarding || approach || elapsed < 7)
      if (!rider.visible) continue
      if (riding) {
        walk(rider, approach && !boarding ? 1 : moving, time, boarding ? 1 : -1)
        if (!boarding && moving < 0.5) rider.rotation.y = 1.57
      } else {
        const exit = waiting ? 0 : elapsed - 4.2
        rider.position.set(-gap - 1.82, 0.4 + 0.024 * Math.sin(time * 5 + i),
          z + rear - coach * spacing + (boarding ? 1 : -1 - 1.42 * exit))
        rider.rotation.y = boarding ? 1.65 : Math.PI
        rider.scale.setScalar(boarding ? 1 : clamp01((7 - elapsed) * 2))
      }
      if (riding) rider.scale.setScalar(1)
    }

    changing.visible = false
    for (const [from, actor, start] of transfers) {
      const { to, departure, arrival } = connection(from, start)
      if (to !== index || !nearby || time < start + 8 || time >= arrival + 6) continue
      if (card !== actor) {
        card = actor
        changing.clear()
        if (!figures.has(actor)) figures.set(actor, visitor(pack, actor))
        changing.add(figures.get(actor)!)
      }
      const board = station === 0 && time < departure + 12
      const exit = station === 1 && time >= arrival - 12
      if (!board && !exit) continue
      const t = board ? (time - departure + 6) / 4 : 1 - (time - arrival - 1.2) / 3.7
      const parent = t > 0 ? cars[0].root : world
      if (changing.parent !== parent) parent.add(changing)
      changing.visible = true
      if (t > 0) walk(changing, t, time, -1)
      else {
        changing.position.set(-gap - 2.14, 0.4, z + rear - 1.33)
        changing.rotation.y = 1.5
      }
    }
    return nearest
  }
}
