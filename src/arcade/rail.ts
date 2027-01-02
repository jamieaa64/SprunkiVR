import { breadth } from './rail-dimensions.mjs'
import { elevation, incline } from './rail-shore.mjs'
import { visibility } from './rail-sight.mjs'
import { basket, jobActions, offersMeals, passengerJobs, separateJobs, tip } from './rail-jobs.mjs'
import { luggage } from './rail-luggage'
import { carriageAir } from './rail-air'
import { surfaceDetail, tunnelLight } from './rail-surfaces'
import { loadingBudget } from './idle-work'
import { arrivalSeconds, contextAction, moveToStation, platformView, pullIn } from './rail-navigation.mjs'
import { hallLink } from './rail-hall-link'
import { hostFrame, readHostFrame } from './rail-sync'
import { railTargets } from './rail-targets'
import { aerial, chase, cinematic, explorer, fly, inside, cinematicSpeed, orbit, nearestCar, viewPitch } from './rail-explore'
import { railCamera, views } from './rail-camera'
import * as T from 'three'
import { clamp, dragLook, group, vec, playSettings, type Button, type Game, type Hero, type Parts } from './common'
import { leverEffort, leverNotch, pacific, specification, steamPowered } from './rail-engines.mjs'
import { categories, depot, paints } from './rail-depot.mjs'
import { branchX, outingX, fork, metres, network, skyX } from './valley.mjs'
import { ticketDesk } from './rail-tickets'
import { canCheck, reach, fine } from './rail-inspection.mjs'
import { stopMarker } from './rail-kit'
import { sendOff } from './rail-departure'
import { welcomeDriver } from './rail-driver'
import { workshopScene } from './rail-workshop'
import { engineShed } from './rail-shed'
import { career, careerLine, careerName, driverRank, upgrades } from './rail-career.mjs'
import { ambience } from './rail-ambience'
import { stationBoards, type Transfer } from './rail-board'
import { traffic } from './rail-traffic'
import { callingAt, clock, connection, hasConnection, interchange as walkway, labels, passengerService, schedule, scheduledTransfers, serviceId, throughService } from './rail-timetable.mjs'
import { runningSound } from './rail-audio'
import { carriage, rollingStock, depotOffset, depotScale, turntable } from './rail-car'
import { prepareLine, scenery } from './rail-scenery'
import { shops } from './rail-shops'
import { visits } from './rail-visits'
import { gameCast } from '../characters/resources'
import { castOffset } from '../characters/lineup.mjs'
import { passengers } from './rail-passengers'
import { concourse, passageEntry } from './rail-concourse'
import { central, terminals, skyLift } from './rail-central'
import { angle, avatar, meetAt, meetYaw, partner, visitor, type Pose } from './rail-crew'
import { destinations, emotes, railActions } from '../social/rail-wire.mjs'
import type { Message } from '../social/link'
import { careerFleet, engine, fleet } from './rail-fleet.mjs'
import { railGraphics } from './rail-graphics'
import { blinkers, trainPerformance } from './train-comfort'
import { railGuide } from './rail-guide'
import { ownership, railHud, todo, upgradeInfo } from './rail-hud'
import { stationPicker } from './rail-destinations'
import { lineMap } from './rail-map'
import { railInput } from './rail-input'
import { walkingSwipe } from './rail-swipe.mjs'
import { railFocus } from './rail-focus'
import { buildPacific } from './rail-pacific.mjs'
import { balconyDoor, pacificCoaches, saloonLength, saloonZ } from './rail-walk.mjs'
import { steamEngine } from './rail-steam'
import { buffet } from './rail-buffet'
import { doorMonitor } from './rail-monitor'
import { cabControls } from './rail-cab'
import { panelArt } from './rail-panel'
import { drivingTablet } from './rail-tablet'
import { travelRequests } from './rail-travel'
import { promenade, guestDoors, guestWalk, nearRider, hasShops, atDoor, coachAt, coaches, longCoaches, doorZ, insideEdge, landing, onPlatform, onSteps, passageLength, passageStep, passageX, platformEdge, rear, seatExists, seatKeys, spacing, stairX, startWalk, walk } from './rail-walk.mjs'
import './rail.css'
export { railButton, railTile } from './rail-hud'
export { stationBoard } from './rail-station-board'

const up = vec(0, 1, 0)
type Mode = 'walk' | 'seat' | 'drive'

export { cityFeedback } from './city-feedback'

// Build detached objects only. Until the request is confirmed there are no
// listeners, audio, idle tasks, scene attachments or writes to the profile.
export async function prepareRail(
  book: Parts['book'], room: Parts['room'], mask: number, careerMode: boolean, current: () => boolean,
) {
  const paired = room.live, guest = paired && room.role === 'guest'
  const pack = gameCast(mask, paired ? 0 : castOffset(book.current.album, 'rail'), true)
  const run = careerMode && !guest ? career(book.current.career) : undefined
  // A guest has an independent wallet and stock until the host frame arrives.
  const saved = guest || run ? undefined : book.current.rail
  const store = depot(saved)
  const lines = network(run?.balance ?? saved?.balance, store.selected[0])
  const trip = lines[run?.line ?? 'valley']
  if (run) trip.useCareer(run)
  const session = new T.Group()
  const world = group(session)
  world.scale.x = breadth
  const train = longCoaches.map(() => group(world))
  const landscape = group(world)
  const gaze = new T.Ray()
  const crowd = passengers(landscape, train, pack, gaze, paired)
  const first = prepareLine(trip.line)
  const opening = crowd.opening(trip)
  const { due, pause } = loadingBudget()
  while (!opening.next().done) {
    if (due()) await pause()
    if (!current()) return
  }
  const stock = rollingStock()
  const passing = traffic(landscape, pack, stock)
  await pause()
  if (!current()) return
  passing.update(trip, 0, [])
  while (!first.advance()) {
    if (due()) await pause()
    if (!current()) return
  }
  await pause()
  if (current()) return { pack, run, store, lines, session, world, train, landscape, gaze, crowd, passing, stock, first }
}

export type RailStart = NonNullable<Awaited<ReturnType<typeof prepareRail>>>

