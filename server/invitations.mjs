import { randomBytes, randomInt, createHash } from 'node:crypto'

const secret = () => randomBytes(24).toString('hex')
export const hash = (s) => createHash('sha256').update(s).digest('hex')
const letter = (s) => typeof s === 'string' && /^[A-Z]$/.test(s)
const code = () => Array.from({ length: 8 }, () => String.fromCharCode(65 + randomInt(26))).join('')
const dataOnly = (s) =>
  typeof s === 'string' &&
  s.length < 12000 &&
  s.startsWith('v=0') &&
  /^m=application .*webrtc-datachannel/m.test(s) &&
  !/^m=(?!application )/m.test(s)
const unavailable = { error: 'Code expired or unavailable' }

// Only the invitation lives here. A decision is bound to a specific offer.
// No directory, public status endpoint or game traffic passes through this API.
export async function invite(store, q, now = Date.now(), relay = false) {
  if (!q || typeof q !== 'object') return unavailable
  // The hosted service never stores or returns a WebRTC description.
  if (relay && (q.relay !== true || 'offer' in q || 'answer' in q))
    return { error: 'This server requires the relay. Reload the game.' }
  if (!relay && q.relay) return unavailable
  const get = async (key) => {
    const entry = await store.get(key)
    return entry?.expires > now ? entry : null
  }
  const set = (key, data, ttl) =>
    store.set(key, { ...data, expires: now + ttl * 1000 }, { ttl, name: '' })
  if (q.op === 'create' && letter(q.name)) {
    const id = code(),
      token = secret()
    if (await get(id)) return unavailable
    await set(id, { owner: hash(token), name: q.name }, 300)
    return { code: id, token }
  }
  const id = q.code
  if (typeof id !== 'string' || !/^[A-Z]{8}$/.test(id)) return unavailable
  const key = id + '-join'
  const token = typeof q.token === 'string' ? hash(q.token) : ''
  if (q.op === 'poll') {
    // A decision is written before the pending record is removed. Read it
    // last so an approval during a poll cannot look like an expired code.
    const pending = await get(key)
    if (pending && pending.guest === token && (await get(id))) return { status: 'waiting' }
    const result = await get(id + '-' + token)
    return result ? { status: result.status, answer: result.answer, name: result.name } : unavailable
  }
  const host = await get(id)
  if (!host) return unavailable
  const pending = await get(key)
  if (q.op === 'join' && letter(q.name) && (relay || dataOnly(q.offer))) {
    if (pending) return { error: 'Someone is waiting. Try again shortly.' }
    const guest = secret()
    await set(key, { guest: hash(guest), request: secret(), name: q.name, offer: q.offer }, 90)
    return { token: guest }
  }
  if (q.op === 'withdraw' && pending?.guest === token) {
    await store.delete(key)
    return { status: 'left' }
  }
  if (!token || host.owner !== token) return unavailable
  if (q.op === 'close') {
    await store.delete(id)
    await store.delete(key)
    return { status: 'closed' }
  }
  if (q.op === 'check')
    return pending ? { request: pending.request, name: pending.name, offer: pending.offer } : {}
  if (!pending || q.request !== pending.request) return { error: 'Request withdrawn' }
  if (q.op === 'accept' && (relay || dataOnly(q.answer))) {
    if (relay) {
      // Bind each half of the approved pair to its existing unguessable
      // token. The invitation code alone never authorises a game socket.
      await set('seat:' + host.owner, { role: 'host', peer: pending.guest }, 7200)
      await set('seat:' + pending.guest, { role: 'guest', peer: host.owner }, 7200)
    }
    await set(id + '-' + pending.guest, { status: 'accepted', answer: q.answer, name: host.name }, 30)
    await store.delete(id)
  } else if (q.op === 'reject') {
    await set(id + '-' + pending.guest, { status: 'rejected' }, 30)
  } else return unavailable
  await store.delete(key)
  return { status: 'done' }
}

// Reject malformed operations before allocating a Redis connection or doing
// any file I/O. The hosted and local transports have different wire formats.
const credential = (value) => typeof value === 'string' && /^[a-f0-9]{48}$/.test(value)
function validRequest(q, relay) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) return false
  if (relay ? q.relay !== true : 'relay' in q) return false
  const has = (...fields) =>
    Object.keys(q).every((key) => key === 'op' || key === 'relay' || fields.includes(key))
  if (q.op === 'create') return letter(q.name) && has('name')
  if (typeof q.code !== 'string' || !/^[A-Z]{8}$/.test(q.code)) return false
  if (q.op === 'join')
    return (
      letter(q.name) && (relay ? has('code', 'name') : has('code', 'name', 'offer') && dataOnly(q.offer))
    )
  if (!credential(q.token)) return false
  if (['poll', 'check', 'close', 'withdraw'].includes(q.op)) return has('code', 'token')
  if (!credential(q.request)) return false
  if (q.op === 'reject' || (q.op === 'accept' && relay)) return has('code', 'token', 'request')
  return q.op === 'accept' && has('code', 'token', 'request', 'answer') && dataOnly(q.answer)
}

const attempts = new Map()
export function endpoint(store, relay = false) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Content-Type', 'application/json')
    function send(status, data) {
      res.statusCode = status
      res.end(JSON.stringify(data))
    }
    if (req.method !== 'POST' || req.headers['content-type']?.split(';')[0] !== 'application/json')
      return send(405, unavailable)
    try {
      const host = req.headers.host ?? req.headers[':authority']
      const secure = process.env.VERCEL || req.socket?.encrypted
      if (!host || req.headers.origin !== (secure ? 'https://' : 'http://') + host)
        return send(403, unavailable)
      if (Number(req.headers['content-length']) > 16000) return send(413, unavailable)
      let body = req.body
      if (body === undefined) {
        const chunks = []
        let bytes = 0
        for await (const chunk of req) {
          bytes += Buffer.byteLength(chunk)
          if (bytes > 16000) return send(413, unavailable)
          chunks.push(Buffer.from(chunk))
        }
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      }
      if (Buffer.byteLength(JSON.stringify(body)) > 16000) return send(413, unavailable)
      if (!validRequest(body, relay)) return send(400, unavailable)
      if (body?.op === 'create' || body?.op === 'join') {
        const addr =
          (process.env.VERCEL ? req.headers['x-vercel-forwarded-for'] : undefined) ??
          req.socket.remoteAddress
        const now = Date.now()
        for (const [k, v] of attempts) if (v.until < now) attempts.delete(k)
        const rate = attempts.get(addr) ?? { count: 0, until: now + 60000 }
        if (++rate.count > 30 || attempts.size > 4096)
          return send(429, { error: 'Please wait a minute' })
        attempts.set(addr, rate)
      }
      if (relay) {
        try {
          return send(200, await store.transact(body, (db) => invite(db, body, Date.now(), true)))
        } catch {
          return send(503, { error: 'Multiplayer relay unavailable. Try again later.' })
        }
      }
      send(200, await invite(store, body))
    } catch {
      send(400, unavailable)
    }
  }
}
