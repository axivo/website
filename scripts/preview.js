/**
 * @fileoverview Preview script for local LAN-accessible HTTPS server.
 *
 * Ensures a publicly-trusted Let's Encrypt certificate exists for the
 * preview hostname, builds the site, and serves the build over HTTPS bound
 * to the Mac's primary LAN IPv4 address. With `CONTENT_SOURCE=remote` the local
 * bucket is first filled from the real one, which is only read.
 *
 * Certificate management uses ACME via the official `acme-client` library
 * with a DNS-01 challenge handled through the Cloudflare API. Issued PEMs
 * are cached under `./certs/` and reused on subsequent runs until the
 * remaining validity drops below the renewal threshold.
 *
 * `astro preview` with the Cloudflare adapter ignores certificate settings,
 * so the same Vite preview server is started here with them.
 *
 * Usage: npm run preview
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cloudflare as cfVitePlugin } from '@cloudflare/vite-plugin'
import acme from 'acme-client'
import { build } from 'astro'
import Cloudflare from 'cloudflare'
import { config } from 'dotenv'
import { preview as vitePreview } from 'vite'
import { cloudflare, domain } from '../src/config/global.js'
import { withBucket } from '../src/lib/build/bucket.js'
import { getLanAddress } from '../src/lib/build/local.js'
import { writeManifests } from '../src/lib/build/manifest.js'
import { mirror } from '../src/lib/build/mirror.js'
import { withRemoteBucket } from '../src/lib/build/remote.js'
import { startLog } from './log.js'

const certDir = './certs'
const renewalThresholdMs = 30 * 24 * 60 * 60 * 1000

/**
 * Reads the cached ACME account key for the active environment when
 * present, otherwise generates a fresh ECDSA P-256 key, persists it
 * under `./certs/`, and returns the PEM. Account keys are namespaced
 * per environment so staging and production accounts stay separate.
 *
 * @param {string} environment - ACME environment ('staging' or 'production').
 * @returns {Promise<Buffer>} PEM-encoded account private key.
 */
async function getAccountKey(environment) {
  const accountKeyPath = join(certDir, `account.${environment}.key`)
  if (existsSync(accountKeyPath)) {
    return readFileSync(accountKeyPath)
  }
  const accountKey = await acme.crypto.createPrivateEcdsaKey()
  writeFileSync(accountKeyPath, accountKey, { mode: 0o600 })
  return accountKey
}

/**
 * Returns a valid Let's Encrypt certificate for the configured preview
 * hostname. Reuses cached PEMs when remaining validity exceeds the
 * renewal threshold; otherwise issues a new certificate via ACME with
 * a DNS-01 challenge resolved through the Cloudflare API.
 *
 * @param {string} host - Fully-qualified preview hostname.
 * @returns {Promise<{certPath: string, keyPath: string}>}
 */
