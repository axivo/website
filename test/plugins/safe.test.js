/**
 * @fileoverview Entries from outside the repository must not carry code.
 */

import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { compile } from '@mdx-js/mdx'
import { remarkSafe } from '../../src/plugins/safe.js'

const allowed = [
  'plain {/* a note */}',
  '<Image src="/a.webp" alt="a" />',
  '<Tabs items={["a", 1]} />',
  '<Card style={{ width: "1rem" }} />',
  '<FileTree defaultOpen />',
  '<Var data={[-1, 2]} />',
  '<iframe src="https://player.vimeo.com/video/1" />',
  '[a](https://example.com/javascript:)',
  '<Tabs onlyOne once />',
  '![a](data:image/png;base64,AA==)',
  '<img src="data:image/png;base64,AA==" />',
  '<meta name="a" content="b" />'
]
const rejected = [
  'import x from "y"',
  'export const a = 1',
  'total {process.env.SECRET}',
  '{1 + 1}',
  '<Image src={process.env.SECRET} />',
  '<Image {...props} />',
  '<Card style={{ a: fetch("x") }} />',
  '<Card style={{ ...props }} />',
  '<Card style={{ [a]: 1 }} />',
  '<Card title={`t`} />',
  '<Card on={() => 1} />',
  '<script>x</script>',
  '<img src="a" onError="x()" />',
  '<a href=" JavaScript:x()">a</a>',
  '<a href={"java\\tscript:x()"}>a</a>',
  '[a](javascript:x)',
  '<iframe srcdoc="x" />',
  '<button formaction="/x">a</button>',
  '<base href="//other.example" />',
  '<object data="/x" />',
  '<meta http-equiv="Refresh" content="0;url=//other.example" />',
  '<a href="data:text/html,x">a</a>',
  '[a](data:text/html,x)',
  '[a][b]\n\n[b]: data:text/html,x',
  '<iframe src="data:text/html,x" />',
  '<Cards.Card href="data:text/html,x" />'
]

/**
 * Compiles a text as the file at a path.
 *
 * @param {string} value - MDX source
 * @param {string} [path] - File path
 * @returns {Promise<object>} Compiled file
 */
function build(value, path) {
  return compile({ path, value }, { remarkPlugins: [remarkSafe] })
}

test('an entry may hold text and components with literal values', async () => {
  for (const value of allowed) {
    await build(value, resolve('.r2/blog/a.mdx'))
  }
})

test('an entry with code fails', async () => {
  for (const value of rejected) {
    await assert.rejects(build(value, resolve('.r2/blog/a.mdx')), value)
  }
})

test('only the repository content is trusted', async () => {
  const code = 'total {process.env.SECRET}'
  await assert.rejects(build(code, resolve('elsewhere/a.mdx')))
  await assert.rejects(build(code, resolve('src/content/../../a.mdx')))
  await assert.rejects(build(code))
  await build(code, resolve('src/content/claude/a.mdx'))
})
