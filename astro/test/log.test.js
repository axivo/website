/**
 * @fileoverview The preview log keeps output and hides secrets.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { startLog } from '../scripts/log.js'

test('output reaches the log without colors or secrets', () => {
  const folder = mkdtempSync(join(tmpdir(), 'log-'))
  process.env.ZONE_DNS_TOKEN = 'token-value'
  const writes = [process.stdout.write, process.stderr.write]
  const file = startLog(join(folder, 'preview.log'))
  process.stdout.write('\x1b[32msent token-value\x1b[0m\n')
  delete process.env.ZONE_DNS_TOKEN
  ;[process.stdout.write, process.stderr.write] = writes
  assert.match(readFileSync(file, 'utf8'), /^sent \*\*\*$/m)
  rmSync(folder, { recursive: true })
})
