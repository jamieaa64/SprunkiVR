import { castGames } from '../characters/lineup.mjs'
import { campaignDistance, validRun } from '../arcade/hop-course.mjs'
import { gear, price, readKit, totalTags, isFriend, starter } from '../arcade/blaster-rules.mjs'
import { heartPrice } from '../arcade/blaster-xp.mjs'
import { readAlbum, isPack } from '../characters/packs.mjs'
import { soundModes } from '../characters/dinosaurs.mjs'
import { cast } from '../characters/catalog.mjs'
import { field, home, slots } from '../mix.mjs'
import { validCareer, validGoal } from '../arcade/rail-career.mjs'
import { lastTrain, trainMask } from '../arcade/rail-fleet.mjs'
import { fleet, railTypes, railType } from '../arcade/railway.mjs'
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
const base36Limit = (types.indexOf('station') + 2) * 101
export function packTown(save) {
  return [
    save.people,
    save.plots
      .slice(0, (save.land + 1) * area)
      .map(({ type, progress, rail }) => {
        if (type === 'track' && railType(rail) !== 'track') return 'D' + railTypes.indexOf(rail)
        // A twelfth plot type no longer fits 101 progress values in two base36
        // digits. Uppercase prefixes extend the grid without growing old saves.
        const percent = Math.round(progress * 100)
        if (type === 'pizza') return 'ABC'[Math.floor(percent / 36)] + (percent % 36).toString(36)
        return pair((types.indexOf(type) + 1) * 101 + percent)
      })
      .join(''),
    save.units.map(({ kind, at, style }) => {
      const design = fleet.findIndex(([id]) => id === style)
      return kind === 'track' && design > 0 ? [types.indexOf(kind), at, design] : [types.indexOf(kind), at]
    }),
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
    const rail = railType(plot.rail)
    plots.push(plot.type === 'track' && rail !== 'track'
      ? { type: 'track', progress: 0, rail }
      : { type: plot.type, progress: plot.progress })
  }
  while (plots.length < maxPlots) plots.push({ type: '', progress: 0 })
  const units = []
  for (const unit of save.units.slice(0, 12)) {
    if (
      integer(unit?.at, 0, owned - 1) &&
      (unit.kind === 'track' || unit.kind === 'road') &&
      plots[unit.at].type === unit.kind
    ) {
      const { kind, at, style } = unit
      units.push(kind === 'track' && fleet.some(([id]) => id === style)
        ? { kind, at, style } : { kind, at })
    }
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
    !/^(?:[0-9a-zA-C][0-9a-z]|D[1-3])+$/.test(data[1]) ||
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
    if (data[1][i] === 'D') {
      plots.push({ type: 'track', progress: 0, rail: railTypes[Number(data[1][i + 1])] })
      continue
    }
    const prefix = 'ABC'.indexOf(data[1][i])
    if (prefix >= 0) {
      const percent = prefix * 36 + parseInt(data[1][i + 1], 36)
      if (percent > 100) return
      plots.push({ type: 'pizza', progress: percent / 100 })
      continue
    }
    const n = parseInt(data[1].slice(i, i + 2), 36)
    if ((n > 0 && n < 101) || n >= base36Limit) return
    plots.push({ type: n === 0 ? '' : types[Math.floor(n / 101) - 1], progress: (n % 101) / 100 })
  }
  const [mixed, info, encoded, earned] = Array.isArray(data[4]) ? data[4] : []
  const homes =
    typeof encoded === 'string' && encoded.length === cast.length * 2 && /^[0-9a-z]+$/.test(encoded)
      ? encoded.match(/../g).map((code) => parseInt(code, 36) - 1)
      : []
  const units = data[2]
    .slice(0, 12)
    .filter((u) => Array.isArray(u) && integer(u[0], 0, types.length - 1) &&
      (u.length === 2 || (u.length === 3 && types[u[0]] === 'track' && integer(u[2], 1, fleet.length - 1))))
    .map(([kind, at, design]) => ({ kind: types[kind], at, style: fleet[design]?.[0] }))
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

// Only the shared album and launcher preferences belong in the profile.
// The in-memory API still exposes Blaster XP through the album for the rank card.
const sections = {
  profile: ({ name, muted, trayNames, album: { xp, ...album } }) => ({
    v: 2,
    name,
    muted,
    trayNames,
    album,
  }),
  vanilla: ({ mix }) => ({ mix }),
  dino: ({ dinoMix, sound }) => ({ dinoMix, sound }),
  hop: ({ hop, run }) => ({ hop, run }),
  blaster: ({ blaster, gold, kit, album }) => ({ blaster, gold, kit, xp: album.xp }),
  rail: ({ rail }) => rail ?? {},
  career: ({ career }) => career ?? [],
  railGoal: ({ railGoal }) => railGoal ?? [],
  city: ({ town, cityNames }) => ({ city: town && packTown(town), cityNames }),
}
const key = (i, section) => 'sprunkivr_p' + i + (section === 'profile' ? '' : '_' + section)
const cityKey = (i) => 'sprunkivr.save.city.' + i
// Cookies travel on asset requests too. Keep a small starter town inline,
// then move the packed map to origin-local storage when the town expands.
const inlineCityLimit = 560

export function profiles(doc = document, target = '') {
  const prefix = target ? 'sprunkivr.itch.' + target + '.' : ''
  // Read the cookie jar once for all three slots. Permissions can change later.
  function cookies() {
    try {
      return doc.cookie.split('; ')
    } catch {
      return []
    }
  }
  const snapshot = target ? [] : cookies()
  function read(name, entries = snapshot) {
    if (target) {
      try {
        return JSON.parse(doc.defaultView.localStorage.getItem(prefix + name))
      } catch {
        return
      }
    }
    try {
      const entry = entries.find((c) => c.startsWith(name + '='))
      if (entry) return JSON.parse(decodeURIComponent(entry.substring(name.length + 1)))
    } catch {}
  }
  let available = true,
    checkedMirror = false
  function storeLocal(name, raw) {
    try {
      const store = doc.defaultView.localStorage
      store.setItem(name, raw)
      return store.getItem(name) === raw
    } catch {
      return false
    }
  }
  function write(name, value) {
    if (target) {
      const saved = storeLocal(prefix + name, JSON.stringify(value))
      if (!saved) available = false
      return saved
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
  const unavailableTowns = new Set()
  function readTown(i, data) {
    if (target || data !== 'local') return unpackTown(data)
    try {
      const raw = doc.defaultView.localStorage.getItem(cityKey(i))
      const town = raw && raw.length <= mirrorLimit && unpackTown(JSON.parse(raw))
      if (town) return town
    } catch {}
    // Another port can see this cookie without access to the saved map.
    // Never let a fresh town's autosave replace the reference in that case.
    unavailableTowns.add(i)
  }
  function saveSection(i, section) {
    if (section === 'city' && unavailableTowns.has(i)) return false
    const data = sections[section](list[i])
    if (!target && section === 'city' && data.city) {
      const packed = JSON.stringify(data.city)
      // If local storage is blocked or full, try the complete City cookie.
      if (packed.length > inlineCityLimit && storeLocal(cityKey(i), packed)) data.city = 'local'
    }
    return write(key(i, section), data)
  }

  function railInventory(data) {
    if (!data || !integer(data.trains, 0, trainMask) || !integer(data.colours, 0, 63) ||
        !integer(data.style, 0, lastTrain) || !(data.trains & (1 << data.style))) return
    return { style: data.style, trains: data.trains, colours: data.colours }
  }
  function loadProfile(i, raw, game) {
    const vanilla = game('vanilla')
    const dino = game('dino')
    const hop = game('hop')
    const blaster = game('blaster')
    const city = game('city')
    const rail = game('rail')
    const career = read(key(i, 'career'))
    const railGoal = read(key(i, 'railGoal'))
    const inventory = railInventory(rail)
    return {
      album: readAlbum({ ...raw?.album, xp: blaster.xp }),
      gold: integer(blaster.gold, 0, 999999) ? blaster.gold : 0,
      name: initial(raw?.name) || 'ABC'[i],
      mix: validMix(vanilla.mix) ? vanilla.mix : cast.map(() => home),
      dinoMix: validMix(dino.dinoMix) ? dino.dinoMix : cast.map(() => home),
      sound: soundModes.includes(dino.sound) ? dino.sound : soundModes[0],
      town: readTown(i, city.city),
      ...(validCareer(career) ? { career } : {}),
      ...(validGoal(railGoal) ? { railGoal } : {}),
      ...(integer(rail.balance, 0, 999999) && integer(rail.paint, 0, inventory ? 5 : 2)
        ? { rail: { balance: rail.balance, paint: rail.paint, unlocked: rail.unlocked === true, ...inventory } }
        : {}),
      hop: integer(hop.hop, 0, campaignDistance) ? hop.hop : 0,
      ...(validRun(hop.run) ? { run: hop.run } : {}),
      kit: readKit(blaster.kit),
      blaster: integer(blaster.blaster, 0, totalTags) ? blaster.blaster : 0,
      muted: raw?.muted === true,
      trayNames: raw?.trayNames !== false,
      cityNames: city.cityNames === true,
    }
  }

  // Keep the old record intact until all its game data has been saved.
  // On an interrupted migration, prefer any games already saved separately.
  const pending = new Map()
  const list = [0, 1, 2].map((i) => {
    const raw = read(key(i, 'profile'))
    const old = raw && raw.v === undefined ? { ...raw, xp: raw.album?.xp } : undefined
    if (old) pending.set(i, new Set())
    function game(section) {
      const saved = read(key(i, section))
      if (saved != null) return saved
      if (old) pending.get(i).add(section)
      return old ?? {}
    }
    return loadProfile(i, raw, game)
  })
  let active = read('sprunkivr_slot')
  if (![0, 1, 2].includes(active)) active = 0
  function persist(section = 'profile', i = active) {
    const missing = pending.get(i)
    if (missing && section === 'profile') {
      for (const game of missing) {
        if (!saveSection(i, game)) return false
        missing.delete(game)
      }
      pending.delete(i)
    }
    if (!saveSection(i, section)) return false
    missing?.delete(section)
    return true
  }
  if (pending.size) {
    // Old profiles included every game's defaults, even on unused slots.
    const empty = loadProfile(0, {}, () => ({}))
    for (const [i, missing] of pending) {
      for (const game of missing) {
        const encode = sections[game]
        if (JSON.stringify(encode(list[i])) === JSON.stringify(encode(empty))) missing.delete(game)
      }
      persist('profile', i)
    }
  }
  return {
    list,
    get permissions() {
      const value = read('sprunkivr_controls', target ? [] : cookies())
      return {
        // Never extend an old per-pack approval to a new cast.
        phase:
          value?.allPhase === true ||
          (value?.phase === true && value?.dinoPhase === true && value?.ocPhase === true),
        multiplayer: value?.multiplayer === true,
      }
    },
    savePermissions(phase, multiplayer) {
      return write('sprunkivr_controls', {
        allPhase: phase === true,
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
            ...list.flatMap((_, i) => Object.keys(sections).map((section) => key(i, section))),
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
    },
    rename(letter) {
      if (!initial(letter)) return false
      list[active].name = initial(letter)
      persist()
      return true
    },
    equip(pack) {
      if (!isPack(pack)) return
      const album = list[active].album
      album.pack = pack
      album.mix = pack === 'dino' ? 2 : 1
      delete album.offset
      delete album.games
      persist()
    },
    setLineup(mix, offset = 0, game = '') {
      if (!Number.isInteger(mix) || mix < 1 || mix > 7) return
      const album = list[active].album
      if (game) {
        if (!castGames.includes(game) || !Number.isInteger(offset) || offset < 0 || offset >= 44)
          return
        album.games = { ...album.games, [game]: { mix, offset } }
        persist()
        return
      }
      delete album.games
      album.pack = mix & 1 || !(mix & 2) ? 'sprunki' : 'dino'
      album.mix = mix
      album.offset = Number.isInteger(offset) && offset >= 0 && offset < 44 ? offset : 0
      persist()
    },
    collect(pack, index, foil = false, xp = 0) {
      const local = pack === 'oc-deluxe'
      if (
        (!local && !isPack(pack)) ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= (local ? 45 : 20)
      )
        return
      const album = list[active].album
      const mask = 1 << index
      const rare = pack + 'Foil'
      if (!local && (!(album[pack] & mask) || (foil && !(album[rare] & mask)))) {
        album[pack] |= mask
        if (foil) album[rare] |= mask
        persist()
      }
      if (xp === 1 || xp === 2) {
        album.xp = Math.min(999999, album.xp + xp)
        persist('blaster')
      }
    },
    earnGold() {
      list[active].gold = Math.min(999999, list[active].gold + 1)
      persist('blaster')
    },
    playProgression(value) {
      list[active].kit.progression = value === true
      persist('blaster')
    },
    befriend(pack, index) {
      const profile = list[active]
      if (
        (!isPack(pack) && pack !== 'oc-deluxe') ||
        !Number.isInteger(index) ||
        index < 0 ||
        index === 19 ||
        index >= (pack === 'oc-deluxe' ? 45 : 19) ||
        isFriend(profile.kit, pack, index) ||
        profile.gold < price(index)
      )
        return false
      profile.kit[pack] = (profile.kit[pack] ?? starter) + 2 ** index
      profile.gold -= price(index)
      persist('blaster')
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
      persist('blaster')
      return true
    },
    buyHeart() {
      if (list[active].gold < heartPrice) return false
      list[active].gold -= heartPrice
      persist('blaster')
      return true
    },
    sound(mode) {
      if (!soundModes.includes(mode)) return
      list[active].sound = mode
      persist('dino')
    },
    mix(positions, dino = false) {
      const key = dino ? 'dinoMix' : 'mix'
      const next = positions.slice(0, cast.length)
      if (!validMix(next) || next.every((p, i) => list[active][key][i] === p)) return
      list[active][key] = next
      persist(dino ? 'dino' : 'vanilla')
    },
    saveHop(run) {
      if (run !== null && !validRun(run)) return false
      if (run) list[active].run = run.slice()
      else delete list[active].run
      return persist('hop')
    },
    /** @param {{style: number, trains: number, colours: number}} [inventory] */
    saveRail(balance, paint, unlocked, inventory) {
      const items = railInventory(inventory)
      if (inventory && !items) return false
      if (!integer(balance, 0, 999999) || !integer(paint, 0, items ? 5 : 2)) return false
      list[active].rail = { balance, paint, unlocked: unlocked === true, ...items }
      return persist('rail')
    },
    saveRailGoal(data) {
      if (data !== undefined && !validGoal(data)) return false
      list[active].railGoal = data
      return persist('railGoal')
    },
    saveCareer(data) {
      if (!validCareer(data)) return false
      list[active].career = data
      return persist('career')
    },
    best(mode, n) {
      if ((mode === 'hop' || mode === 'blaster') && n > list[active][mode]) {
        list[active][mode] = n
        persist(mode)
      }
    },
    toggleNames(view) {
      if (view !== 'cityNames' && view !== 'trayNames') return
      list[active][view] = !list[active][view]
      persist(view === 'cityNames' ? 'city' : 'profile')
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
                unavailableTowns.delete(slot)
                list[slot].town = city
                if (persist('city') && stored.pendingCookie)
                  storeLocal(legacy, JSON.stringify(city))
              }
            }
          }
        } catch {}
      }
      return {
        load: () => list[slot].town,
        save(value) {
          if (slot !== active || unavailableTowns.has(slot)) return false
          list[slot].town = value
          const saved = persist('city')
          // Maintain the original town for existing installations.
          if (slot === 0) {
            const raw = JSON.stringify(saved ? value : { ...value, pendingCookie: true })
            return storeLocal(legacy, raw) || saved
          }
          return saved
        },
      }
    },
  }
}
