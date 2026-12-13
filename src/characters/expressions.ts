import * as T from 'three'

// Paint each combination once. Switching texture references for blinks and
// syllables avoids redrawing or uploading a canvas on every headset frame.
const cache = new Map<number, T.CanvasTexture[]>()
export function expressions(e: boolean, worried = false) {
  const key = Number(e) + 2 * Number(worried)
  const existing = cache.get(key)
  if (existing) return existing
  const frames = [0, 1, 2, 3].map((frame) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 512
    const c = canvas.getContext('2d')!
    c.setTransform(512 / 292, 0, 0, 512 / 288, 256, 256)
    const ink = '#351927'
    function fill(color: string | CanvasGradient, path: string) {
      c.fillStyle = color
      c.fill(new Path2D(path))
    }
    function spot(color: string | CanvasGradient, x: number, y: number, w: number, h = w) {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = e ? '#ffcf9a' : '#ffc289'
    c.fillRect(-146, -144, 292, 288)
    const shade = c.createLinearGradient(0, -77, 0, 7)
    shade.addColorStop(0, '#cb5451b0')
    shade.addColorStop(1, '#ec775400')
    c.fillStyle = shade
    c.fillRect(-146, -144, 292, 160)
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      c.translate(56, 22)
      const pink = c.createRadialGradient(27, 40, 4, 27, 40, 43)
      pink.addColorStop(0, e ? '#ff7666ba' : '#ff745983')
      pink.addColorStop(1, '#ff725800')
      spot(pink, 27, 40, 45, 21)
      if (e) {
        for (let i = 0; i < 3; i++) fill('#ff8978', 'M' + (14 + i * 9) + ' 44 l5 -10 2 0 -4 10Z')
      } else {
        for (const [x, y] of [
          [8, 36],
          [21, 42],
          [31, 33],
        ])
          spot('#d5774f', x, y, 2.5)
      }
      if (!e && side === -1) c.translate(0, -5)
      fill(
        e ? '#a45327' : '#713120',
        worried
          ? 'M-38 -69 C-19 -54 7 -47 33 -48 Q4 -35 -22 -45 Q-37 -52 -38 -69Z'
          : e
            ? 'M-33 -52 Q-6 -85 32 -54 Q-5 -69 -29 -45Z'
            : 'M-35 -46 Q8 -68 34 -48 Q6 -56 -31 -34Z',
      )
      if (frame & 1) {
        fill(ink, worried ? 'M-33 1 Q-8 22 35 7 Q-7 33 -33 8Z' : 'M-30 11 Q-5 -28 37 4 Q1 -11 -27 18Z')
      } else {
        if (!e) c.scale(0.94, 0.85)
        const eye = 'M-33 19 C-39 -22 -9 -39 12 -30 Q41 -19 34 19 Q5 27 -33 19Z'
        fill('#fffdf6', eye)
        c.save()
        c.clip(new Path2D(eye))
        const iris = c.createLinearGradient(-5, -24, -5, 25)
        iris.addColorStop(0, '#271628')
        iris.addColorStop(0.58, e ? '#814021' : '#70342b')
        iris.addColorStop(1, e ? '#ffb542' : '#db8231')
        if (worried) c.translate(-3, 6)
        spot(ink, -5, -2, 24, 32)
        spot(iris, -5, -3, 21.5, 31)
        spot('#221426', -5, -3, 11.5, 18)
        fill('#f9c465', 'M-21 10 Q-8 26 12 10 Q-3 33 -21 10')
        fill('#2b102d35', 'M-40 -44 H40 V3 Q-10 -20 -40 8Z')
        spot('#ffffff', -6 - 9 * side, -14, 7.7)
        spot('#fff4d5', -3 + 11 * side, 8, 3.6)
        c.restore()
        fill(
          ink,
          e
            ? 'M-34 15 C-40 -39 16 -54 35 -17 L42 -18 L36 -9 Q40 2 34 20 C31 -34 -20 -47 -34 15'
            : 'M-34 15 C-42 -50 43 -48 34 18 C29 -37 -23 -38 -34 15',
        )
        if (e) fill(ink, 'M17 -29 Q33 -19 43 -29 Q41 -19 33 -15 L44 -14 Q37 -4 29 -7Z')
        fill('#bc6146', 'M-31 -21 Q-9 -53 23 -34 Q-10 -47 -31 -21')
        fill('#8e402f', 'M-32 19 Q0 26 31 19 Q8 28 -32 19')
        if (worried) {
          fill('#8e474260', 'M-26 27 Q-6 42 30 21 Q12 44 -26 27Z')
          spot('#fff6dc', 17, 17, 6, 3.2)
        }
      }
      c.restore()
    }
    fill('#eb865e', 'M-10 53 Q-2 45 10 50 Q3 60 -10 53')
    spot('#ffe5ba', -3, 48, 5, 2)
    c.translate(0, 77)
    if (!e) c.rotate(-0.062)
    if (worried) {
      // E looks up with a small open frown. J purses his lips and tilts his head.
      c.translate(0, 5)
      if (frame & 2) {
        fill('#602334', 'M-27 7 Q-2 -27 26 5 Q21 24 -4 19 Q-24 21 -27 7Z')
        spot('#c0656a', -1, 13, 12, 4)
      } else if (e) {
        fill('#63243a', 'M-32 13 Q-7 -22 26 4 Q34 12 28 16 Q-3 4 -27 17Z')
      } else {
        fill('#56202b', 'M-35 13 Q-9 -11 10 -4 L34 8 Q37 16 22 11 Q-3 2 -32 20Z')
      }
      fill('#e58d69', 'M-14 24 Q0 21 13 25 Q-1 30 -14 24Z')
    } else {
      if (frame & 2) c.scale(0.68, 0.66)
      const smile = e
        ? 'M-40 -10 Q-3 -2 40 -10 C34 53 -35 53 -40 -10Z'
        : 'M-43 -10 Q-8 -1 46 -10 Q32 32 -9 24 Q-34 21 -43 -10Z'
      fill('#7f3432', smile)
      c.scale(0.93, 0.9)
      fill('#53182a', smile)
      c.clip(new Path2D(smile))
      spot('#f14860', -3, 32, 34, 21)
      spot('#ff7d74', -8, 32, 22, 16)
      if (!e || frame & 2) fill('#fffdf5', 'M-39 -12 L43 -12 Q35 1 28 6 Q-3 13 -32 5Z')
    }
    const tex = new T.CanvasTexture(canvas)
    tex.name = (e ? 'E' : 'J') + (worried ? ' worried' : ' happy')
    tex.colorSpace = T.SRGBColorSpace
    return tex
  })
  cache.set(key, frames)
  return frames
}
