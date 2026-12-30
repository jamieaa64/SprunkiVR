import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { finish } from './arcade/idle-work'
import { slots } from './mix.mjs'

import { shape } from './shape'
const cylinder = new T.CylinderGeometry(1, 1, 1, 32)
const canvas = document.createElement('canvas')
canvas.width = canvas.height = 128
const context = canvas.getContext('2d')!
const fade = context.createRadialGradient(64, 64, 0, 64, 64, 64)
fade.addColorStop(0, 'rgba(255,255,255,.55)')
fade.addColorStop(0.63, 'rgba(255,255,255,.28)')
fade.addColorStop(1, 'rgba(255,255,255,0)')
context.fillStyle = fade
context.fillRect(0, 0, 128, 128)
const shadowMat = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(canvas),
  color: 0x253a43,
  transparent: true,
  depthWrite: false,
})
const plane = new T.PlaneGeometry()
export function shadowInstances(count: number) {
  return new T.InstancedMesh(plane, shadowMat, count)
}
export function shadow(parent: T.Object3D, x: number, y: number, z: number, w: number, d: number) {
  const shade = new T.Mesh(plane, shadowMat)
  shade.scale.set(w, d, 1)
  shade.position.set(x, y, z)
  shade.rotation.x = -Math.PI / 2
  parent.add(shade)
  return shade
}

// Batch static scenery into one draw for the two headset views.
function* batch(group: T.Group) {
  group.updateMatrixWorld()
  const parts: T.BufferGeometry[] = []
  for (const child of group.children) {
    const mesh = child as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
    const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
    const rgb = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) mesh.material.color.toArray(rgb, i)
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    parts.push(geo)
    if (parts.length % 64 === 0) yield
  }
  yield
  return new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
}

const ink = '#221d36'

export function meadowSymbol(heart: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  ctx.strokeStyle = ink
  ctx.lineWidth = 7
  ctx.fillStyle = heart ? '#ff5487' : '#fffef4'
  ctx.beginPath()
  if (heart) {
    ctx.moveTo(64, 112)
    ctx.bezierCurveTo(-40, 42, 34, -5, 64, 38)
    ctx.bezierCurveTo(94, -5, 168, 42, 64, 112)
  } else {
    ctx.roundRect(6, 25, 116, 70, 32)
    ctx.moveTo(42, 91)
    ctx.lineTo(38, 111)
    ctx.lineTo(65, 93)
  }
  ctx.fill()
  ctx.stroke()
  if (!heart)
    for (const x of [36, 64, 92]) {
      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.arc(x, 60, 8, 0, Math.PI * 2)
      ctx.fill()
    }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  return new T.SpriteMaterial({ map: texture, depthWrite: false })
}

export function meadow(scene: T.Scene) {
  return finish(buildMeadow(scene))
}

