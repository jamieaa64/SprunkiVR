import { banks } from './rail-dimensions.mjs'
import * as T from 'three'
import { box, disk, group } from './common'
import { beam, hull, sides, stripe, windowPane, type Body } from './rail-body'

const green = '#006452', lime = '#96d13c', yellow = '#ffd328', ivory = '#fafcf4'
const rubber = '#141f2c', charcoal = '#303d49', grey = '#758391', steel = '#b4c2cc'
const glass = '#103147', orange = '#ff8629'

// Share one texture between the end board and the platform repeater.
// Only a change of stop (including a change of points) needs an upload.
function destination(parent: T.Group, lead: boolean) {
  const face = document.createElement('canvas')
  face.width = 512
  face.height = 96
  const ctx = face.getContext('2d')!
  const map = new T.CanvasTexture(face)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({ map })
  function panel(x: number, y: number, z: number, width: number, height: number, angle: number) {
    const screen = new T.Mesh(new T.PlaneGeometry(width, height), material)
    screen.position.set(x, y, z)
    screen.rotation.y = angle
    parent.add(screen)
  }
  panel(0, 2.188, lead ? -4.294 : 4.294, 1.31, 0.225, lead ? Math.PI : 0)
  panel(1.052, 2.075, 1.59, 1.48, 0.176, Math.PI / 2)
  let shown = ''
  return (stop: string) => {
    if (stop === shown) return
    shown = stop
    ctx.fillStyle = '#0b151b'
    ctx.fillRect(0, 0, 512, 96)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffbb36'
    ctx.font = 'bold 77px monospace'
    ctx.fillText(stop, 256, 75, 484)
    map.needsUpdate = true
  }
}

// Model both driving ends in the same local coordinates, looking out
// along +Z. The front gangway projects beyond the two cab windows.
function cab(b: Body) {
  const g = group(b.shell), panes = group(b.glass), lights = group(b.lights)
  if (b.lead) for (const part of [g, panes, lights]) part.rotation.y = Math.PI
  hull(g, green, [3.71, 1.016, 0.256, 1.095, 0.132], [4.18, 0.956, 0.284, 1.09, 0.141])
  hull(g, yellow, [4.046, 0.963, 0.432, 1.12, 0.09], [4.251, 0.921, 0.456, 1.133, 0.077])
  hull(g, green, [3.79, 1.018, 1.91, 2.436, 0.18], [4.214, 0.944, 1.89, 2.377, 0.165])
  box(g, yellow, 0, 1.974, 4.207, 1.714, 0.162, 0.096)
  box(g, rubber, 0, 2.188, 4.242, 1.376, 0.271, 0.086)
  for (const s of sides) {
    const x = s * 0.653
    // Raked corner posts, bonded glass, parked wipers and washer jets.
    beam(g, green, [s * 0.962, 1.015, 4.065], [s * 0.931, 2.04, 4.007], 0.135, 0.249)
    box(g, yellow, s * 0.906, 1.528, 4.154, 0.092, 0.999, 0.134)
    for (const edge of sides) {
      box(g, rubber, x + edge * 0.229, 1.54, 4.195, 0.043, 0.864, 0.062)
      box(g, rubber, x, 1.54 + edge * 0.412, 4.195, 0.487, 0.059, 0.079)
    }
    windowPane(panes, glass, x, 1.54, 4.204, 0.436, 0.802)
    beam(g, charcoal, [s * 0.825, 1.096, 4.249], [s * 0.594, 1.464, 4.249], 0.021)
    beam(g, rubber, [s * 0.681, 1.232, 4.26], [s * 0.502, 1.695, 4.26], 0.026)
    disk(g, grey, s * 0.825, 1.104, 4.25, 0.041, 0.042).rotation.x = Math.PI / 2
    box(g, rubber, x, 0.792, 4.261, 0.442, 0.232, 0.083)
    for (const edge of sides) {
      const lampX = x + s * edge * 0.098
      disk(g, steel, lampX, 0.8, 4.311, 0.083, 0.02).rotation.x = Math.PI / 2
      const white = edge > 0
      disk(g, white ? '#8b9591' : '#90242d', lampX, 0.8, 4.327, 0.069, 0.02).rotation.x = Math.PI / 2
      if (white === b.lead)
        disk(lights, white ? '#fffcce' : '#ff3449', lampX, 0.8, 4.341, 0.061, 0.015).rotation.x = Math.PI / 2
    }
    // Pleated through-gangway with a separate glazed end door.
    for (let i = 0; i < 4; i++) {
      box(g, i % 2 ? rubber : charcoal, s * 0.359, 1.21, 4.214 + i * 0.071, 0.147, 1.622, 0.079)
    }
    box(g, yellow, s * 0.256, 1.443, 4.408, 0.067, 0.98, 0.057)
    box(g, rubber, s * 0.214, 1.506, 4.427, 0.031, 0.815, 0.037)
    for (const y of [0.674, 0.934]) box(g, grey, s * 0.264, y, 4.46, 0.032, 0.082, 0.031)
    box(g, charcoal, x, 0.367, 4.164, 0.412, 0.143, 0.238)
    disk(g, rubber, s * 0.317, 0.257, 4.308, 0.058, 0.318).rotation.x = Math.PI / 2
  }
  // The small unit number is built into the door skin, below the glass.
  const digits = ['1111110', '1111110', '1111011']
  for (const [i, digit] of digits.entries()) {
    const x = (i - 1) * 0.076
    const bars = [[0, 1], [1, 0.5], [1, -0.5], [0, -1], [-1, -0.5], [-1, 0.5], [0, 0]]
    for (const [j, [dx, dy]] of bars.entries()) {
      if (digit[j] === '1') box(g, rubber, x + dx * 0.026, 0.91 + dy * 0.049, 4.451,
        dx ? 0.011 : 0.059, dx ? 0.05 : 0.011, 0.009)
    }
  }
  box(g, rubber, 0, 1.979, 4.34, 0.863, 0.151, 0.265)
  box(g, yellow, 0, 1.884, 4.417, 0.531, 0.056, 0.048)
  windowPane(panes, glass, 0, 1.501, 4.427, 0.414, 0.781)
  box(g, yellow, 0, 0.777, 4.372, 0.581, 0.712, 0.148)
  box(g, rubber, 0, 1.127, 4.435, 0.453, 0.043, 0.034)
  box(g, rubber, 0, 0.419, 4.362, 0.848, 0.142, 0.246)
  box(g, steel, 0, 0.463, 4.501, 0.723, 0.041, 0.075)
  box(g, charcoal, 0, 0.229, 4.401, 0.314, 0.226, 0.415)
  box(g, rubber, 0, 0.231, 4.613, 0.413, 0.185, 0.077)
  disk(g, grey, 0, 0.233, 4.658, 0.072, 0.046).rotation.x = Math.PI / 2
}

