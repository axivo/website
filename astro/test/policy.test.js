/**
 * @fileoverview Headers by status and by host.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyPolicy } from '../src/lib/policy.js'

test('the production host is indexed and keeps its headers', () => {
  const response = new Response('ok')
  assert.equal(applyPolicy(response, true), response)
})

test('another host is not indexed', () => {
  const result = applyPolicy(new Response('ok'), false)
  assert.equal(result.headers.get('x-robots-tag'), 'noindex')
})

test('a status sets its cache time unless the answer forbids storing', () => {
  const missing = applyPolicy(new Response(null, { status: 404 }), true)
  assert.equal(missing.headers.get('cache-control'), 'public, s-maxage=60')
  const kept = applyPolicy(
    new Response(null, {
      headers: { 'cache-control': 'no-store' },
      status: 404
    }),
    true
  )
  assert.equal(kept.headers.get('cache-control'), 'no-store')
})
