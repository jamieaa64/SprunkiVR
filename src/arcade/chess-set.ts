import * as T from 'three'
import type { Color, PieceSymbol } from 'chess.js'
import { createCompanion, createHero, createSprunki } from '../characters'
import { bake, ball, box, cone, disk, group, pine, vec, type Hero } from './common'

const gold = '#ffb824', ink = '#282044'
const cast = { k: 'oren', q: 'pinki', r: 'fun-bot', b: 'jevin', p: 'sky' }
const symbols = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
export function place(square: string) {
  return vec(square.charCodeAt(0) - 100.5, 0, 4.5 - Number(square[1]))
}
export function squareAt(x: number, z: number) {
  return x >= -4 && x < 4 && z >= -4 && z < 4
    ? 'abcdefgh'[Math.floor(x + 4)] + (4 - Math.floor(z)) : ''
}

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.1 })
}

// The border and coordinates share a single surface, leaving the whole
// playable area on the same plane as the controller and pointer hit test.
export function courtyard(world: T.Group) {
  const land = group(world)
  box(land, ink, 0, -0.29, 0, 8.78, 0.5, 8.78)
  box(land, gold, 0, -0.15, 0, 8.82, 0.1, 8.82)
  const surface = new T.Mesh(new T.PlaneGeometry(8.75, 8.75), paint(1792, 1792, c => {
    c.fillStyle = '#322651'
    c.fillRect(0, 0, 1792, 1792)
    c.strokeStyle = '#feb947'
    c.lineWidth = 9
    c.strokeRect(11, 11, 1770, 1770)
    c.strokeRect(70, 70, 1652, 1652)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 42px sans-serif'
    for (let i = 0; i < 8; i++) {
      c.fillStyle = '#fff0be'
      const mid = 179 + i * 204.8
      for (const edge of [43, 1749]) {
        c.fillText('ABCDEFGH'[i], mid, edge)
        c.fillText(String(8 - i), edge, mid)
      }
      for (let j = 0; j < 8; j++) {
        c.fillStyle = (i + j) % 2 ? '#598498' : '#fff0cb'
        c.fillRect(77 + i * 204.8, 77 + j * 204.8, 204, 204)
      }
    }
  }))
  surface.rotation.x = -Math.PI / 2
  world.add(surface)
  // A miniature tournament garden, with opposite team colours on the turrets.
  box(land, '#60c696', 0, -1, 0, 68, 0.35, 68)
  for (const s of [-1, 1]) {
    box(land, '#41b8de', 7.9 * s, -0.82, 0, 2.3, 0.05, 28)
    for (let i = -8; i <= 8; i++) {
      const x = s * (5.8 + Math.cos(i * 3) * 0.24)
      ball(land, i % 2 ? '#34a871' : '#319787', x, -0.76, i, 0.88, 0.61, 0.92)
      ball(land, '#84d44b', x, -0.49, i, 0.65, 0.46, 0.74)
      for (let k = -1; k < 2; k++)
        ball(land, k ? '#fff5d3' : '#ff819a', x + k * 0.32, -0.03, i + k * 0.23, 0.09)
      pine(land, s * (10.4 + Math.sin(i * 2)), -0.82, i * 1.5, 1.6 + Math.cos(i))
      box(land, '#8feafa', s * (7.9 + Math.sin(i) * 0.58), -0.77, i, 0.44, 0.02, 0.09)
    }
    for (const z of [-4.95, 4.95]) {
      const x = 5.75 * s
      disk(land, '#bfa6cf', x, -0.24, z, 0.76, 1.3)
      disk(land, '#fff2da', x, 0.46, z, 0.85, 0.28)
      for (let i = 0; i < 8; i++)
        box(land, '#fff2da', x + Math.sin(i * Math.PI / 4) * 0.71, 0.69,
          z + Math.cos(i * Math.PI / 4) * 0.71, 0.27, 0.23, 0.27)
      cone(land, z < 0 ? '#7250bd' : '#ec586b', x, 1.02, z, 0.64, 1.32)
      ball(land, gold, x, 1.71, z, 0.13)
    }
    for (let i = -5; i <= 5; i++) {
      ball(land, '#319578', i, -0.64, 6 * s, 0.88, 0.69, 0.93)
      ball(land, '#96d952', i, -0.44, 6 * s, 0.78, 0.61, 0.73)
      pine(land, i * 1.5, -0.86, 8 * s, 1.2 + 0.4 * Math.cos(i * 2))
    }
  }
  bake(land)
}

