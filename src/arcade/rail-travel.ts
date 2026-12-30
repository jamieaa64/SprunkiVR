import type { Link } from '../social/link'

// Only the host can execute a shared move. An answer is valid only for the
// current offer, from the player who was asked, while still on the same trip.
export function travelRequests(room: Link, guest: boolean, other: string,
  describe: (key: string) => string, available: () => boolean,
  context: () => string, move: (key: string) => void, flash: (text: string) => void) {
  let serial = 0
  let offer: { id: number; key: string; asking: boolean; place: string; origin: string; expires: number } | undefined
  function send(id: number, key: string, answer: string) {
    room.send({ type: 'rail', kind: 'travel', data: [id, key, answer] })
  }
  function begin(id: number, key: string, asking: boolean) {
    offer = { id, key, asking, place: describe(key), origin: context(), expires: performance.now() + 20000 }
  }
  function current() {
    return offer && performance.now() < offer.expires && offer.origin === context()
  }
  function finish(agree: boolean) {
    if (!offer) return
    const { id, key } = offer
    const go = agree && current() && available()
    offer = undefined
    send(id, key, go ? 'done' : 'cancel')
    if (go) move(key)
    else flash('Staying here')
  }
  function answer(yes: boolean) {
    if (!offer || yes && !offer.asking) return
    if (!guest) return finish(yes)
    const go = yes && current() && available()
    send(offer.id, offer.key, go ? 'yes' : 'no')
    if (go) offer.asking = false
    else offer = undefined
  }
  return {
    get active() { return !!offer },
    get asking() { return offer?.asking },
    get prompt() {
      if (!offer) return ''
      return offer.asking ? other + ' wants to go to ' + offer.place + '. Go together?'
        : 'Waiting for ' + other + ' · ' + offer.place
    },
    propose(key: string, fromGuest = false) {
      if (guest || offer || !available()) return
      const id = ++serial
      begin(id, key, fromGuest)
      send(id, key, fromGuest ? 'wait' : 'ask')
    },
    answer,
    receive(data: unknown) {
      const [id, key, verb] = data as [number, string, string]
      if (guest && (verb === 'ask' || verb === 'wait')) {
        if (offer || !available()) return send(id, key, 'no')
        begin(id, key, verb === 'ask')
        return
      }
      if (!offer || offer.id !== id || offer.key !== key) return
      if (guest) {
        offer = undefined
        if (verb === 'cancel') flash('Staying here')
      } else if (verb === 'no' || !offer.asking) finish(verb === 'yes')
    },
    tick() {
      if (offer && !current()) answer(false)
    },
  }
}
