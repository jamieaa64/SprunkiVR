import { endpoint } from '../server/invitations.mjs'
import { transact } from '../server/redis.mjs'

export default endpoint({ transact }, true)
