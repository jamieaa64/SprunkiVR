import type * as T from 'three'
import { nightPhrase, phrase } from '../mix.mjs'
import type { Walker } from './day'

// These Deluxe costumes share two different cue lists. In particular, the
// second take changes direction before the short pickup, then ends on 7.
const choirA = [[0, 2], [0.1, 7], [1.7, 4], [1.8, 8], [2.2, 5], [2.3, 9], [4.3, 4], [4.4, 8]]
const choirB = [[0, 2], [0.1, 7], [1.7, 5], [1.8, 9], [2.2, 4], [2.3, 8], [3.5, 2], [3.6, 7]]
const colours = [0, 0xff0000, 0xff7500, 0x23ff00, 0x00a9ff, 0x8c00ff, 0xff00b3, 0xffe400, 0x0053ff, 0xdc00ff]
function choir(time: number) {
  const notes = time >= phrase ? choirB : choirA
  const t = time % phrase
  for (let i = notes.length - 1; i >= 0; i--) if (t >= notes[i][0]) return notes[i][1]
  return 2
}

// The daytime kick starts on costume 3, with two preparation frames
// ahead of each later attack. Night groups three kicks in four beats.
const kicks = [0, 0.9, 1.5, 2.4, 3.3, 3.9, 4.5]
function kickAge(t: number, night: boolean) {
  if (night) {
    const bar = t % (nightPhrase / 4)
    return bar - (bar >= 1.15 ? 1.15 : bar >= 0.65 ? 0.65 : 0)
  }
  const local = t % phrase
  for (let i = kicks.length - 1; i >= 0; i--)
    if (local >= kicks[i]) return local - kicks[i]
  return 0
}

const pi = Math.PI
const tau = pi * 2
const { sin, cos, abs, max, min, floor } = Math
const clamp = (v: number) => max(0, min(1, v))
const ease = (v: number) => 0.5 - 0.5 * cos(pi * clamp(v))

