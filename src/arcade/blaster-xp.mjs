// The original Blaster's orbs and increasing level costs are per run.
// These are separate from the permanent card rank on the profile.
export const xpValues = [0, 10, 25, 100]
export const orbSlots = 14
export const heartPrice = 10
export const xpGoal = (level) => Math.floor(100 * 1.5 ** (level - 1))

export function rollOrb(night, roll = Math.random()) {
  if (roll < (night ? 0.1 : 0.05)) return 3
  if (roll < (night ? 0.45 : 0.25)) return 2
  return 1
}

export function runProgress() {
  let xp = 0,
    level = 1,
    chords = 0,
    tempo = 0,
    hearts = 0,
    boots = 0,
    collected = 0
  return {
    get level() {
      return level
    },
    get xp() {
      return xp
    },
    get goal() {
      return xpGoal(level)
    },
    get chords() {
      return chords
    },
    get tempo() {
      return tempo
    },
    get boots() {
      return boots
    },
    get collected() {
      return collected
    },
    get points() {
      return level - 1 - chords - tempo - hearts - boots
    },
    collect(type) {
      if (!xpValues[type]) return
      xp += xpValues[type]
      collected++
      while (xp >= xpGoal(level)) {
        xp -= xpGoal(level)
        level++
      }
    },
    spend(key) {
      if (this.points <= 0) return false
      if (key === 'chord') chords++
      else if (key === 'tempo') tempo++
      else if (key === 'heart') hearts++
      else if (key === 'boots') boots++
      else return false
      return true
    },
    pack: () => [level, xp, chords, tempo, hearts, collected, boots],
    apply(data, index) {
      level = data[index++]
      xp = data[index++]
      chords = data[index++]
      tempo = data[index++]
      hearts = data[index++]
      collected = data[index++]
      boots = data[index]
    },
  }
}
