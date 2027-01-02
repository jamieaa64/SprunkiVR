import * as T from 'three'
import { grade } from './rail-light.mjs'
import { bakeStreet, clad, applyFinishes } from './rail-facades'
import { seasideLine } from './valley.mjs'
import { box, cone, disk, group, smallDisk } from './common'
import { beam, sides } from './rail-body'
import { rng } from './rail-study.mjs'
import { coastLength, inlet, milepost, shore, step } from './rail-shore.mjs'

const ivory = '#fff2d4', steel = '#34454b', timber = '#80543c'
const colours = ['#ae4536', '#137979', '#e89732', '#335989', '#834673']
const roads = [[600, 900], [2520, 3060], [4320, 4500]]
const lane = (s: number) => 14.5 + 2.3 * Math.sin(s / 29) + 1.25 * Math.sin(s / 77)

// One connected cross-section from the rail embankment over the crest,
// down the face, across the beach and below the lowest visible water.
function bank(g: T.Group, start: number) {
  const crossing = inlet(start + 30)
  const vertices: number[] = [], colours: number[] = [], indices: number[] = []
  const tint = new T.Color()
  const strip = (x: number, y: number, shade: number, light = 1) => {
    vertices.push(x, y, z)
    tint.setHex(shade).multiplyScalar(light).toArray(colours, colours.length)
  }
  let z = 30
  for (let j = 0; j <= 60 / step; j++) {
    const s = start + j * step
    z = 30 - j * step
    const { edge, cliff, foot, rock, ripple } = shore(s)
    const height = cliff - .61
    // Shift the whole cross-section under the bridge, matching both
    // adjoining embankments exactly at the abutments.
    const base = Math.min(6.5, foot - 4.6)
    const top = foot - 2.6 - .26 * ripple
    const terrace = Math.min(21.5, base + (top - base) * (.45 + .13 * Math.sin(s / 14)))
    const stone = cliff > 8 ? 0xdbcbae : 0x97816e
    const beach = rock > .65 ? 0x9a8973 : 0xe8ca91
    if (crossing) strip(-16, -.82, 0x7c9b52)
    strip(base, -.61, 0x7c9b52)
    strip(terrace, -.61, 0x97a95e)
    const rise = top - terrace
    strip(terrace + rise * .29, -.61 + cliff * .1, 0x6f974c)
    strip(terrace + rise * .41, -.61 + cliff * .17, stone, .66)
    strip(terrace + rise * (.57 + .05 * ripple), -.61 + cliff * .53, stone, .95 + .14 * ripple)
    strip(terrace + rise * .76, height - cliff * .14, stone, .82 + .12 * ripple)
    strip(top - .18, height, 0x65873d)
    strip(top, height, 0x94a653)
    strip(top + .35, height - .21, stone)
    strip(top + .91 + ripple * .26, height - cliff * .46 - .4, stone, 1.03 + .13 * ripple)
    strip(foot - .72, -1.66, stone, .63)
    strip(foot, -1.85, beach, .88)
    strip(foot + (edge - foot) * .48, -2.32, beach)
    strip(edge - Math.min(1.15, (edge - foot) * .29), -3.74, beach, .81)
    strip(edge, -4.12, 0xaf9165)
    strip(edge + 2, -5.4, 0x8c7658)
    if (!j) continue
    const width = vertices.length / 3 / (j + 1)
    for (let k = 0; k < width - 1; k++) {
      const a = (j - 1) * width + k
      indices.push(a, a + 1, a + width, a + 1, a + 1 + width, a + width)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo))
}

