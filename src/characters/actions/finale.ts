import * as T from 'three'
import { group, bake, ball, box } from '../../arcade/common'

const ease = T.MathUtils.smoothstep
const { sin, cos, PI } = Math

// The cartoon face and angel costume follow the actor. The cloud bank
// stays in world space so the performer can fly into it and back out.
export function finale(stage: T.Group, body: T.Group, head: T.Group) {
  const face = group(head)
  const wings = group(body)
  const heaven = group(stage, 0, 1.057, -0.355)
  const halo = new T.Mesh(
    new T.TorusGeometry(0.179, 0.022, 8, 40),
    new T.MeshStandardMaterial({ color: '#ffc416', emissive: '#ab6200' }),
  )
  body.add(halo)
  const ink = '#251939'
  const feathers = [-1, 1].map((s) => {
    const eye = group(face, s * 0.091, 0.004, 0.209)
    eye.rotation.y = 0.34 * s
    for (const angle of [-0.785, 0.785]) box(eye, ink, 0, 0, 0, 0.026, 0.147, 0.022).rotation.z = angle
    const wing = group(wings, s * 0.093, 0.311, -0.056)
    for (let i = 0; i < 5; i++) {
      const plume = group(wing, s * (0.165 - 0.012 * i), 0.121 - i * 0.047, -0.03 + 0.012 * i)
      plume.rotation.z = s * (0.81 - i * 0.185)
      ball(plume, '#b8e3ff', s * 0.009, -0.012, 0, 0.224 - i * 0.02, 0.059, 0.034)
      ball(plume, '#fffef5', 0, 0, 0.014, 0.221 - i * 0.02, 0.058, 0.031)
    }
    ball(wing, '#fffef5', s * 0.107, 0, 0.042, 0.122, 0.114, 0.056)
    return { s, wing: bake(wing) }
  })
  ball(face, ink, 0, -0.103, 0.172, 0.072, 0.025, 0.013)
  ball(face, '#ff5080', 0.026, -0.14, 0.192, 0.039, 0.055, 0.014).rotation.z = 0.29
  box(face, '#b9325f', 0.02, -0.129, 0.207, 0.005, 0.039, 0.005).rotation.z = 0.29
  bake(face)
  const sky = group(heaven)
  for (let i = 0; i < 9; i++) {
    const ray = group(sky, 0, 0, -0.227)
    ray.rotation.z = (i - 4) * 0.36
    ball(ray, i % 2 ? '#ffdd4e' : '#fff398', 0, 0.23, 0, 0.048, i % 2 ? 0.16 : 0.21, 0.026)
  }
  ball(sky, '#ffda52', 0, 0.077, -0.195, 0.25, 0.242, 0.098)
  for (let i = -3; i <= 3; i++) {
    const h = 0.085 + 0.088 * Math.abs(cos(i * 1.1))
    ball(sky, '#bce5ff', i * 0.129, -0.026, 0.031, 0.147, h, 0.132)
    ball(sky, '#fffdf5', i * 0.129, 0.008, 0.058, 0.139, h, 0.137)
  }
  bake(sky)
  const stars = Array.from({ length: 6 }, (_, i) => {
    const star = group(
      heaven,
      (i % 2 ? 1 : -1) * (0.305 + 0.064 * Math.floor(i / 2)),
      0.18 - 0.133 * Math.floor(i / 2),
      0.18,
    )
    for (const a of [0, PI / 2]) ball(star, '#fff36c', 0, 0, 0, 0.013, 0.06, 0.014).rotation.z = a
    return bake(star)
  })
  function hide() {
    face.visible = wings.visible = halo.visible = heaven.visible = false
  }
  function play(p: number) {
    const crossed = p >= 0.064 && p < 0.32
    face.visible = crossed
    const down = ease(p, 0.094, 0.18) - ease(p, 0.28, 0.394)
    const wobble = sin(PI * ease(p, 0, 0.099))
    const tilt = 1.56 * down - 0.19 * wobble - 0.116 * sin(PI * ease(p, 0.18, 0.224))
    const flying = ease(p, 0.296, 0.39) - ease(p, 0.826, 0.94)
    const climb = ease(p, 0.4, 0.617) - ease(p, 0.698, 0.863)
    const through = ease(p, 0.559, 0.637) - ease(p, 0.666, 0.745)
    const landing = sin(PI * ease(p, 0.878, 0.945))
    const size = (1 - 0.414 * climb - 0.093 * landing) * (1 - through)
    const skyScale = ease(p, 0.422, 0.542) - ease(p, 0.737, 0.815)
    heaven.visible = skyScale > 0
    heaven.scale.setScalar(skyScale)
    stars.forEach((star, i) => {
      star.scale.setScalar(0.82 + 0.46 * sin(46 * p + i))
      star.rotation.z = p * 7 + i
    })
    wings.visible = halo.visible = flying > 0
    halo.position.set(0, 0.964 + 0.033 * sin(28 * p), 0)
    halo.scale.setScalar(flying)
    halo.rotation.set(PI / 2 + 0.211, 0, 0.14 * sin(24 * p), 'ZXY')
    for (const { s, wing } of feathers) {
      wing.scale.setScalar(flying)
      wing.rotation.z = s * (0.52 * sin(58 * p) - 0.1)
      wing.rotation.y = s * 0.31 * cos(58 * p)
    }
    return {
      crossed,
      tilt,
      flying,
      size,
      z: -0.545 * (ease(p, 0.553, 0.625) - ease(p, 0.666, 0.746)),
      x: 0.034 * down + climb * 0.084 * sin(24 * p),
      y: -0.144 * down + 0.115 * flying + 0.858 * climb + 0.028 * flying * sin(58 * p) + 0.093 * landing,
    }
  }
  hide()
  return { play, hide }
}
