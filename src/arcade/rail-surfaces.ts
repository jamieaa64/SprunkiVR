import * as T from 'three'
import { relief, grade } from './rail-light.mjs'
import { skyReflection } from './rail-finish.mjs'

// Batches discard UVs. Work in the baked object's metres so the speckle,
// panel lines and wear travel with it, even across an origin change.
export const surfaceDetail = { value: true }
export const tunnelLight = { value: false }
const stone = relief(true), enamel = relief(false)
const sky = skyReflection()
const variation = `
  varying vec3 metres;
  uniform bool fineDetail, underground;
  uniform sampler2D railRadiance;
  // Filter the unwrapped grid before staggering brick courses. Narrow
  // lines lose coverage as they shrink instead of growing with distance.
  vec2 masonryJoint(vec2 edge,vec2 footprint){
    vec2 aa=max(vec2(.005),.5*footprint);
    return 1.-min(vec2(1.),.011/aa)*(1.-smoothstep(max(vec2(0.),.011-aa),.011+aa,edge));
  }
  float paintedLine(float distanceToEdge,float aa){
    return 1.-smoothstep(-aa,aa,distanceToEdge);
  }
  float fleck(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
`

function surface(material: T.MeshLambertMaterial | T.MeshStandardMaterial, key: string, light: string, roughness = '') {
  // Keep the shared HDR texture visible to releaseGraphics on exit.
  if (key.startsWith('coach-')) Object.assign(material, { railRadiance: sky })
  material.customProgramCacheKey = () => key
  material.onBeforeCompile = shader => {
    shader.uniforms.fineDetail = surfaceDetail
    shader.uniforms.underground = tunnelLight
    shader.uniforms.railRadiance = { value: sky }
    shader.vertexShader = 'varying vec3 metres;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        metres=(instanceMatrix*vec4(position,1.)).xyz;
      #else
        metres=position;
      #endif`)
    shader.fragmentShader = variation + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor=roughness;
        #ifdef USE_ROUGHNESSMAP
          if(fineDetail) roughnessFactor*=texture2D(roughnessMap,vRoughnessMapUv).g;
        #endif
      ` + roughness)
      .replace('#include <normal_fragment_maps>', 'if(fineDetail){\n#include <normal_fragment_maps>\n}')
      .replace('#include <aomap_fragment>', 'if(fineDetail){\n#include <aomap_fragment>\n}')
      .replace('#include <opaque_fragment>', light + grade + '\n#include <opaque_fragment>')
  }
  return material
}

export function coat(material: T.Material, ...parts: T.Group[]) {
  for (const group of parts) for (const child of group.children) {
    const mesh = child as T.Mesh
    mesh.material = material
    const geometry = mesh.geometry
    // Baked geometry is unindexed. Give each triangle one projection,
    // including the sloping cab ends, without rebuilding shared clones.
    if (!(material instanceof T.MeshStandardMaterial) || !material.normalMap || geometry.attributes.uv) continue
    const { position: p, normal: n } = geometry.attributes
    const scale = material.normalMap === stone.normalMap ? .75 : 1.5
    const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
    for (let i = 0; i < p.count; i += 3) {
      const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i))
      const horizontal = y >= x && y >= z
      for (let j = i; j < i + 3; j++) {
        const u = horizontal || x > z ? p.getZ(j) : p.getX(j)
        uv.setXY(j, scale * u, scale * (horizontal ? p.getX(j) : p.getY(j)))
      }
    }
    geometry.setAttribute('uv', uv)
  }
}

export function platformFinish(kind: 'rail' | 'subway' | 'tube' | 'metro' | 'skyrail' | 'valley', ...parts: T.Group[]) {
  const inside = kind === 'subway' || kind === 'tube'
  const spacing = kind === 'metro' ? 7 : kind === 'skyrail' ? 5.94 : kind === 'tube' ? 5 : 9
  const offset = kind === 'rail' || kind === 'subway' ? -5 : kind === 'tube' ? 2.5 : 8.6
  const continuous = kind === 'rail' || kind === 'subway'
  const stripe = kind === 'tube' ? [1.48, .08] : continuous ? [1.42, .16] : kind === 'metro' ? [1.43, .11] :
    kind === 'skyrail' ? [1.43, .06] : [1.44, .055]
  const surfaceStone = new T.MeshStandardMaterial({
    ...stone, vertexColors: true, roughness: inside ? .76 : .92, normalScale: new T.Vector2(.62, .62),
  })
  coat(surface(surfaceStone, 'station-' + kind, `
    vec3 p=metres;
    float span=${spacing.toFixed(2)};
    float dz=abs(mod(p.z-(${offset.toFixed(2)})+span*.5,span)-span*.5);
    float pool=exp(-.16*dz*dz-.14*(p.x-3.26)*(p.x-3.26));
    vec2 pixel=max(fwidth(p.xz),vec2(.001));
    bool floorSlab=p.x>1.14 && p.x<6.56 && abs(p.y-.4)<.0005;
    bool wall=${inside} && abs(p.x)>5.52 && p.y>.41 && p.y<4.25;
    bool plinth=abs(p.x-1.17)<.025 && p.y<.34;
    if(floorSlab || wall || plinth){
      vec2 uv=floorSlab ? vec2(p.z+.5,(p.x-1.18)*1.5) : p.zy*(plinth ? vec2(2.8,7.) : vec2(2.5,5.));
      vec2 aa=fwidth(uv);
      if(!floorSlab) uv.x+=.5*mod(floor(uv.y),2.);
      vec2 edge=abs(fract(uv+.5)-.5);
      vec2 joint=masonryJoint(edge,aa);
      float fade=1.-smoothstep(.08,.45,max(aa.x,aa.y));
      float slab=fleck(floor(uv));
      if(floorSlab){
        // Paint both safety markings directly on the platform. Keep
        // continuous mainline edges and the dark monorail edge blocks.
        float yellow=paintedLine(abs(p.x-${stripe[0]})-${stripe[1]},pixel.x*.6);
        float blocks=paintedLine(abs(p.x-${kind === 'skyrail' ? 1.261 : 1.23})-${kind === 'skyrail' ? .033 : .05},pixel.x*.6);
        if(!${continuous}) blocks*=mix(.8,paintedLine(abs(fract(p.z+.5)-.5)-.4,pixel.y*.6),1.-smoothstep(.1,.65,pixel.y));
        outgoingLight=mix(outgoingLight,vec3(1.38,.66,.013),yellow);
        outgoingLight=mix(outgoingLight,${kind === 'skyrail' ? 'vec3(.03,.07,.12)' : 'vec3(1.44,1.43,1.33)'},blocks);
      }
      outgoingLight*=.955+.22*(slab-.5)*fade*joint.x*joint.y;
      outgoingLight*=1.-.49*fade*(1.-joint.x*joint.y);
      if(fineDetail){
        float aggregate=texture2D(roughnessMap,vRoughnessMapUv).g;
        outgoingLight*=1.+(.78-aggregate)*.73;
        float sheen=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
        outgoingLight+=vec3(.15,.17,.2)*sheen*(1.-roughnessFactor)*joint.x*joint.y;
        outgoingLight+=vec3(.09,.079,.05)*fade*joint.x*joint.y*(1.-smoothstep(.01,.04,min(edge.x,edge.y)));
        if(floorSlab && p.x>1.61 && p.x<1.95){
          vec2 dotPos=fract((p.xz-vec2(1.61,0.))*vec2(14.7,15.))-.5;
          float r=length(dotPos);
          outgoingLight*=.83+(1.-smoothstep(.18,.72,15.*max(pixel.x,pixel.y)))*(.23*dotPos.y-.79*dotPos.x)*(1.-smoothstep(.19,.35,r));
        }
      }
      if(floorSlab){
        float post=length(vec2(p.x-5.97,dz));
        outgoingLight*=(.48+.52*smoothstep(.12,.81,post))*(.62+.38*smoothstep(0.,.87,6.54-p.x));
        outgoingLight*=.78+.22*smoothstep(.0,.42,p.x-1.55);
        if(fineDetail){
          float bench=length(vec2(max(0.,abs(p.x-5.9)-.22),max(0.,abs(dz-1.6)-.86)));
          float edgeShade=1.-smoothstep(1.4,2.32,p.x);
          outgoingLight*=1.-.15*edgeShade;
          if(${kind === 'subway' || kind === 'rail'}) outgoingLight*=.56+.44*smoothstep(.0,.5,bench);
        }
        if(!${inside}){
          float sun=1.-smoothstep(2.45,2.72,p.x+.23*sin(p.z*.7));
          float beam=1.-smoothstep(.055,.24,abs(mod(p.z+.35*p.x,span)-.5*span));
          float rib=1.-smoothstep(.06,.19,abs(mod(p.z+.42*p.x,span*.25)-.125*span));
          outgoingLight*=1.-.135*rib*(1.-sun);
          outgoingLight*=mix(vec3(.58,.66,.78),vec3(1.13,1.06,.94),sun)*(1.-.18*beam);
        }
      } else if(plinth) outgoingLight*=.54+.34*smoothstep(-.3,.22,p.y);
      else outgoingLight+=.095*vec3(.94,1.,1.)*pool*joint.x*joint.y;
    }
    if(p.y>3.05 && p.y<4.32 && diffuseColor.r>.88 && diffuseColor.g>.72)
      outgoingLight+=vec3(.91,.77,.53);
    outgoingLight*=${inside ? 'vec3(.55,.62,.72)+pool*vec3(.78,.69,.45)' : 'vec3(.93,.95,.96)+pool*vec3(.19,.14,.07)'};
  `), ...parts)
}

// Project in the local coordinates of the baked hall. This keeps the
// terrazzo, mortar and shadows fixed when the platform origin changes.
export function hallFinish(kind: 'hall' | 'passage' | 'stairs' | 'counter', ...parts: T.Group[]) {
  const material = new T.MeshStandardMaterial({
    ...stone, vertexColors: true, roughness: .67, normalScale: new T.Vector2(.34, .34),
  })
  coat(surface(material, 'station-interior-' + kind, `
    vec3 p=metres;
    bool hall=${kind === 'hall'};
    bool floorSlab=hall ? abs(p.y)<.006 : abs(p.y-.4)<.008;
    bool vertical=abs((vec4(normal,0.)*viewMatrix).y)<.4;
    float grit=texture2D(roughnessMap,vRoughnessMapUv).g;
    float shine=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    float lamp=length(vec2(abs(p.x)-(hall?4.83:2.43),mod(p.z+1.5,3.)-1.5));
    if(floorSlab || vertical){
      vec2 uv=floorSlab ? p.xz : vec2(vRoughnessMapUv.x/.75,p.y)*vec2(2.25,5.);
      vec2 aa=fwidth(uv);
      if(!floorSlab) uv.x+=.5*mod(floor(uv.y),2.);
      float fade=1.-smoothstep(.08,.36,max(aa.x,aa.y));
      vec2 joint=masonryJoint(abs(fract(uv+.5)-.5),aa);
      float stoneTile=joint.x*joint.y;
      if(floorSlab){
        float diamond=abs(fract(p.x+.5)-.5)+abs(fract(p.z+.5)-.5);
        vec3 detail=mix(vec3(.37,.22,.053),vec3(.014,.09,.086),step(.027,diamond));
        outgoingLight=mix(outgoingLight,detail,fade*(1.-smoothstep(.085,.103,diamond)));
        outgoingLight*=.96+.16*(fleck(floor(uv))-.5)*fade*stoneTile;
        outgoingLight*=1.-.52*(1.-stoneTile)*fade;
        if(hall){
          float border=abs(abs(p.x)-3.13);
          if(border<.12) outgoingLight*=border<.073?vec3(.047,.24,.25):vec3(.84,.51,.12);
          float edge=min(10.4-abs(p.x),min(12.55-p.z,max(abs(p.x)-3.35,p.z)));
          outgoingLight*=.49+.51*smoothstep(0.,1.12,edge);
          float sunX=p.x+.45*p.z;
          float sky=1.-smoothstep(.022,.11,abs(fract(sunX)-.5));
          float truss=1.-smoothstep(.09,.23,abs(mod(p.z+.21*p.x+1.5,3.)-1.5));
          float shaft=smoothstep(-.7,1.8,p.z)*(1.-smoothstep(6.,10.,abs(sunX-1.)));
          outgoingLight*=mix(vec3(.52,.65,.77),vec3(1.32,1.19,1.),shaft*(1.-.49*sky)*(1.-.62*truss));
        }
        outgoingLight+=vec3(.22,.165,.07)*exp(-.84*lamp*lamp);
        outgoingLight+=vec3(.25,.31,.36)*shine*stoneTile;
      }else if(p.y>.04){
        float masonry=step(.072,diffuseColor.r);
        outgoingLight*=1.+masonry*((fleck(floor(uv))-.5)*.17-.44*(1.-stoneTile)*fade);
        outgoingLight*=.61+.39*smoothstep(.0,.65,p.y);
      }
    }
    if(fineDetail) outgoingLight*=1.+(.75-grit)*.84;
    if(p.y>3.25 && diffuseColor.r>.91 && diffuseColor.g>.72) outgoingLight+=vec3(.75,.64,.4);
    if(hall && p.y>7.24) outgoingLight+=vec3(.35,.45,.51);
    if(diffuseColor.r>.72 && diffuseColor.b<.16) outgoingLight+=vec3(.43,.23,.08)*shine;
  `), ...parts)
}

// Valley, Metro and Skyrail share instanced ground slabs. The repeat
// length divides every leg, so the phase stays fixed on arrival.
export function districtFinish(skyline = false) {
  return surface(new T.MeshLambertMaterial(), skyline ? 'skyline-district' : 'district', `
    if(fineDetail){
      vec2 p=vec2(metres.x,mod(metres.z,20.));
      vec2 uv=p*vec2(.53,.65);
      vec2 cell=floor(uv), f=smoothstep(vec2(0.),vec2(1.),fract(uv));
      vec2 next=vec2(cell.x+1.,mod(cell.y+1.,13.));
      float noise=mix(mix(fleck(cell),fleck(vec2(next.x,cell.y)),f.x),
                      mix(fleck(vec2(cell.x,next.y)),fleck(next),f.x),f.y);
      float grit=fleck(floor(p*11.));
      float fade=1.-smoothstep(.02,.22,fwidth(metres.z));
      outgoingLight*=.78+.26*noise+.16*(grit-.5)*fade;
      if(${skyline} && metres.y < -18.8){
        // Footpaths linking outer neighbourhoods turn at each quay.
        float bank=abs(abs(mod(metres.z,400.)-200.)-100.);
        float crosswalk=abs(mod(metres.z,40.)-20.);
        float lane=abs(mod(metres.x,29.)-14.5);
        float path=min(max(lane,4.-bank),crosswalk);
        float strip=smoothstep(46.,56.,abs(metres.x));
        float shade=.76+.24*smoothstep(.9,5.,path);
        outgoingLight*=mix(1.,shade,strip);
        outgoingLight=mix(outgoingLight,vec3(.43,.392,.322)*(.92+.14*noise),strip*(1.-smoothstep(.85,1.35,path)));
      }
      if(diffuseColor.g>diffuseColor.r && diffuseColor.g>diffuseColor.b){
        float grass=sin(13.*p.x+noise*3.)*sin(p.y*6.283185);
        if(${skyline} && metres.y > -18.8){
          vec2 cell=floor(vec2(metres.x,mod(metres.z,400.))*.35);
          float shrubs=fleck(cell)*.46+noise*.54;
          outgoingLight*=mix(vec3(.44,.61,.64),vec3(1.32,1.24,.77),smoothstep(.18,.82,shrubs));
        }
        float edge=abs(abs(p.x+1.5)-1.5);
        float shade=1.-smoothstep(1.3,2.6,edge);
        outgoingLight*=vec3(.86,.92,.89)*(.84+.33*noise+.13*grass*fade-.29*shade);
      }
    }
  `)
}

// The original railway, underground beds and elevated tracks each use
// 20-metre sections. Keep sleeper shadows fixed to those sections.
export function trackFinish(kind: 'track' | 'tunnel' | 'beam', ...parts: T.Group[]) {
  const bed = new T.MeshStandardMaterial({
    ...stone, vertexColors: true, roughness: .89, normalScale: new T.Vector2(.45, .45),
  })
  coat(surface(bed, 'bed-' + kind, `
    vec3 p=metres;
    if(${kind === 'beam'}){
      float support=1.-smoothstep(.08,1.92,abs(p.z));
      outgoingLight*=1.-.22*support*(1.-smoothstep(-1.,-.27,p.y));
      outgoingLight*=.65+.35*smoothstep(-1.66,-.46,p.y);
    }else{
      if(p.y>-.45 && p.y<-.24){
        float sleeper=abs(fract(p.z)-.5);
        float grain=fineDetail ? texture2D(roughnessMap,vRoughnessMapUv*3.).g : .78;
        float occlusion=.51+.49*smoothstep(.08,.25,sleeper);
        outgoingLight*=vec3(.71,.64,.55)*occlusion*(1.+1.5*(.78-grain));
      }else if(p.y>-.21 && p.y<-.096){
        float steel=smoothstep(-.132,-.10,p.y);
        outgoingLight=outgoingLight*(.61+.45*steel)+.092*steel;
      }
      if(${kind === 'tunnel'}){
        float lamp=abs(mod(p.z+8.,10.)-5.);
        float wash=exp(-.29*lamp*lamp);
        outgoingLight*=vec3(.41,.51,.65)+vec3(.81,.77,.58)*wash;
        if(diffuseColor.r>.8 && p.y>1.) outgoingLight+=vec3(1.,.87,.57);
      }
    }
  `), ...parts)
}

export function coachFinish(kind: 'body' | 'paint' | 'door' | 'glass', opacity = .69) {
  const glass = kind === 'glass'
  const material = new T.MeshStandardMaterial({
    ...(!glass ? enamel : {}), normalScale: new T.Vector2(.16,.16), aoMapIntensity: .6,
    vertexColors: kind !== 'paint', roughness: glass ? .18 : kind === 'body' ? .66 : .42,
    metalness: glass ? .04 : .16, transparent: glass, opacity: glass ? opacity : 1, depthWrite: !glass,
  })
  return surface(material, 'coach-' + kind, `
    vec3 p=metres;
    float outer=${glass || kind === 'door' ? '1.' : 'smoothstep(.87,.99,abs(p.x))'};
    float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    vec3 ray=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float rim=pow(1.-facing,3.);
    if(underground) outgoingLight*=vec3(.71,.78,.87);
    float sill=smoothstep(.13,.56,p.y);
    outgoingLight*=.62+.38*sill;
    if(fineDetail){
      // The same linear HDR sky as the Pacific, without prefiltering
      // another cube map. In the tunnels reflect overhead strip lighting.
      vec3 reflected;
      if(underground){
        float strip=exp(-abs(ray.y-.39)*21.)+.35*exp(-abs(ray.y-.26)*35.);
        reflected=vec3(.044,.067,.088)+vec3(1.,.92,.68)*strip;
      }else{
        reflected=texture2D(railRadiance,equirectUv(ray)).rgb;
        reflected=mix(reflected,vec3(.29,.36,.42),roughnessFactor*.6);
      }
      float reflection=(.065+.32*rim)*outer*sill*(1.-roughnessFactor*.65);
      outgoingLight+=reflected*reflection*${glass ? '1.95' : '1.'};
      if(${kind === 'body'} && abs(p.x)<.962 && p.y>.37 && p.y<2.04){
        float side=abs(p.x);
        float low=1.-smoothstep(.39,.67,p.y);
        float nearSeat=1.-smoothstep(.27,.68,abs(abs(p.z)-2.14));
        float wall=smoothstep(.78,.96,side);
        float contact=low*(.19+.48*nearSeat*smoothstep(.11,.61,side))+.16*wall;
        float depth=p.x+1.;
        float pane=abs(p.z+.42*depth);
        float high=p.y+.73*depth;
        float sunlight=smoothstep(.94,1.08,high)*(1.-smoothstep(1.54,1.72,high));
        sunlight*=smoothstep(.73,.89,pane)*(1.-smoothstep(3.43,3.61,pane));
        sunlight*=smoothstep(.07,.24,abs(sin((pane-.76)*3.46)));
        float lamp=exp(-3.1*((p.y-1.95)*(p.y-1.95)+.73*side*side));
        vec3 light=underground ? vec3(.79,.82,.87) : vec3(.72,.77,.84)+vec3(.98,.75,.44)*sunlight;
        outgoingLight*=light*(1.-contact)+vec3(.38,.31,.19)*lamp;
        if(!underground) outgoingLight+=vec3(.074,.055,.024)*sunlight*(1.-contact);
      }
      if(${kind === 'door'}){
        float inset=abs(p.z);
        float rubber=length(max(vec2(inset-.183,abs(p.y-1.42)-.36),0.));
        outgoingLight*=.72+.28*smoothstep(.002,.065,abs(rubber-.048));
        float plate=step(p.y,.52);
        float bolt=length(vec2(inset-.233,p.y-.46));
        float grain=fleck(vec2(floor(p.y*790.),floor(inset*4.)));
        outgoingLight*=1.+plate*(grain-.5)*.31*(1.-smoothstep(.0004,.002,fwidth(p.y)));
        outgoingLight+=vec3(.22,.24,.25)*plate*rim;
        outgoingLight*=1.-.64*(1.-smoothstep(.006,.012,bolt));
        outgoingLight+=vec3(.31)*(1.-smoothstep(.002,.006,bolt));
        outgoingLight*=.68+.32*smoothstep(.0,.046,.329-inset);
      }
      if(${glass}) diffuseColor.a=min(.91,diffuseColor.a+.21*rim);
      if(${kind === 'body' || kind === 'paint'} && outer>.95 && abs(p.z)<3.97){
        float joint=abs(fract((p.z+.71)/1.42)-.5);
        float aa=fwidth(p.z);
        float fade=1.-smoothstep(.014,.067,aa);
        float seam=1.-smoothstep(.001,.005+aa*.38,joint);
        float fastener=length(vec2(joint*1.42-.034,abs(fract(p.y*6.)-.5)/6.));
        outgoingLight*=1.-.34*seam*fade;
        outgoingLight+=.16*(1.-smoothstep(.006,.012+aa*.4,fastener))*fade;
      }
    }
  `, `
    if(fineDetail){
      float wear=1.-smoothstep(.22,.61,metres.y);
      roughnessFactor=clamp(roughnessFactor+.19*wear,.12,.96);
      diffuseColor.rgb*=1.-.19*wear;
    }
  `)
}

// A feathered footprint just above the sleepers, below the rail heads.
export function vehicleShade(root: T.Group) {
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 pos;
      void main(){pos=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 pos;
      void main(){
        vec2 mask=1.-smoothstep(vec2(.38,.76),vec2(1.),abs(pos));
        gl_FragColor=vec4(.048,.054,.081,.52*mask.x*mask.y);
      }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(3.64,9.62).rotateX(-Math.PI/2),material)
  mesh.position.set(.21,-.271,0)
  root.add(mesh)
  return mesh
}
