import { createHash, randomBytes } from 'node:crypto'

const github = 'https://api.github.com/repos/'
const route = '/preview-unlock'
const headers = {
  'Cache-Control': 'private, no-store',
  'Content-Type': 'text/html; charset=utf-8',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'strict-origin',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
}
const escape = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const validSha = (sha) => /^[a-f0-9]{40}$/.test(sha)
export const revision = (env) => env.SPRUNKI_REVISION || env.VERCEL_GIT_COMMIT_SHA
export const branch = (env) => env.SPRUNKI_BRANCH || env.VERCEL_GIT_COMMIT_REF

// The template is trusted server configuration. No request can supply a URL.
function destination(template, name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const host = template.replace('{branch}', slug)
  if (
    !slug ||
    !template.includes('{branch}') ||
    !host.split('.').every((label) => /^[a-z0-9-]{1,63}$/.test(label))
  )
    return
  return host
}

async function json(fetcher, url) {
  const response = await fetcher(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'SprunkiVR-preview-picker' },
  })
  if (!response.ok) throw Error('GitHub unavailable')
  return response.json()
}

async function list(env, db, fetcher) {
  const repo = env.SPRUNKI_PREVIEW_REPO
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw Error('Missing repository')
  const key = 'sprunkivr:picker:v1:' + repo
  const cached = await db.get(key)
  if (cached) return JSON.parse(cached)
  const rows = []
  for (let page = 1; ; page++) {
    const data = await json(fetcher, github + repo + '/branches?per_page=100&page=' + page)
    for (const { name, commit } of data)
      if (name !== 'main' && name !== 'staging' && validSha(commit.sha))
        rows.push({ name, sha: commit.sha })
    if (data.length < 100) break
  }
  await db.set(key, JSON.stringify(rows), { EX: 65 })
  return rows
}

// Check the live alias without following redirects or sending credentials.
// A stale build or an old, public preview must never be offered as ready.
async function ready(row, env, fetcher) {
  const host = destination(env.SPRUNKI_PREVIEW_TEMPLATE, row.name)
  if (!host) return
  try {
    const res = await fetcher('https://' + host + route, {
      method: 'HEAD',
      redirect: 'manual',
      signal: AbortSignal.timeout(4000),
    })
    if (
      res.status === 200 &&
      res.headers.get('x-sprunki-revision') === row.sha &&
      res.headers.get('x-sprunki-ref') === encodeURIComponent(row.name)
    )
      return host
  } catch {
    /* A pending deployment remains visible but disabled. */
  }
}

const ticketKey = (host, code) =>
  'sprunkivr:preview:ticket:' + host + ':' + createHash('sha256').update(code).digest('hex')

export async function redeem(host, code, env, database) {
  if (!/^[a-f0-9]{64}$/.test(code) || !validSha(revision(env))) return false
  const db = await database()
  return (await db.getDel(ticketKey(host, code))) === revision(env)
}

// Only a one-use, host- and revision-bound ticket crosses origins. Keep it out
// of links, browser history, referrers and access logs.
async function handoff(host, sha, db) {
  const code = randomBytes(32).toString('hex')
  await db.set(ticketKey(host, code), sha, { EX: 45 })
  const script = 'document.forms[0].requestSubmit()'
  const hash = createHash('sha256').update(script).digest('base64')
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Opening SprunkiVR</title>
    <form action="https://${host}${route}" method="post">
    <input type="hidden" name="ticket" value="${code}"><noscript><button>Open game</button></noscript>
    </form><script>${script}</script></html>`,
    {
      headers: {
        ...headers,
        'Content-Security-Policy': `default-src 'none'; script-src 'sha256-${hash}'; form-action https://${host}; frame-ancestors 'none'; base-uri 'none'`,
      },
    },
  )
}

