/**
 * @fileoverview The social card draws the title, and the description one word
 * at a time with its Markdown marks.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getCard } from '../../../src/lib/worker/card.js'

test('words carry their mark, and code stays whole', () => {
  const card = getCard({
    base: 'data:image/png;base64,',
    description: 'Run `npm test` with **great care** and _no_ a_b_c',
    title: 'Title'
  })
  const [title, body] = card.props.children
  const words = body.props.children[0].props.children
  assert.equal(title.props.children, 'Title')
  assert.deepEqual(
    words.map((word) => word.props.children),
    ['Run', 'npm test', 'with', 'great', 'care', 'and', 'no', 'a_b_c']
  )
  assert.equal(words[1].props.style.fontFamily, 'JetBrains Mono')
  assert.equal(words[3].props.style.fontWeight, 700)
  assert.equal(words[6].props.style.fontStyle, 'italic')
  assert.equal(words[7].props.style.fontStyle, undefined)
})
