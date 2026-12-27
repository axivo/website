/**
 * @fileoverview The llms.txt index for AI readers.
 */
import { meta } from '@/config/claude.js'
import { home } from '@/config/pages.js'
import { brand } from '@/config/site.js'
import { getRoutes } from '@/lib/worker/routes.js'
import { toPlain } from '@/lib/text.js'

const sections = [
  ['/blog', 'Blog'],
  ['/claude', 'Claude Collaboration Platform'],
  ['/k3s-cluster', 'K3s Cluster']
]

export const prerender = false

/**
 * Answers /llms.txt: each section's front page, then its direct subsections.
 *
 * @param {object} context - Astro context
 * @returns {Promise<Response>} Markdown response
 */
async function GET({ site }) {
  const url = (route) => new URL(route, site).href.replace(/\/$/, '')
  const routes = (await getRoutes()).filter((page) => page.description)
  const lines = [`# ${brand}`, '', toPlain(home.description), '']
  for (const [base, title] of sections) {
    const root = routes.filter((page) => page.route === base)
    const children = routes
      .filter(({ route }) => route.startsWith(`${base}/`))
      .filter(({ route }) => route.split('/').length === 3)
      .sort((a, b) => a.title.localeCompare(b.title))
    lines.push(
      `## ${title}`,
      '',
      ...[...root, ...children].map(
        (page) =>
          `- [${page.title}](${url(page.route)}): ${toPlain(page.description)}`
      ),
      ''
    )
  }
  const { architect } = meta.profile
  lines.push(
    '## Contact',
    '',
    `- Architect: [${architect.name}](${architect.homepage})`,
    `- Website: [${url('/')}](${url('/')})`,
    '- Repository: [https://github.com/axivo/website](https://github.com/axivo/website)',
    `- Sitemap: [${url('/sitemap.xml')}](${url('/sitemap.xml')})`,
    '',
    '## Last updated',
    '',
    new Date().toISOString().slice(0, 10),
    ''
  )
  return new Response(lines.join('\n'), {
    headers: { 'content-type': 'text/markdown; charset=utf-8' }
  })
}

export { GET }
