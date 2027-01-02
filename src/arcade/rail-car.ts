import * as T from 'three'
import { bake, box, disk, group, smallDisk } from './common'
import { tenderEngine, steamPowered } from './rail-engines.mjs'
import { coaches, longCoaches, spacing } from './rail-walk.mjs'
import { fittings } from './rail-fittings'
import { windowPane, ink, steel, gold, snow, sides, type Body } from './rail-body'
import { express, skyline, skyPod } from './rail-modern'
import { excursion, tube, heritage } from './rail-classic'
import { commuter, commuterDoors } from './rail-commuter'
import { valleyLocal } from './rail-valley-local'
import { subway } from './rail-specials'
import { coachFinish, coat, vehicleShade } from './rail-surfaces'
import { castle } from './rail-bricks'

function wheels(b: Body, style: string) {
  const g = b.shell
  const steam = steamPowered(style)
  const radius = steam ? 0.313 : 0.253
  for (const s of sides) for (const end of sides) {
    if (end < 0 && steam && b.lead) continue
    const axle = end * 2.84
    box(g, ink, s * 0.756, 0.105, axle, 0.26, 0.206, 1.569)
    box(g, steel, s * .925, .15, axle, .064, .052, 1.28)
    for (const y of [.005, .063, .121]) box(g, '#485365', s * .928, y, axle, .11, .035, .28)
    // The locomotive's carrying wheels rotate independently in rail-steam.
    if (steam && b.lead) continue
    for (const z of [axle - 0.42, axle + 0.42]) {
      disk(g, ink, s * 0.762, radius - 0.22, z, radius, 0.251).rotation.z = Math.PI / 2
      disk(g, steam ? gold : steel, s * 0.893, radius - 0.22, z, radius * 0.714, 0.049).rotation.z = Math.PI / 2
      smallDisk(g, ink, s * 0.928, radius - 0.22, z, radius * 0.32, 0.038).rotation.z = Math.PI / 2
    }
  }
}