// Everything is sampled from song time, including mechanical parts. No
// accumulated angles or timers to get out of step on a late join or seek.
export function deluxeMotion(
  n: number,
  night: boolean,
  side: number,
  face: T.Group,
  part: Record<string, T.Object3D>,
  reels: T.Group[],
  neon?: T.MeshStandardMaterial,
) {
  const duration = night ? nightPhrase : phrase
  const relaxed = [3, 6, 8, 12, 13, 15, 19, 21, 25, 33, 41, 43].includes(n)
  const restLid = relaxed ? -0.05 : -1.4
  const lean = side * 0.042 + (n === 20 ? 0.27 : !night ? 0 :
    n === 1 ? -0.34 : n === 19 || n === 27 ? -0.28 : n === 18 ? -0.14 : 0)
  const pose = { lid: restLid, squint: false, open: 0, width: 1, sideways: false }
  const rest = [...Object.values(part), ...reels].map((piece) => {
    piece.updateMatrix()
    const matrix = piece.matrix.clone()
    return () => matrix.decompose(piece.position, piece.quaternion, piece.scale)
  })
  const bulbs = n === 32 ? [part.go, part.slow, part.stop].map((lamp) => {
    const mesh = lamp.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
    return mesh.material
  }) : []
  let playing = false
  return (time: number, energy: number, xr: boolean, walker?: Walker) => {
    const active = time >= 0 && !walker
    const pitch = (xr ? -0.07 : -0.37) * (n === 5 ? 0.74 : n === 39 ? 0.38 : 1)
    face.position.x = 0
    face.position.y = n === 5 ? 376 : 426
    face.rotation.set(pitch - (n === 20 ? 0.08 : 0), 0, lean)
    pose.lid = restLid
    pose.squint = false
    pose.sideways = false
    pose.width = 1
    if (!active) {
      if (playing) {
        for (const reset of rest) reset()
        neon?.color.setHex(0xffffff)
        for (const bulb of bulbs) bulb.emissive.setHex(0)
        playing = false
      }
      if (walker?.eyesClosed) pose.lid = 1.54
      pose.open = walker?.talking ? 0.48 : 0
      return pose
    }
    playing = true
    const t = time % (2 * duration)
    const b = (16 * t) / duration
    const quarter = b % 1
    const hit = (1 - quarter) ** 3
    const offbeat = (1 - ((b + 0.5) % 1)) ** 3
    const wave = sin(pi * b)
    const swing = sin(pi * b / 2)
    const slow = sin(pi * b / 4)
    const e = clamp(energy)
    const accent = e * (0.45 + 0.55 * hit)
    const { left, right } = part
    let lift = 0, shift = 0, roll = 0, turn = 0, nod = 0
    pose.open = clamp((e - 0.18) * 1.3)
    switch (n) {
      case 1: { // Casi: the reels stop from left to right after each pull.
        const pull = b % (night ? 4 : 8)
        part.knob.scale.y = 1 - 0.66 * max(0, 1 - pull * 2)
        for (let i = 0; i < reels.length; i++) {
          const column = floor(i / 3)
          const travel = 300 * (1 + column) * ease(pull / (2 + column * 0.8))
          const y = ((i % 3) * 100 + 50 + travel) % 300 - 150
          reels[i].position.y = y
          reels[i].scale.y = max(0.001, min(1, (150 - abs(y)) / 44))
        }
        lift = -22 * accent
        roll = night ? 0.09 * wave : -0.05 * swing
        break
      }
      case 2: { // Clock: catch the next tick with a short spring.
        const tick = floor(b) + ease(quarter * 5) + 0.09 * sin(quarter * tau) * (1 - quarter)
        if (night) {
          part.tangle.rotation.z = 0.45 * e * wave
          roll = 0.19 * accent
          shift = -12 * e
        } else {
          part.hour.rotation.z = -tick * pi / 16
          part.minute.rotation.z = -1.64 - tick * pi / 4
          lift = 12 * hit
        }
        break
      }
      case 3: // Rose's halo floats after each cymbal stroke.
        part.halo.position.y = night ? 96 - 25 * e : 198 + 37 * swing + 21 * accent
        part.halo.rotation.z = night ? 0.21 * wave : 0.16 * slow
        lift = night ? -18 * accent : 16 * slow
        roll = -0.14 * swing
        pose.squint = e > 0.68
        pose.open *= 0.45
        break
      case 4: // Roiy's two level bars answer one another.
        if (night) {
          part.digit.position.x = -59 + 48 * Math.round(swing * e)
          part.digit.scale.y = 0.6 + e
          roll = 0.1 * Math.round(wave * e)
        } else {
          left.scale.y = 0.18 + e * (1.21 + 0.55 * wave)
          right.scale.y = 0.18 + e * (1.21 - 0.55 * wave)
          shift = 14 * swing
        }
        lift = 24 * accent
        break
      case 5: // Lily: eyes rattle behind the glass, then the dial watches.
        shift = (night ? 7 : 13) * sin(tau * b) * e
        roll = (night ? -0.064 : 0.033) * wave
        if (night) {
          part.timer.position.x = 165 + 9 * swing
          part.oven.scale.x = 1 - 0.09 * accent
        } else {
          left.position.x = -130 + 19 * swing
          right.position.x = 1 + 19 * swing
          part.mouth.scale.y = 0.16 + 0.78 * e
        }
        break
      case 6: // Dorn opens on the left hinge, then bumps back into place.
        turn = (night ? 0.48 : 0.34) * accent
        shift = 145 * (cos(turn) - 1)
        part.knob.scale.setScalar(1 + 0.18 * offbeat)
        nod = night ? 0.13 * wave * e : 0
        pose.open *= 0.48
        pose.lid -= 0.54 * hit
        break
      case 7: // Wagi winds the hooked arm up and lets it swing back.
        part.arm.rotation.z = (night ? -0.26 : -0.41) * e - 0.09 * swing
        turn = (night ? -0.35 : 0.23) * e
        lift = 21 * accent
        pose.width = 0.67
        break
      case 8:
        left.rotation.z = right.rotation.z = (night ? -1 : 1) * b * pi / 2
        left.scale.setScalar(1 + e * 0.28)
        right.scale.setScalar(1 + e * 0.28)
        roll = (night ? 0.1 : 0.24) * e * swing
        nod = -0.17 * accent
        break
      case 9: // Aque winds up, holds, then unwinds on the second take.
        part.straw.rotation.z = night ? 0.28 * sin(b * tau) * e : -0.34 * swing
        if (night) roll = 0.09 * wave
        else if (b < 16) roll = -0.24 * sin(pi * clamp(b / 8))
        else roll = 0.28 * ease((b - 28) / 3) * clamp(32 - b)
        lift = 20 * e
        pose.width = 0.57
        break
      case 10:
        part.hat.rotation.z = 0.63 + (night ? -0.32 * slow : 0.24 * swing)
        part.hat.position.y = 116 + (night ? -25 * e : 34 * e * (1 - cos(pi * b / 2)))
        turn = -0.22 * slow
        nod = 0.16 * accent
        break
      case 11:
        part.hat.position.y = 151 + (night ? -13 : 66) * accent
        part.hat.rotation.z = (night ? 0.25 : -0.13) * swing
        roll = 0.13 * wave
        lift = -19 * accent
        pose.width = night ? 0.65 : 1.25
        break
      case 12:
        part.peak.rotation.x = (night ? -0.25 : 0.29) * accent
        turn = 0.3 * swing * e
        nod = (night ? 0.2 : -0.21) * e
        pose.width = 0.58
        pose.lid -= 0.54 * e
        break
      case 13:
        part.cone.rotation.z = (night ? 0.32 : 0.58) * sin(pi * (b - 0.3) / 2)
        roll = (night ? 0.26 * slow : 0.14 * swing)
        lift = 24 * e * slow
        pose.lid += 0.31 * swing
        pose.open *= 0.62
        break
      case 14:
        part.note.rotation.z = (night ? 0.27 : 0.51) * sin(pi * (b - 0.2)) * e
        part.note.rotation.x = -0.26 * accent
        shift = 21 * swing * e
        turn = night ? -0.37 * e : 0.21 * swing
        break
      case 15:
        part.scoop.rotation.z = night ? -0.35 * e : 0.26 * slow
        if (night) part.drop.scale.y = 1 + e * (0.55 + 0.47 * swing)
        nod = night ? 0.24 * e : -0.15 * e
        roll = 0.12 * slow
        pose.width = 0.45
        pose.open *= 0.65
        break
      case 16: { // Kiki and Bodua trade the lead, then interrupt each other.
        const lead = side * (night ? sin(pi * b / 2) : sin(pi * b / 4))
        lift = (night ? 32 : 52) * lead * e
        turn = -side * (0.22 + 0.21 * lead)
        roll = side * (night ? 0.12 * wave : 0.17 * e)
        nod = -0.16 * lead
        break
      }
      case 17: {
        const step = Math.round(2 * sin(pi * b * (night ? 2 : 1))) / 2
        shift = (night ? 21 : 13) * step
        roll = 0.13 * Math.round(swing)
        lift = 19 * Math.round(e)
        if (!night) {
          left.scale.y = 0.64 + 0.44 * step
          right.scale.y = 0.64 - 0.44 * step
        }
        break
      }
      case 18:
        left.rotation.z = 0.36 * wave
        right.rotation.z = -0.36 * wave
        part.float.position.y = (night ? 182 : 212) + 16 * sin(pi * (b - 0.55) / 2)
        part.float.rotation.z = 0.15 * swing
        turn = night ? -0.4 * slow : 0.21 * swing
        lift = 22 * swing
        pose.width = 0.76
        break
      case 19:
        part.receiver.position.y = 146 + 47 * accent
        part.receiver.rotation.z = 0.13 * sin(b * tau) * e
        part.dial.rotation.z = (night ? 1 : -1) * pi * (1 - cos(pi * b / 2))
        roll = night ? -0.1 * swing : 0.09 * swing
        pose.open *= 0.6
        break
      case 20: // Only the night switch sings. Daylight uses Meadow Hop's rig.
        part.tail.rotation.z = 0.28 * sin(pi * b / 4 - 0.5)
        turn = -0.39 * sin(pi * b / 8)
        lift = 23 * e
        roll = -0.2 * slow
        pose.open *= 0.45
        break
      case 21:
        if (night) {
          part.bud.scale.setScalar(0.65 + e * 0.57)
          turn = 0.48 * slow
          shift = 21 * slow
        } else {
          part.leaf.rotation.z = -0.26 * (1 + swing)
          roll = 0.17 * slow
          pose.lid = 0.18 - 0.9 * e
          pose.open *= 0.47
        }
        break
      case 22: { // Moch looks up, then over each shoulder.
        const note = choir(t)
        const direction = night ? sin(tau * (t % duration) / 1.6)
          : note === 4 || note === 8 ? 1 : note === 5 || note === 9 ? -1 : 0
        roll = -0.21 * direction
        turn = 0.25 * direction
        lift = night ? 0 : direction ? -7 : 15
        left.scale.y = 1 + 0.16 * direction
        right.scale.y = 1 - 0.16 * direction
        pose.open = note === 2 || note === 4 || note === 8 ? 0.85 : 0.34
        pose.width = note === 7 || note === 9 ? 1.15 : 0.69
        break
      }
      case 23:
        if (night) {
          part.pupil.position.x = 85 + 24 * swing
          roll = 0.26 * slow
          turn = 0.17 * wave
        } else {
          part.stripes.rotation.z = -pi * b / 4
          lift = -16 * accent
          pose.open = clamp((e - 0.35) * 1.5)
          pose.width = 1.21
        }
        break
      case 24: {
        const scan = night ? sin(pi * b * 1.5) : swing
        left.position.x = -79 + 21 * scan
        right.position.x = 79 + 21 * scan
        turn = 0.49 * scan * e
        shift = night ? 8 * wave : 0
        lift = 21 * e
        break
      }
      case 25:
        part.rotor.rotation.z = (night ? 0.27 * swing : -0.44 * wave)
        part.rotor.position.y = night ? 21 * wave : 8 * offbeat
        lift = night ? 22 * swing : -18 * accent
        roll = night ? -0.13 * swing : 0.12 * wave
        pose.open *= 0.61
        break
      case 26:
        left.rotation.z = 0.27 * wave * e
        right.rotation.z = -0.27 * (night ? swing : wave) * e
        lift = (night ? -26 : 35) * e
        turn = 0.38 * slow * e
        pose.width = 0.46
        break
      case 27:
        if (neon) {
          neon.color.setHex(colours[choir(t)]).multiplyScalar(3.6)
          lift = 9 * slow
        } else {
          roll = 0.12 * sin(tau * (t % duration) / 1.6)
          nod = 0.13 * e
        }
        pose.open = 0
        break
      case 28: {
        const snip = (night ? 0.76 : 0.58) * (1 - cos(tau * b * (night ? 1 : 0.5))) / 2
        left.rotation.z = snip
        right.rotation.z = -snip
        roll = (night ? -0.12 : 0.08) * swing
        pose.open *= 0.4
        break
      }
      case 29:
        part.propeller.rotation.y = (night ? -pi : tau) * b
        roll = (night ? 0.14 * slow : 0.08 * swing)
        lift = night ? -19 * e : 26 * e
        if (!night) {
          const note = choir(t)
          pose.open = note === 7 || note === 4 || note === 2 ? 0.66 : 0
          pose.width = 1.23
        }
        break
      case 30:
        part.display.position.x = (night ? 11 * swing : 17 * Math.round(swing))
        part.display.scale.y = 0.15 + e * 0.95
        turn = night ? -0.28 * e : 0.14 * wave
        lift = 13 * offbeat
        pose.open = 0
        break
      case 31:
        if (night) {
          roll = 0.095 * swing
          turn = 0.25 * slow
          pose.open *= 0.47
        } else {
          // The spin clicks span 448 ms in both takes. The second
          // recording starts that sequence 36 ms later than the first.
          const second = t >= duration
          const spinAt = second ? duration + 4.262 : 4.226
          const flip = ease((t - spinAt) / 0.448)
          const pulse = e * (1 - sin(pi * flip))
          roll = -pi * ((second ? 1 : 0) + flip)
          lift = 18 * pulse * wave
          nod = 0.09 * pulse * cos(pi * b)
          pose.open = e > 0.29 && flip === 0 ? e : 0
        }
        break
      case 32: {
        // Stop, slow, go, slow. The broken signal changes out of order.
        const light = night ? floor(b * 1.5) % 3 : abs(2 - floor(b / 2) % 4)
        part.stop.scale.z = light === 2 ? 1.23 : 0.27
        part.slow.scale.z = light === 1 ? 1.23 : 0.27
        part.go.scale.z = light === 0 ? 1.23 : 0.27
        for (let i = 0; i < bulbs.length; i++)
          bulbs[i].emissive.copy(bulbs[i].color).multiplyScalar(i === light ? 1.2 : 0)
        roll = (light - 1) * (night ? -0.18 : 0.12)
        lift = 12 * hit
        break
      }
      case 33: { // Three short answers, then the sideways mouth.
        part.lens.scale.setScalar(0.76 + 0.41 * e)
        if (night) {
          shift = -15 * wave
          turn = 0.26 * slow
          roll = 0.17 * swing
        } else {
          const local = t % phrase
          const since = (local - 0.5) % 1.15
          pose.sideways = local >= 3.95 && local < 4.6
          pose.open = local >= 0.5 && local < 3.95 && since < 0.1 ? 0.77 : 0
          lift = -25 * pose.open
          shift = pose.sideways ? (local < 4.05 ? -32 : -17) : 0
          turn = pose.sideways ? -0.24 : 0
        }
        break
      }
      case 34: {
        const flap = night ? 0.18 * swing - 0.16 : 0.39 * wave
        left.rotation.z = -flap
        right.rotation.z = flap
        lift = (night ? 11 : 26) * sin(pi * (b - 0.45))
        turn = 0.17 * slow
        pose.open = 0
        break
      }
      case 35:
        part.scan.position.y = 61 - 78 * (night ? e : abs(swing))
        part.aerial.rotation.z = (night ? 0.17 : 0.33) * sin(pi * (b - 0.2)) * e
        turn = 0.3 * Math.round(swing) * e
        nod = 0.13 * accent
        pose.open *= 0.31
        break
      case 36: { // Am Cold shivers in bursts, with rests in the recording.
        const shake = (night ? 1.35 : 1) * sin(tau * b * 1.5) * e
        left.rotation.z = -0.12 * shake
        right.rotation.z = 0.12 * shake
        shift = 10 * shake
        roll = 0.068 * shake
        pose.squint = e > 0.33
        pose.open *= 0.42
        break
      }
      case 37:
        part.paddles.rotation.z = (night ? -1 : 1) * pi / 2 * (floor(b / 2) + ease(b % 2))
        nod = -0.16 * accent
        roll = 0.11 * swing
        pose.width = 0.61
        break
      case 38:
        part.hat.rotation.z = 0.31 - (night ? 0.26 : 0.18) * swing
        part.hat.position.y = 25 * accent
        roll = (night ? 0.23 : -0.12) * slow
        turn = 0.31 * swing
        pose.open *= 0.36
        break
      case 39:
        // Slide on the poles. In Phase 2 the torn board swings from one end.
        if (night) part.sign.rotation.z = 0.9 + 0.19 * slow
        else part.sign.position.y = 26 + 26 * swing
        shift = night ? 11 * swing : 0
        nod = 0.06 * wave
        break
      case 40: {
        const direction = sin(pi * b / 2)
        turn = (night ? -0.5 : 0.4) * direction
        shift = 21 * direction
        nod = (night ? 0.26 : 0.14) * (1 - abs(direction))
        lift = -23 * (1 - abs(direction))
        break
      }
      case 41:
        left.rotation.z = (night ? -0.32 : 0.23) * wave
        right.rotation.z = (night ? -0.32 : -0.23) * wave
        roll = 0.18 * slow
        lift = 19 * (night ? hit : swing)
        pose.squint = accent > 0.56
        pose.width = 1.22
        break
      case 42: { // Ballsy's ball compresses, rebounds, then settles.
        const age = kickAge(t, night)
        const spring = sin(tau * (age - 0.055) / 0.38) * clamp(1 - age / 0.38)
        lift = (night ? 33 : 63) * spring
        roll = (night ? -0.21 : 0.14) * swing
        part.tongue.scale.y = 0.8 - 0.39 * spring
        part.tongue.rotation.z = night ? -0.32 * swing : 0.28 * wave
        if (!night && kickAge(t + 0.1, false) < 0.1) pose.lid = 1.54
        pose.open = 0
        break
      }
      case 43: {
        const age = kickAge(t, night)
        const twitch = clamp(1 - age / 0.23)
        left.rotation.z = 0.38 * twitch
        right.rotation.z = -0.32 * clamp(1 - abs(age - 0.14) / 0.14)
        // Tuna's two open-mouth frames precede the left/right tilts.
        roll = night ? (age < 0.2 || age >= 0.4 ? 0 : age < 0.3 ? 0.24 : -0.21) : 0.11 * swing
        lift = night ? 19 * twitch : 14 * accent
        pose.lid -= 0.32 * twitch
        pose.width = 0.73
        pose.open = night && age < 0.2 ? 0.8 : 0
        break
      }
      case 44:
        part.peak.rotation.x = (night ? 0.28 : -0.21) * accent
        turn = (night ? -0.29 : 0.21) * swing * e
        roll = 0.13 * slow
        nod = 0.15 * accent
        pose.open = 0
        break
      case 45:
        part.screen.scale.y = night ? 1 - 0.68 * offbeat : 0.87 + 0.19 * wave
        shift = night ? 11 * Math.round(wave * e) : 0
        lift = (night ? 11 : -21) * accent
        roll = (night ? 0.09 : -0.12) * swing
        break
      default:
        throw Error('Unknown Deluxe performer ' + n)
    }
    face.position.x = shift
    face.position.y += lift
    face.rotation.x += nod
    face.rotation.y = turn
    face.rotation.z += roll
    if (t > 0.35 && (t + n * 0.71) % 4.35 < 0.11) pose.lid = 1.54
    return pose
  }
}
