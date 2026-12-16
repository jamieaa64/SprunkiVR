import * as T from 'three'
import { mergedShapes } from '../shape'
import { musician, black } from './catalog.mjs'
import { visitor, littleRex } from './friends'
import { EyePaint } from './eyes'
import { dayFigure, type Walker } from './day'
import { nightFigure } from './phase'
export {
  band,
  cast,
  black,
  visitors,
  characters,
  relationships,
  character,
  musician,
  iconURL,
  soundURL,
} from './catalog.mjs'
export type Hero = 'E' | 'J'

// No scene, labels, input, audio or placement state. Add the returned root to
// any mode. Each call owns its joints, even if two modes show the same actor.
export function createSprunki(id: string, phase: 1 | 2 = 1, original = true) {
  const role = musician(id)
  if (phase === 1) {
    if (role === black) throw RangeError('Mr Black’s daytime form is reserved for Meadow Hop')
    return dayFigure(id, original)
  }
  const rig = nightFigure(role.number - 1)
  return {
    root: rig.root,
    animate(time: number, energy: number, xr = false, walker?: Walker, pitch = xr ? -0.22 : -0.34) {
      rig.animate(time, energy, pitch, walker?.talking)
    },
  }
}

export function createHero(who: Hero, lightSticks = true) {
  const root = new T.Group()
  return { root, animate: visitor(root, who === 'E', lightSticks) }
}
export function createCompanion() {
  const root = new T.Group()
  return { root, animate: littleRex(root) }
}

export function createPortrait(id: string, seconds: number, original = true) {
  if (musician(id) === black) throw RangeError('Mr Black has no daytime portrait')
  const rig = dayFigure(id, original)
  rig.animate(seconds, 0.7, true)
  rig.head.rotation.x = 0
  return rig.root
}

// Small non-singing crowd members have a fixed pose. Bake just the visible
// parts once per character, preserving the painted eyes and the CRT display.
const figures = new Map<string, T.Group>()
export function freeze(root: T.Group) {
  const result = new T.Group()
  root.updateMatrixWorld()
  const pieces: T.Mesh[] = []
  root.traverseVisible((node) => {
    if (!(node instanceof T.Mesh)) return
    if (node.material.map || node.material instanceof EyePaint) {
      const part = node.clone(false)
      node.matrixWorld.decompose(part.position, part.quaternion, part.scale)
      result.add(part)
      return
    }
    pieces.push(node)
  })
  result.add(mergedShapes(pieces, 'world'))
  return result
}

export function createFigure(id: string) {
  if (!figures.has(id)) {
    const entry = musician(id)
    if (entry === black) throw RangeError('Mr Black is reserved for Phase 2')
    const rig = dayFigure(id)
    const time = id === 'computer' ? -1 : 0.12 + 0.14 * ((entry.number - 1) % 5)
    rig.animate(time, 0.7, true, { talking: false, kiss: 0 })
    rig.head.rotation.x = 0
    figures.set(id, freeze(rig.root))
  }
  return figures.get(id)!.clone()
}
