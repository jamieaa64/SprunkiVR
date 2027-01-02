import { banks } from './rail-dimensions.mjs'
import * as T from 'three'
import { ball, box, smallDisk as disk } from './common'
import { beam, sides, snow } from './rail-body'
import { commuterSeats } from './rail-commuter'
import { engine } from './rail-fleet.mjs'
import { steamPowered } from './rail-engines.mjs'

const iron = '#192637', brass = '#ffbe46', ivory = '#fff1c7'

// The engine has a service corridor between the coal bunkers, with controls
// and pipework in place of both banks of seats. Keep the aisle clear.
function engineRoom(g: T.Group, wood: boolean) {
  const casing = wood ? '#87402b' : '#293949'
  for (const side of [-1, 1]) {
    const x = side * 0.69
    box(g, casing, x, 0.83, 2.36, 0.61, 0.88, 3.18)
    box(g, brass, x, 1.28, 2.36, 0.64, 0.06, 3.2)
    for (let i = 0; i < 11; i++) {
      const z = 1 + i * 0.27
      if (wood) {
        for (const y of [1.34, 1.55])
          disk(g, y > 1.4 ? '#a85628' : '#e69c4d', x, y, z, 0.119, 0.56).rotation.z = Math.PI / 2
      } else ball(g, i % 2 ? '#1b2331' : '#344053', x, 1.25, z, 0.31, 0.17 + (i % 3) * 0.087, 0.23)
    }
    box(g, casing, x, 0.84, -1.6, 0.49, 0.85, 1.22)
    if (wood) {
      box(g, iron, x, 0.881, -1.6, 0.538, 0.68, 0.87)
      box(g, '#ff8b32', side * 0.41, 0.889, -1.6, 0.034, 0.385, 0.674)
      for (let i = -2; i <= 2; i++)
        box(g, iron, side * 0.384, 0.889, -1.6 + i * 0.132, 0.03, 0.443, 0.044)
      disk(g, brass, x, 1.236, -1.6, 0.193, 0.073)
      disk(g, iron, side * 0.79, 1.843, -1.6, 0.077, 1.218)
    } else for (const z of [-1.24, -1.86]) {
      disk(g, '#d87c38', x, 0.9, z, 0.072, 0.76)
      disk(g, brass, x, 1.28, z, 0.12, 0.05)
      disk(g, brass, x - side * 0.18, 1.12, z, 0.154, 0.18).rotation.z = Math.PI / 2
      disk(g, ivory, x - side * 0.28, 1.12, z, 0.126, 0.034).rotation.z = Math.PI / 2
      box(g, '#d5412a', x - side * 0.302, 1.15, z, 0.018, 0.145, 0.02).rotation.x = side * 0.8
    }
    box(g, casing, side * 1.015, 1.13, 2.34, 0.075, 0.81, 3.3)
    for (const y of [0.8, 1.48]) box(g, brass, side * 1.061, y, 2.34, 0.026, 0.046, 3.3)
  }
}

// The gold cushions mark the two player seats. Keep the doors, aisle
// and boarding positions clear as the furniture changes around them.
const rows = [-1.59, 1.59, 2.94]
const seatColour = (z: number, fabric: string) => z < 0 ? '#ffb42e' : fabric

function express(g: T.Group, s: number, lead: boolean, facing = false) {
  for (const offset of banks) for (const z of rows) {
    const x = s * offset
    const direction = facing && z === 1.59 ? -1 : Math.sign(z)
    const back = z + direction * 0.395
    box(g, iron, x, 0.525, z, .23, .21, .47)
    box(g, seatColour(z, '#218fab'), x, 0.634, z, .307, .126, 0.714)
    // The front pair sits directly below the cab-door switch.
    const top = lead && z < 0 ? 1.205 : 1.48
    box(g, '#185379', x, (0.54 + top) / 2, back, .31, top - .54, 0.134).rotation.x = direction * 0.12
    box(g, '#dce9ef', x, top - 0.084, back + direction * 0.043, .238, .172, 0.18)
    for (const edge of sides) box(g, iron, x + edge * .153, .766, z, .029, 0.08, 0.555)
  }
  for (const d of sides) {
    const length = lead && d < 0 ? 1.36 : 3.12
    const mid = d * (0.73 + length / 2)
    box(g, '#dde7ef', s * 0.752, 1.724, mid, 0.41, 0.053, length - .036)
    box(g, '#567596', s * 0.55, 1.742, mid, 0.04, 0.067, length)
  }
}

