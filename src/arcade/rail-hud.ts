import type { service } from './valley.mjs'
import { fine } from './rail-inspection.mjs'
import { careerLine, careerName, driverRank, upgrades, type career } from './rail-career.mjs'
import { careerFleet as fleet } from './rail-fleet.mjs'
import { steamPowered, specification, perMph, stopDistance, metres } from './rail-engines.mjs'
import { liveries, paints, trainPaint, type depot } from './rail-depot.mjs'

export const glyph: Record<string, string> = {
  graphics: 'M3 4h18v16H3zM3 17l5-6 4 4 3-3 6 6M15 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
  screen: 'M2 4h20v13H2zM12 17v4M7 21h10',
  output: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  vr: 'M5 5h14q3 0 3 4v7q0 3-3 3h-2l-3-3h-4l-3 3H5q-3 0-3-3V9q0-4 3-4ZM7 11h1m8 0h1',
  games: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  wish: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.9l-6.2 3.2L7 14.2 2 9.3l6.9-1Z',
  eat: 'M4 3v6a3 3 0 0 0 6 0V3M7 3v18m12 0V3q-5 2-5 10h5',
  market: 'M3 10v11h18V10M2 10l3-7h14l3 7M2 10q3 5 7 0 3 5 6 0 4 5 7 0M9 21v-6h6v6',
  bakery: 'M5 12h14l-2 9H7zM5 12C1 8 6 5 8 6c1-6 7-6 8 0 4-1 7 3 3 6M10 15l1 4m3-4-1 4',
  pizza: 'M3 6Q12 0 21 6L12 22ZM5 9Q12 5 19 9M10 11h.2m3.8 2h.2',
  local: 'M3 19V9h6v10m0 0V4h6v15m0-12h6v12M1 20h22M6 12v2m6-7v2m6 1v2',
  departures: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 7v5l4 2',
  palette: 'M12 2a10 10 0 1 0 0 20c4 0-1-6 4-6h2c7 0 4-14-6-14ZM6 12h.5M9 7.5h.5M14 6.5h.5M18 10h.5',
  workshop: 'M14 4a6 6 0 0 0-5 8L2 19l3 3 7-7a6 6 0 0 0 8-7l-4 4-4-4 4-4z',
  tune0: 'M14 2 4 14h7l-1 8 10-12h-7z',
  tune1: 'M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M12 6a6 6 0 1 1 0 12 6 6 0 1 1 0-12M12 10v4',
  tune2: 'M3 18a10 10 0 1 1 18 0M12 15l5-6M5 11l2 1M12 6v2',
  tune3: 'M2 6h20v11H2zM6 17v2m12-2v2M6 10h2m3 0h2m3 0h2',
  tune4: 'm12 2 3 7 7 .5-5 5 1 7.5-6-4-6 4 1-7.5-5-5L9 9Z',
  tune5: 'm14 4-8 8 6 6 8-8zM5 14l-2 6 6-2M11 3l10 10',
  inspector: 'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM8 6v2m0 3v2m0 3v2m4-6 2 2 4-5',
  wave: 'M6 11V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-13 4l-3-6q0-3 3-1l2 2M20 3l2 3',
  transfer: 'M2 17h5l10-10h5M2 21h7l10-10h3M4 4v7h7M4 11l7-7',
  skyLift: 'M3 21h18M12 17V3m-7 7 7-7 7 7',
  lift: 'M3 3h18v18H3zM8 10l4-4 4 4M8 14l4 4 4-4',
  platform: 'M4 4h16v13H4zM4 11h16M8 14h1m6 0h1M8 17l-4 5m12-5 4 5',
  reverse: 'M7 3L2 8l5 5M2 8h12a6 6 0 0 1 0 12H9',
  shut: 'M3 3h18v18H3zM12 3v18M7 8v3m10-3v3',
  open: 'M2 3h5v18H2zM17 3h5v18h-5zM4.5 7v3m15-3v3',
  dark: 'M3 3l18 18M9 5a6 6 0 0 1 8 8m-3 4H9l-1-2a6 6 0 0 1-1-7M10 21h4',
  fastBrake: 'M5 5l7 6 7-6M5 13l7 6 7-6',
  brake: 'M5 9l7 6 7-6',
  neutral: 'M5 12h14',
  go: 'M5 15l7-6 7 6',
  faster: 'M5 11l7-6 7 6M5 19l7-6 7 6',
  fastest: 'M5 8l7-5 7 5M5 15l7-5 7 5M5 22l7-5 7 5',
  doors: 'M5 4h14v16H5zM12 4v16M9 12H2l3-3m-3 3 3 3m10-3h7l-3-3m3 3-3 3',
  cameras: 'M3 10h13v9H3zM16 13l6-3v9l-6-3M9 6.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M16 6.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 19v3',
  yard: 'M1 8l11-6 11 6M2 8v10m20-10v10M5 17v-6q0-2 3-2t3 2v6zM13 17v-6q0-2 3-2t3 2v6zM5 13h6m2 0h6M7 17l-2 4m4-4 2 4m4-4-2 4m4-4 2 4',
  depot: 'M4 17V6q0-4 8-4t8 4v11H4z M4 10h16M12 3v7M7 14h1m8 0h1M8 17l-4 5m12-5 4 5M6 20h12',
  rejoin: 'M13 4h7v16h-7M2 12h13m-5-5 5 5-5 5',
  board: 'M13 4h7v16h-7M2 12h13m-5-5 5 5-5 5',
  turn: 'M19 20v-9a7 7 0 0 0-14 0v7m-4-4 4 4 5-5',
  stand: 'M11 3H4v18h7M10 12h12m-5-5 5 5-5 5',
  exitTrain: 'M11 4H4v16h7M9 12h13m-5-5 5 5-5 5',
  options: 'M10 2h4l.6 2.7 1.9.8 2.4-1.3 2.7 3-1.5 2.3.6 1.9 2.2 1.3-1.1 3.8-2.7.1-1.5 1.8.2 2.4-3.5 1.4-1.7-2-2.4-.1L8 22l-3.2-2.2.6-2.5-1.5-1.9-2.4-.3-.4-4 2.3-1 .9-2.2L3 5.9l3.2-2.4 2.2 1.4 1.2-.5ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  pilot: 'M12 2v4M4 6h16v13H4z M9 11v2m6-2v2M9 16h6M1 10v5m22-5v5',
  dock: 'M12 2v20M2 12h20M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  cheats: 'M14 2 4 14h7l-1 8 10-12h-7z',
  lights: 'M12 5a6 6 0 0 0-4 10l1 2h6l1-2a6 6 0 0 0-4-10ZM10 21h4M12 1v1M3 4l1 1m16 0 1-1M1 11h2m18 0h2',
  voice: 'M2 8h5l12-5v15L7 13H2zM5 13l2 7h4l-2-6M22 8v5',
  comfort: 'M2 8q0-3 3-3h14q3 0 3 3v8q0 3-4 3h-2l-3-4h-2l-3 4H6q-4 0-4-3zM7 11h1m8 0h1',
  fps: 'M3 20V4m0 16h18M6 15l4-6 4 3 6-8',
  horn: 'M3 9h5l7-5v16l-7-5H3zM18 9q3 3 0 6m2-9q6 6 0 12',
  'type-trains': 'M3 17h18v-6H9V7H5v4H3zm11-6V5h7v6M3 7h4M6 20h1m4 0h1m4 0h1',
  'type-underground': 'M5 10a7.3 7.3 0 0 1 14 0M5 14a7.3 7.3 0 0 0 14 0M2 10h20v4H2z',
  'type-metro': 'M4 19V6l8 9 8-9v13',
  'type-skyrail': 'M3 14q2-7 9-7h9v7zM1 17h22m-13 0v4m4-4v4M6 11h14',
  stations: 'M5 5h14M5 12h14M5 19h14M2 5h.1M2 12h.1M2 19h.1',
  line: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
  tunnel: 'M10 5l-7 7 7 7M3 12h18',
  village: 'M14 5l7 7-7 7M21 12H3',
  back: 'M5 5l14 14M5 19 19 5',
  previous: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  add: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 8v8m-4-4h8',
  unlock: 'M5 10h14v11H5zM9 10V7a5 5 0 0 1 10 0M12 15v2',
  reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
  guide: 'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M8.8 9a3.2 3.2 0 1 1 5.1 2.6Q12 12.6 12 14M12 17h.1',
  tick: 'M4 12l5 5L20 6',
  buy: 'M2 4h3l3 12h11l3-9H6M10 20h.2m7.8 0h.2',
  nearer: 'M10 6v8m-4-4h8M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  farther: 'M6 10h8M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  angle0: 'M5 4v11h14v6M6 16v5M9 12h10M9 5v4',
  angle1: 'M3 4h18v16H3zM4 15l5-5 4 4 3-3 4 4M3 17h18',
  angle2: 'M7 14V4h10v10zM8 9h8M7 18l-3 4m13-4 3 4M10 19h4',
  angle3: 'M4 15C-4 3 24 1 21 13q-2 7-14 5m3-3-3 3 3 4M15 11a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  angle4: 'M3 4h18v16H3zM8 7v10M16 7v10M6 9h12M6 15h12',
  angle6: 'M2 8l10-5 10 5H2zM6 8v11m12-11v11M3 20h18M10 12h4',
  angle7: 'M2 11 22 2 13 22l-3-9-8-2M10 13 22 2',
  angle8: 'M3 20V4h18v16M3 4l6 5h6l6-5M9 9v6l-4 5m10-11v6l4 5M9 15h6M3 12h3v4H3m18-4h-3v4h3',
  ahead: 'M12 21V3M4 11l8-8 8 8',
  astern: 'M12 3v18M4 13l8 8 8-8',
  leftward: 'M21 12H3M11 4l-8 8 8 8',
  rightward: 'M3 12h18M13 4l8 8-8 8',
  raise: 'M4 19l8-7 8 7M4 11l8-7 8 7',
  lower: 'M4 5l8 7 8-7M4 13l8 7 8-7',
  basket: 'M2 10h20l-3 10H5zM6 10l4-7m8 7-4-7M9 14v2m6-2v2',
  tea: 'M3 9h14v4q0 6-7 6t-7-6zM17 10q8 0 2 5h-2M3 21h15M7 6q-2-2 0-4m5 4q-2-2 0-4',
  sandwich: 'M2 11 12 3l10 8H2zM2 11v3l4 1 4-1 4 3 4-3 4 1v-4M3 15v5h18v-5M9 8h.2m4-1h.2',
  juice: 'M4 7h15l-2 14H6zM5 12h13M12 12l3-10h6M8 16h1',
  cake: 'M3 11l14-6 4 5v10H3zM3 11h18M3 16h18M11 7a2 2 0 1 1 0-4 2 2 0 1 1 0 4',
  angle5: 'M3 10h18v11H3zM3 10l-1-4 18-4 1 4zM7 5l3 3m3-4 3 3M10 13l5 2.5-5 2.5z',
}

