import * as T from 'three'
import { band, black, iconURL } from './characters/catalog.mjs'
import type { DeluxeCard } from './characters/deluxe'
import { shape } from './shape'

// A thick, bevelled tile with rounded corners that can be viewed from any angle.
const outline = new T.Shape()
outline.moveTo(-0.16, -0.25)
outline.lineTo(0.16, -0.25)
outline.quadraticCurveTo(0.25, -0.25, 0.25, -0.16)
outline.lineTo(0.25, 0.16)
outline.quadraticCurveTo(0.25, 0.25, 0.16, 0.25)
outline.lineTo(-0.16, 0.25)
outline.quadraticCurveTo(-0.25, 0.25, -0.25, 0.16)
outline.lineTo(-0.25, -0.16)
outline.quadraticCurveTo(-0.25, -0.25, -0.16, -0.25)
const shell = new T.ExtrudeGeometry(outline, {
  depth: 0.08,
  bevelThickness: 0.015,
  bevelSize: 0.012,
  bevelSegments: 2,
  curveSegments: 5,
}).center()
// Paint the cap itself. A separate decal can fight with the cap in a headset's
// depth buffer, particularly when the tile is far away or at a sharp angle.
const { position, normal, uv } = shell.attributes
shell.clearGroups()
const sides: number[] = [],
  cap: number[] = []
for (let i = 0; i < position.count; i += 3) {
  const front = normal.getZ(i) > 0.999 && normal.getZ(i + 1) > 0.999 && normal.getZ(i + 2) > 0.999
  const indices = front ? cap : sides
  indices.push(i, i + 1, i + 2)
  if (front)
    for (let j = i; j < i + 3; j++) uv.setXY(j, 2 * position.getX(j) + 0.5, 2 * position.getY(j) + 0.5)
}

// One material group for the sides and back, another for the painted front.
shell.setIndex([...sides, ...cap])
shell.addGroup(0, sides.length, 0)
shell.addGroup(sides.length, cap.length, 1)

function icon(
  index: number,
  variant: 'a' | 'b' | 'c',
  local: boolean,
  color: string,
  card?: DeluxeCard,
  image = new Image(),
) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  // The standalone synth bank has instrument symbols even without a Scratch extraction.
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 256, 256)
  ctx.font = 'bold 145px sans-serif'
  ctx.fillStyle = variant === 'c' ? '#879394' : '#23223a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(['♩', '♫', '♪'][index % 3], 128, 135)
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 4
  texture.colorSpace = T.SRGBColorSpace
  if (local) {
    const paint = () => {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 256, 256)
      if (card && variant === 'c') ctx.filter = 'grayscale(1)'
      ctx.drawImage(image, 0, 0, 256, 256)
      texture.needsUpdate = true
    }
    if (image.naturalWidth) paint()
    else {
      image.addEventListener('load', paint, { once: true })
      if (!image.src) image.src = card?.icon ?? iconURL(band[index].id, variant)
    }
  }
  return new T.MeshBasicMaterial({ map: texture, fog: false })
}

const sheets = new Map<string, HTMLImageElement>()
function portraitIcon(file: string, index: number, color: string, spent: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  ctx.fillStyle = spent ? '#e0eae2' : color
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = '#fffdf6c9'
  ctx.beginPath()
  ctx.arc(128, 127, 113, 0, 2 * Math.PI)
  ctx.fill()
  let sheet = sheets.get(file)
  if (!sheet) {
    sheet = new Image()
    sheets.set(file, sheet)
    sheet.src = file
  }
  function paint() {
    if (spent) ctx.filter = 'grayscale(1)'
    ctx.drawImage(sheet!, (index % 5) * 256, Math.floor(index / 5) * 256, 256, 256, 11, 11, 234, 234)
    texture.needsUpdate = true
  }
  if (sheet.naturalWidth) paint()
  else sheet.addEventListener('load', paint, { once: true })
  return new T.MeshBasicMaterial({ map: texture, fog: false })
}

