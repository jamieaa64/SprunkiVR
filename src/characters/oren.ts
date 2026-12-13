import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Sculpt } from '../sculpt'

// Both costumes have a gap above the forehead. The band crosses in front
// of the antennae, then meets the flat pads inside the orange ear cups.
export function orenHeadgear(p: Sculpt, orange: string, night: boolean, antennae = true) {
  const peach = night ? '#996e4d' : '#ffb780'
  p.solid(peach, new T.TorusGeometry(212, 12, 10, 40, Math.PI).scale(1, 1.16, 1.85).translate(0, 26, 12))
  for (const s of [-1, 1]) {
    p.solid(peach, new RoundedBoxGeometry(39, 158, 174, 2, 10).translate(s * 201, 0, 0))
    p.orb(orange, s * 207, 0, 0, 64, 73, 78)
    if (antennae) {
      p.branch(orange, [s * 120, 120, -23], [s * 233, 233, -23], 11)
      p.orb(orange, s * 233, 233, -23, 55)
    }
  }
}
