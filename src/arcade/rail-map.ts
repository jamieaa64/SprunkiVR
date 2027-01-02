import * as T from 'three'
import { hasConnection, interchange, labels, lineColours, routes } from './rail-timetable.mjs'
import { skyrailLine, metroLine, cavernLine, type service } from './valley.mjs'

// The same diagram hangs opposite every doorway and opens full size from
// the map shortcut. Only redraw the shared texture when the service changes.
export function lineMap(train: T.Group[], travel: (index: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.id = 'rail-map'
  canvas.width = 1024
  canvas.height = 520
  canvas.setAttribute('role', 'img')
  const c = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(new T.PlaneGeometry(1.18, 0.6), new T.MeshBasicMaterial({ map }))
  panel.position.set(-0.914, 1.47, 0)
  panel.rotation.y = Math.PI / 2
  for (const car of train) car.add(panel.clone())
  const floating = panel.clone()
  floating.visible = false
  floating.material = panel.material.clone()
  floating.material.depthTest = floating.material.depthWrite = false
  floating.material.transparent = true
  floating.renderOrder = 10
  const navy = '#162d46', green = '#087a70', gold = '#ffd05e'
  const points: { x: number; y: number }[] = []
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect()
    const x = (event.clientX - rect.left) * canvas.width / rect.width
    const y = (event.clientY - rect.top) * canvas.height / rect.height
    const stop = points.findIndex(p => Math.abs(x - p.x) < 97 && Math.abs(y - p.y) < 106)
    if (stop >= 0) travel(stop)
  }
  let last = ''
  function update(trip: ReturnType<typeof service>, lit = 5) {
    const { station, next, terminus, route } = trip
    const { stations } = trip.line
    const underground = trip.line === cavernLine
    const sky = trip.line === skyrailLine, metro = trip.line === metroLine
    const linear = trip.line.branch < 0
    const id = routes.indexOf(trip.line)
    const here = trip.detached ? trip.away : station
    const progress = trip.detached ? 0 : Math.round(48 * Math.min(1, trip.distance / trip.line.span))
    const key = [id, here, station, next, route, Math.min(5, lit), progress].join('/')
    if (key === last) return
    last = key
    const branch = [here, station, next].find(i => i === 2 || i === 3) ?? (route < 0 ? 2 : 3)
    const title = trip.detached ? stations[here] : stations[station] + '   →   ' + stations[next]
    const stopsWithChanges = stations.map((name, i) => i && hasConnection(id, i) ?
      name + ' (change for ' + labels[interchange(id, i)[0]] + ')' : name)
    const location = progress ? title : stations[here]
    canvas.setAttribute('aria-label', 'You are here · ' + location + '. Towards ' + stations[terminus] + '. ' + stopsWithChanges.join(', '))
    c.fillStyle = '#fff9ec'
    c.fillRect(0, 0, 1024, 520)
    c.fillStyle = sky ? '#006482' : metro ? '#6742bb' : underground ? '#a24d1b' : navy
    c.fillRect(0, 0, 1024, 100)
    c.textAlign = 'center'
    c.font = 'bold 52px Fredoka, sans-serif'
    c.fillStyle = '#fff9ec'
    c.fillText(title, 512, 68, 966)
    c.fillStyle = navy
    c.font = 'bold 32px Fredoka, sans-serif'
    c.fillText((underground ? 'Cavern Line' : trip.line.name) + '   ·   Towards ' + stations[terminus], 348, 493, 636)
    c.font = 'bold 25px Fredoka, sans-serif'
    c.fillText('You', 769, 490)
    c.fillText('Change', 936, 490)
    c.beginPath()
    c.arc(724, 481, 11, 0, Math.PI * 2)
    c.fillStyle = '#d8244c'
    c.fill()
    c.strokeStyle = navy
    c.lineWidth = 4
    for (const radius of [9, 16]) {
      c.beginPath()
      c.arc(853, 481, radius, 0, Math.PI * 2)
      c.stroke()
    }
    c.lineCap = c.lineJoin = 'round'
    c.lineWidth = 18
    if (!linear) for (const id of [2, 3]) {
      const y = id === 2 ? 218 : 356
      c.strokeStyle = branch === id ? green : '#a6b8c5'
      c.beginPath()
      c.moveTo(282, 287)
      c.lineTo(372, y)
      c.lineTo(652, y)
      c.lineTo(742, 287)
      c.stroke()
    }
    c.strokeStyle = sky ? '#049cba' : metro ? '#7952de' : underground ? '#c56421' : green
    c.stroke(new Path2D(linear ? 'M100 287H924' : 'M92 287H282M742 287H932'))
    if (linear && lit < 5) {
      c.strokeStyle = gold
      c.stroke(new Path2D('M100 287H' + (100 + 206 * lit)))
    }
    points.length = 0
    const stops = [[92, 287], [282, 287], [512, 218], [512, 356], [742, 287], [932, 287]]
    for (const [i, name] of stations.entries()) {
      const pos = linear ? 100 + i * 206 : stops[i][0]
      const x = terminus ? pos : 1024 - pos
      const y = linear ? 287 : stops[i][1]
      points.push({ x, y: !linear && i === 2 ? 182 : !linear && i === 3 ? 393 : y })
      c.lineWidth = 8
      c.strokeStyle = navy
      c.fillStyle = linear && lit < 5 && i <= lit ? gold : i === next ? gold : i === station ? '#58dfc0' : '#ffffff'
      c.beginPath()
      c.arc(x, y, i === next || i === station ? 26 : 17, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      if (hasConnection(id, i)) {
        // An interchange ring, with a short swatch of the connecting line.
        c.lineWidth = 5
        c.strokeStyle = i ? lineColours[interchange(id, i)[0]] : navy
        c.beginPath()
        c.arc(x, y, 34, 0, Math.PI * 2)
        c.stroke()
        if (i) {
          c.lineWidth = 9
          const side = i % 2 && linear || !linear && [1, 2, 4].includes(i) ? 1 : -1
          c.beginPath()
          c.moveTo(x, y + side * 34)
          c.lineTo(x, y + side * 49)
          c.stroke()
        }
      }
      c.fillStyle = navy
      c.font = 'bold 39px Fredoka, sans-serif'
      const lines = linear || i === 0 || i === trip.line.end ? name.split(' ') : [name]
      for (const [j, text] of lines.entries()) {
        const baseline = linear ? (i % 2 ? 190 : 354) : i === 1 || i === 4 ? 187 : i === 2 ? 168 : y + 70
        c.fillText(text, x, baseline + 41 * j, linear ? 194 : i === 2 || i === 3 ? 248 : 184)
      }
    }
    // Interpolate on the drawn branch, including its diagonal lead-ins.
    const xAt = (i: number) => points[i].x
    const x = T.MathUtils.lerp(xAt(here), xAt(next), progress / 48)
    const branchY = branch === 2 ? 218 : 356
    const y = linear ? 287 : T.MathUtils.lerp(287, branchY, T.MathUtils.clamp((230 - Math.abs(x - 512)) / 90, 0, 1))
    c.beginPath()
    c.arc(x, y, 13, 0, Math.PI * 2)
    c.fillStyle = '#d8244c'
    c.fill()
    c.strokeStyle = '#fff'
    c.lineWidth = 4
    c.stroke()
    map.needsUpdate = true
  }
  return { canvas, floating, update }
}
