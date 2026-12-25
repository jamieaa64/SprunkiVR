// Keep the file in the browser. Each load gets a fresh, opaque-origin
// frame so closing it also discards the VM, audio and keyboard listeners.
export function scratchComparison(stopTake) {
  const input = document.getElementById('scratch-file')
  const open = document.getElementById('scratch-open')
  const close = document.getElementById('scratch-close')
  const label = document.getElementById('scratch-name')
  const stage = document.getElementById('scratch-stage')
  const compare = document.getElementById('compare-costume')
  const hint = label.textContent

  function clear() {
    stage.replaceChildren()
    stage.hidden = close.hidden = true
    label.textContent = hint
    open.textContent = 'Open .sb3'
  }
  open.onclick = () => input.click()
  close.onclick = () => {
    clear()
    open.focus()
  }
  window.addEventListener('hashchange', () => {
    if (!/^#(characters|visitors)(\/|$)/.test(location.hash)) clear()
  })
  input.onchange = async () => {
    const file = input.files[0]
    input.value = ''
    if (!file) return
    if (!/\.sb3$/i.test(file.name) || !file.size) {
      label.textContent = 'Choose a non-empty Scratch 3 project (.sb3).'
      return
    }
    stopTake()
    if (compare.getAttribute('aria-pressed') === 'true') compare.click()
    const frame = document.createElement('iframe')
    frame.title = 'Local Scratch project'
    frame.sandbox = 'allow-scripts'
    frame.referrerPolicy = 'no-referrer'
    stage.replaceChildren()
    stage.hidden = close.hidden = false
    label.textContent = file.name
    open.textContent = 'Change .sb3'
    const loading = document.createElement('span')
    loading.textContent = 'Opening player…'
    stage.append(loading)
    try {
      const [{ default: html }, { default: engine }] = await Promise.all([
        import('./scratch-player.html?raw'),
        import('@turbowarp/scaffolding/with-music?raw'),
      ])
      if (!loading.isConnected) return
      // Only trusted player code enters the markup. The file goes by
      // structured clone to this sandbox, which has no addressable origin.
      const nonce = crypto.getRandomValues(new Uint32Array(4)).join('')
      frame.srcdoc = html.replaceAll('PLAYER_NONCE', nonce).replace('/* ENGINE */', () => engine)
      frame.addEventListener('load', () => frame.contentWindow.postMessage(file, '*'), { once: true })
      stage.replaceChildren(frame)
    } catch {
      if (loading.isConnected) loading.textContent = 'Player unavailable. Check the dev installation.'
    }
  }
}
