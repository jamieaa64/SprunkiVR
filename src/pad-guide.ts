import type { Mode } from './arcade/common'
import { deckKeys, type Profile } from './deck-input'
import './pad-guide.css'

// The drawing and the action tags share the browser's standard button indices.
// Stick clicks are separate from stick movement, just like on the controller.
const keys = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', '↑', '↓', '←', '→']
const tags = [
  ['LS', 'D-pad', '1', '2', 'LT', 'LB', 'LB/RB', 'LT/RT', 'L3', 'Menu'],
  ['RS', 'R3', 'RT', 'RB', 'A', 'B', 'X', 'Y'],
] as const
type Labels = Partial<Record<typeof tags[number][number], string>>
const navigation = {
  LS: 'Navigate', 'D-pad': 'Navigate', A: 'Select', B: 'Back', RS: 'Cursor', 'LB/RB': 'Cycle', 'LT/RT': 'Scroll',
}
const stage = {
  LS: 'Move', L3: 'Reset view', 'D-pad': 'Choose', A: 'Select', RT: 'Drag',
  X: 'Shuffle', Y: 'Names', B: 'Games', 'LB/RB': 'Cycle',
}

// Keep action names out of the frame loop. Resolve camera-dependent labels
// when opening the guide, so switching modes always shows the current action.
const layouts = {
  menu: navigation,
  depot: { ...navigation, LS: 'Rotate' },
  stage,
  dino: { ...stage, Y: 'Sound' },
  counter: { RS: 'Cursor', A: 'Use tool', RT: 'Draw or drag', B: 'Leave' },
  simon: { LS: 'Navigate', 'D-pad': 'Letters', A: 'Select', X: 'Delete', Y: 'Go!', B: 'Games', RS: 'Cursor', 'LB/RB': 'Cycle' },
  train: { LS: 'Look', A: 'Select', X: 'Stop', Y: 'Forward', 'LB/RB': 'Tools', B: 'Leave' },
  hop: { LS: 'Run / ↓ Dive', 'D-pad': 'Run / ↓ Dive', A: 'Jump / use gear', B: 'Pause / resume', RS: 'Cursor', Menu: 'Settings' },
  blaster: {
    LS: 'Move', RS: 'Aim', A: 'Select', RT: 'Fire', X: 'Nearest target',
    Y: 'Auto fire', B: 'Pause / resume', 'D-pad': 'Tools',
  },
  chess: {
    LS: 'Pan', 'D-pad': 'Square', A: 'Select', B: 'Cancel', X: 'Settings',
    Y: 'Undo', RT: 'Drag', 'LB/RB': 'Zoom', L3: 'Reset view',
  },
  city: { LS: 'Pan', 'D-pad': 'Tools', A: 'Use', RT: 'Drag or hold', B: 'Build', 'LB/RB': 'Zoom', L3: 'Reset view' },
  room: { LS: 'Move', A: 'Use', RT: 'Drag', B: 'Leave', 'LB/RB': 'Tools' },
  rail: {
    LS: 'Walk / shift', L3: 'Jump', A: 'Use', B: 'Back', X: 'Doors', Y: 'Autopilot',
    LT: 'Horn', RT: 'Drag', 'LB/RB': 'Tools', Menu: 'Settings',
  },
} satisfies Record<string, Labels>
export type Layout = keyof typeof layouts
const maskFor = (key: string) => {
  if (key === 'D-pad') return 15 << 12
  if (key === '1' || key === '2') return 1 << (23 + Number(key))
  if (key === 'LS') return 1 << 17
  if (key === 'RS') return 1 << 18
  return key.split('/').reduce((mask, part) => mask | (1 << keys.indexOf(part)), 0)
}

const titles: Record<Mode, string> = {
  vanilla: 'Vanilla', dino: 'Dinosaur Jam', city: 'Sprunki City', hop: 'Sprunki Jump',
  rail: 'Sprunki Rail', simon: 'Simon Says', studio: 'Simon Says', chess: 'Sprunki Chess',
  blaster: 'Sprunki Blaster', bakery: 'Bakery',
}

