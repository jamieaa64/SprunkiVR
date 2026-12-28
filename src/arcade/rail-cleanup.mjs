// The two visitors beside the counters break off their walk to tidy up.
// A player can still reclaim an item until the helper bends to lift it.
export const bins = [{ x: -3.64, z: 1.52 }, { x: 3.64, z: 1.52 }]
export const graceSeconds = 4
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function cleanup() {
  const crew = bins.map(() => ({ item: null, phase: 'idle', x: 0, z: 0, yaw: 0, time: 0, stride: 0 }))
  function cancel(item) {
    for (const helper of crew) if (helper.item === item) {
      helper.item = null
      helper.phase = 'return'
    }
  }
  return {
    cancel,
    busy(i) { return !!crew[i] && crew[i].phase !== 'idle' },
    reset() {
      for (const helper of crew) {
        helper.item = null
        helper.phase = 'idle'
      }
    },
    update(dt, visitors, loose, discard) {
      for (const [i, helper] of crew.entries()) {
        const node = visitors[i]
        const home = node.position
        // The hall supplies the regular patrol pose before this update.
        node.rotation.x = 0
        if (helper.phase === 'idle') {
          helper.x = home.x
          helper.z = home.z
          helper.yaw = node.rotation.y
        }
        if (!helper.item) {
          let nearest = Infinity
          for (const item of loose) {
            if (item.rest < graceSeconds || crew.some(h => h.item === item)) continue
            const d = distance(helper, item.model.position)
            if (d < nearest) {
              nearest = d
              helper.item = item
              helper.phase = 'approach'
            }
          }
          if (!helper.item && helper.phase === 'idle') continue
        }

        const item = helper.item
        const bin = bins[helper.x < 0 ? 0 : 1]
        const goal = !item ? home : helper.phase === 'carry' ? bin : item.model.position
        const gap = distance(helper, goal)
        const stop = !item ? 0 : helper.phase === 'carry' ? 0.7 : 0.42
        if (helper.phase !== 'lift') {
          const yaw = Math.atan2(goal.x - helper.x, goal.z - helper.z)
          const turn = yaw - helper.yaw
          helper.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 15))
          const step = Math.min(dt * 2.05, Math.max(0, gap - stop))
          helper.x += Math.sin(yaw) * step
          helper.z += Math.cos(yaw) * step
          helper.stride += step * 6
          if (gap <= stop + 0.01) {
            if (!item) { helper.phase = 'idle'; continue }
            if (helper.phase === 'carry') {
              discard(item, bin)
              cancel(item)
            } else {
              helper.phase = 'lift'
              helper.time = 0
              item.carried = true
              item.rest = 0
            }
          }
        }
        const bob = helper.phase === 'lift' ? 0 : 0.056 * Math.abs(Math.sin(helper.stride))
        home.x = helper.x
        home.z = helper.z
        home.y = bob
        node.rotation.y = helper.yaw
        if (helper.phase === 'lift') {
          helper.time += dt
          const t = Math.min(1, helper.time / 0.62)
          node.rotation.x = Math.sin(t * Math.PI) * 0.82
          if (t >= 0.5) item.model.position.y = 0.02 + (t - 0.5) * 1.18
          if (t === 1) helper.phase = 'carry'
        }
        if (helper.phase === 'carry') {
          const p = item.model.position
          p.x = helper.x + Math.sin(helper.yaw) * 0.43
          p.y = 0.61 + bob
          p.z = helper.z + Math.cos(helper.yaw) * 0.43
        }
      }
    },
  }
}
