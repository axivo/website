/**
 * @fileoverview Copies what the preview prints into a log file.
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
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
 * Starts the log over. The terminal keeps showing everything.
 *
 * @param {string} [file] - Log file, in the repository's git-ignored folder
 * @returns {string} Log file path
 */
function startLog(file = '../.claude/preview.log') {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${new Date().toISOString()}\n`)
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
