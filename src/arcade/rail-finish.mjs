import * as T from 'three'
import { grade } from './rail-light.mjs'
import { rng, tex } from './rail-study.mjs'

// A small linear radiance map for the engine's curved paint and polished
// fittings. The horizon, skylight and sun are generated in floating point.
export function skyReflection() {
  const w = 256,
    h = 128,
    data = new Uint16Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = y / h,
        u = x / w
      const sun = 21 * Math.exp(-((u - 0.394) ** 2 + (v - 0.816) ** 2) * 2600)
      const horizon = 0.83 * Math.exp(-((v - 0.54) ** 2) * 56)
      const canopy = 0.482 + 0.037 * Math.sin(38 * u) + 0.027 * Math.sin(86 * u) + 0.016 * Math.cos(215 * u)
      const field = 0.039 + 0.025 * Math.sin(56 * u + 17 * v) + 0.015 * Math.cos(113 * u)
      const clouds = 0.19 * Math.max(0, Math.sin(49 * u + 14 * v) + Math.cos(83 * v - 22 * u))
      const rgb =
        v < canopy
          ? [field * 0.89, field * 1.17, field * 0.64]
          : [
              0.046 + clouds + horizon + sun,
              0.166 + clouds + horizon + 0.94 * sun,
              0.41 + clouds + horizon + 0.78 * sun,
            ]
      const at = (y * w + x) * 4
      for (let i = 0; i < 4; i++) data[at + i] = T.DataUtils.toHalfFloat(rgb[i] ?? 1)
    }
  const sky = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  sky.mapping = T.EquirectangularReflectionMapping
  sky.minFilter = sky.magFilter = T.LinearFilter
  sky.needsUpdate = true
  return sky
}

// Derive a shallow tangent-space normal from the same grain used for
// varnish. Wrap the sample at each edge so repeated panels don't split.
export function grainNormal(map) {
  const canvas = map.image,
    w = canvas.width,
    h = canvas.height
  const source = canvas.getContext('2d').getImageData(0, 0, w, h).data
  const sample = (x, y) => source[(((y + h) % h) * w + ((x + w) % w)) * 4 + 1]
  return tex(
    w,
    h,
    (g) => {
      const result = g.createImageData(w, h)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4
          result.data[i] = 128 + sample(x - 1, y) - sample(x + 1, y)
          result.data[i + 1] = 128 + sample(x, y - 1) - sample(x, y + 1)
          result.data[i + 2] = 255
          result.data[i + 3] = 255
        }
      g.putImageData(result, 0, 0)
    },
    { srgb: false },
  )
}

