/**
 * @fileoverview Global configuration variables.
 *
 * Domain values come from `.env.production`.
 */

import { existsSync } from 'node:fs'

if (existsSync('.env.production')) {
  process.loadEnvFile('.env.production')
}

const cloudflare = {
  zone: {
    acme: {
      environment: 'production'
    },
    port: 8788,
    subdomain: 'preview'
  }
}

const domain = {
  name: process.env.PUBLIC_DOMAIN,
  protocol: process.env.PUBLIC_PROTOCOL
}

export { cloudflare, domain }
