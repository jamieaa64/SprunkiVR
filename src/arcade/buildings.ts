import * as T from 'three'
import { bake, ball, box, disk, group, pine } from './common'

import { homeStyle } from './city-house-plan'

const paint: Record<string, string> = {
  home: '#55d3ed',
  pizza: '#e9473c',
  station: '#427bd1',
  shop: '#ff9a5b',
  park: '#51c981',
  fountain: '#658de4',
  wheel: '#f780bc',
  carousel: '#fc5968',
  pond: '#4acbd4',
  observatory: '#8565e6',
}
const cream = '#fff4ca',
  wood = '#9a5a3e',
  gold = '#ffbc26',
  plum = '#613753'
const cache = new Map<string, T.Group>()
function design(id: string, make: (g: T.Group) => void) {
  let model = cache.get(id)
  if (!model) {
    model = new T.Group()
    make(model)
    bake(model)
    cache.set(id, model)
  }
  return model.clone()
}

export function site(type: string, stage: number) {
  return design(type + stage, (g) => {
    // Flat zoning paint comes first. Survey stakes, timber framing and walls
    // arrive in separate batches before the final building replaces them.
    box(g, paint[type], 0, 0.023, 0, 0.945, 0.046, 0.945)
    for (const side of [-1, 1]) {
      for (const x of [-0.35, 0.35]) {
        box(g, cream, x, 0.055, side * 0.35, 0.14, 0.02, 0.042)
        box(g, cream, x, 0.055, side * 0.3, 0.043, 0.02, 0.14)
        if (stage) box(g, wood, x, 0.23, side * 0.31, 0.065, 0.42, 0.065)
      }
      if (stage) {
        box(g, gold, 0, 0.41, side * 0.31, 0.81, 0.068, 0.067)
        box(g, wood, 0.35 * side, 0.41, 0, 0.065, 0.065, 0.66)
        box(g, cream, side * 0.32, 0.18, 0, 0.057, 0.25, 0.56)
      }
      if (stage === 2) {
        box(g, cream, 0, 0.24, -0.3, 0.71, 0.4, 0.064)
        box(g, cream, side * 0.238, 0.24, 0.31, 0.245, 0.4, 0.064)
        box(g, paint[type], side * 0.238, 0.25, 0.346, 0.14, 0.16, 0.026)
      }
    }
    if (stage === 0) {
      box(g, cream, 0, 0.054, 0, 0.36, 0.016, 0.103)
      box(g, cream, 0, 0.054, 0, 0.103, 0.016, 0.36)
    }
  })
}

export function wild(variant: number) {
  return design('wild' + variant, (g) => {
    box(g, '#598f75', 0, 0.004, 0, 0.978, 0.036, 0.978)
    if (variant === 0) pine(g, 0.08, 0.02, -0.08, 0.43)
    else if (variant === 1) {
      ball(g, '#588976', -0.13, 0.086, -0.1, 0.19, 0.16, 0.18)
      ball(g, '#73998b', 0.12, 0.07, 0.07, 0.16, 0.12, 0.14)
    }
    for (const side of [-1, 1]) box(g, '#a1bea0', side * 0.29, 0.034, 0.3, 0.17, 0.02, 0.045)
  })
}