export function makeTile(
  root: T.Group,
  bench: T.Group,
  index: number,
  local: boolean,
  color: string,
  card?: DeluxeCard,
) {
  // Launcher and arcade visits never need stage icon canvases. The two
  // sides start with the same paint until the first visible stage frame.
  function block(parent: T.Group, paint: string) {
    const group = new T.Group()
    parent.add(group)
    shape(group, '#262438', 0, -0.012, -0.022, 1.055, 1.055, 1, shell)
    const side = new T.MeshLambertMaterial({ color: paint })
    const face = new T.Mesh<T.ExtrudeGeometry, T.Material[]>(shell, [side, side])
    group.add(face)
    return { group, face }
  }
  const { group, face } = block(root, color)
  const { group: spent, face: usedFace } = block(bench, '#e0eae2')
  let ready: T.Material | undefined
  let held: T.Material | undefined
  let used: T.Material | undefined
  let image: HTMLImageElement | undefined
  function portraits(file: string, tint: string) {
    return {
      ready: portraitIcon(file, index, tint, false),
      used: portraitIcon(file, index, tint, true),
    }
  }
  let dinosaur: ReturnType<typeof portraits> | undefined
  let daylight: ReturnType<typeof portraits> | undefined
  let dino = false
  function setDinosaur(tint?: string) {
    dino = !!tint
    if (tint) dinosaur ??= portraits('./dinosaurs.webp', tint)
    ;(face.material[0] as T.MeshLambertMaterial).color.set(tint ?? color)
  }
  spent.rotation.x = -0.58
  spent.position.y = 0.239
  spent.scale.setScalar(0.84)
  spent.visible = false
  const badge = new T.Group()
  badge.position.set(0.203, 0.203, 0.08)
  spent.add(badge)
  shape(badge, '#20253b', 0, 0, 0, 0.089, 0.089, 0.018)
  shape(badge, '#ffe16c', 0, 0, 0.014, 0.071, 0.071, 0.013)
  shape(badge, '#20253b', 0, 0.021, 0.032, 0.01, 0.031, 0.008)
  shape(badge, '#20253b', 0.014, -0.008, 0.032, 0.01, 0.026, 0.008).rotation.z = 0.92
  function update(
    active: boolean,
    dragging: boolean,
    focus: boolean,
    progress: number,
    waiting: boolean,
    night: boolean,
  ) {
    // All packs put the phase switch in slot 20. Load the eye only at night.
    const dayBlack = !dino && !night && band[index] === black
    if (dayBlack) daylight ??= portraits('./sprunkis.webp', color)
    const portrait = dino ? dinosaur : dayBlack ? daylight : undefined
    if (!portrait && !ready) {
      // Deluxe supplies one picture for both states. Reuse its decoded
      // image for the grey tile only once this character has been placed.
      if (card?.icon) image = new Image()
      ready = icon(index, 'a', local, color, card, image)
      held = image ? ready : icon(index, 'b', local, color, card)
      if (!image) used = icon(index, 'c', local, '#e0eae2', card)
    }
    if (active)
      usedFace.material[1] = portrait?.used ?? (used ??= icon(index, 'c', local, '#e0eae2', card, image))
    spent.visible = active
    badge.visible = waiting
    group.visible = !active || progress < 0.36
    if (!group.visible) return
    face.material[1] = portrait?.ready ?? (dragging ? held! : ready!)
    const lift = dragging ? 0 : focus ? 0.038 : 0
    group.position.y = 0.28 + lift
    group.rotation.x = dragging ? -0.32 : -0.61
    group.rotation.z = dragging ? -0.095 : 0
    const size = active ? Math.max(0, 1 - progress / 0.36) : 1 + 0.19 * (1 - progress)
    group.scale.setScalar(size * (dragging ? 0.86 : focus ? 1.045 : 1))
  }
  return { update, setDinosaur }
}
