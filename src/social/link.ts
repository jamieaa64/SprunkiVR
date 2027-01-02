import type { Scene } from 'three'
import { roomTransport } from './transport.mjs'
import { receiver, validMessage, maxPacket } from './protocol.mjs'

export type Message = { type: string; [k: string]: unknown }
export type Role = 'host' | 'guest'
const loadSession = __ITCH__ ? undefined : () => import('./session')
type Match = Awaited<ReturnType<typeof import('./session').start>>

export function link(scene: Scene, events: {
  change: () => void
  connected: () => void
  ended: () => void
  receive: (m: Message) => void
}) {
  const transport = __ITCH__ ? undefined : roomTransport(location,
    import.meta.env.VITE_PURRNET_PROJECT, import.meta.env.VITE_PURRNET_RELAY_URL, import.meta.env.DEV)
  let state: 'idle' | 'busy' | 'hosting' | 'waiting' | 'connected' = 'idle'
  let role: Role = 'host', code = '', error = '', peer = ''
  let match: Match | undefined
  let timer = 0, version = 0, approved = ''
  let request: { name: string; answer: (allow: boolean) => void; timeout: number } | undefined
  function decide(allow: boolean) {
    if (!request) return
    clearTimeout(request.timeout)
    approved = allow ? request.name : ''
    request.answer(allow)
    request = undefined
    if (allow) {
      state = 'busy'
      clearTimeout(timer)
      timer = window.setTimeout(() => leave('Connection timed out'), 20000)
      code = ''
    }
    events.change()
  }
  function leave(reason = '') {
    const live = state === 'connected'
    version++
    clearTimeout(timer)
    decide(false)
    const old = match
    match = undefined
    state = 'idle'
    approved = ''
    code = peer = ''
    const detail = live && reason && old?.diagnostics()
    error = detail ? reason + ' · ' + detail : reason
    // A leave can originate in a verified tick. Dispose after its frame unwinds.
    if (old) queueMicrotask(() => old.close())
    if (live) events.ended()
    events.change()
  }
  async function open(name: string, invite?: string) {
    if (!loadSession || !transport || state !== 'idle') return
    const v = ++version
    role = invite ? 'guest' : 'host'
    error = ''
    state = invite ? 'waiting' : 'busy'
    events.change()
    let rejection = ''
    const read = receiver(invite ? 'host' : 'guest', undefined, reason => { rejection = reason })
    const ended = (why: string) => { if (v === version) leave(why) }
    timer = window.setTimeout(() => ended('Connection timed out'), 45000)
    try {
      const { start } = await loadSession()
      if (v !== version) return
      const session = await start(scene, transport, name, invite, {
        ended,
        opened(value) {
          if (v !== version || approved) return
          code = value
          state = 'hosting'
          clearTimeout(timer)
          timer = window.setTimeout(() => ended('Code expired'), 300000)
          events.change()
        },
        approve(letter) {
          return new Promise(answer => {
            if (v !== version || state !== 'hosting' || request || approved) return answer(false)
            request = { name: letter, answer, timeout: window.setTimeout(() => decide(false), 25000) }
            events.change()
          })
        },
        joined(letter) {
          if (v !== version) return
          if (!invite && approved !== letter) return leave('Approval required')
          clearTimeout(timer)
          peer = letter
          code = ''
          state = 'connected'
          events.connected()
          events.change()
        },
        receive(raw) {
          if (v !== version || state !== 'connected') return
          const m = read(raw)
          if (m === null) return leave(rejection)
          if (m?.type === 'leave') leave('Other player left')
          else if (m) events.receive(m)
        },
      })
      if (v !== version) return session.close()
      match = session
      session.open()
    } catch {
      ended('Multiplayer unavailable. Check the relay settings.')
    }
  }
  function send(m: Message) {
    if (!match || state !== 'connected' || !validMessage(m, role)) return
    const raw = JSON.stringify(m)
    if (raw.length <= maxPacket) match.send(raw)
  }
  if (!__ITCH__) window.addEventListener('pagehide', () => leave())
  return {
    open, decide, leave, send,
    available: !!transport,
    frame() {
      try { match?.frame() }
      catch { leave('Match interrupted. Try again.') }
    },
    get match() { return match },
    get state() { return state },
    get code() { return code },
    get error() { return error },
    get pending() { return request?.name },
    get peer() { return peer },
    get role() { return role },
    get live() { return state === 'connected' },
  }
}
export type Link = ReturnType<typeof link>
