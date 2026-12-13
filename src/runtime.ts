import * as T from 'three'

// Millimetre-sized facial details need more depth precision at the back
// of the stage than the default close-up camera used by the ride.
export const stageNear = 0.1

// One render loop for the flat screen and the headset. All tracking poses are
// relative to this rig, so recentering moves the camera and both hands together.
export function runtime(container: HTMLElement) {
  const scene = new T.Scene()
  const player = new T.Group()
  const camera = new T.PerspectiveCamera(45, 1, stageNear, 80)
  player.add(camera)
  scene.add(player)
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight)
  container.append(renderer.domElement)
  const { xr } = renderer
  xr.enabled = true
  // Avoid the coarsest peripheral shading as the player looks across the row.
  xr.setFoveation(0.25)
  // viewpoint() measures the initial head pose itself, including height.
  xr.setReferenceSpaceType('local')
  let pending = false
  async function enter() {
    if (pending || xr.getSession()) return
    if (!navigator.xr) throw Error('WebXR unavailable')
    pending = true
    let session: XRSession | undefined
    try {
      session = await navigator.xr.requestSession('immersive-vr', {
        optionalFeatures: ['hand-tracking'],
      })
      await xr.setSession(session)
    } catch (error) {
      await session?.end().catch(() => {})
      throw error
    } finally {
      pending = false
    }
  }
  function run(update: (dt: number, time: number, frame?: XRFrame) => void) {
    let last = 0
    renderer.setAnimationLoop((ms, frame) => {
      const dt = last ? T.MathUtils.clamp((ms - last) * 0.001, 0, 0.05) : 0
      last = ms
      update(dt, ms * 0.001, frame)
      renderer.render(scene, camera)
    })
  }
  return { scene, player, camera, renderer, enter, run }
}
