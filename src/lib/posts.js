/**
 * @fileoverview Dated entries: order, dates, tags, related picks and routes.
 */

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
]

/**
 * Names a date the way page titles do.
 *
 * @param {string} date - YYYY, YYYY/MM or YYYY/MM/DD
 * @returns {string} Readable date
 */
function formatDate(date) {
  const [year, month, day] = date.split('/')
  if (!month) {
    return year
  }
  const name = months[Number(month) - 1]
  return day ? `${name} ${Number(day)}, ${year}` : `${name} ${year}`
}

/**
 * Links the year, month and day of a date, as the path bar shows them.
 *
 * @param {string} date - YYYY, YYYY/MM or YYYY/MM/DD
 * @param {string} base - URL of the collection
 * @returns {import('@/types').TreeNode[]} Crumbs with title and href
 */
function getCrumbs(date, base) {
  return date.split('/').map((part, index, parts) => ({
    href: `${base}/${parts.slice(0, index + 1).join('/')}`,
    title: [part, months[Number(part) - 1], String(Number(part))][index]
  }))
}

/**
 * Counts the entries of each tag, in alphabetical order.
 *
 * @param {object[]} posts - Entries
 * @returns {Array<[string, number]>} Tag and count pairs
 */
function getTags(posts) {
  const counts = new Map()
  for (const tag of posts.flatMap((post) => post.data.tags)) {
    counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts].sort(([a], [b]) => a.localeCompare(b))
}

/**
 * Turns a string into a repeatable random number generator.
 *
 * @param {string} seed - Any text
 * @returns {Function} Returns floats from 0 to 1
 */
function seeded(seed) {
  let state = 2166136261
  for (const char of seed) {
    state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0
  }
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Picks entries that share tags, favoring the larger overlaps. The pick
 * changes with the day of the render.
 *
 * @param {object} current - Entry being shown
 * @param {object[]} posts - All entries
 * @param {number} [count] - Most entries returned
 * @returns {import('@/types').Post[]} Related entries
 */
function getRelated(current, posts, count = 2) {
  const tags = new Set(current.data.tags)
  const pool = posts
    .filter((post) => post.id !== current.id)
    .map((post) => ({
      post,
      weight: post.data.tags.filter((tag) => tags.has(tag)).length ** 2
    }))
    .filter(({ weight }) => weight > 0)
  const random = seeded(current.href + new Date().toISOString().slice(0, 10))
  const picked = []
  while (picked.length < count && pool.length) {
    let target = random() * pool.reduce((sum, item) => sum + item.weight, 0)
    const index = pool.findIndex((item) => (target -= item.weight) <= 0)
    picked.push(pool.splice(Math.max(index, 0), 1)[0].post)
  }
  return picked
}

/**
 * Writes the header an entry has in its own repository, so a copied entry
 * reads like any other page. Bucket entries keep it apart from their text.
 *
 * @param {object} data - Entry fields
 * @returns {string} Frontmatter block
 */
function toFrontmatter(data) {
  const lines = ['title', 'author', 'date', 'description', 'tags']
    .filter((key) => data[key]?.length)
    .map((key) => `${key}: ${JSON.stringify(data[key])}`)
  return `---\n${lines.join('\n')}\n---\n\n`
}

/**
 * Builds the sidebar: years, months and days, newest year first.
 * The newest year starts open, older ones closed.
 *
 * @param {object[]} posts - Entries, newest first
 * @param {object} collection - Collection descriptor
 * @returns {import('@/types').TreeNode[]} Sidebar nodes
 */
function getNodes(posts, collection) {
  const root = []
  for (const post of [...posts].reverse()) {
    const [year, month, day] = post.id.split('/')
    let level = root
    let href = collection.path
    for (const [part, title] of [
      [year, year],
      [month, months[Number(month) - 1]],
      [day, String(Number(day))]
    ]) {
      href = `${href}/${part}`
      let folder = level.find((node) => node.href === href)
      if (!folder) {
        folder = { children: [], href, title }
        level.push(folder)
      }
      level = folder.children
    }
    level.push({ href: post.href, title: post.data.title })
  }
  const years = root.reverse()
  years.slice(1).forEach((year) => (year.closed = true))
  return [{ href: collection.path, title: 'Home' }, ...years]
}

/**
 * Finds the page an address of a collection names.
 * Old entry addresses had no day, and redirect to the entry.
 *
 * @param {object[]} posts - Entries
 * @param {string} [path] - Path below the collection
 * @returns {object|undefined} Page kind and its data, or a redirect
 */
function getPage(posts, path) {
  if (!path) {
    return { kind: 'front' }
  }
  if (path === 'tags') {
    return { kind: 'tags' }
  }
  if (path.startsWith('tags/')) {
    const tag = path.slice(5)
    return posts.some((post) => post.data.tags.includes(tag))
      ? { kind: 'tag', tag }
      : undefined
  }
  const post = posts.find((item) => item.id === path)
  if (post) {
    return { kind: 'entry', post }
  }
  if (/^\d{4}(\/\d{2}){0,2}$/.test(path)) {
    return posts.some((item) => item.id.startsWith(`${path}/`))
      ? { date: path, kind: 'date' }
      : undefined
  }
  const [, month, slug] = /^(\d{4}\/\d{2})\/([\w-]+)$/.exec(path) ?? []
  const moved = posts.find(
    (item) => item.id.startsWith(`${month}/`) && item.id.endsWith(`/${slug}`)
  )
  return moved ? { kind: 'moved', post: moved } : undefined
}

export {
  formatDate,
  getCrumbs,
  getNodes,
  getPage,
  getRelated,
  getTags,
  toFrontmatter
}
