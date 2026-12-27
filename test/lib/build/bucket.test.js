/**
 * @fileoverview Tasks take turns on the simulated bucket. The test runs in an
 * empty folder, so it never opens the state of a preview.
 */
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { withBucket } from '../../../src/lib/build/bucket.js'

const root = mkdtempSync(join(tmpdir(), 'bucket-'))
process.chdir(root)
after(() => rmSync(root, { force: true, recursive: true }))

test('a later task reads what an earlier one stored', async () => {
  const stored = withBucket(async (bucket) => {
    await bucket.put('key', 'value')
  })
  const read = withBucket(async (bucket) => (await bucket.get('key')).text())
  await stored
  assert.equal(await read, 'value')
  assert.ok(existsSync(join(root, '.cloudflare/state/v3')))
})

test('a failed task does not stop the next one', async () => {
  await assert.rejects(
    withBucket(() => Promise.reject(new Error('task failed'))),
    /task failed/
  )
  assert.equal(await withBucket(() => 'done'), 'done')
})