function cottage(g: T.Group, x: number, z: number, size: number, paint: string) {
  const hut = group(g, x, -.61, z)
  hut.scale.setScalar(size)
  clad(size > 1 ? 'brick' : 'timber', hut, paint, 0, 1.31, 0, 3.42, 2.62, 3.2)
  box(hut, ivory, -1.73, 1.08, .73, .1, 2.14, 1.02)
  box(hut, ivory, -1.73, 1.42, -.71, .11, 1.08, 1.12)
  box(hut, '#344f59', -1.8, 1.42, -.71, .05, .93, .97)
  box(hut, ivory, -1.84, 1.42, -.71, .05, .93, .061)
  box(hut, ivory, -1.84, 1.48, -.71, .05, .06, .97)
  for (const d of sides) {
    box(hut, ivory, -1.73, 1.31, d * 1.56, .15, 2.65, .12)
    clad('tile', hut, size > 1 ? '#85463b' : '#e1e4d8', 0, 2.89, d * .9, 3.91, .15, 2.01).rotation.x = d * .39
    box(hut, ivory, -1.97, 2.89, d * .9, .08, .2, 2.01).rotation.x = d * .39
  }
  clad(size > 1 ? 'brick' : 'timber', hut, paint, 0, 2.6, 0, 3.42, 1.03, 1.03).rotation.x = Math.PI / 4
  if (size > 1) box(hut, '#724a40', .94, 3.2, -.86, .54, 1.7, .45)
}

function coastalRoad(g: T.Group, start: number, ends: number[], random: () => number) {
  for (let j = 0; j < 60; j += 5) {
    const a = lane(start + j), b = lane(start + j + 5)
    const slab = (x: number, w: number, y: number, colour: string, length = 5) => {
      const part = box(g, colour, 0, 0, 0, 1, 1, 1)
      part.matrixAutoUpdate = false
      part.matrix.set(w, 0, (a - b) * length / 5, (a + b) / 2 + x, 0, .04, 0, y, 0, 0, length, 27.5 - j, 0, 0, 0, 1)
    }
    slab(0, 6.3, -.586, '#535559')
    slab(0, .106, -.558, ivory, 2.7)
    for (const side of sides) slab(side * 3, .12, -.557, ivory)
    if (random() < .13 && j > 5 && j < 53) {
      const car = group(g, a + (random() > .5 ? 1.5 : -1.5), -.56, 30 - j)
      car.rotation.y = Math.atan((a - b) / 5)
      const colour = colours[Math.floor(random() * colours.length)]
      box(car, colour, 0, .61, 0, 1.6, .72, 3.66)
      box(car, '#334951', 0, 1.15, .13, 1.46, .62, 2.25)
      box(car, colour, 0, 1.48, .13, 1.42, .11, 2.22)
      for (const side of sides) for (const end of sides)
        smallDisk(car, '#262737', side * .77, .3, end * 1.12, .31, .22).rotation.z = 1.571
    }
  }
  // Each road ends in a turning circle at a row of cottages.
  for (const end of ends) if (end === start || end === start + 60)
    disk(g, '#55565a', lane(end), -.594, start + 30 - end, 4.85, .074)
  for (let i = 0; i < 4; i++) {
    const z = i * 14 - 21
    if (shore(start + 30 - z).foot > 32) {
      const size = 1.48 + random() * .65
      const x = 26 + Math.sin(z + start) * 1.8
      const kerb = lane(start + 30 - z) + 3.12
      cottage(g, x, z, size, i === 1 ? '#d59c66' : ivory)
      box(g, '#b09e88', (kerb + x) / 2, -.577, z + .73 * size, x - kerb, .032, 1.45)
      box(g, '#405c36', 26, -.07, z - 6.15, 10.4, 1.15, .79)
      box(g, '#537541', 31.07, -.11, z, .81, 1.03, 12.88)
    }
    box(g, steel, lane(start + 30 - z) - 3.49, 1.42, z, .095, 4, .095)
    box(g, steel, lane(start + 30 - z) - 2.91, 3.4, z, 1.32, .13, .21)
  }
}

function pier(g: T.Group) {
  box(g, '#89593a', 47, 0, 0, 76, .52, 6.1)
  for (const d of sides) {
    for (let i = 0; i < 16; i++) {
      const x = 9.5 + i * 5
      box(g, steel, x, -2.5, d * 2.78, .42, 5.5, .42)
      box(g, ivory, x, .75, d * 2.86, .11, 1.08, .11)
      if (i < 15) beam(g, steel, [x, -.21, d * 2.78], [x + 5, -3.8, d * 2.78], .24)
    }
    for (const y of [.7, 1.26]) box(g, ivory, 47, y, d * 2.86, 76, .11, .12)
  }
  box(g, '#864536', 80, .1, 0, 15, .5, 15)
  for (const x of [74, 86]) for (const z of [-6, 6]) box(g, steel, x, -.45, z, .45, 9.7, .45)
  cone(g, '#b34e39', 80, 6, 0, 11, 4, 11)
  disk(g, ivory, 80, 4, 0, 9.2, .41)
  box(g, ivory, 80, 9, 0, .12, 3.8, .12)
  box(g, '#bd392a', 80, 10.23, 1.16, .16, 1.11, 2.33)
}


