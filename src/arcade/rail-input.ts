import type { Button } from './common'

const bindings: Record<string, string> = {
  KeyJ: 'jump', KeyI: 'inspector', Space: 'context', KeyF: 'aim', KeyH: 'horn', KeyR: 'pilot', KeyG: 'cabDoor', KeyC: 'view',
  KeyZ: 'turn', KeyB: 'stand', KeyX: 'doors', KeyU: 'transfer', KeyV: 'route', KeyL: 'line', KeyM: 'options', KeyT: 'depot', Escape: 'back',
}
const axis = (n = 0) => Math.abs(n) < 0.17 ? 0 : n

// Standard browser pads use the left stick for motion, right for looking.
// Shoulder buttons step through every currently available action.
export function railInput(controls: () => Button[], action: (id: string) => void) {
  const held = new Set<string>()
  const pressed = new Set<number>()
  let focus = ''
  const input = { x: 0, z: 0, turn: 0, pitch: 0, pad: false }
  function clear() {
    if (focus) document.getElementById('tool-' + focus)?.classList.remove('rail-focus')
    focus = ''
  }
  function cancel() {
    clear()
    pressed.clear()
    held.clear()
  }
  function key(code: string, down: boolean) {
    if (!down) return void held.delete(code)
    clear()
    held.add(code)
    if (bindings[code]) action(bindings[code])
  }
  let permitted = true
  function gamepad() {
    if (!permitted) return
    try {
      return navigator.getGamepads?.().find(p => p?.connected && p.mapping === 'standard')
    } catch {
      // Embedded players can deny gamepad access through Permissions Policy.
      permitted = false
    }
  }
  function read(vr: boolean) {
    const pad = !vr && gamepad()
    input.x = input.z = input.pitch = 0
    input.turn = Number(held.has('KeyE')) - Number(held.has('KeyQ'))
    input.pad = !!pad
    if (!pad) {
      if (pressed.size || focus) {
        pressed.clear()
        clear()
      }
      return input
    }
    input.x = axis(pad.axes[0])
    input.z = axis(pad.axes[1])
    input.turn += axis(pad.axes[2])
    input.pitch = axis(pad.axes[3])
    const items = controls()
    if (focus && !items.some(([id]) => id === focus)) clear()
    pad.buttons.forEach((button, i) => {
      if (!button.pressed) return void pressed.delete(i)
      if (pressed.has(i)) return
      pressed.add(i)
      if (i === 4 || i === 5) {
        if (!items.length) return
        const index = items.findIndex(([id]) => id === focus)
        const step = i === 4 ? -1 : 1
        clear()
        focus = items[((index < 0 && step < 0 ? 0 : index) + step + items.length) % items.length][0]
        document.getElementById('tool-' + focus)?.classList.add('rail-focus')
        return
      }
      const cmd = [focus || 'aim', 'back', 'doors', 'pilot', '', '', 'horn', 'view', '', 'options'][i]
      if (cmd) {
        clear()
        action(cmd)
      }
    })
    return input
  }
  return { read, key, cancel }
}
