import { type Group } from 'three'
import { group, box, disk, ball } from './common'
import type { FloorPlan } from './city-house-plan'

const cream = '#fff3d6',
  wood = '#98583a',
  aqua = '#168588'
export function wings(g: Group, plan: FloorPlan) {
  const width = plan.width,
    rear = plan.rear
  // Bedrooms grow out to the back. Side rooms each keep their own outer wall.
  for (const s of [-1, 1]) {
    if (rear) {
      box(g, '#95d8da', s * 4, 1.75, -4 - rear / 2, 0.14, 3.5, rear)
      for (const y of [0.1, 3.41]) box(g, cream, s * 3.91, y, -4 - rear / 2, 0.1, 0.18, rear)
    }
    box(g, s < 0 ? '#ffe69b' : '#a9efed', (s * (4 + width)) / 2, 1.75, -4, width - 4, 3.5, 0.11)
    box(g, '#fffddc', s * 5.7, 3.47, 0, width - 4, 0.08, 8)
    for (const z of [-2, 2]) {
      disk(g, wood, s * 5.7, 3.4, z, 0.32, 0.1)
      ball(g, cream, s * 5.7, 3.31, z, 0.29, 0.12, 0.29)
    }
  }
  // Large tiles distinguish the washroom and the warm terracotta kitchen floor.
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 14; j++) {
      const odd = (i + j) % 2
      const x = 4 + ((i + 0.5) * (width - 4)) / 6,
        z = ((j + 0.5) * 8) / 14 - 4
      for (const s of [-1, 1])
        box(
          g,
          s < 0 ? (odd ? '#e68e54' : '#ffdc96') : odd ? '#a9e6ec' : '#effaf7',
          x * s,
          0.008,
          z,
          0.559,
          0.022,
          0.563,
        )
    }
  for (const wall of plan.walls) {
    const { x, z, w, d } = wall
    box(g, x < 0 ? '#ffe7af' : x > 4 ? '#6cc2cf' : '#95d8da', x, 1.75, z, w, 3.5, d)
    for (const y of [0.11, 3.41]) box(g, cream, x, y, z, w + 0.05, 0.17, d + 0.05)
  }
  // The trim and pictograms are baked with the walls. Leave the openings
  // clear for little players, residents carrying toys and tracked controllers.
  for (const gate of plan.gates) {
    const frame = group(g, gate.x, 0, gate.z)
    frame.rotation.y = Math.atan2(-gate.dx, -gate.dz)
    const tint = {
      Kitchen: '#df5c42',
      Bathroom: '#3087bb',
      Toilet: aqua,
      Bedroom: '#9868b7',
      Lounge: aqua,
    }[gate.to]
    box(frame, cream, 0, 2.98, 0, 1.89, 1.04, 0.14)
    box(frame, tint, 0, 2.46, 0, 2.15, 0.19, 0.26)
    for (const s of [-1, 1]) {
      box(frame, tint, s * 0.95, 1.2, 0, 0.14, 2.41, 0.22)
      box(frame, cream, s * 0.879, 1.17, 0, 0.08, 2.34, 0.24)
      box(frame, wood, 0, 0.024, s * 0.115, 1.78, 0.038, 0.228)
    }
    const sign = group(frame, 0, 2.91, 0.11)
    disk(sign, tint, 0, 0, 0, 0.34, 0.12).rotation.x = Math.PI / 2
    if (gate.to === 'Kitchen') {
      disk(sign, cream, 0, 0, 0.07, 0.095, 0.03).rotation.x = Math.PI / 2
      for (const s of [-1, 1]) {
        box(sign, cream, s * 0.16, 0, 0.07, 0.03, 0.34, 0.02)
        ball(sign, cream, s * 0.16, 0.1, 0.07, 0.05, 0.076, 0.03)
      }
    } else if (gate.to === 'Bathroom') {
      ball(sign, cream, 0, -0.05, 0.07, 0.227, 0.1, 0.029)
      box(sign, cream, 0, -0.02, 0.08, 0.49, 0.04, 0.04)
      for (const i of [-1, 0, 1]) ball(sign, cream, i * 0.084, i === 1 ? 0.15 : 0.07, 0.073, 0.042)
    } else if (gate.to === 'Toilet') {
      box(sign, cream, -0.123, 0.075, 0.09, 0.108, 0.225, 0.046)
      ball(sign, cream, 0, -0.05, 0.08, 0.175, 0.074, 0.03)
      box(sign, cream, -0.031, -0.123, 0.08, 0.164, 0.124, 0.048)
    } else {
      ball(sign, cream, 0, 0, 0.07, 0.23, 0.23, 0.02)
      ball(sign, tint, 0.102, 0.078, 0.09, 0.204, 0.204, 0.02)
    }
  }
  // Breakfast table by the kitchen window, rug in the bathroom.
  disk(g, wood, -5.69, 0.39, -2.64, 0.118, 0.76)
  disk(g, cream, -5.69, 0.778, -2.64, 0.84, 0.097)
  for (const s of [-1, 1]) {
    disk(g, wood, -5.69 + s * 1.14, 0.23, -2.64, 0.11, 0.43)
    disk(g, '#de574e', -5.69 + s * 1.14, 0.46, -2.64, 0.27, 0.1)
  }
  box(g, cream, -5.69, 2.01, -3.89, 2.32, 1.82, 0.13)
  box(g, '#75d2ee', -5.69, 2.01, -3.81, 2.04, 1.58, 0.08)
  ball(g, '#ffd93d', -5.16, 2.29, -3.74, 0.293, 0.293, 0.044)
  for (let j = 0; j < 3; j++)
    ball(
      g,
      j === 1 ? '#7acc4f' : '#44b288',
      -6.31 + j * 0.62,
      1.23,
      -3.72 + j * 0.037,
      0.51,
      0.36,
      0.04,
    )
  box(g, cream, -5.69, 2.01, -3.6, 0.08, 1.59, 0.09)
  box(g, cream, -5.69, 1.96, -3.6, 2.15, 0.08, 0.09)
  for (const z of [-2.15, 2.15]) {
    disk(g, aqua, 5.53, 0.034, z, 0.67, 0.022)
    disk(g, cream, 5.53, 0.048, z, 0.59, 0.012)
  }
  for (let i = 0; i < 3; i++) {
    box(g, wood, 5.69, 1.22 + i * 0.59, 3.78, 2.66, 0.073, 0.33)
    for (let j = 0; j < 4; j++) {
      const x = 4.82 + 0.6 * j
      box(g, (i + j) % 2 ? '#ff98a6' : '#51b0cd', x, 1.37 + i * 0.59, 3.73, 0.56, 0.201, 0.34)
      box(g, cream, x, 1.43 + i * 0.59, 3.54, 0.56, 0.048, 0.043)
    }
  }
  if (rear) {
    disk(g, wood, 0, 3.44, -5.5, 0.42, 0.064)
    ball(g, cream, 0, 3.34, -5.5, 0.33, 0.131, 0.33)
    for (const s of [-1, 1]) {
      const window = group(g, s * 2.47, 1.95, -3.142)
      box(window, cream, 0, 0, 0, 2.1, 1.59, 0.096)
      box(window, '#198b96', 0, 0, 0.063, 1.91, 1.4, 0.062)
      for (let j = -1; j <= 1; j++) {
        const x = j * 0.52
        box(window, '#83dfae', x, -0.25, 0.141, 0.049, 0.74, 0.044)
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3
          ball(
            window,
            s < 0 ? '#ffa743' : '#ff889e',
            x + Math.cos(a) * 0.162,
            0.12 + Math.sin(a) * 0.162,
            0.189,
            0.104,
            0.104,
            0.045,
          )
        }
        ball(window, cream, x, 0.12, 0.208, 0.123, 0.123, 0.045)
      }
    }
  }
}
