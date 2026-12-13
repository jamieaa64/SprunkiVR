import * as T from 'three'
import { shadowInstances } from './meadow'
import { home } from './mix.mjs'

// Each tile keeps its own interactive pivot. Identical bases, pads and contact
// shadows share four submissions per eye. Refresh only after layout or input.
export function tray(scene: T.Scene, players: { bench: T.Group; tileColor: string }[]) {
  const cylinder = new T.CylinderGeometry(1, 1, 1, 28)
  const count = players.length
  function solid(geo: T.BufferGeometry) {
    return new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: 0.66 }), count)
  }
  const bases = solid(cylinder),
    rims = solid(cylinder),
    pads = solid(new T.SphereGeometry(1, 16, 10))
  const shades = shadowInstances(count * 2)
  const batches = [bases, rims, pads, shades]
  scene.add(...batches)
  const local = new T.Object3D()
  const matrix = new T.Matrix4()
  const tint = new T.Color()
  function place(
    batch: T.InstancedMesh,
    bench: T.Group,
    y: number,
    w: number,
    h: number,
    d: number,
    flat = false,
  ) {
    local.position.y = y
    local.rotation.x = flat ? -Math.PI / 2 : 0
    local.scale.set(w, h, d)
    local.updateMatrix()
    batch.setMatrixAt(batch.count++, matrix.multiplyMatrices(bench.matrix, local.matrix))
  }
  return (positions: number[], night: boolean, held: number) => {
    for (const batch of batches) batch.count = 0
    bases.material.color.set(night ? '#2f1b35' : '#438d5a')
    rims.material.color.set(night ? '#903b54' : '#fff7d7')
    rims.material.emissive.set(night ? '#240c18' : '#000000')
    players.forEach(({ bench, tileColor }, i) => {
      if (!bench.visible) return
      bench.updateMatrix()
      place(bases, bench, -0.16, 0.276, 0.28, 0.276)
      place(rims, bench, -0.016, 0.304, 0.048, 0.304)
      if (positions[i] === home) {
        pads.setColorAt(pads.count, tint.set(tileColor))
        place(pads, bench, 0.004, 0.28, 0.024, 0.28)
      }
      place(shades, bench, -0.071, 0.9, 0.76, 1, true)
      if (i !== held) place(shades, bench, 0.031, 0.49, 0.41, 1, true)
    })
    if (pads.instanceColor) pads.instanceColor.needsUpdate = true
    for (const batch of batches) {
      batch.instanceMatrix.needsUpdate = true
      batch.computeBoundingSphere()
    }
  }
}
