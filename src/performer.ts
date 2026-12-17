import * as T from 'three'
import { crowdGestures } from './characters/actions/gestures'
import { home } from './mix.mjs'
import { spring } from './physics.mjs'
import { packs } from './characters/packs.mjs'
import { resources } from './characters/resources'
import { deluxeFigure, type DeluxeCard } from './characters/deluxe'
import { makeTile } from './tile'
import { createSprunki } from './characters'
import { black, cast, synthCast } from './characters/catalog.mjs'

type PerformanceFrame = { dt: number; seconds: number; xr: boolean; night: boolean }

export function performer(scene: T.Scene, index: number, local: boolean, card?: DeluxeCard) {
  const {
    id,
    name,
    part,
    color: tileColor,
  } = card ? { ...card, id: 'oc-' + card.number } : ((local ? cast : synthCast)[index] ?? black)
  const root = new T.Group()
  scene.add(root)
  const bench = new T.Group()
  scene.add(bench)
  const tile = makeTile(root, bench, index, local, tileColor, card)
  const label = document.createElement('button')
  label.className = 'name'
  label.textContent = name
  label.style.setProperty('--color', tileColor)
  label.title = name + ' · ' + part
  document.querySelector('#names')!.append(label)

  let dino = false
  function setDinosaur(on: boolean) {
    const entry = packs.dino[index]
    if (!entry || on === dino) return
    dino = on
    label.textContent = on ? entry.name : name
    label.title = on ? entry.name + ' · ' + entry.part : name + ' · ' + part
    label.style.setProperty('--color', on ? entry.color : tileColor)
    tile.setDinosaur(on ? entry.color : undefined)
    lastSlot = home
    onStage = false
    sinceChange = Infinity
  }

  // Build each phase only when first placed. Keeping the two rigs under
  // one pivot preserves drag position, entrance scale and meadow movement.
  const body = new T.Group()
  root.add(body)
  const pose = new T.Group()
  body.add(pose)
  let gesture: ReturnType<typeof crowdGestures> | undefined
  const models = new Map<boolean | 'dino' | 'moon', ReturnType<typeof createSprunki>>()
  let current: ReturnType<typeof createSprunki> | undefined
  const landing = spring()
  let lastSlot = home
  let wasWaiting = false
  let smoothedEnergy = 0
  let onStage = false
  let sinceChange = Infinity
  function animate(
    frame: PerformanceFrame,
    slot: number,
    focus: boolean,
    held: boolean,
    waiting: boolean,
    energy: number,
    walker?: { talking: boolean; kiss: number; gesture: string; progress: number; face: number },
  ) {
    const active = slot !== home
    if (slot !== lastSlot) {
      smoothedEnergy = 0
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
    tile.update(active, held, focus, progress, waiting, frame.night)
    body.visible = active
    const move = !card && !held && !dino && walker?.gesture
    if (!move) gesture?.()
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
    const key = dino ? (frame.night ? 'moon' : 'dino') : frame.night
    let model = models.get(key)
    if (!model) {
      model = card
        ? deluxeFigure(card, frame.night)
        : local
          ? resources(dino ? 'dino' : 'sprunki').performer(index, frame.night)
          : createSprunki(id, 1, false)
      models.set(key, model)
    }
    if (current !== model) {
      if (current) pose.remove(current.root)
      pose.add(model.root)
      current = model
    }
    // Smooth the sampled loudness between headset frames. Keep costume
    // changes on the audio clock, with a faster attack for the daytime beats.
    if (time < 0 || (!frame.xr && !frame.night)) smoothedEnergy = amplitude
    else {
      const attack = frame.night ? 26 : 46
      const rate = amplitude > smoothedEnergy ? attack : attack / 2
      smoothedEnergy = T.MathUtils.damp(smoothedEnergy, amplitude, rate, frame.dt)
    }
    const expression =
      move === 'high five' && walker
        ? {
            talking: false,
            kiss: 0,
            mouth: 'grin' as const,
            mood: 'happy' as const,
            eyesClosed: walker.progress > 0.43 && walker.progress < 0.52,
          }
        : walker
    model.animate(time, smoothedEnergy, frame.xr, expression)
    if (move && walker) {
      gesture ??= crowdGestures(pose, tileColor, id)
      gesture(move, walker.progress, walker.face, root.rotation.y)
    }
  }
  return {
    root,
    releaseModels() {
      const roots = Array.from(models.values(), (model) => model.root)
      models.clear()
      current = undefined
      body.visible = false
      gesture?.()
      return roots
    },
    bench,
    label,
    animate,
    id,
    setDinosaur,
    get name() {
      return dino ? packs.dino[index].name : name
    },
    get tileColor() {
      return dino ? packs.dino[index].color : tileColor
    },
  }
}
