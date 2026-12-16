import { XRDevice, metaQuest3 } from 'iwer'
import * as T from 'three'

// Only imported on an explicit development URL. Real headsets keep native WebXR.
export function emulate(mode: string) {
  const quest = new XRDevice(metaQuest3, { fovy: 1.37 })
  quest.installRuntime({ forceInstall: true })
  quest.primaryInputMode = mode === 'hands' ? 'hand' : 'controller'
  quest.quaternion.set(Math.sin(-0.224), 0, 0, Math.cos(-0.224))
  const panel = document.createElement('div')
  panel.id = 'simulation'
  const label = document.createElement('span')
  label.textContent = 'Quest 3 · Drag with mouse'
  const swap = document.createElement('button'),
    exit = document.createElement('button')
  exit.textContent = 'Exit VR'
  panel.append(label, swap, exit)
  panel.hidden = true
  document.body.append(panel)
  const inputs = () => (quest.primaryInputMode === 'hand' ? quest.hands : quest.controllers)
  function position() {
    const { left, right } = inputs()
    // Keep the simulated trigger rays on the viewer's side of the
    // close-up Simon Says keyboard. Hands still use their original reach.
    const reach = quest.primaryInputMode === 'hand' ? 0.4 : 0.24
    const height = quest.primaryInputMode === 'hand' ? 1.22 : quest.position.y - 0.24
    left!.position.set(-0.31, height, -reach)
    right!.position.set(0.31, height, -reach)
    left!.quaternion.set(-0.04, -0.07, 0, 0.997).normalize()
    right!.quaternion.set(-0.04, 0.07, 0, 0.997).normalize()
    swap.textContent = quest.primaryInputMode === 'hand' ? 'Use controllers' : 'Use hands'
  }
  position()
  function select(pressed: boolean) {
    if (quest.primaryInputMode === 'hand') quest.hands.right!.updatePinchValue(+pressed)
    else quest.controllers.right!.updateButtonValue('trigger', +pressed)
  }
  swap.onclick = () => {
    select(false)
    quest.primaryInputMode = quest.primaryInputMode === 'hand' ? 'controller' : 'hand'
    position()
  }
  return (renderer: T.WebGLRenderer, player: T.Group, depth: (ray: T.Ray) => number) => {
    const { xr, domElement } = renderer
    const end = () => void xr.getSession()?.end()
    exit.onclick = end
    xr.addEventListener('sessionstart', () => {
      panel.hidden = false
    })
    xr.addEventListener('sessionend', () => {
      panel.hidden = true
    })
    const forward = new T.Vector3(0, 0, -1)
    const raycaster = new T.Raycaster()
    function aim(e: PointerEvent) {
      const camera = xr.getCamera().cameras[0]
      if (!xr.isPresenting || !camera) return
      const mouse = new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
      raycaster.setFromCamera(mouse, camera)
      const ray = raycaster.ray
      const target = ray.at((depth(ray) - ray.origin.z) / ray.direction.z, new T.Vector3())
      player.worldToLocal(target)
      const input = inputs().right!
      // WebXR's local space starts at the headset. IWER stores the
      // controller and hand origins relative to the simulated floor.
      const origin = new T.Vector3(
        input.position.x - quest.position.x,
        input.position.y - quest.position.y,
        input.position.z - quest.position.z,
      )
      const rotation = new T.Quaternion().setFromUnitVectors(forward, target.sub(origin).normalize())
      input.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w)
    }
    // IWER samples input once per XR frame. Keep the initial pose and pinch
    // through one frame even when the mouse goes down and up between frames.
    let pointer: number | undefined
    let starting = false
    let last: PointerEvent | undefined
    function reset() {
      pointer = undefined
      starting = false
      last = undefined
      select(false)
    }
    domElement.addEventListener('pointermove', (e) => {
      if (starting) last = e
      else aim(e)
    })
    domElement.addEventListener('pointerdown', (e) => {
      const session = xr.getSession()
      if (!session || !xr.isPresenting || e.button !== 0 || pointer !== undefined) return
      pointer = e.pointerId
      domElement.setPointerCapture(pointer)
      aim(e)
      select(true)
      starting = true
      session.requestAnimationFrame(() => {
        starting = false
        if (last) aim(last)
        last = undefined
        if (pointer === undefined) select(false)
      })
    })
    domElement.addEventListener('pointerup', (e) => {
      if (pointer !== e.pointerId) return
      pointer = undefined
      if (!starting) select(false)
    })
    domElement.addEventListener('pointercancel', reset)
    window.addEventListener('blur', reset)
    xr.addEventListener('sessionend', reset)
    window.addEventListener('keydown', (e) => {
      if (xr.isPresenting && e.key === 'Escape') end()
    })
  }
}
