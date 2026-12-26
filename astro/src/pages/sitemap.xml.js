/**
 * @fileoverview Sitemap of the whole site.
 */
import { getRoutes } from '@/lib/routes.js'
import { sitemap } from '@/lib/sitemap.js'

const prerender = false

/**
 * Answers /sitemap.xml.
 *
 * @param {object} context - Astro context
 * @returns {Promise<Response>} XML response
 */
async function GET({ site }) {
  return sitemap(await getRoutes(), site)
}

export { GET, prerender }
