import * as T from 'three'
import { shape } from '../shape'

// Shared framing for the live Vanilla thumbnail and the pre-rendered OC cover.
export function renderCover(renderer: T.WebGLRenderer, bodies: T.Group[], background: string) {
  const scene = new T.Scene()
  scene.background = new T.Color(background)
  const camera = new T.OrthographicCamera(-1.19, 1.19, 0.93, -0.022, 0.01, 8)
  camera.position.z = 2
  const sun = new T.DirectionalLight('#fff4dc', 2.15)
  sun.position.set(-3, 6, 4)
  scene.add(sun, new T.HemisphereLight('#fffaff', '#ffedd7', 2.15))
  for (const s of [-1, 1]) {
    for (let j = -1; j <= 1; j++)
      shape(scene, 'white', s * 0.81 + j * 0.19, 0.778, -0.71, 0.186, j ? 0.077 : 0.118, 0.08)
    shape(scene, '#77d259', s * 0.79, -0.16, -0.89, 0.91, 0.69, 0.56)
    shape(scene, '#4fc255', s * 1.2, 0.31, -0.58, 0.26, 0.37, 0.31)
  }
  shape(scene, '#b5ed63', 0, -0.41, -0.65, 1.96, 0.67, 0.43)
  bodies.forEach((body, j) => {
    const offset = j - (bodies.length - 1) / 2
    body.position.set(
      offset * 0.436,
      -0.027 - 0.03 * Math.abs(offset),
      -Math.abs(offset) * 0.19 + 0.26,
    )
    body.rotation.set(0, -0.135 * offset, offset * -0.085)
    body.scale.setScalar(1.16 - 0.061 * Math.abs(offset))
    scene.add(body)
  })
  renderer.render(scene, camera)
}
