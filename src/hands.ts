import * as T from 'three'

// One instanced glove per hand. Real tracking supplies all 25 joints. The
// controller pose uses the same joints with the index curled by the trigger.
const sphere = new T.SphereGeometry(1, 14, 10)
const material = new T.MeshLambertMaterial()
const white = new T.Color('#fffaf1')
const axis = new T.Vector3(0, 1, 0)
export function glove(player: T.Group, side: XRHandedness) {
  const mesh = new T.InstancedMesh(sphere, material, 54)
  mesh.frustumCulled = false
  mesh.visible = false
  player.add(mesh)
  const sign = side === 'left' ? -1 : 1
  const cuff = new T.Color(sign === 1 ? '#ff8257' : '#40c9ef')
  const points = Array.from({ length: 25 }, () => new T.Vector3())
  const tips = { index: points[9], thumb: points[4] }
  const dummy = new T.Object3D(),
    dir = new T.Vector3()
  const matrix = new T.Matrix4()
  let count = 0
  function bone(a: T.Vector3, b: T.Vector3, r: number, color = white) {
    const len = dir.subVectors(b, a).length()
    dummy.position.lerpVectors(a, b, 0.5)
    if (len > 0.00001) dummy.quaternion.setFromUnitVectors(axis, dir.normalize())
    dummy.scale.set(r, len * 0.5 + r * 0.83, r)
    dummy.updateMatrix()
    mesh.setMatrixAt(count, dummy.matrix)
    mesh.setColorAt(count++, color)
  }
  function pose(trigger: number, grip: number) {
    points[0].set(0, -0.014, 0.067)
    for (let i = 0; i < 4; i++) {
      const curl = i === 0 ? trigger * 0.95 : 0.48 + grip * 0.56
      const x = (i - 1.5) * 0.021 * sign
      const start = 5 + i * 5
      points[start].set(x * 0.6, -0.003, 0.038)
      points[start + 1].set(x, 0, -0.018 + Math.abs(i - 1) * 0.004)
      for (let j = 2; j < 5; j++) {
        const angle = (j - 1) * curl
        const length = [0.037, 0.024, 0.02][j - 2] * (i === 3 ? 0.8 : 1)
        points[start + j].copy(points[start + j - 1])
        points[start + j].y -= Math.sin(angle) * length
        points[start + j].z -= Math.cos(angle) * length
      }
    }
    for (let i = 1; i < 5; i++)
      points[i].set(
        -sign * (0.017 + i * 0.014 - trigger * i * 0.004),
        -0.014 - i * 0.005,
        0.06 - i * 0.019,
      )
  }
  function update(frame: XRFrame, source: XRInputSource, space: XRReferenceSpace) {
    mesh.visible = false
    if (source.hand && frame.getJointPose) {
      let i = 0
      for (const joint of source.hand.values()) {
        const p = frame.getJointPose(joint, space)?.transform.position
        if (!p || i >= points.length) return
        points[i++].set(p.x, p.y, p.z)
      }
      if (i !== 25) return
    } else {
      const ray = frame.getPose(source.targetRaySpace, space)
      if (!ray) return
      pose(source.gamepad?.buttons[0]?.value ?? 0, source.gamepad?.buttons[1]?.value ?? 0)
      matrix.fromArray(ray.transform.matrix)
      for (const point of points) point.applyMatrix4(matrix)
    }
    count = 0
    for (const j of [5, 10, 15, 20]) {
      bone(points[0], points[j + 1], 0.021)
      bone(points[j], points[j + 1], 0.018)
    }
    for (const j of [1, 5, 10, 15, 20]) {
      const start = j === 1 ? 1 : j + 1
      const size = j === 1 ? 0.014 : j === 20 ? 0.01 : 0.0115
      for (let k = start; k < start + 3; k++) {
        bone(points[k], points[k + 1], size)
        bone(points[k + 1], points[k + 1], size * 0.96)
      }
    }
    bone(points[0], points[1], 0.022)
    bone(points[1], points[2], 0.018)
    bone(points[0], points[0], 0.032, cuff)
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor!.needsUpdate = true
    mesh.visible = true
    return tips
  }
  return { mesh, update }
}
