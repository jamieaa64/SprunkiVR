// Look back after a short dwell. Glances use staggered clocks so a crowd
// won't all swivel towards the player on the same frame.
export function attention(seed) {
  let dwell = 0, linger = 0, cooldown = 0, wave = 0
  let delay = 1.6 + (seed * 2.63) % 6
  return {
    yaw: 0, tilt: 0, wave: 0,
    watch(dt, view, p, height = 0.7) {
      const x = view.origin.x - p.x, y = view.origin.y - p.y - height, z = view.origin.z - p.z
      const d2 = x * x + y * y + z * z
      const dir = view.direction
      const dot = -(x * dir.x + y * dir.y + z * dir.z)
      const near = d2 < 3.25 ** 2 && x * x + z * z > 0.045
      const direct = near && dot > 0 && d2 - dot * dot < 0.12 + d2 * 0.009
      dwell = direct ? dwell + dt : 0
      cooldown -= dt
      wave = Math.max(0, wave - dt)
      linger = near ? linger - dt : 0
      if (near) delay -= dt
      if (dwell > 0.18) {
        if (cooldown <= 0 && dwell < 0.5) {
          wave = 1.36
          cooldown = 7
        }
        linger = Math.max(wave, 0.58)
      } else if (near && delay <= 0 && linger <= 0) {
        linger = 1.16
        delay = 8 + seed % 5
      }
      if (!near) wave = 0
      this.wave = wave ? 1 - wave / 1.36 : 0
      const looking = linger > 0
      this.yaw = Math.atan2(x, z)
      const pitch = looking ? Math.max(-0.24, Math.min(0.18, -y * 0.29)) : 0
      this.tilt += (pitch - this.tilt) * (1 - Math.exp(-dt * 7))
      return looking
    },
  }
}