const doorColours: Record<string, string> = {
  teak: '#8c4822', coast: '#ffcf04', gotham: '#b1bfca', rivet: '#8d263a',
  local: '#d59b39', mono: '#19beba', metro: '#804bd9', tube: '#ffad38', heritage: '#8c2136',
  brick: '#ffc929', express: '#195588', steam: '#a73137', wood: '#965029',
}
function door(parent: T.Group, style: string, side: number) {
  const panel = group(parent, 1.084)
  if (style === 'electric') return commuterDoors(panel, side)
  const tint = doorColours[style]
  if (tenderEngine(style)) {
    // Half-height cab gates give a clear sightline over the footplate.
    // Bake the brass separately so the gate can take the locomotive paint.
    for (const y of [0.755, 1.14]) box(panel, '#9c8554', 0.018, y, 0, 0.008, 0.009, 0.54)
    for (const end of sides) box(panel, '#9c8554', 0.018, 0.947, end * 0.27, 0.008, 0.39, 0.009)
    box(panel, '#c39045', 0, 1.206, 0, 0.055, 0.032, 0.644)
    return panel
  }
  if (style === 'teak') {
    const trim = '#bb8646'
    box(panel, tint, 0, 0.714, 0, 0.055, 0.68, 0.65)
    box(panel, tint, 0, 1.855, 0, 0.055, 0.387, 0.65)
    for (const edge of sides) {
      box(panel, tint, 0, 1.35, edge * 0.281, 0.055, 0.68, 0.087)
      box(panel, trim, 0.029, 0.72, edge * 0.251, 0.005, 0.46, 0.012)
    }
    for (const y of [0.49, 0.95, 1.045, 1.69, 1.96])
      box(panel, trim, 0.029, y, 0, 0.005, 0.012, 0.51)
    box(panel, tint, 0, 1.532, 0, 0.038, 0.031, 0.52)
    box(panel, gold, 0.045, 1.013, -side * 0.216, 0.044, 0.025, 0.134)
    return panel
  }
  if (style === 'coast') {
    // A recessed, rubber-gasketed droplight, pressed metal lower panel,
    // stainless scuff plate and twin seals. Detail both sides of the leaf.
    box(panel, tint, 0, .686, 0, .061, .632, .646)
    box(panel, tint, 0, 1.962, 0, .065, .224, .646)
    box(panel, '#23333b', 0, 1.22, -side * .307, .083, 1.7, .037)
    for (const s of sides) {
      box(panel, tint, 0, 1.425, .275 * s, .065, .86, .088)
      box(panel, '#303e44', 0, 1.42, .224 * s, .073, .846, .033)
      const y = 1.42 + .423 * s
      box(panel, '#253337', 0, y, 0, .073, .039, .476)
      for (const d of sides) {
        box(panel, '#253337', 0, y - .024 * s, d * .193, .073, .027, .093).rotation.x = -d * s * .78
        box(panel, '#fff0a1', d * .034, .696 + s * .158, 0, .012, .014, .503)
        box(panel, '#b8851b', d * .034, .696, s * .25, .012, .322, .014)
      }
      box(panel, '#9ba9ad', s * .034, .457, 0, .014, .12, .538)
      box(panel, '#f9b40a', s * .032, .695, 0, .007, .298, .48)
      box(panel, '#ecf0da', s * .036, 1.934, 0, .01, .024, .565)
    }
    return panel
  }
  const trim = steamPowered(style) || style === 'heritage' ? gold : snow
  const tall = style === 'metro' || style === 'mono'
  const base = tall ? 0.673 : style === 'brick' ? 1.064 : 0.978
  box(panel, tint, 0, (base + 0.37) / 2, 0, 0.068, base - 0.37, 0.651)
  box(panel, tint, 0, 1.961, 0, 0.068, 0.23, 0.651)
  for (const edge of sides)
    box(panel, tint, 0, (1.868 + base) / 2, edge * 0.286, 0.068, 1.868 - base, 0.081)
  box(panel, ink, 0, 1.22, -side * 0.319, 0.075, 1.704, 0.026)
  box(panel, trim, 0.037, 1.251, -side * 0.273, 0.034, 0.291, 0.036)
  if (style === 'wood' || style === 'heritage' || steamPowered(style)) {
    for (const edge of sides) box(panel, trim, 0, 1.573, edge * 0.121, 0.048, 0.572, 0.028)
    box(panel, trim, 0, 1.546, 0, 0.049, 0.044, 0.626)
    box(panel, trim, 0.036, 0.678, 0, 0.026, 0.426, 0.472)
    box(panel, tint, 0.053, 0.678, 0, 0.02, 0.37, 0.419)
  } else if (style === 'brick') {
    for (const y of [0.546, 0.877]) smallDisk(panel, '#ef412b', 0.044, y, 0, 0.119, 0.058).rotation.z = Math.PI / 2
  } else {
    for (const edge of sides) {
      box(panel, ink, 0, (base + 1.86) / 2, edge * .244, .071, 1.86 - base, .022)
      box(panel, steel, 0, .433, edge * .257, .073, .021, .027)
    }
    box(panel, trim, 0, 0.471, 0, 0.077, 0.041, 0.602)
    if (tall) box(panel, tint, 0, 1.12, 0, 0.057, 0.042, 0.62)
  }
  return panel
}