// Use local coordinates for soft, stable contact shadows and pools of warm
// light. They move with the coach, with no shadow pass per lamp or per eye.
export function saloonLight(material, lamps, light) {
  material.customProgramCacheKey = () => 'teak-lamp'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lamps = lamps
    shader.uniforms.daylight = light
    shader.vertexShader =
      'varying vec3 saloon;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n saloon=position;')
    shader.fragmentShader =
      'uniform float lamps,daylight; varying vec3 saloon;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec3 p=abs(saloon);
     float foot=1.-smoothstep(.44,.92,p.y);
     float seat=1.-smoothstep(.23,.56,abs(abs(p.z-2.265)-.675));
     float edge=smoothstep(.18,.39,p.x);
     float corners=1.-smoothstep(.0,.15,abs(p.x-.996));
     float occlusion=1.-foot*(.16+edge*(.28+.33*seat))-.15*corners;
     float lightZ=min(abs(p.z-2.265),min(abs(p.z-.95),abs(p.z-3.62)));
     vec3 bulb=vec3(p.xy,lightZ)-vec3(.0,2.09,.0);
     vec3 table=p-vec3(.86,1.19,2.265);
     float lamp=.84*exp(-dot(table,table)*6.)+.62*exp(-dot(bulb,bulb)*2.8);
     vec3 pool=vec3(1.,.61,.237)*lamp*lamps;
     // Project the sun through the glazing and its vertical dividers.
     float depth=saloon.x+1.;
     float frame=abs(saloon.z+.42*depth);
     float high=p.y+.73*depth;
     float window=smoothstep(.84,1.03,frame)*(1.-smoothstep(3.54,3.71,frame));
     window*=smoothstep(.97,1.115,high)*(1.-smoothstep(1.52,1.65,high));
     window*=smoothstep(.05,.19,abs(sin((frame-.88)*3.42)));
     float under=1.-smoothstep(.01,.39,abs(p.z-2.265));
     float tableShadow=under*smoothstep(.22,.45,p.x)*(1.-smoothstep(.68,.91,p.y));
     float stem=length(p.xz-vec2(.86,2.265));
     float baseShadow=(1.-smoothstep(.03,.132,stem))*(1.-smoothstep(.0,.062,abs(p.y-.95)));
     occlusion*=1.-.42*tableShadow-.69*baseShadow;
     occlusion*=1.-.24*edge*(1.-smoothstep(.02,.13,abs(p.y-1.709)));
     vec3 sun=vec3(1.02,.81,.46)*window*daylight;
     vec3 shade=vec3(.51,.51,.515)+.055*daylight;
     outgoingLight=outgoingLight*(shade+pool+sun)*occlusion+.041*pool+sun*.036;
     ${grade}
     #include <opaque_fragment>
   `,
      )
  }
  return material
}

// The stock is close enough to the ballast to cast a broad, nearly fixed
// penumbra. Keep it below the wheel treads and above the sleepers.
export function groundShadows(train) {
  const r = rng(19)
  const map = tex(
    128,
    256,
    (ctx, w, h) => {
      const im = ctx.createImageData(w, h)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const dx = Math.abs((2 * x) / w - 1),
            dy = Math.abs((2 * y) / h - 1)
          const core = (1 - dx ** 3) * (1 - dy ** 10)
          im.data[(y * w + x) * 4 + 3] = Math.max(0, core * (169 + 16 * r()))
        }
      ctx.putImageData(im, 0, 0)
    },
    { srgb: false },
  )
  const mat = new T.MeshBasicMaterial({ map, transparent: true, color: 0x100d09, depthWrite: false })
  const plane = new T.PlaneGeometry(3.75, 10.1)
  const shadows = train.map((car, i) => {
    const m = new T.Mesh(plane, mat)
    m.rotation.x = -Math.PI / 2
    m.position.set(0.09, -0.205, i === 0 ? -2.58 : 0)
    if (i === 0) m.scale.y = 1.58
    car.add(m)
    return m
  })
  return (on) => {
    for (const m of shadows) m.visible = on
  }
}

// The grate sits just inside the firehole. Coal cools to charcoal on its
// exposed ridges, leaving hot seams underneath. A single mesh carries the bed.
export function fireBed(loco, z, uniforms) {
  const r = rng(144)
  const vertices = [],
    colours = []
  const lump = new T.IcosahedronGeometry(1, 0)
  const p = new T.Vector3()
  for (let row = 0; row < 9; row++)
    for (let col = -6; col <= 6; col++) {
      const x = (col + r() * 0.5) * 0.097,
        y = 1.811 + r() * 0.068 + row * 0.006,
        depth = 0.18 + row * 0.092 + r() * 0.053
      const radius = 0.052 + r() * 0.041,
        spin = r() * 6,
        heat = 0.28 + r() * 0.72
      for (let j = 0; j < lump.attributes.position.count; j++) {
        p.fromBufferAttribute(lump.attributes.position, j).applyAxisAngle(T.Object3D.DEFAULT_UP, spin)
        vertices.push(x + p.x * radius, y + p.y * radius * 0.79, depth + p.z * radius)
        const hot = Math.pow(1 - Math.max(0, p.y * 0.92), 4) * heat
        colours.push(0.009 + hot * 0.94, 0.004 + hot * 0.086, 0.003 + hot * 0.006)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  const bed = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      vertexColors: true,
      vertexShader: `varying vec3 coal;
   uniform float t,heat;
   void main(){
     float breathe=.87+.19*sin(t*5.7+position.x*37.+position.z*11.);
     coal=color*heat*heat*breathe;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
      fragmentShader: `varying vec3 coal;
   void main(){
     gl_FragColor=vec4(coal,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
    }),
  )
  bed.position.z = z
  loco.add(bed)
  // Use tiny triangles so the sparks have perspective in each eye. Heat from
  // a shovelful lifts more of them above the grate for the next few seconds.
  const motes = [],
    param = []
  for (let i = 0; i < 68; i++) {
    const seed = [r(), r(), r()]
    for (const x of [-1, 1, 0]) {
      motes.push(x * 0.0029, x ? 0 : 0.011 + r() * 0.014, 0)
      param.push(...seed)
    }
  }
  const sparks = new T.BufferGeometry()
  sparks.setAttribute('position', new T.Float32BufferAttribute(motes, 3))
  sparks.setAttribute('seed', new T.Float32BufferAttribute(param, 3))
  const mesh = new T.Mesh(
    sparks,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 seed;
    uniform float t,stoked;
    varying float light;
    void main(){
      float age=fract(t*(.48+seed.y*.97)+seed.z);
      vec3 p=position+vec3((seed.x-.5)*.87+.037*sin(age*12.+seed.z*36.),1.91+age*(.63+.5*seed.z),.083+.28*seed.y+.47*age);
      light=(1.-age)*smoothstep(.0,.08,age)*step(seed.z,.23+stoked*.77);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `varying float light;
     void main(){
       gl_FragColor=vec4(1.,.73,.24,light);
       #include <colorspace_fragment>
     }`,
    }),
  )
  mesh.position.z = z
  mesh.frustumCulled = false
  loco.add(mesh)
}

// Shade the body in source-model coordinates. Apply the treatment to the
// static shell only. Moving rods, gauge hands and wheels share its finishes.
export function locomotiveLight(mesh, fire, lining = '') {
  const shell = mesh.material.clone()
  mesh.material = shell
  shell.customProgramCacheKey = () => lining ? 'pacific-lined' : 'pacific-body'
  shell.onBeforeCompile = (shader) => {
    shader.uniforms.firePower = fire
    if (lining) shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + lining)
    shader.vertexShader =
      'varying vec3 shellPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n shellPoint=position;')
    shader.fragmentShader =
      'varying vec3 shellPoint; uniform float firePower;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec3 q=shellPoint;
     float side=abs(q.x);
     float inside=(1.-smoothstep(-4.645,-4.60,q.z))*(1.-smoothstep(1.33,1.36,side))*smoothstep(1.45,1.57,q.y);
     float skirt=1.-smoothstep(.87,2.74,q.y);
     float boiler=1.-smoothstep(.76,1.23,side);
     outgoingLight*=mix(vec3(1.04,1.,.91),vec3(.44,.49,.51),skirt*(.52+.43*boiler));
     vec3 d=q-vec3(0.,2.08,-4.85);
     float spill=exp(-dot(d,d)*2.63)*firePower;
     float rim=exp(-abs(length(d.xy*vec2(1.,1.41))-.3)*18.);
     float foot=smoothstep(1.46,1.8,q.y);
     float corner=1.-.44*smoothstep(.68,1.17,side)*(1.-smoothstep(.0,.32,abs(q.z+4.66)));
     float under=1.-.35*smoothstep(3.13,3.89,q.y);
     float pane=1.-smoothstep(.26,.32,abs(q.z+.89*q.y+3.95));
     vec3 glow=vec3(1.,.197,.023)*spill*(.195+.32*rim);
     vec3 indirect=vec3(.58,.56,.52)*corner*under*(.67+.33*foot);
     outgoingLight=mix(outgoingLight,outgoingLight*(indirect+vec3(.39,.3,.18)*pane)+glow,inside);
     ${grade}
     #include <opaque_fragment>
   `,
      )
  }
}

