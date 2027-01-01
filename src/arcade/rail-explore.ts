import { clamp, type Button } from './common'
import { spacing } from './rail-walk.mjs'

// The focus travels in logical coach metres. The camera converts these to
// the actual positions of the two neighbouring cars, including on bends.
export function explorer() {
  const panel = document.createElement('div')
  panel.id = 'rail-explore'
  panel.hidden = true
  const state = { along: 0, height: 1.03, radius: 16 }
  const controls: Button[] = [
    ['nose', 'Forward'], ['tail', 'Backwards'], ['lower', 'Lower'], ['raise', 'Higher'],
    ['farther', 'Zoom out'], ['nearer', 'Zoom in'],
  ]
  const rows = ['Along train', 'Height', 'Zoom'].map((title, i) => {
    const row = document.createElement('div')
    const label = document.createElement('label')
    const slider = document.createElement('input')
    slider.type = 'range'
    slider.id = 'explore-' + i
    label.htmlFor = slider.id
    label.textContent = title
    const button = (n: number, sign: string) => {
      const el = document.createElement('button')
      const [key, name] = controls[n]
      el.textContent = sign
      el.title = name
      el.setAttribute('aria-label', name)
      el.onclick = () => adjust(key)
      return el
    }
    slider.step = '0.01'
    slider.oninput = () => {
      if (!i) state.along = slider.valueAsNumber
      if (i === 1) state.height = slider.valueAsNumber
      if (i === 2) state.radius = Math.exp(-slider.valueAsNumber)
    }
    row.append(label, button(i * 2, i ? '−' : '‹'), slider, button(i * 2 + 1, i ? '+' : '›'))
    panel.append(row)
    return slider
  })
  document.getElementById('rail-hud')!.append(panel)
  function reset(count: number, detailed: boolean) {
    rows[0].min = detailed ? '-10' : '-4.5'
    rows[0].max = String((count - 0.5) * spacing)
    rows[1].min = '0.06'
    rows[1].max = '3.4'
    rows[2].min = '-4.6'
    rows[2].max = '1.3'
    state.along = detailed ? -2.88 : count === 1 ? 0 : spacing - 5
    state.height = 1.03
    state.radius = 16
    sync()
  }
  function sync() {
    rows[0].valueAsNumber = state.along
    rows[1].valueAsNumber = state.height
    rows[2].valueAsNumber = -Math.log(state.radius)
  }
  function adjust(key: string, amount = 1) {
    if (key === 'nose' || key === 'tail') {
      const stride = clamp(state.radius * 0.22, 0.09, spacing)
      state.along = clamp(state.along + (key === 'nose' ? -1 : 1) * stride * amount, +rows[0].min, +rows[0].max)
    } else if (key === 'lower' || key === 'raise') {
      state.height = clamp(state.height + (key === 'lower' ? -0.14 : 0.14) * amount, 0.06, 3.4)
    } else if (key === 'nearer' || key === 'farther') {
      state.radius = clamp(state.radius * Math.exp((key === 'nearer' ? -0.28 : 0.28) * amount), 0.28, 99)
    } else return false
    sync()
    return true
  }
  const events = new AbortController()
  const options = { signal: events.signal, passive: false }
  let pinch = 0
  document.addEventListener('wheel', e => {
    if (panel.hidden || e.defaultPrevented || !(e.target instanceof HTMLCanvasElement)) return
    e.preventDefault()
    adjust(e.deltaY > 0 ? 'farther' : 'nearer', Math.min(2, Math.abs(e.deltaY) / (e.deltaMode ? 3 : 100)))
  }, options)
  document.addEventListener('touchmove', e => {
    if (panel.hidden || !pinch || e.touches.length !== 2) return
    e.preventDefault()
    const gap = separation(e)
    if (gap > 5) {
      state.radius = clamp(state.radius * pinch / gap, 0.28, 99)
      sync()
      pinch = gap
    }
  }, options)
  function separation(e: TouchEvent) {
    const [a, b] = e.touches
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  document.addEventListener('touchstart', e => {
    if (!panel.hidden && e.touches.length === 2 && Array.from(e.touches).every(t => t.target instanceof HTMLCanvasElement))
      pinch = separation(e)
  }, options)
  function cancel() { pinch = 0 }
  document.addEventListener('touchend', cancel, options)
  document.addEventListener('touchcancel', cancel, options)
  return {
    state, reset, controls, adjust, cancel,
    get pinching() { return pinch > 0 },
    show(on: boolean) {
      if (!on) cancel()
      if (panel.hidden === on) panel.hidden = !on
    },
    close: () => events.abort(),
  }
}