const iconOnly = (key: string) => ['buffet', 'ahead', 'astern', 'leftward', 'rightward', 'raise', 'lower', 'eat', 'bakery', 'pizza', 'local', 'guidePrev', 'guideNext', 'guideSettings', 'previous', 'next', 'back', 'stand', 'yard', 'cameras', 'horn', 'lights'].includes(key)

function icon(key: string, label: string) {
  if (key === 'buffet') return label.startsWith('Serve ') ? label.slice(6) : label.startsWith('Return') ? 'back' : 'basket'
  if (key === 'screenHigh' || key === 'screenLow') return 'screen'
  if (key === 'vrHigh' || key === 'vrLow') return 'vr'
  if (key === 'emotes') return 'wave'
  if (key === 'guidePrev') return 'previous'
  if (key === 'guideNext') return 'next'
  if (key === 'guideSettings' || (key === 'cheats' && label === 'Settings')) return 'options'
  if (key === 'stand' && label === 'Leave seat') return 'back'
  if (key === 'ride') return label === 'Cancel ride' ? 'back' : 'board'
  if (key === 'finishRide') return 'rejoin'
  if (key === 'alight') return label === 'Cancel stop' ? 'back' : 'exitTrain'
  if (key === 'walkway') return 'transfer'
  if (key === 'cross') return label === 'Pause' ? 'neutral' : 'go'
  if (key === 'palette' && label === 'Done') return 'tick'
  if (key === 'trains' || (key === 'apply' && label.startsWith('Drive'))) return 'depot'
  if (key === 'tune6') return 'horn'
  if (key === 'skyLift' && label.includes('Valley')) return 'lift'
  if (key.startsWith('paint')) return label.includes('Locked') ? 'lock' : 'tick'
  if (key === 'lights' && label === 'Lights off') return 'dark'
  if (key === 'apply') return label.startsWith('Need') ? 'lock' : label.startsWith('Buy') ? 'buy' : 'tick'
  if (key === 'angle0' && label === 'Cab') return 'depot'
  return key
}

