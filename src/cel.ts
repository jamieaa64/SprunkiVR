import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The miniatures are modelled in millimetres. Bake accessory transforms and colours
// into the geometry once, leaving just the moving joints on the scene graph.
export function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// Use the same world-space key as the meadow. A narrow transition between
// paint bands keeps the terminator stable when a visitor moves in either eye.
const twilight = { value: 0 }
export function visitorLight(dark: boolean) {
  twilight.value = dark ? 1 : 0
}

function paint(map?: T.Texture) {
  return new T.ShaderMaterial({
    vertexColors: !map,
    defines: map ? { PORTRAIT: 1 } : {},
    uniforms: { portrait: { value: map ?? null }, twilight },
    vertexShader: `
      varying vec3 n;
      varying vec3 pigment;
      varying float facing;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        n = normalize(mat3(modelMatrix) * normal);
        facing = dot(normalize(normalMatrix * normal), normalize(-p.xyz));
        #ifdef PORTRAIT
          pigment = vec3(uv, 0.);
        #else
          pigment = color;
        #endif
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      varying vec3 n;
      varying vec3 pigment;
      varying float facing;
      uniform sampler2D portrait;
      uniform float twilight;
      void main() {
        vec3 unit = normalize(n);
        float light = dot(unit, normalize(vec3(-4., 8., 5.)));
        float width = max(.024, fwidth(light) * .55);
        vec3 shade = mix(vec3(.49,.36,.51), vec3(.79,.68,.73), smoothstep(-.27-width,-.27+width,light));
        shade = mix(shade, vec3(1.04,1.,.96), smoothstep(.17-width,.17+width,light));
        #ifdef PORTRAIT
          vec3 base = texture2D(portrait, pigment.xy).rgb;
          shade = mix(vec3(1.), shade, .58);
        #else
          vec3 base = pigment;
        #endif
        vec3 rgb = base * shade;
        rgb += vec3(1.,.81,.45) * .085 * smoothstep(.82-width,.82+width,light);
        float rim = smoothstep(.59,.78,dot(unit,normalize(vec3(3.,4.,-5.))));
        rgb += vec3(1.,.8,.42) * .23 * rim * (1.-smoothstep(.2,.48,facing));
        rgb *= mix(vec3(1.), vec3(.94,.7,.86), twilight);
        rgb += vec3(.74,.035,.066) * twilight * rim * (1. - smoothstep(.25,.68,facing));
        rgb *= mix(.35, 1., smoothstep(.06,.19,facing));
        gl_FragColor = vec4(rgb, 1.);
        #include <colorspace_fragment>
      }
    `,
  })
}

const cel = paint()
type Ring = [y: number, halfWidth: number, halfDepth: number, x?: number, z?: number]
type Point = [x: number, y: number, z: number, radius: number]

// Each row is a closed cross-section, ordered from bottom to top.
function surface(rows: number, sides: number, vertex: (row: number, angle: number) => number[]) {
  const positions: number[] = [],
    indices: number[] = []
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < sides; i++) {
      positions.push(...vertex(r, (i * 2 * Math.PI) / sides))
      if (r === 0) continue
      const a = (r - 1) * sides + i
      const b = (r - 1) * sides + ((i + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  // Keep the end faces' normals separate from the smooth sides of the mesh.
  const bottom = rows * sides,
    top = bottom + sides
  positions.push(...positions.slice(0, sides * 3), ...positions.slice(-sides * 3))
  for (let i = 1; i < sides - 1; i++)
    indices.push(bottom, bottom + i + 1, bottom + i, top, top + i, top + i + 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function loft(rows: Ring[], power: number, sides: number) {
  return surface(rows.length, sides, (r, a) => {
    const [y, w, d, x = 0, z = 0] = rows[r]
    const s = Math.sin(a),
      c = Math.cos(a)
    const k = (Math.abs(s) ** power + Math.abs(c) ** power) ** (-1 / power)
    return [x + w * s * k, y, z + d * c * k]
  })
}

export function portrait(parent: T.Group, rows: Ring[], frames: T.Texture[]) {
  const geometry = loft(rows, 2.35, 40)
  const uv: number[] = []
  const positions = geometry.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const u = positions.getZ(i) < 0 ? Math.sign(x) : x / 146
    uv.push(0.5 + 0.5 * u, 0.5 + positions.getY(i) / 288)
  }
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const material = paint(frames[0])
  parent.add(new T.Mesh(geometry, material))
  return (blink: boolean, speaking: boolean, expression = frames) => {
    material.uniforms.portrait.value = expression[Number(blink) + 2 * Number(speaking)]
  }
}

export class Piece {
  private parts: T.BufferGeometry[] = []

  protected add(tint: string, geo: T.BufferGeometry) {
    const color = new T.Color(tint)
    const rgb = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    geo.deleteAttribute('uv')
    this.parts.push(geo)
    return geo
  }

  form(tint: string, rows: Ring[], power = 2, sides = 16) {
    return this.add(tint, loft(rows, power, sides))
  }

  oval(
    tint: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
    turn = 0,
  ) {
    return this.add(
      tint,
      new T.SphereGeometry(1, 12, 8).scale(w, h, d).rotateZ(tilt).rotateY(turn).translate(x, y, z),
    )
  }

  // Tapered strokes are solid in profile too, including hair tips and jacket trim.
  sweep(tint: string, path: Point[], depth = 1, sides = 8) {
    const curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const count = (path.length - 1) * 3
    const rings = curve.getPoints(count).map((p, i) => {
      const t = i / count
      const tangent = curve.getTangent(t)
      const across = new T.Vector3(tangent.y, -tangent.x, 0).normalize()
      const front = new T.Vector3().crossVectors(across, tangent)
      const j = Math.min(path.length - 2, Math.floor(i / 3))
      const radius = T.MathUtils.lerp(path[j][3], path[j + 1][3], i / 3 - j)
      return { p, across, front, radius }
    })
    return this.add(
      tint,
      surface(count + 1, sides, (i, a) => {
        const { p, across, front, radius } = rings[i]
        return p
          .clone()
          .addScaledVector(across, radius * Math.sin(a))
          .addScaledVector(front, radius * depth * Math.cos(a))
          .toArray()
      }),
    )
  }

  finish(parent: T.Group, material: T.Material = cel) {
    const mesh = new T.Mesh(mergeGeometries(this.parts), material)
    parent.add(mesh)
    this.parts.length = 0
    return mesh
  }
}
