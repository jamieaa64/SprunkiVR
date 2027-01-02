import { tread } from './rail-dimensions.mjs'
import { box, cone, disk } from './common'
import { beam, gold, ink, lampPair, sides, sill, snow, stripe, type Body } from './rail-body'

const red = '#dd383b', blue = '#2857bd', banana = '#ffd049'

export function castle(b: Body) {
  const { shell: g, paint, lead, last } = b
  sill(b, blue, 0.33, 1.039)
  stripe(paint, snow, 1.018, 0.581, 0.344)
  box(g, blue, 0, 2.162, 0, 2.078, 0.228, 8.048)
  for (const s of sides) {
    for (const end of sides) {
      for (let i = 0; i < 4; i++) {
        const z = end * (1.073 + i * 0.84)
        box(g, i % 2 ? banana : red, s * 1.014, 0.896, z, 0.075, 0.244, 0.816)
      }
      for (const z of [0.786, 2.34, 3.88]) {
        box(g, blue, s * 0.966, 1.534, end * z, 0.184, 1.1, 0.262)
        box(g, banana, s * 0.966, 1.825, end * z, 0.216, 0.155, 0.397)
      }
      for (const z of [1.563, 3.113]) for (const d of sides)
        beam(g, red, [s * 0.973, 1.76, end * z + d * 0.654], [s * 0.973, 2.094, end * z + d * 0.261], 0.176)
    }
    for (let i = 0; i < 8; i++) {
      const z = -3.5 + i
      if ((lead && z < -3) || (last && z > 3)) continue
      box(g, i % 2 ? red : blue, s * 0.784, 2.396, z, 0.479, 0.321, 0.546)
      disk(g, banana, s * 0.784, 2.607, z, 0.19, 0.121)
    }
    for (const z of [-2.866, 2.866]) {
      disk(g, ink, s * tread, 0.185, z, 0.404, 0.241).rotation.z = Math.PI / 2
      disk(g, red, s * (tread + .13), 0.185, z, 0.32, 0.07).rotation.z = Math.PI / 2
      disk(g, banana, s * (tread + .18), 0.185, z, 0.165, 0.075).rotation.z = Math.PI / 2
    }
    if (lead || last) {
      const z = lead ? -3.841 : 3.841
      box(g, red, 0.847 * s, 1.29, z, 0.412, 1.891, 0.626)
      disk(g, blue, s * 0.749, 2.34, z, 0.365, 0.491)
      disk(g, banana, s * 0.749, 2.56, z, 0.403, 0.097)
      cone(g, red, s * 0.749, 2.967, z, 0.448, 0.768)
      disk(g, gold, s * 0.749, 3.346, z, 0.057, 0.128)
    }
  }
  if (!lead) return
  box(g, red, 0, 0.526, -4.332, 1.967, 0.299, 0.936)
  box(g, banana, 0, 0.858, -4.24, 1.728, 0.366, 0.59)
  box(g, ink, 0, 0.759, -4.541, 0.781, 0.571, 0.051)
  for (let i = -2; i <= 2; i++) box(g, gold, i * 0.139, 0.796, -4.58, 0.061, 0.51, 0.077)
  lampPair(b, 0.632, 0.86, -4.548, 0.233, 0.194)
  box(g, red, 0, 2.121, -4.029, 1.202, 0.205, 0.239)
  box(g, banana, 0, 2.219, -4.171, 0.347, 0.381, 0.119).rotation.z = Math.PI / 4
}
