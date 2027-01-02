import * as T from 'three'
import { districtFinish } from './rail-surfaces'
import { bakeStreet, streetMaterial } from './rail-facades'
import { terrainNoise, waterDetail, waterMaterial, waveGrid } from './rail-daylight.mjs'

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
  return bakeStreet(copy)
}

type Water = { x: number; y: number; z: number; width: number; banks?: 1 | 2 }

// Keep the wide ground and water out of the bounding sphere for buildings
// and trees. One instanced draw each covers land and water along the line.
export function terrain(detail: T.Group, ground: T.Group, water?: Water) {
  const slabs = ground.children.map(child => {
    const mesh = child as T.Mesh<T.BoxGeometry, T.MeshStandardMaterial>
    return { position: mesh.position, size: mesh.scale, colour: mesh.material.color }
  })
  const far = distant(detail)
  return { detail: bakeStreet(detail), far, slabs, water }
}

type Tile = ReturnType<typeof terrain>
export function groundBatch(parent: T.Group, capacity: number, span: number) {
  const clock = { value: 0 }
  const travel = { value: 0 }
  const noise = terrainNoise()
  const buildings = streetMaterial(clock, travel, span, noise)
  const waves = new T.InstancedMesh(waveGrid(1, 20, 44, 6), waterMaterial(noise, clock, span), capacity)
  const banks = new T.InstancedBufferAttribute(new Float32Array(capacity), 1)
  waves.geometry.setAttribute('shoreSides', banks)
  waves.frustumCulled = false
  waves.name = 'Moving water'
  parent.add(waves)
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
    begin(distance: number, station: number, next: number, low: boolean, time: number, split = false) {
      clock.value = time
      travel.value = distance
      waves.material.uniforms.low.value = low
      waves.position.z = mesh.position.z = distance
      dirty = station !== from || next !== to || split !== branch || low !== reduced
      reduced = low
      from = station
      to = next
      branch = split
      if (dirty) {
        waves.count = mesh.count = 0
        waterDetail(waves.geometry, low)
      }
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
        near.material = far.material = buildings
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
      if (tile.water) {
        const w = tile.water
        matrix.makeScale(w.width, 1, 1).setPosition(x + w.x, w.y, z + w.z - start)
        banks.setX(waves.count, w.banks ?? 0)
        waves.setMatrixAt(waves.count++, matrix)
      }
      for (const { position, size, colour } of tile.slabs) {
        matrix.makeScale(size.x, size.y, size.z).setPosition(x + position.x, position.y, z + position.z - start)
        mesh.setMatrixAt(mesh.count, matrix)
        mesh.setColorAt(mesh.count++, colour)
      }
    },
    end() {
      if (!dirty) return
      waves.visible = waves.count > 0
      banks.needsUpdate = true
      waves.instanceMatrix.needsUpdate = true
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    },
  }
}
