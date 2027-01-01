// Compact station IDs are line * 2 + terminus. Poses and food slots are
// transient. No drawings, saved recipes, prices or profile IDs cross the room.
const tuple = (v, n) => Array.isArray(v) && v.length === n
const num = (v, min, max) => Number.isFinite(v) && v >= min && v <= max
const int = (v, max) => Number.isInteger(v) && num(v, 0, max)
const id = v => Number.isSafeInteger(v) && v !== 0
const xyz = (a, n) => tuple(a, 3) && a.every(v => num(v, -n, n))
const position = a => num(a[0], -11, 11) && num(a[1], -4, 12) && num(a[2], -Math.PI, Math.PI)

export function hallMessage(kind, data, host) {
  if (!Array.isArray(data) || !int(data[0], 13)) return false
  if (host) {
    if (kind !== 'hallState' || !tuple(data, 6)) return false
    const [, ack, pose, food, crew, credit] = data
    if (!int(ack, 1e9) || !int(credit, 1e6) ||
        !(tuple(pose, 0) || (tuple(pose, 1) && pose[0] === 1) || (tuple(pose, 3) && position(pose))) ||
        !tuple(food, 6) || !tuple(crew, 2)) return false
    const owners = new Set(), ids = new Set()
    for (const item of food) {
      if (tuple(item, 0)) continue
      if (!tuple(item, 10)) return false
      const [key, style, owner, x, y, z, angle, size, status, shape] = item
      if (!id(key) || ids.has(key) || !int(style, 5) || !int(owner, 2) || (owner && owners.has(owner)) ||
          !num(x, -14, 14) || !num(y, -2, 12) || !num(z, -7, 16) || !num(angle, -100, 100) ||
          !num(size, 0, 0.3) || !int(status, 11) || (owner && status) || !int(shape, style >= 3 ? 0 : 4)) return false
      ids.add(key)
      owners.add(owner)
    }
    return crew.every(a => tuple(a, 0) || (tuple(a, 5) && position(a) && num(a[3], 0, 0.2) && num(a[4], 0, 1)))
  }
  if (kind === 'hallInput') {
    // Guest sends bounded steps, a known counter shortcut and a hand offset.
    return tuple(data, 1) || (tuple(data, 7) && int(data[1], 4) && num(data[2], -1, 1) && num(data[3], -1, 1)
      && num(data[4], -Math.PI, Math.PI) && (tuple(data[5], 0) || xyz(data[5], 1.6)) && typeof data[6] === 'boolean')
  }
  if (kind !== 'hallAction' || !int(data[1], 1e9) || !data[1]) return false
  switch (data[2]) {
    case 'serve': return tuple(data, 3)
    case 'order': return tuple(data, 6) && int(data[3], 5) && int(data[4], 5) && int(data[5], data[4] >= 3 ? 0 : 4)
    case 'lift': return tuple(data, 5) && int(data[3], 5) && id(data[4])
    case 'release': return tuple(data, 6) && id(data[3]) && int(data[4], 12) && xyz(data[5], 8)
    default: return false
  }
}
