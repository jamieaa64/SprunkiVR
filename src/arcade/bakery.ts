import { finish } from './idle-work'
import * as T from 'three'
import { mitten } from '../characters/actions/gestures'
import { star } from '../characters/actions/festive'
import { group, vec, clamp, type Parts } from './common'
import { shapes, cookieTop } from './bakery-art'
import { eating, servingTime } from './bakery-eating'
import { counter } from './bakery-board'
import { buildPastry, type Brush } from './bakery-icing'

export function bakery(...args: Parameters<typeof buildBakery>) {
  return finish(buildBakery(...args))
}

export function* buildBakery(
  parent: T.Group,
  sound: Parts['sound'],
  greet: () => void,
  crunch: () => void,
  stock: (recipe: string) => void,
) {
  const root = new T.Group()
  root.name = 'Decorating counter'
  root.visible = false
  const tools = yield* counter(root)
  yield
  const cake = yield* buildPastry(root, tools.candies)
  const meal = eating(root, crunch)
  const baker = group(root),
    actor = group(baker)
  baker.name = 'Baker'
  const hands = [mitten(baker, '#fe5777', -1), mitten(baker, '#fe5777', 1)]
  const sparks = Array.from({ length: 12 }, () => star(root, 0, 0, 0, 1))
  const brush: Brush = { colour: 4, radius: 0.134, topping: -1 }
  let firstVisit = true
  let worker: ReturnType<Parts['pack']['performer']> | undefined,
    workerKey = ''
  let time = 0,
    reply = '',
    sent = 0,
    excited = 0,
    talk = 0,
    done = 0
  let focusX = 0,
    focusZ = 0,
    drawing = false,
    compact = false
  let scooping = false
  let held = -1,
    press = 0,
    overDough = false,
    dragging = false
  const hidden: T.Object3D[] = []
  const ray = new T.Ray(),
    inverse = new T.Matrix4(),
    cursor = vec()
  const icingCursor = new T.Mesh(
    new T.TorusGeometry(1, 0.042, 6, 40),
    new T.MeshBasicMaterial({ color: '#fffdf1' }),
  )
  icingCursor.rotation.x = -Math.PI / 2
  root.add(icingCursor)
  function highlight() {
    tools.highlight(brush.colour, brush.topping, brush.radius > 0.1)
  }
  function say(text: string) {
    if (text === reply) return
    reply = text
    tools.speech.write(text)
  }
  function react(text: string, hz: number, cheer = false) {
    excited = cheer ? 1.4 : 0.64
    say(text)
    if (talk <= 0 || cheer) {
      talk = cheer ? 1.25 : 0.4
      sound(hz, hz * 1.39, cheer ? 0.27 : 0.12)
    }
  }
  function putAway() {
    held = -1
    press = 0
    overDough = dragging = false
    tools.hold(-1)
  }
  function start(pack: Parts['pack'], index: number, room: T.Group) {
    // Pause the room's crowd while its assigned baker works at the counter.
    room.traverse((node) => {
      if (
        node.visible &&
        (node.name.startsWith('House resident ') ||
          node.name === 'Help wanted sign' ||
          node.name === 'Cupcake stall' ||
          node.name === 'Bakery emblem')
      ) {
        hidden.push(node)
        node.visible = false
      }
    })
    const key = pack.cards[index].id
    if (!worker || workerKey !== key) {
      workerKey = key
      worker = pack.performer(index, false)
      worker.animate(0, 0, true, { talking: false, kiss: 0 })
      actor.clear()
      const bounds = new T.Box3().setFromObject(worker.root)
      actor.add(worker.root)
      const size = bounds.getSize(vec())
      const scale = 1 / Math.max(size.y, size.x, 0.1)
      actor.scale.setScalar(scale)
      actor.position.y = -bounds.min.y * scale
    }
    root.visible = true
    time = sent = done = focusX = focusZ = 0
    scooping = icingCursor.visible = drawing = false
    putAway()
    // buildPastry() has already prepared a blank cupcake on the first visit.
    if (!firstVisit) cake.reset(-1)
    firstVisit = false
    Object.assign(brush, { colour: 4, radius: 0.134, topping: -1 })
    tools.layout(compact)
    highlight()
    tools.hover('')
    meal.update(servingTime)
    say('Hello!')
    excited = 1
    talk = 1.05
    greet()
    update(0)
  }
  function action(id: string) {
    if (id === 'back') {
      root.visible = false
      hidden.splice(0).forEach((node) => (node.visible = true))
      return
    }
    if (sent || press) return
    putAway()
    icingCursor.visible = false
    if (id.startsWith('cut')) {
      held = Number(id.slice(3))
      tools.hold(held)
      dragging = true
      react('Press here!', 485)
    } else if (id === 'send') {
      if (!cake.decorated) {
        react('Add icing!', 395)
        return
      }
      stock(cake.recipe())
      meal.start(cake.root)
      sent = servingTime
      done++
      react('Yummy!', 587, true)
    } else if (id === 'undo' || id === 'clear') {
      if (id === 'undo') cake.revert()
      else cake.reset()
      react('Your turn!', 390)
    } else if (id === 'small' || id === 'big' || id.startsWith('colour')) {
      if (id.startsWith('colour')) brush.colour = Number(id.slice(6))
      else brush.radius = id === 'small' ? 0.065 : 0.134
      brush.topping = -1
      react('Swirl it!', 430 + brush.colour * 29)
    } else if (id.startsWith('sweet')) {
      brush.topping = Number(id.slice(5))
      react('Tap to add!', 570)
    } else if (id === 'biscuit' || id === 'cupcake') {
      const next = id === 'cupcake' ? -1 : Math.max(0, cake.shape)
      cake.reshape(next)
      react(next < 0 ? 'Cupcake!' : 'Pick a cutter!', 462)
    }
    highlight()
  }
  function local(r: T.Ray) {
    root.updateMatrix()
    return ray.copy(r).applyMatrix4(inverse.copy(root.matrix).invert())
  }
  function release() {
    scooping = drawing = false
    cake.stop()
    if (held < 0 || press || !dragging) return
    dragging = false
    if (overDough) {
      press = 0.56
      tools.hand.position.set(0, cake.shape < 0 ? 0.98 : 0.56, 0)
      react('Cut!', 365)
    } else {
      tools.hand.position.set(0, cake.shape < 0 ? 0.98 : 0.48, 0)
      tools.hand.scale.setScalar(1)
    }
  }
  function point(r: T.Ray, down: boolean) {
    local(r)
    const button = tools.pick(ray)
    tools.hover(!drawing && !dragging ? (button?.id ?? '') : '')
    if (down) {
      if (button && !drawing) {
        action(button.id)
        // A player can tap a dish and then the cake, or drag straight across.
        scooping = button.id.startsWith('colour') || button.id.startsWith('sweet')
        return
      }
    }
    if (sent || press) return
    const hit = cake.hit(ray)
    if (held >= 0) {
      if (down) dragging = true
      if (!dragging) return
      const y = cake.shape < 0 ? 0.83 : cookieTop
      if (ray.direction.y >= -0.03) {
        overDough = false
        return
      }
      ray.at((y - ray.origin.y) / ray.direction.y, cursor)
      overDough = !!hit || Math.hypot(cursor.x, cursor.z) < 0.99
      const scale = overDough ? 1 : clamp(1.68 - Math.hypot(cursor.x, cursor.z) * 0.66, 0.37, 1)
      tools.hand.scale.setScalar(scale)
      if (overDough) tools.hand.position.set(0, y + 0.15, 0)
      else {
        const h = 0.23 + (y - 0.08) * scale
        ray.at((h - ray.origin.y) / ray.direction.y, cursor)
        tools.hand.position.set(clamp(cursor.x, -2.22, 2.22), h, clamp(cursor.z, -2, 1.5))
      }
      return
    }
    icingCursor.visible = !!hit && brush.topping < 0
    if (!hit) {
      // Do not bridge a gap across the cut-out of a star or heart.
      if (drawing) cake.breakLine()
      return
    }
    focusX = hit.x
    focusZ = hit.z
    if (down || scooping) drawing = true
    if (drawing && cake.paint(hit.x, hit.z, brush) && (down || talk <= 0)) {
      react(
        brush.topping < 0
          ? 'Ooh!'
          : ['Rainbow!', 'Cherry!', 'Choc!', 'Love it!', 'A star!', 'Pretty!'][brush.topping],
        520 + Math.round(110 * (1 - focusZ)),
      )
      talk = 0.79
    }
    icingCursor.scale.setScalar(brush.radius)
    icingCursor.position.set(hit.x, cake.height(hit.x, hit.z) + 0.016, hit.z)
  }
  function update(dt: number) {
    tools.animate(dt)
    time += dt
    talk -= dt
    excited = Math.max(0, excited - dt)
    if (press) {
      tools.hand.scale.setScalar(1)
      const prev = press
      press = Math.max(0, press - dt)
      const t = 1 - press / 0.56
      const extra = cake.shape < 0 ? 0.42 * (1 - T.MathUtils.smoothstep(t, 0, 0.42)) : 0
      tools.hand.position.y = 0.56 + extra - 0.4 * Math.sin(t * Math.PI)
      if (prev > 0.32 && press <= 0.32) {
        cake.reshape(held)
        sound(276, 610, 0.16)
        say(shapes[held] + '!')
      }
      if (!press) putAway()
    }
    if (sent) {
      const prev = sent
      sent = Math.max(0, sent - dt)
      if (prev > servingTime - 0.33 && sent <= servingTime - 0.33) sound(740, 1047, 0.21)
      if (!sent) {
        cake.reset()
        say('Sent! ×' + done)
      }
    }
    const elapsed = servingTime - sent
    const chomp = sent ? meal.update(elapsed) : 0
    if (!sent && meal.root.visible) meal.update(servingTime)
    cake.flush()
    const energy = Math.min(1, excited * 2.4),
      bounce = Math.abs(Math.sin(time * 9)) * energy
    worker?.animate(time, energy * 0.65, true, {
      kiss: 0,
      talking: talk > 0,
      mood: 'happy',
      mouth: sent ? (chomp > 0.45 ? 'smile' : 'round') : talk > 0 ? undefined : 'smile',
      eyesClosed: chomp > 0.55 || time % 3.6 > 3.49,
    })
    const x = compact ? -0.983 : -0.99,
      z = compact ? -2.73 : -1.67
    baker.position.set(x, -0.18 + (sent ? chomp * 0.093 : bounce * 0.107), z)
    baker.scale.setScalar((compact ? 1.21 : 1.41) * (1 + bounce * 0.04))
    const look = drawing || held >= 0
    baker.rotation.y = T.MathUtils.damp(
      baker.rotation.y,
      look ? Math.atan2(focusX - x, focusZ - z) : 0.15,
      10,
      dt,
    )
    baker.rotation.x = T.MathUtils.damp(
      baker.rotation.x,
      sent ? 0.16 - 0.21 * chomp : look ? 0.31 : -0.07,
      10,
      dt,
    )
    baker.rotation.z = 0.046 * Math.sin(time * 4) + 0.079 * energy * Math.sin(time * 12)
    hands.forEach((m, i) => {
      m.scale.setScalar(1.27)
      m.position.set(
        (i ? 1 : -1) * (sent ? 0.232 : 0.355),
        sent ? 0.409 + chomp * 0.06 : 0.32 + energy * (0.18 + 0.12 * Math.sin(time * 15 + i)),
        sent ? 0.49 : 0.265,
      )
    })
    cake.root.visible = !sent
    if (sent) {
      const t = T.MathUtils.smoothstep(elapsed, 0, 0.73)
      const lift = Math.sin(t * Math.PI)
      meal.root.position.set(
        (x + 0.11) * t,
        (0.36 + 0.1 * chomp) * t + lift * 1.07,
        (z + 0.86 - 0.16 * chomp) * t,
      )
      meal.root.scale.setScalar(1 - t * 0.65)
      meal.root.rotation.set(0.24 * t, 0, -0.14 * lift + 0.08 * chomp)
    }
    sparks.forEach((m, i) => {
      m.visible = !!sent
      if (!sent) return
      const theta = (i * Math.PI) / 6 + time,
        radius = 0.94 + 0.17 * Math.sin(time * 6 + i)
      m.position.set(
        radius * Math.sin(theta),
        0.7 + 0.5 * Math.sin(i + time * 5),
        radius * Math.cos(theta),
      )
      m.rotation.y = time * 4 + i
      m.scale.setScalar((0.066 + 0.024 * Math.sin(i + time * 10)) * Math.min(1, sent * 4))
    })
  }
  function camera(aspect: number, xr: boolean) {
    const next = aspect < 1.14 && !xr
    if (compact !== next) {
      compact = next
      tools.layout(compact)
      highlight()
      update(0)
    }
    root.scale.setScalar(xr ? 0.277 : compact ? 0.407 : 0.583)
    root.position.set(0, 0.878, -0.12)
    const pitch = compact ? 1.012 : 0.69,
      d = compact ? 7.4 : 5.2
    const look = compact ? vec(0, 0.24, 0.62) : vec(0, 0.411, 0)
    const eye = xr
      ? vec(0, 2.32, 3.45)
      : look.clone().add(vec(0, d * Math.sin(pitch), d * Math.cos(pitch)))
    tools.speech.mesh.rotation.x = xr ? -0.245 : -pitch
    const half = compact ? Math.max(0.446, 0.252 / aspect) : Math.max(0.356, 0.625 / aspect)
    for (const v of [eye, look]) v.multiplyScalar(root.scale.x).add(root.position)
    return { eye, look, ride: true, fov: T.MathUtils.radToDeg(Math.atan(half) * 2) }
  }
  yield
  parent.add(root)
  return {
    start,
    leave: () => action('back'),
    point,
    update,
    release,
    camera,
    get status() {
      return reply
    },
    get active() {
      return root.visible
    },
    target(r: T.Ray) {
      local(r)
      const button = tools.pick(ray)
      if (button) return button.node
      if (!sent && !press && cake.hit(ray)) return cake.root
    },
    distance(r: T.Ray) {
      local(r)
      const button = tools.pick(ray)
      if (button) return button.t * root.scale.x
      const hit = cake.hit(ray)
      if (hit) return ray.origin.distanceTo(hit) * root.scale.x
      if (ray.direction.y < -0.02) return (-ray.origin.y / ray.direction.y) * root.scale.x
    },
  }
}
