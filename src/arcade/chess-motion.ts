import * as T from 'three'
import type { Move } from 'chess.js'
import { ball, clamp, group, vec, type Parts } from './common'
import { chessSet, place } from './chess-set'
import { animation } from './chess-rules.mjs'

type Actor = ReturnType<ReturnType<typeof chessSet>['take']>
const ease = (t: number) => T.MathUtils.smoothstep(t, 0, 1)
const arc = (t: number) => Math.sin(Math.PI * clamp(t, 0, 1))

export function effects(world: T.Group, sound: Parts['sound']) {
  const burst = group(world)
  burst.visible = false
  const sparks = Array.from({ length: 14 }, (_, i) =>
    ball(burst, ['#ffbb15', '#fff49c', '#ff527b'][i % 3], 0, 0, 0, 0.068))
  sparks.forEach((s, i) => {
    s.position.set(Math.cos(i * 2.4), Math.sin(i * 4.1) + 0.35, Math.sin(i * 2.4))
  })
  const wave = new T.Mesh(new T.TorusGeometry(0.58, 0.034, 6, 28),
    new T.MeshBasicMaterial({ color: '#fff295' }))
  wave.rotation.x = -Math.PI / 2
  burst.add(wave)

  function start(move: Move, pieces: Map<string, Actor>, yaw: number) {
    const attacker = pieces.get(move.from)!
    const { victim, rook } = animation(move)
    const rival = victim ? pieces.get(victim) : undefined
    const tower = rook ? pieces.get(rook[0]) : undefined
    const from = place(move.from), to = place(move.to)
    const target = victim ? place(victim) : to
    const direction = target.clone().sub(from).normalize()
    // Float above crowded ranks and face across the camera, even on a file capture.
    const across = vec(Math.cos(yaw), 0, -Math.sin(yaw))
    const side = direction.dot(across) < 0 ? -1 : 1
    across.multiplyScalar(side)
    const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
    const stop = to.clone()
    const defence = target.clone()
    if (rival) {
      stop.copy(target)
      stop.addScaledVector(across, -0.61)
      defence.addScaledVector(across, 0.61)
      stop.y = defence.y = 0.83
    }
    const travel = 0.46 + from.distanceTo(to) * 0.083
    const jump = move.piece === 'n'
    const duration = travel + (rival ? 1.55 : 0)
    const focus = target.clone()
    focus.y = 1.28
    let elapsed = 0, cue = 0
    const tone = { k: 196, q: 659, r: 247, n: 330, p: 440, b: 523 }[move.piece]
    sound(tone, tone * 1.5, 0.13)
    return {
      focus, yaw, actors: new Set([attacker, rival, tower]),
      get zoom() {
        if (!rival) return 0
        return ease(elapsed / travel) * ease((duration - elapsed) / 0.45)
      },
      step(dt: number, time: number) {
        elapsed += dt
        const u = clamp(elapsed / travel, 0, 1)
        const model = attacker.root
        model.position.lerpVectors(from, stop, ease(u))
        model.position.y += jump ? arc(u) * 1.42 : arc(u * 3 % 1) * 0.18 + arc(u) * 0.16
        model.rotation.z = -direction.x * arc(u) * 0.27
        attacker.pose(time, arc(u))
        if (tower && rook) {
          tower.root.position.lerpVectors(place(rook[0]), place(rook[1]), ease(u))
          tower.root.position.y = 1.22 * arc(u)
          tower.pose(time, arc(u))
        }
        if (rival) {
          // Trade a feint, a dodge and a counter before the victor lands.
          const t = elapsed - travel
          const jab = arc(t / 0.41)
          const windup = arc((t - 0.24) / 0.41)
          const hit = arc((t - 0.49) / 0.38)
          const fly = clamp((t - 0.67) / 0.68, 0, 1)
          const land = clamp((t - 0.85) / 0.68, 0, 1)
          const face = ease(u) * (1 - ease(land))
          const foe = rival.root
          foe.position.lerpVectors(target, defence, ease(u))
          foe.rotation.y = turn(yaw - side * 1.02 - rival.facing) * face
          model.rotation.y = turn(yaw + side * 1.02 - attacker.facing) * face
          if (t > 0) {
            model.position.addScaledVector(across, -0.22 * jab - 0.19 * windup + 0.41 * hit)
            model.position.lerp(to, ease(land))
            model.position.y += 0.16 * jab + (jump ? 0.55 : 0.13) * hit + 0.24 * arc(land)
            model.rotation.z = side * (0.34 * windup - 0.45 * hit)
            if (move.piece === 'q' || move.piece === 'b') model.rotation.y += 2 * Math.PI * ease((t - 0.17) / 0.48)
            attacker.pose(time, jab + hit)
            foe.position.addScaledVector(across, -0.41 * jab + fly * 1.12)
            foe.position.y += 0.15 * jab + 0.93 * arc(fly)
            foe.rotation.x = -fly * 3.8
            foe.rotation.z = side * (jab * 0.38 + fly * 5)
            foe.scale.setScalar(1 - ease(fly))
            rival.pose(time, jab + arc(fly), fly > 0)
            if (cue === 0) {
              sound(380, 174, 0.2)
              cue++
            }
            if (t >= 0.67 && cue === 1) {
              sound(185, 69, 0.18)
              sound(tone, tone * 2, 0.28)
              cue++
            }
            burst.visible = fly > 0 && fly < 1
            burst.position.copy(focus)
            burst.scale.setScalar(arc(fly))
            wave.scale.setScalar(0.45 + fly)
          }
        }
        if (elapsed < duration) return false
        sound(move.promotion ? 880 : 330, move.promotion ? 1320 : 247, 0.12)
        burst.visible = false
        return true
      },
    }
  }
  return { start }
}

