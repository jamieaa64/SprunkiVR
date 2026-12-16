import { campaignDistance } from '../arcade/hop-course.mjs'
import { gear, price, readKit, totalTags } from '../arcade/blaster-rules.mjs'
import { heartPrice } from '../arcade/blaster-xp.mjs'
import { readAlbum, isPack } from '../characters/packs.mjs'
import { soundModes } from '../characters/dinosaurs.mjs'
import { cast } from '../characters/catalog.mjs'
import { field, home, slots } from '../mix.mjs'
import { area, types } from '../arcade/town.mjs'
import { day, districts } from '../arcade/districts.mjs'

export const initial = (value) =>
  typeof value === 'string' && /^[A-Za-z]$/.test(value) ? value.toUpperCase() : ''
export function validMix(list, count = cast.length) {
  if (!Array.isArray(list) || list.length !== count) return false
  const used = new Set()
  for (const slot of list) {
    if (!Number.isInteger(slot) || slot < field || slot >= slots || used.has(slot)) return false
    if (slot >= 0) used.add(slot)
  }
  return true
}

// Older saves contain just the centre district. Keep that plot order and only
// append purchased districts. Two base-36 digits store a type and progress to 1%.
const maxPlots = area * districts.length
const pair = (value) => value.toString(36).padStart(2, '0')
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max
const prizeMask = (value) => (integer(value, 0, 63) ? value : 0)
// A full grid with long type names and unrounded progress can exceed 64 KiB.
const mirrorLimit = 96 * 1024
export function packTown(save) {
  return [
    save.people,
    save.plots
      .slice(0, (save.land + 1) * area)
      .map(({ type, progress }) =>
        pair((types.indexOf(type) + 1) * 101 + Math.round(progress * 100)),
      )
      .join(''),
    save.units.map(({ kind, at }) => [types.indexOf(kind), at]),
    [save.money, save.land, Math.floor(save.clock * 1000), Math.floor(save.arrival * 1000)],
    // Reserve 00 for no preference. The last plot is 1287, below 36².
    [save.mixed, save.info, save.homes?.map((i) => pair(i + 1)).join(''), prizeMask(save.earned)],
  ]
}

// Both storage paths produce plain data. Only opening City should run the
// neighbourhood planner and create workers, routes and vehicle state.
function readCity(save) {
  if (![1, 2, 3].includes(save?.version) || !integer(save.people, 3, cast.length)) return
  const { money = 135, land = 0, clock = 0, arrival = 0 } = save
  if (
    !integer(money, 0, 999999) ||
    !integer(land, 0, districts.length - 1) ||
    !Number.isFinite(clock) ||
    clock < 0 ||
    clock >= day ||
    !Number.isFinite(arrival) ||
    arrival < 0 ||
    arrival >= 5 ||
    !Array.isArray(save.plots) ||
    !Array.isArray(save.units)
  )
    return
  const owned = (land + 1) * area
  const count = save.version < 3 ? area : owned
  if (save.plots.length !== count && save.plots.length !== maxPlots) return
  const plots = []
  for (const plot of save.plots) {
    if (
      !plot ||
      (plot.type !== '' && !types.includes(plot.type)) ||
      !Number.isFinite(plot.progress) ||
      plot.progress < 0 ||
      plot.progress > 1 ||
      (plots.length >= owned && plot.type !== '')
    )
      return
    plots.push({ type: plot.type, progress: plot.progress })
  }
  while (plots.length < maxPlots) plots.push({ type: '', progress: 0 })
  const units = []
  for (const unit of save.units.slice(0, 12)) {
    if (
      integer(unit?.at, 0, owned - 1) &&
      (unit.kind === 'track' || unit.kind === 'road') &&
      plots[unit.at].type === unit.kind
    )
      units.push({ kind: unit.kind, at: unit.at })
  }
  const homes = Array.from({ length: cast.length }, (_, i) => {
    const id = Array.isArray(save.homes) ? save.homes[i] : -1
    return integer(id, 0, owned - 1) && plots[id].type === 'home' && plots[id].progress === 1
      ? id
      : -1
  })
  return {
    version: 3,
    money,
    land,
    clock,
    arrival,
    plots,
    units,
    homes,
    people: save.people,
    earned: prizeMask(save.earned),
    mixed: save.mixed === true,
    info: ['Off', 'On', 'Hover'].includes(save.info) ? save.info : 'Hover',
  }
}

