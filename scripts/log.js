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

// Loaded variables that are settings. Every other value is hidden.
const settings = [
  'CONTENT_SOURCE',
  'NEXTJS_ENV',
  'WRANGLER_LOG',
  'WRANGLER_LOG_PATH'
]

/**
 * Replaces each secret value.
 *
 * @param {string} text - Printed text
 * @param {string[]} secrets - Values to hide
 * @returns {string} Text safe to keep
 */
function redact(text, secrets) {
  return secrets.reduce(
    (result, secret) => result.replaceAll(secret, '***'),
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
 * @param {object} [variables] - Variables the preview loaded
 * @param {string} [folder] - Log folder
 * @returns {string} Log file path
 */
function startLog(variables = {}, folder = getFolder()) {
  const secrets = Object.entries(variables)
    .filter(([name, value]) => value && !settings.includes(name))
    .map(([, value]) => value)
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
      appendFileSync(
        file,
        redact(stripVTControlCharacters(String(chunk)), secrets)
      )
      return write(chunk, ...rest)
    }
  }
  return file
}

export { startLog }
