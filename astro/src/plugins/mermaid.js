/**
 * @fileoverview Remark plugin that hands Mermaid blocks to the browser.
 */

/**
 * Turns a Mermaid code block into a paragraph the page script draws.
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

export { remarkMermaid }