// Keep the working controls, seat anchors and platform gap stable. Each
// vehicle owns its shell, interior, doors, glazing and paintable surfaces.
function vehicle(style: string, index: number, stars: number, through = false) {
  const frame = new T.Group()
  const lead = index === 0, last = index === longCoaches.length - 1 || index === coaches.length - 1 && !through
  const shell = group(frame), paint = group(frame), glass = group(frame), lights = group(frame)
  const car = { shell, paint, glass, lights, lead, last }
  frame.name = style + ' · ' + longCoaches[index]
  if (style !== 'mono' && style !== 'brick' && !tenderEngine(style)) wheels(car, style)
  let display: ((stop: string) => void) | undefined
  switch (style) {
    // Tender engines have their own animated bodies, axles and teak coaches.
    case 'pacific': case 'swift': case 'king':
      break
    case 'coast': display = commuter(car, frame); break
    case 'gotham': case 'rivet': display = subway(car, frame, style === 'rivet'); break
    case 'local': valleyLocal(car); break
    case 'electric': display = commuter(car, frame); break
    case 'express': express(car); break
    case 'mono': skyPod(car); break
    case 'metro': skyline(car); break
    case 'steam': excursion(car, false); break
    case 'wood': excursion(car, true); break
    case 'tube': tube(car); break
    case 'heritage': heritage(car); break
    case 'brick': castle(car); break
    default: throw Error('Unknown train ' + style)
  }
  const cabGate = lead && tenderEngine(style)
  function gate(parent: T.Group, x = 0, z = 0) {
    box(parent, '#ffffff', x, 0.947, z, 0.033, 0.482, 0.647)
  }
  // Fixed track-side doors back onto the map panel. Only the platform
  // side slides, so the other pair can be merged into the body.
  for (const s of sides) {
    const fixed = door(shell, tenderEngine(style) && !lead ? 'teak' : style, s)
    if (style === 'coast') windowPane(glass, '#81b7c6', -1.056, 1.42, -s * .326, .445, .83).rotation.y = -Math.PI / 2
    if (cabGate) gate(paint, -1.055, -s * 0.326)
    fixed.rotation.y = Math.PI
    fixed.position.set(-1.055, 0, -s * 0.326)
  }
  const glassFloor = style === 'mono' && !lead && !last
  if (!glassFloor && !tenderEngine(style)) {
    box(shell, ink, 0, 0.24, 0, 1.92, 0.26, 8)
    box(shell, steel, 0, 0.38, 0, 1.96, 0.04, 7.96)
  }
  if (tenderEngine(style)) {
    if (!lead && stars) for (const side of sides)
      box(paint, gold, side * 1.039, 0.672, 0, 0.014, stars * 0.011, 8.51)
  } else {
    // Luxury is an overlay. A Career train keeps its own floor, seats and
    // handrails at every upgrade level, including the workshop preview.
    fittings(shell, style, lead, glassFloor, index >= 3 && !stars)
    if (stars && !(lead && steamPowered(style))) for (const s of sides) {
      const x = s * .635
      if (stars >= 2) {
        box(shell, '#f4dda4', s * .93, 1.832, 2.28, .056, .051, 2.92)
        box(shell, '#f4dda4', s * .93, 1.832, -1.59, .056, .051, 1.36)
      }
      box(paint, snow, s * 1.034, 0.71, 0, 0.026, 0.19, 7.94)
      if (stars >= 3) box(lights, '#ffe28c', x, 1.909, 0, 0.167, 0.046, 7.86)
      if (stars >= 5) {
        box(shell, gold, s * 0.298, 0.425, 0, 0.038, 0.009, 7.94)
        box(lights, '#ffb9de', s * 0.929, 1.823, 0, 0.049, 0.065, 7.9)
      }
    }
    if (stars >= 4 && !(lead && steamPowered(style))) {
      if (!glassFloor) box(shell, '#771439', 0, .427, 0, .562, .009, 7.96)
      for (const s of sides) box(shell, gold, s * .282, .434, 0, .026, .008, 7.96)
    }
  }
  bake(shell)
  bake(paint)
  if (!tenderEngine(style)) coat(coachFinish('body'), shell)
  const finish = coachFinish('paint')
  coat(finish, paint)
  bake(glass)
  if (glass.children.length) coat(coachFinish('glass', style === 'mono' ? .55 : .63), glass)
  bake(lights)
  for (const mesh of lights.children) (mesh as T.Mesh).material = new T.MeshBasicMaterial({ vertexColors: true })
  const panels = sides.map(s => bake(door(frame, tenderEngine(style) && !lead ? 'teak' : style, s)))
  if (cabGate) for (const panel of panels) {
    const infill = group(panel)
    gate(infill)
    coat(finish, bake(infill))
  }
  if (!tenderEngine(style)) coat(coachFinish('door'), ...panels)
  if (style === 'coast') {
    const glazing = coachFinish('glass', .36)
    glazing.side = T.DoubleSide
    glazing.forceSinglePass = true
    for (const panel of panels) {
      const pane = group(panel)
      windowPane(pane, '#85bccb', 0, 1.42, 0, .445, .83).rotation.y = Math.PI / 2
      coat(glazing, bake(pane))
    }
  }
  return { frame, lights, finish, panels, display, paint }
}

