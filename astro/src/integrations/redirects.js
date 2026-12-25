/**
 * @fileoverview Redirects the old entry addresses, which had no day.
 */
import { appendFile } from 'node:fs/promises'

const entry =
  /^((?:blog|claude\/reflections)\/\d{4}\/\d{2})\/\d{2}\/([\w-]+)\/?$/

/**
 * Adds one rule per dated entry: year/month/slug to year/month/day/slug.
 *
 * @returns {object} Astro integration
 */
function entryRedirects() {
  return {
    name: 'entry-redirects',
    hooks: {
      'astro:build:done': async ({ dir, pages }) => {
        const rules = pages.flatMap(({ pathname }) => {
          const match = pathname.match(entry)
          if (!match) {
            return []
          }
          const [, month, slug] = match
          return `/${month}/${slug} /${pathname.replace(/\/$/, '')} 308\n`
        })
        await appendFile(new URL('_redirects', dir), rules.join(''))
      }
    }
  }
}

export { entryRedirects }
