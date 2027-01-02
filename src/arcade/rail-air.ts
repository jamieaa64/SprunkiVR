import * as T from 'three'
import { windowLight } from './rail-finish.mjs'
import { rng } from './rail-study.mjs'
import { cavernLine, distanceLine, metroLine, newYorkLine, seasideLine, skyrailLine, type service } from './valley.mjs'

type Trip = ReturnType<typeof service>

// Use the actual platform lamp intervals. Integrate the visible part of
// each shaft in its local box, tapering the light towards the fixture.
function platformLight() {
  const indoor = { value: false }
  const material = new T.ShaderMaterial({
    uniforms: { indoor },
    transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 at, eye;
      void main(){
        mat4 transform=modelViewMatrix*instanceMatrix;
        eye=inverse(transform)[3].xyz;
        at=position;
        gl_Position=projectionMatrix*transform*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 at, eye;
      uniform bool indoor;
      void main(){
        vec3 ray=normalize(at-eye);
        vec3 entry=(-sign(ray)*.5-eye)/(ray+vec3(.00001));
        float t=max(max(entry.x,entry.y),max(entry.z,0.));
        float path=max(0.,length(at-eye)-t);
        vec3 p=at-.5*ray*path;
        float down=clamp(.5-p.y,0.,1.);
        float radius=indoor ? .09+.39*down : .29;
        float lateral=indoor ? p.x : p.x-.30*p.y;
        float cone=1.-smoothstep(.04,radius,abs(lateral));
        float end=1.-smoothstep(.20,.5,abs(p.z));
        float strength=min(1.,path)*cone*end*(1.-smoothstep(.3,1.,down));
        vec3 tint=indoor ? vec3(.97,.92,.76) : vec3(1.,.8,.51);
        gl_FragColor=vec4(tint,strength*(indoor ? .072 : .046));
        #include <colorspace_fragment>
      }`,
  })
  const shafts = new T.InstancedMesh(new T.BoxGeometry(), material, 13)
  const matrix = new T.Matrix4()
  let previous: Trip['line'] | undefined
  return {
    shafts,
    position(trip: Trip, show: boolean) {
      const { distance, line } = trip
      const z = distance > line.span / 2 ? distance - line.span : distance
      shafts.visible = show && z < 30 && z > (line === distanceLine ? -138 : -58)
      if (!shafts.visible) return
      shafts.position.z = z
      if (line === previous) return
      previous = line
      const ny = line === newYorkLine, tube = line === cavernLine
      indoor.value = ny || tube
      const height = tube ? 4.19 : ny ? 3.1 : 3.29
      const spacing = line === metroLine ? 7 : line === skyrailLine ? 5.94 : tube ? 5 : 9
      const start = ny || line === distanceLine || line === seasideLine ? -5 : tube ? -7.5 : 8.6 - spacing * 2
      const x = tube ? 5.5 : ny ? 3.26 : 2.45
      shafts.count = 0
      for (let at = start; at < (line === distanceLine ? 105 : 27); at += spacing) {
        matrix.makeScale(2.4, height - .42, 4.25).setPosition(x, (height + .42) / 2, at)
        shafts.setMatrixAt(shafts.count++, matrix)
      }
      shafts.instanceMatrix.needsUpdate = true
      shafts.computeBoundingSphere()
    },
  }
}

// Only the coach containing the viewer needs the small motes in its light.
// Place every point inside a window or below a lamp. The vertex shader
// moves them independently, with no per-particle work in the frame loop.
export function carriageAir(landscape: T.Group) {
  const platform = platformLight()
  landscape.add(platform.shafts)
  const daylight = { value: 1 }, clock = { value: 0 }, fade = { value: 1 }
  const rays = windowLight(daylight)
  const points = new T.BufferGeometry()
  const seeds = new Float32Array(3 * 84)
  const random = rng(788)
  for (let i = 0; i < seeds.length; i++) seeds[i] = random()
  points.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const dust = new T.Points(points, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { clock, daylight, fade },
    vertexShader: `
      uniform float clock, daylight, fade;
      varying float shine;
      void main(){
        float t=clock*(.25+.35*position.y)+position.z*37.;
        float x=position.x*1.14-.82+.067*sin(t);
        float z=(position.z<.5 ? -2.24 : 2.24)+2.38*(fract(position.z*2.)-.5);
        float y=.91-.73*(x+.235)+.34*(position.y-.5)+.042*cos(1.31*t);
        if(daylight<.01) y=1.42+.29*position.y+.05*cos(t);
        vec4 view=modelViewMatrix*vec4(x,y,z-.42*(x+1.),1.);
        float distanceToEye=length(view.xyz);
        shine=fade*(.12+.15*daylight)*(.55+.45*sin(t))*smoothstep(.5,1.3,distanceToEye);
        gl_PointSize=clamp(4.2/max(.6,distanceToEye),1.,3.);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `
      varying float shine;
      void main(){
        float blur=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.89,.72,shine*blur);
      }`,
  }))
  dust.frustumCulled = false
  return (trip: Trip, car: T.Group, interior: boolean, steam: boolean, tunnel: boolean,
    time: number, low: boolean, still: boolean, cutaway: boolean, strength: number) => {
    platform.position(trip, !cutaway && !low)
    if (car !== rays.parent) car.add(rays, dust)
    fade.value = strength
    daylight.value = tunnel ? 0 : 1.17 * strength
    clock.value = time
    rays.visible = interior && !steam && !tunnel && !low
    dust.visible = interior && !low && !still
  }
}
