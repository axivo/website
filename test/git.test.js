/**
 * @fileoverview Dates stay right in a shallow clone, as Cloudflare makes one.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import snapshot from '../src/config/timestamps.json' with { type: 'json' }
import { getTimestamps } from '../src/lib/git.js'

test('a shallow clone is completed before dates are read', () => {
  const root = mkdtempSync(join(tmpdir(), 'git-'))
  const origin = join(root, 'origin')
  const clone = join(root, 'clone')
  mkdirSync(join(origin, 'src/content'), { recursive: true })
  const run = (args, date) =>
    execFileSync('git', args, {
      cwd: origin,
      env: { ...process.env, GIT_COMMITTER_DATE: date }
    })
  run(['init', '-q'])
  for (const [file, date] of [
    ['old.mdx', '2000-01-01T00:00:00Z'],
    ['new.mdx', '2001-01-01T00:00:00Z']
  ]) {
    writeFileSync(join(origin, 'src/content', file), file)
    run(['add', '.'])
    run(
      [
        ...['-c', 'user.name=t', '-c', 'user.email=t@t'],
        ...['commit', '-q', '--no-gpg-sign', '-m', file]
      ],
      date
    )
  }
  execFileSync('git', ['clone', '-q', '--depth=1', `file://${origin}`, clone])
  const dates = getTimestamps(clone)
  assert.match(dates['src/content/old.mdx'], /^2000-01-01/)
  assert.match(dates['src/content/new.mdx'], /^2001-01-01/)
  rmSync(root, { recursive: true })
})

test('an unchanged page keeps its date from before the migration', () => {
  const [path, { date }] = Object.entries(snapshot)[0]
  assert.equal(getTimestamps()[path], date)
})
