// Only these silent gestures can be sent with a meadow walker. Keep the
// numbers stable for multiplayer and keep typed commands out of these packets.
export const greetings = ['wave', 'clap', 'dance', 'cheer']
export const meadowMoves = [...greetings, 'high five']
export const meetingOffset = 0.32
export const meadowScale = 0.8

// The town simulation and the animation catalogue share these reactions.
export const cityGestures = {
  arrival: 'wave',
  work: 'clap',
  play: 'dance',
  celebration: 'cheer',
}
