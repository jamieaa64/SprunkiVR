import { fanIndex, profile } from './oc-profiles.js'
import { games } from './games.js'
import { deluxe } from '../src/characters/deluxe'
import { packs as standardPacks, packLabels as standardLabels } from '../src/characters/packs.mjs'
import { visitors, iconURL, soundURL } from '../src/characters/catalog.mjs'
import { renderDinosaur, sampleRate, stemLevels } from '../src/dino-audio.mjs'
import { followTake, model } from './model.js'
import { envelope } from '../src/music'
import { phrase, nightPhrase } from '../src/mix.mjs'

const costumeURL = (file) => '/.local-packs/oc-deluxe/' + file
const packs = { ...standardPacks }
const packLabels = { ...standardLabels }
if (deluxe) {
  packs['oc-deluxe'] = deluxe.map((card, index) => ({
    ...card,
    ...__OC_DELUXE__?.[index],
    id: 'oc-' + card.number,
    index,
    info: profile(card.number),
  }))
  packLabels['oc-deluxe'] = 'OC Deluxe'
}

const profiles = import.meta.glob(
  ['../docs/characters/*.md', '!../docs/characters/AGENTS.md'],
  { query: '?raw', import: 'default', eager: true },
)
const notes = (id) => profiles['../docs/characters/' + id + '.md']
const byId = (id) => document.getElementById(id)
const make = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text })
const search = byId('find-character')
const cast = byId('cast')
const path = (pack, card, night = false) =>
  (pack ? '#characters/' + pack : '#visitors') + '/' + card.id + (night ? '/2' : '')
let current, ctx, active, playing, pending

