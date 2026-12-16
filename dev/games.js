import { targets } from '../src/targets.mjs'
import { visitors } from '../src/characters/catalog.mjs'
import { packLabels, packs } from '../src/characters/packs.mjs'

// One projection for the menu, game pages and reverse links from profiles and clips.
export const games = Object.entries(targets).map(([id, target]) => {
  const { guide, pack, players = [] } = target
  return {
    id,
    title: guide.title || target.name,
    guide,
    packs: pack === 'equipped' ? Object.keys(packs) : pack ? [pack] : [],
    heroes: visitors.filter((visitor) =>
      players.some((player) => player.toLowerCase() === visitor.id),
    ),
    visitors: guide.visitors ? visitors : [],
    animations: guide.animations || [],
  }
})
const launcher = games.find((game) => game.id === 'all')
const modes = games.filter((game) => game !== launcher)
launcher.packs = [...new Set(modes.flatMap((game) => game.packs))]
launcher.visitors = [...new Set(modes.flatMap((game) => [...game.visitors, ...game.heroes]))]
launcher.animations = modes.some((game) => game.animations === 'catalogue')
  ? 'catalogue'
  : [...new Set(modes.flatMap((game) => game.animations))]

export function gamePage(node, game, { builds, date, element, size }) {
  const { id, title, guide, packs, animations, visitors, heroes } = game
  const { kind, intro, detail, source, test } = guide
  const link = (text, href) => Object.assign(element('a', text), { href })
  const hero = element('article', '', 'game-intro')
  const copy = element('div')
  copy.append(
    element('small', kind),
    element('h1', title),
    element('p', intro),
    element('p', detail),
  )
  const build = element('button', 'Get ZIP command →', 'primary')
  build.onclick = () => {
    document.querySelector('#targets input[value="' + id + '"]').checked = true
    document.getElementById('release').dispatchEvent(new Event('input'))
    location.hash = 'builds'
  }
  copy.append(build)
  hero.append(
    document.querySelector('#shelf a[href="#game/' + id + '"] .art').cloneNode(true),
    copy,
  )
  const grid = element('div', '', 'game-info')
  function panel(title, ...content) {
    const article = element('article')
    article.append(element('h2', title), ...content)
    grid.append(article)
  }
  panel(
    'Character packs',
    ...packs.map((key) => link(packLabels[key] + ' →', '#characters/' + key)),
  )
  panel(
    'Development',
    element('code', 'src/' + source),
    element('code', 'npm run test:' + test),
    link('Performance results →', '#performance'),
  )
  if (animations === 'catalogue') panel('Animations', link('Animation catalogue →', '#animations'))
  else if (animations.length)
    panel('Animations', ...animations.map((name) => link(name, '#animations/' + name)))
  const profile = (visitor) => link(visitor.name, '#visitors/' + visitor.id)
  if (visitors.length) panel('Visitors', ...visitors.map(profile))
  if (heroes.length) panel('Playable heroes', ...heroes.map(profile))
  const related = modes.filter((other) => other.id === guide.parent || other.guide.parent === id)
  if (related.length)
    panel('Related game', ...related.map((other) => link(other.title + ' →', '#game/' + other.id)))
  const list = element('div')
  list.id = 'recent-builds'
  node.replaceChildren(hero, grid, element('h2', 'Recent builds'), list)
  recentBuilds(list, id, { builds, date, element, size })
}

export function recentBuilds(list, id, { builds, date, element, size }) {
  list.replaceChildren()
  const rows = builds.filter((row) => row.target === id)
  if (!rows.length) list.append(element('p', 'No local builds yet.'))
  for (const row of rows.slice(0, 5)) {
    const entry = element('div', '', 'record')
    entry.append(
      element('b', row.version),
      element(
        'code',
        row.branch + ' · ' + row.commit.slice(0, 7) + (row.dirty ? ' · uncommitted edits' : ''),
      ),
      element('small', date(row.built) + ' · ' + size(row.bytes)),
      element('small', row.uploaded ? 'Marked uploaded ' + date(row.uploaded) : 'Built locally'),
    )
    list.append(entry)
  }
}
