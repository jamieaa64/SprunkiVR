// Prices are in whole coins. The order of the existing types in the save
// format must stay stable when adding new buildings.
export const prices = {
  home: 12,
  shop: 16,
  park: 10,
  road: 2,
  track: 4,
  car: 16,
  train: 24,
  fountain: 54,
  wheel: 95,
}
export const landSales = [
  { people: 6, price: 100 },
  { people: 12, price: 240 },
]
export const day = 8
export const attractions = {
  park: { seats: 5, radius: 4 },
  fountain: { seats: 5, radius: 4 },
  wheel: { seats: 9, radius: 5 },
}

export function district(x, z) {
  if (x === 0 || x === 12 || z === 0 || z === 10) return 2
  if (x === 1 || x === 11 || z === 1 || z === 9 || z === 5) return 0
  return x === 2 || z === 2 || z === 8 ? 1 : 0
}

// Build a roster when zoning or occupancy changes, never per animation frame.
// Each bed, job and leisure place can be claimed by only one resident.
export function neighbourhood(cells, people, distance) {
  const houses = [],
    jobs = [],
    venues = []
  for (const [i, c] of cells.entries()) {
    if (c.progress !== 1) continue
    if (c.type === 'home') houses.push(i)
    if (c.type === 'shop') jobs.push(i, i, i)
    const venue = attractions[c.type]
    if (venue) venues.push({ id: i, ...venue, luxury: c.type !== 'park' })
  }
  const upgrades = new Set()
  const beds = []
  for (const home of houses) {
    const nearby = venues
      .filter((v) => distance(home, v.id) <= v.radius)
      .sort((a, b) => Number(b.luxury) - Number(a.luxury) || distance(home, a.id) - distance(home, b.id))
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
      const k = users.length < venue.seats ? users.length : users.findIndex((b) => match(b, visited))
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
  const jobCount = jobs.length
  const roster = []
  let income = 0
  for (let n = 0; n < people; n++) {
    const home = beds[n]?.home ?? -1,
      play = beds[n]?.fun ?? -1
    if (home >= 0) jobs.sort((a, b) => distance(a, home) - distance(b, home))
    const job = jobs.shift() ?? -1
    if (job >= 0 && home >= 0) income += 2 + Number(play >= 0) + Number(upgrades.has(home))
    roster.push({ home, job, play })
  }
  const need = beds.length <= capacity ? 'Homes' : jobCount <= capacity ? 'Jobs' : 'Fun near homes'
  return { beds: beds.length, jobs: jobCount, fun, capacity, need, income, upgrades, roster }
}
