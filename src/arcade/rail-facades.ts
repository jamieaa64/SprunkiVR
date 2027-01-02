import * as T from 'three'
import { bake, box } from './common'
import { grade } from './rail-light.mjs'
import { beamPath, swell } from './rail-daylight.mjs'
import { surfaceDetail } from './rail-surfaces'

const finishes = { glass: 1, masonry: 2, brick: 3, timber: 4, tile: 5, paving: 6, vent: 7, sailboat: 8 }

// Keep the pattern in a building's own coordinates, including sloping roofs.
// One attribute survives the bake, with no extra meshes per window or floor.
export function clad(kind: keyof typeof finishes, ...args: Parameters<typeof box>) {
  const mesh = box(...args)
  mesh.userData.finish = finishes[kind]
  return mesh
}

export function bakeStreet(group: T.Group) {
  let count = 0
  const ranges: { start: number; mesh: T.Mesh }[] = []
  group.traverse(mesh => {
    if (!(mesh instanceof T.Mesh)) return
    if (mesh.userData.finish || mesh.parent?.userData.boat || mesh.parent?.userData.road) ranges.push({ start: count, mesh })
    count += mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count
  })
  const data = new Float32Array(count * 4)
  for (const { start, mesh } of ranges) {
    const { index, attributes } = mesh.geometry
    const boat = mesh.parent?.userData.boat
    const kind = mesh.userData.finish
    const { x, y, z } = mesh.scale
    for (let i = 0; i < (index?.count ?? attributes.position.count); i++) {
      const j = index ? index.getX(i) : i, offset = (start + i) * 4
      if (boat) {
        const centre = mesh.parent!.position
        data.set([centre.x, centre.z, finishes.sailboat, centre.y], offset)
        continue
      }
      if (!kind) {
        data[offset + 3] = -1
        continue
      }
      const top = Math.abs(attributes.normal.getY(j)) > .5
      const w = Math.abs(attributes.normal.getX(j)) > .5 ? z : x
      const windows = !top && kind <= finishes.masonry
      data[offset] = attributes.uv.getX(j) * (windows ? Math.max(1, Math.round(w / 2)) : w)
      data[offset + 1] = attributes.uv.getY(j) * (windows ? Math.max(1, Math.round(y / 3)) : top ? z : y)
      data[offset + 2] = top && kind <= finishes.masonry ? finishes.paving : kind
      data[offset + 3] = mesh.parent?.userData.road ? -1 : y * .73 + x
    }
  }
  bake(group)
  const mesh = group.children[0] as T.Mesh
  mesh.geometry.setAttribute('finish', new T.BufferAttribute(data, 4))
  return group
}

