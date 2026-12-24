import * as T from 'three'
import { releaseMotion } from '../physics.mjs'
import { vec } from './common'

// Controller rays, pinch rays and the viewer pose all use room coordinates.
export function snackHand() {
  const hand = vec(), mouth = vec(), plate = vec(), source = vec(), direction = vec()
  let sample = releaseMotion()
  let reach = 0, armed = false
  return {
    hand, mouth,
    viewer(pose: T.Matrix4) {
      mouth.set(0, -0.12, -0.16).applyMatrix4(pose)
    },
    begin(ray: T.Ray, start: T.Vector3) {
      plate.copy(start)
      source.copy(ray.origin)
      direction.copy(ray.direction)
      reach = 0
      armed = false
      sample = releaseMotion()
    },
    moved(ray: T.Ray) {
      return direction.angleTo(ray.direction) > 0.055 || source.distanceTo(ray.origin) > 0.07
    },
    track(ray: T.Ray) {
      ray.at(0.092, hand)
      hand.y -= 0.038
      sample.sample(hand.x, hand.y, hand.z, performance.now() / 1000)
      // Pointing down or starting beside the face should never take a bite.
      const distance = ray.origin.distanceTo(mouth)
      if (distance > 0.15) armed = true
      return armed && distance < 0.105 && source.distanceTo(ray.origin) > 0.055
    },
    carry(model: T.Group, dt: number, start: number, size: number) {
      reach = Math.min(1, reach + dt / 0.24)
      const t = 1 - (1 - reach) ** 3
      model.position.lerpVectors(plate, hand, t)
      model.scale.setScalar(T.MathUtils.lerp(start, size, t))
    },
    velocity() { return sample.velocity(performance.now() / 1000) },
  }
}
