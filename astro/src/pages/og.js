/**
 * @fileoverview Social card image of a page, from its title and description.
 *
 * The same URL always draws the same image, since both are in the query.
 * Keep `s-maxage` first in the cache header.
 */
import { ImageResponse } from '@cf-wasm/og/workerd'
import { env } from 'cloudflare:workers'
import { getCard } from '@/lib/card.js'

export const prerender = false

const fonts = [
  { file: 'Inter-Regular', name: 'Inter', style: 'normal', weight: 400 },
  { file: 'Inter-Italic', name: 'Inter', style: 'italic', weight: 400 },
  { file: 'Inter-Bold', name: 'Inter', style: 'normal', weight: 700 },
  {
    file: 'JetBrainsMono-Regular',
    name: 'JetBrains Mono',
    style: 'normal',
    weight: 400
  }
]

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
      ...fonts.map(({ file }) => loadAsset(`/fonts/${file}.ttf`, url))
    ])
    const card = getCard({
      base: `data:image/png;base64,${Buffer.from(image).toString('base64')}`,
      description: url.searchParams.get('description') || '',
      title: url.searchParams.get('title') || ''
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
    return new Response(`OG generation failed: ${error?.message}`, {
      status: 500
    })
  }
}
