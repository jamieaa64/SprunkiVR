import { packLabels } from './games.js'
import { packs } from '../src/characters/packs.mjs'
import { visitors, iconURL, soundURL } from '../src/characters/catalog.mjs'
import { renderDinosaur, sampleRate, stemLevels } from '../src/dino-audio.mjs'
import { model } from './model.js'

const profiles = import.meta.glob('../docs/characters/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const notes = (id) => profiles['../docs/characters/' + id + '.md']
const byId = (id) => document.getElementById(id)
const make = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text })
const search = byId('find-character')
const cast = byId('cast')
const path = (pack, card, night = false) =>
  (pack ? '#characters/' + pack : '#visitors') + '/' + card.id + (night ? '/2' : '')
let current, ctx, active, playing

function stop() {
  if (active) {
    active.onended = null
    if (active instanceof Audio) active.pause()
    else active.stop()
    playing.textContent = playing.dataset.label
    active = undefined
  }
}
window.addEventListener('hashchange', stop)
window.addEventListener('pagehide', stop)
function audio(pack, card, night) {
  const row = byId('audition')
  row.replaceChildren(make('b', 'Audio'))
  if (!pack || (!night && card.index === 19)) {
    row.append(make('small', !pack ? 'Silent visitor' : 'Placing this tile starts Phase 2.'))
    return
  }
  const dino = pack === 'dino'
  for (const [i, label] of (dino ? ['Calls', 'Music', 'Blend'] : ['Take 1', 'Take 2']).entries()) {
    const button = make('button', label)
    button.dataset.label = label
    button.onclick = async () => {
      const cancel = active && playing === button
      stop()
      if (cancel) return
      playing = button
      button.textContent = 'Stop · ' + label
      try {
        if (dino) {
          ctx ??= new AudioContext()
          const ready = ctx.resume()
          const [calls, music] = renderDinosaur(card.index, night)
          const [a, b] = stemLevels(label)
          const buffer = ctx.createBuffer(1, calls.length, sampleRate)
          const samples = buffer.getChannelData(0)
          for (let j = 0; j < samples.length; j++) samples[j] = a * calls[j] + b * music[j]
          active = ctx.createBufferSource()
          active.buffer = buffer
          active.connect(ctx.destination)
          active.start()
          active.onended = stop
          await ready
        } else {
          active = new Audio(new URL(soundURL(card.id, i, night), location.origin + '/'))
          active.volume = 0.4
          active.onended = stop
          await active.play()
        }
      } catch (err) {
        if (button !== playing || err.name === 'AbortError') return
        stop()
        button.textContent = 'Retry ' + label
      }
    }
    row.append(button)
  }
}

