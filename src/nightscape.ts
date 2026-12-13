import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { joint } from './cel'
import { Sculpt, stone, glow } from './sculpt'

// The red horizon, black hills and three eyes are landmarks from the supplied
// Phase 2 backdrop. Place them at different depths for binocular parallax.
function horizon(world: T.Group) {
  const sky = new T.SphereGeometry(54, 48, 128)
  const colors: number[] = []
  const low = new T.Color('#ff5739'),
    red = new T.Color('#ce0820'),
    wine = new T.Color('#360015'),
    high = new T.Color('#09061a')
  const c = new T.Color()
  for (let i = 0; i < sky.attributes.position.count; i++) {
    const y = sky.attributes.position.getY(i) / 54
    c.copy(low).lerp(red, T.MathUtils.smoothstep(y, -0.32, -0.15))
    c.lerp(wine, T.MathUtils.smoothstep(y, -0.22, 0.07))
    c.lerp(high, T.MathUtils.smoothstep(y, 0.07, 0.46))
    colors.push(c.r, c.g, c.b)
  }
  sky.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  world.add(
    new T.Mesh(sky, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true, fog: false })),
  )
  const far = new Sculpt()
  for (let j = 0; j < 28; j++) {
    const a = (j * Math.PI) / 14
    const x = Math.sin(a),
      z = -Math.cos(a)
    const h = 0.5 + 0.5 * Math.cos(a * 11)
    far.oval(j % 2 ? '#54061e' : '#720d26', x * 14, -3.5, z * 14, 3.8, 3 + h * 0.8, 3.6)
    far.oval(j % 2 ? '#1e0c20' : '#170b1d', x * 10, -2.8, z * 10, 2.8, 2.7 + h * 0.63, 2.65)
    far.oval('#0b0715', x * 8, -2.1, -1 + z * 7, 2.2, 2.6 + h * 0.28, 1.57)
    if (j % 2) far.oval('#42091f', x * 11, 1.2 + h * 1.95, z * 11, 2.5, 0.067, 0.62)
  }
  far.finish(world, glow)
}

function watcher(parent: T.Group, x: number, y: number, z: number, k: number) {
  const cloud = joint(parent, x, y, z)
  cloud.rotation.y = Math.atan2(-x, 1 - z)
  const mass = new Sculpt()
  mass.oval('#650d23', 0, -0.08, -0.045, 0.78, 0.13, 0.32)
  for (let i = -2; i <= 2; i++) {
    mass.oval(
      '#100915',
      i * 0.235,
      0.084 - 0.048 * Math.abs(i),
      0,
      0.288,
      0.257 - 0.067 * Math.abs(i),
      0.21,
    )
  }
  mass.oval('#100915', 0, -0.067, 0.01, 0.86, 0.075, 0.18)
  mass.finish(cloud, glow)
  const lid = joint(cloud, 0, 0.073, 0.185)
  const eye = new Sculpt()
  eye.orb('#070512', 0, 0, 0, 0.338, 0.179, 0.13)
  eye.orb('#e7c4b9', 0, 0, 0.022, 0.297, 0.141, 0.13)
  eye.finish(lid, glow)
  const iris = joint(lid)
  const bead = new Sculpt()
  bead.orb('#511831', 0, 0, 0.113, 0.127, 0.143, 0.076)
  bead.orb('#090413', 0, 0, 0.151, 0.103, 0.119, 0.055)
  bead.oval('#ffffff', -0.043, 0.066, 0.202, 0.02, 0.028, 0.014)
  bead.oval('#fff5ea', 0.019, 0.058, 0.209, 0.008, 0.013, 0.008)
  bead.finish(iris, glow)
  return (t: number, xr: boolean) => {
    // Raise the three central eyes above the walkers on the taller XR bank.
    const overhead = xr && z < -7
    cloud.scale.setScalar(k * (overhead ? 1.35 : 1))
    cloud.position.y = y + 0.042 * Math.sin(t * 0.87 + x) + (overhead ? 1.09 : 0)
    cloud.position.x = x * (overhead ? 1.22 : 1) + 0.11 * Math.sin(t * 0.29 + x)
    const blink = Math.max(0, Math.cos(t * 0.78 + z * 3 + x)) ** 94
    lid.scale.y = 1 - 0.97 * blink
    iris.position.x = 0.077 * Math.sin(t * 0.55 + x * 0.4)
  }
}

