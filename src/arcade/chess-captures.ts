import type { Group } from 'three'
import type { Move, PieceSymbol } from 'chess.js'
import { dayFigure } from '../characters/day'
import { nightFigure } from '../characters/phase'
import { musician } from '../characters/catalog.mjs'
import { bake, disk, group, vec } from './common'
import { costume } from './chess-costumes'
import { cast, place } from './chess-set'

// The capturing side owns the shelf. Reconcile from move history so undo,
// en passant, promoted pieces and rematches all use the same bookkeeping.
export function capturedPieces(world: Group, phaseAllowed: boolean) {
  const uniforms = new Map<string, ReturnType<typeof costume>>()
  function make(role: PieceSymbol, whiteShelf: boolean) {
    const name = cast[role]
    // The shelf belongs to the captor, but the base stays with the captured army.
    const white = !whiteShelf
    const root = group(world)
    const base = group(root)
    disk(base, white ? '#ffb126' : '#9959ff', 0, 0, 0, 0.343, 0.105)
    disk(base, white ? '#fff7dd' : '#392961', 0, 0.065, 0, 0.311, 0.07)
    bake(base)
    const rig = phaseAllowed ? nightFigure(musician(name).number - 1) : dayFigure(name)
    rig.root.position.y = 0.1
    const key = role + (white ? 'w' : 'b')
    let uniform = uniforms.get(key)
    if (!uniform) {
      uniform = costume(role, white)
      uniforms.set(key, uniform)
    }
    rig.root.add(uniform.outfit.clone(), uniform.weapon.clone())
    if (role !== 'p') {
      const hat = uniform.hat.clone()
      hat.name = 'Chess hat ' + role
      // Night rigs are built in millimetres. Fit the same costume to
      // the moving head in world units before scaling the whole captive.
      hat.scale.setScalar(1 / rig.head.getWorldScale(vec()).x)
      rig.head.add(hat)
    }
    root.add(rig.root)
    return { root, rig, name, whiteShelf, index: 0, arrival: -1, source: root.position.clone() }
  }
  const pool: ReturnType<typeof make>[] = []
  return {
    arrange(moves: Move[], t: number, last?: Move) {
      for (const p of pool) p.root.visible = false
      const count = { w: 0, b: 0 }
      for (const move of moves) {
        const name = cast[move.captured!], whiteShelf = move.color === 'w'
        let p = pool.find(a => !a.root.visible && a.name === name && a.whiteShelf === whiteShelf)
        if (!p) {
          p = make(move.captured!, whiteShelf)
          pool.push(p)
        }
        p.root.visible = true
        p.index = count[move.color]++
        if (move === last) {
          p.arrival = t
          p.source.copy(place(move.to))
        }
      }
    },
    update(t: number, portrait: boolean) {
      for (const { root, rig, index, whiteShelf, arrival, source } of pool) {
        if (!root.visible) continue
        const s = whiteShelf ? 1 : -1
        const lane = 5.02 + index % 3 * 0.63, row = Math.floor(index / 3) * 0.68
        const u = Math.min(1, (t - arrival) / 0.62)
        root.position.set((portrait ? row : -lane) * s, 0.28, (portrait ? lane : -row) * s)
        root.position.lerp(source, (1 - u) ** 2)
        root.position.y += 1.62 * Math.sin(Math.PI * u) + (1 - u) * 0.65
        root.rotation.y = (portrait ? whiteShelf ? Math.PI : 0 : s * 1.08) + 0.12 * Math.sin(t + index)
        root.scale.setScalar(0.84 * (1 - (1 - u) ** 3))
        rig.animate(t + index, 0.09 + 0.06 * Math.sin(t * 2 + index))
      }
    },
  }
}
