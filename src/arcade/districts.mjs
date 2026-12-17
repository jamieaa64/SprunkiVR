// Prices are in whole coins. The order of the existing types in the save
// format must stay stable when adding new buildings.
export const prices = {
  home: 12,
  shop: 16,
  pizza: 16,
  station: 18,
  park: 10,
  road: 2,
  track: 4,
  bridge: 9,
  tunnel: 8,
  beam: 7,
  car: 16,
  train: 24,
  fountain: 54,
  wheel: 95,
  carousel: 72,
  pond: 28,
  observatory: 135,
}
export const landSales = [
  { people: 6, price: 100 },
  { people: 12, price: 240 },
  ...[14, 15, 16, 17, 18, 19].map((people, i) => ({ people, price: 300 + 60 * i })),
]
export const day = 8
export const attractions = {
  park: { seats: 5, radius: 4 },
  fountain: { seats: 5, radius: 4 },
  wheel: { seats: 9, radius: 5 },
  carousel: { seats: 7, radius: 5 },
  pond: { seats: 4, radius: 3 },
  observatory: { seats: 12, radius: 6 },
}

// Keep the original island first so old vehicle, home and plot IDs stay valid.
export const cols = 13,
  rows = 11
export const districts = [
  [0, 0],
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
]
export function district(x, z) {
  const a = Math.floor(x / cols),
    b = Math.floor(z / rows)
  return districts.findIndex(([dx, dz]) => dx === a && dz === b)
}

// Preserve the original shop split for towns saved before the pizzeria.
export function workplace(i, type) {
  if (type === 'pizza') return 'pizza'
  const [dx, dz] = districts[Math.floor(i / (cols * rows))]
  const x = (i % cols) + dx * cols
  const z = (Math.floor(i / cols) % rows) + dz * rows
  return (x + Math.floor(z / 2)) % 2 ? 'bakery' : 'office'
}

// Build a roster when zoning or occupancy changes, never per animation frame.
// Each bed, job and leisure place can be claimed by only one resident.
export function neighbourhood(cells, people, distance, preferred = [], workers = []) {
  const houses = [],
    jobs = [],
    venues = []
  for (const [i, c] of cells.entries()) {
    if (c.progress !== 1) continue
    if (c.type === 'home') houses.push(i)
    if (c.type === 'shop' || c.type === 'pizza') jobs.push(i, i, i)
    const venue = attractions[c.type]
    if (venue) venues.push({ id: i, ...venue, luxury: c.type !== 'park' })
  }
  const places = new Set(venues.map((v) => cells[v.id].type))
  const upgrades = new Set()
  const beds = []
  for (const home of houses) {
    const nearby = venues
      .filter((v) => distance(home, v.id) <= v.radius)
      .sort(
        (a, b) =>
          Number(b.luxury) - Number(a.luxury) || distance(home, a.id) - distance(home, b.id),
      )
    if (nearby.some((v) => v.luxury)) upgrades.add(home)
    for (let j = 0; j < (upgrades.has(home) ? 3 : 2); j++) beds.push({ home, nearby, fun: -1 })
  }

  // Start with homes that have fewer choices. A resident may switch parks
  // if doing so frees the only local spot for another household.
  const assigned = new Map(venues.map((v) => [v.id, []]))
  function match(bed, visited) {
    for (const venue of bed.nearby) {
      if (visited.has(venue.id)) continue
      visited.add(venue.id)
      const users = assigned.get(venue.id)
      const k =
        users.length < venue.seats ? users.length : users.findIndex((b) => match(b, visited))
      if (k < 0) continue
      users[k] = bed
      bed.fun = venue.id
      return true
    }
    return false
  }
  beds.sort((a, b) => a.nearby.length - b.nearby.length)
  for (const b of beds) match(b, new Set())
  beds.sort(
    (a, b) =>
      Number(b.fun >= 0) - Number(a.fun >= 0) ||
      Number(upgrades.has(b.home)) - Number(upgrades.has(a.home)) ||
      a.home - b.home,
  )
  const fun = beds.filter((b) => b.fun >= 0).length
  const capacity = Math.min(jobs.length, fun)
  // Reserve a requested bed before assigning the remaining homes. Reuse its leisure slot.
  const reserved = Array.from({ length: people }, (_, i) => {
    const k = beds.findIndex((b) => b.home === preferred[i])
    return k < 0 ? undefined : beds.splice(k, 1)[0]
  })
  for (let i = 0; i < people; i++) reserved[i] ??= beds.shift()
  const jobCount = jobs.length
  const roster = []
  const staff = new Map()
  let income = 0
  for (let n = 0; n < people; n++) {
    const w = workers[n]
    // Move into a free preferred venue, or trade slots within the household.
    // Leave the maximum matching intact when the favourite is full.
    const bed = reserved[n]
    if (bed && w && cells[bed.fun]?.type !== w.favoriteFun) {
      const venue = bed.nearby.find(
        (v) => cells[v.id].type === w.favoriteFun && assigned.get(v.id).length < v.seats,
      )
      if (venue) {
        const old = assigned.get(bed.fun)
        if (old) old.splice(old.indexOf(bed), 1)
        assigned.get(venue.id).push(bed)
        bed.fun = venue.id
      } else {
        const favorite = reserved.findIndex(
          (other, j) =>
            j > n && other?.home === bed.home && cells[other.fun]?.type === w.favoriteFun,
        )
        if (favorite >= 0) [reserved[n], reserved[favorite]] = [reserved[favorite], bed]
      }
    }
    const home = reserved[n]?.home ?? -1,
      play = reserved[n]?.fun ?? -1
    // Prefer a nearby workplace, spreading staff between neighbouring buildings
    // before filling a third desk. This keeps the starter bakery and office active.
    const commute = (i) =>
      (home >= 0 ? distance(i, home) : 0) +
      (staff.get(i) ?? 0) * 1.5 -
      (w && workplace(i, cells[i].type) === w.favoriteJob ? 3 : 0)
    jobs.sort((a, b) => commute(a) - commute(b))
    const job = jobs.shift() ?? -1
    if (job >= 0) staff.set(job, (staff.get(job) ?? 0) + 1)
    if (job >= 0 && home >= 0) income += 2 + Number(play >= 0) + Number(upgrades.has(home))
    roster.push({ home, job, play })
  }
  const total = beds.length + reserved.filter(Boolean).length
  const need = total <= capacity ? 'Homes' : jobCount <= capacity ? 'Jobs' : 'Fun near homes'
  return { places, beds: total, jobs: jobCount, fun, capacity, need, income, upgrades, roster }
}