// Taper the branches from the trunk to the last fork. Keep the middle of
// the bank clear even at the extremes of joystick travel.
function thorn(p: Sculpt, x: number, y: number, z: number, h: number, lean: number) {
  const wood = '#211127',
    bark = '#301833'
  const at = (u: number, v: number, w = 0): [number, number, number] => [
    x + h * lean * u,
    y + h * v,
    z + w * h,
  ]
  p.branch(wood, at(0, -0.04), at(0.07, 0.32), h * 0.093, h * 0.052)
  p.branch(wood, at(0.07, 0.305), at(-0.015, 0.61), h * 0.056, h * 0.034)
  p.branch(bark, at(-0.015, 0.6), at(0.11, 0.87), h * 0.036, h * 0.018)
  p.branch(bark, at(0.11, 0.86), at(0.07, 1.06), h * 0.019, 0)
  p.branch(bark, at(0.074, 0.79), at(0.24, 0.96, 0.025), h * 0.024, 0)
  for (const s of [-1, 1]) {
    const a = s < 0 ? 0.52 : 0.37
    p.branch(wood, at(0.04, a), at(s * 0.21, a + 0.128, 0.03), h * 0.049, h * 0.029)
    p.branch(wood, at(s * 0.21, a + 0.123, 0.03), at(s * 0.26, a + 0.33), h * 0.03, h * 0.011)
    p.branch(wood, at(s * 0.26, a + 0.32), at(s * 0.23, a + 0.46), h * 0.011, 0)
    p.branch(wood, at(s * 0.231, a + 0.21, 0.02), at(s * 0.39, a + 0.28), h * 0.022, 0)
    p.branch(wood, at(0, 0.1), at(0.13 * s, 0.01, 0.14), h * 0.048, 0)
  }
}
function valley(world: T.Group, random: () => number) {
  const p = new Sculpt(),
    fire = new Sculpt()
  p.orb('#21132a', 0, -0.66, -2, 11, 1.03, 7.9)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = s * (3.56 + random() * 0.91),
        z = -6.5 + i * 1.28
      p.oval(i % 2 ? '#30203a' : '#211329', x, 0.15, z, 0.91, 0.51, 0.87)
      thorn(p, x, 0.34, z, 1.41 + random() * 0.96, s * (i % 2 ? -1 : 1))
    }
    for (let i = 0; i < 13; i++) {
      const x = s * (2.74 + random() * 3.25),
        z = -6.9 - random() * 2.25
      p.oval('#1a0f23', x, 0.2, z, 1.12, 0.64 + random() * 0.4, 0.75)
      thorn(p, x, 0.6, z, 0.84 + random() * 0.91, s)
    }
    for (let i = 0; i < 100; i++) {
      const x = s * (1.98 + random() * 1.8),
        z = -5.7 + random() * 7.2
      const ground = -0.66 + 1.03 * Math.sqrt(1 - (x / 11) ** 2 - ((z + 2) / 7.9) ** 2)
      const h = 0.06 + random() ** 2 * 0.56
      p.branch(
        i % 2 ? '#44203b' : '#28162a',
        [x, ground - 0.04, z],
        [x + s * h * 0.21, ground + h, z],
        0.043 + h * 0.25,
        0.006,
        5,
      )
      if (i % 4 === 0) fire.oval('#e63d40', x, ground + h * 0.58, z + 0.039, 0.014, 0.019, 0.015)
    }
  }
  for (let i = 0; i < 86; i++) {
    const x = random() * 5 - 2.5,
      z = random() * 2.6 - 1.64
    p.oval(
      i % 2 ? '#311932' : '#171125',
      x,
      0.331,
      z,
      0.17 + random() * 0.17,
      0.025,
      0.09 + random() * 0.07,
    )
  }
  p.finish(world, stone)
  fire.finish(world, glow)
}

