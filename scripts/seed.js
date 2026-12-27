/**
 * @fileoverview Loads sample entries into the local R2 bucket.
 *
 * Reads a folder laid out like the bucket, with a `.meta.json` file beside each
 * entry, then writes the metadata manifests from them, so local pages have lists to
 * show. Only the simulated bucket under `.cloudflare/state` is written.
 *
 * Usage: node scripts/seed.js <folder>
 */

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { metadata } from '../src/config/site.js'
import { withBucket } from '../src/lib/build/bucket.js'

const prefixes = {
  blog: 'src/content/blog/',
  reflections: 'src/content/claude/reflections/'
}

/**
 * Builds the manifest record of an entry from its metadata sidecar.
 *
 * @param {string} file - Entry path on disk
 * @param {string} key - Bucket key
 * @param {object} custom - Raw R2 custom metadata
 * @returns {object} Manifest record with decoded fields
 */
function getRecord(file, key, custom) {
  const lastModified = statSync(file).mtime.toISOString().slice(0, 19) + 'Z'
  const record = { key, lastModified, ...custom }
  if (record.description) {
    record.description = decodeURIComponent(record.description)
  }
  for (const field of ['features', 'tags']) {
    if (record[field]) {
      record[field] = JSON.parse(record[field])
    }
  }
  return record
}

/**
 * Writes the entries and their manifests to the local bucket.
 *
 * @param {string} folder - Folder laid out like the bucket
 * @returns {Promise<void>}
 */
async function seed(folder) {
  await withBucket(async (bucket) => {
    const records = Object.fromEntries(
      Object.keys(metadata).map((name) => [name, []])
    )
    for (const path of readdirSync(folder, { recursive: true })) {
      const file = join(folder, path)
      if (path.endsWith('.meta.json') || !statSync(file).isFile()) {
        continue
      }
      const key = relative(folder, file)
      const sidecar = `${file}.meta.json`
      const custom = key.endsWith('.mdx')
        ? JSON.parse(readFileSync(sidecar, 'utf8')).Metadata
        : undefined
      await bucket.put(key, readFileSync(file), { customMetadata: custom })
      const name = Object.keys(prefixes).find((item) =>
        key.startsWith(prefixes[item])
      )
      if (name && custom) {
        records[name].push(getRecord(file, key, custom))
      }
    }
    for (const [name, objects] of Object.entries(records)) {
      objects.sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      await bucket.put(
        metadata[name],
        JSON.stringify({ objects, total: objects.length })
      )
      console.info(`${name}: ${objects.length} entries`)
    }
  })
}

await seed(process.argv[2])
