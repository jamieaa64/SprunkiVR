import { finish } from './idle-work'
import * as T from 'three'
import { mitten } from '../characters/actions/gestures'
import { group, vec, clamp, box, disk, type Parts } from './common'
import {
  cheeses,
  sauces,
  toppings,
  topping,
  crust,
  pizzaSlices,
  type PizzaRecipe,
} from './pizza-art'
import { counter } from './pizza-counter'

export { pizzaSlices, type PizzaRecipe } from './pizza-art'
const empty = (): PizzaRecipe => ({ sauce: -1, cheese: -1, toppings: [], slices: 8, angle: 0 })
const bakeTime = 3.5
type Phase = 'prep' | 'baking' | 'ready' | 'rolling' | 'cut'

export function pizza(...args: Parameters<typeof buildPizza>) {
  return finish(buildPizza(...args))
}

export function* buildPizza(
  parent: T.Group,
  sound: Parts['sound'],
  greet: () => void,
  serve: (recipe: PizzaRecipe) => void,
) {
  const root = new T.Group()
  root.name = 'Pizza counter'
  root.visible = false
  const board = yield* counter(root)
  yield
  const chef = group(root),
    actor = group(chef)
  chef.name = 'Pizza chef'
  const hands = [mitten(chef, '#d73449', -1), mitten(chef, '#d73449', 1)]
  const pie = group(root, 0, 0.104, 0)
  pie.name = 'Pizza dough'
  // The long wooden peel follows the chef's mitten while the pie travels.
  const peel = disk(root, '#ac6539', 0, 0, 0, 1, 1)
  const handle = box(root, '#a95d31', 0, 0, 0, 0.068, 0.056, 1)
  const grip = vec()
  const guide = group(root)
  const cuts = Array.from({ length: 16 }, () =>
    box(guide, '#84271e', 0, 0.277, 0, 2.01, 0.011, 0.012),
  )
  const pieces = group(root, 0, 0.104, 0)
  const target = vec(),
    inverse = new T.Matrix4(),
    ray = new T.Ray()
  const cursor = new T.Mesh(
    new T.TorusGeometry(0.117, 0.014, 6, 26),
    new T.MeshBasicMaterial({ color: '#fff3bb' }),
  )
  cursor.rotation.x = Math.PI / 2
  root.add(cursor)
  const history: PizzaRecipe[] = []
  let room: T.Group
  let worker: ReturnType<Parts['pack']['performer']> | undefined,
    workerKey = ''
  let phase: Phase = 'prep',
    recipe = empty(),
    choice = -1,
    drag = false,
    holding = false
  let time = 0,
    clock = 0,
    reply = '',
    talk = 0,
    compact = false
  function say(line: string, hz = 0) {
    if (reply !== line) board.speech.write(line)
    reply = line
    talk = 0.63
    if (hz) sound(hz, hz * 1.37, 0.129)
  }
  function clearCuts() {
    pieces.traverse((node) => {
      if (node instanceof T.Mesh) {
        node.geometry.dispose()
        if (node === pieces.children[0]?.children[0]) node.material.dispose()
      }
    })
    pieces.clear()
  }
  function fill(toasted = false) {
    // Only the dough is unique. Each placed topping reuses one of 18 meshes.
    const old = pie.children[0]?.children[0]
    if (old instanceof T.Mesh) old.geometry.dispose()
    pie.clear()
    pie.add(crust(recipe, toasted))
    recipe.toppings.forEach((t, i) => pie.add(topping(t, i)))
  }
  function stage(next: Phase) {
    phase = next
    clock = 0
    board.prep.visible = phase === 'prep'
    board.slice.visible = phase !== 'prep' && phase !== 'baking'
    board.serve.visible = phase === 'cut'
    board.cutter.visible = phase === 'ready' || phase === 'rolling'
    guide.visible = board.cutter.visible
    board.wheel.visible = phase === 'ready'
    peel.visible = handle.visible = phase === 'baking'
    pie.visible = phase !== 'cut'
    cursor.visible = drag = holding = false
    if (phase !== 'cut') clearCuts()
  }
  function start(pack: Parts['pack'], index: number, interior: T.Group) {
    room = interior
    room.visible = false
    const key = pack.cards[index].id
    if (!worker || workerKey !== key) {
      workerKey = key
      worker = pack.performer(index, false)
      worker.animate(0, 0, true, { talking: false, kiss: 0 })
      actor.clear()
      const bounds = new T.Box3().setFromObject(worker.root)
      const size = bounds.getSize(vec())
      const scale = 1 / Math.max(size.x, size.y, 0.1)
      actor.add(worker.root)
      actor.scale.setScalar(scale)
      actor.position.y = -bounds.min.y * scale
    }
    root.visible = true
    recipe = empty()
    time = 0
    choice = -1
    history.length = 0
    board.layout(compact)
    board.select('')
    board.count(8)
    stage('prep')
    fill()
    say('Pick a sauce!')
    greet()
    update(0)
  }
  function close() {
    clearCuts()
    root.visible = false
    room.visible = true
  }
  function remember() {
    history.push({ ...recipe, toppings: recipe.toppings.slice() })
    if (history.length > 64) history.shift()
  }
  function action(id: string) {
    if (id === 'back') return close()
    if (id === 'serve' && phase === 'cut') {
      serve({ ...recipe, toppings: recipe.toppings.slice() })
      sound(610, 1100, 0.32)
      close()
      return
    }
    if (phase === 'ready' || phase === 'cut') {
      if (id.startsWith('slices')) {
        recipe.slices = Number(id.slice(6))
        stage('ready')
        board.count(recipe.slices)
        say(recipe.slices + ' slices!', 430 + recipe.slices * 10)
      } else if (id === 'wheel') {
        holding = true
        say('Roll over it!', 503)
      }
      return
    }
    if (phase !== 'prep') return
    choice = -1
    board.select(id)
    cursor.visible = false
    if (id === 'oven') {
      if (recipe.sauce < 0 && recipe.cheese < 0 && !recipe.toppings.length)
        return say('Add a topping!', 290)
      say('Into the oven!', 574)
      stage('baking')
    } else if (id === 'undo') {
      recipe = history.pop() ?? empty()
      fill()
      say('Whoops!', 310)
    } else if (id === 'clear') {
      remember()
      recipe = empty()
      fill()
      say('Fresh dough!', 475)
    } else if (id.startsWith('topping')) {
      choice = Number(id.slice(7))
      drag = true
      say(toppings[choice] + '!', 530)
    } else {
      const layer = id.startsWith('sauce') ? 'sauce' : 'cheese'
      const value = Number(id.slice(layer.length))
      remember()
      recipe[layer] = recipe[layer] === value ? -1 : value
      if (recipe[layer] === -1) board.select('')
      fill()
      say(recipe[layer] === -1 ? 'Off!' : (layer === 'sauce' ? sauces : cheeses)[value] + '!', 450)
    }
  }
  function position(r: T.Ray) {
    root.updateMatrix()
    ray.copy(r).applyMatrix4(inverse.copy(root.matrix).invert())
    if (ray.direction.y >= -0.01) return
    const t = (0.241 - ray.origin.y) / ray.direction.y
    if (t <= 0) return
    ray.at(t, target)
    return t
  }
  function point(r: T.Ray, down: boolean) {
    const t = position(r)
    const key = board.pick(ray)
    board.hover(key?.id ?? '')
    if (down && key) {
      action(key.id)
      return
    }
    cursor.visible = false
    if (!t) return
    const { x, z } = target
    const radial = Math.hypot(x, z)
    if (phase === 'ready' && holding) {
      board.cutter.position.set(clamp(x, -2.45, 2.45), 0.462, clamp(z, -1.38, 2.95))
      if (radial <= 0.966) {
        recipe.angle = radial > 0.14 ? Math.atan2(z, x) : 0
        stage('rolling')
        say('Slice, slice!', 560)
      }
      return
    }
    if (phase !== 'prep' || choice < 0 || radial > 0.873 || key) return
    const px = x / Math.max(1, radial / 0.744),
      pz = z / Math.max(1, radial / 0.744)
    cursor.visible = true
    cursor.position.set(px, 0.301, pz)
    if (down) drag = true
    if (!drag) return
    if (recipe.toppings.length >= 40) {
      drag = false
      return say('Ready to cook!')
    }
    if (recipe.toppings.some(([, tx, tz]) => Math.hypot(tx - px, tz - pz) < (down ? 0.103 : 0.21)))
      return
    remember()
    recipe.toppings.push([choice, px, pz])
    pie.add(topping(recipe.toppings[recipe.toppings.length - 1], recipe.toppings.length - 1))
    say(
      ['Yum!', 'Ooh!', 'Nice!', 'More!'][recipe.toppings.length % 4],
      430 + recipe.toppings.length * 7,
    )
  }
  function release() {
    drag = false
  }
  function update(dt: number) {
    time += dt
    clock += dt
    talk = Math.max(0, talk - dt)
    board.animate(dt, time)
    if (phase === 'baking' && clock >= bakeTime) {
      fill(true)
      stage('ready')
      say('Grab the cutter!', 789)
    }
    const moving = phase === 'baking'
    const travel = moving
      ? T.MathUtils.smoothstep(clock, 0, 1.03) - T.MathUtils.smoothstep(clock, 2.38, bakeTime)
      : 0
    const lift = Math.sin(travel * Math.PI)
    const hot = moving && clock > 1 && clock < 2.42
    const { oven, cutter } = board
    const size = oven.scale.x
    pie.position.set(
      oven.position.x * travel,
      0.104 + 0.607 * lift + 0.059 * travel,
      travel * (oven.position.z + size * 0.969),
    )
    pie.scale.setScalar(1 - (1 - size * 0.417) * travel)
    pie.rotation.y = moving ? Math.PI * 2 * T.MathUtils.smoothstep(clock, 1, 2.38) : 0
    const carry = travel * (1 - travel) * 4
    const x = compact ? -0.84 : -1.135
    const z = compact ? -2.13 : -1.63
    const hop = Math.abs(Math.sin(time * 10)) * (talk + carry) * 0.131
    chef.position.set(x + travel * (compact ? 0.68 : 0.854), -0.08 + hop, z + 0.64 * carry)
    board.speech.mesh.position.x = (compact ? -0.164 : -0.014) - (compact ? 0.25 : 1.34) * travel
    chef.rotation.set(compact ? -0.36 : -0.128, 0.153 + travel * 0.982, 0.049 * Math.sin(time * 6))
    chef.scale.setScalar(compact ? 1.19 : 1.365)
    hands.forEach((h, i) => {
      h.position.set((i ? 1 : -1) * 0.317, 0.34 + hop + carry * 0.168, 0.281 + carry * 0.202)
      h.scale.setScalar(1.348)
    })
    if (moving) {
      chef.updateMatrix()
      grip.copy(hands[1].position).applyMatrix4(chef.matrix)
      peel.position.copy(pie.position).y -= 0.026
      peel.scale.set(1.055 * pie.scale.x, 0.052, 1.055 * pie.scale.x)
      handle.position.lerpVectors(grip, peel.position, 0.5)
      handle.scale.z = grip.distanceTo(peel.position)
      handle.lookAt(peel.getWorldPosition(target))
      handle.visible = peel.visible = clock > 0.105 && clock < bakeTime - 0.105
    }
    worker?.animate(time, talk, true, {
      talking: talk > 0,
      kiss: 0,
      mood: 'happy',
      eyesClosed: time % 3.2 > 3.11,
    })
    if (hot && reply !== 'Sizzle!') say('Sizzle!', 250)
    if (phase === 'ready' && !holding) {
      cutter.position
        .copy(board.wheel.position)
        .add(vec(-0.151, 0.242 + 0.038 * Math.sin(time * 5), 0))
      cutter.rotation.set(compact ? -0.82 : -0.32, 0, 0)
      board.steel.rotation.z = 0
    }
    const num = recipe.slices / 2
    const roll = phase === 'rolling' ? Math.min(num, clock / (0.104 + 0.4 / num)) : 0
    if (guide.visible)
      cuts.forEach((cut, i) => {
        cut.visible = i < num
        cut.rotation.y = -recipe.angle - (i * Math.PI) / num
        cut.position.y = i < roll ? 0.306 : 0.292
        cut.scale.z = i < roll ? 0.025 : 0.009
      })
    if (phase === 'rolling') {
      if (roll === num) {
        stage('cut')
        pieces.add(...pizzaSlices(recipe, 1))
        say('Serve ' + recipe.slices + '!', 940)
      } else {
        const pass = Math.floor(roll)
        const a = recipe.angle + (pass * Math.PI) / num
        const dx = Math.cos(roll * Math.PI)
        cutter.rotation.set(0, -a, 0)
        cutter.position.set(dx * Math.cos(a), 0.463, dx * Math.sin(a))
        board.steel.rotation.z = -dx * 4.6
      }
    }
    if (phase === 'cut') {
      const growth = 0.078 * T.MathUtils.smoothstep(clock, 0, 0.33)
      pieces.children.forEach((piece, i) => {
        const a = recipe.angle + ((i + 0.5) * Math.PI * 2) / recipe.slices
        piece.position.set((0.6 + growth) * Math.cos(a), 0, (0.6 + growth) * Math.sin(a))
      })
    }
  }
  function camera(aspect: number, xr: boolean) {
    const next = aspect < 1.16 && !xr
    if (compact !== next) {
      compact = next
      board.layout(compact)
      update(0)
    }
    const pitch = compact ? 1.069 : 0.824
    const range = compact ? 8.5 : 6.7
    const look = compact ? vec(0, 0.213, 0.804) : vec(0, 0.261, 0)
    const eye = xr
      ? vec(0, 2.32, 3.45)
      : look.clone().add(vec(0, range * Math.sin(pitch), range * Math.cos(pitch)))
    root.scale.setScalar(xr ? 0.277 : compact ? 0.402 : 0.546)
    root.position.set(0, 0.878, -0.12)
    board.speech.mesh.rotation.x = xr ? -0.332 : -pitch
    const half = compact ? Math.max(0.406, 0.234 / aspect) : Math.max(0.333, 0.547 / aspect)
    for (const v of [look, eye]) v.multiplyScalar(root.scale.x).add(root.position)
    return { eye, look, ride: true, fov: T.MathUtils.radToDeg(Math.atan(half) * 2) }
  }
  yield
  parent.add(root)
  return {
    start,
    leave: close,
    point,
    update,
    release,
    camera,
    get active() {
      return root.visible
    },
    get status() {
      return reply
    },
    target(r: T.Ray) {
      const t = position(r)
      const button = board.pick(ray)
      if (button) return button.node
      if (t && pie.visible && Math.hypot(target.x, target.z) <= 0.966) return pie
    },
    distance(r: T.Ray) {
      const t = position(r)
      const pick = board.pick(ray)
      if (pick) return pick.t * root.scale.x
      if (t) return t * root.scale.x
    },
  }
}
