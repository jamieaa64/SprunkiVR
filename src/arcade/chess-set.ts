import * as T from 'three'
import type { Color, PieceSymbol } from 'chess.js'
import { dayFigure, type Walker } from '../characters/day'
import { costume } from './chess-costumes'
import { bake, ball, box, cone, disk, group, pine, vec } from './common'

const gold = '#ffb824', ink = '#282044'
export const cast = { k: 'oren', q: 'pinki', r: 'fun-bot', b: 'jevin', p: 'brud', n: 'gray' }
export const symbols = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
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
export function courtyard(world: T.Group, blackView = false) {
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
    if (blackView) {
      c.translate(1792, 1792)
      c.rotate(Math.PI)
    }
    for (let i = 0; i < 8; i++) {
      c.fillStyle = '#fff0be'
      const mid = 179 + i * 204.8
      for (const edge of [43, 1749]) {
        c.fillText('ABCDEFGH'[blackView ? 7 - i : i], mid, edge)
        c.fillText(String(blackView ? 1 + i : 8 - i), edge, mid)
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

// The stamp is part of the plinth's top face. A dark upper lip and pale
// lower bevel give the cut a little depth, even on the unlit board texture.
function engravedTop(type: PieceSymbol, white: boolean) {
  const top = paint(256, 256, c => {
    c.fillStyle = white ? '#fff7dd' : '#392961'
    c.fillRect(0, 0, 256, 256)
    // Size the actual glyph, since chess fonts vary greatly across devices.
    // Leave a narrow margin around wide crowns and the foot of the piece.
    c.font = '256px serif'
    const icon = symbols[type]
    const m = c.measureText(icon)
    const width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
    const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    const scale = Math.min(200 / height, 170 / width)
    c.translate(128, 128)
    c.scale(scale, scale)
    const x = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2
    const y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
    c.fillStyle = white ? '#fffff3' : '#63548f'
    c.fillText(icon, x, y + 2)
    c.fillStyle = white ? '#d6bd8a' : '#21163f'
    c.fillText(icon, x, y - 2)
    c.fillStyle = white ? '#f4e8c9' : '#302156'
    c.fillText(icon, x, y)
    c.resetTransform()
    const shade = c.createRadialGradient(128, 128, 16, 128, 128, 100)
    shade.addColorStop(0, white ? '#ac6b3838' : '#180e3770')
    shade.addColorStop(1, '#00000000')
    c.fillStyle = shade
    c.fillRect(0, 0, 256, 256)
  })
  top.transparent = false
  return top
}

export function chessSet(world: T.Group) {
  // Bake the fixed parts once per side or uniform. Each actor gets its
  // own transforms so a duel or glance never moves another piece.
  const bases = new Map<Color, T.Group>()
  const uniforms = new Map<string, ReturnType<typeof costume> & { top: T.MeshBasicMaterial }>()
  const face = new T.CircleGeometry(0.39, 24).rotateX(-Math.PI / 2)
  const pool: ReturnType<typeof make>[] = []
  function plinth(white: boolean) {
    const base = new T.Group()
    disk(base, ink, 0, 0.037, 0, 0.438, 0.07)
    disk(base, white ? '#ffb126' : '#9959ff', 0, 0.08, 0, 0.427, 0.06)
    disk(base, white ? '#fff7dd' : '#33245e', 0, 0.117, 0, 0.39, 0.056)
    return bake(base)
  }
  function make(type: PieceSymbol, color: Color) {
    const white = color === 'w'
    const facing = white ? Math.PI : 0
    const root = group(world)
    if (!bases.has(color)) bases.set(color, plinth(white))
    const base = bases.get(color)!.clone()
    root.add(base)
    const key = color + type
    let uniform = uniforms.get(key)
    if (!uniform) {
      uniform = { ...costume(type, white), top: engravedTop(type, white) }
      uniforms.set(key, uniform)
    }
    const top = new T.Mesh(face, uniform.top)
    top.position.y = 0.149
    base.add(top)
    const body = group(root, 0, 0.15, 0)
    body.rotation.order = 'YXZ'
    const rig = dayFigure(cast[type])
    const weapon = uniform.weapon.clone()
    body.add(rig.root, uniform.outfit.clone(), weapon)
    if (type !== 'p') {
      const hat = uniform.hat.clone()
      hat.scale.setScalar(1 / rig.head.scale.x)
      rig.head.add(hat)
    }
    body.scale.setScalar(type === 'p' ? 0.94 : type === 'k' ? 1.34 : 1.23)
    const phase = pool.length * 2.39996
    const expression: Walker = { talking: false, kiss: 0 }
    function pose(t: number, energy = 0, hurt = false) {
      body.position.y = 0.15
      weapon.rotation.x = 0
      body.rotation.set(-0.09, facing, Math.sin(t * 16) * energy * 0.18)
      rig.head.rotation.y = 0
      rig.animate(t + phase, energy, false, {
        talking: energy > 0.5, kiss: 0, mouth: hurt ? 'round' : 'smile',
      })
    }
    function idle(t: number, pause: number, look: number, chat: number, surprise: number, alert: boolean) {
      const clock = t + phase
      const breath = Math.sin(t * (2.6 + Math.cos(phase) * 0.32) + phase)
      const cycle = clock % 23
      const yawn = pause > 6 && !alert && !surprise && !chat && cycle < 2.1
        ? Math.sin(cycle * Math.PI / 2.1) : 0
      const sleepy = yawn > 0.1
      expression.talking = chat > 0.42 && Math.sin(t * 10 + phase) > 0
      expression.eyesClosed = yawn > 0.55 || clock % (3.6 + Math.sin(phase)) < 0.12
      expression.mood = alert || surprise > 0.2 ? 'scared' : chat > 0.2 ? 'happy' : undefined
      expression.mouth = sleepy || surprise > 0.2 ? 'round' : expression.talking ? 'grin' : 'smile'
      // Fun Bot's visor pose leaves the yaw untouched. Apply each glance
      // from rest, never on top of the preceding frame's rotation.
      rig.head.rotation.y = 0
      rig.animate(clock, 0.08 + 0.06 * breath + 0.6 * yawn, false, expression)
      body.position.y = 0.15 + 0.14 * surprise + 0.022 * Math.abs(breath) * chat
      body.rotation.set(-0.04 + yawn * 0.19, facing + look * 0.36, breath * 0.026)
      // Short flourishes between turns, staggered across the ranks.
      const flourish = !chat && !sleepy && !alert && cycle > 10 && cycle < 12
        ? Math.sin((cycle - 10) * Math.PI / 2) : 0
      if (type === 'n') weapon.rotation.x = -0.6 * flourish  // salute
      if (type === 'b') weapon.rotation.x = 0.22 * flourish * Math.sin(clock * 6)
      if (type === 'k') weapon.rotation.x = 0.55 * flourish  // inspect the orb
      if (type === 'p') rig.head.rotation.z += 0.28 * flourish
      if (type === 'q') body.rotation.y += 0.5 * flourish
      if (type === 'r') rig.head.rotation.y += 0.48 * flourish * Math.sin(clock * 4)
      rig.head.position.y += breath * 0.013 - 0.049 * yawn
      rig.head.rotation.y += look * 0.64 + Math.sin(clock * 1.25) * 0.115
      rig.head.rotation.x += 0.32 * yawn - surprise * 0.27 + Math.sin(clock * 9) * chat * 0.13
      rig.head.rotation.z += 0.17 * yawn + 0.04 * breath + (alert ? Math.sin(t * 15) * 0.11 : 0)
    }
    return { root, weapon, type, color, pose, idle, facing, name: cast[type] }
  }
  return {
    pool,
    take(type: PieceSymbol, color: Color) {
      let actor = pool.find(p => !p.root.visible && p.type === type && p.color === color)
      if (!actor) {
        actor = make(type, color)
        pool.push(actor)
      }
      actor.root.visible = actor.weapon.visible = true
      actor.root.scale.setScalar(1)
      actor.root.rotation.set(0, 0, 0)
      actor.pose(0)
      return actor
    },
  }
}
