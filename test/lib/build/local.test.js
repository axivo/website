/**
 * @fileoverview The preview gets HTTPS only when a certificate is cached. The
 * test runs in an empty folder, with a network of its own.
 */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import os from 'node:os'
import { join } from 'node:path'
import { after, mock, test } from 'node:test'

const root = mkdtempSync(join(os.tmpdir(), 'local-'))
process.chdir(root)
process.env.PUBLIC_DOMAIN = 'example.com'
let interfaces = {}
mock.method(os, 'networkInterfaces', () => interfaces)
syncBuiltinESMExports()
after(() => rmSync(root, { force: true, recursive: true }))

const { getLanAddress, getLocalAccess } =
  await import('../../../src/lib/build/local.js')

const address = (value, internal = false) => ({
  address: value,
  family: 'IPv4',
  internal
})

test('en0 leads, any other outside address follows', () => {
  interfaces = { en1: [address('10.0.0.2')], en0: [address('10.0.0.1')] }
  assert.equal(getLanAddress(), '10.0.0.1')
  interfaces = { lo0: [address('127.0.0.1', true)], en1: [address('10.0.0.2')] }
  assert.equal(getLanAddress(), '10.0.0.2')
  interfaces = {}
  assert.throws(getLanAddress, /No IPv4/)
})

test('without a certificate there is no local access', () => {
  assert.equal(getLocalAccess(), null)
  interfaces = { en0: [address('10.0.0.1')] }
  mkdirSync('certs')
  writeFileSync('certs/preview.example.com.key', 'key')
  writeFileSync('certs/preview.example.com.pem', 'cert')
  const access = getLocalAccess()
  assert.equal(access.host, 'preview.example.com')
  assert.equal(String(access.https.cert), 'cert')
})
