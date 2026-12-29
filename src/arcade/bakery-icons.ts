// Illustrated faces for the physical keys. Keep their logical names for picking.
type Pen = CanvasRenderingContext2D
const ink = '#4b213e'
function disc(c: Pen, x: number, y: number, r: number, fill: string, stroke = 0, h = r) {
  c.beginPath()
  c.ellipse(x, y, r, h, 0, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = ink
    c.stroke()
  }
}
function path(c: Pen, d: string, fill: string, stroke = 0) {
  const p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = ink
    c.stroke(p)
  }
}
function cupcake(c: Pen) {
  path(c, 'M-48 -2 L-35 48 Q0 56 35 48 L48 -2Z', '#f55792', 7)
  path(c, 'M-21 7 L-16 39 M0 7 V40 M21 7 L16 39', '', 5)
  path(
    c,
    'M-45 6 Q-67 -6 -44 -23 Q-43 -41 -21 -40 Q-10 -61 10 -44 Q38 -45 40 -25 Q64 -15 49 4 Q37 19 16 6 Q-2 20 -18 6 Q-33 16 -45 6Z',
    '#fff8ec',
    7,
  )
  disc(c, 0, -48, 13, '#f52d54', 5)
  disc(c, -23, -20, 5, '#1ac3c2')
  disc(c, 18, -18, 5, '#fc9a1b')
}
export function icon(c: Pen, id: string, phase: number) {
  const pulse = Math.sin(phase * Math.PI)
  c.save()
  c.translate(c.canvas.width / 2, 80 - pulse * 4)
  c.lineJoin = c.lineCap = 'round'
  c.rotate(id === 'Biscuit' ? phase * Math.PI * 2 : 0.085 * Math.sin(phase * 2 * Math.PI))
  if (id === 'Back') {
    c.lineWidth = 21
    c.strokeStyle = ink
    c.beginPath()
    c.moveTo(-36, -36)
    c.lineTo(36, 36)
    c.moveTo(-36, 36)
    c.lineTo(36, -36)
    c.stroke()
  } else if (id === 'Oven' || id === 'Serve') {
    // Draw the controls without loading a fallback font for arrow glyphs.
    if (id === 'Serve') path(c, 'M-85 0 L-56 27 L-15 -30', '', 15)
    c.translate(id === 'Serve' ? 49 : -48, 0)
    path(c, 'M-41 -10 H2 V-31 L42 0 L2 31 V10 H-41Z', ink, 3)
  } else if (id === 'Undo') {
    path(c, 'M-56 -12 L-7 -54 V-29 Q61 -26 47 48 Q27 5 -7 10 V32Z', '#62cffa', 8)
  } else if (id === 'Clear') {
    path(c, 'M-37 -15 L-29 50 H29 L37 -15Z', '#ff7478', 8)
    path(c, 'M-11 1 L-9 32 M11 1 L9 32', '', 7)
    c.rotate(pulse * 0.25)
    path(c, 'M-46 -25 H46 M-14 -25 V-44 H14 V-25', '', 10)
  } else if (id === 'Cupcake') cupcake(c)
  else if (id === 'Biscuit') {
    disc(c, 0, 4, 54, '#c77639', 7)
    disc(c, 0, -3, 50, '#ffc468', 5)
    for (const [x, y] of [
      [-22, -23],
      [14, -28],
      [30, 1],
      [3, 24],
      [-28, 13],
      [-3, -3],
    ])
      disc(c, x, y, 8, '#6b3031')
  } else if (id === 'Send') {
    c.translate(77, 3)
    for (const s of [-1, 1]) {
      path(c, 'M' + s * 27 + ' -30 l' + s * 13 + ' -24', '', 6)
      disc(c, s * 40, -53, 9, '#ff932c', 4)
    }
    disc(c, 0, 3, 49, '#ff9128', 7)
    path(c, 'M-54 0 Q-55 -55 0 -51 Q55 -55 54 0', '', 8)
    for (const s of [-1, 1]) {
      disc(c, s * 52, 4, 9, '#ffc16e', 5, 20)
      disc(c, s * 18, -7, 14, '#fff', 4, 14 - pulse * 10)
      disc(c, s * 18 - 4, -7, 9, ink, 0, 9 - pulse * 6)
    }
    disc(c, -5, 21, 15, ink, 0, 4 + pulse * 10)
    c.translate(-77, 0)
    path(c, 'M-52 -10 H-28 V-28 L1 0 L-28 28 V10 H-52Z', '#fff', 6)
    c.translate(-99 + 157 * pulse ** 3, 6 - 21 * Math.sin(Math.PI * pulse))
    c.scale(0.71 - pulse ** 4 * 0.42, 0.71 - pulse ** 4 * 0.42)
    cupcake(c)
  }
  c.restore()
}
