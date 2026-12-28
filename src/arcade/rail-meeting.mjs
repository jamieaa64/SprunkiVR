// One pair walks in from opposite sides, greets, takes turns talking,
// performs together, then looks back towards the line. Offset the two
// groups so they are not moving in unison on a shared railway clock.
export function meeting(time, station, pair, side, passing) {
  const t = (time + station * 3 + pair * 9) % 22
  const walk = Math.max(0, 1 - t / 3, (t - 16) / 3)
  const spread = Math.min(1, walk)
  const step = spread > 0 && spread < 1 ? Math.sin(time * 13) : 0
  const x = 3.87 + side * (0.62 + 0.94 * spread)
  const z = side * (0.22 + 0.64 * spread)
  let yaw = Math.atan2(-side * 0.62, -side * 0.22)
  let move = '', progress = 0
  if (Math.abs(passing) < 32) {
    yaw = Math.atan2(-x - 3, passing + (pair ? -4.5 : 4.5))
    move = 'wave'
    progress = (passing + 32) / 64
  } else if (t >= 3 && t < 15) {
    const beat = Math.floor((t - 3) / 2)
    progress = (t - 3) / 2 - beat
    move = side < 0 ? ['wave', 'talk', 'happy', 'dance', 'clap', 'cheer'][beat]
      : ['happy', 'wave', 'talk', 'clap', 'dance', 'cheer'][beat]
  } else if (t >= 16 && t < 19) yaw += Math.PI
  else if (t >= 19) yaw = -Math.PI / 2
  return { x, z, yaw, move, progress, rise: 0.045 * Math.abs(step), lean: 0.058 * step }
}
