import { entryRing } from './city-feedback'
import { instruments, trainCar } from './city-trains'
import { engine } from './railway.mjs'
import { trainDriver, fleetButtons } from './city-driver'
import { tile, carBody, routeTiles } from './city-tiles'
import * as T from 'three'
import { cityAttraction } from './city-attractions'
import type { pizza } from './pizza'
import { workplace as jobKind } from './districts.mjs'
import type { bakery } from './bakery'
export { cityMotion } from './city-xr'
export { cityFeedback } from './city-feedback'
export { cityZoom } from './city-zoom'
export { cityButton, paintCityButton } from './city-tools'
import { house } from './city-house'
import { sign, plaqueMaterial, occupancy } from './city-life'
import { guests } from './city-visitors'
import { resources } from '../characters/resources'
import type { cityZoom } from './city-zoom'
import { cottage, attraction, site } from './buildings'
import { prices, districts, attractions } from './districts.mjs'
import { spring, releaseMotion } from '../physics.mjs'
import { town, neighbors, index, col, row, rows, cols } from './town.mjs'
import {
  bake,
  ball,
  board,
  box,
  clamp,
  disk,
  floor,
  pine,
  group,
  skies,
  vec,
  type Game,
  type Parts,
  type Button,
} from './common'
import { shadow } from '../meadow'
import { crowdGestures } from '../characters/actions/gestures'
import { residentNames } from './city-names'

const halfX = (cols - 1) / 2,
  halfZ = (rows - 1) / 2
