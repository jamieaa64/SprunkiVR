import * as T from 'three'
import { group, bake, ball, disk, box, vec } from './common'
import { createPerformer, type Star, type ActionAudio } from '../characters/actions'
import { movieNights } from '../characters/actions/movie-night'
import { clips, golf, golfBall } from '../characters/actions/clips.mjs'
import { danceParty } from './simon-party'
import { musician } from '../characters'

const ink = '#2a2051'
function sign(parent: T.Group, speech = false) {
  const canvas = document.createElement('canvas')
  canvas.width = speech ? 896 : 512
  canvas.height = 208
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const width = speech ? 2.52 : 1.22
  const plate = new T.Mesh(
    new T.PlaneGeometry(width, (width * canvas.height) / canvas.width),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  parent.add(plate)
  plate.rotation.x = -0.16
  let last = ''
  function paint(text: string, fill: string) {
    if (last === text + fill) return
    last = text + fill
    const w = canvas.width,
      h = speech ? 155 : 178
    ctx.clearRect(0, 0, w, 208)
    for (const step of [0, 1]) {
      const i = step * 12
      ctx.fillStyle = step ? fill : ink
      ctx.beginPath()
      ctx.roundRect(6 + i, 6 + i, w - 12 - 2 * i, h - 2 * i + (step ? 0 : 9), h / 2)
      ctx.fill()
      if (speech) {
        ctx.beginPath()
        ctx.moveTo(w / 2 - 63 + i * 2, h - 11 - i * 2)
        ctx.lineTo(w / 2 - 12, h + 50 - i * 2)
        ctx.lineTo(w / 2 + 60 - i * 2, h - 11 - i * 2)
        ctx.fill()
      }
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = ink
    ctx.font = '700 ' + (speech ? 91 : 112) + 'px Fredoka,sans-serif'
    ctx.fillText(text, w / 2, h / 2 + 9, w - 82)
    map.needsUpdate = true
  }
  return { plate, paint }
}

function meadow(parent: T.Group) {
  const g = group(parent),
    rear = group(parent)
  // The party lawn wraps around the player. The banners stay well behind
  // the podiums, including when viewed obliquely in stereo.
  disk(g, '#7fd376', 0, -1.35, 0, 25, 0.95)
  for (let j = 0; j < 25; j++) {
    const a = j * 2.4
    const x = Math.sin(a),
      z = Math.cos(a)
    const hills = z > 0 ? rear : g
    ball(hills, j % 2 ? '#55c7ac' : '#4cb2be', x * 18, -1.6, z * 18, 5, 4 + (j % 5) * 0.75, 5)
    ball(hills, j % 2 ? '#92de75' : '#5dc875', x * 12, -1.7, z * 12, 4.6, 3 + Math.sin(j * 4.46), 3.5)
    if (j % 3 === 0)
      for (const k of [-1, 0, 1])
        ball(hills, '#fffef5', x * 15 + k * 1.18, 4.1 + (j % 5) * 0.62, z * 15, 1.57, k ? 0.72 : 1.26, 1)
  }
  const colours = ['#fd6290', '#ffe559', '#30d8cb', '#9265e9']
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const x = s * (3.18 + i * 0.47),
        y = 0.54 + Math.sin(i * 8) * 0.51
      ball(g, i % 2 ? '#26ad7f' : '#69d668', x, -0.56, -2.9, 0.9, y + 0.54, 1)
      for (let p = 0; p < 5; p++)
        ball(
          g,
          i % 2 ? '#fff9eb' : '#ff89b7',
          x + 0.13 * Math.sin(p * 1.257),
          y + 0.13 * Math.cos(p * 1.257),
          -1.96,
          0.102,
          0.102,
          0.069,
        )
      ball(g, '#ffd335', x, y, -1.9, 0.086)
    }
    for (let i = 0; i < 19; i++) {
      const x = s * (0.32 + i * 0.638)
      const u = ((i % 10) - 4.5) / 5
      const y = 3.52 + 1.24 * u * u
      box(g, '#494076', x, y, -3.7, 0.86, 0.036, 0.032).rotation.z = s * u * 0.66
      const flag = new T.Shape()
      flag.moveTo(-0.263, 0)
      flag.lineTo(0.263, 0)
      flag.lineTo(0, -0.45)
      flag.closePath()
      const mesh = new T.Mesh(
        new T.ShapeGeometry(flag),
        new T.MeshBasicMaterial({ color: colours[(i + (s > 0 ? 1 : 0)) % 4] }),
      )
      mesh.position.set(x, y, -3.68)
      mesh.rotation.z = s * u * 0.66
      g.add(mesh)
    }
  }
  disk(g, '#51387c', 0, -0.74, 0, 4.4, 0.45, 2.38)
  disk(g, '#ffd052', 0, -0.51, 0, 4.42, 0.12, 2.39)
  disk(g, '#8860d4', 0, -0.415, 0, 4.39, 0.095, 2.35)
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20
    ball(g, i % 2 ? '#fff2a3' : '#ff80a1', 4.4 * Math.sin(a), -0.685, 2.38 * Math.cos(a), 0.055)
  }
  bake(g)
  return bake(rear)
}

