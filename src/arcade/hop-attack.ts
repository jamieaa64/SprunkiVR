import * as T from 'three'
import { captureBeat } from './hop-cage'
import { dayFigure } from '../characters/day'
import { ball, bake, group, vec, type Parts } from './common'

export const chargeTime = 3.45
// Let every rescued friend take a turn. A player who missed every patrol
// still gets help and can finish, without being credited with extra rescues.
export function bossAttack(world: T.Group, pack: Parts['pack']) {
  const black = new T.Group()
  // The shield splits into separate curved panels as the friends arrive.
  const shell = group(world)
  shell.name = 'Rescue shield'
  const glass = new T.MeshBasicMaterial({
    color: '#68eaff',
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const seams = new T.MeshBasicMaterial({ color: '#c6ffff' })
  const panels = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5
    const part = group(shell)
    const panel = new T.SphereGeometry(1.02, 4, 12, angle, Math.PI / 5 - 0.025)
    part.add(new T.Mesh(panel, glass))
    const line = new T.SphereGeometry(1.025, 2, 12, angle, 0.018)
    part.add(new T.Mesh(line, seams))
    return { part, angle: angle + Math.PI / 10 }
  })
  const stars = group(world)
  const slots = [0, 13, 17]
  type Visitor = {
    slot: number
    root: T.Group
    day: T.Group
    night?: ReturnType<typeof pack.performer>
  }
  const teams = new Map<Parts['pack'], Visitor[]>()
  let visitors: Visitor[] = []
  function select(cast: Parts['pack']) {
    for (const helper of visitors) helper.root.visible = false
    pack = cast
    visitors = teams.get(pack) ?? []
    teams.set(pack, visitors)
  }
  function addHelper() {
    if (visitors.length === slots.length) return false
    const slot = slots[visitors.length]
    const root = group(world)
    root.name = 'Shield helper ' + slot
    const day = pack.figure(slot)
    root.visible = false
    visitors.push({ slot, root, day })
    root.add(day)
    return true
  }
  for (let i = 0; i < 12; i++) {
    const ray = group(stars)
    ray.rotation.z = (i * Math.PI) / 6
    ball(ray, i % 2 ? '#fff4a0' : '#ffa233', 0, 0.9, 0, 0.059, 0.28, 0.055)
  }
  bake(stars)
  const from = vec(37, 1.62, 0.35)
  function dive(root: T.Group, start: T.Vector3, age: number, i: number, count: number, x: number, capture = false) {
    const delay = (i / Math.max(1, count - 1)) * 0.94
    const u = T.MathUtils.smoothstep(age - delay, 0, 1)
    const out = capture ? 0 : T.MathUtils.smoothstep(age - delay, 1, 2.12)
    const travel = u - out
    root.position.copy(start)
    root.position.x += (x - start.x) * travel
    root.position.y += (2.48 - start.y) * travel + Math.sin(Math.PI * travel) * 1.55
    root.position.z += ((i % 2 ? 0.36 : 0.61) - start.z) * travel
    root.rotation.set(0, 0.33, travel * 2 * Math.PI)
  }
  return {
    black,
    select,
    addHelper,
    get visitors() { return visitors },
    dive,
    pose(age: number, count: number, x: number, main: boolean, health: number) {
      const active = age >= 0 && age < chargeTime
      // The masked rig belongs to the Sprunki Phase 2 bank. Keep the
      // top-hatted disguise when the player chose other packs.
      black.visible = main && pack.key !== 'sprunki'
      if (black.visible && !black.children.length) black.add(dayFigure('black').root)
      shell.visible = health > 0 && age < captureBeat + 0.58
      if (shell.visible) {
        const t = Math.max(0, age)
        shell.position.set(x, 2.48, 0)
        glass.color.set(main ? '#d665ff' : '#48ecff')
        seams.color.set(main ? '#ffcbff' : '#d6ffff')
        shell.rotation.y = t * 0.64
        const impact = T.MathUtils.smoothstep(t, 0.9, 1.9)
        shell.scale.setScalar(1 + impact * 0.048 * Math.sin(t * 31))
        panels.forEach(({ part, angle }, i) => {
          const start = 1.68 + (i % 4) * 0.12
          const split = T.MathUtils.smoothstep(t, start, start + 0.58)
          part.position.set(
            -Math.cos(angle) * split * 1.7,
            split * ((i % 3) - 1),
            Math.sin(angle) * split,
          )
          part.rotation.z = split * (i % 2 ? 1 : -1)
          part.scale.setScalar(1 - split)
        })
      }
      stars.visible = age > 1 && age < 2.71
      // A guest can join during the charge before any idle work ran.
      const helping = !count && (active || (main && age >= 0))
      if (helping) while (visitors.length < slots.length) addHelper()
      visitors.forEach(({ root, day, night }, i) => {
        root.visible = helping
        if (!helping) return
        day.visible = true
        if (night) night.root.visible = false
        if (main && age >= captureBeat) return
        root.scale.setScalar(
          0.72 *
            T.MathUtils.smoothstep(age, 0, 0.23) *
            (1 - T.MathUtils.smoothstep(age, 2.85, 3.25)),
        )
        dive(root, from, age, i, visitors.length, x, main)
      })
      if (!active) return
      const burst = Math.sin(Math.PI * T.MathUtils.smoothstep(age, 1.86, 2.71))
      stars.position.set(x, 2.53, 0.22)
      stars.scale.setScalar(0.85 + 0.21 * Math.sin(age * 22) + burst * 0.9)
      stars.rotation.z = age * 2
    },
  }
}
