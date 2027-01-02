import { mainline, mainlineSpan } from './rail-mainline.mjs'
// Route-local shaders. Everything follows Rail's moving origin, so textures
// stay put when the camera moves and a track tile is recycled.
import * as T from 'three'
import { grade } from './rail-light.mjs'
import { coastLength, step, waterline } from './rail-shore.mjs'
import { seasideLine } from './valley.mjs'
import { fbm, lerp, rng, sst, tex } from './rail-study.mjs'

// A small periodic height field. R/G hold the slopes for ripples and B the
// height for cloud shadows, breakers, sediment and grass clumps.
export function terrainNoise() {
  const n = 256,
    random = rng(523)
  const h = new Float32Array(n * n)
  for (let size = 8; size <= n; size *= 2) {
    const field = Float32Array.from({ length: size * size }, () => random() - 0.5)
    const at = (x, y) => field[(y % size) * size + (x % size)]
    const weight = 0.8 * Math.pow(8 / size, 0.78)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * size) / n,
          y = (j * size) / n,
          a = Math.floor(x),
          b = Math.floor(y)
        const dx = x - a,
          dy = y - b
        const u = dx * dx * (3 - 2 * dx),
          v = dy * dy * (3 - 2 * dy)
        h[j * n + i] +=
          weight *
          ((at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v)
      }
  }
  return tex(
    n,
    n,
    (g) => {
      const im = g.createImageData(n, n)
      const get = (x, y) => h[((y + n) % n) * n + ((x + n) % n)]
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const k = 4 * (y * n + x)
          im.data[k] = 128 + 1090 * (get(x + 1, y) - get(x - 1, y))
          im.data[k + 1] = 128 + 1090 * (get(x, y + 1) - get(x, y - 1))
          im.data[k + 2] = 128 + 215 * get(x, y)
          im.data[k + 3] = 255
        }
      g.putImageData(im, 0, 0)
    },
    { rep: [1, 1], srgb: false },
  )
}

// One plane for the entire coast or the river under each viaduct. Use the
// reflected sky direction at each sample instead of a second scene render.
export function tidalWater(world, noise, coast, clock) {
  // Encode one shoreline sample per terrain row. Hardware interpolation
  // follows the same sloping edges as the beach without a depth pre-pass.
  let profile
  if (coast) {
    const count = 2 * coastLength / step
    const bytes = new Uint8Array(count)
    for (let i = 0; i < count; i++) bytes[i] = Math.round((waterline(i * step) + 32) * 1.4)
    profile = new T.DataTexture(bytes, count, 1, T.RedFormat)
    profile.wrapS = T.RepeatWrapping
    profile.magFilter = profile.minFilter = T.LinearFilter
    profile.needsUpdate = true
  }
  const material = waterMaterial(noise, clock, 600, profile)
  // Inland water only spans the valley floor between the hills.
  const surface = new T.Mesh(coast ? waveGrid(2000, 2000, 94, 52) : waveGrid(248, 2000, 50, 52), material)
  surface.position.y = -4.12
  world.add(surface)
  return (distance, low, leg) => {
    // Centre the inland grid on the actual viaduct, including on return.
    if (!coast) surface.position.x = mainline(leg, mainlineSpan / 2, 'x')
    material.uniforms.origin.value = (leg % seasideLine.calls.length) * seasideLine.span
    waterDetail(surface.geometry, low)
    material.uniforms.low.value = low
    material.uniforms.travel.value = distance
  }
}

// Concentrate vertices near the line. The distant water fades to a flat
// horizon. Adjacent 20 m sections have identical vertices on their borders.
export function waveGrid(width, length, across, along) {
  const grid = new T.PlaneGeometry(width, length, across, along).rotateX(-Math.PI / 2)
  const p = grid.attributes.position
  const stretch = (t, size) => t * (.155 + .845 * (2 * t / size) ** 8)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    if (width > 1) p.setXYZ(i, stretch(x, width), 0, stretch(z, length))
  }
  // Low reuses the same buffers and samples every other row and column.
  // Both grid dimensions must be even to retain the outermost vertices.
  const indices = Array.from(grid.index.array)
  const full = indices.length, row = across + 1
  for (let j = 0; j < along; j += 2) {
    for (let i = 0; i < across; i += 2) {
      const a = j * row + i, b = a + 2 * row
      indices.push(a, b, a + 2, b, b + 2, a + 2)
    }
  }
  grid.setIndex(indices)
  grid.setDrawRange(0, full)
  return grid
}

