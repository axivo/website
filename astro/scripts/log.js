/**
 * @fileoverview Copies what the preview prints into a log file.
 */
import {
  appendFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { stripVTControlCharacters } from 'node:util'

const secrets = [
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'ZONE_CACHE_TOKEN',
  'ZONE_DNS_TOKEN',
  'ZONE_ID'
]

/**
 * Replaces the value of each secret variable.
 *
 * @param {string} text - Printed text
 * @returns {string} Text safe to keep
 */
function redact(text) {
  return secrets.reduce(
    (result, name) =>
      process.env[name] ? result.replaceAll(process.env[name], '***') : result,
    text
  )
}

/**
 * Finds the repository's log folder from this file, wherever the site sits.
 *
 * @returns {string} Log folder
 */
function getFolder() {
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], {
    cwd: import.meta.dirname,
    encoding: 'utf8'
  })
  return join(root.trim(), 'logs')
}

/**
 * Starts a new log in the repository's log folder, removing those of earlier
 * runs of this site. The terminal keeps showing everything.
 *
 * @param {string} [folder] - Log folder
 * @returns {string} Log file path
 */
function startLog(folder = getFolder()) {
  mkdirSync(folder, { recursive: true })
  for (const entry of readdirSync(folder)) {
    if (/^preview-astro-.*\.log$/.test(entry)) {
      rmSync(join(folder, entry))
    }
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const file = join(folder, `preview-astro-${stamp}.log`)
  writeFileSync(file, '')
  for (const stream of [process.stdout, process.stderr]) {
    const write = stream.write.bind(stream)
    stream.write = (chunk, ...rest) => {
      appendFileSync(file, redact(stripVTControlCharacters(String(chunk))))
      return write(chunk, ...rest)
    }
  }
  return file
}

export { startLog }