// Small depot doors show the whole collection without building all the 3D models.
function bayIcon(id: number, locked: boolean) {
  const [style, , body, stripe] = fleet[id]
  const steam = steamPowered(style)
  const round = ['tube', 'express', 'mono'].includes(style)
  const face = steam ?
    '<path fill="' + body + '" d="M4 21V8H1V5H23V8H20V21Z"/><path d="M10 10V4H9V2H15V4H14V10" fill="#435471"/>' +
    '<circle cx="12" cy="14" r="7" fill="#243951"/><circle cx="12" cy="14" r="4.5" stroke="#ffce55"/>' :
    '<rect x="3" y="2" width="18" height="19" rx="' + (round ? 8 : 4) + '" fill="' + body + '"/>' +
    '<path d="M4 13H20V17H4Z" fill="' + stripe + '" stroke="none"/>' +
    '<rect x="5" y="5" width="14" height="7" rx="' + (round ? 3.5 : 1) + '" fill="#243951"/>' +
    '<path d="M7 8L9 6M11 10L14 7" stroke="#94dffc"/>'
  const crown = style === 'king' ? '<path fill="#ffd36a" d="M6 2L10 5L12 1L14 5L18 2L16 8H8Z"/>' : ''
  const front = face + crown + '<path d="M7 17H8M16 17H17" stroke="#ffed99" stroke-width="2"/>'
  const padlock = '<path d="' + glyph.lock + '" stroke="#a0b4cc" stroke-width="2"/>'
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 19L5 23M16 19L19 23"/>' +
    (locked ? padlock : front) + '</svg>'
}

