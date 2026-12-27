/**
 * @fileoverview Search engines get the site and each dated entry described.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { entrySchema, siteSchema } from '../../../src/lib/worker/schema.js'

test('the site names its organization', () => {
  const [site, organization] = siteSchema('Brand', 'https://example.com')[
    '@graph'
  ]
  assert.equal(site['@type'], 'WebSite')
  assert.deepEqual(site.author, organization)
})

test('an entry has an address without a closing slash', () => {
  const schema = entrySchema({
    author: { homepage: 'https://example.org', name: 'Author' },
    data: { date: '2026-01-01', title: 'Post' },
    type: 'BlogPosting',
    url: new URL('https://example.com/blog/post/')
  })
  assert.equal(schema.url, 'https://example.com/blog/post')
  assert.equal(schema.mainEntityOfPage, schema.url)
  assert.equal(schema.image, 'https://example.com/opengraph-image.png')
  assert.equal(schema.author.name, 'Author')
})
