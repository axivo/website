/**
 * @fileoverview OpenNext configuration for Cloudflare Workers deployment.
 *
 * Configures the OpenNext adapter with a Workers KV-backed incremental
 * cache. KV provides globally-replicated sub-5ms reads at every edge,
 * which suits the BUILD_ID-scoped cache pattern where keys are never
 * overwritten and eventual-consistency concerns don't apply. Not-found
 * results are left out, see `src/utils/cache.js`.
 */

import { defineCloudflareConfig } from '@opennextjs/cloudflare'
import { incrementalCache } from './src/utils/cache.js'

export default defineCloudflareConfig({
  enableCacheInterception: true,
  incrementalCache
})
