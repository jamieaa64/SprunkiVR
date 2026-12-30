import { relayConfig } from './server/relay-config.mjs'
import { ipAddress, next } from '@vercel/functions'
import { siteAccess } from './server/site-access.mjs'
import { isPreview } from './server/preview-access.mjs'

export const config = { runtime: 'nodejs' }

export default async function middleware(request) {
  const response = await siteAccess(request, process.env, ipAddress(request))
  if (response) return response
  const headers = relayConfig(process.env)
  if (isPreview(new URL(request.url), process.env)) headers['X-Robots-Tag'] = 'noindex, nofollow'
  return next({ headers })
}