const fragment = `
  varying vec4 face;
  varying vec3 streetPoint;
  uniform bool fineDetail;
  float scatter(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float joint(float x,float size,float aa){
    return 1.-smoothstep(max(0.,size-aa),size+aa,x);
  }
  vec3 finishStreet(vec3 base,vec3 eye,vec3 normal){
    vec2 p=face.xy;
    float kind=face.z;
    vec2 f=fract(p);
    vec2 footprint=max(vec2(.0001),fwidth(p));
    float aa=max(footprint.x,footprint.y)*.55;
    float grain=scatter(floor((streetPoint.xy+streetPoint.z*vec2(.81,.72))*13.));
    if(kind<.5 || kind>7.5){
      float scale=length(fwidth(streetPoint));
      return base*(fineDetail ? .96+.18*(grain-.5)*(1.-smoothstep(.03,.22,scale)) : 1.);
    }
    if(kind<2.5){
      float seed=scatter(vec2(face.w,2.7));
      float room=scatter(floor(p)+face.w);
      bool glazed=kind<1.5;
      vec2 edge=min(f,1.-f);
      vec2 rim=glazed ? vec2(.032,.064+seed*.067) : vec2(.103,.179);
      float opening=min(edge.x-rim.x,edge.y-rim.y);
      float pane=smoothstep(-aa,aa,opening);
      float floorLight=.62+.38*smoothstep(0.,3.,p.y);
      vec3 wall=base*(.76+.23*f.y+.09*room);
      vec3 ray=transformDirectionByInverseViewMatrix(reflect(-eye,normal),viewMatrix);
      float elevation=ray.y+.022*(room-.5);
      float skyline=scatter(vec2(floor((ray.x+ray.z)*10.),seed));
      float sky=smoothstep(.25*skyline-.22,.25*skyline-.15,elevation);
      vec3 glass=mix(vec3(.032,.076,.137),vec3(.22,.53,.69),sky);
      glass=mix(glass,vec3(.69,.88,.96),.34*smoothstep(-.14,.04,elevation)*(1.-smoothstep(.04,.5,elevation)));
      glass*=.66+.38*room;
      glass+=base*.17;
      if(room>.898) glass=mix(vec3(.98,.49,.155),vec3(1.,.85,.51),f.y);
      if(fineDetail){
        // Partially lowered blinds, mullions and deep reveals under each lintel.
        if(room<.34 && f.y>.46+room) glass=mix(glass,vec3(.63,.72,.75),.45);
        float bar=max(joint(abs(f.x-.5),.014,aa),joint(abs(f.y-.72),.013,aa));
        glass*=1.-.64*bar*(1.-smoothstep(.01,.09,aa));
        wall*=1.-.64*joint(abs(opening),.024,aa);
        wall+=.14*joint(abs(f.y-rim.y+.06),.018,aa);
        if(!glazed) wall*=.93+.11*grain;
      }
      glass*=.52+.48*smoothstep(0.,.102,f.x-rim.x)*smoothstep(0.,.18,1.-rim.y-f.y);
      vec3 lit=mix(wall,glass,pane)*floorLight;
      return mix(lit,mix(base,vec3(.145,.285,.41),.56),smoothstep(.13,.5,aa));
    }
    if(!fineDetail) return base;
    bool tile=abs(kind-5.)<.5, wood=abs(kind-4.)<.5;
    vec2 frequency=kind>6.5 ? vec2(.5,7.) : kind>5.5 ? vec2(.83) :
                   tile ? vec2(3.3,4.) : wood ? vec2(.36,5.) : vec2(1.9,4.5);
    vec2 unit=p*frequency;
    if(kind<3.5 || tile) unit.x+=mod(floor(unit.y),2.)*.5;
    vec2 gap=abs(fract(unit+.5)-.5);
    float seam=max(joint(gap.x,.033,aa*frequency.x),joint(gap.y,.05,aa*frequency.y));
    float tint=scatter(floor(unit));
    float shade=.91+.16*tint+.15*(grain-.5)-.39*seam+.12*fract(unit.y);
    return base*mix(shade,.95,smoothstep(.09,.45,aa*frequency.y));
  }
`

export function streetMaterial(clock: { value: number }, travel: { value: number }, span: number, noise: T.Texture) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.customProgramCacheKey = () => 'rail-street'
  material.onBeforeCompile = shader => {
    shader.uniforms.grove = { value: noise }
    shader.fragmentShader = 'uniform sampler2D grove;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      if(fineDetail && diffuseColor.g > max(diffuseColor.r,diffuseColor.b)*1.06){
        vec2 leaf=streetPoint.xz+streetPoint.y*vec2(.38,.82);
        float crown=texture2D(grove,leaf*.07).b;
        float light=texture2D(grove,leaf*.53).b;
        outgoingLight*=vec3(.94,.96,.88)*(.44+.61*crown+.48*light);
      }
      #include <opaque_fragment>
    `)
  }
  applyFinishes(material, clock, travel, span, true)
  return material
}

// Layer the same cladding over the coast and field shaders.
export function applyFinishes(material: T.MeshLambertMaterial, clock: { value: number }, travel: { value: number }, span: number, colourGrade = false) {
  const prepare = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    Object.assign(shader.uniforms, { clock, travel, period: { value: span }, fineDetail: surfaceDetail })
    shader.vertexShader = swell + beamPath + `
      attribute vec4 finish;
      varying vec4 face;
      varying vec3 streetPoint;
      uniform float travel;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      face=finish;
      streetPoint=position;
      if(finish.w==-1. && finish.z<7.5){
        // The road bends continuously. Leave the neighbouring towers square.
        float s=travel-modelMatrix[3].z;
        transformed.x+=beamX(s-position.z)-beamX(s);
      }
      if(finish.z>7.5){
        vec2 centre=(modelMatrix*vec4(finish.x,0.,finish.y,1.)).xz;
        vec3 wave=swellAt(centre-vec2(0.,travel));
        transformed.y+=wave.x+dot(wave.yz,position.xz-finish.xy)*.6;
        transformed.xz-=wave.yz*(position.y-finish.w)*.6;
      }
    `)
    shader.fragmentShader = shader.fragmentShader.replace('void main()', fragment + 'void main()').replace('#include <opaque_fragment>', `
      outgoingLight=finishStreet(outgoingLight,normalize(vViewPosition),normal);
      ${colourGrade ? grade : ''}
      #include <opaque_fragment>
    `)
  }
}
