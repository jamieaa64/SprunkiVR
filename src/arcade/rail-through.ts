import { elevation, incline } from './rail-shore.mjs'
import * as T from 'three'
import { bake, box, disk, group } from './common'
import { beam, gold, hull, ice, ink, lamp, pane, sides, snow, steel } from './rail-body'
import { rear } from './rail-walk.mjs'
import { type service } from './valley.mjs'
import { type throughService } from './rail-timetable.mjs'

const length = 7.6

// The beam wraps under the Sky Express. The two end pods taper to
// light bars, with a continuous visor sweeping up to the glass roof.
function skyPod(g: T.Group, car: number) {
  const violet = '#48358c', aqua = '#5ff4fc', glass = '#142751'
  const start = car === 1 ? -3.59 : -1.27
  hull(g, violet, [start, 0.94, 0.02, 1.03, 0.23], [3.59, 0.94, 0.02, 1.03, 0.23])
  hull(g, glass, [start, 1, 0.91, 2.18, 0.21], [3.59, 1, 0.91, 2.18, 0.21])
  hull(g, snow, [start, 0.93, 2, 2.34, 0.13], [3.59, 0.93, 2, 2.34, 0.13])
  box(g, pane, 0, 0, 0.58, 1.56, 0.27, 5.97)
  box(g, ice, 0, 2.35, (start + 3.59) / 2, 0.91, 0.022, 3.5 - start)
  for (const s of sides) {
    for (let z = 3.24; z > start; z -= 1.11) {
      beam(g, snow, [s * 0.94, 0.85, z], [s, 2.07, z - 0.42], 0.084)
      box(g, ice, s, 1.78, z - 0.48, 0.032, 0.077, 0.87)
    }
    beam(g, aqua, [s * 0.97, 0.87, start], [s * 0.97, 0.87, 3.58], 0.11)
  }
  if (car !== 1) {
    hull(g, violet, [-4.49, 0.33, 0.41, 0.69, 0.11], [-3.8, 0.78, 0.18, 0.87, 0.19],
      [-2.91, 0.95, 0.06, 1, 0.18], [-1.26, 0.94, 0.02, 1.03, 0.22])
    hull(g, glass, [-3.64, 0.68, 0.81, 1.97, 0.14, 1.35], [-1.26, 1, 0.91, 2.18, 0.21])
    hull(g, snow, [-4.51, 0.32, 0.56, 0.69, 0.05], [-3.78, 0.8, 0.7, 0.92], [-1.27, 1.02, 0.82, 1.02])
    hull(g, snow, [-2.38, 0.63, 1.92, 2.09, 0.077, 0.16], [-1.26, 0.93, 2, 2.34, 0.13])
    for (const s of sides) {
      beam(g, car ? '#ff3e4f' : lamp, [s * 0.31, 0.51, -4.5], [s * 0.78, 0.65, -3.81], 0.12)
      beam(g, aqua, [s * 0.81, 0.66, -3.81], [s * 0.97, 0.87, -1.27], 0.102)
      beam(g, aqua, [s * 0.63, 0.88, -3.6], [s * 0.63, 1.92, -2.38], 0.074)
    }
  }
  return bake(g)
}

