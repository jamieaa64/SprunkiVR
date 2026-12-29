import * as T from 'three'
import { bake, box, group } from './common'

// Keep the actor and its interaction target in place. Three selects detail
// from the active camera, with a buffer so small head movements don't flicker.
function levels(parent: T.Group, near: T.Group, far: T.Group, distance: number) {
  far.visible = false
  parent.add(new T.LOD().addLevel(near, 0).addLevel(far, distance, 0.12))
}

// Cluster vertices on a small grid in the original figure's coordinates.
// Preserve the pack's silhouette, vertex colours and face materials. Work
// on a copy so a distant rider never changes another instance of the pack.
// Full-size figures survive game changes. Scope their lower-detail copies
// to this visit's pack, so the picker never pins a second set of meshes.
type Copies = WeakMap<T.BufferGeometry, T.BufferGeometry>
const visits = new WeakMap<object, Copies>()
function reduce(source: T.BufferGeometry, simplified: Copies) {
  if (!source.index || source.index.count < 1200) return source
  const cached = simplified.get(source)
  if (cached) return cached
  const result = source.clone()
  result.computeBoundingBox()
  const size = result.boundingBox!.getSize(new T.Vector3())
  // Sixteen cells per axis leave four bits for each grid coordinate.
  const step = Math.max(size.x, size.y, size.z) / 15
  if (!step) return source
  const position = result.getAttribute('position')
  const cells = new Int32Array(position.count)
  const origin = result.boundingBox!.min
  for (let i = 0; i < position.count; i++) {
    const x = Math.round((position.getX(i) - origin.x) / step)
    const y = Math.round((position.getY(i) - origin.y) / step)
    const z = Math.round((position.getZ(i) - origin.z) / step)
    cells[i] = x + 16 * y + 256 * z
    position.setXYZ(i, origin.x + x * step, origin.y + y * step, origin.z + z * step)
  }
  const index = source.index.array
  const triangles = []
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (cells[a] !== cells[b] && cells[b] !== cells[c] && cells[a] !== cells[c]) triangles.push(a, b, c)
  }
  result.setIndex(triangles)
  result.computeBoundingBox()
  result.computeBoundingSphere()
  simplified.set(source, result)
  return result
}

export function passengerDetail(parent: T.Group, body: T.Group, pack: object) {
  let copies = visits.get(pack)
  if (!copies) visits.set(pack, copies = new WeakMap())
  const far = body.clone()
  far.traverse(node => {
    if (node instanceof T.Mesh) node.geometry = reduce(node.geometry, copies!)
  })
  levels(parent, body, far, 22)
}

// Distant scheduled coaches retain their livery, window band and running
// lights. No door hardware, interior, signs or wheel assemblies at this scale.
export function coachDetail(root: T.Group, near: T.Group, lead: boolean) {
  const far = new T.Group()
  const paint = box(far, '#ffffff', 0, 0.77, 0, 1.99, 0.89, 7.94)
  paint.material = paint.material.clone()
  const shell = group(far)
  box(shell, '#23354b', 0, 0.23, 0, 1.62, 0.38, 7.69)
  box(shell, '#254659', 0, 1.61, 0, 1.97, 0.8, 7.88)
  box(shell, '#e6eced', 0, 2.11, 0, 1.91, 0.24, 7.88)
  for (const side of [-1, 1]) {
    box(shell, lead ? '#fffac6' : '#ff475e', side * 0.68, 0.77, lead ? -3.99 : 3.99, 0.33, 0.16, 0.08)
    for (let z = -3; z <= 3; z += 1.5)
      box(shell, '#c9dce0', side * 0.99, 1.6, z, 0.04, 0.83, 0.11)
  }
  bake(shell)
  levels(root, near, far, 68)
  return paint.material.color
}