// The scheduled service and the loan train use the same baked geometry.
// Keep the templates local to this railway session. Each instance still
// owns its doors, lights and livery. Electric signs have a live canvas.
export function rollingStock() {
  const templates = new Map<string, ReturnType<typeof vehicle>>()
  function prepare(style: string, index: number) {
    const key = style + ':' + index
    let source = templates.get(key)
    if (!source) {
      source = vehicle(style, index, 0)
      templates.set(key, source)
    }
    return source
  }
  function make(style: string, index: number, stars: number, through: boolean) {
    if (through) return vehicle(style, index, stars, true)
    if (stars || !['tube', 'metro', 'mono'].includes(style)) return vehicle(style, index, stars)
    const source = prepare(style, index)
    const frame = source.frame.clone()
    const copy = (part: T.Group) => frame.children[source.frame.children.indexOf(part)] as T.Group
    const finish = coachFinish('paint')
    const paint = copy(source.paint)
    coat(finish, paint)
    return { frame, lights: copy(source.lights), panels: source.panels.map(copy), finish, paint, display: undefined }
  }
  // The first two cars also run on the opposite track in Career mode.
  function* later(loan: boolean) {
    for (const style of ['tube', 'metro', 'mono']) {
      for (let i = 0; i < (loan ? coaches.length : 2); i++) {
        prepare(style, i)
        yield
      }
    }
  }
  return { make, later }
}

// Balance the driving car about the spindle, including its overhang.
const overhang: Record<string, number> = {
  pacific: 5.88, swift: 5.88, king: 5.88, coast: 0.69, gotham: 0.44, rivet: 0.38,
  local: 0.3, steam: 2.94, express: 3.04, electric: 0.69, wood: 2.25, mono: 1.48, metro: 0.63, tube: 0.21, heritage: 0.55, brick: 0.8,
}
export const depotOffset = (style: string) => overhang[style] / 2
export const depotScale = (style: string) => Math.max(1, (8.4 + overhang[style]) / 10)

export function turntable(parent: T.Group) {
  const stand = group(parent)
  disk(stand, ink, 0, -0.58, 0, 5.46, 0.28)
  disk(stand, '#28cba8', 0, -0.415, 0, 5.44, 0.09)
  disk(stand, '#e7f3f2', 0, -0.34, 0, 5.4, 0.09)
  for (const x of [-0.75, 0.75]) box(stand, '#556577', x, -0.26, 0, 0.16, 0.08, 10)
  return bake(stand)
}

