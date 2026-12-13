import * as T from 'three'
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
