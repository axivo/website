/**
 * @fileoverview Writes the metadata manifests to the real bucket.
 *
 * Deploy step for cutover, not before: the live site reads these files. Needs
 * `R2_ACCESS_KEY_ID`, `R2_ENDPOINT` and `R2_SECRET_ACCESS_KEY` with write
 * access.
 */

import { PutObjectCommand } from '@aws-sdk/client-s3'
import { writeManifests } from '../src/lib/manifest.js'
import { withRemoteBucket } from '../src/lib/remote.js'

await withRemoteBucket((bucket, client, Bucket) =>
  writeManifests(bucket, (Key, Body) =>
    client.send(
      new PutObjectCommand({
        Bucket,
        Key,
        Body,
        ContentType: 'application/json'
      })
    )
  )
)
