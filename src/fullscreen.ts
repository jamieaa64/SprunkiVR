// Request the whole document so the music clock and exit control stay visible.
export function fullscreen(button: HTMLElement) {
  const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
  const doc = document as Document & {
    webkitFullscreenElement?: Element
    webkitExitFullscreen?: () => void
  }
  const native = () => doc.fullscreenElement || doc.webkitFullscreenElement
  const compact = () => root.classList.contains('compact')
  function update() {
    const active = !!native() || compact()
    button.setAttribute('aria-pressed', String(active))
    button.title = compact() ? 'Exit compact view' : active ? 'Exit full screen' : 'Full screen'
    button.setAttribute('aria-label', button.title)
  }
  function fallback() {
    if (!native()) root.classList.add('compact')
    update()
  }
  button.onclick = async () => {
    if (compact()) {
      root.classList.remove('compact')
      update()
    } else if (native()) {
      if (doc.exitFullscreen) await doc.exitFullscreen()
      else doc.webkitExitFullscreen?.()
    } else {
      try {
        if (root.requestFullscreen) await root.requestFullscreen()
        else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen()
        else fallback()
      } catch {
        fallback()
      }
    }
  }
  doc.addEventListener('fullscreenchange', update)
  doc.addEventListener('webkitfullscreenchange', update)
  doc.addEventListener('webkitfullscreenerror', fallback)
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && compact()) {
      event.preventDefault()
      root.classList.remove('compact')
      update()
    }
  })
}
