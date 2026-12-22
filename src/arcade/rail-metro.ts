import * as T from 'three'
import { bake, ball, box, disk, group, pine } from './common'
import { trainCar } from './city-trains'
import { departureBoard, sign } from './rail-central'
import { signal, track } from './rail-valley'
import { metroLine, type service } from './valley.mjs'
import { rear } from './rail-walk.mjs'

const plum = '#6135ab', ink = '#202b51', gold = '#ffc33b', mint = '#41e2c0', white = '#fff6df'
const colours = [plum, '#eb4771', '#2596e1', '#ed662f', '#069673']
const { stations, span } = metroLine

// Scenery tiles share baked meshes. The rails stay level as streets give
// way to the viaduct, so looking out of the windows works in seated VR.
function district(id: number, variant: number) {
  const g = new T.Group()
  const street = id < 2 ? -0.58 : -6.8
  const park = id === 4
  box(g, park ? '#83ce76' : '#62728d', -1.5, street - 0.24, 0, 150, 0.44, 20.04)
  for (const side of [-1, 1]) {
    const x = (d: number) => -1.5 + side * d
    if (park) {
      for (let j = 0; j < 6; j++)
        pine(g, x(11 + (j * 7 + variant * 3) % 13), street, j * 3 - 8, 3 + (j + variant) % 3)
      box(g, '#ffe0a4', x(9), street, 0, 2, 0.08, 20)
    } else {
      box(g, '#e3d3c3', x(15), street, 0, 8, 0.25, 20)
      for (let z = -8; z < 10; z += 4)
        box(g, white, x(8.4), street, z, 0.12, 0.02, 2)
      // Shopfront trees, streetlights and a bus lane run below the line.
      for (const z of [-8, 2]) {
        box(g, ink, x(11.3), street + 1.99, z, 0.12, 4, 0.12)
        box(g, white, x(10.91), street + 4, z, 0.98, 0.22, 0.32)
        disk(g, '#894e41', x(11.7), street + 0.85, z + 3, 0.17, 1.68)
        ball(g, '#179673', x(11.7), street + 2, z + 3, 1.01, 1.12, 1.01)
        ball(g, '#75cf58', x(11.7), street + 2.61, z + 3, 0.83, 0.75, 0.82)
      }
      if (variant === (side > 0 ? 1 : 0)) {
        const bus = group(g, x(9.8), street, 2 * side)
        box(bus, side > 0 ? '#fd435e' : gold, 0, 1.05, 0, 1.74, 1.88, 5.1)
        box(bus, ink, 0, 1.41, 0, 1.79, 0.79, 5.16)
        box(bus, white, 0, 2.01, 0, 1.77, 0.14, 5.14)
        for (const z of [-1.7, 1.7]) disk(bus, ink, 0, 0.34, z, 0.36, 1.89).rotation.z = Math.PI / 2
      }
      for (const z of [-6, 5]) {
        const n = (id * 3 + variant + (z > 0 ? 2 : 0) + side + 1) % 5
        const h = 7 + (id === 2 ? 11 : 0) + n * 2
        const accent = [gold, '#ff816a', mint, '#bb84fa', '#469fd9'][n]
        const facade = ['#ffdfad', '#e97b72', '#3e85a5', '#9071c9', '#ace0ee'][n]
        const block = group(g, x(18), street, z)
        box(block, facade, 0, h / 2, 0, 10, h, 8.7)
        box(block, ink, 0, h, 0, 10.2, 0.4, 9)
        box(block, accent, 0, h + 0.42, 0, 10.3, 0.38, 9.15)
        box(block, '#7186a4', 1, h + 1, 0, 4, 2, 6)
        for (let y = 1.65; y < h - 0.6; y += 2.6) {
          box(block, ink, -5 * side, y, 0, 0.09, 1.6, 7.9)
          for (let k = -3; k <= 3; k += 2)
            box(block, (k + n) % 4 ? '#9fe7fa' : '#ffe694', -5.06 * side, y, k, 0.08, 1.35, 1.67)
          box(block, '#395d80', 0, y, 4.38, 8, 1.42, 0.14)
        }
        box(block, accent, -5.42 * side, 2.85, 0, 1.13, 0.23, 8.55)
        if (id === 1) {
          // Giant paired notes over the music shops.
          box(block, ink, -5.18 * side, 5.6, 0, 0.2, 4.7, 5.2)
          for (const k of [-1, 1]) {
            box(block, gold, -5.38 * side, 5.8, k, 0.19, 2.4, 0.2)
            ball(block, gold, -5.38 * side, 4.6, k + 0.41, 0.25, 0.48, 0.68)
          }
          box(block, gold, -5.38 * side, 6.95, 0, 0.19, 0.4, 2.2)
        }
      }
    }
    for (let j = 0; j < 3; j++) {
      const h = 15 + (variant * 17 + j * 9 + id * 7 + side * 3) % 28
      box(g, j === 1 ? '#8faada' : '#7291bc', x(32 + j * 10), street + h / 2, j * 6 - 6, 11, h, 10)
      box(g, '#b2cfed', x(32 + j * 10), street + h, j * 6 - 6, 9, 1, 8)
    }
  }
  return bake(g)
}