const feelings: Record<string, string> = {
  talk: '💬',
  angry: '😡',
  happy: '😄',
  jump: '🥳',
  sad: '😢',
}
const menus: Record<string, Button[]> = {
  build: [
    ['auto', 'Click'],
    ['zones', 'Zones'],
    ['luxury', 'Fun'],
    ['travel', 'Transit'],
    ['land', 'Land'],
    ['erase', 'Erase'],
    ['settings', 'Settings'],
  ],
  actions: [
    ['move', 'Move'],
    ['grab', 'Grab'],
    ['use', 'Use'],
    ['ride', 'Ride'],
    ['build', 'Back'],
  ],
  zones: [
    ['home', 'Homes'],
    ['shop', 'Jobs'],
    ['park', 'Park'],
    ['build', 'Back'],
  ],
  travel: [
    ['road', 'Road'],
    ['track', 'Rail'],
    ['station', 'Station'],
    ['car', 'Car'],
    ['train', 'Train'],
    ['railWorks', 'Rail works'],
    ['rideTrain', 'Ride train'],
    ['build', 'Back'],
  ],
  railWorks: [
    ['track', 'Rail'],
    ['bridge', 'Bridge'],
    ['tunnel', 'Tunnel'],
    ['beam', 'Beam'],
    ['travel', 'Transit'],
    ['build', 'Back'],
  ],
  luxury: [
    ['fountain', 'Fountain'],
    ['wheel', 'Big wheel'],
    ['pond', 'Duck pond'],
    ['carousel', 'Carousel'],
    ['observatory', 'Observatory'],
    ['goals', 'Goals'],
    ['build', 'Back'],
  ],
}
const hints: Record<string, string> = {
  auto: 'Drag to pan or grab · Hold a train or building · Tap a car',
  actions: 'Choose a specific action or go back to Click',
  move: 'Drag anywhere to pan the map',
  use: 'Tap a home, workplace or vehicle to go inside',
  zones: 'Choose a zone, then drag across empty land',
  travel: 'Choose a road, railway, station or vehicle',
  luxury: 'Choose an attraction or check your goals',
  settings: 'Show names, building details or dinosaurs',
  home: '2 beds per house',
  shop: '3 jobs per bakery, pizzeria or office',
  goals: 'Tap a goal for a clue or collect its prize',
  ...Object.fromEntries(
    Object.entries(attractions).map(([id, v]) => [
      id,
      'Fun for ' +
        v.seats +
        ' within ' +
        v.radius +
        ' tiles' +
        (id === 'park' ? '' : ' · upgrades homes'),
    ]),
  ),
  road: 'Drag to lay roads',
  railWorks: 'Drag across land or upgrade existing rails for $4 less',
  bridge: 'Drag three or more tiles for a raised span over water',
  tunnel: 'Drag along the line to build a covered tunnel',
  beam: 'Lay a raised guideway for the monorail',
  track: 'Drag to lay rails or flatten a special section for free',
  station: 'Build beside a rail · Neighbours queue and ride to the next stop',
  car: 'Choose an empty road',
  train: 'Choose an empty rail',
  grab: 'Pick E, J or a Sprunki, move and let go',
  erase: 'Drag to clear tiles',
  ride: 'Tap a vehicle or choose a ride',
  rideTrain: 'Tap an engine or carriage to drive that train',
}
const cost: Record<string, number> = prices
const colors: Record<string, string> = {
  home: '#66eff4',
  shop: '#ffc757',
  fountain: '#85f8ff',
  wheel: '#f48adc',
  carousel: '#fc5968',
  pond: '#4acbd4',
  observatory: '#8565e6',
  park: '#5af79f',
  track: '#fff7a5',
  station: '#40f3d0',
  road: '#dde5ec',
  erase: '#ff656e',
}
export function city({ pack, sound, book, band, xr }: Parts, zoom: ReturnType<typeof cityZoom>): Game {
  const saves = book.city()
  const cast = () => pack.custom ? pack.cards.map(c => c.id) : pack.key
  const model = town(saves.load(), cast()),
    scene = new T.Group(),
    world = group(scene),
    land = group(world)
  let station: ReturnType<typeof bakery> | ReturnType<typeof pizza> | undefined,
    bakeryGame: ReturnType<typeof bakery> | undefined,
    pizzaGame: ReturnType<typeof pizza> | undefined,
    baker = 0
  let visit = 0
  async function decorate() {
    const ticket = ++visit
    const cancelled = () => ticket !== visit || !interior.room.visible || !scene.parent?.visible
    try {
      if (inside === 'pizza') {
        const { pizza } = await import('./pizza')
        if (cancelled()) return
        pizzaGame ??= pizza(scene, sound, () => band.say('helloOnly', 1), interior.serve)
        station = pizzaGame
      } else {
        const { bakery } = await import('./bakery')
        if (cancelled()) return
        bakeryGame ??= bakery(
          scene,
          sound,
          () => band.say('helloOnly', 1),
          () => band.crunch(),
          interior.stock,
        )
        station = bakeryGame
      }
      station.start(residentPack(baker), baker, interior.room)
    } catch (error) {
      console.error(error)
      if (!cancelled()) window.alert('Could not open the counter. Tap Help wanted to retry.')
    }
  }
  const interior = house(
    scene,
    sound,
    leaveBuilding,
    () => {
      const reward = model.tidyReward()
      if (reward) save()
      return reward
    },
    decorate,
    {
      slot: book.active,
      crunch: () => band.crunch(),
      sell() {
        const income = model.sellCupcake()
        if (income) save()
        return income
      },
      buy() {
        if (!model.buyCupcake()) return false
        save()
        return true
      },
    },
  )
  function leaveBuilding() {
    visit++
    interior.room.visible = false
    world.visible = true
  }
  // Preserve legacy shop save IDs. The plot determines the workplace on every visit.
  const workplace = (i: number) => {
    const kind = jobKind(i, model.cells[i].type)
    return kind === 'bakery' ? 'shop' : kind
  }
  let inside: 'home' | 'shop' | 'office' | 'pizza' = 'home'
  const buildingNames = { home: 'house', shop: 'bakery', office: 'office', pizza: 'pizzeria' }
  function enter(i: number) {
    inside = model.cells[i].type === 'home' ? 'home' : workplace(i)
    const field = inside === 'home' ? 'home' : 'job'
    const assigned = model.workers
      .slice(0, model.people)
      .flatMap((w, person) => (w[field] === i ? [person] : []))
    if (inside === 'shop' || inside === 'pizza') baker = assigned[0] ?? 0
    const figures = assigned.map((person) => {
      const choice = residentPack(person)
      const figure = choice.figure(person)
      Object.assign(figure.userData, {
        card: choice.cards[person],
        pack: choice.cards[person].pack,
        slot: choice.cards[person].index,
        address: i,
      })
      return figure
    })
    // A guest can help with cleanup even if nobody has moved in yet.
    if (!figures.length) {
      const guest = residentPack(0).figure(0)
      Object.assign(guest.userData, { address: i, pack: cards[0].pack, slot: cards[0].index })
      figures.push(guest)
    }
    interior.start(
      figures,
      model.stats.upgrades.has(i) ? 3 : 2,
      inside,
      (i + Math.floor(i / cols)) % 6,
      pack,
    )
    world.visible = false
  }
  const visitors = guests(
    world,
    (x, z) => model.owned(index(Math.round(x) + halfX, Math.round(z) + halfZ)),
    ({ ride, seat }) => {
      const engine = vehicles.get(ride)!
      return seat ? coaches.get(engine)![seat - 1] : engine
    },
  )
  type Selection = number | (typeof visitors.actors)[number]
  function residentPack(i: number) {
    if (pack.custom || !model.options.mixed) return pack
    return i % 2 === 1 ? legacyDino : legacySprunki
  }
  const legacySprunki = resources('sprunki'), legacyDino = resources('dino')
  let cards = model.workers.map((_, i) => residentPack(i).cards[i])
  const save = () => {
    if (!saves.save(model.save())) info('Save unavailable on this browser')
  }
  // Empty lots share the district mesh. Only active buildings need an
  // object in the scene graph and an individual construction spring.
  const plots = new Map<number, { root: T.Group; settling: ReturnType<typeof spring> }>()
  const vehicles = new Map<(typeof model.units)[number], T.Group>()
  const hardHat = new T.Group()
  disk(hardHat, '#ffc320', 0, 0.507, 0, 0.158, 0.04)
  ball(hardHat, '#ffba1d', 0, 0.531, 0, 0.14, 0.099, 0.14)
  bake(hardHat)
  const residents = model.workers.map((w, i) => {
    const body = residentPack(i).figure(i)
    const root = group(world)
    body.scale.setScalar(0.79)
    root.add(body)
    const shade = shadow(world, 0, 0.018, 0, 0.38, 0.3)
    const hat = hardHat.clone()
    root.add(hat)
    let gesture: ReturnType<typeof crowdGestures> | undefined
    const emotion = group(root, 0, 0.96, 0)
    return { root, body, w, hat, shade, gesture, emotion, mood: '' }
  })
  const names = residentNames(world, residents)
  function residentsName(text: string) {
    if (pack.mixed || pack.key === 'oc-deluxe' || (!pack.custom && model.options.mixed))
      return text.replaceAll('Sprunkis', 'neighbours').replaceAll('Sprunki', 'neighbour')
    return pack.key === 'dino'
      ? text.replaceAll('Sprunkis', 'dinosaurs').replaceAll('Sprunki', 'dinosaur')
      : text
  }
  const marker = group(world)
  for (const s of [-1, 1]) {
    box(marker, '#fffead', s * 0.5, 0.127, 0, 0.045, 0.058, 1)
    box(marker, '#fffead', 0, 0.127, s * 0.5, 1, 0.058, 0.045)
  }
  marker.visible = false
  const districtTile = new T.Group()
  box(districtTile, '#498a69', 0, -0.39, 0, cols, 0.68, rows)
  box(districtTile, '#78bf49', 0, -0.057, 0, cols, 0.09, rows)
  for (let x = -halfX; x <= halfX; x++)
    for (let z = -halfZ; z <= halfZ; z++)
      box(districtTile, (x + z) % 2 ? '#a4e26a' : '#afe572', x, -0.036, z, 0.965, 0.072, 0.965)
  bake(districtTile)
  const islands = districts.map(([x, z]) => {
    const g = districtTile.clone()
    g.position.set(x * cols, 0, z * rows)
    land.add(g)
    return g
  })
  box(land, '#4fccea', 0, -0.68, 0, 114, 0.41, 114)
  // The beach follows the bought land. Opening a district removes the
  // shared shoreline so roads and rails can cross the seam.
  // All nine districts have the same four coastlines. Clone the transforms
  // for independent visibility while sharing one geometry per orientation.
  const coast = [0, 1, 2, 3].map((side) => {
    const length = side % 2 ? rows : cols,
      edge = (side % 2 ? cols : rows) / 2
    const trim = new T.Group()
    box(trim, '#ffdf95', 0, -0.29, edge + 0.23, length + 0.44, 0.32, 0.48)
    box(trim, '#95f3ec', 0, -0.432, edge + 0.63, length + 0.94, 0.064, 0.43)
    for (let i = 0; i < length; i++) {
      const u = i - (length - 1) / 2
      if ((i + side) % 4 === 0) pine(trim, u, -0.14, edge + 0.16, 0.44 + (i % 3) * 0.08)
      else if ((i + side) % 3 === 0) ball(trim, '#49aa75', u, -0.043, edge + 0.12, 0.2, 0.15, 0.17)
      if (i % 3 === 1) box(trim, '#b5f9ef', u, -0.46, edge + 1.12 + (i % 4) * 0.28, 0.49, 0.028, 0.066)
    }
    bake(trim)
    trim.rotation.y = (side * Math.PI) / 2
    return trim
  })
  const shores = districts.map(([x, z]) =>
    coast.map((side) => {
      const edge = side.clone()
      edge.position.set(x * cols, 0, z * rows)
      land.add(edge)
      return edge
    }),
  )
  const hills = group(world)
  skies(hills)
  hills.scale.set(2.1, 1, 2.1)
  const ring = new T.RingGeometry(0.55, 0.609, 32)
  ring.rotateX(-Math.PI / 2)
  const reach = new T.InstancedMesh(
    ring,
    new T.MeshBasicMaterial({ color: '#fff58c' }),
    model.cells.length,
  )
  reach.frustumCulled = false
  reach.count = 0
  world.add(reach)
  const matrix = new T.Matrix4()
  const choices: Record<string, { radius: number }> = attractions
  let lastPreview = -1
  function showCatchment(i: number) {
    if (lastPreview === i) return
    lastPreview = i
    reach.count = 0
    if (i < 0 || !choices[tool] || !model.owned(i) || model.cells[i].type) return
    const limit = choices[tool].radius
    for (const [j, cell] of model.cells.entries()) {
      if (cell.type !== 'home' || Math.hypot(col(i) - col(j), row(i) - row(j)) > limit) continue
      reach.setMatrixAt(
        reach.count++,
        matrix.makeTranslation(col(j) - halfX, 0.146, row(j) - halfZ),
      )
    }
    reach.instanceMatrix.needsUpdate = true
  }
  const pay = new T.InstancedMesh(
    new T.CylinderGeometry(0.137, 0.137, 0.043, 16),
    new T.MeshStandardMaterial({ color: '#ffd43c', emissive: '#ad691c' }),
    model.workers.length,
  )
  pay.frustumCulled = false
  pay.count = 0
  world.add(pay)
  let payout = 0
  const earners = new Set<number>()
  function payday(dt: number) {
    if (model.tax) {
      payout = 1.15
      earners.clear()
      for (const w of model.workers) if (w.job >= 0 && w.home >= 0) earners.add(w.job)
    }
    pay.count = 0
    if (payout <= 0) return
    payout -= dt
    const u = 1 - payout / 1.15
    const size = Math.max(0.02, Math.min(1, payout * 5, u * 8))
    for (const shop of earners) {
      matrix.makeRotationZ(u * Math.PI * 2)
      matrix.scale(center.set(size, size, size))
      matrix.setPosition(col(shop) - halfX, 1.02 + 0.94 * u, row(shop) - halfZ)
      pay.setMatrixAt(pay.count++, matrix)
    }
    pay.instanceMatrix.needsUpdate = true
  }
  const preview = group(world)
  box(preview, '#ffe469', 0, 0.03, 0, cols, 0.07, rows)
  const here = sign('＋ 143')
  here.position.y = 0.6
  here.scale.multiplyScalar(5)
  preview.add(here)
  function refreshLand() {
    islands.forEach((g, i) => (g.visible = i <= model.land))
    shores.forEach((edges, i) =>
      edges.forEach((g, k) => {
        const [x, z] = districts[i]
        g.visible =
          i <= model.land &&
          !districts.some(
            ([a, b], n) =>
              n <= model.land && a === x + [0, 1, 0, -1][k] && b === z + [1, 0, -1, 0][k],
          )
      }),
    )
    zoom.expand(model.land)
  }
  function lightExpansion(on: boolean) {
    const next = districts[model.land + 1]
    preview.visible = !!next && on
    if (preview.visible) preview.position.set(next[0] * cols, 0, next[1] * rows)
  }
  lightExpansion(false)
  refreshLand()
  const signs = new Map<number, T.Sprite>()
  let hover = -1,
    lastStats = model.stats
  function showInfo() {
    for (const [i, s] of signs) {
      s.visible =
        !onboard && (model.options.info === 'On' || (model.options.info === 'Hover' && hover === i))
      if (lastStats !== model.stats || (s.visible && model.cells[i].type === 'station'))
        s.material = plaqueMaterial(occupancy(model, i))
    }
    lastStats = model.stats
  }
  const redrawRoute = routeTiles(world, model.cells)
  const stages = model.cells.map(() => -1)
  const rotors = new Map<number, { object: T.Object3D; axis: 'y' | 'z'; speed: number }>()
  function stage(i: number) {
    const { progress, type } = model.cells[i]
    if (!type || type === 'track' || type === 'road') return -1
    if (progress < 1) return progress < 0.25 ? 0 : progress < 0.68 ? 1 : 2
    return type === 'home' && model.stats.upgrades.has(i) ? 4 : 3
  }
  function redraw(i: number) {
    if (i < 0) return
    const { type } = model.cells[i]
    let plot = plots.get(i)
    signs.delete(i)
    rotors.delete(i)
    const s = (stages[i] = stage(i))
    redrawRoute(i)
    if (s < 0) {
      plot?.root.removeFromParent()
      plots.delete(i)
      return
    }
    if (!plot) {
      plot = { root: group(world, col(i) - halfX, 0, row(i) - halfZ), settling: spring(18, 8) }
      plots.set(i, plot)
    }
    const cell = plot.root
    cell.clear()
    plot.settling.reset()
    cell.scale.y = 1
    if (s < 3) cell.add(site(type, s))
    else {
      if (type === 'home') cell.add(cottage((i + Math.floor(i / cols)) % 6, s === 4))
      else if (type === 'wheel' || type === 'fountain') {
        const a = attraction(type)
        cell.add(a)
        if (type === 'wheel')
          rotors.set(i, { object: a.getObjectByName('wheel')!, axis: 'z', speed: -0.68 })
      } else if (Object.hasOwn(attractions, type) && type !== 'park') {
        const a = cityAttraction(type)
        cell.add(a)
        rotors.set(i, {
          object: a.getObjectByName('spin')!,
          axis: 'y',
          speed: type === 'carousel' ? 1.25 : type === 'pond' ? 0.7 : 0.28,
        })
      } else if (type === 'station') cell.add(tile(type, model.platformSide(i)))
      else cell.add(tile(type === 'shop' ? workplace(i) : type, 0))
      const label = sign(occupancy(model, i))
      label.position.set(0, s === 4 ? 1.64 : type === 'wheel' ? 1.84 : 1.29, 0)
      label.visible = false
      signs.set(i, label)
      cell.add(label)
      shadow(cell, 0.08, 0.012, 0.058, 1.15, 1.07)
    }
  }
  model.cells.forEach((c, i) => {
    if (c.type) redraw(i)
  })
  // Use the heights at the two wheelsets for the body pitch. The camera
  // follows the centre of the line and never inherits pitch or banking.
  function onRails(body: T.Group, { x, z, dx, dz }: ReturnType<typeof model.travel>) {
    const front = model.heightAt(x + 0.26 * dx, z + 0.26 * dz)
    const back = model.heightAt(x - 0.26 * dx, z - 0.26 * dz)
    body.position.set(x - halfX, 0.105 + (front + back) * 0.5, z - halfZ)
    body.rotation.order = 'YXZ'
    body.rotation.x = Math.atan2(back - front, 0.52)
  }
  const coaches = new Map<T.Group, T.Group[]>()
  const rolling = new Map<T.Group, ReturnType<typeof trainCar>[]>()
  const driver = trainDriver(world, band, xr)
  let design = 'steam', frameTime = 0
  function sync(replace?: (typeof model.units)[number]) {
    const heading = replace ? vehicles.get(replace)?.rotation.y : undefined
    for (const [v, m] of vehicles)
      if (!model.units.includes(v) || v === replace) {
        rolling.delete(m)
        world.remove(m, ...(coaches.get(m) ?? []))
        coaches.delete(m)
        vehicles.delete(v)
      }
    for (const v of model.units)
      if (!vehicles.has(v)) {
        const parts = v.kind === 'track' ? [true, false, false].map((lead) => trainCar(v.style, lead)) : []
        const m = parts[0]?.body ?? carBody()
        shadow(m, 0, 0.004, 0.027, 0.9, 1.2)
        vehicles.set(v, m)
        world.add(m)
        if (v.kind === 'track') {
          rolling.set(m, parts)
          const cars = parts.slice(1).map((part) => part.body)
          coaches.set(m, cars)
          world.add(...cars)
        }
        m.rotation.y = heading ?? Math.PI / 2
      }
  }
  sync()
  let page = 'build',
    tool = 'auto',
    drag = -1,
    time = 0,
    notice = 0,
    message = '',
    nextSave = 5
  let onboard: (typeof model.units)[number] | undefined
  let lookAround = 0
  const cab = group(world)
  box(cab, '#ffd036', 0, -0.287, 0.474, 1.13, 0.024, 0.112)
  for (const s of [-1, 1]) {
    box(cab, '#37435e', s * 0.437, 0.11, 0.41, 0.026, 0.74, 0.051)
    box(cab, '#f9ca46', s * 0.16, -0.235, 0.396, 0.17, 0.023, 0.06)
  }
  box(cab, '#33415f', 0, -0.33, 0.301, 1.08, 0.14, 0.385)
  box(cab, '#d53e51', 0, -0.32, 0.487, 1.1, 0.12, 0.21)
  box(cab, '#273a5a', 0, 0.48, 0.38, 1.07, 0.093, 0.29)
  bake(cab)
  const gauge = instruments(cab)
  cab.visible = false
  // A pool of light on the track is cheaper than a shadow-casting spotlight.
  const beam = new T.Mesh(new T.PlaneGeometry(0.84, 1.75), new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 tex;
      void main(){ tex=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 tex;
      void main(){ float d=length((tex-0.5)*2.);
        gl_FragColor=vec4(1.,0.95,0.53,0.56*(1.-smoothstep(0.1,1.,d))); }`,
  }))
  beam.visible = false
  world.add(beam)
  function info(text: string) {
    notice = 2.5
    message = residentsName(text)
  }
  function edit(i: number) {
    if (model.paint(i, tool, design)) {
      showCatchment(-1)
      redraw(i)
      for (const j of neighbors(i)) {
        if (j < 0) continue
        if (model.cells[j].type === 'station') redraw(j)
        else redrawRoute(j)
      }
      sync()
      if (tool !== 'erase') plots.get(i)?.settling.kick(4.2)
      sound(tool === 'erase' ? 180 : 400, 610, 0.087)
      save()
    } else if (model.reason) info(model.reason)
  }
  function ride(v: (typeof model.units)[number]) {
    onboard = v
    driver.reset()
    marker.visible = false
    lookAround = 0
    drag = -1
    cab.visible = true
    sound(240, 510, 0.37)
  }
  let held: Selection | undefined,
    gripHeight = 0,
    samples = releaseMotion()
  const center = vec(),
    lift = new T.Plane(vec(0, 1, 0), -1.18),
    point = vec()
  function vehicleAt(ray: T.Ray, range = 0.47, trainsOnly = false) {
    let which: { unit: (typeof model.units)[number]; seat: number; body: T.Group } | undefined
    for (const [v, body] of vehicles) {
      if (trainsOnly && v.kind !== 'track') continue
      for (const [seat, m] of [body, ...(coaches.get(body) ?? [])].entries()) {
        if (!m.visible) continue
        center.copy(m.position)
        center.y += 0.31
        const d = ray.distanceToPoint(center)
        if (d < range) {
          which = { unit: v, seat, body: m }
          range = d
        }
      }
    }
    return which
  }
  function buildingAt(ray: T.Ray, homesOnly = false) {
    let choice = -1,
      best = 0.49
    for (const i of signs.keys()) {
      const type = model.cells[i].type
      if (type !== 'home' && (homesOnly || (type !== 'shop' && type !== 'pizza'))) continue
      center.copy(plots.get(i)!.root.position)
      center.y += type !== 'home' ? 0.5 : model.stats.upgrades.has(i) ? 0.58 : 0.41
      const d = ray.distanceToPoint(center)
      if (d < best) {
        choice = i
        best = d
      }
    }
    return choice
  }
  let dropHome = -1,
    dropVehicle: ReturnType<typeof vehicleAt>,
    lastClickTool = -Infinity,
    pendingCar: typeof onboard,
    anchor: T.Vector3 | undefined
  const entry = entryRing<number | (typeof model.units)[number]>(world)
  const trainAt = (ray: T.Ray) => vehicleAt(ray, 0.64, true)
  function passengerAt(ray: T.Ray) {
    const badge = visitors.actors.find(
      (v) => v.badge.visible && ray.distanceToPoint(v.badge.position) < 0.34,
    )
    if (badge || tool !== 'grab') return badge
    const train = trainAt(ray)
    if (train) return visitors.actors.find((v) => v.riding(train.unit, train.seat))
  }
  function residentAt(ray: T.Ray) {
    let best = tool === 'grab' ? 0.53 : 0.255,
      choice: Selection | undefined
    for (let i = 0; i < model.people; i++) {
      const root = residents[i].root
      center.copy(root.position)
      center.y += 0.28
      center.z -= 0.12
      const d = ray.distanceToPoint(center)
      if (d < best) {
        best = d
        choice = i
      }
    }
    for (const visitor of visitors.actors) {
      const d = visitor.distance(ray)
      if (d < best) {
        best = d
        choice = visitor
      }
    }
    return choice
  }
  function pick(ray: T.Ray, choice = passengerAt(ray) ?? residentAt(ray)) {
    if (choice === undefined) return false
    if (typeof choice === 'number') {
      if (!model.pick(choice)) return false
    } else choice.pick()
    held = choice
    dropHome = -1
    dropVehicle = undefined
    gripHeight = ray.origin.y
    showCatchment(-1)
    drag = -1
    notice = 0
    marker.visible = false
    samples = releaseMotion()
    sound(390, 680, 0.095)
    return true
  }
  function moveHeld(ray: T.Ray, held: Selection) {
    // A tracked hand can lift or lower a neighbour. A fixed screen camera
    // keeps a steady grab height, with an upward kick from the flick.
    const height = clamp(1.18 + ray.origin.y - gripHeight, 0.62, 3.6)
    lift.constant = -height
    if (!ray.intersectPlane(lift, point)) return
    dropVehicle = vehicleAt(ray, 0.57, typeof held !== 'number')
    dropHome = typeof held === 'number' ? buildingAt(ray, true) : -1
    hover = dropHome
    marker.visible = !!dropVehicle || dropHome >= 0
    if (marker.visible)
      marker.position.copy(
        dropVehicle ? dropVehicle.body.position : plots.get(dropHome)!.root.position,
      )
    if (typeof held !== 'number') {
      held.hold(point)
      const p = held.root.position
      samples.sample(p.x, p.y, p.z, performance.now() / 1000)
      return
    }
    const w = model.workers[held]
    model.hold(held, point.x + halfX, point.z + halfZ, height)
    samples.sample(w.x, height, w.z, performance.now() / 1000)
  }
  function letGo() {
    if (held === undefined) return
    const speed = samples.velocity(performance.now() / 1000)
    if (speed) {
      speed.vx *= 1.65
      speed.vz *= 1.65
      speed.vy = clamp(speed.vy + Math.hypot(speed.vx, speed.vz) * 0.68, -3, 5)
    }
    if (typeof held !== 'number') {
      const ticket = dropVehicle && model.boardVisitor(dropVehicle.unit, dropVehicle.seat)
      if (ticket) {
        held.board(ticket)
        info(held.name + ' aboard · Gets off at the next station')
      } else {
        if (dropVehicle) info('Choose a free engine or carriage')
        held.drop(dropVehicle ? undefined : speed)
      }
    } else if (
      (dropVehicle || dropHome >= 0) &&
      model.settle(held, dropHome, dropVehicle?.unit, dropVehicle?.seat)
    ) {
      info(dropVehicle ? 'All aboard!' : 'Moved in!')
      save()
    } else {
      if (dropVehicle || dropHome >= 0) info(model.reason)
      model.drop(held, speed)
    }
    marker.visible = false
    sound(speed ? 720 : 440, 250, 0.18)
    held = undefined
  }
  function growth() {
    if (model.people === pack.bossIndex)
      return residentsName('All ' + model.people + ' Sprunkis have arrived!')
    if (model.stats.capacity > model.people) return 'A new neighbour is on the way'
    return model.stats.need === 'Fun near homes'
      ? 'Add fun near homes to grow'
      : 'Build more ' + model.stats.need.toLowerCase() + ' to grow'
  }
  function ledger() {
    if (onboard || interior.room.visible) return []
    const { beds, jobs, fun, income } = model.stats
    return [
      '$' + model.money,
      'Tax +$' + income + ' in ' + model.payday + 's',
      residentsName(model.people + ' Sprunkis'),
      beds + ' beds',
      jobs + ' jobs',
      fun + ' fun',
    ]
  }
  function status() {
    if (station?.active) return station.status
    if (interior.room.visible) return interior.status() + ' · $' + model.money
    if (onboard) return onboard.kind === 'track' ? driver.status(onboard) : 'Car ride   •   Look around'
    if (tool === 'train' && notice <= 0) return engine(design)[1] + ' · $24 · Tap an empty rail'
    if (held !== undefined) {
      if (typeof held !== 'number')
        return held.name + (dropVehicle ? ' · Release to board' : ' · Release to drop')
      const w = model.workers[held]
      return (
        cards[held].name +
        ' · ' +
        (w.home < 0
          ? 'Needs a home'
          : w.job < 0
            ? 'Needs a job'
            : w.play < 0
              ? 'Needs fun'
              : w.happiness < 0
                ? 'Sad'
                : w.happiness > 0
                  ? 'Happy'
                  : w.activity || 'Settling in') +
        ` · Likes ${w.favoriteJob} & ${w.favoriteFun}` +
        (w.friend >= 0 ? ' · Friend ' + cards[w.friend].name : '')
      )
    }
    if (entry.target !== undefined)
      return typeof entry.target === 'number'
        ? 'Hold to enter · Release to cancel'
        : 'Hold to drive ' + engine(entry.target.style)[1] + ' · Release to cancel'
    if (notice > 0) return message
    if (page === 'land') {
      const sale = model.sale
      return sale
        ? residentsName(
            'District ' + (model.land + 2) + '/9 · ' + sale.people + ' Sprunkis and $' + sale.price,
          )
        : 'You own the whole island'
    }
    return (
      residentsName(hints[tool === 'auto' && page !== 'build' ? page : tool] ?? 'Select a tool') +
      (page === 'zones' && tool !== 'auto' ? ' · ' + growth() : '')
    )
  }
  function controls(): Button[] {
    if (station?.active) return []
    if (interior.room.visible)
      return [
        ['roomTurn', 'Turn'],
        ['exit', 'Leave ' + buildingNames[inside]],
      ]
    if (onboard) return onboard.kind === 'track' ? driver.controls(onboard) : [['exit', 'Leave ride', true]]
    if (tool === 'train') return [...fleetButtons(design), ['travel', 'Transit'], ['build', 'Back']]
    if (tool === 'ride' || (page === 'actions' && tool === 'rideTrain'))
      return [
        ['rideTrain', 'Ride train', tool === 'rideTrain'],
        ['rideCar', 'Ride car'],
        ['build', 'Back to build'],
      ]
    if (page === 'goals') {
      const items: Button[] = model
        .awards()
        .map((g) => [
          g.id,
          g.title +
            '\n' +
            (g.claimed ? 'Won' : g.ready ? '$' + g.reward : g.progress + '/' + g.target),
          g.ready,
        ])
      items.push(['luxury', 'Back'])
      return items
    }
    if (page === 'land')
      return model.sale
        ? [
            ['buy', 'Buy land\n$' + model.sale.price],
            ['build', 'Back'],
          ]
        : [['build', 'Back']]
    if (page === 'settings')
      return [
        ['names', 'Names', book.current.cityNames],
        ['info', 'Info\n' + model.options.info, model.options.info !== 'Off'],
        ...(pack.custom ? [] : [['mixed', 'Dinos', model.options.mixed] as Button]),
        ['reset', 'Reset view'],
        ['build', 'Back'],
      ]
    const list = menus[page]
    const buttons: Button[] = list.map(([id, name]) => [
      id,
      name + (cost[id] ? '\n$' + cost[id] : ''),
      id === tool,
    ])
    if (page === 'luxury') {
      const n = model.awards().filter((g) => g.ready).length
      if (n) buttons.find((b) => b[0] === 'goals')![1] += '\n' + n + ' ready'
    }
    return buttons
  }
  function changeCast() {
    cards = model.workers.map((_, i) => residentPack(i).cards[i])
    residents.forEach((r, i) => {
      r.root.remove(r.body)
      r.gesture = undefined
      r.body = residentPack(i).figure(i)
      r.body.scale.setScalar(0.79)
      r.root.add(r.body)
    })
    for (let i = 0; i < model.people; i++) book.collect(cards[i].pack, cards[i].index)
  }
  return {
    world: scene,
    close() {
      visit++
      driver.reset()
      save()
      return interior.rooms()
    },
    sky: '#77d9ff',
    title: 'Sprunki City',
    cityInput: {
      viewer: interior.viewer,
      turn: interior.turn,
      touchHold(ray) {
        if ((tool === 'auto' || tool === 'grab') && passengerAt(ray)) return 'train'
        if (tool === 'grab') return 'grab'
        if (tool !== 'auto') return
        if (vehicleAt(ray)?.unit.kind === 'track') return 'train'
        if (buildingAt(ray) >= 0) return 'building'
      },
      target(ray) {
        if (station?.active) return station.target(ray)
        if (onboard) return
        if (interior.room.visible) return interior.target(ray)
        if (page === 'land' || page === 'goals') return
        if (tool === 'rideTrain') return trainAt(ray)?.body
        if (tool === 'auto' || tool === 'grab') {
          const passenger = passengerAt(ray)
          if (passenger) return passenger.badge
        }
        if (tool === 'auto' || tool === 'use' || tool === 'ride') {
          const vehicle = vehicleAt(ray, tool === 'ride' ? 0.82 : 0.47)
          if (vehicle) return vehicle.body
        }
        if (tool === 'auto' || tool === 'grab') {
          const choice = residentAt(ray)
          if (choice !== undefined) return typeof choice === 'number' ? residents[choice].root : choice.root
        }
        if (tool === 'auto' || tool === 'use') return plots.get(buildingAt(ray))?.root
        if (tool === 'erase' && ray.intersectPlane(floor, point))
          return plots.get(index(Math.round(point.x) + halfX, Math.round(point.z) + halfZ))?.root
      },
    },
    get bakeryOpen() {
      return (inside === 'shop' || inside === 'pizza') && interior.room.visible
    },
    get station() {
      return station?.active ? station : undefined
    },
    recast(next) {
      refreshLand()
      if (next.signature !== pack.signature || next.custom !== pack.custom) {
        pack = next
        model.recast(cast())
        changeCast()
      }
      for (let i = 0; i < model.people; i++) book.collect(cards[i].pack, cards[i].index)
    },
    get help() {
      return residentsName(
        'Click lets you drag the map, a neighbour, E or J. Right-click to return to Click. Double tap Click for Move, Grab, Use or Ride. Drop a friend on a home with a free bed or on a vehicle. Drop E or J onto a free engine or carriage. Drag their letter to lift them out, or wait for the next station. Hold a train to drive it, or choose Transit → Ride train and tap an engine or carriage. Points chooses the next fork. Chase, Side and Cab change the view. Controls opens lights, doors, trains, slow speed, VR comfort and FPS. Close the doors before starting. Transit → Rail works adds bridges, tunnels and monorail beams. Build stations beside rails in Transit. Neighbours queue and ride to the next stop. Drop a neighbour on the engine to drive or a free carriage to ride. Hold a house, bakery, pizzeria or office until the circle fills to go inside. In a pizzeria, tap Help wanted. Choose sauce, cheese and toppings, bake, then roll the cutter across the pizza. Serve and tap a slice to eat it or drag it to a friend. In a bakery, tap Help wanted. Choose Cupcake or Biscuit. Drag a cutter onto the dough or tap a cutter and then the dough. Pick an icing pot and draw, then add toppings. The arrow gives it to the baker. The counter keeps your last three cupcakes or biscuits. Visitors buy them for $2. Tap the till to ring it. Pick up a cupcake for $2 and drag it down to eat, over a Sprunki to share or flick to throw. Staff bin fallen cupcakes. Walk with WASD, arrows or the stick. Drag to look around. Tap fixtures or toss a toy. Shake the star rattle to make a mess! Follow the arrow to the glowing outline. Release to tidy up and earn $1 to $3 for your city.\n\nPinch to zoom. Drag two fingers sideways to turn, up or down to tilt, or tap with two fingers for a quick turn. Scroll to tilt or Shift scroll to turn. Hold both VR grips to move the map. Open the camera for pan and zoom controls. Reset returns to the centre. Tap a selected building tool to return to Click.\n\nOpen Zones to build homes, jobs and parks. Taxes arrive every 8 seconds. Open Fun to add a duck pond, carousel or observatory. Tap Goals for clues and prizes. Land adds a full district. Settings controls names and building info. Choose neighbours in Cards & packs.',
      )
    },
    controls,
    ledger,
    status,
    action(k) {
      anchor = undefined
      pendingCar = undefined
      entry.cancel()
      if (k.startsWith('stock-')) {
        design = engine(k.slice(6))[0]
        if (onboard?.kind === 'track') {
          onboard.style = design
          sync(onboard)
          save()
        }
        notice = 0
        sound(380, 680, 0.12)
        return
      }
      if (onboard?.kind === 'track' && !['exit', 'build', 'auto'].includes(k)) {
        if (k === 'view') lookAround = 0
        driver.action(onboard, k)
        return
      }
      const now = performance.now()
      const more = k === 'auto' && now - lastClickTool < 520
      lastClickTool = k === 'auto' && !more ? now : -Infinity
      if (more) k = 'actions'
      if (k === 'roomTurn') {
        interior.turn()
        return
      }
      if (k === 'exit' && interior.room.visible) {
        interior.release()
        leaveBuilding()
        return
      }
      if (k === 'reset') {
        zoom.reset()
        return
      }
      if (k === 'info') {
        model.options.info = ({ Hover: 'Off', Off: 'On', On: 'Hover' } as Record<string, string>)[
          model.options.info
        ]
        save()
        return
      }
      if (k === 'mixed' && !pack.custom) {
        model.toggleMixed()
        changeCast()
        save()
        return
      }
      if (k === 'names') {
        book.toggleNames('cityNames')
        return
      }
      letGo()
      if (k === 'land') zoom.overview()
      if (page === 'land' && k === 'build') {
        zoom.reset()
        refreshLand()
      }
      lightExpansion(k === 'land' || k === 'buy')
      showCatchment(-1)
      drag = -1
      marker.visible = false
      notice = 0
      if (k.startsWith('award-') && page === 'goals') {
        const g = model.awards().find((goal) => goal.id === k)
        if (!g) return
        const prize = model.claim(k)
        if (prize) {
          sound(520, 1240, 0.4)
          info(g.title + '! +$' + prize)
          save()
        } else
          info(
            g.claimed
              ? g.title + ' · Prize collected'
              : g.ready
                ? 'Spend some coins first'
                : g.hint + ' · $' + g.reward,
          )
        return
      }
      if (k === 'goals') {
        page = tool = 'goals'
        return
      }
      if (k === 'buy') {
        if (model.expand()) {
          lightExpansion(false)
          refreshLand()
          save()
          sound(480, 1320, 0.43)
          page = 'build'
          tool = 'auto'
          info('New land is ready to build on!')
        } else info(model.reason)
        return
      }
      if (k === 'rideTrain' && !model.units.some((v) => v.kind === 'track')) {
        info('Add a train first')
        return
      }
      if (k === 'rideCar') {
        const v = model.units.find((v) => v.kind === 'road')
        if (v) ride(v)
        else info('Add a car first')
        return
      }
      if (k === 'exit' || k === 'build' || k === 'auto' || k === tool) {
        if (onboard?.kind === 'track') {
          driver.reset()
          beam.visible = false
          // Give the train back to the automatic service.
          onboard.stopped = onboard.doors = onboard.slow = false
          onboard.signal = ''
        }
        onboard = undefined
        cab.visible = false
        page = 'build'
        tool = 'auto'
      } else if (k === 'land' || Object.hasOwn(menus, k) || k === 'settings') {
        page = k
        tool = k === 'land' ? 'land' : 'auto'
      } else tool = k
      marker.children.forEach((m) => {
        ;(m as T.Mesh).material = highlight(colors[tool] ?? '#fffcdc')
      })
      if (k === 'auto') info('Double tap Click for Move, Grab, Use or Ride')
    },
    point(ray, down) {
      if (station?.active) return station.point(ray, down)
      if (interior.room.visible) return interior.point(ray, down)
      if (onboard || page === 'land' || page === 'goals') return
      if (held !== undefined) return moveHeld(ray, held)
      const ground = ray.intersectPlane(floor, point)
      const building = buildingAt(ray)
      hover = building
      if (hover < 0 && ground)
        hover = index(Math.round(ground.x) + halfX, Math.round(ground.z) + halfZ)
      if (tool === 'rideTrain') {
        if (down) {
          const train = trainAt(ray)
          if (train) ride(train.unit)
          else info(hints.rideTrain)
        }
        return
      }
      if (tool === 'use') {
        marker.visible = false
        if (down) {
          const vehicle = vehicleAt(ray)
          if (vehicle) ride(vehicle.unit)
          else if (building >= 0) enter(building)
          else info(hints.use)
        }
        return
      }
      if (tool === 'auto' || tool === 'move') {
        marker.visible = false
        if (down) {
          lastClickTool = -Infinity
          if (tool === 'auto') {
            const passenger = passengerAt(ray)
            if (passenger && pick(ray, passenger)) return
            const vehicle = vehicleAt(ray)
            if (vehicle?.unit.kind === 'track') entry.start(vehicle.unit, vehicle.body.position)
            else if (vehicle) pendingCar = vehicle.unit
            else if (pick(ray)) return
            else if (building >= 0) entry.start(building, plots.get(building)!.root.position)
          }
          anchor = ground?.clone()
        } else if (anchor) {
          // Allow a little hand tremor, but never enter while panning.
          // A moving train stays selected by identity. Only the pointer's
          // distance from the initial press matters, even if the train moves away.
          if (
            entry.target !== undefined &&
            ground &&
            anchor.distanceTo(ground) < 0.45 &&
            (typeof entry.target !== 'number' || building === entry.target)
          ) return
          if (pendingCar && ground && anchor.distanceTo(ground) < 0.15) return
          pendingCar = undefined
          entry.cancel()
          if (ground) zoom.dragTo(anchor.clone().sub(ground))
        } else if (typeof entry.target === 'number' && building !== entry.target) entry.cancel()
        return
      }
      if (down && tool === 'grab' && pick(ray)) return
      if (tool === 'grab') {
        marker.visible = false
        if (down) info('Aim for E, J or a Sprunki and hold')
        return
      }
      const hit = ray.intersectPlane(floor, vec())
      if (!hit) return
      const x = Math.round(hit.x) + halfX,
        z = Math.round(hit.z) + halfZ
      const i = index(x, z)
      showCatchment(i)
      marker.visible = i >= 0
      if (i < 0) {
        drag = -1
        return
      }
      marker.position.set(x - halfX, 0, z - halfZ)
      if (tool === 'ride' && down) {
        const pick = vehicleAt(ray, 0.82)
        if (pick) ride(pick.unit)
        else info('Tap a moving car or train')
        return
      }
      if (tool === 'ride') return
      if (down) {
        edit(i)
        drag = ['car', 'train', 'station', 'ride'].includes(tool) ? -1 : i
      } else if (drag >= 0 && i !== drag) {
        // Fill skipped squares even when a controller moves faster than the frame rate.
        while (drag !== i) {
          const dx = x - col(drag),
            dz = z - row(drag)
          drag =
            Math.abs(dx) > Math.abs(dz)
              ? index(col(drag) + Math.sign(dx), row(drag))
              : index(col(drag), row(drag) + Math.sign(dz))
          edit(drag)
        }
      }
    },
    pan(dx, dy, x, y) {
      if (station?.active) return
      if (interior.room.visible) interior.pan(dx, dy, x, y)
      if (onboard) lookAround = clamp(lookAround + dx * Math.PI, -2.5, 2.5)
    },
    release() {
      entry.cancel()
      anchor = undefined
      if (station?.active) return station.release()
      interior.release()
      if (pendingCar) {
        ride(pendingCar)
        pendingCar = undefined
      }
      letGo()
      drag = -1
    },
    camera(aspect, xr) {
      if (station?.active) return station.camera(aspect, xr)
      if (interior.room.visible) return interior.camera(aspect, xr)
      names.layer.visible = book.current.cityNames && !onboard
      if (!onboard) {
        const view = board(aspect, 7.27, 7.14, 0.935, 34)
        zoom.frame(view.eye, view.look)
        if (entry.ring.visible) {
          const size = view.eye.distanceTo(entry.ring.position) * (xr ? 0.066 : 32 / innerHeight)
          entry.ring.scale.setScalar(size)
        }
        if (names.layer.visible) names.arrange(cards, view, xr)
        return view
      }
      const m = vehicles.get(onboard)!
      if (onboard.kind === 'track') return driver.camera(m, lookAround, xr, frameTime, onboard)
      const eye = m.position.clone().add(vec(0, 0.52, 0))
      const yaw = m.rotation.y + lookAround
      const look = eye.clone().add(vec(Math.sin(yaw), -0.065, Math.cos(yaw)))
      return { eye, look, fov: 78, ride: true }
    },
    update(dt, input) {
      frameTime = dt
      notice -= dt
      time += dt
      if (station?.active) return station.update(dt)
      if (interior.room.visible) {
        interior.update(dt, input, time)
        return
      }
      if (!onboard && page !== 'land' && (input.x || input.z)) {
        entry.cancel()
        zoom.travel(input.x * dt * 5, input.z * dt * 5)
      }
      const opening = entry.update()
      if (opening !== undefined) {
        anchor = undefined
        if (typeof opening === 'number') enter(opening)
        else ride(opening)
        return
      }
      nextSave -= dt
      const before = model.people
      const done = model.step(dt)
      payday(dt)
      if (model.grant) info('Starter grant +$' + model.grant + ' · Build homes and jobs')
      if (before !== model.people) {
        book.collect(cards[model.people - 1].pack, cards[model.people - 1].index)
        info(cards[model.people - 1].name + ' moved in!')
        sound(660, 1120, 0.19)
      }
      if (model.tax || model.grant || before !== model.people) save()
      if (done.length) {
        for (const i of done) plots.get(i)?.settling.kick(5.8)
        sound(530, 960, 0.24)
        save()
      }
      if (nextSave < 0) {
        nextSave = 5
        save()
      }
      for (const [i, { root, settling }] of plots) {
        if (stage(i) !== stages[i]) {
          redraw(i)
          settling.kick(stages[i] >= 3 ? 5 : 2)
        }
        root.scale.y = 1 + settling.step(dt)
      }
      showInfo()
      for (const { object, axis, speed } of rotors.values()) object.rotation[axis] = time * speed
      residents.forEach((resident, i) => {
        const { root, body, hat, w, shade } = resident
        shade.visible = i < model.people
        root.visible = i < model.people
        if (!root.visible) return
        const mood = feelings[w.gesture] ?? ''
        if (mood !== resident.mood) {
          resident.mood = mood
          resident.emotion.clear()
          if (mood) resident.emotion.add(sign(mood))
        }
        if (w.ride) {
          const engine = vehicles.get(w.ride)!
          const m = coaches.get(engine)?.[w.seat - 1] ?? engine
          const train = coaches.has(engine)
          const y = m.position.y + (train ? 0.2 : 0.42) + (train ? 0.06 : 0.24) * Math.sin(Math.PI * w.boarding)
          root.position.set(w.x - halfX, y, w.z - halfZ)
          root.rotation.set(0, m.rotation.y - (w.seat ? Math.PI / 2 : 0), 0)
          body.scale.setScalar(train ? 0.34 : 0.96)
          shade.visible = hat.visible = false
          root.visible = w.seat > 0 || w.ride !== onboard || driver.outside
          resident.gesture?.()
          return
        }
        const x = w.x - halfX,
          z = w.z - halfZ
        const cell = model.cells[index(Math.round(w.x), Math.round(w.z))]
        const base = cell?.type === 'track' ? 0.11 : cell?.type === 'station' ? 0.093 : 0.056
        const height = w.motion.height
        body.scale.setScalar(T.MathUtils.damp(body.scale.x, w.held ? 1.34 : 0.79, 14, dt))
        shade.position.set(x, base + 0.002, z)
        shade.scale.set(0.38 + 0.07 * height, 0.3 + 0.05 * height, 1)
        root.position.set(
          x,
          base +
            height +
            0.24 * Math.sin(Math.PI * w.disembark) +
            (w.walking ? 0.045 * Math.abs(Math.sin(time * 8 + i)) : 0),
          z,
        )
        if (w.gesture) {
          const card = cards[i]
          resident.gesture ??= crowdGestures(body, card.color, card.id)
          resident.gesture(w.gesture, w.progress)
        } else resident.gesture?.()
        hat.visible = w.work
        root.rotation.x = onboard ? 0 : -0.59 + height * w.motion.vz * 0.09
        root.rotation.z = w.held
          ? 0.18 * Math.sin(time * 9)
          : height > 0
            ? -height * w.motion.vx * 0.14
            : w.work && !w.walking
              ? 0.29 * Math.sin(time * 9)
              : 0.088 * Math.cos(time * 5 + i)
        root.rotation.y = w.gesture === 'talk' && w.face ? w.face : 0.54 * Math.sin(time * 1.5 + i)
      })
      for (const v of model.units) {
        const m = vehicles.get(v)!
        const position = model.travel(v)
        const { x, z, dx, dz } = position
        if (v.kind === 'track') onRails(m, position)
        else m.position.set(x - halfX, 0.044, z - halfZ)
        let turn = 0
        if (dx || dz) {
          const d = Math.atan2(dx, dz) - m.rotation.y
          turn = Math.atan2(Math.sin(d), Math.cos(d))
          const delta = turn * (1 - Math.exp(-dt * 6.5))
          m.rotation.y += v === onboard && v.kind === 'track' && xr?.isPresenting
            ? clamp(delta, -1.45 * dt, 1.45 * dt) : delta
        }
        // Bank the vehicle body only. Keep the rider's horizon level.
        m.rotation.z = T.MathUtils.damp(m.rotation.z, clamp(-turn * 0.14, -0.105, 0.105), 12, dt)
        coaches.get(m)?.forEach((car, n) => {
          const at = v.history[n],
            to = n ? v.history[n - 1] : v.at
          car.visible = at !== undefined && at !== v.to
          if (!car.visible) return
          const sample = model.travel({ ...v, at, to })
          onRails(car, sample)
          car.rotation.y = Math.atan2(sample.dx, sample.dz)
        })
        rolling.get(m)?.forEach((part) => part.update(v.doors || v.dwell > 0.3, v.lights, dt, time))
        m.visible = v !== onboard || driver.outside
        if (onboard === v) {
          lookAround = clamp(lookAround - input.x * dt * 1.76, -2.5, 2.5)
          cab.visible = !driver.outside
          const speed = v.stopped || v.doors || v.dwell || v.at === v.to ? 0 : v.slow ? 0.47 : 1
          gauge(v.kind === 'track' ? v.style : '', speed, v.lights, v.doors || v.dwell > 0.3, dt)
          beam.visible = v.kind === 'track' && v.lights
          if (beam.visible) {
            beam.rotation.set(-Math.PI / 2, m.rotation.y, 0, 'YXZ')
            beam.position.copy(m.position)
            beam.position.x += 1.18 * Math.sin(m.rotation.y)
            beam.position.z += 1.18 * Math.cos(m.rotation.y)
            beam.position.y += 0.011
          }
          cab.position.copy(m.position).y += 0.52
          cab.rotation.y = m.rotation.y
        }
      }
      visitors.update(dt, time, !onboard)
    },
  }
}
const markers = new Map<string, T.MeshBasicMaterial>()
function highlight(color: string) {
  if (!markers.has(color)) markers.set(color, new T.MeshBasicMaterial({ color }))
  return markers.get(color)!
}
