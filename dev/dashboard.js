import { performanceTab } from './performance.js'
import '@fontsource/fredoka/latin-700.css'
import { targets } from '../src/targets.mjs'
import { packs, packNames } from '../src/characters/packs.mjs'

const byId = (id) => document.getElementById(id)
const element = (tag, text = '', style = '') => {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = style
  return node
}
function fail(error) {
  byId('error').textContent = error.message
  byId('error').hidden = false
}
async function api(endpoint, params) {
  byId('error').hidden = true
  const response = await fetch(
    '/__dev/' + endpoint + (params ? '?' + new URLSearchParams(params) : ''),
    params ? { method: 'POST', headers: { 'X-Sprunki': 'dashboard' } } : {},
  )
  if (!response.ok) throw Error(await response.text())
  return response.json()
}

const sourceLabel = (row) =>
  row.branch + ' · ' + row.commit.slice(0, 7) + (row.dirty ? ' · uncommitted edits' : '')
const size = (bytes) => (bytes / 1e6).toFixed(2) + ' MB'
const date = (iso) =>
  new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const form = byId('release')
let writable = false
let ready = false
for (const [id, game] of Object.entries(targets)) {
  const label = element('label')
  const input = element('input')
  Object.assign(input, { type: 'radio', name: 'target', value: id, checked: id === 'all' })
  const art = element('span', '', 'art ' + id)
  art.setAttribute('aria-hidden', 'true')
  if (id === 'vanilla') art.append(element('i'), element('i'), element('i'))
  else if (id === 'all') art.append(element('strong', 'SprunkiVR'))
  else if (id === 'bakery') art.textContent = '🧁'
  else {
    const img = new Image()
    img.src = '/covers/' + id + '.webp'
    img.alt = ''
    art.append(img)
  }
  label.append(input, art, id === 'all' ? 'All games' : game.name)
  byId('targets').append(label)
}

function history(rows) {
  const list = byId('history')
  list.replaceChildren()
  if (!rows.length) list.append(element('article', 'Your first ZIP will appear here.'))
  for (const row of rows) {
    const entry = element('div', '', 'record')
    const info = element('div')
    const title = element('b', targets[row.target].name + ' · ' + row.version)
    info.append(
      title,
      element('code', sourceLabel(row)),
      element('small', date(row.built) + ' · ' + size(row.bytes)),
    )
    entry.append(info)
    if (row.uploaded) entry.append(element('small', 'Uploaded ' + date(row.uploaded), 'uploaded'))
    if (writable) {
      const zip = element('a', 'Download ZIP ↓')
      zip.href = '/__dev/zip?id=' + row.id
      zip.title = row.file + ' · SHA-256 ' + row.sha256
      entry.append(zip)
      if (!row.uploaded) {
        const mark = element('button', 'Mark uploaded')
        mark.onclick = async () => {
          if (
            !confirm(
              'Record ' + row.file + ' as uploaded to itch.io? This only updates local history.',
            )
          )
            return
          try {
            history(await api('uploaded', { id: row.id }))
          } catch (error) {
            fail(error)
          }
        }
        entry.append(mark)
      }
    } else if (!row.uploaded) entry.append(element('small', 'Built locally'))
    list.append(entry)
  }
}

form.onsubmit = async (event) => {
  event.preventDefault()
  if (!writable || byId('build').disabled) return
  const target = new FormData(form).get('target')
  const version = byId('version').value
  byId('status').textContent = 'Checking and packaging ' + targets[target].name + '…'
  byId('build').disabled = true
  try {
    history(await api('build', { target, version }))
    byId('status').textContent = 'ZIP ready. Download it from Release history below.'
  } catch (error) {
    byId('status').textContent = 'Build failed'
    fail(error)
  } finally {
    byId('build').disabled = false
  }
}

function details(id, title, description) {
  const panel = element('details')
  panel.append(element('summary', title), element('pre', description))
  byId(id).append(panel)
}
function packages(state) {
  for (const [id, entries] of Object.entries(packs)) {
    const image = new Image()
    image.loading = 'lazy'
    image.src = id === 'dino' ? '/dinosaurs.webp' : '/sprunkis.webp'
    image.alt = ''
    const panel = element('article')
    panel.append(element('b', packNames[id] + ' · ' + entries.length), image)
    for (const card of entries) panel.append(element('div', card.name + ' · ' + card.part))
    byId('packs').append(panel)
  }
  const groups = new Map()
  for (const path of Object.keys(import.meta.glob('../src/**/*.{ts,mjs,css,json}')).sort()) {
    const file = path.slice(7)
    const folder = file.includes('/')
      ? file.slice(0, file.lastIndexOf('/'))
      : 'Launcher and shared stage'
    if (!groups.has(folder)) groups.set(folder, [])
    groups.get(folder).push(file)
  }
  for (const [folder, files] of groups)
    details('modules', folder + ' · ' + files.length + ' files', files.join('\n'))
  for (const [title, data] of [
    ['Runtime', state.dependencies],
    ['Development', state.devDependencies],
  ])
    details(
      'deps',
      title,
      Object.entries(data)
        .map(([name, version]) => name + '   ' + version)
        .join('\n'),
    )
}

function documents(names) {
  for (const file of names) {
    const button = element('button', file.replace(/^docs\//, ''))
    button.onclick = async () => {
      byId('file').textContent = file
      for (const b of byId('documents').children) b.setAttribute('aria-pressed', b === button)
      try {
        const response = await fetch('/__dev/doc?file=' + encodeURIComponent(file))
        if (!response.ok) throw Error('Cannot open ' + file)
        const text = await response.text()
        if (byId('file').textContent === file) {
          byId('contents').textContent = text
          byId('contents').scrollTop = 0
        }
      } catch (error) {
        fail(error)
      }
    }
    byId('documents').append(button)
  }
  byId('documents').firstChild.click()
}

async function refresh(first = false) {
  const state = await api('state')
  writable = state.mac
  ready = true
  if (first && location.hash === '#performance') tests()
  byId('access').textContent = writable ? 'Local Mac' : 'Wi-Fi · View only'
  byId('source').textContent = sourceLabel(state.source)
  byId('build').disabled = !writable || state.building
  if (!writable)
    byId('status').textContent = 'Open Dev tools on the Mac to build or download a ZIP.'
  if (writable && !state.building) byId('status').textContent = ''
  if (state.building) byId('status').textContent = 'Building… Refresh to see the latest ZIP.'
  history(state.builds)
  if (first) {
    byId('version').value = state.version
    packages(state)
    documents(state.docs)
  }
}
byId('refresh').onclick = () => refresh().catch(fail)
const tests = performanceTab({
  api,
  fail,
  element,
  byId,
  sourceLabel,
  date,
  size,
  writable: () => writable,
})
function route() {
  const sections = [...document.querySelectorAll('main section')]
  const tab = sections.find((node) => '#' + node.id === location.hash) || sections[0]
  for (const node of sections) node.hidden = node !== tab
  for (const link of document.querySelectorAll('nav a'))
    link.toggleAttribute('aria-current', link.hash === '#' + tab.id)
  if (ready && tab.id === 'performance') tests()
  if (tab.id === 'animations') import('./preview.js').catch(fail)
  window.scrollTo(0, 0)
}
window.onhashchange = route
route()
refresh(true).catch(fail)
