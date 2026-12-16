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
  byId('description').textContent = clip.group + ' · ' + clip.action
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
      [c.name, c.description, ...c.aliases].join(' ').toLowerCase().includes(term),
  )
  byId('count').textContent = results.length + ' of ' + commands.length + ' actions'
  byId('clips').replaceChildren(
    ...results.map((c) => {
      const button = document.createElement('button')
      button.value = c.name
      button.textContent = c.name + ' · ' + c.duration + ' s'
      button.setAttribute('aria-pressed', c === clip)
      button.onclick = () => play(c)
      return button
    }),
  )
}
byId('search').oninput = filter
byId('group').onchange = filter
filter()
play(commands[0])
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
