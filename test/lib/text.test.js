/**
 * @fileoverview Markdown marks leave descriptions, identifiers stay whole.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toPlain } from '../../src/lib/text.js'

test('marks are removed and identifiers kept', () => {
  assert.equal(
    toPlain('Built with **care**, _judgment_ and `authenticity_anxiety`.'),
    'Built with care, judgment and authenticity_anxiety.'
  )
  assert.equal(toPlain(undefined), undefined)
})
