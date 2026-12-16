import type { FloorPlan } from './city-house-plan'
import { aisleCorner } from './bakery-layout'
import * as T from 'three'
import { group, vec, box, bake, ball, disk } from './common'
import { mitten, wave } from '../characters/actions/gestures'
import { shadow } from '../meadow'
import type { Item, Switch, RoomKind } from './city-house-decor'
import { resources } from '../characters/resources'
import { bubble } from './city-house-effects'

type Activity = { name: string; x: number; z: number; yaw: number; device?: string }
const home: Activity[] = [
  { name: 'read', x: 2.61, z: 0.21, yaw: -0.71 },
  { name: 'cook', device: 'Cooker', x: -2.497, z: -0.42, yaw: -Math.PI / 2 },
  { name: 'watch', device: 'TV', x: -1.24, z: 1.98, yaw: -0.36 },
  { name: 'sleep', x: 0, z: -1.86, yaw: 0 },
  { name: 'dance', x: 1.1, z: 0.41, yaw: 0 },
]

type Workplace = RoomKind | 'pizza'
const tasks: Record<Workplace, Activity[]> = {
  home,
  shop: [
    { name: 'stock', x: -1.9, z: -2, yaw: Math.PI },
    { name: 'bake', device: 'Oven', x: 1.9, z: -2, yaw: Math.PI },
    { name: 'weigh', device: 'Scales', x: 2.55, z: 0.32, yaw: Math.PI / 2 },
    { name: 'stock', x: -2.55, z: 0, yaw: -Math.PI / 2 },
  ],
  pizza: [
    { name: 'bake', device: 'Pizza oven', x: 2.32, z: -2, yaw: Math.PI },
    { name: 'stock', x: -1.76, z: -2, yaw: Math.PI },
    { name: 'serve', x: -1.58, z: -1.3, yaw: -Math.PI / 2 },
  ],
  office: [
    { name: 'type', device: 'Computer', x: -1.9, z: -2, yaw: Math.PI },
    { name: 'sketch', device: 'Desk lamp', x: 1.9, z: -2, yaw: Math.PI },
    { name: 'print', device: 'Printer', x: 2.55, z: 0, yaw: Math.PI / 2 },
    { name: 'draw', x: -2.55, z: 0, yaw: -Math.PI / 2 },
  ],
}