const bindings: Partial<Record<keyof Labels, string>> = {
  LS: 'WASD', RS: 'Mouse', L3: 'Shift', R3: 'K', 'D-pad': '↑↓←→',
  A: 'Space', B: 'E', X: 'R', Y: 'F', Menu: 'Esc',
  LB: 'Wheel ↓', RB: 'Wheel ↑', 'LB/RB': 'Wheel', LT: 'RMB', RT: 'LMB',
}

export function padGuide(deck: { readonly enabled: boolean; readonly profile: Profile; select(profile: Profile): void }) {
  const guide = document.createElement('dialog')
  guide.id = 'pad-guide'
  guide.setAttribute('aria-labelledby', 'pad-title')
  guide.innerHTML = `
    <div class="pad-layout" role="group" aria-label="Input layout">
      <button id="pad-native">Xbox</button>
      <button id="pad-handheld">Deck · Gamepad</button>
      <button id="pad-deck">Deck · WASD</button>
    </div>
    <h2 id="pad-title"></h2>
    <div class="pad-map">
      <div class="pad-tags"></div>
      <svg viewBox="0 0 500 360" aria-hidden="true" fill="#253551" stroke="#15203e" stroke-width="6" stroke-linejoin="round">
        <defs>
          <linearGradient id="pad-shell" x2="0" y2="1">
            <stop stop-color="#fffef1"/><stop offset="1" stop-color="#c5ddff"/>
          </linearGradient>
          <g id="pad-stick">
            <circle r="45" fill="#9eb4d6"/>
            <circle r="36"/>
            <circle r="29" fill="#4b5d81"/>
            <path d="M-19 -8 Q-8 -25 12 -16" fill="none" stroke="#8396b5" stroke-width="5" stroke-linecap="round"/>
          </g>
        </defs>
        <g class="handheld">
          <rect data-input="6" x="49" y="49" width="53" height="48" rx="14"/>
          <rect data-input="7" x="398" y="49" width="53" height="48" rx="14"/>
          <rect data-input="4" x="36" y="66" width="80" height="36" rx="15" fill="#9082f4"/>
          <rect data-input="5" x="384" y="66" width="80" height="36" rx="15" fill="#9082f4"/>
          <rect x="9" y="83" width="482" height="220" rx="55" fill="url(#pad-shell)" stroke-width="8"/>
          <rect x="131" y="94" width="238" height="197" rx="15"/>
          <rect x="141" y="108" width="218" height="169" rx="9" fill="#17173e" stroke="#51448d"/>
          <g text-anchor="middle" stroke="none" fill="#91f6e7">
            <text x="250" y="165" font-size="17" letter-spacing="2">LIVE INPUT</text>
            <text id="deck-keys" x="250" y="210" fill="#ffe266" font-size="30"></text>
          </g>
          <rect x="43" y="201" width="66" height="62" rx="12" fill="#62769c"/>
          <g class="deck-numbers" fill="#fff" stroke="none" font-size="17" text-anchor="middle">
            <text x="76" y="223" data-input="24">1</text>
            <text x="95" y="238" data-input="25">2</text>
            <text x="76" y="254" data-input="26">3</text>
            <text x="57" y="238" data-input="27">4</text>
          </g>
          <rect x="391" y="201" width="66" height="62" rx="12" fill="#62769c" data-input="18"/>
          <circle cx="107" cy="104" r="11" data-input="8"/>
          <circle cx="393" cy="104" r="11" data-input="9"/>
          <path d="M387 100h12m-12 4h12m-12 4h12M101 100h7v5h-7zm4 3h7v5h-7z" stroke="#fff" fill="none" stroke-width="2"/>
        </g>
        <g class="xbox">
          <path data-input="6" d="M101 72 Q99 16 128 15 H154 Q171 15 171 64Z"/>
          <path data-input="7" d="M399 72 Q401 16 372 15 H346 Q329 15 329 64Z"/>
          <path data-input="4" d="M64 105 Q72 43 125 43 H185 L196 80Z" fill="#8f81f1"/>
          <path data-input="5" d="M436 105 Q428 43 375 43 H315 L304 80Z" fill="#8f81f1"/>
          <path fill="url(#pad-shell)" stroke-width="8" d="M129 64 Q250 82 371 64 Q422 61 445 129
            C463 188 515 342 443 343 Q417 345 358 260 Q343 242 319 242 H181 Q157 242 142 260
            Q83 345 57 343 C-15 342 37 188 55 129 Q78 61 129 64Z"/>
          <path d="M39 254 Q24 333 64 318 Q80 311 98 282 M461 254 Q476 333 436 318 Q420 311 402 282"
            stroke="#9082f4" fill="none" stroke-width="12" stroke-linecap="round"/>
          <circle cx="250" cy="105" r="22" fill="#ffdc56"/>
          <path d="M242 100v2m16 -2v2m-15 9q7 8 14 0" stroke-width="4" stroke-linecap="round" fill="none"/>
          <circle cx="212" cy="144" r="14" data-input="8"/>
          <circle cx="288" cy="144" r="14" data-input="9"/>
          <path d="M281 139h14m-14 5h14m-14 5h14m-91 -10h9v8h-9zm5 4h9v8h-9z" stroke="#fff" fill="none" stroke-width="2"/>
        </g>
        <g class="pad-left" transform="translate(120 141)"><use href="#pad-stick" data-input="10"/></g>
        <g class="pad-right" transform="translate(309 212)"><use href="#pad-stick" data-input="11"/></g>
        <g class="pad-arrows">
          <circle cx="191" cy="212" r="45" fill="#9eb4d6"/>
          <path d="M178 178h26v21h21v26h-21v21h-26v-21h-21v-26h21Z"/>
          <g fill="#869bbb" stroke="none">
            <path data-input="12" d="M183 196v-13h16v13Z"/>
            <path data-input="13" d="M183 228v13h16v-13Z"/>
            <path data-input="14" d="M175 204h-13v16h13Z"/>
            <path data-input="15" d="M207 204h13v16h-13Z"/>
        </g>
        </g>
        <g class="pad-face">
          ${[[380, 181], [420, 141], [340, 141], [380, 101]].map(([x, y], i) =>
            '<circle cx="' + x + '" cy="' + y + '" r="21" data-input="' + i + '" fill="var(--' + keys[i] + ')"/>' +
            '<text x="' + x + '" y="' + (y + 8) + '" stroke="none" text-anchor="middle" font-size="25">' + keys[i] + '</text>').join('')}
        </g>
      </svg>
      <div class="pad-tags"></div>
    </div>
    <p id="pad-status"></p>
    <div class="pad-actions">
      <button id="pad-resume"><b>View</b> Back</button>
      <button id="pad-games">Hold <b>Menu</b> for Games</button>
    </div>`
  document.body.append(guide)
  const native = guide.querySelector<HTMLButtonElement>('#pad-native')!
  const handheld = guide.querySelector<HTMLButtonElement>('#pad-handheld')!
  const mapped = guide.querySelector<HTMLButtonElement>('#pad-deck')!
  const status = guide.querySelector<HTMLParagraphElement>('#pad-status')!
  const title = guide.querySelector('h2')!
  const display = guide.querySelector<SVGTextElement>('#deck-keys')!
  const inputs = [...guide.querySelectorAll<SVGElement>('[data-input]')]
  const resume = guide.querySelector<HTMLButtonElement>('#pad-resume')!
  const games = guide.querySelector<HTMLButtonElement>('#pad-games')!
  const lamps = new Map<HTMLElement, number>()
  let previous = -1
  let redraw = () => {}
  let drawn: Profile
  native.onclick = () => { deck.select('xbox'); redraw() }
  handheld.onclick = () => { deck.select('gamepad'); redraw() }
  mapped.onclick = () => { deck.select('wasd'); redraw() }
  guide.oncontextmenu = e => { if (deck.enabled) e.preventDefault() }
  function back() { guide.close() }
  resume.onclick = back
  games.onclick = () => {
    back()
    document.getElementById('games')!.click()
  }
  return {
    get open() { return guide.open },
    back,
    show(mode: Mode, picker: boolean, layout: Layout, canLook: boolean, look: boolean, fork: boolean) {
      title.textContent = picker ? 'Game library' : layout === 'counter' ? 'Food counter' :
        document.body.hasAttribute('data-deluxe') ? 'OC Deluxe' : titles[mode]
      games.hidden = picker
      redraw = () => {
        drawn = deck.profile
        guide.classList.toggle('deck', drawn !== 'xbox')
        guide.classList.toggle('mapped', deck.enabled)
        native.ariaPressed = String(drawn === 'xbox')
        handheld.ariaPressed = String(drawn === 'gamepad')
        mapped.ariaPressed = String(deck.enabled)
        lamps.clear()
        previous = -1
        games.style.removeProperty('--progress')
        const labels: Labels = { ...layouts[layout] }
        if (!picker) labels.Menu ??= layout === 'blaster' ? 'Start / pause' : 'Settings'
        if (fork) {
          delete labels['LB/RB']
          labels.LB = 'Left route'
          labels.RB = 'Right route'
        }
        if (canLook) {
          labels.R3 = 'Switch mode'
          labels.RS = look ? 'Look' : 'Cursor'
          if (layout === 'rail' && look) labels.RT = 'Camera'
        }
        if (deck.enabled) {
          delete labels['LT/RT']
          if (canLook) labels.LT = 'Alt. look'
          if (layout === 'rail') {
            labels['1'] = 'Horn'
            labels['2'] = 'Camera'
            labels.RT = 'Use target'
          }
          labels.RT ??= 'Click'
          if (layout === 'menu' || layout === 'depot' || layout === 'simon') labels['LB/RB'] = 'Scroll'
        }
        guide.querySelectorAll('.pad-tags').forEach((side, index) => {
          side.replaceChildren()
          for (const key of tags[index]) {
            const action = labels[key]
            if (!action) continue
            const row = document.createElement('div')
            const cap = document.createElement('b')
            cap.textContent = key
            cap.dataset.key = key
            row.append(cap, action)
            const binding = deck.enabled && bindings[key]
            if (binding) {
              const hint = document.createElement('kbd')
              hint.textContent = binding
              row.append(hint)
            }
            side.append(row)
            lamps.set(row, maskFor(key))
          }
        })
      }
      redraw()
      resume.autofocus = true
      guide.showModal()
    },
    progress(fraction: number) {
      games.style.setProperty('--progress', fraction * 100 + '%')
    },
    test(bits: number, x: number, y: number, rx: number, ry: number, connection: string) {
      if (drawn !== deck.profile) redraw()
      const message = deck.enabled
        ? 'Steam Input · Set Right Stick Click to K for R3 · View = Tab'
        : drawn === 'gamepad' && connection.startsWith('No gamepad')
          ? 'Choose a Gamepad layout in Steam Input and press A, or try Deck · WASD.'
          : connection
      if (status.textContent !== message) status.textContent = message
      if (x || y) bits |= 1 << 17
      if (rx || ry) bits |= 1 << 18
      if (previous === bits) return
      previous = bits
      if (drawn !== 'xbox') {
        const text = deck.enabled ? deckKeys(bits) :
          keys.filter((_, i) => bits & (1 << i)).join(' + ') ||
          (x || y ? 'LS' : rx || ry ? 'RS' : 'Try a button')
        display.textContent = text
        display.setAttribute('font-size', String(Math.min(30, 330 / text.length)))
      }
      const lit = bits | ((bits >> 7) & (3 << 10))
      for (const el of inputs) el.classList.toggle('lit', !!(lit & (1 << Number(el.dataset.input))))
      for (const [row, mask] of lamps) row.classList.toggle('lit', !!(bits & mask))
    },
  }
}