export function waterDetail(grid, low) {
  const full = grid.parameters.widthSegments * grid.parameters.heightSegments * 6
  grid.setDrawRange(low ? full : 0, low ? full / 4 : full)
}

// Mirror skyX for the street below the beams and the reflected deck.
export const beamPath = `
  float beamX(float s) {
    float u=clamp((mod(s,400.)-40.)/320.,0.,1.);
    float x=sin(u*3.14159265);
    return 26.*x*x-1.9;
  }
`

// Two trains of swells cross under the shorter wind ripples. Round their
// longitudinal frequencies so a change of station origin is invisible.
export const swell = `
  uniform float clock, period;
  vec3 swellAt(vec2 p) {
    vec2 k=vec2(.69,6.283185*floor(period*.034+.5)/period);
    vec2 l=vec2(-.38,6.283185*floor(period*.063+.5)/period);
    float a=dot(p,k)+clock*1.62, b=dot(p,l)-clock*1.24;
    return vec3(.18*sin(a)+.115*sin(b),.18*k*cos(a)+.115*l*cos(b));
  }
`

export function waterMaterial(noise, clock, span, profile = null) {
  const material = new T.ShaderMaterial({
    uniforms: { period: { value: span }, profile: { value: profile }, origin: { value: 0 }, waves: { value: noise }, clock, travel: { value: 0 }, low: { value: false } },
    vertexShader: `
    ${swell}
    uniform float travel;
    #ifdef USE_INSTANCING
      attribute vec3 shoreSides;
    #endif
    varying vec3 eye; varying vec2 place;
    varying float amplitude; varying vec2 shore;
    void main(){
      vec3 point=position;
      #ifdef USE_INSTANCING
        // Spend the vertex budget beside the viaduct or beach, not on
        // the horizon. The lake is narrow enough for a uniform grid.
        if(shoreSides.x==0.) point.x*=.21+.79*pow(abs(2.*point.x),4.);
        if(shoreSides.x==1.){
          float t=.5-point.x;
          point.x=.5-t*(.37+.63*t*t*t);
        }
        float width=instanceMatrix[0][0];
        shore=vec2(shoreSides.x==2. ? width*(.5-abs(point.x)) :
                   shoreSides.x==1. ? width*(.5-point.x) : 12.,point.x);
        point=(instanceMatrix*vec4(point,1.)).xyz;
        // Bay and viaduct share a wave grid. Measure surf from the
        // sloping shore instead of the outer edge of the water mesh.
        if(shoreSides.y<0.) shore.x=mix(shoreSides.y,shoreSides.z,.5-position.z/20.)-point.x;
        place=point.xz;
        amplitude=shoreSides.x==2. ? 1. : 1.-smoothstep(23.,78.,abs(point.x));
      #else
        place=position.xz-vec2(0.,travel);
        shore=vec2(12.,0.);
        amplitude=1.-smoothstep(62.,159.,length(position.xz));
      #endif
      point.y+=swellAt(place).x*amplitude;
      vec4 p=modelMatrix*vec4(point,1.);
      eye=p.xyz-cameraPosition;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
    varying vec3 eye; varying vec2 place;
    ${swell}
    varying float amplitude; varying vec2 shore;
    ${beamPath}
    uniform sampler2D waves,profile; uniform float origin; uniform bool low;
    float cycles(float n){ return floor(n*period/1200.+.5)/period; }
    void main(){
      vec2 p=place;
      vec3 v=normalize(eye);
      float range=length(eye);
      vec2 wind=vec2(clock*.063,-clock*.024);
      // Whole wave periods per station interval prevent the surface
      // from jumping as the train origin moves to the next platform.
      vec3 a=texture2D(waves,p*vec2(.019,cycles(10.))+wind*.22).rgb;
      vec3 b=texture2D(waves,p*vec2(.069,cycles(35.))+wind*.48).rgb;
      vec3 c=low ? vec3(.5) : texture2D(waves,p*vec2(.217,cycles(100.))-wind).rgb;
      vec2 slope=(a.xy-.5)*.29+(b.xy-.5)*.23+(c.xy-.5)*.145;
      vec3 wave=swellAt(p)*amplitude;
      slope-=wave.yz;
      vec3 normal=normalize(vec3(slope.x,1.,slope.y));
      vec3 ray=reflect(v,normal);
      float sky=pow(1.-max(0.,dot(-v,normal)),4.);
      vec3 reflected=mix(vec3(.74,.84,.89),vec3(.14,.39,.67),sqrt(max(0.,ray.y)));
      float bank, shadow=1.;
      ${
        profile
          ? `
      float coastX=texture2D(profile,vec2((origin-p.y+${step/2})/${2*coastLength}.0,.5)).r*255./1.4-32.;
      bank=p.x-coastX;`
          : `
      bank=12.;
      #ifdef USE_INSTANCING
        bank=shore.x;
        if(period==400.){
          // Quays run across the railway, at 100 and 300, leaving an
          // open channel under both decks and out to the horizon.
          bank=100.-abs(mod(-p.y,400.)-200.);
          float pier=abs(p.x-beamX(-p.y));
          float foot=length(vec2(pier,mod(p.y,20.)-10.));
          shadow=.65+.35*smoothstep(.35,3.1,foot);
          shadow*=.71+.29*smoothstep(2.,5.,abs(p.x-beamX(-p.y-2.)-3.));
          shadow*=.67+.33*smoothstep(.1,5.,bank);
          vec2 deck=p+ray.xz*17./max(.04,ray.y);
          float beam=abs(abs(deck.x-beamX(-deck.y))-1.9);
          reflected=mix(reflected,vec3(.057,.092,.137),1.-smoothstep(.38,.97,beam));
          // Intersect the reflected ray with the two waterfronts. A broken
          // silhouette and streaks of glass stay legible as the waves turn.
          float along=(100.-sign(ray.z)*(mod(p.y,400.)-200.))/max(.015,abs(ray.z));
          float z=p.x+ray.x*along;
          float block=floor(z/10.);
          float height=5.+8.*fract(sin(mod(block,40.)*27.1)*35.);
          float pane=step(.35,fract(z*.52))*step(.4,fract(ray.y*along*.32));
          vec3 city=mix(vec3(.055,.125,.21),vec3(.42,.69,.8),pane*.68);
          reflected=mix(reflected,city,1.-smoothstep(height-3.,height+1.,along*ray.y));
        }
      #endif`
      }
      if(bank< -2.6)bank=12.;
      float depth=smoothstep(-1.,34.,bank+7.*a.b+4.*b.b);
      vec3 sea=mix(vec3(.027,.49,.43),vec3(.004,.17,.236),depth)*(.68+.51*a.b+.27*b.b);
      sea*=.93+.68*wave.x;
      vec3 water=mix(sea,reflected,.15+.6*sky);
      float glare=clamp(dot(ray,normalize(vec3(-.45,.65,.35))),0.,1.);
      water+=vec3(1.,.92,.72)*(pow(glare,310.)*4.+pow(glare,24.)*.23);
      float crest=sin(1.56*bank+clock*1.53+3.5*a.b+b.b);
      float foam=smoothstep(1.09,1.56,crest*.54+b.b+.52*c.b)*(1.-smoothstep(1.,13.,bank));
      foam=max(foam,(1.-smoothstep(-1.3,.6,bank+crest*.45))*(.47+c.b));
      foam=max(foam,smoothstep(.548,.74,wave.x+.31*b.b+.17*c.b)*.82);
      water=mix(water,vec3(.82,.97,.93),clamp(foam,0.,1.));
      water*=shadow;
      #ifdef USE_INSTANCING
        water=mix(water,vec3(.41,.67,.83),smoothstep(low ? 162. : 266.,low ? 218. : 340.,range));
      #endif
      water=mix(water,vec3(.585,.716,.79),smoothstep(low ? 300. : 624.,low ? 380. : 780.,range));
      gl_FragColor=vec4(water,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  // The shared texture lives in shader uniforms outside the standard map slots.
  material.addEventListener('dispose', () => { noise.dispose(); profile?.dispose() })
  return material
}

const trackLight = `
 vec2 uv=ground.xz;
 float x=abs(abs(uv.x+1.5)-1.5);
 float rail=abs(x-.752);
 float gap=abs(fract(uv.y+.5)-.5);
 float grain=texture2D(detail,uv*vec2(.08,.63)).b;
 if(ground.y < -.315){
    float occlusion=.54+.46*smoothstep(.1,.26,gap);
    occlusion*=.62+.38*smoothstep(.04,.24,rail);
    outgoingLight*=occlusion*(1.-.47*smoothstep(1.42,2.04,x));
 } else if(ground.y < -.288) {
    // Sleeper end grain and cast iron chairs.
    outgoingLight*=.37+1.16*grain;
    float chair=(1.-smoothstep(.118,.134,rail))*(1.-smoothstep(.084,.104,gap));
    outgoingLight=mix(outgoingLight,vec3(.048,.038,.034),chair);
    float stud=length(vec2(rail-.092,gap-.052));
    outgoingLight+=vec3(.19,.17,.15)*(1.-smoothstep(.009,.021,stud));
 } else {
    float crown=smoothstep(-.231,-.214,ground.y);
    outgoingLight=mix(vec3(.113,.073,.054)*(.65+grain),vec3(.46,.49,.5)+.27*grain,crown);
    outgoingLight+=crown*.22*(1.-smoothstep(.0,.024,abs(rail-.017)));
 }
`
const fieldLight = `
 vec2 uv=ground.xz;
 float y=ground.y;
 if(y<-.59 && y>-1.13) {
    float mottling=texture2D(detail,uv/vec2(18.,30.)).b;
    float clump=texture2D(detail,uv/60.+.6).b;
    float near=1.-smoothstep(8.,12.,abs(uv.x+1.5));
    float furrow=abs(fract(uv.x*.755+.34*clump)-.5);
    float rows=1.-smoothstep(.0,.19,furrow);
    float fade=1.-smoothstep(0.,.32,fwidth(uv.x));
    float fence=abs(abs(uv.x+1.5)-8.);
    float shadow=(1.-smoothstep(.04,.35,abs(fence-.31)))*.24;
    float hedge=1.-smoothstep(.0,1.14,abs(abs(uv.x+1.5)-9.35));
    outgoingLight*=vec3(.91,.99,.9)*(.46+.6*mottling+.52*clump-.185*rows*fade*(1.-near)-shadow-.29*hedge);
    outgoingLight+=vec3(.044,.031,.008)*mottling;
 } else if(y< -1.34 && uv.x>10.) {
    float sand=texture2D(detail,uv*.114).b;
    outgoingLight*=vec3(.98,.94,.88)*(.71+.41*sand)*(.63+.37*smoothstep(-4.12,-3.15,y));

 }
`
// Baked geometry has no UVs. Keep gradients in metres, including on curves.
export function landMaterial(map, noise, track) {
  const m = new T.MeshLambertMaterial({ map, vertexColors: true })
  m.customProgramCacheKey = () => (track ? 'running-rail' : 'fields')
  m.onBeforeCompile = (shader) => {
    shader.uniforms.detail = { value: noise }
    shader.vertexShader =
      'varying vec3 ground;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
    ground=position;
    ${track ? 'ground.x=offsetX;' : ''}`,
      )
    if (track) shader.vertexShader = 'attribute float offsetX;\n' + shader.vertexShader
    shader.fragmentShader =
      'varying vec3 ground; uniform sampler2D detail;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        (track ? trackLight : fieldLight) + grade + '\n#include <opaque_fragment>',
      )
  }
  return m
}

// The valley walls are continuous across route tiles. Wrap the two ends of
// the noise domain over 600 metres, the same period as the centreline.
export function downland(world, coast, noise) {
  const positions = [],
    colours = [],
    indices = []
  const rock = new T.Color(0x597469),
    sun = new T.Color(0x95a151),
    moor = new T.Color(0x274c43)
  const tint = new T.Color()
  const cols = 20,
    step = 10
  for (const side of coast ? [-1] : [-1, 1]) {
    const base = positions.length / 3
    for (let j = 0; j <= 2400 / step; j++) {
      const z = j * step - 1200,
        phase = ((z + 1200) % 600) / 600
      for (let i = 0; i <= cols; i++) {
        const x = 78 + i * 11
        const ridge = (k, scale) => lerp(fbm(k, phase * scale), fbm(k, (phase - 1) * scale), phase)
        const broad = ridge(i * 0.14 + side * 8, 5.5)
        const field = ridge(i * 0.39 + side * 13, 19)
        const rise = sst(78, 152, x)
        const height = -2.8 + (5 + 34 * broad + 8 * field + Math.max(x - 171, 0) * 0.29) * rise
        positions.push(side * x, height, z)
        tint
          .copy(moor)
          .lerp(sun, sst(0.34, 0.7, field))
          .lerp(rock, sst(9, 21, height))
        tint.multiplyScalar(0.6 + 0.56 * field)
        colours.push(...tint.toArray())
        const p = base + j * (cols + 1) + i
        if (i && j) {
          const a = p - cols - 2,
            b = p - cols - 1,
            c = p - 1
          if (side === 1) indices.push(a, c, p, a, p, b)
          else indices.push(a, p, c, a, b, p)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.pattern = { value: noise }
    shader.vertexShader =
      'varying vec3 hill;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nhill=position;')
    shader.fragmentShader =
      'varying vec3 hill; uniform sampler2D pattern;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float trees=texture2D(pattern,hill.xz/vec2(17.,30.)).b;
     float vale=texture2D(pattern,hill.xz/vec2(58.,100.)).b;
     outgoingLight*=.59+.41*trees+.44*vale;
     outgoingLight=mix(outgoingLight,vec3(.49,.64,.74),.012+.07*smoothstep(170.,292.,abs(hill.x)));
     ${grade}
     #include <opaque_fragment>
   `,
      )
  }
  const mesh = new T.Mesh(geo, material)
  world.add(mesh)
  let previous
  return (distance, leg) => {
    const origin = Math.round(distance / 600) * 600
    mesh.position.z = distance - origin
    if (coast || previous === leg * mainlineSpan + origin) return
    previous = leg * mainlineSpan + origin
    // Rebase the ridges with the same chords as the fields. Otherwise a
    // bend can put the mountainside directly over the track and river.
    const position = geo.attributes.position
    for (let i = 0; i < position.count; i += cols + 1) {
      const s = origin - position.getZ(i)
      const x = mainline(leg, s, 'x'), y = mainline(leg, s, 'y')
      for (let j = i; j <= i + cols; j++) position.setXY(j, positions[j * 3] + x, positions[j * 3 + 1] + y)
    }
    position.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
}

// Alpha-cutout foliage needs some light through the leaves even where a
// card faces away from the sun. Shade the bottom of the canopy as a mass.
export function foliage(material, clock) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = clock
    shader.vertexShader =
      'varying float sunlight; uniform float wind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
     vec3 base=instanceMatrix[3].xyz;
     float phase=base.x*.8+base.z*.47+wind*1.9;
     float tip=clamp(position.y*.21,.0,1.);
     transformed.x+=.074*tip*(sin(phase+.46*position.y)+.3*sin(phase*2.17+position.z));
     sunlight=.5+.33*normal.y+.14*sin(phase-wind*1.9)+.19*tip;
   `,
      )
    shader.fragmentShader =
      'varying float sunlight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    outgoingLight*=mix(vec3(.38,.52,.53),vec3(1.24,1.15,.76),sunlight);
    // Thin leaf cards transmit the sun when viewed against the sky.
    vec3 towardTree=transformDirectionByInverseViewMatrix(-normalize(vViewPosition),viewMatrix);
    float transmission=pow(max(0.,dot(towardTree,normalize(vec3(-.45,.65,.35)))),4.);
    outgoingLight+=vec3(.68,.52,.089)*transmission*diffuseColor.g*smoothstep(.27,.86,sunlight);
    outgoingLight+=vec3(.095,.092,.013)*pow(max(0.,sunlight),3.)*diffuseColor.g;
    ${grade}
    #include <opaque_fragment>
   `,
      )
  }
}

