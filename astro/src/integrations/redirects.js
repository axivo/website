/**
 * @fileoverview Redirects the old entry addresses, which had no day.
 */
import { readFile, writeFile } from 'node:fs/promises'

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
        // Cloudflare reads exact rules fastest when they precede the others.
        const file = new URL('_redirects', dir)
        const written = await readFile(file, 'utf8')
        const dynamic = written.search(/^\S*[:*]/m)
        const at = dynamic < 0 ? written.length : dynamic
        await writeFile(
          file,
          written.slice(0, at) + rules.join('') + written.slice(at)
        )
      }
    }
  }
}

export { entryRedirects }
