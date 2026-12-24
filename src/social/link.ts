import { receiver } from './protocol.mjs'

import { localAddress } from './transport.mjs'

const local = localAddress(location.hostname)
const relay = !local || new URLSearchParams(location.search).get('relay') === '1'
type Invitation = {
  code?: string
  token?: string
  request?: string
  offer?: string
  answer?: string
  name?: string
  status?: string
  error?: string
}
export type Message = { type: string; [k: string]: unknown }
export type Role = 'host' | 'guest'
// A newly written invitation can briefly be missing on the next request.
// Only repeat explicit lookup failures. Never replay an uncertain write
// after a network error, a timeout or a server failure.
const retryDelays = [250, 500, 850, 1300]
async function post(body: { op: string; [key: string]: unknown }, current?: () => boolean) {
  const signal = AbortSignal.timeout(10000)
  const payload = JSON.stringify(relay ? { ...body, relay: true } : body)
  for (let attempt = 0; ; attempt++) {
    const r = await fetch('/api/room', {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      signal,
    })
    if (!r.headers.get('content-type')?.includes('application/json'))
      throw Error(
        relay
          ? 'Multiplayer relay unavailable'
          : 'Room service unavailable. Restart the local server.',
      )
    const data: Invitation = await r.json()
    if (!r.ok) throw Error(data.error || 'Server unavailable')
    if (!data.error) return data
    const missing =
      data.error === 'Code expired or unavailable' || data.error === 'Request withdrawn'
    if (!missing || !current || body.op === 'create' || attempt >= retryDelays.length)
      throw Error(data.error)
    await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]))
    if (!current()) throw new DOMException('Room closed', 'AbortError')
  }
}
async function localDescription(pc: RTCPeerConnection) {
  await pc.setLocalDescription()
  if (pc.iceGatheringState !== 'complete')
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 3000)
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') {
          clearTimeout(timer)
          resolve()
        }
      }
    })
  return pc.localDescription!.sdp
}
export function link(events: {
  change: () => void
  connected: () => void
  ended: () => void
  receive: (m: Message) => void
}) {
  // A static package has no invitation API or relay. Keep the same local
  // profile UI and let Rollup discard the entire networking implementation.
  if (__ITCH__)
    return {
      live: false,
      relay: false,
      state: 'idle' as const,
      role: 'host' as const,
      code: '',
      error: '',
      peer: '',
      pending: undefined,
      open() {},
      decide() {},
      leave() {},
      send() {},
    }
  let code = '',
    token = '',
    peer = '',
    error = '',
    role: Role = 'host',
    state: 'idle' | 'busy' | 'hosting' | 'waiting' | 'connected' = 'idle'
  let request: Invitation | undefined,
    pc: RTCPeerConnection | undefined,
    channel: RTCDataChannel | WebSocket | undefined
  let timer = 0,
    version = 0,
    rejected = ''
  const submit = (body: Parameters<typeof post>[0], v: number) =>
    post(body, () => version === v && state !== 'connected')
  const send = (m: Message) => {
    if (
      state !== 'connected' ||
      !channel ||
      (channel.readyState !== 'open' && channel.readyState !== 1)
    )
      return
    // Skip stale poses under load, but always deliver placements and releases.
    if (
      channel.bufferedAmount > 131072 &&
      (m.type === 'motion' || m.type === 'walkers' || ((m.type === 'arcade' || m.type === 'rail') && m.kind === 'frame') ||
        (m.type === 'rail' && m.kind === 'hallState' && Array.isArray(m.data) && m.data[2]?.length === 3))
    )
      return
    channel.send(JSON.stringify(m))
  }
  function leave(reason = '') {
    const playing = state === 'connected'
    if (playing) send({ type: 'leave' })
    else if (token)
      void post({ op: role === 'host' ? 'close' : 'withdraw', code, token }).catch(() => {})
    version++
    clearTimeout(timer)
    state = 'idle'
    channel?.close()
    pc?.close()
    pc = channel = undefined
    rejected = peer = token = code = ''
    request = undefined
    error = reason
    if (playing) events.ended()
    events.change()
  }
  window.addEventListener('pagehide', () => leave())
  function run(job: (v: number) => Promise<void>) {
    const v = version
    void job(v).catch((e) => {
      if (version === v)
        leave(
          e instanceof Error && !(e instanceof DOMException)
            ? e.message
            : 'Could not connect. Try again.',
        )
    })
  }
  function inbound(v: number) {
    const read = receiver(role === 'host' ? 'guest' : 'host')
    return (e: MessageEvent) => {
      if (v !== version || state !== 'connected') return
      try {
        const m = read(e.data)
        if (m === null) return leave('Connection closed for invalid or excessive game data')
        if (!m) return
        if (m.type === 'leave') leave('Other player left')
        else events.receive(m)
      } catch {
        leave('Invalid game message')
      }
    }
  }

  function openRelay(v: number) {
    if (v !== version) return
    if (!local && location.protocol !== 'https:') return leave('Multiplayer requires HTTPS')
    const url = new URL('/api/relay', location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = new WebSocket(url)
    channel = ws
    const current = () => v === version && channel === ws
    const receive = inbound(v)
    ws.onopen = () => {
      if (current()) ws.send(token)
    }
    ws.onmessage = (event) => {
      if (!current()) return
      if (event.data !== '@ready') return receive(event)
      clearTimeout(timer)
      timer = 0
      const first = state !== 'connected'
      state = 'connected'
      request = undefined
      if (first) events.connected()
      // Rejoin in the lobby so no stale inputs or partial rounds survive.
      events.change()
    }
    ws.onclose = (event) => {
      if (!current()) return
      channel = undefined
      if (event.code === 4001) return leave('Other player left')
      if (event.code === 4002) return leave('Session expired. Create a new server.')
      if (event.code === 1008 || event.code === 1009) return leave('Relay refused this session')
      if (!timer) deadline()
      window.setTimeout(() => openRelay(v), 900)
    }
  }

  function connection(v: number) {
    if (!window.RTCPeerConnection) throw Error('Open the HTTPS game for multiplayer')
    const rtc = (pc = new RTCPeerConnection({ iceServers: [] }))
    const timeout = () => {
      if (v === version) leave('Connection lost. Try the same Wi-Fi.')
    }
    rtc.onconnectionstatechange = () => {
      if (rtc.connectionState === 'failed') timeout()
    }
    function attach(c: RTCDataChannel) {
      if (channel || v !== version || c.label !== 'sprunki-v1') {
        c.close()
        return
      }
      channel = c
      c.onopen = () => {
        if (v !== version) return
        clearTimeout(timer)
        state = 'connected'
        token = ''
        request = undefined
        events.connected()
        events.change()
      }
      c.onclose = timeout
      c.onmessage = inbound(v)
    }
    if (role === 'guest') attach(rtc.createDataChannel('sprunki-v1'))
    else rtc.ondatachannel = (e) => attach(e.channel)
    return rtc
  }
  function deadline() {
    clearTimeout(timer)
    timer = window.setTimeout(
      () =>
        leave(
          relay ? 'Relay connection lost. Try again.' : 'Could not connect. Try the same Wi-Fi.',
        ),
      16000,
    )
  }
  async function poll(v: number) {
    const data = await submit({ op: role === 'host' ? 'check' : 'poll', code, token }, v)
    if (v !== version || state === 'connected') return
    if (role === 'host') {
      if (data.request === rejected) data.request = undefined
      if (request?.request !== data.request) {
        request = data.request ? data : undefined
        events.change()
      }
    } else if (data.status === 'rejected') {
      token = '' // The host has already cleared this request.
      leave('Request rejected')
      return
    } else if (data.status === 'accepted') {
      peer = data.name!
      deadline()
      if (relay) return openRelay(v)
      await pc!.setRemoteDescription({ type: 'answer', sdp: data.answer! })
      return
    }
    timer = window.setTimeout(() => run(poll), 1100)
  }
  function open(name: string, invite?: string) {
    if (state !== 'idle') return
    error = ''
    role = invite ? 'guest' : 'host'
    state = 'busy'
    events.change()
    run(async (v) => {
      const offer = invite && !relay ? await localDescription(connection(v)) : undefined
      if (v !== version) return
      const data = await submit({ op: invite ? 'join' : 'create', name, code: invite, offer }, v)
      if (v !== version) {
        // Cancelling during a POST must not occupy the only waiting place.
        void post({
          op: invite ? 'withdraw' : 'close',
          token: data.token,
          code: invite ?? data.code,
        }).catch(() => {})
        return
      }
      token = data.token!
      code = invite ?? data.code!
      state = invite ? 'waiting' : 'hosting'
      events.change()
      await poll(v)
    })
  }
  function decide(accept: boolean) {
    const pending = request
    if (!pending || role !== 'host' || state !== 'hosting') return
    clearTimeout(timer)
    const v = ++version
    state = 'busy'
    request = undefined
    events.change()
    run(async () => {
      if (!accept) {
        await submit({ op: 'reject', token, code, request: pending.request }, v)
        if (v !== version) return
        rejected = pending.request!
        state = 'hosting'
        events.change()
        await poll(v)
        return
      }
      peer = pending.name!
      if (relay) {
        deadline()
        await submit({ op: 'accept', token, code, request: pending.request }, v)
        return openRelay(v)
      }
      const rtc = connection(v)
      await rtc.setRemoteDescription({ type: 'offer', sdp: pending.offer! })
      const answer = await localDescription(rtc)
      if (v !== version) return
      deadline()
      await submit({ op: 'accept', token, code, request: pending.request, answer }, v)
    })
  }
  return {
    relay,
    open,
    decide,
    leave,
    send,
    get state() {
      return state
    },
    get code() {
      return code
    },
    get error() {
      return error
    },
    get pending() {
      return request?.name
    },
    get peer() {
      return peer
    },
    get role() {
      return role
    },
    get live() {
      return state === 'connected'
    },
  }
}
export type Link = ReturnType<typeof link>