export function cottage(variant: number, upgraded: boolean) {
  return design('cottage' + variant + upgraded, (g) => {
    const plan = homeStyle(variant, upgraded)
    g.name = plan
    // Weathered starter studios have a small footprint, patched roofs and a
    // wonky picket fence. The whole plot stays the usual one-square size.
    if (plan === 'studio') {
      box(g, '#a6cc63', 0, 0.028, 0, 0.97, 0.056, 0.97)
      const siding = ['#e4ac6d', '#8ab5bb', '#b986ac'][variant % 3]
      const roof = ['#a55344', '#487d7d', '#704868'][variant % 3]
      box(g, siding, 0, 0.255, -0.054, 0.55, 0.404, 0.49)
      for (const s of [-1, 1]) {
        box(g, wood, s * 0.14, 0.469, -0.054, 0.339, 0.069, 0.62).rotation.z = -s * 0.26
        box(g, roof, s * 0.148, 0.507, -0.054, 0.338, 0.046, 0.605).rotation.z = -s * 0.26
        box(g, cream, s * 0.248, 0.243, 0.208, 0.042, 0.375, 0.026)
        box(g, cream, s * 0.279, 0.27, -0.082, 0.024, 0.175, 0.172)
        box(g, '#598094', s * 0.294, 0.27, -0.082, 0.018, 0.124, 0.13)
        box(g, wood, s * 0.346, 0.152, 0.399, 0.215, 0.052, 0.028)
        for (const k of [-1, 1])
          box(g, wood, s * 0.346 + k * 0.074, 0.13, 0.416, 0.05, 0.18, 0.03).rotation.z =
            0.22 * s * k
        ball(g, '#5c9c47', s * 0.341, 0.104, 0.1, 0.1, 0.109, 0.103)
        ball(g, '#78ae48', s * 0.33, 0.073, 0.2, 0.112, 0.074, 0.09)
      }
      for (let i = 0; i < 3; i++) {
        box(g, cream, -0.092, 0.063, 0.26 + i * 0.086, 0.189, 0.018, 0.066).rotation.y =
          i % 2 ? 0.13 : -0.14
        box(
          g,
          i === 1 ? wood : '#d69e73',
          0.167,
          0.501,
          0.02 + i * 0.056,
          0.166,
          0.016,
          0.048,
        ).rotation.z = -0.26
      }
      box(g, wood, 0, 0.559, -0.061, 0.054, 0.04, 0.634)
      box(g, '#623750', -0.092, 0.208, 0.214, 0.169, 0.292, 0.026)
      ball(g, gold, -0.038, 0.216, 0.239, 0.023)
      box(g, cream, 0.117, 0.264, 0.212, 0.18, 0.167, 0.028)
      box(g, '#477496', 0.117, 0.264, 0.23, 0.139, 0.119, 0.024)
      box(g, wood, 0.118, 0.21, 0.248, 0.189, 0.048, 0.014).rotation.z = 0.2
      return
    }
    const style = variant % 3
    const walls = ['#37c4da', '#ff879e', '#aa82ed', '#f7c053', '#73c987', '#ff9663'][variant]
    const roof = ['#e94855', '#713eb0', '#217f9b', '#315978', '#345557', '#a33359'][variant]
    const h = upgraded ? 0.81 : 0.48
    box(g, '#7dd158', 0, 0.028, 0, 0.97, 0.056, 0.97)
    box(g, cream, 0, 0.063, 0.32, 0.24, 0.024, 0.31)
    box(g, walls, 0, h / 2 + 0.056, -0.054, 0.68, h, 0.61)
    for (const s of [-1, 1]) {
      if (style === 0) {
        const panel = box(g, roof, 0.206 * s, h + 0.18, -0.054, 0.52, 0.085, 0.8)
        panel.rotation.z = -s * 0.55
      }
      for (const y of upgraded ? [0.28, 0.63] : [0.28]) {
        box(g, cream, s * 0.207, y, 0.26, 0.185, 0.192, 0.036)
        box(g, '#264568', s * 0.207, y, 0.29, 0.135, 0.14, 0.03)
        box(g, '#90e8ff', s * 0.207, y + 0.034, 0.31, 0.132, 0.055, 0.013)
        box(g, cream, s * 0.347, y, -0.046, 0.031, 0.184, 0.21)
        box(g, '#315974', s * 0.368, y, -0.046, 0.02, 0.13, 0.156)
      }
      box(g, cream, 0, h + 0.055, s * 0.305 - 0.054, 0.69, 0.045, 0.044)
      if (upgraded) {
        box(g, cream, s * 0.207, 0.536, 0.323, 0.219, 0.073, 0.114)
        for (const k of [-1, 0, 1])
          ball(g, k === 0 ? '#ff5483' : gold, s * 0.207 + 0.065 * k, 0.6, 0.349, 0.042)
        box(g, cream, s * 0.34, 0.122, 0.423, 0.237, 0.058, 0.04)
        for (let k = -1; k <= 1; k++)
          box(g, cream, s * 0.34 + k * 0.092, 0.13, 0.43, 0.042, 0.17, 0.045)
      }
      ball(g, '#339967', s * 0.278, 0.114, 0.337, 0.113, 0.113, 0.084)
    }
    if (style === 0) {
      const triangle = new T.Shape([
        new T.Vector2(-0.34, 0),
        new T.Vector2(0.34, 0),
        new T.Vector2(0, 0.224),
      ])
      const gable = new T.Mesh(
        new T.ExtrudeGeometry(triangle, { depth: 0.61, bevelEnabled: false }),
        new T.MeshBasicMaterial({ color: cream }),
      )
      gable.position.set(0, h + 0.06, -0.359)
      g.add(gable)
      disk(g, plum, 0, h + 0.14, 0.262, 0.056, 0.025).rotation.x = Math.PI / 2
    } else if (style === 1) {
      box(g, roof, 0, h + 0.095, -0.05, 0.83, 0.114, 0.75)
      box(g, cream, 0, h + 0.166, -0.05, 0.68, 0.04, 0.63)
      for (let j = -2; j <= 2; j++)
        box(g, j % 2 ? cream : roof, j * 0.124, 0.387, 0.35, 0.124, 0.05, 0.19).rotation.x = 0.34
    } else {
      disk(g, roof, 0, h + 0.12, -0.04, 0.52, 0.16)
      disk(g, cream, 0, h + 0.22, -0.04, 0.37, 0.08)
      ball(g, roof, 0, h + 0.265, -0.04, 0.32, 0.16, 0.32)
      ball(g, gold, 0, h + 0.456, -0.04, 0.055)
    }
    box(g, plum, 0, 0.221, 0.267, 0.164, 0.312, 0.055)
    ball(g, gold, 0.043, 0.22, 0.304, 0.02)
    if (style === 0) box(g, wood, 0.218, h + 0.29, -0.178, 0.105, 0.34, 0.124)
    if (style === 0) box(g, cream, 0.218, h + 0.467, -0.178, 0.146, 0.046, 0.156)
    if (upgraded) {
      box(g, cream, 0, h + 0.265, 0.155, 0.22, 0.205, 0.2)
      box(g, '#274572', 0, h + 0.265, 0.26, 0.133, 0.132, 0.02)
      box(g, gold, 0, h + 0.377, 0.155, 0.265, 0.05, 0.24)
      box(g, cream, 0, h - 0.03, 0, 0.739, 0.086, 0.64)
      // A wraparound porch and contrasting sun shades distinguish the
      // extended family home from its original two-bed cottage.
      box(g, cream, 0, 0.092, 0.366, 0.421, 0.074, 0.21)
      for (const side of [-1, 1]) {
        box(g, cream, side * 0.122, 0.274, 0.397, 0.036, 0.35, 0.036)
        box(g, roof, side * 0.352, 0.401, -0.046, 0.164, 0.042, 0.35).rotation.z = -side * 0.19
      }
      box(g, roof, 0, 0.458, 0.364, 0.317, 0.06, 0.24).rotation.x = 0.21
    }
  })
}