export function commuterDoors(panel: T.Group, side: number) {
  box(panel, lime, 0, 0.649, 0, 0.064, 0.572, 0.649)
  box(panel, lime, 0, 1.955, 0, 0.064, 0.236, 0.649)
  for (const s of sides) {
    box(panel, lime, 0, 1.393, s * 0.279, 0.066, 0.934, 0.098)
    box(panel, rubber, 0, 1.393, s * 0.216, 0.069, 0.939, 0.032)
    box(panel, rubber, 0, 1.393 + s * 0.451, 0, 0.069, 0.034, 0.435)
    box(panel, green, 0, 1.212, s * 0.319, 0.07, 1.676, 0.023)
  }
  box(panel, charcoal, 0, 0.416, 0, 0.071, 0.072, 0.638)
  box(panel, rubber, 0, 1.22, -side * 0.319, 0.075, 1.705, 0.029)
  disk(panel, green, 0.04, 0.814, -side * 0.134, 0.077, 0.018).rotation.z = Math.PI / 2
  disk(panel, yellow, 0.054, 0.814, -side * 0.134, 0.049, 0.019).rotation.z = Math.PI / 2
  return panel
}

export function commuter(b: Body, frame: T.Group) {
  const { shell: g, lead, last } = b
  hull(g, green, [-4, 1.032, 1.948, 2.413, 0.16], [4, 1.032, 1.948, 2.413, 0.16])
  hull(g, grey, [-3.94, 0.846, 2.361, 2.49], [3.94, 0.846, 2.361, 2.49])
  stripe(g, green, 1.015, 0.416, 0.104)
  stripe(b.paint, ivory, 1.019, 0.514, 0.086)
  for (const s of sides) {
    box(g, orange, s * 1.03, 2.231, 0, 0.023, 0.032, 7.98)
    box(g, '#fff9da', s * 0.484, 1.947, 0, 0.077, 0.026, 7.66)
    box(g, charcoal, s * 0.866, 0.152, 0, 0.188, 0.229, 2.967)
    for (let j = -3; j <= 3; j++)
      box(g, grey, s * 0.967, 0.166, j * 0.307, 0.029, 0.165, 0.027)
    for (const end of sides) {
      const driving = end < 0 ? lead : last
      const z = end * 2.328
      box(g, ivory, s * 0.952, 0.682, z, 0.105, 0.689, 3.323)
      box(g, green, s * 0.961, 1.905, z, 0.112, 0.184, 3.323)
      box(g, green, s * 0.973, 1.421, end * 0.749, 0.121, 1.143, 0.188)
      box(g, green, s * 0.969, 1.357, end * 3.918, 0.135, 1.757, 0.187)
      // Deep green cab shoulders sweep into a white window band.
      if (driving) {
        box(g, green, s * 0.979, 0.738, end * 3.267, 0.11, 0.558, 1.496)
        box(g, green, s * 0.978, 1.431, end * 2.56, 0.12, 0.86, 0.294)
        beam(g, green, [s * 1.012, 0.537, end * 2.267], [s * 1.012, 0.911, end * 2.634], 0.035, 0.36)
        for (const d of sides) {
          disk(g, d < 0 ? lime : green, s * (d < 0 ? 1.038 : 1.05), 0.812, end * 2.485,
            d < 0 ? 0.182 : 0.124, 0.021).rotation.z = Math.PI / 2
        }
        for (let i = 0; i < 3; i++) box(g, rubber, s * 1.042, 0.708 + i * 0.062, end * 3.666, 0.026, 0.029, 0.36)
      }
      for (const [at, width] of driving ? [[1.625, 1.59], [3.264, 1.135]] : [[1.54, 1.413], [3.093, 1.486]]) {
        const cabWindow = driving && at > 3
        const x = s * (cabWindow ? 1.043 : 0.998)
        for (const d of sides) {
          box(g, rubber, x, 1.416 + d * 0.422, end * at, 0.049, 0.072, width)
          box(g, rubber, x, 1.416, end * at + d * (width / 2 - 0.033), 0.05, 0.803, 0.066)
        }
        if (cabWindow) {
          // A genuine aperture through the cab side, including the quarter light.
          box(g, rubber, x, 1.411, end * 3.597, 0.054, 0.801, 0.045)
        } else {
          box(g, charcoal, x, 1.666, end * at, 0.047, 0.028, width - 0.084)
        }
        windowPane(b.glass, glass, x, 1.416, end * at, width - 0.094, 0.802).rotation.y = s * Math.PI / 2
      }
      if (!driving) box(g, green, s * 0.968, 1.414, end * 2.302, 0.082, 0.841, 0.128)
      // Suspension beam, axle boxes and roof equipment.
      box(g, charcoal, s * 0.947, 0.144, end * 2.84, 0.079, 0.095, 1.275)
      for (const d of sides) {
        disk(g, grey, s * 0.986, 0.067, end * 2.84 + d * 0.42, 0.101, 0.065).rotation.z = Math.PI / 2
        box(g, steel, s * 0.956, 0.242, end * 2.84 + d * 0.207, 0.073, 0.14, 0.124)
      }
    }
    const at = s * 1.792
    hull(g, steel, [at - 0.917, 0.608, 2.473, 2.624, 0.066], [at + 0.917, 0.608, 2.473, 2.624, 0.066])
    for (let i = -4; i <= 4; i++) box(g, grey, 0, 2.631, at + i * 0.158, 0.998, 0.023, 0.077)
  }
  if (lead || last) {
    cab(b)
    return destination(frame, lead)
  }
}

