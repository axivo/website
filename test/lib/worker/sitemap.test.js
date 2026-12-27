/**
 * @fileoverview The sitemap lists full addresses, dated when known.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sitemap } from '../../../src/lib/worker/sitemap.js'

test('each route becomes a full address without a closing slash', async () => {
  const response = sitemap(
    [{ route: '/' }, { lastModified: '2026-01-01', route: '/blog' }],
    new URL('https://example.com')
  )
  const body = await response.text()
  assert.equal(response.headers.get('content-type'), 'application/xml')
  assert.match(body, /<loc>https:\/\/example\.com<\/loc>/)
  assert.match(body, /<loc>https:\/\/example\.com\/blog<\/loc>/)
  assert.equal(body.match(/<lastmod>/g).length, 1)
})