// Tunnel lights follow the fluorescent fittings in the baked sections.
export function tunnelMaterial() {
  const m = new T.MeshLambertMaterial({ vertexColors: true })
  m.customProgramCacheKey = () => 'subway-tunnel'
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n localPoint=position;')
    shader.fragmentShader =
      'varying vec3 localPoint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 p=localPoint;
    float trainLight;
     float dz=abs(mod(p.z,9.2)-4.6);
     float dx=p.x-.24;
     trainLight=exp(-.18*dz*dz-.058*dx*dx);
     float rail=exp(-pow(abs(abs(abs(p.x+1.5)-1.5)-.752)*23.,2.));
     float grime=fract(sin(dot(floor(p.xz*18.),vec2(12.9898,78.233)))*43758.54);
     outgoingLight*=vec3(.19,.26,.31)+vec3(1.38,1.27,.91)*trainLight;
     if(p.y<-.20)outgoingLight=outgoingLight*(.68+.46*grime)+vec3(.18,.19,.18)*trainLight*rail;
     float edge=1.-smoothstep(.015,.08,abs(fract((p.y+.18)*2.)-.5));
     if(abs(p.x)>2. && p.y>.0)outgoingLight*=1.-.18*edge;
     outgoingLight+=vec3(.081,.055,.024)*trainLight*exp(-abs(3.59-p.y)*1.46);
    if(p.y>3.05 && p.y<3.46 && diffuseColor.r>.88)outgoingLight+=vec3(1.15,.98,.62);
    ${grade}
    #include <opaque_fragment>
   `,
      )
  }
  return m
}