// A fracture branches as it crosses the stone, with a thin hot centre. It
// sits below the visitors' contact shadows, never coplanar with the path.
function crack(
  p: Sculpt,
  light: Sculpt,
  x: number,
  z: number,
  length: number,
  s: number,
  random: () => number,
) {
  for (let j = 0; j < 5; j++) {
    const nx = x + length * (random() - 0.5) * 0.46,
      nz = z + s * length * 0.2
    const w = 0.03 * (1 - j * 0.15)
    p.branch('#160c20', [x, -0.006, z], [nx, -0.006, nz], w, w * 0.8, 5)
    light.branch('#ff4144', [x, w - 0.003, z], [nx, w * 0.8 - 0.003, nz], w * 0.36, w * 0.29, 6)
    if (j === 2) {
      p.branch('#1c0a1d', [x, 0, z], [x + 0.139, 0, z - 0.05], 0.016, 0)
      light.branch('#ef283b', [x, 0.018, z], [x + 0.11, 0.005, z - 0.043], 0.006, 0)
    }
    x = nx
    z = nz
  }
}

function path(bank: T.Group, random: () => number) {
  const p = new Sculpt(),
    light = new Sculpt()
  p.solid('#231626', new RoundedBoxGeometry(6.16, 1.37, 2.62, 2, 0.19).translate(0, -0.79, 0))
  light.solid('#ed2844', new RoundedBoxGeometry(6.24, 0.14, 2.78, 2, 0.06).translate(0, -0.193, 0))
  p.solid('#46314e', new RoundedBoxGeometry(6.35, 0.183, 2.88, 3, 0.087).translate(0, -0.092, 0))
  // Stagger paving stones on a winding trail, leaving the walk plane level.
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.355,
      z = 0.39 * Math.sin(x * 1.72)
    for (const s of [-1, 1]) {
      const px = x + s * 0.06,
        pz = z + 0.181 * s
      const tile = new T.CylinderGeometry(0.21, 0.24, 0.05, 6)
      tile
        .scale(0.93, 1, 0.89)
        .rotateY(0.1 + random() * 0.35)
        .translate(px, -0.023 + random() * 0.003, pz)
      p.solid(['#775570', '#674565', '#5f415c'][i % 3], tile)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      crack(p, light, -2.82 + i * 0.68 + random() * 0.19, 1.327 * s, 0.31 + random() * 0.52, -s, random)
    }
    // A broken fence behind the walkers, beyond the last valid drop.
    for (let i = 0; i < 4; i++) {
      const x = s * (1.968 + 0.34 * i),
        h = 0.23 + random() * 0.23
      p.box('#321929', x, h / 2 - 0.018, -1.308, 0.078, h, 0.098, random() * 0.45 - 0.21)
      if (i !== 2)
        p.box(
          '#4a2133',
          x + 0.186 * s,
          0.156,
          -1.275,
          0.49,
          0.077,
          0.052,
          i === 1 ? 0.46 * s : -0.15 * s,
        )
    }
    for (let i = 0; i < 47; i++) {
      const x = (2.929 + random() * 0.13) * s,
        z = random() * 2.54 - 1.26
      const h = 0.075 + random() * 0.195
      p.branch('#2a142a', [x, -0.017, z], [x + (random() - 0.48) * 0.194, h, z], 0.03, 0, 5)
    }
  }
  for (let i = 0; i < 68; i++) {
    const x = random() * 5.8 - 2.9,
      z = random() * 2.59 - 1.295
    if (Math.abs(z - 0.39 * Math.sin(x * 1.72)) < 0.5) continue
    p.oval('#36223f', x, 0.002, z, 0.046, 0.006, 0.023)
  }
  p.finish(bank, stone)
  light.finish(bank, glow)
}
function dais(row: T.Group, random: () => number) {
  const p = new Sculpt(),
    light = new Sculpt()
  p.solid('#211426', new RoundedBoxGeometry(4.32, 0.71, 0.88, 2, 0.093).translate(0, -0.578, 0.05))
  light.solid('#e92946', new RoundedBoxGeometry(4.44, 0.067, 0.908, 2, 0.029).translate(0, -0.304, 0.05))
  p.solid('#44314c', new RoundedBoxGeometry(4.49, 0.123, 0.98, 3, 0.054).translate(0, -0.222, 0.05))
  for (let j = -10; j <= 10; j++) {
    const x = j * 0.207
    p.branch(
      j % 2 ? '#33172f' : '#412339',
      [x, -0.331, 0.381],
      [x + 0.05 * random(), -0.53 - random() * 0.445, 0.365],
      0.155,
      0.046,
      5,
    )
    if (j % 2) light.oval('#ff5940', x, -0.281, 0.509, 0.024, 0.041, 0.018)
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.565,
      z = i * i * 0.011
    const ring = new T.TorusGeometry(0.268, 0.009, 6, 38).rotateX(Math.PI * 0.5).translate(x, -0.11, z)
    light.solid('#ff6362', ring)
  }
  p.finish(row, stone)
  light.finish(row, glow)
}

