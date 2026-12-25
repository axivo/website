/**
 * @fileoverview Code that Shiki leaves alone: inline hints and diagrams.
 */

import { codeToHast } from 'shiki'
import { darkTheme, lightTheme } from '../components/code-theme.js'

const hint = /\{:([\w.-]+)\}$/

/**
 * Remark plugin that hands Mermaid blocks to the browser.
 *
 * @returns {Function} Transformer
 */
function remarkMermaid() {
  return (tree) => {
    const visit = (node) => {
      if (node.type === 'code' && node.lang === 'mermaid') {
        const value = node.value
        delete node.value
        delete node.lang
        node.type = 'paragraph'
        node.data = { hProperties: { className: ['mermaid'] } }
        node.children = [{ type: 'text', value }]
      }
      node.children?.forEach(visit)
    }
    visit(tree)
  }
}

/**
 * Rehype plugin that highlights inline code ending in `{:lang}`.
 *
 * @returns {Function} Transformer
 */
function rehypeInlineCode() {
  return async (tree) => {
    const found = []
    const visit = (node) => {
      if (node.tagName === 'pre') {
        return
      }
      const text = node.tagName === 'code' && node.children[0]?.value
      if (text && hint.test(text)) {
        found.push({ node, text })
      }
      node.children?.forEach(visit)
    }
    visit(tree)
    for (const { node, text } of found) {
      const [suffix, lang] = text.match(hint)
      const root = await codeToHast(text.slice(0, -suffix.length), {
        defaultColor: false,
        lang,
        structure: 'inline',
        themes: { dark: darkTheme, light: lightTheme }
      })
      node.children = root.children
      node.properties.className = ['inline-code']
    }
  }
}

export { rehypeInlineCode, remarkMermaid }
