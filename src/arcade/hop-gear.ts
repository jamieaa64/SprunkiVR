import * as T from 'three'
import { activate, equip, fold, landing, pickupX } from './hop-intro'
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

  // Keep the spray at the point of impact even if the runner keeps moving.
  const pop = group(root.parent!)
  pop.name = 'Bubble pop'
  const spray = new T.MeshStandardMaterial({ transparent: true, depthWrite: false })
  const ring = new T.Mesh(new T.TorusGeometry(1, 0.023, 6, 36), spray)
  pop.add(ring)
  const drops = Array.from({ length: 12 }, (_, i) => {
    const angle = i * Math.PI / 6 + 0.14
    const drop = group(pop)
    const bead = ball(drop, 'white', 0, 0, 0, 0.072, 0.105, 0.072)
    bead.material = spray
    ball(drop, 'white', -0.022, 0.031, 0.058, 0.027)
    return { drop, dx: Math.cos(angle), dy: Math.sin(angle), angle }
  })
  let previous = 0, poppedAt = -1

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
    const leather = group(boot)
    ball(leather, '#54238a', 0, 47, -8, 60, 65, 61)
    ball(leather, '#6731ab', 0, 37, 37, 62, 44, 81)
    ball(leather, '#ffb531', 0, 100, -9, 64, 19, 63)
    ball(leather, '#341954', 0, 111, -9, 47, 12, 46)
    for (let i = 0; i < 3; i++)
      ball(leather, '#fff3ab', 0, 86 - i * 10, 41 + i * 19, 33, 5, 7)
    ball(leather, '#ffe557', side * 57, 54, 14, 8, 15, 15)
    bake(leather)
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
  pair.name = 'Boots on the ground'
  for (const { boot, side } of boots) {
    const shoe = boot.clone()
    shoe.name = 'Loose boot'
    shoe.getObjectByName('Boot glow')!.visible = false
    shoe.rotation.y = side * 0.52
    pair.add(shoe)
  }
  const pack = tank.clone()
  const feathers = glider.clone()
  find.add(pack, feathers)
  const spot = group(find)
  ball(spot, '#533377', 0, 0.012, 0, 0.37, 0.016, 0.21)
  ball(spot, '#ffe36b', 0, 0.026, 0, 0.35, 0.014, 0.19)
  bake(spot)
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
    flying: boolean, shield: boolean, safe: boolean, diving: boolean, demo: number, spawn: number) => {
    const ease = T.MathUtils.smoothstep
    const fitting = demo >= 0 && demo < equip
    find.visible = fitting
    const flash = demo >= 5.06 ? (demo - 5.06) / 0.55 : (demo - equip + 0.04) / 0.66
    shine.visible = flash >= 0 && flash < 1
    if (fitting) {
      const pickup = ease(demo, 1.36, equip)
      find.position.set((pickupX(spawn) - spawn) / root.scale.x, 0, 0)
      spot.scale.setScalar(1 - pickup)
      pair.visible = biome === 3
      feathers.visible = biome === 4
      pack.visible = biome === 5
      pair.children.forEach((shoe, i) => {
        const at = i ? equip : equip - 0.39
        const slip = ease(demo, at - 0.36, at)
        shoe.visible = demo < at
        shoe.position.set((i ? 1 : -1) * (0.169 - 0.104 * slip),
          0.04 + 0.091 * Math.sin(Math.PI * slip), 0.14 * (1 - slip))
        shoe.scale.setScalar(0.0021 - 0.0011 * Math.sqrt(slip))
      })
      for (const item of [pack, feathers]) {
        const size = item === pack ? 1.32 : 0.52
        item.position.set(0, 0.33 + 0.52 * Math.sin(Math.PI * pickup), 0.12 - 0.34 * pickup)
        item.rotation.y = Math.PI * 2 * pickup
        item.scale.setScalar(T.MathUtils.lerp(size, item === pack ? 1 : 0.61, pickup))
      }
    }
    if (shine.visible) {
      shine.position.set(model.position.x, model.position.y + 0.53, 0.17)
      shine.rotation.z = 0.55 * flash
      shine.scale.setScalar(0.82 * Math.sin(Math.PI * flash))
    }
    if (demo >= 0) {
      used = demo >= activate && demo < landing(biome)
      diving = biome === 4 && used && demo >= fold
      dash = biome === 5 && used && demo < activate + 0.46 ? 1 : 0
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
    const protection = shield ? 2 : safe ? 1 : 0
    if (biome < 0) poppedAt = -1
    else if (previous > protection) {
      poppedAt = time
      pop.position.copy(root.position)
      pop.position.y += 0.44 * root.scale.y
      spray.color.set(previous === 2 ? '#79faff' : '#ffe478')
    }
    previous = protection
    const age = (time - poppedAt) / 0.42
    pop.visible = poppedAt >= 0 && age >= 0 && age < 1
    if (pop.visible) {
      const spread = 1 - (1 - age) ** 2
      spray.opacity = 1 - ease(age, 0.48, 1)
      ring.visible = age < 0.43
      ring.scale.setScalar(0.81 + 0.55 * spread)
      drops.forEach(({ drop, dx, dy, angle }, i) => {
        const radius = 0.77 + (i % 2 ? 0.54 : 0.85) * spread
        drop.position.set(dx * radius, dy * radius - 0.52 * age ** 2, 0.25)
        drop.rotation.z = angle - Math.PI / 2
        drop.scale.setScalar((1 - age ** 2) * (i % 2 ? 1 : 1.36))
      })
    }
    bubble.visible = !!protection && !flying
    rim.material.color.set(shield ? '#88ffff' : '#fff5ab')
    glass.color.set(shield ? '#49ddff' : '#ffdf70')
    bubble.rotation.y = -root.rotation.y
    wings.visible = flying
    tank.visible = biome === 5 && !flying && !fitting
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
    glider.visible = biome === 4 && !flying && !fitting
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
      const fitted = side < 0 ? equip - 0.39 : equip
      boot.visible = biome === 3 && !flying && (demo < 0 || demo >= fitted)
      if (demo >= 0 && biome === 3) {
        const step = Math.sin(Math.PI * ease(demo, fitted - 0.34, fitted + 0.08))
        boot.parent!.rotation.x -= 0.82 * step
      }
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
