import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { freeze } from '../characters'
import { disk, group, note, vec, type Parts } from './common'
import { board, landing, matches, pair, plunge, voice, width, left } from './drop-rules.mjs'

type Board = ReturnType<typeof board>
const slots = [9, 17, 13] // Sky, Pinki, Simon
const colours = ['#58ebff', '#ff83cd', '#ffe659']
const paint = (color: string) => new T.MeshBasicMaterial({ color })

function mural(parent: T.Group, w: number, h: number, pixels: number) {
  const canvas = document.createElement('canvas')
  canvas.width = pixels
  canvas.height = Math.round(pixels * h / w)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  parent.add(face)
  return { face, map, c: canvas.getContext('2d')! }
}

// A twilight concert over the water. Keep the distant scenery on one
// backdrop so the live singers and the two wells get the draw budget.
function twilight(world: T.Group) {
  const { face, c } = mural(world, 80, 40, 3072)
  face.position.z = -12
  const sky = c.createLinearGradient(0, 280, 0, 1080)
  for (const [y, colour] of [[0, '#131446'], [0.36, '#533ba1'], [0.65, '#be68ba'],
    [0.85, '#ff977a'], [1, '#ffda8b']] as const) sky.addColorStop(y, colour)
  c.fillStyle = sky
  c.fillRect(0, 0, 3072, 1536)
  for (let i = 1; i < 600; i++) {
    const x = (i * 571.7) % 3072, y = 180 + (i * i * 13.11) % 680
    const r = i % 7 === 0 ? 3 : 1.3
    c.fillStyle = i % 2 ? '#ffffffad' : '#fddc95'
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
    if (r === 3) {
      c.fillRect(x - 1, y - 9, 2, 18)
      c.fillRect(x - 9, y - 1, 18, 2)
    }
  }
  const glow = c.createRadialGradient(2060, 740, 85, 2060, 740, 330)
  glow.addColorStop(0, '#ffbd7e88')
  glow.addColorStop(1, '#ff997000')
  c.fillStyle = glow
  c.fillRect(1700, 380, 720, 720)
  c.fillStyle = '#fff1ae'
  for (let y = -122; y < 122; y++) {
    const w = Math.sqrt(122 ** 2 - y ** 2)
    if (y < 0 || y % 21 > y / 10) c.fillRect(2060 - w, 740 + y, w * 2, 1)
  }
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ['#884e9f', '#583b8f', '#352866'][i]
    c.beginPath()
    c.moveTo(0, 1075)
    for (let x = 0; x <= 3136; x += 64)
      c.lineTo(x, 871 + 62 * i + 68 * Math.sin(x * 0.016 + i * 3) + 53 * Math.cos(x * 0.039 - i))
    c.lineTo(3136, 1075)
    c.fill()
  }
  const lake = c.createLinearGradient(0, 1050, 0, 1390)
  lake.addColorStop(0, '#ab68b6')
  lake.addColorStop(1, '#151641')
  c.fillStyle = lake
  c.fillRect(0, 1050, 3072, 500)
  for (let i = 1; i < 260; i++) {
    c.fillStyle = i % 2 ? '#ffb2bd77' : '#aca3ff66'
    c.fillRect(i * 571 % 3072, 1050 + i * i % 300, 12 + i % 73, 2)
  }
}

function singer(pack: Parts['pack'], slot: number) {
  const rig = pack.performer(slot, false)
  rig.animate(0.36, 0.5, true, { talking: false, kiss: 0, mouth: 'grin' })
  const head = rig.root.getObjectByName(pack.cards[slot].id + '-head') as T.Group
  head.removeFromParent()
  head.position.set(0, 0, 0)
  head.rotation.set(0, 0, 0)
  const model = freeze(head)
  model.scale.setScalar(slot === 13 ? 1.65 : slot === 17 ? 1.73 : 2.08)
  model.position.y = slot === 17 ? -0.13 : -0.04
  return model
}

