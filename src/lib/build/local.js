/**
 * @fileoverview Local access over HTTPS on the LAN.
 *
 * Finds the address to bind to and reads the certificate cached for the
 * preview hostname. The certificate is only issued by the preview script.
 */

import { existsSync, readFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { cloudflare, domain } from '../../config/global.js'

/**
 * Detects the primary LAN IPv4 address by walking network interfaces and
 * selecting the first non-internal IPv4 entry. Prefers en0 (Wi-Fi/Ethernet
 * on macOS) when present, otherwise falls back to the first matching entry.
 *
 * @returns {string} The detected LAN IPv4 address.
 * @throws {Error} If no non-internal IPv4 address is available.
 */
function getLanAddress() {
  const interfaces = networkInterfaces()
  const preferred = interfaces.en0?.find(
    (entry) => entry.family === 'IPv4' && !entry.internal
  )
  if (preferred) {
    return preferred.address
  }
  for (const entries of Object.values(interfaces)) {
    const entry = entries?.find(
      (item) => item.family === 'IPv4' && !item.internal
    )
    if (entry) {
      return entry.address
    }
  }
  throw new Error('No IPv4 address found')
}

/**
 * Returns the dev server settings for local access, or null when no
 * certificate is cached.
 *
 * @returns {{address: string, host: string, https: {cert: Buffer, key: Buffer}, port: number}|null}
 */
function getLocalAccess() {
  const host = `${cloudflare.zone.subdomain}.${domain.name}`
  if (!existsSync(`./certs/${host}.key`)) {
    return null
  }
  const https = {
    cert: readFileSync(`./certs/${host}.pem`),
    key: readFileSync(`./certs/${host}.key`)
  }
  return { address: getLanAddress(), host, https, port: cloudflare.zone.port }
}

export { getLanAddress, getLocalAccess }
