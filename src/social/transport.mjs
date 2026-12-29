// The local development tools distinguish private IPs from public hosts.
export function localAddress(host) {
  if (host === 'localhost' || host === '[::1]') return true
  const parts = host.split('.')
  if (parts.length !== 4 || !parts.every((s) => /^\d{1,3}$/.test(s) && Number(s) <= 255)) return false
  const [a, b] = parts.map(Number)
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31)
}

// Only the private HTTPS server started by the Quest scripts can offer
// direct browser play. Public deployments never probe a user's network.
export function questRelay({ protocol, hostname, port }) {
  if (protocol !== 'https:' || port !== '4443' || !localAddress(hostname) ||
      !/^\d+\./.test(hostname) || hostname.startsWith('127.')) return
  return 'wss://' + hostname + ':' + port + '/local-room'
}

// The dashboard has a narrower address list than multiplayer. Match only
// literal IPv4 addresses, never a domain that happens to start with one.
export function dashboardAddress(host) {
  return host === '127.0.0.1' || /^192\.168\.0\.(?:0|[1-9]\d?|1\d\d|2[0-4]\d|25[0-5])$/.test(host)
}