export function unpackTown(data) {
  if (
    !Array.isArray(data) ||
    data.length < 3 ||
    data.length > 5 ||
    typeof data[1] !== 'string' ||
    data[1].length > maxPlots * 2 ||
    !/^[0-9a-z]+$/.test(data[1]) ||
    !Array.isArray(data[2])
  )
    return
  const economy = data[3]
  if (
    data.length > 3 &&
    (!Array.isArray(economy) || economy.length !== 4 || !economy.every(Number.isInteger))
  )
    return
  const [money, land = 0, clock = 0, arrival = 0] = economy ?? []
  if (data[1].length !== (data.length === 5 ? land + 1 : 1) * area * 2) return
  const plots = []
  for (let i = 0; i < data[1].length; i += 2) {
    const n = parseInt(data[1].slice(i, i + 2), 36)
    if ((n > 0 && n < 101) || n >= (types.length + 1) * 101) return
    plots.push({ type: n === 0 ? '' : types[Math.floor(n / 101) - 1], progress: (n % 101) / 100 })
  }
  const [mixed, info, encoded, earned] = Array.isArray(data[4]) ? data[4] : []
  const homes =
    typeof encoded === 'string' && encoded.length === cast.length * 2 && /^[0-9a-z]+$/.test(encoded)
      ? encoded.match(/../g).map((code) => parseInt(code, 36) - 1)
      : []
  const units = data[2]
    .slice(0, 12)
    .filter((u) => Array.isArray(u) && u.length === 2 && integer(u[0], 0, types.length - 1))
    .map(([kind, at]) => ({ kind: types[kind], at }))
  return readCity({
    version: data.length - 2,
    mixed,
    info,
    homes,
    earned,
    people: data[0],
    plots,
    units,
    money,
    land,
    clock: clock / 1000,
    arrival: arrival / 1000,
  })
}

