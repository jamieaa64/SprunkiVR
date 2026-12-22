import { relationships } from '../characters/catalog.mjs'

export const stations = ['Sprunki Central', 'Valley Park']
export const span = 600
export const fork = 220
export const merge = 400
export const metres = 1.55
export const branchX = (s, route) =>
  s <= fork || s >= merge ? 0 : route * 10 * Math.sin(Math.PI * (s - fork) / (merge - fork)) ** 2

// A party stays together from the platform, through the door and into the seats.
// Prefer familiar faces, but let any two neighbours strike up a conversation.
export function manifest(cards, random = Math.random) {
  const available = cards.map((_, i) => i)
  const pick = (items) => items[Math.floor(random() * items.length)]
  const take = (i) => available.splice(available.indexOf(i), 1)[0]
  const friends = (a, b) => relationships.some(({ from, to }) =>
    (from === cards[a].id && to === cards[b].id) || (to === cards[a].id && from === cards[b].id))
  const parties = []
  for (let p = 0; p < 3; p++) {
    const party = []
    const missing = new Set(available.map(i => cards[i].pack))
    for (let seat = 0; seat < 4; seat++) {
      // Reserve enough seats for at least one rider from each enabled pack.
      const choices = missing.size === 4 - seat
        ? available.filter(i => missing.has(cards[i].pack))
        : available
      const known = seat % 2 ? choices.filter(i => friends(party[seat - 1], i)) : []
      const rider = take(pick(known.length ? known : choices))
      party.push(rider)
      missing.delete(cards[rider].pack)
    }
    parties.push(party)
  }
  return parties
}

export function conversations(random = Math.random) {
  let delay = 0.3
  const acts = ['wave', 'talk', 'dance', 'cheer']
  const replies = ['wave', 'talk', 'clap', 'cheer']
  return (dt, actors) => {
    for (const a of actors) {
      a.time -= dt
      if (a.time <= 0) a.move = ''
    }
    delay -= dt
    if (delay > 0) return
    delay = 1.1 + random() * 1.6
    const free = actors.filter(a => a.place && !a.move)
    if (free.length < 2) return
    const a = free[Math.floor(random() * free.length)]
    const nearby = free.filter(b => b !== a && b.place === a.place &&
      Math.hypot(b.x - a.x, b.z - a.z) < 2.5)
    if (!nearby.length) return
    const b = nearby[Math.floor(random() * nearby.length)]
    const choice = Math.floor(random() * acts.length)
    a.move = acts[choice]
    b.move = replies[choice]
    a.partner = b
    b.partner = a
    a.time = 1.8
    b.time = 2.4
  }
}

// Distances are measured from the current platform. Rebase at each arrival
// so the scene can run indefinitely without accumulating large coordinates.
export function service() {
  let leg = 0, distance = 0, speed = 0, power = 0, route = -1
  let stage = 'waiting', door = 0, transfer = 0, money = 0
  let clean = true, accurate = false, bonus = 0
  const limit = () => distance < 85 || distance > span - 100 ? 25 : 45
  const mph = () => speed * metres / 0.44704
  const moving = () => stage === 'running'
  const canDock = () => moving() && Math.abs(span - distance) <= 20 && speed < 2
  function arrive() {
    bonus = 50 + (clean ? 25 : 0) + (accurate ? 100 : 0)
    money += bonus
    leg++
    distance = speed = power = transfer = 0
    stage = 'arrived'
  }
  function action(key) {
    if (key === 'doors') {
      if (stage === 'waiting' || stage === 'arrived') stage = 'opening'
      else if (stage === 'boarded') stage = 'closing'
    }
    if (key === 'go' && stage === 'ready') {
      stage = 'running'
      bonus = 0
      clean = true
    }
    if (moving()) {
      if (key === 'go') power = power === 1 ? 0 : 1
      if (key === 'brake') power = power === -1 ? 0 : -1
      if (key === 'dock' && canDock()) {
        stage = 'docking'
        speed = power = 0
        accurate = false
      }
    }
    if (distance < fork && (key === 'tunnel' || key === 'village'))
      route = key === 'tunnel' ? -1 : 1
  }
  function update(dt, axis = 0) {
    // Keyboard and thumbstick power lasts only as long as the input.
    if (stage === 'ready' && axis < -0.2) {
      stage = 'running'
      bonus = 0
      clean = true
    }
    if (axis && moving()) power = 0
    if (stage === 'opening') {
      door = Math.min(1, door + dt * 1.4)
      if (door === 1) stage = leg ? 'leaving' : 'boarding'
    } else if (stage === 'boarding' || stage === 'leaving') {
      transfer += dt
      if (transfer >= 4.8) {
        transfer = 0
        if (stage === 'leaving') stage = 'boarding'
        else {
          stage = 'boarded'
          money += 20
        }
      }
    } else if (stage === 'closing') {
      door = Math.max(0, door - dt * 1.4)
      if (!door) stage = 'ready'
    } else if (moving()) {
      const drive = axis ? -axis : power
      const acceleration = drive > 0 ? drive * 1.25 : drive < 0 ? drive * 2.1 : -0.12
      speed = Math.min(15, Math.max(0, speed + acceleration * dt))
      distance += speed * dt
      if (mph() > limit() + 0.01) clean = false
      // Catch a missed stop gently enough to keep the train within dock range.
      if (distance > span - 42) speed = Math.min(speed, Math.sqrt(Math.max(0, (span + 17 - distance) * 3.9)))
      if (!speed) {
        power = 0
        if (Math.abs(distance - span) * metres <= 2) {
          accurate = true
          arrive()
        }
      }
    } else if (stage === 'docking') {
      const delta = span - distance
      distance += Math.sign(delta) * Math.min(Math.abs(delta), dt * Math.min(4, 0.7 + Math.abs(delta)))
      if (distance === span) arrive()
    }
  }
  return {
    action, update,
    get leg() { return leg },
    get stage() { return stage },
    get door() { return door },
    get transfer() { return transfer },
    get distance() { return distance },
    get route() { return route },
    get speed() { return speed },
    get power() { return power },
    get mph() { return Math.round(mph()) },
    get limit() { return limit() },
    get dock() { return canDock() },
    get bonus() { return bonus },
    get money() { return money },
  }
}
