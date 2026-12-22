// The rail network is indexed on edits, not while the train moves. Queue and
// ticket state only live for the current visit, just like vehicle direction.
export function transit({ cells, units, workers, neighbors, col, row, visit, interrupt, react }) {
  const platforms = new Map()
  const stops = new Map()
  const byRail = (i) => cells[i]?.type === 'track'
  const platformSide = (i) => neighbors(i).findIndex(byRail)
  const queueSize = (i) => platforms.get(i)?.queue.length ?? 0

  function rebuild() {
    // Only send commuters to platforms served by a train on connected rails.
    const service = new Set()
    for (const v of units) {
      if (v.kind === 'track' && neighbors(v.at).some(byRail)) service.add(v.at)
    }
    for (const i of service) {
      for (const j of neighbors(i)) if (byRail(j)) service.add(j)
    }
    stops.clear()
    const previous = new Map(platforms)
    platforms.clear()
    for (const [id, cell] of cells.entries()) {
      if (cell.type !== 'station' || cell.progress < 1) continue
      const rail = neighbors(id).find(byRail)
      if (rail === undefined || !service.has(rail)) continue
      const old = previous.get(id)
      const platform = old?.rail === rail ? old : { id, rail, queue: [] }
      platforms.set(id, platform)
      if (!stops.has(rail)) stops.set(rail, [])
      stops.get(rail).push(platform)
    }
    for (const [id, old] of previous) {
      if (platforms.get(id) === old) continue
      for (const w of old.queue) {
        w.queue = -1
        interrupt(w)
      }
    }
  }

  function queueSpot(platform, place) {
    const { id, rail } = platform
    const dx = col(rail) - col(id)
    const dz = row(rail) - row(id)
    const along = place < 0 ? 0 : place ? 0.26 : -0.26
    return { x: col(id) + 0.24 * dx - along * dz, z: row(id) + 0.24 * dz + along * dx }
  }

  function cancel(w) {
    if (w.queue === -1) return
    const platform = platforms.get(w.queue)
    if (platform) {
      const place = platform.queue.indexOf(w)
      if (place >= 0) platform.queue.splice(place, 1)
      // Walk forward if somebody in front boards or is picked up.
      if (place === 0 && platform.queue.length) {
        const next = platform.queue[0]
        const head = queueSpot(platform, 0)
        if (next.route.length) next.route[next.route.length - 1] = head
        else next.route.push(head)
      }
    }
    w.queue = -1
    w.transitDelay = 15
  }

  function commute(w, count) {
    if (!platforms.size || w.transitDelay > 0) return false
    // Even a small town needs someone free to build, work and play.
    if (
      workers.filter((p) => p.ride || p.queue !== -1).length >= Math.max(2, Math.floor(count / 2))
    )
      return false
    let chosen
    let best = Infinity
    for (const platform of platforms.values()) {
      if (platform.queue.length >= 2) continue
      const d = Math.abs(col(platform.id) - w.x) + Math.abs(row(platform.id) - w.z)
      if (d < best) {
        best = d
        chosen = platform
      }
    }
    if (!chosen) return false
    visit(w, chosen.id, false)
    w.route[w.route.length - 1] = queueSpot(chosen, chosen.queue.length)
    chosen.queue.push(w)
    w.gesture = ''
    w.queue = chosen.id
    w.activity = 'Queueing for a train'
    w.transitDelay = 38
    return true
  }

  // Visitors share seats with commuters, but even in the cab they ride
  // until the next arrival. They have no driver timer, job or household.
  const visitors = new Set()
  function hasSeat(v, seat) {
    if (seat === 0) return true
    if (v.kind !== 'track' || (seat !== 1 && seat !== 2)) return false
    const at = v.history[seat - 1]
    return at !== undefined && at !== v.to
  }
  function vacant(v, seat) {
    if (!hasSeat(v, seat)) return false
    for (const guest of visitors) if (guest.ride === v && guest.seat === seat) return false
    return !workers.some((w) => w.ride === v && w.seat === seat)
  }
  function boardVisitor(v, seat) {
    if (v.kind !== 'track' || !units.includes(v) || !vacant(v, seat)) return
    const ticket = {
      ride: v,
      seat,
      exitSpot: /** @type {ReturnType<typeof queueSpot> | null} */ (null),
      leave(platform = undefined) {
        if (!visitors.delete(ticket)) return
        ticket.ride = null
        if (platform) ticket.exitSpot = queueSpot(platform, seat - 1)
      },
    }
    visitors.add(ticket)
    return ticket
  }
  function checkVisitors() {
    for (const ticket of visitors)
      if (!units.includes(ticket.ride) || !hasSeat(ticket.ride, ticket.seat)) ticket.leave()
  }

  function board(w, v, seat) {
    interrupt(w)
    w.ride = v
    w.seat = seat
    w.boarding = 1
    w.rideTime = seat ? 45 : 12
    w.activity = seat
      ? 'Riding the train'
      : v.kind === 'track'
        ? 'Driving a train'
        : 'Driving a car'
  }

  function leave(w, platform) {
    if (platform) {
      w.exitSpot = queueSpot(platform, w.seat - 1)
      w.disembark = 1
      react(w, 'wave', 1)
    }
    w.ride = null
    w.transitDelay = 20
    w.boarding = w.seat = 0
    w.activity = ''
  }

  function arrive(v) {
    const here = stops.get(v.at)
    if (!here) return
    for (const guest of visitors) if (guest.ride === v) guest.leave(here[0])
    for (const w of workers) if (w.ride === v && w.seat) leave(w, here[0])
    v.platform = v.at
    v.dwell = 2
  }

  function exchange(v, dt) {
    if (!v.dwell) return false
    v.dwell = Math.max(0, v.dwell - dt)
    // Let passengers step off first, then board in order with a small gap.
    for (const platform of stops.get(v.platform) ?? []) {
      const passenger = platform.queue[0]
      if (!passenger || passenger.route.length) continue
      const seat = vacant(v, 1) ? 1 : vacant(v, 2) ? 2 : 0
      if (seat && v.dwell <= (seat === 1 ? 1.58 : 0.78)) board(passenger, v, seat)
    }
    return true
  }
  return {
    rebuild,
    queueSize,
    platformSide,
    commute,
    cancel,
    vacant,
    boardVisitor,
    checkVisitors,
    board,
    leave,
    arrive,
    exchange,
  }
}
