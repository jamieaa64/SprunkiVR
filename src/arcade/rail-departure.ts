import * as T from 'three'
import { bake, box, cone, disk, group } from './common'

// The welcome arch stays at Central as the train moves away. One batched
// backdrop and one instanced burst, with no camera movement or modal overlay.
const colours = ['#ffbe24', '#fe5583', '#18dcbb', '#9156fe', '#27bafa']
export function sendOff(parent: T.Group) {
  const root = group(parent)
  const arch = group(root)
  for (const side of [-1, 1]) {
    const x = side * 1.62
    box(arch, '#203554', x, 1.82, 0, 0.13, 3.86, 0.13)
    for (let i = 0; i < 6; i++) box(arch, '#ffbf36', x, 0.31 + i * 0.59, 0, 0.144, 0.26, 0.144)
    disk(arch, '#ffbb30', x, 3.9, 0, 0.15, 0.26)
  }
  box(arch, '#183859', 0, 3.74, 0, 3.56, 0.14, 0.14)
  for (let i = -4; i <= 4; i++) {
    const flag = cone(arch, colours[(i + 4) % colours.length], i * 0.35, 3.49, 0, 0.19, 0.42, 0.025)
    flag.rotation.z = Math.PI
  }
  bake(arch)
  const paper = new T.InstancedMesh(new T.PlaneGeometry(0.095, 0.19),
    new T.MeshBasicMaterial({ side: T.DoubleSide }), 144)
  paper.frustumCulled = false
  paper.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const piece = new T.Object3D()
  for (let i = 0; i < paper.count; i++) paper.setColorAt(i, new T.Color(colours[i % colours.length]))
  root.add(paper)
  let elapsed = 0
  return (active: boolean, distance: number, moving: boolean, dt: number, reduced: boolean) => {
    root.visible = active && distance < 68
    if (!root.visible) {
      elapsed = 0
      return
    }
    root.position.z = distance - 13.6
    if (moving) elapsed += dt
    else elapsed = 0
    paper.visible = moving && !reduced && elapsed < 3.4
    if (!paper.visible) return
    for (let i = 0; i < paper.count; i++) {
      const t = elapsed - (i % 3) * 0.64 - (i % 7) * 0.025
      const side = i % 2 ? 1 : -1
      const y = 0.56 + (5.3 + 2.1 * Math.sin(17 * i)) * t - 3.9 * t * t
      const x = side * (1.62 - (0.43 + (i % 13) * 0.16) * t + 0.13 * Math.sin(t * 7 + i))
      piece.position.set(x, y, (i % 11 - 5) * t * 0.52)
      piece.rotation.set(i + t * 8, i * 3 + t * 4, i + t * 6)
      piece.scale.setScalar(t <= 0 || y <= 0 ? 0 : Math.min(1, y * 2))
      piece.updateMatrix()
      paper.setMatrixAt(i, piece.matrix)
    }
    paper.instanceMatrix.needsUpdate = true
  }
}
