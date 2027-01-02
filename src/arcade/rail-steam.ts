import * as T from 'three'
import { ball, bake, box, disk, group } from './common'
import { steamPowered } from './rail-engines.mjs'

const gold = '#ffbe42', iron = '#162733', silver = '#e1e7e7'
function runningGear(parent: T.Group, side: number) {
  const radius = 0.38, crank = 0.155
  const wheelY = radius - 0.22
  const axles = [-3.36, -2.56, -1.76]
  const frame = group(parent)
  const wheels = axles.map(z => {
    const wheel = group(parent, side * 0.995, wheelY, z)
    disk(wheel, iron, 0, 0, 0, radius, 0.125).rotation.z = Math.PI / 2
    disk(wheel, gold, side * 0.065, 0, 0, 0.333, 0.022).rotation.z = Math.PI / 2
    disk(wheel, '#9e2a24', side * 0.079, 0, 0, 0.295, 0.015).rotation.z = Math.PI / 2
    for (let i = 0; i < 5; i++)
      box(wheel, gold, side * 0.089, 0, 0, 0.016, 0.037, 0.6).rotation.x = i * Math.PI / 5
    // A balance weight opposite the pin makes each revolution legible.
    for (let i = -2; i <= 2; i++)
      box(wheel, iron, side * .105, -.237 * Math.cos(i * .21), -.237 * Math.sin(i * .21),
        .023, .096, .064).rotation.x = i * .21
    disk(wheel, iron, side * 0.1, 0, 0, 0.087, 0.024).rotation.z = Math.PI / 2
    return bake(wheel)
  })
  const rod = group(parent, side * 1.119)
  box(rod, silver, 0, 0, axles[1], 0.038, 0.075, axles[2] - axles[0])
  for (const z of axles) {
    disk(rod, silver, 0, 0, z, 0.073, 0.042).rotation.z = Math.PI / 2
    disk(rod, iron, side * 0.025, 0, z, 0.043, 0.018).rotation.z = Math.PI / 2
  }
  bake(rod)
  // The crosshead slides along the cylinder axis. Its link to the crank
  // keeps a fixed length even as the crank moves above and below the axle.
  const link = group(parent, side * 1.145)
  const length = 0.57
  box(link, '#e89132', 0, 0, 0, 0.022, 0.055, length)
  const piston = box(parent, silver, side * 1.105, wheelY, 0, 0.049, 0.063, 0.39)
  for (const z of [-4.36, -4.08])
    disk(frame, gold, side * 0.966, wheelY, z, 0.192, 0.046).rotation.x = Math.PI / 2
  disk(frame, iron, side * 0.966, wheelY, -4.22, 0.18, 0.4).rotation.x = Math.PI / 2
  box(frame, gold, side * 0.91, 0.65, -4.26, 0.043, 0.52, 0.043)
  box(frame, gold, side * 0.73, 0.91, -4.26, 0.4, 0.043, 0.043)
  bake(frame)
  return (angle: number) => {
    // Two-cylinder engines are quartered.
    const phase = angle + (side < 0 ? Math.PI / 2 : 0)
    for (const wheel of wheels) wheel.rotation.x = phase
    const y = crank * Math.cos(phase), z = crank * Math.sin(phase)
    rod.position.set(side * 1.119, wheelY + y, z)
    const reach = Math.sqrt(length * length - y * y)
    link.position.set(side * 1.145, wheelY + y / 2, axles[0] + z - reach / 2)
    link.rotation.x = -Math.atan2(y, reach)
    piston.position.z = axles[0] + z - reach - 0.19
  }
}

