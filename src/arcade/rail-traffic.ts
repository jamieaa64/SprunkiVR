import { breadth } from './rail-dimensions.mjs'
import { elevation, incline } from './rail-shore.mjs'
import { passengerDetail, coachDetail } from './rail-detail'
import * as T from 'three'
import { bake, box, group, vec, type Parts } from './common'
import { branchX, skyX, outingX, skyrailLine, type service } from './valley.mjs'
import { passengerLevel, rear, spacing } from './rail-walk.mjs'
import { carriage, type rollingStock } from './rail-car'
import { throughTrains } from './rail-through'
import { sign } from './rail-central'
import { callingAt, clamp01, connection, dwell, hasConnection, schedule, throughActor, throughService } from './rail-timetable.mjs'
import type { Transfer } from './rail-board'

type Trip = ReturnType<typeof service>
const styles = [['electric', 'express'], ['tube', 'heritage'], ['metro', 'metro'], ['mono', 'mono'], ['express', 'electric'], ['coast', 'electric'], ['gotham', 'rivet']]
const colours = [['#0d876b', '#2d75da'], ['#ffa024', '#a42337'], ['#ad40c0', '#ffc655'], ['#19beba', '#e96243'], ['#6b2432', '#0c876c'], ['#149eab', '#2b64b2'], ['#225a92', '#952e3a']]

