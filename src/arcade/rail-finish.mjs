import * as T from 'three'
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
      const sun = 16 * Math.exp(-((u - 0.38) ** 2 + (v - 0.708) ** 2) * 3500)
      const horizon = 0.83 * Math.exp(-((v - 0.54) ** 2) * 56)
      const field = 0.09 + 0.034 * Math.sin(53 * u + 8 * v) + 0.019 * Math.cos(112 * u)
      const rgb =
        v < 0.49
          ? [field * 0.93, field, field * 0.69]
          : [0.11 + horizon + sun, 0.26 + horizon + 0.94 * sun, 0.6 + horizon + 0.78 * sun]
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
export function saloonLight(material, lamps) {
  material.customProgramCacheKey = () => 'teak-lamp'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lamps = lamps
    shader.vertexShader =
      'varying vec3 saloon;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n saloon=position;')
    shader.fragmentShader =
      'uniform float lamps; varying vec3 saloon;\n' +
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
     float beam=abs(p.z-.42*saloon.x-.29*saloon.y);
     float window=smoothstep(1.05,1.29,beam)*(1.-smoothstep(3.05,3.39,beam));
     window*=1.-smoothstep(1.12,1.56,p.y);
     float drape=smoothstep(.01,.13,abs(sin(beam*3.42)));
     outgoingLight=outgoingLight*(vec3(.76,.70,.62)+pool+window*drape*vec3(.36,.34,.25))*occlusion + .048*pool;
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