function landmarks(g: T.Group, start: number) {
  const random = rng(start + 982)
  const variant = start / 60
  const x = Math.max(shore(start).edge, shore(start + 60).edge, shore(start + 30).edge) + 28 + random() * 105
  if (variant % 3 === 0) {
    const boat = group(g, x, -4.05, random() * 25 - 12)
    boat.userData.boat = true
    boat.rotation.y = (random() - 0.5) * 1.83
    boat.scale.setScalar(0.85 + random() * 0.54)
    disk(boat, colours[variant % colours.length], 0, 0.21, 0, 1.32, 0.78).scale.z = 3.1
    disk(boat, ivory, 0, 0.63, 0, 1.36, 0.14).scale.z = 3.1
    box(boat, timber, 0, 4.68, 0, 0.092, 9.37, 0.092)
    box(boat, ivory, 0, 0.79, -0.46, 1.76, 0.39, 2.84)
    for (const d of sides) {
      const sail = cone(boat, d < 0 ? '#fff9df' : '#f5d595', 0, 4.36, 1.02 * d, 1.36, 6.16, 3)
      sail.scale.x = 0.18
      sail.scale.z = 1.32
      sail.rotation.x = -d * 0.31
      beam(boat, ivory, [0, 0.72, d * 3.93], [0, 8.85, 0], 0.044)
    }
    box(boat, '#be4b31', 0, 9.18, -0.63, 0.065, 0.49, 1.25)
  }
  if (start === 2280 || start === 420) {
    disk(g, '#837364', 46, -3, -14, 7, 3)
    for (let j = 0; j < 5; j++) disk(g, j % 2 ? '#c53d31' : ivory, 46, j * 2.5, -14, 2 - j * 0.15, 2.5)
    disk(g, '#ffe482', 46, 12, -14, 1.56, 1.52)
    cone(g, steel, 46, 13.52, -14, 2, 1.61)
    for (const y of [11.11, 12.81]) disk(g, steel, 46, y, -14, 2.26, 0.19)
    for (let j = 0; j < 10; j++) {
      const angle = Math.PI * j / 5
      box(g, steel, 46 + 1.53 * Math.cos(angle), 12, -14 + 1.53 * Math.sin(angle), 0.083, 1.76, 0.083)
    }
    for (let j = 0; j < 4; j++) box(g, steel, 44.14 + j * 0.15, j * 2.5, -14, 0.23, 1.04, 0.59)
  }

  if ([0, 300, 2460, 3420, 3540, 3600, 3720].includes(start)) {
    for (let i = 0; i < 7; i++) cottage(g, 9.18, i * 4 - 12, .91, colours[(variant + i) % colours.length])
  }
  const road = roads.find(([a, b]) => start >= a && start < b)
  if (road) coastalRoad(g, start, road, random)
  // A line of eroded stacks, then broken scree right down to the tide.
  const stone = new T.DodecahedronGeometry(1)
  for (let i = 0; i < 36; i++) {
    const z = random() * 58 - 29
    const { rock, edge, cliff, foot } = shore(start + 30 - z)
    if (random() > rock) continue
    const stack = i < 3 && cliff > 4
    const crag = !stack && cliff > 5 && i % 3 === 0
    const x = stack ? edge + 15 + random() * 32 : crag ? 8 + (foot - 10) * .65 : foot + random() * 13
    const r = stack ? 3 + random() * 4 : crag ? 1.8 + random() * 2.5 : .49 + random() * 1.77
    const colour = stack ? '#d5c9ae' : crag ? '#ad947b' : ['#4c4b46', '#715d4c', '#8f7960', '#5b5350'][i % 4]
    const block = new T.Mesh(stone, new T.MeshLambertMaterial({ color: colour }))
    block.position.set(x, stack ? -3.6 : crag ? -.51 : x < edge ? -3.19 : -4.42, z)
    block.scale.set(r, stack ? r * 1.86 : crag ? cliff * .39 : r, r * 1.41)
    block.rotation.set(.12 * random(), random() * 5, .34 * random())
    g.add(block)
  }
  // Timber groynes break up wide bays.
  if (shore(start + 30).edge - shore(start + 30).foot > 20 && variant % 2) {
    const { foot, edge } = shore(start + 30)
    for (let x = foot + 1; x < edge + 4; x += 2.2) {
      box(g, timber, x, -3.66, 0, .23, 3.88, .23)
      box(g, '#614532', x + 1.1, -3.75, 0, 2.2, 2.9, .12)
    }
  }
}

