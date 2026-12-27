/**
 * @fileoverview Social card image of a page, from its title and description.
 *
 * The same URL always draws the same image, since both are in the query.
 * Keep `s-maxage` first in the cache header: `src/lib/worker/cache.js` takes the first
 * age it finds there.
 */
import { ImageResponse } from '@cf-wasm/og/workerd'
import { env } from 'cloudflare:workers'
import bold from '@/assets/fonts/Inter-Bold.ttf?url'
import italic from '@/assets/fonts/Inter-Italic.ttf?url'
import regular from '@/assets/fonts/Inter-Regular.ttf?url'
import mono from '@/assets/fonts/JetBrainsMono-Regular.ttf?url'
import { getCard } from '@/lib/worker/card.js'

export const prerender = false

const fonts = [
  { path: regular, name: 'Inter', style: 'normal', weight: 400 },
  { path: italic, name: 'Inter', style: 'italic', weight: 400 },
  { path: bold, name: 'Inter', style: 'normal', weight: 700 },
  {
    path: mono,
    name: 'JetBrains Mono',
    style: 'normal',
    weight: 400
  }
]

/**
 * Reads a query value, cut to a length that bounds the work of a render.
 *
 * @param {URL} url - Request URL
 * @param {string} name - Parameter name
 * @param {number} length - Most characters kept
 * @returns {string} Value, empty when absent
 */
function getParam(url, name, length) {
  return (url.searchParams.get(name) || '').slice(0, length)
}

/**
 * Reads a static file of the site.
 *
 * @param {string} path - Public path
 * @param {URL} url - Request URL, its origin resolves the path
 * @returns {Promise<ArrayBuffer>} File content
 */
async function loadAsset(path, url) {
  const response = await env.ASSETS.fetch(new URL(path, url))
  if (!response.ok) {
    throw new Error(`Asset ${path}: ${response.status}`)
  }
  return response.arrayBuffer()
}

/**
 * Draws the card.
 *
 * @param {object} context - Astro endpoint context
 * @returns {Promise<Response>} 1200x630 PNG
 */
export async function GET({ url }) {
  try {
    const [image, ...data] = await Promise.all([
      loadAsset('/opengraph-image.png', url),
      ...fonts.map(({ path }) => loadAsset(path, url))
    ])
    const card = getCard({
      base: `data:image/png;base64,${Buffer.from(image).toString('base64')}`,
      description: getParam(url, 'description', 400),
      title: getParam(url, 'title', 200)
    })
    return await ImageResponse.async(card, {
      fonts: fonts.map(({ name, style, weight }, index) => ({
        data: data[index],
        name,
        style,
        weight
      })),
      headers: {
        'cache-control': 'public, s-maxage=86400',
        'x-robots-tag': 'noindex'
      },
      height: 630,
      width: 1200
    })
  } catch (error) {
    console.error('[og] error', error?.message, error?.stack)
    return new Response('OG generation failed', {
      status: 500,
      headers: { 'cache-control': 'no-store' }
    })
  }
}
