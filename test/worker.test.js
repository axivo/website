/**
 * @fileoverview A deploy of this folder can't replace the live Worker. Remove
 * at cutover, when the new site takes the `website` name on purpose.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import worker from '../cloudflare.config.ts'

test('the Worker is not the live one', () => {
  assert.equal(worker.worker.name, 'website-astro')
})
