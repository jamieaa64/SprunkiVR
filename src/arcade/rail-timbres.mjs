// Rate changes preserve the movement of the recorded mechanism. Doors
// have their own timing, independent of throttle and wheel speed.
export const timbres = /** @type {const} */ ({
  steam: {
    idle: 'pump', drive: 'exhaust', rate: 0.94, brake: 'shoes', brakeRate: 0.76, joints: 1,
    doors: ['latch', 'shut'], doorRate: 0.92, horn: 'whistle', hornRate: 0.65,
  },
  wood: {
    idle: 'boiler', drive: 'puff', rate: 1.17, brake: 'shoes', brakeRate: 1.12, joints: 1.22,
    doors: ['latch', 'shut'], doorRate: 1.16, horn: 'whistle', hornRate: 0.94,
  },
  local: {
    idle: 'fan', drive: 'gear', rate: 0.84, brake: 'shoes', brakeRate: 1.04, joints: 1,
    doors: ['latch', 'shut'], doorRate: 1.04, horn: 'reed', hornRate: 0.8,
  },
  electric: {
    idle: 'fan', drive: 'traction', rate: 0.94, brake: 'regen', brakeRate: 0.98, joints: 0.76,
    doors: ['slide', 'close'], doorRate: 1.12, horn: 'reed', hornRate: 1.08,
  },
  express: {
    idle: 'fan', drive: 'inverter', rate: 0.89, brake: 'regen', brakeRate: 0.82, joints: 0.33,
    doors: ['slide', 'seal'], doorRate: 0.93, horn: 'horn', hornRate: 1.09,
  },
  tube: {
    idle: 'fan', drive: 'pull', rate: 1, brake: 'brake', brakeRate: 1, joints: 0.74,
    doors: ['open', 'close'], doorRate: 1, horn: 'air', hornRate: 1.38,
  },
  heritage: {
    idle: 'gear', drive: 'pull', rate: 0.76, brake: 'brake', brakeRate: 0.85, joints: 1.15,
    doors: ['latch', 'close'], doorRate: 0.9, horn: 'reed', hornRate: 0.87,
  },
  metro: {
    idle: 'fan', drive: 'traction', rate: 1.27, brake: 'brake', brakeRate: 1.18, joints: 0.58,
    doors: ['open', 'seal'], doorRate: 1.2, horn: 'air', hornRate: 1.72,
  },
  mono: {
    idle: 'fan', drive: 'glide', rate: 1.15, brake: 'regen', brakeRate: 1.15, joints: 0,
    doors: ['slide', 'seal'], doorRate: 1.27, horn: 'reed', hornRate: 1.63,
  },
  brick: {
    idle: 'fan', drive: 'gear', rate: 1.31, brake: '', brakeRate: 1, joints: 0.9,
    doors: ['latch', 'shut'], doorRate: 1.46, horn: 'air', hornRate: 2.28,
  },
})

/** @param {typeof timbres[keyof typeof timbres]} voice */
export function samplesFor(voice) {
  const sounds = [voice.idle, voice.drive, voice.horn, ...voice.doors, 'vent']
  if (voice.joints) sounds.push('joint', 'roll')
  if (voice.idle === 'fan' && voice.drive !== 'gear') sounds.push('gear')
  if (voice.brake) sounds.push(voice.brake)
  return sounds
}
