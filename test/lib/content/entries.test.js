/**
 * @fileoverview The Worker reads the list of a collection once, and one body
 * at a time. The bucket is in memory, and two import names that only the build
 * knows are resolved here.
 */
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import { metadata } from '../../../src/config/site.js'

const store = new Map()
const reads = []
let failures = 0

globalThis.testEnv = {
  CONTENT_BUCKET: {
    get: async (key) => {
      reads.push(key)
      if (failures > 0) {
        failures -= 1
        throw new Error('bucket down')
      }
      const value = store.get(key)
      return value === undefined
        ? null
        : { json: async () => JSON.parse(value), text: async () => value }
    }
  }
}

registerHooks({
  resolve: (specifier, context, next) => {
    if (specifier === 'cloudflare:workers') {
      const url = 'data:text/javascript,export const env = globalThis.testEnv'
      return { shortCircuit: true, url }
    }
    if (specifier.startsWith('@/')) {
      const url = new URL(`../../../src/${specifier.slice(2)}`, import.meta.url)
      return next(url.href, context)
    }
    return next(specifier, context)
  }
})

const { getPosts, loadPage } =
  await import('../../../src/lib/content/entries.js')

const collection = {
  name: 'blog',
  path: '/blog',
  prefix: 'src/content/blog/'
}

store.set(
  metadata.blog,
  JSON.stringify({
    objects: [
      { date: '2025-01-01', key: 'src/content/blog/2025/01/01/old.mdx' },
      {
        date: '2026-01-01',
        key: 'src/content/blog/2026/01/01/new.mdx',
        tags: ['sre']
      }
    ]
  })
)
store.set('src/content/blog/2026/01/01/new.mdx', '## Heading\n\nText.\n')

test('a failed read of the list is tried again', async () => {
  failures = 1
  await assert.rejects(getPosts(collection), /bucket down/)
  assert.equal((await getPosts(collection)).length, 2)
})

test('the list is read once, newest first, with addresses', async () => {
  reads.length = 0
  const [newest, oldest] = await getPosts(collection)
  assert.deepEqual(reads, [])
  assert.equal(newest.id, '2026/01/01/new')
  assert.equal(newest.href, '/blog/2026/01/01/new')
  assert.deepEqual(oldest.data.tags, [])
})

test('an entry address brings its body and headings', async () => {
  const page = await loadPage(collection, '2026/01/01/new')
  assert.equal(page.kind, 'entry')
  assert.equal(page.entry.headings[0].text, 'Heading')
})

test('a page without a body or an address is missing', async () => {
  assert.equal(await loadPage(collection, '2025/01/01/old'), undefined)
  assert.equal(await loadPage(collection, '2024'), undefined)
  assert.equal((await loadPage(collection, 'tags')).posts.length, 2)
})
