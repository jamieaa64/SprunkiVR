// Only a local address can opt into a direct connection. The public site
// always uses its relay, even if both players happen to be on the same Wi-Fi.
export function localAddress(host, port = '') {
  // The named Mac server is local only on its explicit development ports.
  if (host === 'local.sprunkivr.org') return ['4173', '4443', '5173'].includes(port)
  if (host === 'localhost' || host === '[::1]') return true
  const parts = host.split('.')
  if (parts.length !== 4 || !parts.every((s) => /^\d{1,3}$/.test(s) && Number(s) <= 255)) return false
  const [a, b] = parts.map(Number)
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31)
}