// The smaller axles roll at their own radii. Keep the springs and axle
// boxes on the stationary frame, and share one mesh across each pair.
function carryingWheels(parent: T.Group, style: string) {
  const root = group(parent)
  const axles: { wheel: T.Group; radius: number }[] = []
  function axle(z: number, radius: number, paint: string, hub: string) {
    const wheel = group(root, 0, radius - .22, z)
    wheel.name = 'Carrying axle'
    for (const side of [-1, 1]) {
      const face = side * .862
      disk(wheel, iron, side * .75, 0, 0, radius, .21).rotation.z = Math.PI / 2
      disk(wheel, paint, face, 0, 0, radius * .79, .032).rotation.z = Math.PI / 2
      for (let i = 0; i < 5; i++)
        box(wheel, '#393b40', side * .88, 0, 0, .014, .019, radius * 1.52).rotation.x = i * Math.PI / 5
      disk(wheel, hub, side * .895, 0, 0, radius * .31, .036).rotation.z = Math.PI / 2
      box(wheel, silver, side * .887, radius * .83, 0, .016, radius * .23, .036)
    }
    axles.push({ wheel: bake(wheel), radius })
  }
  const wood = style === 'wood'
  for (const z of wood ? [-5] : [-5.345, -6.124]) axle(z, .266, wood ? '#964327' : '#b42132', gold)
  for (const z of [2.42, 3.26]) axle(z, .313, gold, iron)
  return (visible: boolean, distance: number) => {
    root.visible = visible
    if (visible) for (const { wheel, radius } of axles) wheel.rotation.x = -distance / radius
  }
}

export function steamEngine(train: T.Group) {
  const root = group(train)
  const carriers = new Map<string, ReturnType<typeof carryingWheels>>()
  const left = runningGear(root, -1), right = runningGear(root, 1)
  // A small reusable pool avoids creating or disposing meshes in the frame loop.
  const puffs = Array.from({ length: 28 }, () => {
    const cloud = ball(root, '#fff8e7', 0, 0, 0, 0.1)
    cloud.material = cloud.material.clone()
    cloud.material.transparent = true
    cloud.material.depthWrite = false
    cloud.visible = false
    return { cloud, age: 2, whistle: false }
  })
  let next = 0, timer = 0, burst = 0, demo = 0, previous = ''
  function emit(whistle: boolean, wood: boolean) {
    const puff = puffs[next]
    next = (next + 1) % puffs.length
    puff.age = 0
    puff.whistle = whistle
    puff.cloud.position.set(whistle ? 0.38 : 0, whistle ? 1.54 : wood ? 2.52 : 2,
      whistle ? -4.39 : wood ? -5.103 : -6.29)
  }
  return {
    whistle() { burst = 0.46; timer = 0 },
    update(style: string, travel: number, speed: number, dt: number, preview: boolean, inCab: boolean) {
      root.visible = steamPowered(style)
      if (style !== previous) {
        previous = style
        burst = timer = 0
        for (const p of puffs) p.age = 2
      }
      if (!root.visible) return
      if (preview) demo += dt * 1.2
      // Forward travel is along negative Z, so the rim rolls back at rail height.
      const distance = preview ? demo : travel
      if (!carriers.has(style)) carriers.set(style, carryingWheels(root, style))
      for (const [id, roll] of carriers) roll(id === style, distance)
      const angle = -distance / 0.38
      left(angle)
      right(angle)
      const velocity = preview ? 1.2 : speed
      timer -= dt
      if (timer <= 0) {
        emit(burst > 0, style === 'wood')
        timer = burst > 0 ? 0.067 : Math.max(0.125, 0.61 / (1 + velocity))
      }
      burst = Math.max(0, burst - dt)
      for (const p of puffs) {
        p.age += dt * (p.whistle ? 1.9 : 0.91)
        const t = p.age
        const cloud = p.cloud
        cloud.visible = t < 1
        if (!cloud.visible) continue
        cloud.position.z += dt * (0.3 + velocity * 0.66)
        cloud.position.y += dt * (p.whistle ? 2.6 : 1.4 + velocity * 0.4)
        cloud.position.x += dt * Math.sin(6 * t) * 0.18
        cloud.scale.setScalar((p.whistle ? 0.06 : 0.115) + t * (p.whistle ? 0.12 : 0.35))
        cloud.material.opacity = (inCab ? 0.24 : 0.82) * (1 - t * t)
      }
    },
  }
}