export function attraction(type: string) {
  const g = design(type, (base) => {
    box(base, '#fae2a8', 0, 0.031, 0, 0.965, 0.062, 0.965)
    if (type === 'fountain') {
      for (const [y, r] of [
        [0.096, 0.432],
        [0.411, 0.234],
      ]) {
        disk(base, cream, 0, y, 0, r, 0.108)
        disk(base, '#32bde9', 0, y + 0.059, 0, r - 0.042, 0.03)
      }
      disk(base, '#c2f5fa', 0, 0.329, 0, 0.091, 0.406)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        const spout = group(base)
        spout.rotation.y = a
        for (let k = 0; k <= 4; k++)
          ball(
            spout,
            k % 2 ? '#60d4ff' : '#c6fbff',
            0.06 + 0.067 * k,
            0.49 + 0.065 * k - 0.035 * k * k,
            0,
            0.04,
            0.07,
            0.04,
          )
      }
      ball(base, gold, 0, 0.616, 0, 0.094)
    } else {
      for (const s of [-1, 1]) {
        box(base, plum, 0.15 * s, 0.365, 0, 0.072, 0.7, 0.103).rotation.z = s * 0.46
        box(base, '#ff516a', 0, 0.119, s * 0.195, 0.85, 0.105, 0.12)
      }
    }
  })
  if (type === 'wheel') {
    const wheel = design('rotor', (rotor) => {
      for (let k = 0; k < 8; k++) {
        const spoke = group(rotor)
        spoke.rotation.z = (k * Math.PI) / 4
        box(spoke, cream, 0, 0.218, 0, 0.033, 0.448, 0.044)
        box(spoke, gold, 0, 0.405, 0, 0.346, 0.043, 0.06)
        box(
          spoke,
          ['#ff4569', '#25bddc', '#9455d8', '#ffb320'][k % 4],
          0,
          0.454,
          0.037,
          0.169,
          0.162,
          0.149,
        )
        box(spoke, cream, 0, 0.454, 0.12, 0.1, 0.081, 0.03)
      }
      ball(rotor, '#ff4949', 0, 0, 0.08, 0.131)
      ball(rotor, gold, 0, 0, 0.183, 0.073)
    })
    wheel.name = 'wheel'
    wheel.position.set(0, 0.685, 0.076)
    wheel.rotation.x = -0.32
    g.add(wheel)
  }
  return g
}
