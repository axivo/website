/**
 * @fileoverview Sitemap of the Claude section.
 */
import { getRoutes } from '@/lib/worker/routes.js'
import { sitemap } from '@/lib/worker/sitemap.js'

export const prerender = false

/**
 * Answers /claude/sitemap.xml.
 *
 * @param {object} context - Astro context
 * @returns {Promise<Response>} XML response
 */
async function GET({ site }) {
  const routes = await getRoutes()
  return sitemap(
    routes.filter(({ route }) => `${route}/`.startsWith('/claude/')),
    site
  )
}

export { GET }
