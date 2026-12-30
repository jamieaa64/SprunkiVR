const bindings: Record<string, string> = {
  KeyJ: 'jump', KeyI: 'inspector', Space: 'context', KeyF: 'aim', KeyH: 'horn', KeyR: 'pilot', KeyG: 'cabDoor', KeyC: 'view',
  KeyZ: 'turn', KeyB: 'stand', KeyX: 'doors', KeyU: 'transfer', KeyV: 'route', KeyL: 'line', KeyM: 'options', KeyT: 'depot', Escape: 'back',
}

export function railInput(action: (id: string) => void) {
  const held = new Set<string>()
  return {
    key(code: string, down: boolean) {
      if (!down) return void held.delete(code)
      held.add(code)
      if (bindings[code]) action(bindings[code])
    },
    cancel: () => held.clear(),
    get turn() { return Number(held.has('KeyE')) - Number(held.has('KeyQ')) },
  }
}
