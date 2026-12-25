import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

import { picker, redeem, branch, revision } from './preview-picker.mjs'

const cookie = '__Host-sprunki_preview'
const lifetime = 7 * 86400
const path = '/preview-unlock'
// Only this fixed script can run on the PIN screen. Credentials stay server-side.
const submitPin = `
const input = document.querySelector('input')
const form = input.form
let sending = false
form.addEventListener('submit', event => {
  if (sending) event.preventDefault()
  sending = true
})
input.addEventListener('input', () => {
  input.value = input.value.replace(/[^0-9]/g, '')
  if (input.value.length === input.maxLength && !sending) form.requestSubmit()
})
window.addEventListener('pageshow', () => { sending = false })
`
const scriptHash = createHash('sha256').update(submitPin).digest('base64')
const headers = {
  'Cache-Control': 'private, no-store',
  'Content-Type': 'text/html; charset=utf-8',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': `default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
}

function prompt(digits, status = 200, message = '') {
  return new Response(
    `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>SprunkiVR · Preview</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:radial-gradient(ellipse at top,#533882,#161430 75%);color:#241d4a;font:600 1rem system-ui}
form{width:min(90vw,23rem);padding:2rem;background:#fffaf1;border-radius:2rem;box-shadow:0 .5rem #b3a2df;text-align:center}
strong{letter-spacing:.18em;color:#6541b4;font-size:.8rem}h1{margin:.4rem 0 1.4rem;font-size:2.3rem;letter-spacing:-.04em}
input,button{width:100%;font:inherit;border-radius:1rem;padding:.85rem}input{margin:.8rem 0 0;border:2px solid #afa3d3;text-align:center;font-size:2rem;letter-spacing:.45em;text-indent:.45em}input:focus{outline:3px solid #7856ce;outline-offset:2px}
button{background:#ffca48;color:inherit;border:0;box-shadow:0 .25rem #df8632;cursor:pointer}p{color:#9d2346}
</style>
<form method="post" action="${path}"><strong>♫ &nbsp; PREVIEW</strong><h1>SprunkiVR</h1>
<label>Enter the ${digits}-digit PIN<input autofocus type="password" inputmode="numeric" pattern="[0-9]{${digits}}" name="password" autocomplete="off" required maxlength="${digits}"></label>
${message ? '<p role="alert">' + message + '</p>' : ''}
<noscript><button>Play SprunkiVR</button></noscript></form><script>${submitPin}</script></html>`,
    { status, headers },
  )
}

function equal(a, b) {
  const digest = (value) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(a), digest(b))
}

