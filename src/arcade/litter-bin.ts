import type * as T from 'three'
import { bake, box, disk, group } from './common'

export function litterBin(parent: T.Group, x: number, z: number) {
  const bin = group(parent, x, 0, z)
  disk(bin, '#106564', 0, 0.342, 0, 0.298, 0.635)
  disk(bin, '#22bfad', 0, 0.642, 0, 0.34, 0.09)
  disk(bin, '#25233e', 0, 0.69, 0, 0.288, 0.012)
  for (let i = -1; i <= 1; i++) box(bin, '#ffebba', i * 0.082, 0.327, 0.3, 0.05, 0.239, 0.04)
  box(bin, '#ffebba', 0, 0.492, 0.3, 0.316, 0.047, 0.041)
  box(bin, '#ffebba', 0, 0.526, 0.3, 0.118, 0.058, 0.039)
  return bake(bin)
}
