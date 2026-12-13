import { createServer } from 'node:http'
import { attachRelay } from '../server/relay.mjs'

const server = createServer((_req, res) => res.writeHead(426).end())
attachRelay(server)
export default server
