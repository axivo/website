/**
 * @fileoverview Mermaid blocks reach the browser as written.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { remarkMermaid } from '../../src/plugins/mermaid.js'
import { remarkQuotes } from '../../src/plugins/quotes.js'

const source = 'flowchart LR\n  A["One"] --> B\n  B ->> C'

test('later text plugins leave a diagram as written', async () => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMdx)
    .use(remarkMermaid)
    .use(remarkQuotes)
    .use(remarkRehype)
  const tree = await processor.run(
    processor.parse('```mermaid\n' + source + '\n```')
  )
  const [block] = tree.children
  assert.deepEqual(block.properties.className, ['mermaid'])
  assert.equal(block.children[0].value, source)
})
