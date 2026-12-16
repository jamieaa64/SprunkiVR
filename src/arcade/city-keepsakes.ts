import * as T from 'three'
import { bake, box, group, type Parts } from './common'
import type { RoomKind } from './city-house-decor'

type Card = Parts['pack']['cards'][number]
type Guest = { card: Card; pack: 'dino' | 'sprunki'; address: number }
const sheets = new Map<string, HTMLImageElement>()
function atlas(pack: Guest['pack']) {
  let image = sheets.get(pack)
  if (!image) {
    image = new Image()
    image.src = pack === 'dino' ? './dinosaurs.webp' : './sprunkis.webp'
    sheets.set(pack, image)
  }
  return image
}

// A small enamel badge on each print recalls something from that friend's
// card. These silhouettes also work at a distance, without an emoji font.
const stamps: Record<string, string> = {
  oren: 'M-16 3V0A16 16 0 0 1 16 0V3H12V0A12 12 0 0 0 -12 0V3ZM-17 0H-8V14H-17ZM8 0H17V14H8Z',
  raddy: 'M-17 -6Q0 -17 17 -6L11 5L8 2V15H-8V2L-11 5Z',
  vineria: 'M0 16Q-1 -15 16 -15Q18 5 4 4V16ZM-2 9Q-18 10 -16 -9Q-3 -9 -2 9',
  sky: 'M-14 -6A6 6 0 1 1 -6 -12Q0 -15 6 -12A6 6 0 1 1 14 -6C28 23 -28 23 -14 -6',
  durple: 'M-17 0H1L13 -11V13L1 5H-17ZM-10 -6H-6V-1H-10ZM-4 -6H0V-1H-4Z',
  'mr-tree': 'M-4 16V6C-20 10 -21 -9 -10 -9C-6 -22 9 -18 10 -10C21 -9 19 9 4 6V16Z',
  wenda: 'M-14 -12L-4 -6H4L14 -12V5C13 18 -13 18 -14 5Z',
  pinki: 'M0 16L-15 0C-26 -13 -6 -21 0 -9C6 -21 26 -13 15 0Z',
  gray: 'M7 -16A17 17 0 1 0 16 10A16 16 0 0 1 7 -16',
  tunner: 'M0 -18L5 -6L18 -5L8 4L11 17L0 10L-11 17L-8 4L-18 -5L-5 -6Z',
  dino: 'M-12 15Q-6 5 -17 -5Q-12 -7 -4 -2L0 -17L4 -2Q12 -7 17 -5Q6 5 12 15Q0 9 -12 15',
  inventor: 'M4 -17L-13 3H-2L-5 17L14 -4H3Z',
  music: 'M-7 -11L13 -16V7A7 6 0 1 1 9 2V-7L-3 -4V12A7 6 0 1 1 -7 7Z',
}

function photo(
  c: CanvasRenderingContext2D,
  person: Guest,
  x: number,
  y: number,
  size: number,
  angle: number,
) {
  const { card, pack } = person
  const img = atlas(pack)
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size / 256, size / 256)
  const rect = (x: number, y: number, w: number, h: number, r: number, tint: string) => {
    c.fillStyle = tint
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  rect(-128, -145, 264, 321, 9, '#1d163659')
  rect(-128, -156, 256, 317, 9, '#fffaf0')
  rect(-116, -144, 232, 244, 5, card.color)
  c.fillStyle = '#fff9e39e'
  c.fill()
  c.save()
  c.clip()
  c.strokeStyle = '#fff9eb80'
  c.lineWidth = 6
  for (let t = 0; t < 15; t++) {
    const a = (t * 2 * Math.PI) / 15
    c.beginPath()
    c.moveTo(65 * Math.cos(a), 65 * Math.sin(a) - 22)
    c.lineTo(180 * Math.cos(a), 180 * Math.sin(a) - 22)
    c.stroke()
  }
  if (img.naturalWidth)
    c.drawImage(
      img,
      (card.index % 5) * 256,
      Math.floor(card.index / 5) * 256,
      256,
      256,
      -116,
      -137,
      232,
      232,
    )
  c.restore()
  c.fillStyle = '#2c2450'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '700 38px Fredoka,sans-serif'
  c.fillText(card.name, 0, 131, 227)
  rect(-40, -169, 80, 31, 5, '#ffe27bec')
  c.translate(98, 79)
  rect(-28, -28, 56, 56, 28, '#fffaf0')
  rect(-24, -24, 48, 48, 24, '#372d5b')
  c.fillStyle = '#ffe17a'
  const motif =
    pack === 'dino'
      ? stamps.dino
      : (stamps[card.id] ??
        (['clukr', 'garnold', 'computer', 'fun-bot'].includes(card.id) ? stamps.inventor : stamps.music))
  c.fill(new Path2D(motif))
  c.restore()
}

