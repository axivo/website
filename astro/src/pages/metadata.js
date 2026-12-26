/**
 * @fileoverview R2 metadata API endpoint.
 *
 * Without parameters, returns the reflections manifest. `collection` selects
 * another manifest, `key` returns the metadata of one entry, and `output=tags`
 * returns the tags of a collection with the entries using each one.
 */
import { env } from 'cloudflare:workers'
import { metadata } from '@/config/site.js'

export const prerender = false

// Lists and single entries are read fresh, as on the previous site.
const fresh = { 'cache-control': 'public, max-age=0, must-revalidate' }
const noStore = { 'cache-control': 'no-store' }

/**
 * Decodes metadata fields that were encoded during upload.
 *
 * @param {object} custom - Raw R2 custom metadata
 * @returns {object} Decoded metadata
 */
function decodeMetadata(custom) {
  const result = { ...custom }
  if (result.description) {
    result.description = decodeURIComponent(result.description)
  }
  if (result.tags) {
    try {
      result.tags = JSON.parse(result.tags)
    } catch {
      console.warn('Failed to parse tags metadata')
    }
  }
  return result
}

/**
 * Counts the entries using each tag, with tags in alphabetical order.
 *
 * @param {object[]} objects - Entries of a collection manifest
 * @returns {object} Entry count by tag
 */
function getTagCounts(objects) {
  const counts = {}
  for (const object of objects) {
    for (const tag of object.tags || []) {
      counts[tag] = (counts[tag] || 0) + 1
    }
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))
  )
}

/**
 * Handles metadata requests.
 *
 * @param {object} context - Astro endpoint context
 * @returns {Promise<Response>} JSON response
 */
export async function GET({ url }) {
  const key = url.searchParams.get('key')
  const collection = url.searchParams.get('collection') || 'reflections'
  if (!Object.hasOwn(metadata, collection)) {
    return Response.json(
      { error: `Unknown collection: ${collection}` },
      { status: 400, headers: noStore }
    )
  }
  try {
    if (key) {
      const entry =
        key.startsWith('src/content/') && (await env.CONTENT_BUCKET.head(key))
      return entry
        ? Response.json(decodeMetadata(entry.customMetadata), {
            headers: fresh
          })
        : Response.json(
            { error: 'Object not found' },
            { status: 404, headers: noStore }
          )
    }
    const object = await env.CONTENT_BUCKET.get(metadata[collection])
    const manifest = object ? await object.json() : { objects: [], total: 0 }
    if (url.searchParams.get('output') !== 'tags') {
      return Response.json(manifest, { headers: fresh })
    }
    const headers = object
      ? { 'cache-control': 'public, s-maxage=86400' }
      : fresh
    return Response.json(getTagCounts(manifest.objects), { headers })
  } catch (error) {
    console.error('[metadata] error', error?.message, error?.stack)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500, headers: noStore }
    )
  }
}
