/**
 * @fileoverview Turns the Markdown of an R2 entry into a syntax tree, with the
 * plugins the site's own pages compile with. Nothing in the entry is run.
 */
import { remarkMarkAndUnravel } from '../../node_modules/@mdx-js/mdx/lib/plugin/remark-mark-and-unravel.js'
import remarkGfm from 'remark-gfm'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { remarkAlerts } from '../plugins/alerts.js'
import { remarkMedia, rehypeLinks } from '../plugins/media.js'
import { remarkMermaid } from '../plugins/mermaid.js'
import { remarkSafe } from '../plugins/safe.js'

const processor = unified()
  .use(remarkParse)
  .use(remarkMdx)
  .use(remarkMarkAndUnravel)
  .use(remarkGfm)
  .use(remarkSafe)
  .use(remarkMedia)
  .use(remarkAlerts)
  .use(remarkMermaid)
  .use(remarkRehype, {
    passThrough: ['mdxJsxFlowElement', 'mdxJsxTextElement']
  })
  .use(rehypeLinks)
  .freeze()

/**
 * Parses an entry body into HTML nodes. Components stay as their own nodes.
 *
 * @param {string} body - Entry body, without its title heading
 * @returns {Promise<object>} HAST root
 */
async function toHast(body) {
  return processor.run(processor.parse(body))
}

/**
 * Drops the title heading that leads an entry file.
 *
 * @param {string} text - Entry file
 * @returns {string} Body below the title
 */
function toBody(text) {
  return text.replace(/^# .*\n+/, '')
}

export { toBody, toHast }