function neighbour(
  room: T.Group,
  thanks: T.SpriteMaterial,
  sleep: T.SpriteMaterial,
  index: number,
  kind: Workplace,
  plan: FloorPlan,
) {
  const routines = tasks[kind]
  const root = group(room),
    body = group(root)
  root.name = 'House resident ' + index
  const hands = [mitten(root, '#ffa729', -1), mitten(root, '#ffa729', 1)]
  hands.forEach((h) => h.scale.setScalar(1.8))
  const note = new T.Sprite(thanks)
  note.scale.set(1.38, 0.46, 1)
  note.position.y = 1.57
  root.add(note)
  const shade = shadow(room, 0, 0, 0, 0.86, 0.66)
  const book = group(root, 0, 0.484, 0.454)
  for (const s of [-1, 1]) {
    const page = group(book, 0.139 * s, 0, 0)
    page.rotation.y = 0.395 * s
    box(page, '#f65a5d', 0, 0, 0, 0.292, 0.311, 0.036)
    box(page, '#fff7df', 0, 0.013, -0.037, 0.268, 0.285, 0.056)
  }
  bake(book)
  const prop = group(root)
  if (kind === 'pizza') {
    disk(prop, '#b55824', 0, 0, 0, 0.293, 0.065)
    disk(prop, '#ffd473', 0, 0.035, 0, 0.253, 0.023)
    for (const x of [-0.11, 0.11])
      for (const z of [-0.1, 0.1]) disk(prop, '#dc4028', x, 0.051, z, 0.054, 0.015)
  } else if (kind === 'shop') {
    box(prop, '#a55243', 0, 0, 0, 0.51, 0.047, 0.32)
    for (const x of [-0.14, 0, 0.14]) ball(prop, '#ffb248', x, 0.073, 0, 0.079, 0.076, 0.12)
  } else if (kind === 'office') {
    box(prop, '#ffdb47', 0, 0, 0, 0.045, 0.31, 0.045)
    box(prop, '#ec526b', 0, 0.16, 0, 0.047, 0.054, 0.047)
    box(prop, '#2f2352', 0, -0.167, 0, 0.025, 0.037, 0.025)
  }
  bake(prop)
  let rig: ReturnType<ReturnType<typeof resources>['performer']> | undefined,
    rigKey = ''
  function offer(eye: T.Vector3, dt: number, x: number, eating: boolean) {
    const p = root.position
    p.x = T.MathUtils.damp(p.x, x, 10, dt)
    p.y = T.MathUtils.damp(p.y, eating ? 0.686 : 0.365, 10, dt)
    p.z = T.MathUtils.damp(p.z, -0.08, 10, dt)
    shade.position.set(p.x, 0.075, p.z)
    root.rotation.y = Math.atan2(eye.x - p.x, eye.z - p.z)
    book.visible = note.visible = prop.visible = false
    hands.forEach((h, i) => h.position.set((i ? 1 : -1) * 0.36, 0.55, 0.34))
  }
  function taste(eye: T.Vector3, time: number, chew: number) {
    const figure = body.children[0]
    const { pack, slot } = figure.userData
    if (chew < 0) {
      figure.visible = true
      if (rig) rig.root.visible = false
      return
    }
    const key = String(pack) + slot
    if ((!rig || rigKey !== key) && pack && Number.isInteger(slot)) {
      if (rig) body.remove(rig.root)
      rigKey = key
      rig = resources(pack).performer(slot, false)
      rig.root.scale.multiplyScalar(1.71)
      body.add(rig.root)
    }
    if (rig && rigKey === key) {
      figure.visible = false
      rig.root.visible = true
      rig.animate(time, 0.32, true, {
        talking: false,
        kiss: 0,
        mood: 'happy',
        mouth: chew > 0.37 ? 'smile' : 'round',
        eyesClosed: chew > 0.45,
      })
    }
    root.rotation.y = Math.atan2(eye.x - root.position.x, eye.z - root.position.z)
    prop.visible = book.visible = note.visible = false
    body.rotation.set(-chew * 0.17, 0, chew * 0.07)
    hands.forEach((h, i) => h.position.set((i ? 1 : -1) * 0.24, 0.53 + chew * 0.09, 0.51))
  }
  let routine = 0,
    elapsed = 0,
    viaCenter = false
  function start(figure?: T.Group) {
    root.visible = shade.visible = !!figure
    if (!figure) return
    body.clear()
    if (rig) rig.root.visible = false
    figure.scale.setScalar(1.71)
    body.add(figure)
    if (rig) body.add(rig.root)
    root.position.set(
      [0, 1.23, -1.23][index],
      0.08,
      kind === 'shop' && index === 1 ? -1.72 : -0.734,
    )
    root.rotation.y = body.rotation.x = body.rotation.z = body.position.y = 0
    note.visible = book.visible = prop.visible = false
    routine = index
    elapsed = -1.2 - index * 0.6
    viaCenter = false
  }
  const goal = vec()
  function move(
    dt: number,
    time: number,
    eye: T.Vector3,
    joy: number,
    target: T.Vector3 | undefined,
    carrying: boolean,
    switches: Switch[],
    serving = false,
  ) {
    if (!root.visible) return false
    const p = root.position
    const activity = routines[routine]
    const resting = elapsed < 0
    const bed = [-2.58, 2.58, 0][index]
    const nap = activity.name === 'sleep'
    if (target) goal.copy(target)
    else if (resting || joy) goal.copy(p)
    else if (viaCenter) goal.set(kind === 'pizza' ? 0 : (index - 1) * 0.92, 0, 0.18)
    else goal.set(nap ? bed : activity.x, 0, activity.z)
    if (!target && !resting && !joy && !viaCenter) {
      if (nap) goal.z -= plan.rear
      if (activity.name === 'cook') goal.x -= plan.extension
    }
    const detour = plan.steer(p, goal) || (kind === 'shop' && !joy && aisleCorner(p, goal))
    const dx = goal.x - p.x,
      dz = goal.z - p.z,
      d = Math.hypot(dx, dz)
    const reached = !detour && d <= (target && !serving ? 0.46 : 0.068)
    const walking = !reached && !joy
    const doing = !target && !resting && !joy && reached && !viaCenter
    if (doing && elapsed === 0 && activity.device) {
      const sw = switches.find((s) => s.name === activity.device)
      if (sw && !sw.left) {
        sw.left = Math.min(sw.seconds, 5)
        sw.effect.visible = true
      }
    }
    if (!target && !joy) {
      if (reached && viaCenter) viaCenter = false
      if (resting) elapsed = Math.min(0, elapsed + dt)
      else if (doing && (elapsed += dt) > 5.6) {
        elapsed = 0
        viaCenter = true
        routine = (routine + 1) % routines.length
      }
    }
    const watching = joy || (resting && !target)
    const angle =
      (watching
        ? Math.atan2(eye.x - p.x, eye.z - p.z)
        : doing
          ? activity.yaw
          : Math.atan2(dx, dz)) - root.rotation.y
    root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-12 * dt))
    if (walking) {
      const step = Math.min(dt * (target ? 1.81 : 1.39), d) / d
      p.x += dx * step
      p.z += dz * step
    }
    const job = doing ? activity.name : ''
    const reading = job === 'read' || job === 'print'
    const writing = job === 'sketch' || job === 'draw'
    const tray = job === 'serve' || job === 'bake' || job === 'stock' || job === 'weigh'
    prop.visible = tray || writing
    const reach = Math.sin(time * 4 + index)
    const height = job === 'draw' || job === 'stock' ? 1.14 + 0.18 * reach : 0.89
    if (tray) prop.position.set(0, height, 0.53 + 0.075 * reach)
    if (writing) {
      prop.position.set(0.18 + reach * 0.12, height + 0.09 * Math.sin(time * 7), 0.61)
      prop.rotation.x = job === 'draw' ? -1.12 : -0.27
      prop.rotation.z = 0.3
    }
    const cooking = doing && activity.name === 'cook'
    const dancing = doing && activity.name === 'dance'
    const asleep = doing && nap
    const bounce = joy
      ? 0.48 * Math.abs(Math.sin(joy * 2 * Math.PI))
      : dancing
        ? 0.24 * Math.abs(Math.sin(time * 7))
        : 0
    body.position.y = dancing ? bounce : 0
    body.rotation.z = walking
      ? 0.079 * Math.sin(time * 10)
      : dancing
        ? 0.22 * Math.sin(time * 6)
        : 0
    body.rotation.x = T.MathUtils.damp(body.rotation.x, asleep ? -1.36 : reading ? 0.193 : 0, 9, dt)
    book.visible = reading
    note.visible = !!joy || asleep
    note.material = joy ? thanks : sleep
    note.position.y = asleep ? 0.95 : 1.42 + 0.485 * index
    for (let i = 0; i < 2; i++) {
      const hand = hands[i]
      hand.visible = !asleep
      hand.position.set(
        (i ? 1 : -1) * (carrying || reading ? 0.27 : 0.34),
        carrying || reading ? 0.47 : 0.31,
        carrying || reading ? 0.46 : 0.14,
      )
      if (joy || dancing) hand.position.y += 0.42 + bounce * 0.41
      else if (job === 'type')
        hand.position.set((i ? 1 : -1) * 0.155, 0.91 + 0.063 * Math.sin(time * 16 + i * 3), 0.56)
      else if (writing && i) hand.position.copy(prop.position)
      else if (tray) hand.position.set((i ? 1 : -1) * 0.26, height, 0.5 + 0.075 * reach)
      else if (cooking)
        hand.position.set((i ? 1 : -1) * 0.19, 1.01 + 0.042 * Math.sin(time * 7 + i), 0.56)
      else if (resting && i) wave(hand.position, (time % 4) / 4, 1)
    }
    return reached && !joy
  }
  function reachTill() {
    root.rotation.y = Math.PI
    hands.forEach((hand, i) => hand.position.set((i ? 1 : -1) * 0.16, 0.77, 0.47))
  }
  return { root, shade, start, move, taste, offer, reachTill }
}

