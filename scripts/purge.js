/**
 * @fileoverview Purges the site's pages from the zone cache after a deploy, so
 * year long pages of the previous build are not served. Runs only for a build of
 * main.
 */
import { domain } from '../src/config/global.js'

/**
 * Purges the site's host alone, so the media of the CDN host stays cached. On
 * main, a failure or a missing credential fails the build: the deploy happened,
 * but old pages would be served for up to a year.
 *
 * @returns {Promise<void>}
 */
async function purge() {
  const { WORKERS_CI_BRANCH: branch, ZONE_CACHE_TOKEN, ZONE_ID } = process.env
  if (branch !== 'main') {
    console.info('Not a deploy of main, purge skipped')
    return
  }
  try {
    if (!ZONE_CACHE_TOKEN || !ZONE_ID) {
      throw new Error('ZONE_CACHE_TOKEN and ZONE_ID are needed')
    }
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/purge_cache`,
      {
        body: JSON.stringify({ hosts: [domain.name] }),
        headers: {
          authorization: `Bearer ${ZONE_CACHE_TOKEN}`,
          'content-type': 'application/json'
        },
        method: 'POST',
        signal: AbortSignal.timeout(30000)
      }
    )
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`)
    }
    console.info(`Cache of ${domain.name} purged`)
  } catch (error) {
    console.error(`Zone cache purge failed: ${error.message}`)
    process.exitCode = 1
  }
}

await purge()
