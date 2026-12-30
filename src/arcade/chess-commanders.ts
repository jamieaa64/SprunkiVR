import * as T from 'three'
import type { Color } from 'chess.js'
import { createCompanion, createHero } from '../characters'
import { bake, disk, group, type Hero } from './common'

function turnBadge(world: T.Group, stand: T.Group, color: Color) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const badge = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }))
  badge.name = color + ' clock'
  badge.scale.set(2.32, 0.77, 1)
  // Keep the label outside the platform even with the guest camera reversed.
  badge.renderOrder = 10
  badge.material.depthTest = false
  world.add(badge)
  const halo = new T.Mesh(new T.RingGeometry(1.2, 1.38, 48),
    new T.MeshBasicMaterial({ color: '#69ffd0', side: T.DoubleSide }))
  halo.rotation.x = -Math.PI / 2
  halo.position.y = 0.04
  stand.add(halo)
  let previous = ''
  return (seconds: number, portrait: boolean, turn?: Color) => {
    badge.position.copy(stand.position)
    if (portrait) badge.position.x *= -0.43
    badge.position.y += 0.38
    badge.center.y = portrait ? 0.5 : 2.36
    const active = turn === color
    halo.visible = active
    const clock = Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
    const label = (active ? '▶ ' : turn ? 'Zzz ' : '') + clock
    if (label === previous) return
    previous = label
    ctx.clearRect(0, 0, 384, 128)
    ctx.beginPath()
    ctx.roundRect(5, 8, 374, 112, 52)
    ctx.fillStyle = active ? '#69ffd0' : '#282044'
    ctx.fill()
    ctx.strokeStyle = active ? '#282044' : '#ded2ff'
    ctx.lineWidth = 8
    ctx.stroke()
    ctx.fillStyle = active ? '#202142' : '#ffffff'
    ctx.font = 'bold 75px system-ui'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, 192, 65, 326)
    map.needsUpdate = true
  }
}

// The commanders occupy separate viewing platforms. Their colour and army
// stay fixed even when the player turns the camera around the table.
export function commanders(world: T.Group, player: Hero) {
  const rex = createCompanion()
  const seats = (['w', 'b'] as const).map(color => {
    const white = color === 'w'
    const id = white ? player : player === 'E' ? 'J' : 'E'
    const stand = group(world)
    stand.name = id + ' commander'
    const trim = white ? '#ffb126' : '#975aff'
    const dais = group(stand)
    disk(dais, '#282044', 0, -0.47, 0, 1.16, 0.92)
    disk(dais, trim, 0, -0.16, 0, 1.19, 0.14)
    disk(dais, white ? '#fff6db' : '#432f6e', 0, -0.04, 0, 1.12, 0.13)
    bake(dais)
    const hero = createHero(id, false)
    stand.add(hero.root)
    hero.root.scale.setScalar(2.85)
    if (id === 'E') {
      hero.root.position.x = white ? 0.25 : -0.25
      rex.root.scale.setScalar(1.94)
      rex.root.rotation.y = white ? -0.48 : 0.48
      stand.add(rex.root)
    }
    return { id, stand, hero, color, clock: turnBadge(world, stand, color), sign: white ? 1 : -1 }
  })
  let leader: Color | undefined, started = -10, capture = false
  return {
    order(side: Color | undefined, time: number, duel = false) {
      leader = side
      started = time
      capture = duel
    },
    update(time: number, portrait: boolean, clocks: Record<Color, number>, turn?: Color, worried?: Color) {
      const elapsed = time - started
      for (const { id, stand, hero, color, sign, clock } of seats) {
        stand.position.set((portrait ? -1.95 : -5.75) * sign, 0.26, (portrait ? 6.03 : 1.95) * sign)
        clock(clocks[color], portrait, turn)
        const facing = Math.atan2(-stand.position.x, -stand.position.z)
        const command = leader === color && elapsed < 1.35
        const flinch = leader && leader !== color && capture && elapsed > 0.85 && elapsed < 1.85
          ? Math.sin((elapsed - 0.85) * Math.PI) : 0
        stand.rotation.y = facing + 0.12 * Math.sin(time * 1.36 + sign)
        hero.root.rotation.x = 0.035 + (command ? Math.sin(elapsed * 6) * 0.09 : 0)
        hero.root.position.y = 0.035 + 0.018 * Math.sin(time * 2 + sign)
        hero.animate(time, 0, command, command, color === worried || flinch > 0, flinch)
        if (id === 'E') {
          const hop = command ? Math.abs(Math.sin(elapsed * 7)) : 0
          rex.root.position.set(-0.69 * sign, 0.03 + 0.22 * hop, 0.36)
          rex.animate(time, hop)
        }
      }
    },
  }
}
