import * as T from 'three'
import { bake, box, group, vec, type Parts } from './common'
import { callingAt, clock, connection, connectionStage, hasConnection, interchange, labels, routes, schedule, throughService } from './rail-timetable.mjs'
import type { service } from './valley.mjs'
import { rear } from './rail-walk.mjs'

type Trip = ReturnType<typeof service>
export type Transfer = [number, number, number, number]

const ink = '#11283e', white = '#f7f9ea', yellow = '#ffcf57', mint = '#7af3ce'
function screen(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  function text(label: string, x: number, y: number, size: number, colour: string, w: number) {
    c.fillStyle = colour
    c.font = 'bold ' + size + 'px Fredoka, sans-serif'
    c.fillText(label, x, y, w)
  }
  function rect(x: number, y: number, w: number, h: number, colour: string) {
    c.fillStyle = colour
    c.fillRect(x, y, w, h)
  }
  return { canvas, map, text, rect }
}

export function stationBoards(world: T.Group, pack: Parts['pack']) {
  const small = screen(640, 258)
  const large = screen(1024, 550)
  const { canvas, text, rect } = large
  canvas.id = 'rail-departures'
  canvas.setAttribute('role', 'img')
  const floating = new T.Mesh(new T.PlaneGeometry(1.28, 0.688), new T.MeshBasicMaterial({
    map: large.map, transparent: true, depthTest: false, depthWrite: false, fog: false,
  }))
  floating.renderOrder = 10
  floating.visible = false
  const bank = group(world)
  const mount = group(bank)
  const panels: T.Box3[] = []
  for (const z of [1.52, rear + 1.52]) {
    box(mount, ink, 1.3, 0.99, z, 0.085, 1.28, 0.085)
    box(mount, ink, 1.3, 1.95, z, 0.13, 0.67, 1.59)
    box(mount, yellow, 1.3, 1.625, z, 0.148, 0.04, 1.606)
    const panel = new T.Mesh(new T.PlaneGeometry(1.52, 0.61), new T.MeshBasicMaterial({ map: small.map }))
    panel.position.set(1.381, 1.96, z)
    panel.rotation.y = Math.PI / 2
    bank.add(panel)
    panels.push(new T.Box3().setFromCenterAndSize(panel.position, vec(0.15, 0.67, 1.59)))
  }
  bake(mount)
  const hit = vec()
  let last = ''
  function update(trip: Trip, platform: Trip, now: number, transfers: Transfer[], expanded: boolean, riding = false, arriving = false) {
    const { station, z, onward, opposite } = callingAt(platform)
    bank.position.z = z
    bank.visible = Math.abs(z) < 205
    if (!bank.visible && !expanded) return
    const { line } = platform
    const id = routes.indexOf(line)
    const key = [id, station, onward, opposite, trip.stage, trip.away, Math.floor(now), expanded, transfers.length, riding, arriving].join('/')
    if (key === last) return
    last = key
    const train = schedule(line, Math.floor(now))
    const { status, departure, period } = train
    const fast = throughService(line, Math.floor(now), train)
    const here = line.stations[station], next = line.stations[opposite]
    const own = riding ? (trip.station === station && !trip.detached ? 'Parked' : 'Away') : trip.detached ? (trip.next === station ? 'On approach' : 'On route') :
      arriving || trip.station !== station ? 'Arriving' : trip.stage === 'running' ? 'Departed' :
        trip.stage === 'leaving' ? 'Alighting' : trip.stage === 'closing' || trip.stage === 'ready' ? 'Ready' :
          trip.door ? 'Boarding' : 'At platform'
    small.rect(0, 0, 640, 258, ink)
    small.rect(0, 0, 640, 78, '#245270')
    small.text('Departures', 18, 56, 48, white, 320)
    small.text(clock(now), 396, 56, 46, mint, 224)
    for (const [i, name, state] of [[1, line.stations[onward], own], [2, fast.passing ? fast.name : next, fast.passing ? 'Stand back' : status]] as const) {
      const y = 58 + i * 87
      small.text(String(i), 18, y, 52, mint, 48)
      small.text(name, 71, y, 47, white, 320)
      small.text(state, 404, y, 43, yellow, 220)
    }
    small.map.needsUpdate = true
    if (!expanded) return
    rect(0, 0, 1024, 550, ink)
    rect(0, 0, 1024, 96, '#225473')
    text(here, 32, 66, 54, white, 655)
    text(clock(now), 746, 66, 49, mint, 251)
    text('TIME', 32, 143, 27, mint, 175)
    text('SERVICE', 260, 143, 27, mint, 290)
    text('PLATFORM', 614, 143, 27, mint, 155)
    text('STATUS', 786, 143, 27, mint, 206)
    const rows = [['Your train', riding ? line.stations[trip.station] : line.stations[onward], '1', own],
      [clock(departure), next, '2', status], [clock(departure + period), next, '2', 'On time']]
    if (fast.at >= now - 3 && fast.at < departure + period) {
      const i = fast.at < departure ? 1 : 2
      rows.splice(i, 0, [clock(fast.at), fast.name, '2', fast.passing ? 'Stand back' : 'Non-stop'])
    }
    rows.forEach(([when, stop, side, state], i) => {
      const y = 196 + i * 61
      rect(18, y - 41, 988, 57, state === 'Stand back' ? '#933822' : i % 2 ? '#17354e' : '#1d4059')
      text(when, 32, y, 39, i ? yellow : mint, 200)
      text(stop, 260, y, 41, white, 336)
      text(side, 668, y, 42, mint, 60)
      text(state, 786, y, 39, yellow, 201)
    })
    const transfer = transfers.find(([from, , start, stop]) => {
      const c = connection(from, start, stop)
      return c.to === id && ((station === c.platform && now < c.departure) ||
        (station === c.target && now >= c.departure))
    }) ?? transfers.find(([from, , , stop]) => from === id && stop === station)
    let detail: string, sub: string
    if (transfer) {
      const [from, actor, start, stop] = transfer
      const c = connection(from, start, stop)
      detail = pack.cards[actor].name + '  →  ' + c.destination + '  ·  ' + connectionStage(from, start, now, stop)
      sub = routes[c.to].stations[c.platform] + '  ·  ' + labels[c.to] + '  ·  ' + clock(c.departure) + '  →  ' + clock(c.arrival)
    } else if (station === 0) {
      detail = 'Change at Central'
      sub = routes.map((r, i) => i === id ? '' : labels[i] + ' ' + clock(schedule(r, now).departure))
        .filter(Boolean).join('     ')
    } else if (!hasConnection(id, station)) {
      detail = line.name
      sub = 'Change at Sprunki Central'
    } else {
      const [to, stop] = interchange(id, station)
      detail = 'Walk to ' + routes[to].stations[stop] + '  ·  ' + labels[to]
      sub = 'Platform 2  ·  ' + clock(schedule(routes[to], now).departure)
    }
    text(detail, 32, 452, 40, mint, 960)
    text(sub, 32, 511, 35, white, 960)
    canvas.setAttribute('aria-label', [here, clock(now), ...rows.flat(), detail, sub].join(' · '))
    large.map.needsUpdate = true
  }
  return { canvas, floating, update, pick(ray: T.Ray, bounds?: T.Box3) {
    if (!bank.visible) return false
    const panel = panels.find(b => ray.intersectBox(b, hit) && hit.distanceTo(ray.origin) < 6)
    if (panel) bounds?.copy(panel)
    return !!panel
  } }
}
