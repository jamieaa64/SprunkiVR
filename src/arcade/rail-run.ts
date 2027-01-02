import { breadth } from './rail-dimensions.mjs'
import * as T from 'three'
import { clamp, group, vec, type Button, type Game, type Hero, type Parts } from './common'
import { carriage, rollingStock } from './rail-car'
import { avatar } from './rail-crew'
import { runningSound } from './rail-audio'
import { cabControls } from './rail-cab'
import { panelArt } from './rail-panel'
import { railInput } from './rail-input'
import { buildPacific } from './rail-pacific.mjs'
import { steamEngine } from './rail-steam'
import { steamPowered, metres } from './rail-engines.mjs'
import { engine } from './rail-fleet.mjs'
import { onboard } from './rail-route-riders'
import { balconyDoor, pacificCoaches, coachAt, longCoaches as coaches, saloonLength, saloonZ, seatKeys, spacing, walk } from './rail-walk.mjs'
import { railFocus } from './rail-focus'
import { walkingSwipe } from './rail-swipe.mjs'
import { railCamera, views as allViews } from './rail-camera'
import { explorer } from './rail-explore'
import { valleyLine } from './valley.mjs'
import { blinkers, trainPerformance } from './train-comfort'
import { railHud } from './rail-hud'
import { drivingTablet } from './rail-tablet'
import { depot } from './rail-depot.mjs'
import { canCheck, reach, fine } from './rail-inspection.mjs'
import { driveRoute, type readRoute } from './rail-route.mjs'
import { routeMap } from './rail-route-map'
import { place, surroundings } from './rail-route-world'

