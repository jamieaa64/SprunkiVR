import { groups } from '../src/characters/actions/clips.mjs'

export function animationRequests({ byId, element, writable, refresh }) {
  const endpoint = '/__dev/animation-requests'
  const editor = byId('request-editor')
  const form = byId('request-form')
  const fields = form.elements
  const list = byId('request-list')
  const status = byId('request-status')
  const save = byId('save-requests')
  const reload = byId('reload-requests')
  const create = byId('new-request')
  let saved, editing
  let items = []
  let busy = false

  const dirty = () => saved && JSON.stringify(items) !== JSON.stringify(saved.items)
  function message(text, problem = false) {
    status.textContent = text
    status.classList.toggle('problem', problem)
  }

  function edit(index) {
    editing = index
    const item = items[index]
    byId('editor-title').textContent = item ? 'Edit animation' : 'New animation'
    byId('add-request').textContent = item ? 'Update list' : 'Add to list'
    fields.title.value = item?.title ?? ''
    fields.title.setCustomValidity('')
    fields.group.value = item?.group ?? ''
    fields.description.value = item?.description ?? ''
    fields.synonyms.value = item?.synonyms.join(', ') ?? ''
    const options = new Set([...groups, ...items.map((row) => row.group).filter(Boolean)])
    byId('request-groups').replaceChildren(...Array.from(options, (name) => new Option(name, name)))
    editor.showModal()
    fields.title.focus()
  }

  function render() {
    const canEdit = writable() && !!saved && !busy
    create.disabled = !canEdit
    save.disabled = !canEdit || !dirty()
    reload.disabled = busy
    byId('pending-count').textContent = 'Pending (' + items.length + ')'
    list.replaceChildren()
    if (!saved) return
    if (!items.length) {
      const empty = element('article', '', 'empty')
      empty.append(element('h2', 'No animations waiting'))
      if (writable()) empty.append(element('p', 'Choose New to add your first idea.'))
      list.append(empty)
    }
    items.forEach((item, index) => {
      const row = element('div', '', 'record')
      const info = element('div', '', 'request-info')
      info.append(element('b', item.title))
      if (item.group) info.append(element('span', item.group))
      if (item.synonyms.length) info.append(element('small', 'Synonyms · ' + item.synonyms.join(', ')))
      if (item.description) info.append(element('p', item.description))
      row.append(info)
      if (writable()) {
        const change = element('button', 'Edit')
        const remove = element('button', 'Remove')
        change.disabled = remove.disabled = busy
        change.onclick = () => edit(index)
        remove.onclick = () => {
          if (!confirm('Remove “' + item.title + '” from the list?')) return
          items.splice(index, 1)
          changed()
        }
        row.append(change, remove)
      }
      list.append(row)
    })
  }

  function changed() {
    render()
    message(dirty() ? 'Unsaved changes' : 'Up to date')
  }

  async function sync(write = false) {
    if (busy) return
    busy = true
    render()
    message(write ? 'Saving…' : 'Loading…')
    try {
      const response = await fetch(endpoint, write ? {
        method: 'POST',
        headers: { 'X-Sprunki': 'dashboard', 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: saved.version, items }),
      } : {})
      if (!response.ok) throw Error(await response.text())
      saved = await response.json()
      items = saved.items.slice()
      message(!writable() ? 'View only on Wi-Fi' : write ? 'List saved' : 'Up to date')
      if (write) refresh().catch(() => message('List saved. Could not refresh Git status.'))
    } catch (error) {
      message(error.message, true)
    } finally {
      busy = false
      render()
    }
  }

  create.onclick = () => edit(items.length)
  byId('cancel-request').onclick = () => editor.close()
  fields.title.oninput = () => fields.title.setCustomValidity('')
  form.onsubmit = (event) => {
    event.preventDefault()
    const title = fields.title.value
    const key = title.trim().toLowerCase()
    const duplicate = items.some((item, i) => i !== editing && item.title.trim().toLowerCase() === key)
    if (!key || duplicate) {
      fields.title.setCustomValidity(duplicate ? 'This title is already in the list.' : 'Enter a title.')
      fields.title.reportValidity()
      return
    }
    items[editing] = {
      title,
      synonyms: fields.synonyms.value.split(',').map((s) => s.trim()).filter(Boolean),
      group: fields.group.value.trim(),
      description: fields.description.value,
    }
    editor.close()
    changed()
  }
  save.onclick = () => sync(true)
  reload.onclick = () => {
    if (!dirty() || confirm('Discard unsaved changes and reload the saved list?')) sync()
  }
  window.addEventListener('beforeunload', (event) => {
    if (!dirty() && !editor.open) return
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
