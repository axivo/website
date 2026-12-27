/**
 * @fileoverview Manifests are sorted, decoded and never wiped by an empty list.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { writeManifests } from '../../../src/lib/build/manifest.js'

test('entries are written oldest first and empty lists are skipped', async () => {
  const entries = {
    'src/content/blog/b.mdx': { date: '2001', tags: '["x"]' },
    'src/content/blog/a.mdx': { date: '2000', description: 'a%20b' },
    'src/content/blog/.DS_Store': {}
  }
  const bucket = {
    head: async (key) => ({ customMetadata: entries[key] }),
    list: async ({ prefix }) => ({
      objects: Object.keys(entries)
        .filter((key) => key.startsWith(prefix))
        .map((key) => ({ key, uploaded: new Date('2002-01-01T00:00:00Z') }))
    })
  }
  const written = {}
  await writeManifests(bucket, (key, body) => {
    written[key] = JSON.parse(body)
  })
  assert.deepEqual(Object.keys(written), ['metadata/v1/blog.json'])
  assert.equal(written['metadata/v1/blog.json'].total, 2)
  assert.deepEqual(written['metadata/v1/blog.json'].objects[0], {
    key: 'src/content/blog/a.mdx',
    lastModified: '2002-01-01T00:00:00Z',
    date: '2000',
    description: 'a b'
  })
})

test('an entry declaring code is stored with its highlighting', async () => {
  const key = 'src/content/blog/a.mdx'
  const bucket = {
    get: async () => ({ text: async () => '```js\nconst a = 1\n```\n' }),
    head: async () => ({
      customMetadata: { date: '2000', features: '["syntax:code"]' }
    }),
    list: async ({ prefix }) => ({
      objects: key.startsWith(prefix) ? [{ key, uploaded: new Date(0) }] : []
    })
  }
  let written
  await writeManifests(bucket, (_name, body) => (written = JSON.parse(body)))
  assert.ok(written.objects[0].features.highlight)
})
