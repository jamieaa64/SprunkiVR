import { mainline } from './rail-mainline.mjs'
// Distances follow the service from Central to Sunset Pier. Fold the return
// trip back along the same shore, including the tiles beyond each platform.
import { outingX, seasideLine, distanceLine } from './valley.mjs'

export const coastLength = seasideLine.span * seasideLine.end
export const step = 2.5
export function milepost(s) {
  const period = 2 * coastLength
  return coastLength - Math.abs(((s % period) + period) % period - coastLength)
}

// Water's edge, width of sand, height of land and exposed rock. Stations
// have level approaches. The broad meadows and narrow coves sit between them.
const points = [
  [0, 39, 22, 0, 0], [112, 27, 14, 0, 0], [200, 16, 4, 2, 1],
  [302, 51, 37, 0, 0], [410, 28, 13, 1, .3], [508, 19, 3, 6, 1],
  [620, 58, 16, 0, 0], [780, 111, 9, 0, .2], [918, 71, 18, 0, 0],
  [1030, 17, 5, 0, .7], [1200, 46, 26, 0, 0],
  [1330, 21, 5, 3, .8], [1418, 39, 2, 23, 1], [1454, 31, 6, 14, .95],
  [1495, 19, 8, .4, .42], [1520, 23, 4, 9, .8], [1560, 48, 5, 29, 1],
  [1650, 21, 3, 12, 1], [1740, 16, 4, 0, 1], [1875, 41, 22, 0, .1],
  [1980, 17, 4, 1, 1], [2130, 29, 3, 16, 1], [2240, 23, 3, 7, 1], [2400, 24, 9, 0, .6],
  [2550, 59, 33, 0, 0], [2700, 91, 13, 0, 0], [2890, 126, 9, 0, .2],
  [3030, 67, 27, 0, 0], [3180, 28, 13, 0, .1], [3260, 17, 4, 4, 1],
  [3390, 36, 22, 0, 0], [3600, 46, 32, 0, 0],
  [3750, 31, 17, 0, 0], [3870, 19, 3, 5, 1], [3970, 31, 3, 14, 1],
  [4150, 18, 4, 1, 1], [4320, 66, 10, 0, .3], [4460, 81, 22, 0, 0],
  [4590, 52, 34, 0, 0], [4800, 32, 17, 0, 0],
]
// Vertical alignment at 60-unit terrain joints. Leave a flat coach length
// either side of platforms and keep the truss decks level at the inlets.
// Shared height samples give the track, ground and rolling stock one datum.
const heights = [
  0,0,.8,2.4,4.5,6.7,8.7,10,10.4,10,8.8,7,4.9,2.9,1.2,.3,0,0,0,0,
  0,0,.8,2.8,5.1,7,7.3,5.3,2.9,.7,.7,1.6,3.7,5.9,7.4,7.6,6.2,4,1.8,0,
  0,0,.7,2.2,4.2,6.5,8.9,11,12.6,13.4,13.7,13.3,12.1,10.2,7.9,5.6,3.4,1.5,.4,0,
  0,0,.8,2.7,4.9,6.9,7.4,5.7,3.3,1,1,1.9,3.5,4.3,4.5,4,2.7,1.3,.4,0,0,
]
export function railHeight(distance) {
  const n = milepost(distance) / 60, i = Math.floor(n)
  return heights[i] + ((heights[i + 1] ?? 0) - heights[i]) * (n - i)
}
export function elevation(trip, s) {
  if (trip.line === distanceLine) return mainline(trip.leg, s, 'y')
  return trip.line === seasideLine ? railHeight(trip.leg * seasideLine.span + s) : 0
}
export function incline(trip, s) {
  return Math.atan2(elevation(trip, s + 4) - elevation(trip, s - 4), 8)
}

const crossings = [990, 1770, 4170]
function bridgeDistance(s) {
  let gap = Infinity
  for (const mid of crossings) gap = Math.min(gap, Math.abs(s - mid))
  return gap
}
export const inlet = s => bridgeDistance(s) < 30
export function shore(s) {
  let i = 1
  while (s > points[i][0]) i++
  const a = points[i - 1], b = points[i]
  const u = (s - a[0]) / (b[0] - a[0])
  const mix = k => a[k] + (b[k] - a[k]) * u * u * (3 - 2 * u)
  const ripple = Math.sin(s * .117) + .59 * Math.sin(s * .24) + .2 * Math.sin(s * 1.27)
  const gap = bridgeDistance(s)
  if (gap < 30) {
    const edge = -7.6 + .67 * ripple + 20 * (gap / 30) ** 8
    return { edge, cliff: 0, foot: edge - 1.4, rock: 1, ripple }
  }
  const blend = Math.min(1, (gap - 30) / 53)
  const water = 12.4 + (mix(1) - 12.4) * blend ** .68 + ripple * (.67 + .33 * blend)
  // A town needs a level terrace between its platform and the beach.
  const away = Math.abs(s - Math.round(s / seasideLine.span) * seasideLine.span)
  const town = Math.max(0, Math.min(1, (115 - away) / 55))
  const edge = water + town * Math.max(0, 44 - water)
  const cliff = (1 - town) * blend * mix(3) * (1 + .08 * Math.sin(s * .185) + .043 * Math.sin(s * .75))
  const rock = 1 + (mix(4) - 1) * blend
  const foot = Math.max(10.6 + 15 * town, edge - (1.4 + (mix(2) - 1.4) * blend))
  return { edge, cliff, foot, rock, ripple }
}

// The landscape follows the chord joining the two ends of each track
// tile. Sample it in the same space for the breakers on the water plane.
export function waterline(distance) {
  const start = Math.floor(distance / 60) * 60
  const a = outingX(seasideLine, start), b = outingX(seasideLine, start + 60)
  const s = milepost(distance)
  return a + (b - a) * (distance - start) / 60 + shore(s).edge
}
