import './city-tools.css'
import { engine } from './railway.mjs'

const ink = '#233252',
  paper = '#fffcf0',
  gold = '#ffca38',
  red = '#ff586d'
const blue = '#478be9',
  sky = '#8cebff',
  lime = '#82df67',
  mint = '#29b69a'

// Each stamp is drawn once when its button is created. Reuse those pixels on
// the XR panel so the same symbols work without DOM overlays or system emoji.
export function stamp(id: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 144
  canvas.setAttribute('aria-hidden', 'true')
  const c = canvas.getContext('2d')!
  c.scale(3, 3)
  c.lineJoin = c.lineCap = 'round'
  c.strokeStyle = ink
  function path(d: string, fill = '', width = 2.7) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (width) {
      c.lineWidth = width
      c.stroke(p)
    }
  }
  function dot(x: number, y: number, r: number, color: string, width = 2.5) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    if (width) {
      c.lineWidth = width
      c.stroke()
    }
  }
  if (id.startsWith('stock-')) {
    const [style, , color, stripe] = engine(id.slice(6))
    path('M9 41H39M6 45H42M12 34L5 46M36 34L43 46')
    if (style === 'steam' || style === 'wood') {
      path('M8 36V12H40V36Z', color)
      path('M5 12V7H43V12ZM19 17V7H16V3H32V7H29V17Z', stripe)
      dot(24, 26, 13, ink)
      dot(24, 26, 8, stripe)
      dot(24, 26, 3, paper, 0)
    } else {
      const round = style === 'heritage' || style === 'tube'
      path(round ? 'M8 36V20A16 16 0 0 1 40 20V36Z' : 'M7 35V12Q7 7 12 7H36Q41 7 41 12V35Z', color)
      path('M8 25H40V34H8Z', stripe, 1.7)
      path('M12 13H36V23H12ZM24 13V23', sky, 2)
      dot(14, 30, 2.6, gold, 1.4)
      dot(34, 30, 2.6, gold, 1.4)
      if (style === 'brick') path('M12 7V3H19V7ZM29 7V3H36V7Z', stripe)
      if (style === 'electric') path('M24 7L17 2H32')
      if (style === 'mono') path('M19 36H29V46H19Z', stripe)
    }
    return canvas
  }
  switch (id) {
    case 'railWorks':
    case 'bridge':
      path('M3 36Q11 31 20 36T45 36V44H3Z', sky)
      path('M9 38V6H14V38ZM34 38V6H39V38Z', red)
      path('M3 26H45V31H3ZM12 9Q24 35 36 9', gold)
      break
    case 'beam':
      path('M18 43V18H30V43Z', paper)
      path('M4 10H44V22H4ZM14 39H34V45H14Z', sky)
      break
    case 'tunnel':
      path('M3 41V24A21 21 0 0 1 45 24V41Z', '#a1afc1')
      path('M11 41V24A13 13 0 0 1 37 24V41Z', ink)
      path('M16 44L22 26M32 44L26 26', '', 3)
      dot(24, 19, 4, gold)
      break
    case 'reverse':
    case 'forward':
    case 'straightRail':
      if (id === 'reverse') { c.translate(48, 48); c.rotate(Math.PI) }
      path('M24 3L44 23H33V44H15V23H4Z', id === 'reverse' ? sky : lime)
      break
    case 'brake':
      path('M5 15L15 5H33L43 15V33L33 43H15L5 33Z', red)
      path('M15 15H33V33H15Z', paper, 1.5)
      break
    case 'junction':
    case 'rightRail':
    case 'leftRail':
      if (id === 'leftRail') { c.translate(48, 0); c.scale(-1, 1) }
      path('M14 44V29Q14 12 30 12V4L45 17L30 31V23Q24 23 24 30V44Z', gold)
      if (id === 'junction') path('M14 31L3 13L13 9L19 19', blue)
      break
    case 'horn':
      path('M5 19H16L37 6V39L16 29H5Z', gold)
      path('M42 15Q48 23 42 31M15 30L19 42H11L8 30')
      break
    case 'lights':
      dot(24, 19, 15, gold)
      path('M17 31H31V39H17ZM20 43H28M19 18L24 25L29 18', paper)
      break
    case 'doors':
      path('M5 5H22V43H5ZM26 5H43V43H26Z', red)
      path('M10 11H17V24H10ZM31 11H38V24H31Z', sky, 2)
      break
    case 'view':
      path('M4 14H14L17 8H31L34 14H44V40H4Z', blue)
      dot(24, 26, 10, sky)
      dot(28, 22, 3, paper, 0)
      break
    case 'slow':
    case 'fps':
      path('M4 36V26A20 20 0 0 1 44 26V36Z', id === 'slow' ? mint : sky)
      path(id === 'slow' ? 'M24 28L11 20' : 'M24 28L36 14', '', 4)
      dot(24, 28, 5, gold)
      break
    case 'comfort':
      path('M3 33V14Q3 10 10 10H38Q45 10 45 14V33Q45 38 36 38H31L24 30L17 38H10Q3 38 3 33Z', sky)
      dot(14, 22, 6, paper)
      dot(34, 22, 6, paper)
      break
    case 'cabTools':
      return stamp('settings')
    case 'automatic':
    case 'drive':
      return stamp('ride')
    case 'fleet':
      return stamp('train')
    case 'zones':
      c.drawImage(stamp('shop'), 15, 1, 28, 28)
      c.drawImage(stamp('home'), 0, 12, 33, 33)
      c.drawImage(stamp('park'), 24, 20, 24, 26)
      break
    case 'settings':
      for (let i = 0; i < 8; i++) {
        c.save()
        c.translate(24, 24)
        c.rotate(i * Math.PI / 4)
        path('M-4 -13L-4 -21H4L4 -13Z', blue)
        c.restore()
      }
      dot(24, 24, 16, sky)
      dot(24, 24, 8, paper)
      break
    case 'move':
      path('M24 2L33 12H27V21H36V15L46 24L36 33V27H27V36H33L24 46L15 36H21V27H12V33L2 24L12 15V21H21V12H15Z', sky)
      break
    case 'use':
      path('M7 43V6H38V43Z', paper)
      path('M7 6L26 11V46L7 43Z', gold)
      dot(20, 29, 2, paper, 1.8)
      path('M46 19H38V14L29 23L38 32V27H46Z', mint, 2)
      break
    case 'auto':
      path('M8 4L40 22L27 25L36 39L28 44L19 29L10 39Z', paper, 3.3)
      path('M14 14L15 26L19 22L25 21Z', sky, 0)
      path('M30 5V11M27 8H33M39 11L42 8')
      break
    case 'home':
      path('M10 20L24 8L39 20V42H10Z', paper)
      path('M30 13V5H36V18Z', red)
      path('M4 21L24 4L44 21L39 26L24 13L9 26Z', red)
      path('M17 41V32Q17 25 23 25Q29 25 29 32V41Z', blue)
      dot(25, 34, 1.3, paper, 0)
      dot(23, 20, 2, gold, 1.7)
      break
    case 'shop':
      path('M6 17H42V42H6Z', gold)
      path('M12 41V27H23V41M28 27H37V35H28Z', sky, 2)
      path('M9 6H39L45 16H3Z', paper)
      for (let i = 0; i < 5; i++) {
        const x = 3 + i * 8.4
        path('M' + x + ' 16v2a4.2 4.2 0 0 0 8.4 0v-2Z', i % 2 ? paper : red, 2)
      }
      path('M9 7L5 15H12L15 7M21 7L20 15H28L27 7M33 7L36 15H43L39 7', red, 0)
      break
    case 'park':
      path('M19 21H28L29 41H18Z', '#dc8c51')
      path('M11 33C-1 31 2 15 11 15C12 0 34 0 35 15C48 16 47 34 35 34Q28 34 24 31Q19 35 11 33Z', lime)
      path('M8 26Q14 31 23 25Q33 31 40 26Q38 36 24 30Q14 35 8 26', mint, 0)
      dot(17, 14, 3, red, 1.7)
      dot(30, 21, 3, red, 1.7)
      path('M7 42H41')
      break
    case 'wheel':
    case 'luxury':
      dot(24, 21, 16, paper)
      for (let i = 0; i < 8; i++) {
        const theta = (i * Math.PI) / 4
        const x = 24 + 16 * Math.cos(theta),
          y = 21 + 16 * Math.sin(theta)
        path('M24 21L' + x + ' ' + y, '', 1.9)
        dot(x, y, 4, [red, gold, blue, lime][i % 4], 2)
      }
      path('M14 44L24 21L34 44M9 44H39', '', 3.2)
      dot(24, 21, 5, gold)
      break
    case 'land':
    case 'buy':
      path('M3 23L24 13L45 23V33L24 44L3 33Z', '#d5874b')
      path('M3 23L24 13L45 23L24 34Z', lime)
      path('M24 35V43M22 23V4')
      path('M22 4L39 10L22 16Z', red)
      break
    case 'grab':
      path(
        'M13 28L9 24C5 20 0 24 4 30L14 41Q16 44 22 44H30Q41 43 41 32V16C41 11 34 11 34 16V23V9C34 4 27 4 27 9V20V7C27 2 20 2 20 7V21V11C20 6 13 6 13 11Z',
        paper,
      )
      path('M13 33Q23 40 37 32Q36 41 28 41H21Q17 41 13 33', '#b1c9ff', 0)
      path('M14 28Q19 25 23 30', '', 2)
      break
    case 'erase':
      path('M4 28L26 5Q29 2 32 5L44 17Q46 19 43 22L24 42H15Z', red)
      path('M4 28L14 17L31 34L24 42H15Z', paper)
      path('M26 12L30 8L34 12L30 16Z', '#ffacbb', 0)
      path('M22 42H44M34 37H39')
      break
    case 'road':
      path('M15 5H33L44 43H4Z', '#637698')
      path('M23 8H25V15H23ZM22 20H26V27H22ZM21 33H27V41H21Z', paper, 0)
      break
    case 'track':
      for (let i = 0; i < 4; i++)
        path(
          'M' + (11 - i * 2) + ' ' + (6 + i * 11) + 'h' + (26 + i * 4) + 'v5h-' + (26 + i * 4) + 'Z',
          '#fabc63',
          2,
        )
      path('M17 4H21L15 45H9ZM27 4H31L39 45H33Z', sky, 2)
      break
    case 'station':
      path('M9 17H14V41H9ZM34 17H39V41H34Z', gold)
      path('M3 18L10 7H38L45 18V22H3Z', mint)
      path('M5 39H43V44H5Z', sky)
      path('M17 32H31V36H17ZM19 36V39M29 36V39', red, 2)
      dot(24, 15, 11, paper)
      path('M24 8V15L29 18', '', 2.9)
      break
    case 'train':
    case 'rideTrain':
      path('M15 32L7 45M33 32L41 45M11 41H37', '', 3.3)
      path('M9 34V12Q9 4 17 4H31Q39 4 39 12V34L34 37H14Z', red)
      path('M13 12H35V23H13ZM24 12V23', sky, 2.3)
      path('M20 8H28')
      dot(16, 30, 3, gold, 2)
      dot(32, 30, 3, gold, 2)
      break
    case 'car':
    case 'rideCar':
    case 'travel':
      path('M8 22L14 10H34L40 22Z', sky)
      path('M7 32H15V41H7ZM33 32H41V41H33Z', ink)
      path('M4 35V26Q4 21 10 21H38Q44 21 44 26V35Z', gold)
      dot(11, 28, 3, paper, 2)
      dot(37, 28, 3, paper, 2)
      path('M20 30Q24 34 28 30M5 17L9 19M43 17L39 19')
      break
    case 'ride':
      dot(24, 24, 20, ink)
      dot(24, 24, 14, sky)
      path('M8 19L24 21L40 19V25Q28 25 27 41H21Q20 25 8 25Z', ink)
      dot(24, 25, 6, gold)
      break
    case 'names':
      path('M4 9H32L45 23L32 38H4Z', paper)
      dot(35, 23, 3, gold, 2)
      path('M10 31L18 15L26 31M13 26H23', '', 3.6)
      break
    case 'mixed':
      path(
        'M5 42L9 32L3 25L12 21L7 13L17 13L18 4L25 9L30 6Q43 6 44 20V26H27L39 30Q36 36 25 34L22 43Z',
        lime,
      )
      path('M11 40Q14 32 22 32L19 40Z', gold, 0)
      dot(26, 17, 4, paper, 2)
      dot(27, 17, 2, ink, 0)
      dot(39, 20, 1.6, ink, 0)
      break
    case 'info':
      dot(24, 24, 20, blue)
      dot(24, 14, 3.4, paper, 0)
      path('M19 21H27V33H30V37H18V33H21V25H19Z', paper, 0)
      break
    case 'reset':
      path('M10 14L14 8H34L38 14H44V40H4V14Z', blue)
      dot(24, 26, 11, paper)
      dot(24, 26, 6, sky)
      dot(26, 24, 2, paper, 0)
      break
    case 'fountain':
      path('M24 34V17C20 4 7 6 6 19Q16 12 19 30M24 17C27 4 41 6 42 19Q32 12 29 30', sky)
      path('M4 28H44Q42 35 29 37V42H19V37Q6 35 4 28Z', blue)
      dot(24, 7, 3, sky, 2)
      break
    case 'carousel':
      path('M24 12V3L36 6L24 9Z', gold, 2)
      path('M10 17V39M24 17V39M38 17V39', '', 2)
      path('M4 18L24 9L44 18V22H4Z', red)
      path('M11 17L23 11L19 17ZM26 11L37 17H29Z', paper, 0)
      path('M6 38H42V44H6Z', gold)
      path('M15 34Q12 27 18 28H26L29 24L35 29L33 32L30 31L27 34V37H24L23 34H20L19 37H16Z', paper, 2)
      path('M20 28H25V31H20Z', blue, 0)
      break
    case 'pond':
      path('M4 19Q11 24 19 22C13 12 22 4 30 6Q39 7 39 17L34 22Q40 33 30 37H14Q5 34 4 19Z', '#ffdc39')
      path('M13 25Q23 24 26 29Q17 36 13 25Z', '#ffa329', 1.8)
      path('M35 16L45 18Q43 24 34 22Z', '#ff8330', 2)
      dot(31, 14, 2.6, ink, 0)
      dot(30, 13, 0.8, paper, 0)
      path(
        'M3 35Q8 40 14 35Q20 40 25 35Q31 40 36 35Q41 39 45 35V40Q40 45 36 41Q31 46 25 41Q20 46 14 41Q8 45 3 40Z',
        sky,
        2.3,
      )
      break
    case 'observatory':
      path('M14 44L23 24L34 44M23 24V40', '', 3.3)
      path('M5 28L19 20L22 26L8 34Z', gold, 2.3)
      path('M12 20L35 6L42 18L18 30Z', blue)
      path('M31 6L36 3L46 18L40 21Z', sky)
      dot(23, 25, 4, gold, 2.1)
      path('M10 3L12 8L17 10L12 12L10 17L8 12L3 10L8 8Z', gold, 2)
      path('M39 27V34M35.5 30.5H42.5', '', 2.6)
      break
    case 'goals':
      path('M12 10H3Q3 25 16 24M36 10H45Q45 25 32 24', gold)
      path('M11 5H37Q37 25 27 28V35H21V28Q11 25 11 5Z', gold)
      path('M24 9L26 14L32 15L28 19L29 24L24 21L19 24L20 19L16 15L22 14Z', paper, 1.8)
      path('M15 34H33L36 43H12Z', '#9e5142')
      path('M20 37H28V40H20Z', gold, 0)
      break
    case 'roomTurn':
      path('M6 27C6 4 35 4 36 22L29 20L36 33L46 22L40 22C40 0 2 0 3 27Z', blue)
      path('M9 27Q14 44 32 36Q11 50 5 28Z', gold)
      break
    default:
      path('M23 6L4 24L23 42V32H43V16H23Z', gold, 3.2)
  }
  return canvas
}

