import * as T from 'three'
import { createSprunki, createFigure, freeze } from './index'
import { packs } from './packs.mjs'
import { deluxe, deluxeFigure, prepareDeluxe } from './deluxe'
import { lineup, packFlags } from './lineup.mjs'

export type Pack = keyof typeof packs
export type CastPack = keyof typeof packFlags
type Rig = ReturnType<typeof createSprunki>
let dinosaurs: typeof import('./dinosaur') | undefined

async function prepareDinosaurs() {
  // Standalone tools may load this module without the launcher's build constants.
  if (typeof __GAME__ !== 'undefined' && (__GAME__ === 'vanilla' || __GAME__ === 'simon')) return
  dinosaurs ??= await import('./dinosaur')
}

// Keep model construction synchronous once a game starts, including mixed casts.
export async function preparePacks(mask: number) {
  await Promise.all([
    mask & packFlags.dino ? prepareDinosaurs() : undefined,
    mask & packFlags['oc-deluxe'] ? prepareDeluxe() : undefined,
  ])
}

export function dinosaurModels() {
  if (!dinosaurs) throw Error('Dinosaur models unavailable')
  return dinosaurs
}

const statues = new Map<string, T.Group>()
const localCards = deluxe?.map(({ number, name, color, part }, index) => ({
  id: 'oc-' + number,
  name,
  color,
  part,
  index,
  story: '',
  fact: '',
  source: '',
}))
function card(pack: CastPack, index: number) {
  const entry = pack === 'oc-deluxe' ? localCards?.[index] : packs[pack][index]
  if (!entry) throw Error('Character unavailable')
  return { ...entry, pack }
}

export function gameCast(mask: number, offset: number, custom: boolean) {
  const slots = lineup(mask, offset)
  return resources(
    slots[19].pack as CastPack,
    slots.map((s) => card(s.pack as CastPack, s.index)),
    custom,
  )
}

export function resources(key: CastPack, selection?: ReturnType<typeof card>[], custom = false) {
  const cards =
    selection ?? Array.from({ length: key === 'oc-deluxe' ? 45 : 20 }, (_, i) => card(key, i))
  const bossIndex = 19
  function performer(i: number, night: boolean): Rig {
    const { pack, index, id } = cards[i]
    if (pack === 'oc-deluxe' && deluxe) return deluxeFigure(deluxe[index], night)
    if (pack === 'sprunki') return createSprunki(id, night ? 2 : 1)
    const models = dinosaurModels()
    if (index === bossIndex) return models.meteorRig()
    return models.dinosaur(index, false, night)
  }
  function figure(i: number) {
    const { pack, id } = cards[i]
    if (pack === 'sprunki') return createFigure(id)
    if (!statues.has(id)) {
      const rig = performer(i, false)
      // Mark static OC visitors so they don't freeze mid-spin.
      const visitor = pack === 'oc-deluxe' ? { talking: false, kiss: 0 } : undefined
      rig.animate(0.3, 0.3, true, visitor)
      const body = freeze(rig.root)
      const h = new T.Box3().setFromObject(body).max.y
      body.scale.setScalar(Math.min(1.17, 0.65 / h))
      const group = new T.Group()
      group.add(body)
      statues.set(id, group)
    }
    return statues.get(id)!.clone()
  }
  const mixed = cards.some((c) => c.pack !== key)
  const signature = cards.map((c) => c.id).join(',')
  return {
    key,
    cards,
    mixed,
    custom,
    signature,
    performer,
    figure,
    bossIndex,
    boss: cards[bossIndex].name,
  }
}
