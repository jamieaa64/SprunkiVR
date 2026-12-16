import * as T from 'three'
import { ball, group } from './common'

export const servingTime = 2.67
const bites = [0.88, 1.36, 1.84, 2.32]

// Work in the treat's own coordinates so the same scalloped bite removes
// sponge, raised icing and any sweets on it, even in a moving VR hand.
export function eating(parent: T.Group, crunch: () => void) {
  const root = group(parent),
    food = group(root)
  root.name = 'Snack'
  root.visible = false
  const inverse = { value: new T.Matrix4() },
    cut = { value: 0 }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.treatSpace = inverse
    shader.uniforms.biteCount = cut
    shader.vertexShader =
      'uniform mat4 treatSpace; varying vec3 crumb;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
     crumb=(treatSpace*modelMatrix*vec4(position,1.)).xyz;`,
      )
    shader.fragmentShader =
      'uniform float biteCount; varying vec3 crumb;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
     float line=-1.06 + biteCount*.51 + .055*cos(crumb.z*16.) + crumb.y*.12;
     if(biteCount>.5 && crumb.x < line)discard;`,
      )
  }
  const flakes = Array.from({ length: 10 }, (_, i) =>
    ball(root, i % 2 ? '#ffb542' : '#ffe594', 0, 0, 0, 0.062),
  )
  let count = 0
  function start(treat: T.Group) {
    food.clear()
    const copy = treat.clone()
    copy.position.set(0, 0, 0)
    copy.rotation.set(0, 0, 0)
    copy.scale.setScalar(1)
    copy.visible = true
    copy.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      node.material = mat
      node.onBeforeRender = () => {
        inverse.value.copy(root.matrixWorld).invert()
      }
    })
    food.add(copy)
    root.visible = food.visible = true
    count = cut.value = 0
    update(0)
  }
  function update(t: number) {
    if (t >= servingTime) {
      root.visible = false
      food.clear()
      return 0
    }
    if (t >= bites[count]) {
      count++
      cut.value = count
      crunch()
    }
    const dt = t - bites[count - 1]
    food.visible = count < bites.length
    const chomp = count ? Math.max(0, 1 - dt / 0.29) : 0
    flakes.forEach((m, i) => {
      m.visible = chomp > 0
      if (!m.visible) return
      const a = i * 2.4
      m.position.set(
        -1.15 + count * 0.48 + dt * 2.4 * Math.sin(a),
        0.63 + dt * (2 + i * 0.22) - dt * dt * 13,
        dt * 3 * Math.cos(a),
      )
      m.scale.setScalar(0.069 * chomp)
    })
    return chomp
  }
  return { root, start, update }
}
