import './rail-station-board.css'
import { hasConnection, interchange, labels, lineColours } from './rail-timetable.mjs'

// The four small landscapes are drawn at the size of a destination sign.
// The vehicles face the same way so their silhouettes are easy to compare.
const wheels = (xs: number[], y: number, r: number) => xs.map(x =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#303956" stroke="#172c42" stroke-width="2"/>
   <circle cx="${x}" cy="${y}" r="${r * .55}" fill="#91a6b0"/>`).join('')
const windows = (x: number, y: number, count: number, step: number) =>
  Array.from({ length: count }, (_, i) =>
    `<g transform="translate(${x + i * step} ${y})"><rect width="13" height="13" rx="3" fill="#163247"/>
    <path fill="#94ddeb" d="M2 2h9v7H2z"/><path d="M4 9l5-7h2L6 9" fill="white" opacity=".65"/></g>`).join('')
const skyline = (ink: string) => [39, 57, 45, 66, 53, 46, 56, 38, 63, 47, 59, 52, 41, 54].map((height, i) =>
  `<path fill="${ink}" d="M${i * 15} 82v-${height}h14v${height}Z"/>`).join('')
const track = '<path fill="#354a57" d="M0 72h200v5H0z"/><path fill="#f6f9fa" d="M0 71h200v2H0z"/>'
const art: Record<string, string> = {
  'type-trains': `
    <path fill="#99dcd9" d="M0 0h200v82H0z"/><circle cx="153" cy="24" r="18" fill="#ffeb9b"/>
    <path fill="#54aa86" d="M0 36Q44 9 110 42T200 26V82H0Z"/>
    <path fill="#92c862" d="M0 59Q30 67 112 44T200 45V82H0Z"/>
    <g fill="#fffcdf"><ellipse cx="55" cy="19" rx="10" ry="5"/><circle cx="69" cy="13" r="9"/>
    <ellipse cx="88" cy="8" rx="18" ry="10"/><ellipse cx="115" cy="2" rx="21" ry="8"/></g>
    <path fill="#196454" d="M13 72V60H6L16 26l10 34h-7v12zM175 60l9-32 10 32z"/>
    ${track}
    <g stroke="#142f3d" stroke-width="2.4" stroke-linejoin="round">
      <path d="M36 55h106v10H36zM45 43V30l-3-5h16l-3 5v13z" fill="#39454b"/>
      <rect x="39" y="36" width="75" height="22" rx="7" fill="#118663"/>
      <path d="M46 36h12v22H46q-8 0-8-10t8-12Z" fill="#293749"/>
      <path d="M68 36q0-14 12-6l2 6M106 56V25h33v31" fill="#10735c"/>
      <path d="M102 26q0-5 6-5h30l5 5z" fill="#293749"/>
      <path d="M147 38h27l10 9v14h-37z" fill="#138567"/>
      <path d="M144 38l4-5 9-2 5 2 6-2 7 7" fill="#384156"/>
    </g>
    <path fill="#84dab2" d="M62 39h40v3H62z"/><path fill="#ed5340" d="M30 55h13v6H30z"/>
    <path stroke="#ffda76" stroke-width="2" d="M64 36v19m23-19v19m10-19v19m11-10h28m13 5h30"/>
    ${windows(110,29,2,14)}${wheels([45,55,153,165,177],66,5)}${wheels([74,98,122],61,11)}
    <path stroke="#ffda76" stroke-width="3" stroke-linecap="round" d="M74 64h48"/>
    <circle cx="38" cy="50" r="4" fill="#ffed9a"/>`,
  'type-underground': `
    <path fill="#5c3850" d="M0 0h200v82H0z"/><path fill="#9d5960" d="M0 0h200v9H0z"/>
    <path stroke="#dd8567" stroke-width="5" d="M0 14h200M0 54h200M0 62h200"/>
    <path fill="#382d46" stroke="#ca7962" stroke-width="6" d="M5 74V53a40 40 0 0 1 80 0v21z"/>
    <path stroke="#ffdf90" stroke-linecap="round" stroke-width="5" d="M108 19h29m28 0h27"/>
    ${track}${wheels([53,68,114,131,164,178],65,6)}
    <path fill="#fff8d9" stroke="#23293e" stroke-width="3" d="M32 65V47q0-20 19-20h89q7 0 7 10v28ZM151 65V36q0-9 7-9h42v38z"/>
    <path fill="#e83e38" d="M34 63V47q0-18 17-18h10v34zM80 34h22v28H80zM124 34h19v28h-19zM172 34h20v28h-20zM59 54h87v5H59zM152 54h48v5h-48z"/>
    <path fill="#25476b" d="M36 58h110v6H36zM152 58h48v6h-48z"/>
    <path fill="#28334e" d="M36 48q0-14 11-14h9v14Z"/><path fill="#94ddeb" d="M39 46q1-10 9-10h5v10z"/>
    ${windows(64,35,1,0)}${windows(105,35,1,0)}${windows(155,35,1,0)}
    <path stroke="#29344a" stroke-width="6" d="M86 36v12m10-12v12m34-12v12m8-12v12m40-12v12m8-12v12"/>
    <circle cx="38" cy="54" r="3" fill="#fff79e"/><circle cx="53" cy="54" r="3" fill="#fff79e"/>`,
  'type-metro': `
    <path fill="#e6c5fa" d="M0 0h200v82H0z"/><circle cx="54" cy="21" r="14" fill="#fff1b5"/>
    ${skyline('#a78ad6')}
    <path fill="#8067b1" d="M0 82V43h24V27h5v-7h6v7h6v26h60V18h4V7h4v11h5v35h48V36h18v9h20v37Z"/>
    <path stroke="#f8d7ef" stroke-width="3" stroke-dasharray="4 3" d="M4 34h10m85 0h15m10-9h9M178 30h13"/>
    ${track}${wheels([49,61,106,119,152,164],66,5)}
    <path fill="#f7f4ff" stroke="#342758" stroke-width="3" d="M23 64l9-26q3-7 11-7h84l5 5v28zM136 64V35l6-4h58v33z"/>
    <path fill="#663cbd" d="M25 63l2-9h104v9zM137 54h63v9h-63zM65 35h21v28H65zM108 35h19v28h-19zM160 35h20v28h-20z"/>
    <path fill="#243853" d="M29 52l5-14q2-4 11-4l-4 18zM69 38h5v13h-5zm8 0h5v13h-5zm34 0h5v13h-5zm8 0h5v13h-5zm45 0h5v13h-5zm8 0h5v13h-5z"/>
    <path fill="#99e5fa" d="M33 49l4-12h5l-4 12z"/>
    ${windows(46,37,1,0)}${windows(90,37,1,0)}${windows(141,37,1,0)}${windows(184,37,1,0)}
    <path stroke="#ffbc48" stroke-width="3" d="M25 58h36m27 0h18m32 0h20m24 0h18"/>
    <path stroke="#322657" stroke-width="2.5" fill="none" d="M79 30l-15-8 15-7H63"/>`,
  'type-skyrail': `
    <path fill="#86d7fa" d="M0 0h200v82H0z"/>
    <path fill="white" d="M0 26q4-10 15-6 9-20 24-4 14-2 16 10zM120 15q6-9 15-5 8-16 22-4 13-4 18 9z"/>
    <g opacity=".32" transform="translate(0 24)">${skyline('#4479b5')}</g>
    <path fill="#547caa" d="M0 59h200v8H0zm43 8h33L65 76v6H53v-6zm115 0h33l-11 9v6h-12v-6z"/>
    <path stroke="#e5f5fb" stroke-width="4" d="M0 61h200"/>
    <path fill="#fafcfe" stroke="#163858" stroke-width="2.5" d="M15 55q8-16 37-28 8-4 23-4h47q7 0 7 8v24l-6 4H23q-10 0-8-4ZM133 55V29l6-6h61v36h-61z"/>
    <path fill="#0076c2" d="M17 53h111v3H25zm117 0h66v4h-62z"/>
    <path fill="#18324e" d="M25 45q14-12 32-17h66v17zM137 28h63v17h-63z"/>
    <path fill="#69cce7" d="M35 42q8-7 22-11h9L54 42z"/>
    ${windows(68,30,3,18)}${windows(139,30,4,17)}
    <path stroke="#15b3b0" stroke-width="3" d="M43 49h84m9 0h64"/>`,
}

const routeIcons: Record<string, string> = {
  valley: 'M2 19l8-14 4 7 3-4 6 11zM7 11l3 2 2-3',
  distance: 'M4 17h16v-6H9V7H5v4H4zm10-6V5h6v6M3 7h4M6 20h1m4 0h1m4 0h1',
  seaside: 'M2 13q3-3 6 0t6 0 7 0M2 18q3-3 6 0t6 0 7 0M6 8a5 5 0 0 1 10 0',
  underground: 'M5 10a7.3 7.3 0 0 1 14 0M5 14a7.3 7.3 0 0 0 14 0M2 10h20v4H2z',
  newyork: 'M2 20V9h6v11m0-14h8v14H8zm8-8h6v8h-6zM12 2v4M2 20h20',
  metro: 'M4 19V6l8 9 8-9v13',
  skyrail: 'M3 14q2-7 9-7h9v7zM1 17h22m-13 0v4m4-4v4M6 11h14',
}
const pen = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`

// Reuse the actual action buttons, including the controller and keyboard
// bindings. The arcade clears the whole strip when the set of actions changes.
export function stationBoard(strip: HTMLElement, buttons: Map<string, HTMLButtonElement>) {
  const board = document.createElement('section')
  board.id = 'rail-destinations'
  board.setAttribute('aria-label', 'Choose a station')
  board.innerHTML = `
    <div class="rail-heading">${pen('M3 6h11V3l7 5-7 5v-3H3zM10 13v8m4-6v6m-7 0h10')}Where to?</div>
    <div class="rail-types" role="group" aria-label="Railway type"></div>
    <div class="rail-routes" role="group" aria-label="Routes"><h3>Routes</h3></div>
    <div class="rail-stops" role="group" aria-label="Stations"><h3>Stations</h3></div>`
  const types = board.querySelector('.rail-types')!
  const routes = board.querySelector('.rail-routes')!
  const stops = board.querySelector('.rail-stops')!
  for (const [key, button] of buttons) {
    if (key === 'back') {
      button.setAttribute('aria-label', 'Close stations')
      board.querySelector('.rail-heading')!.append(button)
    } else if (key.startsWith('type-')) {
      button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 200 82" preserveAspectRatio="xMidYMid slice">${art[key]}</svg>`
      button.append(button.title)
      types.append(button)
    } else if (key.startsWith('tab-')) {
      const route = key.slice(4)
      const selected = button.getAttribute('aria-pressed') === 'true'
      if (selected) board.dataset.route = route
      const locked = button.title.startsWith('🔒')
      button.classList.toggle('locked', locked)
      button.innerHTML = pen(routeIcons[route])
      const label = document.createElement('span')
      label.textContent = button.title.replace('🔒 ', '')
      button.append(label)
      button.insertAdjacentHTML('beforeend', pen(locked ? 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2' : 'M9 5l7 7-7 7'))
      routes.append(button)
    } else {
      if (key === 'routeDepot') {
        const note = document.createElement('p')
        note.textContent = 'Buy a train in the depot to unlock this route.'
        stops.append(note)
      } else {
        button.classList.add('rail-stop')
        const line = ['valley', 'underground', 'metro', 'skyrail', 'distance', 'seaside', 'newyork'].indexOf(key.slice(0, -1))
        const stop = Number(key.at(-1))
        if (hasConnection(line, stop)) {
          const [to] = interchange(line, stop)
          button.style.setProperty('--change', stop ? lineColours[to] : '#213956')
          button.classList.add('rail-change')
          button.setAttribute('aria-description', stop ? 'Change for ' + labels[to] : 'All lines')
        }
        if (key === 'valley2' || key === 'valley3') {
          const fork = document.createElement('i')
          fork.setAttribute('aria-hidden', 'true')
          button.append(fork)
        }
        const here = document.createElement('small')
        here.textContent = 'You are here'
        button.append(here)
        button.insertAdjacentHTML('beforeend', pen('M9 5l7 7-7 7'))
      }
      stops.append(button)
    }
  }
  strip.append(board)
}