export function hints(world: T.Group) {
  const ring = (color: string, radius: number, width: number) => {
    const mesh = new T.Mesh(new T.RingGeometry(radius - width, radius, 48),
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }))
    world.add(mesh)
    mesh.rotation.x = -Math.PI / 2
    mesh.visible = false
    return mesh
  }
  const legal = Array.from({ length: 27 }, () => ring('#00adff', 0.255, 0.105))
  const source = ring('#00eeff', 0.488, 0.09)
  const cursor = ring('#ffce32', 0.49, 0.06)
  const previous = [ring('#ffb81c', 0.49, 0.06), ring('#ffb81c', 0.49, 0.06)]
  const check = ring('#ff204d', 0.5, 0.12)
  const ghost = group(world)
  const hologram = new T.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `
      varying vec3 p;
      varying float rim;
      void main() {
        p = (modelMatrix * vec4(position,1.)).xyz;
        rim = 1. - abs(normalize(normalMatrix * normal).z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 p;
      varying float rim;
      void main() {
        float line = step(.88, fract(p.y * 19.));
        gl_FragColor = vec4(mix(vec3(.01,.35,1.), vec3(.25,1.,1.), max(line, rim)), .23 + .6*rim + .26*line);
      }`,
  })
  function mark(mesh: T.Mesh, square?: string) {
    mesh.visible = !!square
    if (square) mesh.position.copy(place(square)).y = 0.018
  }
  return {
    select(actor: Actor | undefined, moves: Move[], square: string) {
      mark(source, square)
      ghost.clear()
      if (actor) {
        const clone = actor.root.clone()
        clone.position.set(0, 0, 0)
        clone.traverse(m => {
          if (m instanceof T.Mesh) {
            m.material = hologram
            m.renderOrder = 10
          }
        })
        ghost.add(clone)
      }
      legal.forEach((mesh, i) => {
        const move = moves[i]
        mark(mesh, move?.to)
        mesh.scale.setScalar(move?.captured ? 1.92 : 1)
      })
    },
    aim(square: string, keyboard: boolean, time: number, valid: boolean) {
      mark(cursor, keyboard ? square : '')
      ghost.visible = valid
      if (valid) {
        ghost.position.copy(place(square))
        ghost.position.y = 0.11 + 0.045 * Math.sin(time * 5)
      }
    },
    position(last?: Move, danger?: string) {
      mark(previous[0], last?.from)
      mark(previous[1], last?.to)
      mark(check, danger)
    },
    close() { hologram.dispose() },
  }
}