export function showStage(audio: ActionAudio) {
  const world = new T.Group()
  const rear = meadow(world)
  const speech = sign(world, true)
  function stand(id: Star | 'simon') {
    const holder = group(world)
    const stage = group(holder)
    const colour = musician(id).color
    const edge = id === 'oren' ? '#ffb654' : id === 'pinki' ? '#ffa6e9' : '#ffec5d'
    disk(stage, ink, 0, -0.24, 0, 0.991, 0.46)
    disk(stage, colour, 0, -0.205, 0, 1, 0.265)
    disk(stage, edge, 0, -0.072, 0, 1.018, 0.079)
    disk(stage, '#fff6e3', 0, -0.02, 0, 0.95, 0.041)
    for (let i = 0; i < 22; i++) {
      const a = (i * Math.PI) / 11
      ball(stage, '#fffde4', Math.sin(a), -0.223, Math.cos(a), 0.039)
    }
    bake(stage)
    const label = sign(holder)
    label.plate.position.set(0, -0.139, 1.056)
    const performer = createPerformer(holder, id, audio)
    return { holder, label, performer, edge, name: musician(id).name }
  }
  const simon = stand('simon')
  const cast: Partial<Record<Star, ReturnType<typeof stand>>> = {}
  const danceTimes = { oren: 0, pinki: 0 }
  let party: ReturnType<typeof danceParty> | undefined
  let pair = false
  let golfTime = 0
  let wideSet = 0
  let golfer: ReturnType<typeof stand>
  function arrange(star: Star, both: boolean) {
    pair = both
    danceTimes.oren = danceTimes.pinki = 0
    party?.(0)
    golfTime = 0
    wideSet = 0
    for (const id of ['oren', 'simon', 'pinki'] as const) {
      const lead = id === 'simon'
      if (!lead && !both && id !== star) {
        const other = cast[id]
        if (other) other.holder.visible = false
        continue
      }
      const actor = lead ? simon : (cast[id] ??= stand(id))
      if (id === star) golfer = actor
      actor.holder.visible = true
      const x = both ? (lead ? 0 : id === 'oren' ? -2.03 : 2.03) : lead ? -1.17 : 1.17
      actor.holder.position.set(x, lead ? 0.09 : 0, lead ? -0.27 : 0)
      actor.performer.anchor.scale.setScalar(lead ? 2.08 : 2.3)
      actor.label.paint(actor.name, actor.edge)
    }
  }
  function say(text: string, clock: number, busy: boolean, direction: number) {
    const elapsed = Math.max(danceTimes.oren, danceTimes.pinki)
    if (elapsed > 0) party ??= danceParty(world)
    party?.(elapsed)
    const { smoothstep } = T.MathUtils
    const show = smoothstep(elapsed, 1.55, 2.6) - smoothstep(elapsed, 7.43, 8)
    speech.plate.position.set(simon.holder.position.x * (1 - show), 2.41 + 0.51 * show, 0.054)
    speech.paint(text, '#fffdf4')
    const join = Math.max(0, (elapsed - 1.4) / 6.6)
    simon.performer.pose(clock, join ? 'dance' : '', join, busy, direction * 0.32)
    simon.performer.anchor.rotation.z = 0.034 * Math.sin(clock * (busy ? 8 : 2))
  }
  function act(id: Star, clock: number, cmd: string, elapsed: number) {
    const actor = cast[id]!
    danceTimes[id] = cmd === 'Macarena' ? elapsed : 0
    // Only Pinki plays at the far right in a duet.
    if (pair ? id === 'pinki' : actor === golfer) {
      golfTime = cmd === 'play golf' ? elapsed : 0
      const { smoothstep } = T.MathUtils
      if (cmd === 'unicorn' || Object.hasOwn(movieNights, cmd)) {
        const p = elapsed / clips.get(cmd)!.duration
        wideSet = smoothstep(p, 0, 0.14) - smoothstep(p, 0.81, 1)
      } else {
        wideSet = smoothstep(golfTime, 0, 0.45) - smoothstep(golfTime, 7.48, 8)
      }
    }
    actor.performer.sample(cmd, elapsed, clock, (pair && id === 'oren' ? 1 : -1) * 0.106)
    actor.label.paint(
      cmd === 'die' ? actor.name : cmd ? cmd[0].toUpperCase() + cmd.slice(1) + '!' : actor.name,
      cmd ? '#fffdf4' : actor.edge,
    )
  }
  function camera(aspect: number, xr: boolean, dev: boolean, splitKeys: boolean) {
    // A tall desktop view backs out further than the ring of hills.
    rear.visible = xr
    const split = dev && !xr && aspect > 1.12
    const normalWidth = pair ? 7.18 + (xr ? 0 : 0.94 * wideSet) : 5.45
    const dance = Math.max(danceTimes.oren, danceTimes.pinki)
    const { smoothstep } = T.MathUtils
    const crowd = xr ? 0 : smoothstep(dance, 0, 1.75) - smoothstep(dance, 7.3, 8)
    const w = T.MathUtils.lerp(normalWidth, 9.2, crowd)
    // The thumb pads overlay the stage. A phone's changing visual viewport
    // must not zoom the camera while a player is spelling.
    const viewport = !xr && !dev && !splitKeys ? window.visualViewport : null
    const visible = viewport ? Math.min(1, viewport.height / innerHeight) : 1
    const offset = viewport ? (viewport.offsetTop + viewport.height / 2) / innerHeight - 0.5 : 0
    // Leave room for the halo and the balloon below the top controls, and
    // for the spelling box below the feet.
    const framing = innerHeight * visible < 510 ? 6.95 : 6.35
    const height = Math.max(
      xr ? 5.15 : dev && !split ? 8.9 : framing / visible,
      w / (aspect * (split ? 0.635 : 0.94)),
    )
    // In portrait the spelling line sits above the pads. Keep the name
    // plates clear of the line even on short screens.
    let lift = 0
    if (splitKeys) {
      lift = aspect <= 1.25 ? 0.113 : aspect < 1.65 ? 0.057 : 0.018
      if (aspect <= 1 && innerHeight < 560) lift = 0.19
    }
    const look = vec(
      split ? height * aspect * 0.164 : 0,
      dev && !split && !xr
        ? 1.11 - (aspect < 0.58 ? 0.15 : 0.204) * height
        : xr
          ? 1.17
          : 1.09 + (offset - lift) * height,
      0,
    )
    // Leave a margin beside the flag or screen on portrait phones.
    if (!xr && !pair) look.x += wideSet * Math.max(0, 3.22 - height * aspect * 0.5)
    // Keep both players on screen in duets and never pull the headset along.
    if (golfTime > 0 && !xr && !dev && !pair) {
      const { smoothstep, lerp } = T.MathUtils
      const zoom =
        smoothstep(golfTime, golf.hit - 0.48, golf.hit + 0.9) -
        smoothstep(golfTime, golf.drop + 0.1, golf.jump)
      const shot = golfBall(golfTime)
      const close = Math.max(2.34 / visible, 2.6 / aspect)
      const target = vec(shot.x, shot.y, shot.z)
        .multiplyScalar(golfer.performer.anchor.scale.x)
        .add(golfer.holder.position)
      target.y = Math.max(0.64, target.y) + (offset - lift) * close
      look.lerp(target, zoom)
      const pitch = 0.189 + zoom * (0.1 + 0.42 * smoothstep(golfTime, 3.25, golf.bounce))
      const distance = lerp(height, close, zoom) / (2 * Math.tan(Math.PI / 10))
      const eye = look.clone().add(vec(0, distance * Math.sin(pitch), distance * Math.cos(pitch)))
      return { eye, look, fov: 36 }
    }
    const distance = height / (2 * Math.tan(Math.PI / 10))
    return { eye: look.clone().add(vec(0, distance * 0.188, distance * 0.982)), look, fov: 36 }
  }
  return { world, arrange, say, act, camera, stop: (id: Star) => cast[id]?.performer.stop() }
}
