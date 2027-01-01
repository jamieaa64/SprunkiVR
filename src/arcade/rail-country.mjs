// Grass, stone, tree crowns and the sky shader adapted from the supplied
// interactive study. Reuse Rail's moving track and world origin.
import * as T from 'three'
import { TAU, V, cyl, lerp, merge, rng, sph, tex } from './rail-study.mjs'
export function country(world, coast) {
  const rt = rng(7)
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
    speck(g, w, h, 5200, ['#8d857a', '#77706a', '#a39a8e', '#65594e', '#584f47', '#9a8a78', '#b1a99e'], 3, 8, 1)
    speck(g, w, h, 900, ['#2d2925aa'], 1, 4, 1)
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
  const cards = (n, f, seed) => {
    const r = rng(seed),
      l = []
    for (let i = 0; i < n; i++) {
      const [c, s, nm] = f(r, i)
      const g = new T.PlaneGeometry(s, s).toNonIndexed()
      g.rotateZ(r() * 6)
      g.rotateX(r() * 3)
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
  const skyU = {
    top: { value: new T.Color() },
    hor: { value: new T.Color() },
    sun: { value: V(0, 1, 0) },
    sunC: { value: new T.Color() },
    t: { value: 0 },
    night: { value: 0 },
    cl: { value: new T.Color() },
  }
  const skyM = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyU,
    vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,sunC,cl;uniform float t,night;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+3.1;a*=.5;}return s;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.48));float s=max(dot(v,normalize(sun)),0.);c+=sunC*(pow(s,900.)*14.+pow(s,24.)*.22+pow(s,5.)*.1);
  if(v.y>.015){vec2 q=v.xz/(v.y+.12)*1.15+vec2(t*.004,t*.002);float a=fb(q),b=fb(q+normalize(sun).xz*.12);float k=smoothstep(.5,.78,a)*smoothstep(.015,.2,v.y);c=mix(c,cl*(.72+clamp((a-b)*3.,-.25,.5))+sunC*pow(s,8.)*.15,k*.88);
   vec3 g=floor(v*260.);float st=step(.9975,fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5));c+=night*st*(1.-k)*.7;}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  })

  skyU.top.value.setHex(0x3873b4)
  skyU.hor.value.setHex(0xc9dce6)
  skyU.sun.value.set(-0.45, 0.65, 0.35).normalize()
  skyU.sunC.value.setHex(0xffe9c8)
  const sky = new T.Mesh(sph(1000, 32, 20), skyM)
  sky.frustumCulled = false
  sky.renderOrder = 5
  world.add(sky)

  // A small white swatch leaves the steel, timber and buildings untinted.
  // Other triangles get planar mapping in metres, across the tile seams.
  for (const map of [tGrass, tBallast]) {
    const ctx = map.image.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 16, 16)
  }
  function surface(group, track) {
    const mesh = group.children[0],
      geo = mesh.geometry
    const { position: p, color: c } = geo.attributes
    const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      const textured = track ? Math.abs(y + 0.33) < 0.002 : y < -0.6 && y > -1.12
      if (textured) {
        uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4)
        if (track) c.setXYZ(i, 1, 1, 1)
      } else uv.setXY(i, 8 / 512, 1 - 8 / 512)
    }
    geo.setAttribute('uv', uv)
    mesh.material = new T.MeshLambertMaterial({ map: track ? tBallast : tGrass, vertexColors: true })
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
    const trees = new T.InstancedMesh(geometry, material, 16 * count)
    trees.frustumCulled = false
    strip.add(trees)
    return trees
  }
  const oak = batch(gOak, 12, 0x54782f, tLeaf),
    elm = batch(gElm, 12, 0x739643, tLeaf)
  const hedge = batch(gBush, 24, 0x577632, tLeaf),
    trunk = batch(gTrunk, 24, 0x52351e)
  const grass = batch(gTuft, 100, 0x91a944, tTuft)
  const dummy = new T.Object3D(),
    matrix = new T.Matrix4(),
    base = new T.Matrix4()
  let previous
  return {
    surface,
    begin(distance, first, leg, time) {
      strip.position.z = distance
      skyU.t.value = time
      const key = first + '-' + leg
      if (previous === key) return false
      previous = key
      for (const mesh of strip.children) {
        mesh.count = 0
        mesh.instanceMatrix.needsUpdate = true
      }
      return true
    },
    plant(tile, variant, worldTile, distance) {
      if (variant === 3 || variant === 7) return
      const rand = rng(worldTile + 237)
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
          add(grass)
        }
        for (let i = 0; i < 12; i++) {
          if (!sea) {
            spot(side * (13 + rand() * 22), -0.87, rand() * 56 - 28, 0.36 + rand() * 0.72)
            add(i % 2 ? oak : elm)
            add(trunk)
          }
          if (i !== 7 && rand() > 0.25) {
            spot(side * 9.35 - 1.5, -0.69, 5 * i - 28, 0.8 + rand() * 0.65)
            add(hedge)
          }
        }
      }
    },
  }
}
