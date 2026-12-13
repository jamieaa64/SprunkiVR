import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { joint } from './cel'
import { Sculpt, glow, stone } from './sculpt'

// A still sky, wide bands of light and solid crystals keep the horizon calm in stereo.
export function moonlight(scene: T.Scene, row: T.Group, bank: T.Group) {
  const world = joint(scene),
    deck = joint(row),
    meadow = joint(bank)
  const sky = new T.SphereGeometry(54, 40, 56)
  const rgb = []
  const high = new T.Color('#100f35'),
    low = new T.Color('#9756c5')
  for (let i = 0; i < sky.attributes.position.count; i++) {
    const u = sky.attributes.position.getY(i) / 54
    rgb.push(
      ...low
        .clone()
        .lerp(high, T.MathUtils.smoothstep(u, -0.34, 0.25))
        .toArray(),
    )
  }
  sky.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  const dome = new T.Mesh(
    sky,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false, fog: false }),
  )
  dome.renderOrder = -100
  world.add(dome)
  const p = new Sculpt()
  p.orb('#ffedbc', -3.08, 1.1, -9.68, 1.18)
  for (const [x, y, r] of [
    [-0.64, 0.56, 0.28],
    [0.4, -0.55, 0.35],
    [0.24, -0.16, 0.13],
  ])
    p.oval('#ffe0a1', -3.08 + x * 0.68, 1.1 + y * 0.68, -8.65, r, r, 0.25)
  for (let i = 0; i < 210; i++) {
    const a = i * 2.39996
    const x = Math.sin(a) * 18,
      y = -1 + ((i * 37) % 121) * 0.081,
      z = Math.cos(a) * 18
    const k = i % 9 === 0 ? 0.12 : 0.045
    p.oval(i % 4 ? '#fff8dc' : '#94fffc', x, y, z, k * 0.45, k, k * 0.45)
    if (i % 9 === 0) p.oval('#fff9c6', x, y, z, k, k * 0.38, k)
  }
  for (let j = 0; j < 30; j++) {
    const x = Math.sin((j * Math.PI) / 15),
      z = Math.cos((j * Math.PI) / 15)
    p.oval(j % 2 ? '#492665' : '#573476', x * 11, -3, z * 11, 3, 3.2 + Math.sin(37 * j) * 0.98, 2.4)
    p.oval(j % 2 ? '#252352' : '#333566', x * 8, -2.2, z * 8, 1.8, 2 + Math.cos(23 * j) * 0.58, 1.9)
  }
  p.oval('#393061', 0, -0.91, -2, 11, 1.35, 8)
  p.finish(world, glow)
  function layer(g: T.Group, y: number, w: number, h: number, d: number, colour: string) {
    p.solid(colour, new RoundedBoxGeometry(w, h, d, 3, 0.065).translate(0, y, 0))
    p.finish(g, stone)
  }
  layer(meadow, -0.59, 6.22, 1, 2.73, '#302256')
  layer(meadow, -0.119, 6.24, 0.15, 2.74, '#49dce3')
  layer(meadow, -0.061, 6.27, 0.12, 2.77, '#705aa2')
  layer(deck, -0.6, 4.41, 0.8, 0.94, '#322052')
  layer(deck, -0.29, 4.46, 0.083, 0.97, '#45e9e6')
  layer(deck, -0.221, 4.49, 0.122, 0.99, '#794ea5')
  for (const side of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const x = side * (2.65 + 0.32 * j),
        h = 0.58 + 0.7 * Math.abs(Math.sin(j * 21))
      p.branch(
        j % 2 ? '#43c6d6' : '#bb82ff',
        [x, -0.35, -5.5],
        [x + side * 0.18, h, -5.44],
        0.24,
        0.08,
        5,
      )
      p.branch(
        '#b4fffb',
        [x + side * 0.18, h, -5.44],
        [x + side * 0.21, h + 0.23, -5.44],
        0.081,
        0.002,
        5,
      )
    }
  }
  p.finish(world, glow)
  // Half-buried ribs and a skull on each side leave the walkable path clear.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const x = s * (2.04 + 0.16 * k),
        h = 0.21 + 0.12 * Math.sin(0.62 * k)
      p.sweep('#e1d5b4', [
        [x, -0.08, -0.97, 0.046],
        [x, h, -0.94, 0.035],
        [x, h + 0.055, -0.74, 0.026],
        [x, h - 0.024, -0.64, 0.008],
      ])
    }
    const x = s * 2.76
    p.oval('#decda9', x, 0.14, -0.36, 0.239, 0.19, 0.22)
    p.oval('#efdcaf', x, 0.078, -0.21, 0.147, 0.12, 0.123)
    for (const d of [-1, 1]) {
      p.oval('#392544', x + d * 0.083, 0.176, -0.182, 0.063, 0.072, 0.047)
      p.oval('#321e3c', x + d * 0.03, 0.082, -0.09, 0.017, 0.022, 0.013)
      p.branch('#f9e4b7', [x + d * 0.126, 0.183, -0.37], [x + d * 0.239, 0.33, -0.39], 0.063, 0.003)
    }
    for (let i = 0; i < 14; i++) {
      const xx = s * (0.23 + i * 0.189),
        z = i % 2 ? 1.175 : -1.188
      p.oval(i % 2 ? '#4c396c' : '#907bc1', xx, -0.006, z, 0.068, 0.02, 0.036, i * 0.35)
      if (i % 4 === 3) {
        p.oval('#bf8bd9', xx, 0.054, z, 0.021, 0.078, 0.023)
        p.oval('#61f4dc', xx, 0.119, z, 0.088, 0.044, 0.081)
      }
    }
    for (let k = 0; k < 5; k++) {
      const a = s * (0.17 + 0.46 * k)
      p.branch('#261934', [a, -0.243, 0.516], [a + 0.08, -0.39, 0.522], 0.014, 0.019)
      p.branch('#261934', [a + 0.08, -0.39, 0.522], [a - 0.05, -0.55 - 0.05 * k, 0.52], 0.021, 0.006)
    }
  }
  p.finish(meadow, stone)
  const key = new T.DirectionalLight('#f7ecff', 1.67)
  key.position.set(-3, 5, 4)
  world.add(key, new T.HemisphereLight('#dadfff', '#b8adf0', 1.73))
  return (on: boolean) => {
    world.visible = deck.visible = meadow.visible = on
  }
}