// Both PIN screens share an attempt budget. Bound actual bytes even when a
// client sends chunked input. Never put the PIN or a raw address in Redis.
async function readPinBody(request) {
  if (Number(request.headers.get('content-length')) > 1024) return
  const chunks = []
  let size = 0
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength
    if (size > 1024) return
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function attemptStatus(env, ip, allowAttempt) {
  const key = env.SPRUNKI_PREVIEW_SIGNING_KEY
  const digest = key ? createHmac('sha256', key) : createHash('sha256')
  try {
    const allowed = await allowAttempt(digest.update('ip:' + (ip || 'unknown')).digest('base64url'))
    return allowed ? 200 : 429
  } catch {
    return 503
  }
}

// Only exact, explicitly public hostnames bypass the guard. In particular,
// neither query strings nor a new branch name can make a preview public.
export function isPreview(url, env) {
  if (url.hostname === env.SPRUNKI_PICKER_HOST || env.VERCEL_ENV === 'preview') return true
  const hosts = (env.SPRUNKI_PUBLIC_HOSTS || '').split(',').map((s) => s.trim().toLowerCase())
  return !hosts.includes(url.hostname)
}

// Unlocks only the in-game Cheat tools. This never grants access to preview hosts,
// changes parental permissions, returns credentials or creates a session.
export async function devToolsAccess(request, env, ip, allowAttempt) {
  const reply = (status) => new Response(null, { status, headers })
  if (request.method !== 'POST') return reply(405)
  const url = new URL(request.url)
  if (request.headers.get('origin') !== url.origin) return reply(403)
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(415)
  let input
  try {
    const body = await readPinBody(request)
    if (body === undefined) return reply(413)
    input = JSON.parse(body)
  } catch {
    return reply(400)
  }
  // The browser cannot delete this HttpOnly cookie when clearing game data.
  if (input?.logout === true) {
    const response = reply(204)
    if (isPreview(url, env))
      response.headers.set(
        'Set-Cookie',
        cookie + '=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
      )
    return response
  }
  const password = env.SPRUNKI_PREVIEW_PASSWORD
  if (!/^\d{4,5}$/.test(password)) return reply(503)
  const pin = input?.pin
  if (typeof pin !== 'string' || !/^\d{4,5}$/.test(pin)) return reply(400)
  const status = await attemptStatus(env, ip, allowAttempt)
  if (status !== 200) return reply(status)
  return reply(equal(pin, password) ? 204 : 401)
}

export async function previewAccess(request, env, ip, allowAttempt, database) {
  const url = new URL(request.url)
  if (/^\/(?:__dev|dev)(?:\/|$)/i.test(url.pathname)) return new Response(null, { status: 404 })
  const password = env.SPRUNKI_PREVIEW_PASSWORD
  const key = env.SPRUNKI_PREVIEW_SIGNING_KEY
  if (!isPreview(url, env)) return
  if (url.pathname === '/robots.txt' && ['GET', 'HEAD'].includes(request.method))
    return new Response('User-agent: *\nDisallow: /\n', {
      headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' },
    })
  if (!/^\d{4,5}$/.test(password) || !key || key.length < 32)
    return new Response('Preview unavailable', { status: 503, headers })

  const sign = (value) => createHmac('sha256', key).update(value).digest('base64url')
  const session = (expiry) => expiry + '.' + sign(JSON.stringify([url.host, expiry, password]))
  const now = Math.floor(Date.now() / 1000)
  const token = request.headers
    .get('cookie')
    ?.split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(cookie + '='))
    ?.slice(cookie.length + 1)
  const expiry = Number(token?.split('.')[0])
  const unlocked = expiry > now && expiry <= now + lifetime && equal(session(expiry), token)
  const redirect = (location, extra = {}) =>
    new Response(null, { status: 303, headers: { ...headers, location, ...extra } })
  const accept = () =>
    redirect('/', {
      'Set-Cookie':
        cookie +
        '=' +
        session(now + lifetime) +
        '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' +
        lifetime,
    })
  const hub = env.SPRUNKI_PICKER_HOST
  const onHub = url.hostname === hub
  const form =
    request.method === 'POST' &&
    request.headers.get('content-type')?.split(';')[0] === 'application/x-www-form-urlencoded'
  const origin = request.headers.get('origin')
  if (url.pathname === path && form && !onHub && hub && origin === 'https://' + hub) {
    try {
      const code = new URLSearchParams(await readPinBody(request)).get('ticket')
      if (await redeem(url.host, code, env, database)) return accept()
      return new Response('Preview link expired. Open the picker and try again.', {
        status: 403,
        headers,
      })
    } catch {
      return new Response('Preview unavailable', { status: 503, headers })
    }
  }
  if (unlocked) {
    if (!onHub) return url.pathname === path ? redirect('/') : undefined
    if (url.pathname === '/') return redirect(path)
    if (url.pathname !== path) return new Response(null, { status: 404, headers })
    if (request.method === 'GET') return picker(env, database, null)
    if (!form || origin !== url.origin) return new Response(null, { status: 403, headers })
    const input = new URLSearchParams(await readPinBody(request))
    if (input.get('logout') === '1')
      return redirect(path, {
        'Set-Cookie': cookie + '=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
      })
    return picker(env, database, input.get('branch'))
  }
  if (url.pathname !== path) {
    if (
      request.method === 'GET' &&
      (url.pathname === '/' || request.headers.get('accept')?.includes('text/html'))
    )
      return redirect(path)
    return new Response(null, { status: 401, headers })
  }
  const digits = /^\d{5}$/.test(password) ? 5 : 4
  if (request.method === 'HEAD') {
    const meta = new Headers(headers)
    if (!onHub && revision(env) && branch(env)) {
      meta.set('X-Sprunki-Revision', revision(env))
      meta.set('X-Sprunki-Ref', encodeURIComponent(branch(env)))
    }
    return new Response(null, { headers: meta })
  }
  if (request.method === 'GET') return prompt(digits)
  if (!form || origin !== url.origin) return new Response(null, { status: 403, headers })

  const body = await readPinBody(request)
  if (body === undefined) return new Response(null, { status: 413, headers })
  const status = await attemptStatus(env, ip, allowAttempt)
  if (status === 429) return prompt(digits, 429, 'Too many tries. Wait a minute and try again.')
  if (status === 503)
    return prompt(digits, 503, 'Preview temporarily unavailable. Try again shortly.')
  const value = new URLSearchParams(body).get('password') ?? ''
  if (!equal(value, password)) return prompt(digits, 401, 'That PIN didn’t match. Try again.')
  return accept()
}
