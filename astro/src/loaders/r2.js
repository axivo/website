/**
 * @fileoverview Content loader for entries kept in R2.
 *
 * Writes each entry of a prefix to a git-ignored folder, with its custom
 * metadata as frontmatter, then hands the folder to the glob loader so the
 * entries compile like any other MDX.
 */

import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { glob } from 'astro/loaders'
import { withBucket } from '../lib/bucket.js'
import { withRemoteBucket } from '../lib/remote.js'

// Year, month, day and slug. A key with other parts could write elsewhere.
const entryPath = /^\d{4}\/\d{2}\/\d{2}\/[\w-]+\.mdx$/

const sources = { local: withBucket, remote: withRemoteBucket }

/**
 * Picks the bucket to read, the local one unless `CONTENT_SOURCE` says
 * otherwise. A mistyped value fails the build.
 *
 * @returns {Function} Runs a task against the bucket
 */
function getSource() {
  const name = process.env.CONTENT_SOURCE || 'local'
  if (!Object.hasOwn(sources, name)) {
    throw new Error(`Unknown CONTENT_SOURCE: ${name}`)
  }
  return sources[name]
}

/**
 * Turns an object into an entry file.
 *
 * @param {object} custom - Raw R2 custom metadata
 * @param {Date} uploaded - Time the object was written
 * @param {string} body - Entry body, led by its title heading
 * @returns {string} MDX file with frontmatter
 */
function toFile(custom, uploaded, body) {
  const data = { ...custom, lastModified: uploaded.toISOString() }
  if (data.description) {
    data.description = decodeURIComponent(data.description)
  }
  if (data.tags) {
    data.tags = JSON.parse(data.tags)
  }
  delete data.features
  const frontmatter = Object.entries(data)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
    .join('\n')
  return `---\n${frontmatter}\n---\n\n${body.replace(/^# .*\n+/, '')}`
}

/**
 * Copies the entries under a prefix into a folder, replacing its content.
 *
 * @param {string} prefix - Bucket key prefix
 * @param {string} folder - Destination folder
 * @returns {Promise<void>}
 */
async function pull(prefix, folder) {
  await rm(folder, { force: true, recursive: true })
  await mkdir(folder, { recursive: true })
  await getSource()(async (bucket) => {
    let cursor
    do {
      const list = await bucket.list({ cursor, prefix })
      for (const { key, uploaded } of list.objects) {
        const path = key.slice(prefix.length)
        if (!entryPath.test(path)) {
          throw new Error(`Unexpected object in R2: ${key}`)
        }
        const object = await bucket.get(key)
        const file = join(folder, path)
        await mkdir(dirname(file), { recursive: true })
        await writeFile(
          file,
          toFile(object.customMetadata, uploaded, await object.text())
        )
      }
      cursor = list.truncated ? list.cursor : undefined
    } while (cursor)
  })
}

/**
 * Creates the loader of one collection.
 *
 * @param {string} name - Collection name, also its folder under `.r2`
 * @param {string} prefix - Bucket key prefix
 * @returns {object} Astro content loader
 */
function r2(name, prefix) {
  const folder = `./.r2/${name}`
  const files = glob({ base: folder, pattern: '**/*.mdx' })
  return {
    ...files,
    name: `r2-${name}`,
    load: async (context) => {
      await pull(prefix, folder)
      await files.load(context)
    }
  }
}

export { r2 }
