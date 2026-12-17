import * as T from 'three'
import { mitten } from '../characters/actions/gestures'
import { resources } from '../characters/resources'
import { shadow } from '../meadow'
import { bake, disk, group, vec } from './common'

// One visitor at a time keeps the aisle clear. Use the shop's active clock so
// decorating a cake or leaving the room never earns unattended sales.
export function customers(parent: T.Group, stock: T.Group[], sale: () => void) {
  let pack = resources('sprunki')
  const visit = group(parent)
  visit.name = 'Bakery customer'
  const actor = group(visit)
  const body = group(actor)
  body.scale.setScalar(1.55)
  const hands = [mitten(actor, '#22b89c', -1), mitten(actor, '#22b89c', 1)]
  for (const hand of hands) hand.scale.setScalar(1.82)
  const shade = shadow(visit, 0, 0.074, 0, 0.8, 0.65)
  const coin = group(visit)
  coin.name = 'Customer coin'
  disk(coin, '#e78c21', 0, 0, 0, 0.125, 0.043)
  disk(coin, '#ffe454', 0, 0, 0, 0.098, 0.052)
  bake(coin)
  const cake = group(visit)
  cake.name = 'Customer cupcake'
  const pickup = vec()
  const handoff = vec()
  const payAt = 5.5
  let time = 0,
    last = -1,
    choice = 0
  function reset(first = true) {
    time = first ? -7 - Math.random() * 2 : -9.5 - Math.random() * 7
    visit.visible = cake.visible = coin.visible = false
    body.clear()
    cake.clear()
  }
  function arrive() {
    // Skip the gated character and avoid repeating the last visitor.
    const i = Math.floor(Math.random() * (pack.bossIndex - (last < 0 ? 0 : 1)))
    last = last >= 0 && i >= last ? i + 1 : i
    body.add(pack.figure(last))
    choice = Math.floor(Math.random() * stock.length)
    visit.visible = true
  }
  function pay() {
    const item = stock[choice]
    pickup.copy(item.position)
    const copy = item.clone()
    copy.visible = true
    copy.position.set(0, 0, 0)
    cake.add(copy)
    cake.visible = true
    sale()
  }
  const ease = (start: number, end: number) => T.MathUtils.smoothstep(time, start, end)
  function update(dt: number) {
    const prev = time
    time += dt
    if (time < 0 || !stock.length) return
    if (!visit.visible) arrive()
    if (prev < payAt && time >= payAt) pay()
    if (time >= 9.5) return reset(false)

    // Enter just to the right of the camera, browse, step across to the
    // register, then turn to show the cake before heading back to the door.
    const enter = ease(0, 1.6),
      browse = ease(1.3, 3),
      queue = ease(3.8, 5),
      turn = ease(6.15, 6.9),
      depart = ease(6.8, 8.3),
      exit = ease(8.1, 9.5)
    const shelf = Math.min(1.91, stock[choice].position.x)
    const stride = Math.sin(time * 10)
    const walk =
      ease(0, 0.25) -
      ease(2.7, 3) +
      (ease(3.8, 4) - ease(4.8, 5)) +
      (ease(6.8, 7) - ease(9.25, 9.5))
    const jump = Math.sin(Math.PI * ease(6.1, 6.77))
    const p = actor.position
    p.set(
      1.49 * enter + (shelf - 1.49) * browse + (0.64 - shelf) * queue + 0.85 * depart - 1.49 * exit,
      0.065 + 0.09 * Math.abs(stride) * walk + 0.23 * jump,
      3.64 - 2.01 * enter - 1.18 * browse + 0.1 * queue + 1.08 * depart + 2.01 * exit,
    )
    shade.position.set(p.x, 0.074, p.z)
    const look = (stock[choice].position.x - shelf) * (browse - queue)
    const faceTill = Math.PI - 0.86 * (1 - enter) - look + 1.38 * Math.sin(Math.PI * queue)
    actor.rotation.y = faceTill - Math.PI * turn + 0.52 * (turn - depart) - 0.79 * exit
    body.rotation.z = 0.08 * stride * walk
    body.rotation.x = 0.16 * Math.sin(Math.PI * ease(2.9, 3.9))
    const reach = ease(4.8, 5.13) - ease(5.32, 5.77)
    const carry = ease(5.5, 6.15)
    hands.forEach((hand, i) => {
      const side = i ? 1 : -1
      hand.position.set(
        side * (0.31 - 0.1 * carry),
        0.32 + 0.18 * carry + i * reach * 0.53,
        0.15 + side * walk * stride * 0.12 * (1 - carry) + 0.32 * carry + i * reach * 0.3,
      )
    })
    coin.visible = time >= 4.8 && time < payAt
    if (coin.visible) {
      const toss = ease(5.09, payAt)
      coin.position.copy(hands[1].position).applyQuaternion(actor.quaternion).add(p)
      coin.position.y += 0.12
      coin.position.lerp(handoff.set(0.64, 0.94, -0.56), toss)
      coin.position.y += 0.46 * Math.sin(toss * Math.PI)
      coin.rotation.x = Math.PI * (0.5 + 2 * toss)
    }
    if (cake.visible) {
      handoff.set(0, 0.37, 0.48).applyQuaternion(actor.quaternion).add(p)
      cake.position.lerpVectors(pickup, handoff, carry)
      cake.position.y += 0.47 * Math.sin(Math.PI * carry)
      cake.rotation.y = actor.rotation.y
    }
  }
  reset()
  return {
    reset,
    update,
    setCast(next?: typeof pack) {
      if (next) pack = next
    },
  }
}
