import * as T from 'three'
import { createSprunki, createFigure, freeze } from './index'
import { dinosaur } from './dinosaur'
import { meteorRig } from './meteor'
import { packs } from './packs.mjs'

export type Pack = keyof typeof packs
type Rig = ReturnType<typeof createSprunki>
const statues = new Map<number, T.Group>()
export function resources(key: Pack) {
  const cards = packs[key]
  const dino = key === 'dino'
  const bossIndex = cards.length - 1
  function performer(i: number, night: boolean): Rig {
    if (!dino) return createSprunki(cards[i].id, night ? 2 : 1)
    if (i === bossIndex) return meteorRig()
    return dinosaur(i, false, night)
  }
  function figure(i: number) {
    if (!dino) return createFigure(cards[i].id)
    if (!statues.has(i)) {
      const rig = dinosaur(i)
      rig.animate(0.3, 0.3, true)
      const body = freeze(rig.root)
      const h = new T.Box3().setFromObject(body).max.y
      body.scale.setScalar(Math.min(1.17, 0.65 / h))
      const group = new T.Group()
      group.add(body)
      statues.set(i, group)
    }
    return statues.get(i)!.clone()
  }
  return { key, cards, performer, figure, bossIndex, boss: cards[bossIndex].name }
}
