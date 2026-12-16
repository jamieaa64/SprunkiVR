import { performanceTab } from './performance.js'
import { animationRequests } from './animation-requests.js'
import '@fontsource/fredoka/latin-700.css'
import { targets } from '../src/targets.mjs'
import { games, gamePage, recentBuilds } from './games.js'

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
let checkout
const gameLinks = byId('game-links')
const switcher = byId('game-switch')
switcher.onchange = () => {
  location.hash = switcher.value
}
for (const { id, title, guide } of games) {
  const game = targets[id]
  const label = element('label')
  const input = element('input')
  Object.assign(input, { type: 'radio', name: 'target', value: id, checked: id === 'all' })
  const style = guide.art || (guide.symbol ? 'symbol' : game.covers.length ? 'cover' : 'wordmark')
  const art = element('span', '', 'art ' + style)
  art.setAttribute('aria-hidden', 'true')
  if (style === 'portraits') art.append(element('i'), element('i'), element('i'))
  else if (style === 'wordmark') art.append(element('strong', game.name))
  else if (style === 'symbol') art.textContent = guide.symbol
  else {
    const img = new Image()
    img.src = '/covers/' + game.covers[0] + '.webp'
    img.alt = ''
    art.append(img)
  }
  const card = element('a')
  card.href = '#game/' + id
  card.append(art.cloneNode(true), element('b', title), element('span', '↗'))
  byId('shelf').append(card)
  const shortcut = element('a')
  shortcut.href = card.hash
  shortcut.append(art.cloneNode(true), title)
  gameLinks.append(shortcut)
  switcher.add(new Option(title, card.hash))
  label.append(input, art, id === 'all' ? 'All games' : game.name)
  byId('targets').append(label)
}

let builds = []
function history(rows) {
  builds = rows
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
    if (checkout) {
      info.append(element('code', row.file))
      const zip = element('a', 'Download ZIP ↓')
      zip.href = '/__dev/zip?id=' + row.id
      zip.title = row.file + ' · SHA-256 ' + row.sha256
      zip.download = row.file
      entry.append(zip)
    }
    if (writable) {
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

function command() {
  const target = new FormData(form).get('target')
  const version = byId('version').value
  const valid =
    checkout && Object.hasOwn(targets, target) && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,39}$/.test(version)
  byId('copy-command').disabled = !valid
  byId('command').textContent = valid
    ? "cd -- '" +
      checkout.replaceAll("'", "'\\''") +
      "' && npm run zip -- " +
      target +
      ' ' +
      version
    : ''
  byId('status').textContent = !checkout
    ? 'Open Dev tools at 127.0.0.1 on the Mac for ZIP commands and downloads.'
    : valid
      ? ''
      : 'Use 1–40 letters, numbers, dots, underscores or hyphens. Start with a letter or number.'
}
form.oninput = command
form.onsubmit = async (event) => {
  event.preventDefault()
  command()
  if (byId('copy-command').disabled) return
  try {
    await navigator.clipboard.writeText(byId('command').textContent)
    byId('status').textContent = 'Copied. Paste into Terminal to generate the ZIP.'
  } catch {
    window.getSelection().selectAllChildren(byId('command'))
    byId('status').textContent = 'Command selected. Press ⌘C to copy.'
  }
}

async function syncHistory() {
  if (document.hidden || (byId('builds').hidden && byId('game').hidden)) return
  const response = await fetch('/__dev/history')
  if (!response.ok) throw Error('Cannot refresh local release history')
  const data = await response.json()
  if (JSON.stringify(data) === JSON.stringify(builds)) return
  history(data)
  if (!byId('game').hidden)
    recentBuilds(byId('recent-builds'), location.hash.slice('#game/'.length), {
      builds,
      date,
      element,
      size,
    })
}
setInterval(() => syncHistory().catch(fail), 4000)
window.addEventListener('focus', () => syncHistory().catch(fail))

function details(id, title, description) {
  const panel = element('details')
  panel.append(element('summary', title), element('pre', description))
  byId(id).append(panel)
}
function packages(state) {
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
    button.dataset.doc = file
    button.onclick = async () => {
      if (location.hash !== '#docs' || file !== 'README.md')
        location.hash = 'docs/' + file.replace(/^docs\//, '')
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
}

async function refresh(first = false) {
  const state = await api('state')
  writable = state.mac
  byId('revision').textContent = sourceLabel(state.source)
  byId('access').textContent = writable ? 'Local Mac' : 'Wi-Fi · View only'
  byId('source').textContent = sourceLabel(state.source)
  checkout = state.checkout
  byId('terminal').hidden = !checkout
  byId('output-folder').textContent = state.releases || ''
  history(state.builds)
  if (first) {
    byId('version').value = state.version
    packages(state)
    documents(state.docs)
    route()
  }
  command()
}
byId('refresh').onclick = () => refresh().catch(fail)
const requests = animationRequests({ byId, element, writable: () => writable, refresh })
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
  const [id, ...rest] = location.hash.slice(1).split('/')
  // Keep links saved before Visitors moved to its own page working.
  if (id === 'characters' && rest[0] === 'visitors') {
    window.history.replaceState(null, '', '#' + rest.join('/'))
    return route()
  }
  const path = rest.join('/')
  const tabs = [...document.querySelectorAll('main > section')]
  const validGame = id !== 'game' || Object.hasOwn(targets, path)
  const view = id === 'visitors' ? 'characters' : id
  const tab = (validGame && tabs.find((node) => node.id === view)) || byId('games')
  const active = id === 'visitors' ? 'visitors' : tab.id === 'game' ? 'games' :
    tab.id === 'new-animations' ? 'animations' : tab.id
  for (const node of tabs) node.hidden = node !== tab
  for (const link of document.querySelectorAll('nav a'))
    link.toggleAttribute('aria-current', link.hash === '#' + active)
  byId('game-menu').hidden = active !== 'games'
  if (active === 'games') {
    const selected = tab.id === 'game' ? '#game/' + path : '#games'
    switcher.value = selected
    for (const link of gameLinks.children) {
      if (link.hash === selected) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
    if (tab.id === 'game')
      gamePage(
        tab,
        games.find((game) => game.id === path),
        { builds, date, element, size },
      )
  }
  if (tab.id === 'builds' || tab.id === 'game') syncHistory().catch(fail)
  if (tab.id === 'performance') tests()
  if (tab.id === 'new-animations') requests()
  if (tab.id === 'animations')
    import('./preview.js').then((module) => module.show(path)).catch(fail)
  if (tab.id === 'characters')
    import('./characters.js').then((module) => module.show(rest, id === 'visitors')).catch(fail)
  if (tab.id === 'docs') {
    const list = byId('documents')
    const button =
      [...list.children].find((b) => b.dataset.doc === 'docs/' + path) || list.firstChild
    if (button && button.getAttribute('aria-pressed') !== 'true') button.click()
  }
  window.scrollTo(0, 0)
}
window.onhashchange = route
refresh(true).catch(fail)
