/**
 * @fileoverview Read access to the real R2 bucket through its S3 API.
 *
 * Offers the calls the manifests and the mirror make, shaped like the R2 binding,
 * which cannot write. The S3 client it also hands out can: `scripts/manifests.js`
 * writes the manifests with it.
 */

import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  S3Client
} from '@aws-sdk/client-s3'
import worker from '../../../cloudflare.config.ts'

const variables = ['R2_ACCESS_KEY_ID', 'R2_ENDPOINT', 'R2_SECRET_ACCESS_KEY']

/**
 * Decodes a metadata value R2 returned as an RFC 2047 encoded word, which it
 * does for text outside ASCII.
 *
 * @param {string} value - Header value
 * @returns {string} Plain text
 */
function decodeValue(value) {
  return value
    .replace(/\?=\s+=\?/g, '?==?')
    .replace(/=\?utf-8\?([bq])\?([^?]*)\?=/gi, (_match, encoding, text) => {
      if (encoding.toLowerCase() === 'b') {
        return Buffer.from(text, 'base64').toString('utf8')
      }
      const bytes = text
        .replaceAll('_', ' ')
        .replace(/=([0-9a-f]{2})/gi, (_pair, hex) =>
          String.fromCharCode(parseInt(hex, 16))
        )
      return Buffer.from(bytes, 'latin1').toString('utf8')
    })
}

/**
 * Decodes the custom metadata of a response.
 *
 * @param {object} [headers] - Metadata by name
 * @returns {object} Decoded metadata
 */
function decodeAll(headers = {}) {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name, decodeValue(value)])
  )
}

/**
 * Runs a task against the real bucket.
 *
 * @param {Function} task - Receives the bucket, then the S3 client and bucket
 * name for the one script that writes
 * @returns {Promise<*>} Result of the task
 */
async function withRemoteBucket(task) {
  const missing = variables.filter((name) => !process.env[name])
  if (missing.length) {
    throw new Error(`Remote R2 needs ${missing.join(', ')}`)
  }
  const client = new S3Client({
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY
    },
    endpoint: process.env.R2_ENDPOINT,
    forcePathStyle: true,
    region: 'auto'
  })
  const Bucket = worker.worker.env.CONTENT_BUCKET.name
  const bucket = {
    get: async (Key) => {
      const object = await client.send(new GetObjectCommand({ Bucket, Key }))
      return {
        customMetadata: decodeAll(object.Metadata),
        text: () => object.Body.transformToString()
      }
    },
    head: async (Key) => {
      const object = await client.send(new HeadObjectCommand({ Bucket, Key }))
      return { customMetadata: decodeAll(object.Metadata) }
    },
    list: async ({ cursor, prefix }) => {
      const list = await client.send(
        new ListObjectsV2Command({
          Bucket,
          ContinuationToken: cursor,
          Prefix: prefix
        })
      )
      return {
        cursor: list.NextContinuationToken,
        objects: (list.Contents ?? []).map(({ Key, LastModified, Size }) => ({
          key: Key,
          size: Size,
          uploaded: LastModified
        })),
        truncated: list.IsTruncated
      }
    }
  }
  try {
    return await task(bucket, client, Bucket)
  } finally {
    client.destroy()
  }
}

export { withRemoteBucket }
