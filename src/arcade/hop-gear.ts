import * as T from 'three'
import { bake, ball, box, group, type hero } from './common'

// Mount the soles on the animated leg joints, whose units are millimetres.
export function gear({ model, root }: ReturnType<typeof hero>) {
  const glass = new T.MeshBasicMaterial({
    color: '#6aeaff', transparent: true, opacity: 0.21, depthWrite: false,
  })
  const bubble = group(root, 0, 0.44)
  bubble.name = 'Shield bubble'
  bubble.add(new T.Mesh(new T.SphereGeometry(0.62, 28, 18), glass))
  const rim = new T.Mesh(new T.TorusGeometry(0.615, 0.014, 6, 40),
    new T.MeshBasicMaterial({ color: '#adffff' }))
  bubble.add(rim)
  ball(bubble, 'white', -0.34, 0.38, 0.36, 0.1, 0.045, 0.03).rotation.z = 0.72
  ball(bubble, 'white', -0.19, 0.46, 0.38, 0.035)

  const tank = group(model, 0, 0.32, -0.19)
  tank.name = 'Dash booster'
  box(tank, '#412360', 0, 0, 0, 0.23, 0.36, 0.16)
  for (const side of [-1, 1]) {
    ball(tank, '#ff923d', side * 0.12, 0.01, 0, 0.105, 0.224, 0.105)
    box(tank, '#573276', side * 0.11, -0.11, 0, 0.19, 0.05, 0.18)
  }
  bake(tank)
  const charge = group(tank)
  charge.name = 'Booster ready'
  for (const s of [-1, 1])
    ball(charge, '#56fff4', s * 0.12, 0.08, 0, 0.136, 0.078, 0.138)
  bake(charge)
  const plume = group(root, 0, 0.25, -0.04)
  plume.name = 'Booster exhaust'
  const puffs = Array.from({ length: 7 }, (_, i) =>
    ball(plume, i % 2 ? '#fff8bc' : '#a1ffff', 0, 0, 0, 0.1))
  const glider = group(model, 0, 0.94, -0.08)
  glider.name = 'Glider'
  const wings = group(root, 0, 0.38, -0.09)
  wings.name = 'Return wings'
  const soles = new T.MeshStandardMaterial({ color: '#75ffff' })
  const boots = [-1, 1].map(side => {
    const boot = group(model.getObjectByName(side < 0 ? 'Left leg' : 'Right leg')!, 0, -215)
    boot.name = 'Jump boot'
    ball(boot, '#54238a', 0, 43, 19, 61, 54, 94)
    ball(boot, '#ffb531', 0, 88, 0, 57, 22, 56)
    const sole = ball(boot, 'white', 0, 7, 20, 66, 21, 99)
    sole.material = soles
    const glow = ball(boot, 'white', 0, 8, 20, 103, 52, 136)
    glow.material = new T.MeshStandardMaterial({
      color: '#66ffff', transparent: true, opacity: 0.42, depthWrite: false,
    })
    glow.name = 'Boot glow'
    const wing = group(wings)
    for (let i = 0; i < 4; i++) {
      ball(wing, i % 2 ? '#c2eeff' : '#fffdf1', side * (0.52 - i * 0.043),
        0.22 - i * 0.118, i * 0.02, 0.37 - i * 0.035, 0.096, 0.07).rotation.z =
        side * (0.62 - i * 0.28)
    }
    bake(wing)
    box(glider, '#482457', side * 0.27, -0.25, 0, 0.024, 0.61, 0.024).rotation.z = -side * 0.58
    for (let i = 0; i < 3; i++) {
      const x = (i + 0.5) * 0.26
      ball(glider, ['#ff586a', '#ffda55', '#28dadd'][i], side * x,
        0.09 - x * x * 0.31, 0, 0.179, 0.077, 0.34 - 0.08 * i).rotation.z = -side * x * 0.55
    }
    return { boot, glow, wing, side }
  })
  bake(glider)
  return (time: number, biome: number, used: boolean, dash: number, facing: number, flying: boolean, shield: boolean, safe: boolean) => {
    bubble.visible = (shield || safe) && !flying
    rim.material.color.set(shield ? '#88ffff' : '#fff5ab')
    glass.color.set(shield ? '#49ddff' : '#ffdf70')
    bubble.rotation.y = -root.rotation.y
    wings.visible = flying
    tank.visible = biome === 5 && !flying
    tank.position.x = -facing * 0.20
    charge.visible = !used
    charge.scale.setScalar(1.04 + 0.1 * Math.sin(time * 9))
    plume.visible = tank.visible && dash > 0
    if (plume.visible) puffs.forEach((puff, i) => {
      const t = (time * 4 + i / 7) % 1
      puff.position.set(-facing * (0.21 + 1.17 * t), -0.17 * t + 0.08 * Math.sin(i * 3 + 9 * t), 0)
      puff.scale.setScalar(0.15 * Math.sin(Math.PI * t))
    })
    glider.visible = biome === 4 && !flying
    glider.scale.set(used ? 1 : 0.38, used ? 1 : 0.54, 1)
    glider.rotation.y = -root.rotation.y
    glider.rotation.z = 0.09 * Math.sin(time * 5)
    soles.color.set(used ? '#523b79' : '#75ffff')
    soles.emissive.set(used ? '#000000' : '#10b8cc')
    for (const { boot, glow, wing, side } of boots) {
      wing.rotation.z = side * 0.35 * Math.sin(time * 21)
      boot.visible = biome === 3 && !flying
      glow.visible = !used
      glow.scale.y = 69 + 13 * Math.sin(time * 8)
      glow.material.color.copy(soles.color)
    }
  }
}

// Two empty silhouettes light up independently. Stepping back unchecks a seat.
export function meetingLights(root: T.Group) {
  const lamps = group(root)
  lamps.name = 'Team gate'
  const seats = [-1, 1].map(side => {
    const badge = group(lamps, side * 0.34)
    ball(badge, '#292648', 0, 0, 0, 0.32, 0.32, 0.064)
    const face = ball(badge, 'white', 0, 0, 0.05, 0.265, 0.265, 0.043)
    face.material = new T.MeshStandardMaterial()
    const person = group(badge, 0, 0, 0.1)
    ball(person, '#43385c', 0, 0.08, 0, 0.084)
    ball(person, '#43385c', 0, -0.111, 0, 0.136, 0.078, 0.05)
    const tick = group(badge, 0, 0, 0.1)
    box(tick, '#16455b', -0.09, -0.04, 0, 0.07, 0.17, 0.04).rotation.z = 0.78
    box(tick, '#16455b', 0.064, 0.01, 0, 0.07, 0.32, 0.04).rotation.z = -0.72
    return { face, person: bake(person), tick: bake(tick) }
  })
  return (x: number, y: number, a: boolean, b: boolean) => {
    lamps.visible = x > 0
    lamps.position.set(x, y, 0.48)
    seats.forEach(({ face, person, tick }, i) => {
      tick.visible = i ? b : a
      person.visible = !tick.visible
      face.material.color.set(tick.visible ? '#67ffa8' : '#ffdb80')
    })
  }
}