function pod(g: T.Group, s: number) {
  const x = s * 0.65
  for (const z of rows) {
    disk(g, '#4bffe2', x, 0.468, z, 0.192, 0.098)
    ball(g, snow, x, 0.575, z, 0.328, 0.129, 0.51)
    ball(g, seatColour(z, '#16ceb2'), x, 0.641, z, 0.298, 0.079, 0.47)
    ball(g, snow, s * 0.896, 0.995, z, 0.107, 0.511, 0.525)
    ball(g, '#148295', s * 0.837, 1.005, z, 0.095, 0.43, 0.443)
    for (const d of sides) ball(g, snow, x, 0.742, z + 0.45 * d, 0.279, 0.114, 0.069)
  }
  box(g, '#51fff5', s * 0.13, 2.623, 0, 0.038, 0.046, 7.77)
}

function rapid(g: T.Group, s: number, metro: boolean) {
  const rail = metro ? '#cc98ff' : '#ffae47'
  const x = s * 0.656
  disk(g, rail, s * 0.5, 1.925, 0, 0.029, 7.71).rotation.x = Math.PI / 2
  for (const z of [-2.03, -0.86, 0.87, 1.94, 3.28]) {
    disk(g, rail, s * 0.722, 1.925, z, 0.021, 0.465).rotation.z = Math.PI / 2
    if (metro) {
      for (const d of sides) beam(g, ivory, [s * 0.5, 1.93, z], [s * 0.5, 1.729, z + d * 0.1], 0.027)
      box(g, rail, s * 0.5, 1.725, z, 0.045, 0.044, 0.224)
    } else if (Math.abs(z) < 1) disk(g, rail, s * 0.51, 1.18, z, 0.027, 1.52)
  }
  if (metro) {
    for (const z of rows) for (const d of sides) {
      const row = z + d * 0.293
      beam(g, '#493981', [s * 0.46, 0.57, row], [s * 0.93, 0.448, row], 0.066)
      box(g, snow, x, 0.586, row, 0.6, 0.084, 0.551)
      box(g, seatColour(z, '#9454dd'), x, 0.658, row, 0.562, 0.08, 0.529)
      box(g, '#633c9f', s * 0.876, 0.867, row, 0.106, 0.463, 0.533).rotation.z = -s * 0.215
    }
    return
  }
  for (const [z, length] of [[-1.525, 1.138], [2.291, 2.692]]) {
    box(g, '#202d55', x, 0.5, z, 0.524, 0.16, length - 0.04)
    box(g, seatColour(z, '#159686'), x, 0.646, z, 0.598, 0.116, length)
    box(g, '#175163', s * 0.869, 0.908, z, 0.131, 0.555, length)
    for (let i = 0.08; i < length; i += 0.143)
      box(g, i % 0.286 < 0.143 ? rail : ivory, s * 0.799, 0.929, z - length / 2 + i, 0.022, 0.316, 0.049)
  }
}

function timber(g: T.Group, s: number) {
  for (const z of rows) {
    for (const d of sides) {
      box(g, '#70322a', s * 0.671, 0.52, z + 0.363 * d, 0.556, 0.208, 0.114)
      box(g, '#70322a', s * 0.925, 0.872, z + 0.363 * d, 0.062, 0.567, 0.114)
    }
    for (let i = 0; i < 4; i++) {
      const slat = i % 2 ? '#da8241' : '#bc602e'
      box(g, seatColour(z, slat), s * (0.443 + i * 0.141), 0.644, z, 0.13, 0.095, 1.034)
      box(g, slat, s * 0.878, 0.742 + i * 0.13, z, 0.064, 0.11, 1.034)
    }
  }
}

function saloon(g: T.Group, s: number, heritage: boolean) {
  const fabric = heritage ? '#a62c51' : '#136358'
  const x = s * 0.658
  for (const offset of heritage ? [.658] : banks) for (const z of rows) {
    const x = s * offset, w = heritage ? 1 : .53
    box(g, '#692e22', x, 0.53, z, 0.535 * w, 0.202, 0.924)
    box(g, seatColour(z, fabric), x, 0.638, z, 0.581 * w, 0.128, 0.949)
    if (heritage) {
      for (let i = -2; i <= 2; i++) {
        const at = z + i * 0.196
        box(g, fabric, s * 0.865, 0.936, at, 0.154, 0.625, 0.189)
        ball(g, brass, s * 0.778, 1.009, at, 0.028)
      }
      for (const d of sides) disk(g, '#733028', x, 0.778, z + d * 0.47, 0.069, 0.545).rotation.z = Math.PI / 2
    } else {
      const back = z + (z > 2 ? 0.42 : -0.42)
      box(g, fabric, x, 0.982, back, 0.577 * w, 0.801, 0.137)
      box(g, ivory, x, 1.335, back, 0.447 * w, 0.134, 0.155)
    }
  }
  if (heritage) {
    // A brass-edged shelf above the long bench clears the hanging lamps.
    box(g, '#713b28', s * .765, 1.723, 2.26, .361, .041, 2.78)
    box(g, brass, s * .589, 1.747, 2.26, .023, .055, 2.8)
    for (const end of [.9, 3.62]) {
      box(g, brass, s * .764, 1.763, end, .358, .081, .029)
      box(g, brass, s * .76, 1.87, end, .418, .024, .024).rotation.z = s * .55
    }
  } else {
    disk(g, brass, x, 0.632, 2.265, 0.051, 0.412)
    box(g, '#70322a', x, 0.833, 2.265, 0.576, 0.068, 0.425)
    box(g, ivory, x, 0.869, 2.265, 0.533, 0.025, 0.38)
    disk(g, brass, s * 0.827, 0.962, 2.265, 0.052, 0.164)
    ball(g, '#fa6353', s * 0.827, 1.083, 2.265, 0.081)
  }
  for (const z of [-1.39, 1.39, 3.14]) {
    const lampX = s * (heritage ? 0.453 : 0.671)
    disk(g, brass, lampX, 1.997, z, 0.021, 0.368)
    if (heritage) ball(g, ivory, lampX, 1.85, z, 0.11)
    else disk(g, ivory, lampX, 1.85, z, 0.122, 0.139)
    disk(g, brass, lampX, 1.926, z, 0.132, 0.031)
  }
}

