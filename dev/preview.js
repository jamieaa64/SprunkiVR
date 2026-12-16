import { commandDetails } from '../src/arcade/command-details'
import { greetings } from '../src/characters/actions/social.mjs'
import * as T from 'three'
import { createPerformer } from '../src/characters/actions'
import { commands, groups } from '../src/characters/actions/clips.mjs'

const byId = (id) => document.getElementById(id)
const stage = byId('stage')
const scene = new T.Scene()
scene.background = new T.Color('#e6e3fc')
const camera = new T.PerspectiveCamera(35, 1.56, 0.01, 50)
camera.position.set(0, 1.05, 2.95)
camera.lookAt(0, 0.6, 0)
const sun = new T.DirectionalLight('#fff7dc', 2)
sun.position.set(-4, 9, 5)
scene.add(sun, new T.HemisphereLight('#fff', '#fee1ee', 2))
const renderer = new T.WebGLRenderer({ antialias: true })
stage.append(renderer.domElement)
new ResizeObserver(() => {
  if (stage.clientWidth) renderer.setSize(stage.clientWidth * 2, stage.clientHeight * 2, false)
}).observe(stage)

const actors = new Map()
const time = byId('time')
let clip,
  performer,
  playing = true
function play(next) {
  clip = next
  performer?.stop()
  if (performer) performer.anchor.visible = false
  const id = byId('actor').value
  if (!actors.has(id)) actors.set(id, createPerformer(scene, id))
  performer = actors.get(id)
  performer.anchor.visible = true
  time.max = clip.duration
  time.value = 0
  playing = true
  byId('pause').textContent = 'Pause'
  byId('clip').textContent = clip.name
  byId('clip-summary').textContent = clip.group + ' · ' + clip.description
  commandDetails(byId('description'), clip)
  const usage = byId('usage')
  function game(id, label) {
    const link = document.createElement('a')
    link.href = '#game/' + id
    link.textContent = label
    usage.append(link)
  }
  usage.replaceChildren('Used in ')
  game('simon', 'Simon Says')
  if (greetings.includes(clip.name)) {
    game('vanilla', 'Vanilla meadow')
    game('city', 'Sprunki City')
  }
  const example = byId('example')
  const label = document.createElement('b')
  label.textContent = 'Try in Simon Says'
  const input = document.createElement('code')
  const selectPhrase = (word) => {
    input.textContent = word + ' then ' + (clip.name === 'wave' ? 'dance' : 'wave')
    for (const term of byId('description').querySelectorAll('button'))
      term.setAttribute('aria-pressed', String(term.textContent === word))
  }
  for (const term of byId('description').querySelectorAll('em')) {
    const button = document.createElement('button')
    button.className = term.className
    button.textContent = term.textContent
    button.onclick = () => selectPhrase(button.textContent)
    term.replaceWith(button)
  }
  selectPhrase(clip.aliases[0] || clip.name)
  example.replaceChildren(
    label,
    input,
    document.createTextNode('Choose a synonym above to change the example.'),
  )

  for (const b of byId('clips').children) b.setAttribute('aria-pressed', b.value === clip.name)
}
byId('actor').onchange = () => play(clip)
byId('pause').onclick = () => {
  playing = !playing
  byId('pause').textContent = playing ? 'Pause' : 'Play'
}
time.oninput = () => {
  playing = false
  byId('pause').textContent = 'Play'
}
for (const group of groups) byId('group').add(new Option(group, group))
function filter() {
  const term = byId('search').value.toLowerCase().trim()
  const group = byId('group').value
  const results = commands.filter(
    (c) =>
      (!group || c.group === group) &&
      [c.name, c.description, c.purpose, c.action, ...c.aliases, ...c.related]
        .join(' ')
        .toLowerCase()
        .includes(term),
  )
  byId('count').textContent = results.length + ' of ' + commands.length + ' actions'
  byId('clips').replaceChildren(
    ...results.map((c) => {
      const button = document.createElement('button')
      button.value = c.name
      button.textContent = c.name + ' · ' + c.duration + ' s'
      button.setAttribute('aria-pressed', c === clip)
      button.onclick = () => {
        play(c)
        history.replaceState(null, '', '#animations/' + encodeURIComponent(c.name))
      }
      return button
    }),
  )
}
byId('search').oninput = filter
byId('group').onchange = filter
export function show(path) {
  const next = commands.find((c) => encodeURIComponent(c.name) === path)
  if (next) {
    byId('search').value = ''
    byId('group').value = ''
  }
  filter()
  play(next || clip || commands[0])
}

let last = 0
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.06, (now - last) / 1000)
  last = now
  if (byId('animations').hidden || document.hidden) return
  if (playing) time.value = (Number(time.value) + dt) % clip.duration
  const elapsed = Number(time.value)
  performer.sample(clip.name, elapsed)
  byId('duration').value = elapsed.toFixed(1) + ' / ' + clip.duration + ' s'
  renderer.render(scene, camera)
}
requestAnimationFrame(frame)
