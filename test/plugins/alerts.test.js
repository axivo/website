/**
 * @fileoverview A blockquote that starts with a marker becomes an alert.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { remarkAlerts } from '../../src/plugins/alerts.js'

/**
 * Runs the plugin over one blockquote holding a text.
 *
 * @param {string} value - Text of the first paragraph
 * @returns {object} Blockquote
 */
function quote(value) {
  const node = {
    children: [{ children: [{ type: 'text', value }], type: 'paragraph' }],
    type: 'blockquote'
  }
  remarkAlerts()({ children: [node], type: 'root' })
  return node
}

test('a marker adds a title and classes, and leaves the text', () => {
  const node = quote('[!NOTE]\nRead this.')
  assert.deepEqual(node.data.hProperties.className, ['alert', 'alert-note'])
  assert.equal(node.children[0].children[0].value, 'Note')
  assert.equal(node.children[1].children[0].value, 'Read this.')
})

test('a paragraph holding only the marker is dropped', () => {
  assert.equal(quote('[!TIP]').children.length, 1)
})

test('a plain quote is left as it was', () => {
  const node = quote('[!OTHER] text')
  assert.equal(node.data, undefined)
  assert.equal(node.children.length, 1)
})
