import { phrase } from '../mix.mjs'

// Phase 1 costume numbers (0 = idle, 1 = anim, 2 = anim2, ...).
// Scratch's wait 0 yields a frame and repeat also yields. Anchor each run
// to the corresponding note onset instead of accumulating those waits.
const kickOnsets = [0, 0.9, 1.5, 2.4, 3.3, 3.9, 4.5]
const melody = [
  [0, 1],
  [0.3, 2],
  [0.6, 0],
  [1.05, 1],
  [1.2, 3],
  [1.5, 1],
  [1.8, 2],
]
const simon = [
  [...melody, [2.1, 4], [2.4, 1], [2.7, 2], [3, 0], [3.45, 3], [3.6, 5], [4.2, 1], [4.5, 5], [4.65, 2]],
  [...melody, [2.1, 3], [2.4, 4], [3, 3], [3.3, 2], [3.6, 1], [4.2, 5]],
]

function orenFrame(t, onsets) {
  // The kick starts on anim3. The mouth closes, then the head lifts
  // for two anticipation frames just before the next kick.
  const hit = onsets.findLastIndex((onset) => onset <= t)
  const since = t - onsets[hit]
  const remaining = (onsets[hit + 1] ?? phrase) - t
  if (remaining <= 0.1 + 1e-6) return 2
  if (remaining <= 0.2 + 1e-6) return 1
  if (since >= 0.48) return 0
  return Math.min(6, 3 + Math.floor((since + 1e-6) / 0.1))
}

function grayFrame(t, loop) {
  // Twelve pairs of small shakes, a rest, then three pairs per short note.
  const side = Math.floor(t * 20) % 2
  if (t < 1.2) return 1 + side
  if (t < 1.8) return 0
  if (t < 2.1) return 6 + side
  if (t < 2.4) return 8 + side
  if (t < 3.6) return (loop ? 10 : 1) + side
  if (!loop && t < 4.2) return 8 + side
  return (t < 4.5 ? 6 : 8) + side
}

const synthKicks = [0, 0.6, 1.2, 1.5, 1.8, 2.4, 3, 3.6, 3.9, 4.2]
const synthTune = [1, 2, 4, 3, 4, 2, 5, 3]

export function costume(index, seconds, original = true) {
  const elapsed = Math.max(0, seconds) + 1e-7
  const loop = Math.floor(elapsed / phrase) % 2
  const t = elapsed % phrase
  if (index === 0) return orenFrame(t, original ? kickOnsets : synthKicks)
  if (index === 1) return grayFrame(t, loop)
  if (!original) return synthTune[Math.floor(t / 0.3) % synthTune.length]
  return simon[loop].findLast(([onset]) => onset <= t)[1]
}

// The computer has a different display script in each phrase. The short
// Scratch waits include frame yields, so keep transitions on the vocal beats.
const screens = [
  [
    [0, 1],
    [0.12, 2],
    [0.9, 3],
    [1.05, 4],
    [1.35, 5],
    [1.65, 6],
    [1.95, 7],
    [2.25, 8],
    [2.55, 9],
    [2.7, 10],
    [3.3, 11],
    [3.6, 12],
    [3.9, 11],
    [4.2, 12],
    [4.5, 11],
  ],
  [
    [0, 13],
    [0.3, 14],
    [0.9, 15],
    [1.2, 16],
    [1.5, 15],
    [1.8, 16],
    [2.1, 11],
    [2.4, 12],
    [2.7, 11],
    [3, 12],
    [3.3, 11],
    [3.6, 17],
    [4.2, 18],
  ],
]
export function computerFrame(seconds) {
  if (seconds < 0) return 0
  const t = seconds + 1e-7
  return screens[Math.floor(t / phrase) % 2].findLast(([onset]) => onset <= t % phrase)[1]
}
