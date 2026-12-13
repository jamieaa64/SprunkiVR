import * as T from 'three'
import { Piece } from './cel'

// Static details share the lighting and draw call of the joint that carries them.
export const porcelain = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.63 })
export const stone = new T.MeshLambertMaterial({ vertexColors: true })
export const glow = new T.MeshBasicMaterial({ vertexColors: true, fog: false })
export class Sculpt extends Piece {
  solid(tint: string, geo: T.BufferGeometry) {
    // RoundedBoxGeometry is unindexed. The rest of the batch uses indices.
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
    return this.add(tint, geo)
  }
  orb(tint: string, x: number, y: number, z: number, w: number, h = w, d = w, angle = 0) {
    // Keep the full silhouette for faces, fewer rings on small details.
    const radius = Math.max(w, h, d)
    const sides = radius < 32 ? 12 : radius < 95 ? 18 : 24
    return this.add(
      tint,
      new T.SphereGeometry(1, sides, (2 * sides) / 3).scale(w, h, d).rotateZ(angle).translate(x, y, z),
    )
  }
  box(tint: string, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    return this.add(tint, new T.BoxGeometry(w, h, d).rotateZ(angle).translate(x, y, z))
  }
  // A tapered, solid strut between any two points, including along the depth axis.
  branch(
    tint: string,
    from: [number, number, number],
    to: [number, number, number],
    r: number,
    tip = r,
    sides = 9,
  ) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to)
    const axis = b.clone().sub(a)
    const middle = a.lerp(b, 0.5)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize())
    return this.add(
      tint,
      new T.CylinderGeometry(tip, r, axis.length(), sides)
        .applyQuaternion(q)
        .translate(middle.x, middle.y, middle.z),
    )
  }
}
