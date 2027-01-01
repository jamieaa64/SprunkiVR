import * as T from 'three'
import { V, box, cyl, tor, rng, sst, clamp } from './rail-study.mjs'

// A small working supply beside the driver's feet. These coordinates are
// in the source locomotive, before Rail's mounting scale and rotation.
export function firingTools(Kit, mt, lump, train, loco, shovel, door) {
  const k = new Kit()
  const r = rng(729)
  const x = 0.55,
    z = -5.59
  // Rolled rim, flared sides, brass bands and carrying lugs.
  k.add(mt.soot, cyl(0.301, 0.23, 0.353, 24), [x, 1.685, z])
  for (const [y, radius] of [
    [1.534, 0.238],
    [1.797, 0.29],
    [1.864, 0.302],
  ]) {
    k.add(y > 1.8 ? mt.steel : mt.brass, tor(radius, 0.012, 6, 28), [x, y, z], [Math.PI / 2, 0, 0])
  }
  for (const side of [-1, 1]) {
    k.add(mt.iron, box(0.041, 0.153, 0.069), [x + side * 0.288, 1.806, z])
    k.add(mt.brass, cyl(0.026, 0.026, 0.074, 8), [x + side * 0.303, 1.833, z], [0, 0, Math.PI / 2])
  }
  for (let i = 0; i < 55; i++) {
    const angle = i * 2.4,
      rad = 0.257 * Math.sqrt(i / 55)
    k.add(
      mt.coal,
      lump,
      [x + rad * Math.cos(angle), 1.937 - rad * 0.24 + r() * 0.045, z + rad * Math.sin(angle)],
      [r() * 6, r() * 6, r() * 6],
      0.52 + r() * 0.39,
    )
  }
  k.build(loco)
  const bucket = new T.Box3(V(x - 0.325, 1.5, z - 0.325), V(x + 0.325, 2.035, z + 0.325))
  // Pick the moving tool in its own coordinates. Leave room for a fingertip
  // on the handle without making a large invisible rectangle across the cab.
  const grip = new T.Box3(V(-0.112, -0.092, -0.065), V(0.112, 0.092, 0.735))
  const blade = new T.Box3(V(-0.168, -0.071, 0.672), V(0.168, 0.134, 1.077))
  const opening = new T.Box3(V(-0.35, 1.813, -4.96), V(0.35, 2.35, -4.63))
  const model = new T.Matrix4(),
    inverse = new T.Matrix4(),
    local = new T.Ray(),
    toolRay = new T.Ray()
  const plane = new T.Plane(V(0, 0, 1), 5.42),
    at = V()
  const rest = V(x, 2.018, z),
    raised = V(-0.18, 2.14, -5.46),
    tip = V(0, 2.105, -4.79)
  const drag = V(),
    held = raised.clone()
  let tracking = false,
    overFire = false
  function localRay(ray) {
    model.multiplyMatrices(train.matrix, loco.matrix)
    return local.copy(ray).applyMatrix4(inverse.copy(model).invert())
  }
  function hit(ray, loaded, bounds) {
    localRay(ray)
    if (local.intersectsBox(opening)) {
      if (!loaded) return ''
      bounds?.copy(opening).applyMatrix4(model)
      return 'firebox'
    }
    if (!loaded && local.intersectsBox(bucket)) {
      bounds?.copy(bucket).applyMatrix4(model)
      return 'shovel'
    }
    toolRay.copy(local).applyMatrix4(inverse.copy(shovel.matrix).invert())
    const region = toolRay.intersectsBox(grip) ? grip : toolRay.intersectsBox(blade) ? blade : null
    if (!region) return ''
    bounds?.copy(region).applyMatrix4(shovel.matrix).applyMatrix4(model)
    return 'shovel'
  }
  function move(ray) {
    overFire = localRay(ray).intersectsBox(opening)
    if (!local.intersectPlane(plane, at)) return
    tracking = true
    drag.set(clamp(at.x, -0.42, 0.82), clamp(at.y, 1.99, 2.51), -5.42)
    if (overFire) drag.set(0.01, 2.11, -5.17)
  }
  function drop() {
    const fire = overFire
    tracking = overFire = false
    return fire
  }
  function pose(t, dt, bladePosition, handle) {
    const lift = sst(0.34, 1.34, t) * (1 - sst(2.74, 3.7, t))
    const pour = sst(1.88, 2.23, t) * (1 - sst(2.27, 2.74, t))
    if (t === 0) held.copy(raised)
    else if (t <= 1.88) held.lerp(tracking ? drag : raised, 1 - Math.exp(-dt * 23))
    bladePosition.copy(rest).lerp(held, lift).lerp(tip, pour)
    bladePosition.y += 0.167 * Math.sin(lift * Math.PI) - 0.103 * Math.sin(Math.min(1, t / 0.55) * Math.PI)
    // Keep the shaft clear of the scuttle as the blade moves forward.
    handle.set(0.405, 0.537, -0.612).lerp(at.set(0.27 - 0.19 * pour, -0.17, -0.82), lift)
    handle.setLength(0.894).add(bladePosition)
  }
  return { hit, move, drop, pose, hover: (key) => (key === 'shovel' ? shovel : key === 'firebox' ? door : undefined) }
}
