/**
 * @fileoverview Worker entry: the Astro handler behind the page caches.
 * Static files are answered before this runs.
 */
import { handle } from '@astrojs/cloudflare/handler'
import { serve } from './lib/worker/cache.js'

/**
 * Answers a request.
 *
 * @param {Request} request - Request
 * @param {object} env - Bindings
 * @param {ExecutionContext} context - Execution context
 * @returns {Promise<Response>} Answer
 */
async function fetch(request, env, context) {
  return serve(request, {
    build: import.meta.env.BUILD_ID,
    edge: caches.default,
    kv: env.PAGE_CACHE,
    render: (value) => handle(value, env, context),
    waitUntil: context.waitUntil.bind(context)
  })
}

export default { fetch }
