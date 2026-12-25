/**
 * @fileoverview Copies what the preview prints into a log file.
 */
import { appendFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { stripVTControlCharacters } from 'node:util'

/**
 * Starts a new log, removing those of earlier runs. The terminal keeps
 * showing everything.
 *
 * @param {string} [folder] - Log folder
 * @returns {string} Log file path
 */
function startLog(folder = './logs') {
  mkdirSync(folder, { recursive: true })
  for (const entry of readdirSync(folder)) {
    if (/^preview-.*\.log$/.test(entry)) {
      rmSync(join(folder, entry))
    }
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const file = join(folder, `preview-${stamp}.log`)
  for (const stream of [process.stdout, process.stderr]) {
    const write = stream.write.bind(stream)
    stream.write = (chunk, ...rest) => {
      appendFileSync(file, stripVTControlCharacters(String(chunk)))
      return write(chunk, ...rest)
    }
  }
  return file
}

export { startLog }
