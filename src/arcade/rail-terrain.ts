import * as T from 'three'
import { districtFinish } from './rail-surfaces'
import { bake } from './common'

const distantBall = new T.IcosahedronGeometry(1, 0)
const distantDisk = new T.CylinderGeometry(1, 1, 1, 6)

function distantShape(shape: T.BufferGeometry) {
  if (shape instanceof T.IcosahedronGeometry) return distantBall
  // ConeGeometry also extends CylinderGeometry. Trees and peaks must
  // retain their tips when crossing the detail boundary.
  if (shape instanceof T.CylinderGeometry && !(shape instanceof T.ConeGeometry) && shape.parameters.radialSegments > 6) return distantDisk
  return shape
}

// Preserve building silhouettes, windows and colours. Reduce curved surfaces
// on distant trees, wheels and rooftops before baking each shared template.
function distant(detail: T.Group) {
  let reduced = false
  detail.traverse(child => {
    if (child instanceof T.Mesh && distantShape(child.geometry) !== child.geometry) reduced = true
  })
  if (!reduced) return
  const copy = detail.clone()
  copy.traverse(child => {
    if (child instanceof T.Mesh) child.geometry = distantShape(child.geometry)
  })
  return bake(copy)
}

// Keep the wide ground and water out of the bounding sphere for buildings,
// trees and other details. A single draw covers every slab along the line.
export function terrain(detail: T.Group, ground: T.Group) {
  const slabs = ground.children.map(child => {
    const mesh = child as T.Mesh<T.BoxGeometry, T.MeshStandardMaterial>
    return { position: mesh.position, size: mesh.scale, colour: mesh.material.color }
  })
  const far = distant(detail)
  return { detail: bake(detail), far, slabs }
}

type Tile = ReturnType<typeof terrain>
export function groundBatch(parent: T.Group, capacity: number) {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), districtFinish(), capacity)
  mesh.frustumCulled = false
  // Keep one copy of each used template for graphics disposal. Each
  // section only needs the current district attached to the moving line.
  const templates = new T.Group()
  templates.visible = false
  parent.add(mesh, templates)
  const matrix = new T.Matrix4()
  let from = -1, to = -1, branch = false, reduced = false, dirty = false
  return {
    // Positions are relative to the origin of the leg. Only a different
    // station pair, detail setting or branch needs new instance data, never the camera.
    begin(distance: number, station: number, next: number, low: boolean, split = false) {
      mesh.position.z = distance
      dirty = station !== from || next !== to || split !== branch || low !== reduced
      reduced = low
      from = station
      to = next
      branch = split
      if (dirty) mesh.count = 0
      return dirty
    },
    put(tile: Tile, section: T.Group, start: number) {
      if (!tile.detail.parent) templates.add(tile.detail)
      if (tile.far && !tile.far.parent) templates.add(tile.far)
      // Swap shared geometry references when the track rebases. The two
      // render nodes and their camera distance thresholds stay in place.
      let lod = section.children[0] as T.LOD
      const near = tile.detail.children[0] as T.Mesh
      const far = (tile.far ?? tile.detail).children[0] as T.Mesh
      if (!lod) {
        lod = new T.LOD().addLevel(near.clone(), 0).addLevel(far.clone(), 89, 0.1)
        section.add(lod)
      } else {
        const [full, simple] = lod.children as T.Mesh[]
        full.geometry = near.geometry
        simple.geometry = far.geometry
      }
      // Switch to the existing simplified skyline closer to the train on Low.
      lod.levels[1].distance = reduced ? 52 : 89
      const { x, z } = section.position
      for (const { position, size, colour } of tile.slabs) {
        matrix.makeScale(size.x, size.y, size.z).setPosition(x + position.x, position.y, z + position.z - start)
        mesh.setMatrixAt(mesh.count, matrix)
        mesh.setColorAt(mesh.count++, colour)
      }
    },
    end() {
      if (!dirty) return
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    },
  }
}
