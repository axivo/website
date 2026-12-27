/**
 * @fileoverview Inline code that ends in a language hint is highlighted.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rehypeInlineCode } from '../../src/plugins/code.js'

/**
 * Builds a code element holding a text.
 *
 * @param {string} value - Text of the code
 * @returns {object} HAST element
 */
function code(value) {
  return {
    children: [{ type: 'text', value }],
    properties: {},
    tagName: 'code',
    type: 'element'
  }
}

test('the hint is removed and the code gets colors of both themes', async () => {
  const hinted = code('const a = 1{:js}')
  await rehypeInlineCode()({ children: [hinted], type: 'root' })
  assert.deepEqual(hinted.properties.className, ['inline-code'])
  const spans = hinted.children
  assert.equal(
    spans.map((span) => span.children[0].value).join(''),
    'const a = 1'
  )
  assert.match(spans[0].properties.style, /--shiki-light:/)
  assert.match(spans[0].properties.style, /--shiki-dark:/)
})

test('plain code and code blocks are left alone', async () => {
  const plain = code('ls')
  const block = { children: [code('ls{:sh}')], tagName: 'pre' }
  await rehypeInlineCode()({ children: [plain, block], type: 'root' })
  assert.deepEqual(plain, code('ls'))
  assert.deepEqual(block.children[0], code('ls{:sh}'))
})
