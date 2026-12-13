import * as T from 'three'
import { shadow, finishes } from './meadow'
import { shape } from './shape'
import { home } from './mix.mjs'
import { spring } from './physics.mjs'
import { makeTile } from './tile'
import { createSprunki } from './characters'
import { black, cast, synthCast } from './characters/catalog.mjs'

type PerformanceFrame = { dt: number; seconds: number; xr: boolean; night: boolean }

export function performer(scene: T.Scene, index: number, local: boolean) {
  const { id, name, part, color: tileColor } = (local ? cast : synthCast)[index] ?? black
  const root = new T.Group()
  scene.add(root)
  const bench = new T.Group()
  scene.add(bench)
  const { paint, setNight } = finishes()
  paint(
    shape(bench, '#438d5a', 0, -0.16, 0, 0.276, 0.28, 0.276, new T.CylinderGeometry(1, 1, 1, 48)),
    '#2f1b35',
  )
  paint(
    shape(bench, '#fff7d7', 0, -0.016, 0, 0.304, 0.048, 0.304, new T.CylinderGeometry(1, 1, 1, 48)),
    '#c04261',
    '#720f1b',
  )
  const pad = shape(bench, tileColor, 0, 0.004, 0, 0.28, 0.024, 0.28)
  const tile = makeTile(root, bench, index, local, tileColor)
  const contact = shadow(bench, 0, 0.031, 0, 0.49, 0.41)
  shadow(bench, 0, -0.071, 0, 0.9, 0.76)
  const label = document.createElement('button')
  label.className = 'name'
  label.textContent = name
  label.style.setProperty('--color', tileColor)
  label.title = name + ' · ' + part
  document.querySelector('#names')!.append(label)

  // Build each phase only when first placed. Keeping the two rigs under
  // one pivot preserves drag position, entrance scale and meadow movement.
  const body = new T.Group()
  root.add(body)
  const models = new Map<boolean, ReturnType<typeof createSprunki>>()
  let current: ReturnType<typeof createSprunki> | undefined
  const landing = spring()
  let lastSlot = -1
  let onStage = false
  let sinceChange = Infinity
  function animate(
    frame: PerformanceFrame,
    slot: number,
    focus: boolean,
    held: boolean,
    waiting: boolean,
    energy: number,
    walker?: { talking: boolean; kiss: number },
  ) {
    const active = slot !== home
    if (slot !== lastSlot) {
      landing.reset()
      if (slot >= 0 && lastSlot !== home) landing.kick(-4)
      lastSlot = slot
    }
    if (active !== onStage) {
      onStage = active
      sinceChange = 0
    }
    const progress = Math.min(1, sinceChange / 0.32)
    sinceChange += frame.dt
    pad.visible = !active
    contact.visible = !held
    if (label.classList.contains('waiting') !== waiting) label.classList.toggle('waiting', waiting)
    tile(active, held, focus, progress, waiting)
    body.visible = active
    if (!active) return

    // Lift from the pad with a brief overshoot. A move between two slots
    // leaves the voice running and never replays this entrance.
    const u = Math.max(0, (progress - 0.12) / 0.88) - 1
    const grow = 1 + 2.7 * u * u * u + 1.7 * u * u
    const compression = landing.step(frame.dt)
    body.scale.setScalar(Math.max(0.001, grow))
    body.scale.y *= 1 + compression
    body.scale.x *= 1 - compression * 0.5
    body.position.y = Math.sin(progress * Math.PI) * 0.055 + (focus && !held ? 0.014 : 0)
    const time = waiting || walker ? -1 : frame.seconds
    const amplitude = waiting || walker ? 0 : energy
    let model = models.get(frame.night)
    if (!model) {
      model = createSprunki(id, frame.night ? 2 : 1, local)
      models.set(frame.night, model)
    }
    if (current !== model) {
      body.clear()
      body.add(model.root)
      current = model
    }
    model.animate(time, amplitude, frame.xr, walker)
  }
  return { root, bench, label, animate, id, name, setNight }
}
