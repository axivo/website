/**
 * @fileoverview Builds the sidebar tree of a section from its entries.
 */

/**
 * Nests entries by path, the section index first, then by name.
 *
 * @param {object[]} entries - Collection entries of one tab
 * @param {string} base - URL of the section
 * @param {object} [options] - `labels` of folders, and names `order` puts first
 * @returns {import('@/types').TreeNode[]} Nodes with title, href or children
 */
function buildTree(entries, base, { labels = {}, order: first = {} } = {}) {
  const root = []
  const sorted = [...entries].sort((a, b) =>
    a.filePath.localeCompare(b.filePath)
  )
  for (const entry of sorted) {
    const parts = entry.id.split('/').slice(1)
    if (!parts.length || parts.join('/') === 'index') {
      root.unshift({
        href: `${base}/${entry.id.split('/')[0]}`,
        title: entry.data.title
      })
      continue
    }
    let level = root
    for (const part of parts.slice(0, -1)) {
      let folder = level.find((node) => node.name === part)
      if (!folder) {
        const title =
          labels[part] ?? part.charAt(0).toUpperCase() + part.slice(1)
        folder = { children: [], name: part, title }
        level.push(folder)
      }
      level = folder.children
    }
    level.push({ href: `${base}/${entry.id}`, title: entry.data.title })
  }
  return order(root, first, entries[0]?.id.split('/')[0])
}

/**
 * Orders each folder for reading: listed names first, then pages, then folders.
 *
 * @param {object[]} nodes - Nodes of the tab
 * @param {object} first - Folder path to names that lead it
 * @param {string} path - Folder path of the nodes
 * @returns {object[]} Same nodes, ordered
 */
function order(nodes, first, path) {
  for (const node of nodes) {
    if (node.children) {
      const key = `${path}/${node.name}`
      const names = first[key] ?? []
      const rank = (child) => {
        const index = names.indexOf(child.href?.split('/').pop())
        return index < 0 ? names.length + Boolean(child.children) : index
      }
      node.children.sort((a, b) => rank(a) - rank(b))
      order(node.children, first, key)
    }
  }
  return nodes
}

/**
 * Finds the chain of nodes leading to a page.
 *
 * @param {import('@/types').TreeNode[]} nodes - Sidebar tree
 * @param {string} href - URL of the page
 * @returns {import('@/types').TreeNode[]|null} Nodes from the top to the page
 */
function findTrail(nodes, href) {
  for (const node of nodes) {
    if (node.href === href) {
      return [node]
    }
    const rest = node.children && findTrail(node.children, href)
    if (rest) {
      return [node, ...rest]
    }
  }
  return null
}

export { buildTree, findTrail }
