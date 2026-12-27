/**
 * @fileoverview Page dates stay right in a shallow clone, as Cloudflare makes
 * one, and across the migration.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { getTimestamps } from '../../../src/lib/build/git.js'

test('a shallow clone is completed before dates are read', () => {
  const root = mkdtempSync(join(tmpdir(), 'git-'))
  const origin = join(root, 'origin')
  const clone = join(root, 'clone')
  mkdirSync(join(origin, 'src/content'), { recursive: true })
  const run = (args, date) =>
    execFileSync('git', args, {
      cwd: origin,
      env: { ...process.env, GIT_AUTHOR_DATE: date }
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
  const dates = getTimestamps(clone, '')
  assert.match(dates['src/content/old.mdx'], /^2000-01-01/)
  assert.match(dates['src/content/new.mdx'], /^2001-01-01/)
  rmSync(root, { recursive: true })
})

test('a move in a skipped commit keeps the date from before it', () => {
  const root = mkdtempSync(join(tmpdir(), 'git-'))
  mkdirSync(join(root, 'src/content'), { recursive: true })
  const run = (args, date) =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, GIT_AUTHOR_DATE: date }
    }).trim()
  const commit = (date) => {
    run(['add', '.'])
    run(
      [
        ...['-c', 'user.name=t', '-c', 'user.email=t@t'],
        ...['commit', '-q', '--no-gpg-sign', '-m', date]
      ],
      date
    )
    return run(['rev-parse', 'HEAD'])
  }
  run(['init', '-q'])
  writeFileSync(join(root, 'before.mdx'), 'a page that moves\n')
  const first = commit('2000-01-01T00:00:00Z')
  renameSync(join(root, 'before.mdx'), join(root, 'src/content/moved.mdx'))
  writeFileSync(
    join(root, 'src/content/added.mdx'),
    'a page made by the move\n'
  )
  const second = commit('2001-01-01T00:00:00Z')
  const dates = getTimestamps(root, `${first}..${second}`)
  assert.match(dates['src/content/moved.mdx'], /^2000-01-01/)
  assert.match(dates['src/content/added.mdx'], /^2001-01-01/)
  rmSync(root, { recursive: true })
})
