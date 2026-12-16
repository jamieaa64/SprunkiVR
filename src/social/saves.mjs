import { heartPrice } from '../arcade/blaster-xp.mjs'
import { readAlbum, isPack } from '../characters/packs.mjs'
import { soundModes } from '../characters/dinosaurs.mjs'
import { cast } from '../characters/catalog.mjs'
import { field, home, slots } from '../mix.mjs'
import { area, types, town } from '../arcade/town.mjs'
import { districts } from '../arcade/districts.mjs'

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
export function packTown(save) {
  return [
    save.people,
    save.plots
      .slice(0, (save.land + 1) * area)
      .map(({ type, progress }) => pair((types.indexOf(type) + 1) * 101 + Math.round(progress * 100)))
      .join(''),
    save.units.map(({ kind, at }) => [types.indexOf(kind), at]),
    [save.money, save.land, Math.floor(save.clock * 1000), Math.floor(save.arrival * 1000)],
    // Reserve 00 for no preference. The last plot is 1287, below 36².
    [save.mixed, save.info, save.homes?.map((i) => pair(i + 1)).join('')],
  ]
}
export function unpackTown(data) {
  if (
    !Array.isArray(data) ||
    typeof data[1] !== 'string' ||
    data[1].length > maxPlots * 2 ||
    data[1].length % (area * 2) !== 0 ||
    !/^[0-9a-z]+$/.test(data[1]) ||
    !Array.isArray(data[2])
  )
    return
  const plots = data[1].match(/../g).map((pair) => {
    const n = parseInt(pair, 36)
    return { type: n < 101 ? '' : types[Math.floor(n / 101) - 1], progress: (n % 101) / 100 }
  })
  while (plots.length < maxPlots) plots.push({ type: '', progress: 0 })
  const [mixed, info, encoded] = Array.isArray(data[4]) ? data[4] : []
  const homes =
    typeof encoded === 'string' && encoded.length === cast.length * 2 && /^[0-9a-z]+$/.test(encoded)
      ? encoded.match(/../g).map((code) => parseInt(code, 36) - 1)
      : []
  const units = data[2].slice(0, 12).map((u) => ({ kind: types[u?.[0]], at: u?.[1] }))
  const [money, land, clock, arrival] = Array.isArray(data[3]) ? data[3] : []
  return town({
    version: data[4] ? 3 : data[3] ? 2 : 1,
    mixed,
    info,
    homes,
    people: data[0],
    plots,
    units,
    money,
    land,
    clock: clock / 1000,
    arrival: arrival / 1000,
  }).save()
}

export function profiles(doc = document) {
  const key = (i) => 'sprunkivr_p' + i
  function read(name) {
    try {
      const entry = doc.cookie.split('; ').find((c) => c.startsWith(name + '='))
      if (entry) return JSON.parse(decodeURIComponent(entry.substring(name.length + 1)))
    } catch {}
  }
  let available = true
  function write(name, value) {
    const raw = encodeURIComponent(JSON.stringify(value))
    try {
      doc.cookie =
        name +
        '=' +
        raw +
        '; Max-Age=31536000; Path=/; SameSite=Strict' +
        (doc.location.protocol === 'https:' ? '; Secure' : '')
      if (!doc.cookie.split('; ').includes(name + '=' + raw)) available = false
    } catch {
      available = false
    }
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
      hop: Number.isInteger(raw?.hop) && raw.hop >= 0 && raw.hop <= 86 ? raw.hop : 0,
      blaster: Number.isInteger(raw?.blaster) && raw.blaster >= 0 && raw.blaster <= 30 ? raw.blaster : 0,
      muted: raw?.muted === true,
      trayNames: raw?.trayNames !== false,
      cityNames: raw?.cityNames === true,
    }
  })
  let active = read('sprunkivr_slot')
  if (![0, 1, 2].includes(active)) active = 0
  function persist() {
    const { town, ...data } = list[active]
    write(key(active), { ...data, city: town ? packTown(town) : undefined })
  }
  return {
    list,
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
      const legacy = 'sprunkivr.city.1'
      if (!list[slot].town && slot === 0)
        try {
          const raw = doc.defaultView?.localStorage.getItem(legacy)
          if (raw && raw.length <= 65536) {
            list[slot].town = town(JSON.parse(raw)).save()
            persist()
          }
        } catch {}
      return {
        load: () => list[slot].town,
        save(value) {
          if (slot !== active) return false
          list[slot].town = value
          persist()
          // Maintain the original town for existing installations.
          if (slot === 0)
            try {
              doc.defaultView?.localStorage.setItem(legacy, JSON.stringify(value))
            } catch {}
          return available
        },
      }
    },
  }
}