function pips(meter: HTMLElement, level: number, limit: number) {
  const key = level + '/' + limit
  if (meter.dataset.level === key) return
  const gained = meter.dataset.level === (level - 1) + '/' + limit
  meter.dataset.level = key
  meter.replaceChildren()
  for (let i = 0; i < limit; i++) {
    const pip = document.createElement('i')
    if (i < level) pip.className = 'filled'
    if (gained && i === level - 1) pip.classList.add('fitted')
    meter.append(pip)
  }
}

export function railButton(el: HTMLButtonElement, key: string, title: string) {
  const [label, levels] = title.split('\n')
  el.replaceChildren()
  el.title = levels ? label + ' · ' + levels : label
  if (key === 'cameras') {
    el.title += ' · Press C to cycle views'
    el.setAttribute('aria-keyshortcuts', 'C')
  } else el.removeAttribute('aria-keyshortcuts')
  el.setAttribute('aria-label', el.title)
  if (key.startsWith('bay')) {
    const locked = label.includes('Locked')
    el.classList.toggle('locked', locked)
    el.innerHTML = bayIcon(Number(key.slice(3)), locked)
    if (locked) {
      const price = document.createElement('small')
      price.textContent = label.slice(label.indexOf('£'))
      el.append(price)
    }
    return
  }
  const path = glyph[icon(key, label)]
  if (path) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    const shape = document.createElementNS(svg.namespaceURI, 'path')
    shape.setAttribute('d', path)
    if (key === 'cameras') shape.setAttribute('transform', 'rotate(-15 12 12)')
    svg.append(shape)
    el.append(svg)
  }
  const swatch = key.startsWith('paint')
  if (swatch) {
    const original = Object.values(liveries).find(([name]) => label.startsWith(name))
    el.style.backgroundColor = (original ?? paints[Number(key.slice(5))])[1]
    el.classList.toggle('locked', label.includes('Locked'))
  }
  if (key === 'apply') el.toggleAttribute('data-short', label.startsWith('Need'))
  const top = ['wish', 'line', 'cameras', 'options', 'emotes', 'yard', 'stand', 'inspector'].includes(key)
  if (top) el.classList.add('rail-shortcut')
  if (key === 'cheats') el.setAttribute('aria-expanded', String(label === 'Settings'))
  if (!top && !swatch && !levels && !iconOnly(key)) el.append(label)
  if (levels) {
    const meter = document.createElement('span')
    const [level, max] = levels.split('/').map(Number)
    meter.className = 'rail-pips'
    meter.setAttribute('aria-hidden', 'true')
    pips(meter, level, max)
    el.append(meter)
  }
}

