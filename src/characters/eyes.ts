import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Both eyes share a draw and a continuous surface per eyeball. Carry the
// unscaled local direction through the head transform for the moving lids.
function pair() {
  const halves = [-1, 1].map((side) => {
    const eye = new T.SphereGeometry(1, 28, 18)
    const pos = eye.attributes.position
    const directions = new Float32Array(4 * pos.count)
    for (let i = 0; i < pos.count; i++) {
      directions.set([pos.getX(i), pos.getY(i), pos.getZ(i), side], i * 4)
    }
    eye.setAttribute('eyeDirection', new T.BufferAttribute(directions, 4))
    return eye
      .scale(0.078, 0.078, 0.043)
      .rotateY(side * 0.385)
      .translate(side * 0.085, 0.003, 0.16)
  })
  return mergeGeometries(halves)
}
const geometry = pair()

// Keep the stage lighting, fog and colour space of the rest of the head.
// The ink, sclera and lid boundaries are filtered at the current eye's
// pixel size, even when the viewer looks across the row at a shallow angle.
export class EyePaint extends T.MeshStandardMaterial {
  private readonly lid = new T.Vector3(1, 0, 0)
  private readonly pupil: T.Vector4
  private readonly resting: T.Vector2
  constructor(index: number, color: string) {
    super({ color, roughness: 0.66 })
    const pupil = new T.Vector4(
      Math.cos(index === 9 ? 0.89 : 0.73),
      Math.cos(index === 9 ? 0.59 : 0.73),
      index === 6 ? Math.cos(0.39) : index === 17 ? Math.cos(0.61) : 2,
      index === 7 ? 0.29 : -0.105,
    )
    this.pupil = pupil
    this.resting = new T.Vector2(pupil.x, pupil.y)
    this.onBeforeCompile = (shader) => {
      shader.uniforms.lid = { value: this.lid }
      shader.uniforms.pupil = { value: pupil }
      shader.uniforms.ink = { value: new T.Color('#0e0b15') }
      shader.uniforms.sclera = { value: new T.Color('#fffefa') }
      shader.vertexShader =
        `
        attribute vec4 eyeDirection;
        varying vec4 vEye;
      ` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vEye = eyeDirection;
      `,
        )
      shader.fragmentShader =
        `
        varying vec4 vEye;
        uniform vec3 lid, ink, sclera;
        uniform vec4 pupil;
        float coverage(float d) {
          float halfWidth = max(0.0001, 0.55 * fwidth(d));
          return smoothstep(-halfWidth, halfWidth, d);
        }
      ` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        vec3 direction = normalize(vEye.xyz);
        float front = dot(direction,normalize(vec3(pupil.w * vEye.w, 0., 1.)));
        float cutoff = vEye.w < 0. ? pupil.x : pupil.y;
        float dark = coverage(front - cutoff) * (1. - coverage(front - max(pupil.z, cutoff + 0.075)));
        float white = coverage(direction.z - 0.38) * (1. - dark);
        float edge = dot(direction.yz,lid.xy);
        float lower = lid.z * coverage(dot(direction.yz,vec2(-0.984,0.179)));
        vec3 iris = mix(ink,sclera,white * (1. - coverage(edge + 0.055)));
        vec3 lidPaint = mix(ink,diffuseColor.rgb,coverage(direction.z - 0.345));
        vec3 eyeColor = mix(iris,lidPaint,coverage(edge));
        diffuseColor.rgb = mix(eyeColor,ink,lower);
      `,
        )
    }
  }
  pose(angle: number, squint: boolean, startled = false) {
    this.pupil.x = startled ? 0.966 : this.resting.x
    this.pupil.y = startled ? 0.966 : this.resting.y
    this.lid.set(Math.cos(angle), Math.sin(angle), Number(squint))
  }
}

const lids: Record<number, string> = {
  5: '#00cc11',
  6: '#131217',
  18: '#ff00dd',
  19: '#0900cc',
}
export function eyes(head: T.Group, index: number, color: string) {
  const paint = new EyePaint(index, lids[index] ?? color)
  head.add(new T.Mesh(geometry, paint))
  return paint
}
