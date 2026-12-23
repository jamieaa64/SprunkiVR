import * as T from 'three'
import { clamp, dragLook, group, vec, type Button, type Game, type Hero, type Parts } from './common'
import { leverEffort, leverNotch, specification, steamPowered } from './rail-engines.mjs'
import { categories, depot, paints } from './rail-depot.mjs'
import { branchX, fork, metres, network, skyX } from './valley.mjs'
import { career, careerName, upgrades } from './rail-career.mjs'
import { ambience } from './rail-ambience'
import { stationBoards, type Transfer } from './rail-board'
import { traffic } from './rail-traffic'
import { callingAt, clock, connection, interchange as walkway, labels, passengerService, schedule, scheduledTransfers, serviceId, throughService } from './rail-timetable.mjs'
import { runningSound } from './rail-audio'
import { carriage, depotOffset, depotScale, turntable } from './rail-car'
import { scenery } from './rail-scenery'
import { shops } from './rail-shops'
import { visits } from './rail-visits'
import { passengers } from './rail-passengers'
import { concourse, passageEntry } from './rail-concourse'
import { central, terminals, skyLift } from './rail-central'
import { angle, avatar, meetAt, meetYaw, partner, visitor, type Pose } from './rail-crew'
import { destinations, railActions } from '../social/rail-wire.mjs'
import type { Message } from '../social/link'
import { engine, fleet } from './rail-fleet.mjs'
import { blinkers, trainPerformance } from './train-comfort'
import { ownership, railHud, todo, upgradeInfo } from './rail-hud'
import { lineMap } from './rail-map'
import { railInput } from './rail-input'
import { steamEngine } from './rail-steam'
import { cabControls } from './rail-cab'
import { panelArt } from './rail-panel'
import { drivingTablet } from './rail-tablet'
import { hasShops, atDoor, coachAt, coaches, depth, doorZ, insideEdge, landing, level, onPlatform, onSteps, passageLength, passageStep, passageX, platformEdge, rear, spacing, stairX, startWalk, seats, walk } from './rail-walk.mjs'
import './rail.css'
export { railButton, railTile } from './rail-hud'

const views = ['Seat', 'Window', 'Chase', 'Orbit', 'Aerial', 'Trackside', 'Platform']
const up = vec(0, 1, 0)
type Mode = 'walk' | 'seat' | 'drive'

