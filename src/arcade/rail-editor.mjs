import { branch, budget, drawTrack, landscapes, price, project, removePoint, selectLine, standardAtlas, starter } from './rail-atlas.mjs'
import { readRoute, routeBytes, vehicles } from './rail-route.mjs'
import { engine } from './rail-fleet.mjs'
import './rail-editor.css'

const ink = '#20354a', rust = '#ca5137'
const colours = { meadow: '#96c36b', woodland: '#287861', hill: '#859957', mountain: '#83848c', city: '#a682a9',
  river: '#42a3cb', beach: '#efb952', 'open water': '#48b9cc', cropland: '#dea865', plain: '#b4c789' }
const money = n => '£' + n.toLocaleString('en-GB')
const svg = 'http://www.w3.org/2000/svg'
const blank = () => ({ file: standardAtlas(), challenge: false, point: 0 })

// Keep a separate working copy per player for this page's lifetime.
const drafts = new WeakMap()
export function editRail(player, source, play) {
  const dialog = document.createElement('dialog')
  dialog.id = 'rail-atlas'
  dialog.setAttribute('aria-label', 'Route builder')
  // Only static markup. File contents always travel through text/value.
  dialog.innerHTML = `
    <header><strong>Route builder</strong><select aria-label="Line" id="atlas-lines"></select>
      <button id="atlas-new">New</button><button id="atlas-standard">Standard</button>
      <button id="atlas-load">Open</button><button id="atlas-save">Save JSON</button>
      <button id="atlas-play">Play line ▶</button><button id="atlas-close" aria-label="Close builder">×</button></header>
    <main><section>
      <div class="tools"><button id="atlas-move">Move</button><button id="atlas-draw">Extend</button>
        <button id="atlas-fork">Branch</button><button id="atlas-split">Split</button>
        <button id="atlas-river">River</button><button id="atlas-remove">Remove</button><button id="atlas-undo">Undo</button></div>
      <div class="drawing"><svg aria-label="Railway plan" id="atlas-plan"></svg>
        <div class="zoom"><button id="atlas-all">Network</button><button id="atlas-fit">Fit line</button>
        <button id="atlas-minus" aria-label="Zoom out">−</button><button id="atlas-plus" aria-label="Zoom in">+</button></div>
      </div>
      <svg aria-label="Elevation profile" id="atlas-profile" viewBox="0 0 600 66" preserveAspectRatio="none"></svg>
      <output id="atlas-notice" aria-live="polite"></output>
    </section>
    <aside>
      <div class="funds"><select aria-label="Build mode" id="atlas-mode"><option>Creative</option><option>Budget</option></select>
        <strong id="atlas-cash"></strong></div>
      <small id="atlas-goal"></small>
      <label>Line name<input id="atlas-name" maxlength="100"></label>
      <label>Train<select id="atlas-style"></select></label>
      <label>Scenery seed<input id="atlas-seed" type="number" step="1"></label>
      <div class="point"><button id="atlas-prev" aria-label="Previous point">‹</button>
        <strong id="atlas-number"></strong><button id="atlas-next" aria-label="Next point">›</button></div>
      <label>Station name<input id="atlas-station" maxlength="100" placeholder="No stop"></label>
      <div class="coords"><label>East (m)<input type="number" id="atlas-east"></label>
        <label>North (m)<input type="number" id="atlas-north"></label>
        <label>Up (m)<input type="number" id="atlas-up"></label></div>
      <strong id="atlas-leg"></strong>
      <label>Track<select id="atlas-structure"></select></label>
      <label>Left side<select id="atlas-left"></select></label><label>Right side<select id="atlas-right"></select></label>
      <small>Each section can be 30–2,000 m long with up to 12% gradient. Drag the map to pan.</small>
    </aside></main>`
  const ui = key => dialog.querySelector('#atlas-' + key)
  const plan = ui('plan'), profile = ui('profile')
  const button = (key, fn) => { ui(key).onclick = fn }
  const notice = message => { ui('notice').textContent = message }
  const options = (key, items, value, label = v => v) => {
    ui(key).replaceChildren(...items.map(v => new Option(label(v), v)))
    ui(key).value = value
  }
  const history = []
  let state = blank(), mode = 'move', drag, zoom = 1, east = 0, north = 0
  let run, path, selected, edge, index, river = -1
  const instructions = () => mode === 'river' ?
    'Tap to draw a river. Drag blue points to reshape. Select a blue point to extend its river. Move finishes.' :
    mode === 'move' ? 'Drag a point to reshape the line. Select a point to add a stop or change height.' :
    mode === 'draw' ? 'Tap to extend the last point. Tap an existing point to connect.' : 'Tap the map to start a new line from the selected point.'
  function change(fn, fit = false) {
    const next = structuredClone(state)
    try {
      fn(next)
      next.file.atlas.mode = next.challenge ? 'budget' : 'creative'
      next.file = project(JSON.stringify(next.file))
      history.push(state)
      if (history.length > 40) history.shift()
      state = next
      refresh(fit)
    } catch (error) {
      refresh()
      notice(error.message)
    }
  }
  function shape(parent, tag, attrs, text) {
    const el = document.createElementNS(svg, tag)
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value)
    if (text !== undefined) el.textContent = text
    parent.append(el)
    return el
  }
  const xy = ([x, y]) => [plan.clientWidth / 2 + (x - east) * zoom, plan.clientHeight / 2 - (y - north) * zoom]
  function fit(nodes) {
    const x = nodes.map(n => n.at[0]), y = nodes.map(n => n.at[1])
    east = (Math.max(...x) + Math.min(...x)) / 2
    north = (Math.max(...y) + Math.min(...y)) / 2
    zoom = Math.min((plan.clientWidth - 104) / Math.max(160, Math.max(...x) - Math.min(...x)),
      (plan.clientHeight - 100) / Math.max(160, Math.max(...y) - Math.min(...y)))
    render()
  }
  function render() {
    plan.replaceChildren()
    const points = new Map(state.file.nodes.map(n => [n.id, xy(n.at)]))
    if (drag?.node) points.set(drag.node, drag.pos)
    const stroke = (t, colour, width, shift = 0, dash = '') => {
      const [a, b] = points.get(t.from), [c, d] = points.get(t.to)
      const k = shift / (Math.hypot(c - a, d - b) || 1)
      const x = (b - d) * k, y = (c - a) * k
      shape(plan, 'line', { x1: a + x, y1: b + y, x2: c + x, y2: d + y, stroke: colour,
        'stroke-width': width, 'stroke-dasharray': dash, 'stroke-linecap': 'round' })
    }
    const channels = run.rivers.map((line, r) => line.map((p, i) =>
      drag?.channel === r && drag.vertex === i ? drag.pos : xy(p)))
    channels.forEach((line, r) => shape(plan, 'polyline', { points: line.join(' '), fill: 'none',
      stroke: mode === 'river' && r === river ? '#1477ab' : '#63b9dc', 'stroke-width': Math.max(5, 24 * zoom) }))
    for (const t of state.file.tracks) stroke(t, '#92a79c', 4)
    for (const t of run.path) {
      stroke(t, colours[t.left] ?? colours.meadow, 15, -10)
      stroke(t, colours[t.right] ?? colours.meadow, 15, 10)
    }
    for (const t of run.path) {
      stroke(t, t.id === edge.id ? rust : t.structure === 'bridge' ? '#077996' : ink, 8)
      stroke(t, '#fffcdf', 2, 0, t.structure === 'tunnel' ? '4 7' : '10 3')
    }
    const active = new Set(path.map(n => n.id))
    const dot = (n, i) => {
      const [cx, cy] = points.get(n.id)
      const current = i === state.point
      if (cx < -40 || cy < -40 || cx > plan.clientWidth + 40 || cy > plan.clientHeight + 40) return
      if (n.station && (i >= 0 || zoom > .48)) {
        const end = cx > plan.clientWidth / 2
        const x = cx + (end ? -17 : 17)
        const y = Math.max(14, Math.min(cy + 4, plan.clientHeight - 6))
        shape(plan, 'text', { x, y, 'text-anchor': end ? 'end' : 'start' }, n.station.slice(0, 24))
      }
      shape(plan, 'circle', { cx, cy, r: current ? 9 : n.station ? 7 : 4,
        fill: current ? rust : n.station ? '#ffcf62' : '#fff', stroke: i < 0 ? '#81998d' : ink,
        'stroke-width': 2, 'data-id': n.id, 'data-index': i })
    }
    for (const n of state.file.nodes) if (!active.has(n.id) && (n.station || mode === 'draw')) dot(n, -1)
    path.forEach((n, i) => { if (!n.station && i !== state.point) dot(n, i) })
    path.forEach((n, i) => { if (n.station || i === state.point) dot(n, i) })
    if (mode === 'river') channels.forEach((line, r) => line.forEach(([cx, cy], i) =>
      shape(plan, 'circle', { cx, cy, r: 7, fill: '#48c7ef', stroke: '#124b74', 'stroke-width': 2,
        'data-channel': r, 'data-vertex': i })))
    profile.replaceChildren()
    const alt = path.map(n => n.at[2]), low = Math.min(...alt), range = Math.max(10, Math.max(...alt) - low)
    const line = path.map((n, i) => [10 + 580 * (i ? run.path[i - 1].end : 0) / run.length, 54 - 43 * (alt[i] - low) / range])
    shape(profile, 'polygon', { points: '10,66 ' + line.join(' ') + ' 590,66', fill: '#b2d799' })
    shape(profile, 'polyline', { points: line.join(' '), stroke: ink, fill: 'none', 'stroke-width': 2 })
    line.forEach(([cx, cy], i) => shape(profile, 'circle', { cx, cy, r: i === state.point ? 5 : path[i].station ? 4 : 2,
      fill: i === state.point ? rust : ink, 'data-index': i }))
  }
  function refresh(frame = false) {
    const { file, challenge } = state
    run = readRoute(JSON.stringify(file))
    path = [run.first, ...run.path.map(e => e.b)]
    state.point = Math.min(path.length - 1, Math.max(0, state.point))
    selected = path[state.point]
    index = Math.min(run.path.length - 1, state.point)
    edge = run.path[index]
    options('lines', file.atlas.lines.map((_, i) => i), file.atlas.active, i => file.atlas.lines[i].name)
    options('style', vehicles, run.style, style => engine(style)[1])
    ui('mode').selectedIndex = Number(challenge)
    ui('cash').textContent = challenge ? money(budget - price(file)) + ' left' : money(price(file)) + ' built'
    const stations = new Set(path.filter(n => n.station).map(n => n.id)).size
    const won = stations >= 3 && run.length >= 2000 && run.path.some(t => t.structure === 'bridge')
    ui('goal').textContent = challenge ? (won ? 'Challenge complete! ' : '£40,000 challenge · ') +
      stations + '/3 stations · ' + (run.length / 1000).toFixed(2) + '/2 km · ' +
      (run.path.some(t => t.structure === 'bridge') ? 'Bridge ✓' : 'Build a bridge') :
      'Unlimited funds. Budget starts a new line if this network costs over £40,000.'
    ui('name').value = run.name
    ui('seed').value = run.seed
    ui('station').value = selected.station ?? ''
    ui('number').textContent = 'Point ' + (state.point + 1) + ' / ' + path.length
    ui('leg').textContent = (index === state.point ? 'Ahead' : 'Behind') + ' · ' + Math.round(edge.length) +
      ' m · ' + (edge.dz * 100).toFixed(1) + '%'
    for (const [i, key] of ['east', 'north', 'up'].entries()) ui(key).value = selected.at[i]
    options('structure', ['ground', 'bridge', 'tunnel'], edge.structure ?? 'ground')
    for (const key of ['left', 'right']) options(key, [...new Set([...landscapes, edge[key] ?? 'meadow'])], edge[key] ?? 'meadow')
    ui('undo').disabled = !history.length
    ui('prev').disabled = !state.point
    ui('next').disabled = state.point === path.length - 1
    ui('remove').textContent = mode === 'river' ? 'Delete river' : 'Remove'
    ui('remove').disabled = mode === 'river' ? !run.rivers[river] : path.length <= 2
    for (const key of ['move', 'draw', 'fork', 'river']) ui(key).setAttribute('aria-pressed', String(mode === key))
    notice(instructions())
    if (frame) fit(path)
    else render()
  }
  function select(i) {
    state.point = i
    const [x, y] = xy(path[i].at)
    if (x < 20 || x > plan.clientWidth - 20 || y < 30 || y > plan.clientHeight - 50) [east, north] = path[i].at
    refresh()
  }
  for (const key of ['move', 'draw', 'fork', 'river']) button(key, () => {
    mode = key
    river = -1
    select(mode === 'draw' ? path.length - 1 : state.point)
  })
  button('all', () => fit([...state.file.nodes, ...run.rivers.flat().map(at => ({ at }))]))
  button('fit', () => fit(path))
  function resize(scale) { zoom = Math.min(4, Math.max(.001, zoom * scale)); render() }
  button('plus', () => resize(1.6))
  button('minus', () => resize(1 / 1.6))
  plan.onwheel = e => { e.preventDefault(); resize(e.deltaY < 0 ? 1.2 : 1 / 1.2) }
  button('prev', () => select(state.point - 1))
  button('next', () => select(state.point + 1))
  profile.onclick = e => {
    if (e.target.dataset.index !== undefined) select(+e.target.dataset.index)
  }
  button('undo', () => { if (history.length) { state = history.pop(); mode = 'move'; refresh(true) } })
  button('new', () => change(s => { s.file = starter(); s.point = 1; mode = 'draw' }, true))
  button('standard', () => change(s => { Object.assign(s, blank()); mode = 'move' }, true))
  button('split', () => change(s => {
    drawTrack(s.file, edge.a.at.map((v, i) => (v + edge.b.at[i]) / 2), index - 1)
    s.point = index + 1
  }))
  button('remove', () => change(s => {
    if (mode !== 'river') return removePoint(s.file, s.point)
    s.file.atlas.rivers.splice(river, 1)
    river = -1
  }))
  ui('mode').onchange = () => change(s => {
    s.challenge = !!ui('mode').selectedIndex
    if (s.challenge && price(s.file) > budget) {
      s.file = starter()
      s.point = 1
      mode = 'draw'
    }
  }, true)
  ui('lines').onchange = () => change(s => { selectLine(s.file, +ui('lines').value); s.point = 0; mode = 'move' }, true)
  for (const key of ['name', 'style', 'seed', 'station', 'east', 'north', 'up', 'left', 'right', 'structure'])
    ui(key).onchange = () => change(({ file }) => {
      const v = ui(key).value.trim(), axis = ['east', 'north', 'up'].indexOf(key)
      const node = file.nodes.find(n => n.id === selected.id)
      const track = file.tracks.find(t => t.id === edge.id)
      if (axis >= 0) node.at[axis] = ui(key).valueAsNumber
      else if (key === 'station') node.station = v || undefined
      else if (key === 'seed') file.seed = ui(key).valueAsNumber
      else if (key === 'name' || key === 'style') {
        file.atlas.lines[file.atlas.active][key] = v
        selectLine(file, file.atlas.active)
      } else track[key] = v === 'ground' ? undefined : v
    })
  const pointer = e => {
    const rect = plan.getBoundingClientRect()
    return [e.clientX - rect.left, e.clientY - rect.top]
  }
  plan.onpointerdown = e => {
    if (drag || e.button) return
    const { id, index, channel, vertex } = e.target.dataset
    plan.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, start: pointer(e), pos: pointer(e), east, north, index: Number(index), join: id,
      channel: Number(channel), vertex: Number(vertex),
      node: mode === 'move' && Number(index) >= 0 ? id : undefined }
  }
  plan.onpointermove = e => {
    if (drag?.id !== e.pointerId) return
    const [x, y] = drag.pos = pointer(e)
    if (!drag.node && !Number.isInteger(drag.channel)) {
      east = drag.east - (x - drag.start[0]) / zoom
      north = drag.north + (y - drag.start[1]) / zoom
    }
    render()
  }
  plan.onpointercancel = plan.onlostpointercapture = () => { if (drag) { drag = undefined; render() } }
  plan.onpointerup = e => {
    if (drag?.id !== e.pointerId) return
    const d = drag
    drag = undefined
    const [x, y] = pointer(e), moved = Math.hypot(x - d.start[0], y - d.start[1]) > 4
    const at = [Math.round(east + (x - plan.clientWidth / 2) / zoom), Math.round(north - (y - plan.clientHeight / 2) / zoom)]
    if (mode === 'river') {
      if (Number.isInteger(d.channel)) {
        river = d.channel
        if (!moved) return refresh()
        return change(s => { s.file.atlas.rivers[river][d.vertex] = at })
      }
      if (moved) return
      return change(s => {
        const channels = s.file.atlas.rivers ??= []
        if (!channels[river]) river = channels.push([]) - 1
        channels[river].push(at)
      })
    }
    if (d.node && moved) return change(s => {
      const n = s.file.nodes.find(n => n.id === d.node)
      n.at = [...at, n.at[2]]
      s.point = d.index
    })
    if (moved) return
    if (mode === 'move') {
      if (d.index >= 0) select(d.index)
      else render()
    } else if (mode === 'fork') change(s => {
      branch(s.file, selected.id, at)
      s.point = 1
      mode = 'draw'
    })
    else change(s => {
      drawTrack(s.file, [...at, path.at(-1).at[2]], run.path.length - 1, d.join)
      s.point = path.length
    })
  }
  button('load', () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.onchange = async () => {
      const file = input.files[0]
      if (!file || file.size > routeBytes) return notice('Choose a route under 1 MiB.')
      try {
        const data = project(await file.text())
        change(s => { s.file = data; s.point = 0; s.challenge = data.atlas.mode === 'budget'; mode = 'move' }, true)
      } catch (error) { notice(error.message) }
    }
    input.click()
  })
  button('save', () => {
    const link = document.createElement('a')
    link.download = 'sprunki.rail.json'
    link.href = URL.createObjectURL(new Blob([JSON.stringify(state.file)], { type: 'application/json' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    notice('Saved the network with ' + run.name + ' selected.')
  })
  button('play', () => { source = run; dialog.close(); play(run) })
  button('close', () => dialog.close())
  dialog.onkeydown = e => e.stopPropagation()
  const observer = new ResizeObserver(() => fit(path))
  dialog.onclose = () => { drafts.set(player, { state, source, history }); observer.disconnect(); dialog.remove() }
  document.body.append(dialog)
  dialog.showModal()
  let warning
  const draft = drafts.get(player)
  if (draft && (!source || draft.source === source)) {
    state = draft.state
    history.push(...draft.history)
  } else if (source) {
    try {
      state.file = project(JSON.stringify(source.file))
      state.challenge = state.file.atlas.mode === 'budget'
    } catch (error) { warning = error.message }
  }
  refresh(true)
  if (warning) notice(warning)
  observer.observe(plan)
}