export function commuterSeats(g: T.Group, s: number) {
  for (const offset of banks) for (const z of [-1.59, 1.59, 2.94]) {
    const x = s * offset
    const back = z + (z < 2 ? -0.411 : 0.411)
    box(g, grey, x, 0.521, z, 0.346 * .52, 0.2, 0.449)
    box(g, z < 0 ? '#ffb42e' : '#147e71', x, 0.644, z, 0.562 * .52, 0.12, 0.726)
    box(g, charcoal, x, 0.909, back, 0.59 * .52, 0.712, 0.135)
    box(g, '#09645a', x, 0.938, back, 0.505 * .52, 0.594, 0.179)
    for (const y of [1.094, 1.147]) box(g, lime, x, y, back, 0.5 * .52, 0.02, 0.19)
    box(g, steel, x, 1.256, back, 0.281 * .52, 0.096, 0.148)
    box(g, rubber, x, 1.256, back, 0.208 * .52, 0.058, 0.152)
    box(g, charcoal, x - s * .14, 0.765, z, 0.07, 0.073, 0.594)
  }
  for (const end of sides) {
    disk(g, lime, s * 0.501, 1.192, end * 0.828, 0.029, 1.543)
    box(g, steel, s * 0.729, 1.873, end * 0.828, 0.488, 0.058, 0.056)
  }
}