export function crown(parent: T.Object3D, king: boolean) {
  const hat = group(parent, 0, king ? 0.637 : 0.6, 0.07)
  disk(hat, gold, 0, 0, 0, 0.134, 0.075)
  for (let i = 0; i < 6; i++) {
    const x = Math.sin(i * Math.PI / 3) * 0.109, z = Math.cos(i * Math.PI / 3) * 0.109
    cone(hat, gold, x, 0.062, z, 0.068, 0.13)
    ball(hat, king ? '#e73a52' : '#70fcff', x, 0.13, z, 0.025)
  }
  if (king) {
    box(hat, gold, 0, 0.14, 0, 0.04, 0.19, 0.04)
    box(hat, gold, 0, 0.18, 0, 0.125, 0.04, 0.04)
  }
  bake(hat)
}

export function chessSet(world: T.Group, who: Hero) {
  const badges = new Map<string, T.MeshBasicMaterial>()
  const plane = new T.PlaneGeometry(0.36, 0.36)
  const pool: ReturnType<typeof make>[] = []
  function make(type: PieceSymbol, color: Color) {
    const white = color === 'w'
    const knight = white ? who : who === 'E' ? 'J' : 'E'
    const root = group(world)
    const base = group(root)
    const rim = white ? '#ffb126' : '#9959ff'
    disk(base, ink, 0, 0.037, 0, 0.438, 0.07)
    disk(base, rim, 0, 0.08, 0, 0.427, 0.06)
    disk(base, white ? '#fff7dd' : '#33245e', 0, 0.119, 0, 0.39, 0.06)
    bake(base)
    const body = group(root, -0.025, 0.15, 0.11)
    let animate: (time: number, energy: number, hurt: boolean) => void
    if (type === 'n') {
      const hero = createHero(knight, false)
      hero.root.position.x = knight === 'E' ? -0.12 : 0
      body.add(hero.root)
      const pet = knight === 'E' ? createCompanion() : undefined
      if (pet) {
        pet.root.position.set(0.19, 0.03, 0.12)
        pet.root.scale.setScalar(1.05)
        pet.root.rotation.y = -0.45
        body.add(pet.root)
      }
      animate = (t, a, hurt) => {
        hero.animate(t, a * Math.sin(t * 19), a > 0.6, false, hurt, hurt ? a : 0)
        pet?.animate(t, a * Math.sin(t * 22))
      }
      body.scale.setScalar(1.12)
    } else {
      const rig = createSprunki(cast[type])
      body.add(rig.root)
      if (type === 'k' || type === 'q') crown(body, type === 'k')
      body.scale.setScalar(type === 'p' ? 0.99 : 1.16)
      animate = (t, a, hurt) => {
        rig.animate(t, a, false, { talking: a > 0.5, kiss: 0, mouth: hurt ? 'round' : 'smile' })
      }
    }
    const key = color + type
    if (!badges.has(key)) badges.set(key, paint(128, 128, c => {
      c.fillStyle = white ? '#fff9ea' : '#30234c'
      c.strokeStyle = white ? '#774315' : '#c7a1ff'
      c.lineWidth = 8
      c.beginPath()
      c.arc(64, 64, 59, 0, 2 * Math.PI)
      c.fill()
      c.stroke()
      c.fillStyle = white ? ink : '#ffffff'
      c.font = '94px serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(symbols[type], 64, 67)
    }))
    const badge = new T.Mesh(plane, badges.get(key))
    badge.name = 'role'
    badge.position.set(0.274, 0.235, 0.32)
    badge.rotation.x = -1
    root.add(badge)
    function pose(t: number, energy = 0, hurt = false) {
      body.rotation.x = -0.43
      body.rotation.z = Math.sin(t * 16) * energy * 0.18
      animate(t, energy, hurt)
    }
    pose(0)
    return { root, type, color, pose, name: type === 'n' ? knight : cast[type] }
  }
  return {
    pool,
    take(type: PieceSymbol, color: Color) {
      let actor = pool.find(p => !p.root.visible && p.type === type && p.color === color)
      if (!actor) {
        actor = make(type, color)
        pool.push(actor)
      }
      actor.root.visible = true
      actor.root.scale.setScalar(1)
      actor.root.rotation.set(0, 0, 0)
      actor.pose(0)
      return actor
    },
  }
}
