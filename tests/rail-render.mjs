import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { tenderEngine } from '../src/arcade/rail-engines.mjs'
import { fleet } from '../src/arcade/rail-fleet.mjs'

// Only this temporary build can seek a service or read renderer statistics.
// Freeze simulation time so a passing train can't hide a scenery regression.
function inject(source, anchor, replacement) {
  assert.equal(source.split(anchor).length, 2, 'Update Rail test anchor ' + anchor)
  return source.replace(anchor, replacement)
}
const probe = {
  name: 'rail-render-test',
  enforce: 'pre',
  transform(source, id) {
    if (id.endsWith('/arcade/rail-luggage.ts')) {
      return inject(source, '  function thank(job: number) {', `
        window.porters = () => slots.filter(s => s.porter).map(s => s.job)
        window.bagTarget = (job, stow) => {
          const slot = slots.find(s => s.job === job)
          const p = stow ? slot.home.clone().applyMatrix4(slot.car.matrix) : slot.carried.clone()
          const from = vec(stow ? 0 : 3.5, 1.55, p.z)
          return pick(new T.Ray(from, p.clone().sub(from).normalize()), stow ? slot.car : world)
        }
        function thank(job: number) {`)
    }
    if (id.endsWith('/arcade/rail-car.ts')) {
      // Record the actual lounge furniture before it is merged with the shell.
      // The Pacific builds its separate teak saloon in rail-teak.
      source = inject(source, "  if (!tenderEngine(style)) coat(coachFinish('body'), shell)", `
        if (!tenderEngine(style)) coat(coachFinish('body'), shell)
        if (index === 1 && !tenderEngine(style)) {
          const p = shell.children[0].geometry.attributes.position
          const points = []
          for (let i = 0; i < p.count; i++) {
            const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
            if (Math.abs(x) < .9 && y > .55 && y < 1.65 && z > .78) points.push(x,y,z)
          }
          frame.userData.seating = JSON.stringify(points)
        }`)
      return inject(source, 'const frame = new T.Group()', `
        // The warm-up covers three-car templates. Long Distance adds
        // a through gangway and three additional restaurant coaches.
        if (window.prepared && index < 3 && !through && ['tube', 'metro', 'mono'].includes(style) && !stars)
          throw Error('Rebuilt a warmed train on a line switch')
        const frame = new T.Group()`)
    }
    if (id.endsWith('/arcade/rail-terrain.ts')) {
      return source + `
        const peak = new T.ConeGeometry(1, 1, 8)
        if (distantShape(peak) !== peak) throw Error('A distant peak lost its tip')
      `
    }
    if (id.endsWith('/arcade/rail-passengers.ts')) {
      source = inject(source, 'paired ? random : Math.random', 'random')
      return inject(source, 'pose = crowdGestures', 'window.bodies++; pose = crowdGestures')
    }
    if (id.endsWith('/arcade/rail-scenery.ts')) {
      source = inject(source, 'const step = steps.next()', 'window.steps++; const step = steps.next()')
      return inject(source, 'if (!queue.length) return', 'if (!queue.length) { window.prepared = true; return }')
    }
    if (id.endsWith('/arcade/rail-air.ts')) {
      return inject(source, '  dust.frustumCulled = false', `
        dust.frustumCulled = false
        window.air = () => [platform.shafts.visible, rays.visible, dust.visible]`)
    }
    if (id.endsWith('/arcade/rail-buffet.ts')) {
      source = inject(source, 'const hand = group(facing)', 'const hand = group(facing); window.diningHands.push(hand)')
      return inject(source, 'const cafe = group(train[3])', 'window.diningHands = []; const cafe = group(train[3])')
    }
    if (id.endsWith('/arcade/rail-audio.ts')) return source + '\nwindow.runningSound = runningSound'
    if (id.endsWith('/arcade/rail-acoustics.ts')) return source + '\nwindow.trainAcoustics = trainAcoustics'
    if (id.endsWith('/arcade/rail.ts')) {
      source = inject(source, 'const stars = sample?.stars', 'const stars = window.luxury ?? sample?.stars')
      source = inject(source, 'const crowd = passengers', 'window.bodies = window.steps = 0; const crowd = passengers')
      source = inject(source, '      frame = dt', '      dt = window.stepTime || 0; window.stepTime = 0; frame = dt')
      source = inject(source, '      const position = mode ===',
        '      if (atFire() && firing?.includes("throw")) window.coalThrows++; const position = mode ===')
      return inject(source, '  function cancel() {', `
  window.surfaceMaps = () => {
    const mapped = (root, prefix) => {
      let found = false
      root.traverseVisible(object => {
        const m = object.material
        if (!m?.normalMap || !m.customProgramCacheKey().startsWith(prefix)) return
        found ||= m.roughnessMap && m.roughnessMap === m.aoMap &&
          object.geometry.attributes.uv?.count === object.geometry.attributes.position.count
      })
      return !!found
    }
    return [mapped(landscape, 'station-'), mapped(train[1], 'coach-'), surfaceDetail.value]
  }
  window.doorState = (stage, amount, seconds = 0) => {
    const data = trip.frame()
    data[3] = stage === 'running' ? 1 : 0
    data[4] = stage
    data[5] = amount
    trip.follow(data)
    time += seconds
  }
  window.caseState = () => [bags.phase, trip.money]
  window.bagCounts = () => [crowd.count, bags.cases.count]
  window.helpPassenger = (job, stow) => {
    walker = { x: stow ? 0 : 3.5, z: Math.floor(job / 2) * spacing + 1.59 }
    action(window.bagTarget(job, stow))
  }
  window.firstCase = () => {
    const matrix = new T.Matrix4()
    bags.cases.getMatrixAt(0, matrix)
    const p = vec().setFromMatrixPosition(matrix).project(window.railCamera)
    return [(1+p.x)*innerWidth/2, (1-p.y)*innerHeight/2]
  }
  window.passage = (z,angle,tilt,x=0) => {
    walker = { x, z }
    change('walk')
    yaw = angle
    pitch = tilt
  }
  window.coastalPose = () => ({
    x: walker.x, z: walker.z,
    heights: train.slice(0, 3).map(car => car.position.y),
    slope: train[0].rotation.x,
  })
  window.insideTrain = (style, stars) => {
    window.luxury = stars
    loans.set(activeLine(), style)
    window.passage(spacing + .32, Math.PI - .05, .21)
  }
  window.seating = () => train[1].children.find(part => part.visible && part.userData.seating)?.userData.seating
  window.lowerSkyline = () => {
    change('drive', 7)
    explore.state.position.set(-12, -16, 14)
    yaw = -.65
    pitch = -.07
  }
  window.selectEngine = style => loans.set('distance', style)
  // Sample the outward-facing surface on both sides, away from lettering
  // and handrails. A wall inside the passage used to hide one tank side.
  window.enginePaint = () => {
    const lead = train[0], meshes = []
    lead.traverseVisible(n => { if (n.isMesh) meshes.push(n) })
    return [-1, 1].flatMap(side => [1.26, 3.74, -.673, .25].map(z => {
      const origin = lead.localToWorld(vec(side * 2, z < 0 ? 1.91 : z < 1 ? .95 : 1.19, z))
      const direction = vec(-side, 0, 0).transformDirection(lead.matrixWorld)
      const [hit] = new T.Raycaster(origin, direction).intersectObjects(meshes, false)
      return hit.object.material.color.getHexString()
    }))
  }
  window.boilers = () => {
    const visible = []
    train[0].traverseVisible(node => {
      if (node.name === 'King Sprunki' || node.name === 'Blue Skimmer' || node.name === 'Flying Sprunkiman') visible.push(node.name)
    })
    return visible
  }
  window.wheels = () => {
    const angles = []
    train[0].traverseVisible(node => {
      if (node.name === 'Driving axle' || node.name === 'Carrying axle') angles.push(node.rotation.x)
    })
    return { angles, travel: trip.travel }
  }
  window.relativeEye = (car = 0) => eye.clone().applyMatrix4(train[car].matrix.clone().invert()).toArray()
  window.film = (phase, speed) => {
    const data = trip.frame()
    data[3] = speed
    data[4] = 'running'
    trip.follow(data)
    camera.state.shotTime = phase
  }
  window.filmPose = () => [eye.distanceTo(look), camera.state.shotTime, ...window.relativeEye()]
  window.explorePose = () => [explore.state.radius, ...explore.state.position.toArray(), yaw, pitch, notch]
  window.switchPoint = auto => {
    const pos = train[0].getObjectByName(auto ? 'Auto switch' : 'Drive switch').getWorldPosition(vec())
    const p = pos.project(window.railCamera)
    return [Math.round((1+p.x)*innerWidth/2), Math.round((1-p.y)*innerHeight/2)]
  }
  window.footplate = () => {
    walker = { x: 0, z: 0.18 }
    change('walk')
    yaw = 0
    pitch = 0.17
  }
  window.advanceFrames = async count => {
    while (count-- > 0) {
      window.stepTime = 0.05
      await new Promise(requestAnimationFrame)
    }
  }
  window.roll = async () => {
    const data = trip.frame()
    data[3] = 10
    data[4] = 'running'
    data[10] = 1
    trip.follow(data)
    const start = trip.distance
    await window.advanceFrames(46)
    return trip.distance - start
  }
  window.passStop = () => {
    const data = trip.frame()
    data[2] = trip.line.span + trip.tailClearance - .08
    data[3] = 20
    data[4] = 'running'
    data[10] = 1
    trip.follow(data)
    window.stepTime = 0.03
    window.motion = () => [trip.stage, trip.speed, trip.leg, trip.money, monitor.visible]
  }
  window.mealTime = seconds => { time = seconds }
  window.diningWalk = (coach, z, style) => {
    loans.set('distance', style ?? 'express')
    walker = { x: 0, z: coach * spacing + z }
    change('walk')
    yaw = coach === 3 && !style ? -Math.PI / 2 : Math.PI
    pitch = style ? 0.22 : coach === 3 ? 0.32 : 0.04
  }
  window.monitorVisible = () => monitor.visible
  window.coalThrows = 0
  window.shovelState = () => [detailedEngine.loaded, window.coalThrows, yaw, pitch]
  window.opening = [window.bodies, window.steps]
  window.prepared = false
  window.seek = (line, leg, distance, view = 0, angle = 0, tilt = 0) => {
    trip = lines[line]
    const { calls, span } = trip.line
    // The receiver rejects old frames. Wrap to the next service cycle
    // when revisiting an earlier leg after looking further up the line.
    while (leg < trip.leg) leg += calls.length
    // A completed Free Play leg always earns a stop bonus. Without it
    // the service looks like a map jump and its riders vanish on the CCTV.
    const bonus = !distance && leg ? 50 : 0
    trip.follow([leg, calls[leg % calls.length], distance, 0, distance ? 'docking' : 'arrived',
      0, 0, -1, false, bonus, 0, leg * span + distance, bonus])
    // Use Orbit to inspect fixed points along the train at reproducible angles.
    if (Array.isArray(view)) {
      change('drive', 3)
      const [along, height, radius, bearing, elevation] = view
      Object.assign(explore.state, { along, height, radius })
      angle = bearing - Math.atan2(-0.51, -0.85)
      tilt = elevation - 0.116
    } else change('drive', view)
    yaw = angle
    pitch = tilt
    menu = ''
    window.firstUpdate = undefined
  }
  function cancel() {`)
    }
    if (id.endsWith('/arcade/rail-monitor.ts')) {
      return inject(source, 'renderer.render(scene, camera)', `
        renderer.render(scene, camera)
        const { calls, triangles } = renderer.info.render
        window.inset = { calls, triangles, frames: (window.inset?.frames ?? 0) + 1 }`)
    }
    if (id.endsWith('/runtime.ts')) {
      source = inject(source, '      update(dt,', '      const start = performance.now(); update(dt,')
      return inject(source, '      renderer.render(scene, camera)', `
      window.firstUpdate ??= performance.now() - start
      renderer.render(scene, camera)
      window.railCamera = camera
      window.fogStart = scene.fog?.near
      window.fogRange = scene.fog?.far
      window.renderStats = renderer.info`)
    }
  },
}