function crossing() {
  const g = new T.Group()
  box(g, '#19a5cb', -1.5, -7.18, 0, 180, 0.6, 20.05)
  for (const side of [-1, 1]) {
    const x = -1.5 + side * 3.5
    for (let j = 0; j < 8; j++)
      box(g, '#91e7ed', x + side * (4 + j * 3), -6.86, (j * 7) % 19 - 9, 2.7, 0.05, 0.24)
    box(g, '#c63853', x, 3.3, 0, 0.41, 8.4, 0.42)
    box(g, '#eb5263', x, 6.7, 0, 0.48, 0.55, 20.01)
    for (const z of [-5, 5])
      box(g, '#ff795b', x, 3.1, z, 0.27, 0.33, 12.21).rotation.x = Math.sign(z) * 0.61
  }
  box(g, '#c63853', -1.5, 7.27, 0, 7.35, 0.47, 0.6)
  return bake(g)
}

function underpass() {
  const g = new T.Group()
  box(g, ink, -1.5, 4.7, 0, 8.4, 0.5, 20.01)
  for (const side of [-1, 1]) {
    const x = -1.5 + side * 4
    box(g, '#42486d', x, 2, 0, 0.25, 5, 20.01)
    for (const y of [0.6, 2.6]) box(g, mint, x - side * 0.15, y, 0, 0.05, 0.11, 20)
    for (let z = -8; z < 10; z += 4) {
      box(g, plum, x - side * 0.29, 2, z, 0.31, 5, 0.45)
      box(g, white, x - side * 1.1, 4.36, z, 0.34, 0.2, 2.24)
    }
  }
  return bake(g)
}

function stop(parent: T.Group, id: number) {
  const root = group(parent)
  const g = group(root)
  const colour = colours[id]
  const roof = group(root)
  box(g, ink, 3.83, -0.08, rear / 2, 5.32, 0.86, rear + 18)
  box(g, '#ffe6bf', 3.83, 0.36, rear / 2, 5.32, 0.08, rear + 18)
  box(g, gold, 1.43, 0.41, rear / 2, 0.22, 0.02, rear + 18)
  for (let z = -8; z < 26; z++) {
    box(g, white, 1.23, 0.41, z, 0.11, 0.03, 0.78)
    box(g, '#ccb7ae', 3.94, 0.4, z, 4.7, 0.006, 0.014)
    box(g, ink, 6.41, 0.85, z, 0.09, 1.03, 0.09)
  }
  for (const y of [0.71, 1.35]) box(g, colour, 6.41, y, rear / 2, 0.13, 0.13, rear + 18)
  for (const z of [-8.9, rear + 8.9]) box(g, ink, 3.83, 1.21, z, 5.29, 0.12, 0.14)
  for (let i = 0; i < 5; i++) {
    const z = rear / 2 + (i - 2) * 7
    box(g, ink, 6.32, 1.94, z, 0.2, 3.18, 0.25)
    box(roof, colour, 4.2, 3.55, z, 4.95, 0.28, 6.65).rotation.z = -0.06
    box(roof, '#c5edff', 4.27, 3.36, z, 4.6, 0.11, 6.3).rotation.z = -0.06
    box(roof, white, 2.24, 3.38, z, 0.31, 0.14, 5.4)
    if (i !== 2) sign(root, stations[id], 6.18, 2.25, z, 3.86, colour)
  }
  sign(root, 'M   ' + stations[id], 3.8, 2.63, -8.4, 4, plum, 0)
  sign(root, 'M   ' + stations[id], 3.8, 2.63, rear + 8.4, 4, plum, Math.PI)
  sign(root, 'M   ' + stations[id], -5.8, 1.99, 1, 4, plum, Math.PI / 2)
  for (const z of [-0.6, 2.6]) box(g, ink, -5.85, 0.74, z, 0.12, 2.9, 0.12)
  bake(g)
  bake(roof)
  return { root, roof, board: departureBoard(root, rear / 2) }
}

