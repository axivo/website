/**
 * @fileoverview The list for crawlers holds documentation, dated entries and
 * landing pages, each dated by what is newest below it.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setStubs } from '../../stubs.js'

globalThis.testDocs = {
  claude: [{ data: { title: 'Wiki' }, filePath: 'wiki.mdx', id: 'wiki/index' }],
  cluster: []
}
globalThis.testPosts = {
  blog: [
    {
      data: { lastModified: '2026-02-01T10:00:00+01:00', title: 'Post' },
      href: '/blog/2026/02/01/post'
    }
  ],
  reflections: []
}

const stubs = {
  'astro:content':
    'export const getCollection = async (name) => globalThis.testDocs[name]',
  'content/entries.js':
    'export const getPosts = async ({ name }) => globalThis.testPosts[name]',
  '.mdx': "export const frontmatter = { title: 'Front' }"
}
setStubs(stubs, { TIMESTAMPS: {} })

const { getRoutes } = await import('../../../src/lib/worker/routes.js')

test('every page is listed once, sorted by address', async () => {
  const routes = await getRoutes()
  const addresses = routes.map((item) => item.route)
  assert.deepEqual(addresses, [...addresses].sort())
  assert.equal(new Set(addresses).size, addresses.length)
  for (const route of ['/', '/claude', '/claude/wiki', '/blog/tags']) {
    assert.ok(addresses.includes(route), route)
  }
})

test('a collection is as new as its newest entry, in UTC', async () => {
  const routes = await getRoutes()
  const blog = routes.find((item) => item.route === '/blog')
  assert.equal(blog.lastModified, '2026-02-01T09:00:00Z')
  assert.equal(blog.title, 'Front')
})
