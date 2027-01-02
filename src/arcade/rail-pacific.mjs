// Adapted from the contributor-supplied interactive Pacific study.
// Keep the source model in metres (+Z forward). Only the mounts below
// convert it into Rail space. All animation runs on the game's clock.
import * as T from 'three'
import { skimmer, lining, outlets, whistleZ } from './rail-skimmer.mjs'
import { kingEngine, kingOffset } from './rail-king.mjs'
import { firingTools } from './rail-shovel.mjs'
import { skyReflection, groundShadows, fireBed, grainNormal, locomotiveLight } from './rail-finish.mjs'
import { railwayFittings, saloonEnd } from './rail-teak.mjs'
import { PI, TAU, lerp, clamp, sst, rng, noise, hash, fbm, V, tex, merge, box, cyl, sph, tor } from './rail-study.mjs'

export function buildPacific(train, pack, pilot) {
  /* ───────── procedural textures ───────── */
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
  const tWood = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#4a3b2e'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 500; i++) {
      g.fillStyle = ['#2f2419aa', '#6b5743aa', '#1f181188', '#7d6a5488'][(rt() * 4) | 0]
      g.fillRect(rt() * w, rt() * h, 20 + rt() * 110, 1 + rt() * 2)
    }
  })
  const tGrime = tex(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#b4b4b4'
      g.fillRect(0, 0, w, h)
      speck(g, w, h, 700, ['#8886', '#ddd6', '#6664'], 4, 22, 1)
      speck(g, w, h, 2000, ['#5554', '#fff3'], 1, 3, 1)
    },
    { rep: [1, 1], srgb: false },
  )
  const tPuff = tex(
    128,
    128,
    (g, w) => {
      const d = g.createImageData(w, w)
      for (let y = 0; y < w; y++)
        for (let x = 0; x < w; x++) {
          const u = (x / w) * 2 - 1,
            v = (y / w) * 2 - 1,
            r = Math.hypot(u, v),
            n = fbm(x / 26 + 9, y / 26 + 3, 5),
            m = fbm(x / 11 + 40, y / 11, 3)
          const a = clamp((1 - r) * 1.9 + (n - 0.55) * 2.1, 0, 1) * sst(1, 0.72, r),
            i = (y * w + x) * 4
          d.data[i] = n * 255
          d.data[i + 1] = m * 255
          d.data[i + 3] = a * 226
          d.data[i + 2] = d.data[i + 1] = d.data[i] = Math.min(255, 152 + n * 160)
        }
      g.putImageData(d, 0, 0)
    },
    { srgb: false },
  )

  /* ───────── materials ───────── */
  const sky = skyReflection()
  const enamelRelief = grainNormal(tGrime)
  enamelRelief.wrapS = enamelRelief.wrapT = T.RepeatWrapping
  const M = (color, rough = 0.5, metal = 0, o = {}) =>
    new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMap: metal ? sky : null, ...o })
  const paint = (c, r = 0.24) =>
    new T.MeshPhysicalMaterial({
      color: c,
      roughness: r,
      metalness: 0,
      envMap: sky,
      normalMap: enamelRelief,
      normalScale: new T.Vector2(0.044, 0.044),
      clearcoat: 0.57,
      clearcoatRoughness: 0.22,
      roughnessMap: tGrime,
    })
  const mt = {
    body: paint(0x257044),
    wheel: paint(0x257044),
    black: paint(0x0c0c0d, 0.34),
    soot: M(0x201e1c, 0.76, 0.34, {
      roughnessMap: tGrime,
      normalMap: enamelRelief,
      normalScale: new T.Vector2(0.58, 0.58),
    }),
    frame: M(0x17110f, 0.6, 0.3),
    red: paint(0xa8160f),
    steel: M(0xb9bcc0, 0.36, 0.93, { roughnessMap: tGrime }),
    iron: M(0x5d5f62, 0.42, 0.85),
    tyre: M(0xc4c6c8, 0.22, 1),
    brass: M(0xd2a23c, 0.2, 1),
    copper: M(0xc46f42, 0.24, 1),
    white: M(0xf2efe4, 0.5),
    glass: new T.MeshPhysicalMaterial({
      color: 0xbfd3cf,
      roughness: 0.05,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    cglass: M(0xa5c6c6, 0.115, 0.28, {
      envMapIntensity: 0.85,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      emissive: 0xffb45a,
      emissiveIntensity: 0,
    }),
    gauge: M(0xf8f5e6, 0.4, 0, { emissive: 0x554d33, emissiveIntensity: 0.35 }),
    coal: M(0x141416, 0.36, 0.12, { flatShading: true }),
    wood: M(0xffffff, 0.85, 0, { map: tWood }),
    cabin: M(0x223a32, 0.66, 0.12, { roughnessMap: tGrime }),
    floor: M(0x906845, 0.7, 0, {
      map: tWood,
      roughnessMap: tGrime,
      normalMap: grainNormal(tWood),
      normalScale: new T.Vector2(0.13, 0.08),
    }),
    lamp: M(0xffffff, 0.3, 0, { emissive: 0xfff0c8, emissiveIntensity: 1.4 }),
    ash: M(0xa98a5c, 0.55),
    roof: M(0xb9bab4, 0.7),
    teak: M(0x8a4b1f, 0.4),
    seat: M(0x5b2a2d, 0.9),
    vc: M(0xffffff, 0.85, 0, { vertexColors: true }),
    dark: M(0x050505, 0.9),
  }

  /* ───────── geometry builder: collects parts per material, merges them ───────── */
  const m4 = new T.Matrix4(),
    q0 = new T.Quaternion(),
    e0 = new T.Euler()
  class Kit {
    constructor() {
      this.m = new Map()
    }
    add(mat, g, p = [0, 0, 0], r = [0, 0, 0], s = 1, col) {
      g = g.index ? g.toNonIndexed() : g.clone()
      m4.compose(V(...p), q0.setFromEuler(e0.set(...r)), typeof s === 'number' ? V(s, s, s) : V(...s))
      g.applyMatrix4(m4)
      if (col !== undefined) {
        const k = new T.Color(col),
          n = g.attributes.position.count,
          a = new Float32Array(n * 3)
        for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3)
        g.setAttribute('color', new T.BufferAttribute(a, 3))
      }
      if (!this.m.has(mat)) this.m.set(mat, [])
      this.m.get(mat).push(g)
      return this
    }
    geo(mat) {
      return merge(this.m.get(mat))
    }
    build(parent = new T.Group(), cast = true) {
      for (const [mat, l] of this.m) {
        const o = new T.Mesh(merge(l), mat)
        o.castShadow = cast && mat !== mt.glass && mat !== mt.cglass
        o.receiveShadow = true
        parent.add(o)
      }
      return parent
    }
  }
  const X = [0, 0, PI / 2],
    Z = [PI / 2, 0, 0]
  /* loft: rings of [x,y] points at successive z; faces outward for anticlockwise rings seen from +z, z falling */
  function loft(rings, closed = true) {
    const n = rings[0].p.length,
      m = closed ? n : n - 1,
      pos = [],
      uv = []
    const pt = (i, j) => {
      const r = rings[i],
        q = r.p[j % n]
      return [q[0], q[1], r.z]
    }
    const vtx = [],
      ix = []
    rings.forEach((r, i) => {
      for (let j = 0; j <= m; j++) {
        vtx.push(...pt(i, j))
        uv.push(j / m, i)
      }
    })
    for (let i = 0; i < rings.length - 1; i++)
      for (let j = 0; j < m; j++) {
        const a = i * (m + 1) + j,
          b = a + 1,
          c = a + m + 1,
          d = c + 1
        ix.push(a, c, b, b, c, d)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vtx, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(ix)
    g.computeVertexNormals()
    if (closed) {
      const N = g.attributes.normal
      rings.forEach((_, i) => {
        const a = i * (m + 1),
          b = a + m,
          v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize()
        N.setXYZ(a, v.x, v.y, v.z)
        N.setXYZ(b, v.x, v.y, v.z)
      })
    }
    return g
  }
  const shape = (pts, holes = []) => {
    const s = new T.Shape(pts.map((p) => new T.Vector2(...p)))
    for (const h of holes) s.holes.push(new T.Path(h.map((p) => new T.Vector2(...p))))
    return s
  }
  const ext = (s, d, o = {}) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 24, ...o })
  /* a shape drawn in (z,y), extruded along x from x0 by w */
  const side = (pts, x0, w, holes) => {
    const g = ext(shape(pts, holes), w)
    g.applyMatrix4(new T.Matrix4().set(0, 0, 1, x0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1))
    const p = g.attributes
    for (let i = 0; i < p.position.count; i += 3)
      for (const k of ['position', 'normal', 'uv']) {
        const a = p[k],
          s = a.itemSize
        for (let c = 0; c < s; c++) {
          const t = a.array[(i + 1) * s + c]
          a.array[(i + 1) * s + c] = a.array[(i + 2) * s + c]
          a.array[(i + 2) * s + c] = t
        }
      }
    return g
  }
  const rect = (z0, y0, z1, y1) => [
    [z0, y0],
    [z1, y0],
    [z1, y1],
    [z0, y1],
  ]
  const arcp = (cz, cy, r, a0, a1, n = 18) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = lerp(a0, a1, i / n)
      return [cz + Math.cos(a) * r, cy + Math.sin(a) * r]
    })
  const pipe = (pts, r, s = 8) =>
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        pts.map((p) => V(...p)),
        false,
        'catmullrom',
        0.15,
      ),
      pts.length * 8,
      r,
      s,
    )
  const bar = (A, B, r) => pipe([A, B], r, 8)
  /* unit bar stretched between two points each frame */
  const zAxis = V(0, 0, 1),
    tmpV = V()
  function setBar(o, A, B) {
    o.position.copy(A)
    tmpV.subVectors(B, A)
    const l = tmpV.length()
    o.quaternion.setFromUnitVectors(zAxis, tmpV.divideScalar(l || 1))
    o.scale.z = l
  }
  const unitBar = (w, h, mat, r) => {
    const g = r ? cyl(r * 0.82, r, 1, 12).rotateX(PI / 2) : box(w, h, 1)
    g.translate(0, 0, 0.5)
    const o = new T.Mesh(g, mat)
    o.castShadow = true
    return o
  }
  function decal(w, h, cw, ch, draw) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({
        map: tex(cw, ch, draw),
        transparent: true,
        roughness: 0.35,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        depthWrite: false,
      }),
    )
    m.receiveShadow = true
    return m
  }
  const gilt = (g, s, x, y, px, sp = 0) => {
    g.font = `700 ${px}px "Gill Sans","Gill Sans MT",Cabin,sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    if (sp) g.letterSpacing = sp + 'px'
    g.lineJoin = 'round'
    g.fillStyle = '#7b1a10'
    g.fillText(s, x + px * 0.055, y + px * 0.055)
    g.fillStyle = '#0b0b0b'
    g.fillText(s, x + px * 0.03, y + px * 0.03)
    g.fillStyle = '#e2b956'
    g.fillText(s, x, y)
  }

  /* ───────── wheels ─────────  sizes from the class: 6'8", 3'2", 3'8" and 4'2" tender */
  const GA = 0.752 / 0.76 - 0.03
  // Identical spokes can appear stationary when the train advances one
  // spoke spacing per frame. At speed, integrate their swept area instead.
  // The tyre marks, balance weights, crankpins and rods always move at
  // the real axle angle, including when the train backs into a station.
  const wheelsets = []
  const sweep = { value: 0 }
  const spinning = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })
  spinning.forceSinglePass = true
  spinning.color = mt.wheel.color
  spinning.onBeforeCompile = shader => {
    shader.uniforms.shutter = sweep
    shader.vertexShader = 'varying vec2 wheelPoint; varying vec2 pitch;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n wheelPoint = position.yz; pitch = uv;')
    shader.fragmentShader = 'varying vec2 wheelPoint; varying vec2 pitch; uniform float shutter;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float period = 6.2831853 / pitch.x;
        float width = clamp(.057 / (length(wheelPoint) * period), .04, .95);
        float arc = shutter / (pitch.y * period);
        float phase = atan(wheelPoint.y, wheelPoint.x) / period;
        float gap = abs(fract(phase + .5) - .5);
        float blur = min(.48, arc * .48);
        float spoke = 1. - smoothstep(.5 * width - blur, .5 * width + blur, gap);
        diffuseColor.a *= mix(spoke, width, smoothstep(.22, .62, arc));
      `)
  }
  function wheel(k, bars, blur, r, x, sgn, { spokes = 12, paintMat = mt.wheel, crank = 0, crankAng = 0, weight = 0 }) {
    const tw = 0.14,
      pr = [
        [r - 0.075, -tw / 2],
        [r, -tw / 2],
        [r + 0.004, 0.02],
        [r + 0.028, 0.034],
        [r + 0.028, 0.058],
        [r - 0.01, 0.07],
        [r - 0.075, 0.07],
      ].map((p) => new T.Vector2(p[0], p[1] * -1))
    k.add(mt.tyre, new T.LatheGeometry(pr.reverse(), 56), [x, 0, 0], [0, 0, sgn > 0 ? -PI / 2 : PI / 2])
    k.add(mt.white, tor(r - 0.082, 0.006, 5, 56), [x + sgn * 0.068, 0, 0], [0, PI / 2, 0])
    const ri = r - 0.075
    k.add(
      paintMat,
      new T.LatheGeometry(
        [
          [ri - 0.06, -0.055],
          [ri, -0.055],
          [ri, 0.055],
          [ri - 0.06, 0.055],
          [ri - 0.06, -0.055],
        ].map((p) => new T.Vector2(...p)),
        48,
      ),
      [x, 0, 0],
      X,
    )
    const hub = r * 0.17 + 0.03
    k.add(paintMat, cyl(hub, hub, 0.17, 24), [x, 0, 0], X)
    k.add(mt.steel, cyl(hub * 0.55, hub * 0.55, 0.2, 20), [x + sgn * 0.004, 0, 0], X)
    const ring = new T.RingGeometry(hub * .96, ri - .055, 48)
    for (let i = 0; i < ring.attributes.uv.count; i++) ring.attributes.uv.setXY(i, spokes, r)
    blur.add(spinning, ring, [x, 0, 0], [0, PI / 2, 0])
    // A witness stripe crosses the tyre and painted rim. Only one per
    // wheel, so it can be followed even when the spokes blur together.
    const mark = crankAng + PI * .64
    k.add(mt.white, box(.012, .112, .037), [x + sgn * .074, Math.cos(mark) * (r - .073),
      Math.sin(mark) * (r - .073)], [mark, 0, 0])
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * TAU,
        l = ri - 0.05 - hub * 0.8,
        c = hub * 0.8 + l / 2
      const g = new T.CylinderGeometry(0.021 + r * 0.006, 0.03 + r * 0.012, l, 8)
      g.scale(0.8, 1, 1)
      bars.add(paintMat, g, [x, Math.cos(a) * c, Math.sin(a) * c], [a, 0, 0])
    }
    if (crank) {
      const c = crank
      k.add(paintMat, cyl(0.13, 0.13, 0.17, 20), [x + sgn * 0.01, Math.cos(crankAng) * c, Math.sin(crankAng) * c], X)
      k.add(
        paintMat,
        box(0.15, c, 0.2),
        [x, (Math.cos(crankAng) * c) / 2, (Math.sin(crankAng) * c) / 2],
        [crankAng, 0, 0],
      )
      k.add(mt.steel, cyl(0.062, 0.062, 0.34, 16), [x + sgn * 0.2, Math.cos(crankAng) * c, Math.sin(crankAng) * c], X)
    }
    if (weight) {
      const a = crankAng + PI,
        g = ext(
          shape([
            ...arcp(0, 0, ri - 0.03, -weight, weight, 16),
            ...arcp(0, 0, ri * 0.66, weight * 0.8, -weight * 0.8, 12),
          ]),
          0.07,
        )
      g.rotateY(PI / 2)
      k.add(paintMat, g, [x + (sgn > 0 ? 0.02 : -0.09), 0, 0], [a - PI / 2 + PI, 0, 0])
      for (const end of [-1, 1]) {
        const angle = a + end * weight * .7
        k.add(mt.steel, cyl(.031, .031, .02, 8),
          [x + sgn * .095, Math.cos(angle) * ri * .81, Math.sin(angle) * ri * .81], X)
      }
    }
  }
  function axle(parent, r, z, o = {}) {
    const g = new T.Group(),
      k = new Kit()
    const bars = new Kit(), blur = new Kit()
    wheel(k, bars, blur, r, GA + 0.03, 1, { ...o, crankAng: 0 })
    wheel(k, bars, blur, r, -GA - 0.03, -1, { ...o, crankAng: o.quarter ?? TAU / 3 })
    const solid = bars.build(), moving = blur.build(new T.Group(), false)
    g.add(solid, moving)
    wheelsets.push({ solid, moving, spacing: TAU * r / o.spokes })
    g.name = o.crank ? 'Driving axle' : 'Carrying axle'
    k.add(mt.iron, cyl(0.085, 0.085, 1.98, 14), [0, 0, 0], X)
    k.build(g)
    g.position.set(0, r, z)
    parent.add(g)
    return g
  }

  /* ───────── locomotive ───────── origin: rail level under middle driving axle, +z forward, +x left */
  const loco = new T.Group(),
    chassis = new T.Group(),
    frameKit = new Kit(),
    LK = new Kit()
  loco.add(chassis)
  const DR = 1.016,
    CR = 0.3302,
    DZ = [2.21, 0, -2.21],
    BY = 2.86 // boiler centreline
  const drivers = DZ.map((z, i) => axle(chassis, DR, z, { spokes: 20, crank: CR, weight: i === 1 ? 0.62 : 0.42 }))
  const bogie = new T.Group()
  chassis.add(bogie)
  bogie.position.z = 4.84
  const small = [
    axle(bogie, 0.4825, 0.9525, { spokes: 10 }),
    axle(bogie, 0.4825, -0.9525, { spokes: 10 }),
    axle(chassis, 0.559, -5.106, { spokes: 10 }),
  ]
  {
    const k = frameKit
    // frames, buffer beam, bogie frame
    for (const s of [1, -1]) {
      k.add(
        mt.frame,
        side(
          [
            [6.9, 0.75],
            [6.9, 1.32],
            [5.6, 1.55],
            [-4.2, 1.55],
            [-6.3, 1.35],
            [-6.3, 0.95],
            [-4.4, 0.95],
            [-3.4, 0.62],
            [3.3, 0.62],
            [4, 0.95],
            [5.6, 0.95],
          ],
          s > 0 ? 0.55 : -0.59,
          0.04,
        ),
      )
    }
    for (const z of [3.2, 1.1, -1.1, -3.3]) k.add(mt.frame, box(1.12, 0.5, 0.05), [0, 1.1, z])
    const bk = new Kit()
    for (const s of [1, -1]) {
      bk.add(
        mt.frame,
        side(
          [
            [1.25, 0.42],
            [1.25, 0.62],
            [0.4, 0.7],
            [-0.4, 0.7],
            [-1.25, 0.62],
            [-1.25, 0.42],
            [-0.7, 0.36],
            [0.7, 0.36],
          ],
          s > 0 ? 0.56 : -0.6,
          0.04,
        ),
      )
      for (const z of [0.95, -0.95]) bk.add(mt.frame, box(0.12, 0.24, 0.26), [s * 0.6, 0.48, z])
    }
    bk.add(mt.frame, box(1.1, 0.16, 0.7), [0, 0.62, 0])
    bk.build(bogie)
  }
  function conventional(k) {
    k.add(mt.red, box(2.56, 0.42, 0.05), [0, 1.1, 6.93])
    k.add(mt.black, box(2.6, 0.03, 0.08), [0, 1.325, 6.92])
    for (const s of [1, -1]) {
      k.add(mt.black, cyl(0.12, 0.15, 0.34, 20), [s * 0.876, 1.06, 7.1], Z)
      k.add(mt.steel, cyl(0.05, 0.05, 0.2, 14), [s * 0.876, 1.06, 7.28], Z)
      k.add(mt.steel, new T.SphereGeometry(0.9, 24, 6, 0, TAU, 0, 0.26), [s * 0.876, 1.06, 6.5], Z)
      k.add(mt.black, box(0.05, 0.22, 0.12), [s * 0.8, 0.66, 6.75])
      k.add(mt.black, box(0.09, 0.4, 0.04), [s * GA, 0.5, 6.7])
      // lamps
      k.add(mt.white, box(0.15, 0.2, 0.15), [s * 0.876, 1.45, 6.88])
      k.add(mt.white, cyl(0.05, 0.07, 0.09, 12), [s * 0.876, 1.59, 6.88])
      k.add(mt.lamp, cyl(0.055, 0.055, 0.03, 18), [s * 0.876, 1.46, 6.965], Z)
      k.add(mt.brass, tor(0.06, 0.01, 6, 18), [s * 0.876, 1.46, 6.975])
      k.add(mt.black, tor(0.06, 0.008, 5, 14, PI), [s * 0.876, 1.62, 6.88])
      // vacuum pipe
    }
    k.add(
      mt.black,
      pipe(
        [
          [-0.35, 1.3, 6.95],
          [-0.35, 1.85, 7.0],
          [-0.33, 1.95, 7.08],
          [-0.31, 1.8, 7.14],
          [-0.3, 1.3, 7.12],
        ],
        0.032,
      ),
    )
    k.add(mt.steel, tor(0.05, 0.017, 8, 16), [0, 1.02, 7.1], [0, PI / 2, 0], [1, 1.4, 1])
    for (let i = 0; i < 4; i++)
      k.add(mt.steel, tor(0.05, 0.016, 6, 14), [0, 0.93 - i * 0.11, 7.14], [0, ((i % 2) * PI) / 2, 0], [1, 1.45, 1])
    k.add(mt.steel, box(0.07, 0.12, 0.24), [0, 1.1, 7.02])
    // running plate with its falls to front and cab, plus valance
    const top = [
        [6.95, 1.32],
        [6.15, 1.33],
        [5.85, 1.42],
        [5.6, 1.66],
        [5.35, 1.76],
        [-3.9, 1.76],
        [-4.15, 1.68],
        [-4.35, 1.46],
        [-4.55, 1.4],
        [-6.35, 1.4],
      ],
      under = top.map((p) => [p[0], p[1] - 0.03]).reverse()
    k.add(mt.black, side([...top, ...under], -1.32, 2.64))
    for (const s of [1, -1]) {
      k.add(
        mt.body,
        side(
          [...top.map((p) => [p[0], p[1] - 0.02]), ...top.map((p) => [p[0], p[1] - 0.2]).reverse()],
          s > 0 ? 1.27 : -1.3,
          0.03,
        ),
      )
      k.add(
        mt.white,
        side(
          [...top.map((p) => [p[0], p[1] - 0.17]), ...top.map((p) => [p[0], p[1] - 0.18]).reverse()],
          s > 0 ? 1.3 : -1.303,
          0.003,
        ),
      )
    }
    // splashers
    for (const z of DZ)
      for (const s of [1, -1]) {
        const a = 0.875,
          m = tor(1.13, 0.012, 6, 30, 2 * a)
        m.rotateZ(PI / 2 - a)
        m.rotateY(PI / 2)
        k.add(mt.body, side(arcp(z, DR, 1.13, PI / 2 - a, PI / 2 + a), s > 0 ? 0.86 : -1.26, 0.4))
        k.add(mt.brass, m, [s * 1.26, DR, z])
      }
    // smokebox and boiler: parallel front ring then taper to 6'5"
    const br = (z) => (z > 1.6 ? 0.884 : lerp(0.884, 0.978, clamp((1.6 - z) / 3.35, 0, 1)))
    const lath = (mat, a, seg = 56) =>
      k.add(
        mat,
        new T.LatheGeometry(
          a.map((p) => new T.Vector2(p[1], p[0])),
          seg,
        ),
        [0, BY, 0],
        [PI / 2, 0, 0],
      )
    lath(mt.soot, [
      [3.95, 0.915],
      [6.0, 0.915],
      [6.03, 0.9],
    ])
    lath(mt.body, [
      [-1.75, 0.978],
      [1.6 - 3.35, 0.978],
      [1.6, 0.884],
      [3.95, 0.884],
    ])
    lath(mt.soot, [
      [6.02, 0.915],
      [6.07, 0.905],
      [6.09, 0.82],
      [6.09, 0.7],
    ])
    lath(mt.soot, [
      [6.09, 0.72],
      [6.13, 0.7],
      [6.2, 0.5],
      [6.235, 0.25],
      [6.24, 0.001],
    ])
    for (const s of [0.18, -0.18]) {
      k.add(mt.soot, box(1.1, 0.05, 0.025), [0.05, BY + s, 6.235], [0, 0, 0])
    }
    k.add(mt.soot, cyl(0.028, 0.028, 0.62, 8), [0.74, BY, 6.14])
    k.add(mt.steel, cyl(0.05, 0.05, 0.09, 14), [0, BY, 6.28], Z)
    k.add(mt.steel, box(0.035, 0.34, 0.025), [0.03, BY - 0.15, 6.33], [0, 0, 0.2])
    k.add(mt.steel, box(0.035, 0.34, 0.025), [-0.09, BY - 0.11, 6.36], [0, 0, -0.7])
    k.add(mt.black, box(0.03, 0.14, 0.03), [0, BY + 0.82, 6.12])
    for (const [r, z, n] of [
      [0.92, 5.93, 56],
      [0.92, 4.05, 56],
      [0.79, 6.095, 40],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU
        k.add(mt.soot, sph(0.012, 5, 4), [Math.cos(a) * r, BY + Math.sin(a) * r, z])
      }
    const band = (z, r) => {
      k.add(mt.black, cyl(r + 0.006, r + 0.006, 0.075, 56, true), [0, BY, z], Z)
      for (const d of [-0.045, 0.045]) k.add(mt.white, cyl(r + 0.0055, r + 0.0055, 0.01, 56, true), [0, BY, z + d], Z)
    }
    for (const z of [3.86, 2.4, 0.95, -0.5, -1.68]) band(z, br(z))
    // smokebox saddle
    k.add(
      mt.soot,
      ext(
        shape([
          [-0.6, 1.35],
          [0.6, 1.35],
          [0.62, 1.75],
          [0.8, 2.28],
          [0.4, 2.1],
          [0, 2.03],
          [-0.4, 2.1],
          [-0.8, 2.28],
          [-0.62, 1.75],
        ]),
        1.5,
      ),
      [0, 0, 4.2],
    )
    // round-topped wide firebox
    const fb = (r, w, yb) => {
      const p = []
      for (let i = 0; i <= 28; i++) {
        const a = lerp(-0.12, PI + 0.12, i / 28)
        p.push([Math.cos(a) * r, BY + Math.sin(a) * r])
      }
      p.push([-w, 2.2], [-w - 0.03, yb], [w + 0.03, yb], [w, 2.2])
      return p
    }
    k.add(
      mt.body,
      loft([
        { z: -1.72, p: fb(0.98, 0.9, 2.0) },
        { z: -2.1, p: fb(0.985, 1.0, 1.8) },
        { z: -4.72, p: fb(0.975, 1.08, 1.72) },
      ]),
    )
    k.add(mt.body, ext(shape(fb(0.975, 0.89, 2.0)), 0.03), [0, 0, -1.77])
    for (const z of [-1.78, -3.2, -4.4]) {
      const p = (q) => fb(0.988 + q, 1.03 + q * 1.4, 1.74),
        w = 0.037
      k.add(
        mt.black,
        loft([
          { z: z + w, p: p(0.006) },
          { z: z - w, p: p(0.006) },
        ]),
      )
      for (const d of [0.045, -0.045])
        k.add(
          mt.white,
          loft([
            { z: z + d + 0.005, p: p(0.005) },
            { z: z + d - 0.005, p: p(0.005) },
          ]),
        )
    }
    for (let i = 0; i < 9; i++)
      for (const s of [1, -1]) k.add(mt.brass, sph(0.022, 8, 6), [s * 0.86, 3.32, -2.1 - i * 0.29])
    // ashpan
    k.add(mt.frame, box(1.5, 0.8, 2.3), [0, 1.28, -3.4])
    // chimney, dome, safety valves, snifting valve, whistle
    k.add(
      mt.black,
      new T.LatheGeometry(
        [
          [0.33, -0.12],
          [0.27, 0],
          [0.235, 0.08],
          [0.225, 0.22],
          [0.235, 0.3],
          [0.275, 0.32],
          [0.285, 0.35],
          [0.27, 0.385],
          [0.21, 0.385],
          [0.19, 0.2],
          [0.19, 0],
        ].map((p) => new T.Vector2(...p)),
        40,
      ),
      [0, BY + 0.905 - 0.13 + 0.12, 4.95],
    )
    k.add(
      mt.body,
      new T.LatheGeometry(
        [
          [0.5, -0.16],
          [0.38, -0.02],
          [0.335, 0.06],
          [0.32, 0.16],
          [0.27, 0.26],
          [0.17, 0.315],
          [0.001, 0.33],
        ].map((p) => new T.Vector2(...p)),
        36,
      ),
      [0, BY + 0.92 - 0.13 + 0.05, 0.35],
    )
    k.add(mt.brass, cyl(0.06, 0.09, 0.12, 16), [0, 3.81, 4.25])
    k.add(mt.brass, sph(0.075), [0, 3.88, 4.25], [0, 0, 0], [1, 0.55, 1])
    for (const x of [0.16, -0.16]) {
      k.add(mt.brass, cyl(0.07, 0.085, 0.13, 18), [x, 3.87, -3.55])
      k.add(mt.steel, cyl(0.05, 0.06, 0.07, 14), [x, 3.96, -3.55])
    }
    k.add(mt.brass, cyl(0.04, 0.04, 0.12, 14), [0.35, 3.86, -4.5])
    k.add(mt.brass, cyl(0.055, 0.055, 0.1, 14), [0.35, 3.97, -4.5])
    // handrails, ejector pipe, lubricators
    for (const s of [1, -1]) {
      k.add(mt.steel, bar([s * 0.86, 3.32, 5.9], [s * 0.88, 3.32, -1.6], 0.016))
      k.add(mt.steel, bar([s * 0.88, 3.32, -1.6], [s * 0.92, 3.32, -4.6], 0.016))
      for (const z of [5.7, 4.1, 2.6, 1, -0.6]) k.add(mt.steel, cyl(0.013, 0.02, 0.09, 8), [s * 0.83, 3.31, z], X)
      k.add(mt.black, box(0.2, 0.22, 0.3), [s * 1.1, 1.87, 1.1 + s * 0.2])
      k.add(
        mt.copper,
        pipe(
          [
            [s * 1.05, 1.95, 1.1],
            [s * 0.98, 2.4, 1.3],
            [s * 0.92, 2.6, 2.6],
            [s * 0.93, 2.4, 4.4],
          ],
          0.009,
          5,
        ),
      )
      k.add(
        mt.copper,
        pipe(
          [
            [s * 1.0, 1.7, -3.9],
            [s * 1.1, 2.1, -3.2],
            [s * 1.02, 2.75, -1.2],
            [s * 0.93, 2.85, 0.6],
          ],
          0.024,
        ),
      )
    }
    k.add(mt.steel, tor(0.86, 0.015, 6, 40, 1.95), [0, BY, 6.17], [0, 0, PI / 2 - 0.975], [0.86, 0.86, 1])
    k.add(mt.body, bar([-1.0, 2.95, -4.6], [-0.93, 2.95, 4.1], 0.055))
    // front footplating and steps
    k.add(mt.black, box(1.5, 0.05, 1.0), [0, 1.36, 6.35])
    // Exposed cylinders and steam chests
    for (const s of [1, -1]) {
      const x = s * 1.27
      k.add(mt.body, cyl(0.33, 0.33, 0.86, 36), [x, 1.02, 4.84], Z)
      for (const z of [4.4, 5.28]) k.add(mt.steel, cyl(0.31, 0.335, 0.05, 36), [x, 1.02, z], Z)
      k.add(mt.steel, cyl(0.13, 0.2, 0.08, 24), [x, 1.02, 5.33], Z)
      k.add(mt.body, cyl(0.2, 0.2, 1.06, 28), [s * 1.22, 1.5, 4.84], Z)
      for (const z of [4.28, 5.4]) k.add(mt.steel, cyl(0.12, 0.19, 0.06, 24), [s * 1.22, 1.5, z], Z)
      k.add(mt.body, box(0.42, 0.4, 0.84), [s * 1.24, 1.3, 4.84])
      for (const z of [4.52, 5.16])
        for (const d of [-0.03, 0.03]) k.add(mt.white, cyl(0.332, 0.332, 0.008, 36, true), [x, 1.02, z + d], Z)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU
        k.add(mt.steel, sph(0.017, 6, 5), [x + Math.cos(a) * 0.28, 1.02 + Math.sin(a) * 0.28, 5.31])
      }
    }
  }
  {
    const k = frameKit
    for (const s of [1, -1])
      for (const [y, z] of [
        [0.55, -5.95],
        [0.95, -5.95],
      ]) {
        k.add(mt.black, box(0.2, 0.025, 0.32), [s * 1.22, y, z])
      }
    for (const s of [1, -1]) k.add(mt.black, box(0.02, 0.95, 0.34), [s * 1.13, 0.95, -5.95])
    // sand pipes, brake blocks
    for (const z of DZ)
      for (const s of [1, -1]) {
        k.add(
          mt.iron,
          side(arcp(z, DR, 1.09, 0.05, 0.55, 6).concat(arcp(z, DR, 1.03, 0.55, 0.05, 6)), s > 0 ? 0.69 : -0.78, 0.09),
        )
        k.add(mt.frame, box(0.05, 0.8, 0.07), [s * 0.72, 1.55 - 0.15, z + 1.03])
      }
    // Drains and slide bars are common to both Pacific designs.
    for (const s of [1, -1]) {
      const x = s * 1.27
      for (const z of [4.5, 5.2])
        k.add(
          mt.copper,
          pipe(
            [
              [x, 0.7, z],
              [x, 0.52, z + 0.1],
              [x, 0.46, 5.9],
            ],
            0.018,
            6,
          ),
        )
      for (const y of [1.2, 1.26]) k.add(mt.steel, box(0.13, 0.035, 1.75), [x, y, 3.5])
      k.add(mt.steel, box(0.1, 0.05, 1.75), [x, 0.86, 3.5])
      k.add(mt.frame, box(0.4, 0.62, 0.08), [s * 0.86, 1.18, 2.6])
      k.add(mt.frame, box(0.4, 0.09, 0.5), [s * 0.86, 1.6, 1.95])
      k.add(mt.frame, box(0.06, 0.3, 0.12), [s * 0.92, 1.45, 1.95])
    }
  }
  /* cab */
  const needles = [],
    regulator = new T.Group()
  const CZ = -4.72,
    FY = 1.5,
    FHY = 2.08 // backhead plane, floor, firehole height
  {
    const k = LK,
      w = 1.36
    const wins = [rect(-5.5, 2.5, -5.02, 3.0), rect(-6.1, 2.5, -5.6, 3.0)]
    for (const s of [1, -1]) {
      const pts = [
        [-4.62, 1.4],
        [-4.62, 3.18],
        [-6.5, 3.18],
        [-6.42, 2.98],
        [-6.3, 2.7],
        [-6.28, 1.4],
      ]
      k.add(
        mt.body,
        side(
          pts.slice().reverse(),
          s > 0 ? w - 0.03 : -w,
          0.03,
          wins.map((h) => h),
        ),
      )
      k.add(mt.cabin, side(pts.slice().reverse(), s > 0 ? w - 0.036 : -w + 0.03, 0.006, wins))
      for (const h of wins)
        for (const [a, b] of [
          [h[0], h[1]],
          [h[1], h[2]],
          [h[2], h[3]],
          [h[3], h[0]],
        ])
          k.add(mt.brass, bar([s * (w + 0.002), a[1], a[0]], [s * (w + 0.002), b[1], b[0]], 0.011))
      // Inside window runners, cornice and recessed panels on the cab sides.
      k.add(mt.frame, box(0.086, 0.223, 1.94), [s * 1.327, 3.212, -5.545])
      k.add(mt.wood, box(0.093, 0.064, 1.932), [s * 1.308, 3.094, -5.545])
      for (const y of [2.489, 3.014]) {
        k.add(mt.frame, box(0.056, 0.048, 1.19), [s * 1.302, y, -5.56])
        k.add(mt.brass, box(0.013, 0.014, 1.216), [s * 1.269, y, -5.56])
      }
      for (const z of [-5.016, -5.56, -6.121]) k.add(mt.brass, box(0.061, 0.548, 0.027), [s * 1.296, 2.751, z])
      for (const y of [1.581, 2.357]) {
        k.add(mt.black, box(0.034, 0.031, 1.45), [s * 1.313, y, -5.458])
        for (let j = 0; j < 8; j++) k.add(mt.iron, cyl(0.016, 0.016, 0.039, 6), [s * 1.282, y, -4.844 - j * 0.178], X)
      }
      for (const z of [-4.741, -5.322, -6.176]) k.add(mt.black, box(0.034, 0.811, 0.032), [s * 1.31, 1.97, z])
      k.add(mt.steel, bar([s * (w + 0.03), 1.55, -6.35], [s * (w + 0.03), 2.7, -6.38], 0.016))
      k.add(mt.glass, box(0.12, 0.42, 0.012), [s * (w + 0.07), 2.75, -5.55])
      const L = [
        [-4.72, 1.5],
        [-4.72, 2.4],
        [-6.18, 2.4],
        [-6.18, 1.5],
      ]
      for (let i = 0; i < 4; i++) {
        const a = L[i],
          b = L[(i + 1) % 4]
        k.add(mt.black, bar([s * w, a[1], a[0]], [s * w, b[1], b[0]], 0.012))
      }
      k.add(mt.wood, box(0.09, 0.03, 1.1), [s * (w - 0.02), 2.49, -5.55])
    }
    const roof = (o) => {
      const p = []
      for (let i = 0; i <= 24; i++) {
        const a = lerp(0.24, PI - 0.24, i / 24)
        p.push([Math.cos(a) * (1.42 + o), 3.0 + Math.sin(a) * (0.93 + o)])
      }
      return p
    }
    const shell = (a, b, z0, z1) =>
      loft(
        [
          { z: z0, p: a },
          { z: z1, p: b },
        ],
        false,
      )
    k.add(mt.black, shell(roof(0.02), roof(0.02), -4.5, -6.85))
    {
      const g = shell(roof(0).reverse(), roof(0).reverse(), -4.5, -6.85)
      k.add(mt.floor, g)
    }
    k.add(mt.black, box(0.9, 0.03, 0.7), [0, 3.965, -5.6])
    // cab front (spectacle plate) around the firebox
    const o = [[-w, 1.4], [w, 1.4], [w, 3.18], ...roof(-0.02)],
      h = []
    for (let i = 0; i <= 20; i++) {
      const a = lerp(-0.12, PI + 0.12, i / 20)
      h.push([Math.cos(a) * 0.95, BY + Math.sin(a) * 0.95 - 0.02])
    }
    h.push([-1.02, 1.72], [1.02, 1.72])
    const wn = (s) => [
      [s * 1.08, 2.95],
      [s * 1.26, 2.95],
      [s * 1.26, 3.2],
      [s * 1.0, 3.4],
    ]
    k.add(mt.body, ext(shape(o, [h, wn(1), wn(-1)]), 0.03), [0, 0, -4.64])
    k.add(mt.cabin, ext(shape(o, [h, wn(1), wn(-1)]), 0.006), [0, 0, -4.647])
    for (const s of [1, -1]) {
      const rim = wn(s)
      for (let i = 0; i < rim.length; i++) {
        const p = rim[i],
          q = rim[(i + 1) % rim.length]
        k.add(mt.brass, bar([...p, -4.665], [...q, -4.665], 0.018))
      }
      for (const y of [1.576, 2.86]) k.add(mt.iron, box(0.31, 0.037, 0.026), [s * 1.16, y, -4.664])
      k.add(mt.copper, cyl(0.021, 0.021, 1.33, 10), [s * 1.193, 2.233, -4.694])
      for (const y of [1.636, 2.24, 2.812]) k.add(mt.brass, cyl(0.036, 0.036, 0.074, 6), [s * 1.193, y, -4.694])
    }
    // backhead with firehole
    const b = []
    for (let i = 0; i <= 24; i++) {
      const a = lerp(-0.12, PI + 0.12, i / 24)
      b.push([Math.cos(a) * 0.96, BY + Math.sin(a) * 0.96])
    }
    b.push([-1.05, 1.52], [1.05, 1.52])
    const fh = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * TAU
      return [Math.cos(a) * 0.26, FHY + Math.sin(a) * 0.185]
    })
    k.add(mt.soot, ext(shape(b, [fh]), 0.05), [0, 0, CZ - 0.03])
    const ring = ext(
      shape(
        fh.map((p) => [p[0] * 1.2, FHY + (p[1] - FHY) * 1.24]),
        [fh],
      ),
      0.05,
    )
    k.add(mt.iron, ring, [0, 0, CZ - 0.08])
    for (let i = 0; i < 34; i++) {
      const a = lerp(-0.05, PI + 0.05, i / 33)
      k.add(mt.iron, sph(0.014, 6, 4), [Math.cos(a) * 0.9, BY + Math.sin(a) * 0.9, CZ - 0.035])
    }
    // floor, regulator, gauges, pipework
    for (let i = 0; i < 10; i++) {
      const z = -4.716 - 0.195 * i
      k.add(mt.floor, box(2.6, 0.05, 0.193), [0, FY - 0.025, z])
      for (const s of [1, -1]) k.add(mt.iron, cyl(0.013, 0.013, 0.005, 6), [s * 0.708, FY, z])
    }
    k.add(mt.steel, cyl(0.05, 0.05, 0.1, 16), [0, 3.12, CZ - 0.08], Z)
    const handle = new Kit()
    handle.add(mt.steel, box(1.5, 0.045, 0.03), [0.02, 0, 0])
    for (const s of [1, -1]) {
      handle.add(mt.brass, cyl(0.038, 0.038, 0.176, 12), [s * 0.72, 0, -0.079], Z)
      handle.add(mt.wood, cyl(0.029, 0.031, 0.127, 12), [s * 0.72, 0, -0.112], Z)
    }
    handle.build(regulator)
    regulator.position.set(0, 3.12, CZ - 0.13)
    loco.add(regulator)
    k.add(mt.copper, cyl(0.02, 0.02, 0.16, 10), [0.74, 3.17, CZ - 0.18], Z)
    const G = [
      [0.0, 3.5, 0.1],
      [0.28, 3.42, 0.085],
      [-0.28, 3.42, 0.085],
      [0.5, 3.28, 0.07],
      [-0.52, 3.28, 0.075],
    ]
    const dials = [
      ['BOILER', 250],
      ['VACUUM', 30],
      ['STEAM', 250],
      ['MPH', 120],
      ['CHEST', 250],
    ]
    for (const [index, [x, y, r]] of G.entries()) {
      k.add(mt.brass, cyl(r, r, 0.06, 28), [x, y, CZ - 0.08], Z)
      k.add(mt.gauge, cyl(r * 0.86, r * 0.86, 0.065, 28), [x, y, CZ - 0.08], Z)
      const [name, limit] = dials[index]
      const face = decal(r * 1.69, r * 1.69, 256, 256, (g) => {
        g.translate(128, 128)
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.strokeStyle = '#342518'
        g.beginPath()
        g.arc(0, 0, 121, 0, TAU)
        g.stroke()
        for (let j = 0; j <= 50; j++) {
          const t = lerp(-2.25, 2.25, j / 50)
          g.save()
          g.rotate(t)
          g.fillStyle = j >= 45 ? '#c52e17' : '#241609'
          g.fillRect(-2, -117, j % 10 ? 2.5 : 5, j % 10 ? 10 : 21)
          g.restore()
          if (j % 10 === 0) {
            g.font = 'bold 22px Georgia'
            g.fillStyle = '#191613'
            g.fillText(Math.round((j * limit) / 50), Math.sin(t) * 78, -Math.cos(t) * 78)
          }
        }
        g.font = 'bold 18px Georgia'
        g.fillText(name, 0, 58)
        g.font = 'bold 14px Georgia'
        g.fillText('S 729', 0, 85)
      })
      face.rotation.y = PI
      face.position.set(x, y, CZ - 0.114)
      loco.add(face)
      const needle = new T.Mesh(box(0.008, r * 0.9, 0.005).translate(0, r * 0.3, 0), mt.dark)
      needle.position.set(x, y, CZ - 0.118)
      loco.add(needle)
      needles.push(needle)
      k.add(mt.brass, cyl(0.011, 0.011, 0.012, 10), [x, y, CZ - 0.122], Z)
      k.add(
        mt.copper,
        pipe(
          [
            [x, y - r, CZ - 0.07],
            [x * 0.8, y - r - 0.12, CZ - 0.06],
            [x * 0.5, 2.95, CZ - 0.05],
          ],
          0.008,
          6,
        ),
      )
    }
    for (const x of [0.36, -0.36]) {
      k.add(mt.glass, box(0.09, 0.36, 0.08), [x, 2.72, CZ - 0.1])
      k.add(mt.white, cyl(0.011, 0.011, 0.32, 8), [x, 2.72, CZ - 0.1])
      for (const y of [2.52, 2.92]) {
        k.add(mt.brass, cyl(0.03, 0.03, 0.09, 12), [x, y, CZ - 0.09])
        k.add(mt.brass, box(0.02, 0.02, 0.14), [x + 0.04, y, CZ - 0.1])
      }
    }
    for (const s of [1, -1]) {
      k.add(
        mt.copper,
        pipe(
          [
            [s * 0.6, 3.3, CZ - 0.06],
            [s * 0.74, 2.9, CZ - 0.1],
            [s * 0.82, 2.3, CZ - 0.12],
            [s * 0.9, 1.55, CZ - 0.15],
          ],
          0.026,
        ),
      )
      k.add(
        mt.copper,
        pipe(
          [
            [s * 0.5, 3.4, CZ - 0.05],
            [s * 0.88, 3.05, CZ - 0.1],
            [s * 1.0, 2.4, CZ - 0.1],
            [s * 1.05, 1.55, CZ - 0.1],
          ],
          0.018,
        ),
      )
      for (const y of [2.45, 2.75]) k.add(mt.brass, cyl(0.045, 0.045, 0.05, 12), [s * 0.78, y, CZ - 0.16], Z)
      for (const y of [2.45, 2.75]) k.add(mt.red, tor(0.05, 0.01, 6, 16), [s * 0.78, y, CZ - 0.2])
    }
    // Pipe unions, handwheel spokes, water glass guards and washout plugs.
    for (const s of [1, -1]) {
      for (const y of [2.45, 2.75]) {
        for (let i = 0; i < 3; i++)
          k.add(mt.red, box(0.099, 0.009, 0.009), [s * 0.78, y, CZ - 0.202], [0, 0, (i * PI) / 3])
        k.add(mt.brass, cyl(0.016, 0.016, 0.045, 6), [s * 0.78, y, CZ - 0.205], Z)
      }
      for (const y of [1.66, 1.915, 2.21, 2.599, 2.871]) {
        const x = s * (0.889 - (y - 1.66) * 0.121)
        k.add(mt.brass, cyl(0.04, 0.04, 0.057, 6), [x, y, CZ - 0.124])
        k.add(mt.iron, cyl(0.035, 0.035, 0.054, 6), [s * 0.598, y, CZ - 0.063], Z)
      }
      for (const d of [-1, 1]) k.add(mt.brass, cyl(0.007, 0.007, 0.365, 6), [s * 0.36 + 0.047 * d, 2.718, CZ - 0.121])
      k.add(mt.copper, bar([s * 0.36, 2.538, CZ - 0.091], [s * 0.36, 2.362, CZ - 0.091], 0.015))
      k.add(mt.brass, cyl(0.042, 0.042, 0.114, 6), [s * 0.36, 2.38, CZ - 0.111], Z)
    }
    for (let j = 0; j < 16; j++) {
      const t = (TAU * j) / 16
      k.add(mt.steel, cyl(0.011, 0.011, 0.016, 6), [Math.cos(t) * 0.29, FHY + Math.sin(t) * 0.211, CZ - 0.083], Z)
    }
    // screw reverser and brake on the driver's side, seats
    k.add(mt.iron, box(0.16, 0.75, 0.2), [0.92, 1.85, -5.0])
    k.add(mt.steel, tor(0.13, 0.013, 8, 24), [0.92, 2.3, -5.06], [0.9, 0, 0])
    for (let i = 0; i < 3; i++) {
      const a = (i * PI) / 3,
        dx = 0.13 * Math.cos(a),
        dy = 0.13 * Math.sin(a)
      k.add(
        mt.steel,
        bar(
          [0.92 - dx, 2.3 - 0.622 * dy, -5.06 - 0.783 * dy],
          [0.92 + dx, 2.3 + 0.622 * dy, -5.06 + 0.783 * dy],
          0.009,
        ),
      )
    }
    k.add(mt.brass, cyl(0.025, 0.025, 0.113, 8), [1.05, 2.35, -5.109], [0.9, 0, 0])
    k.add(mt.brass, cyl(0.03, 0.03, 0.5, 10), [0.72, 2.45, CZ - 0.2], X)
    k.add(mt.brass, box(0.03, 0.18, 0.03), [0.6, 2.52, CZ - 0.24])
    for (const s of [1, -1]) {
      k.add(mt.wood, box(0.4, 0.06, 0.42), [s * 1.05, 2.12, -5.75])
      k.add(mt.frame, box(0.34, 0.6, 0.36), [s * 1.08, 1.8, -5.75])
    }
  }
  /* firebox interior */
  const fireU = { t: { value: 0 }, heat: { value: 1 }, stoked: { value: 0 } }
  const spill = { value: 1 }
  fireBed(loco, CZ, fireU)
  const fireGLSL = `float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return .5*n(p)+.25*n(p*2.03+3.)+.125*n(p*4.1+7.)+.0625*n(p*8.3);}
vec3 ramp(float x){return vec3(1.,.13,.012)*smoothstep(.12,.55,x)*1.1+vec3(1.,.36,.03)*smoothstep(.45,.95,x)*1.3+vec3(1.,.72,.3)*smoothstep(.95,1.4,x)*2.;}`
  {
    const mat = new T.ShaderMaterial({
      // Leave the opening clear so the bed and the flames can be seen.
      side: T.BackSide,
      uniforms: fireU,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p;uniform float t,heat;${fireGLSL}
  void main(){float f;if(p.y<-.55){vec3 q=vec3(p.x*7.,p.z*7.,0.);float c=n(q)*.6+n(q*2.3)*.4;f=.12+.8*smoothstep(.35,.62,c)+.22*n(vec3(p.xz*3.,t*2.));}
    else{float y=p.y+.6;f=fb(vec3(p.x*3.4,y*2.1-t*3.6,p.z*3.+t*.6))*2.7-.62-y*.34;f+=.12*sin(t*17.+p.x*4.)*n(vec3(t*5.,p.x,0.));}
    gl_FragColor=vec4(ramp(f*heat)*.38+vec3(.11,.009,0.),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
    })
    const m = new T.Mesh(box(1.8, 1.3, 2.5), mat)
    m.position.set(0, 2.3, CZ + 1.27)
    loco.add(m)
    // tongues of flame between the hole and the back wall
    const fm = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: fireU,
      vertexShader: `varying vec2 u;varying float s;void main(){u=uv;s=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 u;varying float s;uniform float t,heat;${fireGLSL}
  void main(){
    vec2 q=vec2(u.x*12.+s*21.,u.y*4.-t*3.2);
    float swirl=n(vec3(q*.7,t*1.6));
    float a=fb(vec3(q+vec2(2.*swirl,0.),t*.74+s*9.))*1.95-(u.y-.18)*1.57;
    a*=smoothstep(.01,.24,u.x)*(1.-smoothstep(.76,.99,u.x));
    gl_FragColor=vec4(ramp(a*heat)*.126,smoothstep(.25,.76,a));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
    })
    const l = []
    for (let i = 0; i < 4; i++) {
      const g = new T.PlaneGeometry(1.6, 1.1)
      g.translate(0, 0, i * 0.191)
      l.push(g.toNonIndexed())
    }
    const f = new T.Mesh(merge(l), fm)
    f.position.set(0, 2.24, CZ + 0.065)
    loco.add(f)
  }
  const glow = new T.Mesh(
    new T.PlaneGeometry(1.5, 2.2),
    new T.MeshBasicMaterial({
      color: 0xff5a14,
      transparent: true,
      opacity: 0.5,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  glow.rotation.x = -PI / 2
  glow.position.set(0, 0.02, -3.4)
  loco.add(glow)
  const fireLight = new T.PointLight(0xff7a2a, 8, 9, 1.7)
  fireLight.position.set(0, 2.1, CZ - 0.4)
  loco.add(fireLight)
  const doorL = new T.Group()
  {
    const k = new Kit()
    k.add(
      mt.iron,
      ext(
        shape(
          Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * TAU
            return [0.3 + Math.cos(a) * 0.3, Math.sin(a) * 0.22]
          }),
        ),
        0.03,
      ),
    )
    k.add(mt.steel, cyl(0.015, 0.015, 0.2, 8), [0.5, 0.05, -0.06], Z)
    for (const s of [1, -1]) {
      k.add(mt.iron, box(0.392, 0.024, 0.026), [0.289, s * 0.112, 0.032])
      for (const x of [0.135, 0.442]) k.add(mt.steel, cyl(0.014, 0.014, 0.036, 6), [x, s * 0.112, 0.046], Z)
    }
    k.add(mt.iron, cyl(0.028, 0.028, 0.299, 12), [0, 0, 0])
    k.add(mt.black, bar([0.476, 0, 0.04], [0.63, 0, 0.102], 0.021))
    k.add(mt.brass, cyl(0.016, 0.016, 0.142, 10), [0.617, 0, 0.105])
    k.build(doorL)
    doorL.position.set(-0.31, FHY, CZ - 0.12)
    loco.add(doorL)
  }
  function finish(k, casing) {
    const body = k.build()
    for (const mesh of body.children) {
      if (mesh.material === mt.lamp) continue
      const cabin = mesh.material === mt.cabin
      const nose = mesh.material === casing
      const enamel = nose || mesh.material === mt.body
      locomotiveLight(mesh, spill, nose ? lining : '')
      if (enamel) mesh.material.color = mt.body.color
      if (cabin) mesh.material.color = mt.cabin.color
    }
    return body
  }
  loco.add(finish(LK))
  chassis.add(finish(frameKit))
  // Each engine shares the cab, tender, fire, crew and coaches. Only the
  // Pacifics share a chassis. Build the King and its own gear on demand.
  let king
  const boilers = new Map()
  function boiler(streamlined) {
    const k = new Kit()
    let casing
    if (streamlined) casing = skimmer(k, mt, { loft, side, bar, ext, shape, gauge: GA })
    else conventional(k)
    const body = finish(k, casing)
    loco.add(body)
    body.name = streamlined ? 'Blue Skimmer' : 'Flying Sprunkiman'
    const number = streamlined ? 'S318' : 'S729'
    /* lettering */
    for (const s of [1, -1]) {
      const n = decal(1.0, 0.36, 512, 184, (g, w, h) => gilt(g, number, w / 2, h / 2, 170))
      n.position.set(s * 1.364, 1.98, -5.45)
      n.rotation.y = (s * PI) / 2
      body.add(n)
      const p = decal(1.5, 0.17, 1024, 116, (g, w, h) => {
        g.fillStyle = '#d2a23c'
        g.fillRect(0, 0, w, h)
        g.fillStyle = '#141414'
        g.fillRect(8, 8, w - 16, h - 16)
        g.fillStyle = '#e6bd5c'
        g.font = streamlined ? '700 92px sans-serif' : '700 74px "Gill Sans","Gill Sans MT",Cabin,sans-serif'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.letterSpacing = '8px'
        g.fillText(streamlined ? 'BLUE SKIMMER' : 'FLYING SPRUNKIMAN', w / 2, h / 2 + 4)
      })
      if (streamlined) p.position.set(s * 1.056, 2.5, 2.9)
      else p.position.set(s * 1.275, 1.98, 0)
      p.rotation.y = (s * PI) / 2
      body.add(p)
    }
    {
      const n = decal(1.5, 0.3, 768, 154, (g, w, h) => {
        gilt(g, 'No', w * (streamlined ? .24 : .13), h / 2, 110)
        gilt(g, number, w * (streamlined ? .71 : .8), h / 2, streamlined ? 100 : 130)
      })
      n.position.set(0, 1.1, streamlined ? 7.312 : 6.962)
      body.add(n)
    }
    return body
  }

  /* ───────── motion: rods and Walschaerts gear, solved from the crank angle ───────── */
  const PH = [0, TAU / 3],
    RL = 3.05,
    CY = 1.02
  const gear = [1, -1].map((s, i) => {
    const g = new T.Group()
    chassis.add(g)
    g.position.x = s * 0.24
    const xc = s * 0.93,
      xr = s * 1.03,
      o = { s, ph: PH[i], xc, xr }
    let k = new Kit()
    for (const z of [1.105, -1.105]) {
      k.add(mt.steel, box(0.045, 0.105, 2.0), [0, 0, z])
      k.add(mt.iron, box(0.05, 0.045, 1.75), [0, 0, z])
    }
    for (const z of DZ) {
      k.add(mt.steel, cyl(0.115, 0.115, 0.07, 24), [0, 0, z], X)
      k.add(mt.brass, cyl(0.075, 0.075, 0.075, 20), [0, 0, z], X)
      k.add(mt.steel, cyl(0.05, 0.05, 0.1, 16), [0, 0, z], X)
    }
    o.coup = k.build()
    g.add(o.coup)
    k = new Kit()
    k.add(
      mt.steel,
      loft([
        {
          z: RL,
          p: [
            [0.025, -0.05],
            [0.025, 0.05],
            [-0.025, 0.05],
            [-0.025, -0.05],
          ],
        },
        {
          z: 0,
          p: [
            [0.03, -0.075],
            [0.03, 0.075],
            [-0.03, 0.075],
            [-0.03, -0.075],
          ],
        },
      ]),
    )
    k.add(mt.iron, box(0.066, 0.05, RL - 0.5), [0, 0, RL / 2])
    k.add(mt.steel, cyl(0.14, 0.14, 0.09, 24), [0, 0, 0], X)
    k.add(mt.brass, cyl(0.085, 0.085, 0.1, 20), [0, 0, 0], X)
    k.add(mt.steel, cyl(0.08, 0.08, 0.08, 20), [0, 0, RL], X)
    o.con = k.build()
    g.add(o.con)
    k = new Kit()
    k.add(mt.steel, box(0.15, 0.36, 0.28), [0, 0.02, 0])
    k.add(mt.steel, cyl(0.055, 0.055, 0.18, 16), [0, 0, 0], X)
    k.add(mt.steel, cyl(0.042, 0.042, 1.15, 14), [0, 0, 0.66], Z)
    k.add(mt.steel, box(0.04, 0.36, 0.06), [s * 0.04, -0.27, 0])
    o.cross = k.build()
    g.add(o.cross)
    o.ret = unitBar(0.045, 0.1, mt.steel)
    o.ecc = unitBar(0.035, 0.06, mt.steel)
    o.rad = unitBar(0.035, 0.055, mt.steel)
    o.comb = unitBar(0.035, 0.05, mt.steel)
    o.union = unitBar(0.03, 0.045, mt.steel)
    o.val = unitBar(0, 0, mt.steel, 0.024)
    k = new Kit()
    k.add(
      mt.steel,
      side([...arcp(-1.2, 0, 1.24, -0.27, 0.27, 10), ...arcp(-1.2, 0, 1.16, 0.27, -0.27, 10)], -0.03, 0.06),
    )
    k.add(mt.steel, box(0.05, 0.2, 0.05), [0, -0.4, 0])
    k.add(mt.brass, cyl(0.03, 0.03, 0.12, 12), [0, 0, 0], X)
    o.link = k.build()
    g.add(o.ret, o.ecc, o.rad, o.comb, o.union, o.val, o.link)
    return o
  })
  const A = V(),
    B = V(),
    E = V(),
    F = V(),
    C1 = V(),
    C2 = V()
  let cutoff = 0.5
  function motion(th) {
    for (const d of drivers) d.rotation.x = th
    for (const o of gear) {
      const a = th + o.ph,
        py = Math.cos(a) * CR,
        pz = Math.sin(a) * CR
      o.coup.position.set(o.xc, DR + py, 0)
      o.coup.children.forEach((c) => (c.position.z = pz))
      const dy = CY - (DR + py),
        zc = pz + Math.sqrt(RL * RL - dy * dy)
      o.con.position.set(o.xr, DR + py, pz)
      o.con.rotation.x = -Math.atan2(dy, zc - pz)
      o.cross.position.set(o.xr, CY, zc)
      const xo = o.s * 1.13,
        ea = a - PI / 2 - 0.15
      A.set(xo, DR + py, pz)
      E.set(xo, DR + Math.cos(ea) * 0.17, Math.sin(ea) * 0.17)
      setBar(o.ret, A, E)
      const swing = (Math.sin(ea) * 0.17) / 0.5
      F.set(xo - o.s * 0.06, 1.42 - Math.cos(swing) * 0.5, 1.95 + Math.sin(swing) * 0.5)
      E.x = xo + o.s * 0.01
      setBar(o.ecc, E, F)
      o.link.position.set(xo - o.s * 0.12, 1.42, 1.95)
      o.link.rotation.x = -swing
      const ld = -cutoff * 0.24,
        lz = 1.95 - Math.sin(swing) * ld,
        rx = o.s * 0.99
      A.set(rx, 1.42 + ld, lz + 0.02)
      const ux = o.s * 1.11
      C1.set(ux, 0.62, zc + 0.36)
      C2.set(ux, 1.52, 3.62 + (lz - 1.95) * 0.8 + (zc - 3.05) * -0.12)
      B.set(ux, 1.44, 3.62 + (lz - 1.95))
      setBar(o.rad, A, B)
      setBar(o.comb, C2, C1)
      A.set(ux, 0.62, zc)
      setBar(o.union, A, C1)
      A.set(o.s * 0.98, 1.5, C2.z)
      B.set(o.s * 0.98, 1.5, 4.3)
      setBar(o.val, A, B)
    }
  }

  /* ───────── corridor tender ───────── same axes as the engine, own group so it can articulate */
  const tender = new T.Group(),
    TZ = -10.33,
    tAx = []
  {
    const k = new Kit(),
      z = (v) => v - TZ
    for (let i = 0; i < 4; i++) tAx.push(axle(tender, 0.635, z(-7.892 - i * 1.6257), { spokes: 12 }))
    const W = 1.33
    for (const s of [1, -1]) {
      const wh = [0, 1, 2, 3].map((i) => z(-7.892 - i * 1.6257)),
        pts = [
          [z(-6.6), 1.35],
          [z(-13.6), 1.35],
          [z(-13.6), 0.95],
        ]
      for (const c of wh.slice().reverse()) {
        pts.push(
          [c - 0.62, 0.8],
          [c - 0.5, 0.62],
          [c - 0.2, 0.62],
          [c - 0.2, 0.95],
          [c + 0.2, 0.95],
          [c + 0.2, 0.62],
          [c + 0.5, 0.62],
          [c + 0.62, 0.8],
        )
      }
      pts.push([z(-6.6), 0.95])
      k.add(mt.frame, side(pts.reverse(), s > 0 ? 0.98 : -1.02, 0.04))
      for (const c of wh) {
        k.add(mt.black, box(0.2, 0.3, 0.27), [s * 1.08, 0.635, c])
        k.add(mt.steel, box(0.02, 0.12, 0.16), [s * 1.19, 0.64, c])
        for (let j = 0; j < 6; j++)
          k.add(mt.iron, box(0.09, 0.025, 1.05 - j * 0.15), [s * 1.09, 1.08 - j * 0.027 + 0.02, c])
        k.add(mt.iron, box(0.05, 0.2, 0.04), [s * 1.09, 1.1, c + 0.5])
        k.add(mt.iron, box(0.05, 0.2, 0.04), [s * 1.09, 1.1, c - 0.5])
      }
    }
    k.add(mt.black, box(2.66, 0.06, 7.05), [0, 1.29, z(-10.1)])
    k.add(mt.frame, box(1.7, 0.5, 6.4), [0, 1.01, z(-10.3)])
    // tank body with turned-in top
    const prof = [
      [W, 1.41],
      [W, 2.85],
      [W - 0.03, 3.02],
      [W - 0.12, 3.18],
      [W - 0.24, 3.27],
      [-W + 0.24, 3.27],
      [-W + 0.12, 3.18],
      [-W + 0.03, 3.02],
      [-W, 2.85],
      [-W, 1.41],
    ]

    // A through corridor under the coal bunker connects to the saloons.
    // Leave it open at the footplate and at the rear gangway.
    k.add(
      mt.body,
      loft(
        [
          { z: z(-7.5), p: prof },
          { z: z(-13.55), p: prof },
        ],
        false,
      ),
    )
    k.add(
      mt.black,
      ext(
        shape([
          ...prof.slice(1, 9).map((p) => [p[0] * 1.004, p[1] + 0.008]),
          ...prof
            .slice(1, 9)
            .reverse()
            .map((p) => [p[0] * 0.99, p[1] - 0.02]),
        ]),
        6.06,
      ),
      [0, 0, z(-13.555)],
    )
    for (const s of [1, -1]) {
      const L = [
        [-7.7, 1.55],
        [-7.7, 2.78],
        [-13.35, 2.78],
        [-13.35, 1.55],
      ]
      for (let i = 0; i < 4; i++) {
        const a = L[i],
          b = L[(i + 1) % 4]
        k.add(mt.black, bar([s * W, a[1], z(a[0])], [s * W, b[1], z(b[0])], 0.02))
        const f = 0.035
        k.add(
          mt.white,
          bar(
            [s * (W + 0.001), a[1] + (a[1] < 2 ? f : -f), z(a[0] + (a[0] > -9 ? -f : f))],
            [s * (W + 0.001), b[1] + (b[1] < 2 ? f : -f), z(b[0] + (b[0] > -9 ? -f : f))],
            0.006,
          ),
        )
      }
      k.add(mt.black, box(0.03, 0.4, 4.1), [s * 1.0, 3.42, z(-9.6)])
      k.add(mt.body, box(0.03, 0.95, 0.85), [s * W, 1.87, z(-7.05)])
      k.add(mt.steel, bar([s * W, 2.34, z(-6.66)], [s * W, 1.45, z(-6.66)], 0.016))
      k.add(mt.black, box(0.2, 0.025, 0.32), [s * 1.2, 0.55, z(-6.95)])
      k.add(mt.black, box(0.2, 0.025, 0.32), [s * 1.2, 0.95, z(-6.95)])
      k.add(mt.black, box(0.02, 0.9, 0.34), [s * 1.1, 0.95, z(-6.95)])
    }
    k.add(mt.red, box(2.5, 0.4, 0.05), [0, 1.1, z(-13.62)])
    k.add(mt.floor, box(2.6, 0.05, 1.15), [0, FY - 0.025, z(-6.98)])
    k.add(mt.iron, box(1.0, 0.02, 0.5), [0, FY + 0.01, z(-6.6)])
    // front bulkhead, lockers, shovelling plate and coal door
    k.add(mt.steel, bar([0.8, 2.5, z(-7.3)], [0.8, 3.1, z(-7.3)], 0.02))
    k.add(mt.steel, tor(0.12, 0.014, 8, 22), [0.8, 3.1, z(-7.3)], [PI / 2, 0, 0])
    k.add(mt.black, cyl(0.28, 0.28, 0.14, 24), [0.45, 3.34, z(-12.6)])
    k.add(mt.black, box(0.7, 0.1, 1.8), [-0.75, 3.32, z(-12.5)])
    k.add(mt.black, box(2.1, 0.42, 0.03), [0, 3.42, z(-11.65)])
    k.build(tender)
    // coal: heap plus a run of loose lumps down onto the shovelling plate
    const heap = (x, zz) =>
      3.2 +
      0.62 * sst(1.08, 0.2, Math.abs(x)) * sst(-11.7, -10.6, zz) * sst(-7.4, -8.5, zz) +
      0.12 * noise(x * 4, zz * 4)
    const pg = new T.PlaneGeometry(2.0, 4.1, 16, 32)
    pg.rotateX(-PI / 2)
    {
      const p = pg.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          zz = p.getZ(i) - 9.6
        p.setXYZ(i, x, heap(x, zz) - 0.03, z(zz))
      }
      pg.computeVertexNormals()
    }
    const h = new T.Mesh(pg, mt.coal)
    h.castShadow = h.receiveShadow = true
    tender.add(h)
    const lump = new T.IcosahedronGeometry(0.085, 0)
    {
      const p = lump.attributes.position
      for (let i = 0; i < p.count; i++) {
        const f = 0.75 + 0.5 * hash(Math.round(p.getX(i) * 90), Math.round(p.getY(i) * 90), Math.round(p.getZ(i) * 90))
        p.setXYZ(i, p.getX(i) * f * 1.15, p.getY(i) * f * 0.8, p.getZ(i) * f)
      }
      lump.computeVertexNormals()
    }
    const N = 1500,
      im = new T.InstancedMesh(lump, mt.coal, N),
      r = rng(3)
    for (let i = 0; i < N; i++) {
      let x,
        y,
        zz,
        s = 0.45 + r() * 1.1
      if (i < 1290) {
        x = (r() * 2 - 1) * 0.96
        zz = -11.6 + r() * 4.05
        y = heap(x, zz) + 0.01
      } else {
        x = 0.414 + (r() * 2 - 1) * 0.37
        const t = r()
        zz = -7.02 + t * 0.83
        y = 1.81 + (1 - t) * 0.32 * r()
        s *= 0.8
      }
      m4.compose(V(x, y, z(zz)), q0.setFromEuler(e0.set(r() * 6, r() * 6, r() * 6)), V(s, s, s))
      im.setMatrixAt(i, m4)
    }
    im.castShadow = im.receiveShadow = true
    im.frustumCulled = false
    tender.add(im)
    tender.userData.lump = lump
    for (const s of [1, -1]) {
      const d = decal(3.4, 0.62, 1024, 187, (g, w, h) => gilt(g, 'SPR', w / 2, h / 2, 176, 90))
      d.position.set(s * (W + 0.004), 2.17, z(-10.5))
      d.rotation.y = (s * PI) / 2
      tender.add(d)
    }
  }

  /* ───────── crew ───────── */
  // Keep the shovel and regulator keyframes. Use the equipped Rail cast
  // and the same floating hands used for passenger gestures.
  function footplateCast(index, role) {
    const g = new T.Group(),
      pivot = new T.Group(),
      body = pack.figure(index)
    g.name = role + ' · ' + pack.cards[index].name
    const bounds = new T.Box3().setFromObject(body)
    const size = bounds.getSize(V())
    const seated = role === 'Driver'
    const scale = Math.min((seated ? 1.04 : 1.54) / size.y, 0.8 / size.x, 0.72 / size.z)
    body.scale.multiplyScalar(scale)
    body.position.y -= scale * bounds.min.y + 0.62
    pivot.add(body)
    g.add(pivot)
    loco.add(g)
    const hands = [0, 1].map(() => {
      const hand = new T.Mesh(sph(0.078, 12, 8), M(pack.cards[index].color))
      g.add(hand)
      return hand
    })
    return {
      g,
      pose({ hip, yaw, lean, roll = 0, hands: grips, hy = 0 }) {
        const floor = seated ? 2.15 : FY
        pivot.position.set(hip.x, floor + 0.62 + (hip.y - FY - 0.93) * 0.45, hip.z)
        pivot.rotation.set(lean * 0.52, yaw + hy, roll, 'YXZ')
        hands.forEach((h, i) => h.position.copy(grips[i]))
      },
    }
  }
  const driver = footplateCast(pilot, 'Driver'),
    fireman = footplateCast(pilot === 0 ? 1 : 0, 'Fireman')
  const shovel = new T.Group()
  {
    const k = new Kit()
    k.add(mt.ash, cyl(0.017, 0.019, 0.66, 10), [0, 0, 0.37], Z)
    k.add(mt.ash, cyl(0.021, 0.021, 0.17, 10), [0, 0, 0.03], X)
    for (const z of [0.14, 0.17, 0.61]) k.add(mt.brass, cyl(0.023, 0.023, 0.026, 10), [0, 0, z], Z)
    for (const s of [1, -1]) k.add(mt.ash, bar([s * 0.06, 0, 0.03], [0, 0, 0.13], 0.01))
    k.add(mt.steel, box(0.25, 0.012, 0.32), [0, -0.03, 0.86], [0.05, 0, 0])
    for (const s of [1, -1]) k.add(mt.steel, box(0.012, 0.06, 0.32), [s * 0.125, -0.005, 0.86], [0.05, 0, 0])
    k.add(mt.steel, box(0.25, 0.06, 0.012), [0, -0.005, 0.7])
    k.add(mt.steel, cyl(0.022, 0.03, 0.1, 8), [0, -0.01, 0.68], Z)
    k.build(shovel)
  }
  const load = new T.Group()
  {
    const r = rng(9)
    for (let i = 0; i < 15; i++) {
      const o = new T.Mesh(tender.userData.lump, mt.coal)
      o.position.set((r() - 0.5) * 0.17, 0.0 + r() * 0.06, 0.8 + (r() - 0.5) * 0.24 + 0.06)
      o.rotation.set(r() * 6, r() * 6, r() * 6)
      o.scale.setScalar(0.45 + r() * 0.3)
      o.castShadow = true
      load.add(o)
    }
    shovel.add(load)
  }
  loco.add(shovel)
  /* shovelling cycle: time, blade xyz, grip xyz, hip x z, body yaw, lean */
  const K = [
    [0, 0.1, 1.84, -7.0, 0.3, 2.36, -6.32, 0.52, -6.05, PI + 0.25, 0.42],
    [0.5, 0.1, 1.82, -7.42, 0.24, 2.24, -6.72, 0.48, -6.28, PI + 0.2, 0.62],
    [0.95, 0.12, 2.12, -7.12, 0.34, 2.28, -6.38, 0.5, -6.1, PI + 0.25, 0.36],
    [1.5, -0.42, 2.2, -6.12, 0.4, 2.32, -6.0, 0.62, -5.98, PI * 1.5, 0.2],
    [1.95, 0.0, 2.13, -5.36, -0.32, 2.36, -6.08, 0.56, -5.92, TAU - 0.3, 0.28],
    [2.25, 0.0, 2.1, -4.78, -0.46, 2.32, -5.53, 0.5, -5.72, TAU - 0.25, 0.46],
    [2.6, 0.0, 2.16, -5.35, -0.32, 2.36, -6.08, 0.56, -5.92, TAU - 0.3, 0.24],
    [3.1, -0.4, 2.05, -6.1, 0.4, 2.3, -6.0, 0.62, -5.98, PI * 1.5, 0.2],
    [3.7, 0.1, 1.84, -7.0, 0.3, 2.36, -6.32, 0.52, -6.05, PI + 0.25, 0.42],
  ]
  const crew = { t: 0, n: 0, rest: 0, door: 0.85, fired: 0, ev: [] }
  const kf = Array(10).fill(0)
  function key(t) {
    let i = 0
    while (i < K.length - 2 && t > K[i + 1][0]) i++
    const a = K[i],
      b = K[i + 1],
      u = sst(0, 1, (t - a[0]) / (b[0] - a[0]))
    for (let c = 0; c < 10; c++) kf[c] = lerp(a[c + 1], b[c + 1], u)
    return kf
  }
  const coalFly = []
  for (let i = 0; i < 14; i++) {
    const o = new T.Mesh(tender.userData.lump, mt.coal)
    o.visible = false
    o.scale.setScalar(0.5)
    loco.add(o)
    coalFly.push({ o, v: V(), l: 0 })
  }
  let whistling = 0
  // Manual firing uses the scuttle. The crew still scoops from the tender.
  const tools = firingTools(Kit, mt, tender.userData.lump, train[0], loco, shovel, doorL)
  const loadedAt = 1.88,
    finishedAt = 3.7
  let inCab = false,
    manual = false,
    target = 0
  function crewStep(dt, time, parked) {
    const c = crew,
      pt = c.t
    if (parked) c.rest = 0
    else if (c.rest > 0) {
      c.rest -= dt
      if (c.rest <= 0) {
        c.t = 0
        c.n = 0
      }
    } else {
      // Move the blade promptly on a grab, preserving the event thresholds
      // and the weight of the follow-through once the coal leaves the blade.
      const rate = c.t < loadedAt ? 3.4 : c.t > 2.45 ? 1.7 : 1
      c.t = manual ? Math.min(target, c.t + dt * rate) : c.t + dt
      const cross = (x) => pt < x && c.t >= x
      if (cross(0.3)) c.ev.push('scoop')
      if (cross(1.35)) c.ev.push('door')
      if (cross(2.2)) {
        c.ev.push('throw')
        c.fired = 1
        coalFly.forEach((f) => {
          f.o.visible = true
          f.l = 0.45
          f.o.position.set((rt() - 0.5) * 0.16, 2.14 + rt() * 0.05, CZ - 0.12)
          f.v.set((rt() - 0.5) * 1.2, 0.5 + rt() * 0.5, 3 + rt() * 2)
        })
      }
      if (cross(2.9)) c.ev.push('shut')
      if (c.t >= finishedAt) {
        c.t = 0
        if (manual) {
          target = 0
          manual = false
        } else if (++c.n >= 7) c.rest = 11
      }
    }
    for (const f of coalFly)
      if (f.o.visible) {
        f.l -= dt
        f.v.y -= 9.8 * dt
        f.o.position.addScaledVector(f.v, dt)
        f.o.rotation.x += dt * 9
        if (f.l < 0 || f.o.position.y < 1.8) f.o.visible = false
      }
    const want = c.t > 1.35 && c.t < 2.9 && !(c.rest > 0) ? 1.15 : 0.85
    c.door = lerp(c.door, want, 1 - Math.exp(-dt * 11))
    doorL.rotation.y = c.door * 2.0
    c.fired = Math.max(0, c.fired - dt * 0.16)
    const sway = Math.sin(time * 2.1) * 0.008
    // fireman
    let H, Bl
    const r = c.rest > 0 ? sst(0, 1, c.rest) * sst(11, 10, c.rest) : 0
    const k = key(c.rest > 0 ? 0 : c.t)
    // Reach the shovelling plate at the front of the bunker on the scoop.
    const reach = sst(-6.2, -7.42, k[2])
    Bl = V(k[0] + reach * 0.24, k[1], k[2] - reach * 0.64)
    H = V(k[3], k[4], k[5] - reach * 0.64)
    if (manual || parked) tools.pose(c.t, dt, Bl, H)
    const hip = V(k[6] - 0.99 + sway, FY + 0.93 - k[9] * 0.22, k[7])
    let yaw = k[8],
      lean = k[9]
    // Turn across the footplate with the blade instead of facing the backhead
    // throughout the throw. Keep the grip outside the firehole.
    yaw += sst(1.46, 1.94, c.t) * (1 - sst(2.6, 3.07, c.t)) * 0.8
    if (r > 0) {
      Bl.lerp(V(0.36, 1.56, -5.72), r)
      H.lerp(V(0.3, 2.36, -5.98), r)
      hip.lerp(V(-0.25 + sway, FY + 0.93, -6.05), r)
      yaw = lerp(yaw, TAU - 0.5, r)
      lean = lerp(lean, 0.05, r)
    }
    shovel.position.copy(H)
    shovel.quaternion.setFromRotationMatrix(m4.lookAt(Bl, H, V(0, 1, 0)))
    load.visible = !c.rest && c.t > 0.45 && c.t < 2.22
    const dir = Bl.clone().sub(H).normalize(),
      mid = H.clone().addScaledVector(dir, 0.35),
      hl = mid,
      hr = H.clone()
    if (r > 0.02) {
      const wipe = sst(0.2, 1, Math.sin(time * 0.8) * 0.8 + 0.3) * r
      const hd = V(hip.x - 0.1, hip.y + 0.86, hip.z + 0.14)
      hl.lerp(V(hip.x + 0.33, hip.y + 0.02, hip.z + 0.05), r).lerp(hd, wipe)
    }
    if (manual || parked) {
      hip.set(-0.71, FY + 0.93, -5.99)
      yaw = 0.75
      lean = 0.05
      hl.set(-0.5, FY + 0.62, -5.78)
      hr.set(-0.93, FY + 0.62, -5.89)
    }
    fireman.pose({ hip, yaw, lean, hands: [hl, hr], hy: r * Math.sin(time * 0.5) * 0.6 })
    // driver: hand to the regulator, leans out to sight the road, pulls the whistle cord
    const lk = sst(0.2, 0.75, Math.sin(time * 0.23)),
      wh = whistling ? 1 : 0
    const dh = V(1.05 + lk * 0.06, FY + 0.93 + Math.abs(sway), -5.75)
    driver.pose({
      hip: dh,
      yaw: lk * 0.12,
      lean: 0.08 + lk * 0.05,
      roll: -lk * 0.42,
      hands: [
        V(1.33, 2.52, -5.42).lerp(V(0.92, 2.38, -5.1), (1 - lk) * 0.8),
        V(0.72 * Math.cos(regulator.rotation.z), 3.12 + 0.72 * Math.sin(regulator.rotation.z), CZ - 0.29).lerp(
          V(0.62, 3.3, -5.2),
          wh,
        ),
      ],
      hy: lk * 0.12 - 2.51 * (1 - lk),
    })
  }

  /* ───────── teak coaches ───────── */
  const coaches = [],
    CL = 18.75
  {
    const k = new Kit(),
      h2 = CL / 2,
      W = 1.38,
      win = []
    for (let i = 0; i < 8; i++) for (const d of [-0.62, 0, 0.62]) win.push([(i - 3.5) * 2.12 + d, d === 0 ? 0.58 : 0.5])
    const map = tex(2048, 256, (g, w, h) => {
      const sx = w / CL,
        sy = h / 2.25
      g.fillStyle = '#74401d'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = ['#5a2b10', '#8d5026', '#693616', '#9a5f30'][(rt() * 4) | 0] + '55'
        g.fillRect(rt() * w, rt() * h, 1.5, 20 + rt() * 60)
      }
      g.strokeStyle = '#5a2a0d'
      g.lineWidth = 3
      for (const y of [0.62, 1.38, 1.5]) {
        g.beginPath()
        g.moveTo(0, y * sy)
        g.lineTo(w, y * sy)
        g.stroke()
      }
      g.strokeStyle = '#d8b05a'
      g.lineWidth = 1.2
      for (const y of [0.65, 1.35, 1.53, 2.2]) {
        g.beginPath()
        g.moveTo(0, y * sy)
        g.lineTo(w, y * sy)
        g.stroke()
      }
      for (let i = 0; i <= 26; i++) {
        g.strokeStyle = '#5a2a0d'
        g.lineWidth = 3
        g.beginPath()
        g.moveTo((i * w) / 26, 0)
        g.lineTo((i * w) / 26, h)
        g.stroke()
      }
      g.fillStyle = '#e2b956'
      g.font = '700 26px Cabin,sans-serif'
      g.textAlign = 'center'
      g.fillText('SPR', w * 0.5, 0.4 * sy * 3.67)
      g.fillText('1', w * 0.12, 1.5 * sy * 1.24)
      g.fillText('1', w * 0.88, 1.5 * sy * 1.24)

      g.clearRect((CL / 2 - 1.415) * sx, 0, 2.83 * sx, h)
      for (const [c, ww] of win) {
        if (Math.abs(c) < 1.6) continue
        const x = (c + CL / 2 - ww / 2) * sx,
          y = 0.66 * sy
        g.fillStyle = '#3d1d0a'
        g.fillRect(x - 4, y - 4, ww * sx + 8, 0.68 * sy + 8)
        if (Math.abs(c) > 1.6) g.clearRect(x, y, ww * sx, 0.68 * sy)
      }
    })
    const sm = new T.MeshStandardMaterial({
      map,
      alphaTest: 0.5,
      roughness: 0.5,
      side: T.DoubleSide,
      color: 0xffffff,
      envMap: sky,
      envMapIntensity: 0.18,
      roughnessMap: tGrime,
    })
    const sg = new T.PlaneGeometry(CL, 2.25)
    for (const s of [1, -1]) {
      k.add(sm, sg, [s * W, 2.32, 0], [0, (s * PI) / 2, 0])
      for (const e of [-1, 1])
        k.add(mt.cglass, new T.PlaneGeometry(7.62, 0.72), [s * (W - 0.02), 2.45, e * 5.39], [0, (s * PI) / 2, 0])
      k.add(mt.black, box(0.05, 0.25, CL), [s * 1.25, 1.1, 0])
      k.add(mt.black, box(0.3, 0.03, CL - 1), [s * 1.42, 1.04, 0])
      for (let i = 0; i < 9; i++) k.add(mt.brass, cyl(0.012, 0.012, 0.16, 6), [s * (W + 0.03), 2.0, (i - 4) * 2.0], Z)
      k.add(mt.iron, bar([s * 1.1, 0.98, 4.6], [s * 1.1, 0.5, 2.2], 0.025))
      k.add(mt.iron, bar([s * 1.1, 0.5, 2.2], [s * 1.1, 0.5, -2.2], 0.025))
      k.add(mt.iron, bar([s * 1.1, 0.5, -2.2], [s * 1.1, 0.98, -4.6], 0.025))
    }
    const rf = (e, o = 0) => {
      const p = []
      for (let i = 0; i <= 20; i++) {
        const a = lerp(0.0, PI, i / 20)
        p.push([Math.cos(a) * (W + 0.04 + o), 3.4 + Math.sin(a) * (0.52 + o) * e])
      }
      return p
    }
    k.add(
      mt.roof,
      loft(
        [
          { z: h2 + 0.05, p: rf(0.8) },
          { z: h2 - 1.2, p: rf(1) },
          { z: -h2 + 1.2, p: rf(1) },
          { z: -h2 - 0.05, p: rf(0.8) },
        ],
        false,
      ),
    )
    k.add(
      mt.white,
      loft(
        [
          { z: h2, p: rf(0.8, -0.02).reverse() },
          { z: -h2, p: rf(0.8, -0.02).reverse() },
        ],
        false,
      ),
    )
    for (let i = 0; i < 8; i++) k.add(mt.roof, cyl(0.1, 0.13, 0.1, 12), [0, 3.95, (i - 3.5) * 2.12])
    k.add(mt.black, box(2.5, 0.1, CL), [0, 0.986, 0])
    k.add(mt.black, box(0.9, 0.45, 1.6), [0.5, 0.75, 0.4])
    k.add(mt.black, cyl(0.25, 0.25, 1.4, 16), [-0.6, 0.75, -0.6], Z)
    const body = k.build(new T.Group())
    const bk = new Kit()
    for (const s of [1, -1]) {
      bk.add(mt.frame, box(0.08, 0.2, 3.2), [s * 1.0, 0.62, 0])
      for (const z of [1.295, -1.295]) {
        bk.add(mt.black, box(0.16, 0.24, 0.24), [s * 1.06, 0.54, z])
        bk.add(mt.iron, cyl(0.07, 0.07, 0.26, 10), [s * 1.06, 0.74, z + 0.3])
      }
      for (let j = 0; j < 5; j++) bk.add(mt.iron, box(0.09, 0.025, 0.9 - j * 0.14), [s * 1.06, 0.4 + j * 0.03, 0])
    }
    bk.add(mt.frame, box(2, 0.15, 0.5), [0, 0.6, 0])
    const bg = bk.build(new T.Group())
    const wk = new Kit()
    for (const s of [1, -1]) {
      wk.add(mt.tyre, cyl(0.535, 0.535, 0.12, 28), [s * GA, 0, 0], X)
      wk.add(mt.frame, cyl(0.46, 0.46, 0.125, 24), [s * GA, 0, 0], X)
      wk.add(mt.iron, cyl(0.1, 0.1, 0.16, 14), [s * GA, 0, 0], X)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU
        wk.add(mt.iron, sph(0.02, 5, 4), [s * (GA + 0.063), Math.cos(a) * 0.3, Math.sin(a) * 0.3])
      }
    }
    wk.add(mt.iron, cyl(0.07, 0.07, 2, 10), [0, 0, 0], X)
    const wg = wk.build(new T.Group())
    // At a distance keep the wheel rims, axles and frame silhouette in a
    // single draw per coach. Nearby coaches retain the moving wheelsets.
    const running = new Kit()
    for (const e of [6.5, -6.5]) {
      for (const s of [1, -1])
        running.add(mt.vc, box(0.135, 0.265, 3.2), [s, 0.6, e], [0, 0, 0], 1, 0x292b2c)
      for (const z of [e - 1.295, e + 1.295]) {
        running.add(mt.vc, cyl(0.07, 0.07, 2, 6), [0, 0.535, z], X, 1, 0x25282c)
        for (const s of [1, -1]) {
          running.add(mt.vc, cyl(0.535, 0.535, 0.12, 12), [s * GA, 0.535, z], X, 1, 0x656364)
          running.add(mt.vc, cyl(0.46, 0.46, 0.13, 12), [s * GA, 0.535, z], X, 1, 0x262426)
        }
      }
    }
    const outline = running.build()
    for (let i = 0; i < train.length - 1; i++) {
      const c = new T.Group()
      const distant = outline.clone()
      c.add(body.clone(), distant)
      c.userData = { off: -14.4 - CL / 2 - i * (CL + 0.68), b: [], w: [], distant }
      for (const e of [6.5, -6.5]) {
        const b = bg.clone()
        b.position.z = e
        c.add(b)
        c.userData.b.push(b)
        for (const z of [1.295, -1.295]) {
          const w = wg.clone()
          w.position.set(0, 0.535, z)
          b.add(w)
          c.userData.w.push(w)
        }
      }
      coaches.push(c)
    }
  }

  // Align the engine gap with the existing operable platform doors. The
  // tender and coach shells sit over the same gangways as the walking rig.
  const engine = new T.Group()
  train[0].add(engine)
  engine.add(loco, tender)
  loco.rotation.y = tender.rotation.y = PI
  loco.scale.set(0.76, 0.665, 0.665)
  loco.position.set(0, -0.22, -5.22)
  tender.scale.set(0.767, 0.665, 0.59)
  tender.position.set(0, -0.22, 2.3)
  for (const [i, car] of coaches.entries()) {
    train[i + 1].add(car)
    car.scale.set(0.746, 0.567, 8 / CL)
    car.children[0].scale.set(1, 1.29, saloonEnd / 4)
    car.children[0].position.y = -0.424
    car.position.y = -0.22
  }
  const fittings = railwayFittings(Kit, train, engine, sky, mt.body, mt.cabin)
  const shadows = groundShadows(train)
  const plume = Array.from({ length: 46 }, () => {
    const m = new T.SpriteMaterial({ map: tPuff, transparent: true, depthWrite: false })
    const cloud = new T.Sprite(m)
    cloud.visible = false
    engine.add(cloud)
    return { cloud, age: 10, drift: 0, whistle: false }
  })
  // Taking the shovel gives the player the firing job independently of
  // the throttle. The crew relieves them after a pause or when they leave.
  let relief = 0
  let previous, outlet = 0
  let next = 0,
    timer = 0,
    seconds = 0,
    exposure = 1 / 60, wheelTravel = 0
  return {
    get loaded() {
      return manual && target === loadedAt
    },
    pickTool(ray, bounds) {
      return inCab && target !== finishedAt ? tools.hit(ray, target === loadedAt, bounds) : ''
    },
    hoverTool: tools.hover,
    grab() {
      if (inCab && !target) {
        // The player can take the working shovel or scoop from the scuttle.
        manual = true
        relief = 12
        crew.t = crew.rest = crew.n = 0
        target = loadedAt
      }
    },
    moveShovel: tools.move,
    dropShovel(cancel = false) {
      const overFire = tools.drop()
      if (!cancel && manual && target === loadedAt && overFire) target = finishedAt
    },
    fire() {
      if (manual && target === loadedAt) target = finishedAt
    },
    whistle() {
      whistling = 0.55
      timer = 0
    },
    update(style, dt, travel, speed, effort, preview, view, lights, hideDriver, enamel, count, walkZ, focus, otherZ, low, atFire = hideDriver) {
      const active = !!style
      const streamlined = style === 'swift'
      const royal = style === 'king'
      if (style !== previous) {
        previous = style
        mt.cabin.color.set(royal ? 0x35223e : streamlined ? 0x203752 : 0x223a32)
        timer = whistling = outlet = 0
        for (const p of plume) p.age = 10
        chassis.visible = !royal
        if (royal && !king) {
          king = kingEngine(mt, { Kit, axle, side, loft, shape, ext, arcp, bar, pipe, gilt, finish, GA, X, Z })
          loco.add(king.body)
          boilers.set(style, king.body)
        } else if (active && !boilers.has(style)) boilers.set(style, boiler(streamlined))
        for (const [id, body] of boilers) body.visible = id === style
      }
      fittings(active, count, walkZ, focus, preview, lights, otherZ, travel, style)
      shadows(active && !preview)
      engine.visible = active
      for (const car of coaches) car.visible = active
      const driving = active && atFire && view === 0
      if (driving && !inCab && !speed) crew.t = crew.rest = crew.n = 0
      inCab = driving
      relief = inCab ? Math.max(0, relief - dt) : 0
      if (manual && (!inCab || !relief)) {
        manual = false
        tools.drop()
        target = crew.t = crew.rest = crew.n = 0
      }
      if (!active) return []
      mt.body.color.set(enamel)
      mt.wheel.color.set(streamlined ? 0xa6221b : enamel)
      seconds += dt
      wheelTravel = preview ? wheelTravel + dt * 1.3 : travel
      const distance = wheelTravel / 0.665
      if (dt > 0) exposure += (clamp(dt, 1 / 120, 1 / 24) - exposure) * .12
      sweep.value = (preview ? 1.3 : Math.abs(speed)) * exposure / .665
      for (const set of wheelsets) {
        set.moving.visible = sweep.value > set.spacing * .14
        set.solid.visible = !set.moving.visible
      }
      cutoff = 0.23 + 0.55 * Math.max(0, effort)
      if (royal) king.motion(distance)
      else {
        motion(distance / DR)
        small[0].rotation.x = small[1].rotation.x = distance / 0.4825
        small[2].rotation.x = distance / 0.559
      }
      // Regulator travel and instrument movements follow the simulated
      // controls. Gauge sweep is illustrative, not a pressure simulation.
      regulator.rotation.z = 0.06 - 0.35 * Math.max(0, effort)
      const swings = [
        0.92 - 0.24 * effort + 0.06 * crew.fired,
        0.9 - 2.6 * Math.max(0, -effort),
        1.6 * effort,
        -1.95 + 0.137 * speed,
        0.76 + 0.16 * crew.fired,
      ]
      needles.forEach((n, i) => {
        n.rotation.z = lerp(n.rotation.z, swings[i], 1 - Math.exp(-dt * 7))
      })
      for (const a of tAx) a.rotation.x = distance / 0.635
      for (const [i, car] of coaches.entries()) {
        const { b, w, distant } = car.userData
        const simple = low && !preview && Math.abs(focus - i - 1) > 1
        distant.visible = simple
        for (const bogie of b) bogie.visible = !simple
        if (!simple) for (const wheel of w) wheel.rotation.x = wheelTravel / (0.535 * 0.567)
      }
      driver.g.visible = !hideDriver
      fireman.g.visible = !relief
      mt.lamp.emissiveIntensity = lights ? 1.4 : 0
      crew.ev.length = 0
      // Park the blade by the scuttle when standing in the cab. Once
      // under way the fireman takes over between the player's throws.
      crewStep(dt, seconds, inCab && !manual && (!speed || relief > 0) && !crew.t)
      const heat = 0.93 + 0.09 * Math.max(0, effort) + 0.22 * crew.fired
      const flicker = 0.88 + 0.15 * Math.sin(seconds * 13) * Math.sin(seconds * 7.3) + 0.09 * Math.sin(seconds * 31)
      fireU.t.value = seconds
      fireU.heat.value = heat
      fireU.stoked.value = crew.fired
      spill.value = flicker * heat * (0.62 + crew.fired * 0.55)
      fireLight.intensity = (0.42 + 0.88 * crew.door) * flicker * heat
      fireLight.distance = 2.1
      fireLight.position.x = 0.04 * Math.sin(seconds * 9)
      glow.material.opacity = 0.23 * flicker
      timer -= dt
      whistling = Math.max(0, whistling - dt)
      if (timer <= 0) {
        const p = plume[next]
        next = (next + 1) % plume.length
        p.whistle = whistling > 0
        p.age = 0
        p.drift = rt() - 0.5
        if (streamlined || royal) {
          const z = royal ? kingOffset + (p.whistle ? -2.9 : 6.05) : p.whistle ? whistleZ : outlets[outlet++ % outlets.length]
          const height = royal ? (p.whistle ? 3.83 : 4.08) : (p.whistle ? 3.48 : 4)
          p.cloud.position.set(0, height, z).multiply(loco.scale)
          p.cloud.position.z *= -1
          p.cloud.position.add(loco.position)
        } else p.cloud.position.set(p.whistle ? -0.266 : 0, 2.54, p.whistle ? -2.23 : -8.51)
        p.cloud.material.rotation = rt() * TAU
        p.cloud.material.color.setScalar(p.whistle ? 1 : 0.86 - 0.4 * crew.fired)
        timer += (low ? 1.8 : 1) * (p.whistle ? 0.06 : Math.max(0.035, (royal ? 1.035 : 0.708) / Math.max(1.5, speed)))
      }
      for (const p of plume) {
        const c = p.cloud,
          t = (p.age += dt * (p.whistle ? 1.52 : 0.48))
        c.visible = t < 1
        if (!c.visible) continue
        c.position.y += dt * (p.whistle ? 2.25 : 1.3 + 0.046 * speed)
        c.position.x += p.drift * dt * 0.68
        c.position.z += dt * (0.63 + speed * 0.88)
        c.scale.setScalar(p.whistle ? 0.14 + t * 0.6 : 0.47 + t * 3.56)
        c.material.opacity = (1 - t) ** 1.45 * (view === 0 ? 0.52 : 0.96)
        c.material.rotation += dt * p.drift
      }
      return crew.ev
    },
  }
}
