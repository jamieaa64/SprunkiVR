import type { Button } from './common'
import type { network } from './valley.mjs'

type Network = ReturnType<typeof network>
type Line = keyof Network
const types: { key: string; name: string; lines: Line[] }[] = [
  { key: 'type-trains', name: 'Trains', lines: ['valley', 'distance', 'seaside'] },
  { key: 'type-underground', name: 'Underground', lines: ['underground', 'newyork'] },
  { key: 'type-metro', name: 'City Metro', lines: ['metro'] },
  { key: 'type-skyrail', name: 'Skyline Monorail', lines: ['skyrail'] },
]

// Only the last step is a travel request. Browsing is local even in a room.
export function stationPicker(network: Network, locked: (line: Line) => boolean) {
  let line: Line = 'valley'
  let step: 'type' | 'route' | 'stop' = 'type'
  const group = () => types.find(type => type.lines.includes(line))!
  const name = (id: Line) => id === 'underground' ? 'Cavern Line' : id === 'newyork' ? 'New York' : network[id].line.name
  return {
    open(current: Line) {
      line = current
      step = 'type'
    },
    title(vr: boolean) {
      if (vr && step === 'type') return 'Choose a railway'
      if (vr && step === 'route') return group().name + ' · Choose a route'
      return name(line) + (locked(line) ? ' · Locked' : ' · Choose a station')
    },
    controls(vr: boolean, current: Line, here: number) {
      const list: Button[] = []
      const type = group()
      // Keep all three levels together on screen. The narrower tracked
      // strip shows one level at a time, with room to aim at each stop.
      if (!vr || step === 'type')
        for (const entry of types) list.push([entry.key, entry.name, type === entry])
      if (!vr || step === 'route')
        for (const id of type.lines) list.push(['tab-' + id, (locked(id) ? '🔒 ' : '') + name(id), id === line])
      if (!vr || step === 'stop') {
        if (locked(line)) list.push(['routeDepot', 'View trains'])
        else network[line].line.stations.forEach((station, i) => list.push([line + i, station, current === line && here === i]))
      }
      list.push(['back', 'Back'])
      return list
    },
    choose(key: string, vr: boolean, current: Line, depot: (line: Line) => void, travel: (stop: string) => void) {
      if (vr && key === 'back' && step !== 'type') {
        step = step === 'stop' && group().lines.length > 1 ? 'route' : 'type'
        return true
      }
      const type = types.find(entry => entry.key === key)
      if (type) {
        if (!type.lines.includes(line)) {
          line = type.lines.includes(current) ? current : type.lines.find(id => !locked(id)) ?? type.lines[0]
        }
        step = type.lines.length > 1 ? 'route' : 'stop'
        return true
      }
      const route = group().lines.find(id => key === 'tab-' + id)
      if (route) {
        if (locked(route)) depot(route)
        else {
          line = route
          step = 'stop'
        }
        return true
      }
      if (key === 'routeDepot' && locked(line)) {
        depot(line)
        return true
      }
      if (!locked(line) && network[line].line.stations.some((_, i) => key === line + i)) {
        travel(key)
        return true
      }
      return false
    },
  }
}
