/**
 * @fileoverview Reads the components written in an R2 entry.
 */

/**
 * Turns a literal estree node into its value. `remarkSafe` rejects the rest.
 * The one operator `remarkSafe` lets through is the minus of a number.
 *
 * @param {object} node - Estree node
 * @returns {*} Value
 */
function toValue(node) {
  if (node.type === 'UnaryExpression') {
    return -node.argument.value
  }
  if (node.type === 'ArrayExpression') {
    return node.elements.map(toValue)
  }
  if (node.type === 'ObjectExpression') {
    return Object.fromEntries(
      node.properties.map((item) => [
        item.key.name ?? item.key.value,
        toValue(item.value)
      ])
    )
  }
  return node.value
}

/**
 * Finds a component by its name, members such as `Tabs.Tab` included.
 *
 * @param {object} components - Components by name
 * @param {string} name - Tag name
 * @returns {Function|undefined} Component
 */
function getComponent(components, name) {
  return name
    ?.split('.')
    .reduce(
      (found, part) =>
        found && Object.hasOwn(found, part) ? found[part] : undefined,
      components
    )
}

/**
 * Gives the props of a component node.
 *
 * @param {object} node - MDX JSX node
 * @returns {object} Props by name
 */
function toProps(node) {
  return Object.fromEntries(
    node.attributes.map(({ name, value }) => {
      if (value === null || value === undefined) {
        return [name, true]
      }
      return [
        name,
        typeof value === 'string'
          ? value
          : toValue(value.data.estree.body[0].expression)
      ]
    })
  )
}

/**
 * Tells whether a node is HTML all the way down, so it can be written as is.
 *
 * @param {object} node - HAST node
 * @param {object} components - Components by name
 * @returns {boolean} False when a component or a JSX tag sits inside
 */
function isPlain(node, components) {
  if (node.type.startsWith('mdxJsx')) {
    return false
  }
  if (getComponent(components, node.tagName)) {
    return false
  }
  return node.children?.every((child) => isPlain(child, components)) ?? true
}

export { getComponent, isPlain, toProps }
