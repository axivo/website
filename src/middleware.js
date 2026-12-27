/**
 * @fileoverview Applies the site's header policy to server answers. Static
 * files never pass here, their headers are in public/_headers.
 */
import { defineMiddleware } from 'astro:middleware'
import { applyPolicy } from './lib/worker/policy.js'

const onRequest = defineMiddleware(async ({ site, url }, next) =>
  applyPolicy(await next(), url.hostname === site.hostname)
)

export { onRequest }
