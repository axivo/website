/**
 * @fileoverview Global configuration variables.
 *
 * Domain values come from `.env.[mode]`, chosen with the `--mode` flag and
 * read as Vite reads them. Without the flag, the mode is `production`.
 */

import { parseArgs } from 'node:util'
import { loadEnv } from 'vite'

const { values } = parseArgs({
  options: { mode: { default: 'production', type: 'string' } },
  strict: false
})
const mode = values.mode
const env = loadEnv(mode, process.cwd(), 'PUBLIC_')

const cloudflare = {
  zone: {
    acme: {
      environment: 'production'
    },
    port: 8788
  }
}

const domain = {
  name: env.PUBLIC_DOMAIN,
  protocol: env.PUBLIC_PROTOCOL
}

export { cloudflare, domain, mode }
