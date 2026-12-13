import * as T from 'three'
import { shadow, shape } from './meadow'

export const colors = ['#ff821b', '#85849b', '#ffdc18']
const ink = '#222036'

export function performer(scene: T.Scene, index: number, local: boolean) {
  const color = colors[index]
  const root = new T.Group()
  scene.add(root)
  const body = new T.Group()
  root.add(body)
  const head = new T.Group()
  head.position.y = 0.407
  body.add(head)
  const base = new T.LatheGeometry(
    [
      new T.Vector2(0, 0),
      new T.Vector2(0.134, 0),
      new T.Vector2(0.149, 0.013),
      new T.Vector2(0.148, 0.035),
      new T.Vector2(0.097, 0.262),
      new T.Vector2(0.083, 0.32),
      new T.Vector2(0, 0.32),
    ],
    36,
  )
  shape(body, color, 0, 0, 0, 1, 1, 1, base)
  shape(head, color, 0, 0, 0, 0.204, 0.196, 0.192)
  const eyes = new T.Group()
  head.add(eyes)
  const mouth = shape(head, ink, 0, -0.073, 0.179, 0.026, 0.01, 0.011)
  mouth.rotation.x = 0.32
  const features = new T.Group()
  head.add(features)
  for (const side of [-1, 1]) {
    const eye = new T.Group()
    eye.position.set(side * 0.083, 0.007, 0.166)
    eye.rotation.y = side * 0.41
    eyes.add(eye)
    shape(eye, ink, 0, 0, 0, 0.075, 0.077, 0.032)
    shape(eye, '#fffdf7', 0, 0, 0.005, 0.068, 0.07, 0.031)
    shape(eye, ink, -side * 0.007, 0, 0.032, 0.034, 0.043, 0.012)
    shape(eye, '#ffffff', -side * 0.007 - 0.009, 0.016, 0.044, 0.009, 0.01, 0.004)
    if (index === 1 || index === 0) {
      const lid = new T.SphereGeometry(1, 28, 12, 0, 2 * Math.PI, 0, index === 1 ? 1.45 : 1.2)
      shape(eye, index === 1 ? '#626078' : '#f36c11', 0, 0, 0.008, 0.075, 0.077, 0.042, lid)
    }
    if (index === 0) {
      shape(features, ink, side * 0.194, 0, 0, 0.048, 0.103, 0.092)
      shape(features, '#53506a', side * 0.218, 0.004, 0, 0.039, 0.083, 0.076)
      shape(features, '#ffa334', side * 0.245, 0.004, 0, 0.017, 0.051, 0.053)
    }
    if (index === 1) {
      const ear = new T.ConeGeometry(0.084, 0.174, 24)
      shape(features, '#76758d', side * 0.147, 0.143, 0, 1, 1, 1, ear).rotation.z = -side * 0.67
      shape(features, '#534e66', side * 0.153, 0.15, 0.041, 0.57, 0.63, 0.58, ear).rotation.z =
        -side * 0.67
      shape(head, '#585469', side * 0.165, -0.075, 0.056, 0.041, 0.02, 0.037).rotation.z = side * 0.5
    }
    if (local && index !== 1) {
      const spread = index === 0 ? 0.66 : 0.09
      const x = index === 0 ? 0.162 : 0.141
      const y = index === 0 ? 0.205 : 0.227
      shape(features, color, side * x, y, 0, 0.012, 0.089, 0.012).rotation.z = -side * spread
      shape(
        features,
        color,
        side * (x + 0.085 * Math.sin(spread)),
        y + 0.085 * Math.cos(spread),
        0,
        0.049,
      )
      if (index === 2) {
        shape(
          features,
          color,
          side * 0.195,
          -0.013,
          0,
          1,
          1,
          1,
          new T.ConeGeometry(0.067, 0.137, 24),
        ).rotation.z = (-side * Math.PI) / 2
      }
    }
    if (!local && index === 2) {
      shape(features, '#ffb230', side * 0.191, 0, 0.003, 0.049, 0.086, 0.069)
      shape(features, '#ff9e4a', side * 0.108, -0.065, 0.152, 0.026, 0.014, 0.009)
    }
  }
  if (index === 0)
    shape(head, ink, 0, 0.003, 0, 1, 1, 1, new T.TorusGeometry(0.204, 0.022, 10, 36, Math.PI))
  if (!local && index === 2) {
    for (let i = -1; i <= 1; i++)
      shape(features, '#77ba42', i * 0.04, 0.207, 0, 0.036, 0.085, 0.036).rotation.z = -i * 0.79
  }
  const bench = new T.Group()
  scene.add(bench)
  shape(bench, '#438d5a', 0, -0.16, 0, 0.276, 0.28, 0.276, new T.CylinderGeometry(1, 1, 1, 48))
  shape(bench, '#fff7d7', 0, -0.016, 0, 0.304, 0.048, 0.304, new T.CylinderGeometry(1, 1, 1, 48))
  const pad = shape(bench, color, 0, 0.004, 0, 0.28, 0.024, 0.28)
  const notes = new T.Group()
  root.add(notes)
  for (const side of [-1, 1]) {
    const note = new T.Group()
    notes.add(note)
    note.position.set(side * 0.217, 0.67, 0)
    note.rotation.z = -side * 0.3
    shape(note, ink, 0, 0, 0, 0.028, 0.02, 0.016)
    shape(note, ink, 0.019, 0.041, 0, 0.008, 0.05, 0.008)
    shape(note, ink, 0.036, 0.079, 0, 0.025, 0.011, 0.009).rotation.z = -0.42
  }
  const contact = shadow(bench, 0, 0.031, 0, 0.49, 0.41)
  shadow(bench, 0, -0.071, 0, 0.9, 0.76)
  const label = document.createElement('button')
  label.className = 'name'
  const name = (local ? ['Oren', 'Gray', 'Simon'] : ['Boom', 'Dusk', 'Pip'])[index]
  label.textContent = name
  label.style.setProperty('--color', color)
  label.title = name + ' · ' + ['Kick', 'Bass', 'Melody'][index]
  document.querySelector('#names')!.append(label)

  function animate(time: number, beat: number, active: boolean, focus: boolean) {
    const phase = beat * Math.PI
    const pulse = active ? Math.pow(Math.max(0, Math.cos(phase * (index === 2 ? 2 : 1))), 4) : 0
    body.scale.y = 1 + 0.012 * Math.sin(time * 3 + index) + pulse * 0.065
    body.rotation.z = active ? Math.sin(phase / 2 + index) * 0.074 : 0
    head.position.y = 0.407 + (focus ? 0.024 : 0) + pulse * 0.02
    head.rotation.y = Math.sin(active ? phase / 2 : time + index * 3) * (active ? 0.17 : 0.08)
    notes.visible = active
    notes.position.y = 0.08 + 0.032 * Math.sin(phase / 2 + index)
    notes.rotation.y = Math.sin(phase / 4) * 0.32
    features.rotation.z = pulse * 0.055
    eyes.scale.y = (time + index * 1.2) % 4 < 0.12 ? 0.06 : 1
    mouth.scale.y = 0.009 + pulse * 0.024
    contact.visible = pad.visible = !active
    head.rotation.x = active ? -0.21 : -0.345
  }
  return { root, bench, label, animate, name }
}
