import { breadth } from './rail-dimensions.mjs'
import { rearPair } from './rail-jobs.mjs'
import { bayFacing } from './rail-fittings'
import { attention } from './rail-attention.mjs'
import { star } from '../characters/actions/festive'
import { ticketPaper } from './rail-tickets'
import { canCheck, reach } from './rail-inspection.mjs'
import { passengerDetail } from './rail-detail'
import * as T from 'three'
import { crowdGestures } from '../characters/actions/gestures'
import { bake, box, group, disk, vec, clamp, type Parts } from './common'
import { conversations, manifest, cavernLine, distanceLine, type service } from './valley.mjs'
import { actorId, origin, destination } from './rail-career.mjs'
import { connection, hasConnection, labels, routes } from './rail-timetable.mjs'
import { platformFriends } from './rail-friends'
import { reliefDriver } from './rail-driver'
import { passengerLevel, passengerX, spacing, saloonZ } from './rail-walk.mjs'

// Walk along the corridor before turning into the bay. Reversing the
// transfer progress walks a departing passenger back out the same way.
function compartmentRider(t: number, platform: number, seat: number, row: number) {
  const board = T.MathUtils.smoothstep(t, .15, .46)
  const along = T.MathUtils.smoothstep(t, .46, .69)
  const enter = T.MathUtils.smoothstep(t, .69, .87)
  const sit = T.MathUtils.smoothstep(t, .87, 1)
  return {
    x: T.MathUtils.lerp(T.MathUtils.lerp(platform, .64, board), seat, enter),
    z: T.MathUtils.lerp(2.265 * along, row, sit),
  }
}

type Position = { x: number; z: number }
type Rider = {
  shown: number
  reacted: number
  punched: boolean
  x: number
  z: number
  ticket: number
  place: string
  move: string
  time: number
  partner?: Rider
}

export function passengerFigure(root: T.Group, pack: Parts['pack'], index: number) {
  const card = pack.cards[index]
  const body = group(root)
  body.add(pack.figure(index))
  const size = new T.Box3().setFromObject(body).getSize(vec())
  body.scale.setScalar(Math.min(1.42, 1.08 / size.y, 1.08 / size.x, 0.87 / size.z))
  passengerDetail(root, body, pack)
  return crowdGestures(body, card.color, card.id)
}

