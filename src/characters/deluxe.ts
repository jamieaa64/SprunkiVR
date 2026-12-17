import { dayFigure } from './day'
import { black } from './catalog.mjs'
import { deluxeRig } from './deluxe-rig'

export type DeluxeCard = {
  number: number
  name: string
  color: string
  part: string
  icon: string | null
  tracks: string[][]
}

// Both development and the compiled website use the checked-in game bank.
declare const __OC_BANK__: DeluxeCard[] | null
export const deluxe = typeof __OC_BANK__ === 'undefined' ? null : __OC_BANK__

export function deluxeFigure(card: DeluxeCard, night: boolean) {
  if (!deluxe) throw Error('OC Deluxe unavailable')
  // The supplied switch has only one costume. Share Meadow Hop's daylight form.
  if (card.number === black.number && !night) return dayFigure(black.id)
  return deluxeRig(card.number, night)
}