const outDir = await mkdtemp(join(tmpdir(), 'rail-render-'))
let server, browser
try {
  await build({ logLevel: 'error', build: { outDir }, plugins: [probe] })
  server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 }, hasTouch: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', line => {
    if (line.type() === 'error' && /shader error|VALIDATE_STATUS|failed to compile/i.test(line.text())) errors.push(line.text())
  })
  const frames = (n = 3) => page.evaluate(async count => {
    while (count-- > 0) await new Promise(resolve => requestAnimationFrame(resolve))
  }, n)
  const tap = id => page.tap('#' + id)
  async function enter() {
    await tap('rail')
    await tap('hero-J')
    await page.waitForSelector('#rail-hud[data-mode=walk]')
  }
  async function view(label, ...position) {
    await page.evaluate(args => window.seek(...args), position)
    await frames()
    assert.deepEqual(errors, [], label)
    const stats = await page.evaluate(() => {
      const { calls, triangles } = window.renderStats.render
      return { calls, triangles, updateMs: +window.firstUpdate.toFixed(1), steps: window.steps }
    })
    assert.equal(stats.steps, prepared, 'Switching rebuilt scenery at ' + label)
    assert.ok(stats.calls > 10 && stats.triangles > 5000, 'Empty frame at ' + label)
    console.log(label, stats)
    return stats
  }
  // Compare the bridge and skyline, excluding the station name, controls
  // and boarding areas. Allow small raster differences from subpixel motion.
  async function compare(label, clip, before, after, tolerance) {
    await view(label + ' approaching', ...before)
    const a = await page.screenshot({ clip })
    await view(label + ' stopped', ...after)
    const b = await page.screenshot({ clip })
    const changed = await changedPixels(a, b)
    console.log(label, changed, 'changed pixels')
    assert.ok(changed < tolerance, label + ' scenery changed abruptly')
  }

  async function changedPixels(a, b) {
    return page.evaluate(async images => {
      const [left, right] = await Promise.all(images.map(async data => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + data
        await image.decode()
        const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')
        ctx.drawImage(image, 0, 0)
        return ctx.getImageData(0, 0, image.width, image.height).data
      }))
      let total = 0
      for (let i = 0; i < left.length; i += 4) {
        const delta = Math.abs(left[i] - right[i]) + Math.abs(left[i + 1] - right[i + 1]) +
          Math.abs(left[i + 2] - right[i + 2])
        if (delta > 50) total++
      }
      return total
    }, [a, b].map(image => image.toString('base64')))
  }

  await page.goto(server.resolvedUrls.local[0])
  await tap('other')
  await enter()
  await page.waitForFunction(() => window.prepared)
  const [bodies, batches] = await page.evaluate(() => window.opening)
  assert.equal(bodies, 7, 'Open with six riders and one reserve')
  assert.ok(batches > 1, 'Prepare the active line before the first update')
  assert.equal(await page.evaluate(() => window.bodies), 19, 'Warm both remaining groups')
  const prepared = await page.evaluate(() => window.steps)
  assert.ok(prepared > 30, 'Expected incremental line preparation')
  // Render a fixed tone through each actual Web Audio path. Wait for
  // the distance envelopes to settle before comparing stereo energy.
  const levels = await page.evaluate(async () => {
    const cars = Array.from({ length: 6 }, (_, i) => ({
      position: { x: 0, y: 0, z: i * 12 }, rotation: { y: 0 }, scale: { z: 1.5 },
    }))
    async function read(source, z, x = 0, facing = -1) {
      const ctx = new OfflineAudioContext(2, 24000, 48000)
      const bus = ctx.createGain()
      bus.connect(ctx.destination)
      const mix = window.trainAcoustics(bus)
      const tone = ctx.createOscillator()
      tone.connect(mix[source])
      mix.listen({ origin: { x, y: 1.4, z }, direction: { x: 0, z: facing } }, cars, cars.length, true, !x)
      tone.start()
      const result = await ctx.startRendering()
      return [0, 1].map(n => Math.sqrt(result.getChannelData(n).slice(-4800).reduce((v, a) => v + a * a, 0) / 4800))
    }
    const levels = {}
    for (const source of ['engine', 'fire', 'track']) {
      levels[source] = [(await read(source, 0))[0], (await read(source, 60))[0]]
    }
    levels.left = await read('engine', -6, 4)
    levels.right = await read('engine', -6, 4, 1)
    return levels
  })
  console.log('Rail audio RMS', levels)
  // A fast Pacific used to restart an exhaust clip and a burst of noise
  // up to 39 times per second. Only rail joints should trigger at speed.
  const starts = await page.evaluate(async () => {
    const context = new OfflineAudioContext(1, 24000, 48000)
    const bus = context.createGain()
    bus.connect(context.destination)
    const create = context.createBufferSource.bind(context)
    let count = 0
    context.createBufferSource = () => { count++; return create() }
    const sound = window.runningSound(bus)
    const trip = { speed: 27.68, travel: 0, effort: 1, stage: 'running', door: 0 }
    sound.listen({ origin: { x: -3, y: 1, z: -5 }, direction: { x: 1, z: 0 } },
      [{ position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, scale: { z: 1 } }], 1, true, false)
    for (let frame = 0; frame < 60; frame++) {
      trip.travel = trip.speed * frame / 60
      sound.update('pacific', trip, 1, false)
    }
    const buffer = await context.startRendering()
    sound.close()
    const tail = buffer.getChannelData(0).slice(-4800)
    return { count, peak: Math.max(...tail.map(Math.abs)) }
  })
  assert.ok(starts.count < 20 && starts.peak > .01 && starts.peak < 1, 'Continuous full-speed exhaust')
  assert.ok(levels.engine[0] > 10 * levels.engine[1])
  assert.ok(levels.fire[0] > 20 * levels.fire[1])
  assert.ok(levels.track[1] > levels.track[0])
  assert.ok(levels.left[0] > 3 * levels.left[1] && levels.right[1] > 3 * levels.right[0])
  const cab = await view('Central cab', 'valley', 0, 0)
  assert.ok(cab.calls < 95 && cab.triangles < 80000)
  assert.equal(await page.evaluate(() => window.inset), undefined, 'Closed cab drew an inset')
  async function doors(stage, amount, seconds = 0) {
    await page.evaluate(args => window.doorState(...args), [stage, amount, seconds])
    await frames()
    return page.evaluate(() => [window.monitorVisible(), window.inset?.frames])
  }
  assert.deepEqual(await doors('opening', 0), [true, 1])
  const inset = await page.evaluate(() => window.inset)
  console.log('Cab monitor', inset)
  assert.ok(inset.calls > 0 && inset.calls < 65 && inset.triangles > 5000 && inset.triangles < 75000)
  await frames(4)
  assert.equal(await page.evaluate(() => window.inset.frames), inset.frames, 'Frozen monitor redrew')
  await view('Outside cab', 'valley', 0, 0, 3)
  assert.equal(await page.evaluate(() => window.inset.frames), inset.frames, 'Monitor ran outside cab')
  await view('Cab again', 'valley', 0, 0)
  assert.equal(await page.evaluate(() => window.inset.frames), inset.frames)
  assert.deepEqual(await doors('boarding', 1), [true, 2])
  assert.deepEqual(await doors('closing', 0.5), [true, 3])
  assert.deepEqual(await doors('ready', 0), [true, 4])
  assert.deepEqual(await doors('running', 0, 0.7), [true, 4])
  assert.deepEqual(await doors('running', 0, 0.4), [false, 4])
  assert.deepEqual(await doors('running', 0, 10), [false, 4])
  assert.deepEqual(await doors('running', 0.45), [true, 5])
  assert.deepEqual(await doors('running', 0), [true, 6])
  assert.deepEqual(await doors('reopening', 0, 0.2), [true, 7])
  assert.deepEqual(await doors('boarded', 1, 2), [true, 8])
  await view('Closed cab', 'valley', 0, 0)
  assert.deepEqual(await doors('ready', 0, 1.2), [false, 9])
  const writes = await page.evaluate(async () => {
    let count = 0
    const observer = new MutationObserver(records => { count += records.length })
    for (const node of document.querySelectorAll('#rail-aim, #rail-hud aside'))
      observer.observe(node, { attributeFilter: ['hidden'] })
    for (let i = 0; i < 6; i++) await new Promise(resolve => requestAnimationFrame(resolve))
    observer.disconnect()
    return count
  })
  assert.equal(writes, 0, 'Idle HUD repeatedly changed visibility')
  for (const [label, at, camera, yaw, pitch] of [
    ['shops', 522, 2, 0, 0], ['queue', 545, 3, 3.11, -0.1], ['friends', 550, 0, 0.08, -0.18],
    ['chefs', 575, 0, 0.27, -0.2],
  ]) {
    const sample = d => view(label, 'valley', 0, d, camera, yaw, pitch)
    const a = await sample(at - 0.001), b = await sample(at + 0.001)
    assert.ok(Math.abs(a.triangles - b.triangles) < 2500 && Math.abs(a.calls - b.calls) < 4, label)
    if (label === 'chefs') assert.ok(b.triangles < 190000)
  }
  const left = await view('Tunnel', 'underground', 0, 125, 3, -1.013)
  const right = await view('Tunnel turn', 'underground', 0, 125, 3, -1.026)
  assert.ok(Math.abs(left.calls - right.calls) < 5)
  await compare('Metro', { x: 300, y: 180, width: 500, height: 170 },
    ['metro', 0, 359.999, 0, 0, -0.22], ['metro', 1, 0, 0, 0, -0.22], 500)
  await compare('Starfish Bay', { x: 260, y: 160, width: 300, height: 220 },
    ['valley', 3, 599.999, [0, 1, 55, -1.05, .66]], ['valley', 4, 0, [0, 1, 55, -1.05, .66]], 550)
  const chase = await view('Sky Gardens Chase', 'skyrail', 1, 399.99, 2)
  assert.ok(chase.calls < 190 && chase.triangles < 240000)
  await compare('Sky Gardens', { x: 313, y: 180, width: 482, height: 180 },
    ['skyrail', 1, 399.999, 0, 0.11, -0.27], ['skyrail', 2, 0, 0, 0.11, -0.27], 450)
  await compare('Crystal Lake', { x: 904, y: 178, width: 92, height: 100 },
    ['skyrail', 2, 399.999, 3, 0.04, -0.18], ['skyrail', 3, 0, 3, 0.04, -0.18], 75)
  for (const [label, route, distance, camera] of [
    ['Pacific', 'distance', 516, 3], ['Firebox', 'distance', 550, [-2.08, 1.18, 0.94, 0.2, 0.16]],
    ['Cab crew', 'distance', 442, [-1.97, 1.36, 2.02, 0.49, 0.32]],
    ['Valve gear', 'distance', 567, [-6.17, 0.57, 3.73, -1.78, 0.06]],
    ['Tender', 'distance', 716, [1.79, 1.57, 5.49, -0.77, 0.46]],
    ['Teak', 'distance', 893, [13, 1.13, 13, -2.62, 0.052]],
    ['Smokebox', 'distance', 566, [-8.9, 1.34, 5.86, -2.63, 0.11]],
    ['Tender coupling', 'distance', 184, [4.55, 0.162, 0.87, -1.64, -0.18]],
    ['Coach coupling', 'distance', 271, [13.575, 0.162, 0.87, -1.64, -0.18]],
    ['Drawbar', 'distance', 188, [-0.32, 0.163, 2.62, -1.85, 0.012]],
    ['Chase', 'distance', 516, 2], ['Inside', 'distance', 516, 8], ['Aerial', 'distance', 516, 4],
    ['Platform', 'distance', 0, 6], ['Look ahead', 'distance', 658, 1], ['Steam cab', 'distance', 658, 0],
    ['Viaduct', 'distance', 835, [18, 1.03, 65, 1.14, 0.84]], ['Coastal', 'seaside', 320, 3],
    ['City street', 'metro', 125, [4, 2, 11, 1.04, .1]],
    ['Subway', 'newyork', 198, 0], ['Midtown', 'newyork', 445, 3],
  ]) {
    const stats = await view(label, route, 0, distance, camera)
    if (label === 'Pacific') {
      // The moving scenery, shadows and all six vehicles share the frame.
      // Catch accidental per-tree draws or a second full-scene reflection.
      assert.ok(stats.calls < 610 && stats.triangles < 485000)
      assert.ok(await page.evaluate(() => window.roll()) > 1)
    }
    if (label === 'Chase') assert.ok((await page.evaluate(() => window.relativeEye(5)))[2] > 5)
    if (label === 'Inside') {
      const [x, y, z] = await page.evaluate(() => window.relativeEye(1))
      assert.ok(Math.abs(x) < .01 && y > 1.5 && y < 2 && z < -1 && z > -3)
    }
    if (label === 'Coastal') assert.ok(stats.calls < 155 && stats.triangles < 195000)
    if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, label + '.jpg') })
  }
  await page.evaluate(() => window.selectEngine('swift'))
  const skimmer = await view('Blue Skimmer', 'distance', 0, 516, 3)
  assert.ok(skimmer.calls < 610 && skimmer.triangles < 485000)
  assert.deepEqual(await page.evaluate(() => window.boilers()), ['Blue Skimmer'])
  assert.deepEqual(await page.evaluate(() => window.enginePaint()), Array(8).fill('2352a1'))
  await view('Skimmer nose', 'distance', 0, 566, [-6.5, 1.25, 9, -2.43, .16])
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Skimmer.jpg') })
  await page.evaluate(() => window.selectEngine('king'))
  const king = await view('King Sprunki', 'distance', 0, 516, 3)
  assert.ok(king.calls < 610 && king.triangles < 485000)
  assert.deepEqual(await page.evaluate(() => window.boilers()), ['King Sprunki'])
  assert.deepEqual(await page.evaluate(() => window.enginePaint()), Array(8).fill('682b86'))
  await page.evaluate(() => window.selectEngine('pacific'))
  await view('Return to Flying Sprunkiman', 'distance', 0, 516, 3)
  assert.deepEqual(await page.evaluate(() => window.boilers()), ['Flying Sprunkiman'])
  assert.deepEqual(await page.evaluate(() => window.enginePaint()), Array(8).fill('257044'))
  for (const [name, leg, distance, camera] of [
    ['Shingle', 0, 210, [2, 2, 32, -1.1, .41]],
    ['Coast road', 0, 745, [6, 1, 80, -.92, .56]],
    ['Estuary', 0, 992, [5, 1, 54, .95, .49]],
    ['Headland', 1, 312, [4, 4, 95, 1.22, .7]],
    ['Rock cutting', 1, 285, [4, 1, 31, -1.23, .14]],
    ['Sea stacks', 1, 397, [5, 3, 96, .98, .19]],
    ['Cove', 1, 511, [4, 2, 40, -.9, .35]],
    ['Pier', 3, 1150, [3, 2, 74, -.98, .56]],
  ]) {
    await view(name, 'seaside', leg, distance, camera)
    if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, name + '.jpg') })
  }
  await compare('Sunset Pier', { x: 470, y: 147, width: 380, height: 126 },
    ['seaside', 3, 1199.999, [4, 1, 72, -.97, .5]], ['seaside', 4, 0, [4, 1, 72, -.97, .5]], 500)
  for (const route of ['seaside', 'valley', 'metro', 'skyrail', 'underground', 'distance', 'newyork']) {
    await view(route + ' platform', route, 0, 0, 6)
    await page.evaluate(() => window.passage(4.7, -.62, .06, 4.4))
    await frames()
    const [platform, coach, high] = await page.evaluate(() => window.surfaceMaps())
    assert.ok(platform && high && (route === 'distance' || coach), route + ' surface maps')
    assert.deepEqual(await page.evaluate(() => window.air()), [true, false, false], route + ' platform lighting')
    if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, route + '.jpg') })
  }
  for (const route of ['seaside', 'metro', 'underground', 'newyork', 'skyrail', 'valley']) {
    await view(route + ' windows', route, 0, 116)
    await page.evaluate(() => window.passage(11.8, -.17, .11))
    await frames()
    const sunlit = route !== 'underground' && route !== 'newyork'
    assert.deepEqual(await page.evaluate(() => window.air()), [false, sunlit, true], route + ' window lighting')
    if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, route + '-windows.jpg') })
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await frames()
  assert.deepEqual(await page.evaluate(() => window.air()), [false, true, false])
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await view('Metro underpass', 'metro', 0, 160)
  assert.deepEqual(await page.evaluate(() => window.air()), [false, false, true])
  let lakeHigh
  async function waterfront(quality) {
    for (const [name, leg, distance, camera] of [
      ['Skyline', 0, 233, [3, 2, 14, -.85, .17]],
      ['Lake', 2, 172, [4, 1, 24, 1.2, .13]],
      ['Marina', 3, 70, [3, -8, 24, -.87, -.52]],
    ]) {
      const label = name + ' ' + quality
      const stats = await view(label, 'skyrail', leg, distance, camera)
      if (name === 'Marina') {
        await page.evaluate(() => window.lowerSkyline())
        await frames()
        assert.ok((await page.evaluate(() => window.explorePose()))[2] < -15)
      }
      if (name === 'Lake') {
        assert.ok(stats.calls < 135 && stats.triangles < 110000)
        if (quality === 'High') lakeHigh = stats.triangles
        else assert.ok(stats.triangles < lakeHigh * .92, 'Low must reduce the water grid')
        // Keep the camera and train still. This patch below the deck must
        // change with the waves, even when the smallest ripples are disabled.
        const clip = { x: 385, y: 478, width: 148, height: 66 }
        const before = await page.screenshot({ clip })
        await page.evaluate(() => window.advanceFrames(16))
        const change = await changedPixels(before, await page.screenshot({ clip }))
        console.log(quality, 'wave pixels', change)
        assert.ok(change > 500, 'Lake should move at ' + quality)
      }
      if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, label + '.jpg') })
    }
  }
  for (const [name, line, leg, distance] of [['Harbour', 'metro', 2, 180], ['Bay', 'valley', 3, 463]]) {
    await view(name, line, leg, distance, [3, 1, 24, 1.28, .17])
    if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, name + '.jpg') })
  }
  await waterfront('High')
  for (const [route, leg, d] of [
    ['valley', 0, 245], ['skyrail', 2, 97], ['metro', 2, 108], ['seaside', 0, 310],
    ['distance', 0, 707], ['underground', 0, 83], ['newyork', 0, 112],
  ]) {
    const label = 'Horizon ' + route
    await view(label, route, leg, d, [5, 2, 34, .43, .04])
    if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, label + '.jpg') })
  }
  // Switch in the same loaded scene. The VR preference must not change
  // this camera. Compare submitted work, not simulated GPU frame times.
  const graphics = async key => {
    await tap('rail-settings')
    await tap('tool-graphics')
    await tap('tool-' + key)
    await page.waitForSelector('#tool-' + key + '[aria-pressed=true]')
    await tap('tool-back')
    await tap('tool-back')
    await frames()
  }
  const pose = ['distance', 0, 516, 3]
  const full = await view('Screen High', ...pose)
  assert.ok(await page.evaluate(() => window.fogStart > 600), 'Nearby fields stay clear on High')
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Pacific High.jpg') })
  await graphics('vrHigh')
  assert.equal(await page.evaluate(() => window.fogRange), 780)
  await graphics('screenLow')
  assert.equal(await page.evaluate(() => window.fogRange), 380)
  const light = await view('Screen Low', ...pose)
  assert.ok(light.calls < full.calls * 0.9, 'Distant bogies should share a draw per coach')
  assert.ok(light.triangles < full.triangles * 0.85, 'Low should reduce geometry at the same camera')
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Pacific Low.jpg') })
  await waterfront('Low')
  await view('Coast Low', 'seaside', 0, 320, 3)
  await view('Valley Low', 'valley', 0, 125, 3)
  assert.equal(await page.evaluate(() => window.fogRange), 220)
  await view('Central Low', 'valley', 0, 0)
  assert.deepEqual(await page.evaluate(() => window.surfaceMaps()), [true, true, false])
  assert.deepEqual(await page.evaluate(() => window.air()), [false, false, false])
  await page.setViewportSize({ width: 390, height: 844 })
  await tap('rail-settings')
  await tap('tool-graphics')
  assert.equal(await page.getAttribute('#tool-vrHigh', 'aria-pressed'), 'true')
  await tap('tool-screenHigh')
  await tap('tool-vrLow')
  await frames()
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Rail graphics.jpg') })
  await tap('tool-back')
  await tap('tool-back')
  await page.setViewportSize({ width: 1152, height: 648 })
  const restored = await view('Screen restored', ...pose)
  assert.equal(await page.evaluate(() => window.fogRange), 780)
  assert.equal(restored.calls, full.calls)
  assert.ok(Math.abs(restored.triangles - full.triangles) < 500)
  await view('Coach interior', 'distance', 0, 172)
  for (const [name, z, angle = Math.PI, tilt = 0.13] of [
    ['Cab walk', 0, 0], ['Coal chute', -0.36, -2.91, 0.49], ['Passage', 1.66], ['Tank end', 3.68],
    ['Through tender', 4.49], ['Saloon', 5.64], ['Lamp', 6.65, 2.4, 0.31],
    ['Table', 9.46, 2.72, 0.19], ['Gangway', 12.16], ['Mid crossing', 13.57], ['Return', 15.67, 0],
  ]) {
    await page.evaluate(args => window.passage(...args), [z,angle,tilt])
    await frames()
    assert.ok(await page.evaluate(() => window.renderStats.render.triangles > 5000), name)
    if (process.env.RAIL_SCREENSHOTS) await page.screenshot({path:join(process.env.RAIL_SCREENSHOTS,name+'.jpg')})
  }
  await page.evaluate(() => window.selectEngine('swift'))
  await view('Board the engine', 'distance', 0, 0)
  await page.evaluate(() => window.doorState('boarding', 1))
  await frames()
  assert.equal(await page.evaluate(() => window.monitorVisible()), false)
  assert.equal(await page.locator('#tool-coal').count(), 0)
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Scuttle.jpg') })
  const shovelState = () => page.evaluate(() => window.shovelState())
  // An empty firebox tap must never scoop coal.
  await page.touchscreen.tap(590, 406)
  assert.deepEqual(await shovelState(), [false, 0, 0, 0])
  await page.touchscreen.tap(520, 528)
  await page.evaluate(() => window.advanceFrames(16))
  assert.deepEqual(await shovelState(), [true, 0, 0, 0])
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Shovel.jpg') })
  // Throw by tapping the firehole itself, with the camera at the driving position.
  await page.touchscreen.tap(590, 406)
  await page.evaluate(() => window.advanceFrames(9))
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Firing.jpg') })
  await page.evaluate(() => window.advanceFrames(34))
  assert.deepEqual(await shovelState(), [false, 1, 0, 0])
  await page.evaluate(() => window.selectEngine('pacific'))
  await frames()
  // Pull the wooden grip and drop short. Keep the coal and the camera still.
  async function dragShovel(x, y, endX, endY) {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(endX, endY, { steps: 6 })
    await page.evaluate(() => window.advanceFrames(15))
    await page.mouse.up()
    await page.evaluate(() => window.advanceFrames(9))
  }
  await dragShovel(366, 462, 740, 470)
  assert.deepEqual(await shovelState(), [true, 1, 0, 0])
  // Grab the raised blade, drag it to the fire and check one throw.
  await dragShovel(723, 447, 590, 406)
  assert.deepEqual(await shovelState(), [false, 2, 0, 0])
  await page.evaluate(() => window.advanceFrames(26))
  // A single gesture can scoop and fire again.
  await dragShovel(520, 528, 590, 406)
  assert.deepEqual(await shovelState(), [false, 3, 0, 0])
  await page.evaluate(() => window.advanceFrames(26))
  await page.setViewportSize({ width: 390, height: 844 })
  await frames()
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Phone shovel.jpg') })
  await page.touchscreen.tap(48, 518)
  await page.evaluate(() => window.advanceFrames(16))
  assert.deepEqual(await shovelState(), [true, 3, 0, 0])
  await page.touchscreen.tap(205, 479)
  await page.evaluate(() => window.advanceFrames(34))
  assert.deepEqual(await shovelState(), [false, 4, 0, 0])
  await page.setViewportSize({ width: 1152, height: 648 })
  await frames()
  assert.equal(await page.locator('#tool-coal').count(), 0)
  await page.evaluate(() => window.footplate())
  await frames()
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({path:join(process.env.RAIL_SCREENSHOTS,'Switch.jpg')})
  // Work the same firebox on foot without taking the driver's seat.
  await page.touchscreen.tap(415, 380)
  await page.evaluate(() => window.advanceFrames(15))
  assert.deepEqual(await shovelState(), [true, 4, 0, .17])
  await page.touchscreen.tap(529, 347)
  await page.evaluate(() => window.advanceFrames(40))
  assert.deepEqual(await shovelState(), [false, 5, 0, .17])
  assert.equal(await page.getAttribute('#rail-hud', 'data-mode'), 'walk')
  const pressSwitch = async auto => {
    const [x, y] = await page.evaluate(flag => window.switchPoint(flag), auto)
    await page.touchscreen.tap(x, y)
    await frames()
  }
  const pilot = () => page.getAttribute('#rail-hud', 'data-pilot')
  await pressSwitch(true)
  assert.equal(await pilot(), 'true')
  await page.evaluate(() => window.advanceFrames(10))
  await pressSwitch(false)
  assert.equal(await pilot(), 'false')
  assert.equal(await page.getAttribute('#rail-hud', 'data-mode'), 'drive')
  await pressSwitch(true)
  assert.equal(await pilot(), 'true')
  await pressSwitch(false)
  assert.equal(await pilot(), 'false')
  for (const key of ['Space', 'f']) {
    await page.evaluate(() => window.footplate())
    await frames()
    await page.keyboard.press(key)
    await page.waitForSelector('#rail-hud[data-mode=drive]')
    await tap('tool-cameras')
    if (key === 'Space') {
      await page.setViewportSize({ width: 844, height: 390 })
      await frames()
      assert.equal(await page.locator('[id^=tool-angle]').count(), 9)
      if (process.env.RAIL_SCREENSHOTS) await page.screenshot({path:join(process.env.RAIL_SCREENSHOTS,'Cameras.jpg')})
      const last = await page.locator('#tool-back').boundingBox()
      assert.ok(last.y + last.height <= 390, 'Camera menu fits landscape phones')
      await page.setViewportSize({ width: 1152, height: 648 })
    }
    await tap('tool-angle3')
    await page.waitForSelector('#tool-cameras[aria-label*="Orbit"]')
    if (key === 'f') {
      const pose = () => page.evaluate(() => window.explorePose())
      const [before] = await pose()
      const client = await page.context().newCDPSession(page)
      const gesture = (type, gap) => client.send('Input.dispatchTouchEvent', { type,
        touchPoints: gap ? [{ x: 530 - gap, y: 295 }, { x: 530 + gap, y: 295 }] : [] })
      await gesture('touchStart', 60)
      await gesture('touchMove', 105)
      await gesture('touchMove', 125)
      await gesture('touchEnd')
      await client.detach()
      await frames()
      assert.equal(await page.isVisible('#move-stick'), false)
      const [radius] = await pose()
      assert.ok(radius < before, 'Pinching zooms without leaving Orbit')
      await page.mouse.move(550, 330)
      await page.mouse.wheel(0, -220)
      await frames()
      assert.ok((await pose())[0] < radius)
      await tap('tool-cameras')
      await tap('tool-angle4')
      await frames()
      const [height] = await pose()
      await page.mouse.wheel(0, -220)
      await frames()
      assert.ok((await pose())[0] < height, 'Aerial has its own zoom')
      const aerialHeight = (await page.evaluate(() => window.relativeEye()))[1]
      await page.mouse.move(535, 100)
      await page.mouse.down()
      await page.mouse.move(535, 525, { steps: 8 })
      await page.mouse.up()
      await frames()
      assert.ok((await page.evaluate(() => window.relativeEye()))[1] < aerialHeight * .8, 'Drag Aerial down from overhead')
      await page.touchscreen.tap(550, 330)
      await page.waitForSelector('#tool-cameras[aria-label*="Aerial"]')
      await tap('tool-cameras')
      await tap('tool-angle2')
      await frames()
      const [rear] = await pose()
      await page.mouse.wheel(0, -220)
      await frames()
      assert.ok((await pose())[0] < rear, 'Chase zooms from the rear coach')
      await page.mouse.move(500, 330)
      await page.mouse.down()
      await page.mouse.move(665, 245, { steps: 5 })
      await page.mouse.up()
      assert.ok(Math.abs((await pose())[4]) > .15, 'Chase turns on drag')
      await tap('tool-cameras')
      await tap('tool-angle7')
      await page.waitForSelector('#move-stick[data-axis=xz]')
      if (process.env.RAIL_SCREENSHOTS) await page.screenshot({path:join(process.env.RAIL_SCREENSHOTS,'Fly.jpg')})
      const start = await pose()
      const stick = await page.locator('#move-stick').boundingBox()
      await page.mouse.move(stick.x + stick.width / 2, stick.y + stick.height * .15)
      await page.mouse.down()
      await page.evaluate(() => window.advanceFrames(6))
      await page.mouse.up()
      const moved = await pose()
      assert.ok(moved[1] > start[1] && moved[3] > start[3] && moved[2] < start[2])
      assert.equal(moved[6], start[6], 'Flying leaves the throttle alone')
      await page.keyboard.down('s')
      await page.evaluate(() => window.advanceFrames(5))
      await page.keyboard.up('s')
      assert.ok((await pose())[2] > moved[2])
      const point = await pose()
      await page.mouse.move(530, 310)
      await page.mouse.down()
      await page.mouse.move(655, 352, { steps: 5 })
      await page.mouse.up()
      const turned = await pose()
      assert.deepEqual(turned.slice(1, 4), point.slice(1, 4), 'Free look keeps the same relative position')
      assert.notEqual(turned[4], point[4])
      await tap('rail-fold')
      await frames()
      assert.equal(await page.isVisible('#move-stick'), false)
      assert.equal(await page.isVisible('#rail-tablet'), false)
      await tap('rail-fold')
      await page.waitForSelector('#move-stick')
      await tap('tool-cameras')
      await tap('tool-angle0')
      const throws = (await shovelState())[1]
      await page.evaluate(() => window.roll())
      assert.ok((await shovelState())[1] > throws, 'The fireman shovels while the player drives')
      if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Crew.jpg') })
      await tap('tool-cameras')
      await tap('tool-angle7')
      await frames()
      const relative = await page.evaluate(() => window.relativeEye())
      assert.ok(await page.evaluate(() => window.roll()) > 1)
      const travelled = await page.evaluate(() => window.relativeEye())
      assert.ok(travelled.every((v, i) => Math.abs(v - relative[i]) < 0.001), 'Fly travels with the engine')
    }
  }
  await view('Pass a station', 'distance', 0, 2999)
  await page.evaluate(() => window.passStop())
  await frames()
  const [stage, speed, leg, money, visible] = await page.evaluate(() => window.motion())
  assert.deepEqual([stage, leg, money, visible], ['running', 1, 0, true])
  assert.ok(speed > 19)
  if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Miss.jpg') })
  await view('Dining service', 'distance', 1, 825)
  await page.evaluate(() => window.advanceFrames(85))
  const lunch = () => page.evaluate(() => window.diningHands.slice(0, 4).map(hand => {
    for (let node = hand; node; node = node.parent) if (!node.visible) return -1
    return hand.position.z
  }))
  for (const style of ['pacific', 'express']) {
    await page.evaluate(id => {
      window.diningWalk(3, 1.42, id)
    }, style)
    await frames()
    const diners = await lunch()
    assert.equal(diners.filter(z => z > 0).length, 4, 'Coach 04 has four diners on ' + style)
    if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, 'Lunch-' + style + '.jpg') })
    // Sample a full dining cycle. A single pair of frames can land
    // in two rests or at the same height on the way up and down.
    const samples = []
    for (let t = 0; t < 6; t += 0.5) {
      await page.evaluate(n => window.mealTime(n), t)
      await frames(2)
      samples.push(await lunch())
    }
    for (let i = 0; i < diners.length; i++) {
      const reach = samples.map(frame => frame[i])
      assert.ok(Math.max(...reach) - Math.min(...reach) > 0.22, 'Diner ' + i + ' eats or drinks on ' + style)
    }
  }
  const beforeLunch = await page.evaluate(() => window.caseState()[1])
  for (const [coach, text] of ['Pick up basket', 'Serve tea', 'Serve sandwich', 'Serve juice', 'Serve cake'].entries()) {
    await page.evaluate(i => window.diningWalk(3 + Math.ceil(i / 2), i ? 0.38 : 0), coach)
    await frames()
    assert.equal(await page.getAttribute('#tool-buffet', 'aria-label'), text)
    assert.equal(await page.textContent('#tool-buffet'), '')
    assert.equal(await page.locator('#tool-buffet svg').count(), 1)
    if (process.env.RAIL_SCREENSHOTS) await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, text + '.jpg') })
    if (!coach) await page.keyboard.press('f')
    else if (coach === 1) await page.keyboard.press('Space')
    else if (coach === 2) await page.touchscreen.tap(709, 232)
    else await tap('tool-buffet')
    await frames()
    assert.equal(await page.evaluate(() => window.caseState()[1]), beforeLunch + 5 * coach)
    if (coach) assert.ok(await page.evaluate(i => window.diningHands[i + 3].visible, coach), 'Diner received ' + text)
  }
  assert.match(await page.textContent('#rail-tips'), /4\/4/)
  const rackStyles = ['pacific', 'swift', 'express', 'local', 'rivet', 'coast', 'electric', 'metro', 'gotham', 'tube', 'heritage']
  for (const [leg, style] of rackStyles.entries()) {
    await page.evaluate(([id, leg]) => {
      window.seek('distance', leg, 0)
      window.doorState('waiting', 0)
      window.diningWalk(1, 0, id)
    }, [style, leg])
    await frames()
    assert.deepEqual(errors, [], style)
    const [riders, cases] = await page.evaluate(() => window.bagCounts())
    const porters = await page.evaluate(() => window.porters())
    assert.ok(porters.length > 0 && porters.length < riders, style + ' needs a mix of passengers with and without bags')
    if (tenderEngine(style)) assert.equal(cases, 20, 'Four cases in each teak coach and none in the locomotive')
    // Aim at each real case, then at the corresponding empty rack.
    const state = () => page.evaluate(() => window.caseState())
    for (const job of porters) {
      const [, balance] = await state()
      await page.evaluate(j => window.helpPassenger(j, false), job)
      await frames()
      assert.deepEqual(await state(), ['held', balance], style + ' pickup ' + job)
      await page.evaluate(j => {
        window.doorState('boarding', 1)
        window.helpPassenger(j, true)
      }, job)
      await frames()
      assert.deepEqual(await state(), ['rack', balance + 5], style + ' delivery ' + job)
    }
  }
  await view('Fleet interiors', 'valley', 0, 116)
  const layouts = new Set()
  for (const [style] of fleet) {
    let original
    for (const stars of [0, 1, 5]) {
      await page.evaluate(args => window.insideTrain(...args), [style, stars])
      await frames()
      if (!tenderEngine(style)) {
        const layout = await page.evaluate(() => window.seating())
        assert.ok(layout && layout.length > 200, style + ' lounge must have seats')
        if (!stars) {
          original = layout
          layouts.add(layout)
        } else assert.ok(layout === original, style + ' lost its seating on upgrade')
      }
      if (process.env.RAIL_SCREENSHOTS && stars !== 1) {
        const label = (stars ? 'Luxury ' : 'Seats ') + style
        await page.screenshot({ path: join(process.env.RAIL_SCREENSHOTS, label + '.jpg') })
      }
    }
  }
  assert.equal(layouts.size, fleet.filter(([id]) => !tenderEngine(id)).length, 'Each regular train has its own lounge geometry')
  await page.evaluate(() => { window.insideTrain('express', undefined) })
  await view('Climbing to the headland', 'seaside', 1, 165, 2)
  const ascent = await page.evaluate(() => window.coastalPose())
  assert.ok(ascent.slope > .02 && ascent.heights[0] > ascent.heights[1] && ascent.heights[1] > ascent.heights[2])
  await view('Returning downhill', 'seaside', 6, 1035, 2)
  const descent = await page.evaluate(() => window.coastalPose())
  assert.ok(descent.slope < -.02 && descent.heights[0] < descent.heights[1])
  assert.equal(ascent.heights[0], descent.heights[0])
  await view('Lighthouse exit', 'seaside', 10, 0)
  await page.evaluate(() => window.passage(18.1, Math.PI / 2, .06, 5.85))
  await page.keyboard.down('w')
  await page.evaluate(() => window.advanceFrames(12))
  await page.keyboard.up('w')
  assert.ok((await page.evaluate(() => window.coastalPose())).x > 6.5, 'Walk out through the platform fence')
  await page.keyboard.down('s')
  await page.evaluate(() => window.advanceFrames(12))
  await page.keyboard.up('s')
  assert.ok((await page.evaluate(() => window.coastalPose())).x < 6.12, 'Return to the train')
  await view('Central return', 'valley', 8, 0)

  async function leave() {
    await tap('games')
    await frames(6)
    return page.evaluate(() => ({ ...window.renderStats.memory }))
  }
  const initial = await leave()
  await enter()
  await page.waitForFunction(() => window.prepared)
  // Carry a passenger's case from the platform, then try taking the
  // same bag down again. Returning one's own throw must never pay.
  await frames()
  const luggage = () => page.evaluate(() => window.caseState())
  const [, startMoney] = await luggage()
  const tapCase = async () => {
    await page.touchscreen.tap(...await page.evaluate(() => window.firstCase()))
    await frames()
  }
  await tapCase()
  assert.deepEqual(await luggage(), ['held', startMoney])
  await page.evaluate(() => {
    window.doorState('boarding', 1)
    window.passage(.18, -2.53, -.28)
  })
  await frames()
  await page.touchscreen.tap(576, 324)
  await frames()
  assert.deepEqual(await luggage(), ['rack', startMoney + 5])
  await tapCase()
  assert.deepEqual(await luggage(), ['held', startMoney + 5])
  await page.touchscreen.tap(576, 324)
  await frames()
  assert.deepEqual(await luggage(), ['rack', startMoney + 5])
  await page.evaluate(() => window.doorState('boarded', 1))
  await frames()
  await tapCase()
  await page.evaluate(() => window.passage(0, Math.PI, .08))
  await frames()
  await page.touchscreen.tap(576, 324)
  await page.evaluate(() => window.advanceFrames(25))
  assert.equal((await luggage())[0], 'floor')
  await page.evaluate(() => window.advanceFrames(58))
  assert.ok(['fetch', 'stow'].includes((await luggage())[0]))
  await page.evaluate(() => window.advanceFrames(175))
  assert.deepEqual(await luggage(), ['rack', startMoney + 5])
  // The unoccupied rear row used to have no target. Board at the
  // same spot as a passenger and as a driver late on the approach.
  await page.evaluate(() => {
    window.seek('valley', 0, 590)
    window.doorState('running', 0)
    window.passage(2.94, -Math.PI / 2, .82)
  })
  await frames()
  await page.touchscreen.tap(576, 324)
  await page.waitForSelector('#rail-hud[data-mode=seat]')
  assert.equal(await page.locator('#tool-dock').count(), 0)
  await tap('tool-cameras')
  assert.equal(await page.locator('#tool-angle1').count(), 0)
  await tap('tool-angle8')
  await page.waitForSelector('#tool-cameras[aria-label*="Inside"]')
  await frames()
  assert.ok((await page.evaluate(() => window.relativeEye()))[2] < -1, 'Stay inside the seated coach')
  await tap('tool-cameras')
  await tap('tool-angle5')
  await page.touchscreen.tap(575, 320)
  await page.waitForSelector('#tool-cameras[aria-label*="Cinematic"]')
  await page.evaluate(() => {
    window.seek('valley', 0, 590)
    window.doorState('running', 0)
  })
  await page.waitForSelector('#tool-dock')
  await view('Cinematic', 'distance', 0, 520, 5)
  const film = async (phase, speed) => {
    await page.evaluate(([phase, speed]) => {
      window.film(phase, speed)
      window.stepTime = .02
    }, [phase, speed])
    await frames()
    return page.evaluate(() => window.filmPose())
  }
  const slow = await film(0, 1), fast = await film(0, 27)
  assert.ok(fast[0] > slow[0] * 1.4 && fast[1] < slow[1], 'Faster passes are wider and last longer')
  for (const boundary of [1, 2, 3, 4]) {
    const before = await film(boundary - .003, 27), after = await film(boundary + .003, 27)
    assert.ok(Math.hypot(...before.slice(2).map((v, i) => v - after[i + 2])) < 1, 'Continuous pass at ' + boundary)
  }
  // Use a close Orbit view, including a full-speed pass where the spokes
  // can repeat between frames. A zoom or a stopped train must not add spin.
  for (const [style, count, z] of [['steam', 4, -5.35], ['wood', 3, -5], ['king', 9, -4.2225], ['swift', 10, -5.22], ['pacific', 10, -5.22]]) {
    await page.evaluate(id => window.selectEngine(id), style)
    await view(style + ' wheels', 'distance', 0, 510, [z, .38, 3.2, -Math.PI / 2, .04])
    await page.evaluate(() => window.doorState('running', 0))
    await frames()
    const before = await page.evaluate(() => window.wheels())
    assert.equal(before.angles.length, count)
    const clip = { x: 365, y: 165, width: 420, height: 370 }
    const image = await page.screenshot({ clip })
    await page.evaluate(() => window.advanceFrames(6))
    await frames()
    const after = await page.evaluate(() => window.wheels())
    assert.ok(after.angles.every((a, i) => Math.abs(a - before.angles[i]) > .35), style + ' rolling axles')
    assert.ok(await changedPixels(image, await page.screenshot({ clip })) > 500, style + ' moving wheel detail')
    if (tenderEngine(style)) {
      const angle = (after.travel - before.travel) / ((style === 'king' ? .9905 : 1.016) * .665)
      for (let i = 0; i < 3; i++) assert.ok(Math.abs(after.angles[i] - before.angles[i] - angle) < .0001)
      await film(0, 27.68)
      assert.deepEqual(errors, [])
    }
    await page.evaluate(() => window.doorState('arrived', 0))
    await frames()
    const stopped = await page.evaluate(() => window.wheels())
    await page.mouse.move(520, 300)
    await page.mouse.wheel(0, -80)
    await page.evaluate(() => window.advanceFrames(3))
    assert.deepEqual(await page.evaluate(() => window.wheels()), stopped)
  }
  // Visit both water shaders a second time. Their noise textures are held
  // by uniforms, so a missing disposal will otherwise leak across visits.
  await page.evaluate(() => window.seek('seaside', 0, 320, 3))
  await frames()
  await page.evaluate(() => window.seek('distance', 0, 740, 3))
  await frames()
  const final = await leave()
  const stopped = await page.evaluate(() => window.steps)
  await page.waitForTimeout(250)
  assert.equal(await page.evaluate(() => window.steps), stopped, 'Line preparation continued after exit')
  assert.ok(final.geometries <= initial.geometries + 2 && final.textures <= initial.textures,
    'Rail resources grew across visits ' + JSON.stringify({ initial, final }))
  assert.deepEqual(errors, [])
  console.log('Rail rendering passed', { initial, final })
} finally {
  await browser?.close()
  await server?.close()
  await rm(outDir, { recursive: true, force: true })
}
