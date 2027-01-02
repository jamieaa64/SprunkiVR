import * as T from 'three'
import { bake, box, disk, group } from './common'
import { metres } from './rail-engines.mjs'

const brass = '#ffbd46', leather = '#863622', ink = '#15192e', green = '#007664'

// Match the actual silhouette and depth of the item on its hook or rack.
// Keep depth testing on so the outline never shows through the carriage.
export function blueprint(parent: T.Group, model: T.Group) {
  const shape = (model.children[0] as T.Mesh).geometry
  const ghost = group(parent)
  const fill = new T.Mesh(shape, new T.MeshBasicMaterial({
    color: '#39e3fc', transparent: true, opacity: .29, depthWrite: false,
  }))
  const lines = new T.LineSegments(new T.EdgesGeometry(shape, 33), new T.LineBasicMaterial({
    color: '#adffff', transparent: true, opacity: .92, depthWrite: false,
  }))
  fill.renderOrder = 5
  lines.renderOrder = 6
  ghost.add(fill, lines)
  ghost.visible = false
  return ghost
}

// The same peaked cap and hand-cranked ticket punch hang beside the
// driving compartment and travel with the crew member who takes them.
export function inspectorKit(parent: T.Group, worn = false) {
  const kit = group(parent)
  const hat = group(kit, 0, worn ? 0.76 : 0.27, 0)
  disk(hat, ink, 0, 0, 0, 0.16, 0.09)
  disk(hat, brass, 0, 0.012, 0, 0.165, 0.03)
  disk(hat, green, 0, 0.069, 0, 0.19, 0.075)
  disk(hat, ink, 0, -0.04, 0.109, 0.136, 0.02, 0.115)
  disk(hat, brass, 0, 0.045, 0.188, 0.044, 0.012).rotation.x = Math.PI / 2
  const press = group(kit, worn ? 0.085 : 0, worn ? 0.31 : -0.12, worn ? 0.16 : 0)
  if (worn) press.scale.setScalar(0.65)
  ticketPress(press, true)
  return bake(kit)
}

export function ticketPress(press: T.Group, straps = false) {
  for (const s of [-1, 1]) {
    if (straps) box(press, leather, s * 0.1, 0.18, 0, 0.025, 0.27, 0.024).rotation.z = s * 0.54
    box(press, brass, s * 0.149, 0, 0, 0.019, 0.202, 0.151)
  }
  box(press, ink, 0, 0, 0, 0.287, 0.23, 0.17)
  box(press, green, 0, 0, 0.09, 0.264, 0.192, 0.022)
  box(press, leather, 0, -0.12, 0, 0.32, 0.06, 0.19)
  box(press, '#fff2d2', 0, 0.155, 0.05, 0.115, 0.125, 0.01)
  for (const y of [0.15, 0.18]) box(press, ink, 0, y, 0.058, 0.085, 0.009, 0.01)
  box(press, ink, 0, 0.061, 0.105, 0.215, 0.046, 0.014)
  for (let x = -2; x <= 2; x++) {
    box(press, '#fff2d2', x * 0.039, 0.061, 0.115, 0.018, 0.025, 0.01)
    for (const y of [-0.052, -0.003])
      disk(press, y ? brass : ink, x * 0.044, y, 0.114, 0.016, 0.028).rotation.x = Math.PI / 2
  }
  box(press, brass, 0.18, 0.05, 0, 0.04, 0.11, 0.032)
  disk(press, leather, 0.198, 0.106, 0, 0.03, 0.06).rotation.z = Math.PI / 2
}

// Mark the ±2 m accuracy window next to the front door. The chevrons
// point at its centre and remain fixed relative to the arriving platform.
export function stopMarker(parent: T.Group) {
  const marker = group(parent)
  const half = 2 / metres
  box(marker, '#086e52', 1.51, 0.42, 0, 0.31, 0.028, half * 2)
  for (const s of [-1, 1]) {
    box(marker, '#69ffab', 1.51, 0.44, half * s, 0.36, 0.032, 0.1)
    for (const dx of [-1, 1])
      box(marker, '#ffffff', 1.51 + dx * 0.064, 0.44, 0.5 * s, 0.065, 0.02, 0.2).rotation.y = dx * s * 0.82
  }
  box(marker, '#69ffab', 1.51, 0.45, 0, 0.36, 0.024, 0.11)
  return bake(marker)
}
