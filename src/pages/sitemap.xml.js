/**
 * @fileoverview Sitemap of the whole site.
 */
import { getRoutes } from '@/lib/worker/routes.js'
import { sitemap } from '@/lib/worker/sitemap.js'

export const prerender = false

/**
 * Answers /sitemap.xml.
 *
 * @param {object} context - Astro context
 * @returns {Promise<Response>} XML response
 */
async function GET({ site }) {
  return sitemap(await getRoutes(), site)
}

export { GET }