function cabinet(parent: T.Group, models: T.Group[], accent: string) {
  const root = group(parent)
  function slab(w: number, h: number, d: number, r: number, colour: string, z: number) {
    const block = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, r),
      new T.MeshStandardMaterial({ color: colour, roughness: 0.36 }))
    block.position.z = z
    root.add(block)
    return block
  }
  slab(6.94, 11.93, 1.12, 0.43, '#372464', -0.7)
  slab(6.79, 11.77, 0.65, 0.31, accent, -0.3)
  slab(6.6, 11.57, 0.49, 0.24, '#261947', -0.16)
  const grid = mural(root, 6.14, 10.14, 768)
  grid.face.position.set(0, -0.54, 0.094)
  grid.c.fillStyle = '#110f31'
  grid.c.fillRect(0, 0, 768, 1269)
  const unit = 768 / 6.14
  for (let i = 0; i < 60; i++) {
    grid.c.beginPath()
    grid.c.roundRect((i % width + 0.1) * unit, (Math.floor(i / width) + 0.1) * unit, unit * 0.94, unit * 0.94, 27)
    grid.c.fillStyle = i % 12 < 6 ? '#24204a' : '#292352'
    grid.c.fill()
  }
  const panel = mural(root, 6.12, 0.94, 918)
  panel.face.position.set(0, 5.04, 0.1)
  const gold = paint('#ffcf46'), white = paint('#fffada')
  const rim = new T.TorusGeometry(0.456, 0.045, 8, 36)
  const line = new T.TorusGeometry(0.43, 0.022, 6, 36)
  const tones = colours.map(paint)
  const pads = colours.map(color => paint('#' + new T.Color(color).multiplyScalar(0.19).getHexString()))
  const coin = new T.CircleGeometry(0.44, 32)
  const pool: T.Group[][] = [[], [], []]
  const used = [0, 0, 0]
  function piece(n: number, x: number, y: number, scale = 1, active = false) {
    const k = voice(n) - 1
    let g = pool[k][used[k]++]
    if (!g) {
      g = group(root)
      const circle = new T.Mesh(coin, pads[k])
      circle.position.z = -0.06
      g.add(circle, new T.Mesh(line, tones[k]), new T.Mesh(rim, gold), models[k].clone())
      pool[k].push(g)
    }
    g.visible = true
    g.position.set(x, y, active ? 0.62 : 0.29)
    g.scale.setScalar(scale)
    g.children[2].visible = n > 3 || active
    const ring = g.children[2] as T.Mesh
    ring.material = active ? white : gold
    return g
  }
  const ghosts = [0, 1].map(() => {
    const ring = new T.Mesh(line, white)
    root.add(ring)
    return ring
  })
  const link = new T.Mesh(new T.CapsuleGeometry(0.12, 0.86, 4, 10), white)
  root.add(link)
  let caption = '', previous = '', flash = 0, fall = 0
  let popping: number[] = []
  const stars = Array.from({ length: 18 }, (_, i) => {
    const star = new T.Mesh(new T.OctahedronGeometry(0.09), i % 2 ? gold : white)
    root.add(star)
    return star
  })
  const origin = -5.04
  const motion = [vec(), vec()]
  function draw(b: Board, label: string, dt: number, time: number) {
    used.fill(0)
    const title = label + '   ·   ' + left(b) + ' left'
    if (title !== caption) {
      caption = title
      const c = panel.c
      c.fillStyle = '#21183f'
      c.fillRect(0, 0, 918, 141)
      c.textBaseline = 'middle'
      c.font = '700 65px Fredoka,sans-serif'
      c.fillStyle = accent
      c.fillText(title, 14, 70, 465)
      c.font = '700 48px Fredoka,sans-serif'
      c.fillStyle = '#fff8dc'
      c.fillText('NEXT', 520, 72)
      panel.map.needsUpdate = true
    }
    piece(b.nextA, 1.94, 5.04, 0.68)
    piece(b.nextB, 2.66, 5.04, 0.68)
    const state = b.state + b.chain
    if (state !== previous && b.state === 'burst') {
      popping = matches(b.cells)
      flash = 0.62
    }
    flash -= dt
    stars.forEach((star, i) => {
      star.visible = flash > 0 && !!popping.length
      if (!star.visible) return
      const cell = popping[i % popping.length], angle = i * 2.4, t = 0.62 - flash
      star.position.set(cell % width - 2.5 + Math.cos(angle) * t * 2.5,
        origin + Math.floor(cell / width) + (3 + Math.sin(angle) * 2) * t - 5 * t * t, 0.9 + t)
      star.scale.setScalar(2 * flash)
    })
    b.cells.forEach((n, i) => {
      if (!n) return
      const pop = b.state === 'burst' && popping.includes(i)
      const scale = pop ? Math.max(0.08, Math.min(1.18, (flash - 0.27) * 6)) : 1
      const g = piece(n, i % width - 2.5, origin + Math.floor(i / width), scale)
      g.rotation.z = 0.055 * Math.sin(time * 3 + i)
    })
    fall = b.state === 'plunge' ? Math.min(1, fall + dt / plunge) : 0
    link.visible = b.state === 'fall'
    ghosts.forEach(g => g.visible = link.visible)
    if (link.visible || fall) {
      const targets = landing(b)
      targets.forEach(([x, y, n], i) => {
        ghosts[i].position.set(x - 2.5, origin + y, 0.2)
        ghosts[i].material = tones[n - 1]
        ghosts[i].scale.setScalar(0.76 + 0.07 * Math.sin(time * 6))
      })
      pair(b).forEach(([x, y, n], i) => {
        y += (targets[i][1] - y) * fall ** 2
        const pos = motion[i]
        const ease = fall || previous !== state || Math.abs(pos.y - origin - y) > 2 ? 1 : 1 - Math.exp(-22 * dt)
        pos.x += (x - 2.5 - pos.x) * ease
        pos.y += (origin + y - pos.y) * ease
        piece(n, pos.x, pos.y, 1, true).rotation.z = 0
      })
      link.position.copy(motion[0]).lerp(motion[1], 0.5).z = 0.49
      link.rotation.z = Math.atan2(motion[0].x - motion[1].x, motion[1].y - motion[0].y)
    }
    previous = state
    pool.forEach((list, k) => {
      for (let i = used[k]; i < list.length; i++) list[i].visible = false
    })
  }
  return { root, draw }
}

