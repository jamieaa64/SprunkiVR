import assert from 'node:assert/strict'
import test from 'node:test'
import { relayConfig } from '../server/relay-config.mjs'

const connections = (env, local) =>
  relayConfig(env, local)['Content-Security-Policy'].match(/connect-src ([^;]+)/)[1]

test('unconfigured hosted games stay on the installation origin', () => {
  assert.equal(connections({}), "'self'")
  assert.equal(connections({}, true), "'self' ws://127.0.0.1:5280")
})

test('PurrRelay projects permit secure regional endpoints without localhost fallback', () => {
  assert.equal(connections({ VITE_PURRNET_PROJECT: 'pk_pub_example' }, true),
    "'self' https://*.purrservers.com:* wss://*.purrservers.com:*")
  assert.throws(() => relayConfig({ VITE_PURRNET_PROJECT: 'private-placeholder' }), /public/)
})

test('an independent installation uses its own directory and regions', () => {
  const config = {
    VITE_PURRNET_RELAY_URL: 'https://directory.games.example.org/',
    SPRUNKI_RELAY_ORIGINS: 'https://eu.games.example.org:443, wss://eu.games.example.org:8000',
  }
  assert.equal(connections(config),
    "'self' https://directory.games.example.org https://eu.games.example.org wss://eu.games.example.org:8000")
  for (const value of ['https://*.example.org', 'https://example.org;script-src', 'ws://example.org', 'https://name@example.org', 'https://example.org/p', 'https://example.org/?key=x'])
    assert.throws(() => relayConfig({ VITE_PURRNET_RELAY_URL: value }))
  assert.throws(() => relayConfig({ ...config, SPRUNKI_RELAY_ORIGINS: 'wss://example.org/;script-src *' }))
})
