import { createClient } from 'redis'

export const prefix = 'sprunkivr:v1:'
let client, connecting

export async function database() {
  if (client?.isReady) return client
  if (connecting) return connecting
  const url = process.env.REDIS_URL
  if (!url) throw Error('Missing relay store')
  client = createClient({
    url,
    socket: { connectTimeout: 4000, reconnectStrategy: false },
    disableOfflineQueue: true,
    commandsQueueMaxLength: 1024,
  })
  // Fail the current operation on a broken connection. A later request opens
  // a new one. Never log connection strings or invitation secrets.
  client.on('error', () => {})
  connecting = client.connect().finally(() => {
    connecting = undefined
  })
  return connecting
}

export async function read(client, key) {
  const raw = await client.get(prefix + key)
  return raw ? JSON.parse(raw) : undefined
}

// Serialise changes to an invitation across function instances. Commit the
// approval, both tickets and consumption of the code in one transaction.
export async function transact(body, job) {
  const shared = await database()
  if (['poll', 'check'].includes(body?.op)) return job({ get: (key) => read(shared, key) })
  const db = shared.duplicate()
  db.on('error', () => {})
  try {
    await db.connect()
    const batch = db.multi()
    const result = await job({
      async get(key) {
        await db.watch(prefix + key)
        return read(db, key)
      },
      set(key, data, { ttl }) {
        batch.set(prefix + key, JSON.stringify(data), { EX: ttl })
      },
      delete(key) {
        batch.del(prefix + key)
      },
    })
    if (!result.error) await batch.exec()
    return result
  } finally {
    if (db.isOpen) db.destroy()
  }
}
