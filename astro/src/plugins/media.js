/**
 * @fileoverview Serves the media of R2 entries from the CDN.
 */

import { cdn } from '../config/site.js'

const pattern = new RegExp(
  `^/(?:${cdn.prefixes.join('|')})/\\d{4}/\\d{2}/[^/]+\\.[a-z0-9]+$`,
  'i'
)

/**
 * Resolves a media path under a content prefix to its CDN address. Page
 * links have no extension and stay as they are.
 *
 * @param {string} src - Path or URL
 * @returns {string} Resolved address
 */
function setSource(src) {
  return pattern.test(src) ? `${cdn.url}${src}` : src
}

/**
 * Remark plugin that rewrites image paths and media attributes.
 *
 * @returns {Function} Transformer
 */
function remarkMedia() {
  return (tree) => {
    const visit = (node) => {
      if (node.type === 'image') {
        node.url = setSource(node.url)
      }
      for (const attribute of node.attributes ?? []) {
        if (
          ['poster', 'src'].includes(attribute.name) &&
          typeof attribute.value === 'string'
        ) {
          attribute.value = setSource(attribute.value)
        }
      }
      node.children?.forEach(visit)
    }
    visit(tree)
  }
}

export { remarkMedia }