async function getCertificate(host) {
  mkdirSync(certDir, { recursive: true })
  const certPath = join(certDir, `${host}.pem`)
  const keyPath = join(certDir, `${host}.key`)
  const environment = cloudflare.zone.acme.environment
  if (existsSync(certPath) && existsSync(keyPath)) {
    const { environment: certEnvironment, ms } = getCertificateMs(certPath)
    if (certEnvironment !== environment) {
      console.info(
        `Reissuing '${environment}' certificate for '${host}' host ...`
      )
    } else if (ms > renewalThresholdMs) {
      const remainingDays = Math.floor(ms / 86_400_000)
      console.info(
        `Valid '${environment}' certificate for '${host}' host expiring in ${remainingDays} days`
      )
      return { certPath, keyPath }
    } else {
      console.info(
        `Reissuing '${environment}' certificate for '${host}' host ...`
      )
    }
  } else {
    console.info(`Issuing '${environment}' certificate for '${host}' host ...`)
  }
  const accountKey = await getAccountKey(environment)
  const directoryUrl = acme.directory.letsencrypt[environment]
  const client = new acme.Client({ accountKey, directoryUrl })
  const cf = new Cloudflare({ apiToken: process.env.ZONE_DNS_TOKEN })
  const challengeRecords = new Map()
  const [certificateKey, csr] = await acme.crypto.createCsr({
    altNames: [host]
  })
  const certificate = await client.auto({
    challengeCreateFn: async (authz, challenge, keyAuthorization) => {
      if (challenge.type !== 'dns-01') {
        return
      }
      const record = await cf.dns.records.create({
        zone_id: process.env.ZONE_ID,
        type: 'TXT',
        name: `_acme-challenge.${authz.identifier.value}`,
        content: `"${keyAuthorization}"`,
        ttl: 1
      })
      challengeRecords.set(authz.identifier.value, record.id)
      await new Promise((resolve) => setTimeout(resolve, 10_000))
    },
    challengeRemoveFn: async (authz, challenge) => {
      if (challenge.type !== 'dns-01') {
        return
      }
      const recordId = challengeRecords.get(authz.identifier.value)
      if (!recordId) {
        return
      }
      try {
        await cf.dns.records.delete(recordId, { zone_id: process.env.ZONE_ID })
      } catch (error) {
        console.warn(`Failed to remove ACME challenge record: ${error.message}`)
      }
      challengeRecords.delete(authz.identifier.value)
    },
    challengePriority: ['dns-01'],
    csr,
    email: `floren@${domain.name}`,
    skipChallengeVerification: true,
    termsOfServiceAgreed: true
  })
  writeFileSync(keyPath, certificateKey, { mode: 0o600 })
  writeFileSync(certPath, certificate)
  console.info(`Certificate for '${host}' issued`)
  return { certPath, keyPath }
}

/**
 * Parses the cached certificate and returns its remaining validity in
 * milliseconds along with the issuer environment derived from the
 * issuer common name. Let's Encrypt staging issuers contain the literal
 * substring `STAGING`; production issuers do not. Returns `0` ms and
 * `null` environment when the certificate cannot be parsed so the
 * caller treats it as invalid.
 *
 * @param {string} certPath - Filesystem path to the cached certificate.
 * @returns {{ environment: string|null, ms: number }}
 */
function getCertificateMs(certPath) {
  try {
    const pem = readFileSync(certPath, 'utf8')
    const { issuer, notAfter } = acme.crypto.readCertificateInfo(pem)
    const environment = issuer.commonName?.includes('STAGING')
      ? 'staging'
      : 'production'
    return { environment, ms: new Date(notAfter).getTime() - Date.now() }
  } catch {
    return { environment: null, ms: 0 }
  }
}

/**
 * Loads `.dev.vars`, issues or reuses the certificate when Cloudflare
 * credentials are available, builds the site and serves it on the LAN
 * address. Falls back to plain HTTP when credentials are missing.
 * The manifests are written from the entries, so the lists carry highlighted
 * code, and no CORS headers are sent, as the deployed Worker sends none.
 *
 * @returns {Promise<void>}
 */
async function preview() {
  const { parsed } = config({ path: '.dev.vars', quiet: true })
  startLog(parsed)
  const host = `${cloudflare.zone.subdomain}.${domain.name}`
  let https
  if (process.env.ZONE_DNS_TOKEN && process.env.ZONE_ID) {
    const { certPath, keyPath } = await getCertificate(host)
    https = { cert: readFileSync(certPath), key: readFileSync(keyPath) }
  } else {
    console.info(
      'Cloudflare credentials not found, starting plain HTTP preview'
    )
  }
  if (process.env.CONTENT_SOURCE === 'remote') {
    const count = await withRemoteBucket((source) =>
      withBucket((target) => mirror(source, target))
    )
    console.info(`Copied ${count} objects from R2 to the local bucket`)
  }
  await withBucket((bucket) =>
    writeManifests(bucket, (key, body) => bucket.put(key, body))
  )
  await build({})
  const server = await vitePreview({
    appType: 'mpa',
    configFile: false,
    plugins: [cfVitePlugin({ viteEnvironment: { name: 'ssr' } })],
    preview: {
      allowedHosts: [host],
      cors: false,
      host: getLanAddress(),
      https,
      port: cloudflare.zone.port
    }
  })
  const { port } = server.httpServer.address()
  console.info(
    `Preview: ${https ? `https://${host}` : `http://${getLanAddress()}`}:${port}/`
  )
}

await preview()
