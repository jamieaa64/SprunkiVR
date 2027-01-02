import { cavernLine, distanceLine, newYorkLine, seasideLine } from './valley.mjs'

// In track coordinates. Leave room behind the last coach and for a
// pulled-back orbit camera before recycling any section of the line.
export const margin = 440
export function visibility(line, low) {
  if (line === distanceLine || line === seasideLine) return low ? 380 : 780
  if (line === cavernLine || line === newYorkLine) return low ? 195 : 265
  return low ? 220 : 340
}