export function runRoute(route: ReturnType<typeof readRoute>, who: Hero, { band, pack, sound, xr }: Parts): Game {
  const world = new T.Group(), stock = rollingStock(), trip = driveRoute(route)
  const scenery = surroundings(world, route)
  const style = route.style, steam = steamPowered(style), detailed = style === 'pacific'
  const train = Array.from({ length: detailed ? 6 : 1 + clamp(route.journey.cars, 1, 2) }, () => group(world))
  const along = (z: number) => detailed ? saloonZ(z) : z
  for (const [i, car] of train.entries()) car.scale.set(breadth, 1, detailed && i ? saloonLength : 1)
  const cars = train.map((root, i) => carriage(root, i, stock))
  const art = panelArt(), panels = train.map((car, i) => cabControls(car, i, art))
  const cab = panels[0], { dial } = trip, { duty } = dial
  const passengers = onboard(world, train, pack, duty, style), { desk } = passengers
  const pacific = detailed ? buildPacific(train, pack, passengers.driverIndex) : undefined
  const motionGear = style === 'steam' ? steamEngine(train[0]) : undefined
  const hero = avatar(world, train, who), chart = routeMap(route, train)
  const tablet = drivingTablet(art, action, select)
  world.add(tablet.panel)
  const camera = railCamera(tablet.panel, blinkers(world))
  const frame = new T.Object3D()
  frame.scale.x = breadth
  const guide = [
    ['cameras', 'Ride and drive', 'Tap the route map to enlarge it.', 'Choose a camera while driving to use the tablet.', 'Use the red button to stand up.'],
    ['inspector', 'Check tickets', 'Walk to the cab and take the inspector kit.', 'Tap a passenger, then return their ticket.', 'Move close to catch a runner.'],
  ]
  const hud = railHud(undefined, undefined, '', tablet.root, action, guide)
  const store = depot(undefined), pad = railInput(action), swipe = walkingSwipe()
  const highlight = railFocus(hud.focus)
  const perf = trainPerformance(xr)
  const explore = explorer().state
  const views = allViews.slice(0, 7)
  function cameraName(i: number) { return !i && driving() ? 'Cab' : views[i] }
  let fps = false, radius = 16
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const balcony = balconyDoor()
  const byBalcony = () => detailed && walking() && balcony.canToggle(walker.z, cars.length)
  const walker = { x: 0, z: spacing }
  let mode: 'seat' | 'drive' | 'walk' = trip.pilot ? 'seat' : 'drive'
  let openingView = true
  let menu = '', view = 3, seat = 0, page = 0, yaw = 0, pitch = 0, time = 0, dt = 0
  let comfort = true, head = 0, snapped = false, slide = 0, cabOpen = false, money = 0
  let audio: ReturnType<typeof runningSound> | undefined
  let stopHorn: (() => void) | undefined, hornUntil = 0
  let lights = true, lever = false, held = false, pending = '', movement = 0
  let message = '', until = 0
  const ray = new T.Ray(), gaze = new T.Ray(), inverse = new T.Matrix4()
  const coach = () => mode === 'drive' ? 0 : coachAt(walker.z)
  const inspecting = () => !!duty.owner
  const driving = () => mode === 'drive'
  const walking = () => mode === 'walk' && !menu
  const showTablet = () => driving() && (view !== 0 || detailed) && !menu
  function changeView(next: number) {
    openingView = false
    view = next
    menu = ''
    chart.inside(view < 2)
    yaw = pitch = 0
    camera.state.cut = true
    lever = false
    pending = ''
  }
  function note(text: string) {
    message = text
    until = time + 1.45
  }
  function select(value: number | undefined) {
    if (value === undefined || !driving() || menu) return
    const old = trip.notch
    trip.select(value)
    if (trip.notch !== old) sound(250 + trip.notch * 35, 140, .045)
  }
  function interact(i = passengers.nearest(walker)) {
    if (i < 0) return note('All tickets checked')
    if (!inspecting()) return note(passengers.greet(i))
    if (!canCheck(dial.stage)) return note('Wait for the doors')
    if (duty.held >= 0) i = duty.held
    if (duty.checked & (1 << i)) return note('Already checked')
    const distance = passengers.distance(i, walker)
    if (distance > reach) return note('Move closer')
    const key = duty.held >= 0 ? 'give' : duty.chase >= 0 ? 'catch' : 'check'
    if (!duty.interact(1, i, dial.stage, 0, time, distance, key)) {
      if (duty.held >= 0) return note(duty.kind(i) === 'valid' ? 'Valid ticket' : 'Invalid ticket')
      return note('Catch the runner · Move closer')
    }
    const penalty = !!(duty.wrong & (1 << i))
    if (penalty) money += fine
    desk.finish(i, time)
    hud.print(penalty)
    passengers.greet(i)
    sound(penalty ? 350 : 810, penalty ? 1120 : 540, .14)
    note(penalty ? (duty.kind(i) === 'missing' ? 'No ticket' : 'Invalid ticket') + ' · +£' + fine : 'Ticket checked')
  }
  function stand() {
    if (driving() && !trip.pilot) trip.select(0)
    walker.x = 0
    walker.z = driving() ? trip.pilot ? .42 : -1.42 : coach() * spacing - .46
    mode = 'walk'
    changeView(0)
  }
  function action(key: string) {
    if (key === 'back') { menu = ''; return chart.toggle(false) }
    if (key === 'options' || key === 'cameras') {
      chart.toggle(false)
      menu = menu === key ? '' : key
      return
    }
    if (key === 'fps') { fps = !fps; perf.restart(); return }
    if (key === 'nearer' || key === 'farther') {
      radius = clamp(radius + (key === 'nearer' ? -1 : 1), 7, 26)
      return
    }
    if (key === 'guideSettings') { menu = 'options'; return }
    if (key === 'comfort') { comfort = !comfort; return }
    if (key === 'guide') { menu = key; page = 0; return }
    if (key === 'guideNext' || key === 'guidePrev') { page = 1 - page; return }
    if (key.startsWith('angle')) return changeView(Number(key.slice(5)))
    if (key === 'view' && mode !== 'walk') return changeView((view + 1) % views.length)
    if (key === 'lights') {
      lights = !lights
      return note(lights ? 'Lights on' : 'Lights off')
    }
    if (menu) return
    if (key === 'return') return changeView(0)
    if (key === 'line' || key === 'monitor') return chart.toggle()
    if (key === 'turn') { yaw += Math.PI; pitch = 0; camera.state.cut = true; return }
    if (key === 'stand' && !walking()) return stand()
    if (key === 'cabDoor' && !coach()) { cabOpen = !cabOpen; return }
    if (key === 'inspector') {
      if (inspecting()) { duty.release(1); return note('Inspector kit returned') }
      if (!duty.take(1, true, walking(), coach())) return note('Find the kit in the front cab')
      if (!trip.opening && !dial.door) trip.action('ride')
      sound(540, 1080, .18)
      return note('Ticket inspector · Tap a passenger')
    }
    if (key.startsWith('greet')) return interact(Number(key.slice(5)))
    if (key === 'ticket') return interact()
    if (key === 'aim') {
      const target = pick(gaze)
      if (target && target !== 'lever') return action(target)
      if (view) return changeView(0)
      if (!walking()) return stand()
      key = 'context'
    }
    if (byBalcony() && (key === 'balcony' || key === 'context' && !inspecting())) {
      balcony.toggle(walker.z, cars.length)
      return
    }
    if (key === 'context') {
      if (inspecting()) return interact()
      if (mode === 'seat') return stand()
      if (driving()) key = trip.speed ? 'horn' : 'doors'
      else key = coach() ? 'seat0' : 'drive'
    }
    if (key === 'horn') {
      pacific?.whistle()
      motionGear?.whistle()
      stopHorn?.()
      stopHorn = audio?.horn() ?? band.horn(engine(style)[4], steam)
      hornUntil = time + .9
      return
    }
    if (key === 'doors' && trip.speed) return note('Stop before opening the doors')
    if (key === 'doors') return trip.action(key)
    if (inspecting()) return note('Return the inspector kit first')
    if (key === 'pilot' || key === 'handover') {
      const manual = !trip.pilot
      trip.action(manual ? 'ride' : 'drive')
      if (key === 'handover' && manual && trip.pilot) stand()
      return note(trip.pilot ? 'Autopilot on' : 'Manual control')
    }
    if (seatKeys.includes(key)) {
      if (steam && !coach()) return note('Passenger seats are behind the engine')
      walker.z = coach() * spacing
      walker.x = 0
      seat = Number(key.slice(4))
      mode = 'seat'
      return changeView(0)
    }
    if (key === 'drive' && (openingView || !coach())) {
      mode = 'drive'
      changeView(0)
      trip.action('drive')
    }
    if (key === 'reverse') trip.action('reverse')
  }
  function controls(): Button[] {
    const back: Button = ['back', 'Back']
    if (menu === 'cameras') return [...views.map((_, i): Button => ['angle' + i, cameraName(i), i === view]), ['back', 'Back']]
    if (menu === 'options') {
      const options: Button[] = [['lights', lights ? 'Lights on' : 'Lights off', lights],
        ['comfort', 'Comfort', comfort], ['fps', 'FPS', fps]]
      if (view === 3) options.push(['nearer', 'Zoom in'], ['farther', 'Zoom out'])
      return [...options, ['guide', 'How to play'], back]
    }
    if (menu === 'guide') return [['guidePrev', 'Previous tip'], ['guideNext', 'Next tip'], ['guideSettings', 'Settings'], back]
    const list: Button[] = walking() ? [['turn', 'Turn around']] : [['cameras', 'Camera · ' + cameraName(view)], ['stand', driving() ? 'Exit cab' : 'Leave seat']]
    if (driving() && detailed) list.push(['pilot', trip.pilot ? 'Manual' : 'Auto'], ['doors', trip.opening ? 'Close doors' : 'Open doors'])
    if (byBalcony())
      list.unshift(['balcony', balcony.open ? 'Close balcony' : 'Open balcony'])
    if (openingView) list.unshift(['drive', 'Drive'])
    if (inspecting()) list.push(['inspector', 'Return inspector kit'])
    // A file contains just one leg. Keep the return trip available at rest.
    if (driving() && !trip.speed && !trip.opening && !dial.door) list.push(['reverse', 'Reverse'])
    list.push(['line', 'Route map'], ['options', 'Settings'])
    return list
  }
  function pick(r: T.Ray, bounds?: T.Box3) {
    if (view > 0) return 'return'
    if (inspecting() && desk.hit(r)) return 'ticket'
    const i = coach()
    ray.copy(r).applyMatrix4(inverse.copy(train[i].matrix).invert())
    const hit = panels[i].pick(ray, driving(), false, bounds)
    if (driving()) return hit || (ray.direction.y > -.1 ? 'stand' : '')
    if (hit === 'pilot' && slide > .2) return 'drive'
    if (hit === 'line') return i ? hit : ''
    if (hit === 'doors') return hit
    const passenger = passengers.pick(ray, i, bounds)
    if (passenger) return passenger
    if (!walking()) return 'stand'
    return hit === 'threshold' ? 'doors' : hit
  }
  function hint() {
    if (menu === 'cameras') return 'Choose a view'
    if (menu || showTablet()) return ''
    if (inspecting()) {
      const count = duty.checked.toString(2).split('1').length - 1
      if (duty.held >= 0) return 'Tap the ticket to give it back'
      if (duty.chase >= 0) return 'Move close and tap the runner'
      const i = passengers.nearest(walker)
      const next = i < 0 ? 'All tickets checked' : passengers.distance(i, walker) <= reach ?
        'Tap a passenger' : 'Walk towards the passengers'
      return count + ' / ' + passengers.count + ' checked · ' + next
    }
    if (walking()) return coach() ? '0' + (coach() + 1) + ' · ' + (detailed ? pacificCoaches : coaches)[coach()] + ' · Follow the signs to the cab' :
      'Cab door to drive · Take the hat to inspect tickets'
    if (view) return 'Tap the scenery to return to your seat'
    if (!driving()) return 'Tap × to leave your seat'
    if (trip.pilot) return 'Autopilot is driving · Move the lever to take over'
    return ''
  }
  function routeFrame(behind: number) {
    place(route, frame, trip.distance - along(behind) * trip.direction, trip.direction, 3)
    return frame.matrix
  }
  return {
    world, sky: '#addcf4', title: route.name, help: 'Pick a camera or stand up to walk. The inspector kit is in the cab.',
    controls, action,
    status() {
      if (time < until) return message
      if (trip.opening || dial.door) return trip.opening ? 'Doors open · Tap doors to close' : 'Closing doors'
      if (trip.dwell) return 'Station stop · Next ' + trip.destination()
      const remaining = trip.remaining()
      const info = remaining < .05 ? trip.destination() + (driving() ? ' · Reverse to return' : ' · Terminus') :
        Math.ceil(remaining) + ' m to ' + trip.destination()
      return info + (fps ? perf.label : '')
    },
    railInput: {
      flying: false,
      get menu() { return !!menu },
      look(dx, dy) {
        if (menu) return
        yaw += dx
        pitch = clamp(pitch + dy, -.95, 1.1)
      },
      get walking() { return walking() },
      swipe(dx, dy) {
        const change = swipe.move(dx, dy, innerWidth, innerHeight)
        if (!change) return
        pending = ''
        yaw += change.yaw
        pitch = clamp(pitch + change.pitch, -.95, 1.1)
      },
      target() { return undefined },
      focus(viewer) {
        highlight(walking() ? viewer : undefined, (r, bounds) => {
          const key = pick(r, bounds)
          if (key) bounds.applyMatrix4(train[coach()].matrix)
          return key
        })
      },
      get drag() { return lever },
      key: pad.key,
      headset(viewer, turn, roomViewer) {
        gaze.origin.setFromMatrixPosition(roomViewer)
        gaze.direction.set(0, 0, -1).transformDirection(roomViewer)
        const direction = ray.direction.set(0, 0, -1).transformDirection(viewer)
        if (Math.hypot(direction.x, direction.z) > .1) head = Math.atan2(direction.x, -direction.z)
        if (Math.abs(turn) < .25) snapped = false
        if (!snapped && !menu && Math.abs(turn) > .65) {
          snapped = true
          yaw += Math.sign(turn) * Math.PI / 6
          camera.state.cut = true
        }
      },
      cancel() { pending = ''; lever = held = snapped = false; head = 0; swipe.reset(); pad.cancel() },
    },
    point(r, down) {
      if (menu) { if (down) action('back'); return }
      if (!down && !lever) return
      if (down) { movement = 0; swipe.reset() }
      if (showTablet() && tablet.panel.visible) {
        const target = tablet.hit(r, lever)
        if (typeof target === 'number') { lever = true; return select(target) }
        if (target) { pending = target; return }
      }
      if (down) {
        pending = pick(r)
        lever = pending === 'lever'
      }
      if (lever) {
        ray.copy(r).applyMatrix4(inverse.copy(train[0].matrix).invert())
        select(cab.notch(ray))
      }
    },
    release() {
      if (!lever && pending && movement < .018) action(pending)
      pending = ''
      lever = false
    },
    pan(dx, dy) {
      if (lever || menu) return
      movement += Math.abs(dx) + Math.abs(dy)
      yaw -= dx * 3
      pitch = clamp(pitch + dy * 2, -.95, 1.1)
    },
    update(delta, input) {
      perf.check(fps)
      dt = delta
      const vr = !!xr?.isPresenting
      const x = menu ? 0 : clamp(input.x, -1, 1)
      const z = menu ? 0 : clamp(input.z, -1, 1)
      if (Math.abs(z) < .17) held = false
      if (!lever && !held && driving() && Math.abs(z) > .5) {
        select(trip.notch - Math.sign(z))
        held = true
      }
      if (mode === 'seat' && !view && (x || z)) stand()
      if (!menu) {
        yaw += (pad.turn + (walking() ? 0 : x)) * dt * 2.1
      }
      if (walking()) {
        const heading = yaw + (vr ? head : 0)
        const step = dt * 1.75 / Math.max(1, Math.hypot(x, z))
        const c = Math.cos(heading), s = Math.sin(heading)
        walk(walker, (x * c - z * s) * step / breadth, (x * s + z * c) * step, false, false, false, cars.length, false, 0, detailed, balcony.open)
      }
      time += dt
      trip.update(dt)
      scenery(trip.distance, view >= 2)
      cab.footplate(detailed, trip.pilot)
      chart.paint(trip)
      for (let i = 0; i < train.length; i++) {
        place(route, train[i], trip.distance - trip.direction * along(spacing * i), trip.direction, 3)
        cars[i](dial.door, lights, engine(style)[2], style, false, trip.destination(), cars.length, 1)
        if (panels[i].nextCoach) panels[i].nextCoach!.visible = !detailed && i + 1 < train.length
      }
      slide = clamp(slide + (cabOpen ? dt : -dt) * 2, 0, 1)
      const inCab = driving() && !view
      motionGear?.update(style, dial.travel, dial.speed, dt, false, inCab)
      balcony.update(walking() ? walker.z : -10, cars.length)
      pacific?.update(true, dt, dial.travel, dial.speed, trip.effort, false, view, lights, inCab, '#257044',
        cars.length, walking() ? walker.z : -10, coach(), -10, false, inCab, balcony.open)
      cab.showKit(!inspecting() && (!detailed || walking()), inspecting())
      cab.update!(style, dial, lights, driving() && !view, trip.notch, slide, false, false, 0)
      passengers.update(dt, time, trip.pilot && !detailed, driving() && !view, walker)
      hero([walker.x, walker.z, yaw, driving() ? 'drive' : walking() ? 'walk' : `seat${seat}`, false],
        view >= 2 && !(driving() && trip.pilot), false, dt, time, { inspector: inspecting(), showPet: true })
      if (stopHorn && time >= hornUntil) { stopHorn(); stopHorn = undefined }
      if (band.effectsOutput) {
        audio ??= runningSound(band.effectsOutput)
        audio.update(style, dial, .65, cabOpen)
      }
      tablet.panel.visible = showTablet() && vr
      tablet.root.hidden = !showTablet() || vr
      if (showTablet()) tablet.paint(trip.notch, dial.door, lights, trip.pilot, steam, trip.opening, false, dial.guide)
      hud.update({ mode, amount: money, hint: hint(), menu, page, pad: !vr && document.body.classList.contains('using-pad'), store,
        coach: coach() + 1, trip: dial, outside: false, aboard: true, notch: trip.notch,
        pilot: passengers.driverIndex, slide, upgrade: -1 })
    },
    camera(aspect, vr) {
      explore.radius = radius
      explore.along = spacing / 2
      const result = camera.place({
        aspect, vr, yaw, pitch, explore, view, mode, walker, seat, paired: false, trip: { distance: dial.travel * metres, speed: dial.speed, line: valleyLine, leg: 0 },
        mainline: detailed, detailed, routeFrame, vehicles: train, count: train.length, coach: coach(), locomotive: steam,
        corridor: false, reserved: false, hall: false, sky: false, underground: false,
        forward: () => 0, headingAt: () => 0, comfort, frame: dt,
      })
      if (!vr) {
        gaze.origin.copy(result.eye)
        gaze.direction.subVectors(result.look, result.eye).normalize()
      }
      desk.root.visible = false
      if (inspecting() && !menu)
        desk.place(duty, result.eye, result.look, result.fov, aspect, vr, time, motion.matches)
      return result
    },
    close() { perf.reset(); stopHorn?.(); audio?.close(); chart.close(); hud.close(); return [] },
  }
}
