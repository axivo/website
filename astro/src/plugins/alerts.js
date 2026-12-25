/**
 * @fileoverview Remark plugin for GitHub style alerts in blockquotes.
 */

/**
 * Turns a blockquote starting with `[!TYPE]` into an alert box.
 *
 * @returns {(tree: object) => void}
 */
function remarkAlerts() {
  const marker = /^\[!(CAUTION|IMPORTANT|NOTE|TIP|WARNING)\]\s*/
  const visit = (node) => {
    node.children?.forEach(visit)
    const paragraph = node.type === 'blockquote' && node.children[0]
    const text = paragraph?.children?.[0]
    const match = text?.type === 'text' && text.value.match(marker)
    if (!match) {
      return
    }
    text.value = text.value.slice(match[0].length)
    if (!text.value && paragraph.children.length === 1) {
      node.children.shift()
    }
    const type = match[1].toLowerCase()
    node.data = { hProperties: { className: ['alert', `alert-${type}`] } }
    node.children.unshift({
      children: [{ type: 'text', value: match[1].charAt(0) + type.slice(1) }],
      data: { hProperties: { className: ['alert-title'] } },
      type: 'paragraph'
    })
  }
  return visit
}

export { remarkAlerts }