// Sealed through stock has no interior or moving doors. Bake each vehicle
// once, then sample its own point on the track through bends and junctions.
function vehicle(line: number, car: number) {
  const g = new T.Group()
  const freight = !line, mail = line === 1 || line === 4
  if (line === 3) return skyPod(g, car)
  const cab = !car || (car === 2 && !freight)
  const colour = ['#d84728', '#91325d', '#1763bb', '', '#943531', '#197679', '#adbecb'][line]
  const stripe = [gold, '#ffc454', '#36e7c8', '', '#eac077', '#ffdf66', '#26529b'][line]
  box(g, ink, 0, 0.26, 0, 1.74, 0.27, 7.12)
  box(g, steel, 0, 0.27, 0, 0.46, 0.15, 7.66)
  for (const z of [-2.28, 2.28]) {
    box(g, ink, 0, 0.19, z, 1.62, 0.32, 1.86)
    for (const d of sides) disk(g, steel, 0, 0.16, z + d * 0.49, 0.25, 1.72).rotation.z = Math.PI / 2
  }
  if (freight && car) {
    for (const s of sides) {
      const z = s * 1.77
      const tint = (car === 1 ? ['#217e93', '#ffb021'] : ['#864bba', '#ea4a39'])[Number(s > 0)]
      box(g, tint, 0, 1.28, z, 1.87, 1.76, 3.42)
      for (const side of sides) {
        for (let j = -6; j <= 6; j++)
          box(g, tint, side * 0.952, 1.28, z + j * 0.242, 0.067, 1.59, 0.088)
        for (const y of [0.46, 2.1]) box(g, ink, side * 0.947, y, z, 0.097, 0.104, 3.43)
        for (let n = -1; n <= 1; n++)
          box(g, snow, side, 1.28, z + n * 0.28, 0.043, n ? 0.46 : 0.85, 0.155).rotation.x = 0.27
      }
    }
    if (car === 2) for (const s of sides) box(g, '#ff332b', s * 0.7, 0.45, 3.54, 0.19, 0.16, 0.045)
    return bake(g)
  }
  const slope = freight ? 0.08 : mail ? 0.24 : 0.66
  const roof = freight ? 2.41 : mail ? 2.17 : 2.28
  const start = cab ? -3.57 : -3.62
  const front = start + (cab ? slope : 0)
  hull(g, colour, [start, cab ? 0.85 : 1, 0.34, roof, 0.18, cab ? slope : 0],
    [front + 0.49, 1, 0.34, roof, 0.18], [3.61, 1, 0.34, roof, 0.18])
  box(g, snow, 0, roof, 0.37, 1.48, 0.075, 5.93)
  if (cab) {
    const head = group(g, 0, 1.51, start + slope * 1.17 / (roof - 0.34) - 0.031)
    head.rotation.x = Math.atan2(slope, roof - 0.34)
    if (mail) {
      // Twin portholes, brass rims and a narrow central end door.
      box(head, ink, 0, -0.23, 0, 0.61, 1.66, 0.16)
      box(head, gold, 0, -0.23, -0.096, 0.49, 1.51, 0.04)
      box(head, pane, 0, 0.032, -0.124, 0.38, 0.75, 0.03)
      for (const s of sides) {
        disk(head, gold, s * 0.58, 0, -0.053, 0.259, 0.108).rotation.x = Math.PI / 2
        disk(head, pane, s * 0.58, 0, -0.12, 0.211, 0.045).rotation.x = Math.PI / 2
        disk(head, car ? '#ff4251' : lamp, s * 0.59, -0.71, -0.054, 0.132, 0.13).rotation.x = Math.PI / 2
      }
    } else {
      box(head, ink, 0, 0, 0, 1.58, 0.86, 0.1)
      for (const s of sides) {
        box(head, pane, s * 0.38, 0, -0.054, 0.69, 0.68, 0.03)
        box(head, ice, s * 0.38, 0.25, -0.074, 0.69, 0.056, 0.025)
        box(head, car ? '#ff495c' : lamp, s * 0.54, -0.65, -0.04, 0.34, 0.146, 0.1)
      }
      box(head, stripe, 0, -0.52, -0.04, 1.66, 0.09, 0.09)
      if (freight) {
        box(head, ink, 0, -1.037, -0.12, 1.86, 0.39, 0.27)
        for (let i = -3; i <= 3; i++)
          box(head, gold, i * 0.24, -1.037, -0.27, 0.12, 0.37, 0.038).rotation.z = -0.38
        for (const s of sides) {
          box(head, gold, s * 0.834, -0.31, -0.105, 0.05, 1.29, 0.055)
          disk(head, lamp, s * 0.14, 0.59, -0.086, 0.094, 0.16).rotation.x = Math.PI / 2
        }
      } else {
        box(head, ink, 0, 0.42, -0.07, 0.99, 0.23, 0.034)
        for (let i = -2; i <= 2; i++)
          box(head, stripe, i * 0.14, 0.42, -0.095, 0.079, i % 2 ? 0.078 : 0.144, 0.013)
      }
    }
  }
  for (const s of sides) {
    box(g, stripe, s, 0.79, 0.43, 0.036, 0.16, 6.26)
    if (freight) {
      box(g, pane, s, 1.59, -2.32, 0.03, 0.84, 1.18)
      for (let j = 0; j < 16; j++) box(g, ink, s, 1.62, -1.33 + j * 0.295, 0.045, 0.76, 0.16)
      for (const z of [-2.91, 3]) box(g, gold, s * 1.026, 1.04, z, 0.04, 1.3, 0.054)
    } else if (mail) {
      box(g, pane, s, 1.52, -2.17, 0.026, 0.66, 1.09)
      box(g, snow, s, 1.43, 0, 0.04, 0.84, 1.6)
      for (const d of sides) beam(g, colour, [s * 1.03, 1.31, 0], [s * 1.03, 1.85, d * 0.8], 0.052)
      for (const d of sides) box(g, stripe, s, 1.23, 2.39 + d * 0.38, 0.03, 1.58, 0.724)
    } else {
      for (let i = 0; i < 5; i++) {
        const z = -1.72 + i * 1.15
        box(g, pane, s, 1.52, z, 0.034, 0.88, 1.035)
        box(g, ice, s * 1.02, 1.85, z, 0.024, 0.093, 1.035)
        box(g, '#ffde87', s * 1.024, 1.24, z, 0.02, 0.13, 0.87)
      }
    }
  }
  return bake(g)
}

export function throughTrains(parent: T.Group) {
  const sets = new Map<number, T.Group[][]>()
  return (trip: ReturnType<typeof service>, line: number, run: ReturnType<typeof throughService>, track: (n: number) => number) => {
    let setsForLine = sets.get(line)
    if (!setsForLine) {
      const cars = [0, 1, 2].map(i => vehicle(line, i))
      setsForLine = [cars, cars.map(car => car.clone())]
      for (const train of setsForLine) parent.add(...train)
      sets.set(line, setsForLine)
    }
    for (const trains of sets.values()) for (const cars of trains) for (const car of cars) car.visible = false
    let nearest = Infinity
    for (let k = -1; k <= 2; k++) {
      const centre = trip.distance + rear / 2 + run.position - k * trip.line.span
      if (Math.abs(centre) > 226) continue
      for (const [i, car] of setsForLine[(k + 2) % 2].entries()) {
        const z = centre + (1 - i) * length
        const s = trip.distance - z
        car.visible = true
        car.position.set(track(s), elevation(trip, s), z)
        car.rotation.x = incline(trip, s)
        car.rotation.y = (i === 2 && line ? 0 : Math.PI) - Math.atan2(track(s + 1) - track(s - 1), 2)
        nearest = Math.min(nearest, Math.abs(z - rear / 2))
      }
    }
    return nearest
  }
}
