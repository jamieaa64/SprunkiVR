import { devToolsAccess, previewAccess } from './preview-access.mjs'
import { localAddress } from '../src/social/transport.mjs'
import { database, prefix } from './redis.mjs'

// Optional headset bookmark. An incoming path can never choose the destination.
function localRedirect(request, url, env) {
  const closed = () => new Response(null, { status: 503 })
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 })
  try {
    const target = new URL(env.SPRUNKI_LOCAL_ORIGIN)
    if (
      target.protocol !== 'https:' ||
      !localAddress(target.hostname) ||
      !/^\d+\.\d+\.\d+\.\d+$/.test(target.hostname) ||
      target.hostname.startsWith('127.') ||
      target.username ||
      target.password ||
      target.pathname !== '/' ||
      target.search ||
      target.hash ||
      target.hostname === url.hostname
    )
      return closed()
    target.pathname = url.pathname
    target.search = url.search
    return new Response(null, {
      status: 307,
      headers: {
        Location: target.href,
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  } catch {
    return closed()
  }
}

// Adapt a trusted proxy's request to this Fetch interface before serving any
// assets or APIs. A Response ends the request. Undefined allows normal routing.
export async function siteAccess(request, env, ip, connect = database) {
  const url = new URL(request.url)
  if (
    env.VERCEL_ENV !== 'preview' &&
    url.hostname === env.SPRUNKI_LOCAL_HOST &&
    url.hostname !== env.SPRUNKI_PICKER_HOST
  )
    return localRedirect(request, url, env)
  async function allowAttempt(key) {
    const db = await connect()
    const bucket = prefix + 'preview:' + key
    const [count] = await db.multi().incr(bucket).expire(bucket, 60, 'NX').exec()
    return count <= 10
  }
  const guard = await previewAccess(request, env, ip, allowAttempt, connect)
  if (guard) return guard
  if (url.pathname === '/api/dev-tools') return devToolsAccess(request, env, ip, allowAttempt)
}
