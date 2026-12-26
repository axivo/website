/**
 * @fileoverview Sitemap documents.
 */

/**
 * Writes the sitemap of some routes.
 *
 * @param {object[]} routes - Routes with their last change
 * @param {URL} site - Site address
 * @returns {Response} XML response
 */
function sitemap(routes, site) {
  const urls = routes.map(({ lastModified, route }) =>
    [
      '<url>',
      `<loc>${new URL(route, site).href.replace(/\/$/, '')}</loc>`,
      ...(lastModified ? [`<lastmod>${lastModified}</lastmod>`] : []),
      '<changefreq>weekly</changefreq>',
      '</url>'
    ].join('\n')
  )
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      '</urlset>',
      ''
    ].join('\n'),
    { headers: { 'content-type': 'application/xml' } }
  )
}

export { sitemap }
