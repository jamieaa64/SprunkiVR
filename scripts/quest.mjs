import { execFileSync } from 'node:child_process'
import { X509Certificate } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { networkInterfaces, tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer, preview } from 'vite'

// Bind to a single private interface. On a Mac, en0 is usually Wi-Fi.
const interfaces = networkInterfaces()
const lan = (address) => address?.family === 'IPv4' && !address.internal &&
  /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address.address)
const dev = process.argv[2] === '--dev'
const host = process.argv[dev ? 3 : 2] ?? interfaces.en0?.find(lan)?.address
if (!host || !Object.values(interfaces).flat().some((entry) => lan(entry) && entry.address === host)) {
  const command = dev ? 'local' : 'quest'
  throw Error(`Use npm run ${command} -- <private Wi-Fi IPv4 address> on the computer running the game.`)
}

// A short-lived certificate for this session, outside the project and dist.
// Never install a CA or change the computer's trust settings.
function certificate() {
  const folder = mkdtempSync(join(tmpdir(), 'sprunki-quest-'))
  const key = join(folder, 'key.pem')
  const cert = join(folder, 'cert.pem')
  const config = join(folder, 'openssl.cnf')
  try {
    writeFileSync(config, `[req]
distinguished_name = dn
prompt = no
x509_extensions = ext
[dn]
CN = ${host}
[ext]
subjectAltName = IP:${host},DNS:local.sprunkivr.org
basicConstraints = critical,CA:FALSE
keyUsage = critical,digitalSignature,keyEncipherment
extendedKeyUsage = serverAuth
`)
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2',
      '-config',config, '-keyout',key, '-out',cert], {stdio:'pipe'})
    return { key: readFileSync(key), cert: readFileSync(cert) }
  } finally {
    rmSync(folder, {recursive:true,force:true})
  }
}
// A second checkout may specify a different port explicitly. Never switch
// silently because the shared headset bookmark and tablet link use 4443.
const port = Number(process.argv[dev ? 4 : 3] ?? 4443)
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw Error('Choose a Quest port between 1024 and 65535.')
}
const https = certificate()
const network = { host, port, strictPort: true, https }
const server = dev
  ? await (await createServer({ server: network })).listen()
  : await preview({ preview: network })
server.printUrls()
if (host === '192.168.0.250' && port === 4443) console.log('Shortcut via Vercel: https://local.sprunkivr.org/')
console.log('Local Quest certificate (SHA-256)',new X509Certificate(https.cert).fingerprint256)