export function carriage(root: T.Group, index: number, stock: ReturnType<typeof rollingStock>) {
  const lead = index === 0, last = index === longCoaches.length - 1
  const designs = new Map<string, ReturnType<typeof vehicle>>()
  let current: ReturnType<typeof vehicle> | undefined, shown = ''
  const connection = group(root)
  if (!last) {
    // Overlap both floors and side frames so the joint stays enclosed on curves.
    const length = spacing - 8 + 0.24
    box(connection, '#326091', 0, 0.37, spacing / 2, 1.1, 0.08, length)
    box(connection, ink, 0, 2.04, spacing / 2, 1.25, 0.17, length)
    // Draw hooks, screw link, brake hoses and sprung buffer faces below the gangway.
    for (const end of sides) {
      const z = spacing / 2 + end * 0.38
      box(connection, ink, 0, 0.16, z, 0.14, 0.13, 0.39)
      for (const side of sides) {
        box(connection, steel, side * 0.083, 0.16, z - end * 0.23, 0.03, 0.059, 0.31)
        for (let i = 0; i < 5; i++) {
          const t = (i + 0.5) / 5
          const hose = smallDisk(connection, ink, side * 0.43, 0.22 - 0.29 * Math.sin(t * Math.PI / 2),
            spacing / 2 + end * 0.52 * (1 - t), 0.034, 0.15)
          hose.rotation.x = end * (0.86 + t * 0.72)
        }
      }
    }
    smallDisk(connection, '#8d9ca2', 0, 0.16, spacing / 2, 0.047, 0.26).rotation.x = Math.PI / 2
    for (const side of [-1, 1]) {
      smallDisk(connection, '#c88346', side * 0.43, -0.07, spacing / 2, 0.05, 0.1).rotation.x = Math.PI / 2
      for (const end of [-1, 1]) {
        const z = spacing / 2 + end * 0.29
        smallDisk(connection, '#192332', side * 0.79, 0.29, z, 0.085, 0.4).rotation.x = Math.PI / 2
        smallDisk(connection, '#89919d', side * 0.79, 0.29, z - end * 0.19, 0.123, 0.067).rotation.x = Math.PI / 2
      }
      box(connection, '#384361', side * 0.55, 1.2, spacing / 2, 0.12, 1.68, length)
      for (let i = -3; i <= 3; i++)
        box(connection, '#637088', side * 0.55, 1.2, spacing / 2 + i * 0.12, 0.18, 1.66, 0.05)
    }
    bake(connection)
  }
  const cap = group(root)
  if (!last) {
    box(cap, ink, 0, 1.194, 4, 1.972, 1.68, 0.13)
    box(cap, '#80b6c3', 0, 1.41, 4, 1.66, 0.74, 0.15)
    for (const s of sides) box(cap, '#ff4947', s * 0.692, 0.72, 4.082, 0.22, 0.12, 0.04)
    bake(cap)
  }
  const shell = group(root)
  box(shell, ink, -0.97, 1.2, 0, 0.097, 1.75, 1.33)
  for (const s of sides) {
    if (s < 0 ? lead : last) continue
    // Recess the jambs behind the one-metre sill and window posts.
    // The signed lintel also sits below the saloon ceiling.
    for (const x of [-0.728, 0.728])
      box(shell, ink, x, 1.238, 3.984 * s, 0.528, 1.73, 0.147)
    box(shell, ink, 0, 1.96, 3.925 * s, 1.21, 0.32, 0.21)
  }
  const ledge = group(root)
  if (lead) box(ledge, ink, 0, 0.637, -3.71, 1.865, 0.136, 0.5)
  const end = group(root)
  if (last || index === coaches.length - 1) {
    box(end, ink, 0, 0.699, 3.981, 1.992, 0.665, 0.102)
    for (const s of sides) {
      box(end, ink, s * 0.923, 1.45, 3.984, 0.127, 1.145, 0.123)
      box(end, '#ff475e', s * 0.705, 0.684, 4.042, 0.311, 0.082, 0.045)
    }
  }
  bake(shell)
  bake(end)
  coat(coachFinish('body'), connection, cap, shell, end)
  const shade = vehicleShade(root)
  return (door: number, lights: boolean, colour: string, style: string, preview: boolean, stop: string, cars = coaches.length, stars = 0) => {
    root.userData.style = style
    root.userData.dining = index >= 3 && !stars && !steamPowered(style) && style !== 'mono' && style !== 'brick' && style !== 'heritage'
    shade.visible = !tenderEngine(style) && style !== 'mono' && !preview
    ledge.visible = !tenderEngine(style)
    shell.visible = !tenderEngine(style)
    connection.visible = !tenderEngine(style) && !preview && index < cars - 1
    cap.visible = !tenderEngine(style) && !last && (preview || index === cars - 1 && index < coaches.length - 1)
    const through = index === coaches.length - 1 && cars > coaches.length
    end.visible = !tenderEngine(style) && !through
    const key = style + stars + (through ? ':through' : '')
    // Build only the designs actually used during this visit. The depot
    // can browse the cabs without building unused coaches.
    if (!current || shown !== key) {
      if (current) current.frame.visible = false
      shown = key
      current = designs.get(key)
      if (!current) {
        current = stock.make(style, index, stars, through)
        root.add(current.frame)
        designs.set(key, current)
      }
      current.frame.visible = true
    }
    current.display?.(stop)
    current.finish.color.set(colour)
    current.lights.visible = lights
    for (const [i, panel] of current.panels.entries()) {
      const side = i ? 1 : -1
      if (tenderEngine(style) && lead) {
        const swing = door * 1.52
        panel.rotation.y = side * swing
        panel.position.x = 1.084 - 0.326 * Math.sin(swing)
        panel.position.z = side * (0.652 - 0.326 * Math.cos(swing))
      } else panel.position.z = side * (0.326 + door * 0.67)
    }
  }
}
