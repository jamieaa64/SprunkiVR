import * as T from 'three'

// A character, a sprite and the picker may share materials or geometry.
// Detach the outgoing roots first, then keep anything the live scene still owns.
export function releaseGraphics(scene: T.Scene, ...roots: T.Object3D[]) {
  if (!roots.length) return
  const unused = new Set<{ dispose(): void }>()
  function visit(root: T.Object3D, record: (resource: { dispose(): void }) => void) {
    const materials = new Set<T.Material>()
    root.traverse((object) => {
      const mesh = object as T.Mesh
      if (mesh.geometry) record(mesh.geometry)
      if (object instanceof T.InstancedMesh) record(object)
      if (!mesh.material) return
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (materials.has(material)) continue
        materials.add(material)
        record(material)
        for (const value of Object.values(material)) if (value instanceof T.Texture) record(value)
      }
    })
  }
  for (const root of roots) {
    root.removeFromParent()
    visit(root, (resource) => unused.add(resource))
  }
  visit(scene, (resource) => unused.delete(resource))
  for (const resource of unused) resource.dispose()
}
