import type { Link } from './link'
import type { profiles } from './saves.mjs'

type SaveBook = ReturnType<typeof profiles>
type Card = {
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  bg: string
  action?: () => void
  size: number
}
const cream = '#fffdf5',
  mint = '#85edc1',
  sunny = '#ffe266',
  pink = '#ffaea8'

// Keep the code keypad open for the whole edit, even if the next letter is tapped.
export function lobby(
  book: SaveBook,
  room: Link,
  changeProfile: (n: number) => void,
  redraw: () => void,
  choose: () => void,
  unlock: () => void,
  waiting: () => boolean,
  multiplayer: () => boolean,
  controls: () => void,
  studio: () => void,
) {
  let edit: '' | 'name' | 'join' = '',
    value = ''
  const secret = 'SPRUNKIDEV'
  let prefix = ''
  const validCode = (code: string) => /^[2-9A-HJ-NP-Z]{6}$/.test(code)
  const key = (letter: string) => {
    if (!edit) return
    if (letter === 'Backspace') {
      prefix = prefix.slice(0, -1)
      value = prefix.slice(-1) || value.slice(0, -1)
    } else if (letter === 'Escape') edit = ''
    else if (letter === 'Enter') {
      if (edit === 'name' && value.length === 1) {
        book.rename(value)
        edit = ''
      }
      if (edit === 'join' && multiplayer() && validCode(value)) {
        edit = ''
        unlock()
        room.open(book.current.name, value)
      }
    } else if (/^[a-zA-Z]$/.test(letter) || (edit === 'join' && /^[2-9]$/.test(letter))) {
      const next = letter.toUpperCase()
      if (edit === 'name') {
        value = next
        // Only keep the part that could still be the code. Never rename or send it.
        prefix = secret.startsWith(prefix + next) ? prefix + next : next === secret[0] ? next : ''
        if (prefix === secret && room.state === 'idle') {
          edit = value = prefix = ''
          studio()
          return
        }
      } else value = (value + next).slice(0, 6)
    }
    redraw()
  }
  let keypad = false
  const start = (mode: 'name' | 'join') => {
    keypad = document.body.classList.contains('using-pad')
    edit = mode
    prefix = value = ''
    redraw()
  }
  function cards() {
    const items: Card[] = []
    function card(
      id: string,
      label: string,
      x: number,
      y: number,
      w: number,
      h: number,
      bg = cream,
      action?: () => void,
      size = 48,
    ) {
      items.push({ id, label, x, y, w, h, bg, action, size })
    }
    const title = (label: string) => card('room-title', label, 20, 10, 1160, 104, cream, undefined, 51)
    const sub = (label: string) => card('room-hint', label, 20, 137, 1160, 82, cream, undefined, 36)
    const exit = () => room.leave()
    const name = book.current.name
    if (edit) {
      title(edit === 'name' ? 'Pick one letter' : 'Enter the private code')
      card(
        'entry',
        (prefix.length > 2 ? prefix : value)
          .padEnd(edit === 'name' ? 1 : 6, '_')
          .split('')
          .join(prefix ? '' : '  '),
        250,
        134,
        700,
        91,
        mint,
      )
      const keys = edit === 'name' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
      const columns = edit === 'name' ? 7 : 9
      const width = Math.floor(1170 / columns)
      for (let i = 0; i < keys.length + 2; i++) {
        const letter = keys[i] ?? (i === keys.length ? '⌫' : 'Back')
        card(
          'letter-' + i,
          letter,
          20 + (i % columns) * width,
          247 + Math.floor(i / columns) * 92,
          width - 12,
          76,
          i >= keys.length ? pink : cream,
          () => key(i === keys.length ? 'Backspace' : i > keys.length ? 'Escape' : letter),
          39,
        )
      }
      card(
        'submit-entry',
        edit === 'name' ? 'Save name' : 'Request to join',
        220,
        628,
        760,
        94,
        sunny,
        () => key('Enter'),
      )
    } else if (room.live) {
      title(room.role === 'host'
        ? 'Host ' + name + ' (you)  •  Guest ' + room.peer
        : 'Host ' + room.peer + '  •  Guest ' + name + ' (you)')
      sub(
        waiting()
          ? 'Waiting for ' + room.peer + ' to be ready'
          : room.role === 'host'
            ? 'Choose a game for both players'
            : 'Waiting for ' + room.peer + ' to choose a game',
      )
      if (waiting()) card('cancel-start', 'Cancel', 160, 290, 880, 133, sunny, choose)
      else if (room.role === 'host')
        card('choose-game', 'Choose game', 160, 290, 880, 133, sunny, choose)
      card('leave-room', 'Leave server', 240, 508, 720, 112, pink, exit)
    } else if (room.state !== 'idle') {
      const host = room.state === 'hosting'
      title(host ? 'Private server' : room.state === 'waiting' ? 'Waiting for approval' : 'Connecting…')
      sub(
        room.pending
          ? room.pending + ' wants to join. Is that your friend?'
          : host
            ? 'Share this code only with your friend. It expires in 5 minutes.'
            : 'Keep this window open',
      )
      if (room.code) card('room-code', room.code, 200, 255, 800, 124, mint, undefined, 78)
      if (room.pending) {
        card('accept', 'Accept', 65, 423, 515, 118, sunny, () => {
          unlock()
          room.decide(true)
        })
        card('reject', 'Reject', 620, 423, 515, 118, pink, () => room.decide(false))
      }
      card('cancel-room', host ? 'Close server' : 'Cancel', 300, 605, 600, 95, cream, exit)
    } else {
      title('Local profiles')
      book.list.forEach((p, i) =>
        card(
          'profile-' + i,
          i + 1 + '  •  ' + p.name,
          20 + i * 393,
          141,
          372,
          125,
          i === book.active ? mint : cream,
          () => changeProfile(i),
          61,
        ),
      )
      card('rename', 'Change name', 22, 305, 405, 87, cream, () => start('name'), 39)
      card(
        'records',
        'Best   •   Jump ' + book.current.hop + ' m   •   Blaster ' + book.current.blaster,
        454,
        305,
        725,
        87,
        cream,
        undefined,
        34,
      )
      card(
        'room-hint',
        room.error ||
          (!book.available
            ? 'Storage unavailable • progress is temporary'
            : multiplayer()
              ? room.available ? 'Private room  •  two players' : 'Multiplayer needs a relay on this site'
              : 'Multiplayer is off · Enable in Settings'),
        20,
        443,
        1160,
        82,
        room.error ? pink : cream,
        undefined,
        39,
      )
      if (!multiplayer()) {
        card('player-controls', 'Multiplayer settings', 20, 565, 1160, 132, sunny, controls)
        return items
      }
      if (!room.available) return items
      card('create', 'Create Server', 20, 565, 566, 132, sunny, () => {
        unlock()
        if (multiplayer()) room.open(name)
      })
      card('join', 'Join Server', 614, 565, 566, 132, sunny, () => start('join'))
    }
    return items
  }
  const panel = document.getElementById('social')!
  function joinForm() {
    // Leave the field in place when the phone keyboard resizes the viewport.
    if (panel.querySelector('form')) return
    const form = document.createElement('form')
    form.innerHTML = `
      <label for="entry">Enter or paste the private code</label>
      <input id="entry" type="text" autocomplete="off" autocorrect="off"
        autocapitalize="characters" spellcheck="false" enterkeyhint="go"
        placeholder="6 characters" aria-describedby="code-hint">
      <small id="code-hint">Use letters A–Z except I and O, and numbers 2–9.</small>
      <button type="submit" id="submit-entry">Request to join</button>
      <button type="button" id="cancel-entry">Back</button>`
    const field = form.querySelector('input')!
    const submit = form.querySelector('button')!
    field.value = value
    function check() {
      const code = field.value.trim().toUpperCase()
      submit.disabled = !validCode(code)
      value = submit.disabled ? '' : code
    }
    check()
    field.oninput = check
    form.onsubmit = event => {
      event.preventDefault()
      check()
      if (!submit.disabled) key('Enter')
    }
    form.querySelector<HTMLButtonElement>('#cancel-entry')!.onclick = () => key('Escape')
    panel.replaceChildren(form)
    field.focus()
  }
  function render(immersive: boolean) {
    if (edit === 'join' && !immersive && !keypad) return joinForm()
    panel.replaceChildren()
    for (const item of cards()) {
      const el = document.createElement(item.action ? 'button' : 'div')
      el.id = item.id
      el.textContent = item.label
      if (item.action) el.onclick = item.action
      if (item.id === 'room-hint') el.setAttribute('role', 'status')
      if (item.id.startsWith('profile-'))
        el.setAttribute('aria-pressed', String(item.id === 'profile-' + book.active))
      Object.assign(el.style, {
        left: item.x / 12 + '%',
        top: item.y / 7.4 + '%',
        width: item.w / 12 + '%',
        height: item.h / 7.4 + '%',
        background: item.bg,
        fontSize: item.size / 12 + 'cqw',
      })
      panel.append(el)
    }
  }
  return {
    cards,
    render,
    key,
    close() {
      edit = value = prefix = ''
      panel.replaceChildren()
    },
    get editing() {
      return edit
    },
  }
}
