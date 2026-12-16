import { groups } from '../src/characters/actions/clips.mjs'

export function animationRequests({ byId, writable, refresh }) {
  const endpoint = '/__dev/animation-requests'
  const list = byId('request-list')
  const status = byId('request-status')
  const save = byId('save-requests')
  const reload = byId('reload-requests')
  const create = byId('new-request')
  const undo = byId('undo-request')
  let saved, removed
  let busy = false

  function read(row) {
    const value = (field) => row.querySelector('[name=' + field + ']').value
    return {
      title: value('title'),
      synonyms: value('synonyms')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      group: value('group').trim(),
      description: value('description'),
    }
  }

  // A spare row is for typing, never an empty request in the Git file.
  const filled = (item) => item.title || item.synonyms.length || item.group || item.description
  const entries = () => Array.from(list.rows, read).filter(filled)
  const dirty = (items = entries()) =>
    saved && JSON.stringify(items) !== JSON.stringify(saved.items)

  function message(text, problem = false) {
    status.textContent = text
    status.classList.toggle('problem', problem)
  }

  function update(changed = false) {
    const items = entries()
    const modified = dirty(items)
    const canEdit = writable() && saved && !busy
    save.disabled = !canEdit || !modified
    undo.hidden = !removed
    byId('pending-count').textContent = items.length + ' pending'
    if (changed) return message(modified ? 'Unsaved changes' : 'Up to date')
    create.disabled = !canEdit
    reload.disabled = busy
    undo.disabled = busy
    for (const field of list.querySelectorAll('input, textarea')) field.readOnly = !canEdit
    for (const button of list.querySelectorAll('button')) button.disabled = !canEdit
  }

  function addRow(item = {}) {
    const row = byId('request-row').content.firstElementChild.cloneNode(true)
    for (const field of row.querySelectorAll('[name]')) {
      const value = item[field.name]
      field.value = Array.isArray(value) ? value.join(', ') : (value ?? '')
    }
    row.querySelector('button').hidden = !writable()
    list.append(row)
    return row
  }

  function numberRows() {
    Array.from(list.rows).forEach((row, i) => {
      row.querySelector('th').textContent = i + 1
      row.querySelector('button').setAttribute('aria-label', 'Remove row ' + (i + 1))
    })
  }

  function suggestions() {
    const options = new Set([
      ...groups,
      ...entries()
        .map((row) => row.group)
        .filter(Boolean),
    ])
    byId('request-groups').replaceChildren(...Array.from(options, (name) => new Option(name, name)))
  }

  function nextRow(row) {
    const next = row?.nextElementSibling || addRow()
    numberRows()
    next.querySelector('input').focus()
  }

  function validate() {
    const titles = new Set()
    for (const row of list.rows) {
      const item = read(row)
      if (!filled(item)) continue
      const key = item.title.trim().toLowerCase()
      if (!key || titles.has(key)) {
        const input = row.querySelector('input')
        message(
          'Row ' + (row.sectionRowIndex + 1) + (key ? ' has a duplicate title' : ' needs a title'),
          true,
        )
        input.focus()
        input.select()
        return false
      }
      titles.add(key)
    }
    return true
  }

  async function sync(write = false) {
    if (busy || (write && (save.disabled || !validate()))) return
    busy = true
    update()
    message(write ? 'Saving…' : 'Loading…')
    try {
      const response = await fetch(
        endpoint,
        write
          ? {
              method: 'POST',
              headers: { 'X-Sprunki': 'dashboard', 'Content-Type': 'application/json' },
              body: JSON.stringify({ version: saved.version, items: entries() }),
            }
          : {},
      )
      if (!response.ok) throw Error(await response.text())
      saved = await response.json()
      removed = undefined
      list.replaceChildren()
      saved.items.forEach(addRow)
      if (writable()) {
        const blank = addRow()
        if (write || !saved.items.length) blank.querySelector('input').focus()
      }
      numberRows()
      suggestions()
      message(!writable() ? 'View only on Wi-Fi' : write ? 'List saved' : 'Up to date')
      if (write) refresh().catch(() => message('List saved. Could not refresh Git status.'))
    } catch (error) {
      message(error.message, true)
    } finally {
      busy = false
      update()
    }
  }

  create.onclick = () => nextRow()
  list.oninput = () => update(true)
  list.onchange = (event) => {
    if (event.target.name === 'group') suggestions()
  }
  list.onkeydown = (event) => {
    if (!writable() || busy || event.isComposing || event.shiftKey || !event.target.name) return
    const row = event.target.closest('tr')
    const tabFromLast =
      event.key === 'Tab' &&
      event.target.name === 'description' &&
      !row.nextElementSibling &&
      filled(read(row))
    if (event.key === 'Enter' || tabFromLast) {
      event.preventDefault()
      nextRow(row)
    }
  }
  list.onclick = (event) => {
    const button = event.target.closest('button')
    if (!button || !writable() || busy) return
    const row = button.closest('tr')
    removed = { index: row.sectionRowIndex, row }
    row.remove()
    if (!list.rows.length) addRow()
    numberRows()
    update(true)
  }
  undo.onclick = () => {
    list.insertBefore(removed.row, list.rows[removed.index] ?? null)
    removed = undefined
    numberRows()
    update(true)
  }
  save.onclick = () => sync(true)
  byId('new-animations').onkeydown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      sync(true)
    }
  }
  reload.onclick = () => {
    if (!dirty() || confirm('Discard unsaved changes and reload the saved list?')) sync()
  }
  window.addEventListener('beforeunload', (event) => {
    if (!dirty()) return
    event.preventDefault()
    event.returnValue = true
  })
  document.querySelector('a[href="#new-animations"]').onclick = () => {
    byId('back-to-clips').href = location.hash
  }
  return () => {
    if (!dirty()) sync()
  }
}
