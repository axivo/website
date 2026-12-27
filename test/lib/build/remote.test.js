/**
 * @fileoverview The real-bucket source, against a stand-in S3 server.
 */
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { withRemoteBucket } from '../../../src/lib/build/remote.js'

const listing = `<?xml version="1.0"?><ListBucketResult>
<IsTruncated>false</IsTruncated>
<Contents><Key>src/content/blog/2000/01/01/a.mdx</Key></Contents>
</ListBucketResult>`

test('entries are listed and read with their metadata', async () => {
  const methods = []
  const server = createServer((request, response) => {
    methods.push(request.method)
    if (request.url.includes('list-type=2')) {
      return response.end(listing)
    }
    response.setHeader('x-amz-meta-title', '=?UTF-8?Q?Caf=C3=A9_notes?=')
    response.setHeader('x-amz-meta-date', '2000-01-01')
    response.end('# Body')
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  process.env.R2_ACCESS_KEY_ID = 'id'
  process.env.R2_ENDPOINT = `http://127.0.0.1:${server.address().port}`
  process.env.R2_SECRET_ACCESS_KEY = 'secret'
  await withRemoteBucket(async (bucket) => {
    const list = await bucket.list({ prefix: 'src/content/blog/' })
    const object = await bucket.get(list.objects[0].key)
    assert.equal(list.truncated, false)
    assert.deepEqual(object.customMetadata, {
      date: '2000-01-01',
      title: 'Café notes'
    })
    assert.equal(await object.text(), '# Body')
  })
  assert.deepEqual(methods, ['GET', 'GET'])
  server.close()
})

test('missing credentials stop the build', async () => {
  delete process.env.R2_SECRET_ACCESS_KEY
  await assert.rejects(
    withRemoteBucket(() => {}),
    /R2_SECRET_ACCESS_KEY/
  )
})
