// Steam Input's "Keyboard (WASD) and Mouse" template sends ordinary browser
// events. Only interpret them as controls when the player chooses this layout.
// Bits 0–15 match standard Gamepad buttons. Bits 20–23 are WASD, 24–27 the left trackpad.
const codes = new Map([
  ['Space', 0], ['KeyE', 1], ['KeyR', 2], ['KeyF', 3],
  ['Tab', 8], ['Escape', 9], ['ShiftLeft', 10],
  ['ArrowUp', 12], ['ArrowDown', 13], ['ArrowLeft', 14], ['ArrowRight', 15],
  ['Digit1', 24], ['Digit2', 25], ['Digit3', 26], ['Digit4', 27],
  ['KeyA', 20], ['KeyD', 21], ['KeyW', 22], ['KeyS', 23],
])
const mouseLabels = ['Wheel ↓', 'Wheel ↑', 'Right click', 'Left click']
export function deckKeys(bits: number) {
  const labels: string[] = []
  for (const [code, bit] of codes) {
    if (bits & (1 << bit)) labels.push(code.replace(/^Key|^Arrow|^Digit/, '').replace('ShiftLeft', 'Shift').replace('Escape', 'Esc'))
  }
  for (let i = 0; i < mouseLabels.length; i++) if (bits & (16 << i)) labels.push(mouseLabels[i])
  if (!labels.length && bits & (1 << 18)) labels.push('Mouse')
  return labels.join(' + ') || 'Try a button'
}

const storage = (__ITCH__ ? 'sprunkivr.itch.' + __GAME__ + '.' : '') + 'sprunkivr.deck'

export function deckInput(blocked: () => boolean, trackpad: () => boolean) {
  let enabled = false, held = 0, taps = 0, lights = 0, mouseUntil = 0, wheel = 0, wheelUntil = 0
  try { enabled = localStorage.getItem(storage) === '1' } catch { /* Storage is optional. */ }
  document.body.classList.toggle('deck-mode', enabled)
  function clear() {
    held = taps = lights = mouseUntil = wheelUntil = 0
  }
  function key(event: KeyboardEvent) {
    if (!enabled) return
    // Some keyboard mappers only supply key, without a physical key code.
    const key = event.key
    const code = event.code || (key === ' ' ? 'Space' : /^[a-z]$/i.test(key) ? 'Key' + key.toUpperCase() : key)
    const index = codes.get(code)
    if (index === undefined) return
    const mask = 1 << index
    if (event.type === 'keyup') {
      if (!(held & mask)) return
      held &= ~mask
    } else {
      // Keep digits available to room codes and parental challenges.
      if (index >= 24 && !trackpad()) return
      if (blocked() || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey ||
        event.altKey || code === 'Tab' && event.shiftKey ||
        event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
      if (!event.repeat) {
        held |= mask
        // A short tap can start and end between consecutive render frames.
        taps |= mask
      }
    }
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  window.addEventListener('keydown', key, true)
  window.addEventListener('keyup', key, true)
  // Mouse buttons stay native so that dragging, tablet menus and browser
  // gestures still work. Mirror them on the guide only.
  window.addEventListener('wheel', e => {
    if (!enabled || !e.deltaY) return
    wheel = e.deltaY > 0 ? 16 : 32
    wheelUntil = performance.now() + 180
  }, { capture: true, passive: true })
  window.addEventListener('mousedown', e => {
    if (enabled) lights = (e.buttons & 1 ? 128 : 0) | (e.buttons & 2 ? 64 : 0)
  }, true)
  window.addEventListener('mouseup', () => { lights = 0 }, true)
  window.addEventListener('mousemove', e => {
    if (enabled && (e.movementX || e.movementY)) mouseUntil = performance.now() + 140
  })
  return {
    get enabled() { return enabled },
    select(on: boolean) {
      clear()
      enabled = on
      document.body.classList.toggle('deck-mode', on)
      try {
        if (on) localStorage.setItem(storage, '1')
        else localStorage.removeItem(storage)
      } catch { /* Use the selection for this visit. */ }
    },
    get lights() {
      const now = performance.now()
      return lights | (mouseUntil > now ? 1 << 18 : 0) | (wheelUntil > now ? wheel : 0)
    },
    get taps() { return taps },
    read() {
      const bits = held | taps
      taps = 0
      return bits
    },
    clear,
  }
}
