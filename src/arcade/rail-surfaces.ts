import * as T from 'three'

// Batches discard UVs. Work in the baked object's metres so the speckle,
// panel lines and wear travel with it, even across an origin change.
export const surfaceDetail = { value: true }
const variation = `
  varying vec3 metres;
  uniform bool fineDetail;
  float fleck(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
`

function surface(material: T.MeshLambertMaterial | T.MeshStandardMaterial, key: string, light: string, roughness = '') {
  material.customProgramCacheKey = () => key
  material.onBeforeCompile = shader => {
    shader.uniforms.fineDetail = surfaceDetail
    shader.vertexShader = 'varying vec3 metres;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        metres=(instanceMatrix*vec4(position,1.)).xyz;
      #else
        metres=position;
      #endif`)
    shader.fragmentShader = variation + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + roughness)
      .replace('#include <opaque_fragment>', light + '\n#include <opaque_fragment>')
  }
  return material
}

export function coat(material: T.Material, ...parts: T.Group[]) {
  for (const group of parts) for (const mesh of group.children) (mesh as T.Mesh).material = material
}

export function platformFinish(kind: 'rail' | 'subway' | 'tube' | 'metro' | 'skyrail' | 'valley', ...parts: T.Group[]) {
  const inside = kind === 'subway' || kind === 'tube'
  const spacing = kind === 'metro' ? 7 : kind === 'skyrail' ? 5.94 : kind === 'tube' ? 5 : 9
  const offset = kind === 'rail' || kind === 'subway' ? -5 : kind === 'tube' ? 2.5 : 8.6
  coat(surface(new T.MeshLambertMaterial({ vertexColors: true }), 'station-' + kind, `
    vec3 p=metres;
    float span=${spacing.toFixed(2)};
    float dz=abs(mod(p.z-(${offset.toFixed(2)})+span*.5,span)-span*.5);
    float pool=exp(-.16*dz*dz-.14*(p.x-3.26)*(p.x-3.26));
    bool floorSlab=p.x>1.14 && p.x<6.56 && p.y>.392 && p.y<.406;
    bool wall=${inside} && abs(p.x)>5.52 && p.y>.41 && p.y<4.25;
    bool plinth=abs(p.x-1.17)<.025 && p.y<.34;
    if(floorSlab || wall || plinth){
      vec2 uv=floorSlab ? vec2(p.z+.5,(p.x-1.18)*1.5) : p.zy*(plinth ? vec2(2.8,7.) : vec2(2.5,5.));
      if(!floorSlab) uv.x+=.5*mod(floor(uv.y),2.);
      vec2 edge=abs(fract(uv+.5)-.5);
      vec2 aa=min(vec2(.4),fwidth(uv));
      vec2 joint=smoothstep(vec2(.004),vec2(.015)+aa*.5,edge);
      float fade=1.-smoothstep(.08,.45,max(aa.x,aa.y));
      float slab=fleck(floor(uv));
      outgoingLight*=.845+.22*slab;
      outgoingLight*=1.-.49*fade*(1.-joint.x*joint.y);
      if(fineDetail){
        vec2 grit=floorSlab ? p.xz : p.zy;
        float grain=fleck(floor(grit*113.))-.5;
        outgoingLight*=1.+(.165*grain+.095*(fleck(floor(grit*27.))-.5))*fade;
        outgoingLight+=vec3(.09,.079,.05)*fade*joint.x*joint.y*(1.-smoothstep(.01,.04,min(edge.x,edge.y)));
        if(floorSlab && p.x>1.61 && p.x<1.95){
          vec2 dotPos=fract((p.xz-vec2(1.61,0.))*vec2(14.7,15.))-.5;
          float r=length(dotPos);
          outgoingLight*=.83+fade*(.23*dotPos.y-.79*dotPos.x)*(1.-smoothstep(.19,.35,r));
        }
      }
      if(floorSlab){
        float post=length(vec2(p.x-5.97,dz));
        outgoingLight*=(.48+.52*smoothstep(.12,.81,post))*(.62+.38*smoothstep(0.,.87,6.54-p.x));
        outgoingLight*=.78+.22*smoothstep(.0,.42,p.x-1.55);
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

// Valley, Metro and Skyrail share instanced ground slabs. The repeat
// length divides every leg, so the phase stays fixed on arrival.
export function districtFinish() {
  return surface(new T.MeshLambertMaterial(), 'district', `
    if(fineDetail){
      vec2 p=vec2(metres.x,mod(metres.z,20.));
      vec2 uv=p*vec2(.53,.65);
      vec2 cell=floor(uv), f=smoothstep(vec2(0.),vec2(1.),fract(uv));
      vec2 next=vec2(cell.x+1.,mod(cell.y+1.,13.));
      float noise=mix(mix(fleck(cell),fleck(vec2(next.x,cell.y)),f.x),
                      mix(fleck(vec2(cell.x,next.y)),fleck(next),f.x),f.y);
      if(diffuseColor.b>diffuseColor.g && diffuseColor.g>3.*diffuseColor.r){
        float glint=sin(p.y*18.84956+noise*8.+sin(p.x*.76));
        float horizon=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight*=.54+.29*noise+.07*glint;
        outgoingLight=mix(outgoingLight,vec3(.58,.82,.96),.67*horizon);
        outgoingLight+=.13*smoothstep(.94,1.,glint)*noise;
      } else {
        float grit=fleck(floor(p*11.));
        float fade=1.-smoothstep(.02,.22,fwidth(metres.z));
        outgoingLight*=.78+.26*noise+.16*(grit-.5)*fade;
      }
    }
  `)
}

export function coachFinish(kind: 'body' | 'paint' | 'door' | 'glass', opacity = .69) {
  const glass = kind === 'glass'
  const material = new T.MeshStandardMaterial({
    vertexColors: kind !== 'paint', roughness: glass ? .18 : kind === 'body' ? .53 : .33,
    metalness: glass ? .04 : .16, transparent: glass, opacity: glass ? opacity : 1, depthWrite: !glass,
  })
  return surface(material, 'coach-' + kind, `
    vec3 p=metres;
    float outer=${glass || kind === 'door' ? '1.' : 'smoothstep(.87,.99,abs(p.x))'};
    float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    vec3 ray=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float rim=pow(1.-facing,3.);
    vec3 sky=mix(vec3(.14,.17,.17),vec3(.65,.84,.97),smoothstep(-.17,.12,ray.y));
    sky=mix(sky,vec3(.14,.35,.58),smoothstep(.1,.69,ray.y));
    float sill=smoothstep(.13,.56,p.y);
    outgoingLight*=.62+.38*sill;
    if(fineDetail){
      float reflection=(.048+.27*rim)*outer*sill;
      outgoingLight+=sky*reflection*${glass ? '2.2' : '1.'};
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
      float brush=fleck(floor(metres.zy*vec2(4.,184.)))-.5;
      float wear=1.-smoothstep(.22,.61,metres.y);
      roughnessFactor=clamp(roughnessFactor+.12*brush+.19*wear,.12,.96);
      diffuseColor.rgb*=1.+.053*brush-.19*wear;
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
