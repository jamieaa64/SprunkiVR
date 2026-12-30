import { MathUtils, type Vector3 } from 'three'
import { vec } from './common'

// A relay packet may advance several physics ticks in one display frame.
// Retain their paths, including the top of a jump, instead of chasing the
// last point in each packet. The companion also samples a displayed path.
export function motionTrail() {
  const point = () => ({ time: 0, pos: vec(), stride: 0, yaw: 0, size: 1.32 })
  const samples = Array.from({ length: 48 }, point)
  const shown = point()
  let head = 0, count = 0
  const at = (i: number) => samples[(head + i) % samples.length]
  return {
    clear() {
      count = 0
    },
    push(time: number, pos: Vector3, stride = 0, yaw = 0, size = 1.32) {
      if (count) {
        const last = at(count - 1)
        if (time < last.time || pos.distanceToSquared(last.pos) > 4) count = 0
        else if (last.time === time) count--
      }
      if (count === samples.length) {
        head = (head + 1) % samples.length
        count--
      }
      const next = at(count++)
      next.time = time
      next.pos.copy(pos)
      next.stride = stride
      next.yaw = yaw
      next.size = size
      return count === 1
    },
    read(time: number) {
      if (!count) return
      while (count > 1 && at(1).time <= time) {
        head = (head + 1) % samples.length
        count--
      }
      const a = at(0)
      if (count === 1 || time <= a.time) return a
      const b = at(1)
      const t = (time - a.time) / (b.time - a.time)
      shown.time = time
      shown.pos.lerpVectors(a.pos, b.pos, t)
      shown.stride = MathUtils.lerp(a.stride, b.stride, t)
      shown.yaw = MathUtils.lerp(a.yaw, b.yaw, t)
      shown.size = MathUtils.lerp(a.size, b.size, t)
      return shown
    },
  }
}