// Integrate the length of the view ray inside a sunlit window volume.
// In sheared coordinates it is just a box. The exit face is depth tested,
// so solid furniture and the hull can hide the shaft without a screen pass.
export function windowLight(light) {
  const geo = new T.BoxGeometry(1.42, 0.52, 2.67)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    p.setXYZ(i, x, p.getY(i) - 0.73 * x, p.getZ(i) - 0.42 * x)
  }
  const mat = new T.ShaderMaterial({
    uniforms: { daylight: light },
    depthWrite: false,
    transparent: true,
    side: T.BackSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec3 at,eye;
      vec3 shear(vec3 p){return p+vec3(0.,.73,.42)*p.x;}
      void main(){
        at=shear(position);
        eye=shear(inverse(modelViewMatrix)[3].xyz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec3 at,eye; uniform float daylight;
      void main(){
        vec3 ray=normalize(at-eye);
        vec3 extent=vec3(.71,.26,1.335);
        vec3 enter=(-sign(ray)*extent-eye)/(ray+vec3(.00001));
        float start=max(0.,max(max(enter.x,enter.y),enter.z));
        float path=max(0.,length(at-eye)-start);
        vec3 centre=at-ray*.5*path;
        float gap=smoothstep(.05,.39,abs(sin((centre.z+1.34)*3.52)));
        float soft=1.-smoothstep(.12,.26,abs(centre.y));
        float intensity=.081*min(1.,path)*(.34+.66*gap)*soft*(.71-centre.x);
        gl_FragColor=vec4(1.,.83,.55,intensity*daylight);
        #include <colorspace_fragment>
      }`,
  })
  const beams = new T.Group()
  for (const side of [-1, 1]) {
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(-0.235, 0.824, 2.24 * side - 0.299)
    beams.add(mesh)
  }
  return beams
}
