import { createClient } from 'redis'

export const prefix = 'sprunkivr:v1:'
let client, connecting

export async function database() {
  if (client?.isReady) return client
  if (connecting) return connecting
  const url = process.env.REDIS_URL
  if (!url) throw Error('Missing access store')
  client = createClient({
    url,
    socket: { connectTimeout: 4000, reconnectStrategy: false },
    disableOfflineQueue: true,
    commandsQueueMaxLength: 1024,
  })
  // Fail the current operation on a broken connection. A later request opens
  // a new one. Never log connection strings.
  client.on('error', () => {})
  connecting = client.connect().finally(() => {
    connecting = undefined
  })
  return connecting
}
