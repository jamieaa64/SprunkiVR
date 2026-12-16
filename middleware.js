import { ipAddress, next } from '@vercel/functions'
import { previewAccess } from './server/preview-access.mjs'
import { database, prefix } from './server/redis.mjs'

export const config = { runtime: 'nodejs' }

async function allowAttempt(key) {
  const db = await database()
  const bucket = prefix + 'preview:' + key
  const [count] = await db.multi().incr(bucket).expire(bucket, 60, 'NX').exec()
  return count <= 10
}

export default async function middleware(request) {
  return (await previewAccess(request, process.env, ipAddress(request), allowAttempt)) ?? next()
}
