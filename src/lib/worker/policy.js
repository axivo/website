/**
 * @fileoverview Headers of server answers: cache by status, and no indexing
 * away from the production host.
 */

// Pages the server renders are kept a year, a deploy starts them over.
const page = 'public, s-maxage=31536000, stale-while-revalidate=2592000'

const ttl = {
  301: 86400,
  302: 0,
  307: 86400,
  308: 86400,
  404: 60,
  410: 60,
  500: 15,
  502: 30,
  503: 30,
  504: 15
}

/**
 * Returns a response with the site's headers. An answer that already says
 * not to store it keeps saying so.
 *
 * @param {Response} response - Answer of a route
 * @param {boolean} isProduction - Whether the request came to the site's host
 * @returns {Response} Same answer, or a copy with headers set
 */
function applyPolicy(response, isProduction) {
  const seconds = ttl[response.status]
  const current = response.headers.get('cache-control') ?? ''
  const cache =
    seconds !== undefined && !/no-store|no-cache|private/i.test(current)
  const keep = response.status === 200 && !current
  if (!cache && !keep && isProduction) {
    return response
  }
  const result = new Response(response.body, response)
  if (cache) {
    result.headers.set(
      'cache-control',
      seconds ? `public, s-maxage=${seconds}` : 'no-store'
    )
  }
  if (keep) {
    result.headers.set('cache-control', page)
  }
  if (!isProduction) {
    result.headers.set('x-robots-tag', 'noindex')
  }
  return result
}

export { applyPolicy }
