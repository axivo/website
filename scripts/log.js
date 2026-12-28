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
import { join } from 'node:path'
import { stripVTControlCharacters } from 'node:util'
import { mode } from '../src/config/global.js'

// Loaded variables that are settings. Every other value is hidden.
const settings = ['CONTENT_SOURCE']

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
 * Starts a new log in the project's log folder, named after the mode, removing
 * those of earlier runs in that mode. The terminal keeps showing everything.
 *
 * @param {object} [variables] - Variables the preview loaded
 * @param {string} [folder] - Log folder
 * @returns {string} Log file path
 */
function startLog(
  variables = {},
  folder = join(import.meta.dirname, '..', '.logs')
) {
  const secrets = Object.entries(variables)
    .filter(([name, value]) => value && !settings.includes(name))
    .map(([, value]) => value)
  mkdirSync(folder, { recursive: true })
  for (const entry of readdirSync(folder)) {
    if (entry.startsWith(`${mode}-`) && entry.endsWith('.log')) {
      rmSync(join(folder, entry))
    }
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const file = join(folder, `${mode}-${stamp}.log`)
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
