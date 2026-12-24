import * as T from 'three'
import { bake, ball, box, disk, group, vec, type Parts } from './common'

// Reserve one performer from the equipped cast for the driving shift.
function uniform(train: T.Group, pack: Parts['pack'], index: number) {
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
  return { driver, hands }
}

export function welcomeDriver(parent: T.Group, pack: Parts['pack'], index: number) {
  const stand = group(parent)
  const step = group(stand)
  disk(step, '#223950', 0, 0.28, 0, 0.62, 0.56)
  disk(step, '#ffbc39', 0, 0.46, 0, 0.63, 0.08)
  disk(step, '#7fc7d6', 0, 0.58, 0, 0.61, 0.04)
  bake(step)
  const { driver, hands } = uniform(stand, pack, index)
  driver.position.y = 0.6
  driver.scale.setScalar(1.2)
  const pole = group(driver)
  box(pole, '#ffce61', 0, 0.21, 0, 0.035, 0.72, 0.035)
  box(pole, '#0d6f54', 0.23, 0.43, 0, 0.46, 0.3, 0.03)
  box(pole, '#50f5a2', 0.23, 0.43, 0.02, 0.42, 0.26, 0.018)
  bake(pole)
  driver.rotation.y = 2.95
  return (visible: boolean, time: number, reduced: boolean, short: boolean) => {
    stand.visible = visible
    if (!visible) return
    // Short landscape screens need clear space for the three rows of bays.
    stand.position.set(short ? 6.53 : 5.81, -0.74, short ? 1.4 : -1.95)
    const wave = reduced ? 0 : Math.sin(time * 4)
    driver.rotation.z = 0.045 * wave
    hands[1].position.set(0.47 + wave * 0.04, 0.72 - wave * 0.065, 0.29)
    pole.position.copy(hands[1].position)
    pole.rotation.z = -0.32 + wave * 0.28
  }
}

export function reliefDriver(train: T.Group, pack: Parts['pack']) {
  const crew = new Map<number, ReturnType<typeof uniform>>()
  let current: ReturnType<typeof uniform> | undefined
  const puff = group(train, 0, 1, -1.16)
  const clouds = Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6
    const cloud = ball(puff, i % 2 ? '#fff5dc' : '#ddfaff', Math.cos(a), Math.sin(a), Math.sin(a * 3) * 0.42, 1)
    return cloud
  })
  let age = 0
  return (index: number, dt: number, time: number, hidden: boolean) => {
    if (index >= 0 && !crew.has(index)) crew.set(index, uniform(train, pack, index))
    const next = crew.get(index)
    if (next !== current) {
      if (current) current.driver.visible = false
      current = next
      age = 0
    }
    if (!current) {
      puff.visible = false
      return false
    }
    const { driver, hands } = current
    age += dt
    const walk = T.MathUtils.smoothstep(age, 0.47, 2.18)
    const stride = Math.sin(walk * Math.PI * 8)
    driver.visible = !hidden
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
    return age < 2.15
  }
}
