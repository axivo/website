/**
 * @fileoverview The code of an entry gets its stored highlighting, and its
 * headings get addresses.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  findCode,
  setCode,
  setHeadings
} from '../../../src/lib/content/nodes.js'

/**
 * Builds an element of a syntax tree.
 *
 * @param {string} tagName - HTML name
 * @param {...(object|string)} children - Elements and texts
 * @returns {object} HAST element
 */
function element(tagName, ...children) {
  return {
    children: children.map((child) =>
      typeof child === 'string' ? { type: 'text', value: child } : child
    ),
    properties: {},
    tagName,
    type: 'element'
  }
}

/**
 * Builds a page with one code block, one hinted and one plain inline code.
 *
 * @returns {object} HAST root
 */
function setTree() {
  return {
    children: [
      element('pre', element('code', 'a = 1')),
      element('p', element('code', 'ls{:sh}'), element('code', 'plain'))
    ],
    type: 'root'
  }
}

test('code blocks and hinted inline code are found', () => {
  const { blocks, inline } = findCode(setTree())
  assert.equal(blocks.length, 1)
  assert.equal(inline.length, 1)
})

test('stored highlighting takes the place of the code', () => {
  const tree = setCode(setTree(), { blocks: ['<pre>x</pre>'], inline: ['<i>'] })
  assert.deepEqual(tree.children[0], { type: 'raw', value: '<pre>x</pre>' })
  assert.deepEqual(tree.children[1].children[0], { type: 'raw', value: '<i>' })
})

test('highlighting of another version of an entry is left out', () => {
  assert.deepEqual(setCode(setTree(), { blocks: [], inline: [] }), setTree())
  assert.deepEqual(setCode(setTree()), setTree())
})

test('headings get an address each, and keep their own', () => {
  const own = element('h3', 'Kept')
  own.properties.id = 'mine'
  const tree = {
    children: [
      element('h2', 'Same ', element('em', 'name')),
      element('h2', 'Same name'),
      own
    ],
    type: 'root'
  }
  assert.deepEqual(setHeadings(tree), [
    { depth: 2, slug: 'same-name', text: 'Same name' },
    { depth: 2, slug: 'same-name-1', text: 'Same name' },
    { depth: 3, slug: 'mine', text: 'Kept' }
  ])
})
