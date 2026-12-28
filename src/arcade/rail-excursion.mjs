import { neighbors, town } from './town.mjs'

// Rebuild the active profile's town for this visit only. City owns the save.
// Give an unserved line a temporary train, even if the town has no money.
export function excursion(saved, cast, style) {
  const model = town(saved, cast)
  const track = i => model.cells[i]?.type === 'track'
  const trains = model.units.filter(v => v.kind === 'track' && neighbors(v.at).some(track))
  if (trains.length) return { model, trains }
  const at = model.cells.findIndex((cell, i) => cell.type === 'track' && neighbors(i).some(track))
  if (at < 0) return
  const copy = model.save()
  copy.units.unshift({ kind: 'track', at, style })
  const visit = town(copy, cast)
  return { model: visit, trains: [visit.units[0]] }
}
