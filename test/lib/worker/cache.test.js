/**
 * @fileoverview The page caches answer in order, and keep only what is
 * shared.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { serve } from '../../../src/lib/worker/cache.js'

/**
 * Builds caches in memory around a render that counts its calls.
 *
 * @param {object} [init] - Response init of the render
 * @returns {object} Layers, their stores and the calls
 */
function setLayers(init = { headers: { 'cache-control': 's-maxage=60' } }) {
  const near = new Map()
  const far = new Map()
  const pending = []
  const layers = {
    build: 'a',
    calls: 0,
    edge: {
      match: async ({ url }) => near.get(url)?.clone(),
      put: async ({ url }, response) => near.set(url, response)
    },
    kv: {
      getWithMetadata: async (key) => far.get(key) ?? {},
      put: async (key, value, { metadata }) => far.set(key, { metadata, value })
    },
    render: async () => {
      layers.calls += 1
      return new Response('page', init)
    },
    waitUntil: (promise) => pending.push(promise)
  }
  const get = async (path, method = 'GET') => {
    const request = new Request(`https://example.com${path}`, { method })
    const response = await serve(request, layers)
    await Promise.all(pending)
    return response
  }
  return { far, get, layers, near }
}

test('edge, then KV, then a render', async () => {
  const { get, layers, near } = setLayers()
  assert.equal((await get('/a')).headers.get('x-page-cache'), 'miss')
  assert.equal((await get('/a')).headers.get('x-page-cache'), 'edge')
  near.clear()
  const kept = await get('/a')
  assert.equal(kept.headers.get('x-page-cache'), 'kv')
  assert.equal(await kept.text(), 'page')
  layers.build = 'b'
  assert.equal((await get('/a')).headers.get('x-page-cache'), 'miss')
  assert.equal(layers.calls, 2)
})

test('HEAD shares the GET answer, without a body', async () => {
  const { get, layers } = setLayers()
  assert.equal(await (await get('/a', 'HEAD')).text(), '')
  assert.equal(await (await get('/a')).text(), 'page')
  assert.equal(layers.calls, 1)
})

test('a query or a missing page stays out of KV', async () => {
  const query = setLayers()
  await query.get('/a?x=1')
  assert.equal(query.far.size, 0)
  const missing = setLayers({
    headers: { 'cache-control': 'public, s-maxage=60' },
    status: 404
  })
  await missing.get('/no')
  assert.equal(missing.far.size, 0)
  assert.equal(missing.near.size, 1)
})

test('a failing KV costs a render, never an error', async () => {
  const { get, layers, near } = setLayers()
  layers.kv.getWithMetadata = async () => {
    throw new Error('down')
  }
  layers.kv.put = layers.kv.getWithMetadata
  assert.equal(await (await get('/a')).text(), 'page')
  near.clear()
  assert.equal(await (await get('/a')).text(), 'page')
  assert.equal(layers.calls, 2)
})

test('a private answer is not kept', async () => {
  const { get, near } = setLayers({ headers: { 'cache-control': 'no-store' } })
  await get('/a')
  assert.equal(near.size, 0)
})

test('a trailing slash moves to the address without, on this site', async () => {
  const { get, layers } = setLayers()
  const moved = await get('//other.example/?a=1')
  assert.equal(moved.status, 308)
  assert.equal(moved.headers.get('location'), '/other.example?a=1')
  assert.equal(layers.calls, 0)
})
