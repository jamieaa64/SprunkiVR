// Steam Input can send just the printable key.
export function keyboardCode({ code, key }: KeyboardEvent) {
  return code || (key === ' ' ? 'Space' : /^[a-z]$/i.test(key) ? 'Key' + key.toUpperCase() : key)
}

const directions: Record<string, ['x' | 'z', number]> = {
  KeyA: ['x', -1], ArrowLeft: ['x', -1],
  KeyD: ['x', 1], ArrowRight: ['x', 1],
  KeyW: ['z', -1], ArrowUp: ['z', -1],
  KeyS: ['z', 1], ArrowDown: ['z', 1],
}

export function horizontalKey(code: string) {
  return directions[code]?.[0] === 'x'
}

export function movementKeys(accept: (axis: 'x' | 'z', event: KeyboardEvent) => boolean) {
  // Track physical keys separately so releasing an arrow can reveal a
  // still-held letter. Auto-repeat must never change the order.
  const held = { x: [] as string[], z: [] as string[] }
  window.addEventListener('keydown', e => {
    const code = keyboardCode(e)
    const direction = directions[code]
    if (!direction || e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
        e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]') ||
        !accept(direction[0], e)) return
    // Resolve movement before Steam Input converts keys into unordered stick bits.
    e.preventDefault()
    const keys = held[direction[0]]
    if (!keys.includes(code)) keys.push(code)
  }, true)
  // Release even when a menu has opened or focus changed mid-stride.
  window.addEventListener('keyup', e => {
    const code = keyboardCode(e)
    const direction = directions[code]
    if (!direction) return
    const keys = held[direction[0]]
    const index = keys.indexOf(code)
    if (index !== -1) keys.splice(index, 1)
  }, true)

  function latest(keys: string[]) {
    const code = keys.at(-1)
    return code ? directions[code][1] : 0
  }
  return {
    get x() { return latest(held.x) },
    get z() { return latest(held.z) },
    clear() { held.x.length = held.z.length = 0 },
  }
}
