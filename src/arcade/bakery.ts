import * as T from 'three'
import { mitten } from '../characters/actions/gestures'
import { star } from '../characters/actions/festive'
import { group, vec, clamp, type Parts } from './common'
import { icingPad, shapes, type Brush } from './bakery-art'
import { wide, tall, counterArt } from './bakery-board'

// The counter has a static illustrated layer and a separate icing surface.
// Only dirty textures upload. The baker and the delivery move independently.
export function bakery(parent: T.Group, sound: Parts['sound'], greet: () => void) {
  const root = group(parent)
  root.name = 'Decorating counter'
  root.visible = false
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')!
  const pad = icingPad()
  function surface(image: HTMLCanvasElement, name: string) {
    const map = new T.CanvasTexture(image)
    map.colorSpace = T.SRGBColorSpace
    map.generateMipmaps = false
    map.minFilter = T.LinearFilter
    const mesh = new T.Mesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ map, transparent: true, fog: false, alphaTest: 0.04 }),
    )
    mesh.name = name
    root.add(mesh)
    return mesh
  }
  const counter = surface(canvas, 'Bakery tools'),
    treat = surface(pad.surface, 'My treat')
  counter.renderOrder = 12
  treat.renderOrder = 13
  const baker = group(root)
  baker.name = 'Baker'
  const actor = group(baker)
  const hands = [mitten(baker, '#fe5777', -1), mitten(baker, '#fe5777', 1)]
  const sparks = Array.from({ length: 12 }, () => star(root, 0, 0, 0, 1))
  const brush: Brush = { colour: 4, size: 32, topping: -1 }
  const eye = vec(0, 1.52, 3.17)
  const eyeOnBoard = vec()
  let layout = wide,
    reply = '',
    sent = 0,
    excited = 0,
    talk = 0,
    done = 0,
    dirty = false
  let focusX = 0,
    focusY = 0,
    drawing = false,
    time = 0,
    worker: ReturnType<Parts['pack']['performer']> | undefined,
    workerKey = ''
  let controls: ReturnType<typeof counterArt> = []
  function refresh() {
    if (canvas.width !== layout.w) {
      counter.material.map!.dispose()
      canvas.width = layout.w
      canvas.height = layout.h
    }
    counter.scale.set(layout.w, layout.h, 1)
    controls = counterArt(pen, layout, pad.shape, brush, reply, sent)
    counter.material.map!.needsUpdate = true
  }
  function react(text: string, hz: number, cheer = false) {
    excited = cheer ? 1.4 : 0.64
    reply = text
    if (talk <= 0 || cheer) {
      talk = cheer ? 1.25 : 0.4
      sound(hz, hz * 1.39, cheer ? 0.27 : 0.12)
    }
  }
  function start(pack: Parts['pack'], index: number) {
    // City crowds use frozen figures. Give just the baker a live face and jaw.
    const key = pack.key + index
    if (!worker || workerKey !== key) {
      workerKey = key
      worker = pack.performer(index, false)
      worker.animate(0, 0, true, { talking: false, kiss: 0 })
      actor.clear()
      worker.root.updateMatrixWorld(true)
      const bounds = new T.Box3().setFromObject(worker.root)
      actor.add(worker.root)
      const size = bounds.getSize(vec())
      const scale = 1 / Math.max(size.y, size.x, 0.1)
      actor.scale.setScalar(scale)
      actor.position.y = -bounds.min.y * scale
    }
    root.visible = true
    time = sent = done = 0
    focusX = focusY = 0
    drawing = false
    pad.reset(-1)
    Object.assign(brush, { colour: 4, size: 32, topping: -1 })
    dirty = true
    reply = 'Hi, chef!'
    excited = 1
    talk = 0.8
    refresh()
    greet()
  }
  function release() {
    drawing = false
    pad.stop()
  }
  function action(id: string) {
    if (id === 'back') {
      root.visible = false
      release()
      return
    }
    if (sent) return
    if (id === 'send') {
      if (!pad.decorated) {
        react('Add icing!', 395)
        refresh()
        return
      }
      sent = 1.65
      done++
      react('Yummy!', 587, true)
    } else if (id === 'undo' || id === 'clear') {
      if (id === 'undo') pad.undo()
      else pad.reset()
      dirty = true
      react('Your turn!', 390)
    } else if (id === 'small' || id === 'big' || id.startsWith('colour')) {
      if (id.startsWith('colour')) brush.colour = Number(id.slice(6))
      else brush.size = id === 'small' ? 12 : 32
      brush.topping = -1
      react('Swirl it!', 430 + brush.colour * 29)
    } else if (id.startsWith('sweet')) {
      brush.topping = Number(id.slice(5))
      react('Tap to add!', 570)
    } else {
      const next = id === 'cupcake' ? -1 : id === 'biscuit' ? Math.max(0, pad.shape) : shapes.indexOf(id)
      if (next !== pad.shape) {
        pad.reset(next)
        dirty = true
      }
      react(next < 0 ? 'Cupcake!' : shapes[next] + '!', 462)
    }
    refresh()
  }
  const local = new T.Ray(),
    inverse = new T.Matrix4(),
    pointOnBoard = vec(),
    plane = new T.Plane(vec(0, 0, 1), 0)
  function aim(ray: T.Ray) {
    root.updateMatrix()
    local.copy(ray).applyMatrix4(inverse.copy(root.matrix).invert())
    return local.intersectPlane(plane, pointOnBoard)
  }
  function point(ray: T.Ray, down: boolean) {
    const p = aim(ray)
    if (!p) return
    const { w, h, plateX, plateY, r } = layout
    const x = p.x + w / 2,
      y = h / 2 - p.y
    if (down) {
      release()
      const button = controls.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
      if (button) return action(button.id)
    }
    if (sent || (!down && !drawing)) return
    const px = ((x - plateX) * 310) / r,
      py = ((y - plateY) * 310) / r + (pad.shape < 0 ? 49 : 0)
    focusX = clamp(px / 270, -1, 1)
    focusY = clamp(py / 270, -1, 1)
    if (!pad.paint(px, py, down ? brush : undefined)) return
    drawing = dirty = true
    if (down || talk <= 0) {
      const previous = reply
      react(
        brush.topping < 0
          ? 'Ooh!'
          : ['Rainbow!', 'Cherry!', 'Choc!', 'Love it!', 'A star!', 'Pretty!'][brush.topping],
        520 + Math.round(120 * (1 - focusY)),
      )
      if (previous !== reply) refresh()
      talk = 0.79
    }
  }
  function update(dt: number) {
    time += dt
    talk -= dt
    excited = Math.max(0, excited - dt)
    if (sent > 0) {
      const prev = sent
      sent = Math.max(0, sent - dt)
      if (prev > 1.37 && sent <= 1.37) sound(740, 1047, 0.21)
      if (prev > 1.1 && sent <= 1.1) sound(988, 1568, 0.35)
      if (!sent) {
        pad.reset()
        dirty = true
        reply = 'Sent! ×' + done
        refresh()
      }
    }
    if (dirty) {
      treat.material.map!.needsUpdate = true
      dirty = false
    }
    const { w, h, workerX, workerY, workerSize, plateX, plateY, r } = layout
    const energy = Math.min(1, excited * 2.4),
      bounce = Math.abs(Math.sin(time * 9)) * energy
    worker?.animate(time, energy * 0.65, true, {
      kiss: 0,
      talking: talk > 0,
      mood: 'happy',
      mouth: sent ? 'grin' : talk > 0 ? undefined : 'smile',
      eyesClosed: time % 3.6 > 3.49,
    })
    // Bring the 3D helper in front of the board along the viewer's line of sight.
    // Keeping the projected feet fixed avoids covering the speech bubble on narrow screens.
    const jump = bounce * (sent ? 20 : 9)
    const lift = 94 / Math.max(eyeOnBoard.z, 500)
    baker.position.set(workerX - w / 2, h / 2 - workerY + jump, 0).lerp(eyeOnBoard, lift)
    baker.scale.setScalar(workerSize * (1 - lift) * (1 + bounce * 0.04))
    const turn = Math.atan2(w / 2 - workerX, eyeOnBoard.z) + (drawing ? 0.46 : 0.12) + focusX * 0.13
    baker.rotation.y = T.MathUtils.damp(baker.rotation.y, turn, 10, dt)
    baker.rotation.x = T.MathUtils.damp(
      baker.rotation.x,
      (drawing ? 0.23 : 0.07) + focusY * 0.12,
      10,
      dt,
    )
    baker.rotation.z = 0.049 * Math.sin(time * 4) + 0.085 * energy * Math.sin(time * 12)
    hands.forEach((m, i) => {
      m.scale.setScalar(1.34)
      m.position.set(
        (i ? 1 : -1) * (0.39 - (sent ? 0.23 * bounce : 0)),
        0.27 + energy * (0.22 + 0.16 * Math.sin(time * 15 + i)),
        0.26,
      )
    })
    const t = sent ? T.MathUtils.smoothstep(1.65 - sent, 0.13, 1.12) : 0
    treat.position.set(
      T.MathUtils.lerp(plateX, workerX, t) - w / 2,
      h / 2 -
        T.MathUtils.lerp(plateY - (pad.shape < 0 ? (49 * r) / 310 : 0), workerY - 45, t) +
        Math.sin(t * Math.PI) * 107,
      1,
    )
    treat.scale.setScalar(((680 * r) / 310) * (1 - 0.94 * t))
    treat.visible = t < 0.99
    sparks.forEach((m, i) => {
      m.visible = !!sent
      if (!sent) return
      const theta = (i * Math.PI) / 6 + time
      const radius = r * (0.8 + 0.22 * Math.sin(time * 6 + i))
      m.position.set(
        plateX - w / 2 + radius * Math.sin(theta),
        h / 2 - plateY + radius * Math.cos(theta),
        25,
      )
      m.rotation.y = time * 4 + i
      m.scale.setScalar((14 + 6 * Math.sin(i + time * 10)) * Math.min(1, sent * 4))
    })
  }
  function camera(aspect: number, xr: boolean) {
    const next = aspect < 1 && !xr ? tall : wide
    const rotated = next !== layout
    if (rotated) {
      release()
      layout = next
      refresh()
    }
    const half = Math.tan(T.MathUtils.degToRad(29))
    const margin = xr ? 0 : clamp(70 / innerHeight, 0.08, 0.19)
    const unit = xr
      ? 1.53 / layout.w
      : 2 * half * Math.min((1 - margin - 0.025) / layout.h, (aspect * 0.978) / layout.w)
    root.scale.setScalar(unit)
    root.position.set(eye.x, eye.y - (xr ? 0.45 : margin * half), eye.z - (xr ? 1.41 : 1))
    root.rotation.x = xr ? -0.3 : 0
    eyeOnBoard
      .copy(eye)
      .sub(root.position)
      .applyAxisAngle(vec(1, 0, 0), -root.rotation.x)
      .divideScalar(unit)
    if (rotated) update(0)
    return { eye: eye.clone(), look: eye.clone().add(vec(0, 0, -1)), ride: true, fov: 58 }
  }
  return {
    start,
    update,
    point,
    release,
    camera,
    get status() {
      return reply
    },
    get active() {
      return root.visible
    },
    distance(ray: T.Ray) {
      const p = aim(ray)
      if (!p || Math.abs(p.x) > layout.w / 2 || Math.abs(p.y) > layout.h / 2) return
      return ray.origin.distanceTo(p.applyMatrix4(root.matrix))
    },
  }
}