export function nightscape(scene: T.Scene, row: T.Group, bank: T.Group) {
  const world = joint(scene),
    platform = joint(row),
    trail = joint(bank)
  let seed = 149
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  horizon(world)
  valley(world, random)
  path(trail, random)
  dais(platform, random)
  const eyes = [
    watcher(world, -1.66, 1.145, -7.38, 0.71),
    watcher(world, 0, 1.047, -7.64, 0.966),
    watcher(world, 1.68, 1.157, -7.3, 0.72),
    watcher(world, -6.92, 2.2, -3.43, 1.28),
    watcher(world, 6.92, 2.2, -3.43, 1.28),
  ]
  const key = new T.DirectionalLight('#fff2e8', 2.12),
    rim = new T.DirectionalLight('#ff383d', 4)
  key.position.set(-3, 6, 5)
  rim.position.set(1, 3, -4)
  world.add(key, rim, new T.HemisphereLight('#f7dfff', '#8062ab', 1.48))
  const sparks = new Sculpt()
  for (let i = 0; i < 112; i++) {
    const x = (i % 2 ? -1 : 1) * (2.04 + random() * 2.35)
    const y = random() * 2.8,
      z = -6.45 + random() * 7.13
    sparks.oval(i % 4 ? '#fa3434' : '#ffab60', x, y, z, 0.006, 0.006 + random() * 0.013, 0.006, 0.31)
  }
  const motes = sparks.finish(world, glow)
  // A second, distant layer comes into view when looking up or behind in VR.
  for (let i = 0; i < 165; i++) {
    const angle = random() * Math.PI * 2
    const distance = 7 + random() * 7
    const radius = 0.006 + random() * 0.015
    sparks.oval(
      i % 5 ? '#a32337' : '#f16155',
      Math.sin(angle) * distance,
      1.5 + random() * 9,
      Math.cos(angle) * distance,
      radius,
      radius * 1.7,
      radius,
      0.43,
    )
  }
  const embers = sparks.finish(world, glow)
  return {
    show(on: boolean) {
      world.visible = platform.visible = trail.visible = on
    },
    step(t: number, xr: boolean) {
      for (const eye of eyes) eye(t, xr)
      motes.position.set(0.095 * Math.sin(t * 0.74), 0.16 * Math.sin(t * 0.91), 0.046 * Math.sin(t))
      embers.rotation.y = 0.031 * t
      embers.position.y = 0.28 * Math.sin(t * 0.32)
      rim.intensity = 3.57 + Math.sin(t * 2.3) * 0.29
    },
  }
}
