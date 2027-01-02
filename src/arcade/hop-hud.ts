// The live status keeps the full run description for screen readers.
export function jumpHud() {
  const storage = (__ITCH__ ? 'sprunkivr.itch.' + __GAME__ + '.' : '') + 'sprunkivr.jump.controls'
  const modes = ['Auto', 'On', 'Off']
  let mode = 'Auto'
  try {
    const saved = localStorage.getItem(storage)
    if (saved && modes.includes(saved)) mode = saved
  } catch { /* Private browsing may block storage. */ }
  function cycle() {
    mode = modes[(modes.indexOf(mode) + 1) % modes.length]
    try { localStorage.setItem(storage, mode) } catch { /* Use for this visit. */ }
  }
  const root = document.createElement('div')
  root.id = 'jump-hud'
  root.setAttribute('aria-hidden', 'true')
  function stat(name: string, art: string) {
    const badge = document.createElement('span')
    badge.id = 'jump-' + name
    badge.innerHTML = `<svg viewBox="0 0 32 32" stroke="currentColor" stroke-width="2.4"
      stroke-linecap="round" stroke-linejoin="round">${art}</svg>`
    const value = document.createElement('b')
    badge.append(value)
    root.append(badge)
    return (text: string) => {
      if (value.textContent !== text) value.textContent = text
    }
  }
  const hearts = stat('health', `
    <path fill="#ff5570" d="M16 28C13 26 2 18 2 11a7.6 7.6 0 0 1 14-4 7.6 7.6 0 0 1 14 4c0 7-11 15-14 17Z"/>
    <path stroke="white" d="M6 11q.5-3 3.5-3.5"/>`)
  const friends = stat('friends', `
    <path fill="#6ce8a0" d="M16 10V6m-3-2a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 20a13 11 0 1 0 26 0 13 11 0 1 0-26 0"/>
    <g fill="white" stroke-width="1.6"><ellipse cx="11" cy="18" rx="4" ry="5"/><ellipse cx="21" cy="18" rx="4" ry="5"/></g>
    <path d="M12 18v1m8-1v1m-7 6q3 3 6 0" fill="none"/>`)
  const notes = stat('notes', `
    <path fill="#ffca34" d="M13 20V5l15-3v20c0 6-12 8-12 2 0-3 4-5 8-5V10l-7 1.5V24c0 7-13 9-13 2 0-4 5-6 9-6Z"/>`)
  const hint = document.createElement('small')
  root.append(hint)
  return {
    get controls() { return mode },
    cycle,
    draw(bar: HTMLElement, lives: number, saved: number, total: number, score: number, tip: string) {
      if (!root.isConnected) bar.append(root)
      if (document.body.dataset.jumpPads !== mode) document.body.dataset.jumpPads = mode
      hearts(String(lives))
      friends(saved + '/' + total)
      notes(String(score))
      hint.textContent = tip
      return `♥ ${lives}    ☺ ${saved}/${total}    ♫ ${score}    ${tip}`.trim()
    },
    close() {
      if (root.isConnected) delete document.body.dataset.jumpPads
      root.remove()
    },
  }
}
