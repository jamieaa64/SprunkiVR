// Run the real form, redirects, CSP and session flow on loopback.
// No credentials or requests go to the deployed site.
import { createServer } from 'node:http'
import { chromium } from 'playwright'
import { randomBytes, randomInt } from 'node:crypto'
import assert from 'node:assert/strict'
import { previewAccess } from '../server/preview-access.mjs'

const browser = await chromium.launch({ channel: 'chrome' })
const env = {
  VERCEL_ENV: 'preview',
  SPRUNKI_PREVIEW_PASSWORD: String(randomInt(1000, 10000)),
  SPRUNKI_PREVIEW_SIGNING_KEY: randomBytes(32).toString('hex'),
}
let submissions = 0
const server = createServer(async (req, res) => {
  const body = []
  for await (const chunk of req) body.push(chunk)
  if (req.method === 'POST') submissions++
  const request = new Request('http://' + req.headers.host + req.url, {
    headers: req.headers,
    method: req.method,
    body: body.length ? Buffer.concat(body) : null,
  })
  const response = await previewAccess(request, env, '192.0.2.1', async () => true)
  if (!response) {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('Game picker')
    return
  }
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(await response.text())
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 740 }, hasTouch: true })
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:' + server.address().port + '/')
  const input = page.getByLabel('Enter the 4-digit PIN')
  await input.waitFor()
  if (process.env.ARCADE_PREVIEW)
    await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/preview-pin.png' })
  assert.equal(await input.getAttribute('inputmode'), 'numeric')
  await input.pressSequentially('x000')
  assert.equal(await input.inputValue(), '000')
  assert.equal(submissions, 0)
  await input.pressSequentially('0')
  await page.getByRole('alert').waitFor()
  assert.equal(submissions, 1)
  await input.fill(env.SPRUNKI_PREVIEW_PASSWORD)
  await page.getByText('Game picker').waitFor()
  assert.equal(submissions, 2)
  await page.reload()
  assert.equal(await page.textContent('body'), 'Game picker')
  assert.deepEqual(errors, [])
  console.log('PIN auto-submit on fourth digit, paste, retry and session reload passed')
} finally {
  await browser.close()
  server.close()
}
