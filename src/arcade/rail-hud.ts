const glyph: Record<string, string> = {
  doors: 'M4 5h16v14H4z M12 5v14 M9 12H2m0 0 3-3m-3 3 3 3m10-3h7m0 0-3-3m3 3-3 3',
  view: 'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  stand: 'M14 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M7 12l4-3 4 3 4 1M12 9l-2 6 5 2 1 5M10 15l-4 6',
  sit: 'M5 4v11h14v6M6 16v5M9 12h10M9 5v4',
  drive: 'M4 17V6q0-4 8-4t8 4v11H4z M4 10h16M12 3v7M7 14h1m8 0h1M8 17l-4 5m12-5 4 5M6 20h12',
  board: 'M13 4h7v16h-7M2 12h13m-5-5 5 5-5 5',
  options: 'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h5m4 0h9M8 4v4h4V4zm6 6v4h4v-4zm-6 6v4h4v-4z',
  pilot: 'M12 2v4M4 6h16v13H4z M9 11v2m6-2v2M9 16h6M1 10v5m22-5v5',
  dock: 'M12 2v20M2 12h20M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
}
export function railButton(el: HTMLButtonElement, key: string, label: string) {
  el.replaceChildren()
  if (glyph[key]) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    const path = document.createElementNS(svg.namespaceURI, 'path')
    path.setAttribute('d', glyph[key])
    svg.append(path)
    el.append(svg)
  }
  el.append(label)
  if (key === 'cheats') el.setAttribute('aria-expanded', String(label.includes('▾')))
}

export const todo = [
  'Add Underground and Skyrail routes',
  'Connect railways built in City',
  'Expand the depot and train upgrades',
  'Add signals and train separation',
  'Check comfort on Quest hardware',
]

export function railHud() {
  const el = document.createElement('div')
  el.id = 'rail-hud'
  el.innerHTML = `
    <div id="rail-wallet"><b aria-hidden="true">★</b><output></output></div>
    <div id="rail-speed"><strong></strong><span>mph</span><b aria-label="Speed limit"></b></div>
    <div id="rail-tips"></div>
    <aside id="rail-todo" hidden><strong>Rail · To do</strong><ul></ul></aside>
    <div id="rail-aim" hidden></div>`
  document.body.append(el)
  const wallet = el.querySelector('output')!
  const speed = el.querySelector('#rail-speed strong')!
  const limit = el.querySelector('#rail-speed b')!
  const tips = el.querySelector('#rail-tips')!
  const aim = el.querySelector<HTMLElement>('#rail-aim')!
  const list = el.querySelector('aside')!
  for (const text of todo) {
    const item = document.createElement('li')
    item.textContent = text
    list.querySelector('ul')!.append(item)
  }
  const write = (node: Element, value: string) => {
    if (node.textContent !== value) node.textContent = value
  }
  return {
    update(mode: string, amount: number, mph: number, max: number, hint: string, cheats: boolean, pad: boolean) {
      write(wallet, '£' + amount.toLocaleString('en-GB'))
      write(speed, String(mph))
      write(limit, String(max))
      write(tips, hint)
      list.hidden = !cheats
      aim.hidden = !pad
      el.classList.toggle('over', mph > max)
      if (el.dataset.mode !== mode) el.dataset.mode = mode
    },
    close: () => el.remove(),
  }
}
