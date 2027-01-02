// The spelling field holds the same selection and text for both thumb pads,
// physical keyboards and VR.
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
  pads.id = 'says-keys'
  panel.append(pads)
  const toggle = panel.querySelector<HTMLButtonElement>('#says-keyboard')!
  // Preserve an explicit choice when a Steam mouse event changes input mode.
  let manual: boolean | undefined
  toggle.onclick = () => {
    manual = !panel.classList.contains('split-keys')
    layout()
  }
  const touch = matchMedia('(any-pointer: coarse)')
  function layout() {
    const split = manual ?? (navigator.maxTouchPoints > 0 || touch.matches ||
      document.body.matches('.using-pad, .deck-mode'))
    const mode = split ? 'none' : 'text'
    if (input.inputMode !== mode && document.activeElement === input) input.blur()
    input.inputMode = mode
    toggle.setAttribute('aria-pressed', String(split))
    input.setAttribute('virtualkeyboardpolicy', split ? 'manual' : 'auto')
    panel.classList.toggle('split-keys', split)
    pads.hidden = !split || input.form!.hidden
  }
  touch.addEventListener('change', layout, { signal })
  document.addEventListener('padchange', layout, { signal })

  // Some phone browsers still show their keyboard when a label or field
  // focuses by touch. Leave keyboard navigation and mouse selection intact.
  input.form!.addEventListener(
    'pointerdown',
    (event) => {
      if (
        input.inputMode === 'none' && event.pointerType === 'touch' &&
        event.target instanceof Element &&
        event.target.closest('label, input')
      )
        event.preventDefault()
    },
    { signal },
  )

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
    ['QWERT', 'ASDFG', 'ZXCV'],
    ['YUIOP', 'HJKL⌫', 'BNM ↵'],
  ]) {
    const pad = document.createElement('div')
    pads.append(pad)
    for (const key of rows.join('')) {
      const el = document.createElement('button')
      el.type = 'button'
      el.textContent = key === ' ' ? '␣' : key === '↵' ? 'Enter' : key
      if (key === '⌫') el.setAttribute('aria-label', 'Delete')
      if (key === ' ') {
        el.className = 'says-space'
        el.setAttribute('aria-label', 'Space')
      }
      if (key === '↵') el.id = 'says-enter'
      el.onpointerdown = (event) => event.preventDefault()
      el.onclick = key === '↵' ? go : () => insert(key === '⌫' ? '' : key.toLowerCase())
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
