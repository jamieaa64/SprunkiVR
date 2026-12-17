import { cityGestures } from '../characters/actions/social.mjs'
import { packs } from '../characters/packs.mjs'
import { relationships } from '../characters/catalog.mjs'
import { cityPreferences } from '../characters/city-preferences.mjs'
import { workplace } from './districts.mjs'

const routines = {
  early: ['job', 'play', 'home', 'job', 'friend', 'home'],
  active: ['play', 'job', 'home', 'friend', 'job', 'home'],
  late: ['home', 'job', 'play', 'friend', 'home', 'job'],
}

export function setPersonalities(workers, pack, mixed) {
  const ids = workers.map((_, i) =>
    Array.isArray(pack) ? pack[i] : packs[mixed ? (i % 2 ? 'dino' : 'sprunki') : pack][i].id,
  )
  for (const [i, id] of ids.entries()) {
    const { pal, ...likes } = cityPreferences[id] ?? {
      favoriteJob: 'bakery', favoriteFun: 'park', routine: 'active', pal: '',
    }
    // Prefer friends in the current cast. A mixed town may lack a partner.
    const friends = relationships
      .filter(({ from, to }) => from === id || to === id)
      .map(({ from, to }) => (from === id ? to : from))
    const friend = [pal, ...friends].map((name) => ids.indexOf(name)).find((slot) => slot >= 0)
    Object.assign(workers[i], likes, { friend: friend ?? -1 })
  }
}

// Compute on town edits and arrivals, never on each render. A spare job or
// attraction counts once the planner can actually give this resident a place.
export function happiness(w, cells) {
  if (w.home < 0 || w.job < 0 || w.play < 0) return -2
  const preferredJob = workplace(w.job, cells[w.job].type) === w.favoriteJob
  const preferredFun = cells[w.play].type === w.favoriteFun
  return preferredJob && preferredFun ? 2 : preferredJob || preferredFun ? 1 : -1
}

export function nextStop(w, workers) {
  const routine = routines[w.routine]
  const stop = routine[w.visit++ % routine.length]
  if (stop === 'friend') {
    const pal =
      workers[w.friend]?.home >= 0
        ? workers[w.friend]
        : workers.find((other) => other !== w && other.home >= 0 && other.home !== w.home)
    if (pal) {
      w.activity = 'Visiting a friend'
      return pal.home
    }
  }
  w.activity = stop === 'job' ? 'Going to work' : stop === 'play' ? 'Going out' : 'Heading home'
  return stop === 'friend' ? w.home : w[stop]
}

export function arrivalGesture(w, i) {
  w.arrivals++
  if (w.activity === 'Visiting a friend') return cityGestures.arrival
  // Five beats keep the reactions from always falling on the same stop.
  if ((w.arrivals + i) % 5 < 2) {
    if (w.happiness < 0) return 'sad'
    return w.happiness > 1 ? 'jump' : 'happy'
  }
  if (w.goal === w.job) return cityGestures.work
  if (w.goal === w.play) return cityGestures.play
  if (w.goal === w.home) return cityGestures.arrival
  return 'sad'
}