export function rail(parts: Parts, who: Hero, start: RailStart): Game {
  const { pack, book, band, sound, xr, room } = parts
  const inRoom = room.live, visitorRole = inRoom && room.role === 'guest'
  // Split Free Play runs locally on both screens. Only the real host can
  // spend or persist anything, regardless of who is simulating a train.
  let paired = inRoom, guest = visitorRole
  const apart = () => inRoom && !paired
  const other = partner(who)
  const role = paired ? guest ? 'Guest' : 'Host' : ''
  const partnerRole = guest ? 'Host' : 'Guest'
  const depotTitle = guest ? 'Host’s depot' : 'Train depot'
  let { run, store, lines } = start
  const cars = () => run?.cars ?? (trip === lines.distance ? longCoaches.length : coaches.length)
  let upgrade = 0
  let palette = false
  const rider = visitor(cars, () => detailed())
  let peer: Pose = rider.pose()
  let remoteTrain = fleet[1], synced = !guest
  let emoteUntil = 0, emote = '', horn = 0, packetTime = 0
  const gestures: Record<string, string> = { wave: 'Waving', dance: 'Dancing', cheer: 'Cheering', bow: 'Bowing' }
  let usedDoors = false, usedTerminal = false
  let incoming: Message | undefined
  const { session, world, train, landscape, gaze, crowd, passing } = start
  // Continue to pick and simulate in the same coordinates as a peer.
  const crossSection = new T.Matrix4().makeScale(breadth, 1, 1)
  const inverseSection = crossSection.clone().invert()
  const localRay = new T.Ray(), wideEye = vec(), wideLook = vec()
  const toRail = (r: T.Ray) => localRay.copy(r).applyMatrix4(inverseSection)
  const jobs = passengerJobs(), shifts = separateJobs()
  const bags = luggage(world, train, pack, crowd)
  const models = train.map((car, i) => carriage(car, i, start.stock))
  const art = panelArt()
  const cabs = train.map((car, i) => cabControls(car, i, art))
  const monitor = doorMonitor(train, pack)
  let dining: ReturnType<typeof buffet> | undefined
  const tablet = drivingTablet(art, action, selectNotch)
  session.add(tablet.panel)
  const steam = steamEngine(train[0])
  const atmosphere = carriageAir(landscape)
  let detailedEngine: ReturnType<typeof buildPacific> | undefined
  const balcony = balconyDoor()
  const byBalcony = () => detailed() && mode === 'walk' && aboard() && !paired && balcony.canToggle(walker.z, cars())
  const detailed = () => !ride && currentTrain()[0] === 'pacific'
  const marker = stopMarker(landscape)
  const stand = turntable(world)
  const shed = engineShed(world, train[0])
  let reveal = 0, zoom = 1, openingLine = 0, fittedLuxury = false
  let scene: ReturnType<typeof workshopScene> | undefined
  function celebrate(part: number, paint = 0) {
    let testSound: (() => void) | undefined
    if (part === 2 || part === 6) {
      const [id, , , , hz] = currentTrain()
      const pitch = part === 6 ? [1, 0.73, 1.38][run?.horn ?? 0] : undefined
      const clip = audio?.prepare(id, part === 6)
      testSound = () => {
        if (band.muted || (clip && audio?.preview(clip, pitch))) return
        if (pitch) stopHorn = band.horn(hz * pitch, steamPowered(id))
        else sound(92, 392, 0.55)
      }
    }
    if (motion.matches) return testSound?.()
    spin = 0
    scene ??= workshopScene(world, pack, sound)
    scene.start(part, paint, testSound)
  }
  const desk = ticketDesk(world, crowd.ticketPosition)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let welcome: ReturnType<typeof welcomeDriver> | undefined
  let departure: ReturnType<typeof sendOff> | undefined
  const self = avatar(landscape, train, who)
  const friend = paired ? avatar(landscape, train, other) : undefined
  function* later() {
    yield* crowd.later()
    yield* start.stock.later(!run)
  }
  const surroundings = scenery(landscape, start.first, later())
  const interchange = central(landscape)
  const kiosks = terminals(landscape)
  const gate = passageEntry(landscape)
  const indoor = group(session)
  indoor.visible = false
  const shared = paired ? hallLink(room) : undefined
  const market = shops(landscape, indoor, parts, gaze, cost => {
    if (visitorRole || !trip.spend(cost)) return false
    save()
    return true
  }, shared)
  let enteredHall = false
  let concourseShop: ReturnType<typeof market.open> | undefined
  const visit = visits(session, parts, flash, (key, recipe) => concourseShop?.food.serve(key, recipe))
  let corridor: ReturnType<typeof concourse> | undefined
  let passage = -1, guidance = 0
  const boards = stationBoards(landscape, pack)
  world.add(boards.floating)
  const lift = skyLift(landscape)
  const shade = blinkers(world)
  const perf = trainPerformance(xr)
  const graphics = railGraphics()
  const lowDetail = () => graphics.low(!!xr?.isPresenting)
  const diagram = lineMap(train, i => {
    if (activeMenu() === 'line' && !ride) proposeMove(activeLine() + i)
  })
  let audio: ReturnType<typeof runningSound> | undefined
  let musicStart: number | undefined
  let goal: number[] | undefined = run?.goalPrice(book.current.railGoal) ? book.current.railGoal : undefined
  let pilot = crowd.driver
  let cabDoor = false, slide = 0, wasAuto = false
  const platforms = network()
  world.add(diagram.floating)
  const guide = railGuide(!!run, paired)
  let page = 0, step = 0
  const hud = railHud(diagram.canvas, boards.canvas, role, tablet.root, action, guide)
  const explore = explorer()
  const inputs = railInput(action)
  const swipe = walkingSwipe()
  const highlight = railFocus(hud.focus)
  let trip = lines[run?.line ?? 'valley']
  type Line = keyof typeof lines
  const routes: Line[] = ['valley', 'underground', 'metro', 'skyrail', 'distance', 'seaside', 'newyork']
  const picker = stationPicker(lines, id => !!run && run.forLine(id) === undefined)
  let stairs = 0, guided = false, loan = true, metroLoan = true
  const metro = () => trip === lines.metro
  const below = () => trip === lines.underground
  const sky = () => trip === lines.skyrail
  const activeLine = (): Line => routes.find(id => trip === lines[id])!
  const routeId = () => {
    const id = activeLine()
    return id === 'valley' || id === 'underground' ? below() : id
  }
  const classicCentral = () => trip === lines.valley || below()
  const loans = new Map<Line, string>([['distance', 'pacific'], ['seaside', 'coast'], ['newyork', 'gotham']])
  // Zero means no Rail input. Keep the line with the controls so a late tick
  // from one platform can never move the rider on another line.
  const inputLine = () => routes.indexOf(activeLine()) + 1
  let walkSequence = 0, confirmedWalk = 0
  if (paired && !guest) room.match?.railDriver((line, heading, x, z, power, sequence) => {
    if (!paired || line !== inputLine()) return
    rider.input(heading, x, z, power)
    confirmedWalk = sequence
    // Verified inputs can arrive in batches. Apply each one once, independent
    // of the host's render rate, and echo the last processed sample.
    if (!stairs) rider.step(open(), !ride && !run && trip.away < 0 && classicCentral() &&
      trip.station === 0 && trip.distance === 0, below(), passage >= 0, !!ride, hasShops(trip.line, atStation()), boardwalk())
  })
  // The guideway always carries a monorail. Its free loan never changes ownership.
  const currentTrain = () => run ? careerFleet[run.style] : guest ? remoteTrain : sky() ? engine('mono') : metro() && metroLoan ? engine('metro') :
    below() && loan ? engine('tube') : loans.has(activeLine()) ? engine(loans.get(activeLine())) : store.selected
  let spin = 0, seatedAt = 0
  let mode: Mode = 'walk', seat = 0, view = 0, walker = startWalk()
  if (paired) walker = meetAt(false, guest)
  let guestCamera = guest ? guestWalk() : undefined
  let doorPanels = guest ? guestDoors() : undefined
  let meetingUntil = 0
  let yaw = paired ? meetYaw(guest) : -1.625, pitch = 0.09, time = 0, frame = 0
  let lights = true, comfort = true, fps = false, menu = '', confirm = false, task = 0
  let spoken = true
  let pa: ReturnType<typeof ambience> | undefined
  let railwayTime = 0
  let transfers: Transfer[] = []
  let publicChanges: Transfer[] = [], lastSecond = -1
  let ride: ReturnType<typeof passengerService> | undefined
  let reserved = false, requested = false, arrival = 0, dispatched = false
  const shown = () => ride?.train ?? trip
  const atStation = () => trip.detached ? trip.away : trip.station
  const canRide = () => !arrival && !guest && passage < 0 && platform() && !hall() && !stairs && (!paired || rider.outside)
  const canExit = () => ride?.train.door === 1 && ride.train.stage !== 'closing'
  const silence = () => pa?.silence()
  const lineNumber = () => routes.indexOf(activeLine())
  function announce(stop: number, arriving = false) {
    if (!band.muted && spoken) pa?.announce(lineNumber(), stop, arriving)
  }
  let stopHorn: (() => void) | undefined
  let viewName = '', viewUntil = 0
  let message = '', until = 0, destinationHint = '', destinationUntil = 0
  let snapped = false, head = 0
  let waitForNeutral = false
  let lever = false, notch = 0, pending = '', movement = 0
  const camera = railCamera(tablet.panel, shade)
  const { eye, look } = camera
  const direction = vec()
  const aim = new T.Ray()
  const tapDirection = vec()
  let pressedAt = 0, lastTap = -Infinity, takeoff = -1, peerTakeoff = -1
  // Vertical motion is cosmetic. Keep the walker on its actual surface,
  // including on bends and beside closed doors.
  function jumpHeight(start: number) {
    const u = (time - start) / 0.5
    return u < 1 ? 1.28 * u * (1 - u) : 0
  }
  function tapScenery() {
    const now = performance.now()
    if (now - pressedAt > 240) { lastTap = -Infinity; return }
    if (now - lastTap < 350 && tapDirection.dot(aim.direction) > 0.99) return action('jump')
    lastTap = now
    tapDirection.copy(aim.direction)
  }
  const { pick, ray } = railTargets({ cabs, train, passing, market, gate, lift, boards, kiosks, interchange })
  // Settings sits over the current screen so closing it restores the same
  // train, map, camera selection or reservation without replaying an action.
  let settings: '' | 'options' | 'cheats' | 'guide' | 'graphics' = ''
  const travel = travelRequests(room, guest, other, travelLabel,
    () => synced && !stairs && !arrival && !reserved && passage < 0 && !visit.activity && !visit.busy && !settings,
    () => [activeLine(), trip.leg, atStation(), ride?.id].join('/'), key => {
      if (apart()) {
        reunite()
        if (key === 'rejoin') return
      }
      completeMove(key)
    }, flash, separate, key => !run && destinations.includes(key), key => {
      if (apart()) reunite()
      if (destinations.includes(key)) lock()
    })
  const activeMenu = () => travel.active ? 'travel' : settings || menu
  const dev = () => !inRoom && !ride && !stairs && passage < 0 && !reserved && !arrival && document.body.classList.contains('dev-unlocked')
  const outside = () => mode === 'walk' && onPlatform(walker)
  const platform = () => outside() && (trip.detached || (trip.distance === 0 && trip.stage !== 'running' && trip.stage !== 'docking'))
  const hasMarket = () => platform() && !stairs && !ride && passage < 0 && hasShops(trip.line, atStation())
  const boardwalk = () => trip === lines.seaside && (trip.detached || !trip.distance) && !ride && passage < 0 ? promenade[atStation()] : 0
  const hallId = () => lineNumber() * 2 + Number(atStation() !== 0)
  const openHall = () => market.open(trip.line.stations[atStation()], atStation() === 0)
  const canVisitCity = () => !inRoom && hasMarket() && atStation() === 0
  const locomotive = () => steamPowered(currentTrain()[0])
  const foodTrain = () => !run && !ride && trip === lines.distance && offersMeals(currentTrain()[0])
  const serving = () => foodTrain() && mode === 'walk' && aboard() && !inspecting() && !view && passage < 0
  const centralStop = () => !run && platform() && trip.away < 0 && classicCentral() && trip.station === 0
  const atLift = () => !run && platform() && (trip.detached ? trip.away : trip.station) === 0 && !stairs
  const hall = () => centralStop() && walker.x > 6.12
  const otherLine = () => below() || sky() ? 'Valley Line' : 'Underground'
  const bothAboard = () => aboard() && (!paired || (guest ? peer[0] <= insideEdge : rider.aboard))
  // The switches work on either side. Never close across a player or
  // separate two players, even when a guest request arrives a frame late.
  const canClose = () => !paired || bothAboard() || (outside() && (guest ? peer[0] >= platformEdge : rider.outside))
  const driver = () => mode === 'drive' ? who : paired && peer[3] === 'drive' ? other : ''
  const crossing = () => mode === 'walk' && atDoor(walker)
  const aboard = () => !outside() && !crossing()
  const open = () => !trip.detached && trip.platformOpen
  const player = guest ? 2 : 1
  const inspecting = () => trip.duty.owner === player
  let lastOwner = 0, lastBell = 0, lastChecked = 0, callingUntil = 0
  const waitingForDoors = () => mode === 'drive' && notch > 0 && !trip.automatic && trip.platformOpen
  const coach = () => mode === 'drive' ? 0 : coachAt(walker.z)
  const forward = (s: number) => sky() ? skyX(s) : trip.split ? branchX(s, trip.route) : outingX(trip.line, s, trip.leg)
  const headingAt = (s: number) => {
    const half = trip === lines.distance ? 6 : 1
    return -Math.atan2(forward(s + half) - forward(s - half), half * 2)
  }
  const canChoose = () => trip.away < 0 && trip.split && trip.distance < fork
  const showTablet = () => mode === 'drive' && (view !== 0 || detailed()) && !activeMenu()
  const showFork = () => trip.forkAhead > 0 && driver() !== other
  const cameraCoach = () => view === inside && mode === 'drive' ? Math.min(1, cars() - 1) : coach()
  const cameraNames = () => views.map((name, i) => mode !== 'drive' ? name :
    i === 0 ? 'Cab' : i === 1 && detailed() ? 'Look ahead' : name)
  const availableCamera = (i: number) => i !== 1 || mode === 'drive'
  const viewCaption = () => time < viewUntil && !activeMenu() ? viewName : ''
  const nextCamera = () => (view + (availableCamera(view + 1) ? 1 : 2)) % cameraNames().length
  const exploring = () => view === chase || view === orbit || view === aerial || view === fly
  const workshop = () => !!run && upgrade >= 0
  // Reuse delivered fares so a driver can retry the first trip after quitting.
  const firstTrip = () => run?.style === 8 && !run.total && trip.leg === 0 && trip.away < 0 && !ride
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
  function pin(value?: number[]) {
    goal = value
    if (!book.saveRailGoal(value)) flash('Could not save goal')
  }
  function goalButton(list: Button[], id: number, part: number) {
    const pinned = goal?.[0] === id && goal[1] === part
    list.push(['wish', pinned ? 'Remove savings goal' : 'Save for this', pinned])
  }
  function save() {
    if (visitorRole) return
    if (run) {
      if (!book.saveCareer(run.save(trip.money))) flash('Career could not be saved')
      else if (goal && !run.goalPrice(goal)) pin()
      return
    }
    if (!book.saveRail(trip.money, store.paint, store.unlocked, store.save())) flash('Rail progress could not be saved')
  }
  function lock() {
    menu = ''
    reserved = false
    confirm = false
  }
  function closeDebug() {
    if (settings === 'cheats') settings = 'options'
    confirm = false
  }
  document.addEventListener('sprunkivr:dev-off', closeDebug)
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
    if (travel.active) return travel.asking
      ? [['travelYes', 'Go together'], ['travelNo', 'Stay here']]
      : [['travelNo', 'Cancel']]
    if (visit.activity) return visit.controls()
    const back: Button = ['back', 'Back']
    const react: Button = ['emotes', 'Emotes', time < emoteUntil]
    if (menu === 'emotes') return [['wave', 'Wave'], ['dance', 'Dance'], ['cheer', 'Cheer'], ['bow', 'Bow'], back]
    if (settings === 'graphics') return [...graphics.controls(), back]
    if (settings === 'guide') return [
      ['guidePrev', 'Previous tip'], ['guideNext', 'Next tip'], ['guideSettings', 'Settings'], back,
    ]
    if (settings === 'cheats' && dev()) return [
      ['add', 'Add £1,000'], ['unlock', store.unlocked ? 'All unlocked' : 'Unlock everything', run ? run.mask === (1 << careerFleet.length) - 1 && upgrades.every((_, i) => !run?.price(i)) : store.unlocked],
      ['reset', confirm ? 'Confirm Rail reset' : 'Reset everything'],
      ...(xr?.isPresenting ? [['todo', 'Next task'] as Button] : []),
      ['cheats', 'Settings'], back,
    ]
    if (settings) {
      const options: Button[] = [['lights', lights ? 'Lights on' : 'Lights off', lights],
        ['comfort', 'Comfort', comfort], ['fps', 'FPS', fps]]
      if (ride) options.shift()
      options.push(['voice', 'Announcements', spoken])
      options.push(['graphics', 'Graphics'], ['guide', 'How to play'])
      if (dev()) options.push(['cheats', 'Cheats'])
      if (!xr?.isPresenting) options.push(...playSettings)
      options.push(back)
      return options
    }
    if (menu === 'market') {
      const list: Button[] = []
      if (concourseShop?.food.held) list.push(['eat', 'Eat'])
      else if (market.shifts) list.push(['bakery', 'Star Bakery'], ['pizza', 'Platform Pizza'])
      if (canVisitCity()) list.push(['local', 'Drive in City'])
      return [...list, back]
    }
    if (passage >= 0) {
      if (guest) return [react]
      return [['reverse', 'Back'], ['cross', guidance ? 'Pause' : 'Follow arrows', !!guidance]]
    }
    if (menu === 'depot' && run && workshop()) {
      const active = run
      const list = upgrades.map((name, i): Button =>
        ['tune' + i, name + '\n' + active.levels[i] + '/' + active.limit(i), upgrade === i])
      if (!guest) {
        const cost = run.price(upgrade)
        if (cost) goalButton(list, run.style, upgrade)
        if (cost) list.push(['apply', cost > trip.money ? 'Need £' + (cost - trip.money) + ' more' : 'Buy · £' + cost])
        else if (upgrade >= 5) list.push(['apply', upgrade === 5 ? 'Change colour' : 'Change horn'])
      }
      return [...list, back, ['trains', 'Train depot']]
    }
    if (menu === 'depot') {
      const tabs = categories.map(({ id, label }): Button => ['kind' + id, label, store.tab.id === id])
      const browse: Button[] = store.count > 1 ? [['previous', 'Previous train'], ['next', 'Next train']] : []
      // The tracked strip uses the same filtered arrows without duplicate shortcuts.
      const choices: Button[] = []
      const actions: Button[] = [back]
      if (xr?.isPresenting) {
        if (!run) choices.push(['colour', 'Colour · ' + store.paintName()])
      } else {
        if (!run && palette) {
          paints.forEach((_, i) => choices.push(['paint' + i,
            store.paintName(i) + ownership(store.paintCost(i)), i === store.tint]))
        } else {
          for (const id of store.tab.bays) choices.push(['bay' + id,
            careerName(id) + ownership(run?.cost(id) ?? 0), store.candidate === id])
        }
        if (!run) actions.push(['palette', palette ? 'Done' : 'Colours', palette])
      }
      if (run && !guest && run.cost(store.candidate)) goalButton(actions, store.candidate, -1)
      if (run && equipped()) actions.push(['workshop', 'Workshop'])
      if (!visitorRole) actions.push(['apply', offer()])
      else if (!run && !store.cost() && platform() && !arrival && !ride && !stairs)
        actions.push(['spawn', 'Spawn my train'])
      return [...tabs, ...browse, ...choices, ...actions]
    }
    if (menu === 'cameras') return [
      ...cameraNames().map((name, i): Button => ['angle' + i, name, i === view]).filter((_, i) => availableCamera(i)), back,
    ]
    if (menu === 'departures') {
      if (reserved) return [['ride', 'Cancel ride', true]]
      const choices: Button[] = []
      if (canRide()) {
        choices.push(['ride', 'Ride · Platform 2'])
        if (atStation() !== 0 && hasConnection(lineNumber(), atStation())) {
          const [to, stop] = walkway(lineNumber(), atStation())
          const locked = run && run.forLine(routes[to]) === undefined
          choices.push(['walkway', (locked ? '🔒 ' : 'To ') + lines[routes[to]].line.stations[stop]])
        }
      }
      return [...choices, ['line', ride ? 'Route map' : 'Map & depot'], back]
    }
    if (ride && menu === 'line') {
      const list: Button[] = [['departures', 'Departures']]
      if (paired) list.push(['meet', 'Go to ' + other])
      if (!guest) list.push(['finishRide', 'My platform'])
      return [...list, back]
    }
    if (exploring() && xr?.isPresenting && !menu)
      return [['cameras', 'Camera · ' + cameraNames()[view]], ...(view === fly ? explore.flight : explore.zoom),
        ...(!ride && showFork() ? arrows() : []), ['return', mode === 'drive' ? 'Cab' : 'Seat']]
    if (ride && !menu) {
      const list: Button[] = [['line', 'Route map']]
      if (mode === 'seat') list.unshift(['cameras', 'Camera · ' + cameraNames()[view]], ['stand', 'Leave seat'])
      if (!guest) list.push(['alight', canExit() ? 'Get off' : requested ? 'Cancel stop' : 'Next stop', requested])
      if (paired) list.push(react)
      return [...list, ['options', 'Settings']]
    }
    if (menu === 'stations') return picker.controls(!!xr?.isPresenting, activeLine(),
      trip.away >= 0 ? trip.away : trip.distance === 0 ? trip.station : -1)
    if (menu === 'line') {
      // Keep the pair together when the map controls wrap on small screens.
      const options: Button[] = canChoose() ? arrows() : []
      if (synced) options.push(['stations', 'Stations'], ['departures', 'Departures'])
      if (paired && synced) options.push(['meet', 'Go to ' + other])
      if (apart()) options.push(['together', visitorRole ? 'Join ' + other : 'Invite ' + other])
      if (synced && run) options.push(['trains', depotTitle])
      if (trip.away >= 0) options.push(['rejoin', 'Back aboard'])
      if (synced) options.push(['depot', run ? (guest ? 'Host’s workshop' : 'Workshop') : depotTitle])
      if (hasMarket()) options.push(['market', atStation() === 0 ? 'Ticket hall & shops' : 'Station shops'])
      if (canVisitCity()) options.push(['local', 'Drive in City'])
      if (atLift()) options.push(['skyLift', sky() ? 'Lift to Valley' : 'Lift to Skyrail'])
      if (centralStop() && !stairs) options.push(['lift', 'Lift to ' + otherLine()])
      return [...options, back]
    }
    const list: Button[] = []
    if (stairs) return [['reverse', 'Turn back']]
    const order = serving() && dining?.button(walker.z)
    if (byBalcony())
      list.push(['balcony', balcony.open ? 'Close balcony' : 'Open balcony'])
    if (order) list.push(['buffet', order])
    if (hall()) list.push(['platform', 'To train'])
    if (aboard()) {
      if (inspecting()) list.push(['inspector', 'Return inspector kit'])
      if (mode !== 'walk') list.push(['cameras', 'Camera · ' + cameraNames()[view]],
        ['stand', mode === 'drive' ? 'Exit cab' : 'Leave seat'])
      if (mode === 'drive' && trip.dock && !trip.automatic) list.push(['dock', 'Auto Dock'])
      if (showFork()) list.push(...arrows())
    }
    list.push(['line', 'Map & depot'])
    if (synced) list.push(['yard', depotTitle])
    if (paired) list.push(react)
    list.push(['options', 'Settings'])
    return list
  }
  function status() {
    if (travel.active) return travel.prompt
    if (visit.activity) return visit.status
    if (visit.busy) return 'Opening…'
    if (settings === 'guide') return xr?.isPresenting ? guide[page][step + 2] : 'How to play'
    if (settings === 'cheats' && time < until) return message
    if (settings === 'cheats' && dev()) {
      if (confirm) return run ? 'Clear this player’s Career?' : 'Clear this player’s Free Play progress?'
      return xr?.isPresenting ? todo[task] : 'Cheat tools'
    }
    if (settings === 'graphics') return 'Graphics · ' + (xr?.isPresenting ? 'VR ' : 'Screen ') + (lowDetail() ? 'Low' : 'High')
    if (settings) return 'Settings'
    if (arrival && !menu) return trip.line.stations[trip.station] + ' · ' + currentTrain()[1] + ' arriving'
    if (stairs) return stairs > 0 ? '↓ Underground · Cavern Line' : '↑ Valley Line'
    if (time < until) return message
    if (xr?.isPresenting && viewCaption()) return viewName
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
    if (menu === 'depot') {
      if (run && goal && xr?.isPresenting) return '★ ' + careerName(goal[0]) +
        (goal[1] < 0 ? '' : ' · ' + upgrades[goal[1]]) + ' · £' + trip.money + ' / £' + run.goalPrice(goal)
      if (run && !workshop() && xr?.isPresenting) return driverRank(run.total).title + ' · ' + run.total + ' served · ' +
        careerName(store.candidate) + ownership(run.cost(store.candidate))
      if (run && workshop()) return (guest ? 'Host’s workshop' : careerName(run.style)) + ' · ' + run.stars + '★ · ' + run.total + ' served' +
        (xr?.isPresenting ? ' · ' + upgradeInfo(run, upgrade) : '')
      if (!xr?.isPresenting) return (guest ? depotTitle : store.tab.label) + ' · ' + store.number + ' / ' + store.count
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
    if (menu === 'stations') return picker.title(!!xr?.isPresenting)
    if (menu === 'line') return 'Next stop · ' + stations[trip.next]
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
    if (!menu && bags.phase === 'held') return ''
    if (!menu && !settings && serving() && dining) return dining.hint(walker.z)
    if (menu === 'emotes') return 'Choose an emote'
    if (settings === 'cheats') return run ? 'Only this career is affected' : 'Only this player’s Free Play progress is affected'
    if (settings === 'graphics') return 'High for detail · Low for smoother play'
    if (settings) return ''
    if (arrival && !menu) return 'Wait for the train to stop · Tap the doors to open'
    if (menu === 'market' && shared?.there && concourseShop?.food.held)
      return (pending === 'grip' ? 'Release over ' : 'Tap ') + other + ' to pass · Aim away to throw'
    if (menu === 'market' && pending === 'grip') return 'Lift to mouth · Release over a friend · Flick to throw'
    if (menu === 'market') return concourseShop?.food.held ? 'Tap food to eat · Tap a friend to share · Tap away to throw' :
      concourseShop?.distant ? 'Follow a colour or tap the shops' : concourseShop?.food.credit ? 'Shop credit £' + concourseShop.food.credit : market.shifts ? 'Tap a treat or Help wanted' : 'Tap a treat to buy'
    if (passage >= 0) {
      const [to] = walkway(lineNumber(), passage)
      const next = schedule(lines[routes[to]].line, railwayTime)
      return labels[to] + ' · Platform 2 · ' + clock(next.departure) + (guest ? ' · Follow the host' : '')
    }
    if (menu === 'depot' && visitorRole) return run ? 'View only · Drag to turn' :
      !platform() ? 'Spawn your train from a platform' : store.cost() ? 'Choose an owned colour' : 'Spawn a separate train · Only the host can buy'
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
    if (!menu && time < destinationUntil) return destinationHint
    if (ride && menu === 'line') return 'Platform 2 · ' + labels[lineNumber()]
    if ((view === fly || view === orbit) && !menu) return ''
    if (ride && !menu) {
      if (mode === 'walk') return '0' + (coach() + 1) + ' · Gold seats · ' + (coach() ? 'Forward to 01' : 'Back to 02')
      if (time < seatedAt + 4) return 'Tap × or move to leave your seat'
      if (guest) return requested ? 'Getting off at ' + trip.line.stations[ride.train.next] : 'Riding together · The host chooses the stop'
      return canExit() ? 'Doors open · ' + clock(schedule(trip.line, railwayTime).departure) :
        requested ? 'Getting off at ' + trip.line.stations[ride.train.next] : 'Tap a passenger to see their stop'
    }
    if (!menu && !ride && inspecting()) {
      if (trip.duty.chase >= 0) return 'Catch the runner!'
      if (trip.duty.held >= 0) return 'Tap to return the ticket'
      if (trip.stage === 'boarding' || trip.stage === 'boarded') return 'Tap a passenger or use the door switch'
      if (trip.stage === 'arrived' || trip.stage === 'waiting') return 'Inspector · Open the doors'
      if (trip.stage === 'leaving' && trip.duty.runners && trip.transfer < 1.35) return 'Quick! Check the runners'
      if (trip.stage === 'leaving' || trip.stage === 'opening') return 'Inspector · Watch the doors'
      if (trip.stage === 'ready' || trip.stage === 'closing') return 'Inspector · Ready to depart'
      if (trip.stage === 'running') return pad ? 'Inspector · Aim and press A' : 'Inspector · Tap passengers to check tickets'
    }
    if (!menu && !ride && trip.duty.owner && !inspecting() && mode === 'drive' &&
        ['arrived', 'waiting', 'boarded'].includes(trip.stage)) return other + ' controls the doors'
    if (run && !menu && trip.stage === 'boarding' && trip.bonus) {
      const { rewards } = run
      const awards = ['Limit £10', 'Stop £10', 'Smooth £5', 'Full £15']
      return ['Fares £' + run.fares, ...awards.filter((_, i) => rewards & (1 << i))].join(' · ')
    }
    if (!menu && firstTrip() && mode === 'drive' && !view && !trip.automatic && !waitingForDoors()) {
      if (trip.stage === 'waiting') return pad ? 'X · Open the doors' : 'Open the doors for your first passengers'
      if (trip.stage === 'boarded') return pad ? 'X · Close the doors' : 'Everyone’s aboard · Close the doors'
      if (trip.stage === 'ready') return pad ? 'Nudge the left stick forward' : 'Move the gold lever up one notch'
    }
    if (!usedDoors && run && !menu && outside() && !trip.detached && trip.stage === 'waiting') return 'Tap the train doors to open · Step aboard to drive'
    if (menu === 'depot' && sky()) return 'Free on Skyrail · Choose a train for the Valley Line'
    if (menu === 'depot') return pad ? 'Move the stick to rotate' : 'Drag to rotate'
    if (menu === 'cameras') return pad || xr?.isPresenting ? '' : 'Press C to cycle views'
    if (menu === 'stations') return inRoom ? 'Invite ' + other + ' to come along' : ''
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
    if (waitingForDoors())
      return trip.stage === 'boarded' ? 'Close the doors to depart' : 'Wait for passengers'
    if (mode === 'drive' && trip.guide !== undefined && !trip.dock) {
      if (trip.guide < -2) return 'Brake harder'
      if (trip.guide <= 2) return 'Hold one notch of brake'
      if (trip.effort < 0) return 'Ease off the brake'
      return 'Brake one notch when the marker reaches green'
    }
    if (pad && mode === 'drive') return time < seatedAt + 5 ? 'Nudge left stick to shift' : ''
    if (pad) return ''
    if (trip.detached) return 'Waiting for the train · Map → Back aboard'
    if (outside()) {
      if (open()) return 'Walk in or tap the open doorway'
      const tips = []
      if (!usedDoors) tips.push('Tap the train doors to open')
      if (!usedTerminal && !run) tips.push(atStation() > 0 && hasConnection(lineNumber(), atStation())
        ? 'Follow the yellow arrows to change lines' : 'Use the yellow terminal to travel')
      return tips.join(' · ')
    }
    if (detailed() && mode === 'walk' && !coach() && aboard() && !trip.duty.owner)
      return ''
    if (!trip.duty.owner && mode === 'walk' && !coach() && aboard() && !trip.automatic && Math.abs(walker.z) < 0.6)
      return 'Cab door to drive · Take the hat to inspect tickets'
    if (mode === 'walk' && !coach() && trip.automatic) return 'Yellow switch for cab door · Tap the driver to take over'
    if (mode === 'walk' && !coach() && locomotive()) return 'Engine room · Drive ahead or walk back for seats'
    if (mode === 'walk') return coach() ? '0' + (coach() + 1) + ' · ' + (detailed() ? pacificCoaches : longCoaches)[coach()] + ' · Follow the signs to the cab'
      : run ? 'Gold seats for players · Tap a passenger to see their stop' :
        'Choose a gold seat or the cab door · Walk back for more seats'
    if (mode === 'drive' && !view && detailed() && !monitor.visible) {
      if (pending === 'shovel') return 'Release over the firebox'
      if (detailedEngine?.loaded) return 'Tap the firebox to tip the coal'
      if (!trip.speed && time < seatedAt + 3) return 'Drag the shovel to the firebox'
    }
    if (showTablet()) return ''
    if (view) return ''
    if (mode === 'seat') return time < seatedAt + 3.5 ? 'Tap × to leave your seat' : ''
    if (trip.automatic) return 'Autopilot is driving · Move the lever to take over'
    if (trip.stage === 'boarding' || trip.stage === 'leaving') return 'Wait for passengers to finish boarding'
    if (trip.stage === 'boarded') return 'Close the doors to depart'
    if (trip.stage === 'arrived' || trip.stage === 'waiting') return 'Open the doors for passengers'
    if (trip.dock) return 'Use Auto Dock to line up with the platform'
    if (trip.braking) return trip.braking === 'Stop' ? 'Brake for the platform' : 'Slow to ' + trip.braking
    return ''
  }
  function change(next: Mode, nextView = 0) {
    if (next !== mode) {
      takeoff = -1
      guestCamera?.reset()
      destinationUntil = 0
      waitForNeutral = next !== 'walk'
      notch = 0
      seatedAt = time
    }
    // Announce only a change of camera, never boarding or standing up.
    if (next === mode && view !== nextView) {
      viewName = cameraNames()[nextView]
      viewUntil = time + 1.6
    } else viewUntil = 0
    view = nextView
    if (exploring()) {
      explore.reset(ride ? 2 : cars(), detailed())
      if (view === aerial) explore.state.radius = 30
    }
    mode = next
    yaw = view === fly ? Math.PI * 0.75 : 0
    pitch = view === fly ? 0.17 : 0
    camera.state.cut = true
    camera.state.shotTime = 0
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
  const atFire = () => detailed() && !view && !ride && !inspecting() && !coach() &&
    (mode === 'drive' || mode === 'walk' && aboard() && walker.z < 1.1)
  const passengerBounds = new T.Box3()
  const luggageCar = () => mode === 'walk' && !view && !ride && !inspecting() && !hall() &&
    !dining?.carrying && !stairs && passage < 0 && !trip.detached && !arrival ? (aboard() ? train[coach()] : world) : undefined
  function localKey(r: T.Ray, bounds?: T.Box3) {
    const car = luggageCar()
    const bag = car && bags.pick(r, car, bounds)
    if (bag) return bag
    if (atFire()) {
      if (monitor.visible) return ''
      const tool = detailedEngine?.pickTool(r, bounds)
      if (tool) return tool
    }
    if (serving() && dining) {
      const order = dining.hit(r, walker.z, bounds)
      if (order) return order
    }
    const key = pick(r, { view, stairs, ride: ride?.id, coach: coach(), corridor: passage >= 0 ? corridor : undefined,
      hasMarket: hasMarket(), platform: platform(), atLift: atLift(), detached: trip.detached || !!arrival,
      centralStop: centralStop(), hall: hall(), cars: cars(), driving: mode === 'drive', outside: outside(), slide }, bounds)
    if (key !== 'inspector' && inspecting() && !ride && (desk.hit(r) || crowd.ticket(trip, coach(), r) >= 0)) {
      if (bounds) crowd.focus(r, bounds)
      return 'ticket'
    }
    if (mode === 'drive' && !view && detailed() && key === 'drive') return trip.automatic ? 'pilot' : 'manual'
    // Aim at a rider to greet them. Aim at an empty cushion to sit.
    if (seatKeys.includes(key)) {
      if (ride ? passing.focus(r, passengerBounds) : crowd.focus(r, passengerBounds)) return ''
      // A downward tap while seated should still get us up, even when
      // another row of seats fills the lower half of the view.
      if (mode === 'seat') return 'stand'
    }
    return key === 'monitor' && !monitor.visible ? '' : key
  }
  function focusKey(r: T.Ray, bounds: T.Box3) {
    const key = localKey(r, bounds)
    if (seatKeys.includes(key)) {
      if (!ride && locomotive() && !coach()) return
      if (paired && peer[3] === key && coachAt(peer[1]) === coach()) return
    }
    if (key || hall() || passage >= 0) return key
    if (ride ? passing.focus(r, bounds) : crowd.focus(r, bounds)) return 'passenger'
  }
  // Validate a local tap and a remote request against the same host manifest.
  function inspectSeat(id: number, seat: number, car: number, action: string) {
    const duty = trip.duty
    const distance = crowd.ticketDistance(seat, id === player ? walker : rider.position)
    if (id !== duty.owner || crowd.ticket(trip, car, undefined, seat) !== seat ||
        !duty.interact(id, seat, trip.stage, trip.transfer, railwayTime, distance, action)) return
    if (visitorRole) reportWork('stamp' + seat)
    else earn(duty.wrong & (1 << seat) ? fine : tip)
  }
  function checkTicket(ray?: T.Ray) {
    const { held, chase, checked } = trip.duty
    const seat = held >= 0 ? held : !ray && chase >= 0 ? chase : crowd.ticket(trip, coach(), ray, undefined, walker)
    if (seat < 0) return flash('No unchecked tickets here')
    if (checked & (1 << seat)) return flash('Already checked')
    if (crowd.ticketDistance(seat, walker) > reach) return flash('Move closer')
    const action = held >= 0 ? 'give' : chase >= 0 || trip.stage === 'leaving' ? 'catch' : 'check'
    if (guest) request(action + seat)
    else inspectSeat(player, seat, coach(), action)
  }
  function announceDuty() {
    const { owner, checked, wrong, bell } = trip.duty
    if (owner !== lastOwner) {
      if (inspecting()) {
        flash('Ticket inspector · You control the doors')
        sound(540, 1080, 0.18)
      } else if (owner) flash(other + ' is inspecting tickets')
      else if (lastOwner === player) flash('Inspector kit returned')
      callingUntil = 0
    } else if (owner) {
      if (bell !== lastBell) {
        callingUntil = time + 2.2
        sound(inspecting() ? 840 : 230, inspecting() ? 1160 : 86, 0.25)
        flash(inspecting() ? 'Driver calling · Doors' : other + ' controls the doors')
      }
      const punched = checked & ~lastChecked
      if (punched && inspecting()) {
        const penalty = !!(wrong & punched)
        sound(penalty ? 350 : 810, penalty ? 1120 : 540, 0.14)
        const seat = 31 - Math.clz32(punched)
        desk.finish(seat, time)
        if (!penalty) flash('✓  +£' + tip)
        if (penalty) flash((trip.duty.kind(seat) === 'missing' ? 'No ticket' : 'Invalid ticket') + ' · +£' + fine)
        hud.print(penalty)
      }
    }
    lastOwner = owner
    lastBell = bell
    lastChecked = checked
  }
  function greet() {
    if (hall() || passage >= 0) return false
    if (inspecting() && !ride) {
      checkTicket(aim)
      return true
    }
    const destination = ride ? passing.greet(aim) : crowd.greet(aim, trip)
    if (typeof destination === 'string' && destination) {
      destinationHint = destination
      destinationUntil = time + 2.5
    }
    return !!destination
  }
  function context() {
    if (detailed() && mode === 'walk' && aboard() && !coach() && !hall()) return 'drive'
    return contextAction(mode, hall(), aboard(), open(), trip)
  }
  function switchLevel(route: ReturnType<typeof routeId>) {
    dispatched = false
    arrival = 0
    silence()
    trip = typeof route === 'string' ? lines[route] : route ? lines.underground : lines.valley
    trip.setEngine(currentTrain()[0])
    until = 0
    pending = ''
    camera.state.cut = true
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
    if (design[0] === 'pacific') detailedEngine?.whistle()
    else if (steamPowered(design[0])) steam.whistle()
    stopHorn = audio?.horn([1, 0.73, 1.38][run?.horn ?? 0]) ?? band.horn(design[4], steamPowered(design[0]), audio?.hornOutput)
  }
  function earn(amount: number) {
    if (visitorRole) return
    trip.credit(amount)
    save()
  }
  function reportWork(key: string) {
    const arriving = key.startsWith('stamp') && ['arrived', 'leaving'].includes(trip.stage)
    room.send({ type: 'rail', kind: 'shift', data: [routeId(), trip.leg - Number(arriving),
      fleet.indexOf(currentTrain()), trip.stage, key, walker.x, walker.z] })
  }
  function work(key: string, id = player) {
    if (guest) return request(key)
    const remote = id !== player
    const position = remote ? rider.position : walker
    const inside = remote ? rider.aboard : aboard()
    const before = jobs.on(trip).hands[id - 1]
    const completed = jobs.act(trip, id, key, inside, position.z, foodTrain(),
      (slot: number, stow: boolean) => bags.inReach(slot, stow, position))
    if (visitorRole && (completed || before !== jobs.on(trip).hands[id - 1])) reportWork(key)
    if (completed) earn(tip)
  }
  function checkHands() {
    if (guest) return
    const { hands } = jobs.on(trip)
    const held = hands[player - 1]
    const clear = !!ride || !!stairs || passage >= 0 || trip.detached || arrival > 0
    if (clear || mode !== 'walk' || inspecting() || hall() ||
        (hands[player - 1] === basket && !serving())) hands[player - 1] = -1
    if (visitorRole && held >= 0 && hands[player - 1] < 0) reportWork('putDown')
    if (paired && (clear || rider.role !== 'walk' || trip.duty.owner === 2 || rider.position.x > 6.12 ||
        (hands[1] === basket && (!foodTrain() || !rider.aboard)))) hands[1] = -1
  }
  let lastJobs: ReturnType<typeof jobs.on>, lastCases = 0, lastMeals = 0, lastHands = -1
  function announceJobs() {
    const state = jobs.on(trip)
    const held = state.hands[player - 1]
    if (lastJobs === state) {
      const delivered = state.cases & ~lastCases
      for (let bits = delivered; bits; bits &= bits - 1) bags.thank(31 - Math.clz32(bits & -bits))
      const helped = lastHands >= 0 && !!(delivered & (1 << lastHands))
      if (helped || (state.meals !== lastMeals && lastHands === basket)) {
        flash((helped ? '♥' : '✓') + '  +£' + tip)
      } else if (held === basket && lastHands !== basket) flash('🧺  →  05')
      else if (held < 0 && lastHands === basket) flash('🧺  ✓')
    }
    lastJobs = state
    lastCases = state.cases
    lastMeals = state.meals
    lastHands = held
  }
  function request(key: string) {
    room.send({ type: 'rail', kind: 'action', data: [routeId(), trip.leg, trip.stage, key] })
  }
  // One career service at a time. Restart at the chosen platform, with
  // fresh tickets and a newer leg so delayed controls can't move this train.
  function selectTrain(id: number, stop = 0) {
    if (!run || guest || !run.select(id, trip)) return false
    dispatched = false
    arrival = 0
    trip.duty.reset()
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
    if (inspecting()) return flash('Return the inspector kit first')
    if (driver() === other) return flash(other + ' is driving')
    if (!run && sky() && store.selected[0] !== 'mono') {
      switchLevel(false)
      rider.platform(false)
    }
    if (trip.away >= 0) return proposeMove('rejoin')
    lock()
    until = 0
    // A fresh service pulls up beside a normal, freely moving player.
    // Returning to the depot mid-journey must not move either player.
    if (dispatched || trip.stage !== 'waiting' || !outside() || (paired && !rider.outside)) return
    if (trip.automatic) togglePilot()
    dispatched = true
    change('walk')
    walker = meetAt(false, false)
    yaw = -2.3
    pitch = 0.09
    arrival = motion.matches ? 0 : arrivalSeconds
  }
  function travelLabel(key: string) {
    if (key === 'lift' || key === 'transfer') return otherLine()
    if (key === 'rejoin') return apart() ? 'the host’s train' : 'the train'
    if (key === 'finishRide') return trip.line.stations[atStation()]
    if (key === 'walkway') {
      if (!hasConnection(lineNumber(), atStation())) return trip.line.stations[atStation()]
      const [to, stop] = walkway(lineNumber(), atStation())
      return lines[routes[to]].line.stations[stop]
    }
    const line = routes.find(id => key.startsWith(id))!
    return lines[line].line.stations[Number(key.at(-1))] + ' · ' + lines[line].line.name
  }
  function spawn() {
    if (!store.spawn()) return
    const stop = atStation()
    if (sky() && store.selected[0] !== 'mono') switchLevel(false)
    loans.delete(activeLine())
    if (metro()) metroLoan = false
    if (below()) loan = false
    trip.visit(stop, true)
    trip.setEngine(store.selected[0])
    dispatched = false
    driveNow()
    flash(store.selected[1] + ' · Your train')
  }
  function separate(key: string, guestMoves: boolean) {
    if (run || !inRoom) return
    if (paired) {
      jobs.on(trip).hands.fill(-1)
      if (!visitorRole) shifts.split(routeId(), trip.leg, currentTrain()[0], jobs.frame(trip), trip.duty.checked)
      paired = guest = false
      incoming = guestCamera = doorPanels = undefined
      shared?.reset(-1)
      rider.platform(false)
      peer = rider.pose()
      if (visitorRole) {
        // Mirror the existing train on a decline, including a moving cab.
        loans.set(activeLine(), remoteTrain[0])
        if (below()) loan = remoteTrain[0] === 'tube'
        if (metro()) metroLoan = remoteTrain[0] === 'metro'
      }
      if (trip.duty.owner && !inspecting()) trip.duty.reset()
      if (trip.stage === 'running' && mode !== 'drive' && !trip.automatic) togglePilot()
    }
    lock()
    if (key === 'spawn') {
      if (visitorRole) spawn()
    } else if (visitorRole === guestMoves) jump(key)
    hud.partner(partnerRole + ' ' + other, 'Travelling separately')
  }
  function reunite() {
    paired = true
    guest = visitorRole
    lock()
    stairs = 0
    ride = undefined
    passage = -1
    if (guest) {
      // Fresh counters accept the host even when this train ran more legs.
      lines = network()
      trip = lines.valley
      guestCamera = guestWalk()
      doorPanels = guestDoors()
      synced = false
      incoming = undefined
    } else {
      rider.platform(below())
      if (aboard()) rider.rejoin()
      peer = rider.pose()
      packetTime = 0
    }
  }
  function completeMove(key: string) {
    if (guest) return
    if (key === 'lift' || key === 'transfer') {
      if (centralStop()) travelTogether(key)
    } else if (key === 'walkway') {
      if (canRide() && atStation() > 0 && hasConnection(lineNumber(), atStation())) enterPassage(atStation())
    } else if (key === 'finishRide') leaveService(true)
    else if (key === 'rejoin') rejoin()
    else jump(key)
  }
  function proposeMove(key: string) {
    if (apart() && destinations.includes(key)) {
      if (visitorRole) {
        room.send({ type: 'rail', kind: 'separate', data: [key] })
        lock()
      } else travel.propose(key)
      return
    }
    if (!paired) return completeMove(key)
    if (destinations.includes(key)) {
      const line = routes.find(id => key.startsWith(id))!
      if (run && line !== activeLine()) {
        if (run.forLine(line) === undefined) return flash('Buy a train for this line in the depot')
        if (guest) return flash('The host chooses the train')
      }
      if (run && guest && driver() === other) return flash(other + ' is driving')
    }
    if (guest) {
      request(key)
      lock()
    } else travel.propose(key)
  }
  function meet(remote: boolean) {
    const target = remote ? walker : rider.position
    if (stairs || passage >= 0 || arrival || reserved || trip.detached && !onPlatform(target) ||
        shared?.sharing || visit.activity || (remote ? rider.role : mode) === 'drive') return flash('Meet on the platform or in a coach')
    const spot = nearRider(target, ride ? 2 : cars(), centralStop(), below(), hasMarket(), boardwalk())
    if (!spot) return flash('Wait for a clear spot')
    if (remote) {
      rider.meet(spot.x, spot.z)
      peer = rider.pose()
    } else {
      change('walk')
      walker = spot
      yaw = Math.atan2(target.x - spot.x, spot.z - target.z)
      pitch = 0.09
    }
  }
  function jump(key: string) {
    const line = routes.find(id => key.startsWith(id))
    if (guest || !line || stairs || !synced) return
    if (run && line !== activeLine()) {
      const id = run.forLine(line)
      if (id === undefined) return flash('Buy a train for this line in the depot')
      selectTrain(id, Number(key.at(-1)))
      return
    }
    const stop = Number(key.at(-1))
    const leaveTrain = !outside() || (paired && !rider.outside)
    if (leaveTrain) rider.releasePower()
    if (!moveToStation(trip, lines[line], stop, leaveTrain)) return
    trip.duty.release(trip.duty.owner)
    switchLevel(line === 'valley' || line === 'underground' ? line === 'underground' : line)
    toPlatform()
    rider.platform(below())
  }
  function rejoin() {
    if (trip.away < 0) return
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
  function settingsAction(key: string) {
    if (settings === 'options' && !xr?.isPresenting && playSettings.some(([id]) => key === id)) {
      if (key === 'vr') settings = ''
      return parts.openSetting(key)
    }
    if (key === 'graphics' && settings === 'options') {
      settings = 'graphics'
      return
    }
    if (settings === 'graphics' && key !== 'options') {
      if (key === 'back') settings = 'options'
      else graphics.choose(key)
      return
    }
    if (key === 'guide' && settings === 'options') {
      settings = 'guide'
      page = step = 0
      return
    }
    if (settings === 'guide' && key.startsWith('guide')) {
      if (key === 'guideSettings') settings = 'options'
      if (key === 'guideNext' || key === 'guidePrev') {
        const direction = key === 'guideNext' ? 1 : -1
        const steps = xr?.isPresenting ? 3 : 1
        const index = (page * steps + (steps === 1 ? 0 : step) + direction + guide.length * steps) % (guide.length * steps)
        page = Math.floor(index / steps)
        step = index % steps
      }
      return
    }
    if (key === 'options' || key === 'back' || key === 'cheats') {
      if (key === 'cheats' && !dev()) return
      if (key === 'cheats') settings = settings === 'cheats' ? 'options' : 'cheats'
      else settings = settings ? '' : 'options'
      pending = ''
      lever = confirm = false
      until = 0
      return
    }
    if (settings === 'cheats') {
      if (!dev()) return closeDebug()
      if (key === 'reset') {
        if (!confirm) {
          confirm = true
          until = 0
          return
        }
        scene?.cancel()
        audio?.stopPreview()
        stopHorn?.()
        cabDoor = wasAuto = false
        dispatched = false
        lines = network()
        trip = lines.valley
        if (run) {
          run = career()
          pin()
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
    if (key === 'lights' && !ride) {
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
  }
  function action(key: string): void {
    lastTap = -Infinity
    if (exploring() && !activeMenu()) {
      if (key === 'return') return change(mode)
      if (explore.adjust(key)) return
    }
    if (key === 'jump') {
      if (!synced || mode !== 'walk' || view || activeMenu() || stairs || reserved || xr?.isPresenting ||
          visit.activity || time - takeoff < 0.5) return
      takeoff = time
      if (paired) room.send({ type: 'rail', kind: 'jump', data: [routeId(), trip.leg] })
      return
    }
    if (travel.active) {
      if (key === 'travelYes') travel.answer(true)
      if (key === 'travelNo' || key === 'back') travel.answer(false)
      return
    }
    if (apart() && key === 'together' && menu === 'line') {
      lock()
      if (visitorRole) room.send({ type: 'rail', kind: 'separate', data: ['join'] })
      else travel.propose('rejoin')
      return
    }
    if (key === 'meet' && paired && activeMenu() === 'line') {
      if (mode === 'drive') return flash('Leave the cab first')
      if (shared?.sharing) return flash('Meet on the platform or in a coach')
      if (!guest) return meet(false)
      lock()
      meetingUntil = time + 2
      return request('meet')
    }
    if (visit.busy || visit.activity) return visit.action(key)
    if (settings || key === 'options') return settingsAction(key)
    if (menu === 'cameras' && key === 'view') return change(mode, nextCamera())
    if (paired && key === 'emotes') {
      menu = 'emotes'
      return
    }
    if (menu === 'emotes') {
      if (emotes.includes(key)) {
        emoteUntil = time + 1.8
        emote = key
        if (guest) request(key)
      }
      lock()
      return
    }
    if (menu === 'market' && concourseShop) {
      const shop = concourseShop
      if (key === 'turn') return shop.look(Math.PI, 0)
      if (key === 'aim' || key === 'context') {
        const { eye, look } = shop.view
        aim.set(eye, direction.subVectors(look, eye).normalize())
        key = shop.pick(aim)
      }
      if (key === 'approachBakery') return shop.approach('bakery')
      if (key === 'approachPizza') return shop.approach('pizza')
      if (key.startsWith('snack') || key.startsWith('liftFood')) {
        if (key.startsWith('snack') && shop.food.full) return flash('Wait for a clear spot')
        if (!shop.food.take(key) && key.startsWith('snack')) flash(guest ? 'Serve an order for shop credit' : 'Need £2')
        return
      }
      if (key === 'eat' || key === 'throw') return shop.use(aim, key === 'eat')
      if (destinations.includes(key)) {
        if (peer[0] < platformEdge && paired) return flash('Wait for ' + other + ' to step off')
        if (key === activeLine() + '0') return lock()
        return proposeMove(key)
      }
      if (key === 'stations' || key === 'departures') lock()
    }
    if (key === 'monitor') return
    if (menu === 'depot' && key !== 'wish') {
      scene?.cancel()
      audio?.stopPreview()
      openingLine = 0
      if (key !== 'apply') fittedLuxury = false
    }
    if (key === 'yard') key = run ? 'trains' : 'depot'
    if (key === 'turn') {
      if (mode === 'walk' && !menu && !stairs && !reserved) {
        yaw = angle(yaw + Math.PI)
        camera.state.cut = true
      }
      return
    }
    if (passage >= 0) {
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
      camera.state.cut = true
      reserved = !reserved
      if (reserved) boardService()
      return
    }
    if (key === 'walkway' && (!menu || menu === 'departures') && platform() && atStation() > 0 && hasConnection(lineNumber(), atStation())) {
      if (guest) return flash('The host chooses the connection')
      if (!canRide()) return flash('Both players need to be on the platform')
      const [to] = walkway(lineNumber(), atStation())
      if (run && run.forLine(routes[to]) === undefined) return flash('Buy a train for this line in the depot')
      return proposeMove(key)
    }
    if (ride) {
      if (key === 'finishRide' && menu === 'line') return proposeMove(key)
      if (key === 'alight' && !menu) {
        if (guest) return flash('The host chooses the stop')
        if (canExit()) leaveService()
        else requested = !requested
        return
      }
      if (!menu && key === 'aim') {
        aim.set(eye, direction.subVectors(look, eye).normalize())
        if (view) return
        const target = localKey(aim)
        if (target) return action(target)
        if (greet()) return
        key = 'context'
      }
      if (!menu && key === 'view' && mode === 'seat') return change('seat', nextCamera())
      if (!menu && key === 'context') {
        if (mode === 'seat') key = 'stand'
        else key = paired && peer[3] === 'seat0' && coachAt(peer[1]) === coach() ? 'seat1' : 'seat0'
      }
      if (!menu && (seatKeys.includes(key) || key === 'stand')) {
        if (key === 'stand' && mode === 'walk') return
        if (paired && key === peer[3] && coachAt(peer[1]) === coach()) return flash(other + ' is sitting here')
        if (guest) return request(key)
        if (key === 'stand') {
          walker = { x: 0, z: doorZ(walker.z) - 0.46 }
          change('walk')
        } else {
          seat = Number(key.slice(4))
          walker = { x: 0, z: doorZ(walker.z) }
          change('seat')
        }
        return
      }
      if (!['line', 'departures', 'cameras', 'back'].includes(key) && !/^angle[0-8]$/.test(key)) return
    }
    if (!menu && key === 'aim') {
      if (view) return
      aim.set(eye, direction.subVectors(look, eye).normalize())
      key = localKey(aim)
      if (!key && greet()) return
      if (!key) key = mode === 'walk' ? 'context' : 'stand'
    }
    if (!menu && atFire() && !monitor.visible) {
      if (key === 'manual') return
      if (key === 'shovel') return detailedEngine?.grab()
      if (key === 'firebox') return detailedEngine?.fire()
    }
    if (!menu && key.startsWith('case-') && luggageCar()) {
      const job = bags.use(key, aim)
      if (job) work(job)
      sound(250, key === 'case-back' ? 730 : 390, .1)
      return
    }
    if (!menu && serving() && dining && (key.startsWith('buffet') || key === 'context' && dining.button(walker.z))) {
      const result = dining.use(walker.z, key)
      if (result) {
        work(result)
        sound(540, 830, 0.19)
      }
      return
    }
    if (!menu && key === 'ticket' && inspecting()) return checkTicket(aim)
    if (hasMarket() && (menu === 'line' || !menu || menu === 'market')) {
      if (key === 'market') {
        shared?.reset(hallId())
        concourseShop = openHall()
        menu = 'market'
        camera.state.cut = true
        until = 0
        return
      }
      if ((menu === 'market' && market.shifts && (key === 'bakery' || key === 'pizza')) || (key === 'local' && canVisitCity())) {
        if (key !== 'local') concourseShop?.approach(key)
        if (shared) concourseShop?.food.drop()
        else concourseShop?.food.clear()
        cancel()
        menu = menu === 'market' ? 'market' : ''
        camera.state.cut = true
        until = 0
        pa?.update(trip, railwayTime, Infinity, true, true, false)
        audio?.update(currentTrain()[0], trip, 0, false)
        void visit.open(key, currentTrain()[0])
        return
      }
    }
    if (menu === 'market' && key !== 'back' && key !== 'line') return
    if (!menu && key === 'context' && inspecting()) {
      if (canCheck(trip.stage) || trip.stage === 'leaving') return checkTicket()
      key = 'doors'
    }
    if (!menu && byBalcony() && (key === 'balcony' || key === 'context' && !inspecting())) {
      balcony.toggle(walker.z, cars())
      return
    }
    if (key === 'balcony') return
    if (!menu && key === 'context') key = context()
    if ((key === 'skyLift' || key.startsWith('floor-')) && atLift() && (!menu || menu === 'line')) {
      if (paired && peer[0] < platformEdge) return flash('Wait for ' + other + ' to step off')
      const floor = key === 'skyLift' ? (sky() ? 'valley' : 'skyrail') : key.slice(6)
      if (floor !== activeLine()) proposeMove(floor + '0')
      return
    }
    if (centralStop() && (key === 'lift' || key === 'transfer') && (!menu || menu === 'line')) {
      if (paired && peer[0] < platformEdge) return flash('Wait for ' + other + ' to step off')
      return proposeMove(key)
    }
    if (menu === 'line' && key === 'rejoin') return proposeMove(key)
    if (key === 'stations' && synced) {
      usedTerminal = true
      picker.open(activeLine())
      menu = 'stations'
      pending = ''
      until = 0
      return
    }
    if (menu === 'stations') {
      until = 0
      if (picker.choose(key, !!xr?.isPresenting, activeLine(), line => {
        action('trains')
        store.browse(routes.indexOf(line) + 1)
      }, proposeMove)) return
    }
    if (hall() && key === 'platform') return guest ? request(key) : toPlatform()
    if (!synced && key === 'depot') return flash('Waiting for the host')
    if (key === 'workshop' && menu === 'depot' && run && equipped()) {
      upgrade = 0
      until = spin = 0
      camera.state.cut = true
      return
    }
    if (key === 'trains' && run && synced) {
      menu = 'depot'
      upgrade = -1
      store.begin(run.style)
      spin = until = 0
      lever = false
      camera.state.cut = true
      return
    }
    if (['back', 'depot', 'cameras', 'line', 'departures'].includes(key)) {
      if (key === 'cameras' && mode === 'walk') return
      if (key === 'depot') {
        palette = false
        store.begin(run?.style)
        upgrade = 0
        if (!run && sky()) store.browse(4)
        if (!run && lineNumber() >= 4) {
          store.begin(careerFleet.indexOf(currentTrain()))
          if (trip === lines.distance) store.browse(5, true)
        }
        spin = 0
      }
      pending = ''
      lever = false
      camera.state.cut = true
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
    if ((!menu || menu === 'line') && (key === 'tunnel' || key === 'village')) {
      if (!canChoose()) return
      if (driver() === other) return flash(other + ' is driving')
      if (guest) request(key)
      else trip.action(key)
      return
    }
    if (menu === 'line') return
    if (menu === 'depot') {
      if (key === 'wish' && run && !guest) {
        const id = workshop() ? run.style : store.candidate
        const target = [id, upgrade, run.levels[upgrade] ?? 0]
        if (run.goalPrice(target)) {
          pin(goal && goal[0] === id && goal[1] === upgrade ? undefined : target)
          sound(550, goal ? 880 : 350, 0.12)
        }
        return
      }
      if (run && workshop()) {
        if (/^tune[0-6]$/.test(key)) {
          upgrade = Number(key.slice(4))
          until = 0
        }
        if (key !== 'apply' || guest) return
        const oldPaint = run.paint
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
        fittedLuxury = upgrade === 4
        celebrate(upgrade, oldPaint)
        save()
        return
      }
      if (key !== 'apply') until = 0
      if (key === 'palette' && !run) palette = !palette
      if (/^bay[0-9]+$/.test(key)) store.inspect(Number(key.slice(3)))
      if (key.startsWith('kind')) {
        palette = false
        store.browse(Number(key.slice(4)), !run)
      }
      if (key === 'previous' || key === 'next') store.cycle(key === 'next' ? 1 : -1)
      if (/^paint[0-9]$/.test(key)) store.preview(Number(key.slice(5)))
      if (key === 'colour') store.preview((store.tint + 1) % paints.length)
      if (visitorRole && !run && key === 'spawn' && !store.cost() && platform() && !ride && !arrival && !stairs) {
        if (paired) room.send({ type: 'rail', kind: 'separate', data: ['spawn'] })
        else spawn()
        return
      }
      if (!visitorRole && key === 'apply') {
        if (equipped()) return driveNow()
        if (run) {
          const category = store.tab.id
          const purchased = !run.owns(store.candidate)
          const newLine = run.forLine(careerLine(store.candidate)) === undefined
          if (!selectTrain(store.candidate)) {
            hud.declined()
            sound(310, 125, 0.25)
            return flash(offer())
          }
          store.begin(run.style)
          store.browse(category)
          if (purchased) {
            celebrate(-1)
            if (newLine) openingLine = time + 5
            sound(480, 1180, 0.38)
          }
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
        loans.delete(activeLine())
        dispatched = false
        arrival = 0
        trip.setEngine(currentTrain()[0])
        if (locomotive()) {
          if (!coach() && mode === 'seat') change('walk')
          if (!rider.coach && rider.role.startsWith('seat')) rider.act('stand', open())
        }
        camera.state.cut = true
        sound(680, 1020, 0.22)
        flash((sky() && store.selected[0] !== 'mono' ? 'Valley Line · ' : '') + store.selected[1] + ' · ' + store.paintName())
        save()
      }
      return
    }
    if (menu === 'cameras') {
      if (/^angle[0-9]+$/.test(key) && availableCamera(Number(key.slice(5))) && Number(key.slice(5)) < cameraNames().length) change(mode, Number(key.slice(5)))
      return
    }
    if (hall() || trip.detached || arrival) return
    if (key === 'inspector') {
      if (ride || !synced) return
      if (inspecting()) return guest ? request('returnKit') : trip.duty.release(player)
      if (trip.duty.owner) return flash(other + ' is inspecting tickets')
      if (!aboard() || mode !== 'walk' || coach()) return flash('Take the kit beside the cab door')
      if (guest) return request('takeKit')
      if (trip.duty.take(player, aboard(), mode === 'walk', coach()) && !paired && !trip.automatic) togglePilot()
      return
    }
    if (inspecting() && ['drive', 'pilot', 'sit', ...seatKeys].includes(key)) return flash('Return the inspector kit first')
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
    if (key === 'dock' && (mode !== 'drive' || trip.automatic)) return
    if (key === 'stand' && mode === 'walk' && open() && aboard()) key = 'exitTrain'
    if (key === 'threshold' && inspecting() && trip.stage === 'leaving' && crowd.ticket(trip, coach(), aim) >= 0) return checkTicket(aim)
    if (key === 'threshold' && mode === 'seat') key = 'stand'
    if (key === 'threshold') key = !open() ? 'doors' : aboard() ? 'exitTrain' : 'board'
    if (locomotive() && !coach() && [...seatKeys, 'sit'].includes(key))
      return flash('Passenger seats are behind the engine')
    if (key === 'sit') key = paired && peer[3] === 'seat0' && coachAt(peer[1]) === coach() ? 'seat1' : 'seat0'
    if (key === 'doors' && trip.duty.owner && !inspecting()) {
      if (guest) request(key)
      else trip.duty.doors(player)
      return
    }
    if (key === 'doors') {
      if (crossing()) return flash('Clear the doorway before closing the doors')
      if (trip.stage === 'boarding' || trip.stage === 'leaving') return flash('Wait for passengers')
      if (trip.stage === 'boarded' && !canClose()) return flash('Both players need to be on the same side')
    }
    if (paired) {
      if (driver() === other && ['pilot', 'drive', 'route', 'dock', 'lights'].includes(key))
        return flash(other + ' is driving')
      if (seatKeys.includes(key) && peer[3] === key && coachAt(peer[1]) === coach())
        return flash(other + ' is sitting here')
      if (guest && railActions.includes(key)) {
        if (key === 'doors') doorPanels?.request(trip.stage)
        if (key === 'stand' || (key === 'pilot' && mode === 'drive')) {
          notch = 0
          room.match?.railInput(inputLine(), angle(yaw + head), 0, 0, 0, ++walkSequence)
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
      if (trip.stage === 'running' && mode !== 'drive') return
      const opened = trip.action('doors')
      if (opened) until = 0
      else if (trip.stage === 'running') flash('Doors locked until the next stop')
      return
    }
    if (!aboard()) return
    if (key === 'pilot') togglePilot()
    if (key === 'drive' && coach() === 0) {
      if (trip.automatic) togglePilot()
      change('drive')
    }
    if (key === 'stand' && mode !== 'walk') {
      walker = { x: 0, z: mode === 'drive' ? (trip.automatic || detailed() ? 0.42 : -1.42) : doorZ(walker.z) - 0.46 }
      change('walk')
    }
    if (seatKeys.includes(key)) {
      seat = Number(key.slice(4))
      change('seat')
    }
    if (key === 'return') change(mode)
    if (mode !== 'walk' && key === 'view') change(mode, nextCamera())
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
    if (!inRoom || m.type !== 'rail') return
    if (m.kind === 'separate' && !run && !travel.active) {
      const [key] = m.data as string[]
      if (key === 'spawn' && paired && !stairs && !ride && passage < 0 && !arrival && !reserved &&
          (visitorRole || rider.outside && rider.role === 'walk')) {
        if (!visitorRole) room.send({ type: 'rail', kind: 'separate', data: ['spawn'] })
        separate(key, true)
      } else if (key !== 'spawn' && apart() && !visitorRole) travel.propose(key === 'join' ? 'rejoin' : key, true)
      return
    }
    if (!paired && !visitorRole && !run && m.kind === 'shift') {
      const [line, leg, style, stage, key, x, z] = m.data as [ReturnType<typeof routeId>, number, number, string, string, number, number]
      const amount = shifts.act(line, leg, fleet[style][0], stage, key, x, z, crowd.count)
      if (amount) earn(amount)
      return
    }
    if (!paired && m.kind !== 'travel') return
    if (m.kind === 'jump') {
      if (Array.isArray(m.data) && m.data[0] === routeId() && m.data[1] === trip.leg &&
          peer[3] === 'walk' && !stairs && time - peerTakeoff >= 0.5) peerTakeoff = time
      return
    }
    if (m.kind === 'travel') {
      travel.receive(m.data)
      return
    }
    if (shared && typeof m.kind === 'string' && m.kind.startsWith('hall')) {
      const data = m.data as unknown[]
      if (!hasShops(trip.line, atStation()) || data[0] !== hallId() || stairs || ride || passage >= 0) return
      if (!guest && (!rider.outside || rider.role !== 'walk')) return
      shared.reset(hallId())
      if (!guest && m.kind === 'hallInput' && data.length > 1) concourseShop ??= openHall()
      shared.receive(m, (args, serial) => concourseShop?.request(args, serial))
      return
    }
    if (guest) {
      incoming = m
      return
    }
    if (!Array.isArray(m.data) || m.data[0] !== routeId()) return
    const [, leg, stage, key] = m.data as [ReturnType<typeof routeId>, number, string, string]
    if (travel.active || leg !== trip.leg) return
    if (emotes.includes(key)) return rider.act(key, false)
    if (arrival) return
    if (key === 'meet') return meet(true)
    if (passage >= 0) return
    if (seatKeys.includes(key)) {
      const car = (ride ? passing.cars(ride.id) : train)[rider.coach]
      if (!car || !seatExists(car.userData.style, car.userData.dining, Number(key.slice(4)), car.userData.coachIndex)) return
    }
    if (ride) {
      if (key === 'stand') rider.act(key, false)
      if (seatKeys.includes(key)) {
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
      if ((!run || mode !== 'drive') && stage === trip.stage) travel.propose(key, true)
      return
    }
    if (key === 'rejoin' && trip.away >= 0) return travel.propose(key, true)
    if (trip.detached) return
    if (key === 'cabDoor' && rider.aboard && !rider.coach) { cabDoor = !cabDoor; return }
    if (key === 'transfer' || key === 'lift') {
      if (centralStop() && rider.outside) travel.propose(key, true)
      return
    }
    if (key === 'platform' && rider.outside && trip.station === 0) return rider.platform(below())
    if (key === 'takeKit') {
      if (stage === trip.stage) trip.duty.take(2, rider.aboard, rider.role === 'walk', rider.coach)
      return
    }
    if (jobActions.includes(key)) {
      if (rider.role === 'walk' && trip.duty.owner !== 2 && rider.position.x <= 6.12) work(key, 2)
      return
    }
    if (key === 'returnKit') return trip.duty.release(2)
    const inspect = /^(check|give|catch)(\d+)$/.exec(key)
    if (inspect) {
      if (stage === trip.stage && rider.aboard && rider.role === 'walk')
        inspectSeat(2, Number(inspect[2]), rider.coach, inspect[1])
      return
    }
    if (trip.duty.owner === 2 && ['drive', 'pilot', ...seatKeys].includes(key)) return
    if (key === 'doors') {
      if (stage !== trip.stage || !trip.duty.doors(2)) return
      if (stage === 'running' && rider.role !== 'drive') return
      if (stage === 'boarded' && !canClose()) return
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
    if (key === 'dock' && rider.role === 'drive' && !trip.automatic) trip.action('dock')
    if (key === 'route' && canChoose()) trip.action(trip.route < 0 ? 'village' : 'tunnel')
  }
  function follow(dt: number) {
    if (!incoming) {
      if (synced) trip.coast(dt)
      return
    }
    const frame = readHostFrame(incoming)
    confirmedWalk = frame.ack
    const { line, steps, host, mine, style, paint, lamps, beep, snapshot, stock, door,
      careerFrame, service, crossingAt } = frame
    if (frame.clock) {
      railwayTime = frame.clock.time
      transfers = frame.clock.transfers
    }
    if (frame.pilot !== undefined && frame.pilot !== pilot) pilot = crowd.changeDriver(frame.pilot)
    arrival = frame.arrival
    requested = frame.requested
    incoming = undefined
    const wasOutside = outside(), previousStop = trip.away
    const switched = routeId() !== line
    const jumped = wasOutside && snapshot[0] !== trip.leg && previousStop < 0
    if (careerFrame) {
      run ??= career()
      run.follow(careerFrame)
    }
    remoteTrain = (careerFrame ? careerFleet : fleet)[style]
    store.follow(stock, paint)
    synced = true
    if (switched || jumped || steps || stairs || passage !== (crossingAt ?? -1) || ride?.id !== service) guestCamera?.reset()
    if (switched || trip.leg !== snapshot[0] || ride?.id !== service) doorPanels?.reset()
    if (switched) switchLevel(line)
    if (run) trip.useCareer(run)
    trip.setEngine(remoteTrain[0])
    trip.follow(snapshot)
    jobs.follow(trip, frame.jobs)
    if (frame.duty) trip.duty.follow(frame.duty)
    else trip.duty.reset()
    cabDoor = door ?? false
    if (beep !== horn) ringHorn()
    horn = beep
    lights = lamps
    peer = host
    const [x, z, , role] = mine
    const next = role === 'drive' ? 'drive' : role === 'walk' ? 'walk' : 'seat'
    if (role.startsWith('seat')) seat = Number(role.slice(4))
    if (typeof crossingAt === 'number' && hasConnection(lineNumber(), crossingAt)) {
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
    if (time < meetingUntil && next === 'walk' && !steps && Math.hypot(host[0] - x, host[1] - z) < 1.6) {
      meetingUntil = 0
      guestCamera?.reset()
      yaw = Math.atan2(host[0] - x, z - host[1])
      pitch = 0.09
    }
    walker = { x, z }
  }
  function walkingPose(): Pose {
    const position = guestCamera?.position ?? walker
    return [position.x, position.z, angle(yaw + head), 'walk', time < emoteUntil && emote]
  }
  function localPose(): Pose {
    const role: Pose[3] = mode === 'seat' ? `seat${seat}` : mode
    return [walker.x, walker.z, angle(yaw + head), role, time < emoteUntil && emote]
  }
  function publish(dx: number, dz: number, power: number) {
    if (!paired) return
    if (guest) {
      const moving = mode === 'walk' && !activeMenu() && !stairs
      // Normalise before Cheetah clamps each axis. A diagonal can rotate
      // past 1 on a single axis, changing its direction on the host.
      const scale = moving ? 1 / Math.max(1, Math.hypot(dx, dz)) : 0
      room.match?.railInput(inputLine(), angle(yaw + head), dx * scale, dz * scale, power, walkSequence)
    } else if (time >= packetTime) {
      packetTime = time + 1 / 12
      room.send(hostFrame({ ack: confirmedWalk, jobs: jobs.frame(trip), line: routeId(), stairs, host: localPose(), guest: peer, style: run?.style ?? fleet.indexOf(currentTrain()),
        lights, horn, trip, store, cabDoor, pilot, arrival, run, ride: ride?.id, requested, passage, railwayTime, transfers }))
    }
  }
  function carrying() {
    return menu === 'market' && (pending === 'grip' || pending.startsWith('snack') || pending.startsWith('liftFood') || pending === 'eat')
  }
  function cancel() {
    lastTap = -Infinity
    concourseShop?.food.cancel()
    detailedEngine?.dropShovel(true)
    explore.cancel()
    swipe.reset()
    pending = ''
    movement = head = 0
    snapped = lever = false
    inputs.cancel()
  }
  // The host picks the service. Joining players start at the platform.
  if (run) {
    action('trains')
    if (firstTrip() && !motion.matches) reveal = 1
  }
  return {
    world: session,
    get station() { return visit.counter },
    get sightDistance() {
      return visibility(trip.line, lowDetail())
    },
    get sky() { return visit.activity ? visit.counter ? '#ffe5bd' : '#77d9ff' : (below() || trip === lines.newyork) && menu !== 'depot' ? '#0e1324' : trip === lines.distance || trip === lines.seaside ? '#c9dce6' : '#91d9ff' },
    get title() { return visit.activity ? visit.title : who + (paired ? ' · ' + role : '') + (run ? ' · Career' : ' · ' + trip.line.name) },
    get help() { return guide.map(([, title, ...steps]) => [title, ...steps].join('\n')).join('\n\n') },
    controls, status, action, receive,
    music(stop) {
      const now = band.effectsOutput?.context.currentTime
      if (now === undefined) return
      // Preserve the beat across empty aisles and slow rendering frames.
      musicStart ??= now
      band.nearby(stop || visit.activity || menu === 'market' || passage >= 0 || menu === 'depot' || band.muted ? [] : ride ? passing.music(eye) : crowd.music(eye), now - musicStart)
    },
    ledger: () => visit.activity ? [] : [
      shown().mph + ' mph', 'Limit ' + shown().limit, (paired ? 'Host ' : '') + (synced ? '£' + trip.money : '…'),
      ride ? 'Platform 2' : trip.automatic ? 'Auto' : 'Manual', ...(paired ? [role + ' ' + who + ' (you)', partnerRole + ' ' + other] : []),
    ],
    railInput: {
      target(ray) {
        if (!settings && !visit.activity && menu === 'market') return concourseShop?.food.target(ray)
        if (!activeMenu() && mode === 'drive' && detailed() && !view && !monitor.visible)
          return detailedEngine?.hoverTool(detailedEngine.pickTool(toRail(ray)))
      },
      get menu() { return !!activeMenu() && (menu !== 'market' || !!settings) && !visit.activity },
      look(dx, dy) {
        if (visit.activity) return visit.look(-dx)
        if (settings) return
        if (menu === 'depot') spin += dx
        if (menu === 'market') return concourseShop?.look(dx, dy)
        if (activeMenu()) return
        yaw += dx
        pitch = viewPitch(view, pitch + dy)
      },
      get flying() { return view === fly && !activeMenu() && !visit.activity },
      get walking() { return !visit.activity && mode === 'walk' && (!activeMenu() || (!settings && menu === 'market')) && !stairs && !reserved },
      swipe(dx, dy) {
        if (menu === 'market' && carrying()) return
        const turn = swipe.move(dx, dy, innerWidth, innerHeight)
        if (!turn) return
        pending = ''
        if (menu === 'market') return concourseShop?.look(turn.yaw, turn.pitch)
        yaw += turn.yaw
        pitch = viewPitch(view, pitch + turn.pitch)
      },
      focus(viewer) {
        highlight(this.walking && !view && menu !== 'market' ? viewer : undefined, (r, bounds) => {
          const key = focusKey(toRail(r), bounds)
          bounds.applyMatrix4(crossSection)
          return key
        })
      },
      get drag() { return lever || pending === 'shovel' || carrying() },
      key(code, down) {
        if (visit.activity === 'local' && down) {
          if (code === 'KeyW' || code === 'ArrowUp') return visit.action('forward')
          if (code === 'KeyS' || code === 'ArrowDown' || code === 'Space') return visit.action('brake')
          if (code === 'KeyV') return visit.action('junction')
        }
        if (down && exploring() && !activeMenu()) {
          if (code === 'Equal' || code === 'NumpadAdd') explore.adjust('nearer')
          if (code === 'Minus' || code === 'NumpadSubtract') explore.adjust('farther')
          if (code === 'BracketLeft' || code === 'BracketRight') explore.adjust(code === 'BracketLeft' ? 'lower' : 'raise')
        }
        inputs.key(code, down)
        if (!down || mode !== 'drive' || view === fly || activeMenu()) return
        // The shared movement axis also includes held keys. Count each press once.
        if (code === 'KeyW' || code === 'ArrowUp') selectNotch(notch + 1)
        else if (code === 'KeyS' || code === 'ArrowDown') selectNotch(notch - 1)
        else if (code === 'KeyN') selectNotch(0)
        else return
        waitForNeutral = true
      },
      cancel,
      headset(viewer, turn, roomViewer) {
        if (visit.activity) return
        gaze.origin.setFromMatrixPosition(roomViewer)
        gaze.direction.set(0, 0, -1).transformDirection(roomViewer)
        if (menu !== 'market') gaze.applyMatrix4(inverseSection)
        concourseShop?.food.viewer(roomViewer)
        if (pending === 'grip') return
        direction.set(0, 0, -1).transformDirection(viewer)
        if (Math.hypot(direction.x, direction.z) > 0.1) head = Math.atan2(direction.x, -direction.z)
        if (Math.abs(turn) < 0.25) snapped = false
        if (!snapped && Math.abs(turn) > 0.65 && (!activeMenu() || (menu === 'market' && !settings))) {
          snapped = true
          if (menu === 'market') return concourseShop?.look(Math.sign(turn) * Math.PI / 6, 0)
          yaw += Math.sign(turn) * Math.PI / 6
          camera.state.cut = true
        }
      },
    },
    point(r, down) {
      if (travel.active) return
      if (visit.activity) return visit.counter?.point(r, down)
      if (settings) return
      if (menu === 'market') {
        if (down) {
          pending = concourseShop?.pick(r) ?? ''
          movement = 0
          swipe.reset()
          aim.copy(r)
          if (xr?.isPresenting && concourseShop && (pending.startsWith('snack') || pending.startsWith('liftFood'))) {
            action(pending)
            pending = concourseShop.food.held ? 'grip' : ''
            concourseShop.food.grab(r)
          }
        } else if (pending === 'grip' && concourseShop) {
          aim.copy(r)
          if (concourseShop.food.track(r)) {
            concourseShop.use(r, true)
            pending = ''
          }
        } else if (carrying()) {
          movement += aim.direction.angleTo(r.direction)
          aim.copy(r)
        }
        return
      }
      if (down && (menu === 'cameras' || menu === 'line' || menu === 'stations' || menu === 'departures')) {
        action('back')
        return
      }
      if (pending === 'shovel' && !down) {
        if (!menu && !monitor.visible) detailedEngine?.moveShovel(toRail(r))
        return
      }
      if (menu || (!down && !lever)) return
      if (showTablet() && tablet.panel.visible) {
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
      r = toRail(r)
      const key = localKey(r)
      if (down) {
        movement = 0
        swipe.reset()
        pressedAt = performance.now()
        pending = key || (view ? '' : 'greet')
        if (key === 'shovel') detailedEngine?.grab()
        aim.copy(r)
        lever = key === 'lever'
      }
      if (lever) selectNotch(cabs[0].notch(ray), down)
    },
    release() {
      if (visit.activity) return visit.counter?.release()
      if (explore.pinching) pending = ''
      if (pending !== 'greet' || movement >= 0.018) lastTap = -Infinity
      if (pending === 'shovel') detailedEngine?.dropShovel(!!activeMenu() || monitor.visible)
      else if (pending === 'grip') concourseShop?.use(aim, false)
      else if (carrying() && movement >= 0.018 && concourseShop) {
        if (pending !== 'eat') action(pending)
        if (concourseShop.food.held) concourseShop.use(aim, aim.direction.y < -0.62)
      } else if (!lever && movement < 0.018 && pending) {
        if (pending !== 'greet') action(pending)
        else if (mode === 'drive') {
          // Ignore a miss on the instrument panel. Leave through the windscreen.
          if (ray.direction.y > -0.1) action('stand')
        } else if (greet()) lastTap = -Infinity
        else if (mode === 'seat') action('stand')
        else tapScenery()
      }
      pending = ''
      lever = false
    },
    pan(dx, dy, x, y) {
      if (visit.activity) return visit.look(dx * Math.PI)
      if (settings) return
      if (menu === 'market' && concourseShop) {
        if (carrying()) return
        movement += Math.hypot(dx, dy)
        const { aspect, fov } = concourseShop.view
        const turn = dragLook(dx, dy, x, y, aspect, fov)
        return concourseShop.look(turn.yaw, -turn.pitch)
      }
      if (menu === 'depot') spin += dx * Math.PI * 2
      if (explore.pinching) { pending = ''; return }
      if (lever || pending === 'shovel' || menu) return
      movement += Math.hypot(dx, dy)
      const drag = dragLook(dx, dy, x, y, camera.state.aspect, camera.state.fov)
      yaw += drag.yaw
      pitch = viewPitch(view, pitch - drag.pitch)
    },
    update(dt, input) {
      frame = dt
      time += dt
      travel.tick()
      const vr = !!xr?.isPresenting
      const low = graphics.low(vr)
      surfaceDetail.value = !low
      perf.check(fps, undefined, low)
      const pad = !vr && document.body.classList.contains('using-pad')
      if (visit.activity) {
        visit.look(-(input.x + inputs.turn) * dt * 1.76)
        visit.update(dt)
      }
      if (menu === 'market' && concourseShop && !visit.activity && !visit.busy && !settings) {
        concourseShop.look(inputs.turn * dt * 2.1, 0)
        const gate = concourseShop.move(input.x, input.z, dt, vr ? head : 0)
        if (gate) action(gate)
      }
      const working = menu === 'market' && !!(visit.activity || visit.busy)
      indoor.visible = menu === 'market' && !working
      if (shared && (!paired || shared.station !== hallId() || !hasShops(trip.line, atStation()) || stairs || ride ||
          passage >= 0 || (!guest && !rider.outside && shared.sharing))) {
        shared.reset(-1)
        if (concourseShop && menu !== 'market') concourseShop.food.clear()
      }
      if (concourseShop && (shared || (indoor.visible && !settings))) {
        concourseShop.update(dt, railwayTime, indoor.visible, working, vr ? head : 0)
      }
      world.visible = !indoor.visible
      if (concourseShop && menu !== 'market' && (guest || !shared?.sharing)) {
        concourseShop.food.clear()
        concourseShop = undefined
      }
      hud.activity(visit.activity)
      if (visit.activity) world.removeFromParent()
      else if (!world.parent) session.add(world)
      if (visit.activity && !paired) return
      if (!guest && arrival) arrival = motion.matches ? 0 : Math.max(0, arrival - dt)
      const shopping = menu === 'depot'
      const valleyBore = trip === lines.valley && trip.split && trip.route < 0 && trip.distance > 280 && trip.distance < 340
      const metroBore = metro() && Math.min(trip.station, trip.next) === 0 && trip.distance > 120 && trip.distance < 240
      tunnelLight.value = !shopping && (below() || trip === lines.newyork || valleyBore || metroBore)
      stand.visible = shopping
      landscape.visible = !shopping
      if (shopping) {
        if (!settings) spin += (input.x + inputs.turn) * dt * 2
        if (mode !== 'walk') waitForNeutral = true
      }
      if (!activeMenu() && !visit.activity && view !== fly) {
        yaw += inputs.turn * dt * 2.1
      }
      const blocked = visit.activity || settings
      const x = blocked ? 0 : clamp(input.x, -1, 1), z = blocked ? 0 : clamp(input.z, -1, 1)
      if (Math.abs(z) < 0.17 && !x) waitForNeutral = false
      if (mode === 'drive' && view !== fly && !activeMenu() && !lever && !waitForNeutral && Math.abs(z) > 0.5) {
        selectNotch(notch - Math.sign(z))
        waitForNeutral = true
      }
      const heading = yaw + (vr ? head : 0)
      if (view === fly && !activeMenu()) {
        // Skyline's street and lake are 19 metres below the running beams.
        explore.move(x, z, inputs.turn, heading, vr ? -Math.asin(clamp(gaze.direction.y, -1, 1)) : pitch, dt,
          sky() && !ride ? -16.8 : -.2)
        if (x || z) waitForNeutral = true
      } else if (mode === 'seat' && !activeMenu() && !waitForNeutral && (x || z)) action('stand')
      const c = Math.cos(heading), s = Math.sin(heading)
      const dx = x * c - z * s, dz = x * s + z * c
      if (paired && !guest) rider.update(dt)
      if (!guest && passage >= 0) {
        if (x || z) guidance = 0
        const step = dt * 1.75 / Math.max(1, Math.hypot(x, z))
        if (guidance) {
          const turn = clamp(passageX - walker.x, -step, step)
          passageStep(walker, turn, Math.abs(walker.x - passageX) > 0.87 ? 0 : step * guidance)
        } else passageStep(walker, dx * step, dz * step)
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
        if (mode === 'walk' && !activeMenu()) {
          const step = dt * 1.75 / Math.max(1, Math.hypot(x, z))
          walk(walker, dx * step, dz * step, !ride && open(), centralStop(), below(), ride ? 2 : cars(), hasMarket(), boardwalk(), detailed(), paired || balcony.open)
          if (detailed() && aboard()) walker.z = Math.max(-0.39, walker.z)
        }
        if (!activeMenu() && platform() && gate.entered(walker)) {
          action('walkway')
          if (passage < 0) walker.x = 4.62
        }
        const localStairs = centralStop() && onSteps(walker)
        const remoteStairs = paired && onSteps(rider.position)
        if (localStairs || remoteStairs) {
          if (!paired) stairs = below() ? -1 : 1
          else {
            if (centralStop() && rider.outside && !travel.active) travel.propose('transfer', !localStairs)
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
      if (!guest && trip.duty.owner && (ride || passage >= 0 || trip.away >= 0 ||
          (inspecting() ? !aboard() || mode !== 'walk' : !rider.aboard || rider.role !== 'walk')))
        trip.duty.release(trip.duty.owner)
      railwayTime += dt
      const stage = trip.stage
      const reading = menu === 'line' || menu === 'departures'
      const leg = trip.leg, money = trip.money, previousDistance = trip.distance, line = trip.line
      if (guestCamera) {
        walkSequence++
        const received = !!incoming
        follow(dt)
        if (synced && mode === 'walk' && !stairs && !activeMenu() && !visit.activity) {
          guestCamera.update(walker, received, dt, dx, dz, passage >= 0, !ride && open(),
            centralStop(), below(), ride ? 2 : cars(), hasMarket(), walkSequence, confirmedWalk, boardwalk(), detailed())
        } else guestCamera.reset()
      } else if (!ride && passage < 0 && (paired || (!shopping && !reading))) {
        if (trip.away >= 0 && (aboard() || crossing() || (paired && !rider.outside))) trip.rejoin()
        trip.update(dt, drive, bothAboard())
        for (const id of routes) {
          const line = lines[id]
          if (!run && line !== trip && line.away >= 0) line.update(dt, 0, false)
        }
      }

      const doorway = hasMarket() && walker.x > 5.37 && walker.x < 5.6 && Math.abs(walker.z - spacing) < 1.33
      if (!doorway) enteredHall = false
      else if (!enteredHall && !activeMenu()) {
        enteredHall = true
        action('market')
      }
      announceDuty()
      if (trip.leg !== leg && trip.stage !== 'running') notch = 0
      if (!guest) {
        if (stage !== 'leaving' && trip.stage === 'leaving' && trip.away < 0) {
          const actor = crowd.connector(trip)
          if (actor !== undefined && hasConnection(lineNumber(), trip.station)) {
            const from = lineNumber()
            transfers = transfers.filter(row => row[0] !== from)
            transfers.unshift([from, actor, railwayTime, trip.station])
          }
        }
        if (transfers.length) transfers = transfers.filter(([from, , start, stop]) => railwayTime < connection(from, start, stop).arrival + 8)
      }
      if (reserved && (menu !== 'departures' || !canRide())) reserved = false
      if (reserved) boardService()
      ride?.update(railwayTime)
      if (requested && canExit()) leaveService()
      if (!guest && trip.automatic !== wasAuto) {
        if (trip.automatic) pilot = crowd.changeDriver()
        cabDoor = trip.automatic
      }
      wasAuto = trip.automatic
      checkHands()
      announceJobs()
      publish(dx, dz, trip.leg === leg ? localPower : 0)
      const openMap = shopping && time < openingLine
      diagram.update(shown(), openMap && !motion.matches ? Math.floor(Math.max(0, time + 4 - openingLine) * 2) : 5)
      if (!guest && money !== trip.money) save()
      if (paired && time < until && canClose() && message === 'Both players need to be on the same side') until = 0
      const approach = trip.line.span - 52
      if ((!trip.detached || trip.next === trip.away) && line === trip.line && previousDistance < approach && trip.distance >= approach) {
        const stop = trip.line.stations[trip.next]
        sound(890, 660, 0.26)
        flash('Arriving · ' + stop)
        announce(trip.next, true)
      }
      if (!trip.detached && line === trip.line && trip.leg !== leg) {
        if (stage === 'running' && trip.stage === 'running' && trip.leg === leg + 1 && previousDistance > line.span - 48) {
          flash('Missed ' + line.stations[trip.station] + '! · Next ' + line.stations[trip.next])
          monitor.missed(time)
        } else sound(530, 910, 0.44)
      }
      const d = trip.distance
      marker.visible = !ride && mode === 'drive' && !trip.automatic && trip.stage === 'running' && trip.line.span - d < 95
      if (marker.visible) marker.position.z = d - trip.line.span
      const maiden = firstTrip()
      if (maiden && !shopping) departure ??= sendOff(landscape)
      departure?.(maiden, d, trip.stage === 'running', dt, motion.matches)
      const { focus: platformTrip, shift } = platformView(trip, ride, platforms[activeLine()])
      const incomingTrain = arrival > 0 && !motion.matches && !shopping ? pullIn(arrival) : undefined
      const motionState = incomingTrain ?? trip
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
      world.scale.x = shopping || menu === 'market' ? 1 : breadth
      if (corridor) corridor.root.visible = passage >= 0
      if (passage >= 0 && corridor) {
        landscape.visible = false
        bags.cases.visible = false
        for (const car of train) car.visible = false
        tablet.root.hidden = true
        tablet.panel.visible = false
        audio?.update(currentTrain()[0], trip, 0, false)
        pa?.update(platformTrip, railwayTime, Infinity, false, band.muted, false)
        corridor.update(lineNumber(), passage, railwayTime, walker.z, changes)
        self(walkingPose(), false, false, dt, time, { coach: corridor.root, showPet: true })
        friend?.(peer, Math.hypot(walker.x - peer[0], walker.z - peer[1]) > 0.5, false, dt, time,
          { coach: corridor.root, jump: jumpHeight(peerTakeoff) })
        if (paired) hud.partner(partnerRole + ' ' + other, peer[4] ? gestures[peer[4]] : 'Concourse')
        hud.update({ mode: 'concourse', amount: trip.money, hint: hint(pad), menu: settings, page, pad,
          store, coach: 1, trip, outside: true, aboard: false, notch: 0, slide: 0, upgrade })
        return
      }
      gate.update(lineNumber(), atStation(), platform() && !reserved)
      const nearest = shopping ? Infinity : passing.update(platformTrip, railwayTime, changes, ride?.train, requested)
      boards.update(trip, platformTrip, railwayTime, changes, menu === 'departures', !!ride, !!arrival)
      if (!shopping || workshop() || store.candidate !== run?.style) reveal = 0
      reveal = Math.max(0, reveal - dt * 1.35)
      const sample = shopping && run && !workshop() ? run.preview(store.candidate) : undefined
      const design = shopping && !workshop() ? store.example : currentTrain()
      const tint = sample?.paint ?? run?.paint ?? (shopping ? store.tint : store.paint)
      const offset = depotOffset(design[0])
      const show = scene?.update(dt, shopping && !motion.matches ? upgrade : -2, offset, spin, paints[tint][1])
      const paint = show?.before && upgrade === 5 ? show.oldPaint : tint
      const turn = show?.angle ?? spin - reveal ** 2 * 0.87
      zoom = show?.zoom ?? 1
      stand.rotation.y = shopping ? turn : 0
      const previewLuxury = shopping && run && upgrade === 4 && !guest && !fittedLuxury && run.price(4) > 0
      const stars = sample?.stars ?? (run ? run.stars + Number(previewLuxury) - Number(upgrade === 4 && show?.before) : 0)
      const coupled = show?.coach && !show.gap
      const lead = show?.coach ? cars() - 2 : previewCoach()
      if (trip.stage === 'opening' || trip.door > 0) usedDoors = true
      const pacificModel = design[0] === 'pacific'
      if (pacificModel) detailedEngine ??= buildPacific(train, pack, pilot)
      cabs[0].footplate(pacificModel, trip.automatic)
      const visibleDoor = doorPanels?.update(dt, trip.stage, trip.door) ?? trip.door
      for (let i = 0; i < train.length; i++) {
        const car = train[i]
        car.visible = shopping ? i === lead || (!!show?.coach && i === lead + 1) : i < cars() && Math.abs(shift) < 208
        if (!car.visible) continue
        const extended = pacificModel && cars() > 3 && !shopping && i > 0
        const z = extended ? saloonZ(i * spacing) : i * spacing
        car.scale.x = shopping ? breadth : 1
        car.scale.z = extended ? saloonLength : 1
        if (shopping) {
          const trailer = i === lead ? 0 : spacing + (show?.gap ?? 0)
          car.position.set(0, 0, offset + (show?.travel ?? 0) + trailer).applyAxisAngle(up, turn)
        } else car.position.set(ride ? 0 : forward(d - z), ride ? 0 : elevation(trip, d - z), z + shift + (incomingTrain?.shift ?? 0))
        car.rotation.x = shopping || ride ? 0 : incline(trip, d - z)
        car.rotation.y = shopping ? turn : ride ? 0 : headingAt(d - z)
        car.updateMatrix()
        const sign = cabs[i].nextCoach
        if (sign) sign.visible = !pacificModel && !shopping && i + 1 < cars()
        models[i](shopping ? 0 : visibleDoor, lights || shopping, paints[paint][1], design[0], shopping && !coupled,
          trip.line.stations[trip.next], cars(), stars)
      }
      if (shopping) {
        const scale = depotScale(design[0])
        stand.scale.setScalar(scale)
        stand.position.y = (scale - 1) * 0.22
      }
      const inCab = mode === 'drive' && !view && !shopping
      const focus = view === fly ? nearestCar(explore.state.position, train, cars())
        : view === chase ? cars() - 1
        : view === orbit ? Math.min(cars() - 1, coachAt(explore.state.along)) : cameraCoach()
      const exterior = view >= 2 && view !== inside
      const interior = !shopping && !ride && !outside() && !exterior
      // Fade the light before moving its emitter across a gangway.
      const edge = mode === 'walk' ? Math.max(Math.abs(walker.z - spacing * focus) - 3.36, (walker.x - .6) * 1.6) : 0
      const light = 1 - T.MathUtils.smoothstep(edge, 0, 1.14)
      atmosphere(platformTrip, train[focus], interior, pacificModel, tunnelLight.value, time, low, motion.matches, exterior, light)
      if (foodTrain()) dining ??= buffet(train, pack)
      dining?.update(foodTrain() && !shopping, jobs.on(trip), player, time, focus, pacificModel, motion.matches)
      if (monitor.update(inCab && !activeMenu() && !visit.activity, trip, locomotive(), time, pacificModel)) sound(142, 63, 0.09)
      const tick = reading && !paired ? 0 : dt
      steam.update(pacificModel ? '' : design[0], motionState.travel, motionState.speed, tick, shopping, inCab)
      balcony.update(detailed() && mode === 'walk' && aboard() ? walker.z : -10, cars())
      const firing = detailedEngine?.update(pacificModel, tick, motionState.travel, motionState.speed,
        trip.effort, shopping, view, lights || shopping, inCab, paint ? paints[paint][1] : '#257044',
        cars(), mode === 'walk' && !outside() ? walker.z : -10, focus,
        paired && peer[3] === 'walk' && peer[0] <= insideEdge ? peer[1] : -10, low, atFire() && !shopping, paired || balcony.open)
      const position = mode === 'drive' && !trip.automatic ? notch : leverNotch(trip.effort)
      const entering = crowd.pilot(trip.automatic ? pilot : -1, dt, time, shopping || inCab || pacificModel)
      const opening = cabDoor || entering
      slide = clamp(slide + dt * (opening ? 3 : -3), 0, 1)
      const call = callingUntil > time && (motion.matches || Math.cos((callingUntil - time) * 12) > -0.1)
      for (const cab of cabs) {
        cab.showKit(!shopping && (!pacificModel || mode === 'walk' && !view) && (!trip.duty.owner || inspecting()), inspecting())
        cab.signal.visible = !shopping && call
      }
      const warn = waitingForDoors() || call
      const guiding = inCab && maiden && !activeMenu() && (!trip.duty.owner || trip.stage === 'ready')
      const pulse = guiding && !motion.matches ? 0.75 + 0.25 * Math.sin(time * 4) : 1
      cabs[0].update?.(design[0], trip, lights, inCab, position, slide, warn, guiding, pulse)
      const locked = shopping && !workshop() && (run ? !run.owns(store.candidate) : store.trainCost() > 0)
      shed.update(shopping, locked ? design[0] : '')
      const greeting = shopping && maiden && !workshop() && equipped()
      if (greeting) welcome ??= welcomeDriver(world, pack, crowd.driver)
      welcome?.(greeting, time, motion.matches, !vr && innerHeight < 520)
      if (band.effectsOutput) {
        audio ??= runningSound(band.effectsOutput)
        pa ??= ambience(band.effectsOutput)
        pa.update(platformTrip, railwayTime, nearest, outside(), band.muted || shopping || !!visit.activity, spoken)
        const volume = trip.detached ? clamp(1 - Math.abs(shift) / 40, 0, 1) : outside() ? 0.82 : exterior ? 1 : 0.72
        if (firing?.length && !ride && !shopping) audio.fire(firing)
        if (ride) audio.update(passing.style(lineNumber(), ride.id), ride.train, exterior ? 1 : 0.72, false)
        else {
          const approach = incomingTrain ? 1 - incomingTrain.shift * 0.035 : 1
          audio.update(currentTrain()[0], trip, shopping || visit.activity || (!paired && reading) ? 0 : volume * approach, opening, motionState)
        }
      }
      explore.show(exploring() && !activeMenu() && !visit.activity ? view : 0)
      if (view === cinematic && !vr && !motion.matches && !activeMenu()) {
        camera.state.shotTime += dt / (3.8 + 5.7 * cinematicSpeed(shown().speed))
      }
      const tabletActive = showTablet()
      tablet.panel.visible = tabletActive && vr
      const hideTablet = !tabletActive || vr
      if (tablet.root.hidden !== hideTablet) tablet.root.hidden = hideTablet
      if (tabletActive) tablet.paint(position, trip.door, lights, trip.automatic, steamPowered(design[0]), warn, !!trip.duty.owner, trip.guide)
      const ridingCars = ride ? passing.cars(ride.id) : undefined
      if (indoor.visible && concourseShop) {
        const { eye } = concourseShop.view
        self([eye.x, eye.z, 0, 'walk', false], false, false, dt, time, { coach: indoor, indoor: true, showPet: true })
      } else {
        const pose = mode === 'walk' ? walkingPose() : localPose()
        self(pose, !shopping && view >= 2 && !(pacificModel && mode === 'drive') && !(mode === 'drive' && trip.automatic), below(), dt, time,
          { seaside: trip === lines.seaside, coach: ridingCars?.[coachAt(pose[1])], inspector: inspecting(), showPet: !shopping && !reserved })
      }
      const sameSpot = mode === 'walk' && peer[3] === 'walk' &&
        Math.hypot(walker.x - peer[0], walker.z - peer[1]) < 0.56
      if (shared?.there && indoor.visible && concourseShop) {
        const { other, heading } = shared
        const eye = concourseShop.view.eye
        friend?.([other.x, other.z, heading, 'walk', false],
          Math.hypot(other.x - eye.x, other.z - eye.z) > 0.45, false, dt, time, { coach: indoor, indoor: true })
      } else friend?.(peer, paired && !(pacificModel && peer[3] === 'drive') && !shared?.sharing && !shopping && !sameSpot && !(peer[3] === 'drive' && trip.automatic),
        below(), dt, time, { seaside: trip === lines.seaside, coach: ridingCars?.[coachAt(peer[1])], inspector: !!trip.duty.owner && !inspecting(),
          jump: jumpHeight(peerTakeoff) })
      if (!shopping) {
        surroundings.update(platformTrip, exterior, dt, time, low)
        lift.update(platformTrip, sky(), !!run || exterior)
        kiosks.update(platformTrip)
        market.update(platformTrip)
        if (run || !classicCentral()) interchange.hall.visible = false
        else interchange.update(below(), platformTrip, exterior)
        if (ride) crowd.hide()
        else crowd.update(trip, dt, time, locomotive(), platformTrip.leg, design[0],
          inspecting() ? walker : trip.duty.owner ? { x: peer[0], z: peer[1] } : undefined, railwayTime)
        crowd.friends.update(platformTrip, railwayTime, dt, maiden && !motion.matches)
      }
      bags.update(design[0], shopping || ride ? 0 : cars(), luggageCar(), dt, gaze, trip, jobs.on(trip), player)
      if (paired) {
        const food = concourseShop?.food
        hud.stationFood(food?.count ?? 0, !!food?.cleaning)
        const snack = food?.remoteFood
        const location = shared?.shift ? 'Shop shift' : shared?.there ? 'Ticket hall' + (snack ? ' · ' + snack : '') :
          trip.duty.owner && !inspecting() ? 'Ticket inspector' : peer[3] === 'drive' ? 'Driving' : peer[0] > 6.12 ? 'Station' :
          peer[0] >= platformEdge ? 'Platform' : (peer[3] === 'walk' ? 'Coach ' : 'Seated · ') + (coachAt(peer[1]) + 1)
        hud.partner(partnerRole + ' ' + other, peer[4] ? gestures[peer[4]] : location)
      }
      const activity = reserved ? 'reserved' : ride ? (mode === 'walk' ? 'aisle' : 'passenger') : hall() ? 'hall' : mode
      hud.update({ mode: activity, viewName: viewCaption(), exterior: view >= 2 && !activeMenu() && !visit.activity && !travel.active, arriving: !!arrival, amount: synced ? trip.money : undefined, hint: hint(pad), menu: activeMenu(), page, pad,
        pilot, goal, openMap, fittedLuxury, store, coach: coach() + 1, trip: shown(), outside: outside(), aboard: aboard(), notch: position, slide, upgrade })
    },
    camera(aspect, vr) {
      desk.root.visible = false
      if (visit.activity) return visit.camera(aspect, vr)
      diagram.floating.visible = vr && activeMenu() === 'line'
      boards.floating.visible = vr && !reserved && activeMenu() === 'departures'
      if (menu === 'market' && concourseShop) return concourseShop.camera(aspect, vr)
      if (menu === 'depot') {
        const design = workshop() ? currentTrain()[0] : store.example[0]
        return camera.depot(aspect, vr, design, spin, run && upgrade === 4 ? train[previewCoach()] : undefined, zoom)
      }
      const result = camera.place({
        aspect, vr, yaw, pitch, explore: explore.state, view, mode, walker: guestCamera?.position ?? walker, seat, paired, trip, ride,
        vehicles: ride ? passing.cars(ride.id) : train, count: ride ? 2 : cars(), coach: cameraCoach(),
        detailed: detailed(), mainline: pacific(currentTrain()[0]), locomotive: locomotive(), corridor: passage >= 0, reserved, hall: hall(), sky: sky(),
        underground: below() || view === cinematic && trip === lines.newyork, forward, headingAt, comfort, frame,
        display: boards.floating.visible ? boards.floating : diagram.floating,
      })
      if (!vr && !view && mode === 'walk' && !stairs && !reserved && !motion.matches) {
        const lift = jumpHeight(takeoff)
        eye.y += lift
        look.y += lift
      }
      if (serving()) dining?.carry(world, eye, look, head, aspect, time)
      if (!vr) gaze.set(eye, direction.subVectors(look, eye).normalize())
      audio?.listen(gaze, ride ? passing.cars(ride.id) : train, ride ? 2 : cars(), detailed(), !outside() && (!view || view === inside))
      if (inspecting() && !activeMenu()) desk.place(trip.duty, eye, look, result.fov, aspect, vr, time, motion.matches)
      if (below()) surroundings.camera(eye.x, view >= 2 && view !== inside)
      // Translate the eye with the wider platform. Keep the direction of
      // first-person looks independent of lateral scale, including in XR.
      wideEye.copy(eye).applyMatrix4(crossSection)
      wideLook.copy(look).applyMatrix4(crossSection)
      const firstPerson = view < 2 || view === fly || view === inside
      if (firstPerson) {
        wideLook.x = wideEye.x + look.x - eye.x
        look.x = wideLook.x / breadth
        if (!vr) gaze.set(eye, direction.subVectors(look, eye).normalize())
      }
      if (tablet.panel.visible) {
        // A wider chase shot changes the camera bearing as well as the
        // eye position. Keep the tablet fixed in physical headset space.
        const turn = firstPerson ? 0 : Math.atan2(look.x - eye.x, eye.z - look.z) -
          Math.atan2(wideLook.x - wideEye.x, wideEye.z - wideLook.z)
        tablet.panel.position.sub(eye).applyAxisAngle(up, turn).add(wideEye)
        tablet.panel.rotation.y += turn
        tablet.panel.updateMatrix()
      }
      return { ...result, eye: wideEye, look: wideLook }
    },
    renderInset: monitor.render,
    close() {
      if (inRoom) room.match?.railDriver()
      shed.close()
      monitor.close()
      visit.leave()
      document.removeEventListener('sprunkivr:dev-off', closeDebug)
      stopHorn?.()
      silence()
      pa?.close()
      audio?.close()
      perf.reset()
      explore.close()
      hud.close()
      if (!world.parent) session.add(world)
      return [...surroundings.detached(), ...visit.roots]
    },
  }
}
