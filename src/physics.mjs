/** @typedef {{vx:number,vy:number,vz:number}} Velocity */
// World distances are in metres, time in seconds. Ignore long gaps in tracking
// rather than extrapolating a throw from two unrelated poses.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export function releaseMotion() {
  let last,
    vx = 0,
    vy = 0,
    vz = 0
  function sample(x, y, z, time) {
    if (last) {
      const dt = time - last.time
      if (dt < 0.003) return
      if (dt > 0.14) vx = vy = vz = 0
      else {
        const weight = 1 - Math.exp(-dt * 24)
        vx += (clamp((x - last.x) / dt, -5, 5) - vx) * weight
        vy += (clamp((y - last.y) / dt, -4, 4) - vy) * weight
        vz += (clamp((z - last.z) / dt, -4, 4) - vz) * weight
      }
    }
    last = { x, y, z, time }
  }
  return {
    sample,
    velocity(time) {
      if (!last || time - last.time > 0.1 || Math.hypot(vx, vy, vz) < 0.48) return
      return { vx: vx * 0.76, vy: vy * 0.68, vz: vz * 0.76 }
    },
  }
}

/** @param {Velocity | undefined} v */
export function throwVelocity(v) {
  return v && { vx: v.vx * 2, vy: v.vy + 2, vz: v.vz * 2 }
}

// A spring at rest costs nothing. The analytic damped oscillator stays stable
// across different refresh rates. Use the offset on the model, never the head.
export function spring(frequency = 21, damping = 10) {
  let offset = 0,
    speed = 0
  return {
    kick(impulse) {
      speed += impulse
    },
    reset() {
      speed = offset = 0
    },
    step(dt) {
      if (!offset && !speed) return 0
      const decay = Math.exp(-damping * dt),
        c = Math.cos(frequency * dt),
        s = Math.sin(frequency * dt)
      const b = (speed + damping * offset) / frequency
      speed = decay * ((frequency * b - damping * offset) * c - (frequency * offset + damping * b) * s)
      offset = decay * (offset * c + b * s)
      if (Math.abs(offset) < 0.0001 && Math.abs(speed) < 0.002) speed = offset = 0
      return offset
    },
  }
}

export function motion() {
  return { height: 0, vx: 0, vy: 0, vz: 0 }
}
export function launch(body, height, velocity) {
  body.height = Math.max(0, height)
  body.vx = velocity?.vx ?? 0
  body.vy = velocity?.vy ?? 0
  body.vz = velocity?.vz ?? 0
}
export function moving(m) {
  return m.height > 0 || m.vy !== 0 || m.vx !== 0 || m.vz !== 0
}

// The feet define the contact point on the floor. A small bounce threshold
// prevents jitter after a landing. Horizontal friction acts only on contact.
export function flight(m, pos, dt, bounds) {
  if (!moving(m)) return 0
  const steps = Math.max(1, Math.ceil(dt * 120)),
    h = dt / steps
  let impact = 0
  for (let n = 0; n < steps; n++) {
    pos.x += m.vx * h
    pos.z += m.vz * h
    if (bounds) {
      if (pos.x < bounds.left || pos.x > bounds.right) {
        pos.x = clamp(pos.x, bounds.left, bounds.right)
        m.vx *= -0.56
      }
      if (pos.z < bounds.back || pos.z > bounds.front) {
        pos.z = clamp(pos.z, bounds.back, bounds.front)
        m.vz *= -0.56
      }
    }
    m.height += (m.vy - 4.905 * h) * h
    m.vy -= 9.81 * h
    if (m.height <= 0) {
      impact = Math.max(impact, -m.vy)
      m.height = 0
      m.vy = m.vy < -0.85 ? -m.vy * 0.38 : 0
      const drag = m.vy ? 0.78 : Math.exp(-h * 12)
      m.vx *= drag
      m.vz *= drag
      if (Math.abs(m.vx) + Math.abs(m.vz) < 0.08) m.vx = m.vz = 0
    }
  }
  return impact
}

// Transfer the approaching part of a toss to another walker. The social
// simulation owns separation, so two people resting together cannot gain speed.
export function bump(a, b, d) {
  if (!d || Math.abs(a.motion.height - b.motion.height) > 0.47) return
  const x = (a.x - b.x) / d,
    z = (a.z - b.z) / d
  const approach = (b.motion.vx - a.motion.vx) * x + (b.motion.vz - a.motion.vz) * z
  if (approach <= 0.24) return
  const impulse = approach * 0.76
  a.motion.vx += impulse * x
  a.motion.vz += impulse * z
  b.motion.vx -= impulse * x
  b.motion.vz -= impulse * z
}

// A musical note may glance off the circular rim once.
export function reflectRim(pos, dir, radius) {
  const r = Math.hypot(pos.x, pos.z)
  if (r <= radius) return false
  const x = pos.x / r,
    z = pos.z / r
  const outward = dir.x * x + dir.z * z
  if (outward <= 0) return false
  pos.x -= 2 * (r - radius) * x
  pos.z -= 2 * (r - radius) * z
  dir.x -= 2 * outward * x
  dir.z -= 2 * outward * z
  return true
}
