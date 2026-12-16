// Bits are saved per town, so keep these in order. Only finished buildings
// count. Players choose when to collect a prize, including in older towns.
/** @typedef {{people:number, land:number, stats:{places:Set<string>, roster:Array<{home:number, job:number,play:number}>}}} Town */
/** @type {Array<[string, string, string, number, number, (town:Town)=>number]>} */
const goals = [
  ['pond', 'Duck club', 'Finish a duck pond', 1, 20, (t) => (t.stats.places.has('pond') ? 1 : 0)],
  ['home', 'Welcome', 'Bring six neighbours to town', 6, 35, (t) => t.people],
  [
    'carousel',
    'Funfair',
    'Build a carousel and a big wheel',
    2,
    60,
    (t) => Number(t.stats.places.has('carousel')) + Number(t.stats.places.has('wheel')),
  ],
  ['land', 'Explorer', 'Buy two extra districts', 2, 90, (t) => t.land],
  [
    'observatory',
    'Stargazer',
    'Finish an observatory',
    1,
    75,
    (t) => (t.stats.places.has('observatory') ? 1 : 0),
  ],
  [
    'goals',
    'Mayor',
    'Give all 19 neighbours a bed, job and fun',
    19,
    250,
    (t) => t.stats.roster.filter((w) => w.home >= 0 && w.job >= 0 && w.play >= 0).length,
  ],
]
export function cityGoals(town, earned) {
  return goals.map(([icon, title, hint, target, reward, count], i) => {
    const progress = Math.min(target, count(town))
    const claimed = !!(earned & (1 << i))
    return {
      id: 'award-' + icon,
      title,
      hint,
      reward,
      progress,
      target,
      claimed,
      ready: !claimed && progress === target,
    }
  })
}