function wheel(parent: T.Group) {
  const root = group(parent, -17, 2.8, 0)
  const base = group(root), ring = group(root)
  for (const side of [-1, 1])
    box(base, plum, 0, -4.6, side * 1.9, 0.67, 10, 0.5).rotation.x = -side * 0.39
  disk(ring, gold, 0, 0, 0, 1.13, 1.1).rotation.z = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    const arm = group(ring)
    arm.rotation.x = i * Math.PI / 6
    box(arm, white, 0, 3.9, 0, 0.22, 7.8, 0.18)
    box(arm, '#fb4167', 0, 7.54, 2.02, 0.31, 0.4, 4.1).rotation.x = Math.PI / 12
    ball(arm, colours[i % 5], 0, 7.8, 0, 0.88, 0.89, 0.89)
    disk(arm, white, 0, 7.8, 0, 0.51, 1.53).rotation.z = Math.PI / 2
  }
  bake(base)
  bake(ring)
  return { root, ring }
}

export function cityMetro(parent: T.Group) {
  const platforms = stations.map((_, i) => stop(parent, i))
  const park = wheel(parent)
  const rail = new T.Group()
  track(rail, 0, 0, 1)
  track(rail, 0, -3, 1)
  box(rail, '#657594', -1.5, -0.71, -10, 6.73, 0.58, 20.02)
  box(rail, '#929eb7', -1.5, -3.9, -10, 2.24, 6.2, 2.36)
  for (const x of [-4.73, 1.73]) box(rail, ink, x, -0.38, -10, 0.29, 0.32, 20.01)
  bake(rail)
  const bridge = crossing(), tunnel = underpass()
  const blocks = stations.map((_, id) => [0, 1, 2].map(n => district(id, n)))
  const sections: { s: number; root: T.Group; tiles: T.Group[]; river: T.Group; bore: T.Group }[] = []
  for (let s = -120; s < span + 120; s += 20) {
    const root = group(parent)
    root.add(rail.clone())
    const tiles = blocks.map(row => row[((s + span) / 20) % 3].clone())
    const river = bridge.clone(), bore = tunnel.clone()
    const ground = group(root, 0, 0, -10)
    ground.add(...tiles, river, bore)
    sections.push({ s, root, tiles, river, bore })
  }
  const departure = signal(parent, 1.74, 13), approach = signal(parent, 1.74, span + 13)
  const express = [true, false, false].map(lead => {
    const car = trainCar('metro', lead)
    car.body.scale.setScalar(3)
    parent.add(car.body)
    return car
  })
  return (dt: number, time: number, trip: ReturnType<typeof service>, cutaway: boolean) => {
    const { distance, station, next, stage, leg } = trip
    const sector = Math.min(station, next)
    for (const [id, stop] of platforms.entries()) {
      stop.root.position.z = distance - (id === station ? 0 : span)
      stop.root.visible = (id === station || id === next) && Math.abs(stop.root.position.z) < 144
      stop.roof.visible = !cutaway
      if (stop.root.visible) stop.board(trip, id === next)
    }
    park.root.position.z = distance - (station === 4 ? 0 : span)
    park.root.visible = (station === 4 || next === 4) && Math.abs(park.root.position.z) < 138
    park.ring.rotation.x = time * 0.13
    for (const { s, root, tiles, river, bore } of sections) {
      root.position.z = distance - s
      root.visible = Math.abs(root.position.z - 10) < 138
      if (!root.visible) continue
      river.visible = sector === 2 && s >= 100 && s < 260
      bore.visible = !cutaway && sector === 0 && s >= 120 && s < 240
      const district = s < span / 2 ? station : next
      for (let i = 0; i < tiles.length; i++) tiles[i].visible = !river.visible && i === district
    }
    departure(distance, stage === 'ready' || stage === 'running')
    approach(distance, false)
    const relative = (leg * span + distance + time * 10 + 80) % 240 - 120
    express.forEach((car, i) => {
      car.body.position.set(-3, -0.12, relative - 3 * i)
      car.update(false, true, dt, time)
    })
  }
}
