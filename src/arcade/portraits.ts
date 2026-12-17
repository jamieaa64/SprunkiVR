import { deluxe, packURL } from '../characters/deluxe'
import type { Parts } from './common'

type Card = Parts['pack']['cards'][number]
const sheets = new Map<string, HTMLImageElement>()
export function portrait(card: Card) {
  const { pack } = card
  const local = pack === 'oc-deluxe' && deluxe?.[card.index]
  const key = local ? card.id : pack
  let image = sheets.get(key)
  if (!image) {
    image = new Image()
    image.src = local
      ? packURL(local.icon || local.poses[0])
      : pack === 'dino'
        ? './dinosaurs.webp'
        : './sprunkis.webp'
    sheets.set(key, image)
  }
  return image
}

export function paintPortrait(
  c: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
  size: number,
) {
  const img = portrait(card)
  if (!img.naturalWidth) return
  if (card.pack === 'oc-deluxe') c.drawImage(img, x, y, size, size)
  else
    c.drawImage(
      img,
      (card.index % 5) * 256,
      Math.floor(card.index / 5) * 256,
      256,
      256,
      x,
      y,
      size,
      size,
    )
}
