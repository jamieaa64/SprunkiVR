// Shared by Vite, Vercel middleware and the portable Node server. Only the two
// VITE_ values are public. Never interpolate unchecked strings into a CSP.
function origin(value, protocols) {
  const url = new URL(value)
  if (!/^[a-z]+:\/\/[a-zA-Z0-9.-]+(?::\d+)?\/?$/.test(value) || !protocols.includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash || url.origin === 'null')
    throw Error('Expected a secure relay origin without credentials or path')
  return url.origin
}

export function relayConfig(env, loopback = false) {
  const project = env.VITE_PURRNET_PROJECT?.trim()
  if (project && !/^pk_pub_[A-Za-z0-9_-]+$/.test(project))
    throw Error('VITE_PURRNET_PROJECT must be a public PurrNet project key')
  const directory = env.VITE_PURRNET_RELAY_URL?.trim()
  const connections = ["'self'"]
  if (directory) {
    connections.push(origin(directory, ['https:']))
    for (const endpoint of (env.SPRUNKI_RELAY_ORIGINS || '').split(',').filter(s => s.trim()))
      connections.push(origin(endpoint.trim(), ['https:', 'wss:']))
  } else if (project) {
    connections.push('https://*.purrservers.com:*', 'wss://*.purrservers.com:*')
  } else if (loopback) connections.push('ws://127.0.0.1:5280')
  return {
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; " +
      "style-src 'self'; img-src 'self' data:; connect-src " + connections.join(' ') +
      "; media-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  }
}
