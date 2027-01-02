// Steam Input's "Keyboard (WASD) and Mouse" template sends ordinary browser
// events. Only interpret them as controls when the player chooses this layout.
// Bits 0–15 match standard Gamepad buttons. Bits 20–23 are WASD, 24–27 the left trackpad.
const codes = new Map([
  ['Space', 0], ['KeyE', 1], ['KeyR', 2], ['KeyF', 3],
  ['Tab', 8], ['Escape', 9], ['ShiftLeft', 10], ['KeyK', 11],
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

export type Profile = 'xbox' | 'gamepad' | 'wasd'
// Steam Input can expose a generic Xbox pad or just keyboard events.
// Only infer the device when the browser actually names it.
const namedDeck = /steam[ _-]*deck/i
const storage = (__ITCH__ ? 'sprunkivr.itch.' + __GAME__ + '.' : '') + 'sprunkivr.deck'

// A Steam mapping may supply only the printable key.
export function keyboardCode({ code, key }: KeyboardEvent) {
  return code || (key === ' ' ? 'Space' : /^[a-z]$/i.test(key) ? 'Key' + key.toUpperCase() : key)
}

export function deckInput(blocked: () => boolean, trackpad: () => boolean, switchLook: () => void,
  playingJump: () => boolean) {
  let held = 0, taps = 0, lights = 0, mouseUntil = 0, wheel = 0, wheelUntil = 0
  let chosen: Profile | undefined
  try {
    const saved = localStorage.getItem(storage)
    if (saved === '1' || saved === 'wasd') chosen = 'wasd'
    else if (saved === 'gamepad' || saved === 'xbox') chosen = saved
  } catch { /* Storage is optional. */ }
  const handheld = namedDeck.test(navigator.userAgent)
  let profile: Profile = chosen ?? (handheld ? 'gamepad' : 'xbox')
  document.body.classList.toggle('deck-mode', profile === 'wasd')
  function clear() {
    held = taps = lights = mouseUntil = wheelUntil = 0
  }
  function key(event: KeyboardEvent) {
    if (profile !== 'wasd') return
    const code = keyboardCode(event)
    const index = codes.get(code)
    if (index === undefined) return
    const mask = 1 << index
    if (event.type === 'keyup') {
      if (!(held & mask)) return
      held &= ~mask
    } else {
      // Preserve press order for Jump. Turning these keys into stick bits
      // loses which direction was pressed last and turns Space into a UI click.
      if ((index === 0 || (index >= 12 && index <= 23)) && playingJump()) return
      // Keep digits available to room codes and parental challenges.
      if (index >= 24 && !trackpad()) return
      if (blocked() || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey ||
        event.altKey || code === 'Tab' && event.shiftKey ||
        event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
      if (!event.repeat) {
        held |= mask
        // A short tap can start and end between consecutive render frames.
        taps |= mask
        // Pointer lock needs the original user gesture, before the next frame.
        if (index === 11) switchLook()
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
    if (profile !== 'wasd' || !e.deltaY) return
    wheel = e.deltaY > 0 ? 16 : 32
    wheelUntil = performance.now() + 180
  }, { capture: true, passive: true })
  window.addEventListener('mousedown', e => {
    if (profile === 'wasd') lights = (e.buttons & 1 ? 128 : 0) | (e.buttons & 2 ? 64 : 0)
  }, true)
  window.addEventListener('mouseup', () => { lights = 0 }, true)
  window.addEventListener('mousemove', e => {
    if (profile === 'wasd' && (e.movementX || e.movementY)) mouseUntil = performance.now() + 140
  })
  return {
    get enabled() { return profile === 'wasd' },
    get profile() { return profile },
    detect(id = '') {
      if (!chosen) profile = handheld || namedDeck.test(id) ? 'gamepad' : 'xbox'
    },
    select(next: Profile) {
      clear()
      chosen = profile = next
      document.body.classList.toggle('deck-mode', next === 'wasd')
      try { localStorage.setItem(storage, next) } catch { /* Use the selection for this visit. */ }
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
