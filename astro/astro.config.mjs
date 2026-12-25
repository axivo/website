/**
 * @fileoverview Astro configuration.
 *
 * Pages are static by default. The Cloudflare adapter serves the routes that
 * opt out with `prerender = false`.
 *
 * Local access uses the certificate cached for the preview hostname, bound to
 * the LAN address. The certificate is only read here, never issued or renewed.
 * Without it, the servers answer on plain HTTP at localhost.
 */

import cloudflare from '@astrojs/cloudflare'
import tailwindcss from '@tailwindcss/vite'
import { unified } from '@astrojs/markdown-remark'
import mdx from '@astrojs/mdx'
import { defineConfig } from 'astro/config'
import { darkTheme, lightTheme } from './src/components/code-theme.js'
import { domain } from './src/config/global.js'
import { rehypeInlineCode, remarkMermaid } from './src/plugins/code.js'
import { remarkAlerts } from './src/plugins/alerts.js'
import { remarkMedia } from './src/plugins/media.js'
import { remarkSafe } from './src/plugins/safe.js'
import { getLocalAccess } from './src/lib/local.js'

const local = getLocalAccess()

export default defineConfig({
  adapter: cloudflare(),
  server: local
    ? { allowedHosts: [local.host], host: local.address, port: local.port }
    : {},
  integrations: [mdx()],
  markdown: {
    processor: unified({
      rehypePlugins: [rehypeInlineCode],
      smartypants: false,
      remarkPlugins: [remarkSafe, remarkMedia, remarkAlerts, remarkMermaid]
    }),
    shikiConfig: {
      defaultColor: false,
      themes: { dark: darkTheme, light: lightTheme }
    }
  },
  session: false,
  site: `${domain.protocol}://${domain.name}`,
  vite: {
    plugins: [tailwindcss()],
    server: local ? { https: local.https } : {}
  }
})
