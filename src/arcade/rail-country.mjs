// Grass, stone, tree crowns and the sky shader adapted from the supplied
// interactive study. Reuse Rail's moving track and world origin.
import * as T from 'three'
import { downland, foliage, landMaterial, terrainNoise, tidalWater } from './rail-daylight.mjs'
import { milepost, shore } from './rail-shore.mjs'
import { TAU, V, cyl, lerp, merge, rng, sph, tex } from './rail-study.mjs'
export function country(world, coast) {
  const rt = rng(7)
  const noise = terrainNoise()
  const clock = { value: 0 }, travel = { value: 0 }
  const hills = downland(world, coast, noise)
  const tide = tidalWater(world, noise, coast, clock)
  const speck = (g, w, h, n, cols, r0, r1, round) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rt() * cols.length) | 0]
      const r = lerp(r0, r1, rt()),
        x = rt() * w,
        y = rt() * h
      for (const dx of [0, -w, w])
        for (const dy of [0, -h, h]) {
          if (x + dx < -r || x + dx > w + r || y + dy < -r || y + dy > h + r) continue
          g.beginPath()
          if (round) g.ellipse(x + dx, y + dy, r, r * 0.7, i, 0, 7)
          else g.rect(x + dx, y + dy, r, r * 2.2)
          g.fill()
        }
    }
  }
  const tGrass = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#d9d9d9'
    g.fillRect(0, 0, w, h)
    speck(g, w, h, 90, ['#cfcfcf55', '#ececec55'], 30, 80, 1)
    speck(g, w, h, 16000, ['#8a8a8aaa', '#ffffff99', '#a5a5a599', '#6f6f6f88'], 0.8, 2.2)
  })
  tGrass.wrapS = tGrass.wrapT = T.RepeatWrapping
  const tBallast = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#4c4640'
    g.fillRect(0, 0, w, h)
    speck(g, w, h, 11900, ['#8d857a', '#77706a', '#a39a8e', '#65594e', '#584f47', '#9a8a78', '#b1a99e'], 1.7, 5.6, 1)
    speck(g, w, h, 9000, ['#322d27a8', '#e9dfcf74', '#8d7b6cab'], 0.45, 1.8, 1)
  })
  tBallast.wrapS = tBallast.wrapT = T.RepeatWrapping
  const tLeaf = tex(256, 256, (g, w, h) => {
    for (let i = 0; i < 520; i++) {
      const a = rt() * TAU,
        r = Math.pow(rt(), 0.6) * 108,
        x = 128 + Math.cos(a) * r,
        y = 128 + Math.sin(a) * r,
        l = 58 + rt() * 42
      g.fillStyle = `hsl(${70 + rt() * 30} 12% ${l}%)`
      g.beginPath()
      g.ellipse(x, y, 5 + rt() * 8, 3 + rt() * 3, rt() * 7, 0, 7)
      g.fill()
    }
  })
  const tTuft = tex(128, 128, (g, w, h) => {
    for (let i = 0; i < 60; i++) {
      const x = 18 + rt() * 92,
        l = 40 + rt() * 80
      g.strokeStyle = `hsl(${65 + rt() * 25} 14% ${50 + rt() * 45}%)`
      g.lineWidth = 1.6 + rt() * 2
      g.beginPath()
      g.moveTo(x, h)
      g.quadraticCurveTo(x + (rt() - 0.5) * 8, h - l * 0.6, x + (rt() - 0.5) * 46, h - l)
      g.stroke()
    }
  })
  // Small groups of oxeye daisies and poppies grow in the grass along
  // the fence line. A separate seed keeps the tree positions identical.
  const flowers = tex(192, 128, (g, w, h) => {
    const r = rng(911)
    for (let i = 0; i < 16; i++) {
      const x = 9 + r() * (w - 18), y = 12 + r() * 76
      g.strokeStyle = i % 2 ? '#657433' : '#9bae40'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x + (r() - 0.5) * 37, h)
      g.quadraticCurveTo(x - 9, h - 22, x, y)
      g.stroke()
      const poppy = i % 4 === 0
      g.fillStyle = poppy ? '#ec4225' : '#fff9d8'
      g.beginPath()
      g.ellipse(x, y, poppy ? 8 : 6, poppy ? 6 : 4, r() - 0.5, 0, TAU)
      g.fill()
      g.fillStyle = poppy ? '#492014' : '#ffb719'
      g.fillRect(x - 2, y - 2, 4, 4)
    }
  })
  const cards = (n, f, seed) => {
    const r = rng(seed),
      l = []
    for (let i = 0; i < n; i++) {
      const [c, s, nm] = f(r, i)
      const g = new T.PlaneGeometry(s, s).toNonIndexed()
      g.rotateZ(r() * 6)
      g.rotateX((r() - 0.5) * 1.82)
      g.rotateY(r() * 6)
      g.translate(...c)
      const N = g.attributes.normal
      for (let k = 0; k < N.count; k++) N.setXYZ(k, ...nm)
      l.push(g)
    }
    return merge(l)
  }
  const crown = (blobs) => (r, i) => {
    const b = blobs[i % blobs.length],
      a = r() * TAU,
      u = r() * 2 - 1,
      q = Math.sqrt(1 - u * u),
      R = b[3] * (0.72 + 0.28 * r()),
      n = [Math.cos(a) * q, u, Math.sin(a) * q]
    const nn = V(n[0], n[1] + 0.45, n[2]).normalize()
    return [[b[0] + n[0] * R, b[1] + n[1] * R * 0.85, b[2] + n[2] * R], b[3] * 1.05, [nn.x, nn.y, nn.z]]
  }
  const gOak = cards(
      84,
      crown([
        [0, 6.8, 0, 2.6],
        [1.8, 5.6, 0.6, 2],
        [-1.7, 5.8, -0.6, 2],
        [0.3, 5.4, -1.8, 1.9],
        [-0.4, 5.2, 1.8, 1.9],
        [0.2, 8.4, 0.1, 1.8],
      ]),
      1,
    ),
    gElm = cards(
      76,
      crown([
        [0, 5, 0, 1.8],
        [0.6, 7, 0.3, 2],
        [-0.6, 8.6, -0.2, 2],
        [0.1, 10.6, 0, 1.7],
        [0, 3.6, 0.2, 1.3],
      ]),
      2,
    ),
    gBush = cards(
      16,
      crown([
        [0, 0.8, 0, 0.85],
        [0.8, 0.7, 0.1, 0.7],
        [-0.8, 0.75, -0.1, 0.75],
      ]),
      4,
    )
  const gTrunk = merge([
    cyl(0.2, 0.36, 5, 8).translate(0, 2.4, 0).toNonIndexed(),
    cyl(0.08, 0.15, 3, 6).rotateZ(0.7).translate(-1, 4.8, 0).toNonIndexed(),
    cyl(0.08, 0.15, 3, 6).rotateZ(-0.7).translate(1, 4.7, 0.3).toNonIndexed(),
  ])
  const gTuft = (() => {
    const l = []
    for (let i = 0; i < 3; i++) {
      const g = new T.PlaneGeometry(0.85, 0.42).toNonIndexed()
      g.translate(0, 0.19, 0)
      g.rotateY(i * 1.05)
      const N = g.attributes.normal
      for (let k = 0; k < N.count; k++) N.setXYZ(k, 0, 1, 0)
      l.push(g)
    }
    return merge(l)
  })()
  let reduced = false

  // A small white swatch leaves the steel, timber and buildings untinted.
  // Other triangles get planar mapping in metres, across the tile seams.
  for (const map of [tGrass, tBallast]) {
    const ctx = map.image.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 16, 16)
  }
  const trackMaterial = landMaterial(tBallast, noise, true)
  const fieldMaterial = landMaterial(tGrass, noise, false)
  function surface(group, track) {
    const mesh = group.children[0],
      geo = mesh.geometry
    const { position: p, color: c } = geo.attributes
    const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
    const offset = track ? new T.BufferAttribute(new Float32Array(p.count), 1) : null
    for (let i = 0; i < p.count; i++) {
      if (track) offset.setX(i, p.getX(i) - track(p.getZ(i)))
      const y = p.getY(i)
      const textured = track ? Math.abs(y + 0.33) < 0.002 : y < -0.6 && y > -1.12
      if (textured) {
        const size = track ? 3 : 4
        uv.setXY(i, p.getX(i) / size, p.getZ(i) / size)
        if (track) c.setXYZ(i, 1, 1, 1)
      } else uv.setXY(i, 8 / 512, 1 - 8 / 512)
    }
    geo.setAttribute('uv', uv)
    if (offset) geo.setAttribute('offsetX', offset)
    mesh.material = track ? trackMaterial : fieldMaterial
  }

  // One instanced draw per species across all landscape tiles. Only rebuild
  // instance matrices when entering a new tile, never on individual frames.
  const strip = new T.Group()
  world.add(strip)
  function batch(geometry, count, color, map = null) {
    const material = new T.MeshLambertMaterial({
      color,
      map,
      side: map ? T.DoubleSide : T.FrontSide,
      alphaTest: map ? 0.38 : 0,
    })
    if (map) foliage(material, clock)
    const trees = new T.InstancedMesh(geometry, material, 17 * count)
    trees.frustumCulled = false
    strip.add(trees)
    return trees
  }
  const oak = batch(gOak, 12, 0x54782f, tLeaf),
    elm = batch(gElm, 12, 0x739643, tLeaf)
  const hedge = batch(gBush, 24, 0x577632, tLeaf),
    trunk = batch(gTrunk, 24, 0x52351e)
  // Use the same seeded positions out to the horizon, with a solid
  // silhouette instead of dozens of leaf cards per distant tree.
  const distantTrees = batch(new T.IcosahedronGeometry(1, 0).scale(3.1, 4.6, 3.1).translate(0, 6.3, 0), 48, 0x647f3c)
  const grass = batch(gTuft, 100, 0x91a944, tTuft)
  const blooms = batch(gTuft, 32, 0xffffff, flowers)
  // Broad, dappled shadows under each crown, submitted together. Keep the
  // trees and their shadows on the same strip as the origin advances.
  const shadeMap = tex(128, 128, (ctx) => {
    const r = rng(112)
    const image = ctx.createImageData(128, 128)
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const d = Math.hypot((x - 64) / 64, (y - 64) / 64)
        const shade = 0.62 * Math.exp(-d * d * 5) + 0.38 * Math.max(0, 1 - d * d)
        const at = 4 * (y * 128 + x)
        image.data[at] = image.data[at + 1] = image.data[at + 2] = 255
        image.data[at + 3] = Math.max(0, shade * (156 + 74 * r()))
      }
    ctx.putImageData(image, 0, 0)
  })
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(11, 9).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: shadeMap, color: 0x11221e, transparent: true, depthWrite: false }),
    17 * 24,
  )
  shade.frustumCulled = false
  strip.add(shade)
  const dummy = new T.Object3D(),
    matrix = new T.Matrix4(),
    base = new T.Matrix4()
  let previous
  return {
    surface, noise, clock, travel, fieldMaterial,
    begin(distance, first, leg, time, low) {
      strip.position.z = distance
      clock.value = time
      travel.value = distance
      tide(distance, low, leg)
      hills(distance, leg)
      const key = first + '-' + leg
      if (previous === key && reduced === low) return false
      previous = key
      if (reduced !== low) {
        reduced = low
        // Each crown is a seeded sequence of leaf cards. Submit a shorter
        // prefix on Low without replacing geometry or moving the trees.
        for (const geo of [gOak, gElm, gBush]) {
          const cards = geo.attributes.position.count / 6
          geo.setDrawRange(0, 6 * (low ? Math.ceil(cards * 0.55) : cards))
        }
        grass.visible = blooms.visible = !low
      }
      for (const mesh of strip.children) {
        mesh.count = 0
        mesh.instanceMatrix.needsUpdate = true
      }
      return true
    },
    plant(tile, variant, worldTile, distance, distant) {
      if (variant === 3 || variant === 7) return
      const rand = rng(worldTile + 237), verge = rng(worldTile + 695)
      base.copy(tile.matrix)
      base.elements[14] -= distance
      const add = (mesh) => mesh.setMatrixAt(mesh.count++, matrix.multiplyMatrices(base, dummy.matrix))
      const spot = (x, y, z, scale) => {
        dummy.position.set(x, y, z)
        dummy.scale.setScalar(scale)
        dummy.rotation.y = rand() * TAU
        dummy.updateMatrix()
      }
      for (const side of [-1, 1]) {
        const sea = coast && side === 1
        for (let i = 0; i < 50; i++) {
          spot(side * (3.8 + rand() * 3.6) - 1.5, -0.62, rand() * 60 - 30, 0.75 + rand())
          if (!reduced && !distant) add(grass)
        }
        if (!reduced && !distant) {
          for (let patch = 0; patch < 4; patch++) {
            const centre = verge() * 56 - 28
            for (let i = 0; i < 4; i++) {
              dummy.position.set(side * (5.2 + 2.2 * verge()) - 1.5, -0.61, centre + verge() * 3 - 1.5)
              dummy.scale.setScalar(0.7 + verge() * 0.87)
              dummy.rotation.y = verge() * TAU
              dummy.updateMatrix()
              add(blooms)
            }
          }
        }
        // Keep the public boardwalk and its sightline clear on station land.
        if (sea && Math.abs(worldTile + .5 - Math.round((worldTile + .5) / 20) * 20) < 1) continue
        const meadow = sea && shore(milepost(worldTile * 60 + 30)).foot > 60
        for (let i = 0; i < 12; i++) {
          if (!sea || (meadow && i < 5)) {
            spot(side * ((sea ? 34 : 13) + rand() * (sea ? 11 : 22)), sea ? -.64 : -.87, rand() * 56 - 28, 0.36 + rand() * 0.72)
            if (distant) add(distantTrees)
            else {
              add(i % 2 ? oak : elm)
              add(trunk)
              const scale = dummy.scale.x
              dummy.position.add(V(1.35 * scale, 0.069, -1.66 * scale))
              dummy.rotation.y = 0.76
              dummy.updateMatrix()
              add(shade)
            }
          }
          if (i !== 7 && rand() > (sea ? 0.83 : 0.25)) {
            spot(side * 9.35 - 1.5, -0.69, 5 * i - 28, 0.8 + rand() * 0.65)
            if (!distant) add(hedge)
          }
        }
      }
    },
  }
}