export function* buildMeadow(scene?: T.Scene) {
  const daylight = new T.Group()
  // Arcade tables already have their own lights, camera and background.
  if (scene) {
    scene.background = new T.Color('#93dcff')
    scene.fog = new T.FogExp2('#d5f7ff', 0.048)
    scene.add(daylight)
  }
  const sky = new T.SphereGeometry(55, 36, 72)
  const colors = []
  for (let i = 0; i < sky.attributes.position.count; i++) {
    const y = sky.attributes.position.getY(i) / 55
    const c = new T.Color('#d7faff').lerp(
      new T.Color('#48baff'),
      T.MathUtils.smoothstep(y, -0.21, -0.015),
    )
    colors.push(c.r, c.g, c.b)
  }
  sky.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  daylight.add(
    new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false })),
  )
  if (scene) {
    const sun = new T.DirectionalLight('#fff1da', 2.05)
    sun.position.set(-4, 8, 5)
    const rim = new T.DirectionalLight('#fff6cf', 1.35)
    rim.position.set(3, 4, -5)
    daylight.add(sun, rim, new T.HemisphereLight('#fffaff', '#ffe9e1', 1.64))
  }

  yield
  const garden = new T.Group()
  const hill = new T.SphereGeometry(1, 16, 12)
  const puff = new T.SphereGeometry(1, 12, 8)
  const petal = new T.SphereGeometry(1, 6, 4)
  function blob(color: string, x: number, y: number, z: number, w: number, h = w, d = w) {
    return shape(garden, color, x, y, z, w, h, d, w < 0.12 ? petal : w < 1 ? puff : hill)
  }
  let seed = 52
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  // Rounded mountains, fluffy clouds and tree canopies surround the stage.
  for (let i = 0; i < 26; i++) {
    const angle = (i * Math.PI) / 13
    const x = Math.sin(angle),
      z = -Math.cos(angle)
    // Keep the open side clear for Hop's fixed camera on tall screens.
    if (!scene && z > 0.35) continue
    blob(i % 2 ? '#62c9b4' : '#59b8af', x * 13, -2.74, z * 13, 3.7, 2.85 + random() * 0.38)
    blob(i % 2 ? '#78cf60' : '#a3db52', x * 8, -2.55, z * 8, 2.85, 2.54 + random() * 0.72)
    const y = i === 1 || i === 25 ? 1.32 : 2.4 + random() * 1.4
    for (let j = -1; j <= 1; j++)
      blob('#ffffff', x * 10 + j * 0.56, y, z * 10, 0.71, j === 0 ? 0.43 : 0.26, 0.5)
  }
  blob('#8dda53', 0, -0.55, -2, 11, 1.06, 7.5)
  for (const side of [-1, 1]) {
    blob('#87d654', side * 2.4, -1.41, -5.8, 2.5, 2.21, 1.6)
    blob('#6dc358', side * 3, -1.3, -6.9, 2.3, 2.44, 1.7)
    for (let i = 0; i < 8; i++) {
      const x = side * (1.28 + random() * 1.8)
      const y = 0.69 + random() * 0.28
      blob(i % 2 ? '#53b764' : '#86d34e', x, y, -5.55, 0.29, 0.36 + random() * 0.24, 0.29)
    }
  }
  yield
  seed = 210
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = side * (3.2 + random() * 0.72)
      const z = -5.4 + i * 1.42
      const h = 1.8 + random() * 0.7
      blob('#ab6945', x, 0.65, z, 0.15, 1, 0.15)
      blob(i % 2 ? '#38ae63' : '#6ccd42', x, h - 0.2, z, 0.66, 0.94, 0.65)
      blob('#88d949', x + side * 0.37, h - 0.38, z, 0.56, 0.62, 0.6)
      blob('#48b953', x - side * 0.4, h - 0.57, z, 0.48, 0.51, 0.47)
      for (let j = 0; j < 7; j++)
        blob(
          j % 2 ? '#4abc59' : '#64cc44',
          x + random() - (scene ? 1 : 0.25),
          0.54,
          z + random(),
          0.51,
          0.3 + random() * 0.4,
        )
    }
  }
  seed = 683
  for (let i = 0; i < 165; i++) {
    if (i % 28 === 0) yield
    const x = (random() - 0.5) * 7
    const z = random() * 5.5 - 4.5
    if (Math.abs(x) < 1.8 && z < -0.16) continue
    const y = -0.55 + 1.06 * Math.sqrt(1 - (x / 11) ** 2 - ((z + 2) / 7.5) ** 2)
    const r = 0.018 + random() * 0.032
    if (i % 4 === 0) {
      const color = ['#ffffff', '#ffabbb', '#ffeb5f'][i % 3]
      for (let j = 0; j < 5; j++) {
        const angle = (j * 2 * Math.PI) / 5
        blob(
          color,
          x + Math.sin(angle) * r * 1.28,
          y + 0.09 + Math.cos(angle) * r,
          z,
          r,
          r,
          0.65 * r,
        )
      }
      blob('#ffab24', x, y + 0.09, z + r, r * 0.82)
    } else {
      for (let j = -1; j <= 1; j++)
        blob(
          i % 2 ? '#b1eb5a' : '#58b845',
          x + j * r,
          y,
          z,
          0.018,
          r * (j === 0 ? 2.1 : 1.6),
          0.022,
        ).rotation.z = -j * 0.5
    }
  }
  yield
  daylight.add(yield* batch(garden))
  return daylight
}