function stop() {
  pending?.abort()
  pending = undefined
  followTake(undefined)
  if (playing) playing.textContent = playing.dataset.label
  playing = undefined
  if (active) {
    active.onended = null
    if (active instanceof Audio) active.pause()
    else active.stop()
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
  const phase = Number(night && card.index !== 19)
  const files = card.tracks?.[phase]
  const labels = files
    ? card.takes?.[phase].map(({ name, seconds }) => name + ' · ' + seconds.toFixed(2) + 's') ??
      files.map((_, i) => 'Take ' + (i + 1))
    : dino
      ? ['Calls', 'Music', 'Blend']
      : ['Take 1', 'Take 2']
  for (const [i, label] of labels.entries()) {
    const button = make('button', label)
    button.dataset.label = label
    button.onclick = async () => {
      const cancel = playing === button
      stop()
      if (cancel) return
      playing = button
      button.textContent = 'Stop · ' + label
      const request = new AbortController()
      pending = request
      try {
        if (files) {
          ctx ??= new AudioContext()
          await ctx.resume()
          const response = await fetch(files[i], { signal: request.signal })
          if (!response.ok) throw Error('Audio unavailable')
          const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
          if (request.signal.aborted) return
          const levels = envelope(buffer)
          const volume = ctx.createGain()
          volume.gain.value = 0.4
          volume.connect(ctx.destination)
          active = ctx.createBufferSource()
          active.buffer = buffer
          active.connect(volume)
          active.onended = stop
          const start = ctx.currentTime
          const offset = i * (night ? nightPhrase : phrase)
          active.start(start)
          followTake(() => {
            const elapsed = ctx.currentTime - start
            return { time: elapsed + offset, level: levels[Math.floor(elapsed * 50)] ?? 0 }
          })
        } else if (dino) {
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
        if (request.signal.aborted || err.name === 'AbortError') return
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
  if (pack === 'oc-deluxe' && (card.number !== 20 || night)) {
    const url = card.poses ? costumeURL(card.poses[Number(night)]) : card.icon || new URL(iconURL('black'), location.origin + '/').href
    pic.style.backgroundImage = 'url(' + url + ')'
    pic.style.backgroundSize = 'contain'
  } else if (!pack) {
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
  function portraitTile() {
    const tile = make('div')
    tile.className = 'portrait-tile'
    tile.style.backgroundColor = card.color
    tile.append(portrait(pack, card))
    figure('Tray icon', tile)
  }
  if (pack === 'oc-deluxe') {
    if (!card.poses) {
      portraitTile()
      return
    }
    for (const [label, file] of [
      ['Source costume', costumeURL(card.poses[Number(night)])],
      ['Tray icon', card.icon],
    ]) {
      if (!file) {
        if (card.number === 20 && !night) portraitTile()
        else figure('Phase switch', make('small', 'Uses the Mr Black tile'))
        continue
      }
      const img = new Image()
      img.src = file
      img.alt = card.name + ' ' + label
      figure(label, img)
    }
  } else if (!pack) {
    figure('Original 3D design', make('small', 'No source sprite'))
    figure('Meadow visitor', make('small', 'No tray icon'))
  } else if (pack === 'dino') {
    figure('3D portrait', portrait(pack, card, night))
    portraitTile()
  } else if (card.id === 'black' && !night) {
    figure('Meadow Hop', make('small', 'Original 3D form'))
    portraitTile()
  } else {
    const source = new Image()
    source.alt = card.name + ' source costume'
    source.src = night ? '/phase2/' + card.index + '-0.svg' : '/dev/originals/' + card.id + '.svg'
    figure('Original 2D', source)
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
  if (pack === 'oc-deluxe') {
    const source = make('a', 'Normal Characters · Sprunki Fanon Wiki ↗')
    source.href = fanIndex
    source.target = '_blank'
    source.rel = 'noopener noreferrer'
    extra.append(
      make('p', 'Sprunki oc ultimate deluxe.sb3 · 44 daytime performers and one phase switch.'),
      source,
    )
    extra.append(
      make(
        'p',
        'The Scratch project names @MarioSwitcherMan and credits playernameleafy2 for Sprunki OC Real. Sprunki by NyankoBfLol. So Far So Good created the music game that inspired Sprunki.',
      ),
    )
    return
  }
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
const phaseNotes = new Map(
  notes('phases')
    .split(/^## /m)
    .slice(1)
    .map((section) => {
      const [id, ...lines] = section.split('\n')
      return [id, lines.join(' ').trim()]
    }),
)
function changes(pack, card, night) {
  if (pack === 'oc-deluxe') {
    if (card.number === 20)
      return night
        ? card.info.night + ' Drag Black? to the meadow to return to Phase 1.'
        : card.info.day + ' Drag Black? to a pad to start Phase 2.'
    return (
      (night ? 'Phase 2 · 140 BPM. ' : 'Phase 1 · 200 BPM. ') +
      (card.tracks[Number(night)].length === 1
        ? 'One recording spans both phrases.'
        : 'Two recordings play in sequence.') +
      ' ' +
      (night ? card.info.night : card.info.day)
    )
  }
  const note = phaseNotes.get(card.id)
  if (!pack)
    return note || 'Phase 2 gives the same visitor a worried expression and smaller gestures.'
  if (card.index === packs[pack].length - 1) return note
  if (pack === 'dino')
    return (
      note ||
      'Built in 3D. Phase 2 keeps the silhouette, adds exposed ribs and lowers the calls and instrumental pitch.'
    )
  return night
    ? 'Phase 2 · 140 BPM. ' + (note || '') + ' The tray icon stays the same.'
    : 'Phase 1 · Day costume and 200 BPM recordings. Select Phase 2 to compare the night model, artwork and two alternate takes.'
}
function filter() {
  const term = search.value.toLowerCase().trim()
  cast.replaceChildren()
  for (const card of current.entries) {
    const info = card.info
    if (
      ![card.name, card.id, card.part, info?.name, info?.title, info?.story, info?.day, info?.night]
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
      continue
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
  byId('compare-costume').hidden = !card.poses
  model(pack, card, night)
  art(pack, card, night)
  byId('changes').textContent = changes(pack, card, night)
  audio(pack, card, night)
  byId('story-heading').textContent = viewingVisitors ? 'Role' : 'In-game card'
  const story = byId('story')
  story.textContent = pack ? card.story + ' ' + card.fact : ''
  if (pack === 'oc-deluxe') {
    const { story: text, title, url, wiki, lore, day, night: dark } = card.info
    byId('story-heading').textContent = text ? 'Community profile' : 'Costume comparison'
    story.textContent = text || (night ? 'Phase 1 · ' + day : 'Phase 2 · ' + dark)
    if (url) {
      const cite = (href, label) => {
        const link = make('a', label + ' ↗')
        link.href = href
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        story.append(link)
      }
      story.append(make('br'))
      cite(url, title + ' · ' + wiki)
      if (lore) {
        story.append(' · ')
        cite(lore, 'OC Real story')
      }
    }
  }
  if (viewingVisitors) {
    for (const game of games) {
      if (game.id === 'all') continue
      const role = game.heroes.includes(card)
        ? 'Playable'
        : game.visitors.includes(card)
          ? 'Visitor'
          : ''
      if (role) {
        const link = make('a', game.title)
        link.href = '#game/' + game.id
        story.append(role + ' in ', link, make('br'))
      }
    }
  }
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
