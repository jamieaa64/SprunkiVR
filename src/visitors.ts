import * as T from 'three'
import { shadow, shape } from './meadow'

// Build each articulated part from coloured blocks, with one draw per joint.
const box = new T.BoxGeometry()
const material = new T.MeshLambertMaterial()
const dark = '#291b30',
  skin = '#ffce99',
  green = '#68c62b',
  spike = '#ffad23',
  purple = '#983cee'
function part(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const group = new T.Group()
  parent.add(group)
  group.position.set(x, y, z)
  return group
}
function brick(
  group: T.Group,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const block = new T.Mesh(box, material)
  block.position.set(x, y, z)
  block.scale.set(w, h, d)
  block.userData.tint = color
  group.add(block)
}
function pack(group: T.Group) {
  const blocks = group.children.filter((child) => child.userData.tint)
  if (!blocks.length) return
  const batch = new T.InstancedMesh(box, material, blocks.length)
  blocks.forEach((b, i) => {
    b.updateMatrix()
    batch.setMatrixAt(i, b.matrix)
    batch.setColorAt(i, new T.Color(b.userData.tint))
    group.remove(b)
  })
  group.add(batch)
}

function walker(model: T.Group, isE: boolean) {
  const shirt = isE ? green : purple
  const hair = isE ? '#ef9a27' : '#91451c'
  const head = part(model, 0, 13.25, 0)
  brick(model, shirt, 0, 8, 0, 5.5, 5.5, 3.5)
  brick(model, isE ? '#50e9f9' : '#6620b5', 0, 8, 1.79, isE ? 3 : 4, 4.6, 0.18)
  brick(head, skin, 0, 0, 0, 6.8, 6.1, 5.9)
  brick(head, hair, 0, 1.9, -0.6, 7.25, 3.6, 6.85)
  brick(head, hair, 0, 2.75, 0, 6.4, 2.85, 6.3)
  brick(head, hair, -1.9, 1.66, 3.02, 2.7, 2.3, 0.49)
  brick(head, hair, 0.36, 2.1, 3.06, 1.7, 1.9, 0.52)
  brick(head, dark, 0, -1.68, 3, 2.53, 0.89, 0.23)
  brick(head, 'white', 0, -1.48, 3.15, 2.2, 0.47, 0.15)
  if (isE) {
    brick(head, green, 0, 3.86, -0.38, 8.2, 2.45, 7.96)
    brick(head, '#61ad20', 0, 3.28, 2.69, 8.68, 1.44, 3.41)
    brick(head, green, 0, 0.56, -2.65, 7.9, 6.4, 3.1)
    for (let i = -1; i <= 1; i++) {
      brick(head, 'white', i * 2.74, 2.43, 4.18, 1, 0.89, 0.65)
      brick(head, spike, 0, 5.49, i * 2.42, 1.25, 1.35, 1.56)
    }
    for (let i = 0; i < 4; i++) {
      brick(model, green, 0, 6 + i * 0.27, -2.31 - i * 1.3, 2.8 - i * 0.43, 2 - i * 0.27, 1.66)
      brick(model, spike, 0, 7.12 + i * 0.18, -2.31 - i * 1.3, 0.9, 1, 1)
    }
  } else {
    brick(head, hair, 2.98, 1.46, 0.55, 1.9, 3.37, 5.74)
    brick(head, '#b76426', -0.66, 3.61, 0.28, 4.64, 1.57, 5.48)
    brick(head, '#c86a29', -0.77, 2.59, 3.24, 1.2, 1.49, 0.4)
  }
  const legs: T.Group[] = [],
    arms: T.Group[] = []
  for (const s of [-1, 1]) {
    brick(head, dark, s * 1.47, -0.1, 3.05, 0.77, 1.1, 0.3)
    brick(head, '#ffa486', s * 2.29, -0.85, 3.05, 0.84, 0.42, 0.17)
    if (isE) {
      brick(head, green, s * 3.62, 0.8, -0.67, 1.16, 4.4, 5.92)
      brick(head, '#fff', s * 2.7, 4.48, 3, 1.48, 1.47, 1.25)
      brick(head, dark, s * 2.75, 4.41, 3.72, 0.72, 0.84, 0.35)
      brick(head, dark, s * 1.24, 3.48, 4.47, 0.58, 0.44, 0.18)
    } else {
      brick(model, cyan, s * 1.06, 8.1, 2.01, 1.45, 1.95, 0.27)
      brick(model, '#ffff64', s * 1.06, 8.31, 2.21, 0.75, 0.81, 0.25)
    }
    const leg = part(model, s * 1.46, 5.56)
    brick(leg, isE ? '#ff78cf' : '#393546', 0, -2.07, 0, 2.34, 4.26, 2.82)
    brick(leg, isE ? purple : '#555169', 0, -4.03, 0.17, 2.51, 1.5, 3.18)
    brick(leg, '#fff', 0, -4.8, 0.56, 2.75, 1.32, 4.22)
    legs.push(leg)
    const arm = part(model, s * 3.22, 10)
    brick(arm, shirt, 0, -1.26, 0, 1.94, 3.7, 2.97)
    brick(arm, skin, 0, -3.34, 0.06, 1.94, 1.81, 2.33)
    if (!isE) {
      // Colour-paired rhythm lights, decorative only.
      const tint = s === 1 ? cyan : '#ff55af'
      brick(arm, dark, 0, -3.17, 1.56, 1.06, 1.09, 3.24)
      brick(arm, tint, 0, -3.17, 3.2, 1.49, 1.45, 0.89)
      const light = new T.Mesh(
        new T.CapsuleGeometry(0.39, 6, 4, 8),
        new T.MeshBasicMaterial({ color: tint }),
      )
      light.position.set(0, -3.14, 6.7)
      light.rotation.x = Math.PI / 2
      arm.add(light)
      const glow = new T.Mesh(
        new T.CapsuleGeometry(0.72, 6, 4, 8),
        new T.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.35, depthWrite: false }),
      )
      light.add(glow)
    }
    arms.push(arm)
  }
  for (const g of [model, head, ...legs, ...arms]) pack(g)
  return (step: number, wave: number) => {
    head.rotation.z = 0.055 * step
    legs.forEach((leg, i) => {
      const sign = i === 0 ? -1 : 1
      leg.rotation.x = step * 0.53 * sign
      arms[i].rotation.x = (isE ? 0 : -0.65) - step * 0.39 * sign
      arms[i].rotation.z = sign * (0.56 + (i ? wave * 1.95 : 0))
      arms[i].rotation.y = sign * (isE ? 0.54 : 0.8)
    })
  }
}
const cyan = '#27e7ff'

