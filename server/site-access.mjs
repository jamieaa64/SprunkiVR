import { devToolsAccess, previewAccess } from './preview-access.mjs'
import { database, prefix } from './redis.mjs'

// Adapt a trusted proxy's request to this Fetch interface before serving any
// assets or APIs. A Response ends the request. Undefined allows normal routing.
export async function siteAccess(request, env, ip, connect = database) {
  async function allowAttempt(key) {
    const db = await connect()
    const bucket = prefix + 'preview:' + key
    const [count] = await db.multi().incr(bucket).expire(bucket, 60, 'NX').exec()
    return count <= 10
  }
  const guard = await previewAccess(request, env, ip, allowAttempt, connect)
  if (guard) return guard
  if (new URL(request.url).pathname === '/api/dev-tools')
    return devToolsAccess(request, env, ip, allowAttempt)
}