export function residents(
  room: T.Group,
  ground: (x: number, z: number) => number,
  thanks: T.SpriteMaterial,
  kind: Workplace,
  plan: FloorPlan,
) {
  const sleep = bubble('Z z z…', '#cceaff')
  const family = [0, 1, 2].map((i) => neighbour(room, thanks, sleep, i, kind, plan))
  let task: Item | undefined,
    carrying = false
  let service: { at: T.Vector3; done: () => void; time: number } | undefined
  let helper = family[0],
    count = 0
  function cancel(item?: Item) {
    if (item && task !== item) return
    task = undefined
    carrying = false
  }
  function start(figures: T.Group[]) {
    cancel()
    service = undefined
    count = figures.length
    family.forEach((person, i) => person.start(figures[i]))
  }
  function nearest(at: T.Vector3) {
    helper = family
      .slice(0, count)
      .reduce((best, p) =>
        p.root.position.distanceToSquared(at) < best.root.position.distanceToSquared(at) ? p : best,
      )
  }
  function collect(t: Item) {
    if (!count || service || task) return
    task = t
    nearest(t.root.position)
  }
  function closeTill(at: T.Vector3, done: () => void) {
    if (!count || service || task) return
    service = { at, done, time: 0 }
    nearest(at)
  }
  const carry = vec()
  function update(
    dt: number,
    time: number,
    eye: T.Vector3,
    joy: number,
    putBack: (t: Item) => void,
    switches: Switch[],
  ) {
    for (const person of family) {
      const p = person.root.position
      if (!person.root.visible) continue
      const todo = person === helper ? task : undefined
      const counter = person === helper ? service : undefined
      const there = person.move(
        dt,
        time,
        eye,
        joy,
        counter?.at ?? (todo && (carrying ? todo.origin : todo.root.position)),
        !!todo && carrying,
        switches,
        !!counter,
      )
      const floor = ground(p.x, p.z)
      const jump = joy ? 0.48 * Math.abs(Math.sin(joy * 2 * Math.PI)) : 0
      p.y = T.MathUtils.damp(
        p.y,
        floor + 0.038 + jump + Math.abs(Math.sin(time * 6)) * 0.031,
        24,
        dt,
      )
      person.shade.position.set(p.x, floor + 0.008, p.z)
      if (counter && there) {
        person.reachTill()
        if ((counter.time += dt) >= 0.28) {
          counter.done()
          service = undefined
        }
      }
      if (!todo) continue
      if (carrying) {
        const angle = person.root.rotation.y
        carry.set(0.52 * Math.sin(angle), 0.25, 0.52 * Math.cos(angle)).add(p)
        todo.root.position.lerp(carry, 1 - Math.exp(-15 * dt))
      }
      if (there) {
        if (carrying) {
          putBack(todo)
          cancel()
        } else carrying = true
      }
    }
  }
  return { start, collect, cancel, closeTill, task: () => task, update, family }
}
