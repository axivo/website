/**
 * @fileoverview Incremental cache for OpenNext, backed by Workers KV.
 *
 * Wraps the KV incremental cache so not-found results are never stored.
 * Every unknown path renders a not-found page, and storing one entry per
 * path would grow the KV namespace without limit. The Worker redirects
 * those requests to the nearest parent, so the stored page is not served
 * to visitors.
 */

import kvIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache'

/**
 * Removes an entry from the cache.
 *
 * @param {string} key - Cache key
 * @returns {Promise<void>}
 */
function remove(key) {
  return kvIncrementalCache.delete(key)
}

/**
 * Reads an entry from the cache.
 *
 * @param {string} key - Cache key
 * @param {string} cacheType - Cache type
 * @returns {Promise<object|null>} The stored entry, or null if missing
 */
function get(key, cacheType) {
  return kvIncrementalCache.get(key, cacheType)
}

/**
 * Stores an entry in the cache, unless it is a not-found result.
 *
 * @param {string} key - Cache key
 * @param {object} value - Rendered result, with its status in `meta`
 * @param {string} cacheType - Cache type
 * @returns {Promise<void>}
 */
async function set(key, value, cacheType) {
  if (value?.meta?.status === 404) {
    return
  }
  await kvIncrementalCache.set(key, value, cacheType)
}

const incrementalCache = {
  delete: remove,
  get,
  name: kvIncrementalCache.name,
  set
}

export { incrementalCache }
