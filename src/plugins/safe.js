/**
 * @fileoverview Keeps code out of entries that come from R2. A guard against
 * mistakes, not a sanitizer. It also refuses:
 * - `<script>`, `<base>`, `<object>` and a `<meta>` that refreshes
 * - `on*`, `srcdoc` and `formaction` attributes of HTML tags
 * - `javascript:` addresses anywhere, `data:` ones of links and frames
 *
 * Other HTML passes, `data:` pictures and media included.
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

const refused = new Set(['base', 'object', 'script'])

/**
 * Tells whether an address has one of some schemes. Browsers ignore spaces and
 * control characters inside a scheme.
 *
 * @param {*} value - Attribute value or link address
 * @param {RegExp} schemes - Schemes to look for
 * @returns {boolean} True when the address starts with one
 */
function hasScheme(value, schemes) {
  return (
    typeof value === 'string' &&
    schemes.test(value.replace(/[\u0000-\u0020]/g, ''))
  )
}

/**
 * Tells whether a tag, attribute or link would run something in the browser,
 * or send the page elsewhere.
 * A component takes its own props, so attribute names are judged on HTML
 * tags only.
 *
 * @param {object} node - MDAST node
 * @returns {boolean} True when the node is refused
 */
function isActive(node) {
  const tag = node.name?.toLowerCase()
  const attributes = (node.attributes ?? []).map(({ name, value }) => ({
    name: name?.toLowerCase(),
    value: value?.data?.estree?.body[0].expression.value ?? value
  }))
  const refreshes = attributes.some(
    ({ name, value }) =>
      name === 'http-equiv' && String(value).toLowerCase() === 'refresh'
  )
  if (refused.has(tag) || (tag === 'meta' && refreshes)) {
    return true
  }
  const links = ['link', 'definition'].includes(node.type)
  if (hasScheme(node.url, links ? /^(javascript|data):/i : /^javascript:/i)) {
    return true
  }
  const html = /^[a-z]/.test(node.name ?? '')
  return attributes.some(
    ({ name, value }) =>
      (html && /^(on|srcdoc$|formaction$)/.test(name)) ||
      hasScheme(value, /^javascript:/i) ||
      ((name === 'href' || (tag === 'iframe' && name === 'src')) &&
        hasScheme(value, /^data:/i))
  )
}

/**
 * Tells whether an estree node holds data only.
 * A negative number is written as a minus applied to a number.
 *
 * @param {object} node - Estree node
 * @returns {boolean} True for literals, arrays and plain objects
 */
function isLiteral(node) {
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