export function passengers(world: T.Group, train: T.Group[], pack: Parts['pack'], gaze: T.Ray, paired = false) {
  const chat = conversations()
  const count = Math.min(6, Math.floor(pack.bossIndex / 3))
  // Room players start with the same pack slots and boarding order.
  let seed = 27
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const preferred = pack.cards.findIndex(card => card.id === 'gray')
  const driver = preferred >= 0 && preferred < pack.bossIndex ? preferred : 0
  const pilot = reliefDriver(train[0], pack)
  const slots = pack.cards.slice(0, pack.bossIndex).map((_, i) => i).filter(i => i !== driver)
  const parties = manifest(slots.map(i => pack.cards[i]), paired ? random : Math.random, count)
  const levels = Array<number>(pack.bossIndex).fill(-1)
  const paper = ticketPaper()
  const alert = new T.Group()
  box(alert, '#ff592c', 0, 0.12, 0, 0.065, 0.13, 0.065)
  box(alert, '#ffbb1b', 0, 0, 0, 0.056)
  bake(alert)
  alert.visible = false
  function makeRider(index: number) {
    const root = group(world)
    root.visible = false
    const card = pack.cards[index]
    root.name = 'Passenger · ' + card.name
    let pose: ReturnType<typeof crowdGestures> | undefined
    function prepare() {
      if (pose) return false
      pose = passengerFigure(root, pack, index)
      return true
    }
    function gesture(cmd: string, progress: number) {
      // A remote frame or fast travel can arrive before the idle callback.
      prepare()
      pose!(cmd, progress)
    }
    const mark = alert.clone()
    root.add(mark)
    const stamp = group(root, 0, 1.04, 0)
    box(stamp, '#082b36', 0, 0, 0, 0.25, 0.16, 0.022)
    for (const side of [-1, 1]) {
      box(stamp, '#73ffb2', 0.023, 0, side * 0.017, 0.035, 0.13, 0.012).rotation.z = -0.72
      box(stamp, '#73ffb2', -0.044, -0.02, side * 0.017, 0.035, 0.072, 0.012).rotation.z = 0.72
    }
    bake(stamp)
    stamp.visible = false
    const offer = paper.clone()
    root.add(offer)
    const stars = group(root)
    for (let i = -1; i <= 1; i++) star(stars, 0.29 * i, i ? 0 : 0.19, 0, 0.104)
    return { root, prepare, gesture, mark, stamp, offer, stars, index, name: card.name }
  }
  const riders = parties.flatMap((party, groupId) => party.map((slot, seat) => ({
    ...makeRider(slots[slot]), glance: attention(slots[slot]), actor: { shown: 0, reacted: -10, punched: false, ticket: -1, place: '', move: '', time: 0, x: 0, z: 0 } as Rider,
    luggage: -1, seat: seat % 2, row: Math.floor(seat / 2), groupId,
  })))
  // The whole queue shares one soft contact shadow draw. Keep each patch
  // on the paving as passengers bob and remove it when they board.
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1.23, .94).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `varying vec2 point;
        void main(){
          point=uv*2.-1.;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `varying vec2 point;
        void main(){gl_FragColor=vec4(.09,.06,.11,.58*pow(max(0.,1.-dot(point,point)),3.));}`,
    }), riders.length)
  shadows.frustumCulled = false
  shadows.count = 0
  world.add(shadows)
  const shadowMatrix = new T.Matrix4()
  // Swap the reserve with an offstage performer. The ticket, conversation
  // and seat belong to the role, so nobody disappears mid-journey.
  let reserve = makeRider(driver)
  let first = true
  function changeDriver(index?: number) {
    if (index === undefined) {
      const offstage = riders.filter(r => !r.root.visible)
      const choices = (offstage.length ? offstage : riders.filter(r => r.actor.place !== 'seat')).map(r => r.index)
      if (first || !choices.length) choices.push(reserve.index)
      index = choices[Math.floor(Math.random() * choices.length)]
    }
    first = false
    const rider = riders.find(r => r.index === index)
    if (rider) {
      const { root, prepare, gesture, mark, stamp, offer, stars, index, name } = rider
      root.visible = false
      Object.assign(rider, reserve)
      reserve = { root, prepare, gesture, mark, stamp, offer, stars, index, name }
    }
    return reserve.index
  }
  const friends = platformFriends(world, pack, riders, gaze)
  // Keep every ticket and seat in manifest order. Build just the opening
  // party and its actual platform friends before handing over to the player.
  function* opening(trip: ReturnType<typeof service>) {
    const booked = trip.career?.tickets.filter(Boolean).map(actorId)
    const firstParty = trip.line === cavernLine ? 1 : 0
    for (const [i, rider] of riders.entries()) {
      rider.root.visible = booked ? booked.includes(i) : rider.groupId === firstParty
      if (rider.root.visible && rider.prepare()) yield
    }
    yield* friends.choose(routes.indexOf(trip.line) * 7 + trip.station)
    if (reserve.prepare()) yield
  }
  function* later() {
    for (const rider of riders) if (rider.prepare()) yield
  }
  const coins = Array.from({ length: 12 }, () => {
    const coin = disk(world, '#ffc52c', 0, 0, 0, 0.114, 0.035)
    coin.rotation.z = Math.PI / 2
    coin.visible = false
    return coin
  })
  const actors = riders.map(r => r.actor)
  const centre = vec()
  const sphere = new T.Sphere(centre, 0.39)
  const hit = vec()
  // The first seat on each inbound service is a through booking.
  // Carry the real pack slot across to the other platform at Central.
  function connector(trip: ReturnType<typeof service>) {
    const ticket = trip.career?.tickets[0]
    if (trip.career) return ticket && destination(ticket) === (trip.leg % 4 || 4) ? riders[actorId(ticket)].index : undefined
    const party = (trip.leg + (trip.line === cavernLine ? 1 : 0) + 2) % 3
    return riders[party * count].index
  }
  function find(ray: T.Ray, bounds?: T.Box3) {
    let nearest = Infinity
    let selected
    for (const r of riders) {
      if ((!r.actor.place && r.actor.ticket < 0) || !r.root.visible || !r.root.parent!.visible) continue
      centre.copy(r.root.position)
      if (r.root.parent !== world) centre.applyMatrix4(r.root.parent!.matrix)
      centre.y += 0.5
      if (!ray.intersectSphere(sphere, hit)) {
        if (!r.offer.visible) continue
        world.worldToLocal(r.offer.getWorldPosition(centre))
        if (!ray.intersectSphere(sphere, hit)) continue
      }
      const distance = hit.distanceTo(ray.origin)
      if (distance < nearest) {
        nearest = distance
        selected = r
        if (bounds) sphere.getBoundingBox(bounds)
      }
    }
    return selected
  }
  function ticketPosition(seat: number, p: T.Vector3) {
    const rider = riders.find(r => r.actor.ticket === seat && r.root.visible)
    if (!rider) return false
    p.copy(rider.root.position)
    if (rider.root.parent !== world) p.applyMatrix4(rider.root.parent!.matrix)
    p.y += 0.42
    return true
  }
  function ticketDistance(seat: number, from: Position) {
    const a = riders.find(r => r.actor.ticket === seat && r.root.visible)?.actor
    return a ? Math.hypot(a.x - from.x, a.z - from.z) : Infinity
  }
  // Only an occupied seat in the inspector's current coach can be punched.
  // Both screen picking and the host's validation use the same manifest.
  function ticket(trip: ReturnType<typeof service>, coach: number, ray?: T.Ray, wanted?: number, from?: Position) {
    let best = -1, distance = Infinity
    const target = ray && find(ray)
    if (ray && !target) return -1
    for (const r of riders) {
      const seat = r.actor.ticket
      if (!r.root.visible || seat < 0 || (target && target !== r) ||
          (wanted !== undefined && wanted !== seat) || Math.round(r.actor.z / spacing) !== coach) continue
      if (!target && wanted === undefined && (trip.duty.checked & (1 << seat))) continue
      if (trip.stage === 'leaving' && !(trip.duty.runners & (1 << seat))) continue
      if (!from || ray) return seat
      const d = Math.hypot(r.actor.x - from.x, r.actor.z - from.z)
      if (d < distance) { best = seat; distance = d }
    }
    return best
  }
  function focus(ray: T.Ray, bounds: T.Box3) {
    return !!find(ray, bounds) || friends.find(ray, bounds) >= 0
  }
  function greet(ray: T.Ray, trip: ReturnType<typeof service>) {
    const selected = find(ray)
    if (selected) {
      const a = selected.actor
      a.partner = undefined
      a.move = 'wave'
      a.time = 1.8
      const onward = (stop: number, first: boolean) => {
        const name = trip.line.stations[stop]
        if (!first || !hasConnection(routes.indexOf(trip.line), stop)) return name
        const link = connection(routes.indexOf(trip.line), 0, stop)
        return name + ' → ' + labels[link.to] + ' at ' + routes[link.to].stations[link.platform] + ' → ' + link.destination
      }
      const ticket = trip.career?.tickets.find(t => t && riders[actorId(t)] === selected)
      if (ticket) {
        const { line, leg, route } = trip
        const inbound = leg % 8 >= 4
        const stop = line.calls[((inbound ? 4 : 0) + destination(ticket)) % 8]
        return selected.name + ' → ' + onward(stop === line.branch && route > 0 ? stop + 1 : stop, ticket === trip.career?.tickets[0])
      }
      const arrival = ['arrived', 'opening', 'leaving'].includes(trip.stage) && trip.bonus > 0
      const stop = arrival || a.place === 'exit' ? trip.station : trip.next
      return selected.name + ' → ' + onward(stop, !selected.row && !selected.seat)
    }
    return friends.greet(ray)
  }

  function music(eye: T.Vector3) {
    levels.fill(-1)
    for (const { root, index } of riders) {
      if (!root.visible || !root.parent!.visible) continue
      centre.copy(root.position)
      if (root.parent !== world) centre.applyMatrix4(root.parent!.matrix)
      centre.y += 0.67
      levels[index] = passengerLevel(centre.distanceTo(eye))
    }
    friends.music(eye, levels)
    return levels
  }

  // Continue away from the doorway to the concourse on a through ticket.
  function changePlatforms(root: T.Group, transfer: number, time: number) {
    const t = clamp((transfer - 2.3) / 2.49, 0, 1)
    root.position.x += 3.42 * t
    root.position.z -= 1.46 * t
    root.position.y += 0.06 * Math.abs(Math.sin(time * 13)) * Math.sin(t * Math.PI)
    root.rotation.y = 1.97
  }

  function sprint(root: T.Group, transfer: number, time: number) {
    const t = clamp((transfer - 1.65) / 2.6, 0, 1)
    root.position.x += t * 2.6
    root.position.z -= t * 5
    root.position.y += 0.11 * Math.abs(Math.sin(time * 23))
    root.rotation.z = 0.14 * Math.sin(time * 23)
    root.rotation.y = 2.65
  }

  function careerRiders(trip: ReturnType<typeof service>, time: number) {
    const { stage, leg, transfer, career: run } = trip
    if (!run) return
    const alighting = stage === 'arrived' || stage === 'opening' || stage === 'leaving'
    for (const rider of riders) { rider.root.visible = false; rider.actor.ticket = -1 }
    for (const coin of coins) coin.visible = false
    for (let i = 0; i < run.tickets.length; i++) {
      const ticket = run.tickets[i]
      if (!ticket) continue
      const rider = riders[actorId(ticket)]
      const { actor, root } = rider
      const coach = run.firstCoach + Math.floor(i / 4), seat = i % 4
      const leaving = alighting && destination(ticket) === (leg % 4 || 4)
      const newRider = !alighting && origin(ticket) === leg % 4 && (stage === 'waiting' || stage === 'boarding')
      const order = leaving ? seat : (seat + 2) % 4
      const dash = leaving && !!(trip.duty.runners & (1 << i))
      const progress = dash ? clamp(transfer / 1.65, 0, 1) : clamp((transfer - order * 0.65) / 2.25, 0, 1)
      const t = leaving && stage === 'leaving' ? 1 - progress : newRider ? progress : 1
      const side = seat % 2 ? 1 : -1
      const sit = T.MathUtils.smoothstep(t, 0.83, 1)
      const stride = t > 0 && t < 1 ? Math.sin(time * (dash ? 24 : 12)) : 0
      const style = train[coach].userData.style
      const cushion = passengerX(style, coach, side, .59)
      const platform = 2.22 + seat % 2 * .82, row = seat < 2 ? 1.59 : 2.94
      const bay = style === 'pacific' && coach === 2 ? compartmentRider(t, platform, cushion, row) : undefined
      const x = bay?.x ?? (platform * Math.max(0, 1 - t / .52) + sit * cushion)
      const z = (bay?.z ?? row * T.MathUtils.smoothstep(t, .48, .85)) +
        (leaving ? -1 : 1) * (0.85 + Math.floor(seat / 2) * 0.85) * clamp(1 - t * 4, 0, 1)
      const parent = t === 1 ? train[coach] : world
      if (parent !== root.parent) parent.add(root)
      const place = t === 1 ? 'seat' : t > 0 ? '' : leaving ? 'exit' : 'queue'
      if (actor.place !== place) {
        actor.move = ''
        actor.partner = undefined
      }
      actor.place = place
      actor.x = x
      actor.z = z + coach * spacing
      actor.ticket = t === 1 || dash ? i : -1
      root.visible = !trip.detached || Math.abs(trip.offset) < 100
      root.position.set(x, 0.4 + sit * 0.28 + 0.05 * Math.abs(stride), parent === world ? platformZ(actor.z) + trip.offset : z)
      root.rotation.z = stride * 0.05
      rider.seat = seat % 2
      // Keep the same owner while walking to the seat and after boarding.
      if (seat < 2 && (newRider || t === 1)) rider.luggage = coach * 2 + seat
      if (dash && t === 0) sprint(root, transfer, time)
      else if (i === 0 && leaving && stage === 'leaving' && t === 0)
        changePlatforms(root, transfer, time)
      if (leaving && t < 0.09 && trip.away < 0) {
        const coin = coins[i]
        coin.visible = true
        coin.position.set(x, 1.7 + Math.sin(time * 5) * 0.08, actor.z)
        coin.rotation.y = time * 4
      }
    }
    for (const rider of riders) if (!rider.root.visible) rider.actor.place = ''
  }

  const platformZ = (z: number) => train[1].scale.z > 1 ? saloonZ(z) : z
  function update(trip: ReturnType<typeof service>, dt: number, time: number, locomotive: boolean, platformLeg: number, style: string, inspector?: Position, now = time) {
    const { leg, stage, transfer, distance } = trip
    const { span } = trip.line
    const detached = trip.detached
    const approach = detached && trip.next === trip.away
    const waiting = detached && Math.abs(trip.offset) > 100
    const shift = trip.line === cavernLine ? 1 : 0
    const party = ((waiting && !approach ? platformLeg : leg) + shift) % 3
    for (const rider of riders) rider.luggage = -1
    if (trip.career) careerRiders(trip, time)
    else for (const rider of riders) {
      const { root, actor, groupId, seat, row: pair } = rider
      // The first two pairs share the lounge on a steam train. Fill the
      // far bench first so nobody has to walk through another passenger.
      actor.ticket = -1
      // Some long-distance sets have overhead shelves only in the
      // restaurant section. Seat the last pair opposite the diners.
      const saloon = pair === 2 && trip.line === distanceLine && rearPair(style)
      const coach = saloon ? 4 : locomotive ? Math.max(1, pair) : pair
      const extra = locomotive && pair === 0
      const cushion = passengerX(style, coach, seat ? 1 : -1)
      const role = (groupId - party + 3) % 3
      if (detached) {
        // While an unattended train passes, keep its seated party attached
        // to the moving coaches and its next party on the fixed platform.
        const riding = role === 0 && !waiting
        const queue = role === (approach ? 1 : waiting ? 0 : 2)
        root.visible = riding || queue
        const parent = riding ? train[coach] : world
        if (root.parent !== parent) parent.add(root)
        actor.place = riding ? 'seat' : queue ? 'queue' : ''
        actor.x = riding ? cushion : 2.25 + seat * 0.52
        const z = riding ? (extra || saloon ? 2.94 : 1.59) : 0.75 + seat * 0.8 + (extra ? 0 : locomotive && coach === 1 ? 1.6 : 0)
        actor.z = z + coach * spacing
        root.position.set(actor.x, riding ? 0.68 : 0.4, riding ? z : platformZ(actor.z))
        root.rotation.z = 0
        continue
      }
      const arriving = role === 2 && trip.bonus > 0
      const outside = role === 1
      const leaving = arriving && stage === 'leaving'
      const boarding = role === 0 && stage === 'boarding'
      const riding = role === 0 && ['boarded', 'closing', 'ready', 'reopening', 'running', 'docking'].includes(stage)
      const seated = riding || (arriving && (stage === 'arrived' || stage === 'opening'))
      const gone = role === 2 && !seated && !leaving
      root.visible = outside ? span - distance < 206 : !gone || (arriving && distance < 35)
      if (!root.visible) {
        actor.place = actor.move = ''
        continue
      }
      const parent = riding ? train[coach] : world
      if (root.parent !== parent) parent.add(root)
      const row = extra || saloon ? 2.94 : 1.59
      // Stagger the queue. Pairs use their own coach door, then turn
      // down the aisle before sliding into their own reserved seat.
      const order = locomotive && coach === 1 ? (extra !== leaving ? 0 : 2) + seat : seat
      if (role === 0 && !extra) rider.luggage = coach * 2 + seat
      const slot = pair * 2 + seat
      const dash = leaving && !!(trip.duty.runners & (1 << slot))
      const progress = dash ? clamp(transfer / 1.65, 0, 1) : clamp((transfer - (locomotive ? order * 0.82 : seat * 1.44 + coach * 0.42)) / 2.3, 0, 1)
      const t = seated ? 1 : boarding ? progress : leaving ? 1 - progress : 0
      const queue = clamp(1 - t * 4.4, 0, 1)
      const aisle = T.MathUtils.smoothstep(t, 0.52, 0.86)
      const sit = T.MathUtils.smoothstep(t, 0.84, 1)
      const walk = t > 0 && t < 1
      const stride = walk ? Math.sin(time * (dash ? 24 : 12)) : 0
      const bay = style === 'pacific' && coach === 2 ? compartmentRider(t, 2.25, cushion, row) : undefined
      const x = (bay?.x ?? (2.25 * Math.max(0, 1 - t / .56) + sit * cushion)) + queue * (seat * .52 + (arriving ? 1 : 0))
      const z = queue * (arriving ? -1 : 1) * (.75 + order * .8) + (bay?.z ?? row * aisle)
      const place = walk ? '' : t === 1 ? 'seat' : arriving ? 'exit' : outside ? '' : 'queue'
      if (actor.place !== place) {
        actor.move = ''
        actor.partner = undefined
      }
      actor.place = place
      actor.x = x
      actor.z = z + coach * spacing
      root.position.set(x, 0.4 + sit * 0.28 + 0.055 * Math.abs(stride), riding ? z : platformZ(actor.z) + distance - (outside ? span : 0))
      root.rotation.z = stride * 0.055
      actor.ticket = seated || dash || ((boarding || leaving) && t === 1) ? slot : -1
      if (dash && t === 0) sprint(root, transfer, time)
      else if (arriving && !pair && !seat) {
        if (leaving && t === 0) changePlatforms(root, transfer, time)
        else if (!seated && !leaving) {
          root.visible = false
          actor.place = ''
        }
      }
    }
    shadows.count = 0
    shadows.instanceMatrix.needsUpdate = true
    chat(dt, actors)
    for (const { actor: a, root, gesture, seat, index, mark, stamp, offer, stars, glance } of riders) {
      if (!root.visible) continue
      if (root.parent === world && root.position.x > 1.56 && root.position.x < 6.16) {
        shadows.setMatrixAt(shadows.count++, shadowMatrix.makeTranslation(root.position.x + .058, .41, root.position.z))
      }
      root.scale.x = 1 / breadth
      root.scale.z = root.parent === world ? 1 : 1 / (root.parent?.scale.z ?? 1)
      const b = a.partner
      const side = seat % 2 ? 1 : -1
      const facing = a.place === 'seat' ? bayFacing(style, side, root.position.z > 2) : 0
      const angle = facing === 1 ? .33 : facing === -1 ? Math.PI - .33 : Math.PI / 2
      let yaw = a.place === 'seat' ? -side * angle : -1.95
      if (!a.place && stage === 'leaving') yaw = 1.65
      if (a.move && b && b.place === a.place)
        yaw = Math.atan2(b.x - a.x, b.z - a.z)
      else if (a.move && !b) yaw = a.place === 'seat' ? (seat % 2 ? -2.85 : 2.85) : 2.02
      // Leave the tickets and conversation partners intact. The door slide
      // blends each frightened rider back to their own seat as it closes.
      const alarm = stage === 'running' && a.place === 'seat' ? trip.door : 0
      const punched = a.ticket >= 0 && !!(trip.duty.checked & (1 << a.ticket))
      const escaping = a.ticket >= 0 && !!(trip.duty.runners & (1 << a.ticket))
      stamp.visible = !!trip.duty.owner && punched && a.place === 'seat' && !alarm
      if (stamp.visible) stamp.rotation.y = Math.PI - root.rotation.y + (seat ? 1 : -1) * 0.5
      mark.visible = alarm > 0 || (escaping && !punched)
      if (escaping) {
        mark.position.y = 1.17
        mark.scale.setScalar(1)
        yaw = a.place === 'exit' ? 2.65 : 1.65
      }
      const running = a.ticket >= 0 && trip.duty.chase === a.ticket
      const near = inspector && a.ticket >= 0 && !alarm && !running && canCheck(stage) &&
        Math.hypot(a.x - inspector.x, a.z - inspector.z) <= reach
      const kind = trip.duty.kind(a.ticket)
      if (punched && !a.punched && inspector) a.reacted = time
      a.punched = punched
      const reaction = punched && inspector ? clamp((time - a.reacted) / 1.45, 0, 1) : 1
      const showing = near && !punched && trip.duty.held < 0 && trip.duty.chase < 0
      a.shown = clamp(a.shown + (showing ? 3.5 : -6) * dt, 0, 1)
      offer.visible = a.shown > 0 && kind !== 'missing' && !punched && trip.duty.held !== a.ticket && a.ticket >= 0
      if (offer.visible) {
        offer.position.set(0.1, 0.18 + 0.25 * a.shown, 0.36 * a.shown)
        offer.rotation.set(-0.28, 0, 0.09 + 0.06 * Math.sin(time * 3))
        offer.scale.setScalar(a.shown)
      }
      stars.visible = reaction < 1 && kind === 'valid'
      if (stars.visible) {
        stars.position.set(0, 0.84 + reaction * 0.54, 0.24)
        stars.scale.setScalar(Math.sin(reaction * Math.PI))
        stars.rotation.z = Math.sin(reaction * 8) * 0.16
      }
      if (near && inspector && (!punched || reaction < 1)) yaw = Math.atan2(inspector.x - a.x, inspector.z - a.z)
      // Compare in station space, then turn relative to the curved coach.
      centre.copy(root.position)
      const car = root.parent === world ? null : root.parent
      if (car) centre.applyMatrix4(car.matrix)
      const idle = !near && !escaping && !running && !alarm && reaction >= 1 && !!a.place
      const looking = glance.watch(dt, gaze, centre, 0.62) && idle
      root.rotation.x = idle ? glance.tilt : 0
      if (running) {
        const age = Math.max(0, now - trip.duty.started)
        const step = Math.sin(age * 20)
        const rise = T.MathUtils.smoothstep(age, 0, 0.34)
        const dz = (0.78 + 2.31 * Math.cos(age * 1.82) - (a.z - Math.round(a.z / spacing) * spacing)) * rise
        a.x = root.position.x *= 1 - rise
        a.z += dz
        root.position.z += dz
        root.position.y += rise * (-0.24 + 0.09 * Math.abs(step))
        root.rotation.z = step * 0.14
        yaw = Math.sin(age * 1.82) > 0 ? Math.PI : 0
        mark.visible = true
        mark.position.y = 1.14
        mark.scale.setScalar(1)
        gesture('cheer', 0.5 + 0.3 * step)
      } else if (alarm) {
        const rush = T.MathUtils.smoothstep(alarm, 0, 1)
        const side = seat ? 1 : -1
        const rear = root.position.z > 2
        const phase = time * 3.9 + side * 0.95 + index * 0.21
        const stride = Math.sin(phase * 5)
        const centre = rear ? 2.22 : 0.23
        const z = centre + Math.sin(phase) * (rear ? 0.68 : 1.02)
        root.position.x += (side * 0.21 - root.position.x) * rush
        root.position.z += (z - root.position.z) * rush
        root.position.y += (0.1 * Math.abs(stride) - 0.24) * rush
        root.rotation.z = 0.17 * stride * rush
        yaw = Math.atan2(-0.26 * side, Math.cos(phase))
        mark.position.y = 1.17 + 0.04 * stride
        mark.scale.setScalar(rush)
        gesture('cheer', 0.5 + 0.31 * stride)
      } else if (reaction < 1) {
        gesture(kind === 'valid' ? 'cheer' : 'sad', reaction)
        root.position.y += (kind === 'valid' ? 0.1 : -0.11) * Math.sin(reaction * Math.PI)
      } else if (showing) gesture(kind === 'missing' ? 'sad' : 'talk', 0.42)
      else if (looking) {
        yaw = glance.yaw - (car?.rotation.y ?? 0)
        gesture(glance.wave ? 'wave' : '', glance.wave)
      } else gesture(a.move, clamp(1 - a.time / 1.8, 0, 1))
      root.rotation.y += Math.atan2(Math.sin(yaw - root.rotation.y), Math.cos(yaw - root.rotation.y)) *
        (1 - Math.exp(-dt * (alarm ? 19 : 8)))
    }
  }
  function hide() {
    shadows.count = 0
    for (const { root } of riders) root.visible = false
    for (const coin of coins) coin.visible = false
  }
  // Keep a boarding case attached to its actual passenger until the
  // passenger sits down or a player offers to carry it.
  function carrier(job: number) {
    return riders.find(r => r.root.visible && r.luggage === job && r.root.parent === world && r.actor.ticket < 0)?.root
  }
  function thank(root: T.Group) {
    const rider = riders.find(r => r.root === root)
    if (rider) {
      rider.actor.move = 'wave'
      rider.actor.time = 1.8
    }
  }
  function luggageOwner(car: T.Group, side: number, job?: number) {
    const seated = (r: typeof riders[number]) => r.root.visible && r.root.parent === car && r.actor.place === 'seat'
    if (job !== undefined) return riders.find(r => seated(r) && r.luggage === job)?.root
    return riders.find(r => seated(r) && r.root.position.x * side > 0)?.root ?? riders.find(seated)?.root
  }
  return { opening, later, friends, driver, changeDriver, count, carrier, thank, luggageOwner, connector, focus, ticket, ticketDistance, ticketPosition, greet, update, pilot, music, hide }
}