function visitor(pack: Parts['pack'], id: number) {
  const body = pack.figure(id)
  const bounds = new T.Box3().setFromObject(body)
  const size = bounds.getSize(vec())
  const scale = Math.min(0.95 / size.y, 0.86 / size.x, 0.73 / size.z)
  body.scale.multiplyScalar(scale)
  body.position.y -= bounds.min.y * scale
  const root = new T.Group()
  const figure = new T.Group()
  figure.add(body)
  passengerDetail(root, figure, pack)
  return root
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

export function traffic(world: T.Group, pack: Parts['pack'], stock: ReturnType<typeof rollingStock>) {
  const express = throughTrains(world)
  const platform = group(world)
  box(platform, '#41546b', -0.27, -.0175, rear / 2, 1.83, .675, 31.96)
  box(platform, '#f3e3c9', -0.27, 0.36, rear / 2, 1.87, 0.08, 32)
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
    const detail = group(root)
    const coach = i ? '01  ↑' : '02  ↑'
    sign(detail, coach, 0, 1.878, i ? -3.81 : 3.81, 0.78, '#12324d', i ? 0 : Math.PI, 0.15)
    const write = sign(detail, '', -0.9, 1.41, 0, 1.21, '#12324d', Math.PI / 2, 0.42)
    const lamp = box(detail, '#68ffb8', 0.792, 1.23, -0.785, 0.063, 0.21, 0.18)
    const button = group(detail)
    box(button, '#122039', 0.863, 1.23, -0.785, 0.06, 0.33, 0.26)
    box(button, '#ffc333', 0.807, 1.23, -0.785, 0.065, 0.21, 0.18)
    bake(button)
    return { root, write, lamp, paint: coachDetail(root, detail, !i), draw: carriage(detail, i, stock) }
  }))
  const commuters = [-1, 7, -1, 15].map(id => {
    const root = group(world)
    if (id >= 0) root.add(visitor(pack, id))
    return root
  })
  const regulars = new Map<number, T.Group>()
  const vehicles = trains.map(pair => pair.map(c => c.root))
  const changing = group(world)
  const figures = new Map<number, T.Group>()
  let card = -1
  const levels = Array<number>(pack.bossIndex).fill(-1)
  const centre = vec(), hit = vec(), sphere = new T.Sphere(centre, 0.4)
  const occupants = [...commuters, changing]
  const actors = [-1, 7, -1, 15, -1]
  const stops = ['', '', '', '', '']
  function nearby(eye: T.Vector3, ray?: T.Ray, bounds?: T.Box3) {
    if (!ray) levels.fill(-1)
    let name = '', nearest = 5
    for (const [i, root] of occupants.entries()) {
      if (!root.visible || !root.parent!.visible) continue
      centre.copy(root.position)
      if (root.parent !== world) centre.applyMatrix4(root.parent!.matrix)
      centre.y += 0.51
      const actor = actors[i]
      if (!ray) levels[actor] = passengerLevel(centre.distanceTo(eye))
      if (ray?.intersectSphere(sphere, hit) && hit.distanceTo(eye) < nearest) {
        nearest = hit.distanceTo(eye)
        if (bounds) sphere.getBoundingBox(bounds)
        name = bounds ? 'passenger' : pack.cards[actor].name + ' → ' + stops[i]
      }
    }
    return name
  }
  function update(trip: Trip, time: number, transfers: Transfer[], passengerTrain?: Trip, requested = false) {
    const aboardService = !!passengerTrain
    const { line, distance, leg } = trip
    const local = schedule(line, time)
    const { phase, cycle, distance: progress, index, doors } = local
    const sky = line === skyrailLine, gap = sky ? 3.8 : 3
    const track = (s: number) => (sky ? skyX(s) : trip.split ? branchX(s, -1) : outingX(line, s, leg)) - gap
    for (const [i, p] of platforms.entries()) {
      p.position.set(-gap - 1.85, 0, distance - i * line.span)
      p.visible = Math.abs(p.position.z) < 214
    }
    for (const cars of trains) for (const car of cars) car.root.visible = false
    const { z, opposite, station, onward } = callingAt(trip)
    const approach = phase >= dwell && progress > line.span / 2
    const serviceAtStop = aboardService ? Number(phase >= dwell) :
      Number(distance > line.span / 2) + Number(approach)
    const fast = throughService(line, time, local)
    let nearest = express(trip, index >= 4 ? 2 : index, fast, track)
    for (let k = 0; k <= 2; k++) {
      const front = distance + rear + progress - k * line.span
      if (front < -212 || front > 226) continue
      nearest = Math.min(nearest, Math.abs(front - rear * 0.75))
      const variant = (cycle + leg + k + 2) % 2
      const destination = k === serviceAtStop ? passengerTrain?.next ?? opposite :
        line.calls[(leg + k + line.calls.length - 1) % line.calls.length]
      for (const [i, car] of trains[variant].entries()) {
        const local = front - spacing * i, s = distance - local
        car.root.visible = true
        car.root.position.set(track(s), elevation(trip, s), local)
        car.root.rotation.x = incline(trip, s)
        car.root.rotation.y = Math.PI - Math.atan2(track(s + 1) - track(s - 1), 2)
        car.root.updateMatrix()
        car.paint.set(colours[index][variant])
        car.lamp.visible = doors === 1 || (aboardService && k === serviceAtStop && requested)
        if (aboardService && k === serviceAtStop) {
          car.write('0' + (i + 1) + '  ·  ' + (doors === 1 ? 'Doors open' : requested ? 'Stop requested' : 'Next stop') +
            '\n' + line.stations[destination])
        } else car.write('Platform 2\n' + line.stations[destination])
        car.root.userData.style = styles[index][variant]
        car.draw(doors, true, colours[index][variant], styles[index][variant], false, line.stations[destination], 2)
      }
    }

    const nearby = Math.abs(z) < 192
    const cars = trains[(cycle + leg + serviceAtStop + 2) % 2]
    const arrivalCycle = cycle + Number(approach)
    for (const [i, rider] of commuters.entries()) {
      // The same two riders stay seated through the approach, then get off.
      const boarding = (i < 2) === (arrivalCycle % 2 === 0)
      const target = boarding ? opposite : station
      const coach = i % 2
      stops[i] = line.stations[target]
      if (!coach) {
        const n = arrivalCycle + Number(boarding)
        const actor = throughActor(index, n)
        if (actor !== actors[i]) {
          if (!regulars.has(actor)) regulars.set(actor, visitor(pack, actor))
          rider.clear()
          rider.add(regulars.get(actor)!)
          actors[i] = actor
        }
        if (target === (n + index) % line.stations.length && hasConnection(index, target))
          stops[i] += ' → ' + connection(index, time, target).destination
      }
      const elapsed = phase - coach * 0.55
      const moving = boarding ? clamp01((elapsed - 5.1) / 3.6) : 1 - clamp01((elapsed - 1) / 3.2)
      const waiting = approach || (boarding && moving === 0)
      const riding = boarding ? !approach && moving > 0 : approach || moving > 0
      const parent = riding ? cars[coach].root : world
      if (rider.parent !== parent) parent.add(rider)
      rider.visible = (nearby || (riding && aboardService)) && (boarding || approach || elapsed < 7)
      if (!rider.visible) continue
      if (riding) {
        walk(rider, approach && !boarding ? 1 : moving, time, i < 2 ? 1 : -1)
        if (!approach && !boarding && moving < 0.5) rider.rotation.y = 1.57
      } else {
        const exit = waiting ? 0 : elapsed - 4.2
        // Arrive from the rear of the platform and keep away from the
        // yellow line until the through train has passed.
        const standBack = approach && waiting ? 1 - T.MathUtils.smoothstep(fast.position, 22, 42) : 0
        const join = approach && boarding ? T.MathUtils.smoothstep(fast.position, 0, 15) : 1
        rider.position.set(-gap - 1.82 - 0.47 * standBack, 0.4 + 0.024 * Math.sin(time * 5 + i),
          z + rear - coach * spacing + (boarding ? 1 + 1.5 * (1 - join) : -1 - 1.42 * exit))
        rider.rotation.y = boarding ? 1.65 : Math.PI
        rider.scale.setScalar(boarding ? join : clamp01((7 - elapsed) * 2))
      }
      if (riding) rider.scale.setScalar(1)
      rider.scale.x /= breadth
    }

    changing.visible = false
    for (const [from, actor, start, stop] of transfers) {
      const { to, platform, target, destination, departure, arrival } = connection(from, start, stop)
      if (to !== index || time < start + 8 || time >= arrival + 6) continue
      const board = station === platform && time < departure
      const moving = time >= departure && time < arrival
      const arriving = station === target && time >= arrival
      const sameLeg = approach ? station === target && onward === platform : station === platform && opposite === target
      if (!board && !arriving && !(moving && sameLeg)) continue
      if (!nearby && !(aboardService && moving)) continue
      if (board && time >= departure - 6 && opposite !== target) continue
      actors[4] = actor
      stops[4] = destination
      if (card !== actor) {
        card = actor
        changing.clear()
        if (!figures.has(actor)) figures.set(actor, visitor(pack, actor))
        changing.add(figures.get(actor)!)
      }
      const t = moving ? 1 : board ? (time - departure + 6) / 4 : 1 - (time - arrival - 1.2) / 3.7
      const parent = t > 0 ? cars[0].root : world
      if (changing.parent !== parent) parent.add(changing)
      changing.visible = true
      if (t > 0) {
        walk(changing, t, time, -1)
        changing.position.z += 1.35 * T.MathUtils.smoothstep(t, 0.5, 1)
      } else {
        changing.position.set(-gap - 2.14, 0.4, z + rear - 1.33)
        changing.rotation.y = 1.5
      }
      break
    }
    return nearest
  }
  return {
    update,
    cars: (id: number) => vehicles[id % 2],
    style: (line: number, id: number) => styles[line][id % 2],
    focus: (ray: T.Ray, bounds: T.Box3) => !!nearby(ray.origin, ray, bounds),
    greet: (ray: T.Ray) => nearby(ray.origin, ray),
    music(eye: T.Vector3) { nearby(eye); return levels },
  }
}
