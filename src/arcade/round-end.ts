import * as T from 'three'
import type { Parts, RoundResult } from './common'
import { cardWidth, cardHeight, choices, heading, paintCard, type Choice } from './round-card'
import './round-end.css'

export function roundEnd(scene: T.Scene, sound: Parts['sound'], choose: (id: Choice) => void) {
  const dialog = document.createElement('dialog')
  dialog.id = 'round-end'
  const canvas = document.createElement('canvas')
  canvas.width = cardWidth
  canvas.height = cardHeight
  canvas.setAttribute('aria-hidden', 'true')
  dialog.append(canvas)
  // Native controls retain tab order and keyboard activation over the artwork.
  for (const { id, text, x, y, w, h } of choices) {
    const button = document.createElement('button')
    button.id = id === 'again' ? 'tool-again' : 'round-games'
    button.textContent = text
    button.style.left = (x / cardWidth) * 100 + '%'
    button.style.top = (y / cardHeight) * 100 + '%'
    button.style.width = (w / cardWidth) * 100 + '%'
    button.style.height = (h / cardHeight) * 100 + '%'
    button.onclick = () => choose(id)
    dialog.append(button)
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    choose('games')
  }
  dialog.onkeydown = (e) => {
    if (e.repeat) e.preventDefault()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
    }),
  )
  panel.renderOrder = 925
  panel.visible = false
  // Fixed in the world like the game picker. The viewer can look away.
  panel.position.set(0, 2.13, -1.48)
  panel.rotation.x = -0.32
  panel.scale.set(1.8, (1.8 * cardHeight) / cardWidth, 1)
  scene.add(panel)
  panel.updateMatrixWorld()
  const plane = new T.Plane(new T.Vector3(0, 0, 1), 0)
  const inv = new T.Matrix4().copy(panel.matrixWorld).invert()
  const ray = new T.Ray(),
    point = new T.Vector3()
  function intersect(r: T.Ray) {
    return (
      panel.visible &&
      ray.copy(r).applyMatrix4(inv).intersectPlane(plane, point) &&
      Math.abs(point.x) <= 0.5 &&
      Math.abs(point.y) <= 0.5
    )
  }
  function hit(r: T.Ray) {
    if (!intersect(r)) return ''
    const u = (point.x + 0.5) * cardWidth,
      v = (0.5 - point.y) * cardHeight
    return choices.find(({ x, y, w, h }) => u >= x && u < x + w && v >= y && v < y + h)?.id ?? ''
  }
  function distance(r: T.Ray) {
    return intersect(r) ? r.origin.distanceTo(point.applyMatrix4(panel.matrixWorld)) : 3.35
  }
  const win = [392, 494, 587, 784],
    loss = [392, 330, 262]
  let shown: RoundResult | undefined
  let elapsed = 0,
    note = 0
  function hideDialog() {
    if (!dialog.open) return
    dialog.close()
    dialog.remove()
  }
  function clear() {
    shown = undefined
    panel.visible = false
    hideDialog()
  }
  function update(result: RoundResult | undefined, xr: boolean, dt: number) {
    if (!result) {
      if (shown) clear()
      return
    }
    if (!shown || shown.won !== result.won || shown.summary !== result.summary) {
      if (!shown) elapsed = note = 0
      shown = result
      paintCard(canvas, result)
      dialog.setAttribute('aria-label', heading(result.won) + ' ' + result.summary)
      map.needsUpdate = true
    }
    panel.visible = xr
    if (xr) hideDialog()
    else if (!dialog.open) {
      document.body.append(dialog)
      dialog.showModal()
    }
    elapsed += dt
    const tune = result.won ? win : loss
    if (note < tune.length && elapsed >= 0.16 + note * 0.17) {
      const hz = tune[note++]
      sound(hz, hz, note === tune.length ? 0.52 : 0.27)
    }
  }
  return {
    update,
    clear,
    hit,
    distance,
    press(r: T.Ray) {
      const choice = hit(r)
      if (choice) choose(choice)
    },
    get active() {
      return !!shown
    },
  }
}
