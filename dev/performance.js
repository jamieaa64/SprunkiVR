import { targets } from '../src/targets.mjs'

const median = (numbers) => numbers.sort((a, b) => a - b)[Math.floor(numbers.length / 2)]
const ms = (value) => value + ' ms'
const name = (id) => targets[id]?.name ?? 'Picker'
const moves = {
  underground: 'Rail · Underground',
  metro: 'Rail · City Metro',
  skyrail: 'Rail · Skyrail',
  valley: 'Rail · Valley Line',
  reunion: 'Hop · Friends Meadow',
  'next-act': 'Hop · Robot Works',
}

export function performanceTab({ api, fail, element, byId, sourceLabel, date, size, writable }) {
  const run = byId('run-tests'),
    status = byId('test-status'),
    runs = byId('runs')
  function table(id, headings, rows) {
    const table = element('table')
    for (const [i, cells] of [headings, ...rows].entries()) {
      const row = element('tr')
      cells.forEach((cell, j) => row.append(element(i && j ? 'td' : 'th', cell)))
      table.append(row)
    }
    byId(id).replaceChildren(table)
  }
  function display(report, previous) {
    const { chrome, samples, elapsed } = report
    byId('test-machine').textContent =
      'Chrome ' + chrome.split('.')[0] + ' · ' + Math.round(elapsed / 1000) + ' s · Local build'
    const pickers = samples.filter((row) => row.id === 'launcher')
    const first = pickers[0],
      last = pickers.at(-1)
    const cards = byId('metrics')
    cards.replaceChildren()
    for (const [label, value, before] of [
      ['Picker ready', ms(first.ms), previous && ms(previous.samples[0].ms)],
      ['Initial download', size(first.bytes), previous && size(previous.samples[0].bytes)],
      ['Final heap', size(last.heap), previous && size(previous.samples.at(-1).heap)],
      ['Music retained', size(last.pcm), previous && size(previous.samples.at(-1).pcm)],
    ]) {
      const card = element('article')
      card.append(element('small', label), element('strong', value))
      if (previous)
        card.append(element('small', previous.source.commit.slice(0, 7) + ' · ' + before))
      cards.append(card)
    }
    const chart = byId('heap-chart')
    chart.replaceChildren()
    const max = Math.max(...pickers.map((row) => row.heap))
    for (const row of pickers) {
      const col = element('div')
      const bar = element('i')
      bar.style.height = (65 * row.heap) / max + '%'
      col.title = (row.cycle ? 'Round ' + row.cycle : 'Start') + ' · ' + size(row.heap)
      col.append(
        element('small', (row.heap / 1e6).toFixed(1), 'value'),
        bar,
        element('small', row.cycle || 'Start'),
      )
      chart.append(col)
    }
    const resources = (row) => [
      size(row.heap),
      row.backing == null ? '—' : size(row.backing),
      row.listeners ?? '—',
      row.geometries,
      row.textures,
      size(row.pcm),
      row.voices,
    ]
    table(
      'returns',
      ['Picker', 'Heap', 'Buffer storage', 'Listeners', 'Geometries', 'Textures', 'Music', 'Voices'],
      [
        ['Start', ...resources(first)],
        ['Round 1', ...resources(pickers[1])],
        ['Round ' + last.cycle, ...resources(last)],
        ...(previous
          ? [
              [
                'Prior run · ' + previous.source.commit.slice(0, 7),
                ...resources(previous.samples.at(-1)),
              ],
            ]
          : []),
      ],
    )
    const games = samples.filter((row) => row.cycle === 1 && row.id !== 'launcher')
    table(
      'frame-gaps',
      ['Game', 'Entry peak', 'Entry misses', 'Typical frame', 'Peak frame', 'Play misses'],
      games.map(({ id }) => {
        const rows = samples.filter(row => row.id === id)
        const peak = key => rows[0][key] == null ? '—' : ms(Math.max(...rows.map(row => row[key])))
        const total = key => rows[0][key] == null ? '—' : rows.reduce((n, row) => n + row[key], 0)
        return [
          name(id), peak('entryWorst'), total('entryMissed'),
          ms(median(rows.map(row => row.frame))), peak('worst'), total('missed'),
        ]
      }),
    )
    byId('frame-note').textContent = report.interval
      ? 'Estimated missed refreshes across all visits at the picker’s measured ' +
        report.interval.toFixed(1) + ' ms interval. Entry includes loading. Play samples 30 frames per visit. ' +
        'Chrome callback gaps can include other work on this computer. Check the headset separately.'
      : 'This earlier report recorded typical frames only.'
    const transitions = report.transitions ?? []
    byId('transitions').hidden = !transitions.length
    table(
      'transition-gaps',
      ['Destination', 'First peak', 'First arrival', 'Repeat peak', 'Repeat arrival', 'Misses'],
      transitions.filter(row => row.pass === 1).map(first => {
        const repeat = transitions.find(row => row.id === first.id && row.pass === 2)
        return [
          moves[first.id] ?? first.id,
          ms(first.worst), ms(first.handoff), ms(repeat.worst), ms(repeat.handoff),
          first.missed + repeat.missed,
        ]
      }),
    )
    table(
      'breakdown',
      ['Game', 'First', 'Return', 'Download', 'Requests', 'Draws', 'Triangles', 'Music'],
      games.map((row) => {
        const rows = samples.filter((other) => other.id === row.id)
        const typical = (key) => median(rows.map((sample) => sample[key]))
        return [
          name(row.id),
          ms(row.ms),
          ms(median(rows.slice(1).map((sample) => sample.ms))),
          size(row.bytes),
          row.requests,
          typical('draws'),
          typical('triangles').toLocaleString(),
          size(Math.max(...rows.map((sample) => sample.pcm))),
        ]
      }),
    )
  }

  let timer,
    loading = false
  async function update(start = false) {
    if (loading) return
    clearTimeout(timer)
    loading = run.disabled = true
    try {
      const { progress, error, reports } = await api('performance', start ? {} : undefined)
      status.textContent = progress || error || (!writable() ? 'Start tests on the Mac.' : '')
      status.classList.toggle('running', !!progress)
      if (progress) {
        timer = setTimeout(() => update(), 1000)
        return
      }
      byId('results').hidden = !reports.length
      if (!reports.length && !error) status.textContent ||= 'Your first run will appear here.'
      runs.replaceChildren(
        ...reports.map((report) =>
          element('option', date(report.started) + ' · ' + sourceLabel(report.source)),
        ),
      )
      runs.onchange = () => display(reports[runs.selectedIndex], reports[runs.selectedIndex + 1])
      if (reports.length) runs.onchange()
    } catch (error) {
      status.classList.remove('running')
      status.textContent = ''
      fail(error)
    } finally {
      loading = false
      run.disabled = !writable() || status.classList.contains('running')
    }
  }
  run.onclick = () => update(true)
  return update
}
