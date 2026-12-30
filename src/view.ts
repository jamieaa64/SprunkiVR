import * as T from 'three'

// Move the player rig, keeping tracked head, hand and controller poses relative to it.
export function viewpoint(player: T.Group, camera: T.PerspectiveCamera) {
  const keys = new Set<string>()
  const origin = new T.Vector3()
  let x = 0,
    z = 0,
    lift = 0,
    yaw = 0,
    pressed = false,
    immersive = false
  let needsCenter = true, dirty = false
  function reset() {
    x = z = lift = yaw = 0
    needsCenter = true
    keys.clear()
  }
  function pose() {
    const radius = (immersive ? 3.28 : 5.37) + z
    const y = (immersive ? 2.83 : 3.58) + lift
    const rig = immersive ? player : camera
    rig.rotation.order = 'YXZ'
    rig.rotation.y = yaw
    rig.position.set(x + radius * Math.sin(yaw), y, -2.75 + radius * Math.cos(yaw))
    if (immersive) rig.position.sub(origin)
    else camera.lookAt(x * 0.58, 0.8, -2.75)
    rig.updateMatrixWorld(true)
  }
  function mode(xr: boolean) {
    if (immersive !== xr) {
      reset()
      immersive = xr
      player.rotation.set(0, 0, 0)
      player.position.set(0, 0, 0)
      player.updateMatrixWorld(true)
    }
    if (!xr) pose()
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.target instanceof HTMLInputElement) return
    if (e.code === 'KeyR') reset()
    keys.add(e.code)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => keys.clear())
  const key = (positive: string, negative: string) =>
    Number(keys.has(positive)) - Number(keys.has(negative))
  const dead = (v = 0) => (Math.abs(v) < 0.18 ? 0 : (Math.sign(v) * (Math.abs(v) - 0.18)) / 0.82)
  function navigate(dx: number, dz: number, turn: number, rise: number) {
    x = T.MathUtils.clamp(x + dx * 0.86, -1.65, 1.65)
    z = T.MathUtils.clamp(z + dz * 0.88, immersive ? -1.42 : -0.95, 1.08)
    yaw = T.MathUtils.clamp(yaw + turn * 0.55, -0.75, 0.75)
    lift = T.MathUtils.clamp(lift + rise * 0.79, -1.05, 1.18)
    dirty = true
  }
  function step(dt: number, frame?: XRFrame, space?: XRReferenceSpace | null, locked = false) {
    if (immersive && (!frame || !space)) return false
    let dx = key('KeyD', 'KeyA'),
      dz = key('KeyS', 'KeyW'),
      dy = key('KeyE', 'KeyQ')
    let turn = key('ArrowRight', 'ArrowLeft')
    let click = false
    if (frame)
      for (const input of frame.session.inputSources) {
        const pad = input.gamepad
        if (!pad || input.hand) continue
        if (input.handedness === 'left') {
          dx += dead(pad.axes[2])
          dz += dead(pad.axes[3])
          click = !!pad.buttons[3]?.pressed
        } else if (input.handedness === 'right') {
          turn += dead(pad.axes[2])
          dy -= dead(pad.axes[3])
        }
      }
    if (locked) dx = dz = dy = turn = 0
    if (click && !pressed) reset()
    pressed = click
    if (!dirty && !needsCenter && !dx && !dz && !dy && !turn) return false
    if (needsCenter && frame && space) {
      const position = frame.getViewerPose(space)?.transform.position
      if (!position) return false
      origin.set(position.x, position.y, position.z)
    }
    if (!needsCenter && !click) {
      const d = Math.min(dt, 0.05)
      navigate(dx * d, dz * d, turn * d, dy * d)
    }
    pose()
    dirty = needsCenter = false
    return true
  }
  return { mode, step, reset, navigate }
}
