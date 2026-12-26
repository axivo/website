/**
 * @fileoverview Writes the metadata manifests to the real bucket.
 *
 * Saves a local copy under `.r2/dry-run` unless run with `--write`. Deploy step for
 * cutover, not before: the live site reads these files. Needs
 * `R2_ACCESS_KEY_ID`, `R2_ENDPOINT` and `R2_SECRET_ACCESS_KEY` with write
 * access.
 */

import { PutObjectCommand } from '@aws-sdk/client-s3'
import { mkdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { writeManifests } from '../src/lib/manifest.js'
import { withRemoteBucket } from '../src/lib/remote.js'

const folder = './.r2/dry-run'
const write = process.argv.includes('--write')

await withRemoteBucket((bucket, client, Bucket) =>
  writeManifests(bucket, async (Key, Body) => {
    if (!write) {
      const file = join(folder, basename(Key))
      await mkdir(folder, { recursive: true })
      await writeFile(file, Body)
      console.info(`dry run, ${Key} not written, copy saved to ${file}`)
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
