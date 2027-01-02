// Adapted from the A4 in the supplied train-kit. Work in the same source
// metres as the Pacific running gear, with the middle driver at z = 0.
import * as T from 'three'
import { PI, TAU, lerp, clamp, sst, box, cyl, tor, sph } from './rail-study.mjs'

export const outlets = [4.96, 4.48]
export const whistleZ = 5.52

// Paint the parabolic division on the curved shell in model space. The
// coloured side follows workshop enamel while the nose and lining stay put.
export const lining = `
  float z = shellPoint.z;
  float h = max(0., (shellPoint.y - 1.72) / 2.14);
  float edge = z - 6.25 + 2.45 * pow(h, 1.5);
  float aa = max(.001, fwidth(edge) * .6);
  float seam = abs(mod(z + 3.9, 1.4) - .7);
  if (z > -3.4 && z < 2.6) diffuseColor.rgb *= .76 + .24 * smoothstep(0., .013, seam);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.004, .005, .007), smoothstep(-aa, aa, edge));
  // Horizontal inspection joints on the black smokebox.
  float joint = min(abs(shellPoint.y - 3.42), abs(shellPoint.y - 1.9));
  if (edge > .04) diffuseColor.rgb += vec3(.021) * (1. - smoothstep(.002, .009, joint));
  float stripe = 1. - smoothstep(.031 - aa, .031 + aa, abs(edge));
  vec3 line = mix(vec3(.34, .014, .009), vec3(.88, .83, .68), smoothstep(.011-aa, .011+aa, abs(edge)));
  diffuseColor.rgb = mix(diffuseColor.rgb, line, stripe);
`

function section(z) {
  const r = clamp((z - 4.2) / 3.05, 0, 1)
  const top = 1.25 + 2.61 * (1 - r ** 1.45) ** .9
  const flare = sst(3.9, 7.1, z)
  const width = lerp(1, 1.33, flare)
  const power = 2 / lerp(2, 5.5, flare)
  const base = lerp(1.7, .92, sst(6.1, 7.2, z))
  const centre = Math.min(2.84, base + (top - base) * .55)
  // Widen the foot of the casing just enough for Rail's wider gauge.
  const foot = Math.max(1.15, width + .02)
  const points = [[foot, base], [width + .015, lerp(base, centre, .5)]]
  for (let i = 0; i <= 36; i++) {
    const a = i * PI / 36, c = Math.cos(a)
    points.push([width * Math.sign(c) * Math.abs(c) ** power, centre + (top - centre) * Math.sin(a) ** power])
  }
  return [...points, [-width - .015, lerp(base, centre, .5)], [-foot, base]]
}

