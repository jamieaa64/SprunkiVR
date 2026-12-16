import * as T from 'three'
import { createHero, createCompanion, type Hero } from '../characters'
import { launch, flight, moving, motion } from '../physics.mjs'
import { shadow } from '../meadow'
import { clamp, vec } from './common'
import { cols, rows } from './districts.mjs'

type Inside = (x: number, z: number) => boolean
const ground = 0.08

function walk(root: T.Group, x: number, z: number, step: number) {
  const p = root.position
  const dx = x - p.x,
    dz = z - p.z,
    distance = Math.hypot(dx, dz)
  if (distance < 0.001) return
  root.rotation.y = Math.atan2(dx, dz)
  const fraction = Math.min(1, step / distance)
  p.x += dx * fraction
  p.z += dz * fraction
}

// Visitors have no job, bed or seat. Give them the same flight and bounce
// as residents, then let them explore the district where they landed.
function visitor(world: T.Group, name: Hero, inside: Inside) {
  const { root, animate } = createHero(name)
  root.name = 'City ' + name
  root.scale.setScalar(0.96)
  world.add(root)
  const shade = shadow(world, 0, 0.06, 0, 0.42, 0.3)
  const body = motion(),
    p = root.position
  const dir = name === 'E' ? 1 : -1
  const width = 3.5 + dir * 0.13,
    depth = 2.5 + dir * 0.13
  const corners = [
    [width, depth],
    [width, -depth],
    [-width, -depth],
    [-width, depth],
  ]
  p.set(-dir * width, ground, dir * depth)
  let corner = (4 + dir) % 4,
    cx = 0,
    cz = 0,
    held = false,
    pause = 0
  const target = vec(width, ground, depth)
  function rejoin() {
    // Walk to the nearest part of the pavement without snapping back to
    // an old animation phase or walking all the way to the starting town.
    cx = Math.round(p.x / cols) * cols
    cz = Math.round(p.z / rows) * rows
    let nearest = Infinity
    for (let i = 0; i < 4; i++) {
      const [x, z] = corners[i],
        [fromX, fromZ] = corners[(i - dir + 4) % 4]
      const u = cx + clamp(p.x - cx, Math.min(x, fromX), Math.max(x, fromX))
      const v = cz + clamp(p.z - cz, Math.min(z, fromZ), Math.max(z, fromZ))
      const d = Math.hypot(p.x - u, p.z - v)
      if (d < nearest) {
        nearest = d
        corner = i
        target.set(u, ground, v)
      }
    }
    pause = 0.55
  }
  const low = vec(),
    high = vec()
  return {
    name,
    root,
    distance(ray: T.Ray) {
      low.copy(p).y += 0.12
      high.copy(p).y += 0.62
      return Math.sqrt(Math.max(0, ray.distanceSqToSegment(low, high)))
    },
    pick() {
      held = true
      launch(body, Math.max(0.88, body.height))
    },
    hold(point: T.Vector3) {
      if (!inside(point.x, point.z)) return
      p.copy(point)
      body.height = p.y - ground
    },
    drop(speed: Parameters<typeof launch>[2]) {
      held = false
      launch(body, body.height, speed)
    },
    update(dt: number, time: number, near: boolean) {
      let stride = 0
      if (!held) {
        if (moving(body)) {
          const { x, z } = p
          flight(body, p, dt, undefined)
          if (!inside(p.x, p.z)) {
            p.x = x
            p.z = z
            body.vx *= -0.4
            body.vz *= -0.4
          }
          if (!moving(body)) rejoin()
        } else if ((pause -= dt) <= 0) {
          if (target.distanceToSquared(p) < 0.0001) {
            target.set(cx + corners[corner][0], ground, cz + corners[corner][1])
            corner = (corner + dir + 4) % 4
          }
          walk(root, target.x, target.z, dt * 1.05)
          stride = Math.sin(time * 10)
        }
      }
      p.y = ground + body.height
      shade.position.set(p.x, 0.06, p.z)
      root.scale.setScalar(T.MathUtils.damp(root.scale.x, held ? 1.25 : 0.96, 14, dt))
      root.rotation.z = held ? 0.13 * Math.sin(time * 9) : clamp(-body.height * body.vx * 0.1, -0.8, 0.8)
      animate(time, stride, near || held || pause > 0, near)
    },
  }
}

export function guests(world: T.Group, inside: Inside) {
  const e = visitor(world, 'E', inside),
    j = visitor(world, 'J', inside)
  const pet = createCompanion()
  world.add(pet.root)
  pet.root.name = "City E's T-rex"
  pet.root.scale.setScalar(1.25)
  const companion = pet.root.position
  const leader = e.root.position
  companion.copy(leader).z -= 0.72
  return {
    actors: [e, j],
    update(dt: number, time: number) {
      const near = leader.distanceToSquared(j.root.position) < 1.6 ** 2
      e.update(dt, time, near)
      j.update(dt, time, near)
      // Stay on the ground during lifts and race to catch up after a toss.
      const gap = Math.hypot(leader.x - companion.x, leader.z - companion.z)
      const speed = clamp((gap - 0.54) * 6, 0, 5)
      if (speed > 0) {
        const x = companion.x,
          z = companion.z
        walk(pet.root, leader.x, leader.z, dt * speed)
        if (!inside(companion.x, companion.z)) {
          // Locked corners can separate two owned districts.
          companion.set(x, ground, z)
          walk(pet.root, 0, 0, dt * speed)
        }
      }
      pet.animate(time, Math.min(1, speed) * Math.sin(time * 14))
    },
  }
}