function portrait(pack, card, night = false) {
  const pic = make('i')
  pic.className = 'portrait'
  if (!pack) {
    if (card.id === 'little-rex') pic.textContent = 'T'
    else pic.style.backgroundImage = 'url(/covers/' + card.name + '.webp)'
  } else {
    pic.style.backgroundImage =
      'url(/' + (pack === 'dino' ? 'dinosaurs' : 'sprunkis') + (night ? '-night' : '') + '.webp)'
    pic.style.backgroundSize = '500% 400%'
    pic.style.backgroundPosition =
      (card.index % 5) * 25 + '% ' + (Math.floor(card.index / 5) * 100) / 3 + '%'
  }
  return pic
}
function art(pack, card, night) {
  const artwork = byId('artwork')
  artwork.replaceChildren()
  function figure(label, child) {
    const fig = make('figure')
    fig.append(child, make('figcaption', label))
    artwork.append(fig)
  }
  if (!pack) {
    figure('Original 3D design', make('small', 'No source sprite'))
    figure('Meadow visitor', make('small', 'No tray icon'))
  } else if (pack === 'dino') {
    figure('3D portrait', portrait(pack, card, night))
    const icon = portrait(pack, card)
    const tile = make('div')
    tile.className = 'dino-tile'
    tile.style.backgroundColor = card.color
    tile.append(icon)
    figure('Tray icon', tile)
  } else {
    if (card.id === 'black' && !night) figure('Meadow Hop', make('small', 'Original 3D form'))
    else {
      const source = new Image()
      source.alt = card.name + ' source costume'
      source.src = night ? '/phase2/' + card.index + '-0.svg' : '/dev/originals/' + card.id + '.svg'
      figure('Original 2D', source)
    }
    const icon = new Image()
    icon.alt = card.name + ' ready tile'
    icon.src = new URL(iconURL(card.id), location.origin + '/')
    icon.style.backgroundColor = card.color
    figure('Tray icon', icon)
  }
}
function biography(pack, card) {
  const extra = byId('notes')
  extra.replaceChildren()
  const dino = pack === 'dino'
  const file = dino ? 'dinosaurs' : card.id
  const parts = notes(file).split(/^## /m).slice(1)
  for (const section of parts) {
    const [title, ...lines] = section.split('\n')
    if (dino ? title !== card.id : title === 'Sources') continue
    const text = lines
      .join(' ')
      .trim()
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    const p = make('p')
    p.append(make('b', dino ? 'Suggested behaviour' : title), ' · ' + text)
    extra.append(p)
  }
  const link = make('a', 'Read full notes →')
  link.href = '#docs/characters/' + file + '.md'
  extra.append(link)
}
const phaseNotes = {
  oren: 'The heart pulses independently of the headphone band.',
  raddy: 'A short tether suspends the swaying model.',
  clukr: 'The raised cymbal rocks on two axes.',
  'fun-bot': 'The display stretches vertically on the beat.',
  vineria: 'Moving stalks rise above the darker vines.',
  gray: 'The head sways sideways with the vocal envelope.',
  brud: 'A crescent is missing from one side of the head.',
  garnold: 'Light flashes across the visor with each note.',
  owakcx: 'Uneven pupils and a moving jaw accompany the head shake.',
  sky: 'The two eyes sit at different heights on the blue face.',
  'mr-sun': 'The rays rotate around a single blinking eye.',
  durple: 'The mouth stretches and the head lifts with the beat.',
  'mr-tree': 'A missing poster hangs beneath the grey canopy.',
  simon: 'The lower teeth pivot with the jaw.',
  tunner: 'The ears droop below the darker hat.',
  computer: 'The monitor switches to the night display.',
  wenda: 'Pale eyes and a broad grin replace the daytime expression.',
  pinki: 'The head tilts and trembles beneath the tall ears.',
  jevin: 'The hood darkens and the eyelids sit low.',
}
function changes(pack, card, night) {
  if (!pack)
    return card.id === 'little-rex'
      ? 'The companion keeps the same rig in both phases.'
      : 'Phase 2 gives the same visitor a worried expression and smaller gestures.'
  if (card.id === 'black')
    return 'Meadow Hop uses the daytime disguise. On the music stage the tile switches directly to the masked Phase 2 performer.'
  if (card.id === 'meteor')
    return 'Meteor keeps the same form and switches the band to the moonlit arrangement.'
  if (pack === 'dino')
    return 'Built in 3D. Phase 2 keeps the silhouette, adds exposed ribs and lowers the calls and instrumental pitch.'
  return night
    ? 'Phase 2 · 140 BPM. ' + phaseNotes[card.id] + ' The tray icon stays the same.'
    : 'Phase 1 · Day costume and 200 BPM recordings. Select Phase 2 to compare the night model, artwork and two alternate takes.'
}
function filter() {
  const term = search.value.toLowerCase().trim()
  cast.replaceChildren()
  for (const card of current.entries) {
    if (![card.name, card.id, card.part].join(' ').toLowerCase().includes(term)) continue
    const link = make('a')
    link.href = path(current.pack, card, current.night)
    link.append(portrait(current.pack, card, current.night), card.name)
    if (card === current.card) link.setAttribute('aria-current', 'page')
    cast.append(link)
  }
  if (!cast.childElementCount) cast.append(make('p', 'No matching characters.'))
}
search.oninput = filter

export function show(parts, viewingVisitors = false) {
  if (byId('characters').hidden) return
  const [key, id, phase] = viewingVisitors ? [null, ...parts] : parts
  const pack = viewingVisitors ? null : Object.hasOwn(packs, key) ? key : 'sprunki'
  const entries = pack ? packs[pack] : visitors
  const card = entries.find((c) => c.id === id) || entries[0]
  const night = phase === '2'
  if (current?.pack !== pack) search.value = ''
  current = { pack, entries, card, night }
  stop()
  byId('cast-heading').textContent = viewingVisitors ? 'Visitors' : 'Character packs'
  byId('banks').hidden = viewingVisitors
  byId('banks').replaceChildren(
    ...Object.entries(packLabels).map(([name, label]) => {
      const link = make('a', label + ' · ' + packs[name].length)
      link.href = '#characters/' + name
      link.toggleAttribute('aria-current', name === pack)
      return link
    }),
  )
  filter()
  ensureVisible()
  byId('character-name').textContent = card.name
  byId('part').textContent =
    (card.part || 'Meadow visitor') +
    ' · ' +
    card.id +
    (card.index != null ? ' · Slot ' + (card.index + 1) : '')

  byId('phases').replaceChildren(
    ...[false, true].map((on) => {
      const link = make('a', 'Phase ' + (on ? 2 : 1))
      link.href = path(pack, card, on)
      link.toggleAttribute('aria-current', night === on)
      return link
    }),
  )
  model(pack, card, night)
  art(pack, card, night)
  byId('changes').textContent = changes(pack, card, night)
  audio(pack, card, night)
  byId('story-heading').textContent = viewingVisitors ? 'Role' : 'In-game card'
  byId('story').textContent = pack
    ? card.story + ' ' + card.fact
    : card.id === 'little-rex'
      ? 'A small companion who follows E.'
      : 'Meadow and City visitor. Playable in Blaster and Meadow Hop.'
  biography(pack, card)
}

function ensureVisible() {
  const selected = cast.querySelector('[aria-current]')
  if (
    selected &&
    (selected.offsetTop < cast.scrollTop ||
      selected.offsetTop + selected.offsetHeight > cast.scrollTop + cast.clientHeight)
  )
    cast.scrollTop = selected.offsetTop
}
new ResizeObserver(ensureVisible).observe(cast)
