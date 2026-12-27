/**
 * @fileoverview Page caches of the Worker: this location's cache, then KV,
 * then a render. Keys carry the build, so a deploy starts empty.
 */

const stored = 604800

/**
 * Builds the keys of a page. A query never goes to KV, so made up addresses
 * can't fill it.
 *
 * @param {URL} url - Request address
 * @param {string} build - Build identifier
 * @returns {object} Edge cache request and, when allowed, the KV key
 */
function keysFor(url, build) {
  const edge = new URL(url)
  edge.searchParams.set('__build', build)
  const key = `${build}/${url.host}${url.pathname}`
  return {
    edge: new Request(edge),
    kv: url.search || Buffer.byteLength(key) > 512 ? undefined : key
  }
}

/**
 * Tells whether an answer may be kept for other visitors.
 *
 * @param {Response} response - Answer
 * @returns {boolean} True when it says how long, and is not private
 */
function isShared(response) {
  const value = response.headers.get('cache-control') ?? ''
  const seconds = Number(/(?:s-maxage|max-age)=(\d+)/.exec(value)?.[1])
  return (
    seconds > 0 &&
    !/no-store|no-cache|private/.test(value) &&
    !response.headers.has('set-cookie')
  )
}

/**
 * Marks which layer answered.
 *
 * @param {Response} response - Answer
 * @param {string} layer - Layer name
 * @returns {Response} Copy with the header
 */
function mark(response, layer) {
  const result = new Response(response.body, response)
  result.headers.set('x-page-cache', layer)
  return result
}

/**
 * Answers a GET from the caches, or renders and keeps the answer. A KV that
 * fails only costs a render.
 *
 * @param {Request} request - GET request
 * @param {object} layers - Edge cache, KV, build, render and waitUntil
 * @returns {Promise<Response>} Answer
 */
async function answer(request, { edge, kv, build, render, waitUntil }) {
  const keys = keysFor(new URL(request.url), build)
  const near = await edge.match(keys.edge)
  if (near) {
    return mark(near, 'edge')
  }
  if (kv && keys.kv) {
    const { value, metadata } = await kv
      .getWithMetadata(keys.kv, 'arrayBuffer')
      .catch(() => ({}))
    if (value) {
      const response = new Response(value, { headers: metadata.headers })
      waitUntil(edge.put(keys.edge, response.clone()))
      return mark(response, 'kv')
    }
  }
  const response = await render(request)
  if (!isShared(response)) {
    return response
  }
  waitUntil(edge.put(keys.edge, response.clone()))
  if (kv && keys.kv && response.status === 200) {
    const copy = response.clone()
    const write = async () =>
      kv.put(keys.kv, await copy.arrayBuffer(), {
        expirationTtl: stored,
        metadata: { headers: Object.fromEntries(copy.headers) }
      })
    waitUntil(write().catch((error) => console.warn(error.message)))
  }
  return mark(response, 'miss')
}

/**
 * Sends an address that ends in a slash to the one without, as static pages
 * do. Leading slashes collapse, so the target stays on this site.
 *
 * @param {URL} url - Request address
 * @returns {Response|undefined} Redirect, none for any other address
 */
function unslash({ pathname, search }) {
  if (pathname === '/' || !pathname.endsWith('/')) {
    return
  }
  const path = pathname.replace(/^\/+|\/+$/g, '')
  return new Response(null, {
    headers: {
      'cache-control': 'public, s-maxage=86400',
      location: `/${path}${search}`
    },
    status: 308
  })
}

/**
 * Serves a request through the page caches. HEAD shares the GET answer.
 *
 * @param {Request} request - Request
 * @param {object} layers - Edge cache, KV, build, render and waitUntil
 * @returns {Promise<Response>} Answer
 */
async function serve(request, layers) {
  const moved = unslash(new URL(request.url))
  if (moved) {
    return moved
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return layers.render(request)
  }
  const head = request.method === 'HEAD'
  const get = head ? new Request(request, { method: 'GET' }) : request
  const response = await answer(get, layers)
  return head ? new Response(null, response) : response
}

export { serve }