export function skimmer(k, mt, { loft, side, bar, ext, shape, gauge }) {
  const X = [0, 0, PI / 2], Z = [PI / 2, 0, 0]
  const rings = []
  for (let i = 34; i >= 0; i--) {
    const z = 4.2 + 3.05 * Math.sin(i * PI / 68)
    rings.push({ z, p: section(z) })
  }
  for (let i = 1; i <= 14; i++) {
    const z = lerp(4.2, -4.64, i / 14)
    rings.push({ z, p: section(z) })
  }
  const shell = loft(rings, false)
  const { position, uv } = shell.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getZ(i) / 3, position.getY(i) / 3)
  const casing = mt.body.clone()
  k.add(casing, shell)
  k.add(mt.black, ext(shape(rings[0].p), .012), [0, 0, 7.239])

  // Swept valances enclose the cylinder blocks but leave the cranks on view.
  const lip = [[6.25,.74],[5.7,.66],[4.3,.66],[3.95,.72],[3.6,.9],[3.25,1.14],
    [2.9,1.27],[2.5,1.31],[-3.7,1.31],[-4.1,1.34],[-4.62,1.4]]
  for (const s of [-1, 1]) {
    const x = s > 0 ? 1.37 : -1.4
    k.add(mt.body, box(.34, .036, 10.87), [s * 1.229, 1.79, .815])
    k.add(mt.body, side([[-4.62,1.79], ...lip.slice().reverse(), [6.25,1.79]], x, .03))
    k.add(mt.black, side([[6.25,1.79],[6.25,.74],[6.8,.84],[7.12,.95],[7.16,1.2],[7,1.6],[6.9,1.72]], x, .03))
    for (let i = 1; i < lip.length; i++) {
      const [z, y] = lip[i - 1], [end, height] = lip[i]
      k.add(mt.steel, bar([s * 1.402, y + .03, z], [s * 1.402, height + .03, end], .011))
    }
    // Flush access covers and countersunk fasteners along the skirt.
    for (const z of [-3.53, -2.13, -.73, .67, 2.07, 3.47, 4.87, 6.17]) {
      const bottom = z > 4 ? .83 : 1.41
      k.add(mt.iron, box(.004, 1.76 - bottom, .008), [s * 1.401, (bottom + 1.76) / 2, z])
      for (const y of [bottom + .03, 1.71]) for (const d of [-.045, .045])
        k.add(mt.steel, cyl(.012, .012, .006, 8), [s * 1.402, y, z + d], X)
    }
    k.add(mt.black, box(.29, .79, 1.05), [s * 1.21, 1.1, 4.86])
    k.add(mt.steel, cyl(.1, .1, .09, 20), [s * 1.27, 1.02, 4.32], Z)
    k.add(mt.steel, bar([s * 1.03, 3.1, 3.6], [s * 1.03, 3.1, -4.5], .016))
    for (const z of [3.4, 1.6, -.2, -2, -3.8]) k.add(mt.steel, cyl(.013, .02, .09, 8), [s, 3.1, z], X)
    k.add(mt.brass, box(.04, .218, 1.53), [s * 1.033, 2.5, 2.9])
    for (const z of [2.18, 3.62]) k.add(mt.brass, sph(.019, 8, 5), [s * 1.057, 2.5, z])

    // Oval buffers, polished lamp rims and grab handles.
    const b = s * .876
    k.add(mt.black, cyl(.12, .15, .3, 20), [b, 1.06, 7.2], Z)
    k.add(mt.steel, cyl(.071, .071, .17, 16), [b, 1.06, 7.42], Z)
    k.add(mt.steel, new T.SphereGeometry(.9, 28, 6, 0, TAU, 0, .25), [b, 1.06, 6.6], Z, [1.35, 1, 1])
    k.add(mt.black, box(.09, .4, .04), [s * gauge, .5, 6.7])
    k.add(mt.black, box(.16, .035, .24), [b, 1.39, 7.18])
    k.add(mt.white, box(.15, .2, .15), [b, 1.5, 7.24])
    k.add(mt.white, cyl(.05, .07, .09, 12), [b, 1.64, 7.24])
    k.add(mt.lamp, cyl(.055, .055, .03, 18), [b, 1.51, 7.325], Z)
    k.add(mt.brass, tor(.06, .01, 6, 18), [b, 1.51, 7.335])
    k.add(mt.black, tor(.06, .008, 5, 14, PI), [b, 1.67, 7.24])
    k.add(mt.steel, bar([s * .37, 2.06, 6.81], [s * .73, 2.06, 6.81], .014))
    for (const d of [.37, .73]) k.add(mt.steel, cyl(.014, .014, .23, 8), [s * d, 2.06, 6.7], Z)
  }
  k.add(mt.red, box(2.5, .36, .06), [0, 1.08, 7.28])
  k.add(mt.black, box(2.66, .05, .5), [0, .9, 7.02])
  for (let i = 0; i < 4; i++)
    k.add(mt.steel, tor(.05, .016, 6, 14), [0, 1.02 - i * .11, 7.4], [0, i % 2 * PI / 2, 0], [1, 1.45, 1])
  k.add(mt.steel, box(.07, .12, .24), [0, 1.08, 7.31])

  // One Kylchap cowl, two open flues. Share outlet centres with the plume.
  const mid = (outlets[0] + outlets[1]) / 2
  const oval = (a, b, dz = 0) => Array.from({ length: 40 }, (_, i) =>
    [Math.cos(i * TAU / 40) * a, dz + Math.sin(i * TAU / 40) * b])
  const holes = outlets.map(z => oval(.17, .2, mid - z))
  for (const [a, b, height, y] of [[.25,.56,.72,3.18],[.27,.58,.05,3.9]]) {
    const cowl = ext(shape(oval(a, b), holes), height)
    k.add(mt.black, cowl.rotateX(-PI / 2), [0, y, mid])
  }
  for (const z of outlets) k.add(mt.dark, cyl(.17, .17, .01, 24), [0, 3.89, z], [0, 0, 0], [1, 1, 1.17])
  k.add(mt.brass, cyl(.045, .045, .2, 16), [0, 3.2, whistleZ])
  k.add(mt.brass, cyl(.06, .06, .14, 18), [0, 3.36, whistleZ])
  k.add(mt.brass, sph(.06, 14, 8), [0, 3.43, whistleZ], [0, 0, 0], [1, .5, 1])
  for (const x of [.16, -.16]) {
    k.add(mt.brass, cyl(.07, .085, .1, 18), [x, 3.88, -3.55])
    k.add(mt.steel, cyl(.05, .06, .07, 14), [x, 3.96, -3.55])
  }
  return casing
}