function draw(map: T.CanvasTexture, people: Guest[], home: boolean, accent: T.Color) {
  const canvas = map.image as HTMLCanvasElement
  const c = canvas.getContext('2d')!
  const { width: w, height: h } = canvas
  c.fillStyle = accent.clone().lerp(new T.Color('#2b244d'), 0.83).getStyle()
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#fffce433'
  for (let y = 24; y < h; y += 48)
    for (let x = y % 96; x < w; x += 48) {
      c.beginPath()
      c.arc(x, y, 4, 0, 2 * Math.PI)
      c.fill()
    }
  if (!people.length) {
    c.fillStyle = '#fff3b9'
    c.textAlign = 'center'
    c.font = '700 72px Fredoka,sans-serif'
    c.fillText(home ? 'Welcome home!' : 'Join our team!', w / 2, h * 0.56)
  } else {
    const size = Math.min(0.68 * h, w / (people.length * 1.15 + 0.12))
    // The team board hangs over a long countertop. Set type alongside the
    // photos so even a single member gets a full-sized welcome sign.
    const captionWidth = home ? 0 : (w - size * 1.14 * people.length) * 0.76
    if (!home) {
      const x = captionWidth * 0.57
      c.save()
      c.translate(x, 77)
      c.fillStyle = '#ffdc66'
      for (const i of [-1, 0, 1]) {
        c.save()
        c.translate(i * 63, Math.abs(i) * 15)
        c.scale(i ? 1.35 : 1.8, i ? 1.35 : 1.8)
        c.fill(new Path2D(stamps.tunner))
        c.restore()
      }
      c.textAlign = 'center'
      c.fillStyle = '#fff5e8'
      c.font = '700 61px Fredoka,sans-serif'
      c.fillText('Meet the', 0, 110, captionWidth * 0.93)
      c.fillStyle = '#ffe393'
      c.font = '700 95px Fredoka,sans-serif'
      c.fillText('team!', 0, 200, captionWidth * 0.93)
      c.restore()
    }
    const step = size * 1.14
    people.forEach((person, i) =>
      photo(
        c,
        person,
        (w + captionWidth) / 2 + (i - (people.length - 1) / 2) * step,
        h / 2,
        size,
        (i % 2 ? 1 : -1) * 0.065,
      ),
    )
  }
  map.needsUpdate = true
}

// Cache the vertex indices once, before the first recolour. Changing beds
// never mutates shared materials or adds coplanar overlays to the room.
function paintwork(room: T.Group, kind: RoomKind) {
  const home = kind === 'home'
  const areas = home ? ['Shell', 'Bedroom', 'Third bed'] : ['Workplace']
  const parts = areas.flatMap((name) => {
    const mesh = room.getObjectByName(name)?.children[0]
    if (!(mesh instanceof T.Mesh)) return []
    const colors = mesh.geometry.getAttribute('color') as T.BufferAttribute
    const byTint = new Map<number, number[]>()
    const color = new T.Color()
    for (let i = 0; i < colors.count; i++) {
      const hex = color.fromBufferAttribute(colors, i).getHex()
      if (!byTint.has(hex)) byTint.set(hex, [])
      byTint.get(hex)!.push(i)
    }
    return [{ colors, byTint }]
  })
  return (swatches: Record<string, T.Color>) => {
    for (const { colors, byTint } of parts) {
      for (const [hex, tint] of Object.entries(swatches))
        for (const i of byTint.get(parseInt(hex, 16)) ?? []) colors.setXYZ(i, tint.r, tint.g, tint.b)
      colors.needsUpdate = true
    }
  }
}

export function decorate(room: T.Group, kind: RoomKind) {
  const home = kind === 'home'
  const frame = group(room)
  frame.name = home ? 'Family portrait' : 'Team portrait'
  if (home) frame.position.set(0, 2.18, -3.94)
  else {
    frame.position.set(3.94, 2.47, 0)
    frame.rotation.y = -Math.PI / 2
  }
  const w = home ? 2.43 : 4.15,
    h = home ? 1.62 : 1.13
  box(frame, '#975232', 0, 0, 0.047, w + 0.16, h + 0.16, 0.12)
  box(frame, '#ffe9b8', 0, 0, 0.11, w + 0.12, h + 0.12, 0.055)
  bake(frame)
  const canvas = document.createElement('canvas')
  canvas.width = home ? 900 : 1320
  canvas.height = home ? 600 : 360
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const print = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  print.position.z = 0.15
  frame.add(print)
  const tint = paintwork(room, kind)
  let previous = ''
  return (figures: T.Group[]) => {
    const people = figures.map((f) => f.userData as Guest).filter((p) => p.card)
    const address = figures[0]?.userData.address ?? 0
    const id = address + ':' + people.map((p) => p.card.id).join(',')
    if (id === previous) return
    previous = id
    const ink = new T.Color('#362559'),
      ivory = new T.Color('#fff5db')
    const hue = (i: number) =>
      new T.Color(
        people[i]?.card.color ?? ['#ff9959', '#51b2dd', '#ea77ae', '#7e6ee8'][(i + address) % 4],
      )
        .lerp(ink, 0.28)
        .lerp(ivory, 0.085)
    const main = hue(0),
      other = hue(1)
    tint(
      !home
        ? { [kind === 'office' ? '4562d5' : 'e93b5c']: main }
        : {
            '4572cb': main,
            ec618c: other,
            '9b5cc7': hue(2),
            '95d8da': main.clone().lerp(ivory, 0.67),
            afe7db: main.clone().lerp(ivory, 0.81),
            '238980': main,
            f6854a: other,
            ff9752: other.clone().lerp(ivory, 0.2),
            d63b70: main,
            '45beae': other.clone().lerp(ink, 0.15),
          },
    )
    const refresh = () => {
      if (id === previous) draw(map, people, home, main)
    }
    refresh()
    for (const pack of new Set(people.map((p) => p.pack))) {
      const image = atlas(pack)
      if (!image.complete) image.addEventListener('load', refresh, { once: true })
    }
  }
}
