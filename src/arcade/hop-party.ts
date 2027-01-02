import * as T from 'three'
import { bake, ball, box, disk, group } from './common'

function snack(parent: T.Group, pizza: boolean) {
  const food = group(parent)
  if (pizza) {
    const wedge = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.041, 10, 1, false, -0.51, 1.02),
      new T.MeshStandardMaterial({ color: '#ffce4e' }))
    food.add(wedge)
    for (const x of [-1, 0, 1]) {
      ball(food, '#d24837', x * 0.052, 0.026, x ? 0.16 : 0.086, 0.028, 0.008, 0.028)
      ball(food, '#cb631f', x * 0.077, 0.01, x ? 0.215 : 0.238, 0.06, 0.035, 0.029)
    }
    food.rotation.x = 0.94
  } else {
    disk(food, '#31cadd', 0, 0, 0, 0.085, 0.105)
    ball(food, '#ff7db6', 0, 0.073, 0, 0.1, 0.063, 0.1)
    ball(food, '#ffdfeb', 0, 0.129, 0, 0.068, 0.049, 0.068)
    ball(food, '#e52d58', 0, 0.184, 0, 0.033)
  }
  ball(food, '#fff8db', 0, -0.055, 0.03, 0.089, 0.043, 0.06)
  return bake(food)
}

export function victoryParty(parent: T.Group) {
  const party = group(parent, 5, 0, -3)
  party.name = 'Victory party'
  const star = group(party)
  star.name = 'Dancing star'
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI * i / 5
    const r = i % 2 ? 0.38 : 0.76
    if (!i) shape.moveTo(0, r)
    else shape.lineTo(Math.sin(angle) * r, Math.cos(angle) * r)
  }
  shape.closePath()
  star.add(new T.Mesh(new T.ExtrudeGeometry(shape, {
    depth: 0.15, bevelSize: 0.062, bevelThickness: 0.059, bevelSegments: 3,
  }), new T.MeshStandardMaterial({ color: '#ffcf32' })))
  for (const s of [-1, 1]) {
    ball(star, '#372540', s * 0.16, 0.066, 0.22, 0.045, 0.084, 0.037)
    ball(star, '#fffce3', s * 0.16, 0.099, 0.253, 0.017)
    ball(star, '#ff7a53', s * 0.24, -0.042, 0.215, 0.057, 0.031, 0.021)
  }
  ball(star, '#372540', 0, -0.098, 0.218, 0.083, 0.067, 0.028)
  ball(star, '#ff6479', 0, -0.129, 0.244, 0.052, 0.029, 0.015)
  bake(star)
  const confetti = Array.from({ length: 48 }, (_, i) =>
    box(party, ['#ff4476', '#fff099', '#63ffe0', '#ac60df'][i % 4],
      10.8 * ((i * 0.618) % 1 - 0.5), 0, 1 - i % 4, 0.07, 0.145, 0.016))
  const snacks = Array.from({ length: 12 }, (_, i) => snack(party, i % 2 === 0))
  return {
    party,
    pose(time: number, guests: T.Group[]) {
      star.position.set(0.53 * Math.sin(time * 3), 4.58 + Math.abs(Math.sin(time * 4)) * 0.32, 0)
      star.rotation.set(-0.21, Math.sin(3 * time) * 0.49, 0.32 * Math.sin(4 * time))
      confetti.forEach((piece, i) => {
        piece.position.y = 6.3 - (time * (0.83 + i % 5 * 0.1) + i * 1.73) % 6.8
        piece.rotation.set(time * 4 + i, time * 2 + i, time * 3 + i)
      })
      snacks.forEach((food, i) => {
        const guest = guests[i]
        food.visible = !!guest && party.visible
        if (!food.visible) return
        const bite = T.MathUtils.smoothstep(Math.sin(time * 2.7 + i), 0.1, 0.91)
        const size = guest.scale.x
        food.position.copy(guest.position).sub(party.position)
        food.position.x += (i % 2 ? 1 : -1) * (0.26 - bite * 0.23) * size
        food.position.y += (0.22 + bite * 0.11) * size
        food.position.z += size * 0.21
        food.scale.setScalar(1.5 * size * (1 - 0.29 * bite))
      })
    },
  }
}
