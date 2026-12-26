/**
 * @fileoverview Remark plugin that hands Mermaid blocks to the browser.
 */

/**
 * Turns a Mermaid code block into a paragraph the page script draws.
 * The diagram text stays out of the syntax tree, so no later plugin rewrites
 * its arrows.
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
        node.data = {
          hChildren: [{ type: 'text', value }],
          hProperties: { className: ['mermaid'] }
        }
        node.children = []
      }
      node.children?.forEach(visit)
    }
    visit(tree)
  }
}

export { remarkMermaid }
