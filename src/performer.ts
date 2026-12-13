import * as T from 'three'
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
  const tile = makeTile(root, bench, index, local, tileColor)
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
  let lastSlot = home
  let wasWaiting = false
  let nightEnergy = 0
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
      nightEnergy = 0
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
    if (waiting !== wasWaiting) {
      label.classList.toggle('waiting', waiting)
      wasWaiting = waiting
    }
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
    // Preserve the onset but soften rapid changes in the sampled envelope.
    if (frame.night && time >= 0)
      nightEnergy = T.MathUtils.damp(nightEnergy, amplitude, amplitude > nightEnergy ? 26 : 13, frame.dt)
    else nightEnergy = 0
    model.animate(time, frame.night ? nightEnergy : amplitude, frame.xr, walker)
  }
  return { root, bench, label, animate, id, name, tileColor }
}
