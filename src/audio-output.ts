import type { Band } from './music'

type OutputDevices = MediaDevices & { selectAudioOutput?: () => Promise<MediaDeviceInfo> }

export function audioOutput(band: Band) {
  const button = document.querySelector<HTMLButtonElement>('#output')!
  const panel = document.querySelector<HTMLDialogElement>('#audio-panel')!
  const list = document.querySelector<HTMLSelectElement>('#audio-device')!
  const find = document.querySelector<HTMLButtonElement>('#audio-find')!
  const test = document.querySelector<HTMLButtonElement>('#audio-test')!
  const note = document.getElementById('audio-note')!
  const status = document.getElementById('audio-status')!
  const devices: OutputDevices | undefined = navigator.mediaDevices
  const canRoute =
    window.isSecureContext &&
    devices &&
    ('setSinkId' in AudioContext.prototype || 'setSinkId' in HTMLMediaElement.prototype)
  const systemHelp =
    /Mac/.test(navigator.platform) && navigator.maxTouchPoints === 0
      ? 'On your Mac, choose your headphones in System Settings → Sound → Output.'
      : 'Choose your headphones in your device’s sound settings.'
  // Device IDs and names stay in this tab, outside player saves and multiplayer.
  let current = ''
  let busy = false
  let revision = 0
  find.hidden = !canRoute || !devices?.selectAudioOutput

  function display() {
    list.value = current
    list.disabled = busy || list.length < 2
    find.disabled = test.disabled = busy
    button.toggleAttribute('data-custom', !!current)
    note.textContent = !find.hidden
      ? 'Choose a device for this game only. Select System default to follow your sound settings.'
      : list.length > 1
        ? 'This setting applies to all games in this tab.'
        : 'The game follows your system output. ' + systemHelp
  }

  // Only list already permitted outputs. Never request a microphone to reveal devices.
  async function refresh() {
    if (!canRoute || busy) return
    const request = ++revision
    try {
      const items = await devices.enumerateDevices()
      if (request !== revision) return
      const outputs = items.filter(
        (d) => d.kind === 'audiooutput' && d.deviceId && d.deviceId !== 'default',
      )
      const options = outputs.map((d, i) => new Option(d.label || 'Output ' + (i + 1), d.deviceId))
      if (current && !outputs.some((d) => d.deviceId === current)) {
        // Some browsers hide the chosen device again. Don't switch to speakers on our own.
        options.push(new Option(list.selectedOptions[0].text, current))
        status.textContent = 'If you disconnected your headphones, choose System default to switch back.'
      }
      list.replaceChildren(new Option('System default', ''), ...options)
      display()
    } catch {
      if (find.hidden) status.textContent = systemHelp
    }
  }

  async function change(pick: boolean) {
    if (busy) return
    ++revision
    busy = true
    const selected = list.value
    status.textContent = ''
    display()
    try {
      band.unlock()
      const chosen = pick ? await devices!.selectAudioOutput!() : undefined
      const id = chosen ? chosen.deviceId : selected
      const next = id === 'default' ? '' : id
      await band.setOutput(next)
      if (chosen && next && !Array.from(list.options).some((o) => o.value === next))
        list.add(new Option(chosen.label || 'Selected output', next))
      current = next
    } catch (error) {
      status.textContent =
        error instanceof DOMException && ['NotAllowedError', 'AbortError'].includes(error.name)
          ? 'Audio output unchanged.'
          : 'Couldn’t switch output. Check your headphones and try again.'
    } finally {
      busy = false
      display()
    }
  }

  button.onclick = () => {
    status.textContent = ''
    display()
    panel.showModal()
    void refresh()
  }
  panel.onkeydown = (event) => event.stopPropagation()
  find.onclick = () => change(true)
  list.onchange = () => change(false)
  test.onclick = () => {
    if (band.muted) {
      status.textContent = 'The game is muted. Use the speaker button to unmute first.'
      return
    }
    band.unlock()
    band.chime(440, 660, 0.45)
    status.textContent = 'Playing a short chime.'
  }
  devices?.addEventListener('devicechange', () => {
    if (panel.open) void refresh()
  })
}