export function rail(parts: Parts, who: Hero, careerMode = false): Game {
  const { pack, book, band, sound, xr, room } = parts
  const paired = room.live, guest = paired && room.role === 'guest'
  const other = partner(who)
  const role = paired ? guest ? 'Guest' : 'Host' : ''
  const partnerRole = guest ? 'Host' : 'Guest'
  const depotTitle = guest ? 'Host’s depot' : 'Train depot'
  let run = careerMode && !guest ? career(book.current.career) : undefined
  const cars = () => run?.cars ?? coaches.length
  let upgrade = 0
  const rider = visitor(cars)
  let peer: Pose = rider.pose()
  let remoteTrain = fleet[1], synced = !guest
  let waveUntil = 0, horn = 0, packetTime = 0
  let incoming: Message | undefined
  const session = new T.Group()
  const world = group(session)
  const train = coaches.map(() => group(world))
  const models = train.map(carriage)
  const art = panelArt()
  const cabs = train.map((car, i) => cabControls(car, i, art))
  const tablet = drivingTablet(art, action, selectNotch)
  world.add(tablet.panel)
  const steam = steamEngine(train[0])
  const landscape = group(world)
  const stand = turntable(world)
  const crowd = passengers(landscape, train, pack, paired)
  const self = avatar(landscape, train, who)
  const friend = paired ? avatar(landscape, train, other) : undefined
  const surroundings = scenery(landscape)
  const interchange = central(landscape)
  const kiosks = terminals(landscape)
  const gate = passageEntry(landscape)
  const market = shops(landscape, pack)
  const visit = visits(session, parts, flash, key => market.collect(key, time))
  let corridor: ReturnType<typeof concourse> | undefined
  let passage = -1, guidance = 0
  const boards = stationBoards(landscape, pack)
  const passing = traffic(landscape, pack)
  world.add(boards.floating)
  const lift = skyLift(landscape)
  const shade = blinkers(world)
  const perf = trainPerformance(xr)
  const diagram = lineMap(train, i => {
    if (menu === 'line' && !ride) jump(activeLine() + i)
  })
  let audio: ReturnType<typeof runningSound> | undefined
  let musicStart: number | undefined
  let cabDoor = false, slide = 0, wasAuto = false
  const platforms = network()
  world.add(diagram.floating)
  const hud = railHud(diagram.canvas, boards.canvas, role, tablet.root, () => action('apply'))
  const inputs = railInput(controls, action)
  // A visit has its own in-memory wallet and stock. Closing the game
  // discards them without ever swapping or updating the local profile.
  const saved = guest || run ? undefined : book.current.rail
  let store = depot(saved)
  let lines = network(run?.balance ?? saved?.balance, store.selected[0])
  let trip = lines[run?.line ?? 'valley']
  if (run) trip.useCareer(run)
  type Line = keyof typeof lines
  const routes: Line[] = ['valley', 'underground', 'metro', 'skyrail']
  const names = ['Valley Line', 'Underground', 'City Metro', 'Skyrail']
  let destination: Line = 'valley'
  let stairs = 0, guided = false, loan = true, metroLoan = true
  const metro = () => trip === lines.metro
  const below = () => trip === lines.underground
  const sky = () => trip === lines.skyrail
  const activeLine = (): Line => sky() ? 'skyrail' : metro() ? 'metro' : below() ? 'underground' : 'valley'
  const routeId = (): boolean | 'metro' | 'skyrail' => sky() ? 'skyrail' : metro() ? 'metro' : below()
  // The guideway always carries a monorail. Its free loan never changes ownership.
  const currentTrain = () => run ? fleet[run.style] : guest ? remoteTrain : sky() ? engine('mono') : metro() && metroLoan ? engine('metro') :
    below() && loan ? engine('tube') : store.selected
  let spin = 0, seatedAt = 0
  let mode: Mode = 'walk', seat = 0, view = 0, walker = startWalk()
  if (paired) walker = meetAt(false, guest)
  let yaw = paired ? meetYaw(guest) : -1.625, pitch = 0.09, radius = 16, time = 0, frame = 0
  let lights = true, comfort = true, fps = false, menu = '', confirm = false, task = 0
  let spoken = true
  let pa: ReturnType<typeof ambience> | undefined
  let railwayTime = 0
  let transfers: Transfer[] = []
  let publicChanges: Transfer[] = [], lastSecond = -1
  let ride: ReturnType<typeof passengerService> | undefined
  let reserved = false, requested = false
  const shown = () => ride?.train ?? trip
  const atStation = () => trip.detached ? trip.away : trip.station
  const canRide = () => !guest && passage < 0 && platform() && !hall() && !stairs && (!paired || rider.outside)
  const canExit = () => ride?.train.door === 1 && ride.train.stage !== 'closing'
  const silence = () => pa?.silence()
  const lineNumber = () => routes.indexOf(activeLine())
  function announce(stop: number, arriving = false) {
    if (!band.muted && spoken) pa?.announce(lineNumber(), stop, arriving)
  }
  let stopHorn: (() => void) | undefined
  let message = '', until = 0, trackside = 0
  let previousYaw = 0, cut = true, snapped = false, head = 0
  let screenAspect = 1, screenFov = 76
  let waitForNeutral = false
  let lever = false, notch = 0, pending = '', movement = 0
  const eye = vec(), look = vec(), offset = vec(), direction = vec()
  const ray = new T.Ray(), aim = new T.Ray(), inverse = new T.Matrix4()
  const dev = () => !paired && document.body.classList.contains('dev-unlocked')
  const outside = () => mode === 'walk' && onPlatform(walker)
  const platform = () => outside() && (trip.detached || (trip.distance === 0 && trip.stage !== 'running' && trip.stage !== 'docking'))
  const hasMarket = () => platform() && !stairs && !ride && passage < 0 && hasShops(trip.line, atStation())
  const canVisitCity = () => !paired && hasMarket() && atStation() === 0
  const locomotive = () => steamPowered(currentTrain()[0])
  const centralStop = () => !run && platform() && trip.away < 0 && !metro() && !sky() && trip.station === 0
  const atLift = () => !run && platform() && (trip.detached ? trip.away : trip.station) === 0 && !stairs
  const hall = () => centralStop() && walker.x > 6.12
  const otherLine = () => below() || sky() ? 'Valley Line' : 'Underground'
  const bothAboard = () => aboard() && (!paired || (guest ? peer[0] <= insideEdge : rider.aboard))
  const driver = () => mode === 'drive' ? who : paired && peer[3] === 'drive' ? other : ''
  const crossing = () => mode === 'walk' && atDoor(walker)
  const aboard = () => !outside() && !crossing()
  const open = () => !trip.detached && trip.door === 1 && trip.stage !== 'closing'
  const coach = () => mode === 'drive' ? 0 : coachAt(walker.z)
  const forward = (s: number) => sky() ? skyX(s) : trip.split ? branchX(s, trip.route) : 0
  const headingAt = (s: number) => -Math.atan2(forward(s + 1) - forward(s - 1), 2)
  const canChoose = () => trip.away < 0 && trip.split && trip.distance < fork
  const inOrbit = () => mode === 'drive' && view === 3 && !menu
  const showFork = () => trip.forkAhead > 0 && driver() !== other
  const cameraNames = () => views.map((name, i) => i === 0 && mode === 'drive' ? 'Cab' : name)
  const workshop = () => !!run && upgrade >= 0
  const previewCoach = () => run && upgrade === 4 ? run.firstCoach : 0
  const equipped = () => run ? store.candidate === run.style :
    store.equipped && (sky() || currentTrain()[0] === store.example[0])
  const offer = () => {
    if (equipped()) return sky() && !run && store.example[0] !== 'mono' ? 'Drive on Valley Line' : 'Drive train'
    if (run) {
      const price = run.cost(store.candidate)
      return price > trip.money ? 'Need £' + (price - trip.money) + ' more' : price ? 'Buy & use · £' + price : 'Use train'
    }
    const cost = store.cost()
    if (sky() && store.example[0] !== 'mono' && cost <= trip.money)
      return cost ? 'Buy for Valley · £' + cost : 'Use on Valley Line'
    if (!cost) return 'Use train'
    return cost > trip.money ? 'Need £' + (cost - trip.money) + ' more' : 'Buy & use · £' + cost
  }

  function flash(text: string) {
    message = text
    until = time + 2
  }
  function save() {
    if (guest) return
    if (run) {
      if (!book.saveCareer(run.save(trip.money))) flash('Career could not be saved')
      return
    }
    if (!book.saveRail(trip.money, store.paint, store.unlocked, store.save())) flash('Rail progress could not be saved')
  }
  function lock() {
    menu = ''
    reserved = false
    confirm = false
  }
  document.addEventListener('sprunkivr:dev-off', lock)
  function arrows(): Button[] {
    return [
      ['tunnel', trip.junction ? 'Pine Hollow' : 'Tunnel', trip.route < 0],
      ['village', trip.junction ? 'Millbrook' : 'Village', trip.route > 0],
    ]
  }
  function enterPassage(stop: number) {
    corridor ??= concourse(world, pack)
    passage = stop
    guidance = 0
    change('walk')
    walker = { x: passageX - (paired ? 0.52 : 0), z: 10.45 }
    if (!guest && paired) rider.passage()
    until = 0
    silence()
    sound(530, 790, 0.18)
  }

  function endPassage(cross: boolean) {
    const [to, stop] = walkway(lineNumber(), passage)
    passage = -1
    guidance = 0
    if (cross) jump(routes[to] + stop)
    else {
      toPlatform()
      rider.platform(below())
      until = 0
    }
  }

  function boardService() {
    if (!canRide() || schedule(trip.line, railwayTime).status !== 'Boarding') return
    const platform = trip.detached ? platforms[activeLine()] : trip
    ride = passengerService(trip, serviceId(platform, railwayTime), railwayTime)
    seat = 0
    walker = { x: 0, z: 0 }
    change('seat')
    if (paired) {
      rider.rejoin()
      rider.act('seat1', false)
      peer = rider.pose()
    }
    reserved = requested = false
    until = 0
    sound(625, 880, 0.18)
  }

  function leaveService(returnHome = false) {
    if (!ride || guest || (!returnHome && !canExit())) return
    const stop = ride.train.station
    ride = undefined
    requested = false
    if (!returnHome && stop !== atStation()) trip.leaveAt(stop)
    toPlatform()
    rider.platform(below())
    peer = rider.pose()
    until = 0
  }

  function controls(): Button[] {
    if (visit.activity) return visit.controls()
    const back: Button = ['back', 'Back']
    if (menu === 'market') {
      const list: Button[] = [['bakery', 'Star Bakery'], ['pizza', 'Platform Pizza']]
      if (canVisitCity()) list.push(['local', 'Drive in City'])
      return [...list, back]
    }
    if (passage >= 0) {
      if (guest) return [['wave', 'Wave to ' + other, time < waveUntil]]
      return [['reverse', 'Back'], ['cross', guidance ? 'Pause' : 'Follow arrows', !!guidance]]
    }
    if (menu === 'cheats' && dev()) return [
      ['add', 'Add £1,000'], ['unlock', store.unlocked ? 'All unlocked' : 'Unlock everything', run ? run.mask === (1 << fleet.length) - 1 && upgrades.every((_, i) => !run?.price(i)) : store.unlocked],
      ['reset', confirm ? 'Confirm Rail reset' : 'Reset everything'],
      ...(xr?.isPresenting ? [['todo', 'Next task'] as Button] : []),
      ['cheats', 'Cheats ▾'],
    ]
    if (menu === 'depot' && run && workshop()) {
      const list = upgrades.map((name, i): Button => ['tune' + i, name, upgrade === i])
      if (!guest) {
        const cost = run.price(upgrade)
        if (cost) list.push(['apply', cost > trip.money ? 'Need £' + (cost - trip.money) + ' more' : 'Buy · £' + cost])
        else if (upgrade >= 5) list.push(['apply', upgrade === 5 ? 'Change colour' : 'Change horn'])
      }
      return [...list, back, ['trains', 'Train depot']]
    }
    if (menu === 'depot') {
      const swatches: Button[] = run ? [] : xr?.isPresenting
        ? [['colour', 'Colour · ' + store.paintName()]]
        : paints.map((_, i): Button => ['paint' + i,
          store.paintName(i) + ownership(store.paintCost(i)), i === store.tint])
      const tabs = categories.map((label, i): Button => ['kind' + i, label, store.category === i])
      const browse: Button[] = store.count > 1 ? [['previous', 'Previous train'], ['next', 'Next train']] : []
      return [...tabs, ...browse, ...swatches, back, ...(guest ? [] : [['apply', offer()] as Button])]
    }
    if (menu === 'cameras') return [
      ...cameraNames().map((name, i): Button => ['angle' + i, name, i === view]), back,
    ]
    if (menu === 'departures') {
      if (reserved) return [['ride', 'Cancel ride', true]]
      const choices: Button[] = []
      if (canRide()) {
        choices.push(['ride', 'Ride · Platform 2'])
        if (atStation() !== 0) {
          const [to, stop] = walkway(lineNumber(), atStation())
          const locked = run && run.forLine(routes[to]) === undefined
          choices.push(['walkway', (locked ? '🔒 ' : 'To ') + lines[routes[to]].line.stations[stop]])
        }
      }
      return [...choices, ['line', ride ? 'Route map' : 'Map & depot'], back]
    }
    if (ride && menu === 'line') {
      const list: Button[] = [['departures', 'Departures']]
      if (!guest) list.push(['finishRide', 'My platform'])
      return [...list, back]
    }
    if (ride && !menu) {
      const list: Button[] = [['line', 'Route map']]
      if (mode === 'seat') list.unshift(['cameras', 'Camera · ' + cameraNames()[view]])
      if (!guest) list.push(['alight', canExit() ? 'Get off' : requested ? 'Cancel stop' : 'Next stop', requested])
      if (paired) list.push(['wave', 'Wave to ' + other, time < waveUntil])
      return [...list, ['options', 'Settings']]
    }
    if (menu === 'stations') {
      const choices = routes.map((id, i): Button => ['tab-' + id,
        (run && run.forLine(id) === undefined ? '🔒 ' : '') + names[i], destination === id])
      lines[destination].line.stations.forEach((name, i) =>
        choices.push([destination + i, name, trip === lines[destination] && (trip.away >= 0 ? trip.away : trip.station) === i]))
      return [...choices, back]
    }
    if (menu === 'line') {
      // Keep the pair together when the map controls wrap on small screens.
      const options: Button[] = canChoose() ? arrows() : []
      if (synced) options.push(['stations', 'Stations'], ['departures', 'Departures'])
      if (synced && run) options.push(['trains', depotTitle])
      if (trip.away >= 0) options.push(['rejoin', 'Back aboard'])
      if (synced) options.push(['depot', run ? (guest ? 'Host’s workshop' : 'Workshop') : depotTitle])
      if (hasMarket()) options.push(['market', 'Station shops'])
      if (canVisitCity()) options.push(['local', 'Drive in City'])
      if (atLift()) options.push(['skyLift', sky() ? 'Lift to Valley' : 'Lift to Skyrail'])
      if (centralStop() && !stairs) options.push(['lift', 'Lift to ' + otherLine()])
      return [...options, back]
    }
    if (menu === 'options') {
      const options: Button[] = [['lights', lights ? 'Lights on' : 'Lights off', lights],
        ['comfort', 'Comfort', comfort], ['fps', 'FPS', fps]]
      if (ride) options.shift()
      options.push(['voice', 'Announcements', spoken])
      if (view === 3) options.push(['nearer', 'Zoom in'], ['farther', 'Zoom out'])
      options.push(back)
      return options
    }
    const list: Button[] = []
    if (stairs) return [['reverse', 'Turn back']]
    if (hall()) list.push(['platform', 'To train'])
    if (aboard()) {
      if (mode !== 'walk') list.push(['cameras', 'Camera · ' + cameraNames()[view]])
      const driving = mode === 'drive'
      if (driving) list.push(['stand', 'Exit cab'])
      if (driving && view && !inOrbit()) list.push(['horn', steamPowered(currentTrain()[0]) ? 'Whistle' : 'Horn'])
      if (trip.dock && !trip.automatic) list.push(['dock', 'Auto Dock'])
      if (showFork()) list.push(...arrows())
    }
    list.push(['line', 'Map & depot'])
    if (paired) list.push(['wave', 'Wave to ' + other, time < waveUntil])
    list.push(['options', 'Settings'])
    if (dev()) list.push(['cheats', 'Cheats ▸'])
    return list
  }
  function status() {
    if (visit.activity) return visit.status
    if (visit.busy) return 'Opening…'
    if (stairs) return stairs > 0 ? '↓ Underground · Cavern Line' : '↑ Valley Line'
    if (time < until) return message
    if (menu === 'market') return trip.line.stations[atStation()] + ' · Station shops'
    const { stations, span } = trip.line
    if (passage >= 0) {
      const [to, stop] = walkway(lineNumber(), passage)
      return stations[passage] + ' → ' + lines[routes[to]].line.stations[stop]
    }
    if (ride && (!menu || menu === 'line')) {
      const { station, next, stage } = ride.train
      return stage === 'running' ? 'Next · ' + stations[next] : stations[station] + ' → ' + stations[next]
    }
    if (menu === 'cheats' && dev()) {
      if (confirm) return run ? 'Clear this player’s Career?' : 'Clear this player’s Free Play progress?'
      return xr?.isPresenting ? todo[task] : 'Cheat tools'
    }
    if (menu === 'depot') {
      if (run && !workshop()) return depotTitle + ' · ' + careerName(store.candidate) + ownership(run.cost(store.candidate))
      if (run) return (guest ? 'Host’s workshop' : careerName(run.style)) + ' · ' + run.stars + '★ · ' + run.total + ' served' +
        (xr?.isPresenting ? ' · ' + upgradeInfo(run, upgrade) : '')
      if (!xr?.isPresenting) return depotTitle + ' · ' + store.number + ' / ' + store.count
      if (guest) {
        return 'View only · ' + store.example[1] + ownership(store.trainCost()) + ' / ' + store.paintName() + ownership(store.paintCost())
      }
      return store.example[1] + ' · ' + store.paintName() + ' · ' + specification(store.example[0]) + ownership(store.cost())
    }
    if (menu === 'cameras') return 'Camera · ' + cameraNames()[view]
    if (reserved) {
      const service = schedule(trip.line, railwayTime)
      return 'Platform 2 · ' + clock(service.departure) + ' · ' + service.status
    }
    if (menu === 'departures') return 'Departures · ' + clock(railwayTime)
    if (menu === 'stations') return names[routes.indexOf(destination)] + ' · Choose a station'
    if (menu === 'line') return 'Next stop · ' + stations[trip.next]
    if (menu === 'options') return 'Settings'
    if (trip.away >= 0) {
      const progress = trip.next === trip.away ? Math.max(0, Math.round((span - trip.distance) * metres)) + ' m away' : 'Train to ' + stations[trip.next]
      return stations[trip.away] + ' · ' + (trip.detached ? progress : 'Auto')
    }
    if (hall()) return 'Central · ' + otherLine() + ' connection'
    const { stage, distance, bonus } = trip
    const here = stations[trip.station], next = stations[trip.next]
    const left = Math.round((span - distance) * metres)
    let info = here
    if (stage === 'boarding') info = 'Boarding for ' + next
    if (stage === 'leaving') info = here + ' · Getting off'
    if (stage === 'boarded') info = (run ? run.count + '/' + run.capacity : crowd.count) + ' aboard · ' + next
    if (stage === 'ready') info = 'Ready for ' + next
    if (stage === 'running') info = next + ' · ' + Math.abs(left) + ' m' + (left < 0 ? ' past' : '')
    if (stage === 'docking') info = 'Docking at ' + next
    if (stage === 'arrived') info += run ? ' · Open doors' : ' · +£' + bonus
    if (run && stage === 'boarding' && bonus) info = run.delivered + ' off · +£' + bonus
    return info + (fps ? perf.label : '')
  }
  function hint(pad: boolean) {
    if (menu === 'market') return 'Tap Help wanted to take a shift'
    if (passage >= 0) {
      const [to] = walkway(lineNumber(), passage)
      const next = schedule(lines[routes[to]].line, railwayTime)
      return labels[to] + ' · Platform 2 · ' + clock(next.departure) + (guest ? ' · Follow the host' : '')
    }
    if (menu === 'cheats') return run ? 'Only this career is affected' : 'Only this player’s Free Play progress is affected'
    if (menu === 'depot' && guest) return pad ? 'View only · Stick to turn' : 'View only · Drag to turn'
    if (menu === 'depot' && run && upgrade === 4) return run.price(4) ? 'Interior preview' : 'Five stars'
    if (menu === 'depot' && run && !workshop()) return 'Drag to rotate · Each train keeps its upgrades'
    if (menu === 'depot' && run) return run.price(upgrade) || upgrade >= 5 ? 'Drag to rotate' : 'Fully upgraded'
    if (menu === 'departures') {
      if (reserved) {
        const platform = trip.detached ? platforms[activeLine()] : trip
        const fast = throughService(trip.line, railwayTime)
        if (fast.passing) return fast.name + ' · Stand back · Your train is next'
        return 'Boarding automatically → ' + trip.line.stations[callingAt(platform).opposite]
      }
      if (ride) return 'Riding on Platform 2'
      if (guest) return 'The host chooses the service'
      if (!canRide()) return paired ? 'Both players must be on the platform' : 'Step onto the platform to ride'
      return 'Ride the next service · Your own train stays here'
    }
    if (ride && menu === 'line') return 'Platform 2 · ' + labels[lineNumber()]
    if (ride && !menu) {
      if (mode === 'walk') return '0' + (coach() + 1) + ' · Gold seats · ' + (coach() ? 'Forward to 01' : 'Back to 02')
      if (time < seatedAt + 4) return 'Tap the aisle or move to stand · Gold seats in both coaches'
      if (guest) return requested ? 'Getting off at ' + trip.line.stations[ride.train.next] : 'Riding together · The host chooses the stop'
      return canExit() ? 'Doors open · ' + clock(schedule(trip.line, railwayTime).departure) :
        requested ? 'Getting off at ' + trip.line.stations[ride.train.next] : 'Tap a passenger to see their stop'
    }
    if (run && !menu && trip.stage === 'boarding' && trip.bonus) {
      const { rewards } = run
      const awards = ['Limit £10', 'Stop £10', 'Smooth £5', 'Full £15']
      return ['Fares £' + run.fares, ...awards.filter((_, i) => rewards & (1 << i))].join(' · ')
    }
    if (run && !menu && !trip.detached && trip.stage === 'waiting') return 'Open the doors · Earn £5 per stop when each passenger gets off'
    if (menu === 'depot' && sky()) return 'Free on Skyrail · Buy trains to use on the Valley Line'
    if (menu === 'depot') return pad ? 'Move the stick to rotate' : 'Drag to rotate'
    if (menu === 'cameras') return 'Choose a view'
    if (menu === 'stations') return paired ? 'Both players travel together' : 'Choose a line and tap a stop to travel'
    if (menu === 'line' && trip.away >= 0) return 'Wait here or jump back aboard'
    if (menu === 'line' && aboard()) return 'Tap a stop to leave the train on Auto'
    if (menu === 'line' && run) return 'Tap a stop to travel · Workshop for upgrades'
    if (menu === 'line' && platform()) return 'Tap a stop to travel · Depot for trains and colours'
    if (menu === 'line' && paired) return 'Live map · Your train keeps moving'
    if (menu === 'line') return canChoose() ? 'Choose a branch · Close to resume' : 'Close to resume'
    if (menu) return 'Train settings'
    if (stairs) return 'Sprunki Central · Stairs'
    if (hall()) return 'Follow the signs or use the lift'
    if (paired && aboard() && !bothAboard()) return 'Waiting for ' + other + ' to board'
    if (crossing()) return 'Clear the doorway before closing the doors'
    if (aboard() && showFork()) return trip.forkAhead + ' m to fork'
    if (pad && mode === 'drive') return time < seatedAt + 5 ? 'Nudge left stick to shift · X doors · LT horn · RT camera' : ''
    if (pad) return 'Left stick to move · Right to look · A to use · LB / RB to select'
    if (trip.detached) return 'Waiting for the train · Map → Back aboard'
    if (outside()) return open() ? 'Walk in or tap the open doorway' :
      atStation() > 0 ? 'Tap Change for the connecting line · Tap train doors to open' : 'Tap the train doors to open · Use the yellow terminal to travel'
    if (mode === 'walk' && !coach() && trip.automatic) return 'Yellow switch for cab door · Tap the driver to take over'
    if (mode === 'walk' && !coach() && locomotive()) return 'Engine room · Drive ahead or walk back for seats'
    if (mode === 'walk') return coach() ? '0' + (coach() + 1) + ' · ' + coaches[coach()] + ' · Follow the signs to the cab'
      : run ? 'Gold seats for players · Tap a passenger to see their stop' :
        'Choose a gold seat or the cab door · Walk back for more seats'
    if (inOrbit()) return ''
    if (view) return 'Tap the scenery to return to ' + (mode === 'drive' ? 'the cab' : 'your seat')
    if (mode === 'seat' && driver() === other) return other + ' is driving · Tap the aisle to get up'
    if (mode === 'seat') return (trip.automatic ? 'Drag to look around' : 'Auto drives for you') + ' · Tap the aisle to get up'
    if (time < seatedAt + 3.5) return 'Tap the windscreen to leave the cab'
    if (trip.automatic) return 'Autopilot is driving · Move the lever to take over'
    if (trip.stage === 'boarding' || trip.stage === 'leaving') return 'Wait for passengers to finish boarding'
    if (trip.stage === 'boarded') return 'Close the doors to depart'
    if (trip.stage === 'arrived' || trip.stage === 'waiting') return 'Open the doors for passengers'
    if (trip.dock) return 'Use Auto Dock to line up with the platform'
    if (trip.braking) return trip.braking === 'Stop' ? 'Brake for the platform' : 'Slow to ' + trip.braking
    return ''
  }
  function change(next: Mode, camera = 0) {
    if (next !== mode) {
      waitForNeutral = next !== 'walk'
      notch = 0
      seatedAt = time
    }
    view = camera
    mode = next
    yaw = pitch = 0
    cut = true
    trackside = (ride ? ride.train.travel : trip.distance) + 12
    lever = false
    lock()
  }
  function togglePilot() {
    trip.action('pilot')
    if (trip.automatic) {
      notch = 0
      rider.releasePower()
      if (mode === 'drive') waitForNeutral = true
    }
    flash(trip.automatic ? 'Autopilot on' : 'Manual control')
  }
  function selectNotch(value: number | undefined, initial = true) {
    if (value === undefined) return
    if (trip.automatic && !guest) togglePilot()
    // Zero input also means hands off while Auto drives. Explicitly request
    // neutral even if the last Auto change is still travelling to the guest.
    if (guest && !value && (initial || notch !== 0)) request('coast')
    const next = clamp(value, -2, 3)
    if (next !== notch) sound(250 + next * 35, 140, 0.045)
    notch = next
  }
  function localKey(r: T.Ray) {
    if (view || stairs) return ''
    if (ride) {
      const i = coach()
      const car = passing.cars(ride.id)[i]
      ray.copy(r).applyMatrix4(inverse.copy(car.matrix).invert())
      const key = cabs[i].pick(ray, false, false)
      if (key === 'threshold' || key === 'doors') return 'alight'
      return ['seat0', 'seat1', 'line'].includes(key) ? key : ''
    }
    if (passage >= 0) return corridor!.pick(r)
    if (hasMarket()) {
      const counter = market.pick(r)
      if (counter) return counter
    }
    if (platform() && gate.pick(r)) return 'walkway'
    const floor = atLift() && lift.pick(r)
    if (floor) return floor
    if (platform() && boards.pick(r)) return 'departures'
    if (platform() && kiosks.pick(r)) return 'stations'
    if (trip.detached) return ''
    if (centralStop()) {
      const hit = interchange.pick(r)
      if (hit || hall()) return hit
    }
    const i = coach()
    if (i >= cars()) return ''
    ray.copy(r).applyMatrix4(inverse.copy(train[i].matrix).invert())
    const hit = cabs[i].pick(ray, mode === 'drive', outside())
    if (hit === 'pilot' && slide > 0.2) return 'drive'
    return hit
  }
  function greet() {
    if (hall() || passage >= 0) return false
    const name = ride ? passing.greet(aim) : crowd.greet(aim, trip)
    if (name) flash(name)
    return !!name
  }
  function context() {
    if (hall()) return 'transfer'
    if (!aboard()) return open() ? 'board' : 'doors'
    if (mode === 'drive') return trip.dock ? 'dock' : trip.stage === 'running' ? 'horn' : 'doors'
    return mode === 'seat' ? 'stand' : 'sit'
  }
  function switchLevel(route: ReturnType<typeof routeId>) {
    silence()
    trip = typeof route === 'string' ? lines[route] : route ? lines.underground : lines.valley
    trip.setEngine(currentTrain()[0])
    until = 0
    pending = ''
    cut = true
  }
  // The lift and stairs always connect the two Central platforms,
  // even when fast travel left the other service at a different stop.
  function crossCentral(down: boolean) {
    const service = down ? lines.underground : lines.valley
    if (service.away >= 0) service.leaveAt(0)
    else service.visit(0)
    switchLevel(down)
  }
  function toPlatform() {
    change('walk')
    walker = paired ? meetAt(below(), guest) : startWalk(below() ? rear : 0)
    yaw = paired ? meetYaw(guest) : -1.625
    pitch = 0.09
    sound(740, 1030, 0.28)
  }
  function ringHorn() {
    stopHorn?.()
    const design = currentTrain()
    if (steamPowered(design[0])) steam.whistle()
    stopHorn = audio?.horn([1, 0.73, 1.38][run?.horn ?? 0]) ?? band.horn(design[4], steamPowered(design[0]))
  }
  function request(key: string) {
    room.send({ type: 'rail', kind: 'action', data: [routeId(), trip.leg, trip.stage, key] })
  }
  // One career service at a time. Restart at the chosen platform, with
  // fresh tickets and a newer leg so delayed controls can't move this train.
  function selectTrain(id: number, stop = 0) {
    if (!run || guest || !run.select(id, trip)) return false
    trip = lines[run.line]
    trip.useCareer(run)
    trip.visit(stop, true)
    silence()
    stopHorn?.()
    cabDoor = wasAuto = false
    pending = ''
    notch = 0
    toPlatform()
    walker = paired ? meetAt(false, false) : startWalk()
    rider.platform(false)
    save()
    return true
  }
  function driveNow() {
    if (driver() === other) return flash(other + ' is driving')
    if (!run && sky() && store.selected[0] !== 'mono') {
      switchLevel(false)
      rider.platform(false)
    }
    if (trip.away >= 0) {
      trip.rejoin()
      if (paired) rider.rejoin()
    }
    if (trip.automatic) togglePilot()
    walker = { x: 0, z: -1.42 }
    notch = 0
    change('drive')
  }
  function jump(key: string) {
    const line = routes.find(id => key.startsWith(id))
    if (!line || stairs || !synced) return
    if (run && line !== activeLine()) {
      const id = run.forLine(line)
      if (id === undefined) return flash('Buy a train for this line in the depot')
      if (guest) return flash('The host chooses the train')
      selectTrain(id, Number(key.at(-1)))
      return
    }
    if (paired && driver() === other && guest) return flash(other + ' is driving')
    if (guest) {
      request(key)
      lock()
      return
    }
    const stop = Number(key.at(-1))
    const target = lines[line]
    if (!outside() || (paired && !rider.outside)) {
      // Keep this line advancing while players are on another platform.
      trip.leaveAt(target === trip ? stop : trip.next)
      rider.releasePower()
    }
    if (target.away >= 0) target.leaveAt(stop)
    else if (!target.visit(stop)) return
    switchLevel(line === 'metro' || line === 'skyrail' ? line : line === 'underground')
    toPlatform()
    rider.platform(below())
  }
  function rejoin() {
    if (trip.away < 0) return
    if (guest) { request('rejoin'); return lock() }
    trip.rejoin()
    change('walk')
    walker = { x: 0, z: 0.18 }
    rider.rejoin()
    pitch = 0.17
    until = 0
  }
  function travelTogether(key: string) {
    if (paired && (!outside() || !rider.outside)) return flash('Both players need to step off at Central')
    if (key === 'lift') {
      crossCentral(!below())
      toPlatform()
      rider.platform(below())
    } else {
      guided = true
      stairs = below() ? -1 : 1
      walker = { x: stairX - (paired ? 0.52 : 0), z: below() ? rear - landing : landing }
      change('walk')
      yaw = below() ? 0 : Math.PI
      pitch = below() ? -0.33 : 0.45
    }
  }
  function action(key: string): void {
    if (visit.busy || visit.activity) return visit.action(key)
    if (passage >= 0) {
      if (key === 'wave' && guest) {
        waveUntil = time + 1.8
        request('wave')
      }
      if (guest) return
      if (key === 'aim') {
        aim.set(eye, direction.subVectors(look, eye).normalize())
        key = localKey(aim)
      }
      if (key === 'back') return endPassage(false)
      if (key === 'reverse') guidance = 1
      if (key === 'cross' || key === 'context') guidance = guidance ? 0 : -1
      return
    }
    if (stairs) {
      if (key === 'reverse' || key === 'back') {
        if (guest) request('reverse')
        else stairs *= -1
      }
      return
    }
    if (key === 'ride' && menu === 'departures' && canRide()) {
      cut = true
      reserved = !reserved
      if (reserved) boardService()
      return
    }
    if (key === 'walkway' && (!menu || menu === 'departures') && platform() && atStation() > 0) {
      if (guest) return flash('The host chooses the connection')
      if (!canRide()) return flash('Both players need to be on the platform')
      const [to] = walkway(lineNumber(), atStation())
      if (run && run.forLine(routes[to]) === undefined) return flash('Buy a train for this line in the depot')
      return enterPassage(atStation())
    }
    if (ride) {
      if (key === 'finishRide' && menu === 'line') return leaveService(true)
      if (key === 'alight' && !menu) {
        if (guest) return flash('The host chooses the stop')
        if (canExit()) leaveService()
        else requested = !requested
        return
      }
      if (!menu && key === 'aim') {
        aim.set(eye, direction.subVectors(look, eye).normalize())
        if (view) return change('seat')
        const target = localKey(aim)
        if (target) return action(target)
        if (greet()) return
        key = 'context'
      }
      if (!menu && key === 'view' && mode === 'seat') return change('seat', (view + 1) % views.length)
      if (!menu && key === 'context') {
        if (mode === 'seat') key = 'stand'
        else key = paired && peer[3] === 'seat0' && coachAt(peer[1]) === coach() ? 'seat1' : 'seat0'
      }
      if (!menu && (key === 'seat0' || key === 'seat1' || key === 'stand')) {
        if (key === 'stand' && mode === 'walk') return
        if (paired && key === peer[3] && coachAt(peer[1]) === coach()) return flash(other + ' is sitting here')
        if (guest) return request(key)
        if (key === 'stand') {
          walker = { x: 0, z: doorZ(walker.z) - 0.46 }
          change('walk')
        } else {
          seat = Number(key === 'seat1')
          walker = { x: 0, z: doorZ(walker.z) }
          change('seat')
        }
        return
      }
      if (!['options', 'wave', 'line', 'departures', 'cameras', 'back', 'comfort', 'fps', 'voice',
          'nearer', 'farther'].includes(key) && !/^angle[0-6]$/.test(key)) return
    }
    if (!menu && key === 'aim') {
      aim.set(eye, direction.subVectors(look, eye).normalize())
      key = localKey(aim)
      if (!key && greet()) return
      if (!key) key = view ? 'return' : mode === 'walk' ? 'context' : 'stand'
    }
    if (hasMarket() && (menu === 'line' || !menu || menu === 'market')) {
      if (key === 'market') {
        menu = 'market'
        cut = true
        until = 0
        return
      }
      if (key === 'bakery' || key === 'pizza' || (key === 'local' && canVisitCity())) {
        cancel()
        menu = menu === 'market' ? 'market' : ''
        cut = true
        until = 0
        pa?.update(trip, railwayTime, Infinity, true, true, false)
        audio?.update(currentTrain()[0], trip, 0, false)
        void visit.open(key, currentTrain()[0])
        return
      }
    }
    if (menu === 'market' && key !== 'back' && key !== 'line') return
    if (!menu && key === 'context') key = context()
    if ((key === 'skyLift' || key.startsWith('floor-')) && atLift() && (!menu || menu === 'line')) {
      if (paired && peer[0] < platformEdge) return flash('Wait for ' + other + ' to step off')
      const floor = key === 'skyLift' ? (sky() ? 'valley' : 'skyrail') : key.slice(6)
      if (floor !== activeLine()) jump(floor + '0')
      return
    }
    if (centralStop() && (key === 'lift' || key === 'transfer') && (!menu || menu === 'line')) {
      if (paired && peer[0] < platformEdge) return flash('Wait for ' + other + ' to step off')
      return guest ? request(key) : travelTogether(key)
    }
    if (menu === 'line' && key === 'rejoin') return rejoin()
    if (key === 'stations' && synced) {
      destination = activeLine()
      menu = 'stations'
      pending = ''
      until = 0
      return
    }
    if (menu === 'stations') {
      if (destinations.includes(key)) return jump(key)
      const line = routes.find(id => key === 'tab-' + id)
      if (line) {
        if (run && run.forLine(line) === undefined) {
          action('trains')
          store.browse(routes.indexOf(line) + 1)
          return
        }
        destination = line
        until = 0
        return
      }
    }
    if (hall() && key === 'platform') return guest ? request(key) : toPlatform()
    if (!synced && key === 'depot') return flash('Waiting for the host')
    if (paired && key === 'wave') {
      waveUntil = time + 1.8
      if (guest) request(key)
      return
    }
    if (key === 'trains' && run && synced) {
      menu = 'depot'
      upgrade = -1
      store.begin(run.style)
      spin = until = 0
      lever = false
      cut = true
      return
    }
    if (['back', 'options', 'cheats', 'depot', 'cameras', 'line', 'departures'].includes(key)) {
      if (key === 'cameras' && mode === 'walk') return
      if (key === 'depot') {
        store.begin(run?.style)
        upgrade = 0
        if (!run && sky()) store.browse(4)
        spin = 0
      }
      pending = ''
      lever = false
      cut = true
      if (key === 'cheats' && !dev()) return
      if (key === 'back' && !menu) {
        if (view) change(mode)
        else if (mode !== 'walk') action('stand')
        return
      }
      reserved = false
      menu = menu === key || key === 'back' ? '' : key
      confirm = false
      until = 0
      return
    }
    if (menu === 'stations' || menu === 'departures') return
    if (menu === 'cheats') {
      if (!dev()) return lock()
      if (key === 'reset') {
        if (!confirm) {
          confirm = true
          until = 0
          return
        }
        stopHorn?.()
        cabDoor = wasAuto = false
        lines = network()
        trip = lines.valley
        if (run) {
          run = career()
          trip.useCareer(run)
        }
        loan = metroLoan = true
        walker = startWalk()
        store = depot(undefined)
        silence()
        railwayTime = 0
        transfers = []
        spoken = true
        fps = false
        comfort = lights = true
        seat = task = 0
        radius = 16
        change('walk')
        yaw = -1.625
        pitch = 0.09
        flash('Rail progress reset')
      } else if (key === 'unlock') {
        if (run) {
          run.unlock()
          trip.useCareer(run)
          if (trip.stage === 'waiting') run.board(trip.leg)
          flash('All trains and upgrades unlocked')
        } else {
          store.unlock()
          flash('All trains and colours unlocked')
        }
      } else if (key === 'add') {
        trip.credit(1000)
        flash('Balance £' + trip.money)
      } else if (key === 'todo') {
        task = (task + 1) % todo.length
        confirm = false
        until = 0
        return
      } else return
      confirm = false
      save()
      return
    }
    if ((!menu || menu === 'line') && (key === 'tunnel' || key === 'village')) {
      if (!canChoose()) return
      if (driver() === other) return flash(other + ' is driving')
      if (guest) request(key)
      else trip.action(key)
      return
    }
    if (menu === 'line') return
    if (menu === 'options') {
      if (key === 'lights') {
        if (driver() === other) return flash(other + ' is driving')
        if (guest) request(key)
        else lights = !lights
      }
      if (key === 'voice') {
        spoken = !spoken
        if (spoken) announce(shown().next)
        else silence()
      }
      if (key === 'comfort') comfort = !comfort
      if (key === 'fps') { fps = !fps; perf.restart() }
      if (key === 'nearer' || key === 'farther') radius = clamp(radius + (key === 'nearer' ? -1 : 1), 7, 26)
      return
    }
    if (menu === 'depot') {
      if (run && workshop()) {
        if (/^tune[0-6]$/.test(key)) {
          upgrade = Number(key.slice(4))
          until = 0
        }
        if (key !== 'apply' || guest) return
        if (run.price(upgrade)) {
          if (!run.buy(upgrade, trip)) {
            hud.declined()
            sound(310, 125, 0.25)
            return flash('Need £' + (run.price(upgrade) - trip.money) + ' more')
          }
          trip.useCareer(run)
          sound(680, 1020, 0.22)
          flash(upgrades[upgrade] + ' upgraded')
        } else if (upgrade === 5) run.paint = (run.paint + 1) % paints.length
        else if (upgrade === 6) run.horn = (run.horn + 1) % 3
        else return
        if (upgrade === 6) ringHorn()
        save()
        return
      }
      if (key !== 'apply') until = 0
      if (key.startsWith('kind')) store.browse(Number(key.slice(4)))
      if (key === 'previous' || key === 'next') store.cycle(key === 'next' ? 1 : -1)
      if (/^paint[0-9]$/.test(key)) store.preview(Number(key.slice(5)))
      if (key === 'colour') store.preview((store.tint + 1) % paints.length)
      if (!guest && key === 'apply') {
        if (equipped()) return driveNow()
        if (run) {
          const category = store.category
          if (!selectTrain(store.candidate)) {
            hud.declined()
            sound(310, 125, 0.25)
            return flash(offer())
          }
          store.begin(run.style)
          store.browse(category)
          menu = 'depot'
          return flash(careerName(run.style) + ' · ' + trip.line.name)
        }
        if (!store.apply(trip)) {
          hud.declined()
          sound(310, 125, 0.25)
          return flash(offer())
        }
        if (below()) loan = false
        if (metro()) metroLoan = false
        trip.setEngine(currentTrain()[0])
        if (locomotive()) {
          if (!coach() && mode === 'seat') change('walk')
          if (!rider.coach && rider.role.startsWith('seat')) rider.act('stand', open())
        }
        cut = true
        sound(680, 1020, 0.22)
        flash((sky() && store.selected[0] !== 'mono' ? 'Valley Line · ' : '') + store.selected[1] + ' · ' + store.paintName())
        save()
      }
      return
    }
    if (menu === 'cameras') {
      if (/^angle[0-6]$/.test(key)) change(mode, Number(key.slice(5)))
      return
    }
    if (hall() || trip.detached) return
    if (key === 'handover') {
      if (mode !== 'drive') return
      const manual = !trip.automatic
      action('pilot')
      if (manual) action('stand')
      return
    }
    if (key === 'cabDoor') {
      if (!aboard() || coach() !== 0) return
      if (guest) return request(key)
      cabDoor = !cabDoor
      return
    }
    if (key === 'stand' && mode === 'walk' && open() && aboard()) key = 'exitTrain'
    if (key === 'threshold' && mode === 'seat') key = 'stand'
    if (key === 'threshold') key = !open() ? 'doors' : aboard() ? 'exitTrain' : 'board'
    if (locomotive() && !coach() && ['seat0', 'seat1', 'sit'].includes(key))
      return flash('Passenger seats are behind the engine')
    if (key === 'sit') key = paired && peer[3] === 'seat0' && coachAt(peer[1]) === coach() ? 'seat1' : 'seat0'
    if (paired) {
      if (key === 'doors' && trip.stage === 'boarded' && !bothAboard())
        return flash('Both players need to board')
      if (driver() === other && ['pilot', 'drive', 'route', 'dock', 'lights'].includes(key))
        return flash(other + ' is driving')
      if ((key === 'seat0' || key === 'seat1') && peer[3] === key && coachAt(peer[1]) === coach())
        return flash(other + ' is sitting here')
      if (guest && railActions.includes(key)) {
        if (key === 'stand' || (key === 'pilot' && mode === 'drive')) {
          notch = 0
          waitForNeutral = true
        }
        return request(key)
      }
    }
    if (key === 'board' && coach() >= cars()) return flash('Board at coach 01')
    if (key === 'board' && !aboard() && open()) {
      trip.rejoin()
      change('walk')
      walker = { x: 0, z: doorZ(walker.z) + 0.18 }
      pitch = 0.17
    }
    if (key === 'exitTrain' && mode === 'walk' && open()) {
      change('walk')
      walker = startWalk(walker.z)
      yaw = -1.625
    }
    if (key === 'doors') {
      if (trip.stage === 'boarded' && !aboard()) return flash('Step aboard before closing the doors')
      trip.action('doors')
      if (trip.stage === 'running') flash('Doors locked until the next stop')
      return
    }
    if (!aboard()) return
    if (key === 'pilot') togglePilot()
    if (key === 'drive' && coach() === 0) {
      if (trip.automatic) togglePilot()
      change('drive')
    }
    if (key === 'stand' && mode !== 'walk') {
      walker = { x: 0, z: mode === 'drive' ? (trip.automatic ? 0.42 : -1.42) : doorZ(walker.z) - 0.46 }
      change('walk')
    }
    if (key === 'seat0' || key === 'seat1') {
      seat = key === 'seat1' ? 1 : 0
      change('seat')
    }
    if (key === 'return') change(mode)
    if (mode !== 'walk' && key === 'view') change(mode, (view + 1) % views.length)
    if (key === 'dock' && trip.dock) trip.action('dock')
    if (key === 'route' && canChoose()) trip.action(trip.route < 0 ? 'village' : 'tunnel')
    if (mode !== 'drive') return
    if (key === 'lights') lights = !lights
    if (key === 'horn') {
      horn = (horn + 1) % 256
      ringHorn()
    }
  }

  // Guests send bounded controls, never a position, train state or wallet.
  // Recheck the current stop and door cycle before acting on a delayed tap.
  function receive(m: Message) {
    if (!paired || m.type !== 'rail') return
    if (guest) {
      incoming = m
      return
    }
    if (!Array.isArray(m.data) || m.data[0] !== routeId()) return
    if (m.kind === 'input') {
      const [, heading, dx, dz, power] = m.data
      return rider.input(heading, dx, dz, power)
    }
    const [, leg, stage, key] = m.data as [ReturnType<typeof routeId>, number, string, string]
    if (leg !== trip.leg) return
    if (passage >= 0) {
      if (key === 'wave') rider.act(key, false)
      return
    }
    if (ride) {
      if (key === 'wave' || key === 'stand') rider.act(key, false)
      if (key === 'seat0' || key === 'seat1') {
        if (mode === 'seat' && key === 'seat' + seat && rider.coach === coach()) return
        if (rider.role !== 'walk') rider.act('stand', false)
        rider.act(key, false)
      }
      return
    }
    if (stairs) {
      if (key === 'reverse') stairs *= -1
      return
    }
    if (destinations.includes(key)) {
      if (run && !key.startsWith(activeLine())) return
      if (mode !== 'drive' && stage === trip.stage) jump(key)
      return
    }
    if (key === 'rejoin') return rejoin()
    if (trip.detached) return
    if (key === 'cabDoor' && rider.aboard && !rider.coach) { cabDoor = !cabDoor; return }
    if (key === 'transfer' || key === 'lift') {
      if (centralStop() && rider.outside) travelTogether(key)
      return
    }
    if (key === 'platform' && rider.outside && trip.station === 0) return rider.platform(below())
    if (key === 'doors') {
      if (stage !== trip.stage || (stage === 'boarded' && (!rider.aboard || !aboard()))) return
      trip.action('doors')
      return
    }
    if (key === 'coast') {
      if (rider.role !== 'drive') return
      rider.releasePower()
      if (trip.automatic) togglePilot()
      return
    }
    if (key === 'drive' && (mode === 'drive' || rider.coach || !rider.aboard)) return
    if (mode === 'seat' && key === 'seat' + seat && rider.coach === coach()) return
    if (key === 'drive' && rider.role === 'walk' && trip.automatic) togglePilot()
    if (locomotive() && !rider.coach && key.startsWith('seat')) return
    if (key === 'stand' && rider.role === 'drive' && trip.automatic) rider.handover()
    else rider.act(key, open())
    if (rider.aboard) trip.rejoin()
    peer = rider.pose()
    if (mode === 'drive') return
    if (key === 'lights') lights = !lights
    if (key === 'horn' && rider.role === 'drive') {
      horn = (horn + 1) % 256
      ringHorn()
    }
    if (canChoose() && (key === 'village' || key === 'tunnel')) trip.action(key)
    if (!rider.aboard) return
    if (key === 'pilot') togglePilot()
    if (key === 'dock') trip.action('dock')
    if (key === 'route' && canChoose()) trip.action(trip.route < 0 ? 'village' : 'tunnel')
  }
  function follow() {
    if (!incoming) return
    if (Array.isArray(incoming.clock)) {
      const [ms, ...changes] = incoming.clock
      railwayTime = ms / 1000
      transfers = changes.map(([from, actor, start, stop = 0]) => [from, actor, start / 1000, stop])
    }
    const [line, steps, host, mine, style, paint, lamps, beep, snapshot, stock, door, careerFrame] = incoming.data as
      [ReturnType<typeof routeId>, number, Pose, Pose, number, number, boolean, number, ReturnType<typeof trip.frame>, ReturnType<typeof store.stock>, boolean?, ReturnType<ReturnType<typeof career>['frame']>?]
    const service = incoming.ride, crossingAt = incoming.passage
    requested = incoming.requested === true
    incoming = undefined
    const wasOutside = outside(), previousStop = trip.away
    const switched = routeId() !== line
    const jumped = wasOutside && snapshot[0] !== trip.leg && previousStop < 0
    if (careerFrame) {
      run ??= career()
      run.follow(careerFrame)
    }
    remoteTrain = fleet[style]
    store.follow(stock, paint)
    synced = true
    if (switched) switchLevel(line)
    if (run) trip.useCareer(run)
    trip.setEngine(remoteTrain[0])
    trip.follow(snapshot)
    cabDoor = door ?? false
    if (beep !== horn) ringHorn()
    horn = beep
    lights = lamps
    peer = host
    const [x, z, , role] = mine
    const next = role === 'drive' ? 'drive' : role === 'walk' ? 'walk' : 'seat'
    if (role === 'seat0' || role === 'seat1') seat = Number(role === 'seat1')
    if (typeof crossingAt === 'number') {
      if (passage !== crossingAt || switched) {
        ride = undefined
        enterPassage(crossingAt)
      }
    } else if (passage >= 0) {
      passage = -1
      toPlatform()
    } else if (typeof service === 'number') {
      if (ride?.id !== service || switched) {
        ride = passengerService(trip, service, railwayTime)
        change(next)
        until = 0
      } else if (next !== mode) change(next)
    } else if (ride) {
      ride = undefined
      toPlatform()
    } else if (steps && !stairs) {
      change('walk')
      yaw = steps > 0 ? Math.PI : 0
      pitch = steps > 0 ? 0.45 : -0.33
    } else if (!steps && (stairs || switched || jumped)) toPlatform()
    else if (next !== mode) change(next)
    else if (next === 'walk' && !steps && wasOutside !== onPlatform({ x }) && Math.abs(walker.x - x) > 1) {
      change('walk')
      yaw = onPlatform({ x }) ? -1.625 : 0
      pitch = 0.12
    }
    stairs = steps
    walker = { x, z }
  }
  function localPose(): Pose {
    const role = mode === 'seat' ? seat ? 'seat1' : 'seat0' : mode
    return [walker.x, walker.z, angle(yaw + head), role, waveUntil > time]
  }
  function publish(dx: number, dz: number, power: number) {
    if (!paired || time < packetTime) return
    packetTime = time + 1 / 30
    if (guest) {
      const moving = mode === 'walk' && !menu && !stairs
      room.send({ type: 'rail', kind: 'input',
        data: [routeId(), angle(yaw + head), moving ? clamp(dx, -1, 1) : 0, moving ? clamp(dz, -1, 1) : 0, power] })
    } else {
      room.send({ type: 'rail', kind: 'frame',
        ...(ride ? { ride: ride.id, requested } : passage >= 0 ? { passage } : {}),
        clock: [Math.round(railwayTime * 1000), ...transfers.map(([from, actor, start, stop]) =>
          [from, actor, Math.round(start * 1000), stop])], data: [
        routeId(), stairs, localPose(), peer, fleet.indexOf(currentTrain()), run?.paint ?? store.paint, lights, horn,
        trip.frame(), run ? [run.style, run.mask, 1 | (1 << run.paint)] : store.stock(), cabDoor,
        ...(run ? [run.frame(trip.money)] : []),
      ] })
    }
  }
  function cancel() {
    pending = ''
    movement = head = 0
    snapped = lever = false
    inputs.cancel()
  }
  return {
    world: session,
    get station() { return visit.counter },
    get sky() { return visit.activity ? visit.counter ? '#ffe5bd' : '#77d9ff' : below() && menu !== 'depot' ? '#0e1324' : '#91d9ff' },
    get title() { return visit.activity ? visit.title : who + (paired ? ' · ' + role : '') + (run ? ' · Career' : ' · ' + trip.line.name) },
    get help() { return 'At Sprunki Central open Map & depot → Station shops or tap Help wanted at either counter. In solo play choose Drive in City to visit your saved tracks. ' + (paired ? 'The host owns the wallet and depot. Guests can browse and drive. Wave with the hand icon. Both players travel together. Leave the cab to swap drivers. ' : '') + (run ? 'Choose Train depot to buy trains and open lines. Open the doors at each stop to collect fares. Tap a passenger to see their destination. Map & depot → Workshop upgrades your train. Gold seats are for you. ' : 'Use a yellow station terminal or open Map & depot → Stations to travel on any line. Tap a map stop to leave the train running on Auto. Use Back aboard to return. At Sprunki Central, tap the blue lift to Skyrail or press U for the Underground. Both lifts are on the map. Walk between all three coaches with WASD or the left stick. ') + 'Tap Change above a station terminal to walk to the connecting line. Tap a platform board or open Map & depot → Departures. Choose Ride to wait on Platform 2 and board automatically. Move or tap the aisle to stand. Tap a gold seat, or press Space. Choose Next stop to get off automatically, or stay aboard. Use the map to return to your own platform. Drag to look or use Q and E. Open the doors, board and select a gold seat or the cab door. Tap the aisle to stand or the exit icon to leave the cab. The Orbit tablet controls the train while you look around. Tap the dashboard robot to hand over, G slides the cab door, R toggles autopilot, C changes view, B stands up and T opens the depot. L opens the line map. Use V to switch branches before the fork. Tap a lever position or drag to it. W and S step up and down. N selects neutral to coast. Use H for the horn and X for doors.' },
    controls, status, action, receive,
    music(stop) {
      const now = band.effectsOutput?.context.currentTime
      if (now === undefined) return
      // Preserve the beat across empty aisles and slow rendering frames.
      musicStart ??= now
      band.nearby(stop || visit.activity || passage >= 0 || menu === 'depot' || band.muted ? [] : ride ? passing.music(eye) : crowd.music(eye), now - musicStart)
    },
    ledger: () => visit.activity ? [] : [
      shown().mph + ' mph', 'Limit ' + shown().limit, (paired ? 'Host ' : '') + (synced ? '£' + trip.money : '…'),
      ride ? 'Platform 2' : trip.automatic ? 'Auto' : 'Manual', ...(paired ? [role + ' ' + who + ' (you)', partnerRole + ' ' + other] : []),
    ],
    railInput: {
      get walking() { return !visit.activity && mode === 'walk' && !menu && !stairs },
      get drag() { return lever },
      key(code, down) {
        if (visit.activity === 'local' && down) {
          if (code === 'KeyW' || code === 'ArrowUp') return visit.action('forward')
          if (code === 'KeyS' || code === 'ArrowDown' || code === 'Space') return visit.action('brake')
          if (code === 'KeyV') return visit.action('junction')
        }
        inputs.key(code, down)
        if (!down || mode !== 'drive' || menu) return
        // The shared movement axis also includes held keys. Count each press once.
        if (code === 'KeyW' || code === 'ArrowUp') selectNotch(notch + 1)
        else if (code === 'KeyS' || code === 'ArrowDown') selectNotch(notch - 1)
        else if (code === 'KeyN') selectNotch(0)
        else return
        waitForNeutral = true
      },
      cancel,
      headset(viewer, turn) {
        if (visit.activity) return
        direction.set(0, 0, -1).transformDirection(viewer)
        if (Math.hypot(direction.x, direction.z) > 0.1) head = Math.atan2(direction.x, -direction.z)
        if (Math.abs(turn) < 0.25) snapped = false
        if (!snapped && Math.abs(turn) > 0.65 && !menu) {
          snapped = true
          yaw += Math.sign(turn) * Math.PI / 6
          cut = true
        }
      },
    },
    point(r, down) {
      if (visit.activity) return visit.counter?.point(r, down)
      if (menu === 'market') {
        if (down) {
          pending = market.pick(r) || ''
          movement = 0
        }
        return
      }
      if (down && (menu === 'cameras' || menu === 'options' || menu === 'line' || menu === 'stations' || menu === 'departures')) {
        action('back')
        return
      }
      if (menu || (!down && !lever)) return
      if (inOrbit() && tablet.panel.visible) {
        const hit = tablet.hit(r, lever)
        if (typeof hit === 'number') {
          lever = true
          pending = ''
          selectNotch(hit, down)
          return
        }
        if (lever) return
        if (hit && down) {
          movement = 0
          pending = hit
          return
        }
      }
      const key = localKey(r)
      if (down) {
        movement = 0
        pending = key || 'greet'
        aim.copy(r)
        lever = key === 'lever'
      }
      if (lever) selectNotch(cabs[0].notch(ray), down)
    },
    release() {
      if (visit.activity) return visit.counter?.release()
      if (!lever && movement < 0.018 && pending) {
        if (pending !== 'greet') action(pending)
        else if (view) change(mode)
        else if (mode === 'drive') {
          // Ignore a miss on the instrument panel. Leave through the windscreen.
          if (ray.direction.y > -0.1) action('stand')
        } else if (!greet() && mode === 'seat') action('stand')
      }
      pending = ''
      lever = false
    },
    pan(dx, dy, x, y) {
      if (visit.activity) return visit.look(dx * Math.PI)
      if (menu === 'market') movement += Math.hypot(dx, dy)
      if (menu === 'depot') spin += dx * Math.PI * 2
      if (lever || menu) return
      movement += Math.hypot(dx, dy)
      const drag = dragLook(dx, dy, x, y, screenAspect, screenFov)
      yaw += drag.yaw
      pitch = clamp(pitch - drag.pitch, -0.95, 1.1)
    },
    update(dt, input) {
      frame = dt
      time += dt
      perf.check(fps)
      const vr = !!xr?.isPresenting
      const pad = inputs.read(vr)
      if (visit.activity) {
        visit.look(-(input.x + pad.turn) * dt * 1.76)
        visit.update(dt)
      }
      hud.activity(visit.activity)
      if (visit.activity) world.removeFromParent()
      else if (!world.parent) session.add(world)
      if (visit.activity && !paired) return
      const shopping = menu === 'depot'
      stand.visible = shopping
      landscape.visible = !shopping
      if (shopping) {
        spin += (input.x + pad.x + pad.turn) * dt * 2
        if (mode !== 'walk') waitForNeutral = true
      }
      if (!menu && !visit.activity) {
        yaw += pad.turn * dt * 2.1
        pitch = clamp(pitch + pad.pitch * dt * 1.6, -0.95, 1.1)
      }
      const x = visit.activity ? 0 : clamp(input.x + pad.x, -1, 1), z = visit.activity ? 0 : clamp(input.z + pad.z, -1, 1)
      if (Math.abs(z) < 0.17 && !x) waitForNeutral = false
      if (mode === 'drive' && !menu && !lever && !waitForNeutral && Math.abs(z) > 0.5) {
        selectNotch(notch - Math.sign(z))
        waitForNeutral = true
      }
      if (mode === 'seat' && !menu && !waitForNeutral && (x || z)) action('stand')
      const heading = yaw + (vr ? head : 0)
      const c = Math.cos(heading), s = Math.sin(heading)
      const dx = x * c - z * s, dz = x * s + z * c
      if (!guest && passage >= 0) {
        if (x || z) guidance = 0
        const step = dt * 1.75 / Math.max(1, Math.hypot(x, z))
        if (guidance) {
          const turn = clamp(passageX - walker.x, -step, step)
          passageStep(walker, turn, Math.abs(walker.x - passageX) > 0.87 ? 0 : step * guidance)
        } else passageStep(walker, dx * step, dz * step)
        if (paired) rider.update(dt, false, false, false, true)
        if (walker.z < 0.2 || walker.z > passageLength - 0.2) endPassage(walker.z < 0.2)
      } else if (!guest && stairs) {
        const end = guided ? landing : 0
        walker.z = clamp(walker.z + stairs * dt * 2.4, end, rear - end)
        const down = walker.z >= rear / 2
        if (down !== below()) crossCentral(down)
        if (walker.z <= end || walker.z >= rear - end) {
          stairs = 0
          if (guided) toPlatform()
          if (paired) rider.platform(below())
          guided = false
        }
      } else if (!guest) {
        if (mode === 'walk' && !menu) {
          const step = dt * 1.75 / Math.max(1, Math.hypot(x, z))
          walk(walker, dx * step, dz * step, !ride && open(), centralStop(), below(), ride ? 2 : cars(), hasMarket())
        }
        if (paired) rider.update(dt, open(), !ride && !run && trip.away < 0 && !metro() && !sky() && trip.station === 0 && trip.distance === 0, below(), false, !!ride, hasShops(trip.line, atStation()))
        if (!menu && platform() && gate.entered(walker)) {
          action('walkway')
          if (passage < 0) walker.x = 5.42
        }
        const localStairs = centralStop() && onSteps(walker)
        const remoteStairs = paired && onSteps(rider.position)
        if (localStairs || remoteStairs) {
          if (!paired) stairs = below() ? -1 : 1
          else if (centralStop() && rider.outside) travelTogether('transfer')
          else {
            const edge = below() ? rear - landing : landing
            if (localStairs) walker.z = edge
            if (remoteStairs) rider.position.z = edge
          }
        }
      }
      if (paired && !guest) peer = stairs
        ? [stairX + 0.52, walker.z, rider.pose()[2], 'walk', false] : rider.pose()
      // A stick held to walk up to the cab should never launch the train.
      const localPower = mode === 'drive' ? -leverEffort(notch) : 0
      const drive = paired && !guest && rider.role === 'drive' ? rider.power : localPower
      if (!guest && drive && trip.automatic) togglePilot()
      railwayTime += dt
      const stage = trip.stage
      const reading = menu === 'line' || menu === 'departures'
      const leg = trip.leg, money = trip.money, previousDistance = trip.distance, line = trip.line
      if (guest) follow()
      else if (!ride && passage < 0 && (paired || (!shopping && !reading))) {
        if (trip.away >= 0 && (aboard() || crossing() || (paired && !rider.outside))) trip.rejoin()
        trip.update(dt, drive, bothAboard())
        for (const id of routes) {
          const line = lines[id]
          if (!run && line !== trip && line.away >= 0) line.update(dt, 0, false)
        }
      }
      if (trip.leg !== leg) notch = 0
      if (!guest) {
        if (stage !== 'leaving' && trip.stage === 'leaving' && trip.away < 0) {
          const actor = crowd.connector(trip)
          if (actor !== undefined) {
            const from = lineNumber()
            transfers = transfers.filter(row => row[0] !== from)
            transfers.unshift([from, actor, railwayTime, trip.station])
            const link = connection(from, railwayTime, trip.station)
            flash(pack.cards[actor].name + ' → ' + labels[link.to] + ' · ' + clock(link.departure))
          }
        }
        if (transfers.length) transfers = transfers.filter(([from, , start, stop]) => railwayTime < connection(from, start, stop).arrival + 8)
      }
      if (reserved && (menu !== 'departures' || !canRide())) reserved = false
      if (reserved) boardService()
      ride?.update(railwayTime)
      if (requested && canExit()) leaveService()
      publish(dx, dz, trip.leg === leg ? localPower : 0)
      diagram.update(shown())
      if (!guest && money !== trip.money) save()
      if (paired && time < until && bothAboard() && message === 'Both players need to board') until = 0
      const approach = trip.line.span - 52
      if ((!trip.detached || trip.next === trip.away) && line === trip.line && previousDistance < approach && trip.distance >= approach) {
        const stop = trip.line.stations[trip.next]
        sound(890, 660, 0.26)
        flash('Arriving · ' + stop)
        announce(trip.next, true)
      }
      if (!trip.detached && line === trip.line && trip.leg !== leg) {
        sound(530, 910, 0.44)
        if (view === 5) trackside -= trip.line.span
      }
      const d = trip.distance
      const platformTrip = ride?.platform ?? (trip.detached ? platforms[activeLine()] : trip)
      if (!ride && trip.detached && platformTrip.station !== trip.away) platformTrip.visit(trip.away)
      let shift = trip.offset
      if (ride) {
        shift = Infinity
        if (!trip.detached && trip.station === platformTrip.station) shift = platformTrip.distance
        if (!trip.detached && trip.station === platformTrip.next) shift = platformTrip.distance - trip.line.span
      }
      if (lastSecond !== Math.floor(railwayTime)) {
        lastSecond = Math.floor(railwayTime)
        publicChanges = scheduledTransfers(railwayTime) as Transfer[]
      }
      const changes = transfers.length ? [...transfers, ...publicChanges] : publicChanges
      if ((visit.activity || visit.busy || menu === 'market') && !hasMarket()) {
        visit.leave()
        menu = ''
        session.add(world)
        hud.activity('')
      }
      if (corridor) corridor.root.visible = passage >= 0
      if (passage >= 0 && corridor) {
        landscape.visible = false
        for (const car of train) car.visible = false
        tablet.root.hidden = true
        tablet.panel.visible = false
        audio?.update(currentTrain()[0], trip, 0, false)
        pa?.update(platformTrip, railwayTime, Infinity, false, band.muted, false)
        corridor.update(lineNumber(), passage, railwayTime, walker.z, changes)
        friend?.(peer, Math.hypot(walker.x - peer[0], walker.z - peer[1]) > 0.5, false, dt, time, corridor.root)
        if (paired) hud.partner(partnerRole + ' ' + other, peer[4] ? 'Waving' : 'Concourse')
        hud.update('concourse', trip.money, 0, 0, hint(pad.pad), '', pad.pad, store, 1, trip, true, false, 0, 0, upgrade)
        return
      }
      gate.update(lineNumber(), atStation(), platform() && !reserved)
      const nearest = shopping ? Infinity : passing.update(platformTrip, railwayTime, changes, ride?.train, requested)
      boards.update(trip, platformTrip, railwayTime, changes, menu === 'departures', !!ride)
      stand.rotation.y = shopping ? spin : 0
      const previewLuxury = shopping && run && upgrade === 4 && !guest && run.price(4) > 0
      const sample = shopping && run && !workshop() ? run.preview(store.candidate) : undefined
      const paint = sample?.paint ?? run?.paint ?? (shopping ? store.tint : store.paint)
      const design = shopping && !workshop() ? store.example : currentTrain()
      for (let i = 0; i < train.length; i++) {
        const car = train[i]
        car.visible = shopping ? i === previewCoach() : i < cars() && Math.abs(shift) < 208
        if (!car.visible) continue
        const z = i * spacing
        if (shopping) car.position.set(0, 0, depotOffset(design[0])).applyAxisAngle(up, spin)
        else car.position.set(ride ? 0 : forward(d - z), 0, z + shift)
        car.rotation.y = shopping ? spin : ride ? 0 : headingAt(d - z)
        car.updateMatrix()
        const sign = cabs[i].nextCoach
        if (sign) sign.visible = !shopping && i + 1 < cars()
        models[i](shopping ? 0 : trip.door, lights || shopping, paints[paint][1], design[0], shopping,
          trip.line.stations[trip.next], cars(), sample?.stars ?? (run ? run.stars + Number(previewLuxury) : 0))
      }
      if (shopping) {
        const scale = depotScale(design[0])
        stand.scale.setScalar(scale)
        stand.position.y = (scale - 1) * 0.22
      }
      const inCab = mode === 'drive' && !view && !shopping
      steam.update(design[0], trip.travel, trip.speed, reading ? 0 : dt, shopping, inCab)
      const position = mode === 'drive' && !trip.automatic ? notch : leverNotch(trip.effort)
      if (!guest && trip.automatic !== wasAuto) cabDoor = trip.automatic
      wasAuto = trip.automatic
      const entering = crowd.pilot(trip.automatic, dt, time, shopping || inCab)
      const opening = cabDoor || entering
      slide = clamp(slide + dt * (opening ? 3 : -3), 0, 1)
      cabs[0].update?.(design[0], trip, lights, inCab, position, slide)
      if (band.effectsOutput) {
        audio ??= runningSound(band.effectsOutput)
        pa ??= ambience(band.effectsOutput)
        pa.update(platformTrip, railwayTime, nearest, outside(), band.muted || shopping || !!visit.activity, spoken)
        const volume = trip.detached ? clamp(1 - Math.abs(shift) / 40, 0, 1) : outside() ? 0.82 : view >= 2 ? 1 : 0.72
        if (ride) audio.update(passing.style(lineNumber(), ride.id), ride.train, view >= 2 ? 1 : 0.72, false)
        else audio.update(currentTrain()[0], trip, shopping || visit.activity || (!paired && reading) ? 0 : volume, opening)
      }
      const orbit = inOrbit()
      tablet.panel.visible = orbit && vr
      const hideTablet = !orbit || vr
      if (tablet.root.hidden !== hideTablet) tablet.root.hidden = hideTablet
      if (orbit) tablet.paint(position, trip.door, lights, trip.automatic, steamPowered(design[0]))
      const ridingCars = ride ? passing.cars(ride.id) : undefined
      self(localPose(), !shopping && view >= 2 && !(mode === 'drive' && trip.automatic), below(), dt, time, ridingCars?.[coach()])
      const sameSpot = mode === 'walk' && peer[3] === 'walk' &&
        Math.hypot(walker.x - peer[0], walker.z - peer[1]) < 0.56
      friend?.(peer, !shopping && !sameSpot && !(peer[3] === 'drive' && trip.automatic), below(), dt, time, ridingCars?.[coachAt(peer[1])])
      if (!shopping) {
        surroundings.update(platformTrip, view >= 2, dt, time)
        lift.update(platformTrip, sky(), !!run || view >= 2)
        kiosks.update(platformTrip)
        market.update(platformTrip, time)
        if (run || metro() || sky()) interchange.hall.visible = false
        else interchange.update(below(), platformTrip, view >= 2)
        if (ride) crowd.hide()
        else crowd.update(trip, dt, time, locomotive(), platformTrip.leg)
        crowd.friends.update(platformTrip, railwayTime, dt)
      }
      if (paired) {
        const location = peer[3] === 'drive' ? 'Driving' : peer[0] > 6.12 ? 'Station' :
          peer[0] >= platformEdge ? 'Platform' : (peer[3] === 'walk' ? 'Coach ' : 'Seated · ') + (coachAt(peer[1]) + 1)
        hud.partner(partnerRole + ' ' + other, peer[4] ? 'Waving' : location)
      }
      const activity = reserved ? 'reserved' : ride ? (mode === 'walk' ? 'aisle' : 'passenger') : hall() ? 'hall' : mode
      hud.update(activity, synced ? trip.money : undefined, shown().mph, shown().limit, hint(pad.pad), menu, pad.pad, store, coach() + 1, shown(), outside(), aboard(), position, slide, upgrade)
    },
    camera(aspect, vr) {
      if (visit.activity) return visit.camera(aspect, vr)
      diagram.floating.visible = vr && menu === 'line'
      boards.floating.visible = vr && !reserved && menu === 'departures'
      if (menu === 'market') {
        eye.set(2.11, 1.94, spacing)
        look.set(5.38, vr ? 1.94 : 1.78, spacing)
        const fov = Math.max(66, T.MathUtils.radToDeg(2 * Math.atan(1.23 / aspect)))
        return { eye, look, fov, ride: true, train: true }
      }
      if (menu === 'depot') {
        // The same carriage is placed on the turntable, without moving the service.
        if (run && upgrade === 4) {
          eye.set(0, 1.45, -0.15).applyAxisAngle(up, spin).add(train[previewCoach()].position)
          look.set(0, vr ? 1.45 : 1.1, 2.2).applyAxisAngle(up, spin).add(train[previewCoach()].position)
          return { eye, look, fov: aspect < 1 ? 95 : 69, ride: true, train: true }
        }
        const short = !vr && innerHeight < 500
        const distance = (vr ? 10 : Math.max(short ? 18 : 14.4, 14.6 / aspect)) * depotScale(workshop() ? currentTrain()[0] : store.example[0])
        const elevation = vr ? 0.21 : 0.29
        look.set(0, vr ? 1.1 : short ? 0.12 : 0.32, 0)
        eye.setFromSphericalCoords(distance, Math.PI / 2 - elevation, store.example[0] === 'electric' ? 2.49 : 2.18).add(look)
        if (vr) look.y = eye.y
        return { eye, look, fov: 47, ride: true, train: true }
      }
      const angle = yaw
      const tilt = vr ? 0 : pitch
      let fov = 76
      const vehicles = ride ? passing.cars(ride.id) : train
      const count = ride ? 2 : cars()
      const anchor = vehicles[Math.min(count - 1, view >= 2 && view <= 4 ? 1 : coach())]
      let rotation = view === 5 || (vr && view >= 2) ? (ride ? Math.PI : 0) : anchor.rotation.y
      offset.copy(anchor.position)
      if (passage >= 0) {
        rotation = 0
        offset.set(0, 0, 0)
        eye.set(walker.x, 1.55, walker.z)
        look.copy(eye).add(direction.set(Math.sin(angle), -Math.tan(tilt), -Math.cos(angle)))
        fov = aspect < 1 ? 96 : 77
      } else if (reserved) {
        // Clear the queue and look along the incoming track. The viewpoint
        // stays fixed while the train approaches, including in WebXR.
        rotation = 0
        offset.set(0, 0, 0)
        eye.set((sky() ? -3.8 : -3) - 2.13, 1.53, rear + 4.68)
        look.copy(eye).add(direction.set(0.38, vr ? 0 : -0.13, -1))
        fov = aspect < 1 ? 93 : 74
      } else if (!view || view === 1) {
        let dir = angle, down = tilt
        if (view === 1) {
          eye.set(0.73, 1.34, -0.47)
          dir += 2.21
          down += 0.22
        } else if (mode === 'walk') {
          // Follow the continuous centreline through the flexible gangways.
          if (ride) {
            const s = ride.platform.distance - rear + walker.z
            const track = (n: number) => sky() ? skyX(n) : ride!.platform.split ? branchX(n, -1) : 0
            offset.set(track(s) - (sky() ? 3.8 : 3), 0, rear - walker.z)
            rotation = Math.PI - Math.atan2(track(s + 1) - track(s - 1), 2)
          } else {
            const s = (trip.detached ? 0 : trip.distance) - walker.z
            offset.set(forward(s), 0, walker.z)
            rotation = headingAt(s)
          }
          const rise = hall() ? depth * (Number(below()) - level(walker.z)) : 0
          eye.set(walker.x, 1.42 + rise, 0)
          fov = clamp(2 * Math.atan(0.59 / aspect) * 180 / Math.PI, 76, 111)
        } else if (mode === 'drive') {
          const raised = steamPowered(currentTrain()[0])
          eye.set(raised ? -0.12 : 0, raised ? 1.62 : 1.45, -2.57)
          down += raised ? 0.37 : 0.25
          fov = clamp(2 * Math.atan((raised ? 0.8 : 0.73) / aspect) * 180 / Math.PI, 75, 121)
        } else {
          eye.set(seats[seat].x, 1.23, seats[seat].z)
          dir += (seat ? -1 : 1) * (paired ? 1.93 : 2.5)
          if (paired && !vr) down += 0.15
          fov = 85
        }
        look.set(Math.sin(dir), -Math.tan(down), -Math.cos(dir)).add(eye)
      } else {
        look.set(0, 1.03, 0)
        if (view === 6) {
          const portrait = clamp((1.35 - aspect) / 0.9, 0, 1)
          look.set(1.65, 0.93, 0.46)
          eye.set(5.9, 3.24 + 3.2 * portrait, -2.91 - portrait)
          fov = 68 + 33 * portrait
        } else if (view === 2) eye.set(3.2, 5.6, 19)
        else if (view === 3) {
          // Start ahead of the train, clear of the station canopy. Bring
          // the engine into the frame even on a narrow portrait display.
          const portrait = clamp((1.35 - aspect) / 0.9, 0, 1)
          look.z = (count === 1 ? 0 : -5) - portrait * 4
          eye.set((ride ? 1 : -1) * (0.77 - 0.39 * portrait), 0.39 + 0.11 * portrait, -0.64 - 0.27 * portrait).multiplyScalar(count === 1 ? radius * 0.61 : radius).add(look)
        } else if (view === 4) eye.set(11, 23, 13)
        else {
          if (ride) {
            const travel = ride.train.travel
            if (travel - trackside > 14 || trackside - travel > 22) trackside = travel + 22
            eye.set(4.2, 1.63, travel - trackside)
          } else {
            if (trip.distance - trackside - anchor.position.z > 14) trackside = trip.distance + 22
            eye.set(forward(trackside) + 4.2 - anchor.position.x, 1.63, trip.distance - trackside - anchor.position.z)
          }
        }
        direction.copy(eye).sub(look)
        const bearing = Math.atan2(direction.x, direction.z) + angle
        const elevation = clamp(Math.asin(direction.y / direction.length()) + tilt, 0.02, 1.48)
        eye.setFromSphericalCoords(direction.length(), Math.PI / 2 - elevation, bearing).add(look)
      }
      eye.applyAxisAngle(up, rotation).add(offset)
      look.applyAxisAngle(up, rotation).add(offset)
      if (below()) surroundings.camera(eye.x, view >= 2)
      const bearing = Math.atan2(look.x - eye.x, eye.z - look.z)
      if (tablet.panel.visible) {
        // Anchor beside the train, independent of head motion, above the XR action strip.
        tablet.panel.rotation.y = -bearing - 0.38
        tablet.panel.position.set(0.5, -0.26, -1.02).applyAxisAngle(up, -bearing).add(eye)
        tablet.panel.updateMatrix()
      }
      const display = boards.floating.visible ? boards.floating : diagram.floating
      if (display.visible) {
        display.rotation.y = -bearing
        display.position.set(Math.sin(bearing), -0.14, -Math.cos(bearing)).add(eye)
      }
      const delta = Math.abs(Math.sin(bearing - previousYaw))
      shade(vr && comfort && !cut ? Math.min(0.91, 0.62 * delta / Math.max(frame, 0.001)) : 0, frame)
      previousYaw = bearing
      cut = false
      screenAspect = aspect
      screenFov = fov
      return { eye, look, fov, ride: true, train: true }
    },
    close() {
      visit.leave()
      document.removeEventListener('sprunkivr:dev-off', lock)
      stopHorn?.()
      silence()
      pa?.close()
      audio?.close()
      perf.reset()
      hud.close()
      if (!world.parent) session.add(world)
      return [...surroundings.detached(), ...visit.roots]
    },
  }
}
