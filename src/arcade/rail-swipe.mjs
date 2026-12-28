// Track one canvas gesture independently of the left thumb. Movement
// inside the tap margin never rotates the view. Once a swipe starts,
// reversing back to the original position must still cancel the tap.
export function walkingSwipe() {
  let x = 0, y = 0, turning = false
  function reset() {
    x = y = 0
    turning = false
  }
  function move(dx, dy, width, height) {
    if (!turning) {
      x += dx
      y += dy
      if (x * x + y * y <= 7 * 7) return
      turning = true
      dx = x
      dy = y
    }
    // Use the short edge in both orientations. A comfortable thumb sweep
    // turns about a quarter circle. Keep vertical aiming slightly slower.
    const scale = Math.PI / Math.min(680, Math.max(430, Math.min(width, height) * 1.1))
    return { yaw: dx * scale, pitch: dy * scale * 0.75 }
  }
  return { reset, move }
}
