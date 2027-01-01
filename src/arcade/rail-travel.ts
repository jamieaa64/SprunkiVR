import type { Link } from '../social/link'

// Only the host can execute a shared move. An answer is valid only for the
// current offer, from the player who was asked, while still on the same trip.
export function travelRequests(room: Link, guest: boolean, other: string,
  describe: (key: string) => string, available: () => boolean,
  context: () => string, move: (key: string) => void, flash: (text: string) => void,
  separate?: (key: string, guestMoves: boolean) => void, canSplit: (key: string) => boolean = () => false,
  join?: (key: string) => void) {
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
  function finish(agree: boolean, stay = false) {
    if (!offer) return
    const { id, key, asking } = offer
    const split = stay && current() && available() && separate && canSplit(key)
    const go = agree && current() && available()
    offer = undefined
    if (split) {
      send(id, key, asking ? 'guestOnly' : 'hostOnly')
      return separate?.(key, asking)
    }
    send(id, key, go ? 'done' : 'cancel')
    if (go) move(key)
    else flash('Staying here')
  }
  function answer(yes: boolean) {
    if (!offer || yes && !offer.asking) return
    const stay = !yes && offer.asking && current() && available() && canSplit(offer.key)
    if (!guest) return finish(yes, stay)
    const go = yes && current() && available()
    send(offer.id, offer.key, go ? 'yes' : stay ? 'stay' : 'no')
    if (go || stay) offer.asking = false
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
        if (verb === 'done') join?.(key)
        if ((verb === 'hostOnly' || verb === 'guestOnly') && canSplit(key)) separate?.(key, verb === 'guestOnly')
        if (verb === 'cancel') flash('Staying here')
      } else if (verb === 'no' || !offer.asking) finish(verb === 'yes', verb === 'stay')
    },
    tick() {
      if (offer && !current()) answer(false)
    },
  }
}
