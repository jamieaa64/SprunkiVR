import { targets } from '../src/targets.mjs'
import { visitors } from '../src/characters/catalog.mjs'
import { greetings } from '../src/characters/actions/social.mjs'

export const packLabels = { sprunki: 'Sprunkis Vanilla', dino: 'Dinosaurs' }
const both = Object.keys(packLabels)
const modes = {
  all: [
    'Full launcher',
    'One library for the two music stages, Simon Says, Blaster, Meadow Hop and City. The decorating counter opens inside City.',
    'The picker owns profiles, parent controls and the VR session. Arcade modules load on selection. The itch.io version is single-player.',
    both,
    'main.ts',
    'startup',
  ],
  vanilla: [
    'Music stage',
    'Arrange up to seven performers on the pads to make a mix. Drop others on the meadow to see them meet.',
    'Enable Phase 2 in parent controls and place Mr Black to switch to the night arrangement. Returning to Games saves your mix.',
    ['sprunki'],
    'performer.ts',
    'browser',
  ],
  dino: [
    'Music stage',
    'Build a dinosaur band and switch between calls, instruments and a blend of both.',
    'The music worker generates two stems per performer. Meteor wakes the moonlit cast when Phase 2 is enabled.',
    ['dino'],
    'dino-audio.mjs',
    'dino',
  ],
  simon: [
    'Command game',
    'Direct Oren or Pinki with short phrases. Join moves with “then” to play a routine.',
    'Try “wave then dance”. The gallery lists exact synonyms separately from optional close matches. Only move IDs travel between players.',
    ['sprunki'],
    'arcade/simon.ts',
    'simon',
  ],
  blaster: [
    'Arcade',
    'Play as E or J, choose a lineup and tag the incoming cast across five waves.',
    'Requires Phase 2 permission. Check saved XP, unlocks and best scores with each pack. Local co-op uses the host’s cast.',
    both,
    'arcade/blaster.ts',
    'blaster',
  ],
  hop: [
    'Platformer',
    'Choose a hero, rescue performers and reach the portal. Each rescued musician joins the moving soundtrack.',
    'Requires Phase 2 permission. In a room both runners must finish. Solo runs keep the best distance on your profile.',
    both,
    'arcade/hop.ts',
    'rescue',
  ],
  city: [
    'Town builder',
    'Plan a town, place homes and jobs, meet residents and visit their rooms.',
    'Open a bakery and tap Help wanted to load decorating. The City save includes land, money, building progress and home choices.',
    both,
    'arcade/city.ts',
    'city',
  ],
  bakery: [
    'Inside City · Standalone',
    'Cut shapes, draw icing and add toppings. Send the finished pastry to the baker.',
    'Inside City the shop remembers three cupcake designs and serves customers. The standalone counter skips the town economy and returns to its own title screen.',
    both,
    'arcade/bakery-game.ts',
    'bakery',
  ],
}

export function gamePage(node, id, { builds, date, element, size }) {
  const [kind, intro, detail, packs, source, test] = modes[id]
  const title = id === 'all' ? 'Full launcher' : targets[id].name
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
  if (id === 'simon' || id === 'all')
    panel('Animations', link('Animation catalogue →', '#animations'))
  if (id === 'vanilla' || id === 'city')
    panel('Animations', ...greetings.map((name) => link(name, '#animations/' + name)))
  if (['all', 'vanilla', 'dino', 'city'].includes(id))
    panel('Visitors', ...visitors.map((visitor) => link(visitor.name, '#visitors/' + visitor.id)))
  if (id === 'blaster' || id === 'hop')
    panel(
      'Playable heroes',
      ...visitors
        .filter((visitor) => visitor.id !== 'little-rex')
        .map((visitor) => link(visitor.name, '#visitors/' + visitor.id)),
    )
  if (id === 'city') panel('Related game', link('Bakery →', '#game/bakery'))
  if (id === 'bakery') panel('Related game', link('Sprunki City →', '#game/city'))
  const list = element('div')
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
  node.replaceChildren(
    link('← All games', '#games'),
    hero,
    grid,
    element('h2', 'Recent builds'),
    list,
  )
}
