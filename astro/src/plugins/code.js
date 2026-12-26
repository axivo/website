/**
 * @fileoverview Inline code that carries a language hint.
 */

import { codeToHast } from 'shiki'
import { darkTheme, lightTheme } from '../components/code-theme.js'
import { hint } from './hint.js'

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

export { rehypeInlineCode }
