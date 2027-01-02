import { spacing, saloonZ } from './rail-walk.mjs'
import { inspection } from './rail-inspection.mjs'
import { relationships } from '../characters/catalog.mjs'
import { handling, manualLimit, metres, tenderEngine, perMph, stopDistance } from './rail-engines.mjs'
export { metres }

export const stations = ['Sprunki Central', 'Valley Park', 'Pine Hollow', 'Millbrook', 'Highbridge', 'Starfish Bay']
// The same junction serves both directions. Keep the stop we actually
// reached separate from the points setting for the next departure.
const calls = [0, 1, 2, 4, 5, 4, 2, 1]
export const span = 600
export const valleyLine = {
  name: 'Valley Line', stations, calls, span, limit: 45, splits: [0, 1, 4, 5],
  branch: 2, end: 5,
}
export const cavernLine = {
  name: 'Underground · Cavern Line',
  stations: ['Sprunki Central', 'Museum', 'Old Town', 'Deep End', 'Crystal Caverns'],
  calls: [0, 1, 2, 3, 4, 3, 2, 1], span: 320, limit: 35, splits: [], branch: -1, end: 4,
}

export const metroLine = {
  name: 'City Metro',
  stations: ['Sprunki Central', 'Music Square', 'Rainbow Towers', 'Harbour Bridge', 'Star Park'],
  calls: [0, 1, 2, 3, 4, 3, 2, 1], span: 360, limit: 40, splits: [], branch: -1, end: 4,
}

export const skyrailLine = {
  name: 'Skyrail',
  stations: ['Sprunki Central', 'Neon Square', 'Sky Gardens', 'Crystal Lake', 'Cloud Tower'],
  calls: [0, 1, 2, 3, 4, 3, 2, 1], span: 400, limit: 50, splits: [], branch: -1, end: 4,
}

const direct = (name, stops, span, limit) => ({
  name, stations: ['Sprunki Central', ...stops], span, limit,
  calls: [0, 1, 2, 3, 4, 3, 2, 1], splits: [], branch: -1, end: 4,
})
export const distanceLine = direct('Long Distance', ['Foxglove', 'River Vale', 'Cairn Moor', 'Northport'], 3000, 105)
export const seasideLine = direct('Seaside', ['Salt Marsh', 'Gull Point', 'Beach Huts', 'Sunset Pier'], 1200, 75)
export const newYorkLine = direct('New York Underground', ['Canal Street', 'Union Square', 'Midtown', 'Harlem'], 460, 45)

// Long sweeping bends with straight platforms at either end.
export function outingX(line, s) {
  if (line !== distanceLine && line !== seasideLine) return 0
  const local = s - Math.floor(s / 600) * 600
  if (local <= 90 || local >= 510) return 0
  const angle = (local - 90) * Math.PI / 420
  return 18 * Math.sin(angle) ** 2 * Math.sin(angle * 2)
}

// Flat approaches leave the whole train straight at either platform.
// Both beams, the coaches and the walking camera sample this same curve.
export function skyX(s) {
  // The previous approach remains visible behind a stopped train.
  s -= Math.floor(s / skyrailLine.span) * skyrailLine.span
  if (s <= 40 || s >= skyrailLine.span - 40) return 0
  return 26 * Math.sin(Math.PI * (s - 40) / (skyrailLine.span - 80)) ** 2
}

// Each platform keeps its own service when the player changes floors.
// Share fares and purchases, never the boarding state or train controls.
export function network(balance = 0, style = 'express') {
  const wallet = { balance }
  return {
    valley: service(balance, style, valleyLine, wallet),
    underground: service(balance, 'tube', cavernLine, wallet),
    metro: service(balance, 'metro', metroLine, wallet),
    skyrail: service(balance, 'mono', skyrailLine, wallet),
    distance: service(balance, 'pacific', distanceLine, wallet),
    seaside: service(balance, 'coast', seasideLine, wallet),
    newyork: service(balance, 'gotham', newYorkLine, wallet),
  }
}
export const fork = 220
export const merge = 400
export const branchX = (s, route) =>
  s <= fork || s >= merge ? 0 : route * 10 * Math.sin(Math.PI * (s - fork) / (merge - fork)) ** 2

