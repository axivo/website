/**
 * @fileoverview Astro configuration.
 *
 * Pages are static by default. The Cloudflare adapter serves the routes that
 * opt out with `prerender = false`.
 *
 * Local access uses the certificate cached for the preview hostname, bound to
 * the LAN address. The certificate is only read here, never issued or renewed.
 * Without it, the servers answer on plain HTTP at localhost.
 *
 * `BUILD_ID` scopes the page caches to one build, so a deploy drops them. The
 * chunk size warning is raised for DocSearch, one large file loaded on first
 * use.
 */

import cloudflare from '@astrojs/cloudflare'
import tailwindcss from '@tailwindcss/vite'
import { unified } from '@astrojs/markdown-remark'
import mdx from '@astrojs/mdx'
import { defineConfig } from 'astro/config'
import { darkTheme, lightTheme } from './src/components/code-theme.js'
import { domain } from './src/config/global.js'
import { getTimestamps } from './src/lib/build/git.js'
import { rehypeInlineCode } from './src/plugins/code.js'
import { remarkAlerts } from './src/plugins/alerts.js'
import { remarkMermaid } from './src/plugins/mermaid.js'
import { remarkQuotes } from './src/plugins/quotes.js'
import { rehypeLinks, remarkMedia } from './src/plugins/media.js'
import { remarkSafe } from './src/plugins/safe.js'
import { getLocalAccess } from './src/lib/build/local.js'

const local = getLocalAccess()

export default defineConfig({
  adapter: cloudflare(),
  server: local
    ? { allowedHosts: [local.host], host: local.address, port: local.port }
    : {},
  integrations: [mdx()],
  markdown: {
    processor: unified({
      rehypePlugins: [rehypeInlineCode, rehypeLinks],
      smartypants: false,
      remarkPlugins: [
        remarkSafe,
        remarkMedia,
        remarkAlerts,
        remarkMermaid,
        remarkQuotes
      ]
    }),
    shikiConfig: {
      defaultColor: false,
      themes: { dark: darkTheme, light: lightTheme }
    }
  },
  session: false,
  site: `${domain.protocol}://${domain.name}`,
  vite: {
    build: { chunkSizeWarningLimit: 1024 },
    define: {
      'import.meta.env.BUILD_ID': JSON.stringify(Date.now().toString(36)),
      'import.meta.env.TIMESTAMPS': JSON.stringify(getTimestamps())
    },
    plugins: [tailwindcss()],
    server: local ? { https: local.https } : {}
  }
})
