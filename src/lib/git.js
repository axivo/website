/**
 * @fileoverview Last commit date of each content file, read at build time.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import snapshot from '../config/timestamps.json' with { type: 'json' }

/**
 * Runs a git command.
 *
 * @param {string[]} args - Arguments
 * @param {string} cwd - Folder inside the repository
 * @returns {string} Output
 */
function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  })
}

/**
 * Puts back the dates pages had before the migration, for pages still holding
 * the text they were migrated with, so an unchanged page does not look new.
 * Matching the content, not the history, lets the dates survive moving the site
 * and squashing its commits.
 *
 * @param {object} dates - File path to ISO date, changed in place
 * @param {string} cwd - Site folder
 */
function restore(dates, cwd) {
  for (const [path, { date, hash }] of Object.entries(snapshot)) {
    const file = join(cwd, path)
    if (
      existsSync(file) &&
      createHash('sha256').update(readFileSync(file)).digest('hex') === hash
    ) {
      dates[path] = date
    }
  }
}

/**
 * Maps each tracked content and page file to its last commit date, or to its
 * date from before the migration while unchanged. Cloudflare builds from a
 * shallow clone, where every file would carry the newest date, so the history is
 * fetched first. A folder without history, such as a plain copy, gives an empty
 * map and a warning.
 *
 * @param {string} [cwd] - Site folder
 * @returns {object} File path to ISO date
 */
function getTimestamps(cwd = process.cwd()) {
  const dates = {}
  try {
    if (git(['rev-parse', '--is-shallow-repository'], cwd).trim() === 'true') {
      git(['fetch', '--unshallow'], cwd)
    }
    const log = git(
      [
        'log',
        '--no-show-signature',
        '--relative',
        '--name-only',
        '--format=%x00%cI',
        '--',
        'src/content',
        'src/pages'
      ],
      cwd
    )
    for (const commit of log.split('\0').slice(1)) {
      const [date, ...files] = commit.split('\n').filter(Boolean)
      for (const file of files) {
        dates[file] ??= date
      }
    }
  } catch (error) {
    console.warn(`Sitemap dates from git are missing: ${error.message}`)
  }
  restore(dates, cwd)
  return dates
}

export { getTimestamps }
