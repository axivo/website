/**
 * @fileoverview Keeps code out of entries that come from R2.
 *
 * MDX runs what it compiles, at build time. Entries are written outside this
 * repository, so they may use components with literal values only: no
 * import, export or expression. A build fails on the first entry that does.
 * Every file is checked unless it sits in the content this repository owns.
 */

import { resolve, sep } from 'node:path'

const trusted = resolve('src/content') + sep

const literals = new Set([
  'ArrayExpression',
  'Literal',
  'ObjectExpression',
  'Property'
])

/**
 * Tells whether an estree node holds data only.
 *
 * @param {object} node - Estree node
 * @returns {boolean} True for literals, arrays and plain objects
 */
function isLiteral(node) {
  if (!literals.has(node.type)) {
    return false
  }
  if (node.type === 'ArrayExpression') {
    return node.elements.every((item) => item && isLiteral(item))
  }
  if (node.type === 'ObjectExpression') {
    return node.properties.every(
      (item) => item.type === 'Property' && !item.computed && isLiteral(item)
    )
  }
  return node.type !== 'Property' || isLiteral(node.value)
}

/**
 * Tells whether a node would run code.
 *
 * @param {object} node - MDAST node
 * @returns {boolean} True when the node is not data
 */
function isCode(node) {
  if (node.type === 'mdxjsEsm') {
    return true
  }
  if (node.type.endsWith('Expression')) {
    return Boolean(node.data?.estree?.body.length)
  }
  return (node.attributes ?? []).some((attribute) => {
    if (attribute.type !== 'mdxJsxAttribute') {
      return true
    }
    const program = attribute.value?.data?.estree
    return (
      typeof attribute.value === 'object' &&
      attribute.value !== null &&
      !(program && isLiteral(program.body[0].expression))
    )
  })
}

/**
 * Remark plugin that rejects code in files from outside the repository.
 *
 * @returns {Function} Transformer
 */
function remarkSafe() {
  return (tree, file) => {
    if (file.path && resolve(file.path).startsWith(trusted)) {
      return
    }
    const visit = (node) => {
      if (isCode(node)) {
        file.fail(`Code is not allowed in an R2 entry (${node.type})`, node)
      }
      node.children?.forEach(visit)
    }
    visit(tree)
  }
}

export { remarkSafe }
