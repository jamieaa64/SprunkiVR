import * as T from 'three'

type Pick = (ray: T.Ray, bounds: T.Box3) => string | undefined

// Project the same hit region used by a tap. The overlay never intercepts
// touches and untargeted objects remain tappable anywhere on the screen.
export function railFocus(el: HTMLElement) {
  const touch = matchMedia('(any-pointer: coarse)')
  const ray = new T.Ray()
  const bounds = new T.Box3()
  const projection = new T.Matrix4()
  let left = 0, top = 0, width = 0, height = 0
  function hide() {
    if (!el.hidden) el.hidden = true
  }
  return (camera: T.PerspectiveCamera | undefined, pick: Pick) => {
    if (!camera || !touch.matches) return hide()
    ray.origin.copy(camera.position)
    camera.getWorldDirection(ray.direction)
    bounds.makeEmpty()
    const key = pick(ray, bounds)
    if (!key || bounds.isEmpty() || bounds.distanceToPoint(ray.origin) > 5) return hide()
    bounds.applyMatrix4(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const { min, max } = bounds
    if (min.z <= -1 || max.z >= 1) return hide()
    const x = Math.round((2 + min.x + max.x) * innerWidth / 4)
    const y = Math.round((2 - min.y - max.y) * innerHeight / 4)
    const w = Math.round((max.x - min.x) * innerWidth / 2) + 6
    const h = Math.round((max.y - min.y) * innerHeight / 2) + 6
    if (w > innerWidth * 0.88 || h > innerHeight * 0.92) return hide()
    if (left !== x || top !== y) {
      el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'
      left = x
      top = y
    }
    if (width !== w) el.style.width = w + 'px'
    if (height !== h) el.style.height = h + 'px'
    width = w
    height = h
    if (el.dataset.target !== key) el.dataset.target = key
    if (el.hidden) el.hidden = false
  }
}