// A party stays together from the platform, through the door and into the seats.
// Prefer familiar faces, but let any two neighbours strike up a conversation.
export function manifest(cards, random = Math.random, size = 4) {
  const available = cards.map((_, i) => i)
  const pick = (items) => items[Math.floor(random() * items.length)]
  const take = (i) => available.splice(available.indexOf(i), 1)[0]
  const friends = (a, b) => relationships.some(({ from, to }) =>
    (from === cards[a].id && to === cards[b].id) || (to === cards[a].id && from === cards[b].id))
  const parties = []
  for (let p = 0; p < 3; p++) {
    const party = []
    const missing = new Set(available.map(i => cards[i].pack))
    for (let seat = 0; seat < size; seat++) {
      // Reserve enough seats for at least one rider from each enabled pack.
      const choices = missing.size === size - seat
        ? available.filter(i => missing.has(cards[i].pack))
        : available
      const known = seat % 2 ? choices.filter(i => friends(party[seat - 1], i)) : []
      const rider = take(pick(known.length ? known : choices))
      party.push(rider)
      missing.delete(cards[rider].pack)
    }
    parties.push(party)
  }
  return parties
}

export function conversations(random = Math.random) {
  let delay = 0.3
  const acts = ['wave', 'talk', 'dance', 'cheer']
  const replies = ['wave', 'talk', 'clap', 'cheer']
  return (dt, actors) => {
    for (const a of actors) {
      a.time -= dt
      if (a.time <= 0) a.move = ''
    }
    delay -= dt
    if (delay > 0) return
    delay = 1.1 + random() * 1.6
    const free = actors.filter(a => a.place && !a.move)
    if (free.length < 2) return
    const a = free[Math.floor(random() * free.length)]
    const nearby = free.filter(b => b !== a && b.place === a.place &&
      Math.hypot(b.x - a.x, b.z - a.z) < 2.5)
    if (!nearby.length) return
    const b = nearby[Math.floor(random() * nearby.length)]
    const choice = Math.floor(random() * acts.length)
    a.move = acts[choice]
    b.move = replies[choice]
    a.partner = b
    b.partner = a
    a.time = 1.8
    b.time = 2.4
  }
}