// Reuse the screen icons on the WebXR action strip.
export function railTile(c: CanvasRenderingContext2D, key: string, title: string, x: number, w: number, on = false) {
  const [label, levels] = title.split('\n')
  const path = glyph[icon(key, label)]
  c.save()
  c.beginPath()
  c.roundRect(x, 126, w, 100, 20)
  c.fillStyle = on ? '#75ebce' : '#fffdf5'
  c.fill()
  c.lineWidth = 6
  c.strokeStyle = c.fillStyle = '#162d46'
  c.stroke()
  if (path) {
    c.save()
    const size = iconOnly(key) ? Math.min(62, w - 12) : 41
    c.translate(x + (w - size) / 2, iconOnly(key) ? 176 - size / 2 : levels ? 129 : 135)
    c.scale(size / 24, size / 24)
    if (key === 'cameras') {
      c.translate(12, 12)
      c.rotate(-Math.PI / 12)
      c.translate(-12, -12)
    }
    c.lineJoin = c.lineCap = 'round'
    c.lineWidth = 2
    c.stroke(new Path2D(path))
    c.restore()
  }
  if (levels) {
    const [level, max] = levels.split('/').map(Number)
    const step = Math.min(21, (w - 18) / max)
    for (let i = 0; i < max; i++) {
      c.fillStyle = i < level ? '#007867' : '#a2afc2'
      c.fillRect(x + w / 2 + (i - max / 2) * step, 211, step - 3, 9)
    }
    c.fillStyle = '#162d46'
  }
  c.font = '700 33px Fredoka, sans-serif'
  if (!iconOnly(key)) c.fillText(label, x + w / 2, levels ? 191 : path ? 201 : 177, w - 18)
  c.restore()
}

export const todo = [
  'Share City railway visits in multiplayer',
  'Check comfort on Quest hardware',
]

export function upgradeInfo(run: ReturnType<typeof career>, i: number) {
  const { mph, pull, brake } = run.engine
  const speed = 25 * perMph
  const next = run.nextEngine(i)
  const step = (from: number | string, to: number | string) => from === to ? String(from) : from + ' → ' + to
  const seconds = (rate: number) => (speed / rate).toFixed(1)
  const distance = (rate: number) => Math.round(stopDistance(speed, rate) * metres)
  return [
    '0–25 mph · ' + step(seconds(pull), seconds(next.pull)) + ' s',
    '25–0 mph · ' + step(distance(brake), distance(next.brake)) + ' m',
    step(mph, next.mph) + ' mph',
    step(run.capacity, run.capacity + (run.price(3) ? 4 : 0)) + ' seats',
    '★'.repeat(run.stars) + ' · ' + ['Wooden benches', 'Cushioned seats', 'Warm lighting', 'Velvet lounge', 'Gold trim'][run.stars - 1],
    trainPaint(fleet[run.style][0], run.paint)[0] + (liveries[fleet[run.style][0]] ? '' : ' stripe'),
    ['Classic', 'Deep', 'High'][run.horn] + ' horn',
  ][i]
}

export const ownership = (cost: number) => cost ? ' · Locked £' + cost : ' · Owned'

type HudState = {
  pilot?: number; goal?: number[]; openMap?: boolean; fittedLuxury?: boolean
  page: number; arriving?: boolean; exterior?: boolean
  mode: string; amount?: number; viewName?: string; hint: string; menu: string; pad: boolean
  store: ReturnType<typeof depot>; coach: number; trip: ReturnType<typeof service>
  outside: boolean; aboard: boolean; notch: number; slide: number; upgrade: number
}

