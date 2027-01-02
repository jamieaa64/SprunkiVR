import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { buildMeadow, meadowSymbol, shadow } from '../meadow'
import { bakeSteps, ball, disk, group, vec, type Parts } from './common'
import { themes } from './hop-course.mjs'
import { victoryParty } from './hop-party'
import { gateway } from './rescue'

export const meadowExit = 9.15
const entrance = 0.48
const exit = 9.52
const slope = 0.15

export function meadowCamera(aspect: number) {
  const distance = Math.max(10, 18 / aspect)
  return {
    eye: vec(5, 1.25 + (distance + 3) * 0.32, distance),
    look: vec(5, 1.25, -3),
    fov: 40,
  }
}

function sign(x: number, onward: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 112
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture, depthWrite: false }))
  sprite.position.set(x, 3.14, -0.55)
  sprite.scale.set(3.12, 0.68, 1)
  function label(text: string) {
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, 512, 112)
    ctx.font = '900 54px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const width = Math.min(500, ctx.measureText(text).width + 66)
    ctx.fillStyle = onward ? '#ffdf68' : '#fff8e2'
    ctx.strokeStyle = '#322244'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.roundRect(256 - width / 2, 8, width, 96, 48)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#322244'
    ctx.fillText(text, 256, 54, width - 50)
    texture.needsUpdate = true
  }
  return { sprite, label }
}

export type FriendsMeadow = {
  root: T.Group
  gather: (biome: number, slots: number[]) => Generator<void>
  pose: (time: number) => void
}

