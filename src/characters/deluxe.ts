import { dayFigure } from './day'
import { black } from './catalog.mjs'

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

let models: typeof import('./deluxe-rig') | undefined

export async function prepareDeluxe() {
  if (deluxe) models ??= await import('./deluxe-rig')
}

export function deluxeFigure(card: DeluxeCard, night: boolean) {
  if (!models) throw Error('OC Deluxe unavailable')
  // The supplied switch has only one costume. Share Meadow Hop's daylight form.
  if (card.number === black.number && !night) return dayFigure(black.id)
  return models.deluxeRig(card.number, night)
}
