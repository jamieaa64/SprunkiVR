import * as T from 'three'
import { resources } from '../src/characters/resources'
import { createHero, createCompanion } from '../src/characters'
import { deluxeFigure } from '../src/characters/deluxe'
import { releaseGraphics } from '../src/release-graphics'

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

// The selected take starts on its own phrase. Comparing a costume or
// pausing the model still holds the picture while the audio plays.
export function followTake(sample) {
  audition = sample
}
const freeze = document.getElementById('freeze')
const compare = document.getElementById('compare-costume')
function comparing() {
  return !compare.hidden && compare.getAttribute('aria-pressed') === 'true'
}
compare.onclick = () => {
  compare.setAttribute('aria-pressed', String(!comparing()))
  reset()
  playback()
}
function playback() {
  paused = comparing()
  document.getElementById('portraits').classList.toggle('comparing', paused)
  freeze.textContent = paused ? 'Play' : 'Pause'
  if (paused) {
    time = 0
    animate(time, 0, true)
    view()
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
freeze.onclick = () => {
  paused = !paused
  freeze.textContent = paused ? 'Play' : 'Pause'
}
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

export function model(pack, card, night) {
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
  playback()
  reset()
}
let last = 0
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.06, (now - last) / 1000)
  last = now
  if (!rig || paused || document.hidden || !host.clientWidth) return
  if (audition) {
    const sample = audition()
    time = sample.time
    animate(time, sample.level)
  } else {
    time += dt
    animate(time)
  }
  view()
}
requestAnimationFrame(frame)