export function* friendsMeadow(parent: T.Group, casts: Parts['pack'][]): Generator<void, FriendsMeadow> {
  const root = group(parent)
  root.name = 'Friends Meadow'
  root.visible = false
  const scenery = yield* buildMeadow()
  scenery.scale.set(2.32, 2.1, 1.85)
  scenery.position.set(5, -1.1, 0)
  root.add(scenery)
  yield
  const garden = group(root)
  // Lift the back of the lawn so friends behind the front row can be seen.
  function lawn(z: number, y: number, depth: number, tint: string) {
    const grass = new T.Mesh(
      new RoundedBoxGeometry(13.3, 0.8, depth, 3, 0.38),
      new T.MeshStandardMaterial({ color: tint }),
    )
    grass.position.set(5, y - 0.4, z)
    garden.add(grass)
    return grass
  }
  lawn(0, 0, 3.8, '#96da55')
  lawn(-4.9, slope * 3.9, 8.8, '#93d852').rotation.x = Math.atan(slope)
  for (let i = 0; i < 16; i++) {
    disk(
      garden,
      i % 3 ? '#ffe49c' : '#ffeeb6',
      0.5 + i * 0.6,
      0,
      Math.sin(i * 1.5) * 0.08,
      0.27,
      0.027,
      0.33 + (i % 3) * 0.045,
    )
  }
  yield
  for (let i = 0; i < 30; i++) {
    const x = -0.55 + ((i * 4.29) % 11.1)
    const z = (i % 2 ? -1 : 1) * (0.78 + 0.5 * Math.abs(Math.cos(i * 3.8)))
    if (z < 0 && (x < 2 || x > 8)) continue
    const flower = group(garden, x, 0, z)
    flower.rotation.y = Math.sin(i) * 0.5
    ball(flower, '#389b45', 0, 0.11, 0, 0.028, 0.15, 0.025)
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4
      ball(
        flower,
        ['#fffdfa', '#ff83aa', '#ffe65e'][i % 3],
        Math.cos(a) * 0.071,
        0.23 + Math.sin(a) * 0.071,
        0,
        0.059,
      )
    }
    ball(flower, '#ffae2a', 0, 0.23, 0.05, 0.052)
  }
  yield
  // Frame the near edge on phones, where the camera sees past the path.
  ball(garden, '#86cf51', 5, -3.7, 10, 26, 3.42, 15)
  for (let i = 0; i < 20; i++) {
    const x = -6 + i * 1.16
    const z = 4.8 + 0.5 * Math.sin(i * 4)
    ball(garden, i % 3 ? '#6dc948' : '#50b958', x, -0.62, z, 1.6, 1.14, 1.38)
    ball(garden, '#91da51', x + 0.4, -0.67, z + 0.81, 1.15, 1.34, 1.24)
  }
  // Small tufts break up the lawn between groups.
  for (let i = 0; i < 135; i++) {
    if (i % 30 === 0) yield
    const x = ((i * 4.834) % 12) - 1
    const z = i < 35 ? 1.1 + Math.sin(i) * 0.45 : -1.3 - ((i * 3.18) % 7.1)
    const y = Math.max(0, (-z - 1) * slope)
    for (const side of [-1, 0, 1]) {
      ball(
        garden,
        i % 3 ? '#75c544' : '#c0ed63',
        x + side * 0.043,
        y,
        z,
        0.028,
        side ? 0.078 : 0.12,
        0.032,
      ).rotation.z = -side * 0.51
    }
  }
  yield
  yield* bakeSteps(garden)
  yield

  const from = gateway(root, entrance, 1.16, '#8177c9')
  yield
  const to = gateway(root, exit, 1.16)
  yield
  const previous = sign(entrance, false)
  const next = sign(exit, true)
  root.add(previous.sprite, next.sprite)
  const chat = meadowSymbol(false)
  const heart = meadowSymbol(true)
  const crowd = group(root)
  crowd.name = 'Rescued friends'

  function visitor(slot: number) {
    const pack = casts[Math.floor(slot / 20)]
    const body = pack.figure(slot % 20)
    body.name = pack.cards[slot % 20].name
    crowd.add(body)
    const bubble = new T.Sprite(chat)
    root.add(bubble)
    const shade = shadow(root, 0, 0, 0, 0.65, 0.42)
    shade.rotation.x += Math.atan(slope)
    return { body, bubble, shade, slot, x: 0, z: 0, size: 1, side: 0, phase: 0 }
  }
  const cast: ReturnType<typeof visitor>[] = []
  const guests: T.Group[] = []
  let celebration: ReturnType<typeof victoryParty> | undefined
  const title = sign(5, true)
  title.label('You did it!')
  title.sprite.scale.set(4.9, 1.07, 1)
  root.add(title.sprite)
  function* gather(biome: number, slots: number[]) {
    yield
    guests.length = 0
    const final = biome === themes.length - 1
    if (final) {
      celebration ??= victoryParty(root)
      // Invite missing members of the original band without awarding rescues.
      const present = new Set(slots.map(s => casts[Math.floor(s / 20)].cards[s % 20].id))
      slots = slots.concat(casts[0].cards.flatMap((card, i) =>
        i !== casts[0].bossIndex && !present.has(card.id) ? [i] : []))
    }
    if (celebration) celebration.party.visible = final
    title.sprite.visible = final
    previous.sprite.visible = !final
    previous.label('✓ ' + themes[biome].name)
    yield
    next.label((themes[biome + 1]?.name ?? 'Finish') + ' →')
    // Pool repeated rescues by slot. Even after a restart no new rig is
    // needed for the same friend, and only this run's guests are visible.
    for (const a of cast) a.body.visible = a.bubble.visible = a.shade.visible = false
    const groups = Math.max(1, Math.floor(slots.length / 2))
    const rows = Math.min(6, Math.ceil(groups / 6) + (groups > 2 ? 1 : 0))
    let i = 0
    for (let row = 0; row < rows; row++) {
      const start = Math.floor((groups * row) / rows)
      const count = Math.floor((groups * (row + 1)) / rows) - start
      const span = Math.min(2.92, (7.1 + row) / count)
      for (let j = 0; j < count; j++) {
        const g = start + j
        const n = g === groups - 1 ? slots.length - i : 2
        const size = Math.min(1.65, span / (n === 3 ? 2.02 : 1.62))
        for (let k = 0; k < n; k++) {
          const slot = slots[i++]
          let a = cast.find((v) => !v.body.visible && v.slot === slot)
          if (!a) {
            a = visitor(slot)
            cast.push(a)
            yield
          }
          a.body.visible = a.shade.visible = true
          if (final) guests.push(a.body)
          a.x = 5 + (j - (count - 1) / 2) * span
          a.z =
            -2.15 -
            row * Math.min(2.85, 5.45 / Math.max(1, rows - 1)) +
            (rows < 4 ? 0.62 : 0.23) * Math.sin(g * 4.17)
          a.size = size
          a.side = n === 1 || k === 2 ? 0 : k ? 1 : -1
          a.phase = g * 3.57 + biome * 0.8
          a.body.scale.setScalar(size)
          a.shade.scale.set(0.68 * size, 0.42 * size, 1)
        }
      }
    }
  }

  // Partners share a clock. They wander together, take turns chatting,
  // then leap in unison before drifting apart again.
  function pose(time: number) {
    from(-time * 0.55, true, T.MathUtils.smoothstep(time, 0.08, 0.44))
    to(time, true)
    for (const a of cast) {
      const { body, bubble, shade, side, phase, size } = a
      if (!body.visible) continue
      const t = (time + phase) % 9
      const together = T.MathUtils.smoothstep(t, 0, 2) - T.MathUtils.smoothstep(t, 6, 8.8)
      const wander = Math.sin(time * 1.31 + phase)
      const x = a.x + size * (side * (0.49 - 0.15 * together) + 0.19 * wander)
      const z = a.z + (side ? 0 : -0.62) + 0.31 * Math.sin(time + phase + side)
      const y = (-z - 1) * slope + 0.012
      const beat = Math.sin(time * 8 + phase + side)
      const turn = Math.floor((time + phase) / 9) % 3
      const hop = t - 5 - (turn === 1 ? side * 0.26 : 0)
      const jump = hop > 0 && hop < 1 ? Math.abs(Math.sin(hop * Math.PI * 2)) : 0
      const spin = turn === 2 ? side * T.MathUtils.smoothstep(t, 5, 6) * 2 * Math.PI : 0
      const speaking = side < 0 ? t > 2 && t < 3.25 : side > 0 && t > 3.35 && t < 4.65
      const happy = t > 5 && t < 6.15 && side >= 0
      body.position.set(x, y + size * (0.042 * Math.abs(beat) + jump * 0.26), z)
      body.rotation.y =
        spin - side * together * 0.87 + 0.45 * Math.cos(time * 1.31 + phase) * (1 - together)
      body.rotation.z = beat * (speaking ? 0.16 : 0.065) + side * jump * 0.18
      shade.position.set(x, y, z)
      bubble.visible = speaking || happy
      if (bubble.visible) {
        bubble.material = happy ? heart : chat
        bubble.position.set(x, body.position.y + 0.89 * size, z)
        bubble.scale.setScalar((0.41 + beat * 0.029) * size)
      }
    }
    if (celebration?.party.visible) {
      celebration.pose(time, guests)
      title.sprite.material.rotation = 0.06 * Math.sin(time * 4)
      title.sprite.position.set(5, 3.34 + 0.1 * Math.cos(time * 4), -3)
    }
  }
  return { root, gather, pose }
}
