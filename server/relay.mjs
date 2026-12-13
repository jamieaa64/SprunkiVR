import { randomUUID } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import { maxPacket, receiver } from '../src/social/protocol.mjs'
import { hash } from './invitations.mjs'
import { database, prefix, read } from './redis.mjs'

export function attachRelay(server) {
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: maxPacket,
    perMessageDeflate: false,
  })
  server.on('upgrade', (req, socket, head) => {
    const origin = req.headers.origin
    const host = req.headers.host
    if (
      req.url !== '/api/relay' ||
      !host ||
      (origin !== 'https://' + host && (process.env.VERCEL || origin !== 'http://' + host))
    ) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
      return
    }
    sockets.handleUpgrade(req, socket, head, connect)
  })
  return sockets
}

// Only fixed server notices start with @. Player packets are validated and
// encoded again before publishing. No game state is written to Redis keys.
function connect(ws) {
  const id = randomUUID()
  const active = () => ws.readyState === WebSocket.OPEN
  const fail = () => ws.close(1011)
  let subscriber, pulse, expiry
  const deadline = setTimeout(() => ws.close(1008), 5000)
  ws.on('error', () => ws.terminate())
  ws.once('close', () => {
    clearTimeout(deadline)
    clearInterval(pulse)
    clearTimeout(expiry)
    if (subscriber?.isOpen) subscriber.destroy()
  })
  ws.once('message', (data, binary) => {
    if (binary || !/^[a-f0-9]{48}$/.test(data.toString())) return ws.close(1008)
    start(hash(data.toString())).catch(fail)
  })

  async function start(seat) {
    const db = await database()
    const ticket = await read(db, 'seat:' + seat)
    if (!ticket || ticket.expires <= Date.now()) return ws.close(1008)
    if (!active()) return
    const own = prefix + 'live:' + seat,
      peer = prefix + 'live:' + ticket.peer
    const validate = receiver(ticket.role)
    let paired = '',
      last = Date.now(),
      pending = 0
    const publish = (msg) => {
      if (++pending > 256) return fail()
      db.publish(peer, msg).then(() => pending--, fail)
    }
    function end(bad) {
      ws.close(bad ? 1008 : 1000)
      db.del([prefix + 'seat:' + seat, prefix + 'seat:' + ticket.peer]).catch(() => {})
      publish('@left')
    }
    subscriber = db.duplicate()
    subscriber.on('error', fail)
    await subscriber.connect()
    if (!active()) return subscriber.destroy()
    await subscriber.subscribe(own, (data) => {
      if (!active()) return
      if (data.startsWith('@claim:')) {
        // A reconnect takes over this seat from any stale function.
        if (data !== '@claim:' + id) ws.close(1008)
        return
      }
      if (data === '@left') return ws.close(4001)
      last = Date.now()
      if (data.startsWith('@hello:') || data.startsWith('@ack:')) {
        if (data.startsWith('@hello:')) publish('@ack:' + id)
        const other = data.split(':')[1]
        if (paired === other) return
        paired = other
        ws.send('@ready')
      } else if (paired && data !== '@pulse') {
        if (ws.bufferedAmount > 512 * 1024) return fail()
        ws.send(data)
      }
    })
    if (!active()) return
    clearTimeout(deadline)
    expiry = setTimeout(() => ws.close(4002), Math.max(0, ticket.expires - Date.now()))
    pulse = setInterval(() => {
      if (Date.now() - last > 20000) return ws.close(4001)
      publish('@pulse')
      ws.ping()
    }, 6000)
    ws.on('message', (data, binary) => {
      if (!active()) return
      const message = validate(binary ? null : data.toString())
      if (message === null) return end(true)
      if (!message) return
      if (message.type === 'leave') return end(false)
      if (paired) publish(JSON.stringify(message))
    })
    await db.publish(own, '@claim:' + id)
    if (active()) publish('@hello:' + id)
  }
}