// Keep the six reserved positions but change which way each bay faces.
// The same plan guides seated passengers and the carriage builders.
export function bayFacing(style: string, side: number, rear: boolean) {
  if (style === 'express' || style === 'swift') return -1
  if (style === 'coast' && side < 0 || style === 'rivet' && side > 0) return 0
  if (['local', 'electric', 'steam', 'pacific', 'coast', 'rivet'].includes(style)) return rear ? -1 : 1
  return 0
}

// Sunbeam has a window sofa facing across the aisle towards the sea.
// Borough Red mixes a side bench with a pair of transverse seats.
function mixed(g: T.Group, style: string, s: number, lead: boolean) {
  const local = style === 'local', seaside = style === 'coast', swift = style === 'swift'
  const frame = local ? '#714333' : seaside ? '#154668' : swift ? '#372d57' : '#49372c'
  const fabric = local ? '#ba483c' : seaside ? '#15839c' : swift ? '#334f9b' : '#ad613b'
  const piping = seaside ? '#ffcc47' : swift ? '#d9bc81' : '#f0d3a3'
  const x = s * .637
  const bench = !bayFacing(style, s, false)
  for (const z of rows) {
    const along = z < 0 ? (bench ? 0 : 1) : bayFacing(style, s, z > 2)
    if (along === 0) {
      if (z > 2) continue
      const length = z < 0 ? 1.31 : 2.89, mid = z < 0 ? z : 2.265
      box(g, frame, x, .535, mid, .58, .21, length)
      box(g, seatColour(z, fabric), x, .639, mid, .612, .12, length)
      box(g, frame, s * .913, .856, mid, .103, .52, length)
      const panels = z < 0 ? 3 : 7
      for (let j = 0; j < panels; j++) {
        const at = mid + length * ((j + .5) / panels - .5)
        box(g, fabric, s * .859, .892, at, .101, .431, length / panels - .012)
        box(g, piping, s * .798, 1.023, at, .03, .032, length / panels - .012)
      }
      for (const d of sides) box(g, frame, x, .779, mid + d * length / 2, .59, .185, .07)
      continue
    }
    const back = z - along * .398
    const top = lead && z < 0 ? 1.16 : swift ? 1.49 : local ? 1.077 : 1.25
    for (const offset of bench || seaside || style === 'rivet' ? [.637] : banks) {
      const x = s * offset, w = seaside || style === 'rivet' ? 1 : .52
      box(g, frame, x, .532, z, .39 * w, .206, .49)
      box(g, seatColour(z, fabric), x, .64, z, .58 * w, .12, .72)
      box(g, frame, x, (top + .56) / 2, back, .584 * w, top - .56, .109)
      box(g, fabric, x, (top + .655) / 2, back + along * .067, .535 * w, top - .69, .08)
      box(g, piping, x, top, back, .6 * w, .043, .134)
      if (swift) {
        box(g, ivory, x, top - .1, back, .428 * w, .188, .231)
        box(g, brass, x - s * .14, .79, z, .048, .064, .55)
        box(g, '#7a4c39', x, 1.012, back - along * .07, .42 * w, .252, .036)
      }
    }
  }
  if (seaside && !bench) {
    box(g, frame, x, .635, 2.265, .08, .417, .15)
    box(g, ivory, x, .855, 2.265, .573, .054, .452)
    box(g, piping, x, .842, 2.265, .59, .032, .47)
  }
  // A short rack on the local, continuous brass rails in the streamlined
  // saloon and a luggage shelf above the transverse side of the mixed cars.
  if (!bench) {
    const length = swift ? 7.52 : 2.92
    const mid = swift ? 0 : 2.27
    for (const edge of [.515, .667, .819]) box(g, piping, s * edge, 1.797, mid, .043, .047, length)
    for (const d of sides) box(g, frame, s * .718, 1.772, mid + d * (length / 2 - .06), .486, .066, .067)
  } else {
    disk(g, piping, s * .46, 1.169, .811, .024, 1.49)
    box(g, frame, s * .66, 1.901, .811, .477, .044, .06)
  }
}

