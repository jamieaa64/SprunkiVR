import * as T from 'three'
import { bake, ball, box, disk, group, type Parts } from './common'
import { skyline } from './rail-modern'
import { metroX, metroHeight, metroSpeed } from './hop-terrain.mjs'

// Reuse Rail's purple, double-height Metro shell without loading the depot,
// passengers or cab controls. Its front points along local negative Z.
export function flyingMetro(world: T.Group, sound: Parts['sound'], band: Parts['band']) {
  const train = group(world)
  train.name = 'Flying Metro'
  skyline({ shell: train, paint: train, lights: train, glass: train, lead: true, last: true })
  box(train, '#8845da', 0, 1.23, 0, 2.14, 1.76, 1.28)
  for (const s of [-1, 1]) {
    box(train, '#ceadff', 0, 1.49, s * 0.32, 2.16, 0.85, 0.47)
    box(train, '#8845da', 0, 0.58, s * 2.29, 2.05, 0.48, 3.35)
    for (const dz of [-0.43, 0.43]) {
      disk(train, '#291857', 0, 0.12, 2.85 * s + dz, 0.29, 1.95).rotation.z = Math.PI / 2
      disk(train, '#81faff', 0, 0.12, 2.85 * s + dz, 0.16, 1.99).rotation.z = Math.PI / 2
    }
    ball(train, '#fffaae', s * 0.4, 0.74, -4.65, 0.4, 0.12, 0.12)
  }
  for (let i = 0; i < 3; i++)
    ball(train, i === 1 ? '#ffffff' : '#65fff9', 0, 0.62 + 0.59 * i, 4.4,
      0.49, 0.17, 1.64 - i * 0.38)
  bake(train)
  train.rotation.y = Math.PI / 2
  train.scale.setScalar(0.23)
  const warning = group(world, 0, metroHeight, 1.18)
  warning.name = 'Metro warning'
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const x = i * 0.38
    for (const [tint, width, z] of [['#452271', 0.18, 0], ['#ffda41', 0.09, 0.09]] as const)
      box(warning, tint, x, s * 0.14, z, width, 0.43, 0.06).rotation.z = -s * 0.73
  }
  bake(warning)
  train.visible = warning.visible = false
  let previous = Infinity
  let wheels: ReturnType<typeof wheelSound> | undefined
  let stopHorn: (() => void) | undefined
  function quiet() {
    stopHorn?.()
    stopHorn = undefined
    wheels?.stop()
  }
  function update(time: number, x: number, active: boolean) {
    const centre = metroX(time)
    train.visible = active && centre >= -6 && centre < 48
    train.position.set(centre, metroHeight - 0.31, 0.82)
    const until = (centre - x - 1) / metroSpeed
    const lit = active && until > 0.28 && until < 2.1 && x < 37
    warning.position.x = x + Math.min(2.1, until * 7)
    warning.scale.setScalar(0.93 + 0.18 * Math.sin(15 * time))
    if (lit && !warning.visible) {
      stopHorn = band?.horn(392, false)
      sound(622, 932, 0.26)
    }
    if (lit && previous >= 1.25 && until < 1.25) sound(830, 1244, 0.26)
    warning.visible = lit
    previous = active ? until : Infinity
    if (!active || band?.muted) return quiet()
    if (band?.effectsOutput) wheels ??= wheelSound(band.effectsOutput)
    wheels?.move(centre - x)
  }
  return {
    update, quiet,
    close() {
      quiet()
      wheels?.close()
    },
  }
}

// The Metro crosses each runner at a different time. Drive the pan, pitch
// and volume from that player's distance, even if they run back towards it.
function wheelSound(output: GainNode) {
  const ctx = output.context
  const controller = new AbortController()
  const pan = ctx.createStereoPanner()
  pan.connect(output)
  const layers = ['roll', 'joint'].map(name => {
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(pan)
    const path = './rail/' + name + '.wav'
    const url = typeof __AUDIO_FILES__ === 'undefined' ? path : __AUDIO_FILES__[path]
    let buffer: AudioBuffer | undefined
    let source: AudioBufferSourceNode | undefined
    fetch(url, { signal: controller.signal })
      .then(response => response.arrayBuffer())
      .then(data => ctx.decodeAudioData(data))
      .then(clip => { buffer = clip })
      .catch(() => { /* The horn and warning still work without recordings. */ })
    function stop() {
      if (!source) return
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.012)
      source.stop(ctx.currentTime + 0.06)
      source = undefined
    }
    return {
      stop,
      play(proximity: number, side: number) {
        if (!buffer) return
        if (!source) {
          source = ctx.createBufferSource()
          source.buffer = buffer
          source.loop = true
          source.connect(gain)
          source.start()
        }
        const now = ctx.currentTime
        source.playbackRate.setTargetAtTime((name === 'roll' ? 1.24 : 1.5) + 0.23 * side, now, 0.05)
        gain.gain.setTargetAtTime(proximity * (name === 'roll' ? 0.36 : 0.26), now, 0.035)
      },
    }
  })
  function stop() {
    for (const layer of layers) layer.stop()
  }
  return {
    stop,
    move(distance: number) {
      if (Math.abs(distance) >= 10) return stop()
      const side = Math.tanh(distance / 3.5)
      pan.pan.setTargetAtTime(side * 0.82, ctx.currentTime, 0.04)
      const proximity = 1 - T.MathUtils.smoothstep(Math.abs(distance), 0, 10)
      for (const layer of layers) layer.play(proximity, side)
    },
    close() {
      controller.abort()
      pan.disconnect()
    },
  }
}
