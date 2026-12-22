import * as T from 'three'
import { bake, ball, box, disk, group, vec, type Parts } from './common'

// Reserve one performer from the equipped cast for the driving shift.
export function reliefDriver(train: T.Group, pack: Parts['pack'], index: number) {
  const driver = group(train)
  const body = pack.figure(index)
  const bounds = new T.Box3().setFromObject(body)
  const size = bounds.getSize(vec())
  const scale = Math.min(1.19 / size.y, 0.88 / size.x, 0.76 / size.z)
  body.scale.multiplyScalar(scale)
  body.position.y -= scale * bounds.min.y
  driver.add(body)
  driver.name = 'Driver · ' + pack.cards[index].name
  const cap = group(driver, 0, size.y * scale - 0.075, 0)
  const navy = '#14243f', gold = '#ffbe37'
  disk(cap, navy, 0, 0, 0, 0.298, 0.13)
  disk(cap, gold, 0, -0.016, 0, 0.301, 0.031)
  disk(cap, '#274d87', 0, 0.084, 0, 0.354, 0.083)
  disk(cap, '#101e30', 0, -0.057, 0.22, 0.29, 0.037, 0.212)
  disk(cap, gold, 0, 0.051, 0.335, 0.072, 0.04).rotation.x = Math.PI / 2
  box(cap, gold, 0, 0.053, 0.335, 0.32, 0.028, 0.03)
  bake(cap)
  const hands = [-1, 1].map(side => ball(driver, '#f7eada', side * 0.38, 0.5, 0.42, 0.086))
  const puff = group(train, 0, 1, -1.16)
  const clouds = Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6
    const cloud = ball(puff, i % 2 ? '#fff5dc' : '#ddfaff', Math.cos(a), Math.sin(a), Math.sin(a * 3) * 0.42, 1)
    return cloud
  })
  let age = 0, active = false
  return (auto: boolean, dt: number, time: number, hidden: boolean) => {
    if (auto !== active) {
      age = 0
      active = auto
    }
    age += dt
    const walk = T.MathUtils.smoothstep(age, 0.47, 2.18)
    const stride = Math.sin(walk * Math.PI * 8)
    driver.visible = auto && !hidden
    driver.scale.setScalar(T.MathUtils.smoothstep(age, 0, 0.32))
    driver.position.set(stride * 0.036, 0.42 + Math.abs(stride) * 0.067 + walk * 0.1, -1.16 - 1.78 * walk)
    driver.rotation.y = Math.PI * T.MathUtils.smoothstep(age, 0.32, 0.98) + Math.sin(time * 1.7) * 0.12
    driver.rotation.z = stride * 0.075
    for (const hand of hands) {
      hand.position.z = 0.08 + 0.42 * walk + stride * hand.position.x * 0.3
      hand.position.y = 0.48 + walk * 0.076
    }
    puff.visible = driver.visible && age < 0.66
    if (puff.visible) {
      const t = age / 0.66
      puff.position.y = 0.89 + t * 0.55
      puff.scale.setScalar(0.24 + t * 0.58)
      for (const cloud of clouds) cloud.scale.setScalar(0.26 * (1 - t * t) / puff.scale.x)
    }
    return auto && age < 2.15
  }
}
