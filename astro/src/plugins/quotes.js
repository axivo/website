/**
 * @fileoverview Curly quotes for the pages of this repository. R2 entries
 * keep the characters their authors typed, as on the previous site.
 */
import smartypants from 'remark-smartypants'
import { isOwn } from './own.js'

/**
 * Remark plugin that runs SmartyPants on own content only.
 *
 * @returns {Function} Transformer
 */
function remarkQuotes() {
  const transform = smartypants.call(this)
  return (tree, file) => {
    if (isOwn(file)) {
      transform(tree, file)
    }
  }
}

export { remarkQuotes }
