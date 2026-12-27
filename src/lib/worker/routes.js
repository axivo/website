/**
 * @fileoverview Every page the site lists for crawlers, with its title,
 * description and last change.
 */
import { getCollection } from 'astro:content'
import { section as claude } from '@/config/claude.js'
import { section as cluster } from '@/config/cluster.js'
import { landings } from '@/config/pages.js'
import { collections } from '@/config/collections.js'
import { getPosts } from '@/lib/content/entries.js'
import * as blog from '@/content/pages/blog.mdx'
import * as reflections from '@/content/pages/reflections.mdx'

const fronts = { blog, reflections }
const docs = { claude: `/${claude.path}`, cluster: `/${cluster.path}` }

/**
 * Returns the newest of some dates.
 *
 * @param {Array<string|undefined>} dates - ISO dates
 * @returns {string|undefined} Newest date in UTC, without milliseconds
 */
function newest(dates) {
  const times = dates.filter(Boolean).map((date) => Date.parse(date))
  if (times.length) {
    return new Date(Math.max(...times)).toISOString().replace(/\.\d{3}Z$/, 'Z')
  }
}

/**
 * Lists the landing pages, the documentation pages and the dated collections.
 * A landing is as new as the newest entry below it. The home page is not.
 *
 * @returns {Promise<object[]>} Routes sorted by address
 */
async function getRoutes() {
  const stamps = import.meta.env.TIMESTAMPS
  const routes = []
  for (const [name, base] of Object.entries(docs)) {
    for (const { data, filePath, id } of await getCollection(name)) {
      routes.push({
        description: data.description,
        lastModified: newest([stamps[filePath]]),
        route: `${base}/${id.replace(/\/index$/, '')}`,
        title: data.seoTitle ?? data.title
      })
    }
  }
  for (const collection of Object.values(collections)) {
    const posts = await getPosts(collection)
    const front = fronts[collection.name]
    const latest = newest([
      stamps[`src/content/pages/${collection.name}.mdx`],
      ...posts.map((post) => post.data.lastModified)
    ])
    routes.push(
      {
        description: front.frontmatter.description,
        lastModified: latest,
        route: collection.path,
        title: front.frontmatter.seoTitle ?? front.frontmatter.title
      },
      {
        lastModified: newest([
          stamps[`src/pages${collection.path}/[...path].astro`]
        ]),
        route: `${collection.path}/tags`,
        title: 'Tags'
      },
      ...posts.map((post) => ({
        description: post.data.description,
        entry: true,
        lastModified: newest([post.data.lastModified]),
        route: post.href,
        title: post.data.title
      }))
    )
  }
  for (const { description, route } of landings) {
    const below = routes.filter(
      (item) => route !== '/' && item.route.startsWith(`${route}/`)
    )
    const own = stamps[`src/pages${route === '/' ? '' : route}/index.astro`]
    routes.push({
      description,
      lastModified: newest([
        own,
        ...below.filter((item) => item.entry).map((item) => item.lastModified)
      ]),
      route,
      title: 'Home'
    })
  }
  return routes.sort((a, b) => a.route.localeCompare(b.route))
}

export { getRoutes }