function card({ name, sha, host }) {
  const title = name
    .replace(/^codex\//, '')
    .replace(/[-_\/]+/g, ' ')
    .replace(/\b[a-z]/g, (c) => c.toUpperCase())
  return `<button name="branch" value="${escape(name)}" ${host ? '' : 'disabled'}>
    <span class="icon" aria-hidden="true"><svg viewBox="0 0 32 32" width="28" fill="none" stroke="currentColor" stroke-width="3"><circle cx="9" cy="7" r="4"/><circle cx="9" cy="25" r="4"/><circle cx="23" cy="7" r="4"/><path d="M9 11v10m0 0c0-7 14-2 14-10"/></svg></span>
    <span><b>${escape(title)}</b><small>${escape(name)} · ${sha.slice(0, 7)}</small></span>
    <strong>${host ? 'Play ▶' : 'Unavailable'}</strong></button>`
}

// Only server-configured hostnames are allowed. These are plain links,
// separate from feature selection and the single-use preview pass.
function otherGames(env) {
  const links = []
  function add(host, path, kind, icon, title, hint) {
    if (!host || host.length > 253 || !host.includes('.') ||
        !host.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return
    links.push(`<a class="${kind}" href="https://${host}${path}" target="_blank" rel="noopener noreferrer">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>
      <span><b>${title}</b><small>${hint}</small></span><span aria-hidden="true">↗</span></a>`)
  }
  add(env.SPRUNKI_FIRST_SPIKE_HOST, '/', 'railway',
    '<rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 10h14M12 3v7M8 18l-3 4m11-4 3 4M9 14h.1M15 14h.1"/>',
    'First Spike', 'Build a railway')
  add(env.SPRUNKI_PARTY_HOST, '/', 'tv',
    '<rect x="2" y="6" width="20" height="14" rx="3"/><path d="m8 2 4 4 4-4M9 14h.1M15 14h.1M7 20v2m10-2v2"/>',
    'Sprunki Party', 'Host on TV')
  add(env.SPRUNKI_PARTY_HOST, '/play', 'phone',
    '<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 5h4m-3 14h2M9 11h4m-2-2v4m4 1h.1"/>',
    'Sprunki Party', 'Join on phone')
  if (!links.length) return ''
  return `<nav aria-labelledby="other"><h2 id="other">Other games</h2>
    <div>${links.join('')}</div></nav><h2>SprunkiVR previews</h2>`
}

function page(env, content, status = 200) {
  const games = otherGames(env)
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SprunkiVR · Feature previews</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;color:#fffaf1;background:radial-gradient(ellipse at top,#533882,#161430 80%);font:600 1rem system-ui}
main{width:min(94%,42rem);margin:auto;padding:clamp(2rem,9vh,6rem) .5rem}header,footer,button{display:flex;align-items:center;justify-content:space-between;gap:1rem}header{color:#ffda74;letter-spacing:.14em;font-size:.85rem}a{letter-spacing:0;color:white;padding:.7rem}h1{font-size:clamp(2rem,6vw,3rem);letter-spacing:-.05em;margin:.6rem 0 1.7rem}form{display:grid;gap:1.15rem}button{border:0;border-radius:1.3rem;padding:1.1rem;text-align:left;font:inherit;color:#241d4a;background:#fffaf1;box-shadow:0 .32rem #b3a2df;cursor:pointer}
button:enabled:hover,button:focus-visible{background:#fff2bc;transform:translateY(-2px)}:focus-visible{outline:3px solid #ffca48;outline-offset:5px}button:disabled{background:#ddd9ea;box-shadow:none;cursor:default}b{font-size:1.22rem}small{display:block;font-weight:500;margin-top:.25rem;color:#544877}span{overflow-wrap:anywhere}.icon,strong{background:#e6d9ff;border-radius:.85rem;display:grid;place-items:center;padding:.75rem;flex-shrink:0}strong{margin-left:auto;background:#ffca48}button:disabled strong{background:transparent;font-size:.8rem}footer{margin-top:2rem;color:#dad1f1;font-size:.9rem}footer button{padding:.6rem}p{line-height:1.6}@media(max-width:510px){.icon{display:none}button{gap:.5rem;padding:.95rem}strong{padding:.55rem}b{font-size:1.05rem}}
h2{font-size:1.12rem;margin:1.6rem 0 .85rem}
nav div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(11rem,100%),1fr));gap:.9rem}
nav a{display:grid;grid-template-columns:1fr auto;align-items:center;gap:.55rem;padding:1rem;color:#241d4a;text-decoration:none;background:#ffe199;border-radius:1.15rem;box-shadow:0 .25rem #a87c45}
nav .tv{background:#97efd7;box-shadow:0 .25rem #369c97}
nav .phone{background:#bdddff;box-shadow:0 .25rem #628dc7}
nav a:hover,nav a:focus-visible{background:white;transform:translateY(-2px)}
nav b{font-size:1.06rem}nav small{color:#423a61;font-size:.89rem}
nav span:first-of-type{grid-column:1/-1}nav span:last-child{grid-area:1/2;font-size:1.35rem}
@media(max-width:640px){main{padding-top:1.5rem}nav div{grid-template-columns:1fr;gap:.7rem}
nav a{grid-template-columns:auto 1fr auto;gap:.8rem;padding:.7rem 1rem}nav span:first-of-type{grid-column:auto}nav span:last-child{grid-area:auto}nav small{margin-top:.08rem}}
</style><main><header>♫ SPRUNKIVR<a href="/">Refresh ↻</a></header><h1>${games ? 'Choose a game' : 'Choose a preview'}</h1>
${games}
${content}<footer>Previews require a PIN.<form method="post" action="/preview-unlock"><button name="logout" value="1">Sign out</button></form></footer></main></html>`,
    { status, headers },
  )
}

export async function picker(env, database, selection, fetcher = fetch) {
  try {
    const db = await database()
    const rows = await list(env, db, fetcher)
    if (selection !== null) {
      const row = rows.find((entry) => entry.name === selection)
      const host = row && (await ready(row, env, fetcher))
      if (!host)
        return page(
          env,
          '<p>This build has changed or is unavailable. Refresh to see the latest previews.</p>',
          409,
        )
      return await handoff(host, row.sha, db)
    }
    if (!rows.length) return page(env, '<p>No feature branches are published yet.</p>')
    for (let i = 0; i < rows.length; i += 8)
      await Promise.all(
        rows.slice(i, i + 8).map(async (row) => {
          row.host = await ready(row, env, fetcher)
        }),
      )
    return page(
      env,
      '<form method="post" action="/preview-unlock">' + rows.map(card).join('') + '</form>',
    )
  } catch {
    return page(env, '<p>Couldn’t load previews. Try refreshing in a minute.</p>', 503)
  }
}