export function profiles(doc = document, target = '') {
  const key = (i) => 'sprunkivr_p' + i
  const prefix = target ? 'sprunkivr.itch.' + target + '.' : ''
  function read(name) {
    if (target) {
      try {
        return JSON.parse(doc.defaultView.localStorage.getItem(prefix + name))
      } catch {
        return
      }
    }
    try {
      const entry = doc.cookie.split('; ').find((c) => c.startsWith(name + '='))
      if (entry) return JSON.parse(decodeURIComponent(entry.substring(name.length + 1)))
    } catch {}
  }
  let available = true,
    checkedMirror = false
  function write(name, value) {
    if (target) {
      try {
        doc.defaultView.localStorage.setItem(prefix + name, JSON.stringify(value))
        return true
      } catch {
        available = false
        return false
      }
    }
    const raw = encodeURIComponent(JSON.stringify(value))
    try {
      doc.cookie =
        name +
        '=' +
        raw +
        '; Max-Age=31536000; Path=/; SameSite=Strict' +
        (doc.location.protocol === 'https:' ? '; Secure' : '')
      if (doc.cookie.split('; ').includes(name + '=' + raw)) return true
    } catch {}
    available = false
    return false
  }
  const list = [0, 1, 2].map((i) => {
    const raw = read(key(i))
    return {
      album: readAlbum(raw?.album),
      gold: Number.isInteger(raw?.gold) && raw.gold >= 0 && raw.gold <= 999999 ? raw.gold : 0,
      name: initial(raw?.name) || 'ABC'[i],
      mix: validMix(raw?.mix) ? raw.mix : cast.map(() => home),
      dinoMix: validMix(raw?.dinoMix) ? raw.dinoMix : cast.map(() => home),
      sound: soundModes.includes(raw?.sound) ? raw.sound : soundModes[0],
      town: unpackTown(raw?.city),
      hop: Number.isInteger(raw?.hop) && raw.hop >= 0 && raw.hop <= campaignDistance ? raw.hop : 0,
      kit: readKit(raw?.kit),
      blaster:
        Number.isInteger(raw?.blaster) && raw.blaster >= 0 && raw.blaster <= totalTags
          ? raw.blaster
          : 0,
      muted: raw?.muted === true,
      trayNames: raw?.trayNames !== false,
      cityNames: raw?.cityNames === true,
    }
  })
  let active = read('sprunkivr_slot')
  if (![0, 1, 2].includes(active)) active = 0
  function persist() {
    const { town, ...data } = list[active]
    return write(key(active), { ...data, city: town ? packTown(town) : undefined })
  }
  return {
    list,
    get permissions() {
      const value = read('sprunkivr_controls')
      return { phase: value?.phase === true, multiplayer: value?.multiplayer === true }
    },
    savePermissions(phase, multiplayer) {
      return write('sprunkivr_controls', {
        phase: phase === true,
        multiplayer: multiplayer === true,
      })
    },
    clearGameData() {
      let ok = true
      if (!target) {
        try {
          for (const name of [
            'sprunkivr_controls',
            'sprunkivr_slot',
            ...list.map((_, i) => key(i)),
          ]) {
            doc.cookie =
              name +
              '=; Max-Age=0; Path=/; SameSite=Strict' +
              (doc.location.protocol === 'https:' ? '; Secure' : '')
            if (doc.cookie.split('; ').some((c) => c.startsWith(name + '='))) ok = false
          }
        } catch {
          ok = false
        }
      }
      try {
        const storage = doc.defaultView?.localStorage
        if (storage)
          for (let i = storage.length - 1; i >= 0; i--) {
            const k = storage.key(i)
            if (
              target
                ? k?.startsWith(prefix)
                : k?.startsWith('sprunkivr.') && !k.startsWith('sprunkivr.itch.')
            )
              storage.removeItem(k)
          }
      } catch {
        ok = false
      }
      return ok
    },
    get active() {
      return active
    },
    get current() {
      return list[active]
    },
    get available() {
      return available
    },
    select(i) {
      if (![0, 1, 2].includes(i)) return
      active = i
      write('sprunkivr_slot', active)
      persist()
    },
    rename(letter) {
      if (!initial(letter)) return false
      list[active].name = initial(letter)
      persist()
      return true
    },
    equip(pack) {
      if (!isPack(pack) || list[active].album.pack === pack) return
      list[active].album.pack = pack
      persist()
    },
    collect(pack, index, foil = false, xp = 0) {
      if (!isPack(pack) || !Number.isInteger(index) || index < 0 || index >= 20) return
      const album = list[active].album
      const mask = 1 << index
      const rare = pack + 'Foil'
      if (!xp && album[pack] & mask && (!foil || album[rare] & mask)) return
      album[pack] |= mask
      if (foil) album[rare] |= mask
      if (xp === 1 || xp === 2) album.xp = Math.min(999999, album.xp + xp)
      persist()
    },
    earnGold() {
      list[active].gold = Math.min(999999, list[active].gold + 1)
      persist()
    },
    playProgression(value) {
      list[active].kit.progression = value === true
      persist()
    },
    befriend(pack, index) {
      const profile = list[active]
      if (
        !isPack(pack) ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= 19 ||
        profile.kit[pack] & (1 << index) ||
        profile.gold < price(index)
      )
        return false
      profile.kit[pack] |= 1 << index
      profile.gold -= price(index)
      persist()
      return true
    },
    unlockGear(index, points) {
      if (
        !Number.isInteger(index) ||
        !gear[index] ||
        !Number.isInteger(points) ||
        points < gear[index].cost ||
        list[active].kit.gear & (1 << index)
      )
        return false
      list[active].kit.gear |= 1 << index
      persist()
      return true
    },
    buyHeart() {
      if (list[active].gold < heartPrice) return false
      list[active].gold -= heartPrice
      persist()
      return true
    },
    sound(mode) {
      if (!soundModes.includes(mode)) return
      list[active].sound = mode
      persist()
    },
    mix(positions, dino = false) {
      const key = dino ? 'dinoMix' : 'mix'
      const next = positions.slice(0, cast.length)
      if (!validMix(next) || next.every((p, i) => list[active][key][i] === p)) return
      list[active][key] = next
      persist()
    },
    best(mode, n) {
      if ((mode === 'hop' || mode === 'blaster') && n > list[active][mode]) {
        list[active][mode] = n
        persist()
      }
    },
    toggleNames(view) {
      if (view !== 'cityNames' && view !== 'trayNames') return
      list[active][view] = !list[active][view]
      persist()
    },
    mute(value) {
      list[active].muted = value
      persist()
    },
    city() {
      const slot = active
      const legacy = prefix + 'sprunkivr.city.1'
      if (!checkedMirror && slot === 0) {
        checkedMirror = true
        try {
          const raw = doc.defaultView?.localStorage.getItem(legacy)
          if (raw && raw.length <= mirrorLimit) {
            const stored = JSON.parse(raw)
            // A browser can still return the old cookie after blocking writes.
            if (!list[slot].town || stored?.pendingCookie === true) {
              const city = readCity(stored)
              if (city) {
                list[slot].town = city
                persist()
              }
            }
          }
        } catch {}
      }
      return {
        load: () => list[slot].town,
        save(value) {
          if (slot !== active) return false
          list[slot].town = value
          const saved = persist()
          // Maintain the original town for existing installations.
          if (slot === 0)
            try {
              const store = doc.defaultView?.localStorage
              if (store) {
                const raw = JSON.stringify(saved ? value : { ...value, pendingCookie: true })
                store.setItem(legacy, raw)
                return saved || store.getItem(legacy) === raw
              }
            } catch {}
          return saved
        },
      }
    },
  }
}