// Pre-bake just the outbound land strip. The return service reuses its
// geometry in reverse. No terrain generation or texture uploads in motion.
export function* coastTiles(world: T.Group, noise: T.Texture, slots: number, clock: { value: number }, travel: { value: number }) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.customProgramCacheKey = () => 'coastal-rock'
  material.onBeforeCompile = shader => {
    shader.uniforms.grain = { value: noise }
    shader.vertexShader = 'varying vec3 shorePos; varying float facingUp;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nshorePos=position; facingUp=normal.y;')
    shader.fragmentShader = 'varying vec3 shorePos; varying float facingUp; uniform sampler2D grain;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 p=shorePos;
      float stratum=texture2D(grain,vec2(p.z/30.,p.y*.18)).b;
      float dust=texture2D(grain,vec2(p.x+p.y,p.z)/3.).b;
      float shade=texture2D(grain,vec2(p.x+p.y,p.z)/20.).b;
      float layer=sin(9.*p.y+stratum*4.+shade*2.);
      float rock=smoothstep(.09,.24,diffuseColor.b)*(1.-smoothstep(.76,.92,facingUp));
      outgoingLight*=.55+.40*shade+.31*dust+.19*stratum;
      outgoingLight*=1.+rock*(layer*.095+.7*(stratum-.5));
      outgoingLight*=.63+.37*smoothstep(-4.15,-3.15,p.y);
      ${grade}
      #include <opaque_fragment>
    `)
  }
  applyFinishes(material, clock, travel, seasideLine.span)
  const pieces: T.BufferGeometry[] = []
  for (let start = 0; start < coastLength; start += 60) {
    const g = group(world)
    bank(g, start)
    if (!inlet(start + 30)) landmarks(g, start)
    bakeStreet(g)
    const mesh = g.children[0] as T.Mesh
    mesh.material = material
    pieces[start / 60] = mesh.geometry
    // Remain in the scene's disposal tree when out of view.
    g.visible = false
    if (start % 240 === 0) yield
  }
  // The two directions meet at the station. Only one pier belongs there.
  const landing = group(world)
  pier(group(landing, 0, 0, -30))
  bakeStreet(landing)
  const pavilion = landing.children[0] as T.Mesh
  pavilion.material = material
  pavilion.matrixAutoUpdate = false
  const tiles = Array.from({ length: slots }, () => {
    const mesh = new T.Mesh(pieces[0], material)
    mesh.matrixAutoUpdate = false
    world.add(mesh)
    return mesh
  })
  return {
    tiles, pavilion,
    place(i: number, tile: number, matrix: T.Matrix4) {
      const mid = tile * 60 + 30
      const mesh = tiles[i]
      if (milepost(mid) === coastLength - 30 && milepost(mid + 1) > milepost(mid)) {
        pavilion.visible = true
        pavilion.matrix.copy(matrix)
        pavilion.matrixWorldNeedsUpdate = true
      }
      mesh.geometry = pieces[Math.floor(milepost(mid) / 60)]
      mesh.matrix.copy(matrix)
      if (milepost(mid + 1) < milepost(mid)) {
        mesh.matrix.elements[8] *= -1
        mesh.matrix.elements[10] *= -1
      }
      mesh.matrixWorldNeedsUpdate = true
    },
  }
}
