/**
 * @fileoverview Checks the copy of the real bucket into the local one.
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mirror } from '../../../src/lib/build/mirror.js'

/**
 * Builds the read side of a bucket. It has no way to write.
 *
 * @param {object} entries - Body by key
 * @returns {object} Source bucket
 */
function getSource(entries) {
  return {
    get: async (key) => ({
      customMetadata: { title: key },
      text: async () => entries[key]
    }),
    list: async ({ prefix }) => ({
      objects: Object.keys(entries)
        .filter((key) => key.startsWith(prefix))
        .map((key) => ({ key }))
    })
  }
}

test('the local bucket ends up like the source', async () => {
  const stored = new Map([['src/content/sample.mdx', 'sample']])
  const target = {
    delete: async (key) => stored.delete(key),
    list: async ({ prefix }) => ({
      objects: [...stored.keys()]
        .filter((key) => key.startsWith(prefix))
        .map((key) => ({ key }))
    }),
    put: async (key, body) => stored.set(key, body)
  }
  const entries = { 'metadata/blog.json': '{}', 'src/content/real.mdx': 'real' }
  assert.equal(await mirror(getSource(entries), target), 2)
  assert.deepEqual(Object.fromEntries(stored), entries)
})

test('every page of a listing is copied', async () => {
  const keys = ['src/content/a.mdx', 'src/content/b.mdx']
  const source = getSource({ [keys[0]]: 'a', [keys[1]]: 'b' })
  source.list = async ({ cursor, prefix }) => {
    const found = keys.filter((key) => key.startsWith(prefix))
    const index = Number(cursor ?? 0)
    return {
      cursor: String(index + 1),
      objects: found.slice(index, index + 1).map((key) => ({ key })),
      truncated: index + 1 < found.length
    }
  }
  const copied = []
  const target = {
    list: async () => ({ objects: [] }),
    put: async (key) => copied.push(key)
  }
  assert.equal(await mirror(source, target), 2)
  assert.deepEqual(copied, keys)
})
