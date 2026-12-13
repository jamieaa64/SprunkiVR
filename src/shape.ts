import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const sphere = new T.SphereGeometry(1, 20, 14)
const detail = new T.SphereGeometry(1, 12, 8)
const materials = new Map<string, T.MeshStandardMaterial>()

export function shape(
  parent: T.Object3D,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  geometry: T.BufferGeometry = Math.max(w, h, d) <= 0.05 ? detail : sphere,
) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.66 }))
  const mesh = new T.Mesh(geometry, materials.get(color)!)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  parent.add(mesh)
  return mesh
}

// Combine solid shapes that share a pivot. Animated groups, such as
// individual ears, stay attached to that pivot as separate joints.
const solidPaint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 })
export function mergedShapes(meshes: T.Mesh[], transform: 'local' | 'world') {
  const parts = meshes.map((mesh) => {
    const geo = mesh.geometry.clone()
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
    if (transform === 'local') mesh.updateMatrix()
    geo.applyMatrix4(transform === 'local' ? mesh.matrix : mesh.matrixWorld)
    geo.deleteAttribute('uv')
    if (!geo.attributes.color) {
      const rgb = new Float32Array(geo.attributes.position.count * 3)
      const paint = mesh.material as T.MeshStandardMaterial
      for (let i = 0; i < rgb.length; i += 3) paint.color.toArray(rgb, i)
      geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    }
    return geo
  })
  return new T.Mesh(mergeGeometries(parts), solidPaint)
}
export function groupShapes(pivot: T.Group) {
  const meshes = pivot.children.filter((child): child is T.Mesh => child instanceof T.Mesh)
  if (meshes.length < 2) return
  const solid = mergedShapes(meshes, 'local')
  pivot.remove(...meshes)
  pivot.add(solid)
}
