import type { Group } from 'three'
import { puppet, type Star } from './actor'
import { clips, roarAt, sighAt } from './clips.mjs'
import { bell, tunes } from './cues'
import { nurrs } from './greeting'
import { flushTime, tapTime } from './bathroom'

export { clips }
export type { Star }
export type ActionAudio = {
  sound: (hz: number, end: number, duration: number) => void
  water?: (flush: boolean) => (() => void) | undefined
  greet?: (pitch: number) => (() => void) | undefined
  tease?: (pitch: number) => (() => void) | undefined
  roar?: (pitch: number) => (() => void) | undefined
  sigh?: (pitch: number) => (() => void) | undefined
}

// A game owns the clock and the world transform. Each actor owns its props,
// pose and optional audio cues. No menu, command parser or networking needed.
export function createPerformer(parent: Group, id: Star | 'simon', audio?: ActionAudio) {
  const rig = puppet(parent, id)
  const pitch = id === 'pinki' ? 1.18 : 1
  let current = '',
    previous = -1,
    cue = 0
  let silence: (() => void) | undefined
  function reset() {
    silence?.()
    silence = undefined
    current = ''
    previous = -1
    cue = 0
  }
  function sample(name: string, elapsed: number, clock = elapsed, look = 0) {
    const clip = clips.get(name)
    if (current !== name || elapsed < previous) reset()
    if (!clip) {
      rig.pose(clock, '', 0, false, look)
      return false
    }
    current = name
    if (audio && elapsed < clip.duration) {
      const crosses = (t: number) => previous < t && elapsed >= t
      const visit = name === 'poo' || name === 'wee'
      if (visit && crosses(flushTime)) silence = audio.water?.(true)
      if ((visit || name === 'wash hands' || name === 'pick nose') && crosses(tapTime(name)))
        silence = audio.water?.(false)
      if (name === 'speak' && crosses(0.62)) silence = audio.greet?.(pitch)
      if (name === 'tongue' && crosses(nurrs[0].at)) silence = audio.tease?.(pitch)
      if (name === 't-rex' && crosses(roarAt)) silence = audio.roar?.(pitch)
      if (name === 'Ramen' && crosses(sighAt * clip.duration)) silence = audio.sigh?.(pitch)
      const notes = tunes[name] ?? bell
      while (cue < notes.length && elapsed >= notes[cue][0]) {
        const [time, from, to, duration] = notes[cue++]
        if (elapsed - time < 0.15) audio.sound(from * pitch, to * pitch, duration)
      }
    }
    previous = elapsed
    const active = elapsed < clip.duration
    rig.pose(clock, active ? name : '', active ? Math.max(0, elapsed / clip.duration) : 0, false, look)
    return active
  }
  return {
    anchor: rig.anchor,
    pose: rig.pose,
    sample,
    stop() {
      reset()
      rig.pose(0)
    },
  }
}
