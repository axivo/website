/**
 * @fileoverview Tests of the links in written content.
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rehypeLinks } from '../../src/plugins/media.js'

/**
 * Runs the plugin over one link.
 *
 * @param {string} href - Link address
 * @returns {object} Properties of the link afterwards
 */
function link(href) {
  const node = { tagName: 'a', properties: { href } }
  rehypeLinks()({ children: [node] })
  return node.properties
}

test('media links go to the CDN and open in a new tab', () => {
  assert.deepEqual(link('/claude/reflections/2025/12/14-first-light.webp'), {
    href: 'https://cdn.axivo.com/public/claude/reflections/2025/12/14-first-light.webp',
    rel: 'noreferrer',
    target: '_blank'
  })
})

test('page links and anchors stay as written', () => {
  for (const href of ['/claude/reflections/2025/12/14', '#top']) {
    assert.deepEqual(link(href), { href })
  }
})
