import { dayFigure } from './day'
import { black } from './catalog.mjs'
import { deluxeRig } from './deluxe-rig'

export type DeluxeCard = {
  number: number
  name: string
  color: string
  part: string
  icon: string | null
  poses: [string, string]
  tracks: string[][]
  takes: { name: string; seconds: number }[][]
}

// Only the local Vite dev server supplies this manifest. It never passes
// through public/ or the production bundle.
declare const __OC_DELUXE__: DeluxeCard[] | null
export const deluxe =
  import.meta.env.DEV && typeof __OC_DELUXE__ !== 'undefined' ? __OC_DELUXE__ : null
export const packURL = (name: string) =>
  import.meta.env.DEV ? '/.local-packs/oc-deluxe/' + name : ''

export function deluxeFigure(card: DeluxeCard, night: boolean) {
  if (!import.meta.env.DEV || !deluxe) throw Error('Local pack missing')
  // The supplied switch has only one costume. Share Meadow Hop's daylight form.
  if (card.number === black.number && !night) return dayFigure(black.id)
  return deluxeRig(card.number, night)
}
