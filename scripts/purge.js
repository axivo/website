/**
 * @fileoverview Purges the zone cache after a deploy, so year long pages of
 * the previous build are not served. Runs only for a build of main.
 */

/**
 * Purges the whole zone: purge by prefix needs an Enterprise plan. A failure
 * is reported and does not fail a deploy that already happened.
 *
 * @returns {Promise<void>}
 */
async function purge() {
  const { WORKERS_CI_BRANCH: branch, ZONE_CACHE_TOKEN, ZONE_ID } = process.env
  if (branch !== 'main' || !ZONE_CACHE_TOKEN || !ZONE_ID) {
    console.info('Not a deploy of main with zone credentials, purge skipped')
    return
  }
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/purge_cache`,
      {
        body: JSON.stringify({ purge_everything: true }),
        headers: {
          authorization: `Bearer ${ZONE_CACHE_TOKEN}`,
          'content-type': 'application/json'
        },
        method: 'POST'
      }
    )
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`)
    }
    console.info('Zone cache purged')
  } catch (error) {
    console.warn(`Zone cache purge failed: ${error.message}`)
  }
}

await purge()
