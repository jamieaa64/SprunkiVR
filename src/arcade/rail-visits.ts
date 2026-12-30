import { prepare } from './idle-work'
import * as T from 'three'
import type { Button, Parts } from './common'
import { cook, type Counter } from './rail-shops'
import type { localRailway } from './rail-local'
import type { pizza } from './pizza'
import type { bakery } from './bakery'

// Station activities are local. None of them can spend from a profile,
// touch City stock, issue a fare or replace the shared railway session.
export function visits(parent: T.Group, parts: Parts, message: (text: string) => void, collect: (key: Counter, recipe: string | import('./pizza-art').PizzaRecipe) => void) {
  const { band, pack, sound } = parts
  const rooms = { bakery: new T.Group(), pizza: new T.Group(), local: new T.Group() }
  // City counters temporarily hide their shop interior. Rail has no
  // interior to hide because its whole platform gets detached instead.
  const interior = new T.Group()
  let active: T.Group | undefined
  let oven: ReturnType<typeof pizza> | undefined
  let tray: ReturnType<typeof bakery> | undefined
  let local: ReturnType<typeof localRailway>
  let counter: ReturnType<typeof bakery> | ReturnType<typeof pizza> | undefined
  let activity = '', loading = '', ticket = 0, served = 0
  const hello = () => band.say('helloOnly', 1)
  function leave() {
    ticket++
    if (activity === 'local') local?.leave()
    counter?.leave()
    active?.removeFromParent()
    active = undefined
    counter = undefined
    activity = loading = ''
    if (served) message('Ready on the counter · £' + served * 2 + ' shop credit')
    served = 0
  }
  async function open(key: Counter | 'local', style: string) {
    if (loading || activity) return
    const request = ++ticket
    const current = () => request === ticket
    loading = key
    try {
      if (key === 'local') {
        const { localRailway } = await import('./rail-local')
        if (request !== ticket) return
        local ??= localRailway(rooms.local, parts, style)
        if (!local) return message('Build two adjoining rail tiles in Sprunki City first')
        local.enter()
      } else {
        if (key === 'pizza') {
          const { buildPizza } = await import('./pizza')
          const ready = oven ?? await prepare(
            buildPizza(rooms.pizza, sound, hello, recipe => { served++; collect('pizza', recipe) }), current,
          )
          if (!ready || !current()) return
          counter = oven = ready
        } else {
          const { buildBakery } = await import('./bakery')
          const ready = tray ?? await prepare(
            buildBakery(rooms.bakery, sound, hello, () => band.crunch(), recipe => { served++; collect('bakery', recipe) }), current,
          )
          if (!ready || !current()) return
          counter = tray = ready
        }
        counter.start(pack, cook(pack, key), interior)
      }
      active = rooms[key]
      parent.add(active)
      activity = key
    } catch (error) {
      if (request !== ticket) return
      console.error(error)
      leave()
      message('Could not open. Tap to retry.')
    } finally {
      if (request === ticket) loading = ''
    }
  }
  return {
    open, leave, roots: Object.values(rooms),
    get busy() { return !!loading },
    get activity() { return activity },
    get counter() { return counter },
    get title() { return activity === 'local' ? 'Sprunki City' : activity === 'pizza' ? 'Platform Pizza' : 'Star Bakery' },
    get status() { return counter?.status ?? local?.status ?? '' },
    controls(): Button[] { return counter ? [] : local?.controls() ?? [] },
    action(key: string) {
      if (key === 'back' || key === 'exit' || key === 'stand') leave()
      else if (activity === 'local') local?.action(key)
    },
    camera(aspect: number, vr: boolean) { return counter ? counter.camera(aspect, vr) : local!.camera(vr) },
    look(delta: number) { if (activity === 'local') local?.look(delta) },
    update(dt: number) {
      if (counter) {
        if (counter.active) counter.update(dt)
        else leave()
      } else if (activity === 'local') local!.update(dt)
    },
  }
}