// Stainless steel islands of moulded bucket seats and split grab poles.
function hudson(g: T.Group, s: number) {
  const steel = '#b5c6cc'
  for (const [mid, count] of [[-1.59, 1], [2.265, 3]]) {
    box(g, steel, s * .692, .542, mid, .49, .153, count * .672)
    for (let i = 0; i < count; i++) {
      const z = mid + (i - (count - 1) / 2) * .675
      box(g, seatColour(mid, '#3a92df'), s * .635, .65, z, .565, .119, .644)
      box(g, '#2d71ae', s * .873, .892, z, .103, .478, .634).rotation.z = -s * .19
      box(g, steel, s * .362, .671, z, .049, .08, .629)
    }
    const edge = mid + Math.sign(mid) * count * .333
    for (const at of [mid - count * .333, mid + count * .333]) {
      box(g, steel, s * .65, .856, at, .564, .473, .042)
      box(g, '#536978', s * .65, 1.1, at, .58, .039, .054)
    }
    disk(g, steel, s * .402, 1.193, edge, .028, 1.523)
    box(g, steel, s * .438, 1.921, mid, .055, .056, count * .69)
  }
}

function throne(g: T.Group, s: number) {
  for (const z of rows) {
    box(g, '#cc302a', s * 0.665, 0.532, z, 0.53, 0.23, 0.894)
    box(g, seatColour(z, '#ff6243'), s * 0.665, 0.646, z, 0.598, 0.111, 0.969)
    box(g, '#cc302a', s * 0.864, 1.029, z, 0.136, 0.825, 0.915)
    for (const d of sides) {
      box(g, brass, s * 0.864, 1.107, z + d * 0.423, 0.159, 0.968, 0.139)
      disk(g, '#ff5745', s * 0.864, 1.616, z + d * 0.423, 0.064, 0.076)
      box(g, brass, s * 0.664, 0.798, z + d * 0.423, 0.563, 0.198, 0.131)
    }
    box(g, brass, s * 0.864, 1.423, z, 0.153, 0.289, 0.28).rotation.x = Math.PI / 4
  }
  for (let i = -6; i <= 6; i++)
    box(g, i % 2 ? '#dc3936' : '#ffcf29', s * 0.673, 1.986, i * 0.58, 0.053, 0.285, 0.285).rotation.x = Math.PI / 4
}

export function fittings(g: T.Group, style: string, lead: boolean, glassFloor: boolean, dining: boolean) {
  const classic = style === 'heritage' || steamPowered(style)
  const floor = style === 'mono' ? '#193657' : style === 'brick' ? '#3682d5' : '#546578'
  if (classic) {
    for (let i = -5; i <= 5; i++)
      box(g, i % 2 ? '#af673e' : '#c6844d', i * 0.173, 0.413, 0, 0.17, 0.018, 7.94)
  } else if (!glassFloor) box(g, floor, 0, 0.413, 0, 1.94, 0.018, 7.94)
  if (lead && steamPowered(style)) return engineRoom(g, style === 'wood')
  const trim = classic ? brass : style === 'mono' ? '#51fff5' : engine(style)[3]
  if (style === 'heritage') box(g, '#75304a', 0, 0.424, 0, 0.655, 0.006, 7.94)
  for (const s of sides) {
    box(g, trim, s * 0.31, 0.429, 0, 0.038, 0.006, 7.93)
    if (dining && !classic && style !== 'brick' && style !== 'mono') {
      express(g, s, false, true)
      continue
    }
    if (style === 'steam' || style === 'pacific') {
      saloon(g, s, false)
      continue
    }
    switch (style) {
      case 'express': express(g, s, lead); break
      case 'swift': case 'local': case 'coast': case 'rivet': mixed(g, style, s, lead); break
      case 'gotham': hudson(g, s); break
      case 'electric': commuterSeats(g, s); break
      case 'mono': pod(g, s); break
      case 'tube': case 'metro': rapid(g, s, style === 'metro'); break
      case 'wood': timber(g, s); break
      case 'heritage': saloon(g, s, true); break
      case 'brick': throne(g, s); break
    }
  }
}