// A single sky follows the eye across outdoor lines. Render after opaque
// surfaces so sheltered platforms only shade the visible patch of sky.
export function railwaySky(world) {
  const skyU = {
    top: { value: new T.Color() },
    hor: { value: new T.Color() },
    sun: { value: V(0, 1, 0) },
    sunC: { value: new T.Color() },
    t: { value: 0 },
    night: { value: 0 },
    low: { value: false },
    cl: { value: new T.Color() },
  }
  const skyM = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyU,
    vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,sunC,cl;uniform float t,night;uniform bool low;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){if(low && i==3)break;s+=a*n(p);p=p*2.07+3.1;a*=.5;}return s;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.48));float s=max(dot(v,normalize(sun)),0.);c+=sunC*(pow(s,900.)*14.+pow(s,24.)*.22+pow(s,5.)*.1);
  if(v.y>.015){vec2 q=v.xz/(v.y+.12)*1.15+vec2(t*.004,t*.002);float a=fb(q),b=low ? a : fb(q+normalize(sun).xz*.12);float k=smoothstep(.5,.78,a)*smoothstep(.015,.2,v.y);c=mix(c,cl*(.72+clamp((a-b)*3.,-.25,.5))+sunC*pow(s,8.)*.15,k*.88);
   vec3 g=floor(v*260.);float st=step(.9975,fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5));c+=night*st*(1.-k)*.7;}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  })

  skyU.cl.value.setHex(0xfff9ef)
  skyU.top.value.setHex(0x2966ac)
  skyU.hor.value.setHex(0xc9dce6)
  skyU.sun.value.set(-0.45, 0.65, 0.35).normalize()
  skyU.sunC.value.setHex(0xffe9c8)
  const sky = new T.Mesh(sph(1000, 32, 20), skyM)
  sky.frustumCulled = false
  sky.renderOrder = 5
  world.add(sky)
  return (visible, time, low, country) => {
    sky.visible = visible
    skyU.t.value = time
    skyU.low.value = low
    skyU.hor.value.setHex(country ? 0xc9dce6 : 0x91d9ff)
  }
}