// Meshes created by shape share materials across the stage and the arcade.
// Swap references so night colours never leak into a daytime character.
export function finishes() {
  const swaps: ((night: boolean) => void)[] = []
  function paint(mesh: ReturnType<typeof shape>, color: string, emission = '#000000') {
    const day = mesh.material
    const dark = new T.MeshStandardMaterial({ color, emissive: emission, roughness: 0.65 })
    swaps.push((night) => {
      mesh.material = night ? dark : day
    })
  }
  return { paint, setNight: (night: boolean) => swaps.forEach((apply) => apply(night)) }
}

export function stage(scene: T.Scene) {
  const row = new T.Group()
  scene.add(row)
  const grass = new T.Group()
  row.add(grass)
  const { paint, setNight } = finishes()
  row.position.set(0, 1.06, -2.45)
  // A layered stage with a grass lip and a recessed wooden fascia.
  function deck(color: string, y: number, w: number, h: number, d: number) {
    shape(grass, color, 0, y, 0.05, 1, 1, 1, new RoundedBoxGeometry(w, h, d, 3, 0.075))
  }
  deck('#9d5032', -0.59, 4.32, 0.64, 0.87)
  deck('#eb9053', -0.38, 4.38, 0.29, 0.9)
  deck('#4eac48', -0.26, 4.46, 0.15, 0.96)
  deck('#a4dc55', -0.213, 4.49, 0.105, 0.98)
  const pods = Array.from({ length: slots }, (_, i) => {
    const pod = new T.Group()
    pod.position.set((i - 3) * 0.565, 0, (i - 3) ** 2 * 0.011)
    row.add(pod)
    shadow(pod, 0, -0.158, 0, 0.74, 0.7)
    paint(shape(pod, '#358879', 0, -0.132, 0, 0.257, 0.098, 0.257, cylinder), '#23142e')
    const trim = shape(pod, '#71e3bf', 0, -0.094, 0, 0.262, 0.068, 0.262, cylinder)
    paint(shape(pod, '#fff7db', 0, -0.048, 0, 0.265, 0.072, 0.265, cylinder), '#543c59')
    paint(shape(pod, '#fffbeb', 0, -0.014, 0, 0.263, 0.042, 0.263), '#826079')
    trim.material = trim.material.clone()
    const marker = new T.Group()
    marker.position.y = 0.195
    pod.add(marker)
    const cap = new T.CapsuleGeometry(0.024, 0.088, 6, 12)
    for (let k = 0; k < 2; k++) {
      shape(marker, '#ffffff', 0, 0, 0, 1, 1, 1, cap).rotation.z = (Math.PI * k) / 2
      const edge = shape(marker, '#398d80', 0, -0.009, -0.01, 1.14, 1.1, 1, cap)
      edge.rotation.z = (Math.PI * k) / 2
      paint(edge, '#8b2044', '#690811')
    }
    const ring = new T.Mesh(
      new T.TorusGeometry(0.246, 0.016, 8, 48),
      new T.MeshBasicMaterial({ color: '#fff955' }),
    )
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.01
    pod.add(ring)
    const shade = shadow(pod, 0, 0.031, 0, 0.46, 0.42)
    return { pod, marker, ring, trim, shade }
  })
  return {
    row,
    pods,
    setNight(night: boolean) {
      grass.visible = !night
      setNight(night)
    },
  }
}
