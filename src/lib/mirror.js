/**
 * @fileoverview Copies the entries and manifests of one bucket into another.
 *
 * The preview uses it to fill the local bucket from the real one, so its routes
 * read what its pages were built from. The source is only listed and read.
 */

const batch = 10
const prefixes = ['metadata/', 'src/content/']

/**
 * Lists every key under a prefix.
 *
 * @param {object} bucket - R2 binding, or an object shaped like it
 * @param {string} prefix - Key prefix
 * @returns {Promise<string[]>} Keys
 */
async function getKeys(bucket, prefix) {
  const keys = []
  let cursor
  do {
    const list = await bucket.list({ cursor, prefix })
    keys.push(...list.objects.map(({ key }) => key))
    cursor = list.truncated ? list.cursor : undefined
  } while (cursor)
  return keys
}

/**
 * Makes the target hold what the source holds, under the content prefixes.
 *
 * @param {object} source - Bucket to read
 * @param {object} target - Bucket to fill
 * @returns {Promise<number>} Number of objects copied
 */
async function mirror(source, target) {
  let count = 0
  for (const prefix of prefixes) {
    const keys = await getKeys(source, prefix)
    const kept = new Set(keys)
    for (let index = 0; index < keys.length; index += batch) {
      await Promise.all(
        keys.slice(index, index + batch).map(async (key) => {
          const object = await source.get(key)
          await target.put(key, await object.text(), {
            customMetadata: object.customMetadata
          })
        })
      )
    }
    for (const key of await getKeys(target, prefix)) {
      if (!kept.has(key)) {
        await target.delete(key)
      }
    }
    count += keys.length
  }
  return count
}

export { mirror }
