import * as T from 'three'
import { resources, preparePacks } from '../src/characters/resources'
import { createHero, createCompanion } from '../src/characters'
import { deluxeFigure } from '../src/characters/deluxe'
import { releaseGraphics } from '../src/release-graphics'

// The model inspector can switch directly between all installed packs.
await preparePacks(7)

const host = document.getElementById('model')
const scene = new T.Scene()
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 32)
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(2, devicePixelRatio))
host.append(renderer.domElement)
const light = new T.DirectionalLight('#fff6e9', 1.9)
light.position.set(-3, 6, 4)
scene.add(light, new T.HemisphereLight('#ffffff', '#ffe8f5', 1.85))
const center = new T.Vector3()
let yaw, pitch, initial, radius, rig, animate, time, dragging, paused, audition

const freeze = document.getElementById('freeze')
const compare = document.getElementById('compare-costume')
const position = document.getElementById('song-position')
const clock = document.getElementById('song-time')
let controls

function comparing() {
  return !compare.hidden && compare.getAttribute('aria-pressed') === 'true'
}
function playback(hold) {
  paused = hold
  freeze.textContent = paused ? (controls ? 'Play with sound' : 'Play') : 'Pause'
  freeze.classList.toggle('sound', !!controls && paused)
  document.getElementById('loop-sound').hidden = !controls || paused
  document.getElementById('portraits').classList.toggle('comparing', comparing() || !!controls?.draw)
}
function sample(t, level, resting = false) {
  time = controls ? t % controls.duration : t
  animate(time, level ?? controls?.level(time), resting)
  if (controls) {
    controls.draw?.(time, resting)
    position.value = time
    clock.textContent = time.toFixed(2) + ' / ' + controls.duration.toFixed(2) + ' s'
  }
  view()
}
function leaveStill() {
  if (!comparing()) return
  compare.setAttribute('aria-pressed', 'false')
  reset()
}
compare.onclick = () => {
  controls?.stop()
  compare.setAttribute('aria-pressed', String(!comparing()))
  playback(comparing())
  reset()
  sample(0, 0, comparing())
}
position.oninput = () => {
  controls.stop()
  leaveStill()
  playback(true)
  sample(Math.min(Number(position.value), controls.duration - 0.001))
}
freeze.onclick = () => {
  if (!paused) {
    controls?.stop()
    playback(true)
  } else if (controls) {
    controls.play(time)
  } else {
    leaveStill()
    playback(false)
  }
}

// A recording always releases the resting pose, even when selected from
// the still comparison. Sample both views from the same audio clock.
export function followTake(read) {
  audition = read
  if (read) {
    leaveStill()
    playback(false)
    const { time, level } = read()
    sample(time, level)
  }
}
function view() {
  if (!host.clientWidth || !rig) return
  const ratio = host.clientWidth / host.clientHeight
  const h = radius / Math.min(ratio, 1)
  Object.assign(camera, { left: -h * ratio, right: h * ratio, top: h, bottom: -h })
  camera.position.setFromSphericalCoords(5, Math.PI / 2 - pitch, yaw).add(center)
  camera.lookAt(center)
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
}
function reset() {
  yaw = comparing() ? 0 : initial
  pitch = comparing() ? 0.07 : 0.09
  view()
}
document.getElementById('reset-pose').onclick = reset
new ResizeObserver(() => {
  if (!host.clientWidth) return
  renderer.setSize(host.clientWidth, host.clientHeight, false)
  view()
}).observe(host)
host.onpointerdown = (e) => {
  host.setPointerCapture(e.pointerId)
  dragging = { id: e.pointerId, x: e.clientX, y: e.clientY }
}
host.onpointermove = (e) => {
  if (dragging?.id !== e.pointerId) return
  yaw -= (e.clientX - dragging.x) * 0.014
  pitch = T.MathUtils.clamp(pitch + (e.clientY - dragging.y) * 0.01, -1.3, 1.3)
  dragging.x = e.clientX
  dragging.y = e.clientY
  view()
}
host.onlostpointercapture = () => (dragging = undefined)
host.onkeydown = (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) return
  e.preventDefault()
  if (e.key === 'ArrowLeft') yaw += 0.24
  if (e.key === 'ArrowRight') yaw -= 0.24
  pitch = T.MathUtils.clamp(
    pitch + (e.key === 'ArrowUp' ? 0.15 : e.key === 'ArrowDown' ? -0.15 : 0),
    -1.3,
    1.3,
  )
  view()
}

export function model(pack, card, night, transport) {
  controls = transport
  document.getElementById('song-clock').hidden = !controls
  if (controls) position.max = controls.duration
  if (rig) releaseGraphics(scene, rig.root)
  if (!pack) {
    rig = card.id === 'little-rex' ? createCompanion() : createHero(card.name)
    animate = (t) => rig.animate(t, 0.3 * Math.sin(t * 6), false, false, night)
  } else {
    rig =
      pack === 'oc-deluxe'
        ? deluxeFigure(card, night)
        : resources(pack).performer(card.index, night)
    animate = pack === 'oc-deluxe'
      ? (t, level = 0.48 + 0.36 * Math.sin(t * 5), idle = false) =>
          rig.animate(idle ? -1 : t, level, true)
      : (t) => rig.animate(t, 0.38 + 0.24 * Math.sin(t * 5), true)
  }
  scene.add(rig.root)
  time = pack === 'oc-deluxe' ? 0 : 0.26
  animate(time, 0, true)
  const bounds = new T.Box3().setFromObject(rig.root, true)
  bounds.getCenter(center)
  const size = bounds.getSize(new T.Vector3())
  radius = 0.62 * Math.max(size.x, size.y, size.z)
  initial = pack === 'dino' ? 0.54 : pack === 'oc-deluxe' ? 0.28 : 0
  host.classList.toggle('night', night)
  playback(comparing())
  reset()
  sample(time, 0, true)
}
let last = 0
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.06, (now - last) / 1000)
  last = now
  if (!rig || paused || document.hidden || !host.clientWidth) return
  if (audition) {
    const { time, level } = audition()
    sample(time, level)
  } else sample(time + dt)
}
requestAnimationFrame(frame)
