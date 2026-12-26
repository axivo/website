/**
 * @fileoverview Keeps code out of entries that come from R2. A guard against
 * mistakes, not a sanitizer: it also refuses `<script>`, `on*`, `srcdoc` and
 * `formaction` attributes and `javascript:` addresses.
 *
 * MDX runs what it compiles, at build time. Entries are written outside this
 * repository, so they may use components with literal values only: no
 * import, export or expression. A build fails on the first entry that does.
 * Every file is checked unless it sits in the content this repository owns.
 */

import { isOwn } from './own.js'

const literals = new Set([
  'ArrayExpression',
  'Literal',
  'ObjectExpression',
  'Property'
])

/**
 * Tells whether an address runs a script. Browsers ignore spaces and control
 * characters inside the scheme.
 *
 * @param {*} value - Attribute value or link address
 * @returns {boolean} True for a `javascript:` address
 */
function isScript(value) {
  return (
    typeof value === 'string' &&
    /^javascript:/i.test(value.replace(/[\u0000-\u0020]/g, ''))
  )
}

/**
 * Tells whether a tag or attribute would run a script in the browser.
 *
 * @param {object} node - MDAST node
 * @returns {boolean} True when the browser would run something
 */
function isActive(node) {
  if (isScript(node.url) || node.name?.toLowerCase() === 'script') {
    return true
  }
  return (node.attributes ?? []).some(
    ({ name, value }) =>
      /^(on|srcdoc$|formaction$)/i.test(name ?? '') ||
      isScript(value?.data?.estree?.body[0].expression.value ?? value)
  )
}

/**
 * Tells whether an estree node holds data only.
 *
 * @param {object} node - Estree node
 * @returns {boolean} True for literals, arrays and plain objects
 */
function isLiteral(node) {
  // A negative number is written as a minus applied to a number.
  if (node.type === 'UnaryExpression') {
    return node.operator === '-' && typeof node.argument.value === 'number'
  }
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
    if (isOwn(file)) {
      return
    }
    const visit = (node) => {
      if (isCode(node)) {
        file.fail(`Code is not allowed in an R2 entry (${node.type})`, node)
      }
      if (isActive(node)) {
        file.fail(`Script is not allowed in an R2 entry (${node.type})`, node)
      }
      node.children?.forEach(visit)
    }
    visit(tree)
  }
}

export { remarkSafe }
