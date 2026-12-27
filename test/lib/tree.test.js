/**
 * @fileoverview The sidebar of a section nests its entries and finds the way
 * to a page.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildTree, findTrail } from '../../src/lib/tree.js'

/**
 * Builds an entry of a content collection.
 *
 * @param {string} id - Tab and path of the entry
 * @returns {object} Entry
 */
function setEntry(id) {
  return { data: { title: id }, filePath: `src/content/${id}.mdx`, id }
}

const entries = [
  'wiki/usage/b',
  'wiki/usage/deep/c',
  'wiki/usage/a',
  'wiki/index',
  'wiki/about'
].map(setEntry)

test('the index leads, and folders are named after their path', () => {
  const [index, about, usage] = buildTree(entries, '/claude')
  assert.deepEqual(index, { href: '/claude/wiki', title: 'wiki/index' })
  assert.equal(about.href, '/claude/wiki/about')
  assert.equal(usage.title, 'Usage')
  assert.deepEqual(
    usage.children.map((node) => node.title),
    ['wiki/usage/a', 'wiki/usage/b', 'Deep']
  )
})

test('labels and listed names change the titles and the order', () => {
  const [, , usage] = buildTree(entries, '/claude', {
    labels: { usage: 'How to use' },
    order: { 'wiki/usage': ['b'] }
  })
  assert.equal(usage.title, 'How to use')
  assert.equal(usage.children[0].href, '/claude/wiki/usage/b')
})

test('the trail runs from the top of the tree to the page', () => {
  const tree = buildTree(entries, '/claude')
  assert.deepEqual(
    findTrail(tree, '/claude/wiki/usage/deep/c').map((node) => node.title),
    ['Usage', 'Deep', 'wiki/usage/deep/c']
  )
  assert.equal(findTrail(tree, '/claude/none'), null)
})