export function cityButton(el: HTMLButtonElement, id: string, label: string, value?: string) {
  const name = document.createElement('span')
  name.textContent = label
  el.title = el.dataset.caption!.replace('\n', ' · ')
  el.setAttribute('aria-label', el.title)
  const icon = stamp(id.replace(/^award-/, ''))
  el.replaceChildren(icon, name)
  if (id === 'rideTrain' && !document.body.style.getPropertyValue('--train-cursor')) {
    const cursor = document.createElement('canvas')
    cursor.width = cursor.height = 32
    const c = cursor.getContext('2d')!
    c.drawImage(icon, 9, 9, 23, 23)
    c.drawImage(stamp('auto'), -2, 0, 20, 20)
    document.body.style.setProperty('--train-cursor', `url(${cursor.toDataURL()}) 1 1, crosshair`)
  }
  if (id === 'auto') {
    el.title = 'Click · Double-tap for Move, Grab, Use and Ride'
    el.setAttribute('aria-description', el.title)
    const more = document.createElement('b')
    more.className = 'city-more'
    more.setAttribute('aria-hidden', 'true')
    el.append(more)
  }
  if (value) {
    const badge = document.createElement('small')
    badge.textContent = value
    el.append(badge)
  }
}

export function paintCityButton(
  c: CanvasRenderingContext2D,
  el: HTMLButtonElement,
  x: number,
  w: number,
  title: string,
  on = false,
) {
  const [name, price] = title.split('\n')
  c.beginPath()
  c.roundRect(x, 126, w, 102, 24)
  c.fillStyle = on ? '#ffdc48' : paper
  c.fill()
  c.lineWidth = 7
  c.strokeStyle = ink
  c.stroke()
  c.drawImage(el.querySelector('canvas')!, x + w / 2 - 29 - (price ? 18 : 0), 131, 58, 58)
  c.fillStyle = ink
  if (price) {
    c.font = '700 28px Fredoka,sans-serif'
    c.fillText(price, x + w / 2 + 29, 162, w * 0.42)
  }
  c.font = '700 34px Fredoka,sans-serif'
  c.fillText(name, x + w / 2, 205, w - 10)
}
