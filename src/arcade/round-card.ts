import type { RoundResult } from './common'

// Draw once per result. The flat-screen controls and the two XR ray targets
// use these same rectangles in the artwork's coordinate system.
export const cardWidth = 1200,
  cardHeight = 840
export const choices = [
  { id: 'again', text: 'Play again', x: 125, y: 588, w: 560, h: 137 },
  { id: 'games', text: 'Games', x: 726, y: 588, w: 349, h: 137 },
] as const
export type Choice = (typeof choices)[number]['id']
export const heading = (won: boolean) => (won ? 'You did it!' : 'Game over!')

const ink = '#272341',
  cream = '#fffbee'
export function paintCard(canvas: HTMLCanvasElement, result: RoundResult) {
  const c = canvas.getContext('2d')!
  const won = result.won
  c.clearRect(0, 0, cardWidth, cardHeight)
  c.lineJoin = c.lineCap = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  function fill(path: Path2D, color: string | CanvasGradient, stroke = 0) {
    c.fillStyle = color
    c.fill(path)
    if (stroke) {
      c.lineWidth = stroke
      c.strokeStyle = ink
      c.stroke(path)
    }
  }
  function rect(x: number, y: number, w: number, h: number, r: number, color: string, stroke = 0) {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    fill(p, color, stroke)
  }
  function oval(x: number, y: number, w: number, h: number, color: string, rotation = 0) {
    c.beginPath()
    c.ellipse(x, y, w, h, rotation, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  function line(d: string, width: number, color = ink) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(new Path2D(d))
  }
  function glint(x: number, y: number, r: number, color: string) {
    c.save()
    c.translate(x, y)
    c.scale(r, r)
    fill(new Path2D('M0 -1 Q.12 -.15 .83 0 Q.12 .15 0 1 Q-.12 .15 -.83 0 Q-.12 -.15 0 -1Z'), color, 0.13)
    c.restore()
  }
  // A raised enamel badge, with a heart for a lost life or a star for a win.
  rect(44, 160, 1112, 642, 106, ink)
  rect(44, 147, 1112, 636, 104, won ? '#59dcbc' : '#bda5ff', 16)
  rect(54, 156, 1092, 600, 93, cream)
  const ribbon = won ? '#20a892' : '#7953ce'
  for (const side of [-1, 1]) {
    glint(600 + side * 244, 138, 42, '#ffda47')
    glint(600 + side * 343, 225, 25, won ? '#fe778b' : '#52e1de')
    glint(600 + side * 156, 61, 20, cream)
    for (let i = 0; i < 3; i++) {
      const angle = (i - 1) * 0.45
      oval(
        600 + side * (447 + 25 * Math.cos(angle * 3)),
        361 + 58 * (i - 1),
        24,
        9,
        ribbon,
        side * angle,
      )
    }
  }
  c.save()
  c.translate(600, 166)
  c.rotate(won ? 0.09 : -0.09)
  const badge = new Path2D(
    won
      ? 'M-24 -126 Q0 -170 24 -126 L62 -54 L136 -43 Q181 -37 148 -2 L92 52 L105 124 Q113 166 75 146 L0 106 L-75 146 Q-113 166 -105 124 L-92 52 L-148 -2 Q-181 -37 -136 -43 L-62 -54Z'
      : 'M0 140 Q-17 140 -116 37 C-227 -76 -83 -178 0 -90 C83 -178 227 -76 116 37 Q17 140 0 140Z',
  )
  const shade = c.createLinearGradient(0, -100, 0, 138)
  shade.addColorStop(0, won ? '#fff28a' : '#ff8490')
  shade.addColorStop(1, won ? '#ffb627' : '#ff3767')
  c.translate(0, 12)
  fill(badge, ink, 16)
  c.translate(0, -12)
  fill(badge, shade, 14)
  oval(won ? -5 : -95, won ? -85 : -81, won ? 9 : 25, 10, '#ffffffb8', -0.53)
  for (const s of [-1, 1]) {
    oval(70 * s, 29, 19, 10, won ? '#ff9060' : '#ec3061')
    if (won) line('M' + (s * 50 - 17) + ' 7 q17 -38 34 0', 13)
    else {
      oval(s * 52, -1, 15, 22, ink)
      oval(s * 52 - 4, -9, 5, 6, 'white')
      c.save()
      c.scale(s, 1)
      line('M35 -41 Q44 -30 64 -33', 9)
      c.restore()
    }
  }
  if (won) fill(new Path2D('M-28 24 Q0 31 28 24 Q0 79 -28 24'), ink, 7)
  else {
    line('M-21 43 Q0 18 21 43', 10)
    fill(new Path2D('M-62 15 C-67 23 -86 39 -75 52 C-63 68 -45 55 -48 43 Q-51 29 -62 15Z'), '#69e2ff', 6)
    oval(-68, 41, 4, 7, '#fff', 0.37)
    c.save()
    c.translate(90, -81)
    c.rotate(0.55)
    rect(-51, -20, 102, 40, 17, '#ffda88', 7)
    rect(-17, -17, 34, 34, 5, '#ee9b55')
    for (const s of [-1, 1]) for (const y of [-7, 7]) oval(s * 33, y, 3, 3, '#aa583c')
    c.restore()
  }
  c.restore()

  const title = heading(won)
  c.font = '700 143px Fredoka,sans-serif'
  c.lineWidth = 25
  c.strokeStyle = ink
  c.strokeText(title, 600, 393, 858)
  c.strokeText(title, 600, 380, 858)
  c.fillStyle = won ? '#60ebcd' : '#ff8596'
  c.fillText(title, 600, 380, 858)
  c.fillStyle = ink
  c.font = '600 57px Fredoka,sans-serif'
  c.fillText(result.symbols ?? result.summary, 600, 508, 982)

  for (const { id, text, x, y, w, h } of choices) {
    const primary = id === 'again'
    rect(x, y + 13, w, h, 72, ink, 10)
    rect(x, y, w, h, 72, primary ? '#ffdb4d' : '#e9e1ff', 12)
    c.fillStyle = ink
    c.font = '700 61px Fredoka,sans-serif'
    c.fillText(text, x + w / 2 + (primary ? 45 : 38), y + h / 2 + 1, w - 105)
    c.save()
    c.translate(x + (primary ? 94 : 66), y + h / 2)
    if (primary) {
      line('M-26 -6 A30 30 0 1 1 -18 22', 12)
      fill(new Path2D('M-45 -10 L-26 9 L-8 -10Z'), ink, 6)
    } else {
      for (const a of [-1, 1]) for (const b of [-1, 1]) rect(a * 15 - 12, b * 15 - 12, 24, 24, 6, ink)
    }
    c.restore()
  }
}
