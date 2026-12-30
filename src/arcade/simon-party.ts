import type { Group } from 'three'
import { createFigure, musician } from '../characters'
import { danceHand, danceTurn, partyBeat } from '../characters/actions/macarena'
import { mitten } from '../characters/actions/gestures'
import { arc, ease, gold, PI, sin, cos, travel } from '../characters/actions/story'
import { bake, ball, box, disk, group } from './common'

// One troupe per stage, even when both players dance. Build each pair
// half a beat apart. Both enter together and stay available for scrubbing.
const pairs = [
  ['sky', 'durple'],
  ['raddy', 'wenda'],
  ['garnold', 'vineria'],
  ['jevin', 'tunner'],
  ['gray', 'owakcx'],
  ['brud', 'clukr'],
]
function dancer(parent: Group, id: string, side: number, i: number) {
  const base = group(parent)
  const body = group(base)
  const figure = createFigure(id)
  body.add(figure)
  const hue = musician(id).color
  const hands = [-1, 1].map((s) => ({ s, hand: mitten(body, hue, s) }))
  const riser = group(base)
  disk(riser, '#ac1760', 0, -0.088, 0, 0.382, 0.161)
  disk(riser, gold, 0, -0.018, 0, 0.387, 0.039)
  disk(riser, '#682ca6', 0, 0.003, 0, 0.35, 0.017)
  bake(riser)
  const [x, y, z, scale] = [
    [3.73, 0, -0.31, 1.96],
    [0.62, 0.67, -1.64, 1.57],
    [2.28, 0.98, -1.88, 1.71],
    [4.02, 1.51, -2.15, 1.74],
    [1.55, 2.14, -2.83, 1.34],
    [3.05, 2.41, -3.05, 1.33],
  ][i]
  return (beat: number, exit: number) => {
    const entry = ease(beat, 1 + 2 * i, 2.4 + 2 * i)
    base.visible = entry > 0 && exit < 1
    if (!base.visible) return
    base.position.set(side * (x + 0.48 * (1 - entry)), y + 0.32 * arc(entry), z)
    base.scale.setScalar(scale * entry * (1 - exit))
    body.position.set(
      0.053 * sin(beat * PI),
      0.017 + 0.06 * Math.abs(sin(beat * PI)) + 0.22 * arc(travel(beat, 15, 16)),
      0,
    )
    body.rotation.set(0, danceTurn(beat) - side * 0.165, 0.145 * sin(beat * PI))
    for (const { hand, s } of hands) {
      hand.rotation.x = danceHand(hand.position, s, beat)
      hand.position.y -= 0.041
    }
  }
}

export function danceParty(world: Group) {
  const troupe = group(world)
  const stage = group(troupe, 0, 0, -3.36)
  // Jewel-coloured fan, flower garlands and gold-edged arches.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 13; j++) {
      const a = j * 0.122
      const petal = group(stage, s * 0.23, 0.17, 0)
      petal.rotation.z = -s * a
      ball(petal, j % 2 ? '#ff427b' : '#13c5bc', 0, 2.11, 0, 0.254, 1.99, 0.068)
      ball(petal, gold, 0, 4.09, 0, 0.078)
    }
    for (let j = 0; j <= 26; j++) {
      const a = (PI * j) / 26
      ball(
        stage,
        j % 2 ? '#ff7140' : gold,
        s * (2.44 + 2.2 * cos(a)),
        0.51 + 3.59 * sin(a),
        0.21,
        0.119,
      )
    }
    box(stage, '#912a7c', s * 4.68, 1.6, 0, 0.18, 3.51, 0.31)
  }
  bake(stage)
  const dancers: ReturnType<typeof dancer>[] = []
  return (t: number) => {
    troupe.visible = t > 0 && t < 8
    if (!troupe.visible) return
    const beat = partyBeat(t)
    const exit = ease(t, 7.48, 8)
    stage.scale.setScalar(ease(beat, 3, 11) * (1 - exit))
    while (dancers.length < pairs.length * 2) {
      const i = Math.floor(dancers.length / 2)
      const side = dancers.length % 2
      if (beat < 2 * i + (side ? 1 : 0.5)) break
      dancers.push(dancer(troupe, pairs[i][side], side ? 1 : -1, i))
    }
    for (const move of dancers) move(beat, exit)
  }
}
