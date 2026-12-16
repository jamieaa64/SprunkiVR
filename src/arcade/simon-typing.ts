// Keep the real text field as the single source of truth for selection,
// editing, hardware keyboards and the native portrait phone keyboard.
export function spelling(
  panel: HTMLElement,
  input: HTMLInputElement,
  edited: () => void,
  go: () => void,
  inVR: () => boolean,
  signal: AbortSignal,
) {
  const pads = document.createElement('div')
  pads.className = 'says-thumbs'
  pads.setAttribute('aria-label', 'Split keyboard')
  panel.append(pads)
  const wide = matchMedia('(min-width: 600px), (orientation: landscape)')
  function layout() {
    const split =
      wide.matches && (navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches)
    const mode = split ? 'none' : 'text'
    if (input.inputMode !== mode && document.activeElement === input) input.blur()
    input.inputMode = mode
    input.placeholder = split ? 'Spell…' : 'Spell a word'
    panel.classList.toggle('split-keys', split)
    pads.hidden = !split || input.form!.hidden
  }
  wide.addEventListener('change', layout, { signal })

  function insert(key: string) {
    const end = input.selectionEnd ?? input.value.length
    let start = input.selectionStart ?? end
    if (!key && start === end) start = Math.max(0, start - 1)
    if (input.value.length + key.length - (end - start) > input.maxLength) return
    input.setRangeText(key, start, end, 'end')
    input.scrollLeft = input.scrollWidth
    edited()
  }
  for (const rows of [
    ['QWERT', 'ASDFG', 'ZXCVB'],
    ['YUIOP', 'HJKL⌫', 'NM '],
  ]) {
    const pad = document.createElement('div')
    pads.append(pad)
    for (const key of rows.join('')) {
      const el = document.createElement('button')
      el.type = 'button'
      el.textContent = key === ' ' ? 'Space' : key
      if (key === '⌫') el.setAttribute('aria-label', 'Delete')
      if (key === ' ') el.className = 'says-space'
      el.onpointerdown = (event) => event.preventDefault()
      el.onclick = () => insert(key === '⌫' ? '' : key.toLowerCase())
      pad.append(el)
    }
  }
  // Capture the first letter before camera hotkeys. Leave browser, accessibility
  // and composition shortcuts alone, including Enter on a focused button.
  window.addEventListener(
    'keydown',
    (event) => {
      if (
        (panel.hidden && !inVR()) ||
        input.form!.hidden ||
        event.isComposing ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.body.classList.contains('picking') ||
        document.querySelector('dialog[open]') ||
        (event.target instanceof Element &&
          event.target.closest('input,textarea,select,[contenteditable]'))
      )
        return
      const key = event.key
      if (event.target instanceof HTMLButtonElement && (key === ' ' || key === 'Enter')) return
      if (key !== 'Enter' && key !== 'Backspace' && key.length !== 1) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (!inVR()) input.focus({ preventScroll: true })
      if (key === 'Enter') go()
      else insert(key === 'Backspace' ? '' : key)
    },
    { capture: true, signal },
  )
  return { layout, insert }
}