function littleRex(model: T.Group) {
  brick(model, green, 0, 3.77, 0, 3.81, 3.49, 4.2)
  brick(model, '#bfec56', 0, 3.35, 1.51, 3.2, 2.91, 1.64)
  brick(model, green, 0, 6.28, 1.91, 5.27, 4.3, 4.48)
  brick(model, '#80da32', 0, 5.95, 4.3, 5.11, 1.8, 2.3)
  brick(model, dark, 0, 4.96, 4.36, 4.48, 0.48, 1.86)
  for (let j = 0; j < 3; j++) {
    brick(model, green, 0, 3.63 + j * 0.43, -2.7 - j * 1.24, 2.35 - j * 0.42, 1.91 - j * 0.44, 1.62)
    brick(model, spike, 0, 5 + j * 0.18, -2.67 - j * 1.24, 0.8, 1, 1)
    brick(model, spike, 0, 8.49, 2.91 - j * 1.5, 0.93, 1.11, 1.07)
  }
  const feet = [-1, 1].map((s) => {
    brick(model, '#fff', s * 1.48, 7.24, 4.16, 1.34, 1.25, 0.8)
    brick(model, dark, s * 1.48, 7.17, 4.63, 0.75, 0.92, 0.41)
    brick(model, '#fff', s * 1.52, 4.98, 5.34, 0.58, 0.7, 0.32)
    brick(model, '#4b9a26', s * 2.07, 3.65, 1.89, 0.79, 0.76, 1.73)
    const foot = part(model, s * 1.44, 2.56)
    brick(foot, '#4dad22', 0, -1, 0, 1.55, 2.34, 1.91)
    brick(foot, green, 0, -2, 0.6, 1.67, 1, 2.36)
    pack(foot)
    return foot
  })
  pack(model)
  return (step: number) => {
    feet[0].rotation.x = step * 0.53
    feet[1].rotation.x = -step * 0.53
  }
}

