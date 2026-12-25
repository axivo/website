/**
 * @fileoverview Writes the metadata manifests to the real bucket.
 *
 * Only reports what it would write unless run with `--write`. Deploy step for
 * cutover, not before: the live site reads these files. Needs
 * `R2_ACCESS_KEY_ID`, `R2_ENDPOINT` and `R2_SECRET_ACCESS_KEY` with write
 * access.
 */

import { PutObjectCommand } from '@aws-sdk/client-s3'
import { writeManifests } from '../src/lib/manifest.js'
import { withRemoteBucket } from '../src/lib/remote.js'

const write = process.argv.includes('--write')

await withRemoteBucket((bucket, client, Bucket) =>
  writeManifests(bucket, async (Key, Body) => {
    if (!write) {
      console.info(`dry run, not written: ${Key} (${Body.length} characters)`)
      return
    }
    await client.send(
      new PutObjectCommand({
        Bucket,
        Key,
        Body,
        ContentType: 'application/json'
      })
    )
  })
)
