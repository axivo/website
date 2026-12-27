/**
 * @fileoverview Dated entries as the Worker reads them: the list from its
 * manifest in R2, and one body at a time.
 */
import { env } from 'cloudflare:workers'
import { metadata } from '@/config/site.js'
import { toBody, toHast } from '@/lib/content/markdown.js'
import { setCode, setHeadings } from '@/lib/content/nodes.js'
import { getPage } from '@/lib/content/posts.js'

const lists = new Map()

/**
 * Turns a manifest record into an entry.
 *
 * @param {object} record - Manifest record
 * @param {object} collection - Collection descriptor
 * @returns {object} Entry with its address
 */
function toEntry(record, collection) {
  const id = record.key.slice(collection.prefix.length).replace(/\.mdx$/, '')
  const { features, key, ...data } = record
  return {
    data: { ...data, tags: data.tags ?? [] },
    features,
    href: `${collection.path}/${id}`,
    id,
    key
  }
}

/**
 * Returns the entries of a collection, newest first. One isolate reads the
 * manifest once, and a failed read is tried again.
 *
 * @param {object} collection - Collection descriptor
 * @returns {Promise<import('@/types').Post[]>} Entries
 */
function getPosts(collection) {
  const key = metadata[collection.name]
  if (!lists.has(key)) {
    const read = async () => {
      const object = await env.CONTENT_BUCKET.get(key)
      const records = object ? (await object.json()).objects : []
      return records
        .map((record) => toEntry(record, collection))
        .sort((a, b) => b.data.date.localeCompare(a.data.date))
    }
    lists.set(
      key,
      read().catch((error) => {
        lists.delete(key)
        throw error
      })
    )
  }
  return lists.get(key)
}

/**
 * Reads one entry and turns it into a syntax tree.
 *
 * @param {object} post - Entry of the list
 * @returns {Promise<object|undefined>} Source, tree and headings
 */
async function getBody(post) {
  const object = await env.CONTENT_BUCKET.get(post.key)
  if (!object) {
    return
  }
  const source = toBody(await object.text())
  const tree = await toHast(source)
  const headings = setHeadings(tree)
  return { headings, source, tree: setCode(tree, post.features?.highlight) }
}

/**
 * Gathers what an address of a collection shows. A page route answers a
 * missing or moved address itself, before anything is sent.
 *
 * @param {object} collection - Collection descriptor
 * @param {string} [path] - Path below the collection
 * @returns {Promise<import('@/types').Page|undefined>} Page, entries and entry body
 */
async function loadPage(collection, path) {
  const posts = await getPosts(collection)
  const page = getPage(posts, path)
  if (page?.kind !== 'entry') {
    return page && { ...page, posts }
  }
  const entry = await getBody(page.post)
  return entry && { ...page, entry, posts }
}

export { getPosts, loadPage }
