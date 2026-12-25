/**
 * @fileoverview The one cache policy of server answers, keyed by status.
 */
import { defineMiddleware } from 'astro:middleware'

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
 * Sets cache-control on the statuses above. An answer that already says not
 * to store it keeps saying so.
 */
const onRequest = defineMiddleware(async (context, next) => {
  const response = await next()
  const seconds = ttl[response.status]
  const current = response.headers.get('cache-control') ?? ''
  if (seconds === undefined || /no-store|no-cache|private/i.test(current)) {
    return response
  }
  const result = new Response(response.body, response)
  result.headers.set(
    'cache-control',
    seconds ? `public, s-maxage=${seconds}` : 'no-store'
  )
  return result
})

export { onRequest }