// Distances are measured from the current platform. Rebase at each arrival
// so the scene can run indefinitely without accumulating large coordinates.
export function service(balance = 0, style = 'express', line = valleyLine, wallet = { balance }) {
  const { span, calls } = line
  const stop = leg => calls[leg % calls.length]
  const split = () => line.splits.includes(leg % calls.length)
  let engine = handling(style)
  /** @type {ReturnType<typeof import('./rail-career.mjs').career> | undefined} */
  let run
  let smooth = true, attended = true, arriving = false
  let effort = 0, travel = 0
  let station = 0, leg = 0, distance = 0, speed = 0, power = 0, route = -1
  let stage = 'waiting', door = 0, transfer = 0
  // Running doors only affect the animation. Never enter a station transfer
  // or allow a platform crossing on the strength of a door position alone.
  let taps = 0, gap = 0, hold = 0
  function resetDoors() {
    taps = gap = hold = door = 0
  }
  let clean = true, accurate = false, bonus = 0
  // A map jump leaves the service running. Its platform stays fixed while
  // the actual train is out on the line. Rejoin it or wait for its return.
  let away = -1
  const duty = inspection()
  let automatic = false, dwell = 0, express = false
  function credit(amount) {
    wallet.balance = Math.min(999999, wallet.balance + amount)
  }
  const limit = () => distance < 85 || distance > span - 100 ? 25 : line.limit
  const mph = () => speed / perMph
  const moving = () => stage === 'running'
  // Platforms extend beyond both end doors. Keep the call live until
  // the tail has cleared the platform, even on the long teak train.
  const trainEnd = () => {
    const rear = ((run?.cars ?? (line === distanceLine ? 6 : 3)) - 1) * spacing
    return rear > 20 && tenderEngine(style) ? saloonZ(rear) + 16 : rear + 16
  }
  const approach = line === distanceLine ? 112 : line === cavernLine ? 48 : 36
  const canDock = () => moving() && distance >= span - approach && distance <= span + trainEnd()
  const junction = () => stop(leg + 1) === line.branch
  const next = () => junction() && route > 0 ? line.branch + 1 : stop(leg + 1)
  function arrive() {
    arriving = true
    station = next()
    // Offer the other branch on the way home. Players can override this.
    if (station === line.end && line.branch >= 0) route = -route
    if (run) {
      run.rewards = Number(clean) + 2 * Number(accurate) + 4 * Number(smooth)
      run.delivered = bonus = 0
    } else {
      bonus = 50 + (clean ? 25 : 0) + (accurate ? 100 : 0)
      if (away < 0) credit(bonus)
    }
    leg++
    distance = speed = power = transfer = 0
    express = station === away
    stage = express ? 'opening' : 'arrived'
    if (express) away = -1
  }
  // A station jump starts a fresh outbound service without awarding a
  // stop bonus or another boarding fare. Keep leg numbers increasing so
  // that old requests cannot control the new departure.
  function visit(id, restart = false) {
    if (!Number.isInteger(id) || !line.stations[id] || (!restart && (distance || moving() || stage === 'docking'))) return false
    if (!restart && station === id) return true
    if (restart) away = -1
    const alternate = line.branch >= 0 && id === line.branch + 1
    const index = calls.indexOf(alternate ? line.branch : id)
    if (index < 0) return false
    leg += (calls.length + index - leg % calls.length) % calls.length || calls.length
    station = id
    arriving = false
    duty.reset()
    run?.resetTrip(leg)
    route = alternate ? 1 : -1
    resetDoors()
    distance = speed = power = effort = transfer = dwell = bonus = 0
    automatic = accurate = false
    express = true
    stage = 'waiting'
    return true
  }
  function leaveAt(id) {
    if (!Number.isInteger(id) || !line.stations[id]) return false
    away = id
    attended = false
    if (!automatic) action('pilot')
    return true
  }
  function action(key) {
    if (key === 'pilot') {
      automatic = !automatic
      dwell = power = 0
    }
    if (key === 'doors') {
      if (stage === 'waiting' || stage === 'arrived') stage = 'opening'
      else if (stage === 'ready') stage = 'reopening'
      else if (stage === 'boarded') stage = 'closing'
      else if (moving() && speed > 0) {
        if (door === 1 && hold < 4.5) hold = 0
        if (!door && !hold) {
          gap = 0.9
          if (++taps === 8) {
            taps = 0
            hold = 6
          }
        }
        return hold > 0 || door > 0
      }
    }
    if (key === 'go' && stage === 'ready') {
      stage = 'running'
      bonus = 0
      smooth = clean = true
      attended = away < 0
    }
    if (moving()) {
      if (key === 'go') power = power === 1 ? 0 : 1
      if (key === 'brake') power = power === -1 ? 0 : -1
      if (key === 'dock' && canDock()) {
        resetDoors()
        stage = 'docking'
        power = 0
        accurate = false
      }
    }
    if (split() && distance < fork && (key === 'tunnel' || key === 'village'))
      route = key === 'tunnel' ? -1 : 1
  }
  // Autopilot uses the same doors and docking rules as the driver. Slow
  // down before the speed restriction, then approach the stop at walking pace.
  function pilot(dt) {
    if (stage === 'waiting' || stage === 'arrived' || stage === 'boarded') {
      if (duty.owner) { dwell = 0; return 0 }
      dwell += dt
      if (dwell >= (stage === 'boarded' ? 3 : 0.85)) action('doors')
      return 0
    }
    dwell = 0
    if (stage === 'ready') action('go')
    if (!moving()) return 0
    const left = span - distance
    if (left <= 2 && speed < 2 && canDock()) {
      action('dock')
      return 0
    }
    const restricted = 24 * perMph
    // Reserve braking headroom for a long-coasting locomotive and for
    // frame-to-frame changes when approaching the 25 mph board.
    const deceleration = engine.brake * 0.6
    const target = Math.min(
      Math.min(limit() - 1, engine.mph) * perMph,
      Math.sqrt(restricted ** 2 + Math.max(0, left - 105) * 2 * deceleration),
      Math.sqrt(Math.max(0, left - 1) * 2 * deceleration),
    )
    return Math.max(-1, Math.min(1, (speed - target) * 3))
  }
  function startBoarding() {
    // Clear the departing riders' marks before rendering their replacements.
    duty.board(leg, run)
    stage = 'boarding'
  }
  function update(dt, axis = 0, aboard = true) {
    const before = distance, previousLeg = leg
    effort = 0
    if (away >= 0 && junction() && distance < fork && (away === line.branch || away === line.branch + 1))
      route = away === line.branch ? -1 : 1
    if (automatic && (aboard || away >= 0)) axis = pilot(dt)
    if (run && away >= 0) attended = false
    // The driver supplies the selected lever setting continuously.
    if (stage === 'ready' && axis < -0.2) {
      stage = 'running'
      bonus = 0
      smooth = clean = true
      attended = away < 0
    }
    if (axis && moving()) power = 0
    if (stage === 'opening' || stage === 'reopening') {
      door = Math.min(1, door + dt * 1.4)
      if (door === 1) {
        if (stage === 'reopening') stage = 'boarded'
        else if (run ? arriving : bonus) {
          stage = 'leaving'
          duty.open(leg, run)
        } else startBoarding()
      }
    } else if (stage === 'boarding' || stage === 'leaving') {
      transfer += dt
      if (transfer >= 4.8) {
        transfer = 0
        if (stage === 'leaving') {
          if (run) {
            bonus = run.settle(leg, attended && away < 0)
            credit(bonus)
          }
          arriving = false
          startBoarding()
        } else {
          stage = 'boarded'
          if (!run && !express && away < 0) credit(20)
        }
      }
    } else if (stage === 'closing') {
      door = Math.max(0, door - dt * 1.4)
      if (!door) stage = 'ready'
    } else if (moving()) {
      effort = axis ? -axis : power
      if (effort <= -0.95 && mph() > 5 && !automatic) smooth = false
      const top = (automatic ? engine.mph : manualLimit(engine.mph, effort)) * perMph
      // A slower train can be selected on the move. Ease down to its
      // top speed while preserving manual braking and the current position.
      const acceleration = effort > 0 ? effort * engine.pull : effort < 0 ? effort * engine.brake : -engine.coast
      const deceleration = effort > 0 && effort < 1 ? engine.brake * 0.35 : engine.brake
      const cap = Math.max(top, speed - deceleration * dt)
      speed = Math.min(cap, Math.max(0, speed + acceleration * dt))
      distance += speed * dt
      if (mph() > limit() + 0.01) clean = false
      // Auto keeps its safety brake. Manual drivers can pass the docking window.
      const safe = Math.sqrt(Math.max(0, (span + 17 - distance) * 2 * engine.brake))
      if (automatic && speed > safe) {
        smooth = false
        speed = safe
        effort = -1
      }
      if (distance > span + trainEnd()) {
        station = next()
        if (station === line.end && line.branch >= 0) route = -route
        leg++
        distance -= span
        accurate = smooth = clean = arriving = false
        bonus = 0
        // Expire missed tickets without issuing replacements or collecting fares.
        run?.miss(leg)
        duty.reset()
      }
      if (gap > 0 && (gap -= dt) <= 0) taps = 0
      hold = Math.max(0, hold - dt)
      door = hold ? Math.min(1, door + dt * 1.4) : Math.max(0, door - dt * 1.4)
      if (!speed) {
        resetDoors()
        power = 0
        if (Math.abs(distance - span) * metres <= 2) {
          accurate = !automatic
          arrive()
        }
      }
    } else if (stage === 'docking') {
      const delta = span - distance
      // Brake into the stop, or draw back smoothly if we overshot.
      const target = Math.min(12, Math.sqrt(8 * Math.abs(delta)), .7 + Math.abs(delta))
      speed = Math.min(target, speed + 4 * dt)
      distance += Math.sign(delta) * Math.min(Math.abs(delta), dt * speed)
      if (distance === span) arrive()
    }
    // Keep the wheel angle continuous across the distance reset at a stop,
    // including the short reverse motion when docking after an overshoot.
    travel += (leg !== previousLeg ? span + distance : distance) - before
  }
  // The guest mirrors the host's wallet across both lines. Send the balance
  // directly so purchases and missed frames need no special handling.
  function frame() {
    const data = [leg, station, distance, speed, stage, door, transfer, route, automatic, bonus, effort, travel, wallet.balance]
    if (away >= 0) data.push(away)
    return data
  }
  // Between corrections the visitor can turn the wheels and move the scenery.
  // Never run station arrivals, ticketing or the host's career on this path.
  let lead = 0
  function coast(dt) {
    if (!moving() || !speed) return
    const seconds = Math.max(0, Math.min(dt, 0.15 - lead))
    lead += seconds
    const advance = Math.max(0, Math.min(speed * seconds, span + trainEnd() - distance))
    distance += advance
    travel += advance
  }
  function follow(data) {
    if (data[0] < leg) return
    lead = 0
    away = data[13] ?? -1
    ;[leg, station, distance, speed, stage, door, transfer, route, automatic, bonus, effort, travel, wallet.balance] = data
  }
  return {
    action, update, credit, line, frame, follow, coast, visit, leaveAt, duty,
    rejoin() { away = -1 },
    get away() { return away },
    get detached() { return away >= 0 && (station !== away || moving() || stage === 'docking') },
    get offset() {
      if (away < 0) return 0
      if (station === away) return -distance
      return next() === away ? span - distance : Infinity
    },
    useCareer(profile) {
      run = profile
      engine = profile.engine
    },
    get career() { return run },
    setEngine(nextStyle) { style = nextStyle; engine = run?.engine ?? handling(style) },
    get effort() { return effort },
    get travel() { return travel },
    // Positive distance means that ordinary braking now would stop short.
    // Negative distance means the train needs a stronger brake application.
    get stopMargin() {
      return (span - distance - stopDistance(speed, engine.brake * 0.5)) * metres
    },
    get guide() {
      if (automatic || !moving() || (span - distance) * metres >= 160) return
      // Allow half a metre for discrete brake steps. Rounding 2.4 m to
      // 2 m here used to show green just outside the manual stop window.
      const margin = this.stopMargin
      return Math.sign(margin) * Math.min(36, Math.ceil(Math.abs(margin) + 0.5))
    },
    get braking() {
      if (!moving() || !speed) return ''
      const left = span - distance
      const stop = stopDistance(speed, engine.brake) + speed * 1.25
      if (left <= stop) return 'Stop'
      if (mph() > limit() + 0.01) return limit() + ' mph'
      if (left > 100 && mph() > 25 && left - 100 <= stop - stopDistance(25 * perMph, engine.brake)) return '25 mph'
      return ''
    },
    spend(amount) {
      if (!Number.isInteger(amount) || amount < 0 || amount > wallet.balance) return false
      wallet.balance -= amount
      return true
    },
    get automatic() { return automatic },
    get station() { return station },
    get next() { return next() },
    get split() { return split() },
    // A fixed approach distance keeps the prompt steady even while braking.
    get forkAhead() {
      const remaining = Math.ceil((fork - distance) * metres)
      return moving() && split() && remaining > 0 && remaining <= 150 ? remaining : 0
    },
    get junction() { return junction() },
    get terminus() { return leg % calls.length < calls.length / 2 ? line.end : 0 },
    get leg() { return leg },
    get stage() { return stage },
    get door() { return door },
    get platformOpen() {
      return door === 1 && (stage === 'boarding' || stage === 'leaving' || stage === 'boarded')
    },
    get transfer() { return transfer },
    get distance() { return distance },
    get route() { return route },
    get speed() { return speed },
    get power() { return power },
    get mph() { return Math.round(mph()) },
    get limit() { return limit() },
    get dock() { return canDock() },
    get tailClearance() { return trainEnd() },
    get bonus() { return bonus },
    get money() { return wallet.balance },
  }
}
