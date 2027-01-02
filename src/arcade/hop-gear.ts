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
  const glider = group(model, 0, 0.39, -0.12)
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
    const feathered = group(glider, side * 0.095)
    feathered.name = side < 0 ? 'Left sky wing' : 'Right sky wing'
    for (let i = 0; i < 5; i++) {
      const r = 0.49 - i * 0.05
      const x = side * (r - 0.01)
      const y = 0.2 - i * 0.098
      const angle = side * (0.47 - i * 0.14)
      ball(feathered, '#65acdd', x, y - 0.032, 0, r + 0.025, 0.097, 0.055).rotation.z = angle
      ball(feathered, i % 2 ? '#e1f7ff' : '#fffef7', x, y, 0.04, r, 0.088, 0.06).rotation.z = angle
    }
    ball(feathered, '#ffd34b', side * 0.136, 0.042, 0.118, 0.12)
    ball(feathered, '#fff9cb', side * 0.136, 0.042, 0.198, 0.062)
    bake(feathered)
    return { boot, glow, wing, side, feathered }
  })
  // Display the same pieces beside the portal, then move them onto the rig.
  const find = group(root)
  find.name = 'New equipment'
  const pair = group(find)
  for (const { boot, side } of boots) {
    const shoe = boot.clone()
    shoe.position.set(0.13 * side, 0, 0)
    shoe.scale.setScalar(0.0018)
    pair.add(shoe)
  }
  const pack = tank.clone()
  const feathers = glider.clone()
  find.add(pack, feathers)
  const shine = group(root)
  shine.name = 'Equipment stars'
  for (let i = 0; i < 9; i++) {
    const ray = group(shine)
    ray.rotation.z = i * 2 * Math.PI / 9
    ball(ray, i % 2 ? '#ffdb3b' : '#fffdea', 0, 0.63, 0, 0.041, 0.118, 0.054)
    ball(ray, 'white', 0, 0.63, 0, 0.084, 0.028, 0.054)
  }
  bake(shine)
  const ripple = group(root)
  ripple.name = 'Jump ripple'
  for (let i = 0; i < 12; i++) {
    const angle = 2 * Math.PI * i / 12
    ball(ripple, i % 2 ? '#68efff' : '#fffbe7', Math.sin(angle), Math.cos(angle), 0,
      0.088, 0.22, 0.1).rotation.z = -angle
  }
  bake(ripple)
  let kickedAt: number | undefined
  const wind = group(root)
  wind.name = 'Dive streaks'
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) ball(wind, '#defaff', side * (0.25 + 0.09 * i),
      0.44 + i * 0.15, 0, 0.012, 0.18 + 0.035 * i, 0.012)
  bake(wind)
  return (time: number, biome: number, used: boolean, dash: number, facing: number,
    flying: boolean, shield: boolean, safe: boolean, diving: boolean, demo: number) => {
    find.visible = demo >= 0 && demo < 0.96
    shine.visible = demo >= 0.8 && demo < 1.5
    if (find.visible) {
      const pickup = T.MathUtils.smoothstep(demo, 0.45, 0.96)
      const target = biome === 3 ? 0.07 : 0.38
      find.position.set(0.91 - pickup * 0.49,
        target + Math.sin(Math.PI * pickup) * 0.45 + 0.08 * Math.sin(demo * 6), 0.16 - 0.2 * pickup)
      find.scale.setScalar(1 - T.MathUtils.smoothstep(pickup, 0.8, 1))
      pair.visible = biome === 3
      feathers.visible = biome === 4
      feathers.position.set(0, 0, 0)
      feathers.scale.setScalar(0.5)
      pack.visible = biome === 5
      pack.position.set(0, 0, 0)
    }
    if (shine.visible) {
      shine.position.set(0.43, 0.48, 0.18)
      shine.rotation.z = demo
      shine.scale.setScalar(Math.sin(Math.PI * (demo - 0.8) / 0.7))
    }
    if (demo >= 0) {
      if (demo < 0.88) biome = -1
      used = demo >= 1.93 && demo < 2.85
      diving = biome === 4 && demo >= 2.57 && demo < 2.85
      dash = biome === 5 && used && demo < 2.4 ? 1 : 0
      facing = 1
    }
    // A second take-off has no ground to push off. Mark it with a
    // spreading ring below the soles, in the demonstration and in play.
    if (biome !== 3 || !used || flying) kickedAt = undefined
    else kickedAt ??= time
    const kick = kickedAt === undefined ? 1 : (time - kickedAt) / 0.41
    ripple.visible = kick >= 0 && kick < 1
    if (ripple.visible) {
      ripple.position.set(model.position.x, model.position.y - 0.04 - kick * 0.47, 0)
      ripple.scale.set(0.18 + kick * 0.48, 0.18 * Math.sin(Math.PI * kick), 0.38 * (1 - kick))
    }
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
    plume.position.set(model.position.x, model.position.y + 0.25, -0.04)
    if (plume.visible) puffs.forEach((puff, i) => {
      const t = (time * 4 + i / 7) % 1
      puff.position.set(-facing * (0.21 + 1.17 * t), -0.17 * t + 0.08 * Math.sin(i * 3 + 9 * t), 0)
      puff.scale.setScalar(0.15 * Math.sin(Math.PI * t))
    })
    glider.visible = biome === 4 && !flying
    const glide = used && !diving
    glider.scale.setScalar(diving ? 0.68 : glide ? 1 : 0.61)
    glider.rotation.y = -root.rotation.y
    wind.visible = glider.visible && diving
    wind.position.set(model.position.x, model.position.y + (time * 4 % 1) * 0.34, 0)
    for (const { feathered, side } of boots) {
      const flap = glide ? 0.19 * Math.sin(time * 6.2) : 0.034 * Math.sin(time * 4)
      feathered.rotation.z = side * ((diving ? 0.84 : glide ? 0.04 : -0.48) + flap)
      feathered.rotation.y = -side * (diving ? 0.56 : glide ? 0.08 : 0.49)
    }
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
