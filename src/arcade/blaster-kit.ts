import { fullRoster, gear, isFriend, lineup, offers, powers, price } from './blaster-rules.mjs'
import type { Button, Parts } from './common'

// The host owns the shared run. Co-op always lends both players the full kit,
// so remote input can never make a purchase on someone else's profile.
export function loadout({ book, pack, room, sound }: Parts) {
  const pair = room.live
  const collection = () => book.current.kit
  const progression = () => !pair && collection().progression
  const friends = () =>
    pack.cards.reduce(
      (bits, card, i) =>
        i < pack.bossIndex && isFriend(collection(), card.pack, card.index)
          ? bits | (1 << i)
          : bits,
      0,
    )
  let open = fullRoster,
    confirm = '',
    weapon = 0,
    spent = 0
  const mask = () => (progression() ? fullRoster ^ friends() : open)
  const owned = (i: number) => !progression() || !!(collection().gear & (1 << i))
  function clear() {
    confirm = ''
    if (!owned(weapon)) weapon = 0
  }
  function roster(): Button[] {
    if (pair) return []
    const entries: Button[] = [
      ['open', 'Everything open', !progression()],
      ['progression', 'Progression', progression()],
    ]
    for (let i = 0; i < pack.bossIndex; i++) {
      const active = !!(mask() & (1 << i)),
        key = 'voice' + i
      const detail = progression()
        ? !active
          ? '♥ Friend'
          : confirm === key
            ? 'Pay ' + price(pack.cards[i].index) + '?'
            : price(pack.cards[i].index) + ' gold'
        : active
          ? '✓ In'
          : 'Out'
      entries.push([key, pack.cards[i].name + '\n' + detail, progression() ? !active : active])
    }
    entries.push(
      progression()
        ? ['friends', lineup(friends()).length + ' / 19\nFriends']
        : ['all', open === fullRoster ? 'Clear all' : 'All in'],
    )
    return entries
  }
  function weapons(level: number): Button[] {
    return gear.map((g, i) => [
      g.id,
      g.name +
        '\n' +
        (owned(i)
          ? g.detail
          : level === 1
            ? 'Earn ' + g.cost + ' SP'
            : confirm === g.id
              ? 'Spend ' + g.cost + ' SP?'
              : 'Unlock · ' + g.cost + ' SP'),
      weapon === i,
    ])
  }
  function act(key: string, level: number, ready: boolean) {
    if (ready && !pair) {
      if (key === 'open' || key === 'progression') {
        book.playProgression(key === 'progression')
        clear()
        return true
      }
      if (key === 'all' && !progression()) {
        open = open === fullRoster ? 0 : fullRoster
        return true
      }
      const m = /^voice(\d+)$/.exec(key)
      if (m && Number(m[1]) < 19) {
        const i = Number(m[1])
        if (!progression()) open ^= 1 << i
        else if (!(friends() & (1 << i))) {
          if (confirm !== key || book.current.gold < price(pack.cards[i].index)) {
            confirm = key
            return true
          }
          if (book.befriend(pack.cards[i].pack, pack.cards[i].index)) sound(570, 1350, 0.31)
          clear()
        }
        return true
      }
    }
    const n = gear.findIndex((g) => g.id === key)
    if (n < 0) return false
    if (!owned(n)) {
      if (confirm !== key || level - 1 - spent < gear[n].cost) {
        confirm = key
        return true
      }
      if (!book.unlockGear(n, level - 1 - spent)) return true
      spent += gear[n].cost
    }
    weapon = n
    sound(450, 710 + n * 160, 0.12)
    clear()
    return true
  }
  function heading(level: number) {
    if (confirm.startsWith('voice')) {
      const i = Number(confirm.slice(5)),
        name = pack.cards[i].name
      return book.current.gold < price(pack.cards[i].index)
        ? 'Need ' + (price(pack.cards[i].index) - book.current.gold) + ' more gold for ' + name
        : 'Tap ' + name + ' again to make friends'
    }
    const lock = gear.find((g) => g.id === confirm)
    const points = level - 1 - spent
    if (lock)
      return points < lock.cost
        ? 'Earn ' + (lock.cost - points) + ' more SP by levelling up'
        : 'Tap ' + lock.name + ' again to keep it'
    if (level > 1)
      return 'Level ' + level + ' · Pick a boost' + (progression() ? ' · ' + points + ' SP' : '')
    if (pair) return 'Team kit · Everything open'
    if (!mask())
      return progression() ? 'All friends! Try Everything open' : 'Choose at least one attacker'
    return progression()
      ? book.current.gold + ' gold · Make friends to stop their attacks'
      : 'Pick your attackers · ' + lineup(mask()).length + ' in'
  }
  return {
    roster,
    weapons,
    act,
    heading,
    clear,
    choices(level: number): Button[] {
      return offers(level).map((k) => [
        k,
        k === 'chord' && weapon === 3 ? 'Chord\nWider sweep' : powers[k as keyof typeof powers],
      ])
    },
    get weapon() {
      return weapon
    },
    sync(n: number) {
      weapon = n
    },
    get ready() {
      return !!mask()
    },
    reset() {
      spent = 0
      clear()
    },
    attackers: () => lineup(mask()),
    start() {
      clear()
      return lineup(mask())
    },
  }
}
