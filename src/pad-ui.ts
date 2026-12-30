// Keep controller focus separate from keyboard focus. Typing, the native
// touchscreen keyboard and the browser's Tab order still belong to the user.
const selector = 'button:not(:disabled, #tool-left, #tool-right, #pointer-mode), input:not(:disabled), select:not(:disabled), a[href], #names .name'
const visible = (el: HTMLElement) => el.isConnected && el.getClientRects().length > 0 &&
  getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert], [hidden]')

export function padUI() {
  const overlay = document.createElement('div')
  overlay.id = 'pad-overlay'
  overlay.setAttribute('aria-hidden', 'true')
  overlay.hidden = true
  const hints = document.createElement('div')
  hints.id = 'pad-hints'
  const cursor = document.createElement('div')
  cursor.id = 'pad-cursor'
  const badge = document.createElement('span')
  badge.id = 'pad-accept'
  badge.textContent = 'A'
  overlay.append(cursor, hints, badge)
  document.body.append(overlay)
  let root: HTMLElement = document.body
  let selected: HTMLElement | undefined
  let lastTip = ''
  let x = innerWidth / 2, y = innerHeight / 2
  function mark(el?: HTMLElement) {
    if (el === selected) return
    selected?.classList.remove('pad-focus')
    selected = el
    if (!el) return
    el.classList.add('pad-focus')
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function focus() {
    if (selected && !visible(selected)) mark()
    return selected
  }
  function items(tools = false) {
    const list = [...root.querySelectorAll<HTMLElement>(selector)].filter(visible)
    if (tools) {
      const actions = list.filter(el => el.id.startsWith('tool-') && !['tool-left', 'tool-right'].includes(el.id))
      if (actions.length) return actions
    }
    return list
  }
  // Follow the actual positions, including wrapped rows and the two halves
  // of the spelling keyboard. Bumpers also provide a linear fallback.
  function navigate(dx: number, dy: number, cycle = 0, tools = false) {
    const list = items(tools)
    const from = focus()
    if (!from || !list.includes(from)) {
      return mark(cycle < 0 ? list.at(-1) : list.find(el => el.matches(
        '#choices > button:not(#output), #social button, #card-album button, .says-thumbs button, #tools button',
      )) ?? list[0])
    }
    if (cycle) return mark(list[(list.indexOf(from) + cycle + list.length) % list.length])
    if (from instanceof HTMLSelectElement && dx) {
      const next = from.selectedIndex + dx
      if (from.options[next] && !from.options[next].disabled) {
        from.selectedIndex = next
        from.dispatchEvent(new Event('change', { bubbles: true }))
      }
      return
    }
    const rect = from.getBoundingClientRect()
    let best = Infinity, target = from
    for (const el of list) {
      const r = el.getBoundingClientRect()
      const a = r.left - rect.left + (r.width - rect.width) / 2
      const b = r.top - rect.top + (r.height - rect.height) / 2
      const forward = a * dx + b * dy
      if (forward < 3) continue
      const across = Math.abs(a * dy - b * dx)
      const score = forward + across * 2 + across ** 2 / forward
      if (score < best) {
        best = score
        target = el
      }
    }
    mark(target)
  }
  function hit() {
    const el = document.elementFromPoint(Math.min(innerWidth - 1, x), Math.min(innerHeight - 1, y))
    return el && root.contains(el) ? el : null
  }
  function move(dx: number, dy: number) {
    mark()
    x = Math.max(1, Math.min(innerWidth - 1, x + dx))
    y = Math.max(1, Math.min(innerHeight - 1, y + dy))
  }
  window.addEventListener('resize', () => move(0, 0))
  function activate(atCursor: boolean) {
    const el = focus() ?? (atCursor ? hit()?.closest<HTMLElement>(selector) : undefined)
    if (!el || !visible(el) || el.closest('[aria-busy=true]')) return false
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
      mark(el)
      el.focus()
      if (el instanceof HTMLInputElement && ['checkbox', 'radio'].includes(el.type)) el.click()
    } else {
      const id = el.id
      el.click()
      // The shelf and profile keyboard replace nodes even on small changes.
      if (!el.isConnected) {
        const updated = document.getElementById(id)
        mark(updated && root.contains(updated) && visible(updated) ? updated : undefined)
      }
    }
    return true
  }
  function scroll(amount: number) {
    let el = focus() ?? hit()
    while (el && el !== document.body) {
      if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) {
        el.scrollTop += amount
        return
      }
      el = el.parentElement
    }
  }
  // Only the selected target gets a button prompt. The short entry tip
  // fades away and stays gone until the player enters a different activity.
  function draw(tip: string, show: boolean, held: boolean, center: boolean, mouse = false) {
    const hide = !tip && !center
    if (hide && overlay.hidden) return
    if (hide !== overlay.hidden) overlay.hidden = hide
    if (tip !== lastTip) {
      lastTip = tip
      hints.replaceChildren()
      if (tip) {
        const [key, ...words] = tip.split(' ')
        const icon = document.createElement('b')
        icon.textContent = icon.dataset.key = key
        const view = document.createElement('b')
        view.textContent = 'View'
        hints.append(icon, words.join(' '))
        if (key !== 'B') hints.append(view, 'Controls')
        hints.animate([{ opacity: 1 }, { opacity: 1, offset: .78 }, { opacity: 0 }],
          { duration: 3200, fill: 'forwards' })
      }
    }
    const hideCursor = !center && (!show || mouse)
    if (cursor.hidden !== hideCursor) cursor.hidden = hideCursor
    if (!cursor.hidden) {
      cursor.classList.toggle('held', held)
      cursor.classList.toggle('center', center)
      cursor.style.transform = 'translate(' + (center ? innerWidth / 2 : x) + 'px,' +
        (center ? innerHeight / 2 : y) + 'px)'
    }
    const target = tip && !held && (focus() ?? (show && hit()?.closest(selector)))
    if (badge.hidden !== !target) badge.hidden = !target
    if (target) {
      const box = target.getBoundingClientRect()
      badge.style.left = Math.min(innerWidth - 17, box.right - 3) + 'px'
      badge.style.top = Math.max(17, box.top + 3) + 'px'
    }
  }
  return {
    focus, mark, navigate, activate, hit, move, draw, scroll,
    get x() { return x }, get y() { return y },
    followMouse(clientX: number, clientY: number) {
      mark()
      x = clientX
      y = clientY
    },
    scope(dialog: HTMLDialogElement | null) {
      root = dialog ?? document.body
      mark()
      // A modal lives above the page in the browser's top layer.
      if (overlay.parentElement !== root) root.append(overlay)
    },
  }
}