export function dropStage(pack: Parts['pack'], race: boolean) {
  const world = new T.Group()
  twilight(world)
  const models = slots.map(slot => singer(pack, slot))
  const home = cabinet(world, models, '#69ffee')
  const away = race ? cabinet(world, models, '#ff8ebe') : undefined
  const band = race ? [] : [0, 17].map((slot, i) => {
    const actor = pack.performer(slot, false)
    const stand = group(world, i ? 6.6 : -6.6, -4.8, -0.9)
    disk(stand, '#342453', 0, -0.43, 0, 2.2, 0.95)
    disk(stand, i ? '#ff72c9' : '#68faff', 0, 0, 0, 2.24, 0.14)
    disk(stand, '#594988', 0, 0.13, 0, 2.1, 0.15)
    stand.add(actor.root)
    actor.root.scale.setScalar(5.7)
    actor.root.rotation.y = i ? -0.37 : 0.37
    const notes = [0, 1, 2].map(j => note(stand, ['#ffdb60', '#7cfff7', '#ff99dd'][j],
      (j - 1) * 1.28, 6, 0, 1.34))
    return { actor, stand, notes }
  })
  const eye = vec(), look = vec()
  return {
    world,
    draw(mine: Board, theirs: Board | undefined, dt: number, time: number) {
      home.draw(mine, race ? 'You' : 'Stage ' + mine.level, dt, time)
      if (theirs) away?.draw(theirs, 'Rival', dt, time)
      band.forEach(({ actor, notes }, i) => {
        const singing = mine.state === 'burst'
        notes.forEach((n, j) => {
          const beat = time * 2.6 + j * 1.1 + i
          n.position.y = 6.1 + 0.62 * Math.sin(beat) + Number(singing) * 0.42
          n.rotation.z = 0.3 * Math.cos(beat)
        })
        actor.animate(time + i * 0.5, singing ? 1 : 0.32, true, { talking: singing, kiss: 0 }, 0)
        actor.root.position.y = 0.21 + (singing ? 0.48 : 0.1) * Math.abs(Math.sin(time * 5))
      })
    },
    camera(aspect: number, xr: boolean) {
      const small = aspect < 1.04 && !xr
      if (away) {
        away.root.scale.setScalar(small ? 0.38 : 0.94)
        home.root.position.x = small ? -1.48 : -3.76
        away.root.position.set(small ? 3.69 : 3.76, small ? 3.4 : 0, 0)
        away.root.rotation.y = -0.12
        home.root.rotation.y = small ? 0 : 0.09
      }
      for (const { stand } of band) stand.visible = aspect >= 1.15
      const span = Math.max(xr ? 16 : innerHeight < 510 ? 19 : 15.7, (away ? small ? 10.6 : 15.4 : 7.6) / aspect)
      look.y = xr ? -1.33 : 0
      eye.set(0, 1.5 + look.y, span * 1.29)
      return { eye, look, fov: 42 }
    },
  }
}
