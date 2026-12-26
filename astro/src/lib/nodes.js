/**
 * @fileoverview Finds and replaces the parts of an entry's syntax tree.
 */
import GithubSlugger from 'github-slugger'
import { hint } from '../plugins/hint.js'

/**
 * Lists the code of a tree, with the parent that holds each node.
 *
 * @param {object} tree - HAST root
 * @returns {object} Blocks and hinted inline code, each in document order
 */
function findCode(tree) {
  const blocks = []
  const inline = []
  const visit = (node) => {
    node.children?.forEach((child, index) => {
      if (child.tagName === 'pre') {
        blocks.push({ index, node: child, parent: node })
        return
      }
      if (child.tagName === 'code' && hint.test(child.children[0]?.value)) {
        inline.push({ index, node: child, parent: node })
        return
      }
      visit(child)
    })
  }
  visit(tree)
  return { blocks, inline }
}

/**
 * Puts stored highlighting where the code is. Code without it stays plain.
 *
 * @param {object} tree - HAST root
 * @param {object} [stored] - HTML of the blocks and of the inline code
 * @returns {object} Same tree
 */
function setCode(tree, stored) {
  const found = findCode(tree)
  for (const kind of ['blocks', 'inline']) {
    // A count that differs means the entry changed after the list was written.
    if (stored?.[kind]?.length !== found[kind].length) {
      continue
    }
    found[kind].forEach(({ index, parent }, i) => {
      parent.children[index] = { type: 'raw', value: stored[kind][i] }
    })
  }
  return tree
}

/**
 * Returns the text inside a node.
 *
 * @param {object} node - HAST node
 * @returns {string} Text
 */
function textOf(node) {
  return node.value ?? node.children?.map(textOf).join('') ?? ''
}

/**
 * Gives headings the addresses Astro gives them, and lists them.
 *
 * @param {object} tree - HAST root
 * @returns {object[]} Headings with depth, slug and text
 */
function setHeadings(tree) {
  const slugger = new GithubSlugger()
  const headings = []
  const visit = (node) => {
    const depth = /^h([1-6])$/.exec(node.tagName)?.[1]
    if (depth) {
      const text = textOf(node)
      node.properties.id ??= slugger.slug(text)
      headings.push({ depth: Number(depth), slug: node.properties.id, text })
    }
    node.children?.forEach(visit)
  }
  visit(tree)
  return headings
}

export { findCode, setCode, setHeadings }
