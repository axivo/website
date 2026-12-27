/**
 * @fileoverview Highlights the code of an entry when its list is written, so
 * the Worker never loads Shiki. Runs under Node only.
 */
import { rehypeShiki } from '@astrojs/markdown-remark'
import { toHtml } from 'hast-util-to-html'
import { darkTheme, lightTheme } from '../../components/code-theme.js'
import { rehypeInlineCode } from '../../plugins/code.js'
import { toBody, toHast } from '../content/markdown.js'
import { findCode } from '../content/nodes.js'

const config = {
  defaultColor: false,
  themes: { dark: darkTheme, light: lightTheme }
}

/**
 * Highlights every code block and hinted inline code of an entry, in the
 * order they appear.
 *
 * @param {string} text - Entry file
 * @returns {Promise<object>} HTML of the blocks and of the inline code
 */
async function highlight(text) {
  const tree = await toHast(toBody(text))
  const found = findCode(tree)
  const html = async (node, plugin) => {
    const root = { type: 'root', children: [structuredClone(node)] }
    await plugin(root, { data: {}, path: '' })
    return toHtml(root.children, { allowDangerousHtml: true })
  }
  const shiki = rehypeShiki(config)
  const blocks = []
  for (const { node } of found.blocks) {
    blocks.push(await html(node, shiki))
  }
  const inline = []
  for (const { node } of found.inline) {
    inline.push(await html(node, rehypeInlineCode()))
  }
  return { blocks, inline }
}

export { highlight }
