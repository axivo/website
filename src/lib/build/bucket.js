/**
 * @fileoverview Access to the simulated R2 bucket from Node.
 *
 * Opens the same local state the preview server reads. Nothing remote is
 * contacted.
 */

import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import worker from '../../../cloudflare.config.ts'

let queue = Promise.resolve()

/**
 * Runs a task against the local bucket. Tasks take turns, since two runtimes
 * can't open the same database at once.
 *
 * @param {Function} task - Receives the bucket
 * @returns {Promise<*>} Result of the task
 */
function withBucket(task) {
  const result = queue.then(() => run(task))
  queue = result.catch(() => {})
  return result
}

/**
 * Opens the bucket, runs the task and releases it.
 *
 * @param {Function} task - Receives the bucket
 * @returns {Promise<*>} Result of the task
 */
async function run(task) {
  const miniflare = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: 'export default {}',
      r2Buckets: {
        CONTENT_BUCKET: worker.worker.env.CONTENT_BUCKET.name
      },
      resourcePersistencePath: './.cloudflare/state/v3'
    })
  )
  try {
    return await task(await miniflare.getR2Bucket('CONTENT_BUCKET'))
  } finally {
    await miniflare.dispose()
  }
}

export { withBucket }