export function railHud(diagram: HTMLCanvasElement, departures: HTMLCanvasElement, role: 'Host' | 'Guest' | '', tablet: HTMLElement, action: (key: string) => void, guide: string[][]) {
  const nav = document.querySelector('header nav')!
  const settings = document.createElement('button')
  settings.id = 'rail-settings'
  railButton(settings, 'options', 'Rail settings')
  settings.setAttribute('aria-controls', 'tools')
  settings.setAttribute('aria-expanded', 'false')
  settings.onclick = () => action('options')
  const fold = document.createElement('button')
  fold.id = 'rail-fold'
  fold.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'
  let exterior = false
  function expand(open: boolean) {
    fold.setAttribute('aria-expanded', String(open))
    fold.title = (open ? 'Hide ' : 'Show ') + (exterior ? 'camera controls' : 'top menu')
    fold.setAttribute('aria-label', fold.title)
  }
  expand(true)
  fold.onclick = () => expand(fold.getAttribute('aria-expanded') !== 'true')
  // Keep Space available for boarding after a tap. Tab and keyboard
  // activation still work for players navigating the toolbar itself.
  for (const button of [settings, fold]) button.onpointerdown = e => e.preventDefault()
  nav.insertBefore(settings, nav.querySelector('#vr'))
  nav.append(fold)
  const el = document.createElement('div')
  el.id = 'rail-hud'
  el.innerHTML = `
    <div id="rail-goal" hidden><strong></strong><span></span><progress aria-label="Savings"></progress></div>
    <div id="rail-rank" hidden>
      <svg viewBox="0 0 32 38" aria-hidden="true">
        <path fill="#5bd5cb" d="M2 4h28v21L16 36 2 25Z"/>
        <path fill="#1b3955" d="M5 7h22v16l-11 9-11-9Z"/>
        <path fill="#ffce56" d="m16 7 2.5 5 5.5 1-4 4 1 5-5-2.5-5 2.5 1-5-4-4 5.5-1Z"/>
        <path stroke="#ffce56" stroke-width="2" fill="none" d="m10 24 6 4 6-4"/>
      </svg>
      <strong></strong><span></span><progress></progress>
    </div>
    <div id="rail-wallet">
      <b aria-hidden="true">★</b>
      <output aria-label="${role ? 'Host’s wallet' : 'Wallet'}"></output>
    </div>
    <div id="rail-speed"><strong></strong><span>mph</span><b aria-label="Speed limit"></b></div>
    <div id="rail-tips"><strong id="rail-camera-name" role="status"></strong><span></span></div>
    <div id="rail-stub" role="status"></div>
    <button id="rail-lock" hidden>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${glyph.lock}"/></svg>
      <b></b>
    </button>
    <section id="rail-offer" aria-live="polite"><strong></strong><div class="rail-pips" hidden></div><span></span><small></small></section>
    <section id="rail-guide" aria-live="polite" aria-labelledby="rail-topic" hidden>
      <div><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span></span></div>
      <h2 id="rail-topic"></h2>
      <ol><li></li><li></li><li></li></ol>
    </section>
    <aside id="rail-todo" hidden><strong>Rail · To do</strong><ul></ul></aside>
    <div id="rail-highlight" aria-hidden="true" hidden></div>
    <div id="rail-aim" hidden></div>`
  el.append(diagram, departures, tablet)
  document.body.append(el)
  const partner = document.createElement('span')
  partner.id = 'rail-partner'
  partner.hidden = true
  if (role) document.getElementById('game-bar')!.append(partner)
  const savings = el.querySelector<HTMLElement>('#rail-goal')!
  const funds = savings.querySelector('progress')!
  const badge = el.querySelector<HTMLElement>('#rail-rank')!
  const wallet = el.querySelector('output')!
  const speed = el.querySelector('#rail-speed strong')!
  const limit = el.querySelector('#rail-speed b')!
  const stub = el.querySelector<HTMLElement>('#rail-stub')!
  const cameraName = el.querySelector('#rail-camera-name')!
  const tips = el.querySelector('#rail-tips span')!
  const lock = el.querySelector<HTMLButtonElement>('#rail-lock')!
  const price = lock.querySelector('b')!
  lock.disabled = role === 'Guest'
  lock.onclick = () => action('apply')
  const train = el.querySelector('#rail-offer strong')!
  const paint = el.querySelector('#rail-offer span')!
  const stats = el.querySelector('#rail-offer small')!
  const meter = el.querySelector<HTMLElement>('#rail-offer .rail-pips')!
  const aim = el.querySelector<HTMLElement>('#rail-aim')!
  const card = el.querySelector<HTMLElement>('#rail-guide')!
  const list = el.querySelector('aside')!
  for (const text of todo) {
    const item = document.createElement('li')
    item.textContent = text
    list.querySelector('ul')!.append(item)
  }
  const write = (node: Element, value: string) => {
    if (node.textContent !== value) node.textContent = value
  }
  return {
    focus: el.querySelector<HTMLElement>('#rail-highlight')!,
    activity(key: string) {
      if (el.dataset.visit !== key) el.dataset.visit = key
      if (el.hidden !== !!key) el.hidden = !!key
    },
    print(penalty: boolean) {
      stub.textContent = penalty ? '✕  Fine  +£' + fine : '✓  Ticket valid'
      stub.classList.toggle('penalty', penalty)
      const start = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'translateY(24px) rotate(-5deg)'
      for (const animation of stub.getAnimations()) animation.cancel()
      stub.animate([{ opacity: 0, transform: start }, { opacity: 1, offset: 0.15, transform: 'none' },
        { opacity: 1, offset: 0.82 }, { opacity: 0 }], { duration: 1900 })
    },
    declined() {
      for (const node of [lock, price, document.getElementById('tool-apply')]) {
        node?.animate([{ backgroundColor: '#ff837c', color: '#48161f' }, {}], { duration: 470 })
      }
    },
    stationFood(count: number, cleaning: boolean) {
      if (el.dataset.treats !== String(count)) el.dataset.treats = String(count)
      if (el.dataset.cleaning !== String(cleaning)) el.dataset.cleaning = String(cleaning)
    },
    partner(name: string, status: string) {
      if (partner.hidden) partner.hidden = false
      write(partner, name + ' · ' + status)
    },
    update(state: HudState) {
      const { mode, amount, hint, menu, pad, store, coach, trip, outside, aboard, notch, slide, upgrade } = state
      if (exterior !== !!state.exterior) {
        exterior = !!state.exterior
        el.toggleAttribute('data-exterior', exterior)
        expand(fold.getAttribute('aria-expanded') === 'true')
      }
      const mph = mode === 'concourse' ? 0 : trip.mph
      const max = mode === 'concourse' ? 0 : trip.limit
      write(wallet, amount === undefined ? '…' : '£' + amount.toLocaleString('en-GB'))
      write(speed, String(mph))
      write(limit, String(max))
      write(cameraName, state.viewName ?? '')
      write(tips, hint)
      const inspector = trip.duty?.owner === 2 ? 'guest' : trip.duty?.owner ? 'host' : ''
      if (el.dataset.inspector !== inspector) el.dataset.inspector = inspector
      if (inspector) {
        if (el.dataset.held !== String(trip.duty.held)) el.dataset.held = String(trip.duty.held)
        if (el.dataset.chase !== String(trip.duty.chase)) el.dataset.chase = String(trip.duty.chase)
        if (el.dataset.checked !== String(trip.duty.checked)) el.dataset.checked = String(trip.duty.checked)
        if (el.dataset.call !== String(trip.duty.bell)) el.dataset.call = String(trip.duty.bell)
      } else if (el.dataset.checked !== undefined) {
        delete el.dataset.held
        delete el.dataset.chase
        delete el.dataset.checked
        delete el.dataset.call
      }
      const run = trip.career
      if (el.hasAttribute('data-career') !== !!run) el.toggleAttribute('data-career', !!run)
      if (run) {
        if (el.dataset.cars !== String(run.cars)) el.dataset.cars = String(run.cars)
        if (el.dataset.served !== String(run.total)) el.dataset.served = String(run.total)
      }
      if (el.hasAttribute('data-unlocked') !== !!state.openMap) el.toggleAttribute('data-unlocked', !!state.openMap)
      const workshop = run && upgrade >= 0
      const goal = menu === 'depot' ? state.goal : undefined
      if (savings.hidden === !!goal) savings.hidden = !goal
      if (goal && run && amount !== undefined) {
        const cost = run.goalPrice(goal)
        const name = careerName(goal[0]) + (goal[1] < 0 ? '' : ' · ' + upgrades[goal[1]])
        write(savings.querySelector('strong')!, '★ ' + name)
        write(savings.querySelector('span')!, amount >= cost ? 'Ready · £' + cost : '£' + amount + ' / £' + cost)
        if (funds.max !== cost) funds.max = cost
        if (funds.value !== Math.min(amount, cost)) funds.value = amount
      }
      const ranking = menu === 'depot' && run && !workshop
      if (badge.hidden === !!ranking) badge.hidden = !ranking
      if (ranking && run && badge.dataset.served !== String(run.total)) {
        badge.dataset.served = String(run.total)
        const rank = driverRank(run.total)
        const name = (role === 'Guest' ? 'Host · ' : '') + rank.title
        write(badge.querySelector('strong')!, name)
        write(badge.querySelector('span')!, run.total + (rank.goal ? ' / ' + rank.goal : '') + ' served')
        badge.querySelector('svg path')!.setAttribute('fill', ['#5bd5cb', '#73bfff', '#a697ff', '#ff97cc', '#ff9d61', '#ffce56'][rank.level])
        const progress = badge.querySelector('progress')!
        progress.setAttribute('aria-label', 'Passengers to next rank')
        progress.max = rank.goal ? rank.goal - rank.start : 1
        progress.value = rank.goal ? run.total - rank.start : 1
      }
      const cost = menu !== 'depot' || workshop ? 0 : run ? run.cost(store.candidate) : store.cost()
      if (lock.hidden !== !cost) lock.hidden = !cost
      const fitting = menu === 'depot' && !!workshop
      if (meter.hidden === fitting) meter.hidden = !fitting
      if (fitting && run) {
        if (meter.dataset.part !== String(upgrade)) {
          meter.dataset.part = String(upgrade)
          delete meter.dataset.level
        }
        pips(meter, run.levels[upgrade], run.limit(upgrade))
        const price = run.price(upgrade)
        const label = price ? ' · £' + price : upgrade < 5 ? ' · Max' : ' · Owned'
        write(train, upgrades[upgrade] + label)
        write(paint, upgradeInfo(run, upgrade))
        const luxury = ['Cushioned seats', 'Warm lighting', 'Velvet lounge', 'Gold trim']
        write(stats, price && upgrade === 4 && !state.fittedLuxury && role !== 'Guest' ? 'Preview · ' + luxury[run.stars - 1] :
          '')
      } else if (menu === 'depot') {
        if (cost) {
          write(price, '£' + cost)
          const title = (role === 'Guest' ? 'Host purchase' : 'Buy & use') + ' · £' + cost
          if (lock.title !== title) {
            lock.title = title
            lock.setAttribute('aria-label', title)
          }
        }
        if (run) {
          const id = store.candidate
          const { seats, mph, maxMph, stars } = run.preview(id)
          const line = careerLine(id)
          const name = { valley: 'Valley Line', underground: 'Underground', metro: 'City Metro', skyrail: 'Skyrail', distance: 'Long Distance', seaside: 'Seaside', newyork: 'New York Underground' }[line]
          write(train, careerName(id) + ownership(cost))
          const starting = !run.total && id === 8 && !role
          write(paint, state.openMap ? name + ' unlocked' : starting ? name + ' · Earn fares to buy trains' :
            run.forLine(line) === undefined ? 'Unlocks ' + name : trip.line.name)
          write(stats, mph + ' mph · ' + maxMph + ' max · ' + seats + ' seats · ' + stars + '★')
        } else {
          write(stats, specification(store.example[0]))
          write(train, store.example[1] + ownership(store.trainCost()))
          write(paint, store.paintName() + ownership(store.paintCost()))
        }
      }
      const expanded = menu === 'options' || menu === 'graphics' || menu === 'cheats' || menu === 'guide'
      if (settings.getAttribute('aria-expanded') !== String(expanded)) {
        settings.setAttribute('aria-expanded', String(expanded))
        settings.title = expanded ? 'Close Rail settings' : 'Rail settings'
        settings.setAttribute('aria-label', settings.title)
      }
      if (el.hasAttribute('data-arriving') !== !!state.arriving) el.toggleAttribute('data-arriving', !!state.arriving)
      if (card.hidden !== (menu !== 'guide')) card.hidden = menu !== 'guide'
      if (!card.hidden && card.dataset.page !== String(state.page)) {
        card.dataset.page = String(state.page)
        const [symbol, title, ...steps] = guide[state.page]
        card.querySelector('path')!.setAttribute('d', glyph[symbol])
        write(card.querySelector('span')!, 'How to play · ' + (state.page + 1) + ' / ' + guide.length)
        write(card.querySelector('h2')!, title)
        card.querySelectorAll('li').forEach((item, i) => write(item, steps[i]))
        card.scrollTop = 0
      }
      const hideList = menu !== 'cheats', hideAim = !pad || !!menu
      if (list.hidden !== hideList) list.hidden = hideList
      if (aim.hidden !== hideAim) aim.hidden = hideAim
      el.classList.toggle('over', mph > max)
      const cabDoor = slide === 1 ? 'open' : slide === 0 ? 'closed' : 'moving'
      if (el.dataset.cabDoor !== cabDoor) el.dataset.cabDoor = cabDoor
      if (el.dataset.notch !== String(notch)) el.dataset.notch = String(notch)
      if (el.dataset.route !== String(trip.route)) el.dataset.route = String(trip.route)
      const doors = trip.door === 1 ? 'open' : trip.door ? 'moving' : 'closed'
      if (el.dataset.doors !== doors) el.dataset.doors = doors
      if (el.dataset.stage !== trip.stage) el.dataset.stage = trip.stage
      if (el.dataset.line !== trip.line.name) el.dataset.line = trip.line.name
      const relief = trip.automatic && state.pilot !== undefined ? String(state.pilot) : ''
      if (el.dataset.driver !== relief) el.dataset.driver = relief
      if (el.dataset.pilot !== String(trip.automatic)) el.dataset.pilot = String(trip.automatic)
      if (el.dataset.aboard !== String(aboard)) el.dataset.aboard = String(aboard)
      if (el.dataset.outside !== String(outside)) el.dataset.outside = String(outside)
      if (el.dataset.coach !== String(coach)) el.dataset.coach = String(coach)
      if (el.dataset.mode !== mode) el.dataset.mode = mode
      if (el.dataset.menu !== menu) el.dataset.menu = menu
    },
    close() {
      settings.remove()
      fold.remove()
      partner.remove()
      el.remove()
    },
  }
}
