import { getCache } from '@vercel/functions'
import { endpoint } from '../server/invitations.mjs'

// Use a single region for both halves of an invitation. An evicted invite can
// be recreated. Once connected the two browsers no longer need the cache.
export default function room(req, res) {
  return endpoint(getCache({ namespace: 'sprunkivr-invites-v1' }))(req, res)
}
