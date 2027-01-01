import type { Group, Ray } from 'three'

// Positions are in Rail's moving room, including each vehicle's yaw on bends.
// Keep rail noise under the closest carriage while the chimney and firebox
// recede independently. A shared Web Audio listener would move the band too.
export function trainAcoustics(bus: GainNode) {
  const ctx = bus.context
  function source() {
    const input = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), volume = ctx.createGain()
    input.type = 'lowpass'
    input.Q.value = -3
    input.connect(pan).connect(volume).connect(bus)
    return {
      input,
      place(ray: Ray, car: Group, z: number, y: number, range: number, level: number, cutoff: number) {
        const x = car.position.x + Math.sin(car.rotation.y) * z - ray.origin.x
        const dz = car.position.z + Math.cos(car.rotation.y) * z - ray.origin.z
        const distance = Math.hypot(x, dz, car.position.y + y - ray.origin.y)
        const right = dz * ray.direction.x - x * ray.direction.z
        const presence = 1 / Math.hypot(1, distance / range)
        const now = ctx.currentTime
        pan.pan.setTargetAtTime(0.88 * right / Math.max(2, distance), now, 0.045)
        volume.gain.setTargetAtTime(level * presence, now, 0.065)
        input.frequency.setTargetAtTime(480 + cutoff * presence, now, 0.09)
      },
    }
  }
  const engine = source(), fire = source(), track = source()
  return {
    engine: engine.input, fire: fire.input, track: track.input,
    listen(ray: Ray, vehicles: Group[], count: number, pacific: boolean, inside: boolean) {
      let nearest = vehicles[0], best = Infinity, along = 0
      for (let i = 0; i < count; i++) {
        const car = vehicles[i]
        const x = ray.origin.x - car.position.x, z = ray.origin.z - car.position.z
        const local = x * Math.sin(car.rotation.y) + z * Math.cos(car.rotation.y)
        const dz = Math.max(i === 0 && pacific ? -9 : -4 * car.scale.z, Math.min(4 * car.scale.z, local))
        const d = x * x + z * z + dz * (dz - 2 * local)
        if (d < best) { nearest = car; best = d; along = dz }
      }
      const coach = inside && nearest !== vehicles[0]
      engine.place(ray, vehicles[0], pacific ? -6 : -2.2, 1.3, pacific ? 9 : 7, coach ? 0.45 : 1.1, coach ? 2400 : 16000)
      fire.place(ray, vehicles[0], -1.8, 1.2, 2.6, coach ? 0.22 : 1.1, coach ? 1250 : 15800)
      track.place(ray, nearest, along, 0.18, 15, coach ? 1.28 : inside ? 0.8 : 1, inside ? 4700 : 15000)
    },
  }
}
