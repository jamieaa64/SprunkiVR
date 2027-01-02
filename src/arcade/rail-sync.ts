import type { Message } from '../social/link'
import type { career } from './rail-career.mjs'
import type { depot } from './rail-depot.mjs'
import type { service } from './valley.mjs'
import type { Pose } from './rail-crew'
import type { Transfer } from './rail-board'

type Route = boolean | 'metro' | 'skyrail' | 'distance' | 'seaside' | 'newyork'
type Run = ReturnType<typeof career>
type Trip = ReturnType<typeof service>
type Store = ReturnType<typeof depot>
type Snapshot = [Route, number, Pose, Pose, number, number, boolean, number,
  ReturnType<Trip['frame']>, ReturnType<Store['stock']>, boolean?, ReturnType<Run['frame']>?]

type HostState = {
  ack: number; jobs?: number[]; line: Route; stairs: number; host: Pose; guest: Pose; style: number; lights: boolean; horn: number
  trip: Trip; store: Store; cabDoor: boolean; run?: Run; ride?: number; requested: boolean
  arrival: number; pilot: number; passage: number; railwayTime: number; transfers: Transfer[]
}

// Keep the compact wire layout and conversion between seconds and
// milliseconds together. Only the host publishes stock and the wallet.
export function hostFrame(state: HostState): Message {
  const { line, stairs, host, guest, style, lights, horn, trip, store, cabDoor, run,
    ride, requested, passage, railwayTime, transfers } = state
  const data: Snapshot = [line, stairs, host, guest, style, run?.paint ?? store.paint, lights, horn,
    trip.frame(), run ? [run.style, run.mask, 1 | (1 << run.paint)] : store.stock(), cabDoor]
  if (run) data.push(run.frame(trip.money))
  return {
    type: 'rail', kind: 'frame', data, ack: state.ack,
    ...(state.jobs ? { jobs: state.jobs } : {}),
    ...(trip.automatic ? { pilot: state.pilot } : {}),
    ...(state.arrival > 0 ? { arrival: Math.ceil(state.arrival * 1000) } : {}),
    ...(trip.duty.owner ? { duty: trip.duty.frame() } : {}),
    ...(ride !== undefined ? { ride, requested } : passage >= 0 ? { passage } : {}),
    clock: [Math.round(railwayTime * 1000), ...transfers.map(([from, actor, start, stop]) =>
      [from, actor, Math.round(start * 1000), stop])],
  }
}

// The shared room protocol validates frames before they reach the game.
export function readHostFrame(message: Message) {
  const [line, steps, host, mine, style, paint, lamps, beep, snapshot, stock, door, careerFrame] = message.data as Snapshot
  let clock: { time: number; transfers: Transfer[] } | undefined
  if (Array.isArray(message.clock)) {
    const [ms, ...changes] = message.clock
    clock = { time: ms / 1000, transfers: changes.map(([from, actor, start, stop = 0]) => [from, actor, start / 1000, stop]) }
  }
  return { ack: Number(message.ack ?? 0), line, steps, host, mine, style, paint, lamps, beep, snapshot, stock, door, careerFrame,
    arrival: typeof message.arrival === 'number' ? message.arrival / 1000 : 0,
    pilot: message.pilot as number | undefined,
    jobs: message.jobs as number[] | undefined,
    duty: message.duty as number[] | undefined, clock, service: message.ride, crossingAt: message.passage, requested: message.requested === true }
}
