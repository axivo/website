/**
 * @fileoverview Every moved page is kept a day, not the year of pages.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (name) =>
  readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8')

test('a redirect below a section has its own cache time', () => {
  const headers = read('_headers')
  const sources = read('_redirects')
    .split('\n')
    .map((line) => line.split(' ')[0])
    .filter((source) => /^\/(claude|k3s-cluster|:section)\//.test(source))
  for (const source of sources) {
    const rule = `${source}\n  ! Cache-Control\n  Cache-Control: public, s-maxage=86400\n`
    assert.ok(headers.includes(rule), source)
  }
})
