/**
 * @fileoverview The preview log keeps output and hides secrets.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { startLog } from '../../scripts/log.js'

test('output reaches the log without colors or secrets', () => {
  const folder = mkdtempSync(join(tmpdir(), 'log-'))
  const variables = { CONTENT_SOURCE: 'sent', NEW_SECRET: 'token-value' }
  const writes = [process.stdout.write, process.stderr.write]
  const file = startLog(variables, folder)
  process.stdout.write('\x1b[32msent token-value\x1b[0m\n')
  ;[process.stdout.write, process.stderr.write] = writes
  assert.match(readFileSync(file, 'utf8'), /^sent \*\*\*$/m)
  rmSync(folder, { recursive: true })
})
