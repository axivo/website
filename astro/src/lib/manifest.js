/**
 * @fileoverview The entry lists `/metadata` answers from.
 *
 * Written in the shape the previous site's prebuild used. Highlighted code is
 * stored here, so the Worker does not highlight.
 */

import { metadata } from '../config/site.js'
import { highlight } from './highlight.js'

const prefixes = {
  blog: 'src/content/blog/',
  reflections: 'src/content/claude/reflections/'
}

/**
 * Turns an object's custom metadata into a manifest record.
 *
 * @param {string} key - Bucket key
 * @param {Date} uploaded - Time the object was written
 * @param {object} custom - Raw R2 custom metadata
 * @returns {object} Record with decoded fields
 */
function toRecord(key, uploaded, custom) {
  const lastModified = uploaded.toISOString().replace(/\.\d{3}Z$/, 'Z')
  const record = { key, lastModified, ...custom }
  if (record.description) {
    record.description = decodeURIComponent(record.description)
  }
  if (record.tags) {
    record.tags = JSON.parse(record.tags)
  }
  if (record.features) {
    record.features = JSON.parse(record.features)
  }
  return record
}

/**
 * Lists the entries of a collection, oldest first.
 *
 * @param {object} bucket - R2 bucket, local or remote
 * @param {string} prefix - Bucket key prefix
 * @returns {Promise<object[]>} Manifest records
 */
async function readRecords(bucket, prefix) {
  const records = []
  let cursor
  do {
    const list = await bucket.list({ cursor, prefix })
    for (const { key, uploaded } of list.objects) {
      // Bodies are read only for code. One left unread holds its connection.
      const object = await bucket.head(key)
      const record = toRecord(key, uploaded, object.customMetadata)
      const declared = record.features?.includes('syntax:code')
      delete record.features
      if (declared) {
        const body = await (await bucket.get(key)).text()
        record.features = { highlight: await highlight(body) }
      }
      records.push(record)
    }
    cursor = list.truncated ? list.cursor : undefined
  } while (cursor)
  return records.sort((a, b) => (a.date || '').localeCompare(b.date || ''))
}

/**
 * Builds every manifest and hands it to the writer. An empty collection is
 * skipped, so a failed or empty listing never wipes a manifest.
 *
 * @param {object} bucket - R2 bucket, local or remote
 * @param {Function} write - Receives the key and the JSON text
 * @returns {Promise<void>}
 */
async function writeManifests(bucket, write) {
  for (const [name, prefix] of Object.entries(prefixes)) {
    const objects = await readRecords(bucket, prefix)
    if (objects.length) {
      await write(
        metadata[name],
        JSON.stringify({ objects, total: objects.length })
      )
    }
    console.info(`${name}: ${objects.length} entries`)
  }
}

export { writeManifests }