export function visitors(scene: T.Scene) {
  const meadow = new T.Group()
  scene.add(meadow)
  // The far bank keeps the walkers behind the music row.
  shape(meadow, '#7ac947', 0, -0.38, -4.25, 3.38, 0.43, 1.06)
  const friends = ['J', 'E', 'T-rex'].map((name, i) => {
    const root = part(meadow, [1.65, -1.56, -2.05][i], 0, i === 0 ? -4.39 : -4.07)
    root.name = name
    const model = part(root)
    model.scale.setScalar(0.034)
    const animate = i === 2 ? littleRex(model) : walker(model, i === 1)
    const shade = shadow(root, 0, 0.012, 0, i === 2 ? 0.34 : 0.5, 0.31)
    return {
      name,
      root,
      model,
      animate,
      shade,
      step: i,
      goal: i === 0 ? 2.41 : -0.89,
      pause: 0,
      held: false,
      vy: 0,
      face: 0,
    }
  })
  const point = new T.Vector3()
  const far = new T.Plane(new T.Vector3(0, 0, 1), 4.18)
  function hit(ray: T.Ray) {
    let found = -1,
      best = 0.24
    friends.forEach(({ root }, i) => {
      root.getWorldPosition(point)
      point.y += i === 2 ? 0.17 : 0.31
      const distance = ray.distanceToPoint(point)
      if (distance < best) {
        best = distance
        found = i
      }
    })
    return found
  }
  function move(i: number, ray: T.Ray) {
    if (!ray.intersectPlane(far, point)) return
    const who = friends[i]
    who.root.position.x = T.MathUtils.clamp(point.x, -2.64, 2.64)
    who.root.position.y = T.MathUtils.clamp(point.y - meadow.position.y - 0.24, 0.19, 1.36)
  }
  function hold(i: number, held: boolean) {
    const who = friends[i]
    who.held = held
    who.vy = 0
    who.pause = held ? 0 : 0.8
    if (!held) who.root.position.y = Math.max(0.15, who.root.position.y)
  }
  function update(dt: number, time: number, xr: boolean, hover: number) {
    meadow.position.y = xr ? 1.48 : 1.01
    friends.forEach((who, i) => {
      const { root, model } = who
      const pos = root.position
      const floor = 0.05 - 0.021 * pos.x ** 2
      const watching = hover === i
      let speed = 0
      if (who.held) {
        who.face = 0
      } else if (pos.y > floor + 0.001) {
        who.vy -= dt * 5
        pos.y = Math.max(floor, pos.y + dt * who.vy)
      } else {
        pos.y = floor
        who.vy = 0
        who.pause = Math.max(0, who.pause - dt)
        if (i === 2) {
          const e = friends[1].root.position.x
          who.goal = T.MathUtils.clamp(e + (pos.x < e ? -0.47 : 0.47), -2.65, 2.65)
          if (Math.abs(e - who.goal) < 0.34) who.goal = e + (e > 0 ? -0.47 : 0.47)
        } else if (who.pause === 0 && Math.abs(who.goal - pos.x) < 0.04) {
          who.goal = (pos.x > 0 ? -1 : 1) * (0.92 + Math.random() * 1.58)
          who.pause = 0.65 + Math.random() * 1.35
        }
        if (!watching && !who.pause) {
          const pace = i === 2 ? 0.78 : i === 0 ? 0.35 : 0.29
          speed = T.MathUtils.clamp((who.goal - pos.x) * 4, -pace, pace)
          pos.x += speed * dt
        }
        who.face = Math.sign(speed) * (i === 2 ? 1.04 : 0.58)
      }
      root.rotation.y = T.MathUtils.damp(root.rotation.y, who.face, 7, dt)
      who.step += Math.abs(speed) * dt * 19
      const step = who.held ? Math.sin(time * 9) : Math.sin(who.step) * Math.min(1, Math.abs(speed) * 4)
      const wave = who.held || watching || who.pause > 0 ? 0.86 + 0.14 * Math.sin(time * 10) : 0
      model.position.y = 0.019 * Math.abs(step)
      model.rotation.z = who.held ? 0.12 * Math.sin(time * 7) : 0
      who.animate(step, wave)
      who.shade.position.y = floor - pos.y + 0.009
    })
  }
  return { friends, hit, hold, move, update }
}
